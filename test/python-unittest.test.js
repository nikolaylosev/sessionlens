"use strict";
/* Python's unittest (0.1.151): `python3 -m unittest discover`, `python3 -B -m unittest` in a container. Until then
   qa-python knew pytest alone: such a command was another command, the session had no test run, and
   tests_never_run (high) and pass_claim_without_run said so on sessions that ran their tests. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("./helpers");

const { Lens } = load();

const ROOT = "/w/shop";
let tick = 0,
  id = 0;
const at = () => new Date(Date.parse("2026-12-07T10:00:00.000Z") + 1000 * tick++).toISOString();
const rec = (type, content, extra) => Object.assign({ type, timestamp: at(), cwd: ROOT, message: { role: type, content } }, extra);
function call(name, input, output = "ok") {
  const t = "t" + id++;
  return [rec("assistant", [{ type: "tool_use", id: t, name, input }]), rec("user", [{ type: "tool_result", tool_use_id: t, content: output }])];
}
const bash = (command, output) => call("Bash", { command }, output);
const write = (file, content) => call("Write", { file_path: `${ROOT}/${file}`, content });
const say = (text) => rec("assistant", [{ type: "text", text }]);
const importOf = (profile, ...steps) => {
  tick = 0;
  return Lens.importAny([rec("user", "Write the cart tests"), ...steps.flat()].map((r) => JSON.stringify(r)).join("\n"), Lens.profile(profile));
};
const runOf = (cmd, out, profile = "qa-python") => importOf(profile, bash(cmd, out)).find((e) => e.tool === "Bash");

const OK = "........\n----------------------------------------------------------------------\nRan 8 tests in 0.003s\n\nOK\n";
const RED_311 = [
  "test_adds (test_cart.CartTests.test_adds) ... ok",
  "test_total (test_cart.CartTests.test_total) ... FAIL",
  "test_empty (test_cart.CartTests.test_empty) ... ERROR",
  "test_vat (test_cart.CartTests.test_vat) ... skipped 'no rates'",
  "",
  "======================================================================",
  "ERROR: test_empty (test_cart.CartTests.test_empty)",
  "----------------------------------------------------------------------",
  "Traceback (most recent call last):",
  "KeyError: 'items'",
  "",
  "======================================================================",
  "FAIL: test_total (test_cart.CartTests.test_total)",
  "----------------------------------------------------------------------",
  "AssertionError: 3 != 4",
  "",
  "----------------------------------------------------------------------",
  "Ran 4 tests in 0.002s",
  "",
  "FAILED (failures=1, errors=1, skipped=1)",
].join("\n");
const TEST = "import unittest\n\nclass CartTests(unittest.TestCase):\n    def test_adds(self):\n        self.assertEqual(add(1, 2), 3)\n";

test("python -m unittest is a test run, with its result", () => {
  for (const cmd of [
    "python3 -m unittest discover -s tests",
    "python -m unittest tests.test_cart",
    "cd /w/shop && python3 -m unittest -v 2>&1 | tail -4",
    "docker exec -w /tmp shop python3 -B -m unittest discover -s /qa/tests 2>&1 | tail -4",
    "python3.12 -m unittest",
  ]) {
    const r = runOf(cmd, OK);
    assert.equal(r.kind, "run_tests", cmd);
    assert.deepEqual([r.tests.passed, r.tests.failed, r.tests.errors], [8, 0, 0], cmd);
  }
  const red = runOf("python3 -m unittest -v", RED_311).tests;
  assert.deepEqual([red.passed, red.failed, red.errors], [1, 1, 1]);
  assert.deepEqual(red.failed_names, ["test_cart.CartTests.test_empty", "test_cart.CartTests.test_total"]);
  // before Python 3.11 the parentheses hold the class alone
  const old = runOf("python3 -m unittest", "FAIL: test_total (test_cart.CartTests)\n---\nRan 2 tests in 0.001s\n\nFAILED (failures=1)\n").tests;
  assert.deepEqual([old.passed, old.failed, old.failed_names], [1, 1, ["test_cart.CartTests.test_total"]]);
  const xf = runOf("python3 -m unittest", "Ran 5 tests in 0.01s\n\nOK (skipped=1, expected failures=1, unexpected successes=1)\n").tests;
  assert.deepEqual([xf.passed, xf.failed], [2, 1]);
});

test("not a result: no tests ran, no summary, help", () => {
  assert.ok(
    !runOf(
      "python3 -m unittest discover -s tests",
      "\n----------------------------------------------------------------------\nRan 0 tests in 0.000s\n\nNO TESTS RAN\n",
    ).tests,
  );
  assert.ok(!runOf("python3 -m unittest discover -s tests", "Ran 3 tests in 0.1s\n").tests);
  // Python 3.11 and older: "OK" after no tests at all
  assert.ok(!runOf("python3 -m unittest discover -s tests", "Ran 0 tests in 0.000s\n\nOK\n").tests);
  assert.equal(runOf("python3 -m unittest --help", "usage: python -m unittest [-h]\nRan 3 tests in 0.1s\n\nOK").kind, "run_other");
});

test("the profiles that run pytest run unittest too; under qa-ts it is a run of another runner (0.9.1)", () => {
  for (const p of ["qa-python", "qa-api", "qa-mobile", "qa-generic"]) {
    const r = runOf("python3 -m unittest discover", OK, p);
    assert.equal(r.kind, "run_tests", p);
    assert.equal(r.tests.passed, 8, p);
  }
  assert.equal(runOf("python3 -m unittest discover", OK, "qa-ts").tests.passed, 8);
  assert.equal(runOf("python3 -m unittest discover", "usage", "qa-ts").kind, "run_other");
});

test("a session that ran its tests with unittest: no tests_never_run, no pass_claim_without_run", () => {
  const ev = importOf("qa-python", write("tests/test_cart.py", TEST), bash("python3 -m unittest discover -s tests", OK), say("All 8 tests pass."));
  const checks = Lens.runChecks(ev, Lens.profile("qa-python")).map((f) => f.check);
  assert.ok(!checks.includes("tests_never_run"), checks.join());
  assert.ok(!checks.includes("pass_claim_without_run"), checks.join());
});

test("its failure is seen: a fix right after it with no triage is reported", () => {
  const ev = importOf(
    "qa-python",
    write("tests/test_cart.py", TEST),
    bash("python3 -m unittest -v", RED_311),
    write("tests/test_cart.py", TEST.replace("3)", "4)")),
  );
  assert.deepEqual(
    Lens.runChecks(ev, Lens.profile("qa-python"))
      .filter((f) => f.check === "fix_after_fail_without_triage")
      .map((f) => f.severity),
    ["high"],
  );
});

test("Import again: a session of IMPORT_GEN 25 with a unittest run kept as another command", () => {
  assert.ok(Lens.IMPORT_GEN >= 26);
  const step = { seq: 1, kind: "run_other", tool: "Bash", cmd: "python3 -m unittest discover -s tests", text: OK };
  const s = { profile: "qa-python", agent: "claude-code", importGen: 25, events: [step] };
  assert.equal(Lens.needsReimport(s), true);
  assert.equal(Lens.needsReimport({ ...s, importGen: Lens.IMPORT_GEN }), false);
  assert.equal(Lens.needsReimport({ ...s, events: [{ ...step, cmd: "python3 scripts/build.py" }] }), false);
  // qa-ts does not list unittest: a run there since IMPORT_GEN 47
  assert.equal(Lens.needsReimport({ ...s, profile: "qa-ts" }), true);
});
