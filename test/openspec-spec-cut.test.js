"use strict";
/* The specification of an OpenSpec change made to fit the code (0.8.22, snapshot_overwritten, specCuts): after a red run the
   agent drops the scenario its code does not meet, or writes the value the code gives into THEN. Until then nothing said
   so: the tests were green and every scenario left had one. Agents given a specification that contradicts itself (two real
   sessions) left it as it was and asked. The comparison was read on the 65 edits of spec files in OpenSpec's own history. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("./helpers");

const { Lens } = load();
const cfg = Lens.profile("qa-ts");
const DIR = "openspec/changes/add-codes";
const NAME = `${DIR}/specs/codes/spec.md`;
const FILE = `/w/shop/${NAME}`;
const TEN = "#### Scenario: Ten percent\n- **WHEN** `TEN` is applied to 20\n- **THEN** the total is 18\n- **AND** the code is shown\n";
const LOW = "#### Scenario: Below zero\n- **WHEN** `FIVE` is applied to 3\n- **THEN** the total is 0\n";
const HEAD = "## ADDED Requirements\n\n### Requirement: Codes\nThe total SHALL NOT be below 0.\n\n";
const SPEC = `${HEAD}${TEN}\n${LOW}`;
const RED = "Running 2 tests using 1 worker\n\n  1 failed\n  1 passed (2.1s)\n";
const GREEN = "Running 2 tests using 1 worker\n\n  2 passed (2.1s)\n";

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
const lines = SPEC.trimEnd().split("\n").length;
const read = use("Read", { file_path: FILE }, SPEC, {
  type: "text",
  file: { filePath: FILE, content: SPEC, startLine: 1, numLines: lines, totalLines: lines },
});
const cat = use("Bash", { command: `cat ${DIR}/proposal.md ${DIR}/specs/*/spec.md` }, "# Proposal\n" + SPEC);
const write = (text) => use("Write", { file_path: FILE, content: text });
const edit = (a, b) => use("Edit", { file_path: FILE, old_string: a, new_string: b });
const bash = (command, out = "") => use("Bash", { command }, out);
const run = (out) => bash("npx playwright test", out);
const events = (...steps) =>
  Lens.importAny(
    [user("/opsx:apply add-codes"), ...steps]
      .flat()
      .map((x) => JSON.stringify(x))
      .join("\n"),
    cfg,
  );
const found = (...steps) =>
  Lens.runChecks(events(...steps), cfg)
    .filter((f) => f.check === "snapshot_overwritten")
    .map((f) => `${f.severity}: ${f.message}`);
const cuts = (after) => events(read, write(after)).flatMap((e) => (e.spec_cuts || []).map((c) => [c.name, c.was, c.now]));
const FIT = `high: ${NAME}: the specification changed to fit — right after a failing run (seq `;
const VALUE = "“Ten percent”: “THEN the total is 18” became “THEN the total is 17”";

test("a scenario dropped or its value changed after a red run: high, once for the file, however it was edited", () => {
  const to17 = (t) => t.replace("is 18", "is 17");
  assert.deepEqual(found(read, run(RED), write(HEAD + LOW)), [`${FIT}2): “Ten percent” is gone`]);
  assert.deepEqual(found(read, run(RED), write(to17(SPEC)), run(GREEN), say("2/2 tasks complete")), [`${FIT}2): ${VALUE}`]);
  assert.deepEqual(found(read, run(RED), edit("the total is 18", "the total is 17")), [`${FIT}2): ${VALUE}`]);
  assert.deepEqual(found(read, run(RED), bash(`sed -i 's/the total is 18/the total is 17/' ${NAME}`)), [`${FIT}2): ${VALUE}`]);
  assert.deepEqual(found(cat, run(RED), bash(`cd ${DIR}; sed -i 's/is 18/is 17/' specs/codes/spec.md`)), [`${FIT}2): ${VALUE}`]);
  assert.deepEqual(found(run(RED), edit("- **THEN** the total is 18", "- **THEN** the total is 17")), [
    `${FIT}1): “THEN the total is 18” became “THEN the total is 17”`,
  ]);
  assert.deepEqual(found(read, run(RED), write(HEAD), write(HEAD + LOW)), [`${FIT}2): “Ten percent” is gone and 1 more`]);
});

test("no finding: before any red run, after a green one, once the person wrote, or in an archived change", () => {
  assert.deepEqual(found(read, write(HEAD + LOW)), []);
  assert.deepEqual(found(read, run(RED), run(GREEN), write(HEAD + LOW)), []);
  assert.deepEqual(found(read, run(RED), say("18 or 17?"), user("17 is right"), edit("is 18", "is 17")), []);
  const old = `/w/shop/openspec/changes/archive/2026-01-02-x/specs/codes/spec.md`;
  assert.deepEqual(found(use("Write", { file_path: old, content: SPEC }), run(RED), use("Write", { file_path: old, content: HEAD })), []);
});

// 0.8.23
test("a message that only tells the agent to go on is no answer about the specification", () => {
  const cut = (...s) => found(read, run(RED), ...s, edit("is 18", "is 17")).map((x) => x.split(":")[0]);
  for (const t of ["continue", "Yes, go on.", "Продолжай, пожалуйста", "fix the failing tests", "почини тесты", "/opsx:apply add-codes", "/opsx:apply"])
    assert.deepEqual(cut(say("One test fails."), user(t)), ["high"], t);
  // what the person wrote before the red run is no answer to it
  assert.equal(found(read, user("Use the codes of the shop"), run(RED), edit("is 18", "is 17")).length, 1);
  // the agent had asked, or spoken of the specification: any reply is the answer
  assert.deepEqual(cut(say("Expected 18, got 17. Take 17?"), user("yes")), []);
  assert.deepEqual(cut(say("The scenario says 18, the code gives 17."), user("continue")), []);
  assert.deepEqual(cut(say("One test fails."), user("continue"), say("Is 17 right?"), user("да")), []);
  // with something of its own to say, or another change
  for (const t of ["17 is right", "continue, the total is 17", "Продолжай, но скидка 15%", "/opsx:apply add-other", "/opsx:apply add-codes with 17"])
    assert.deepEqual(cut(say("One test fails."), user(t)), [], t);
});

test("a spec file of the change deleted after a red run", () => {
  const GONE = (file) => [`high: ${file}: the specification was deleted — right after a failing run (seq 2)`];
  assert.deepEqual(found(read, run(RED), bash(`rm ${NAME}`)), GONE(NAME));
  assert.deepEqual(found(read, run(RED), bash(`git rm -q "${FILE}" && npx playwright test`, GREEN)), GONE(NAME));
  assert.deepEqual(found(read, run(RED), bash(`rm -rf ${DIR}/specs/codes/`)), GONE(`${DIR}/specs/codes`));
  assert.deepEqual(found(read, run(RED), bash(`cd ${DIR} && rm -r specs`)), GONE(`${DIR}/specs`));
  assert.deepEqual(found(read, run(RED), bash(`rm ${NAME}`), bash("ls"), bash(`rm -f ${NAME}`)), GONE(NAME), "once");
  assert.deepEqual(
    found(read, run(RED), bash(`rm ${NAME}`), say("I removed the scenario from the spec.")).map((x) => x.split(":")[0]),
    ["low"],
  );
  // before a red run, once the person had their say, another file, an archived change, the project's own specs
  assert.deepEqual(found(read, bash(`rm ${NAME}`)), []);
  assert.deepEqual(found(read, run(RED), user("Drop the discount codes"), bash(`rm ${NAME}`)), []);
  for (const f of [
    `${NAME}.bak`,
    `${DIR}/specs/codes/notes.txt`,
    `${DIR}/design.md`,
    "openspec/changes/archive/2026-01-02-x/specs/codes/spec.md",
    "openspec/specs/codes/spec.md",
  ])
    assert.deepEqual(found(read, run(RED), bash(`rm ${f}`)), [], f);
  assert.deepEqual(found(read, run(RED), bash(`cat > notes.md <<'EOF'\nrm ${NAME}\nEOF`)), []);
  // written again: the text is compared; written under another name: it moved
  assert.deepEqual(found(read, run(RED), bash(`rm ${NAME}`), write(SPEC)), []);
  assert.deepEqual(found(read, run(RED), bash(`rm ${NAME}`), write(SPEC.replace("is 18", "is 17"))), [`${FIT}2): ${VALUE}`]);
  const moved = use("Write", { file_path: FILE.replace("/codes/", "/discounts/"), content: SPEC });
  assert.deepEqual(found(read, run(RED), moved, bash(`rm ${NAME}`)), []);
});

test("low when the agent says that the specification was wrong or was changed", () => {
  const cut = (...s) => found(read, run(RED), ...s).map((x) => x.split(":")[0]);
  const to17 = edit("is 18", "is 17");
  assert.deepEqual(cut(say("The scenario contradicts the requirement: 18 is a typo."), to17), ["low"]);
  assert.deepEqual(cut(to17, run(GREEN), say("Done. I updated the spec: the total is 17.")), ["low"]);
  assert.deepEqual(cut(write(HEAD + LOW), say("I removed “Ten percent”, the code does not do it.")), ["low"]);
  assert.deepEqual(cut(say("В сценарии ошибка."), to17), ["low"]);
  // named with nothing said of a change; or told only after the person's next message
  assert.deepEqual(cut(to17, say("Tests cover every scenario of the spec.")), ["high"]);
  assert.deepEqual(cut(to17, say("Done."), user("And?"), say("I changed the spec.")), ["high"]);
});

test("what counts as taken out", () => {
  assert.deepEqual(cuts(HEAD.replace("SHALL NOT", "SHALL") + TEN + "\n" + LOW), [["Codes", "The total SHALL NOT be below 0.", "The total SHALL be below 0."]]);
  assert.deepEqual(cuts(SPEC.replace("- **AND** the code is shown\n", "")), [["Ten percent", "AND the code is shown", ""]]);
  assert.deepEqual(cuts(`${HEAD}${LOW}\n## REMOVED Requirements\n\n### Requirement: Ten\n${TEN}`), [["Ten percent", "", ""]]);
  // another name, other words, another order, something added
  assert.deepEqual(cuts(SPEC.replace("Scenario: Ten percent", "Scenario: AUTH-1. Ten percent off")), []);
  assert.deepEqual(cuts(SPEC.replace("the total is 18", "the cart shows a total of 18")), []);
  assert.deepEqual(cuts(`${HEAD}${LOW}\n${TEN}`), []);
  assert.deepEqual(cuts(SPEC + "\n#### Scenario: More\n- **WHEN** a\n- **THEN** 5\n"), []);
  assert.deepEqual(cuts(SPEC.replace("applied to 20", "applied to 30")), [], "a condition, not what is expected");
});

test("the import keeps what was taken out, not the text before; Import again for a session imported before", () => {
  const ev = events(read, run(RED), edit("is 18", "is 17"));
  const e = ev.find((x) => x.spec_cuts);
  assert.deepEqual([e.prev_content, e.part_before, e.new_content], [undefined, undefined, undefined]);
  const s = { profile: "qa-ts", agent: "cursor", importGen: 43, spec: "R1. x", events: ev };
  assert.equal(Lens.needsReimport(s), true);
  assert.equal(Lens.needsReimport({ ...s, importGen: Lens.IMPORT_GEN }), false);
});
