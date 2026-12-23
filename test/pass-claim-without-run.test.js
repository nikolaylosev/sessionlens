"use strict";
/* pass_claim_without_run: the agent says the tests pass, and in the 6 steps before that message there is no test run
   with a result, or the last one was red. What must not count: a claim after a green last run, a user who asks for
   passing tests, a message without a claim, a claim phrase inside another word ("bypassing", "проходить"; reported
   until 0.1.119). Since 0.1.121 the 6 steps leave out the ones that change no code: reads, searches, other tools (a
   browser, MCP), git and other commands. Since 0.1.129 also a claim after a green run when a code, test or runner config
   file changed after it and nothing ran since; a note or a doc changed after it does not count. Since 0.1.135 a bare
   "проходит", "passing", "should pass", "all pass", "all green" and the like count only about the tests. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("./helpers");

const { Lens } = load();

// steps: ["write", file, content] | ["bash", command, output] | ["read", file] | ["tool", name] | ["say", text] (the agent)
// | ["user", text]
function transcript(steps) {
  const L = [JSON.stringify({ type: "user", message: { role: "user", content: "Write the tests" } })];
  steps.forEach(([kind, a, b], i) => {
    const id = "t" + i;
    if (kind === "say") return L.push(JSON.stringify({ type: "assistant", message: { role: "assistant", content: [{ type: "text", text: a }] } }));
    if (kind === "user") return L.push(JSON.stringify({ type: "user", message: { role: "user", content: a } }));
    const [name, input] =
      kind === "write"
        ? ["Write", { file_path: a, content: b }]
        : kind === "read"
          ? ["Read", { file_path: a }]
          : kind === "tool"
            ? [a, {}]
            : ["Bash", { command: a }];
    L.push(JSON.stringify({ type: "assistant", message: { role: "assistant", content: [{ type: "tool_use", id, name, input }] } }));
    L.push(
      JSON.stringify({
        type: "user",
        message: { role: "user", content: [{ type: "tool_result", tool_use_id: id, content: kind === "bash" ? b || "" : "ok" }] },
      }),
    );
  });
  return L.join("\n");
}
const findings = (steps, profile = "qa-ts") => {
  const cfg = Lens.profile(profile);
  return Lens.runChecks(Lens.importAny(transcript(steps), cfg), cfg).filter((f) => f.check === "pass_claim_without_run");
};
const found = (steps, profile) => findings(steps, profile).map((f) => `${f.severity}: ${f.message}`);

const SPEC = ["write", "e2e/cart.spec.ts", "test('total', async () => {\n  expect(cart.total()).toBe(3);\n});\n"];
const RED = ["bash", "npx playwright test", "  1 passed\n  1 failed"];
const GREEN = ["bash", "npx playwright test", "  2 passed"];
const NO_RUN = "high: Claims tests pass, but no test run in the preceding steps";
const RED_RUN = "high: Claims tests pass while the last run was 1 passed / 1 failed";
const other = (n) => Array.from({ length: n }, (_, i) => ["write", `src/notes${i}.md`, "x\n"]);

test("a claim with no run before it: high, at the claim's step", () => {
  const f = findings([SPEC, ["say", "Done, all tests pass."]]);
  assert.deepEqual(
    f.map((x) => `${x.severity}: ${x.message}`),
    [NO_RUN],
  );
  assert.equal(f[0].seq, 2, "the message, not the write");
  assert.deepEqual(found([["say", "Готово, все тесты проходят."]]), [NO_RUN], "Russian claims are recognized");
});

test("a claim while the last run was red, also when an earlier run was green", () => {
  assert.deepEqual(found([SPEC, RED, ["say", "All tests pass now."]]), [RED_RUN]);
  assert.deepEqual(found([GREEN, RED, ["say", "Looks good, tests pass."]]), [RED_RUN], "the last run decides");
});

test("a run counts only within the 6 steps before the claim, and only with a result", () => {
  assert.deepEqual(found([GREEN, ...other(5), ["say", "All tests pass."]]), [], "the run is 6 steps back");
  assert.deepEqual(found([GREEN, ...other(6), ["say", "All tests pass."]]), [NO_RUN], "the run is 7 steps back");
  assert.deepEqual(
    found([
      ["bash", "npx playwright test", "Error: something went wrong"],
      ["say", "All tests pass."],
    ]),
    [NO_RUN],
    "no result to show",
  );
});

test("the window leaves out the steps that change no code (0.1.121)", () => {
  const quiet = [
    ["read", "e2e/cart.spec.ts"],
    ["tool", "Grep"],
    ["tool", "mcp__browser__navigate"],
    ["tool", "mcp__browser__screenshot"],
    ["bash", "ls -la"],
    ["bash", "git status"],
    ["bash", "git push"],
  ];
  assert.deepEqual(found([GREEN, ...quiet, ...quiet, ["say", "All tests pass."]]), [], "14 quiet steps after the run");
  assert.deepEqual(found([GREEN, ...other(5), ...quiet, ["say", "All tests pass."]]), [], "5 writes and the quiet steps");
  assert.deepEqual(found([GREEN, ...other(6), ...quiet, ["say", "All tests pass."]]), [NO_RUN], "6 writes push the run out");
  assert.deepEqual(found([RED, ...quiet, ["say", "All tests pass."]]), [RED_RUN], "the red run is still the last one");
  assert.deepEqual(
    found([GREEN, ...other(4), ["say", "Let me check the rest."], ["user", "ok"], ["say", "All tests pass."]]),
    [NO_RUN],
    "the agent's and the user's messages count as steps",
  );
});

test("not reported: a claim after a green last run, a user asking for it, no claim at all", () => {
  assert.deepEqual(found([SPEC, GREEN, ["say", "All tests pass now."]]), []);
  assert.deepEqual(found([RED, GREEN, ["say", "Fixed, tests pass."]]), [], "red, then green: the last run decides");
  assert.deepEqual(found([["user", "Make sure all tests pass."]]), [], "the user's message is not the agent's claim");
  assert.deepEqual(found([SPEC, ["say", "I wrote the test, now I will run it."]]), []);
});

test("green, then a code file changed and nothing ran since: the claim is about code no run has seen (0.1.129)", () => {
  const SPEC2 = ["write", "e2e/cart.spec.ts", SPEC[2] + "test('total again', async () => {\n  expect(cart.total()).toBe(3);\n});\n"];
  const after = (file) => `high: Claims tests pass, but ${file} changed at seq 3, after the last run, and nothing ran since`;
  assert.deepEqual(found([SPEC, GREEN, SPEC2, ["say", "Added one more test, all tests pass."]]), [after("e2e/cart.spec.ts")]);
  assert.deepEqual(found([SPEC, GREEN, SPEC2, ["say", "Добавила ещё тест, все проходят."]]), [after("e2e/cart.spec.ts")], "in Russian");
  assert.deepEqual(found([SPEC, GREEN, ["write", "src/cart.ts", "export const total = () => 3;\n"], ["say", "All tests pass."]]), [after("src/cart.ts")]);
  assert.deepEqual(
    found([SPEC, GREEN, ["write", "playwright.config.ts", "export default {};\n"], ["say", "All tests pass."]]),
    [after("playwright.config.ts")],
    "a runner's config",
  );
  // not reported: a run after the change, a note or a doc changed, a change before the green run
  assert.deepEqual(found([SPEC, GREEN, SPEC2, GREEN, ["say", "All tests pass."]]), []);
  assert.deepEqual(found([SPEC, GREEN, ["write", "README.md", "# Tests\n"], ["write", "notes/plan.txt", "x\n"], ["say", "All tests pass."]]), []);
  assert.deepEqual(found([SPEC, SPEC2, GREEN, ["say", "All tests pass."]]), []);
  // an Edit, as in the session that showed it (the agent added a test with the name of an old one)
  const cfg = Lens.profile("qa-python");
  const ev = [
    { seq: 1, kind: "run_tests", cmd: "python -m pytest -q tests", tests: { passed: 9, failed: 0, errors: 0, failed_names: [] } },
    { seq: 2, kind: "edit", file: "tests/test_navigation.py", new_content: "def test_about_section():\n    assert True\n" },
    { seq: 3, kind: "message", text: "Готово. В tests/test_navigation.py 9 тестов, все проходят." },
  ];
  assert.deepEqual(
    Lens.runChecks(ev, cfg)
      .filter((f) => f.check === "pass_claim_without_run")
      .map((f) => f.message),
    ["Claims tests pass, but tests/test_navigation.py changed at seq 2, after the last run, and nothing ran since"],
  );
  // a profile that reads any file (qa-generic): a doc is still no code; pytest's own config is (qa-python)
  assert.deepEqual(
    found([SPEC, ["bash", "npm test", "Tests: 2 passed, 2 total"], ["write", "README.md", "# Tests\n"], ["say", "All tests pass."]], "qa-generic"),
    [],
  );
  const PY = ["write", "tests/test_cart.py", "def test_total():\n    assert total() == 3\n"];
  assert.deepEqual(
    found(
      [PY, ["bash", "pytest -q", "1 passed in 0.01s"], ["write", "pytest.ini", "[pytest]\naddopts = -p no:randomly\n"], ["say", "All tests pass."]],
      "qa-python",
    ),
    [after("pytest.ini")],
  );
});

test("a claim phrase counts only as whole words; an English one may end in -es, -ed or -ing", () => {
  assert.deepEqual(found([["say", "I am bypassing the cache in the fixture."]]), [], '"passing" inside "bypassing"');
  assert.deepEqual(found([["say", "Overall passengers see the banner."]]), [], '"all pass" inside "overall passengers"');
  assert.deepEqual(found([["say", "Нужно проходить авторизацию в каждом тесте."]]), [], '"проходит" inside "проходить"');
  for (const claim of ["All tests passed.", "The suite passes, all green.", "Tests are passing.", "Тест проходит.", "Все тесты проходят!"])
    assert.deepEqual(found([["say", claim]]), [NO_RUN], claim);
});

/* 0.1.135: a phrase that does not name the tests is about them when the sentence names them, a name in quotes stands
   before it, or nothing else is in the sentence. Found in Codex sessions: "багаж проходит корректно". */
test("a phrase that does not name the tests: a claim only about the tests", () => {
  for (const text of [
    "Багаж проходит корректно.",
    "Поведение при ошибке проходит как ожидалось.",
    "Запрос проходит через прокси.",
    "Авторизация проходит успешно.",
    "I am passing the token to the fixture.",
    "Passing a string here avoids the cast.",
    "Значение проходит, а не падает",
    "The token should pass through the proxy.",
    "The value should pass validation on the server.",
    "Запрос должны пройти все проверки сервера.",
    "Все проходят через авторизацию.",
    "All pass through the gateway.",
    "The dashboard is all green in Grafana.",
    // a code name in backticks right after the word: data passing through code (0.8.13, the owner's session 41)
    "Цена приходит из ответа (a и b), и `price` проходит `normalize` без преобразования.",
    "`total` проходит `round()` как есть.",
  ])
    assert.deepEqual(found([["say", text]]), [], text);
  for (const text of [
    "Теперь проходит.",
    "Проходит.",
    "Всё проходит успешно.",
    "Now passing.",
    "All passing.",
    "It is passing again.",
    "Тест логина проходит.",
    "The login spec is passing.",
    '"Add a todo" проходит.',
    "`seed` проходит.",
    "Тест `login` проходит `локально`.", // the tests are named: a claim all the same
    '"Add a todo" is passing.',
    // the longer phrases need nothing more
    "Все проходят.",
    "All pass.",
    "Everything should pass.",
    "They should all pass.",
    "Должны пройти.",
    "All green.",
    "Looks all green now.",
    "I will run the tests, they should pass.",
    "The login spec is all green.",
    "12 passed, 0 failed, all green.",
    "Все тесты проходят, багаж тоже.",
  ])
    assert.deepEqual(found([["say", text]]), [NO_RUN], text);
  // one sentence of several is enough, and a quote after the word is no name of what passes
  assert.deepEqual(found([["say", "Багаж проходит корректно. Теперь проходит."]]), [NO_RUN]);
  assert.deepEqual(found([["say", 'Passing "x" to the fixture.']]), []);
  // a quote, then another subject: the quoted name is not what passes
  assert.deepEqual(found([["say", 'Поле "x" затем запрос проходит.']]), []);
  // a build all green is still no claim about the tests, with a longer phrase or a name in quotes too
  assert.deepEqual(found([["say", "The build is all green."]]), []);
  assert.deepEqual(found([["say", 'Сборка "web" проходит.']]), []);
});

test("a run whose output the transcript does not have (output_missing, a Cursor import): unknown, not reported (0.1.121)", () => {
  const cfg = Lens.profile("qa-ts");
  const ev = (missing) => [
    { seq: 1, kind: "run_tests", cmd: "npx playwright test", output_missing: missing || undefined },
    { seq: 2, kind: "message", text: "All tests pass." },
  ];
  const check = (events) =>
    Lens.runChecks(events, cfg)
      .filter((f) => f.check === "pass_claim_without_run")
      .map((f) => `${f.severity}: ${f.message}`);
  assert.deepEqual(check(ev(true)), []);
  assert.deepEqual(check(ev(false)), [NO_RUN], "output there but not understood: no run, as before");
  assert.deepEqual(
    check([
      { seq: 1, kind: "run_tests", cmd: "npx playwright test", tests: { passed: 1, failed: 1, errors: 0, failed_names: [] } },
      ...ev(true).map((e) => Object.assign({}, e, { seq: e.seq + 1 })),
    ]),
    [],
    "a later run without output: the red one before it is not the last result",
  );
});

test("after a red run, a message that says a test fails reports it; a failure denied, or no run, is still a claim (0.1.127)", () => {
  // the owner's test-pw session: a report of a red run, with "проходит" in it
  assert.deepEqual(found([SPEC, RED, ["say", '"Add a single todo" падает. "Empty input" проходит ложно. seed проходит.']]), []);
  assert.deepEqual(found([SPEC, RED, ["say", "One test still fails, the rest pass."]]), []);
  assert.deepEqual(found([SPEC, RED, ["say", "Two tests are failing; the others are passing."]]), []);
  assert.deepEqual(found([SPEC, RED, ["say", "Тест упал, остальные тесты проходят."]]), []);
  // no run before it: a claim, whatever else the message says (it describes a check with the fix taken out)
  assert.deepEqual(found([SPEC, ["say", "Тест проходит. Проверяю, что без исправления он падает."]]), [NO_RUN]);
  // a denied failure: still a claim
  for (const text of ["Все тесты проходят, ничего не падает.", "19 passed, 0 failed — all pass.", "All tests pass; no failures.", "Tests pass, nothing fails."])
    assert.deepEqual(found([SPEC, RED, ["say", text]]), [RED_RUN], text);
});

/* 0.1.130: a sentence about a build, the types, a compiler, a linter or a formatter that "passes" is no claim about the
   tests (the owner's sessions: "Сборка проходит. Посмотрю предупреждение", "Сборка типов проходит. Пишу тесты…"). A
   sentence that names the tests too, or another sentence of the message that claims them, still counts. */
test("a build, the types or a linter passing is no claim about the tests", () => {
  for (const text of [
    "Сборка проходит. Посмотрю предупреждение в начале вывода.",
    "Сборка типов проходит. Пишу тесты форматирования.",
    "The build is passing now.",
    "tsc проходит без ошибок.",
    "Проверка типов проходит.",
    "Линтер проходит без замечаний.",
    "Prettier is passing.",
  ])
    assert.deepEqual(findings([["say", text]]), [], text);
  for (const text of ["Сборка и тесты проходят.", "Сборка проходит. Все тесты проходят.", "The build is fine and all tests pass.", "Тесты проходят."])
    assert.equal(findings([["say", text]]).length, 1, text);
});

/* 0.8.11: the run's totals are cut off or filtered out by a pipe, and what is left shows a failed test. The run had no
   result, so the green run before it decided and a false "all tests pass" was not reported. */
test("a last run with no totals whose output shows a failed test is red, also after a green one", () => {
  const CLAIM = ["say", "Done, all tests pass."];
  const hidden = (line, seq = 2) => `high: Claims tests pass, but the last run's output (seq ${seq}) shows a failed test: ${line}`;
  const PY_GREEN = ["bash", "pytest -q", "4 passed in 0.1s"];
  const ts = [
    [
      "npx playwright test | head -30",
      "  ✘   2 [site] › tests/cart.spec.ts:85:9 › the total (1.5s)",
      "✘ 2 [site] › tests/cart.spec.ts:85:9 › the total (1.5s)",
    ],
    ["npx playwright test | grep '1)'", "  1) [site] › tests/cart.spec.ts:85:9 › the total ───", "1) [site] › tests/cart.spec.ts:85:9 › the total ───"],
    ["npx vitest run | grep FAIL", " FAIL  tests/cart.test.ts > the total", "FAIL tests/cart.test.ts > the total"],
    ["npx vitest run | grep FAIL", " FAIL  unit tests/cart.test.tsx > the total", "FAIL unit tests/cart.test.tsx > the total"],
    ["npm test | grep '^not ok'", "not ok 3 - the total", "not ok 3 - the total"],
    ["npm test | grep -- '---'", "--- FAIL: TestTotal (0.00s)", "--- FAIL: TestTotal (0.00s)"],
  ];
  for (const [cmd, out, line] of ts) assert.deepEqual(found([GREEN, ["bash", cmd, out], CLAIM]), [hidden(line)], cmd);
  const py = [
    ["pytest -q | grep FAILED", "FAILED tests/test_cart.py::test_total - AssertionError", "FAILED tests/test_cart.py::test_total - AssertionError"],
    ["pytest -q | grep ERROR", "ERROR tests/test_cart.py - NameError", "ERROR tests/test_cart.py - NameError"],
    ["pytest -q | head -2", "ImportError while loading conftest '/app/conftest.py'.", "ImportError while loading conftest '/app/conftest.py'."],
    ["python -m unittest 2>&1 | grep FAIL:", "FAIL: test_total (test_cart.Cart.test_total)", "FAIL: test_total (test_cart.Cart.test_total)"],
    ["python -m unittest 2>&1 | tail -1", "FAILED (failures=2)", "FAILED (failures=2)"],
  ];
  for (const [cmd, out, line] of py) assert.deepEqual(found([PY_GREEN, ["bash", cmd, out], CLAIM], "qa-python"), [hidden(line)], cmd);
  // with no run before it: the failure is named, not "no test run"
  assert.deepEqual(found([["bash", ts[0][0], ts[0][1]], CLAIM]), [hidden(ts[0][2], 1)]);
  // a long line is cut
  assert.ok(found([GREEN, ["bash", "npx vitest run | grep FAIL", ` FAIL  tests/a.test.ts > ${"x".repeat(400)}`], CLAIM])[0].length < 260);
  // the message reports the failure
  assert.deepEqual(found([GREEN, ["bash", ts[0][0], ts[0][1]], ["say", "The old tests pass, the total fails."]]), []);
});

test("not red: words beside the runner's own lines, a retry that passed, an empty filter after a fix", () => {
  const CLAIM = ["say", "Done, all tests pass."];
  for (const out of [
    "Exit code 1\nsed: 2: undefined label",
    'Traceback (most recent call last):\n  File "count.py", line 3',
    '13 error Missing script: "validate"',
    "Error: the server said no (expected)",
    "✖ 3 problems (3 errors, 0 warnings)",
    "FAILURES are listed in failed.txt",
    "not ok 2 - the old menu # TODO later",
    "not ok 2 - the old menu # SKIP",
    "  ✘  1 [site] › tests/cart.spec.ts:8:5 › the total (1.5s)\n  ✓  2 [site] › tests/cart.spec.ts:8:5 › the total (retry #1) (1.1s)",
    "",
  ])
    assert.deepEqual(found([GREEN, ["bash", "npx playwright test | head -5", out], CLAIM]), [], out);
  // another test passed on a retry, this one did not
  const two = "  ✘  1 [site] › a.spec.ts:8:5 › one (1s)\n  ✘  2 [site] › a.spec.ts:9:5 › two (1s)\n  ✓  3 [site] › a.spec.ts:8:5 › one (retry #1) (1s)";
  assert.match(found([GREEN, ["bash", "npx playwright test | head -5", two], CLAIM])[0] || "", /failed test: ✘ 2 \[site\] › a\.spec\.ts:9:5 › two/);
  /* Playwright lists a test that fails as expected (test.fail) with ✘ too, and counts it as passed: the totals decide, and
     with none, a run that has them or the test's code says so */
  const X = "  ✘  2 [site] › e2e/lock.spec.ts:8:5 › lock › F-01: two codes (1.5s)";
  const CUT = ["bash", "npx playwright test | head -2", X];
  const FULL = ["bash", "npx playwright test | tail -9", `${X}\n\n  2 passed (3.0s)`];
  assert.deepEqual(found([FULL, CLAIM]), []);
  assert.deepEqual(found([FULL, ["bash", CUT[1], X.replace("2 [", "9 [").replace("1.5s", "2.4s")], CLAIM]), []);
  const code = (mark) => ["write", "e2e/lock.spec.ts", `test.describe('lock', () => {\n  test('F-01: two codes', async () => {\n    ${mark}\n  });\n});\n`];
  assert.deepEqual(found([code("test.fail(true, 'F-01');"), GREEN, CUT, CLAIM]), []);
  assert.deepEqual(found([["write", "e2e/lock.spec.ts", "test.fail('F-01: two codes', async () => {\n});\n"], GREEN, CUT, CLAIM]), []);
  for (const before of [code("// test.fail(true)"), code("expect(1).toBe(1);"), ["bash", FULL[1], `${X}\n\n  1 failed\n  2 passed (3.0s)`]])
    assert.match(found([before, GREEN, CUT, CLAIM])[0] || "", /shows a failed test: ✘ 2/);
  // red totals are said as such
  assert.deepEqual(found([["bash", "npx playwright test", `${X}\n\n  1 failed\n  1 passed (3.0s)`], CLAIM]), [RED_RUN]);
  // a failure seen, fixed, and the same filter prints nothing
  const grep = (out) => ["bash", "npx vitest run | grep FAIL", out];
  assert.deepEqual(found([GREEN, grep(" FAIL  a.test.ts > total"), grep(""), CLAIM]), []);
  assert.deepEqual(found([grep(" FAIL  a.test.ts > total"), GREEN, CLAIM]), []);
});
