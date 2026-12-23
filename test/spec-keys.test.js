"use strict";
/* Requirement IDs as a test management tool gives them (0.1.130): NAV-01, REQ-12, CIP-T123 (Zephyr). In the spec a key
   needs a mark after it (. : ) or a dash), so "UTF-8 encoding is used" stays text, except in a section headed as
   requirements, where a space is enough. A test names a key as written or the way a name has to write it (nav_01, in
   any case), never inside a word or a longer number. And a spec that writes R IDs with the ticket's prefix (TASK-1/R1):
   a test that names R1 covers it (before, every such requirement had "no test"). */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load, M } = require("./helpers");

load();
const LensSpec = require(M("spec.js"));

const ids = (text) => LensSpec.parse(text).requirements.map((r) => `${r.id} | ${r.text}`);
const covered = (spec, file, code, language) => LensSpec.coverage(LensSpec.parse(spec), [{ seq: 1, kind: "write", file, new_content: code }], language).covered;
const uncovered = (spec, file, code, language) =>
  LensSpec.checks(LensSpec.parse(spec), [{ seq: 1, kind: "write", file, new_content: code }], language)
    .findings.filter((f) => f.check === "spec_uncovered")
    .map((f) => f.message);

test("in the spec: a key with a mark after it, anywhere; with a space only under a requirements heading", () => {
  assert.deepEqual(
    ids(
      [
        "NAV-01. The home page opens",
        "CIP-T123: A user logs in",
        "- REQ-12 — The cart shows the total",
        "1. US-45) A guest can browse",
        "UTF-8 encoding is used everywhere",
        "ISO-8601 dates in the API",
        "R3. The old style still works",
      ].join("\n"),
    ),
    [
      "NAV-01 | The home page opens",
      "CIP-T123 | A user logs in",
      "REQ-12 | The cart shows the total",
      "US-45 | A guest can browse",
      "R3 | The old style still works",
    ],
  );
  assert.deepEqual(ids("## Requirements\nNAV-02 The menu opens\n- NAV-03 The footer has links\n"), [
    "NAV-02 | The menu opens",
    "NAV-03 | The footer has links",
  ]);
  // a space after a key outside requirements: text (a spec with no requirement at all reads every line as one instead)
  assert.deepEqual(ids("## Requirements\nR1. The home page opens\n## Notes\nNAV-02 The menu opens\n"), ["R1 | The home page opens"]);
  assert.deepEqual(
    ids("## Requirements\nR1. The home page opens\n## Out of scope\n- NAV-09: Payments\n"),
    ["R1 | The home page opens"],
    "out of scope is no requirement",
  );
});

const SPEC = "## Requirements\nNAV-01. The home page opens\nCIP-T123: A user logs in\n";

test("a test names a key: in its title, docstring or comment, or in a Python name as nav_01; any case", () => {
  const py = ["def test_nav_01_home():", "    assert page.ok", "", "def test_login():", '    """CIP-T123: a user logs in."""', "    assert user.ok", ""].join(
    "\n",
  );
  assert.deepEqual(covered(SPEC, "tests/test_site.py", py, "python"), { "NAV-01": ["test_nav_01_home"], "CIP-T123": ["test_login"] });
  const ts = [
    "test('[nav-01] the home page opens', async () => {",
    "  expect(1).toBe(1);",
    "});",
    "// CIP_T123",
    "test('login', async () => {",
    "  expect(1).toBe(1);",
    "});",
    "",
  ].join("\n");
  assert.deepEqual(covered(SPEC, "e2e/site.spec.ts", ts, "typescript"), { "NAV-01": ["[nav-01] the home page opens"], "CIP-T123": ["login"] });
  assert.deepEqual(uncovered(SPEC, "tests/test_site.py", py, "python"), []);
});

test("not a key's test: inside a word, a longer number, another number", () => {
  const py = [
    "def test_nav_010():",
    "    assert 1",
    "",
    "def test_xnav01():",
    "    assert 1",
    "",
    "def test_nav_1():",
    "    assert 1",
    "",
    "def test_cip_t1234():",
    "    assert 1",
    "",
  ].join("\n");
  assert.deepEqual(covered(SPEC, "tests/test_site.py", py, "python"), { "NAV-01": [], "CIP-T123": [] });
  assert.deepEqual(uncovered(SPEC, "tests/test_site.py", py, "python"), [
    "Requirement NAV-01 has no test: “The home page opens”",
    "Requirement CIP-T123 has no test: “A user logs in”",
  ]);
});

test("a spec with the ticket's prefix (TASK-1/R1): a test that names R1, or TASK-1/R1, covers it", () => {
  const spec = "## Requirements\nTASK-1/R1. The home page opens\nTASK-1/R2: A user logs in\n";
  const py = ["# TASK-1/R1", "def test_home():", "    assert 1", "", "# R2", "def test_login():", "    assert 1", ""].join("\n");
  assert.deepEqual(covered(spec, "tests/test_site.py", py, "python"), { "TASK-1/R1": ["test_home"], "TASK-1/R2": ["test_login"] });
  assert.deepEqual(uncovered(spec, "tests/test_site.py", py, "python"), []);
});

test("a heading that starts with an ID is a requirement: a document of test cases as an agent writes it", () => {
  const doc = [
    "# Test cases",
    "Site: https://example.com/",
    "## Navigation",
    "### NAV-01. The main menu is visible",
    "The user sees every item of the top menu.",
    "Steps. Open the home page.",
    "### NAV-02: The About item",
    "## R3. The old style in a heading",
    "## Out of scope",
    "### NAV-09. Payments",
    "## Search",
    "### SRCH-01. A query finds a page",
    "- the result list is not empty",
  ].join("\n");
  assert.deepEqual(ids(doc), [
    "NAV-01 | The main menu is visible",
    "NAV-02 | The About item",
    "R3 | The old style in a heading",
    "SRCH-01 | A query finds a page",
  ]);
  assert.deepEqual(LensSpec.parse(doc).outOfScope, ["NAV-09. Payments"]);
  // a heading with no ID is still a section: the requirements under it count
  assert.deepEqual(ids("## Requirements\n- NAV-01: The menu opens\n### Notes\n- just a note\n"), ["NAV-01 | The menu opens"]);
});

/* 0.1.142: a key with a part in the middle, of letters first. The owner's DD-011 wrote its test cases as
   "### E2E-auth-01. Вход по паролю и выход", and the spec read 62 lines with no ID. */
test("a key with a middle part: in the spec, and named by a test as written or as a name writes it", () => {
  assert.deepEqual(
    ids(
      [
        "## Сценарии",
        "### E2E-auth-01. Вход по паролю и выход",
        "1. открыть /login",
        "### E2E-auth-02. Неверный пароль",
        "- PROJ-API-12: An API key",
        "| E2E-auth-01 | Вход | да |",
      ].join("\n"),
    ),
    ["E2E-auth-01 | Вход по паролю и выход", "E2E-auth-02 | Неверный пароль", "PROJ-API-12 | An API key"],
  );
  // not a key: a middle part of digits first, a lowercase first part, no number at the end, no mark after it
  for (const text of ["## Notes\n- ISO-8601-1: dates\n", "## Notes\n- Content-Type-2: x\n", "## Notes\n- E2E-auth: login\n", "## Notes\n- E2E-auth-01 login\n"])
    assert.deepEqual(
      LensSpec.parse(text).requirements.filter((r) => !r.auto),
      [],
      text,
    );
  const spec = "### E2E-auth-01. Вход\n### E2E-auth-03. Код приложения\n### PROJ-API-12. Ключ\n";
  const ts = [
    "test('E2E-auth-01: вход и выход', async () => {});",
    "// e2e_auth_03",
    "test('код приложения', async () => {});",
    "test('[proj api 12] ключ', async () => {});",
    "test('E2E-auth-010 и XE2E-auth-01 — не они', async () => {});",
  ].join("\n");
  assert.deepEqual(covered(spec, "e2e/auth.spec.ts", ts, "typescript"), {
    "E2E-auth-01": ["E2E-auth-01: вход и выход"],
    "E2E-auth-03": ["код приложения"],
    "PROJ-API-12": ["[proj api 12] ключ"],
  });
  assert.deepEqual(covered(spec, "tests/test_auth.py", "def test_e2eauth03_code():\n    assert 1\n", "python")["E2E-auth-03"], ["test_e2eauth03_code"]);
});

/* 0.1.142: under a heading that is a requirement, the list items are its steps. Until then, under "Requirements" or
   "Сценарии", each step was a requirement R1, R2… that no test could name. */
test("a requirement's heading: the list under it is its steps, up to the next heading", () => {
  const doc = [
    "## Сценарии",
    "### E2E-auth-01. Вход по паролю и выход",
    "Шаги:",
    "- открыть /login",
    "- ввести пароль",
    "Ожидаемый результат:",
    "- дашборд",
    "- NAV-07: a line with its own ID is still a requirement",
    "### Notes",
    "- a note",
    "## Requirements",
    "- the cart shows the total",
    "### NAV-02. The footer",
    "- has links",
    "Out of scope:",
    "- payments",
  ].join("\n");
  assert.deepEqual(ids(doc), [
    "E2E-auth-01 | Вход по паролю и выход",
    "NAV-07 | a line with its own ID is still a requirement",
    "R1 | the cart shows the total",
    "NAV-02 | The footer",
  ]);
  assert.deepEqual(LensSpec.parse(doc).outOfScope, ["payments"]);
  // an out-of-scope heading's items stay out of scope
  assert.deepEqual(LensSpec.parse("## Out of scope\n### NAV-09. Payments\n- by card\n").outOfScope, ["NAV-09. Payments", "by card"]);
  // a part of a scenario headed like requirements is still its steps
  assert.deepEqual(ids("## Requirements\n### NAV-03. Search\nAcceptance criteria:\n- results show\n"), ["NAV-03 | Search"]);
  // open questions under a scenario
  assert.deepEqual(LensSpec.parse("## Requirements\n### NAV-01. Menu\nOpen questions:\n- which items?\n").openQuestions, ["which items?"]);
});

/* 0.8.13: one capital before a middle part in capitals and digits, as a model's transition is named (the owner's agent
   pipeline: T-CART-012). A lone letter with a number, or a middle part of letters in lower case, stays text. */
test("a key of one capital and a middle part: in the spec; T-34, A-1, F-16, X-ray-1 stay text", () => {
  assert.deepEqual(ids("### T-CART-012. Добавить товар\n- S-ORDER-3 — оплата\n"), ["T-CART-012 | Добавить товар", "S-ORDER-3 | оплата"]);
  assert.deepEqual(ids("## Requirements\nT-CART-012 Добавить товар\n"), ["T-CART-012 | Добавить товар"]);
  for (const line of ["T-34. Танк", "A-1: пункт", "F-16: самолет", "X-ray-1. снимок", "B-tree-2. индекс", "UTF-8 encoding is used"])
    assert.deepEqual(
      LensSpec.parse("## Notes\n- " + line + "\n").requirements.filter((r) => !r.auto),
      [],
      line,
    );
});

test("T-CART-012 is named by its test in Python, TS and camelCase Java; CART-012 is not named by T-CART-012", () => {
  const spec = "### T-CART-012. Добавить товар\n";
  assert.deepEqual(covered(spec, "tests/test_cart.py", "def test_t_cart_012_add():\n    assert 1\n", "python")["T-CART-012"], ["test_t_cart_012_add"]);
  assert.deepEqual(covered(spec, "e2e/cart.spec.ts", "test('[T-CART-012] добавить товар', async () => {});\n", "typescript")["T-CART-012"], [
    "[T-CART-012] добавить товар",
  ]);
  const java = "class CartTest {\n  @Test\n  void testTCart012Add() {\n    assertEquals(1, 1);\n  }\n}\n";
  assert.deepEqual(covered(spec, "src/test/java/CartTest.java", java, "java")["T-CART-012"], ["testTCart012Add"]);
  assert.deepEqual(covered(spec, "tests/test_cart.py", "def start_cart_012():\n    assert 1\n", "python")["T-CART-012"] || [], []);
  assert.deepEqual(uncovered(spec, "tests/test_cart.py", "def test_other():\n    assert 1\n", "python"), [
    "Requirement T-CART-012 has no test: “Добавить товар”",
  ]);
  // a requirement and a transition of the same number: each has its own test
  const both = "### CART-012. Корзина\n### T-CART-012. Добавить товар\n";
  const ts = "test('[T-CART-012] добавить товар', async () => {});\n";
  assert.deepEqual(covered(both, "e2e/cart.spec.ts", ts, "typescript"), { "CART-012": [], "T-CART-012": ["[T-CART-012] добавить товар"] });
  // a key with no letter before it in camelCase: testNav01Opens names NAV-01
  const nav = "class NavTest {\n  @Test\n  void testNav01Opens() {\n    assertEquals(1, 1);\n  }\n}\n";
  assert.deepEqual(covered("### NAV-01. The menu\n", "src/test/java/NavTest.java", nav, "java")["NAV-01"], ["testNav01Opens"]);
});
