"use strict";
/* A test inside a describe block names what the block names (0.1.142): its title, and the comment right above it (a
   JSDoc block or // lines). The owner's DD-011 put its IDs only there:
     /** E2E-auth-01. Вход по паролю и выход (qa/e2e/auth.md). … *\/
     test.describe('E2E-auth-01. Вход по паролю и выход', { tag: ['@smoke'] }, () => { test('вход …', …) })
   and every requirement had "no test", every test "no requirement". Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load, M } = require("./helpers");

load();
const LensSpec = require(M("spec.js"));

const SPEC = "### E2E-auth-01. Вход\n### E2E-auth-03. Код приложения\n### NAV-01. Меню\n### R4. Выход\n";
const covered = (code, file = "e2e/auth.spec.ts") =>
  LensSpec.coverage(LensSpec.parse(SPEC), [{ seq: 1, kind: "write", file, new_content: code }], "typescript").covered;
const none = { "E2E-auth-01": [], "E2E-auth-03": [], "NAV-01": [], R4: [] };

test("a test covers the IDs of the describe blocks it is in: their titles and the comment above them", () => {
  const code = [
    "import { test } from '@playwright/test';",
    "/**",
    " * E2E-auth-03. Код приложения (qa/e2e/auth.md).",
    " */",
    "test.describe('Код приложения', { tag: ['@smoke', '@x)'] }, () => {",
    "  // ) не конец блока",
    "  /* ) и это */",
    "  test('пароль, затем код', async ({ page }) => {",
    "    await page.goto('/login');",
    "  });",
    "});",
    "// NAV-01",
    'describe("Меню", () => {',
    "  context(`R4: выход`, () => {",
    "    it('кнопка', () => {});",
    "  });",
    "});",
    "test.describe.serial('E2E-auth-01. Вход', () => {",
    "  test('вход', async () => {});",
    "});",
    "test('вне блоков', async () => {});",
  ].join("\n");
  assert.deepEqual(covered(code), { "E2E-auth-01": ["вход"], "E2E-auth-03": ["пароль, затем код"], "NAV-01": ["кнопка"], R4: ["кнопка"] });
});

test("not a describe's: a test after the block, a comment that is not right above it, another call", () => {
  // a test after the block closed
  assert.deepEqual(covered("test.describe('E2E-auth-01. Вход', () => {\n  test.beforeEach(() => {});\n});\ntest('после', () => {});\n"), none);
  // a comment above the previous block; one ended above by code; a code line's comment
  assert.deepEqual(covered("/** E2E-auth-01 */\ntest.describe('a', () => {});\ntest.describe('b', () => {\n  test('t', () => {});\n});\n"), none);
  assert.deepEqual(covered("/* NAV-01 */\nconst x = 1;\ntest.describe('b', () => {\n  test('t', () => {});\n});\n"), none);
  assert.deepEqual(covered("go(); // NAV-01\ntest.describe('b', () => {\n  test('t', () => {});\n});\n"), none);
  // a block comment far above, with another one ending between
  assert.deepEqual(covered("/* NAV-01 */\nconst a = 1; /* x */\ntest.describe('b', () => {\n  test('t', () => {});\n});\n"), none);
  // not a describe: a method named so, a describe with no title
  assert.deepEqual(covered("suite.describe('NAV-01', () => {\n  test('t', () => {});\n});\n"), none);
  assert.deepEqual(covered("test.describe.configure({ mode: 'serial' });\ntest('NAV-0', () => {});\n"), none);
  // a string with a paren inside the block does not close it
  assert.deepEqual(covered("test.describe('NAV-01. Меню', () => {\n  const s = ')';\n  test('t', () => {});\n});\n")["NAV-01"], ["t"]);
});
