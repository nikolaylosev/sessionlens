"use strict";
/* Test runs a session had and no check saw, and "runs" that ran nothing (0.9.1): `python3 -m unittest` under another
   language's profile, a run whose output went to a file read later, Codex's own shell scripts, and a loop that waits for a
   run to end. The commands' shapes are from real sessions; the tests and the numbers are made up. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("./helpers");

const { Lens } = load();
const cfg = Lens.profile("qa-ts");
const CWD = "/work/shop";
const GREEN = "  5 passed (2.0m)\n";
const RED = "  1) [chromium] › tests/cart.spec.ts:3:5 › total ─────\n\n  1 failed\n    [chromium] › tests/cart.spec.ts:3:5 › total\n  4 passed (2.1m)\n";

let n = 0;
const rec = (type, content, more) => JSON.stringify({ type, cwd: CWD, timestamp: "2026-12-01T10:00:00Z", message: { role: type, content }, ...more });
const call = (name, input, content, more = {}) => {
  const id = `toolu_${++n}`;
  return [rec("assistant", [{ type: "tool_use", id, name, input }]), rec("user", [{ type: "tool_result", tool_use_id: id, content, ...more }])];
};
const sh = (command, out = "", more = {}) => call("Bash", { command }, out, more);
const edit = () => call("Edit", { file_path: `${CWD}/tests/cart.spec.ts`, old_string: "toBe(3)", new_string: "toBe(4)" }, "updated");
const events = (steps, c = cfg) => Lens.importAny([[rec("user", "Test the cart")], ...steps].flat().join("\n"), c);
const shown = (e) =>
  e.kind !== "run_tests" ? e.kind : e.tests ? `${e.tests.passed}/${e.tests.failed}${e.result_at ? ` read at ${e.result_at}` : ""}` : "no result";
const first = (...steps) => shown(events(steps)[1]);

test("a loop that waits for a run is no run; a run in or after a loop is one", () => {
  for (const cmd of [
    "until ! pgrep -f 'playwright test' >/dev/null; do sleep 5; done; echo finished",
    "while pgrep -f 'playwright test' >/dev/null; do sleep 5; done",
    "while ps aux | grep -q '[p]laywright test'; do sleep 1; done",
    "until [ -s run.log ] && ! pgrep -f 'playwright test' >/dev/null; do sleep 5; done; tail -3 run.log",
    "until [ -z \"$(pgrep -f 'playwright test')\" ]; do sleep 2; done",
    "if pgrep -f 'playwright test'; then echo busy; fi",
    "timeout 280 bash -c 'while pgrep -f \"playwright test\" >/dev/null; do sleep 5; done'",
    "bash -c 'until ! pgrep -f \"playwright test\"; do sleep 5; done; echo finished'",
  ])
    assert.equal(first(sh(cmd, "finished")), "run_other", cmd);
  for (const cmd of [
    "until ! pgrep -f 'playwright test' >/dev/null; do sleep 5; done; npx playwright test",
    "bash -c 'while pgrep -f \"playwright test\"; do sleep 5; done; npx playwright test'",
    "timeout 280 bash -c 'npx playwright test'",
    "until npx playwright test; do sleep 1; done",
    "if ! npx playwright test; then echo red; fi",
  ])
    assert.equal(first(sh(cmd, GREEN)), "5/0", cmd);
});

test("python3 -m unittest is a run under every profile", () => {
  const out = "FAIL: test_total (tests.test_cart.Cart.test_total)\nRan 7 tests in 0.1s\n\nFAILED (failures=1)\n";
  for (const cmd of [
    "python3 -m unittest discover -s qa/tests",
    "cd qa && python3 -I -B -m unittest tests/test_cart.py 2>&1 | tail -3",
    ".venv/bin/python -m unittest",
  ])
    assert.equal(first(sh(cmd, out)), "6/1", cmd);
  // with no result in the output it stays another command, as each runner the profile does not list
  assert.equal(first(sh("python3 -m unittest --help", "usage: python3 -m unittest")), "run_other");
  assert.equal(first(sh("grep -rn unittest qa", out)), "run_other");
});

test("a script's line about a JUnit file is no result of pytest", () => {
  const out = "JUnit: out/a.xml — tests=5 failures=0 errors=0 skipped=0\nRan 5 tests in 3.1s\n\nOK\n";
  for (const p of ["qa-ts", "qa-python"]) assert.equal(shown(events([sh("python3 -m unittest; python3 junit.py", out)], Lens.profile(p))[1]), "5/0", p);
  assert.equal(Lens.parseTests("\u001b[32m12 passed\u001b[0m in 1.2s", Lens.profile("qa-python")).passed, 12);
  assert.equal(Lens.parseTests("===== 1 failed, 2 passed in 1.2s =====", Lens.profile("qa-python")).failed, 1);
});

test("a run whose output went to a file has the result a later step read there", () => {
  const read = [sh("ls tests", "cart.spec.ts"), sh("tail -5 run.log", RED)];
  for (const cmd of [
    "npx playwright test > run.log 2>&1",
    "npx playwright test > run.log 2>&1; echo $?",
    "(nohup npx playwright test > run.log 2>&1 &); echo started",
    "npx playwright test 2>&1 | tee run.log | grep -c nothing",
  ])
    assert.equal(first(sh(cmd, "started"), ...read), "4/1 read at 3", cmd);
  assert.equal(first(sh("npx playwright test > run.log 2>&1", "Exit code 1", { is_error: true }), ...read), "4/1 read at 3");
  // the command showed the result itself: the file adds nothing
  assert.equal(first(sh("npx playwright test > run.log; tail -3 run.log", GREEN), sh("cat run.log", GREEN)), "5/0");
  // code changed before the reading, another file, a file another command wrote since
  assert.equal(first(sh("npx playwright test > run.log"), edit(), sh("cat run.log", RED)), "no result");
  assert.equal(first(sh("npx playwright test > run.log"), sh("cat old.log", RED)), "no result");
  assert.equal(first(sh("npx playwright test > run.log"), sh("git log > run.log"), sh("cat run.log", RED)), "no result");
  // no run at all
  assert.equal(first(sh("node build.js > run.log"), sh("cat run.log", RED)), "run_other");
});

test("the checks see a failure read there, from the step that read it", () => {
  const found = (...steps) =>
    Lens.runChecks(events(steps), cfg)
      .filter((f) => f.check === "fix_after_fail_without_triage")
      .map((f) => `${f.severity} #${f.seq}`);
  assert.deepEqual(found(sh("npx playwright test > run.log 2>&1"), sh("tail -5 run.log", RED), edit()), ["high #3"]);
});

const codex = (...items) => Lens.importAny([{ type: "session_meta", payload: { cwd: CWD } }, ...items.flat()].map((x) => JSON.stringify(x)).join("\n"), cfg);
const item = (payload) => ({ type: "response_item", payload });
const exec = (cmd, out = "") => {
  const id = `call_${++n}`;
  return [
    item({ type: "function_call", name: "shell", call_id: id, arguments: JSON.stringify({ command: ["bash", "-lc", cmd] }) }),
    item({ type: "function_call_output", call_id: id, output: `Exit code: 0\nWall time: 0.1 seconds\nOutput:\n${out}` }),
  ];
};
const patch = (changes) => [{ type: "event_msg", payload: { type: "patch_apply_end", changes } }];
const SCRIPT = "#!/bin/bash\ncd /work/shop\nnpx playwright test > out.txt 2>&1\n";

test("Codex: a run through a shell script the agent wrote", () => {
  const last = (...items) => shown(codex(...items).pop());
  const add = (content) => patch({ [`${CWD}/run.sh`]: { type: "add", content } });
  const go = exec("./run.sh; tail -3 out.txt", GREEN);
  assert.equal(last(add(SCRIPT), go), "5/0");
  assert.equal(last(exec(`cat > run.sh <<'EOF'\n${SCRIPT}EOF`), go), "5/0");
  assert.equal(last(add("echo no tests\n"), go), "run_other");
  // the text of the last change counts
  assert.equal(last(exec(`cat > run.sh <<'EOF'\n${SCRIPT}EOF`), add("echo no tests\n"), go), "run_other");
  assert.equal(last(go), "run_other");
});

test("Import again is offered for a session these change, and for no other", () => {
  const offered = (agent, evs, importGen = 46) =>
    Lens.needsReimport({ agent, profile: "qa-ts", importGen, events: evs.map((e, seq) => ({ seq, text: "", ...e })), source_text: "" });
  const wait = { kind: "run_tests", cmd: "until ! pgrep -f 'playwright test'; do sleep 5; done" };
  const ut = { kind: "run_other", cmd: "python3 -m unittest", text: "Ran 5 tests in 3.1s\n\nOK\n" };
  const zero = { kind: "run_tests", cmd: "pytest", tests: { passed: 0, failed: 0, errors: 0 }, text: "failures=0 errors=0" };
  const file = [
    { kind: "run_tests", cmd: "npx playwright test > run.log" },
    { kind: "run_other", cmd: "cat run.log" },
  ];
  const script = [
    { kind: "write", file: "run.sh" },
    { kind: "run_other", cmd: "./run.sh", text: GREEN },
  ];
  for (const evs of [[wait], [ut], [zero], file]) {
    assert.equal(offered("claude-code", evs), true, JSON.stringify(evs));
    assert.equal(offered("claude-code", evs, Lens.IMPORT_GEN), false);
  }
  assert.equal(offered("codex", script), true);
  assert.equal(offered("claude-code", script), false); // read since the import before
  assert.equal(offered("claude-code", [{ kind: "run_tests", cmd: "npx playwright test", text: "" }]), false);
  assert.equal(offered("claude-code", [{ ...ut, text: "usage" }]), false);
  // a run whose output went through grep, and showed nothing
  assert.equal(offered("claude-code", [{ kind: "run_tests", cmd: "npx playwright test 2>&1 | grep -c flaky" }]), false);
  assert.equal(offered("claude-code", [file[0], { kind: "run_other", cmd: "cat other.log" }]), false);
});
