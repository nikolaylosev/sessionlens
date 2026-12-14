"use strict";
/* A file none of whose tests names a requirement, while tests of other files do (0.1.142): one finding, low, for the
   file. In the owner's DD-011 the four unit tests of a helper of the tests (tests/unit/totp.spec.ts) were each
   "references no requirement", medium. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load, M } = require("./helpers");

load();
const LensSpec = require(M("spec.js"));

const SPEC = "R1. Login works\nR2. Logout works\n";
const t = (...names) => names.map((n) => `test('${n}', async () => {});\n`).join("");
const unlinked = (files, spec = SPEC) =>
  LensSpec.checks(
    LensSpec.parse(spec),
    Object.entries(files).map(([file, code], i) => ({ seq: i + 1, kind: "write", file, new_content: code })),
    "typescript",
  )
    .findings.filter((f) => f.check === "test_without_requirement")
    .map((f) => `${f.severity}: ${f.message}`);

test("a file of tests outside the specification: one low finding for the file", () => {
  assert.deepEqual(
    unlinked({ "e2e/auth.spec.ts": t("R1 login", "R2 logout"), "tests/tools/totp.spec.ts": t("decodes", "rfc vector", "boundary", "seconds left") }),
    [
      "low: tests/tools/totp.spec.ts: its 4 tests reference no requirement, while the other files' tests do — tests outside the specification, such as a helper's?",
    ],
  );
});

test("each test, medium, as before: a file with a test that names one, a file of one test, no file that names one", () => {
  const each = (...names) => names.map((n) => `medium: Test ${n} references no requirement — what does it check?`);
  assert.deepEqual(unlinked({ "e2e/auth.spec.ts": t("R1 login", "checkout", "search") }), each("checkout", "search"));
  assert.deepEqual(unlinked({ "e2e/auth.spec.ts": t("R1 login", "checkout", "search"), "e2e/out.spec.ts": t("R2 logout") }), each("checkout", "search"));
  assert.deepEqual(unlinked({ "e2e/auth.spec.ts": t("R1 login"), "e2e/checkout.spec.ts": t("checkout") }), each("checkout"));
  assert.deepEqual(unlinked({ "e2e/a.spec.ts": t("checkout", "search"), "e2e/b.spec.ts": t("cart") }), each("checkout", "search", "cart"));
  // a plan's seed test names no scenario and covers none: it does not make another file's tests ones that name one
  const plan = "## Test Scenarios\n### 1. Cart\n**Seed:** `tests/seed.spec.ts`\n#### 1.1. Total is shown\n";
  assert.deepEqual(unlinked({ "tests/seed.spec.ts": t("seed"), "tests/a.spec.ts": t("checkout", "search") }, plan), each("checkout", "search"));
});

/* 0.8.9: reviewers had marked all 42 such findings of the owner's sessions false: unit tests of helpers, probes that were
   deleted, and tests that name a requirement of another document. */
const one = (name) => [`medium: Test ${name} references no requirement — what does it check?`];

test("the unit tests of a helper need no requirement, while tests elsewhere name one (0.8.9)", () => {
  const AUTH = { "e2e/auth.spec.ts": t("R1 login", "R2 logout") };
  for (const file of ["tests/unit/totp.spec.ts", "unit/totp.spec.ts", "tests/unit-tests/totp.spec.ts", "helpers/totp.unit.test.ts"])
    for (const names of [["decodes"], ["decodes", "boundary"]]) assert.deepEqual(unlinked({ ...AUTH, [file]: t(...names) }), [], file);
  // a unit file where tests name requirements, a project with unit tests only, a word that only starts with unit
  assert.deepEqual(unlinked({ ...AUTH, "tests/unit/cart.spec.ts": t("R1 total", "tax") }), one("tax"));
  assert.deepEqual(unlinked({ "tests/unit/a.spec.ts": t("R1 total"), "tests/unit/b.spec.ts": t("tax") }), one("tax"));
  assert.deepEqual(unlinked({ ...AUTH, "tests/united/totp.spec.ts": t("decodes") }), one("decodes"));
});

test("a test that names a requirement of another document; not one of a family the specification has (0.8.9)", () => {
  const KEYS = "## Requirements\nCART-01. The total\nE2E-pay-07. Paid\n";
  const of = (name, spec = KEYS) => unlinked({ "e2e/cart.spec.ts": t("CART-01 total") + t(name) }, spec);
  for (const name of ["SITE-L2-19 opens", "E2E-auth-22: signs in", "[MENU-04] opens"]) assert.deepEqual(of(name), [], name);
  for (const name of ["CART-99 tax", "E2E-pay-22: paid twice", "opens in UTF-8", "SITE-L2-19 and CART-99"]) assert.deepEqual(of(name), one(name), name);
  // the specification's text speaks of it
  assert.deepEqual(of("CART-99 tax", KEYS + "\n## Notes\nCART-99 is checked by hand.\n"), []);
  // in the describe block, not in the test's body
  const inside = (title) => `test.describe('${title}', () => {\n  test('opens', async () => {});\n});\n`;
  assert.deepEqual(unlinked({ "e2e/cart.spec.ts": t("CART-01 total") + inside("MENU-04 the menu") }, KEYS), []);
  assert.deepEqual(unlinked({ "e2e/cart.spec.ts": t("CART-01 total") + "test('opens', async () => {\n  open('MENU-04');\n});\n" }, KEYS), one("opens"));
  // such tests count as ones that name a requirement: the unit tests beside them need none
  assert.deepEqual(unlinked({ "e2e/menu.spec.ts": t("MENU-04 opens"), "tests/unit/a.spec.ts": t("decodes", "boundary") }, KEYS), []);
});

test("a probe, and a file the session deleted, are no part of the suite (0.8.9)", () => {
  const events = (...more) => [
    { seq: 1, kind: "write", file: "e2e/auth.spec.ts", new_content: t("R1 login", "R2 logout") },
    { seq: 2, kind: "write", file: "e2e/look.spec.ts", new_content: t("explore") },
    ...more.map((e, i) => ({ seq: 3 + i, ...e })),
  ];
  const found = (ev) =>
    LensSpec.checks(LensSpec.parse(SPEC), ev, "typescript")
      .findings.filter((f) => f.check === "test_without_requirement")
      .map((f) => `${f.severity}: ${f.message}`);
  assert.deepEqual(found(events()), one("explore"));
  assert.deepEqual(found(events({ kind: "run_other", tool: "Bash", cmd: "rm e2e/look.spec.ts" })), []);
  assert.deepEqual(
    found(events({ kind: "run_other", tool: "Bash", cmd: "rm e2e/look.spec.ts" }, { kind: "write", file: "e2e/look.spec.ts", new_content: t("explore") })),
    one("explore"),
    "written again",
  );
  assert.deepEqual(unlinked({ "e2e/auth.spec.ts": t("R1 login"), "e2e/tmp-look.spec.ts": t("explore") }), []);
});
