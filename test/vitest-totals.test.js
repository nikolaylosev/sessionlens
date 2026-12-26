// The totals of Vitest and Jest: tests are counted, not files (0.8.21).
const { test } = require("node:test");
const assert = require("node:assert/strict");
const Lens = require("../media/lens.js");

const read = (out, profile = "qa-ts") => {
  const r = Lens.parseTests(out, Lens.profile(profile));
  return r && [r.passed, r.failed, r.errors];
};
const vitest = (files, tests) => ` ✓ src/a.test.ts (2 tests) 3ms\n\n Test Files  ${files}\n      Tests  ${tests}\n   Start at  10:00:00\n   Duration  310ms\n`;
const PROFILES = ["qa-ts", "qa-python", "qa-generic"];

test("Vitest: the Tests line is the result, not the Test Files line above it", () => {
  for (const p of PROFILES) {
    assert.deepEqual(read(vitest("1 passed (1)", "2 passed (2)"), p), [2, 0, 0], p);
    assert.deepEqual(read(vitest("3 passed (3)", "41 passed (41)"), p), [41, 0, 0], p);
    assert.deepEqual(read(vitest("1 failed | 2 passed (3)", "4 failed | 36 passed | 1 skipped (41)"), p), [36, 4, 0], p);
    assert.deepEqual(read(vitest("2 failed (2)", "3 failed (3)"), p), [0, 3, 0], p);
  }
  assert.deepEqual(read("      Tests  5 passed (5)\n"), [5, 0, 0], "the Tests line alone, after a tail");
  assert.deepEqual(read("packages/a test:  Test Files  1 passed (1)\npackages/a test:       Tests  7 passed (7)\n"), [7, 0, 0], "a workspace's prefix");
});

test("Vitest: a file that did not load fails the run, whatever its tests say", () => {
  for (const p of PROFILES) {
    assert.deepEqual(read(vitest("1 failed | 2 passed (3)", "5 passed (5)"), p), [5, 1, 0], p);
    assert.deepEqual(read(vitest("1 failed (1)", "no tests"), p), [0, 1, 0], p);
  }
});

test("Vitest twice, or with another runner, in one command: a failure of either is kept", () => {
  const green = vitest("1 passed (1)", "2 passed (2)"),
    red = vitest("1 failed (1)", "1 failed | 3 passed (4)"),
    broken = vitest("1 failed (1)", "no tests");
  for (const p of PROFILES) {
    assert.deepEqual(read(green + red, p), [5, 1, 0], p);
    assert.deepEqual(read(red + green, p), [5, 1, 0], p);
    assert.deepEqual(read(broken + green, p), [2, 1, 0], `${p}: the file that did not load is of the first run only`);
    assert.deepEqual(read(broken + "      Tests  5 passed (5)\n", p), [5, 1, 0], `${p}: also when the second run's files are cut off`);
  }
  assert.deepEqual(read(green + "  2 failed\n    [chromium] › a.spec.ts:3:5 › pays\n  3 passed (10.2s)\n"), [5, 2, 0], "Playwright after it");
  for (const p of ["qa-python", "qa-generic"]) {
    assert.deepEqual(read("==== 1 failed, 6 passed in 1.12s ====\n" + green, p), [8, 1, 0], p);
    assert.deepEqual(read("FAILED tests/test_a.py::test_x\n1 failed, 6 passed in 1.12s\n" + green, p), [8, 1, 0], p);
    assert.deepEqual(read("2 errors in 0.12s\n" + green, p), [2, 0, 2], p);
    assert.deepEqual(read("6 passed in 1.12s\n" + red, p), [9, 1, 0], `${p}: Vitest is the red one`);
  }
  const r = Lens.parseTests("FAILED tests/test_a.py::test_x\n1 failed, 6 passed in 1.12s\n" + green, Lens.profile("qa-python"));
  assert.deepEqual(r.failed_names, ["tests/test_a.py::test_x"], "the other runner's names stay");
});

test("an error of tsc or ESLint beside a green Vitest run is no failed test", () => {
  for (const p of PROFILES)
    for (const lint of ["Found 1 error.\n", "✖ 3 problems (3 errors, 0 warnings)\n"]) {
      assert.deepEqual(read(vitest("1 passed (1)", "2 passed (2)") + lint, p), [2, 0, 0], p + lint);
      assert.deepEqual(read(lint + vitest("1 passed (1)", "2 passed (2)"), p), [2, 0, 0], lint + p);
    }
});

test("no Vitest totals: read as before", () => {
  assert.deepEqual(read(" Test Files  1 failed | 2 passed (3)\n"), [2, 1, 0], "the files' line alone");
  assert.deepEqual(read("  2 failed\n  15 passed (1.2m)\n"), [15, 2, 0], "Playwright");
  assert.deepEqual(read("1 failed, 2 passed in 0.2s", "qa-python"), [2, 1, 0]);
  assert.equal(read("const out = `Tests  ${n} passed`;\n"), null, "code that prints such a line");
});

test("Jest: a suite that did not load fails the run, and a todo does not hide the tests' line", () => {
  const jest = (suites, tests) => `Test Suites: ${suites}\nTests:       ${tests}\nSnapshots:   0 total\nTime:        1.2 s\n`;
  assert.deepEqual(read(jest("2 passed, 2 total", "9 passed, 9 total")), [9, 0, 0]);
  assert.deepEqual(read(jest("1 failed, 1 passed, 2 total", "5 passed, 5 total")), [5, 1, 0]);
  assert.deepEqual(read(jest("1 failed, 1 total", "0 total")), [0, 1, 0]);
  assert.deepEqual(read(jest("1 failed, 1 passed, 2 total", "3 failed, 1 skipped, 1 todo, 5 passed, 10 total")), [5, 3, 0]);
  assert.deepEqual(read(jest("1 passed, 1 total", "1 todo, 8 passed, 9 total")), [8, 0, 0]);
});

test("Import again: a run whose totals read otherwise now", () => {
  const s = (importGen, tests, text, over) => ({
    profile: "qa-ts",
    importGen,
    findings: [],
    events: [
      { seq: 1, kind: "user", text: "go" },
      { seq: 2, kind: "run_tests", tool: "Bash", cmd: "npx vitest run", exit_code: 0, tests: { errors: 0, failed_names: [], ...tests }, text, ...over },
    ],
  });
  const two = vitest("1 passed (1)", "2 passed (2)");
  assert.ok(Lens.IMPORT_GEN >= 42);
  assert.equal(Lens.needsReimport(s(41, { passed: 1, failed: 0 }, two)), true);
  assert.equal(Lens.needsReimport(s(42, { passed: 1, failed: 0 }, two)), false, "imported with this version");
  assert.equal(Lens.needsReimport(s(41, { passed: 2, failed: 0 }, two)), false, "as many files as tests");
  assert.equal(Lens.needsReimport(s(41, { passed: 1, failed: 0 }, "1 passed (2s)")), false, "no totals in its text");
  assert.equal(Lens.needsReimport(s(41, { passed: 5, failed: 0 }, "Test Suites: 1 failed, 1 passed, 2 total\nTests:       5 passed, 5 total\n")), true, "Jest");
  // the profile does not list the runner: read by its output, whatever the runner
  const java = { ...s(41, { passed: 2, failed: 0, errors: 1 }, two + "Found 1 error.\n"), profile: "qa-java" };
  assert.equal(Lens.needsReimport(java), true);
  assert.equal(Lens.needsReimport({ ...java, events: java.events.map((e) => (e.tests ? { ...e, tests: { ...e.tests, errors: 0 } } : e)) }), false);
});
