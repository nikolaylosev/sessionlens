"use strict";
/* The requirements the task asked for (0.1.142). The owner's DD-011 asked for three scenarios of a document of fourteen
   ("сценарии E2E-auth-01, -03, -08"); with the document taken as the specification the eleven others were each "with no
   test", high. When the person's messages name some of the specification's IDs, only those can be uncovered; the
   others are shown as not asked. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load, M } = require("./helpers");

load();
const LensSpec = require(M("spec.js"));

const DOC = Array.from({ length: 9 }, (_, i) => `### E2E-auth-0${i + 1}. Scenario ${i + 1}`).join("\n");
const CODE = "test.describe('E2E-auth-01. Вход', () => {\n  test('вход', async () => {});\n});\n";
const run = (spec, ...said) => {
  const events = [
    ...said.map((s, i) => (typeof s === "string" ? { seq: i, kind: "user", text: s } : Object.assign({ seq: i }, s))),
    { seq: 99, kind: "write", file: "e2e/auth.spec.ts", new_content: CODE },
  ];
  const r = LensSpec.checks(LensSpec.parse(spec), events, "typescript");
  return { asked: r.coverage.asked, uncovered: r.coverage.uncovered, high: r.findings.filter((f) => f.check === "spec_uncovered").length };
};

test("only the IDs the person named can be uncovered: a key, a list of numbers after it, an R ID", () => {
  assert.deepEqual(run(DOC, "- `qa/e2e/auth.md`: сценарии E2E-auth-01, -03, -08 (шаги)"), {
    asked: ["E2E-auth-01", "E2E-auth-03", "E2E-auth-08"],
    uncovered: ["E2E-auth-03", "E2E-auth-08"],
    high: 2,
  });
  assert.deepEqual(run(DOC, "Сценарии E2E-auth-02, -04 и -06").asked, ["E2E-auth-02", "E2E-auth-04", "E2E-auth-06"]);
  assert.deepEqual(run(DOC, "Cover E2E-auth-05 and -07 / -09").asked, ["E2E-auth-05", "E2E-auth-07", "E2E-auth-09"]);
  // in two messages, written as a name writes it
  assert.deepEqual(run(DOC, "Start with E2E-auth-01.", "then e2e_auth_04").asked, ["E2E-auth-01", "E2E-auth-04"]);
  assert.deepEqual(run("R1. Open\nR2. Close\nR3. Clear\n", "Write the tests for R1 and R3").uncovered, ["R1", "R3"]);
  assert.deepEqual(run("## Requirements\n- TASK-1/R1: Open\n- TASK-1/R2: Close\n", "Only R2").asked, ["TASK-1/R2"]);
});

test("all of them, as before: no ID named, only the agent named them, an ID the specification has not, IDs the parser gave", () => {
  const all = ["E2E-auth-02", "E2E-auth-03", "E2E-auth-04", "E2E-auth-05", "E2E-auth-06", "E2E-auth-07", "E2E-auth-08", "E2E-auth-09"];
  assert.deepEqual(run(DOC, "Write the auth tests from qa/e2e/auth.md"), { asked: null, uncovered: all, high: 8 });
  assert.deepEqual(run(DOC, "Write the auth tests", { kind: "message", text: "I will do E2E-auth-01, -03" }).asked, null);
  assert.deepEqual(run(DOC, "Write E2E-auth-12 and NAV-01").asked, null);
  assert.deepEqual(run(DOC, "E2E-auth-010 and XE2E-auth-03").asked, null, "not inside a word or a longer number");
  // a list's number with no dash before it is no ID: "E2E-auth-01, 03" is not E2E-auth-03
  assert.deepEqual(run(DOC, "E2E-auth-01, 03").asked, ["E2E-auth-01"]);
  // only a list right after the key
  assert.deepEqual(run(DOC, "E2E-auth-01 first, then the plan, -05 minutes").asked, ["E2E-auth-01"]);
  // the parser's R1… are no IDs a person names
  assert.equal(run("1. Open the search 2. Close it", "Do R1").asked, null);
  // a plan's scenarios are covered by their titles, not named
  const plan = "## Test Scenarios\n### 1. Search\n#### 1.1. Opens\n#### 1.2. Closes\n";
  assert.equal(run(plan, "Do 1.1").asked, null);
});
