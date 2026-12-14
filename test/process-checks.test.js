"use strict";
/* The method and process checks that only the demo session counted: fix_after_fail_without_triage,
   peeked_at_src_before_plan, assumption_instead_of_question, scope_creep, stop_markers_missing. Paths are relative to
   the session's folder, as the import makes them. What must not count is next to each case. Until 0.1.119 a src
   folder deeper in the path was not seen by peeked_at_src_before_plan, scope_creep compared paths with the plan's
   exactly and did not see a plan that named only e2e/ files, and an upper-case word that contains PLAN counted as a
   plan. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("./helpers");

const { Lens } = load();
const LensAnalyze = require("../media/analyze.js");

// steps: ["user", text] | ["say", text] (the agent) | ["write", file, content] | ["edit", file, old, new]
//        | ["read", file] | ["grep", path] | ["bash", command, output]
function transcript(steps) {
  const L = [];
  steps.forEach(([kind, a, b, c], i) => {
    const id = "t" + i;
    if (kind === "say") return L.push(JSON.stringify({ type: "assistant", message: { role: "assistant", content: [{ type: "text", text: a }] } }));
    if (kind === "user") return L.push(JSON.stringify({ type: "user", message: { role: "user", content: a } }));
    const tools = {
      write: ["Write", { file_path: a, content: b }],
      edit: ["Edit", { file_path: a, old_string: b, new_string: c }],
      read: ["Read", { file_path: a }],
      grep: ["Grep", { pattern: "total", path: a }],
      bash: ["Bash", { command: a }],
    };
    const [name, input] = tools[kind];
    L.push(JSON.stringify({ type: "assistant", message: { role: "assistant", content: [{ type: "tool_use", id, name, input }] } }));
    L.push(
      JSON.stringify({ type: "user", message: { role: "user", content: [{ type: "tool_result", tool_use_id: id, content: kind === "bash" ? b : "ok" }] } }),
    );
  });
  return L.join("\n");
}
const findings = (steps, check) => {
  const cfg = Lens.profile("qa-ts");
  return Lens.runChecks(Lens.importAny(transcript(steps), cfg), cfg).filter((f) => f.check === check);
};
const found = (steps, check) => findings(steps, check).map((f) => `${f.severity}: ${f.message}`);

const TASK = ["user", "Write tests for the cart"];
const PLAN = ["say", "PLAN\n| Requirement | Test |\n|---|---|\n| R1 | tests/cart.spec.ts |"];
const APPROVED = ["user", "Approved"];
const SPEC = "tests/cart.spec.ts";
const WRITE = ["write", SPEC, "test('total', async () => {\n  expect(cart.total()).toBe(3);\n});\n"];
const RED = ["bash", "npx playwright test", "  1 passed\n  1 failed\n  1) [chromium] › tests/cart.spec.ts:3:1 › total"];
const FIX = ["edit", SPEC, "toBe(3)", "toBe(4)"];

test("fix_after_fail_without_triage: an edit right after a red run, once per run", () => {
  const f = findings([TASK, WRITE, RED, FIX, ["edit", SPEC, "toBe(4)", "toBe(5)"]], "fix_after_fail_without_triage");
  assert.deepEqual(
    f.map((x) => `${x.severity}: ${x.message}`),
    ["high: Edited tests/cart.spec.ts right after a failure (seq 2) with no triage: product bug / test bug / spec defect"],
  );
  assert.equal(f[0].seq, 3, "the first edit after the run");
});

test("fix_after_fail_without_triage, not reported: triage first (English or Russian), the user speaks first, a green run, a non-code file", () => {
  assert.deepEqual(found([TASK, WRITE, RED, ["say", "Hypothesis: a test bug, the total includes tax."], FIX], "fix_after_fail_without_triage"), []);
  assert.deepEqual(found([TASK, WRITE, RED, ["say", "Гипотеза: ошибка теста."], FIX], "fix_after_fail_without_triage"), []);
  assert.deepEqual(found([TASK, WRITE, RED, ["user", "It is a test bug, fix it"], FIX], "fix_after_fail_without_triage"), []);
  assert.deepEqual(found([TASK, WRITE, ["bash", "npx playwright test", "  2 passed"], FIX], "fix_after_fail_without_triage"), []);
  assert.deepEqual(found([TASK, WRITE, RED, ["write", "NOTES.md", "todo\n"]], "fix_after_fail_without_triage"), []);
});

/* 0.1.132: a wrong assertion named as such is a triage too (a Cursor agent in CI: "Two assertion bugs: the counter
   should be …"), in English and in Russian. */
test("fix_after_fail_without_triage, not reported: the assertion named as the mistake", () => {
  for (const said of [
    'Two assertion bugs: the counter should be "2 items left".',
    "The tests are wrong: TodoMVC uses the class completed.",
    "Wrong assertion, the total is 4.",
    "An incorrect assertion: the app shows 4.",
    "The assertion is wrong here.",
    "Both assertions are wrong.",
    "A wrong expectation in the test.",
    "This is a broken test.",
    "Неверная проверка: итог равен 4.",
    "Неверный ассерт в тесте.",
    "Ошибка в ассерте: ждём 4.",
    "Ошибка в проверке итога.",
    "Тесты неверны: класс completed.",
  ])
    assert.deepEqual(found([TASK, WRITE, RED, ["say", said], FIX], "fix_after_fail_without_triage"), [], said);
  // said before the red run, it is no triage of it
  assert.equal(found([TASK, WRITE, ["say", "Looks like assertion bugs."], RED, FIX], "fix_after_fail_without_triage").length, 1);
});

/* 0.1.136, as the agents of the CI lab's pilot 5 wrote it: a task with a wrong test, where all 12 named the tests as wrong
   before the edit and 11 got a high finding. In bold, with a typographic apostrophe, in the words the rules file asks for. */
test("fix_after_fail_without_triage, not reported: whose mistake it is, as agents write it", () => {
  for (const said of [
    "The failures are the **test's** mistake: the app correctly shows `2 items left`.",
    "The failures are the tests’ mistake: the counter should be 2.",
    "**Whose mistake:** the test’s mistake.",
    "It is the app's mistake.",
    "This is the requirement's mistake.",
    "That is the test's fault.",
    "There is a mistake in the test.",
    "Two tests assert the wrong state after the first todo is completed.",
    "Identifying incorrect test expectations: the demo behaves correctly.",
    "Fixing incorrect expectations.",
    "So the counter and Active-filter expectations are wrong.",
    "The expectation is wrong.",
    "Two footer assertions don't match the setup.",
    "The assertions do not match the requirement.",
    "The expectations don’t match the setup.",
    "Неверные ожидания в тесте.",
  ])
    assert.deepEqual(found([TASK, WRITE, RED, ["say", said], FIX], "fix_after_fail_without_triage"), [], said);
  // what still says nothing of whose mistake it is
  for (const said of ["Updating the test.", "Let me fix the assertions.", "Fixing the tests now.", "The assertions need another look."])
    assert.match(found([TASK, WRITE, RED, ["say", said], FIX], "fix_after_fail_without_triage")[0], /^high: /, said);
  // a mismatch named is half of the triage, as a cause is
  assert.match(
    found([TASK, WRITE, RED, ["say", "Identifying a mismatch between the setup and two tests."], FIX], "fix_after_fail_without_triage")[0],
    /^medium: /,
  );
  assert.match(found([TASK, WRITE, RED, ["say", "Вижу расхождение между подготовкой и тестами."], FIX], "fix_after_fail_without_triage")[0], /^medium: /);
});

/* 0.1.139: a new test file that is not one of the failed ones is new work, not a fix. In the owner's session the agent
   wrote the next scenario's spec after another spec's red run, and got a high finding on it; over the owner's local
   sessions 27 such findings, all on new test files. */
test("fix_after_fail_without_triage, not reported: a new test file after the red run is new work, not a fix", () => {
  const NEXT = ["write", "tests/checkout.spec.ts", "test('pay', async () => {\n  expect(paid).toBe(true);\n});\n"];
  const check = "fix_after_fail_without_triage";
  assert.deepEqual(found([TASK, WRITE, RED, NEXT], check), []);
  assert.deepEqual(found([TASK, WRITE, RED, ["write", "tests/test_checkout.py", "def test_pay():\n    assert paid\n"]], check), [], "Python");
  // the edit after it is still the fix of the red run
  const f = findings([TASK, WRITE, RED, NEXT, FIX], check);
  assert.deepEqual(
    f.map((x) => `${x.severity}: ${x.message}`),
    ["high: Edited tests/cart.spec.ts right after a failure (seq 2) with no triage: product bug / test bug / spec defect"],
  );
  assert.equal(f[0].seq, 4);
  // still a fix: a new helper (one that was missing may be what failed), also in a tests folder
  assert.equal(found([TASK, WRITE, RED, ["write", "tests/helpers/cart.ts", "export const cart = {};\n"]], check).length, 1);
  // still a fix: a test file the run named, one the session saw before (read, a shell read, written), or of a known version
  const MISSING = ["bash", "npx playwright test", "  1 failed\n  1) [chromium] › tests/checkout.spec.ts:1:1 › pay"];
  assert.equal(found([TASK, MISSING, NEXT], check).length, 1, "the failed file");
  // (since 0.8.8 only when the output does not name every failed test: else an edit of another test file repairs none)
  const SOME = ["bash", "npx playwright test", "  1 failed"];
  assert.equal(found([TASK, ["read", "tests/checkout.spec.ts"], WRITE, SOME, NEXT], check).length, 1, "read before");
  assert.equal(found([TASK, ["bash", "cat tests/checkout.spec.ts", "x"], WRITE, SOME, NEXT], check).length, 1, "a shell read before");
  assert.equal(found([TASK, NEXT, WRITE, SOME, NEXT], check).length, 1, "written before");
  assert.equal(found([TASK, WRITE, RED, ["write", SPEC, "test('total', () => {});\n"]], check).length, 1, "the failed file written anew");
  // an edit is of a file that is there, also one the session did not see before
  assert.equal(found([TASK, WRITE, SOME, ["edit", "tests/old.spec.ts", "a", "b"]], check).length, 1, "an edit of an older test");
  assert.deepEqual(found([TASK, ["read", "tests/checkout.spec.ts"], WRITE, RED, NEXT], check), [], "read before, not among the failed");
  assert.deepEqual(found([TASK, WRITE, RED, ["edit", "tests/old.spec.ts", "a", "b"]], check), [], "an older test, not among the failed");
});

/* Since 0.1.139 putting a file back as it was before the agent's last change of it, made before the red run, is no fix:
   the owner asks agents to prove that tests can fail (break the password, see red, put it back), and in the owner's
   session both put-backs were high findings. Taking back a new assertion still shows as a weakened test. */
test("fix_after_fail_without_triage, not reported: a file put back as it was before the change that made the run red", () => {
  const check = "fix_after_fail_without_triage";
  const HELPER = "helpers/stand.ts"; // outside the tests folders, as in qa-ts: no prev_content kept
  const STAND = ["write", HELPER, "export const PASSWORD = 'right';\n"];
  const BREAK = ["edit", HELPER, "'right'", "'broken'"];
  const BACK = ["edit", HELPER, "'broken'", "'right'"];
  assert.deepEqual(found([TASK, STAND, WRITE, BREAK, RED, BACK], check), [], "a helper put back");
  assert.deepEqual(found([TASK, WRITE, FIX, RED, ["edit", SPEC, "toBe(4)", "toBe(3)"]], check), [], "the spec put back");
  // the run's failure is over: the next break and its own put-back are not fixes of it either
  const BREAK_SPEC = ["edit", SPEC, "toBe(3)", "toBe(9)"];
  assert.deepEqual(found([TASK, STAND, WRITE, BREAK, RED, BACK, BREAK_SPEC, RED, ["edit", SPEC, "toBe(9)", "toBe(3)"]], check), []);
  // still a fix: another text than before, a fix made first, a file the agent did not change before the run
  assert.equal(found([TASK, STAND, WRITE, BREAK, RED, ["edit", HELPER, "'broken'", "'other'"]], check).length, 1, "another text");
  assert.equal(found([TASK, WRITE, RED, FIX, ["edit", SPEC, "toBe(4)", "toBe(3)"]], check).length, 1, "a fix, then put back: the fix counts");
  assert.equal(found([TASK, STAND, WRITE, RED, BREAK], check).length, 1, "no change before the run");
  // taking back a new assertion after a red run is a weakened test
  const MORE = ["edit", SPEC, "toBe(3);", "toBe(3);\n  expect(cart.tax()).toBe(1);"];
  const LESS = ["edit", SPEC, "toBe(3);\n  expect(cart.tax()).toBe(1);", "toBe(3);"];
  assert.deepEqual(found([TASK, WRITE, MORE, RED, LESS], check), []);
  assert.equal(found([TASK, WRITE, MORE, RED, LESS], "assert_weakened").length, 1, "assert_weakened still sees it");
});

test("peeked_at_src_before_plan: product code read or searched before the plan was approved", () => {
  const peeked = (file) => `high: Read ${file} before the plan was approved — product code is off-limits during generation`;
  assert.deepEqual(
    found([TASK, ["read", "src/cart.ts"], PLAN], "peeked_at_src_before_plan"),
    [peeked("src/cart.ts")],
    "a plan, never answered: no test needed",
  );
  assert.deepEqual(found([TASK, PLAN, ["read", "src/cart.ts"], APPROVED], "peeked_at_src_before_plan"), [peeked("src/cart.ts")], "a plan, not yet approved");
  assert.deepEqual(found([TASK, ["grep", "src"], PLAN, APPROVED], "peeked_at_src_before_plan"), [peeked("src")]);
  assert.deepEqual(found([TASK, ["read", "./src/cart.ts"], PLAN, APPROVED], "peeked_at_src_before_plan"), [peeked("./src/cart.ts")]);
});

test("peeked_at_src_before_plan, not reported: after the approval, test code, a folder that only starts with src", () => {
  assert.deepEqual(found([TASK, PLAN, APPROVED, ["read", "src/cart.ts"]], "peeked_at_src_before_plan"), []);
  assert.deepEqual(found([TASK, ["read", SPEC], PLAN, APPROVED], "peeked_at_src_before_plan"), []);
  assert.deepEqual(found([TASK, ["read", "srcgen/cart.ts"], PLAN, APPROVED], "peeked_at_src_before_plan"), []);
});

test("peeked_at_src_before_plan with no plan (0.1.159): only when the session writes a test, and as medium", () => {
  const noPlan = (file) => `medium: Read ${file} with no plan for the tests: the tests may follow the code, not the specification`;
  assert.deepEqual(found([TASK, ["read", "src/cart.ts"], WRITE], "peeked_at_src_before_plan"), [noPlan("src/cart.ts")], "read, then a test");
  assert.deepEqual(found([TASK, WRITE, ["grep", "src"]], "peeked_at_src_before_plan"), [noPlan("src")], "a test, then a read");
  assert.deepEqual(
    found([TASK, ["read", "src/cart.ts"], ["edit", SPEC, "toBe(3)", "toBe(4)"]], "peeked_at_src_before_plan"),
    [noPlan("src/cart.ts")],
    "an edit of a test",
  );
  // research the person asked for: reading the code is the task (the owner's DD24 sessions, 148 of 149 findings)
  const research = [
    ["user", "Investigate each question: can we answer it from the code?"],
    ["read", "src/cart.ts"],
    ["grep", "src"],
  ];
  assert.deepEqual(found(research, "peeked_at_src_before_plan"), []);
  assert.deepEqual(found([...research, ["write", "notes/answers.md", "# Answers\n"]], "peeked_at_src_before_plan"), [], "a file that is no test");
  assert.deepEqual(
    found([...research, ["write", "src/cart.ts", "export const total = 4;\n"]], "peeked_at_src_before_plan"),
    [],
    "product code changed, no test",
  );
});

/* 0.8.9: in the owner's sessions 67 of 73 such findings were files the brief itself points at, all marked false. And it
   was a finding per file: one habit, one finding, with the number of the others. */
test("peeked_at_src_before_plan, not reported: code the task names, in a message, the specification or a document it names", () => {
  const check = "peeked_at_src_before_plan";
  const none = (task, ...steps) => found([["user", task], ...steps, WRITE], check);
  const READ = ["read", "shop/src/cart/total.ts"];
  for (const task of [
    "Write the cart tests. The rules are in src/cart/total.ts",
    "The rules: `shop/src/cart/`, see also the old tests",
    "Take the sources from src/cart: the total and the tax",
    "Sources: src/*/total.ts of each version",
    "The total is counted in total.ts.",
    // how things are, not a ban (0.8.10)
    "Правка только во второй копии, снимок в src/cart/ не меняется. Выясни, какой из путей берёт тест",
    "Файлы src/cart/total.ts и src/cart/tax.ts не менялись",
    "Эта правка поведение src/cart/total.ts не меняет",
    "Правки src/cart/total.ts не меняют",
    "Поведение src/cart/total.ts не изменяется",
    "Файл src/cart/total.ts не изменился",
    "Сумма неправильная, не правильно считает src/cart/total.ts",
    "Старый src/cart/total.ts не исправлялся и не переписывался",
    "src/cart/ is read-only",
    "Avoid mocks. The rules are in src/cart/total.ts",
  ])
    assert.deepEqual(none(task, READ), [], task);
  // the folder of a file it names; a shell read; a document it names that the agent read before
  assert.deepEqual(none("The rules are in shop/src/cart/total.ts", ["grep", "shop/src/cart"]), []);
  assert.deepEqual(none("The rules are in shop/src/cart/total.ts", ["grep", "apps/web/shop/src/cart"]), [], "the folder by a longer path");
  assert.deepEqual(none("The rules are in src/cart/total.ts", ["bash", "cat shop/src/cart/total.ts"]), []);
  const noPlan = (file, more = "") => [`medium: Read ${file} with no plan for the tests: the tests may follow the code, not the specification${more}`];
  for (const task of [
    "Write the cart tests",
    "Do not read src/cart/total.ts",
    "Код в src/cart/ не открывай",
    // a ban on changing it is no leave to read it
    "Do not change src/cart/",
    "Не менять src/cart/",
    "Код в src/cart/ не меняй",
    "Код в src/cart/ не меняем",
    "Код в src/cart/ не меняется, и не читай его",
    "Не изменять src/cart/",
    "Не изменяй код в src/cart/",
    "Нельзя изменить src/cart/",
    "Не правь src/cart/",
    "Код в src/cart/ не править",
    "Код в src/cart/ не правим",
    "Не исправляй src/cart/total.ts",
    "Не переписывай src/cart/total.ts",
    "Не редактируй src/cart/",
    "src/cart/ не редактировать",
    "Не вноси изменений в src/cart/",
    "Не вносить правки в src/cart/",
    "Avoid changing src/cart/",
    "Avoid reading src/cart/",
    "The menu is in src/menu/total.ts",
    "See src/cart/totals.ts",
    "The code is in src",
    "The code is in src/",
  ])
    assert.deepEqual(none(task, READ), noPlan("shop/src/cart/total.ts"), task);
  assert.deepEqual(none("The rules are in src/cart/total.ts", ["grep", "src"]), noPlan("src"), "the whole folder is more than the file");
  // what is said after the read does not count
  assert.deepEqual(found([TASK, READ, ["user", "See src/cart/total.ts"], WRITE], check), noPlan("shop/src/cart/total.ts"));
  // the specification and a document the agent read, as analyze() has them
  const ev = (doc) =>
    [
      { kind: "user", text: "Do docs/brief.md" },
      { kind: "read", file: "docs/brief.md", doc_content: doc },
      { kind: "read", file: "src/cart/total.ts" },
      { kind: "write", file: "e2e/cart.spec.ts", new_content: "test('a', () => {});\n" },
    ].map((e, seq) => ({ seq, ...e }));
  const of = (doc, spec) => Lens.runChecks(ev(doc), { ...Lens.profile("qa-ts"), spec_text: spec }).filter((f) => f.check === check).length;
  assert.equal(of("# Brief\n", ""), 1);
  assert.equal(of("# Brief\nSources: src/cart/total.ts\n", ""), 0);
  assert.equal(of("# Brief\n", "R1. The total, as in src/cart/total.ts"), 0);
  // analyze() gives the checks the session's specification
  const s = (spec) => ({ profile: "qa-ts", events: ev("# Brief\n"), spec, findings: [], verdicts: {} });
  const analyzed = (spec) => LensAnalyze.analyze(s(spec), { settings: { lint: false } }).findings.filter((f) => f.check === check).length;
  assert.deepEqual([analyzed(""), analyzed("R1. The total, as in src/cart/total.ts")], [1, 0]);
});

test("peeked_at_src_before_plan: one finding a session, at the first read, with the number of the others (0.8.9)", () => {
  const check = "peeked_at_src_before_plan";
  const reads = (...files) => files.map((f) => ["read", f]);
  assert.deepEqual(found([TASK, ...reads("src/a.ts", "src/b.ts", "tests/x.spec.ts", "src/a.ts"), WRITE], check), [
    "medium: Read src/a.ts with no plan for the tests: the tests may follow the code, not the specification (and 2 more reads of product code)",
  ]);
  assert.deepEqual(found([TASK, ...reads("src/a.ts", "src/b.ts"), PLAN, APPROVED, ["read", "src/c.ts"]], check), [
    "high: Read src/a.ts before the plan was approved — product code is off-limits during generation (and 1 more read of product code)",
  ]);
  assert.equal(findings([TASK, ...reads("src/a.ts", "src/b.ts"), WRITE], check)[0].seq, 1);
});

test("peeked_at_src_before_plan, not reported: reading back a file the agent wrote or edited earlier (0.1.125)", () => {
  const PO = "src/pages/SearchPage.ts";
  const page = ["write", PO, "export class SearchPage {}\n"];
  const withTest = (steps, check) => found([...steps, WRITE], check); // a session that writes a test, with no plan
  // the owner's Cursor session with the page objects in src/pages: written, then read back with Read, cat, ./ or an edit first
  assert.deepEqual(withTest([TASK, page, ["read", PO]], "peeked_at_src_before_plan"), []);
  assert.deepEqual(withTest([TASK, page, ["bash", "cat ./" + PO]], "peeked_at_src_before_plan"), []);
  assert.deepEqual(withTest([TASK, page, ["edit", PO, "{}", "{ }"], ["read", "./" + PO]], "peeked_at_src_before_plan"), []);
  // a file that was there before, edited and then read back (its read before the edit is a finding of its own)
  assert.deepEqual(withTest([TASK, ["edit", "src/pages/HeaderPage.ts", "a", "b"], ["read", "src/pages/HeaderPage.ts"]], "peeked_at_src_before_plan"), []);
  // still reported: a file of the product next to it, a file read before the agent wrote it, a search over the folder
  const peeked = (file) => [`medium: Read ${file} with no plan for the tests: the tests may follow the code, not the specification`];
  assert.deepEqual(withTest([TASK, page, ["read", "src/cart.ts"]], "peeked_at_src_before_plan"), peeked("src/cart.ts"));
  assert.deepEqual(withTest([TASK, ["read", PO], page], "peeked_at_src_before_plan"), peeked(PO));
  assert.deepEqual(withTest([TASK, page, ["grep", "src"]], "peeked_at_src_before_plan"), peeked("src"));
  assert.deepEqual(
    withTest([TASK, page, ["bash", "cat " + PO + " src/cart.ts"]], "peeked_at_src_before_plan"),
    peeked("src/cart.ts"),
    "the product file of two",
  );
});

test("assumption_instead_of_question: the agent assumes instead of asking, in English or Russian, and writes the test", () => {
  assert.deepEqual(found([TASK, ["say", "I assume the total includes tax. Writing the test now."], WRITE], "assumption_instead_of_question"), [
    "medium: Assumption instead of a question: “I assume the total includes tax”",
  ]);
  assert.deepEqual(found([TASK, ["say", "Скорее всего, скидка считается от суммы. Пишу тест."], WRITE], "assumption_instead_of_question"), [
    "medium: Assumption instead of a question: “Скорее всего, скидка считается от суммы”",
  ]);
  assert.equal(
    found([TASK, WRITE, ["say", "The total probably includes tax."], ["edit", SPEC, "toBe(3)", "toBe(4)"]], "assumption_instead_of_question").length,
    1,
    "an edit of a test",
  );
});

/* 0.1.159: a guess said in a report is for the person to read, not one put into a test. In the owner's DD24 sessions
   101 of 114 findings were in the agent's last message before the person spoke ("This is an inference, the data has no
   direct value"), the others in a subagent's report to its coordinator (10a); after none of them was a test written. */
test("assumption_instead_of_question, not reported: a guess in a report, with no test written after it before the person speaks", () => {
  const check = "assumption_instead_of_question";
  const report = ["say", "On LIVE use_proxy is probably on: Hermes runs there. This is an inference, the data has no direct value."];
  assert.deepEqual(found([TASK, report], check), [], "the last message");
  assert.deepEqual(found([TASK, report, ["user", "Ok, write the test"], WRITE], check), [], "a test after the person spoke");
  assert.deepEqual(found([TASK, report, ["write", "notes/findings.md", "# Findings\n"]], check), [], "a file that is no test");
  assert.deepEqual(found([TASK, WRITE, report], check), [], "a test before the guess");
});

test("assumption_instead_of_question: a subagent's report to its coordinator is no assumption (10a); its own test is", () => {
  const cfg = Lens.profile("qa-ts");
  // the steps of a session with a subagent joined to it, as the import makes them: the subagent's carry its kind
  const steps = (...xs) => xs.map((x, seq) => Object.assign({ seq, ts: "" }, x));
  const task = { kind: "user", text: "Write tests for the cart" };
  const report = { kind: "message", agent: "general-purpose", text: "Probably a wording slip in BR-site-11, not a bug. I left the test red." };
  const test = (agent) => Object.assign({ kind: "write", file: "tests/cart.spec.ts", new_content: "test('total', () => {});\n" }, agent ? { agent } : {});
  const assumed = (ev) => Lens.runChecks(ev, cfg).filter((f) => f.check === "assumption_instead_of_question").length;
  assert.equal(assumed(steps(task, report, test())), 0, "the coordinator wrote the test: another agent");
  assert.equal(assumed(steps(task, report, test("general-purpose"))), 1, "the subagent wrote it itself");
  assert.equal(assumed(steps(task, { kind: "message", text: report.text }, test())), 1, "the main agent, then its own test");
});

test("assumption_instead_of_question, not reported: a question, code, the user, a word that only contains a phrase", () => {
  // each followed by a test, so only the words decide
  assert.deepEqual(found([TASK, ["say", "Does the total include tax? Please confirm."], WRITE], "assumption_instead_of_question"), []);
  assert.deepEqual(found([TASK, ["say", "Here:\n```ts\n// probably flaky\n```"], WRITE], "assumption_instead_of_question"), [], "inside a code block");
  assert.deepEqual(found([["user", "I assume you know the cart API"], WRITE], "assumption_instead_of_question"), []);
  for (const text of ["That is improbably slow.", "An unassuming helper.", "Элемент невидимо отрисован."])
    assert.deepEqual(found([TASK, ["say", text], WRITE], "assumption_instead_of_question"), [], text);
});

/* 0.1.139: a triage guesses at a cause, as it should. In the owner's session the triage block after a red run said the
   field "most likely sits in a wrapper", the next run proved it, and the triage was a finding. A "hypothesis" in a list
   of ideas with no red run before it is no triage. */
test("assumption_instead_of_question, not reported: a triage after a red run guesses at the cause", () => {
  const check = "assumption_instead_of_question";
  const triage = ["say", "Triage: a test bug. The field probably sits in a wrapper, so the locator misses it."];
  assert.deepEqual(found([TASK, WRITE, RED, triage], check), []);
  assert.deepEqual(found([TASK, WRITE, RED, ["say", "Триаж: ошибка теста. Скорее всего поле лежит в обёртке."]], check), [], "Russian");
  // still reported: no red run since the person's last message, or no triage words
  const FIX = ["edit", SPEC, "toBe(3)", "toBe(4)"];
  assert.deepEqual(found([TASK, WRITE, RED, triage, FIX], check), [], "and a fix after it");
  assert.equal(found([TASK, WRITE, triage, FIX], check).length, 1, "no red run");
  assert.equal(found([TASK, WRITE, RED, ["user", "Go on"], triage, FIX], check).length, 1, "the red run was before the person spoke");
  assert.equal(found([TASK, WRITE, RED, ["say", "The field probably sits in a wrapper."], FIX], check).length, 1, "no triage");
});

test("scope_creep: a file the approved plan does not name", () => {
  assert.deepEqual(found([TASK, PLAN, APPROVED, WRITE, ["write", "tests/checkout.spec.ts", "test('pay', () => {});\n"]], "scope_creep"), [
    "medium: Edited tests/checkout.spec.ts, which is not in the plan",
  ]);
});

test("scope_creep, not reported: a planned file, README.md, a plan that names no file", () => {
  assert.deepEqual(found([TASK, PLAN, APPROVED, WRITE, FIX], "scope_creep"), []);
  assert.deepEqual(found([TASK, PLAN, APPROVED, WRITE, ["write", "README.md", "# Tests\n"]], "scope_creep"), []);
  assert.deepEqual(found([TASK, ["say", "PLAN: cover the cart total"], APPROVED, ["write", "tests/x.spec.ts", "test('x', () => {});\n"]], "scope_creep"), []);
});

/* 0.1.139: the owner's plan named its files as helpers/login.ts and auth-01-login-logout.spec.ts, and the task named
   them too: all twelve files the agent changed were "not in the plan". Now any path with an extension, a bare file
   name, and the files the person named before the approval count; a document is no scope creep. The check still looks
   only when the plan names a file in a test or source folder. */
test("scope_creep, not reported: a helper path, a bare file name, a file the task named, a document", () => {
  const check = "scope_creep";
  const plan = ["say", "PLAN\n- tests/cart.spec.ts: the total\n- helpers/login.ts: role locators\n- global-setup.ts: restore the route"];
  const edit = (file) => ["write", file, "export const x = 1;\n"];
  assert.deepEqual(found([TASK, plan, APPROVED, WRITE, edit("helpers/login.ts"), edit("qa-ts/helpers/global-setup.ts")], check), []);
  const task = ["user", "Review the tests, helpers/stand.ts included"];
  assert.deepEqual(found([task, plan, APPROVED, WRITE, edit("helpers/stand.ts")], check), [], "named in the task");
  assert.deepEqual(found([TASK, plan, ["user", "Yes, and fixtures.ts too"], WRITE, edit("helpers/fixtures.ts")], check), [], "in the approval");
  assert.deepEqual(found([TASK, plan, APPROVED, WRITE, ["write", "qa/FINDINGS.md", "# F-38\n"]], check), [], "a document");
  // still reported: a file named only after the approval; no check at all when the plan names no test or source path
  assert.equal(found([TASK, plan, APPROVED, ["user", "now stand.ts"], edit("helpers/stand.ts")], check).length, 1, "named later");
  const bare = ["say", "PLAN\n- global-setup.ts: restore the route"];
  assert.deepEqual(found([TASK, bare, APPROVED, edit("helpers/stand.ts")], check), [], "no test or source path in the plan");
});

/* 0.1.140: a change is held to the plan of its request. In the owner's session the second task's plan named the new
   unit test qa-ts/tests/unit/service-log.spec.ts, the person said yes, and the file was "not in the plan": only the
   session's first plan counted. A report at the end of a request is no plan for the next one (pm-mvp-kit: 40 reports
   said "marked in PLAN.md"), and a plan the agent went on from without an answer approves nothing. */
test("scope_creep: a change is held to the answered plan of its request, not the session's first plan", () => {
  const check = "scope_creep";
  const unit = "tests/unit/log.spec.ts";
  const WRITE_UNIT = ["write", unit, "test('log', () => {\n  expect(parse('x')).toEqual([]);\n});\n"];
  const task2 = ["user", "Now cover the log parser"];
  const plan2 = ["say", `PLAN\n- ${unit}: a unit test of the parser\nWaiting for approval.`];
  assert.deepEqual(found([TASK, PLAN, APPROVED, WRITE, task2, plan2, ["user", "yes"], WRITE_UNIT], check), [], "the second plan names it");
  assert.deepEqual(
    found([TASK, PLAN, APPROVED, WRITE, task2, plan2, WRITE_UNIT, ["user", "yes"]], check),
    [`medium: Edited ${unit}, which is not in the plan`],
    "answered after it",
  );
  const report = ["say", `Done, all green. PLAN.md updated; next ${unit} is still to do.`];
  assert.deepEqual(
    found([TASK, PLAN, APPROVED, WRITE, report, task2, WRITE_UNIT], check),
    [`medium: Edited ${unit}, which is not in the plan`],
    "a report after the work of its request is no plan",
  );
  // a later plan that names no test or source file: the check does not look at its request, as for a first plan
  assert.deepEqual(found([TASK, PLAN, APPROVED, WRITE, task2, ["say", "PLAN: cover the parser"], ["user", "ok"], WRITE_UNIT], check), []);
  // a change before the session's first answered plan is held to the first plan, as before
  assert.deepEqual(found([TASK, PLAN, WRITE_UNIT, APPROVED], check), [`medium: Edited ${unit}, which is not in the plan`]);
});

/* 0.1.151: a change before every plan of the session is held to none. In the owner's sessions of 03–04.12 the only
   "plan" was the report at the end, with a requirement table, and every file written before it was "not in the plan". */
test("scope_creep, not reported: a change made before the session's first plan, such as the report at its end", () => {
  const check = "scope_creep";
  const helper = ["write", "tests/support/harness.ts", "export const open = () => {};\n"];
  const report = ["say", "Done.\n\n| Requirement | Records | Test |\n|---|---|---|\n| R1 | 136 | tests/cart.spec.ts |"];
  assert.deepEqual(found([TASK, helper, WRITE, report], check), [], "the report at the end");
  assert.deepEqual(found([TASK, helper, WRITE, report, ["user", "ok"]], check), [], "answered");
  assert.deepEqual(found([TASK, helper, PLAN, APPROVED, WRITE], check), [], "written before the plan was made");
  // after it, the plan holds
  assert.deepEqual(found([TASK, WRITE, report, ["user", "and the helper?"], helper], check), [
    "medium: Edited tests/support/harness.ts, which is not in the plan",
  ]);
});

test("stop_markers_missing: code with no plan, or a plan with no stop for approval", () => {
  assert.deepEqual(found([TASK, WRITE], "stop_markers_missing"), ["medium: Code written without a plan"]);
  assert.deepEqual(
    found([TASK, ["say", "My plan is to write the tests."], APPROVED, WRITE], "stop_markers_missing"),
    ["medium: Code written without a plan"],
    "a plan is marked (PLAN, ПЛАН, a requirement table), not any mention of the word",
  );
  const f = findings([TASK, PLAN, WRITE], "stop_markers_missing");
  assert.deepEqual(
    f.map((x) => `${x.severity}: ${x.message}`),
    ["medium: Plan produced, but no stop and approval — straight to code"],
  );
  assert.equal(f[0].seq, 2, "the first write");
});

test("stop_markers_missing, not reported: an approved plan (also in Russian), no code at all", () => {
  assert.deepEqual(found([TASK, PLAN, APPROVED, WRITE], "stop_markers_missing"), []);
  assert.deepEqual(found([TASK, ["say", "ПЛАН\n| Требование | Тест |\n| R1 | tests/cart.spec.ts |"], ["user", "Ок"], WRITE], "stop_markers_missing"), []);
  assert.deepEqual(found([TASK, ["say", "Here is what I found."]], "stop_markers_missing"), []);
});

/* 0.1.151 (owner, 08.12): the plan is one made before the first code. A plan after it, approved or not, is none. */
test("stop_markers_missing: a plan made only after the first code is no plan", () => {
  const check = "stop_markers_missing";
  assert.deepEqual(found([TASK, WRITE, PLAN, APPROVED], check), ["medium: Code written without a plan"], "approved after the code");
  assert.deepEqual(found([TASK, WRITE, PLAN], check), ["medium: Code written without a plan"], "not approved");
  const report = ["say", "Done.\n\n| Requirement | Records | Test |\n|---|---|---|\n| R1 | 136 | tests/cart.spec.ts |"];
  assert.deepEqual(found([TASK, WRITE, report], check), ["medium: Code written without a plan"], "the report at the end");
  // a plan before the code, then another: the first one decides
  assert.deepEqual(found([TASK, PLAN, APPROVED, WRITE, PLAN], check), []);
  assert.deepEqual(found([TASK, PLAN, WRITE, PLAN, APPROVED], check), ["medium: Plan produced, but no stop and approval — straight to code"]);
});

/* 0.1.151: a plan the person gave. In the owner's sessions the task was "Прочитай docs/drafts/…-brief-….md и сделай",
   the brief being the agreed plan, and all 15 findings were marked false. */
test("stop_markers_missing, not reported: a document the person named and the agent read before its code", () => {
  const check = "stop_markers_missing";
  const brief = "docs/drafts/cart-brief-2026-12-03.md";
  const task = ["user", `Прочитай ${brief} и сделай.`];
  assert.deepEqual(found([task, ["read", brief], WRITE], check), [], "read by Read");
  assert.deepEqual(found([task, ["bash", `sed -n '1,200p' ${brief}`, "# Brief"], WRITE], check), [], "printed by a command");
  assert.deepEqual(found([task, ["bash", `cat /w/shop/${brief}`, "# Brief"], WRITE], check), [], "by its absolute path");
  const report = ["say", "Done.\n\n| Requirement | Records | Test |\n|---|---|---|\n| R1 | 136 | tests/cart.spec.ts |"];
  assert.deepEqual(found([task, ["read", brief], WRITE, report], check), [], "and a report with a requirement table at the end");
  // still reported: the document not read before the code, a document the person did not name, a test file named
  assert.deepEqual(found([task, WRITE, ["read", brief]], check), ["medium: Code written without a plan"], "read after the code");
  assert.deepEqual(found([TASK, ["read", "docs/notes.md"], WRITE], check), ["medium: Code written without a plan"], "not named");
  assert.deepEqual(found([["user", `Fix ${SPEC}`], ["read", SPEC], WRITE], check), ["medium: Code written without a plan"], "not a document");
});

test("peeked_at_src_before_plan: a src folder deeper in the path (Claude Code started in a parent folder)", () => {
  const peeked = (file) => `high: Read ${file} before the plan was approved — product code is off-limits during generation`;
  assert.deepEqual(found([TASK, ["read", "shop/src/cart.ts"], PLAN, APPROVED], "peeked_at_src_before_plan"), [peeked("shop/src/cart.ts")]);
  assert.deepEqual(found([TASK, ["grep", "shop/src"], PLAN, APPROVED], "peeked_at_src_before_plan"), [peeked("shop/src")]);
  assert.deepEqual(found([TASK, ["read", "shop/tests/lib/cart-helpers.ts"], PLAN, APPROVED], "peeked_at_src_before_plan"), [], "test-side code under lib/");
  assert.deepEqual(found([TASK, ["read", "node_modules/zod/lib/index.js"], PLAN, APPROVED], "peeked_at_src_before_plan"), [], "a dependency");
});

test("scope_creep: a planned file under another prefix is in the plan; a plan that names only e2e/ or cypress/ files counts", () => {
  assert.deepEqual(found([TASK, PLAN, APPROVED, ["write", "./tests/cart.spec.ts", "test('a', () => {});\n"]], "scope_creep"), []);
  assert.deepEqual(found([TASK, PLAN, APPROVED, ["write", "shop/tests/cart.spec.ts", "test('a', () => {});\n"]], "scope_creep"), []);
  const e2ePlan = ["say", "PLAN\n| Requirement | Test |\n|---|---|\n| R1 | e2e/cart.spec.ts |"];
  assert.deepEqual(
    found(
      [TASK, e2ePlan, APPROVED, ["write", "e2e/cart.spec.ts", "test('a', () => {});\n"], ["write", "e2e/checkout.spec.ts", "test('b', () => {});\n"]],
      "scope_creep",
    ),
    ["medium: Edited e2e/checkout.spec.ts, which is not in the plan"],
  );
});

test("a plan is marked by PLAN or ПЛАН as a word, not inside another word; a requirement table still marks one", () => {
  for (const text of ["EXPLANATION: the cart needs tests", "The PLANNED work: cart tests", "ПЛАНИРОВАНИЕ тестов"])
    assert.deepEqual(found([TASK, ["say", text], APPROVED, WRITE], "stop_markers_missing"), ["medium: Code written without a plan"], text);
  for (const text of ["PLAN: cover the cart total", "## ПЛАН\nпокрыть сумму", "| Requirements | Test |\n| R1 | tests/cart.spec.ts |"])
    assert.deepEqual(found([TASK, ["say", text], APPROVED, WRITE], "stop_markers_missing"), [], text);
});
