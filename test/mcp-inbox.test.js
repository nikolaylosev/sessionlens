"use strict";
/* The orchestrator's inbox and the verdicts' counts (exp/mcp, PR 2, decided 29.11): media/inbox.js on its own (an item
   taken once by one editor, a broken one kept apart, one left by an editor that stopped put back); the host under the
   fake "vscode" with the real panel (an item becomes a session of the group "From orchestrator", which the sidebar
   analyzes; the counts of the verdicts go to ~/.sessionlens/verdicts/<editor>.json while the inbox folder exists; the
   setting turns both off); and the server's side (toPanel puts the session in the inbox; without --verdicts the
   editors' counts calibrate, read again at each call). Made-up sessions only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { root } = require("./helpers");
const { bootHost, openPage } = require("./host-panel");

const Inbox = require(path.join(root, "media", "inbox.js"));
const { createServer } = require(path.join(root, "cli", "lib", "mcp.js"));
const { readVerdicts } = require(path.join(root, "cli", "lib", "verdicts.js"));

const J = JSON.stringify;
const tmp = (name) => fs.mkdtempSync(path.join(os.tmpdir(), name));
async function until(fn, ms = 10000) {
  for (const t = Date.now(); !fn();) {
    if (Date.now() - t > ms) throw new Error("timed out");
    await new Promise((r) => setTimeout(r, 20));
  }
}
const CODE =
  "import { test, expect } from '@playwright/test';\ntest('R1: adds a todo', async ({ page }) => {\n  await page.goto('/');\n  await page.waitForTimeout(2000);\n  await expect(page.getByTestId('todo-title')).toHaveText(['Milk']);\n});\n";
const tool = (id, name, input, result) => [
  J({ type: "assistant", message: { role: "assistant", content: [{ type: "tool_use", id, name, input }] } }),
  J({ type: "user", message: { role: "user", content: [{ type: "tool_result", tool_use_id: id, content: result }] } }),
];
// a test with a fixed wait: sleep_or_skip_added, high
const LOG = [
  J({ type: "user", message: { role: "user", content: "Write a test for adding a todo" } }),
  ...tool("t1", "Write", { file_path: "tests/todo.spec.ts", content: CODE }, "ok"),
  ...tool("t2", "Bash", { command: "npx playwright test" }, "  1 passed (1.2s)\n"),
].join("\n");
const ls = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).sort() : []);

test("media/inbox.js: an item is taken once, by one editor; a broken one is kept apart; a stopped editor's is put back", () => {
  const home = tmp("sl-inbox-");
  const dir = Inbox.inboxDir(home);
  const a = Inbox.put(home, { name: "a", profile: "qa-ts", text: LOG });
  assert.deepEqual(ls(dir), [a.id + ".json"], "written whole: no temporary file left");
  const first = Inbox.claim(home, "vscode-1");
  assert.equal(first.length, 1);
  assert.equal(first[0].item.name, "a");
  assert.equal(first[0].item.schema, Inbox.ITEM);
  assert.deepEqual(ls(dir), [`${a.id}.vscode-1.taken`]);
  // the other editor finds nothing: the rename is the lock
  assert.deepEqual(Inbox.claim(home, "cursor-2"), []);
  Inbox.done(first[0].file);
  assert.deepEqual(ls(dir), []);

  // not an item of ours, or no text: <id>.bad, not taken again
  fs.writeFileSync(path.join(dir, "zzzz-1.json"), "{not json");
  fs.writeFileSync(path.join(dir, "zzzz-2.json"), J({ schema: Inbox.ITEM, profile: "qa-ts" }));
  fs.writeFileSync(path.join(dir, "notes.txt"), "kept as it is");
  assert.deepEqual(Inbox.claim(home, "vscode-1"), []);
  assert.deepEqual(ls(dir), ["notes.txt", "zzzz-1.bad", "zzzz-2.bad"]);

  // taken by a process that is gone: back after a minute, not before
  const b = Inbox.put(home, { name: "b", profile: "qa-ts", text: LOG });
  const gone = path.join(dir, `${b.id}.vscode-999999999.taken`);
  fs.renameSync(b.file, gone);
  assert.deepEqual(Inbox.claim(home, "cursor-2"), [], "less than a minute");
  const later = Inbox.claim(home, "cursor-2", Date.now() + Inbox.STALE_MS + 1000);
  assert.deepEqual(
    later.map((x) => x.item.name),
    ["b"],
  );
  Inbox.done(later[0].file);
  // a live process keeps its own
  const c = Inbox.put(home, { name: "c", profile: "qa-ts", text: LOG });
  fs.renameSync(c.file, path.join(dir, `${c.id}.vscode-${process.pid}.taken`));
  assert.deepEqual(Inbox.claim(home, "cursor-2", Date.now() + Inbox.STALE_MS + 1000), []);
});

test("the counts file: --verdicts reads it with verdicts.json files, adding them up", () => {
  const home = tmp("sl-counts-");
  Inbox.writeCounts(home, "vscode", { weak_assert: { formal: { total: 5, ok: 3, fp: 1 } } }, 4);
  Inbox.writeCounts(home, "cursor", { weak_assert: { formal: { total: 2, ok: 0, fp: 2 } }, magic_number: { lint: { total: 1, ok: 1, fp: 0 } } }, 3);
  const dir = Inbox.verdictsDir(home);
  fs.writeFileSync(path.join(dir, "team.json"), J([{ session: "s", check: "weak_assert", source: "formal", seq: 1, message: "m", verdict: "fp" }]));
  const r = readVerdicts([dir], home);
  assert.equal(r.files, 3);
  assert.equal(r.verdicts, 8);
  assert.deepEqual(r.stats.weak_assert.formal, { total: 7, ok: 3, fp: 4 });
  assert.deepEqual(r.stats.magic_number.lint, { total: 1, ok: 1, fp: 0 });
  fs.writeFileSync(path.join(dir, "broken.json"), J({ schema: Inbox.COUNTS }));
  assert.throws(() => readVerdicts([dir], home), /holds no counts/);
});

// the host after its pass at the start, so the test's own pass is the one that takes what the test puts in
async function host(opts = {}) {
  const home = opts.home || tmp("sl-host-inbox-");
  const h = bootHost({
    vscode: Object.assign({ infoAnswer: opts.infoAnswer }, opts.vscode || {}),
    globalState: { settings: { profile: "qa-ts", rulesTarget: "claude", modelPool: [], defaultModelId: null, lint: false } },
    beforeActivate: (ext) => ext._test.setInboxHome(() => home),
  });
  await h.ext._test.takeInbox();
  return Object.assign(h, { home });
}

test("the host: an item becomes a session of the group From orchestrator, which the sidebar analyzes", async () => {
  const h = await host();
  fs.mkdirSync(Inbox.inboxDir(h.home), { recursive: true });
  const item = Inbox.put(h.home, { name: "todo test", task: "TODO-1", profile: "qa-ts", spec: "R1. A todo can be added.", text: LOG });
  const made = await h.ext._test.takeInbox();
  assert.deepEqual(
    made.map((s) => [s.name, s.task, s.group, s.profile, s.spec, s.inbox.id, s.findings.length]),
    [["todo test", "TODO-1", "From orchestrator", "qa-ts", "R1. A todo can be added.", item.id, 0]],
  );
  assert.deepEqual(ls(Inbox.inboxDir(h.home)), [], "taken and removed");
  assert.match(h.calls.info.join("\n"), /SessionLens: a session from the orchestrator, "todo test"/);
  assert.deepEqual(await h.ext._test.takeInbox(), [], "once");

  // the sidebar analyzes it in the background, as any session saved without an analysis
  const sb = await openPage(h);
  await sb.ready();
  const id = made[0].id;
  await until(() => sb.sent.some((m) => m.type === "session:put" && m.payload.session.id === id));
  const put = sb.sent.filter((m) => m.type === "session:put" && m.payload.session.id === id).pop().payload.session;
  assert.ok(
    put.findings.some((f) => f.check === "sleep_or_skip_added"),
    J(put.findings.map((f) => f.check)),
  );
  assert.equal(put.group, "From orchestrator");
  assert.equal(put.specParsed.n, 1, "with the specification the orchestrator gave");
  sb.close();

  // what cannot be imported is kept apart, with the reason in the Output channel
  const bad = Inbox.put(h.home, { name: "x", profile: "qa-nope", text: LOG });
  assert.deepEqual(await h.ext._test.takeInbox(), []);
  assert.deepEqual(ls(Inbox.inboxDir(h.home)), [bad.id + ".bad"]);
});

test("the host: Open in the message opens the session's tab", async () => {
  const asked = [];
  const h = await host({
    infoAnswer: "Open",
    vscode: {
      createWebviewPanel: (type, title) => {
        asked.push([type, title]);
        throw new Error("no tab in tests");
      },
    },
  });
  Inbox.put(h.home, { name: "to open", profile: "qa-ts", text: LOG });
  const made = await h.ext._test.takeInbox();
  await until(() => asked.length);
  assert.equal(made.length, 1);
  assert.deepEqual(asked, [["sessionlensSession", "to open"]]);
  // without the click, no tab
  const quiet = [];
  const q = await host({ vscode: { createWebviewPanel: (t, title) => quiet.push(title) } });
  Inbox.put(q.home, { name: "left alone", profile: "qa-ts", text: LOG });
  assert.equal((await q.ext._test.takeInbox()).length, 1);
  await new Promise((r) => setTimeout(r, 50));
  assert.deepEqual(quiet, []);
});

test("the host: the counts of the verdicts, while the inbox folder exists; none without it; the setting turns both off", async () => {
  const h = await host();
  assert.equal(await h.ext._test.writeVerdictCounts(), null, "no inbox folder: no file");
  assert.ok(!fs.existsSync(Inbox.verdictsDir(h.home)));
  fs.mkdirSync(Inbox.inboxDir(h.home), { recursive: true });
  // a verdict given in the panel: the session's summary counts it
  const sb = await openPage(h);
  await sb.ready();
  Inbox.put(h.home, { name: "judged", profile: "qa-ts", text: LOG });
  const [s] = await h.ext._test.takeInbox();
  // analyzed by the sidebar and written: the store's copy has the findings
  let got = null;
  for (const t = Date.now(); !(got && got.session && got.session.findings.length);) {
    if (Date.now() - t > 10000) throw new Error("timed out");
    await new Promise((r) => setTimeout(r, 20));
    got = await sb.window.__slSessionGet(s.id);
  }
  const session = got.session;
  const f = session.findings.find((x) => x.check === "sleep_or_skip_added");
  session.verdicts = { [sb.window.Lens.fkey(f)]: { v: "fp", note: "" } };
  const r = await sb.window.__slSessionPut(session, { baseRev: got.rev });
  assert.equal(r.ok, true, J(r));
  // the demo session's verdicts are about a made-up session: not counted, as on the Calibration tab
  const demo = JSON.parse(JSON.stringify(session));
  demo.id = "demo-login-tests";
  demo.verdicts = { [sb.window.Lens.fkey(f)]: { v: "ok", note: "" } };
  assert.equal((await sb.window.__slSessionPut(demo, {})).ok, true);
  sb.close();
  // verdicts imported without a session of their own count too
  await h.context.globalState.update("external", [{ check: "weak_assert", source: "formal", message: "m", verdict: "ok" }]);
  const file = await h.ext._test.writeVerdictCounts();
  assert.equal(path.basename(file), "vscode.json");
  const c = JSON.parse(fs.readFileSync(file, "utf8"));
  assert.equal(c.schema, Inbox.COUNTS);
  assert.equal(c.stats[f.check][f.source].fp, 1);
  assert.deepEqual(c.stats.weak_assert.formal, { total: 1, ok: 1, fp: 0 });
  assert.equal(c.verdicts, 2);
  assert.ok(!/waitForTimeout|todo/.test(JSON.stringify(c)), "numbers and check names, no finding's text");

  // off: nothing taken, nothing written
  const off = await host({ vscode: { config: { global: { "sessionlens.orchestratorInbox": false } } } });
  fs.mkdirSync(Inbox.inboxDir(off.home), { recursive: true });
  Inbox.put(off.home, { name: "left", profile: "qa-ts", text: LOG });
  assert.deepEqual(await off.ext._test.takeInbox(), []);
  assert.equal(ls(Inbox.inboxDir(off.home)).length, 1);
  assert.equal(await off.ext._test.writeVerdictCounts(), null);
});

test("the server: toPanel sends the log with its subagents joined, as the panel would import the file", async () => {
  const home = tmp("sl-server-sub-");
  const cwd = tmp("sl-server-sub-cwd-");
  const line = (o) => J(o);
  const SUB = { isSidechain: true, agentId: "abc" };
  const SESSION = [
    line({ type: "user", message: { role: "user", content: "Write the tests" } }),
    line({
      type: "assistant",
      message: { role: "assistant", content: [{ type: "tool_use", id: "a1", name: "Agent", input: { subagent_type: "x", prompt: "Write them" } }] },
    }),
    line({ type: "user", message: { role: "user", content: [{ type: "tool_result", tool_use_id: "a1", content: "Done" }] } }),
  ].join("\n");
  const SUBAGENT = [
    line({ type: "user", ...SUB, message: { role: "user", content: "Write them" } }),
    line({
      type: "assistant",
      ...SUB,
      message: { role: "assistant", content: [{ type: "tool_use", id: "w1", name: "Write", input: { file_path: "tests/a.spec.ts", content: CODE } }] },
    }),
    line({ type: "user", ...SUB, message: { role: "user", content: [{ type: "tool_result", tool_use_id: "w1", content: "ok" }] } }),
  ].join("\n");
  fs.writeFileSync(path.join(cwd, "s.jsonl"), SESSION);
  fs.mkdirSync(path.join(cwd, "s", "subagents"), { recursive: true });
  fs.writeFileSync(path.join(cwd, "s", "subagents", "agent-abc.jsonl"), SUBAGENT);
  const s = createServer({ cwd, home, profile: "qa-ts" });
  await s.handle({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "submit_session", arguments: { path: "s.jsonl", toPanel: true } } });
  const [item] = Inbox.claim(home, "test-1");
  assert.ok(item.item.text.includes("waitForTimeout"), "the subagent's steps are in it");
  assert.ok(item.item.text.length > SESSION.length);
});

test("the server: toPanel puts one session in the inbox; the editors' counts calibrate at each call", async () => {
  const home = tmp("sl-server-inbox-");
  const cwd = tmp("sl-server-cwd-");
  fs.writeFileSync(path.join(cwd, "a.jsonl"), LOG);
  const s = createServer({ cwd, home, profile: "qa-ts" });
  const call = async (args) => (await s.handle({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "submit_session", arguments: args } })).result;
  const r = (await call({ path: "a.jsonl", toPanel: true, task: "TODO-1", spec: "R1. A todo can be added." })).structuredContent;
  const [item] = Inbox.claim(home, "test-1");
  assert.equal(r.panel.inbox, item.id);
  assert.deepEqual([item.item.name, item.item.task, item.item.profile, item.item.spec], ["a.jsonl", "TODO-1", "qa-ts", "R1. A todo can be added."]);
  assert.equal(item.item.text, LOG, "the log as the panel would import it");
  assert.equal((await call({ text: LOG })).structuredContent.panel, undefined, "without toPanel, nothing goes there");
  assert.equal(ls(Inbox.inboxDir(home)).filter((n) => n.endsWith(".json")).length, 0);
  fs.mkdirSync(path.join(cwd, "runs"));
  fs.writeFileSync(path.join(cwd, "runs", "b.jsonl"), LOG);
  assert.match((await call({ path: "runs", toPanel: true })).content[0].text, /toPanel is for one session/);
  assert.equal((await call({ text: LOG, toPanel: "yes" })).content[0].text, "toPanel is true or false");

  // no --verdicts: the counts in ~/.sessionlens/verdicts, read again at each call
  assert.equal((await call({ text: LOG })).structuredContent.calibration, null);
  const fp = { sleep_or_skip_added: { lint: { total: 25, ok: 0, fp: 25 } } };
  Inbox.writeCounts(home, "vscode", fp, 25);
  const calibrated = (await call({ text: LOG })).structuredContent;
  assert.deepEqual(calibrated.calibration, { verdicts: 25, files: 1, from: Inbox.verdictsDir(home) });
  assert.deepEqual(calibrated.findings, [], "switched off by the team's verdicts");
  assert.equal(calibrated.hidden[0].check, "sleep_or_skip_added");
  // the folder gone: no calibration at the next call, not the last one read
  fs.rmSync(Inbox.verdictsDir(home), { recursive: true });
  const after = (await call({ text: LOG })).structuredContent;
  assert.equal(after.calibration, null);
  assert.equal(after.findings[0].check, "sleep_or_skip_added");
  // --verdicts given: that, and not the folder
  const given = createServer({ cwd, home, profile: "qa-ts", calib: { stats: {}, verdicts: 0, files: 0 } });
  const g = (await given.handle({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "submit_session", arguments: { text: LOG } } })).result
    .structuredContent;
  assert.equal(g.findings[0].check, "sleep_or_skip_added");
});
