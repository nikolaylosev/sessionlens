"use strict";
/* conditional_logic (regex side; ESLint's jest/no-conditional-in-test and the tree-sitter rules replace it where they
   run, see supersedes.test.js): an if, for, while, switch or try on a line of its own inside a test, low, kind branch,
   one finding per test naming the first such line. What must not count: a ternary, a comprehension, a with block, a
   hook or a helper outside a test, the word in a comment or a string.

   Since 0.1.121 (gaps found while writing this file): C#'s foreach, and a loop written as a call, rows.forEach(…) or
   list.ForEach(…). Not read, by design: a branch with no indentation, since in Python a test's block runs on past its
   end into the module's own code (`if __name__ == "__main__":`); until 0.1.121 such a line after a blank one counted.

   Since 0.8.8 (reviewers' verdicts of 13 and 14.12) only what gives the test a second path: not a loop with no check in
   it, not try … finally, not a comprehension over several lines, not the code after the test's own end, nor a draft in a
   temporary folder. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("./helpers");

const { Lens } = load();

const found = (profile, file, content) =>
  Lens.runChecks([{ seq: 1, kind: "write", file, new_content: content }], Lens.profile(profile))
    .filter((f) => f.check === "conditional_logic")
    .map((f) => `${f.severity} ${f.kind}: ${f.message}`);
const TS = "e2e/cart.spec.ts",
  PY = "tests/test_cart.py";
const ts = (body, name = "total") => `test("${name}", async ({ page }) => {\n${body}\n});\n`;
const branch = (file, name, line) =>
  `low branch: ${file}: ${name} — branching/loop inside the test “${line}”: more than one path under test (Conditional Test Logic)`;

test("if, for, while, switch and try inside a TypeScript test", () => {
  for (const line of [
    "if (await banner.isVisible()) await banner.click();",
    "for (const row of rows) await expect(row).toBeVisible();",
    "while (await more.isVisible()) await more.click();",
    "switch (kind) { case 1: break; }",
    "try { await pay(); } catch {}",
  ])
    assert.deepEqual(found("qa-ts", TS, ts("  " + line)), [branch(TS, "total", Lens.clip(line, 50))], line); // cut at a word, with … (0.1.124)
});

test("one finding per test, naming the first line; each test on its own", () => {
  assert.deepEqual(found("qa-ts", TS, ts("  if (a) {}\n  for (;;) {}")), [branch(TS, "total", "if (a) {}")]);
  assert.deepEqual(found("qa-ts", TS, ts("  if (a) {}") + ts("  if (b) {}", "second")), [branch(TS, "total", "if (a) {}"), branch(TS, "second", "if (b) {}")]);
});

test("Python, Java and Cypress", () => {
  assert.deepEqual(found("qa-python", PY, "def test_total():\n    if banner.is_visible():\n        banner.click()\n"), [
    branch(PY, "test_total", "if banner.is_visible():"),
  ]);
  assert.deepEqual(found("qa-python", PY, "def test_total():\n    for row in rows:\n        assert row\n"), [branch(PY, "test_total", "for row in rows:")]);
  assert.deepEqual(found("qa-java", "src/test/java/CartTest.java", "@Test\nvoid total() {\n  if (x) { click(); }\n}\n"), [
    branch("src/test/java/CartTest.java", "total", "if (x) { click(); }"),
  ]);
  assert.deepEqual(
    found(
      "qa-cypress",
      "cypress/e2e/cart.cy.ts",
      'it("total", () => {\n  cy.get("x").then(($el) => {\n    if ($el.length) cy.wrap($el).click();\n  });\n});\n',
    ),
    [branch("cypress/e2e/cart.cy.ts", "total", "if ($el.length) cy.wrap($el).click();")],
  );
});

test("not a branch: a ternary, a comprehension, a with block", () => {
  assert.deepEqual(found("qa-ts", TS, ts("  const v = ok ? 1 : 2;")), []);
  assert.deepEqual(found("qa-python", PY, "def test_total():\n    rows = [r for r in rows if r]\n"), []);
  assert.deepEqual(found("qa-python", PY, "def test_total():\n    with open(path) as fh:\n        assert fh.read()\n"), []);
});

test("not inside a test: a hook, a helper", () => {
  assert.deepEqual(found("qa-ts", TS, "test.beforeEach(async ({ page }) => {\n  if (x) await y();\n});\n"), []);
  assert.deepEqual(found("qa-ts", TS, "const helper = () => {\n  if (x) return 1;\n};\n"), []);
});

test("not the word in a comment or a string", () => {
  assert.deepEqual(found("qa-ts", TS, ts("  // if the banner shows, close it")), []);
  assert.deepEqual(found("qa-ts", TS, ts('  await expect(page.getByText("if you need help")).toBeVisible();')), []);
});

test("C#'s foreach and a loop written as a call (0.1.121)", () => {
  const CS = "tests/CartTests.cs";
  assert.deepEqual(found("qa-c#", CS, "[Test]\npublic void Total() {\n  foreach (var r in rows) { Assert.IsTrue(r.Visible); }\n}\n"), [
    branch(CS, "Total", "foreach (var r in rows) { Assert.IsTrue(r.Visible…"), // cut at a word, with … (0.1.124)
  ]);
  assert.deepEqual(found("qa-ts", TS, ts("  rows.forEach((r) => expect(r).toBeVisible());")), [
    branch(TS, "total", "rows.forEach((r) => expect(r).toBeVisible());"),
  ]);
  assert.deepEqual(found("qa-c#", CS, "[Test]\npublic void Total() {\n  rows.ForEach(r => Assert.IsTrue(r.Visible));\n}\n"), [
    branch(CS, "Total", "rows.ForEach(r => Assert.IsTrue(r.Visible));"),
  ]);
  // not a loop: a word that only starts with the keyword, a method named like forEach
  assert.deepEqual(found("qa-c#", CS, "[Test]\npublic void Total() {\n  forecast.Refresh();\n  Assert.IsTrue(ok);\n}\n"), []);
  assert.deepEqual(found("qa-ts", TS, ts("  await cart.forEachItem();")), []);
});

test("a Python test's module code after it is not part of the test", () => {
  assert.deepEqual(found("qa-python", PY, 'def test_total():\n    assert total == PRICE\n\nif __name__ == "__main__":\n    main()\n'), []);
});

const py = (...lines) => found("qa-python", PY, "class Cart(Case):\n" + lines.map((l) => (l ? "    " + l : l) + "\n").join(""));

test("a loop that prepares the data is no branch; with a check or a way out in it, it is (0.8.8)", () => {
  // the owner's: the environment cleaned before the call
  assert.deepEqual(py("def test_default(self):", "    for k in (A, B):", "        os.environ.pop(k, None)", "    self.assertEqual(config(), 1)"), []);
  assert.deepEqual(found("qa-ts", TS, ts("  for (let i = 0; i < 5; i++) {\n    await add(i);\n  }\n  await expect(list).toHaveCount(5);")), []);
  assert.deepEqual(found("qa-ts", TS, ts("  for (const n of names)\n    await add(n);\n  await expect(list).toHaveCount(5);")), []);
  assert.deepEqual(found("qa-ts", TS, ts("  names.forEach((n) => add(n));\n  expect(list).toHaveLength(5);")), []);
  const TOTAL = (line) => [branch(TS, "total", line)];
  assert.deepEqual(
    found("qa-ts", TS, ts("  for (const n of names) {\n    const row = list.get(n);\n    await expect(row).toBeVisible();\n  }")),
    TOTAL("for (const n of names) {"),
  );
  assert.deepEqual(found("qa-ts", TS, ts("  for (const n of names)\n    await expect(list.get(n)).toBeVisible();")), TOTAL("for (const n of names)"));
  assert.deepEqual(found("qa-ts", TS, ts("  for await (const n of names) {\n    await cart.expectRow(n);\n  }")), TOTAL("for await (const n of names) {"));
  assert.deepEqual(found("qa-ts", TS, ts("  names.forEach((n) => {\n    checkRow(n);\n  });")), TOTAL("names.forEach((n) => {"));
  assert.deepEqual(found("qa-ts", TS, ts("  for (const n of names) {\n    if (!n) return;\n    await add(n);\n  }")), TOTAL("for (const n of names) {"));
  assert.deepEqual(found("qa-ts", TS, ts("  for await (const n of names)\n    await cart.expectRow(n);")), TOTAL("for await (const n of names)"));
  // the check stands after the loop, not in it, though a bracket in a string is open
  assert.deepEqual(found("qa-ts", TS, ts("  for (const n of names) {\n    await add('{' + n);\n  }\n  await expect(list).toHaveCount(5);")), []);
  // a loop that only prepares, then one that checks: the second is named
  assert.deepEqual(py("def test_rows(self):", "    for r in ROWS:", "        add(r)", "    for row in ROWS:", "        self.assertIn(row, rows())"), [
    branch(PY, "test_rows", "for row in ROWS:"),
  ]);
  // Go's for has no parentheses; its checks are t.Errorf
  const GO = "func TestTotal(t *testing.T) {\n\tfor _, tt := range cases(1).all {\n\t\tBODY\n\t}\n}\n";
  assert.deepEqual(found("qa-api", "api/total_test.go", GO.replace("BODY", "add(tt)")), []);
  assert.equal(found("qa-api", "api/total_test.go", GO.replace("BODY", "assert.Equal(t, 1, tt)")).length, 1);
});

test("try … finally is a clean-up; with a catch or an except, a branch (0.8.8)", () => {
  assert.deepEqual(found("qa-ts", TS, ts("  try {\n    await expect(page).toHaveURL('/');\n  } finally {\n    await ctx.close();\n  }")), []);
  assert.deepEqual(found("qa-ts", TS, ts("  try {\n    await pay();\n  } catch (e) {\n    log(e);\n  } finally {\n    await ctx.close();\n  }")), [
    branch(TS, "total", "try {"),
  ]);
  assert.deepEqual(py("def test_pay(self):", "    try:", "        self.assertTrue(pay())", "    finally:", "        close()"), []);
  assert.deepEqual(py("def test_pay(self):", "    try:", "        pay()", "    except Error:", "        pass"), [branch(PY, "test_pay", "try:")]);
  // what is inside it still counts
  assert.deepEqual(found("qa-ts", TS, ts("  try {\n    if (await banner.isVisible()) await banner.click();\n  } finally {\n    await ctx.close();\n  }")), [
    branch(TS, "total", Lens.clip("if (await banner.isVisible()) await banner.click();", 50)),
  ]);
});

test("an if, a while or a switch counts whatever is in it (0.8.8)", () => {
  for (const line of ["if (ready) await add(1);", "while (n--) await add(n);", "switch (kind) { case 1: await add(1); }"])
    assert.equal(found("qa-ts", TS, ts("  " + line)).length, 1, line);
});

test("a Python comprehension over several lines is no loop (0.8.8)", () => {
  assert.deepEqual(
    py("def test_rows(self):", "    self.assertEqual(got, {", "        k: r['id']", "        for k, r in rows.items()", "        if check(r)})"),
    [],
  );
});

test("a helper after the test is not in it (0.8.8)", () => {
  const helper = ["def _rows(self):", "    for r in ROWS:", "        self.assertTrue(r)", "    if not ROWS:", "        return []"];
  assert.deepEqual(py("def test_rows(self):", "    self.assertTrue(self._rows())", "", ...helper), []);
  assert.deepEqual(py("def test_rows(self):", "    run([", "    'a',", "    ])", "    if x:", "        add(1)", "", ...helper), [
    branch(PY, "test_rows", "if x:"),
  ]);
  // a head over several lines ends at the test's own indentation
  assert.deepEqual(py("def test_rows(", "    self,", "    page,", "):", "    if x:", "        add(1)", "", ...helper), [branch(PY, "test_rows", "if x:")]);
  assert.deepEqual(found("qa-ts", TS, ts("  await expect(page).toHaveURL('/');") + "const helper = () => {\n  if (x) return 1;\n};\n"), []);
  assert.deepEqual(
    found("qa-ts", TS, ts("  await expect(page).toHaveURL('/');") + "for (const p of PAGES) {\n  for (const l of LANGS) {\n    expect(p).toBe(l);\n  }\n}\n"),
    [],
  );
  const JAVA = "src/test/java/CartTest.java";
  const java = (body) =>
    `class CartTest {\n  @ParameterizedTest(name = "{0}")\n  @CsvSource({"a", "b"})\n  void total(String k) {\n    ${body}\n  }\n  void fill() {\n    if (x) { add(1); }\n  }\n}\n`;
  assert.deepEqual(found("qa-java", JAVA, java("assertEquals(1, n);")), []);
  assert.deepEqual(found("qa-java", JAVA, java("if (k) { add(2); }")), [branch(JAVA, "total", "if (k) { add(2); }")]);
});

test("a draft in a temporary folder is no part of the work; a project that stands there is (0.8.8)", () => {
  const DRAFT = "/private/tmp/agent/draft.spec.ts";
  const code = ts("  if (x) await add(1);");
  const of = (...files) =>
    Lens.runChecks(
      files.map((file, i) => ({ seq: i + 1, kind: "write", file, new_content: code })),
      Lens.profile("qa-ts"),
    )
      .filter((f) => f.check === "conditional_logic")
      .map((f) => f.seq);
  assert.deepEqual(of(DRAFT, TS), [2]);
  assert.deepEqual(of("/tmp/a.spec.ts", "/var/folders/x/b.spec.ts", TS), [3]);
  assert.deepEqual(of(DRAFT), [1], "all the code is there: the project is");
  assert.deepEqual(of("app/tmp/a.spec.ts", TS), [1, 2], "a folder of the project");
});

test("the profiles that run it", () => {
  const profiles = ["qa-ts", "qa-cypress", "qa-detox", "qa-python", "qa-java", "qa-c#", "qa-api", "qa-mobile", "qa-robot", "qa-generic"];
  assert.deepEqual(
    profiles.filter((p) => Lens.profile(p).checks.includes("conditional_logic")),
    ["qa-ts", "qa-cypress", "qa-detox", "qa-python", "qa-java", "qa-c#", "qa-api", "qa-mobile"],
  );
});
