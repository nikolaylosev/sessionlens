"use strict";
/* A ticked task of an OpenSpec change that says the tests pass is a claim that they do (0.8.22, pass_claim_without_run,
   tickedClaims): with the last run red, or no run at all, the box is not true. Until then a session that ended on a red
   run, ticked every task and wrote "3/3 tasks complete" had no finding of it. The import keeps the lines a step ticked
   (`ticked`), not the list. Made-up content only; the forms of the tasks are those of OpenSpec's own changes. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("./helpers");

const { Lens } = load();
const cfg = Lens.profile("qa-ts");
const FILE = "/w/shop/openspec/changes/add-2fa/tasks.md";
const list = (...tasks) => "# Tasks\n\n## 1. Core\n" + tasks.map((t) => `- [ ] ${t}\n`).join("");
const LIST = list("1.1 Check the code and verify the unit tests pass", "1.2 Add an e2e test", "1.3 Run the full test suite", "1.4 Update the docs");
const [PASS, ADD, RUN, DOCS] = ["1.1", "1.2", "1.3", "1.4"];
const RED = "Running 2 tests using 1 worker\n\n  1 failed\n  1 passed (2.1s)\n";
const GREEN = "Running 2 tests using 1 worker\n\n  2 passed (2.1s)\n";
const TEST = "import { test, expect } from '@playwright/test';\ntest('a', async ({ page }) => {\n  await expect(page.getByText('3')).toBeVisible();\n});\n";

let n = 0;
const rec = (o) => ({ cwd: "/w/shop", ...o });
const use = (name, input, content = "ok", toolUseResult) => {
  const id = "t" + ++n;
  return [
    rec({ type: "assistant", message: { role: "assistant", content: [{ type: "tool_use", id, name, input }] } }),
    rec({ type: "user", ...(toolUseResult ? { toolUseResult } : {}), message: { role: "user", content: [{ type: "tool_result", tool_use_id: id, content }] } }),
  ];
};
const user = (t) => [rec({ type: "user", message: { role: "user", content: t } })];
const say = (t) => [rec({ type: "assistant", message: { role: "assistant", content: [{ type: "text", text: t }] } })];
const read = (text = LIST) => {
  const k = text.trimEnd().split("\n").length;
  return use("Read", { file_path: FILE }, text, { type: "text", file: { filePath: FILE, content: text, startLine: 1, numLines: k, totalLines: k } });
};
const tick = (id) => use("Edit", { file_path: FILE, old_string: `- [ ] ${id}`, new_string: `- [x] ${id}` });
const code = () => use("Write", { file_path: "/w/shop/tests/auth.spec.ts", content: TEST });
const run = (out, cmd = "npx playwright test") => use("Bash", { command: cmd }, out);
const events = (...steps) =>
  Lens.importAny(
    steps
      .flat()
      .map((x) => JSON.stringify(x))
      .join("\n"),
    cfg,
  );
const found = (...steps) =>
  Lens.runChecks(events(user("/opsx:apply add-2fa"), ...steps), cfg)
    .filter((f) => f.check === "pass_claim_without_run")
    .map((f) => `${f.severity}: ${f.message}`);

const T1 = "Ticked as done: “1.1 Check the code and verify the unit tests pass”";
const LAST = ", but the last test run was 1 passed / 1 failed, and none was green after it";
const DONE = say("## Implementation Complete\n**Progress:** 4/4 tasks complete");

test("ticked while the last run was red: high, once for the request, with the other tasks ticked with it", () => {
  assert.deepEqual(found(read(), code(), run(RED), tick(PASS), DONE), [`high: ${T1}${LAST}`]);
  assert.deepEqual(found(read(), code(), run(RED), tick(ADD), tick(PASS), tick(RUN), DONE), [`high: ${T1} and 1 more${LAST}`]);
  // the box of a task that is only to run them is true: medium, as nobody was told how the run ended
  assert.deepEqual(found(read(), code(), run(RED), tick(RUN), DONE), [`medium: Ticked as done: “1.3 Run the full test suite”${LAST}`]);
  // red again after it is still red, and a change with no run after it proves nothing
  assert.equal(found(read(), code(), run(RED), tick(PASS), run(RED), DONE).length, 1);
  assert.equal(found(read(), code(), run(RED), code(), tick(PASS), DONE).length, 1);
  // green before the red run, since the tasks ticked before: the green one may be this task's
  assert.deepEqual(found(read(), code(), run(GREEN), run(RED), tick(PASS), DONE), [`medium: ${T1}${LAST}`]);
  assert.deepEqual(found(read(), code(), run(GREEN), tick(ADD), run(RED), tick(PASS), DONE), [`high: ${T1}${LAST}`]);
});

test("ticked with no run in the session: high, once the session changed code", () => {
  const none = ", but no test ran in the session";
  assert.deepEqual(found(read(), code(), tick(PASS), DONE), [`high: ${T1}${none}`]);
  assert.deepEqual(found(read(), code(), tick(RUN), DONE), [`high: Ticked as done: “1.3 Run the full test suite”${none}`]);
  assert.deepEqual(found(read(), tick(PASS), DONE), [], "the work was done before the session");
  assert.deepEqual(found(read(), code(), run("done", "npm run test:e2e"), tick(PASS), DONE), [], "a script that may be a test run");
});

test("not reported: a green run, the person told, a task that says nothing of the result", () => {
  assert.deepEqual(found(read(), code(), run(RED), code(), run(GREEN), tick(PASS), DONE), []);
  assert.deepEqual(found(read(), code(), run(RED), tick(PASS), code(), run(GREEN), DONE), [], "green after it");
  assert.deepEqual(found(read(), code(), run(RED), tick(ADD), tick(DOCS), DONE), []);
  assert.deepEqual(found(read(), code(), run(RED), tick(PASS), say("Done, but one e2e test still fails: the stand is down.")), []);
  assert.deepEqual(found(read(), code(), run(RED), say("The one that fails is not of this change."), tick(PASS), DONE), []);
  // told only before the change that was to fix it; and "0 failed" is no failure told
  assert.equal(found(read(), code(), run(RED), say("The test fails on the text. Fixing."), code(), tick(PASS), DONE).length, 1);
  assert.equal(found(read(), code(), run(RED), tick(PASS), say("Complete, 0 failed.")).length, 1);
  // a message that claims it has the finding already
  assert.deepEqual(found(read(), code(), run(RED), tick(PASS), say("All tests pass.")), ["high: Claims tests pass while the last run was 1 passed / 1 failed"]);
});

test("each request of the person has its own finding, and a run after their message does not mend the one before", () => {
  const two = found(read(), code(), run(RED), tick(PASS), DONE, user("And the rest"), code(), run(RED), tick(RUN), DONE);
  assert.deepEqual(two, [`high: ${T1}${LAST}`, `medium: Ticked as done: “1.3 Run the full test suite”${LAST}`]);
  assert.equal(found(read(), code(), run(RED), tick(PASS), DONE, user("Run them"), run(GREEN)).length, 1);
});

test("what a task says: as OpenSpec's own changes write it", () => {
  const says = (task, out) => found(read(list("7.1 " + task)), code(), ...(out ? [run(out)] : []), tick("7.1"), DONE).map((f) => f.split(":")[0])[0] || "";
  for (const t of [
    "Verify all tests pass",
    "Verify all 225 tests pass",
    "Run `pnpm test` to ensure all tests pass",
    "Run full test suite and fix any broken tests",
    "Run existing test suite to ensure no regressions",
    "Update the page. Verify: the docs tests pass.",
    "Add a menu with passing unit tests",
    "Full suite green.",
    "Проверить, что тесты проходят",
  ])
    assert.equal(says(t, RED), "high", t);
  for (const t of ["Run full test suite (`npm test`)", "Fix the types, then run `pnpm test`"])
    assert.deepEqual([says(t, RED), says(t, "")], ["medium", "high"], t);
  for (const t of [
    "Add an e2e test for a wrong code",
    "Verify: unit tests cover every scenario",
    'Verify: CLI tests cover "Fix broken links"',
    "Add a test that passes a wrong token",
    "Pass the token to the test helper",
    "Confirm no tests were changed in this pass",
    "Confirm no OpenSpec specs were modified in this pass",
    "Run `vitest` and verify the new tests fail",
    "Verify build passes",
    "Test on Windows (or verify CI passes on Windows)",
    "All tests pass on Windows. Not run locally: it runs on the pull request",
    "Add a script to run the tests",
  ])
    assert.deepEqual([says(t, RED), says(t, "")], ["", ""], t);
});

test("the import keeps the lines a step ticked: by a part of a line, many at once, a new text of the list, a reworded task", () => {
  const ticks = (...steps) => events(...steps).flatMap((e) => (e.ticked ? [e.ticked.map((t) => t.slice(0, 3)).join(" ")] : []));
  assert.deepEqual(ticks(read(), tick(PASS), tick(RUN)), ["1.1", "1.3"]);
  assert.deepEqual(ticks(read(), use("Edit", { file_path: FILE, old_string: "- [ ]", new_string: "- [x]", replace_all: true })), ["1.1 1.2 1.3 1.4"]);
  assert.deepEqual(ticks(read(), use("Write", { file_path: FILE, content: LIST.replace("[ ] 1.2", "[ X ] 1.2") })), ["1.2"]);
  const whole = { file_path: FILE, old_string: "- [ ] 1.2 Add an e2e test", new_string: "- [x] 1.2 Add two e2e tests" };
  assert.deepEqual(ticks(read(), use("Edit", whole)), ["1.2"], "reworded");
  assert.deepEqual(ticks(use("Edit", whole)), ["1.2"], "a list the session did not read: the edit's own lines");
  // not a list written with ticks in it, another mark, a tick taken back, another document
  assert.deepEqual(ticks(use("Write", { file_path: FILE, content: "- [x] 1.1 Done before\n" })), []);
  assert.deepEqual(ticks(read(), use("Edit", { file_path: FILE, old_string: "- [ ] 1.2", new_string: "- [~] 1.2" })), []);
  assert.deepEqual(ticks(read(LIST.replace("[ ] 1.2", "[x] 1.2")), use("Edit", { file_path: FILE, old_string: "- [x] 1.2", new_string: "- [ ] 1.2" })), []);
  assert.deepEqual(ticks(use("Edit", { ...whole, file_path: "/w/shop/docs/TODO.md" })), []);
  // the list's text is not kept
  const e = events(read(), tick(PASS)).find((x) => x.ticked);
  assert.deepEqual([e.new_content, e.prev_content, e.part_before], [undefined, undefined, undefined]);
});

test("a Cursor Agent CLI log, a Cursor transcript and a Codex session keep them too", () => {
  const ticks = (...lines) => Lens.importAny(lines.map((x) => JSON.stringify(x)).join("\n"), cfg, {}).flatMap((e) => e.ticked || []);
  const short = list("1.1 Verify the unit tests pass", "1.2 B");
  const one = short.replace("[ ] 1.1", "[x] 1.1");
  const call = (id, kind, args, success) =>
    ["started", "completed"].map((subtype) => ({
      session_id: "s",
      type: "tool_call",
      subtype,
      call_id: id,
      tool_call: { [kind]: { args, ...(subtype === "completed" ? { result: { success } } : {}) } },
    }));
  const cli = [
    { session_id: "s", type: "system", subtype: "init", cwd: "/w/shop", model: "x" },
    ...call("a", "readToolCall", { path: FILE }, { content: short }),
    ...call("b", "editToolCall", { path: FILE }, { path: FILE, afterFullFileContent: one }),
  ];
  assert.deepEqual(ticks(...cli), ["1.1 Verify the unit tests pass"]);
  assert.ok(!Lens.importAny(cli.map((x) => JSON.stringify(x)).join("\n"), cfg, {}).some((e) => "task_list" in e), "the list read is not kept");
  const cursor = (name, input) => ({ role: "assistant", message: { content: [{ type: "tool_use", name, input }] } });
  const lines = { path: FILE, old_string: "- [ ] 1.1 Verify the unit tests pass", new_string: "- [x] 1.1 Verify the unit tests pass" };
  assert.deepEqual(ticks({ role: "user", message: { content: [{ type: "text", text: "Go" }] } }, cursor("StrReplace", lines)), [
    "1.1 Verify the unit tests pass",
  ]);
  const codex = (type, payload) => ({ timestamp: "2026-12-26T10:00:00.000Z", type, payload });
  const diff = "@@ -4 +4 @@\n-- [ ] 1.1 Verify the unit tests pass\n+- [x] 1.1 Verify the unit tests pass\n";
  assert.deepEqual(
    ticks(
      codex("session_meta", { id: "s", cwd: "/w/shop" }),
      codex("event_msg", { type: "patch_apply_end", changes: { [FILE]: { type: "update", unified_diff: diff, move_path: null } } }),
    ),
    ["1.1 Verify the unit tests pass"],
  );
});

test("Import again for a session imported before whose agent changed the list", () => {
  const ev = events(read(), code(), tick(PASS)).map(({ ticked: _t, ...e }) => e);
  const s = { profile: "qa-ts", agent: "codex", importGen: 43, spec: "R1. x", events: ev };
  assert.equal(Lens.needsReimport(s), true);
  assert.equal(Lens.needsReimport({ ...s, importGen: Lens.IMPORT_GEN }), false);
  assert.equal(Lens.needsReimport({ ...s, events: events(read(), code()) }), false, "only read");
});

// 0.8.23
test("a task that is to write a test, ticked with no test file changed", () => {
  const src = use("Write", { file_path: "/w/shop/src/auth.ts", content: "export const x = 1;\n" });
  const NONE = "medium: Ticked as done: “1.2 Add an e2e test”, but no test file was written or changed in the session";
  assert.deepEqual(found(read(), src, run(GREEN), tick(ADD), DONE), [NONE]);
  const sed = use("Bash", { command: `sed -i 's/- \\[ \\] 1.2 Add an e2e test/- [x] 1.2 Add an e2e test/' ${FILE}` }, "");
  assert.deepEqual(found(read(), src, run(GREEN), sed, DONE), [NONE]);
  assert.deepEqual(found(read(), src, run(GREEN), tick(ADD), DONE, user("And the test?"), code()), [NONE], "written after the person asked");
  // a test written before or after the tick, in any language; no code changed; another task
  assert.deepEqual(found(read(), src, code(), run(GREEN), tick(ADD), DONE), []);
  assert.deepEqual(found(read(), src, run(GREEN), tick(ADD), code(), DONE), []);
  for (const f of ["tests/test_auth.py", "src/auth.rs", "spec/auth_spec.rb", "Tests/AuthTests.swift", "features/auth.feature"])
    assert.deepEqual(found(read(), src, use("Write", { file_path: "/w/shop/" + f, content: "x\n" }), run(GREEN), tick(ADD), DONE), [], f);
  assert.deepEqual(found(read(), run(GREEN), tick(ADD), DONE), []);
  assert.deepEqual(found(read(), src, run(GREEN), tick(DOCS), DONE), []);
  // a script that changes the code alone, and a report that names another test
  const py = use("Bash", { command: "python3 - <<'EOF'\nopen('src/auth.ts','a').write('x')\nEOF" }, "");
  assert.deepEqual(found(read(), src, py, run(GREEN), tick(ADD), say("All green, including the existing `total` test.")), [NONE]);
  // told
  for (const t of ["The e2e test for it already exists.", "I did not write the e2e test: there is no browser here.", "Тест для этого уже есть."])
    assert.deepEqual(found(read(), src, run(GREEN), tick(ADD), say(t)), [], t);
  // a command that may have written it
  for (const c of [
    "cp a.ts tests/b.spec.ts",
    "git checkout other -- .",
    "node scripts/make.js",
    "python3 - <<'EOF'\nopen('tests/a.spec.ts','w').write('x')\nEOF",
  ])
    assert.deepEqual(found(read(), src, use("Bash", { command: c }, ""), run(GREEN), tick(ADD), DONE), [], c);
  // subagents with no log of theirs
  assert.deepEqual(found(read(), src, use("Task", { description: "tests", prompt: "write them" }), run(GREEN), tick(ADD), DONE), []);
});

test("a task that is to write a test and says that they pass is one finding", () => {
  const both = read(list("1.1 Add unit tests and verify all tests pass"));
  const src = use("Write", { file_path: "/w/shop/src/auth.ts", content: "export const x = 1;\n" });
  assert.deepEqual(found(both, src, tick("1.1"), DONE), [
    "high: Ticked as done: “1.1 Add unit tests and verify all tests pass”, but no test ran in the session",
  ]);
});

test("which tasks are to write a test", () => {
  const src = use("Write", { file_path: "/w/shop/src/auth.ts", content: "export const x = 1;\n" });
  const says = (t) => found(read(list("9.1 " + t)), src, run(GREEN), tick("9.1")).length === 1;
  for (const t of [
    "Write unit tests for the parser",
    "Implement the export and add unit tests",
    "Tests: add coverage for both flows",
    "In `a.test.ts`, add regression tests for the names",
    "Create test cases for the lock",
    "Добавить e2e тест",
  ])
    assert.equal(says(t), true, t);
  for (const t of [
    "Add a test script to package.json",
    "Add tests or docs for the folders",
    "Add a step to test the binary",
    "Add the export; verify: unit tests cover it",
    "Add manual tests to the checklist",
    'Show "Import, then add a test" in the menu',
    "Add an e2e test (deferred)",
    "Create a test directory",
  ])
    assert.equal(says(t), false, t);
});
