"use strict";
/* weak_assert (the regex side): an assertion that only checks that something exists or is truthy, per the profile's
   weak_assert_patterns. High, one finding per weak line; the same line in a later version of the file is not reported
   again. What must not count: an assertion on a value, a commented-out line, a Python predicate such as
   `assert cart.is_empty()` (both reported until 0.1.119). In qa-cypress `.should('exist')` counts in a file with no
   "expect" or "assert" (missed until 0.1.119). C# and Go use their own patterns, and a file with none of the words
   assert, expect or .should( is scanned too (Go's require, REST Assured, Karate; skipped until 0.1.123). The engine rules mapped to
   weak_assert are in lint-mapped-checks.test.js. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load, M } = require("./helpers");

const { Lens } = load();

const found = (profile, versions) =>
  Lens.runChecks(
    versions.map(([file, content], i) => ({ seq: i + 1, kind: "write", file, new_content: content })),
    Lens.profile(profile),
  )
    .filter((f) => f.check === "weak_assert")
    .map((f) => `${f.severity}: ${f.message}`);
const weak = (file, line) => `high: ${file}: weak assertion “${line}” — checks “didn't crash”, not a value`;

const F = "e2e/cart.spec.ts";
const ts = (body) => `test('total', async () => {\n${body}\n});\n`;

test("TypeScript: toBeDefined, toBeTruthy and expect(true).toBe(true), one finding per line", () => {
  assert.deepEqual(found("qa-ts", [[F, ts("  expect(total).toBeDefined();")]]), [weak(F, "expect(total).toBeDefined()")]);
  assert.deepEqual(found("qa-ts", [[F, ts("  expect(ok).toBeTruthy();\n  expect(true).toBe(true);")]]), [
    weak(F, "expect(ok).toBeTruthy()"),
    weak(F, "expect(true).toBe(true)"),
  ]);
});

test("Python and Java", () => {
  const P = "tests/test_cart.py";
  assert.deepEqual(found("qa-python", [[P, "def test_cart():\n    assert True\n    assert result\n    assert user is not None\n"]]), [
    weak(P, "assert True"),
    weak(P, "assert result"),
    weak(P, "assert user is not None"),
  ]);
  const J = "src/test/java/CartTest.java";
  assert.deepEqual(found("qa-java", [[J, "class CartTest {\n  @Test\n  void total() {\n    assertNotNull(cart);\n    assertTrue(true);\n  }\n}\n"]]), [
    weak(J, "assertNotNull(cart);"),
    weak(J, "assertTrue(true)"),
  ]);
});

test("C# and Go", () => {
  const CS = "Tests/CartTests.cs";
  assert.deepEqual(
    found("qa-c#", [[CS, "[Fact]\npublic void Total() {\n    Assert.NotNull(cart);\n    Assert.True(true);\n    cart.Should().NotBeNull();\n}\n"]]),
    [weak(CS, "Assert.NotNull(cart);"), weak(CS, "Assert.True(true)"), weak(CS, ".Should().NotBeNull();")],
  );
  assert.deepEqual(found("qa-c#", [[CS, "[Fact]\npublic void Total() {\n    Assert.Equal(3, cart.Total());\n}\n"]]), []);
  const GO = "cart_test.go";
  assert.deepEqual(found("qa-go", [[GO, "func TestCart(t *testing.T) {\n\tassert.NotNil(t, cart)\n\trequire.NotNil(t, cart)\n}\n"]]), [
    weak(GO, "assert.NotNil(t, cart)"),
    weak(GO, "require.NotNil(t, cart)"),
  ]);
  assert.deepEqual(found("qa-go", [[GO, "func TestCart(t *testing.T) {\n\tassert.Equal(t, 3, cart.Total())\n}\n"]]), []);
});

test("a file without the words assert, expect or .should( is still scanned (0.1.123)", () => {
  // until 0.1.123 a file had to contain one of them before any pattern ran
  const GO = "cart_test.go";
  assert.deepEqual(found("qa-go", [[GO, "func TestCart(t *testing.T) {\n\trequire.NotNil(t, cart)\n}\n"]]), [weak(GO, "require.NotNil(t, cart)")]);
  const RA = "src/test/java/CartApiTest.java";
  assert.deepEqual(found("qa-api", [[RA, '@Test\nvoid total() {\n  given().get("/cart").then().statusCode(lessThan(500));\n}\n']]), [
    weak(RA, ".statusCode(lessThan("),
  ]);
  const KA = "features/cart.feature";
  assert.deepEqual(found("qa-api", [[KA, "Feature: cart\nScenario: total\n  Given url base\n  When method get\n  Then match response == '#notnull'\n"]]), [
    weak(KA, "match response == '#notnull'"),
  ]);
});

test("the same weak line in a later version of the file is reported once", () => {
  assert.deepEqual(
    found("qa-ts", [
      [F, ts("  expect(total).toBeDefined();")],
      [F, ts("  expect(total).toBeDefined();\n  expect(count).toBe(2);")],
    ]),
    [weak(F, "expect(total).toBeDefined()")],
  );
});

test("not reported: assertions on a value", () => {
  assert.deepEqual(found("qa-ts", [[F, ts("  expect(total).toBe(3);\n  await expect(page.getByText('Paid')).toBeVisible();")]]), []);
  assert.deepEqual(found("qa-python", [["tests/test_cart.py", "def test_cart():\n    assert result == 3\n    assert user.name == 'Ada'\n"]]), []);
  assert.deepEqual(
    found("qa-java", [["src/test/java/CartTest.java", "class CartTest {\n  @Test\n  void total() {\n    assertEquals(3, cart.total());\n  }\n}\n"]]),
    [],
  );
});

test("not reported: a commented-out weak assertion; the code line next to it still is", () => {
  assert.deepEqual(found("qa-ts", [[F, ts("  // expect(ok).toBeTruthy();\n  expect(total).toBe(3);")]]), []);
  assert.deepEqual(found("qa-ts", [[F, "/**\n * expect(ok).toBeTruthy();\n */\n" + ts("  expect(total).toBe(3);")]]), []);
  assert.deepEqual(found("qa-python", [["tests/test_cart.py", "def test_cart():\n    # assert True\n    assert total == 3\n"]]), []);
  assert.deepEqual(found("qa-ts", [[F, ts("  // the old check\n  expect(ok).toBeTruthy();")]]), [weak(F, "expect(ok).toBeTruthy()")]);
});

test("qa-cypress: .should('exist') counts also in a file with no expect or assert", () => {
  const C = "cypress/e2e/cart.cy.ts";
  assert.deepEqual(found("qa-cypress", [[C, "it('cart', () => {\n  cy.get('[data-test=total]').should('exist');\n});\n"]]), [weak(C, ".should('exist')")]);
  assert.deepEqual(found("qa-cypress", [[C, "it('cart', () => {\n  cy.get('[data-test=total]').should('have.text', '3');\n});\n"]]), []);
});

test("Python: a predicate (is_*, has_*, can_*, exists(), isdigit()) is a check of a value; a bare name or call is not", () => {
  const P = "tests/test_cart.py";
  assert.deepEqual(
    found("qa-python", [
      [
        P,
        "def test_cart():\n    assert cart.is_empty()\n    assert user.is_active\n    assert order.has_items()\n    assert path.exists()\n    assert code.isdigit()\n",
      ],
    ]),
    [],
  );
  assert.deepEqual(found("qa-python", [[P, "def test_cart():\n    assert resp.json()\n    assert data['id']\n    assert issues\n"]]), [
    weak(P, "assert resp.json()"),
    weak(P, "assert data['id']"),
    weak(P, "assert issues"),
  ]);
});

test("calls inside expect( (0.1.130): a page's state read once is medium, any other truthiness high; ESLint's own finding replaces the first", async () => {
  const { loadEngines } = require("../perf/snapshot-lint");
  const LensLint = require(M("lint.js"));
  const F = "e2e/cart.spec.ts";
  const code = [
    "import { test, expect } from '@playwright/test';",
    "test('cart', async ({ page }) => {",
    "  await page.goto('/cart');",
    "  expect(await page.getByRole('button', { name: 'Pay' }).isVisible()).toBeTruthy();",
    "  expect(isValid(cart(page))).toBeTruthy();",
    "});",
    "",
  ].join("\n");
  const cfg = Lens.profile("qa-ts");
  const events = [{ seq: 1, kind: "write", file: F, new_content: code }];
  const regex = Lens.runChecks(events, cfg).filter((f) => f.check === "weak_assert");
  assert.deepEqual(regex.map((f) => [f.severity, f.kind || "", f.message]).sort(), [
    ["high", "", `${F}: weak assertion “expect(isValid(cart(page))).toBeTruthy()” — checks “didn't crash”, not a value`],
    [
      "medium",
      "awaited",
      `${F}: “expect(await page.getByRole('button', { name: 'Pay' }).isVisible()).toBeTruthy()” reads the page once — it never waits or retries; use a web-first assertion, await expect(locator).toBeVisible()`,
    ],
  ]);
  // ESLint ran: its prefer-web-first-assertions is the one finding on that line; the regex keeps the other
  await loadEngines();
  const lr = LensLint.run({ events }, cfg, {});
  const merged = LensLint.merge(Lens.runChecks(events, cfg), lr.findings, cfg.language).filter((f) => f.check === "weak_assert");
  assert.deepEqual(merged.map((f) => [f.source || "formal", f.rule || f.kind || ""]).sort(), [
    ["formal", ""],
    ["lint", "playwright/prefer-web-first-assertions"],
  ]);
  // the page's title read once is one too: await expect(page).toHaveTitle(…) waits
  assert.deepEqual(
    Lens.runChecks([{ seq: 1, kind: "write", file: F, new_content: "test('t', async ({ page }) => {\n  expect(await page.title()).toBeTruthy();\n});\n" }], cfg)
      .filter((f) => f.check === "weak_assert")
      .map((f) => [f.severity, f.kind]),
    [["medium", "awaited"]],
  );
  // qa-api: an awaited result of an API call is no page read, a weak assertion like any other
  assert.deepEqual(
    Lens.runChecks(
      [{ seq: 1, kind: "write", file: "tests/users.test.ts", new_content: "it('user', async () => {\n  expect(await getUser(1)).toBeDefined();\n});\n" }],
      Lens.profile("qa-api"),
    )
      .filter((f) => f.check === "weak_assert")
      .map((f) => f.severity),
    ["high"],
  );
});

/* 0.8.13 (local/0.8.11 plan, item 6): a weak assertion followed by exact ones in the same test is medium. A guard before
   an exact check of the same value is medium too, not left out: the owner marked expect(location).toBeTruthy() before
   its path's check false, and confirmed expect(row).toBeDefined() before its field's check. Alone, before only weak
   ones, after the exact ones, or in a helper outside the tests: high, as before. */
test("a weak assertion with exact ones below it in the same test is medium; otherwise high", () => {
  const one = (body) => found("qa-ts", [[F, ts(body)]]);
  const med = (line) => weak(F, line).replace(/^high/, "medium");
  assert.deepEqual(
    one("  expect(location, `/${path}: a Location header`).toBeTruthy();\n  expect(new URL(location!, 'https://x').pathname).toBe('/home');"),
    [med("expect(location, `/${path}: a Location header`).toBeTruthy()")],
    "a guard before the exact check",
  );
  assert.deepEqual(one("  expect(sha).toBeDefined();\n  expect(log).toContain('fix: total');\n  expect(branch).toBe('main');"), [
    med("expect(sha).toBeDefined()"),
  ]);
  assert.deepEqual(one("  expect(sha).toBeDefined();"), [weak(F, "expect(sha).toBeDefined()")], "alone");
  assert.deepEqual(one("  expect(log).toBe('x');\n  expect(sha).toBeDefined();"), [weak(F, "expect(sha).toBeDefined()")], "exact only above it");
  assert.deepEqual(
    one("  expect(sha).toBeDefined();\n  expect(other).toBeTruthy();"),
    [weak(F, "expect(sha).toBeDefined()"), weak(F, "expect(other).toBeTruthy()")],
    "only weak ones below",
  );
  assert.deepEqual(one("  expect(sha).toBeDefined();\n  // expect(sha).toBe('a1');"), [weak(F, "expect(sha).toBeDefined()")], "a comment is no check");
  // the exact check of another test does not count
  assert.deepEqual(found("qa-ts", [[F, ts("  expect(sha).toBeDefined();") + "test('b', async () => {\n  expect(sha).toBe('a1');\n});\n"]]), [
    weak(F, "expect(sha).toBeDefined()"),
  ]);
  // a helper outside the tests: no test, no exact checks below it in one
  assert.deepEqual(found("qa-ts", [[F, "async function open(page) {\n  expect(page).toBeDefined();\n}\n" + ts("  expect(total).toBe(3);")]]), [
    weak(F, "expect(page).toBeDefined()"),
  ]);
});
