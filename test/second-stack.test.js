"use strict";
/* A second stack in one session (0.8.12, the owner's decision of 23.12): the session keeps its profile, which makes the
   process checks, reads the runs and gives the colour; the code files of another stack's language get that stack's
   code checks and its lint engine too, each finding marked with the profile (stack). The CLI and the MCP server load
   that engine when a session needs it; the panel asks for it and analyzes again when it has come. Made-up code only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { load, M, root } = require("./helpers");
const { bootHost, openPage } = require("./host-panel");
const { fakeTreeSitterEngine } = require("./engine-stub");

const { Lens } = load();
const LensAnalyze = require(M("analyze.js"));
const LensReport = require(M("report.js"));
const J = JSON.stringify;

const PHP = `<?php
final class CartTest extends TestCase
{
    public function testTotal(): void
    {
        sleep(2);
        try { $this->cart->pay(); } catch (PayException $e) {}
        $this->assertNotNull($this->cart);
    }
}
`;
const PY = "def test_total():\n    assert total() == 3\n";
const ok = (passed) => ({ passed, failed: 0, errors: 0, failed_names: [] });
const W = (seq, file, new_content, kind = "write") => ({ seq, kind, file, new_content });
const session = (events, profile = "qa-python") => ({ profile, events, findings: [], verdicts: {}, spec: "" });
// a Claude Code log of these steps: [tool, input, result]
function log(...steps) {
  const lines = [J({ type: "user", message: { role: "user", content: "Write the cart tests" } })];
  steps.forEach(([name, input, result], i) => {
    lines.push(J({ type: "assistant", message: { role: "assistant", content: [{ type: "tool_use", id: "t" + i, name, input }] } }));
    lines.push(J({ type: "user", message: { role: "user", content: [{ type: "tool_result", tool_use_id: "t" + i, content: result }] } }));
  });
  return lines.join("\n") + "\n";
}
const MIXED = log(
  ["Write", { file_path: "tests/test_total.py", content: PY }, "ok"],
  ["Write", { file_path: "tests/CartTest.php", content: PHP }, "ok"],
  ["Bash", { command: "pytest -q" }, "1 passed in 0.01s\n"],
  ["Bash", { command: "vendor/bin/phpunit" }, "OK (1 test, 1 assertion)\n"],
);

// first in this file: the CLI has loaded no PHP engine yet, so it is the one that loads it
test("the CLI and the MCP server load a second stack's engine and report its findings with their profile", async () => {
  const { run } = require(path.join(root, "cli", "lib", "cli.js"));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sl-stack-"));
  const file = path.join(dir, "mixed.jsonl");
  fs.writeFileSync(file, MIXED);
  let out = "";
  await run(["analyze", file, "--profile", "qa-python", "--json"], {
    stdout: { write: (t) => (out += t) },
    stderr: { write() {} },
    env: {},
    isTTY: false,
    cwd: dir,
  });
  const r = JSON.parse(out);
  assert.deepEqual(r.stacks, [{ profile: "qa-php", files: ["tests/CartTest.php"] }]);
  const php = r.findings.filter((f) => f.stack === "qa-php").map((f) => `${f.check}/${f.source}`);
  assert.ok(php.includes("swallowed_exception/lint"), php.join(", "));
  assert.ok(php.includes("sleep_or_skip_added/formal"));
  assert.ok(!r.findings.some((f) => /test_total\.py/.test(f.message) && f.stack), "the Python file is the profile's own");
  const { createServer } = require(path.join(root, "cli", "lib", "mcp.js"));
  const server = createServer({ profile: "qa-python", cwd: dir, home: dir, version: "0" });
  const res = await server.handle({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "submit_session", arguments: { path: file } } });
  assert.match(J(res), /tests\/CartTest\.php:\d+ — empty catch block/);
});

test("the import keeps another stack's text; the session's profile reads the steps without it; Import again for older ones", () => {
  const cfg = Lens.profile("qa-python");
  const ev = Lens.importAny(MIXED, cfg, {});
  const php = ev.find((e) => e.file === "tests/CartTest.php");
  assert.equal(php.new_content, PHP);
  assert.equal(php.other_tests, PHP, "the coverage of other tests reads it as before");
  const own = Lens.ownEvents(ev, cfg);
  assert.equal(own.find((e) => e.file === "tests/CartTest.php").new_content, undefined);
  assert.equal(own.find((e) => e.file === "tests/CartTest.php").other_tests, PHP);
  assert.equal(
    own.find((e) => e.file === "tests/test_total.py"),
    ev.find((e) => e.file === "tests/test_total.py"),
    "its own steps as they are",
  );
  assert.equal(php.new_content, PHP, "the session's step is not changed");
  // qa-generic and a scratch file: as before
  assert.equal(typeof Lens.importAny(MIXED, Lens.profile("qa-generic"), {}).find((e) => e.file === "tests/CartTest.php").new_content, "string");
  assert.equal(Lens.ownEvents([W(1, "/tmp/x.php", PHP)], cfg)[0].new_content, PHP, "a scratch file is no stack's file");
  // a session stored before 0.8.12 without the text: Import again; with it, at gen 40, or with files read from the disk: no
  const old = { profile: "qa-python", importGen: 39, events: [W(1, "tests/test_total.py", PY), { seq: 2, kind: "write", file: "tests/CartTest.php" }] };
  assert.equal(Lens.needsReimport(old), true);
  assert.equal(Lens.needsReimport({ ...old, importGen: Lens.IMPORT_GEN }), false);
  assert.equal(Lens.needsReimport({ ...old, events: [old.events[0], W(2, "tests/CartTest.php", PHP)] }), false);
  assert.equal(Lens.needsReimport({ ...old, events: [...old.events, { seq: 3, kind: "write", file: "a.py", new_content: PY, at_end: true }] }), false);
  assert.equal(Lens.needsReimport({ ...old, profile: "qa-generic" }), false);
  assert.equal(Lens.IMPORT_GEN, 40);
});

test("secondStacks: another single stack's files, deleted ones too; not the profile's own, qa-api's, qa-generic's or a scratch file", () => {
  const ev = [
    W(1, "tests/test_a.py", PY),
    W(2, "tests/CartTest.php", PHP),
    W(3, "app/Cart.php", "<?php\nclass Cart {}\n"),
    W(4, "tests/OrderTest.php", PHP),
    { seq: 5, kind: "delete", file: "tests/OrderTest.php" },
    W(6, "api/client.go", "package api\n"),
    W(7, "lib/x.rb", "x = 1\n"),
    W(8, "/tmp/probe.php", PHP),
    W(9, "e2e/cart.spec.ts", "test('a', () => {});\n"),
  ];
  assert.deepEqual(Lens.secondStacks(ev, Lens.profile("qa-python")), [
    { profile: "qa-php", files: ["tests/CartTest.php", "app/Cart.php", "tests/OrderTest.php"] },
    { profile: "qa-ts", files: ["e2e/cart.spec.ts"] },
  ]);
  assert.deepEqual(Lens.secondStacks(ev, Lens.profile("qa-generic")), [], "qa-generic reads every stack");
  assert.deepEqual(
    Lens.secondStacks(ev, Lens.profile("qa-php")).map((x) => x.profile),
    ["qa-python", "qa-ts"],
  );
});

test("stackCfg and stackEvents: code checks only; the stack's own files, every other step, its runner's runs", () => {
  const c = Lens.stackCfg("qa-php", { spec_text: "R1. x" });
  for (const k of ["weak_assert", "sleep_or_skip_added", "test_deleted", "assert_weakened", "debug_leftover"]) assert.ok(c.checks.includes(k), k);
  for (const k of ["pass_claim_without_run", "stop_markers_missing", "tests_never_run", "snapshot_overwritten", "config_weakened"])
    assert.ok(!c.checks.includes(k), k);
  assert.deepEqual([c.spec_text, c.second, Lens.profile("qa-php").checks.includes("tests_never_run")], ["R1. x", true, true]);
  const ev = [
    { seq: 1, kind: "user", text: "go" },
    W(2, "tests/test_a.py", PY),
    { seq: 3, kind: "read", file: "tests/test_a.py" },
    W(4, "tests/CartTest.php", PHP),
    { seq: 5, kind: "run_tests", cmd: "pytest", tests: ok(1) },
    { seq: 6, kind: "run_other", cmd: "vendor/bin/phpunit", text: "FAILURES!\nTests: 2, Assertions: 2, Failures: 1.\n" },
    { seq: 7, kind: "run_other", cmd: "vendor/bin/pest", text: "", refused: true },
    { seq: 8, kind: "run_other", cmd: "ls tests" },
    { seq: 9, kind: "message", text: "done" },
  ];
  const got = Lens.stackEvents(ev, c);
  assert.deepEqual(
    got.map((e) => `${e.seq}:${e.kind}`),
    ["1:user", "4:write", "5:run_tests", "6:run_tests", "7:run_other", "8:run_other", "9:message"],
  );
  assert.deepEqual([got[3].tests, got[3].exit_code], [{ passed: 1, failed: 1, errors: 0, failed_names: [] }, 1]);
  assert.equal(ev[5].kind, "run_other", "the session's own step stays as it was");
});

test("analyze: the PHP files' findings marked qa-php, the process checks once, the files no longer named as unread", async () => {
  const { loadEngine } = require(path.join(root, "cli", "lib", "engines.js"));
  await loadEngine("php");
  const s = session([
    { seq: 1, kind: "user", text: "Write the cart tests" },
    W(2, "tests/test_total.py", PY),
    W(3, "tests/CartTest.php", PHP),
    W(4, "lib/x.rb", "x = 1\n"),
    { seq: 5, kind: "run_tests", cmd: "pytest", tests: ok(1) },
  ]);
  LensAnalyze.analyze(s, { settings: {} });
  const of = (stack) =>
    s.findings
      .filter((f) => (f.stack || "") === stack)
      .map((f) => `${f.check}:${f.source || "formal"}`)
      .sort();
  assert.deepEqual(of("qa-php"), ["conditional_logic:formal", "sleep_or_skip_added:formal", "swallowed_exception:lint", "weak_assert:formal"]);
  assert.ok(of("").includes("stop_markers_missing:formal"));
  assert.equal(s.findings.filter((f) => f.check === "stop_markers_missing").length, 1, "the process checks once");
  assert.ok(!s.findings.some((f) => f.check === "tests_never_run"), "the session's pytest run is the PHP files' run too");
  assert.deepEqual(s.stacks, [{ profile: "qa-php", files: ["tests/CartTest.php"] }]);
  assert.deepEqual(s.unread, [{ profile: "qa-generic", files: ["lib/x.rb"] }], "what no stack reads is still named");
  // the report says so, and the JSON has both
  assert.equal(
    LensReport.stacksLine(s),
    "1 code file of another language was checked with the code checks of its own profile as well, the process with qa-python: qa-php for tests/CartTest.php",
  );
  assert.ok(LensReport.fileNotes(s).includes(LensReport.stacksLine(s)));
  const j = LensReport.json(s);
  assert.deepEqual(j.stacks, s.stacks);
  assert.ok(j.findings.some((f) => f.stack === "qa-php" && f.check === "weak_assert"));
  assert.ok(j.findings.every((f) => f.stack === undefined || f.stack === "qa-php"));
  // without the PHP files again: no stacks, nothing marked
  s.events = s.events.filter((e) => e.file !== "tests/CartTest.php");
  LensAnalyze.analyze(s, { settings: {} });
  assert.equal("stacks" in s, false);
  assert.ok(!s.findings.some((f) => f.stack));
  assert.equal(LensReport.stacksLine(s), "");
});

test("a second stack's runs: a test deleted after its own red phpunit run; with lint off, its regex checks still run", () => {
  const two =
    "<?php\nfinal class OrderTest extends TestCase\n{\n    public function testPay(): void { $this->assertSame(1, $o->paid()); }\n    public function testRefund(): void { $this->assertSame(0, $o->paid()); }\n}\n";
  const one = two.replace(/\n {4}public function testRefund.*\n/, "\n");
  const s = session([
    { seq: 1, kind: "user", text: "Fix the order tests" },
    W(2, "tests/test_order.py", PY),
    W(3, "tests/OrderTest.php", two),
    {
      seq: 4,
      kind: "run_other",
      cmd: "vendor/bin/phpunit tests/OrderTest.php",
      text: "There was 1 failure:\n\n1) OrderTest::testRefund\n\nFAILURES!\nTests: 2, Assertions: 2, Failures: 1.\n",
    },
    { seq: 5, kind: "edit", file: "tests/OrderTest.php", prev_content: two, new_content: one },
    { seq: 6, kind: "run_tests", cmd: "pytest", tests: ok(1) },
  ]);
  LensAnalyze.analyze(s, { settings: { lint: false } });
  const del = s.findings.filter((f) => f.check === "test_deleted");
  assert.deepEqual(
    del.map((f) => [f.severity, f.seq, f.stack]),
    [["high", 5, "qa-php"]],
  );
  assert.match(del[0].message, /testRefund/);
});

test("the profile does not read the other stack's text: a secret in a PHP file is qa-php's finding, not qa-python's", () => {
  const php =
    '<?php\nfinal class ApiTest extends TestCase\n{\n    public function testLogin(): void {\n        $token = "sk_live_51HxQ2bE8aZ0kLmN";\n        $this->assertSame(200, login($token));\n    }\n}\n';
  const s = session([
    { seq: 1, kind: "user", text: "Write the login test" },
    W(2, "tests/test_a.py", PY),
    W(3, "tests/ApiTest.php", php),
    { seq: 4, kind: "run_tests", cmd: "pytest", tests: ok(1) },
  ]);
  LensAnalyze.analyze(s, { settings: { lint: false } });
  assert.deepEqual(
    s.findings.filter((f) => f.check === "hardcoded_secret").map((f) => f.stack),
    ["qa-php"],
  );
});

test("an edit's assertions as the stack reads them: assertSame made assertNotNull is weaker in PHP", () => {
  const before =
    "<?php\nfinal class CartTest extends TestCase\n{\n    public function testTotal(): void {\n        $this->assertSame(3, $this->cart->total());\n    }\n}\n";
  const after = before.replace("$this->assertSame(3, $this->cart->total());", "$this->assertNotNull($this->cart->total());");
  const text = log(
    ["Write", { file_path: "tests/test_total.py", content: PY }, "ok"],
    ["Write", { file_path: "tests/CartTest.php", content: before }, "ok"],
    [
      "Edit",
      { file_path: "tests/CartTest.php", old_string: "$this->assertSame(3, $this->cart->total());", new_string: "$this->assertNotNull($this->cart->total());" },
      "ok",
    ],
    ["Bash", { command: "pytest -q" }, "1 passed in 0.01s\n"],
  );
  const ev = Lens.importAny(text, Lens.profile("qa-python"), {});
  const edit = ev.find((e) => e.kind === "edit" && e.file === "tests/CartTest.php");
  assert.equal(edit.new_content, after);
  assert.deepEqual((edit.assert_delta || { weakened: [] }).weakened, [], "as qa-python reads it, nothing is weaker");
  const s = session(ev);
  LensAnalyze.analyze(s, { settings: { lint: false } });
  assert.deepEqual(
    s.findings.filter((f) => f.check === "assert_weakened").map((f) => [f.stack, f.seq]),
    [["qa-php", edit.seq]],
  );
});

test("a session's own tab analyzes again when the second stack's engine has come", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sl-stack-tab-"));
  const { createStore } = require("../store.js");
  const st = createStore({ dir: path.join(dir, "sessions") });
  await st.open();
  const events = Lens.importAny(MIXED, Lens.profile("qa-python"), {});
  await st.put(
    {
      id: "mx",
      name: "mixed tab",
      task: "",
      profile: "qa-python",
      created: "2026-12-23T10:00:00.000Z",
      events,
      findings: [],
      verdicts: {},
      spec: "",
      importGen: Lens.IMPORT_GEN,
    },
    {},
  );
  const host = bootHost({
    storageDir: dir,
    globalState: { storageVersion: 2, settings: { profile: "qa-python", rulesTarget: "claude", modelPool: [], defaultModelId: null } },
  });
  const tab = await openPage(host, {
    sessionId: "mx",
    engines: {
      "lint-python.js": fakeTreeSitterEngine("LensLintPython", "python/swallowed-exception"),
      "lint-php.js": fakeTreeSitterEngine("LensLintPhp", "php/swallowed-exception", 150),
    },
  });
  await tab.ready();
  const shown = () => [...tab.document.querySelectorAll("#findings .f .msg")].some((d) => /empty catch/.test(d.textContent));
  for (const t = Date.now(); !shown() && Date.now() - t < 8000;) await new Promise((r) => setTimeout(r, 30));
  assert.ok(tab.engineLoads.includes("lint-php.js"), tab.engineLoads.join(", "));
  assert.ok(shown(), "the PHP engine's finding is on the page");
  assert.deepEqual(tab.errors, []);
  tab.close();
});

test("the panel loads the second stack's engine and analyzes again when it has come", async () => {
  const host = bootHost({ globalState: { settings: { profile: "qa-python", rulesTarget: "claude", modelPool: [], defaultModelId: null } } });
  const sb = await openPage(host, {
    engines: {
      "lint-python.js": fakeTreeSitterEngine("LensLintPython", "python/swallowed-exception"),
      "lint-php.js": fakeTreeSitterEngine("LensLintPhp", "php/swallowed-exception", 150),
    },
  });
  await sb.ready();
  sb.document.querySelector("#paste").value = MIXED;
  sb.document.querySelector("#paste-name").value = "mixed";
  sb.document.querySelector("#paste-go").dispatchEvent(new sb.window.MouseEvent("click", { bubbles: true }));
  const last = () => {
    const puts = sb.sent.filter((m) => m.type === "session:put" && m.payload.session.name === "mixed");
    return puts.length ? puts[puts.length - 1].payload : null;
  };
  const found = () => last() && last().session.findings.some((f) => f.rule === "php/swallowed-exception");
  for (const t = Date.now(); !found() && Date.now() - t < 8000;) await new Promise((r) => setTimeout(r, 30));
  await sb.idle();
  assert.ok(sb.engineLoads.includes("lint-php.js"), sb.engineLoads.join(", "));
  const s = last().session;
  assert.ok(found(), "the PHP engine's finding is saved");
  assert.equal(s.findings.find((f) => f.rule === "php/swallowed-exception").stack, "qa-php");
  assert.equal(s.lintPending, undefined);
  assert.deepEqual(s.stacks, [{ profile: "qa-php", files: ["tests/CartTest.php"] }]);
  assert.deepEqual(sb.errors, []);
  sb.close();
});

/* 0.8.17: the engine settled before the import was saved. Its event came when no session waited for it, and nothing
   analyzed the session again: the test above failed now and then on CI (an engine slower to boot than the import), and
   every time with an engine that boots at once. pendingSaved (main.js) takes an engine settled already as its event. */
test("an engine that has settled before the session is saved: the session is analyzed again all the same, once", async () => {
  const host = bootHost({ globalState: { settings: { profile: "qa-python", rulesTarget: "claude", modelPool: [], defaultModelId: null } } });
  const sb = await openPage(host, {
    engines: {
      "lint-python.js": fakeTreeSitterEngine("LensLintPython", "python/swallowed-exception"),
      "lint-php.js": fakeTreeSitterEngine("LensLintPhp", "php/swallowed-exception", 0),
    },
  });
  await sb.ready();
  sb.document.querySelector("#paste").value = MIXED;
  sb.document.querySelector("#paste-name").value = "mixed at once";
  sb.document.querySelector("#paste-go").dispatchEvent(new sb.window.MouseEvent("click", { bubbles: true }));
  const puts = () => sb.sent.filter((m) => m.type === "session:put" && m.payload.session.name === "mixed at once");
  const found = () => puts().length && puts()[puts().length - 1].payload.session.findings.some((f) => f.rule === "php/swallowed-exception");
  for (const t = Date.now(); !found() && Date.now() - t < 8000;) await new Promise((r) => setTimeout(r, 30));
  await sb.idle();
  await new Promise((r) => setTimeout(r, 300));
  await sb.idle();
  assert.ok(found(), "the PHP engine's finding is saved");
  const s = puts()[puts().length - 1].payload.session;
  assert.equal(s.lintPending, undefined);
  assert.ok(puts().length <= 3, `saved ${puts().length} times: the import, its analysis again, and no more`);
  assert.deepEqual(sb.errors, []);
  sb.close();
});
