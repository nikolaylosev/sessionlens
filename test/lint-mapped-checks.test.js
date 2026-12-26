"use strict";
/* Engine-mapped checks with no regex fallback: positional_locator, no_app_reset, unannotated_test_method,
   swallowed_exception, assert_args_reversed, lint_valid_title, raw_locator, no_assertion_after_action,
   cypress_async_test, empty_test_case; and the engine rules mapped to weak_assert (its regex side is in
   weak-assert.test.js). Real engines, same as supersedes.test.js. Severity and message are pinned too: the verdict key
   includes the start of the message.

   Robot's assertions: see the test of that name (0.1.121; until then only a keyword that started with Should or Must
   counted). eslint-plugin-cypress's no-async-before (vendored, not changed here) reports only a hook with a title,
   `before("load", async () => …)`; the regex cypress_async_test finds the untitled one and after / afterEach (0.1.121,
   the cypress_async_test cases below). */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load, M } = require("./helpers");
const { loadEngines } = require("../perf/snapshot-lint");

const { Lens } = load();
const LensLint = require(M("lint.js"));

async function lintFound(profile, file, content, check) {
  await loadEngines();
  const cfg = Lens.profile(profile);
  const lr = LensLint.run({ events: [{ seq: 1, kind: "write", file, new_content: content }] }, cfg, {});
  assert.equal(lr.ran, true, `${profile}: the engine did not parse ${file}: ${lr.note}`);
  return lr.findings.filter((f) => f.check === check).map((f) => `${f.check}/${f.source} ${f.severity}: ${f.message}`);
}

test("positional_locator: Playwright .nth and Detox atIndex", async () => {
  assert.deepEqual(
    await lintFound(
      "qa-ts",
      "e2e/cart.spec.ts",
      "import { test, expect } from '@playwright/test';\ntest('cart', async ({ page }) => {\n  await page.locator('div > span').nth(2).click();\n  await expect(page.getByText('Total')).toBeVisible();\n});\n",
      "positional_locator",
    ),
    ["positional_locator/lint low: e2e/cart.spec.ts:3 — Unexpected use of nth() [playwright/no-nth-methods]"],
  );
  assert.deepEqual(
    await lintFound(
      "qa-detox",
      "e2e/cart.test.js",
      "describe('cart', () => {\n  beforeEach(async () => { await device.reloadReactNative(); });\n  it('opens', async () => {\n    await element(by.text('x')).atIndex(1).tap();\n    await expect(element(by.id('total'))).toBeVisible();\n  });\n});\n",
      "positional_locator",
    ),
    [
      "positional_locator/lint low: e2e/cart.test.js:4 — atIndex(n) used to disambiguate a matcher — prefer a stable by.id(...) matcher instead of a positional pick [detox/no-index-matcher]",
    ],
  );
  assert.deepEqual(
    await lintFound(
      "qa-ts",
      "e2e/cart.spec.ts",
      "import { test, expect } from '@playwright/test';\ntest('cart', async ({ page }) => {\n  await page.getByRole('button', { name: 'Pay' }).click();\n  await expect(page.getByText('Total')).toBeVisible();\n});\n",
      "positional_locator",
    ),
    [],
  );
});

test("no_app_reset: a Detox describe with tests and no reload", async () => {
  assert.deepEqual(
    await lintFound(
      "qa-detox",
      "e2e/app.test.js",
      "describe('app', () => {\n  it('opens', async () => {\n    await element(by.id('go')).tap();\n    await expect(element(by.id('home'))).toBeVisible();\n  });\n});\n",
      "no_app_reset",
    ),
    [
      "no_app_reset/lint medium: e2e/app.test.js:1 — describe block has tests but no beforeEach(device.reloadReactNative()) / launchApp({newInstance:true}) — app state can leak between tests [detox/require-reload-before-each]",
    ],
  );
  assert.deepEqual(
    await lintFound(
      "qa-detox",
      "e2e/app.test.js",
      "describe('app', () => {\n  beforeEach(async () => { await device.reloadReactNative(); });\n  it('opens', async () => {\n    await element(by.id('go')).tap();\n    await expect(element(by.id('home'))).toBeVisible();\n  });\n});\n",
      "no_app_reset",
    ),
    [],
  );
});

test("unannotated_test_method: Java and C# methods that look like tests", async () => {
  assert.deepEqual(
    await lintFound("qa-java", "src/test/java/CartTest.java", "class CartTest {\n  void testRemove() { cart.remove(1); }\n}\n", "unannotated_test_method"),
    [
      "unannotated_test_method/lint high: src/test/java/CartTest.java:2 — testRemove() looks like a test (class CartTest) but has no @Test/lifecycle annotation — the runner will never execute it [java/unannotated-test-method]",
    ],
  );
  assert.deepEqual(
    await lintFound(
      "qa-java",
      "src/test/java/CartTest.java",
      "class CartTest {\n  @Test\n  void testRemove() { assertEquals(0, cart.size()); }\n}\n",
      "unannotated_test_method",
    ),
    [],
  );
  assert.deepEqual(
    await lintFound("qa-c#", "tests/CartTests.cs", "public class CartTests {\n  public void TestRemove() { cart.Remove(1); }\n}\n", "unannotated_test_method"),
    [
      "unannotated_test_method/lint high: tests/CartTests.cs:2 — TestRemove() looks like a test (class CartTests) but has no [Test]/[Fact]/lifecycle attribute — the runner will never execute it [csharp/unannotated-test-method]",
    ],
  );
});

test("swallowed_exception: empty catch / except pass", async () => {
  assert.deepEqual(
    await lintFound(
      "qa-java",
      "src/test/java/CartTest.java",
      "class CartTest {\n  @Test\n  void add() {\n    try { cart.add(1); } catch (Exception e) {}\n    assertEquals(1, cart.size());\n  }\n}\n",
      "swallowed_exception",
    ),
    [
      "swallowed_exception/lint high: src/test/java/CartTest.java:4 — empty catch block — an exception here is silently swallowed and the test passes regardless [java/swallowed-exception]",
    ],
  );
  assert.deepEqual(
    await lintFound(
      "qa-python",
      "tests/test_cart.py",
      "def test_add(cart):\n    try:\n        cart.add(1)\n    except Exception:\n        pass\n    assert cart.size() == 1\n",
      "swallowed_exception",
    ),
    [
      "swallowed_exception/lint high: tests/test_cart.py:4 — except block only does pass/... — an exception here is silently swallowed and the test passes regardless [python/swallowed-exception]",
    ],
  );
  assert.deepEqual(
    await lintFound(
      "qa-java",
      "src/test/java/CartTest.java",
      "class CartTest {\n  @Test\n  void add() {\n    try { cart.add(1); } catch (Exception e) { fail(e.getMessage()); }\n    assertEquals(1, cart.size());\n  }\n}\n",
      "swallowed_exception",
    ),
    [],
  );
});

test("assert_args_reversed: literal in the actual slot", async () => {
  assert.deepEqual(
    await lintFound(
      "qa-java",
      "src/test/java/CartTest.java",
      "class CartTest {\n  @Test\n  void add() {\n    assertEquals(cart.size(), 1);\n  }\n}\n",
      "assert_args_reversed",
    ),
    [
      "assert_args_reversed/lint medium: src/test/java/CartTest.java:4 — assertEquals(cart.size(), 1) — the literal usually goes first (expected), the value under test second (actual); this reads reversed [java/assert-args-reversed]",
    ],
  );
  assert.deepEqual(
    await lintFound(
      "qa-java",
      "src/test/java/CartTest.java",
      "class CartTest {\n  @Test\n  void add() {\n    assertEquals(1, cart.size());\n  }\n}\n",
      "assert_args_reversed",
    ),
    [],
  );
  assert.deepEqual(await lintFound("qa-python", "tests/test_cart.py", "def test_add(self):\n    self.assertEqual(cart.size(), 1)\n", "assert_args_reversed"), [
    "assert_args_reversed/lint medium: tests/test_cart.py:2 — assertEqual(cart.size(), 1) — the literal usually goes first (expected), the value under test second (actual); this reads reversed [python/assert-args-reversed]",
  ]);
});

test("assert_args_reversed: one finding a file, with the number of the others (0.8.8)", async () => {
  const py = (...lines) => "def test_add(self):\n" + lines.map((l) => `    self.assertEqual(${l})\n`).join("");
  const at = (file, n, args, more = "") =>
    `assert_args_reversed/lint medium: ${file}:${n} — assertEqual(${args}) — the literal usually goes first (expected), the value under test second (actual); this reads reversed [python/assert-args-reversed]${more}`;
  const A = "tests/test_cart.py",
    B = "tests/test_menu.py";
  const four = py("cart.size(), 1", "1, cart.size()", "cart.total(), 5", "cart.tax(), 2", "cart.sum(), 7");
  assert.deepEqual(await lintFound("qa-python", A, four, "assert_args_reversed"), [at(A, 2, "cart.size(), 1", " (+3 more of the same in this file)")]);
  // each file has its own
  const lr = LensLint.run(
    {
      events: [
        { seq: 1, kind: "write", file: A, new_content: four },
        { seq: 2, kind: "write", file: B, new_content: py("menu.size(), 1") },
      ],
    },
    Lens.profile("qa-python"),
    {},
  );
  assert.deepEqual(
    lr.findings.filter((f) => f.check === "assert_args_reversed").map((f) => f.message),
    [at(A, 2, "cart.size(), 1", " (+3 more of the same in this file)"), at(B, 2, "menu.size(), 1")].map((x) => x.replace(/^\S+ medium: /, "")),
  );
});

const PW = 'import { test, expect } from "@playwright/test";\n';

test("lint_valid_title: an empty title or a duplicate prefix (Playwright)", async () => {
  assert.deepEqual(
    await lintFound("qa-ts", "e2e/cart.spec.ts", PW + 'test("", async ({ page }) => {\n  await expect(page).toHaveTitle("Shop");\n});\n', "lint_valid_title"),
    ["lint_valid_title/lint low: e2e/cart.spec.ts:2 — test should not have an empty title [playwright/valid-title]"],
  );
  assert.deepEqual(
    await lintFound(
      "qa-ts",
      "e2e/cart.spec.ts",
      PW + 'test("test shows the title", async ({ page }) => {\n  await expect(page).toHaveTitle("Shop");\n});\n',
      "lint_valid_title",
    ),
    ["lint_valid_title/lint low: e2e/cart.spec.ts:2 — should not have duplicate prefix [playwright/valid-title]"],
  );
  assert.deepEqual(
    await lintFound(
      "qa-ts",
      "e2e/cart.spec.ts",
      PW + 'test("shows the title", async ({ page }) => {\n  await expect(page).toHaveTitle("Shop");\n});\n',
      "lint_valid_title",
    ),
    [],
  );
});

test("weak_assert from the engines: a useless .not, an expect with no matcher, an expect outside a test, a screenshot before any assertion", async () => {
  assert.deepEqual(
    await lintFound(
      "qa-ts",
      "e2e/cart.spec.ts",
      PW + 'test("hidden", async ({ page }) => {\n  await expect(page.getByText("x")).not.toBeVisible();\n});\n',
      "weak_assert",
    ),
    ["weak_assert/lint low: e2e/cart.spec.ts:3 — Unexpected usage of not.toBeVisible(). Use toBeHidden() instead [playwright/no-useless-not]"],
  );
  assert.deepEqual(await lintFound("qa-ts", "e2e/cart.spec.ts", PW + 'test("x", async ({ page }) => {\n  expect(page.getByText("x"));\n});\n', "weak_assert"), [
    "weak_assert/lint medium: e2e/cart.spec.ts:3 — Expect must have a corresponding matcher call [playwright/valid-expect]",
  ]);
  assert.deepEqual(
    await lintFound(
      "qa-ts",
      "e2e/cart.spec.ts",
      PW + 'expect(1).toBe(1);\ntest("x", async ({ page }) => {\n  await expect(page).toHaveTitle("Shop");\n});\n',
      "weak_assert",
    ),
    ["weak_assert/lint medium: e2e/cart.spec.ts:2 — Expect must be inside of a test block [playwright/no-standalone-expect]"],
  );
  assert.deepEqual(
    await lintFound(
      "qa-cypress",
      "cypress/e2e/cart.cy.ts",
      'describe("cart", () => {\n  it("shot", () => {\n    cy.visit("/");\n    cy.screenshot();\n  });\n});\n',
      "weak_assert",
    ),
    ["weak_assert/lint low: cypress/e2e/cart.cy.ts:4 — Make an assertion on the page state before taking a screenshot [cypress/assertion-before-screenshot]"],
  );
});

test("weak_assert: an expect outside a test only in a Playwright file, not in a Vitest or Jest one (0.8.22)", async () => {
  const body = 'describe("total", () => {\n  it("adds", () => {\n    expect(total(2)).toBe(2);\n  });\n});\n';
  for (const head of [
    'import { describe, expect, it } from "vitest";\n',
    'import { expect, it } from "@jest/globals";\n',
    'import { total } from "../src/cart";\n',
  ])
    assert.deepEqual(await lintFound("qa-ts", "tests/cart.test.ts", head + body, "weak_assert"), [], head);
  // the project's own fixtures over Playwright
  const own =
    'import { test, expect } from "../fixtures";\nexpect(1).toBe(1);\ntest("x", async ({ page }) => {\n  await expect(page).toHaveTitle("Shop");\n});\n';
  assert.equal((await lintFound("qa-ts", "e2e/cart.spec.ts", own, "weak_assert")).length, 1);
});

test("weak_assert: a Playwright check with no await (0.8.21)", async () => {
  const found = (content, file = "e2e/cart.spec.ts") => lintFound("qa-ts", file, content, "weak_assert");
  const spec = (body, head = PW) => head + `test("x", async ({ page }) => {\n${body}\n});\n`;
  const at = (n, what) => `weak_assert/lint high: e2e/cart.spec.ts:${n} — '${what}' must be awaited or returned [playwright/missing-playwright-await]`;
  assert.deepEqual(await found(spec('  expect(page.getByRole("status")).toHaveText("Saved");')), [at(3, "toHaveText")]);
  assert.deepEqual(await found(spec('  expect.soft(page.getByText("x")).toBeVisible();')), [at(3, "toBeVisible")]);
  assert.deepEqual(await found(spec("  expect.poll(() => total()).toBe(1);")), [at(3, "expect.poll")]);
  assert.deepEqual(await found(spec('  test.step("open", async () => { await page.goto("/"); });\n  await expect(page).toHaveURL("/");')), [
    at(3, "test.step"),
  ]);
  // the project's own fixtures, by import and by require
  assert.deepEqual(await found(spec('  expect(page.getByText("x")).toBeVisible();', 'import { test, expect } from "../fixtures";\n')), [at(3, "toBeVisible")]);
  assert.deepEqual(await found(spec('  expect(page.getByText("x")).toBeVisible();', 'const { test, expect } = require("../fixtures");\n')), [
    at(3, "toBeVisible"),
  ]);
  // Playwright and another library in one file: Playwright's import decides
  assert.deepEqual(await found(spec('  expect(page.getByText("x")).toBeVisible();', PW.trim() + ' import { vi } from "vitest";\n')), [at(3, "toBeVisible")]);

  // awaited, returned, or waited for later
  assert.deepEqual(await found(spec('  await expect(page.getByText("x")).toBeVisible();')), []);
  assert.deepEqual(await found(spec('  await Promise.all([expect(page.getByText("x")).toBeVisible(), page.goto("/")]);')), []);
  assert.deepEqual(await found(spec('  const list = [];\n  list.push(expect(page.getByText("x")).toBeVisible());\n  await Promise.all(list);')), []);
  assert.deepEqual(await found(spec('  const list = [];\n  list.push(\n    expect(page.getByText("x")).toBeVisible(),\n  );\n  await Promise.all(list);')), []);
  assert.deepEqual(await found(spec("  await page.goto('/');\n  expect(1).toBe(1);")), []);
});

test("weak_assert: jest-dom's toBeVisible() needs no await in a Jest or Vitest file (0.8.21)", async () => {
  const body = 'test("x", () => {\n  render(Cart());\n  expect(screen.getByText("Total")).toBeVisible();\n});\n';
  const found = (head) => lintFound("qa-ts", "src/Cart.test.tsx", head + body, "weak_assert");
  assert.deepEqual(await found('import { test, expect } from "vitest";\n'), []);
  assert.deepEqual(await found('import { expect, test } from "@jest/globals";\n'), []);
  assert.deepEqual(await found('import { render, screen } from "@testing-library/react";\nimport { test, expect } from "../test-utils";\n'), []);
  // Jest's globals: nothing imported
  assert.deepEqual(await found('import { Cart } from "./Cart";\n'), []);
});

test("weak_assert: a check with no await in code shown in part is not reported (0.8.21)", async () => {
  await loadEngines();
  const code = PW + 'test("x", async ({ page }) => {\n  expect(page.getByText("x")).toBeVisible();\n});\n';
  const rules = (event) =>
    LensLint.run({ events: [Object.assign({ seq: 1, new_content: code }, event)] }, Lens.profile("qa-ts"), {}).findings.map((f) => f.rule);
  assert.deepEqual(rules({ kind: "edit", file: "e2e/cart.spec.ts" }), ["playwright/missing-playwright-await"]);
  assert.deepEqual(rules({ kind: "edit", file: "e2e/cart.spec.ts", part: true }), []);
  assert.deepEqual(rules({ kind: "message" }), []);
});

test("weak_assert from the engines, not reported: toBeHidden(), an awaited matcher inside a test, a screenshot after an assertion", async () => {
  assert.deepEqual(
    await lintFound(
      "qa-ts",
      "e2e/cart.spec.ts",
      PW + 'test("hidden", async ({ page }) => {\n  await expect(page.getByText("x")).toBeHidden();\n});\n',
      "weak_assert",
    ),
    [],
  );
  assert.deepEqual(
    await lintFound(
      "qa-cypress",
      "cypress/e2e/cart.cy.ts",
      'describe("cart", () => {\n  it("shot", () => {\n    cy.visit("/");\n    cy.get("h1").should("have.text", "Shop");\n    cy.screenshot();\n  });\n});\n',
      "weak_assert",
    ),
    [],
  );
});

test("weak_assert from Playwright: an assertion that reads the page once and never retries, in a spec or a Page Object (0.1.125)", async () => {
  const PO = (body) =>
    'import { type Page, expect } from "@playwright/test";\nexport class SearchPage {\n  constructor(readonly page: Page) {}\n  async expectOpen() {\n' +
    body +
    "  }\n}\n";
  assert.deepEqual(
    await lintFound("qa-ts", "tests/pages/SearchPage.ts", PO('    expect(await this.page.getByRole("textbox").isVisible()).toBeTruthy();\n'), "weak_assert"),
    ["weak_assert/lint medium: tests/pages/SearchPage.ts:5 — Replace isVisible() with toBeVisible() [playwright/prefer-web-first-assertions]"],
  );
  assert.deepEqual(
    await lintFound(
      "qa-ts",
      "e2e/cart.spec.ts",
      PW + 'test("total", async ({ page }) => {\n  expect(await page.getByTestId("total").textContent()).toBe("42");\n});\n',
      "weak_assert",
    ),
    ["weak_assert/lint medium: e2e/cart.spec.ts:3 — Replace textContent() with toHaveText() [playwright/prefer-web-first-assertions]"],
  );
  // not reported: the web-first form, and a value that is not the page's (a response status)
  assert.deepEqual(
    await lintFound("qa-ts", "tests/pages/SearchPage.ts", PO('    await expect(this.page.getByRole("textbox")).toBeVisible();\n'), "weak_assert"),
    [],
  );
  assert.deepEqual(
    await lintFound(
      "qa-ts",
      "e2e/cart.spec.ts",
      PW + 'test("total", async ({ page }) => {\n  const r = await page.goto("/cart");\n  expect(r?.status()).toBeLessThan(400);\n});\n',
      "weak_assert",
    ),
    [],
  );
});

test("raw_locator: a CSS locator in Playwright; chained get, xpath and a class selector in Cypress", async () => {
  assert.deepEqual(
    await lintFound(
      "qa-ts",
      "e2e/cart.spec.ts",
      PW +
        'test("total", async ({ page }) => {\n  await page.locator(".cart > .total").click();\n  await expect(page.getByText("Total")).toBeVisible();\n});\n',
      "raw_locator",
    ),
    [
      "raw_locator/lint low: e2e/cart.spec.ts:3 — Usage of raw locator detected. Use methods like .getByRole() or .getByText() instead of raw locators [playwright/no-raw-locators]",
    ],
  );
  const CY = "cypress/e2e/cart.cy.ts";
  assert.deepEqual(await lintFound("qa-cypress", CY, 'it("total", () => {\n  cy.get(".cart").get(".total").should("contain", "42");\n});\n', "raw_locator"), [
    "raw_locator/lint low: cypress/e2e/cart.cy.ts:2 — Avoid chaining multiple cy.get() calls [cypress/no-chained-get]",
    "raw_locator/lint low: cypress/e2e/cart.cy.ts:2 — use data-* attribute selectors instead of classes or tag names [cypress/require-data-selectors]",
  ]);
  assert.deepEqual(await lintFound("qa-cypress", CY, 'it("total", () => {\n  cy.xpath("//div[@id=total]").should("contain", "42");\n});\n', "raw_locator"), [
    "raw_locator/lint low: cypress/e2e/cart.cy.ts:2 — cy.xpath() is deprecated and unsupported. Consider using cy.get() with appropriate selectors instead [cypress/no-xpath]",
  ]);
  // not reported: a role in Playwright, a data-* selector in Cypress
  assert.deepEqual(
    await lintFound(
      "qa-ts",
      "e2e/cart.spec.ts",
      PW +
        'test("total", async ({ page }) => {\n  await page.getByRole("button", { name: "Pay" }).click();\n  await expect(page.getByText("Paid")).toBeVisible();\n});\n',
      "raw_locator",
    ),
    [],
  );
  assert.deepEqual(await lintFound("qa-cypress", CY, 'it("total", () => {\n  cy.get("[data-test=total]").should("contain", "42");\n});\n', "raw_locator"), []);
});

test("no_assertion_after_action: a test with actions and no assertion, in Playwright, Detox, Java, C# and Robot", async () => {
  assert.deepEqual(
    await lintFound(
      "qa-ts",
      "e2e/cart.spec.ts",
      PW + 'test("total", async ({ page }) => {\n  await page.getByRole("button", { name: "Pay" }).click();\n});\n',
      "no_assertion_after_action",
    ),
    ["no_assertion_after_action/lint high: e2e/cart.spec.ts:2 — Test has no assertions [playwright/expect-expect]"],
  );
  assert.deepEqual(
    await lintFound(
      "qa-detox",
      "e2e/cart.test.js",
      'describe("cart", () => {\n  beforeEach(async () => { await device.reloadReactNative(); });\n  it("pays", async () => {\n    await element(by.id("pay")).tap();\n  });\n});\n',
      "no_assertion_after_action",
    ),
    [
      "no_assertion_after_action/lint high: e2e/cart.test.js:3 — Test performs actions (tap/typeText/swipe/…) but has no expect(...) anywhere — nothing is actually verified [detox/expect-after-action]",
    ],
  );
  assert.deepEqual(
    await lintFound(
      "qa-java",
      "src/test/java/CartTest.java",
      "import org.junit.jupiter.api.Test;\nclass CartTest {\n  @Test\n  void pays() {\n    page.getByRole(AriaRole.BUTTON).click();\n  }\n}\n",
      "no_assertion_after_action",
    ),
    [
      "no_assertion_after_action/lint high: src/test/java/CartTest.java:3 — pays() calls other code but has no assert*(...) anywhere in its body — nothing is actually verified [java/no-assertion-after-action]",
    ],
  );
  assert.deepEqual(
    await lintFound(
      "qa-c#",
      "tests/CartTests.cs",
      "public class CartTests {\n  [Test]\n  public async Task Pays() {\n    await Page.GetByRole(AriaRole.Button).ClickAsync();\n  }\n}\n",
      "no_assertion_after_action",
    ),
    [
      "no_assertion_after_action/lint high: tests/CartTests.cs:2 — Pays() calls other code but has no assertion (Assert.*/\u200b.Should()) anywhere in its body — nothing is actually verified [csharp/no-assertion-after-action]",
    ],
  );
  assert.deepEqual(await lintFound("qa-robot", "tests/cart.robot", "*** Test Cases ***\nPays\n    Click Button    pay\n", "no_assertion_after_action"), [
    "no_assertion_after_action/lint high: tests/cart.robot:2 — Pays: has steps but none of them is a Should */Must * keyword — nothing is actually verified [robot/no-assertion-after-action]",
  ]);
  // not reported: an assertion after the action
  assert.deepEqual(
    await lintFound(
      "qa-ts",
      "e2e/cart.spec.ts",
      PW +
        'test("total", async ({ page }) => {\n  await page.getByRole("button", { name: "Pay" }).click();\n  await expect(page.getByText("Paid")).toBeVisible();\n});\n',
      "no_assertion_after_action",
    ),
    [],
  );
  assert.deepEqual(
    await lintFound(
      "qa-robot",
      "tests/cart.robot",
      "*** Test Cases ***\nPays\n    Click Button    pay\n    Should Be Equal    ${status}    paid\n",
      "no_assertion_after_action",
    ),
    [],
  );
});

test("no_assertion_after_action in Playwright: an assertion through a Page Object method named expect… (0.1.125)", async () => {
  const spec = (body) =>
    PW + `import { SearchPage } from "./pages/SearchPage";\ntest("search", async ({ searchPage }: { searchPage: SearchPage }) => {\n${body}});\n`;
  // a method, a plain function, the result of a call: the called name starts with expect and a capital
  for (const call of ["await searchPage.expectSearchOpen();", "await expectPaid(page);", "await app.search().expectResultsFor('parrot');"])
    assert.deepEqual(
      await lintFound("qa-ts", "tests/search.spec.ts", spec(`  await searchPage.openSearch();\n  ${call}\n`), "no_assertion_after_action"),
      [],
      call,
    );
  // still reported: actions only, and names that only start like it
  const none = ["no_assertion_after_action/lint high: tests/search.spec.ts:3 — Test has no assertions [playwright/expect-expect]"];
  for (const call of ["await searchPage.closeSearch();", "await searchPage.expected();", "await searchPage.expectation();", "await searchPage.Expect();"])
    assert.deepEqual(
      await lintFound("qa-ts", "tests/search.spec.ts", spec(`  await searchPage.openSearch();\n  ${call}\n`), "no_assertion_after_action"),
      none,
      call,
    );
});

test("cypress_async_test: an async test, and an async hook with a title", async () => {
  const CY = "cypress/e2e/cart.cy.ts";
  assert.deepEqual(
    await lintFound("qa-cypress", CY, 'it("total", async () => {\n  cy.get("[data-test=total]").should("contain", "42");\n});\n', "cypress_async_test"),
    ["cypress_async_test/lint medium: cypress/e2e/cart.cy.ts:1 — Avoid using async functions with Cypress tests [cypress/no-async-tests]"],
  );
  assert.deepEqual(
    await lintFound(
      "qa-cypress",
      CY,
      'before("load", async () => {\n  cy.visit("/");\n});\nit("total", () => {\n  cy.get("[data-test=total]").should("contain", "42");\n});\n',
      "cypress_async_test",
    ),
    [
      "cypress_async_test/lint medium: cypress/e2e/cart.cy.ts:1 — Avoid using async functions with Cypress before / beforeEach functions [cypress/no-async-before]",
    ],
  );
  assert.deepEqual(
    await lintFound("qa-cypress", CY, 'it("total", () => {\n  cy.get("[data-test=total]").should("contain", "42");\n});\n', "cypress_async_test"),
    [],
  );
});

test("empty_test_case: a Robot test case with no steps, or only settings", async () => {
  assert.deepEqual(
    await lintFound(
      "qa-robot",
      "tests/cart.robot",
      "*** Test Cases ***\nEmpty Case\n\nPays\n    Click Button    pay\n    Should Be Equal    ${status}    paid\n",
      "empty_test_case",
    ),
    ["empty_test_case/lint high: tests/cart.robot:2 — Empty Case: no steps at all — an empty test case [robot/empty-test-case]"],
  );
  assert.deepEqual(await lintFound("qa-robot", "tests/cart.robot", "*** Test Cases ***\nOnly Docs\n    [Documentation]    nothing here\n", "empty_test_case"), [
    "empty_test_case/lint high: tests/cart.robot:2 — Only Docs: no steps at all — an empty test case [robot/empty-test-case]",
  ]);
  assert.deepEqual(
    await lintFound(
      "qa-robot",
      "tests/cart.robot",
      "*** Keywords ***\nOpen Cart\n\n*** Test Cases ***\nPays\n    Open Cart\n    Should Be Equal    ${a}    ${b}\n",
      "empty_test_case",
    ),
    [],
    "an empty keyword is not a test",
  );
});

test("no_assertion_after_action in Robot: the assertions of BuiltIn, SeleniumLibrary, Browser and the file's own keywords (0.1.121)", async () => {
  const R = "tests/cart.robot";
  const pays = (step, more = "") => `*** Test Cases ***\nPays\n    Click Button    pay\n    ${step}\n${more}`;
  for (const step of [
    "Page Should Contain    Paid",
    "Element Should Be Visible    id=paid",
    "Title Should Be    Shop",
    "SeleniumLibrary.Element Text Should Be    id=total    42",
    "Wait Until Page Contains    Paid",
    "Run Keyword And Expect Error    *    Pay Again",
    "Get Text    id=total    ==    42",
    "${total}=    Get Text    id=total    contains    42",
    "Verify Cart Total    42",
    "SeleniumLibrary.Wait Until Page Contains    Paid",
    "${error}=    Run Keyword And Expect Error    *    Pay Again",
  ])
    assert.deepEqual(await lintFound("qa-robot", R, pays(step), "no_assertion_after_action"), [], step);
  // the file's own keyword, with an assertion inside, through another keyword
  assert.deepEqual(
    await lintFound(
      "qa-robot",
      R,
      pays(
        "Order Is Paid",
        "\n*** Keywords ***\nOrder Is Paid\n    Status Is    paid\nStatus Is\n    [Arguments]    ${s}\n    Should Be Equal    ${status}    ${s}\n",
      ),
      "no_assertion_after_action",
    ),
    [],
  );
  const none = [
    "no_assertion_after_action/lint high: tests/cart.robot:2 — Pays: has steps but none of them is a Should */Must * keyword — nothing is actually verified [robot/no-assertion-after-action]",
  ];
  // still reported: actions only, a Get without an operator, an own keyword with no assertion, a keyword that calls itself
  assert.deepEqual(await lintFound("qa-robot", R, pays("Input Text    id=card    4242"), "no_assertion_after_action"), none);
  assert.deepEqual(await lintFound("qa-robot", R, pays("${t}=    Get Text    id=total"), "no_assertion_after_action"), none);
  assert.deepEqual(
    await lintFound("qa-robot", R, pays("Open Cart", "\n*** Keywords ***\nOpen Cart\n    Go To    /cart\n    Open Cart\n"), "no_assertion_after_action"),
    none,
  );
});

test("cypress_async_test from the regex: the hooks the engine misses, never one it finds (0.1.121)", async () => {
  const CY = "cypress/e2e/cart.cy.ts";
  const IT = 'it("total", () => {\n  cy.get("[data-test=total]").should("contain", "42");\n});\n';
  const regex = (code) =>
    Lens.runChecks([{ seq: 1, kind: "write", file: CY, new_content: code }], Lens.profile("qa-cypress"))
      .filter((f) => f.check === "cypress_async_test")
      .map((f) => `${f.severity}: ${f.message}`);
  const hook = (line) => [`medium: ${CY}: async Cypress hook “${line}” — Cypress queues its commands, so an async hook runs out of order`];
  for (const line of ["before(async () => {", "beforeEach(async function () {", "after(async () => {", 'afterEach("clean up", async () => {'])
    assert.deepEqual(regex(`${line}\n  cy.visit("/");\n});\n` + IT), hook(line), line);
  // the engine's: a titled before / beforeEach, an async it()
  for (const code of [`before("load", async () => {\n  cy.visit("/");\n});\n` + IT, 'it("total", async () => {\n  cy.visit("/");\n});\n'])
    assert.deepEqual(regex(code), [], code);
  // not async, or commented out
  assert.deepEqual(regex(`beforeEach(() => {\n  cy.visit("/");\n});\n// before(async () => {});\n` + IT), []);
  // with the engine on: an untitled hook is found once, by the regex; a titled one once, by the engine
  await loadEngines();
  const both = (code) => {
    const ev = [{ seq: 1, kind: "write", file: CY, new_content: code }];
    const lint = LensLint.run({ events: ev }, Lens.profile("qa-cypress"), {});
    assert.equal(lint.ran, true);
    return LensLint.merge(Lens.runChecks(ev, Lens.profile("qa-cypress")), lint.findings, "cypress")
      .filter((f) => f.check === "cypress_async_test")
      .map((f) => f.source);
  };
  assert.deepEqual(both(`before(async () => {\n  cy.visit("/");\n});\n` + IT), ["formal"]);
  assert.deepEqual(both(`before("load", async () => {\n  cy.visit("/");\n});\n` + IT), ["lint"]);
});

test("one rule on one line is one finding: no-conditional-in-test on an `if` with `&&` (0.1.125)", async () => {
  const head = "import { test, expect } from '@playwright/test';\ntest('nav', async ({ page }) => {\n";
  const src = `${head}  for (const item of items) {\n    if ('title' in item && item.title) await page.getByText(item.title).click();\n  }\n  const a = x ? 1 : 2;\n  const b = y ? 1 : 2;\n  const c = z ? 1 : 2;\n  await expect(page).toHaveTitle('Nav');\n});\n`;
  const found = await lintFound("qa-ts", "e2e/nav.spec.ts", src, "conditional_logic");
  const at = (n) => `conditional_logic/lint low: e2e/nav.spec.ts:${n} — Avoid having conditionals in tests [playwright/no-conditional-in-test]`;
  // until 0.1.125 line 4 came twice (the `if` and the `&&`) and took a place of the three a file shows
  assert.deepEqual(found, [at(4), at(6), at(7) + " (+1 more of the same in this file)"]);
});

/* A function of the same file that asserts (0.1.140): its body calls expect(), expect.poll(…) or another such function.
   In the owner's session a test checked its timing through measure(name, page, fn), three expect() inside, and was
   "no assertions". Made-up content only. */
test("no_assertion_after_action in Playwright: an assertion through a function of the same file (0.1.140)", async () => {
  const file = (helpers, call) =>
    PW + helpers + `test("pays", async ({ page }) => {\n  await page.getByRole("button", { name: "Pay" }).click();\n  ${call}\n});\n`;
  const found = (helpers, call) => lintFound("qa-ts", "e2e/pay.spec.ts", file(helpers, call), "no_assertion_after_action");
  const HELPERS = [
    // a return type with braces and an arrow in it, a parameter typed as a function
    "async function measure(name: string, fn: () => Promise<void>): Promise<{ ms: () => number }> {\n  const t0 = Date.now();\n  await fn();\n  expect(Date.now() - t0, name).toBeGreaterThan(0);\n  return { ms: () => 0 };\n}\n",
    "const paid = async (page: Page) => {\n  await expect.poll(() => page.title()).toBe('Paid');\n};\n",
    "const seen = (l: Locator) => expect(l).toBeVisible();\n",
    // through another function of the file, declared after it
    "async function done(page: Page) {\n  await paid(page);\n}\nconst paid = async (page: Page) => {\n  await expect.soft(page.getByText('Paid')).toBeVisible();\n};\n",
    "class Pay {\n  constructor(private page: Page) {}\n  async verifyTotal(n: number) {\n    await expect(this.page.getByTestId('total')).toHaveText(String(n));\n  }\n}\n",
  ];
  const CALLS = [
    "await measure('pay', async () => {});",
    "await paid(page);",
    "await seen(page.getByText('Paid'));",
    "await done(page);",
    "await new Pay(page).verifyTotal(4);",
  ];
  for (let i = 0; i < HELPERS.length; i++) assert.deepEqual(await found(HELPERS[i], CALLS[i]), [], CALLS[i]);
  // still reported: the function asserts nothing (an expect( in a comment, a string or a regex), or the test calls none
  const none = (line) => [`no_assertion_after_action/lint high: e2e/pay.spec.ts:${line} — Test has no assertions [playwright/expect-expect]`];
  const at = (helpers) => 2 + helpers.split("\n").length - 1;
  for (const helpers of [
    "async function measure(fn: () => Promise<void>) {\n  // expect(fn).toBeTruthy();\n  await fn();\n}\n",
    "function measure(fn) {\n  console.log('expect(1)', /expect\\(\"x/.test('y'));\n}\n",
    "async function measure(fn) {\n  await fn();\n}\nasync function other(page: Page) {\n  await expect(page).toHaveTitle('Paid');\n}\n",
  ])
    assert.deepEqual(await found(helpers, "await measure(async () => {});"), none(at(helpers)), helpers);
});

test("assertingFunctions: the functions of a file that assert, a call nobody defines is none", () => {
  assert.deepEqual(
    LensLint.assertingFunctions(
      "const r = x.replace(/\\(\"/g, '');\nfunction a() { expect(1).toBe(1); }\nfunction b() { a(); }\nfunction c() { b; d(); }\nif (a()) { expect(2).toBe(2); }\n",
    ),
    ["a", "b"],
  );
});

/* 0.8.8: a helper of another file that asserts. In the owner's session of 14.12 a test called a menu helper
   of another file, with two expect() in it, and was "no assertions", high. */
test("no_assertion_after_action in Playwright: an assertion through a function imported from a file of the session (0.8.8)", async () => {
  await loadEngines();
  const SPEC = "qa/tests/panel/menu.spec.ts";
  const HELPER = "qa/helpers/panel.ts";
  const ASSERTS = "export async function showMenu(page: Page) {\n  await expect\n    .poll(() => page.title())\n    .toBe('Menu');\n}\n";
  const IDLE = "export async function showMenu(page: Page) {\n  await page.getByRole('button').click();\n}\n";
  const spec = (imports, call = "await showMenu(page);") => PW + imports + "\n" + `test("menu", async ({ page }) => {\n  ${call}\n});\n`;
  const write = (file, new_content, more) => ({ kind: "write", file, new_content, ...more });
  const found = (...events) =>
    LensLint.run({ events: events.map((e, seq) => ({ seq, ...e })) }, Lens.profile("qa-ts"), {})
      .findings.filter((f) => f.check === "no_assertion_after_action")
      .map((f) => `${f.seq}:${f.line}`);
  const NAMED = "import { showMenu } from '../../helpers/panel';";
  const HIT = ["1:3"];
  assert.deepEqual(found(write(HELPER, ASSERTS), write(SPEC, spec(NAMED))), []);
  assert.deepEqual(found(write(HELPER, IDLE), write(SPEC, spec(NAMED))), HIT, "it asserts nothing");
  assert.deepEqual(found(write("qa/helpers/other.ts", ASSERTS), write(SPEC, spec(NAMED))), HIT, "another file");
  assert.deepEqual(
    found(write(HELPER, ASSERTS), write(SPEC, spec("import { openMenu } from '../../helpers/panel';", "await showMenu(page);"))),
    HIT,
    "not imported",
  );
  assert.deepEqual(
    found(
      write(HELPER, ASSERTS + IDLE.replace("showMenu", "openMenu")),
      write(SPEC, spec("import { openMenu } from '../../helpers/panel';", "await openMenu(page);")),
    ),
    HIT,
  );
  // the last text of the helper decides
  assert.deepEqual(found(write(HELPER, ASSERTS), write(SPEC, spec(NAMED)), write(HELPER, IDLE)), HIT);
  // known by the pieces of its edits only, or read and not written
  assert.deepEqual(found({ kind: "edit", file: HELPER, new_content: ASSERTS, fragment_only: true, part: true }, write(SPEC, spec(NAMED))), []);
  assert.deepEqual(found({ kind: "read", file: HELPER, seen_content: ASSERTS }, write(SPEC, spec(NAMED))), []);
  // the other ways to import it
  for (const [imports, call] of [
    ["import { type Menu, showMenu as menu } from '../../helpers/panel';", "await menu(page);"],
    ['import Panel, {\n  openMenu,\n  showMenu,\n} from "../../helpers/panel.ts";', "await showMenu(page);"],
    ["import * as panel from '../../helpers/panel';", "await panel.showMenu(page);"],
    ["const { showMenu: menu } = require('../../helpers/panel');", "await menu(page);"],
    ["const panel = require('../../helpers/panel.js');", "await panel.showMenu(page);"],
  ])
    assert.deepEqual(found(write(HELPER, ASSERTS), write(SPEC, spec(imports, call))), [], imports);
  // an index file; the folder the session names from two places
  assert.deepEqual(found(write("qa/helpers/panel/index.ts", ASSERTS), write(SPEC, spec(NAMED))), []);
  assert.deepEqual(found(write(HELPER, ASSERTS), write("tests/panel/menu.spec.ts", spec(NAMED))), []);
  assert.deepEqual(found(write("helpers/panel.ts", ASSERTS), write(SPEC, spec(NAMED))), []);
  // through a third file: called there, or passed on; a circle of imports ends
  const LOGOUT = "import { showMenu } from './panel';\nexport async function logout(page: Page) {\n  await showMenu(page);\n}\n";
  const USER = "import { logout } from '../../helpers/user';";
  assert.deepEqual(
    found(write(HELPER, "import { logout } from './user';\n" + ASSERTS), write(SPEC, spec(USER, "await logout(page);")), write("qa/helpers/user.ts", LOGOUT)),
    [],
  );
  assert.deepEqual(found(write(HELPER, IDLE), write(SPEC, spec(USER, "await logout(page);")), write("qa/helpers/user.ts", LOGOUT)), HIT);
  assert.deepEqual(
    found(write(HELPER, "import { logout } from './user';\n" + IDLE), write(SPEC, spec(USER, "await logout(page);")), write("qa/helpers/user.ts", LOGOUT)),
    HIT,
    "a circle where nothing asserts",
  );
  for (const pass of ["export { showMenu } from './panel';", "export * from './panel';"])
    assert.deepEqual(
      found(write(HELPER, ASSERTS), write(SPEC, spec("import { showMenu } from '../../helpers';")), write("qa/helpers/index.ts", pass)),
      [],
      pass,
    );
  // a package has no file in the session
  assert.deepEqual(found(write("qa/panel.ts", ASSERTS), write(SPEC, spec("import { showMenu } from 'panel';"))), HIT);
});

test("no_assertion_after_action in Playwright: an empty test.fixme or test.skip is a note, not a test (0.8.8)", async () => {
  const found = (code) => lintFound("qa-ts", "e2e/pay.spec.ts", PW + code, "no_assertion_after_action");
  assert.deepEqual(await found("test.fixme('pays in euro', async () => {\n  // needs a customer with another currency\n});\n"), []);
  assert.deepEqual(await found("test.describe('pay', () => {\n  test.skip('pays {twice}', async ({ page }) => {});\n});\n"), []);
  assert.equal((await found("test.fixme('pays', async ({ page }) => {\n  await page.goto('/');\n});\n")).length, 1, "it has steps");
  assert.equal((await found("test('pays', async () => {\n  // later\n});\n")).length, 1, "it runs, and is green");
});

/* A locator the session explains (0.1.140): a "locator-exception" comment with a reason on its line or right above it,
   or, for a raw locator, a selector the person quoted before. In the owner's session both such locators were agreed in
   the task ("do not touch") and each had its reason above it. Made-up content only. */
test("raw_locator and positional_locator: an explained locator, or a selector the person quoted, is no finding", async () => {
  await loadEngines();
  const cfg = Lens.profile("qa-ts");
  const found = (lines, said) => {
    const code = PW + `test("tour", async ({ page }) => {\n${lines}\n  await expect(page.getByText("Hi")).toBeVisible();\n});\n`;
    const events = [...(said ? [{ seq: 0, kind: "user", text: said }] : []), { seq: 1, kind: "write", file: "e2e/tour.spec.ts", new_content: code }];
    return LensLint.run({ events }, cfg, {})
      .findings.filter((f) => f.check === "raw_locator" || f.check === "positional_locator")
      .map((f) => `${f.check}:${f.line}`);
  };
  const RAW = "  await page.locator('#step-0 .close').click();";
  const NTH = "  await page.getByRole('row').first().click();";
  // explained: the comment above (a block of comments too), on the line itself, or the selector quoted by the person
  for (const [lines, said] of [
    ["  // locator-exception: the tour window has no role, and there are two Close buttons\n" + RAW],
    ["  /*\n   * Locator exception — the tour has no role.\n   * The generated locator is the first step.\n   */\n" + RAW],
    ["  // locator-exception: rows have no name yet, the first is the newest\n" + NTH],
    [RAW + " // locator-exception: the tour window has no role at all"],
    [RAW, "Keep the tour locator `#step-0 .close`, it is agreed."],
    ["  await page.locator('xpath=following::input[1]').fill('a');", "the exceptions in security-questions.ts (following::input[1]) stay"],
  ])
    assert.deepEqual(found(lines, said), [], lines);
  // still found: the marker with no reason, a comment further up, a quote that is a part of a word or no selector, and
  // a quote for a positional locator (it has no selector to quote)
  for (const [lines, said, want] of [
    ["  // locator-exception\n" + RAW, "", ["raw_locator:4"]],
    ["  // locator-exception: the tour window has no role, two Close buttons\n  await page.goto('/');\n" + RAW, "", ["raw_locator:5"]],
    [RAW, "the tour is #step-0 .closed now", ["raw_locator:3"]],
    ["  await page.locator('label').click();", "set whitelabel_config and the label", ["raw_locator:3"]],
    ["  await page.getByTestId('cart.row').first().click();", "click the first `cart.row`", ["positional_locator:3"]],
    [RAW, "", ["raw_locator:3"]],
  ])
    assert.deepEqual(found(lines, said), want, `${lines} | ${said}`);
});
