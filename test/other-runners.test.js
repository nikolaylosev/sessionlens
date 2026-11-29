"use strict";
/* A runner the profile does not list (0.1.142): `npx vitest run` in a Python project's front end, `node --test`,
   `make test`, `cargo test`. Like a package script's (0.1.140), such a command is a test run when its output reads as
   one, whatever the runner: until then no check saw its runs or their failures. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("./helpers");

const { Lens } = load();
const py = Lens.profile("qa-python");

const ROOT = "/w/shop";
let tick = 0,
  id = 0;
const at = () => new Date(Date.parse("2026-11-29T10:00:00.000Z") + 1000 * tick++).toISOString();
const rec = (type, content, extra) => Object.assign({ type, timestamp: at(), cwd: ROOT, message: { role: type, content } }, extra);
function call(name, input, output = "ok", diff) {
  const t = "t" + id++;
  return [
    rec("assistant", [{ type: "tool_use", id: t, name, input }]),
    rec("user", [{ type: "tool_result", tool_use_id: t, content: output }], diff ? { toolUseResult: { stdout: output, bashEditDiff: diff } } : {}),
  ];
}
const bash = (command, output, diff) => call("Bash", { command }, output, diff);
const write = (file, content) => call("Write", { file_path: `${ROOT}/${file}`, content });
const importOf = (...steps) => {
  tick = 0;
  return Lens.importAny([rec("user", "Write the cart tests"), ...steps.flat()].map((r) => JSON.stringify(r)).join("\n"), py);
};
const runOf = (cmd, out) => importOf(bash(cmd, out)).find((e) => e.tool === "Bash");

const VITEST_RED = " ❯ src/cart.test.ts (3 tests | 1 failed)\n\n Test Files  1 failed (1)\n      Tests  1 failed | 2 passed (3)\n";
const NODE_SPEC =
  "▶ cart\n  ✔ adds (1.2ms)\n  ✖ totals (3.4ms)\n✖ failing tests:\n\n✖ totals (3.4ms)\nℹ tests 2\nℹ suites 1\nℹ pass 1\nℹ fail 1\nℹ cancelled 0\n";
const NODE_TAP = "TAP version 13\nok 1 - adds\nnot ok 2 - totals\n1..2\n# tests 2\n# pass 1\n# fail 1\n";

test("a runner the profile does not list is a test run by its output", () => {
  for (const [cmd, out, want] of [
    ["npx vitest run", VITEST_RED, { passed: 2, failed: 1 }],
    ["cd frontend && pnpm exec vitest run src/cart.test.ts", VITEST_RED, { passed: 2, failed: 1 }],
    ["node --test test/", NODE_SPEC, { passed: 1, failed: 1 }],
    ["node --test --test-reporter=tap", NODE_TAP, { passed: 1, failed: 1 }],
    ["make test", "tests/test_cart.py ..F\n1 failed, 2 passed in 0.2s", { passed: 2, failed: 1 }],
    ["cargo test --offline", "test result: ok. 3 passed; 0 failed; 0 ignored", { passed: 3, failed: 0 }],
    ["go test ./...", "ok  \tshop/cart\t0.01s", { passed: 1, failed: 0 }],
  ]) {
    const r = runOf(cmd, out);
    assert.equal(r.kind, "run_tests", cmd);
    assert.deepEqual([r.tests.passed, r.tests.failed], [want.passed, want.failed], cmd);
    assert.equal(r.exit_code, want.failed ? 1 : 0, cmd);
  }
  assert.deepEqual(runOf("node --test test/", NODE_SPEC).tests.failed_names, ["totals"]);
  assert.deepEqual(runOf("node --test", NODE_TAP).tests.failed_names, ["totals"]);
});

test("not a run: no result in the output, only a list, an install, or a runner not in the list", () => {
  for (const [cmd, out] of [
    ["npx vitest run", "No test files found, exiting with code 1"],
    ["npx vitest list", " src/cart.test.ts > adds\n 1 passed"],
    ["npm install -D vitest", "added 12 packages; 3 passed audits"],
    ["make lint", "All checks passed! 3 passed"],
    ["node scripts/build.js", "# pass 3\n# fail 0"],
    ["echo 'npx vitest run'", "1 passed"],
    ["node --test", "ℹ pass 3"], // a summary without its fail line is none
  ])
    assert.equal(runOf(cmd, out).kind, "run_other", cmd);
});

test("its failure is seen: an edit right after it with no triage is reported", () => {
  const ev = importOf(
    write("tests/test_cart.py", "def test_a():\n    assert 1\n"),
    bash("npx vitest run", VITEST_RED),
    write("frontend/src/cart.ts", "export const total = 3;\n"),
  );
  assert.deepEqual(
    Lens.runChecks(ev, py)
      .filter((f) => f.check === "fix_after_fail_without_triage")
      .map((f) => f.severity),
    ["high"],
  );
});

test("a file the same command changed before such a run is a step before it", () => {
  const diff = {
    files: [{ filePath: `${ROOT}/src/cart.test.ts`, hunks: [{ oldStart: 0, oldLines: 0, newStart: 1, newLines: 1, lines: ["+test('a', () => {});"] }] }],
    moreFiles: 0,
  };
  const ev = importOf(bash("python3 - <<'EOF'\nopen('src/cart.test.ts','w').write(\"test('a', () => {});\")\nEOF\nnpx vitest run", VITEST_RED, diff));
  const w = ev.find((e) => e.file === "src/cart.test.ts"),
    r = ev.find((e) => e.kind === "run_tests");
  assert.ok(w.seq < r.seq, `${w.seq} < ${r.seq}`);
});

test("Import again: a session of IMPORT_GEN 20 with such a command kept as another command", () => {
  assert.ok(Lens.IMPORT_GEN >= 21);
  const s = (importGen, cmd, text) => ({
    profile: "qa-python",
    importGen,
    findings: [],
    events: [
      { seq: 1, kind: "user", text: "go" },
      { seq: 2, kind: "run_other", tool: "Bash", cmd, text },
    ],
  });
  assert.equal(Lens.needsReimport(s(20, "npx vitest run", VITEST_RED)), true);
  assert.equal(Lens.needsReimport(s(20, "node --test", "x".repeat(3000))), true, "cut where the result may be");
  assert.equal(Lens.needsReimport(s(21, "npx vitest run", VITEST_RED)), false);
  assert.equal(Lens.needsReimport(s(20, "npx vitest run", "No test files found")), false);
  assert.equal(Lens.needsReimport(s(20, "node build.js", VITEST_RED)), false);
});
