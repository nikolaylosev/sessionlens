"use strict";
/* Storage folder… and sessionlens.storageFolders in the editor (0.8.5): a project's sessions in a folder of their own.
   Nothing is written or moved before the person agrees; what the setting says and where the sessions are may differ
   (changed by hand, a disk that is not there), and the Sessions list says so and leads out of it. The store itself:
   stores.test.js. The host with the fake vscode module and the real panel, on a real file system. Made-up sessions. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { bootHost, openPage } = require("./host-panel");
const Inbox = require("../media/inbox.js");
const { storeDir } = require("../stores.js");

const tmp = (name) => fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), name)));
const base = tmp("sl-place-");
const [SHOP, MAP, API] = ["shop", "shop-callmap", "api"].map((d) => path.join(base, d));
const session = (id, project, extra = {}) =>
  Object.assign(
    { id, name: id, task: "", profile: "qa-ts", created: "2026-10-07T09:00:00.000Z", events: [], findings: [], verdicts: {}, agent: "claude-code", project },
    extra,
  );
const ALL = () => [session("shop", SHOP), session("wt", path.join(SHOP, ".claude", "wt")), session("map", MAP), session("api", API)];
const ids = (dir) =>
  fs.existsSync(dir)
    ? fs
        .readdirSync(dir)
        .filter((f) => f.endsWith(".json") && !f.endsWith(".meta.json"))
        .map((f) => f.slice(0, -5))
        .sort()
    : null;

async function open(dirs, config = {}, opts = {}) {
  const home = tmp("sl-place-home-");
  const ask = { pick: () => undefined, yes: () => undefined, folder: null };
  const h = bootHost({
    storageDir: opts.storageDir,
    globalState: {
      settings: { profile: "qa-ts", rulesTarget: "claude", provider: "local", model: "m", modelPool: [], defaultModelId: null, lint: false },
      ...(opts.storageDir ? { storageVersion: 2 } : { sessions: Object.fromEntries(ALL().map((s) => [s.id, s])) }),
      ...opts.state,
    },
    vscode: {
      workspaceFolders: dirs.map((d) => ({ name: path.basename(d), uri: { scheme: "file", fsPath: d } })),
      config: { global: { "sessionlens.sessionsGroupBy": "profile", ...Object.fromEntries(Object.entries(config).map(([k, v]) => ["sessionlens." + k, v])) } },
      quickPickAnswer: (items, o) => ask.pick(items, o),
      configFails: opts.configFails,
    },
    beforeActivate: (ext) => ext._test.setInboxHome(() => home),
  });
  const asked = [];
  h.vscode.window.showWarningMessage = async (message, o, ...buttons) => {
    asked.push([message, (o && o.detail) || "", buttons]);
    return ask.yes(message, buttons);
  };
  h.vscode.window.showOpenDialog = async () => (ask.folder ? [{ fsPath: ask.folder }] : undefined);
  await h.ext._test.takeInbox();
  const tree = h.registered.trees.sessionlensSessionsTree;
  await tree.getChildren();
  await new Promise((r) => setTimeout(r, 20)); // the look at the storage folders at the start
  const dir = path.join(h.context.globalStorageUri.fsPath, "sessions");
  return Object.assign(h, {
    home,
    ask,
    asked,
    tree,
    common: () => ids(dir),
    run: (cmd) => h.registered.commands["sessionlens." + cmd](),
    setting: () => h.config.global["sessionlens.storageFolders"],
    rows: async () => (await tree.getChildren()).filter((r) => r.contextValue === "sessionlensStorage"),
    listed: async () => (await tree.getChildren()).flatMap((r) => (r.sessions || []).map((s) => s.id)).sort(),
  });
}
const first = (items) => items[0];
const yes = (message, buttons) => buttons[0];

test("Storage folder…: asks how many go where, then writes the setting and moves them", async () => {
  const h = await open([SHOP]);
  const keep = tmp("sl-keep-");
  Object.assign(h.ask, { pick: first, folder: keep });
  await h.run("chooseStorage"); // the question is not answered
  assert.equal(h.asked.length, 1);
  assert.equal(h.asked[0][0], `SessionLens: keep the sessions in ${keep}?`);
  assert.match(h.asked[0][1], /^2 sessions will be moved there, and new ones of the project go there too\. What a session's result tells an orchestrator/);
  assert.deepEqual([h.setting(), h.common(), fs.readdirSync(keep)], [undefined, ["api", "map", "shop", "wt"], []], "nothing written, nothing moved");

  h.ask.yes = yes;
  await h.run("chooseStorage");
  assert.deepEqual(h.setting(), { [SHOP]: keep });
  assert.deepEqual(
    [h.common(), ids(storeDir(keep))],
    [
      ["api", "map"],
      ["shop", "wt"],
    ],
  );
  assert.match(h.calls.info.join("\n"), /2 sessions moved to /);
  assert.deepEqual([await h.listed(), await h.rows()], [["shop", "wt"], []], "the list is as before");

  // a session made here goes there, and the panel reads and saves it as any other
  const sb = await openPage(h);
  await sb.ready();
  const put = await sb.window.__slSessionPut(session("new", SHOP), {});
  assert.equal(put.ok, true, JSON.stringify(put));
  assert.ok(ids(storeDir(keep)).includes("new") && !h.common().includes("new"));
  assert.equal((await sb.window.__slSessionGet("shop")).session.name, "shop");
  sb.close();

  // another window of the editor finds them by the setting
  const other = await open([SHOP], { storageFolders: h.setting() }, { storageDir: h.context.globalStorageUri.fsPath });
  assert.deepEqual(await other.listed(), ["new", "shop", "wt"]);
});

test("Back to the common storage", async () => {
  const keep = tmp("sl-keep-");
  const h = await open([SHOP], { storageFolders: { [SHOP]: keep, [API]: keep } });
  h.ask.yes = yes;
  await h.run("moveToStorage");
  assert.deepEqual(ids(storeDir(keep)), ["shop", "wt"], "those this window shows");
  h.ask.pick = (items) => items.find((i) => i.back);
  await h.run("chooseStorage");
  assert.deepEqual([h.common(), ids(storeDir(keep)), h.setting()], [["api", "map", "shop", "wt"], [], { [API]: keep }]);
  assert.match(h.asked.at(-1)[1], /^2 sessions will be moved from /);
});

test("the whole group into one folder", async () => {
  const keep = tmp("sl-keep-");
  const h = await open([SHOP], { sessionsScope: "group", projectGroups: { Shop: [SHOP, MAP] } });
  Object.assign(h.ask, { pick: (items) => items[1], folder: keep, yes });
  await h.run("chooseStorage");
  assert.deepEqual(h.setting(), { [SHOP]: keep, [MAP]: keep });
  assert.deepEqual([h.common(), ids(storeDir(keep))], [["api"], ["map", "shop", "wt"]]);
});

test("the setting changed by hand moves nothing; the list says so, and Move… asks first", async () => {
  const keep = tmp("sl-keep-");
  const h = await open([SHOP]);
  h.setConfig("sessionlens.storageFolders", { [SHOP]: keep, [API]: keep });
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(h.common().length, 4);
  const [row] = await h.rows();
  assert.deepEqual(
    [row.label, row.description, row.command.command],
    ["2 sessions not in the storage folder of the project", "Move…", "sessionlens.moveToStorage"],
  );
  await h.run("moveToStorage");
  assert.equal(h.common().length, 4, "not answered");
  h.ask.yes = yes;
  await h.run("moveToStorage");
  assert.equal(h.asked.at(-1)[0], `SessionLens: move 2 sessions to ${keep}?`);
  assert.deepEqual([h.common(), ids(storeDir(keep)), await h.rows()], [["api", "map"], ["shop", "wt"], []]);
});

test("the setting taken out by hand: the sessions there are not forgotten", async () => {
  const keep = tmp("sl-keep-");
  const h = await open([SHOP], { storageFolders: { [SHOP]: keep } });
  h.ask.yes = yes;
  await h.run("moveToStorage");
  h.setConfig("sessionlens.storageFolders", {});
  await new Promise((r) => setTimeout(r, 50));
  assert.deepEqual(await h.listed(), []);
  const [row] = await h.rows();
  assert.deepEqual([row.label, row.description, row.command.command], ["Sessions in a folder no longer in the setting", keep, "sessionlens.bringBackStorage"]);
  // also after a restart
  const later = await open(
    [SHOP],
    {},
    { storageDir: h.context.globalStorageUri.fsPath, state: { storageFoldersSeen: h.context.globalState.get("storageFoldersSeen") } },
  );
  assert.equal((await later.rows()).length, 1);
  later.ask.yes = yes;
  await later.run("bringBackStorage");
  assert.deepEqual([later.common(), ids(storeDir(keep)), await later.rows()], [["api", "map", "shop", "wt"], [], []]);
  assert.deepEqual(await later.listed(), ["shop", "wt"]);
  assert.deepEqual(later.context.globalState.get("storageFoldersSeen"), []);
});

test("the folder is not there: said in the list; nothing is saved elsewhere; an orchestrator's session waits", async () => {
  const keep = path.join(tmp("sl-disk-"), "vault");
  const h = await open([SHOP], { storageFolders: { [SHOP]: keep } });
  const [row] = await h.rows();
  assert.deepEqual([row.label, row.description, row.command.command], ["Storage folder not available", keep, "sessionlens.checkStorage"]);
  const sb = await openPage(h);
  await sb.ready();
  const put = await sb.window.__slSessionPut(session("new", SHOP), {});
  assert.match(put.error, /storage folder of this project is not available/);
  assert.ok(!h.common().includes("new"));
  sb.close();
  fs.mkdirSync(Inbox.inboxDir(h.home), { recursive: true });
  Inbox.put(h.home, {
    name: "handed",
    profile: "qa-ts",
    text: JSON.stringify({ type: "user", message: { role: "user", content: "Go" } }) + "\n",
    folder: SHOP,
  });
  assert.equal((await h.ext._test.takeInbox("test", Date.now() + 3600000)).length, 0);
  assert.equal(fs.readdirSync(Inbox.inboxDir(h.home)).filter((f) => f.endsWith(".json")).length, 1, "waits, not set aside");
  // the window of another project goes on as before
  const other = await open([API], { storageFolders: { [SHOP]: keep } });
  const page = await openPage(other);
  await page.ready();
  assert.equal((await page.window.__slSessionPut(session("else", API), {})).ok, true);
  assert.ok(other.common().includes("else"));
  page.close();
  // the disk is back: found at the next look, without a click
  fs.mkdirSync(keep);
  const [made] = await h.ext._test.takeInbox();
  assert.ok(ids(storeDir(keep)).includes(made.id));
  // the sessions from before can be moved now, and the row of the missing folder is gone
  assert.deepEqual(
    (await h.rows()).map((r) => r.command.command),
    ["sessionlens.moveToStorage"],
  );
});

test("Back is refused while the folder is not there", async () => {
  const keep = path.join(tmp("sl-disk-"), "vault");
  const h = await open([SHOP], { storageFolders: { [SHOP]: keep } });
  Object.assign(h.ask, { pick: (items) => items.find((i) => i.back), yes });
  await h.run("chooseStorage");
  assert.match(h.calls.error.join("\n"), /is not available\. Its sessions can be moved back when it is\./);
  assert.deepEqual(h.setting(), { [SHOP]: keep });
});

test("Add to this project takes the session to the project's storage folder", async () => {
  const keep = tmp("sl-keep-");
  const h = await open([SHOP], { storageFolders: { [SHOP]: keep } });
  await h.run("showAllProjects");
  const item = (await h.tree.getChildren()).flatMap((g) => g.sessions || []).find((s) => s.id === "api");
  await h.registered.commands["sessionlens.addToProject"](h.tree.toItem(item));
  // it ran in api, which has no folder of its own: the project it was added to decides
  assert.deepEqual(ids(storeDir(keep)), ["api"]);
});

test("the extension's own storage, a folder in the project, no folder open, a setting that cannot be written", async () => {
  const h = await open([SHOP]);
  Object.assign(h.ask, { pick: first, folder: h.context.globalStorageUri.fsPath, yes });
  await h.run("chooseStorage");
  assert.match(h.calls.error.join("\n"), /the extension's own storage/);
  assert.equal(h.setting(), undefined);
  h.ask.yes = () => undefined;
  h.ask.folder = path.join(SHOP, ".sessions");
  await h.run("chooseStorage");
  assert.match(h.asked.at(-1)[1], /inside the project: keep it out of the repository/);

  const none = await open([]);
  await none.run("chooseStorage");
  assert.match(none.calls.info.join("\n"), /open the project's folder first/);

  const locked = await open([SHOP], {}, { configFails: true });
  const keep = tmp("sl-keep-");
  Object.assign(locked.ask, { pick: first, folder: keep, yes });
  await locked.run("chooseStorage");
  assert.match(locked.calls.error.join("\n"), /could not be saved in the settings\. Nothing was moved\./);
  assert.deepEqual([locked.common().length, fs.readdirSync(keep)], [4, []]);
});

test("a setting written by hand: what is not a folder for a folder is left out", async () => {
  for (const storageFolders of [null, [], "x", { [SHOP]: 1 }, { [SHOP]: "relative" }, { shop: "/tmp/x" }, { [SHOP]: "" }]) {
    const h = await open([SHOP], { storageFolders });
    assert.deepEqual([await h.rows(), await h.listed()], [[], ["shop", "wt"]], JSON.stringify(storageFolders));
  }
});
