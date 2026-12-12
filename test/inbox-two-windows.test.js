"use strict";
/* Two windows of one editor and the orchestrator's inbox (0.8.5). They share the session store and take items from one
   inbox. On 12 Dec 2026 the owner had two open: the window of another project took the session and showed the message,
   the one the owner worked in did not list it for a minute, and it dropped the orchestrator's suggestions, as its own
   list had no such session. Now a window takes the sessions of its project first, a window reads what another one
   wrote, and suggestions wait for their session. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { root } = require("./helpers");
const { bootHost, openPage } = require("./host-panel");

const Inbox = require(path.join(root, "media", "inbox.js"));
const { createServer } = require(path.join(root, "cli", "lib", "mcp.js"));

const J = JSON.stringify;
const tmp = (name) => fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), name)));
const folder = (dir) => ({ uri: { scheme: "file", fsPath: dir } });
const CODE =
  "import { test, expect } from '@playwright/test';\ntest('R1: adds a todo', async ({ page }) => {\n  await page.waitForTimeout(2000);\n  await expect(page.getByTestId('todo')).toHaveText(['Milk']);\n});\n";
const log = (cwd) =>
  [
    J({ type: "user", ...(cwd ? { cwd } : {}), message: { role: "user", content: "Write a test" } }),
    J({
      type: "assistant",
      message: { role: "assistant", content: [{ type: "tool_use", id: "t1", name: "Write", input: { file_path: "tests/todo.spec.ts", content: CODE } }] },
    }),
    J({ type: "user", message: { role: "user", content: [{ type: "tool_result", tool_use_id: "t1", content: "ok" }] } }),
  ].join("\n");

/* One home, one store, and the windows open on it: open(dir…) is a window with those folders. */
function desk() {
  const home = tmp("sl-desk-home-"),
    storageDir = tmp("sl-desk-store-");
  fs.mkdirSync(Inbox.inboxDir(home), { recursive: true });
  const open = async (...dirs) => {
    const h = bootHost({
      storageDir,
      vscode: { workspaceFolders: dirs.map(folder), config: { global: { "sessionlens.minGapMs": 0 } } },
      beforeActivate: (ext) => ext._test.setInboxHome(() => home),
    });
    await h.ext._test.takeInbox();
    return Object.assign(h, {
      take: (later = 0) => h.ext._test.takeInbox("test", Date.now() + later),
      list: () =>
        h.ext._test
          .store()
          .list()
          .map((m) => m.name),
    });
  };
  return { home, open };
}
const call = async (s, name, args) =>
  (await s.handle({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } })).result.structuredContent;
const suggestion = (key) => ({ key, variants: [{ verdict: "false", reason: "an animation", evidence: { seq: 1, quote: "waitForTimeout(2000)" } }] });
const said = (h) => h.calls.info.filter((m) => /from the orchestrator/.test(m));

test("a window takes the sessions of its project; another one leaves them to it, then takes what nobody took", async () => {
  const { home, open } = desk();
  const shop = tmp("sl-shop-"),
    other = tmp("sl-other-");
  const [w1, w2] = [await open(other), await open(shop)];
  const s = createServer({ cwd: shop, home, profile: "qa-ts" });
  await call(s, "submit_session", { text: log(), name: "first", toPanel: true });
  assert.deepEqual(await w1.take(), [], "the other project's window leaves it");
  assert.equal(fs.readdirSync(Inbox.inboxDir(home)).filter((f) => f.endsWith(".json")).length, 1, "still waiting, under its name");
  assert.deepEqual(
    (await w2.take()).map((x) => x.name),
    ["first"],
  );
  assert.deepEqual([said(w1).length, said(w2).length], [0, 1], "the message is in the project's window");

  // the project's window is closed: any window takes it after half a minute
  await call(s, "submit_session", { text: log(), name: "second", toPanel: true });
  assert.deepEqual(await w1.take(20000), []);
  assert.deepEqual(
    (await w1.take(31000)).map((x) => x.name),
    ["second"],
  );
});

test("whose an item is: the server's folder, the session's, a folder inside or around the one open", async () => {
  const { home, open } = desk();
  const shop = tmp("sl-shop-");
  const w = await open(path.join(shop, "qa-ts"));
  const put = (more, cwd) => Inbox.put(home, { name: "x", profile: "qa-ts", text: log(cwd), ...more });
  const taken = async () => (await w.take()).length;
  put({ folder: shop });
  assert.equal(await taken(), 1, "a folder of the project is open");
  put({ folder: path.join(shop, "qa-ts", "tests") });
  assert.equal(await taken(), 1, "the server started inside the open folder");
  put({ folder: "/srv/elsewhere" }, path.join(shop, "qa-ts"));
  assert.equal(await taken(), 1, "the session ran in the open folder");
  put({}, path.join(shop, "qa-ts"));
  assert.equal(await taken(), 1, "an older server names no folder: the session's");
  put({});
  assert.equal(await taken(), 1, "nothing says whose it is: at once, as before");
  put({ folder: shop + "-2" });
  put({}, "/srv/elsewhere");
  assert.equal(await taken(), 0, "another project's");
  // a window with no folder open takes none of them at once either
  const empty = await open();
  assert.equal((await empty.take()).length, 0);
  assert.equal((await empty.take(31000)).length, 2);
});

test("suggestions for a session another window took are put into it, not dropped", async () => {
  const { home, open } = desk();
  const shop = tmp("sl-shop-");
  const [w1, w2] = [await open(shop), await open(tmp("sl-other-"))];
  const s = createServer({ cwd: shop, home, profile: "qa-ts" });
  const sub = await call(s, "submit_session", { text: log(), name: "first", toPanel: true });
  const [made] = await w1.take();
  const key = sub.findings.find((f) => f.check === "sleep_or_skip_added").key;
  await call(s, "suggest_verdicts", { id: sub.panel.inbox, findings: [suggestion(key)] });
  await w2.take(); // its list was read before the session came
  assert.deepEqual(Inbox.pendingSuggestions(home), [], "taken");
  const got = await w2.ext._test.store().get(made.id);
  assert.deepEqual(
    got.session.suggest.items[key].variants.map((v) => v.by),
    ["orchestrator"],
  );
  assert.doesNotMatch(w2.calls.output.join("\n"), /dropped/);
});

test("suggestions whose session is not in the store yet wait for it; after ten minutes they go", async () => {
  const { home, open } = desk();
  const w = await open();
  const id = Inbox.put(home, { name: "x", profile: "qa-ts", text: log() }).id;
  // another window took the item and has said so, but its session is not written yet
  const [t] = Inbox.claim(home, `vscode-${process.pid}`);
  Inbox.writeResult(home, id, { state: "imported", editor: "vscode", name: "x", task: "", profile: "qa-ts", spec: "", reviewed: false, report: null });
  Inbox.done(t.file);
  Inbox.putSuggestions(home, id, [suggestion("k")]);
  await w.take();
  assert.equal(Inbox.pendingSuggestions(home).length, 1, "kept");
  await w.take(11 * 60000);
  assert.equal(Inbox.pendingSuggestions(home).length, 0);
  assert.match(w.calls.output.join("\n"), /whose session is not here, dropped/);
  // one the person deleted: at once
  Inbox.writeResult(home, id, { state: "deleted", editor: "vscode", name: "x", task: "", profile: "qa-ts", spec: "", reviewed: false, report: null });
  Inbox.putSuggestions(home, id, [suggestion("k")]);
  await w.take();
  assert.equal(Inbox.pendingSuggestions(home).length, 0);
});

test("a window lists what another one took, without coming into focus", async () => {
  const { home, open } = desk();
  const shop = tmp("sl-shop-");
  const [w1, w2] = [await open(shop), await open(tmp("sl-other-"))];
  Inbox.put(home, { name: "first", profile: "qa-ts", text: log(), folder: shop });
  await w1.take();
  assert.deepEqual(w2.list(), []);
  let drawn = 0;
  for (const tree of Object.values(w2.registered.trees)) tree.onDidChangeTreeData(() => drawn++);
  await w2.take();
  assert.deepEqual(w2.list(), ["first"]);
  assert.ok(drawn > 0, "the Sessions tree too");
  drawn = 0;
  await w2.take();
  assert.equal(drawn, 0, "nothing new: not drawn again");
  assert.equal(said(w2).length, 0, "no second message");
});

test("a note being typed in an open session stays when another window takes a session", async () => {
  const { home, open } = desk();
  const shop = tmp("sl-shop-"),
    other = tmp("sl-other-");
  const [w1, w2] = [await open(shop), await open(other)];
  Inbox.put(home, { name: "mine", profile: "qa-ts", text: log(), folder: other });
  const [mine] = await w2.take();
  const tab = await openPage(w2, { sessionId: mine.id });
  await tab.ready();
  const note = () => tab.document.querySelector("#findings .f .note");
  for (const t = Date.now(); !note(); await new Promise((r) => setTimeout(r, 20))) assert.ok(Date.now() - t < 10000, "the findings are drawn");
  note().value = "half a sent";
  const before = note();
  Inbox.put(home, { name: "theirs", profile: "qa-ts", text: log(), folder: shop });
  await w1.take();
  await w2.take();
  await new Promise((r) => setTimeout(r, 200));
  assert.deepEqual(w2.list().sort(), ["mine", "theirs"]);
  assert.equal(note(), before, "not drawn again");
  assert.equal(note().value, "half a sent");
  tab.close();
});
