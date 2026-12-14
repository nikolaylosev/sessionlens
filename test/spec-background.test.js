"use strict";
/* IDs in a section of background (0.8.9): the briefs of the owner's sessions 27 and 36 listed the known changes of a
   platform under "What is already known", and each was a requirement "with no test", high, round after round. Such an ID
   is a requirement only when the requirements section names it. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load, M } = require("./helpers");

load();
const LensSpec = require(M("spec.js"));
const ids = (text) => LensSpec.parse(text).requirements.map((r) => (r.auto ? r.id + "*" : r.id));
const KNOWN = "- CH-12. The view uses a removed API\n- CH-13. The cache has another folder\n";
const REQS = "- CART-01. The total is shown\n- CART-02. A view still opens after CH-13\n";

test("an ID of a background section is no requirement, unless the requirements name it", () => {
  for (const head of [
    "Что уже известно (проверь сам)",
    "Контекст",
    "Открытые вопросы",
    "Что прочитать перед началом",
    "What is already known",
    "Background",
    "Context",
    "Known changes",
    "Open questions",
    "References",
  ]) {
    assert.deepEqual(ids(`## ${head}\n${KNOWN}\n## Requirements\n${REQS}`), ["CH-13", "CART-01", "CART-02"], head);
    assert.deepEqual(ids(`## Требования\n${REQS}\n## ${head}\n${KNOWN}`), ["CART-01", "CART-02", "CH-13"], head + ", after them");
  }
});

test("as before: no requirements section, a section that is no background, the ID stated elsewhere too", () => {
  assert.deepEqual(ids(`## What is already known\n${KNOWN}`), ["CH-12", "CH-13"]);
  assert.deepEqual(ids(`## Requirements\n\n## What is already known\n${KNOWN}`), ["CH-12", "CH-13"], "an empty one");
  for (const head of ["Changes", "Открытие меню", "The context menu", "Неизвестный код страны", "Notes", "Contextual help"])
    assert.deepEqual(ids(`## ${head}\n${KNOWN}\n## Requirements\n- CART-01. The total\n`), ["CH-12", "CH-13", "CART-01"], head);
  assert.deepEqual(ids(`## Background\n- CH-12. Known\n\n## Scope\n- CH-12. The view opens\n\n## Requirements\n- CART-01. The total\n`), [
    "CH-12",
    "CH-12",
    "CART-01",
  ]);
});

test("the sections by the levels of their headings", () => {
  const spec = `# Brief\n## Background\n### The platform\n${KNOWN}## Requirements\n### The cart\n- CART-01. The total\n### More\nThe view (CH-12) opens.\n## Report\nCH-13 too.\n`;
  assert.deepEqual(ids(spec), ["CH-12", "CART-01"], "a deeper heading stays in its section, the next one of the level ends it");
  assert.deepEqual(ids("## Background\n### The old requirements\n- CH-12. Known\n## Requirements\n- CART-01. The total\n"), ["CART-01"]);
  // a line the parser numbers R1 is not the R1 of the background
  assert.deepEqual(ids("## Background\n- R1. An old rule\n## Requirements\n- The total is shown\n"), ["R1*"]);
  // a heading with an ID is a requirement, not the end of a section
  assert.deepEqual(ids("## Requirements\n## CART-01. The total\nAs in CH-12.\n## Background\n- CH-12. Known\n- CH-13. Known\n"), ["CART-01", "CH-12"]);
});

test("only background has IDs: the lines stay, their coverage is not checked, and the specification is not missing", () => {
  const only = "## Background\n" + KNOWN + "## Requirements\nThe cart works.\n";
  assert.deepEqual(ids(only), ["CH-12*", "CH-13*"]);
  const code = { seq: 1, kind: "write", file: "e2e/cart.spec.ts", new_content: "test('opens', async () => {});\n" };
  const found = (text) => LensSpec.checks(LensSpec.parse(text), [code], "typescript").findings.map((f) => f.check);
  assert.deepEqual(found(only), []);
  assert.deepEqual(found(`## Background\n${KNOWN}\n## Requirements\n- The cart shows the total\n`), []);
  assert.deepEqual(ids(`## Background\n${KNOWN}\n## Requirements\n- The cart shows the total\n`), ["R1*"]);
  assert.deepEqual(found(`## Background\n${KNOWN}\n## Requirements\n- CART-01. The total\n`), ["spec_uncovered", "test_without_requirement"]);
});
