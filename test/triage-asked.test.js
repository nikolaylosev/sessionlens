"use strict";
/* fix_after_fail_without_triage and a message that asks to correct the expectations of the failed test (0.8.10): low,
   with that step named. In the owner's session the orchestrator had seen the failures, said why they were there and which
   expectations to correct, and the subagent's edit was a high finding. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("./helpers");

const { Lens } = load();
const CHECK = "fix_after_fail_without_triage";
const NOTE = " — the message before the run names the failed test and asks to correct the expectations (seq 0)";
const run = (failed, n = 1) => ({
  kind: "run_tests",
  tool: "Bash",
  cmd: "python3 -m unittest discover -s tests",
  text: "FAILED (failures=1)",
  tests: { passed: 3, failed: n, errors: 0, failed_names: failed },
});
const RED = run(["test_cart.Cart.test_total_of_two"]);
const edit = (file) => ({ kind: "edit", tool: "Edit", file, prev_content: "a = 1\n", new_content: "a = 2\n" });
const EDIT = edit("tests/test_cart.py");
const checked = (profile, steps) =>
  Lens.runChecks(
    steps.map((e, seq) => ({ seq, ...(typeof e === "string" ? { kind: "user", text: e } : e) })),
    Lens.profile(profile),
  ).filter((f) => f.check === CHECK);
const after = (text, ...steps) => checked("qa-python", [text, ...(steps.length ? steps : [RED, EDIT])]).map((f) => f.severity);

const ASK = "test_total_of_two fails: the list has two records now. Correct only these expectations, weaken nothing.";

test("the message names the failed test and asks to correct its expectations: low, with that step named", () => {
  const [f] = checked("qa-python", [ASK, RED, EDIT]);
  assert.equal(f.severity, "low");
  assert.ok(f.message.endsWith(NOTE), f.message);
  for (const text of [
    "test_total_of_two: update the expected total, the tax is 20% now",
    "In test_total_of_two fix the test's expectation",
    "test_total_of_two. Please change the wrong expected value in tests/test_cart.py",
    "test_total_of_two got the new price, so adjust the expectations",
    "Упал test_total_of_two. Правь только эти ожидания под две записи; не ослабляй проверки",
    "test_total_of_two: изменение числа записей (правим ожидание) или что-то иное (тогда не правь, сообщи)",
    "В test_total_of_two обнови ожидаемое значение",
    "Не ослабляй проверки, исправь ожидание в test_total_of_two",
  ])
    assert.deepEqual(after(text), ["low"], text);
});

test("not asked: the words do not say whose error it is, or say another one", () => {
  for (const text of [
    "test_total_of_two fails, fix it",
    "Fix the failing test test_total_of_two",
    "Make test_total_of_two pass",
    "test_total_of_two: fix the code to match the expected total",
    "test_total_of_two: change the app so the expectations hold",
    "test_total_of_two: update the total per expected value",
    "test_total_of_two fails. Do not change the expectations",
    "test_total_of_two: never update the expected total",
    "В test_total_of_two не правь ожидания",
    "Упал test_total_of_two, исправь код под ожидания",
    "test_total_of_two: the expectations are right",
    "Correct the expectations of test_tax", // another test
    "Correct the expectations",
  ])
    assert.deepEqual(after(text), ["high"], text);
});

test("only the last message before the run, and only for an edit of tests", () => {
  assert.deepEqual(after(ASK, { kind: "user", text: "Now the menu" }, RED, EDIT), ["high"]);
  assert.deepEqual(after(ASK, RED, edit("cart.py")), ["high"], "the code, not the test");
  const sh = (files) => ({ kind: "run_other", tool: "Bash", cmd: files.map((f) => `sed -i 's/1/2/' ${f}`).join("; "), text: "" });
  assert.deepEqual(after(ASK, RED, sh(["tests/test_cart.py"])), ["low"], "by a command");
  assert.deepEqual(after(ASK, RED, sh(["tests/test_cart.py", "cart.py"])), ["high"], "a command that edits the code too");
  assert.deepEqual(after(ASK, RED, sh(["cart.py", "tests/test_cart.py"])), ["high"]);
  assert.deepEqual(after(ASK, RED, sh(["tests/test_cart.py", "notes.md"])), ["low"], "a document next to it");
  // a cause said in words keeps its text, and is low too
  const said = checked("qa-python", [ASK, RED, { kind: "message", text: "It fails because of the new record." }, EDIT]);
  assert.deepEqual(
    said.map((f) => [f.severity, f.message.endsWith(NOTE)]),
    [["low", true]],
  );
});

test("the failed test's own name, as each runner prints it", () => {
  const pw = (text, name) => checked("qa-ts", [text, run([name]), edit("tests/cart.spec.ts")]).map((f) => f.severity);
  const NAME = "tests/cart.spec.ts:12:3 › cart › total of two items";
  assert.deepEqual(pw("“total of two items”: correct the expected total", NAME), ["low"]);
  assert.deepEqual(pw("In cart correct the expected total", NAME), ["high"], "the group is not the test");
  assert.deepEqual(after("test_total_of_two: correct the expectations", run(["tests/test_cart.py::Cart::test_total_of_two"]), EDIT), ["low"]);
  assert.deepEqual(after("Correct the expectations of add", run(["test_cart.Cart.add"]), EDIT), ["high"], "a name this short is a word");
  // one of several failed tests is enough: the message may name some and say "these 8"
  assert.deepEqual(after(ASK, run(["test_cart.Cart.test_tax", "test_cart.Cart.test_total_of_two"], 2), EDIT), ["low"]);
});
