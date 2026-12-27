"use strict";
/* A test run through a shell script of the agent's own (0.9.1). The command names only the script ($S/run.sh php83-1), so
   until then it was another command: in an owner's session ten runs went that way, and no check saw them. The scripts, the
   tests and the numbers below are made up. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("./helpers");

const { Lens } = load();
const cfg = Lens.profile("qa-ts");
const CWD = "/work/shop";
const SPEC = `${CWD}/tests/cart.spec.ts`;
const RED = "  1) [chromium] › tests/cart.spec.ts:3:5 › total ─────\n\n  1 failed\n    [chromium] › tests/cart.spec.ts:3:5 › total\n  4 passed (2.1m)\n";
const GREEN = "  5 passed (2.0m)\n";
const RUN = '#!/bin/bash\ncd /work/shop || exit 2\nnpx playwright test tests/cart.spec.ts > /tmp/pad/out-$1.txt 2>&1\necho "exit=$?"';

let n = 0;
const rec = (type, content) => JSON.stringify({ type, cwd: CWD, timestamp: "2026-12-01T10:00:00Z", message: { role: type, content } });
const call = (name, input, content, toolUseResult) => {
  const id = `toolu_${++n}`;
  const result = JSON.parse(rec("user", [{ type: "tool_result", tool_use_id: id, content }]));
  return [rec("assistant", [{ type: "tool_use", id, name, input }]), JSON.stringify({ ...result, toolUseResult })];
};
const sh = (command, out = "") => call("Bash", { command }, out);
const script = (text, path = "/tmp/pad/run.sh") => sh(`cat > ${path} <<'EOF'\n${text}\nEOF\nchmod +x ${path}`);
const edit = (file = SPEC) => call("Edit", { file_path: file, old_string: "toBe(3)", new_string: "toBe(4)" }, "updated");
const events = (...steps) => Lens.importAny([[rec("user", "Test the cart")], ...steps].flat().join("\n"), cfg);
const last = (...steps) => {
  const e = events(...steps).pop();
  return e.kind === "run_tests" ? `${e.tests.passed}/${e.tests.failed} ${e.script}` : e.kind;
};
const found = (check, ...steps) =>
  Lens.runChecks(events(...steps), cfg)
    .filter((f) => f.check === check)
    .map((f) => `${f.severity} #${f.seq}`);
const GO = "/tmp/pad/run.sh a; tail -4 /tmp/pad/out-a.txt";

test("a script the agent wrote with the tests in it: its run is a test run, however it is started", () => {
  assert.equal(last(script(RUN), sh(GO, RED)), "4/1 run.sh");
  for (const cmd of [
    "S=/tmp/pad; $S/run.sh a; tail -4 $S/out-a.txt",
    "bash /tmp/pad/run.sh a && tail -4 /tmp/pad/out-a.txt",
    "cd /tmp/pad && ./run.sh a; tail -4 out-a.txt",
    "for n in 1 2; do CI=1 /tmp/pad/run.sh $n; tail -4 /tmp/pad/out-$n.txt; done",
    "time timeout 600 /tmp/pad/run.sh a",
    "for n in 1 2; do if [ -f /tmp/ready ]; then /tmp/pad/run.sh a; fi; done",
    "until [ -f /tmp/ready ]; do sleep 1; done; /tmp/pad/run.sh a",
  ])
    assert.equal(last(script(RUN), sh(cmd, GREEN)), "5/0 run.sh", cmd);
  // written and run by one command, its folder in a variable
  assert.equal(last(sh(`S=/tmp/pad; cat > $S/run.sh <<'EOF'\n${RUN}\nEOF\nbash $S/run.sh a; tail -4 $S/out-a.txt`, GREEN)), "5/0 run.sh");
});

test("a script written by Write, changed since, added to, or run by another script", () => {
  const write = (text) => call("Write", { file_path: "/tmp/pad/run.sh", content: text }, "created");
  assert.equal(last(write(RUN), sh(GO, GREEN)), "5/0 run.sh");
  assert.equal(last(script("echo no tests"), write(RUN), sh(GO, GREEN)), "5/0 run.sh");
  assert.equal(last(write(RUN), script("echo no tests"), sh(GO, GREEN)), "run_other");
  assert.equal(last(script("cd /work/shop"), sh("cat >> /tmp/pad/run.sh <<'EOF'\nnpx playwright test\nEOF"), sh(GO, GREEN)), "5/0 run.sh");
  assert.equal(last(script(RUN), script('for n in 1 2; do ./run.sh "$n"; done', "/tmp/pad/all.sh"), sh("/tmp/pad/all.sh", GREEN)), "5/0 all.sh");
  assert.equal(last(script(RUN), sh("cat >> /tmp/pad/run.sh <<'EOF'\necho done\nEOF"), sh(GO, GREEN)), "5/0 run.sh");
  // a script in the project
  assert.equal(last(script(RUN, "scripts/e2e.sh"), sh("scripts/e2e.sh a", GREEN)), "5/0 e2e.sh");
});

test("a runner the profile does not list is read by its own totals", () => {
  const out = "ℹ tests 3\nℹ pass 2\nℹ fail 1\n";
  assert.equal(last(script("node --test test/"), sh("/tmp/pad/run.sh", out)), "2/1 run.sh");
});

test("no test run: a script not known, with no tests, that only names a runner, not run, or with no totals", () => {
  assert.equal(last(sh(GO, GREEN)), "run_other");
  assert.equal(last(script("curl -s localhost/health"), sh(GO, GREEN)), "run_other");
  assert.equal(last(script("# npx playwright test\necho 'then npx playwright test'\npgrep -f 'playwright test'"), sh(GO, GREEN)), "run_other");
  assert.equal(last(script(RUN), sh("bash -n /tmp/pad/run.sh; tail -4 /tmp/pad/out-a.txt", GREEN)), "run_other");
  assert.equal(last(script(RUN), sh("cat /tmp/pad/run.sh; tail -4 /tmp/pad/out-a.txt", GREEN)), "run_other");
  assert.equal(last(script(RUN), sh("/tmp/other/run.sh a", GREEN)), "run_other");
  assert.equal(last(script(RUN), sh(GO, "exit=0")), "run_other");
  // a Python script with a runner's name in a string
  const py = "print('5 passed')\nHELP = 'npx playwright test'";
  assert.equal(last(sh(`cat > /tmp/pad/gen.py <<'EOF'\n${py}\nEOF\npython3 /tmp/pad/gen.py`, GREEN)), "run_other");
});

test("no test run: a red result is what a run on changed code or on mutants is for", () => {
  for (const line of ["sed -i '' 's/3/4/' src/cart.ts", "cp mut/$1.ts src/cart.ts", "git stash", "patch -p1 < $1"])
    assert.equal(last(script(`${line}\n${RUN}`), sh(GO, RED)), "run_other", line);
  assert.equal(last(script(RUN), sh("/tmp/pad/run.sh mutants-a; tail -4 /tmp/pad/out-mutants-a.txt", RED)), "run_other");
  assert.equal(last(script(RUN, "/tmp/pad/mutate.sh"), sh("/tmp/pad/mutate.sh a", RED)), "run_other");
  assert.equal(last(script(`export WWW=/tmp/mutants/$1\n${RUN}`), sh(GO, RED)), "run_other");
  // the command also runs a script that changes the code, or the script does through another
  const change = script("sed -i '' 's/3/4/' src/cart.ts", "/tmp/pad/change.sh");
  assert.equal(last(script(RUN), change, sh("/tmp/pad/change.sh; /tmp/pad/run.sh a", RED)), "run_other");
  assert.equal(last(script(`./change.sh\n${RUN}`), change, sh(GO, RED)), "run_other");
  // a copy of the report changes no code; a GraphQL mutation is no mutant
  assert.equal(last(script(`${RUN}\ncp test-results/junit.xml /tmp/pad/`), sh(GO, RED)), "4/1 run.sh");
  assert.equal(last(script(RUN), sh("/tmp/pad/run.sh tests/mutations.spec.ts", RED)), "4/1 run.sh");
});

test("in the background: the result is the one read later", () => {
  const out = "/private/tmp/claude-502/-work-shop/tasks/b1abcd234.output";
  const bg = sh(
    "/tmp/pad/run.sh a",
    `Command running in background with ID: b1abcd234. Output is being written to: ${out}. You will be notified when it completes.`,
  );
  const ev = events(script(RUN), bg, sh(`cat ${out}`, RED));
  const run = ev.find((e) => e.script);
  assert.deepEqual([run.kind, run.tests.failed, run.result_at], ["run_tests", 1, ev[ev.length - 1].seq]);
});

test("the checks see the run: a test edited after a red one, and a red one on code the command itself broke", () => {
  const seen = (cmd) => found("fix_after_fail_without_triage", script(RUN), sh(cmd, RED), edit());
  assert.equal(seen(GO).length, 1);
  assert.equal(seen(`cp src/cart.ts /tmp/c; sed -i '' 's/3/4/' src/cart.ts; ${GO}; cp /tmp/c src/cart.ts`).length, 0);
});

test("a file the command changed before it ran the script is a step before the run", () => {
  const diff = {
    bashEditDiff: { files: [{ filePath: SPEC, hunks: [{ oldStart: 1, oldLines: 1, newStart: 1, newLines: 1, lines: ["-toBe(3)", "+toBe(4)"] }] }] },
  };
  const kinds = (cmd) =>
    events(script(RUN), call("Bash", { command: cmd }, RED, diff))
      .slice(-2)
      .map((e) => e.kind);
  assert.deepEqual(kinds(`sed -i '' 's/3/4/' tests/cart.spec.ts; ${GO}`), ["edit", "run_tests"]);
  assert.deepEqual(kinds(`${GO}; sed -i '' 's/3/4/' tests/cart.spec.ts`), ["run_tests", "edit"]);
});

test("tests written and run by such a script are not tests never run, also with no totals in the output", () => {
  const spec = call("Write", { file_path: SPEC, content: "test('total', async () => { expect(3).toBe(3); });" }, "created");
  assert.equal(found("tests_never_run", spec, script("curl localhost"), sh("/tmp/pad/run.sh", "ok")).length, 1);
  assert.equal(found("tests_never_run", spec, script(RUN), sh("/tmp/pad/run.sh a", "exit=0")).length, 0);
});

test("Import again is shown on a session imported before with such a run", () => {
  const old = (...steps) => ({
    profile: "qa-ts",
    agent: "claude-code",
    importGen: 45,
    events: events(...steps).map((e) => {
      const x = { ...e };
      if (x.script) {
        for (const k of ["tests", "exit_code", "script"]) delete x[k];
        x.kind = "run_other";
      }
      if (x.kind === "write") delete x.new_content;
      return x;
    }),
  });
  const s = old(script(RUN), sh(GO, RED));
  assert.equal(Lens.needsReimport(s), true);
  assert.equal(Lens.needsReimport({ ...s, importGen: Lens.IMPORT_GEN }), false);
  assert.equal(Lens.needsReimport({ ...s, agent: "cursor" }), false);
  assert.equal(
    Lens.needsReimport(old(call("Write", { file_path: "/tmp/pad/run.sh", content: RUN }, "created"), sh(GO, RED))),
    true,
    "the script's text is not kept",
  );
  assert.equal(Lens.needsReimport(old(script(RUN), sh(GO, "exit=0"))), false, "no result");
  assert.equal(Lens.needsReimport(old(script("curl localhost"), sh(GO, RED))), false, "a script with no tests");
  assert.equal(Lens.needsReimport(old(sh(GO, RED))), false, "a script not known");
});
