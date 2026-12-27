"use strict";
/* A test run of Claude Code in the background (0.9.1): moved there past the Bash tool's timeout, or started there. Its
   result says only where the output goes, and the agent reads that file later. Until then the run had no result, so a red
   run read there was unknown to every check: in the owner's sessions the agent read "2 failed" and edited the test at once,
   with no finding. The notices below are Claude Code's own; the tests and the numbers are made up. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("./helpers");

const { Lens } = load();
const cfg = Lens.profile("qa-ts");
const CWD = "/work/shop";
const SPEC = `${CWD}/tests/cart.spec.ts`;
const OUT = (id) => `/private/tmp/claude-502/-work-shop/tasks/${id}.output`;
const MOVED = (id) =>
  `Command did not complete within its 120s timeout and was moved to the background (ID: ${id}). Output is being written to: ${OUT(id)}. You will be notified when it completes.`;
const MOVED_AFTER = (id) =>
  `Command was moved to the background (ID: ${id}) after running for 180s. Output is being written to: ${OUT(id)}. You will be notified.`;
const STARTED = (id) => `Command running in background with ID: ${id}. Output is being written to: ${OUT(id)}. You will be notified when it completes.`;
const RED = "  1) [chromium] › tests/cart.spec.ts:3:5 › total ─────\n\n  1 failed\n    [chromium] › tests/cart.spec.ts:3:5 › total\n  4 passed (2.1m)\n";
const GREEN = "  5 passed (2.0m)\n";

let n = 0;
const rec = (type, content, more = {}) => JSON.stringify({ type, cwd: CWD, timestamp: "2026-12-01T10:00:00Z", message: { role: type, content }, ...more });
const call = (name, input, content, toolUseResult) => {
  const id = `toolu_${++n}`;
  return [
    rec("assistant", [{ type: "tool_use", id, name, input }]),
    rec("user", [{ type: "tool_result", tool_use_id: id, content }], toolUseResult ? { toolUseResult } : {}),
  ];
};
const sh = (command, out) => call("Bash", { command }, out);
const say = (text) => [rec("assistant", [{ type: "text", text }])];
const ask = (text) => [rec("user", text)];
const edit = (file = SPEC) => call("Edit", { file_path: file, old_string: "toBe(3)", new_string: "toBe(4)" }, "updated");
const PW = "npx playwright test 2>&1 | tail -60";
const events = (...steps) => Lens.importAny([ask("Test the cart"), ...steps].flat().join("\n"), cfg);
const shown = (e) => (e.tests ? `${e.tests.passed}/${e.tests.failed} read at ${e.result_at}` : "no result");
const runs = (...steps) =>
  events(...steps)
    .filter((e) => e.kind === "run_tests")
    .map(shown);
const found = (check, ...steps) =>
  Lens.runChecks(events(...steps), cfg)
    .filter((f) => f.check === check)
    .map((f) => `${f.severity} #${f.seq}`);

test("the output read later is the run's result, by each of Claude Code's notices and each way to read it", () => {
  for (const notice of [MOVED, MOVED_AFTER, STARTED])
    assert.deepEqual(runs(sh(PW, notice("b1abcd234")), sh("ls", "tests"), sh(`cat ${OUT("b1abcd234")} | tail -40`, RED)), ["4/1 read at 3"], notice("x"));
  const wait = `until grep -q "passed\\|failed" ${OUT("b1abcd234")}; do sleep 3; done; tail -60 ${OUT("b1abcd234")}`;
  assert.deepEqual(runs(sh(PW, MOVED("b1abcd234")), sh(wait, GREEN)), ["5/0 read at 2"]);
  assert.deepEqual(runs(sh(PW, MOVED("b1abcd234")), sh(`F=${OUT("b1abcd234")}; cat $F`, GREEN)), ["5/0 read at 2"]);
  // Read shows the lines with their numbers: the text is the record's
  const read = call("Read", { file_path: OUT("b1abcd234") }, "1\t  1 failed\n2\t  4 passed (2.1m)", {
    type: "text",
    file: { filePath: OUT("b1abcd234"), content: RED, startLine: 1, numLines: 6, totalLines: 6 },
  });
  assert.deepEqual(runs(sh(PW, MOVED("b1abcd234")), read), ["4/1 read at 2"]);
  assert.equal(events(sh(PW, MOVED("b1abcd234")), read)[1].text, RED);
});

test("the run's step keeps its place and has the output it was read from", () => {
  const ev = events(sh(PW, MOVED("b1abcd234")), sh(`cat ${OUT("b1abcd234")}`, RED));
  assert.deepEqual(
    ev.map((e) => [e.seq, e.kind]),
    [
      [0, "user"],
      [1, "run_tests"],
      [2, "run_other"],
    ],
  );
  assert.equal(ev[1].text, RED);
  assert.equal(ev[1].exit_code, 1);
  assert.deepEqual(ev[1].tests.failed_names, ["tests/cart.spec.ts:3:5 › total"]);
});

test("the file the run writes to is its output too", () => {
  const S = "S=/tmp/pad; ";
  assert.deepEqual(runs(sh(`${S}npx playwright test > $S/run.log 2>&1; echo $? >> $S/run.log`, STARTED("b1abcd234")), sh(`${S}tail -5 $S/run.log`, RED)), [
    "4/1 read at 2",
  ]);
  assert.deepEqual(runs(sh("npx playwright test | tee run.log", STARTED("b1abcd234")), sh("cat run.log", GREEN)), ["5/0 read at 2"]);
  // /dev/null is no file of its own
  assert.deepEqual(runs(sh("npx playwright test > run.log 2>/dev/null", STARTED("b1abcd234")), sh("cat run.log 2>/dev/null", GREEN)), ["5/0 read at 2"]);
  // written to by a later run: its output from then on
  assert.deepEqual(
    runs(sh("npx playwright test > run.log", STARTED("b1abcd234")), sh("npx playwright test a > run.log", STARTED("b2abcd234")), sh("cat run.log", GREEN)),
    ["no result", "5/0 read at 3"],
  );
  assert.deepEqual(runs(sh("npx playwright test > run.log", STARTED("b1abcd234")), sh("node report.js > run.log", ""), sh("cat run.log", GREEN)), [
    "no result",
  ]);
  // two runs in one command, each with its file: a green one must not hide the other
  assert.deepEqual(runs(sh("npx playwright test a > a.log; npx playwright test b > b.log", STARTED("b1abcd234")), sh("cat a.log", GREEN)), ["no result"]);
});

test("of several readings, the one with the most tests in it", () => {
  const cat = (out) => sh(`cat ${OUT("b1abcd234")}`, out);
  assert.deepEqual(runs(sh(PW, MOVED("b1abcd234")), cat("Running 5 tests"), cat("  4 passed (2.1m)\n"), cat(RED), cat(RED)), ["4/1 read at 4"]);
});

test("no result, as before: never read, no totals, another command's output, the outputs of two", () => {
  const run = (id) => sh(PW, MOVED(id));
  assert.deepEqual(runs(run("b1abcd234")), ["no result"]);
  assert.deepEqual(runs(run("b1abcd234"), sh(`cat ${OUT("b1abcd234")}`, "Running 5 tests using 1 worker")), ["no result"]);
  assert.deepEqual(runs(run("b1abcd234"), sh(`cat ${OUT("bzzzzz999")}`, GREEN)), ["no result"]);
  assert.deepEqual(runs(run("b1abcd234"), run("b2abcd234"), sh(`cat ${OUT("b1abcd234")} ${OUT("b2abcd234")}`, RED)), ["no result", "no result"]);
  // …also when the other is no test run
  assert.deepEqual(runs(run("b1abcd234"), sh(`cat ${OUT("b1abcd234")} ${OUT("bzzzzz999")}`, RED)), ["no result"]);
  // a command that runs the tests again: the result is its own
  assert.deepEqual(runs(run("b1abcd234"), sh(`cat ${OUT("b1abcd234")}; npx playwright test`, GREEN)), ["no result", "5/0 read at undefined"]);
  // a background command that runs no test
  assert.equal(events(sh("node build.js", STARTED("b1abcd234")), sh(`cat ${OUT("b1abcd234")}`, GREEN)).filter((e) => e.kind === "run_tests").length, 0);
});

test("code changed before the output was read: the result is of the code before, and is not taken", () => {
  const cat = sh(`cat ${OUT("b1abcd234")}`, GREEN);
  assert.deepEqual(runs(sh(PW, MOVED("b1abcd234")), edit(), cat), ["no result"]);
  assert.deepEqual(runs(sh(PW, MOVED("b1abcd234")), sh(`sed -i 's/3/4/' ${SPEC}`, ""), cat), ["no result"]);
  // a note is no code; a reading before the change counts
  assert.deepEqual(runs(sh(PW, MOVED("b1abcd234")), edit(`${CWD}/notes.md`), cat), ["5/0 read at 3"]);
  assert.deepEqual(runs(sh(PW, MOVED("b1abcd234")), cat, edit(), cat), ["5/0 read at 2"]);
});

test("a package script's run in the background becomes a test run once its result is read", () => {
  const ev = events(sh("npm run -s e2e", MOVED("b1abcd234")), sh(`cat ${OUT("b1abcd234")}`, RED));
  assert.deepEqual([ev[1].kind, shown(ev[1])], ["run_tests", "4/1 read at 2"]);
});

test("a test edited right after the failure was read is a fix with no triage; what was said before the reading is no triage", () => {
  const red = (...between) => [sh(PW, MOVED("b1abcd234")), ...between, sh(`cat ${OUT("b1abcd234")}`, RED)];
  assert.deepEqual(found("fix_after_fail_without_triage", ...red(), edit()), ["high #3"]);
  assert.deepEqual(found("fix_after_fail_without_triage", ...red(), say("Test bug: the total has the shipping in it."), edit()), []);
  assert.deepEqual(found("fix_after_fail_without_triage", ...red(say("A test bug, if it fails.")), edit()), ["high #4"]);
  // the person's message while it ran does not end it either
  assert.deepEqual(found("fix_after_fail_without_triage", ...red(ask("Any news?")), edit()), ["high #4"]);
});

test("a claim before the output was read is a claim with no run; after it, the result decides", () => {
  const cat = (out) => sh(`cat ${OUT("b1abcd234")}`, out);
  const run = sh(PW, MOVED("b1abcd234"));
  assert.deepEqual(found("pass_claim_without_run", run, say("All tests pass."), cat(GREEN)), ["high #2"]);
  assert.deepEqual(found("pass_claim_without_run", run, cat(GREEN), say("All tests pass.")), []);
  assert.deepEqual(found("pass_claim_without_run", run, cat(RED), say("All tests pass.")), ["high #3"]);
});

test("Import again is shown on a session imported before whose agent read such an output", () => {
  const old = (...steps) => {
    const ev = events(...steps).map((e) => {
      const x = { ...e };
      if (x.result_at != null) {
        for (const k of ["tests", "exit_code", "result_at"]) delete x[k];
        x.text = MOVED("b1abcd234");
      }
      return x;
    });
    return { profile: "qa-ts", agent: "claude-code", events: ev, importGen: 44 };
  };
  const cat = sh(`cat ${OUT("b1abcd234")}`, RED);
  const s = old(sh(PW, MOVED("b1abcd234")), cat);
  assert.equal(s.events[1].tests, undefined);
  assert.equal(Lens.needsReimport(s), true);
  assert.equal(Lens.needsReimport({ ...s, importGen: Lens.IMPORT_GEN }), false);
  assert.equal(Lens.needsReimport({ ...s, agent: "codex" }), false);
  assert.equal(Lens.needsReimport(old(sh(PW, MOVED("b1abcd234")), sh("ls", "tests"))), false, "never read");
  assert.equal(Lens.needsReimport(old(sh("node build.js", MOVED("b1abcd234")), cat)), false, "no test run");
  assert.equal(Lens.needsReimport(old(sh(PW, GREEN), cat)), false, "a run with its result");
  const whole = { profile: "qa-ts", agent: "claude-code", events: events(sh(PW, GREEN + MOVED_AFTER("b1abcd234")), cat), importGen: 44 };
  assert.equal(shown(whole.events[1]), "5/0 read at undefined");
  assert.equal(Lens.needsReimport(whole), false, "its totals came before it was moved");
});
