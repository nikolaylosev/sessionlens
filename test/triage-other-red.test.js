"use strict";
/* fix_after_fail_without_triage and two reds an edit does not repair (0.8.8): one the agent made on purpose, code it
   broke, ran and put back in one command, and one of other test files than the edited one. In the owner's sessions each
   was a high finding, once per round. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("./helpers");

const { Lens } = load();
const session = (steps) => [{ kind: "user", text: "Go" }, ...steps].map((e, seq) => ({ seq, ...e }));
const found = (profile, ...steps) =>
  Lens.runChecks(session(steps), Lens.profile(profile))
    .filter((f) => f.check === "fix_after_fail_without_triage")
    .map((f) => `${f.severity} #${f.seq} ${/Edited (\S+)/.exec(f.message)[1]}`);
const edit = (file) => ({ kind: "edit", tool: "Edit", file, prev_content: "a = 1\n", new_content: "a = 2\n" });

// ---- broken on purpose ----
const RED = "FAIL: test_total (test_cart.Cart.test_total)\nRan 4 tests in 0.1s\nFAILED (failures=1)\n";
const GREEN = "Ran 4 tests in 0.1s\nOK\n";
const RUN = "python3 -m unittest discover -s tests 2>&1 | tail -3";
const py = (cmd, text = RED) => ({
  kind: "run_tests",
  tool: "Bash",
  cmd,
  text,
  tests: { passed: 3, failed: 1, errors: 0, failed_names: ["test_cart.Cart.test_total"] },
});
const BREAK = "sed -i '' 's/price \\* n/pass/' cart.py";
const own = (cmd, text) => found("qa-python", py(cmd, text), edit("report.py"));
const HIT = ["high #2 report.py"];

test("code broken, run and put back by one command: its red is no failure to triage", () => {
  // the owner's: a copy kept in a temporary folder, the edit, the run, the copy back, the run again
  assert.deepEqual(own(`cd ~/shop/lib && cp cart.py /tmp/cart.bak && ${BREAK} && cd .. && ${RUN}; cp /tmp/cart.bak lib/cart.py; ${RUN}`, RED + GREEN), []);
  assert.deepEqual(own(`${BREAK}; ${RUN}; git checkout -- cart.py`), []);
  assert.deepEqual(own(`${BREAK}; ${RUN}; git restore cart.py; ${RUN}`), []);
  // the same texts swapped back
  assert.deepEqual(own(`sed -i 's/a > b/a < b/' cart.py; ${RUN}; sed -i 's/a < b/a > b/' cart.py`), []);
  // several breaks in a loop, the code put back after each
  assert.deepEqual(own(`for m in 1 2; do sed -i "s/x$m/y/" cart.py; ${RUN}; git checkout cart.py; done`, RED + RED), []);
});

test("not on purpose: nothing put back, another file, or the code as it is was red too", () => {
  assert.deepEqual(own(`${BREAK}; ${RUN}`), HIT);
  assert.deepEqual(own(`${BREAK}; ${RUN}; git checkout other.py`), HIT);
  assert.deepEqual(own(`${BREAK}; git checkout cart.py; ${RUN}`), HIT, "put back before the run");
  assert.deepEqual(own(`${RUN}; git checkout cart.py`), HIT, "nothing was broken");
  assert.deepEqual(own(`${BREAK}; ${RUN}; git checkout cart.py; ${RUN}`, RED + RED), HIT, "two red results, one run of broken code");
  assert.deepEqual(own(`sed -i 's/a > b/a < b/' cart.py; ${RUN}; sed -i 's/a < b/a >= b/' cart.py`), HIT, "another text than before");
  assert.deepEqual(own(`sed -i 's/1/2/' cart.py; sed -i 's/1/2/' tax.py; ${RUN}; git checkout cart.py`), HIT, "one of the two stays broken");
});

test("a failure before it keeps its own finding", () => {
  assert.deepEqual(found("qa-python", py(RUN), py(`${BREAK}; ${RUN}; git checkout cart.py`), edit("report.py")), ["high #3 report.py"]);
});

test("a copy of the file kept aside does not hide the edit after it", () => {
  assert.deepEqual(found("qa-python", py(RUN), { kind: "run_other", tool: "Bash", cmd: `cp cart.py /tmp/cart.bak && ${BREAK}`, text: "" }), [
    "high #2 cart.py",
  ]);
  // into a folder, the file keeps its name: cart.py is put back
  assert.deepEqual(found("qa-python", py(RUN), { kind: "run_other", tool: "Bash", cmd: `${BREAK}; cp /tmp/keep/cart.py .`, text: "" }), []);
});

// ---- red in another test file ----
const CART = "tests/site/cart.spec.ts",
  USER = "tests/site/user.spec.ts";
const pw = (failed, names, text) => ({
  kind: "run_tests",
  tool: "Bash",
  cmd: "npx playwright test",
  text: text || "",
  tests: { passed: 9, failed, errors: 0, failed_names: names },
});
const ts = (...steps) => found("qa-ts", ...steps);
const LIST = (n, ...files) =>
  `  ${n} failed\n${files.map((f, i) => `    [site] › ${f}:${10 + i}:5 › Cart › opens\n`).join("")}  3 skipped\n  9 passed (1.3m)\n`;

test("an edit of a test file none of whose tests failed is no fix", () => {
  assert.deepEqual(ts(pw(1, [`${USER}:10:5 › opens`]), edit(`e2e/${CART}`)), []);
  // only the end of the output was kept: Playwright's own list of the failed tests
  assert.deepEqual(ts(pw(1, [], LIST(1, USER)), edit(CART)), []);
  assert.deepEqual(ts(pw(2, [], LIST(2, USER, "tests/site/menu.spec.ts")), edit(CART)), []);
  // by a command
  assert.deepEqual(ts(pw(1, [], LIST(1, USER)), { kind: "run_other", tool: "Bash", cmd: `sed -i 's/1/2/' ${CART}`, text: "" }), []);
  // pytest
  const t = { ...py("pytest"), tests: { passed: 3, failed: 1, errors: 0, failed_names: ["tests/test_user.py::test_name"] } };
  assert.deepEqual(found("qa-python", t, edit("tests/test_cart.py")), []);
});

test("still a fix: the failed file, also after the other one; a helper; a failure the output does not name", () => {
  assert.deepEqual(ts(pw(1, [], LIST(1, CART)), edit(`e2e/${CART}`)), [`high #2 e2e/${CART}`]);
  assert.deepEqual(ts(pw(1, [], LIST(1, USER)), edit(CART), edit(USER)), [`high #3 ${USER}`]);
  assert.deepEqual(ts(pw(1, [], LIST(1, USER)), edit("helpers/site.ts")), ["high #2 helpers/site.ts"]);
  assert.deepEqual(ts(pw(1, [], "  1 failed\n"), edit(CART)), [`high #2 ${CART}`]);
  assert.deepEqual(ts(pw(2, [], LIST(2, USER)), edit(CART)), [`high #2 ${CART}`], "two failed, one is named");
  assert.deepEqual(ts(pw(2, [`${USER}:10:5 › opens`]), edit(CART)), [`high #2 ${CART}`], "the same, by the names");
  assert.deepEqual(ts(pw(1, [], LIST(1, USER) + "  4 failed\n"), edit(CART)), [`high #2 ${CART}`], "a second run in the command");
  assert.deepEqual(ts(pw(1, [], LIST(1, USER) + "Tests: 2 failed, 5 passed, 7 total\n"), edit(CART)), [`high #2 ${CART}`], "another runner in the command");
  assert.deepEqual(ts(pw(1, ["opens the cart"]), edit(CART)), [`high #2 ${CART}`], "a name with no file");
  // the run may have had a copy of the file
  assert.deepEqual(ts(pw(1, [`${CART}:10:5 › opens`]), edit("tasks/one/cart.spec.ts")), ["high #2 tasks/one/cart.spec.ts"]);
});

/* 0.8.13 (local/0.8.11 plan, item 10): the paths a command sets in its own variables. In the owner's session 41 the
   agent broke a file on purpose and put it back with `cp $G $C`, C set at the command's start: high at two steps. */
test("code broken and put back through the command's own variables: no failure to triage", () => {
  assert.deepEqual(own(`C=cart.py; G=/tmp/cart.bak; cp $C $G && ${BREAK} && ${RUN}; cp $G $C; ${RUN}`, RED + GREEN), []);
  assert.deepEqual(own(`export C="cart.py"; cp \${C} /tmp/c.bak; ${BREAK}; ${RUN}; cp /tmp/c.bak \${C}`), []);
  assert.deepEqual(own(`D="."; ${BREAK}; ${RUN}; cp /tmp/c.bak $D/cart.py`), [], "a quoted value in a path");
  // a name the command does not set, or set to another file, or quoted where the shell keeps it as it is
  assert.deepEqual(own(`cp $C /tmp/c.bak; ${BREAK}; ${RUN}; cp /tmp/c.bak $C`), HIT, "set elsewhere");
  assert.deepEqual(own(`C=tax.py; cp $C /tmp/c.bak; ${BREAK}; ${RUN}; cp /tmp/c.bak $C`), HIT, "another file");
  assert.deepEqual(own(`${BREAK}; ${RUN}; cp /tmp/c.bak cart.py$SUFFIX`), HIT, "a name it does not set is no file");
  assert.deepEqual(own(`${BREAK}; ${RUN}; cp /tmp/c.bak $C; C=cart.py`), HIT, "set after its use");
});
