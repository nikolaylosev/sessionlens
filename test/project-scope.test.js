"use strict";
/* A window shows the sessions of the project open in it (0.8.5): whose a session is (the folder its agent worked in, the
   one it came in with), the row that says how many are hidden, Show all projects and back, Add to this project, the
   groups, and a deletion that takes only what the window shows. Before, every window showed and deleted the sessions of
   all projects. The host with the fake vscode module, and the real panel for the question. Made-up sessions. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { bootHost, openPage } = require("./host-panel");
const Inbox = require("../media/inbox.js");
const { cursorProjectSlug } = require("../cli.js");

const tmp = (name) => fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), name)));
const SHOP = path.join(tmp("sl-scope-"), "shop");
const API = path.join(tmp("sl-scope-"), "api");
const session = (id, extra = {}) =>
  Object.assign(
    { id, name: id, task: "", profile: "qa-ts", created: "2026-10-07T09:00:00.000Z", events: [], findings: [], verdicts: {}, agent: "claude-code" },
    extra,
  );
const settings = { profile: "qa-ts", rulesTarget: "claude", provider: "local", model: "m", modelPool: [], defaultModelId: null, lint: false };

async function open(sessions, dirs, opts = {}) {
  const home = opts.home || tmp("sl-scope-home-");
  const h = bootHost({
    storageDir: opts.storageDir,
    workspaceState: opts.workspaceState,
    globalState: { settings, ...(opts.storageDir ? { storageVersion: 2 } : { sessions: Object.fromEntries(sessions.map((s) => [s.id, s])) }), ...opts.state },
    vscode: {
      workspaceFolders: dirs.map((d) => ({ name: path.basename(d), uri: { scheme: "file", fsPath: d } })),
      config: { global: { "sessionlens.sessionsGroupBy": opts.by || "profile" } },
      warningAnswer: opts.warningAnswer,
      inputBoxAnswer: opts.inputBoxAnswer,
      quickPickAnswer: opts.quickPickAnswer,
    },
    beforeActivate: (ext) => ext._test.setInboxHome(() => home),
  });
  await h.ext._test.takeInbox();
  const tree = h.registered.trees.sessionlensSessionsTree;
  await tree.getChildren(); // the store is open
  return Object.assign(h, {
    home,
    tree,
    run: (cmd, ...args) => h.registered.commands["sessionlens." + cmd](...args),
    keys: () => h.calls.commands.filter((c) => c[0] === "setContext" && c[1] === "sessionlens.projectScope").map((c) => c[2]),
    stored: () =>
      h.ext._test
        .store()
        .list()
        .map((m) => m.id)
        .sort(),
  });
}
// the rows without children as text, the groups as [label, ids]
async function shown(h) {
  const out = [];
  for (const g of await h.tree.getChildren()) out.push(g.sessions ? [g.label, g.sessions.map((s) => s.id).sort()] : `${g.label} | ${g.description || ""}`);
  return out;
}

test("the project's sessions: its folder, one inside or around it, a Cursor folder name, the folder it came in with", async () => {
  const all = [
    session("same", { project: SHOP }),
    session("worktree", { project: path.join(SHOP, ".claude", "worktrees", "a1") }),
    session("cursor", { agent: "cursor", project: cursorProjectSlug(SHOP) }),
    session("handed", { project: "/private/tmp/wt-1", folder: SHOP }),
    session("other", { project: API }),
    session("sibling", { project: SHOP + "-2" }),
    session("cursor2", { agent: "cursor", project: cursorProjectSlug(SHOP + "-2") }),
    session("home", { project: os.homedir() }),
    session("text", { agent: "text", project: "" }),
    session("demo-login-tests", { project: "" }),
  ];
  const h = await open(all, [SHOP]);
  assert.deepEqual(await shown(h), [
    "shop | 4 in other projects — Show all",
    ["qa-ts", ["cursor", "demo-login-tests", "handed", "same", "worktree"]],
    ["No project", ["text"]],
  ]);
  // a part of the project is open: the sessions of the whole are its too; a home folder is around everything, not a project
  const part = await open([session("same", { project: SHOP }), session("home", { project: os.homedir() })], [path.join(SHOP, "qa-ts")]);
  assert.deepEqual((await shown(part))[1], ["qa-ts", ["same"]]);
  const inHome = await open([session("home", { project: os.homedir() }), session("x", { project: API })], [path.join(os.homedir(), "shop")]);
  assert.deepEqual(await shown(inHome), ["shop | 2 in other projects — Show all", "No session of this project yet | "]);
  // two folders in one window
  const two = await open(all, [SHOP, API]);
  assert.equal((await shown(two))[0], "2 folders | 3 in other projects — Show all");
});

test("no folder open: every session, as before; nothing hidden: no row", async () => {
  const all = [session("a", { project: SHOP }), session("b", { project: API }), session("text", { agent: "text" })];
  const none = await open(all, []);
  assert.deepEqual(await shown(none), [["qa-ts", ["a", "b", "text"]]]);
  assert.deepEqual(none.keys(), [], "no button");
  const own = await open([all[0]], [SHOP]);
  assert.deepEqual(await shown(own), [["qa-ts", ["a"]]]);
});

test("Show all projects and back; the choice is the workspace's", async () => {
  const h = await open([session("a", { project: SHOP }), session("b", { project: API })], [SHOP]);
  assert.deepEqual(h.keys(), ["this"]);
  const [row] = await h.tree.getChildren();
  assert.equal(row.command.command, "sessionlens.showAllProjects");
  await h.run("showAllProjects");
  assert.deepEqual(await shown(h), [["qa-ts", ["a", "b"]]]);
  assert.equal(h.context.workspaceState.get("sessionlens.scopeChoice"), "all");
  await h.run("showThisProject");
  assert.deepEqual(await shown(h), ["shop | 1 in other projects — Show all", ["qa-ts", ["a"]]]);
  assert.equal(h.context.workspaceState.get("sessionlens.scopeChoice"), undefined);
  assert.deepEqual(h.keys(), ["this", "all", "this"]);
  // the next start of a workspace where all were shown
  const later = await open([session("a", { project: SHOP }), session("b", { project: API })], [SHOP], { workspaceState: { "sessionlens.scopeChoice": "all" } });
  assert.deepEqual([await shown(later), later.keys()], [[["qa-ts", ["a", "b"]]], ["all"]]);
});

test("the filter counts and Open session… offer what the window shows", async () => {
  let offered = [];
  const h = await open([session("apple", { project: SHOP }), session("apricot", { project: API }), session("plum", { project: SHOP })], [SHOP], {
    quickPickAnswer: (items) => ((offered = items), undefined),
  });
  await h.run("openSession");
  assert.deepEqual(offered.map((i) => i.id).sort(), ["apple", "plum"]);
});

test("Add to this project: a session from a folder nothing ties to it", async () => {
  const h = await open([session("wt", { project: "/private/tmp/wt-c30" }), session("a", { project: SHOP }), session("text", { agent: "text" })], [SHOP]);
  await h.run("showAllProjects");
  const item = (await h.tree.getChildren())[0].sessions.find((s) => s.id === "wt");
  await h.run("addToProject", h.tree.toItem(item));
  assert.match(h.calls.info.join("\n"), /1 session added to "shop"/);
  await h.run("showThisProject");
  assert.deepEqual(await shown(h), [
    ["qa-ts", ["a", "wt"]],
    ["No project", ["text"]],
  ]);
  const text = (await h.tree.getChildren())[1].sessions[0];
  await h.run("addToProject", h.tree.toItem(text));
  assert.deepEqual(await shown(h), [["qa-ts", ["a", "text", "wt"]]]);
  await h.run("addToProject", h.tree.toItem(text));
  assert.match(h.calls.info.join("\n"), /already in "shop"/);
});

/* A page saves its own copy of the session, which has no folder. The sidebar's background analysis may save it at the
   same time: then with the newer rev, as a page does after a conflict. */
async function save(page, s) {
  for (let i = 0; i < 50; i++) {
    const { rev } = await page.window.__slSessionGet(s.id);
    const r = await page.window.__slSessionPut(s, { baseRev: rev });
    if (r.ok) return;
    assert.ok(r.conflict, JSON.stringify(r));
  }
  assert.fail("the session kept changing");
}

test("a session imported here is this project's too, and a page's later save does not lose that", async () => {
  const h = await open([], [SHOP]);
  const sb = await openPage(h);
  await sb.ready();
  const s = session("imported", { project: API });
  const put = await sb.window.__slSessionPut(s, {});
  assert.equal(put.ok, true, JSON.stringify(put));
  assert.deepEqual(await shown(h), [["qa-ts", ["imported"]]]);
  await save(sb, { ...s, task: "T-1" });
  const got = await sb.window.__slSessionGet("imported");
  assert.deepEqual([got.session.task, got.session.folder, got.session.project], ["T-1", SHOP, API]);
  sb.close();
  // and the window of the project it ran in shows it as well
  const api = await open([], [API], { storageDir: h.context.globalStorageUri.fsPath });
  assert.deepEqual(await shown(api), [["qa-ts", ["imported"]]]);
  // which, saving it, does not make it its own
  const page = await openPage(api);
  await page.ready();
  await save(page, { ...s, task: "T-2" });
  assert.equal((await page.window.__slSessionGet("imported")).session.folder, got.session.folder);
  page.close();
});

test("a session from the orchestrator is of the project its server runs in, wherever the agent worked", async () => {
  const h = await open([], [SHOP]);
  const text = JSON.stringify({ type: "user", cwd: "/private/tmp/wt-c35", message: { role: "user", content: "Go" } }) + "\n";
  Inbox.put(h.home, { name: "handed", profile: "qa-ts", text, folder: SHOP });
  const [made] = await h.ext._test.takeInbox();
  assert.equal(made.folder, SHOP);
  assert.deepEqual(await shown(h), [["qa-ts", [made.id]]]);
});

test("My groups: the other projects' are not shown as empty ones; rename and delete leave their sessions", async () => {
  const all = [
    session("a", { project: SHOP, group: "Review" }),
    session("b", { project: API, group: "Review" }),
    session("c", { project: API, group: "Api only" }),
    session("text", { agent: "text", group: "Review" }),
  ];
  const group = async (h, label) => (await h.tree.getChildren()).find((g) => g.label === label);
  const of = async (h, id) => (await h.ext._test.store().get(id)).session.group;
  const h = await open(all, [SHOP], { by: "custom", inputBoxAnswer: "Done" });
  // the list of groups has both, and one made empty
  fs.writeFileSync(path.join(h.context.globalStorageUri.fsPath, "groups.json"), JSON.stringify({ groups: ["Review", "Api only", "Later"] }));
  assert.deepEqual(await shown(h), ["shop | 2 in other projects — Show all", ["Later", []], ["Review", ["a", "text"]]]);
  await h.run("renameGroup", await group(h, "Review"));
  assert.deepEqual([await of(h, "a"), await of(h, "b")], ["Done", "Review"]);
  const d = await open(all, [SHOP], { by: "custom", warningAnswer: "Delete group" });
  await d.run("deleteGroup", await group(d, "Review"));
  assert.deepEqual([await of(d, "a"), await of(d, "b")], [undefined, "Review"]);
});

test("Delete everything in Settings takes what the window shows and keeps the other projects' sessions", async () => {
  const all = [
    session("a", { project: SHOP }),
    session("text", { agent: "text" }),
    session("b", { project: API, group: "From orchestrator", inbox: { id: "bbbb-1" } }),
  ];
  const state = { calibLog: [{ at: "2026-10-01", rules: [] }], external: [{ check: "weak_assert", verdict: "fp" }] };
  const h = await open(all, [SHOP], { state });
  fs.mkdirSync(Inbox.inboxDir(h.home), { recursive: true });
  const sb = await openPage(h);
  await sb.ready();
  const click = async (yes) => {
    sb.document.querySelector("#s-reset-all").click();
    const dlg = () => sb.document.querySelector(".sl-modal-box");
    for (const t = Date.now(); !dlg(); await new Promise((r) => setTimeout(r, 10))) assert.ok(Date.now() - t < 3000, "no question");
    const text = dlg().querySelector(".sl-modal-msg").textContent;
    const status = sb.document.querySelector("#s-reset-status");
    status.textContent = "";
    dlg()
      .querySelector(yes ? "button.btn:not(.ghost)" : "button.ghost")
      .click();
    // a deletion ends with its status line; a cancel leaves no sign, so it gets a moment to do what it should not
    if (!yes) await new Promise((r) => setTimeout(r, 200));
    else for (const t = Date.now(); !status.textContent; await new Promise((r) => setTimeout(r, 10))) assert.ok(Date.now() - t < 10000, "not deleted");
    return text;
  };
  assert.match(await click(false), /Delete the sessions this window shows \(shop: 2\)\? The sessions of other projects \(1\)/);
  assert.deepEqual(h.stored(), ["a", "b", "text"], "Cancel");
  await click(true);
  assert.deepEqual(h.stored(), ["b"]);
  assert.equal(Inbox.stateOf(h.home, "bbbb-1"), null, "the orchestrator is not told its session was deleted");
  assert.equal((await sb.window.__slSessionList()).items.length, 1);
  assert.equal(h.context.globalState.get("calibLog").length, 1, "what all projects share stays");

  // every project shown: everything, as before
  await h.run("showAllProjects");
  assert.match(await click(true), /Delete all sessions and all calibration history\?/);
  assert.deepEqual(h.stored(), []);
  assert.equal(h.context.globalState.get("calibLog").length, 0);
  sb.close();
});
