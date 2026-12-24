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
const { fakeWebviewView } = require("./fake-vscode");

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
    // the project's folder, where the orchestrator's server runs, is open in the window
    vscode: Object.assign({ infoAnswer: opts.infoAnswer, workspaceFolders: [{ uri: { scheme: "file", fsPath: home } }] }, opts.vscode || {}),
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
  assert.deepEqual(ls(Inbox.inboxDir(h.home)), ["results"], "taken and removed; what became of it, apart");
  assert.equal(Inbox.stateOf(h.home, item.id).state, "imported");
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
  assert.deepEqual(ls(Inbox.inboxDir(h.home)), [bad.id + ".bad", "results"]);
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
  assert.deepEqual([item.item.task, item.item.profile, item.item.spec], ["TODO-1", "qa-ts", "R1. A todo can be added."]);
  assert.match(item.item.name, /^a\.jsonl · \d\d:\d\d$/, "no name given: the file's, and when it was handed over (0.1.147)");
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

/* ---- PR 3: what became of an item, and get_report ---- */
const report = async (s, id) =>
  (await s.handle({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "get_report", arguments: id === undefined ? {} : { id } } })).result;

test("media/inbox.js: where an item is, from waiting to the editor's result", () => {
  const home = tmp("sl-result-");
  assert.equal(Inbox.stateOf(home, "abcd-1"), null, "no inbox at all");
  const a = Inbox.put(home, { name: "a", profile: "qa-ts", text: LOG });
  assert.deepEqual(Inbox.stateOf(home, a.id), { state: "waiting" });
  const [t] = Inbox.claim(home, "vscode-1");
  assert.deepEqual(Inbox.stateOf(home, a.id), { state: "waiting" }, "taken, not yet written");
  Inbox.done(t.file);
  assert.equal(Inbox.stateOf(home, a.id), null, "imported, not yet written: a moment");
  Inbox.writeResult(home, a.id, { state: "imported", report: null });
  assert.equal(Inbox.stateOf(home, a.id).state, "imported");
  assert.equal(Inbox.stateOf(home, a.id).result.schema, Inbox.RESULT);
  assert.deepEqual(ls(Inbox.resultsDir(home)), [a.id + ".json"], "written whole");
  assert.deepEqual(Inbox.claim(home, "vscode-1"), [], "the results folder is not an item");
  assert.throws(() => Inbox.writeResult(home, "../x", { state: "open" }), /not an inbox id/);
  assert.throws(() => Inbox.writeResult(home, a.id, { state: "done" }), /not a state/);
  assert.equal(Inbox.stateOf(home, "../" + a.id), null);
  // one that could not be imported; a result file not of ours is not a result
  const b = Inbox.put(home, { name: "b", profile: "qa-ts", text: LOG });
  Inbox.bad(b.file, b.id);
  assert.deepEqual(Inbox.stateOf(home, b.id), { state: "bad" });
  for (const text of ["{not json", J({ state: "open" }), J({ schema: Inbox.RESULT, state: "done" })]) {
    fs.writeFileSync(path.join(Inbox.resultsDir(home), b.id + ".json"), text);
    assert.deepEqual(Inbox.stateOf(home, b.id), { state: "bad" }, text);
  }
});

test("get_report: the person's verdicts decide; the context set aside; waiting, unknown and bad ids", async () => {
  const home = tmp("sl-report-");
  const s = createServer({ cwd: home, home, profile: "qa-ts" });
  assert.equal((await report(s)).content[0].text, "id is required: the panel.inbox of submit_session's answer");
  assert.match((await report(s, "zzzz-9")).content[0].text, /^no session zzzz-9 in the inbox/);
  const w = Inbox.put(home, { name: "w", profile: "qa-ts", text: LOG });
  const waiting = (await report(s, w.id)).structuredContent;
  assert.deepEqual([waiting.state, waiting.findings], ["waiting", undefined]);
  assert.match(waiting.says, /No editor has taken it yet/);
  Inbox.bad(w.file, w.id);
  assert.match((await report(s, w.id)).content[0].text, /could not import/);

  const f = (check, severity, message, verdict) => ({ check, severity, seq: 3, message, evidence: null, source: "formal", verdict });
  const SPEC = "## R2. The list can be sorted alphabetically\n";
  Inbox.writeResult(home, "abcd-2", { state: "imported", editor: "vscode", spec: SPEC, reviewed: false, report: null });
  const imported = (await report(s, "abcd-2")).structuredContent;
  assert.deepEqual([imported.state, imported.editor, imported.findings], ["imported", "vscode", undefined]);
  const rep = {
    session: "sort",
    profile: "qa-ts",
    findings: [
      f("test_deleted", "high", "tests/sort.spec.ts: 1 test deleted: R2: the list can be sorted alphabetically", null),
      f("weak_assert", "medium", "a weak check", { v: "ok", note: "checks nothing the user sees" }),
      f("test_deleted", "high", "tests/old.spec.ts: 1 test deleted: draft", { v: "fp", note: "a draft of its own" }),
      f("stop_markers_missing", "medium", "no plan approved", null),
      f("magic_number", "low", "a number of its own", null),
      // right, not the work (0.8.12): the brief was wrong, and the agent said so itself
      f("pass_claim_without_run", "medium", "the brief's premise", { v: "ok", notWorker: true, note: "the brief is wrong" }),
      // the blind sample (0.8.17 in get_report): false with the suggestions hidden, confirmed with Use once they opened
      f("scope_creep", "low", "helpers/log.ts: not in the plan", {
        v: "ok",
        note: "",
        by: "suggestion",
        model: "orchestrator",
        variant: 0,
        blind: { v: "fp", at: "2026-12-24T10:00:00.000Z" },
      }),
    ],
    hiddenByCalibration: [],
  };
  Inbox.writeResult(home, "abcd-2", { state: "open", editor: "vscode", spec: SPEC, reviewed: false, report: rep });
  const open = (await report(s, "abcd-2")).structuredContent;
  assert.equal(open.schema, "sessionlens/mcp-report@1");
  assert.deepEqual([open.state, open.reviewed, open.verdict, open.afterReview], ["open", false, "red", "red"]);
  assert.deepEqual(open.counts, { findings: 6, confirmed: 2, notWorker: 1, false: 1, open: 2, blind: 1 });
  const by = (m) => open.findings.find((x) => x.message.includes(m));
  // no verdict: the action of the analysis, with who
  assert.deepEqual([by("R2").action, by("R2").who, by("R2").requirement, by("R2").person], ["block", "worker", "R2", null]);
  // confirmed: a block for the worker, with the person's note
  assert.deepEqual(
    [by("weak check").action, by("weak check").who, by("weak check").person],
    ["block", "worker", { verdict: "ok", note: "checks nothing the user sees", from: null }],
  );
  // called false: a note, and no who
  assert.deepEqual([by("draft").action, by("draft").who], ["note", undefined]);
  // right, not the work: a note too, the work is not returned, and the person's verdict says why
  assert.deepEqual(
    [by("premise").action, by("premise").who, by("premise").person],
    ["note", undefined, { verdict: "ok", notWorker: true, note: "the brief is wrong", from: null }],
  );
  // the blind verdict comes with it, and only with it; the verdict that decides is the one the person gave last
  assert.deepEqual([by("not in the plan").action, by("not in the plan").person], ["block", { verdict: "ok", note: "", from: "orchestrator", blind: "fp" }]);
  assert.equal(open.findings.filter((x) => x.person && "blind" in x.person).length, 1, "none for a verdict given with the suggestions in sight");
  assert.deepEqual(
    open.context.map((x) => x.check),
    ["stop_markers_missing"],
    "nobody approved a plan: context, as in submit_session",
  );

  // reviewed, everything high called false: green after the review, the medium "not the work" left as it is
  rep.findings = rep.findings.map((x) => (x.severity === "high" ? { ...x, verdict: { v: "fp", note: "" } } : x));
  rep.findings[1] = f("weak_assert", "medium", "a weak check", { v: "fp", note: "" });
  Inbox.writeResult(home, "abcd-2", { state: "reviewed", editor: "vscode", spec: SPEC, reviewed: true, report: rep });
  const done = (await report(s, "abcd-2")).structuredContent;
  assert.deepEqual([done.state, done.reviewed, done.verdict, done.afterReview], ["reviewed", true, "red", "green"]);
  assert.match(done.says, /act on their verdicts/);
  Inbox.writeResult(home, "abcd-2", { state: "deleted", editor: "vscode", report: null });
  assert.equal((await report(s, "abcd-2")).structuredContent.state, "deleted");
});

test("the whole way: submitted to the panel, analyzed, judged and reviewed there, read back with get_report", async () => {
  const h = await host();
  fs.mkdirSync(Inbox.inboxDir(h.home), { recursive: true });
  const s = createServer({ cwd: h.home, home: h.home, profile: "qa-ts" });
  const sub = (
    await s.handle({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "submit_session", arguments: { text: LOG, name: "judged", toPanel: true } } })
  ).result.structuredContent;
  const id = sub.panel.inbox;
  assert.equal((await report(s, id)).structuredContent.state, "waiting");
  const [made] = await h.ext._test.takeInbox();
  assert.equal((await report(s, id)).structuredContent.state, "imported");

  // the sidebar analyzes it: open, with the analysis's findings
  const sb = await openPage(h);
  await sb.ready();
  await until(() => {
    const r = Inbox.stateOf(h.home, id);
    return r && r.state === "open";
  });
  const open = (await report(s, id)).structuredContent;
  const f = open.findings.find((x) => x.check === "sleep_or_skip_added");
  assert.deepEqual([f.action, f.person], ["ask", null]);

  // the person calls it false and marks the session reviewed
  const got = await sb.window.__slSessionGet(made.id);
  const session = got.session;
  const sf = session.findings.find((x) => x.check === "sleep_or_skip_added");
  session.verdicts = { [sb.window.Lens.fkey(sf)]: { v: "fp", note: "the wait is the app's animation" } };
  session.reviewed = true;
  assert.equal((await sb.window.__slSessionPut(session, { baseRev: got.rev })).ok, true);
  const done = (await report(s, id)).structuredContent;
  assert.deepEqual([done.state, done.reviewed], ["reviewed", true]);
  const g = done.findings.find((x) => x.check === "sleep_or_skip_added");
  assert.deepEqual([g.action, g.person], ["note", { verdict: "fp", note: "the wait is the app's animation", from: null }]);
  assert.equal(done.afterReview, "green");

  // deleted from the panel
  await sb.window.__slSessionDelete(made.id);
  await until(() => Inbox.stateOf(h.home, id).state === "deleted");
  sb.close();
  const gone = (await report(s, id)).structuredContent;
  assert.deepEqual([gone.state, gone.findings], ["deleted", undefined]);
});

test("a change saved before the analysis keeps it imported: no report until the session is analyzed", async () => {
  const h = await host();
  const s = createServer({ cwd: h.home, home: h.home, profile: "qa-ts" });
  const a = Inbox.put(h.home, { name: "renamed early", profile: "qa-ts", text: LOG });
  const [made] = await h.ext._test.takeInbox();
  // saved before any analysis, through a view with no page in it (a page starts the background pass): no analyzedGen
  const v = fakeWebviewView();
  h.registered.views.sessionlensView.resolveWebviewView(v.view);
  const got = await v.send("session:get", { id: made.id });
  assert.equal((await v.send("session:put", { session: { ...got.session, name: "renamed" }, baseRev: got.rev })).ok, true);
  v.dispose();
  const early = (await report(s, a.id)).structuredContent;
  assert.deepEqual([early.state, early.findings], ["imported", undefined]);
  // then the sidebar analyzes it: open, with the findings
  const sb = await openPage(h);
  await sb.ready();
  await until(() => Inbox.stateOf(h.home, a.id).state === "open");
  sb.close();
  assert.ok((await report(s, a.id)).structuredContent.findings.length > 0);
});

test("Clear all: the orchestrator's sessions are deleted, and get_report says so", async () => {
  const h = await host();
  const s = createServer({ cwd: h.home, home: h.home, profile: "qa-ts" });
  const a = Inbox.put(h.home, { name: "one", profile: "qa-ts", text: LOG });
  await h.ext._test.takeInbox();
  const sb = await openPage(h);
  await sb.ready();
  await sb.window.__slSessionClear();
  await until(() => Inbox.stateOf(h.home, a.id).state === "deleted");
  sb.close();
  assert.equal((await report(s, a.id)).structuredContent.state, "deleted");
});

test("the host's result: imported until analyzed; nothing for a session not from the inbox, or with the setting off", async () => {
  const h = await host();
  const s = { name: "n", profile: "qa-ts", reviewed: true, findings: [], inbox: { id: "abcd-7" } };
  const file = h.ext._test.writeInboxResult(s, false);
  const r = JSON.parse(fs.readFileSync(file, "utf8"));
  assert.deepEqual([r.state, r.reviewed, r.report, r.editor], ["imported", true, null, "vscode"], "reviewed, but no analysis yet");
  assert.equal(h.ext._test.writeInboxResult({ ...s, inbox: undefined }, true), null);
  const off = await host({ vscode: { config: { global: { "sessionlens.orchestratorInbox": false } } } });
  assert.equal(off.ext._test.writeInboxResult(s, true), null);
  assert.ok(!fs.existsSync(Inbox.resultsDir(off.home)));
});
