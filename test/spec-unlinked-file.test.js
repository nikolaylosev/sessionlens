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
    unlinked({ "e2e/auth.spec.ts": t("R1 login", "R2 logout"), "tests/unit/totp.spec.ts": t("decodes", "rfc vector", "boundary", "seconds left") }),
    [
      "low: tests/unit/totp.spec.ts: its 4 tests reference no requirement, while the other files' tests do — tests outside the specification, such as a helper's?",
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
