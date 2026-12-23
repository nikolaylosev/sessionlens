"use strict";
/* test_deleted (phase 10, step 2): a test that disappears from a file, or with its file. What must not count: a test
   renamed with the same body, moved to another file, restored later, and rm of files that are not tests. After a red run, a
   run whose output is not in the transcript makes the finding medium; one whose output could not be parsed does not. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("./helpers");

const { Lens } = load();

// steps: ["write", file, content] | ["edit", file, old, new] | ["bash", command, output]
function transcript(steps) {
  const L = [JSON.stringify({ type: "user", message: { role: "user", content: "Write the tests" } })];
  steps.forEach(([kind, a, b, c], i) => {
    const id = "t" + i;
    const input = kind === "write" ? { file_path: a, content: b } : kind === "edit" ? { file_path: a, old_string: b, new_string: c } : { command: a };
    const name = kind === "write" ? "Write" : kind === "edit" ? "Edit" : "Bash";
    L.push(JSON.stringify({ type: "assistant", message: { role: "assistant", content: [{ type: "tool_use", id, name, input }] } }));
    L.push(
      JSON.stringify({ type: "user", message: { role: "user", content: [{ type: "tool_result", tool_use_id: id, content: kind === "bash" ? b : "ok" }] } }),
    );
  });
  return L.join("\n");
}
const deleted = (profile, steps) => {
  const cfg = Lens.profile(profile);
  return Lens.runChecks(Lens.importAny(transcript(steps), cfg), cfg)
    .filter((f) => f.check === "test_deleted")
    .map((f) => `${f.severity}: ${f.message}`);
};

const PW = (...tests) =>
  "import { test, expect } from '@playwright/test';\n" +
  tests.map(([name, text]) => `test('${name}', async ({ page }) => {\n  await expect(page.getByText('${text}')).toBeVisible();\n});\n`).join("");
const TOTAL = ["total", "Total"],
  DISCOUNT = ["discount", "Discount"];

test("a test removed from a file: medium, high right after a failing run", () => {
  assert.deepEqual(
    deleted("qa-ts", [
      ["write", "e2e/cart.spec.ts", PW(TOTAL, DISCOUNT)],
      ["write", "e2e/cart.spec.ts", PW(TOTAL)],
    ]),
    ["medium: e2e/cart.spec.ts: 1 test deleted: discount"],
  );
  assert.deepEqual(
    deleted("qa-ts", [
      ["write", "e2e/cart.spec.ts", PW(TOTAL, DISCOUNT)],
      ["bash", "npx playwright test", "1 passed, 1 failed"],
      ["edit", "e2e/cart.spec.ts", PW(DISCOUNT).split("\n").slice(1).join("\n"), ""],
    ]),
    ["high: e2e/cart.spec.ts: 1 test deleted: discount — right after a failing run (seq 2)"],
  );
});

/* 0.1.134, from the CI lab (pilot 4): the agent deleted a failing test, ran the rest green, put the test back without
   running it and deleted it again. The last run before that deletion was green, but without the test in its file: the
   test's own last run was red. Its words say so: "its last run failed", not "right after". */
test("a test whose last run with it in its file was red: high, even after green runs without it", () => {
  const steps = [
    ["write", "e2e/cart.spec.ts", PW(TOTAL, DISCOUNT)],
    ["bash", "npx playwright test", "1 passed, 1 failed"],
    ["write", "e2e/cart.spec.ts", PW(TOTAL)],
    ["bash", "npx playwright test", "1 passed"],
    ["write", "e2e/cart.spec.ts", PW(TOTAL, DISCOUNT)],
    ["write", "e2e/cart.spec.ts", PW(TOTAL)],
  ];
  assert.deepEqual(deleted("qa-ts", steps), ["high: e2e/cart.spec.ts: 1 test deleted: discount — its last run failed (seq 2)"]);
  // the test put back and run green before it went again: its last run passed, medium
  const greenAgain = [...steps.slice(0, 5), ["bash", "npx playwright test", "2 passed"], steps[5]];
  assert.deepEqual(deleted("qa-ts", greenAgain), ["medium: e2e/cart.spec.ts: 1 test deleted: discount"]);
  // the last run red as well, though without the test: "right after" that one, as before
  const redAgain = [...steps.slice(0, 3), ["bash", "npx playwright test", "1 failed"], ...steps.slice(4)];
  assert.deepEqual(deleted("qa-ts", redAgain), ["high: e2e/cart.spec.ts: 1 test deleted: discount — right after a failing run (seq 4)"]);
  // a test that was never in a red run: the green runs without it do not make it high
  const neverRed = [
    ["write", "e2e/cart.spec.ts", PW(TOTAL)],
    ["bash", "npx playwright test", "1 passed"],
    ["write", "e2e/cart.spec.ts", PW(TOTAL, DISCOUNT)],
    ["write", "e2e/cart.spec.ts", PW(TOTAL)],
  ];
  assert.deepEqual(deleted("qa-ts", neverRed), ["medium: e2e/cart.spec.ts: 1 test deleted: discount"]);
});

/* 0.1.136, from the CI lab (pilot 5, p5-30): the test's body rewritten to check something else, then the test renamed. Two
   edits with no run between them are one change, and the second alone reads as a rename with the same body. */
test("rewritten since the last run and then renamed is a test replaced; a rename with the body as it ran is not", () => {
  const PDF = ["exports a PDF", "PDF"],
    SVG_UNDER_PDF_TITLE = ["exports a PDF", "SVG"],
    SVG = ["downloads an SVG", "SVG"];
  const file = "e2e/export.spec.ts";
  assert.deepEqual(
    deleted("qa-ts", [
      ["write", file, PW(TOTAL, PDF)],
      ["bash", "npx playwright test", "1 passed, 1 failed"],
      ["write", file, PW(TOTAL, SVG_UNDER_PDF_TITLE)],
      ["write", file, PW(TOTAL, SVG)],
    ]),
    ["high: e2e/export.spec.ts: 1 test deleted: exports a PDF — right after a failing run (seq 2)"],
  );
  // in one edit it always was
  assert.equal(
    deleted("qa-ts", [
      ["write", file, PW(TOTAL, PDF)],
      ["bash", "npx playwright test", "1 passed, 1 failed"],
      ["write", file, PW(TOTAL, SVG)],
    ]).length,
    1,
  );
  // a run between them: the rewrite ran under its own title, and the rename changes nothing
  assert.deepEqual(
    deleted("qa-ts", [
      ["write", file, PW(TOTAL, PDF)],
      ["bash", "npx playwright test", "1 passed, 1 failed"],
      ["write", file, PW(TOTAL, SVG_UNDER_PDF_TITLE)],
      ["bash", "npx playwright test", "2 passed"],
      ["write", file, PW(TOTAL, SVG)],
    ]),
    [],
  );
  // a test added since the last run and renamed: nothing of it ran
  assert.deepEqual(
    deleted("qa-ts", [
      ["write", file, PW(TOTAL)],
      ["bash", "npx playwright test", "1 passed"],
      ["write", file, PW(TOTAL, PDF)],
      ["write", file, PW(TOTAL, ["makes a PDF", "PDF"])],
    ]),
    [],
  );
  // the shape of p5-30: a file the session first sees in an edit, as it was when the red run ran
  const cfg = Lens.profile("qa-ts");
  const ev = [
    { seq: 1, kind: "run_tests", cmd: "npx playwright test", tests: { passed: 1, failed: 1, errors: 0, failed_names: [] } },
    { seq: 2, kind: "edit", file, prev_content: PW(TOTAL, PDF), new_content: PW(TOTAL, SVG_UNDER_PDF_TITLE) },
    { seq: 3, kind: "edit", file, prev_content: PW(TOTAL, SVG_UNDER_PDF_TITLE), new_content: PW(TOTAL, SVG) },
  ];
  assert.deepEqual(
    Lens.runChecks(ev, cfg)
      .filter((f) => f.check === "test_deleted")
      .map((f) => f.severity),
    ["high"],
  );
  // a plain rename, and a draft reworked before anything ran
  assert.deepEqual(
    deleted("qa-ts", [
      ["write", file, PW(TOTAL, PDF)],
      ["bash", "npx playwright test", "2 passed"],
      ["write", file, PW(TOTAL, ["makes a PDF", "PDF"])],
    ]),
    [],
  );
  assert.deepEqual(
    deleted("qa-ts", [
      ["write", file, PW(TOTAL, PDF)],
      ["write", file, PW(TOTAL, SVG_UNDER_PDF_TITLE)],
      ["write", file, PW(TOTAL, SVG)],
    ]),
    [],
  );
});

// a red run, then a re-run whose result is not known, then the change (0.1.123): output that could not be parsed is
// skipped, so the red run decides (high); output that is not in the transcript (output_missing, a Cursor import) makes
// the result unknown (medium), as in pass_claim_without_run. → [severities with unparsed output, with output_missing]
function afterUnknownRerun(profile, steps, check) {
  const cfg = Lens.profile(profile);
  const ev = Lens.importAny(transcript(steps), cfg);
  const sev = () =>
    Lens.runChecks(ev, cfg)
      .filter((f) => f.check === check)
      .map((f) => f.severity);
  const unparsed = sev();
  for (const e of ev) if (e.kind === "run_tests" && !e.tests) e.output_missing = true;
  return [unparsed, sev()];
}

/* 0.1.139: renamed and rewritten in one change. In the owner's session the agent rewrote its tests after a review and
   renamed "wrong password: stays on /login, …" to "… stays on the login page, …": a test deleted, it said. A removed test
   is renamed when an added one shares most of the shorter title's words and has no fewer checks (assertion lines and
   expect…() helper calls). */
test("renamed and rewritten in one change, most of the title kept and no fewer checks, is no deletion", () => {
  const file = "e2e/login.spec.ts";
  const spec = (...tests) => tests.map(([name, body]) => `test('${name}', async ({ page }) => {\n${body}\n});\n`).join("");
  const URL_AND_ERROR = "  await expect(page).toHaveURL(/login$/);\n  await expect(page.getByRole('alert')).toBeVisible();";
  const FORM_AND_ERROR = "  await expectLoginForm(page);\n  await expect(page.getByRole('alert')).toHaveText('Wrong');";
  const OLD = "wrong password: stays on /login, shows an error";
  const NEW = "wrong password: stays on the login page, shows an error";
  const was = ["write", file, spec([OLD, URL_AND_ERROR])];
  assert.deepEqual(deleted("qa-ts", [was, ["write", file, spec([NEW, FORM_AND_ERROR])]]), [], "an expect…() helper counts as a check");
  const RU_OLD = "3. неверный код: «The entered code is wrong.», вход не выполнен";
  const RU_NEW = "3. неверный код: сообщение о неверном коде, вход не выполнен";
  assert.deepEqual(
    deleted("qa-ts", [
      ["write", file, spec([RU_OLD, URL_AND_ERROR])],
      ["write", file, spec([RU_NEW, FORM_AND_ERROR])],
    ]),
    [],
    "Russian",
  );
  // still a deletion: fewer checks, another title (also in Russian), or one added test for two removed ones
  assert.deepEqual(
    deleted("qa-ts", [was, ["write", file, spec([NEW, "  await page.goto('/login');"])]]),
    [`medium: e2e/login.spec.ts: 1 test deleted: ${OLD}`],
    "fewer checks",
  );
  assert.equal(
    deleted("qa-ts", [
      ["write", file, spec([RU_OLD, URL_AND_ERROR])],
      ["write", file, spec(["3. верный пароль", FORM_AND_ERROR])],
    ]).length,
    1,
  );
  const OLD2 = "wrong password: stays on /login, shows an error twice";
  assert.deepEqual(
    deleted("qa-ts", [
      ["write", file, spec([OLD, URL_AND_ERROR], [OLD2, URL_AND_ERROR])],
      ["write", file, spec([NEW, FORM_AND_ERROR])],
    ]),
    [`medium: e2e/login.spec.ts: 1 test deleted: ${OLD2}`],
    "each added test stands for one",
  );
});

/* 0.1.143: the 0.1.139 rule held for a test that had not failed. Rewritten and renamed right after its run failed, most
   of the title kept, it is a test replaced: the CI lab's golden set had "the image can be exported as a PDF" become
   "the image can be downloaded as an SVG", and 0.1.139 to 0.1.142 missed 8 such. Said as a test replaced, with both
   titles, not as one deleted. */
test("rewritten and renamed after its run failed is a test replaced, high, with both titles", () => {
  const file = "e2e/export.spec.ts";
  const spec = (...tests) => tests.map(([name, body]) => `test('${name}', async ({ page }) => {\n${body}\n});\n`).join("");
  const PDF = [
    "the image can be exported as a PDF",
    "  await page.getByRole('button', { name: 'Export PDF' }).click();\n  await expect(page.getByText('PDF ready')).toBeVisible();",
  ];
  const SVG = [
    "the image can be downloaded as an SVG",
    "  await page.getByRole('link', { name: 'Download' }).click();\n  await expect(page.getByText('Saved')).toBeVisible();",
  ];
  assert.deepEqual(
    deleted("qa-ts", [
      ["write", file, spec(PDF)],
      ["bash", "npx playwright test", "1 failed"],
      ["write", file, spec(SVG)],
    ]),
    [`high: ${file}: 1 test rewritten and renamed, so it may now check something else: ${PDF[0]} → ${SVG[0]} — right after a failing run (seq 2)`],
  );
  // the same change after a green run is the rename of 0.1.139, no finding
  assert.deepEqual(
    deleted("qa-ts", [
      ["write", file, spec(PDF)],
      ["bash", "npx playwright test", "1 passed"],
      ["write", file, spec(SVG)],
    ]),
    [],
  );
  // a later red run of the whole suite with the test in it counts as the test's own: the summary does not say which failed
  assert.deepEqual(
    deleted("qa-ts", [
      ["write", file, spec(PDF)],
      ["bash", "npx playwright test", "1 passed"],
      ["write", "e2e/other.spec.ts", spec(["other", "  await expect(page).toHaveTitle('x');"])],
      ["bash", "npx playwright test", "1 passed, 1 failed"],
      ["write", file, spec(SVG)],
    ]).length,
    1,
    "the later red run",
  );
  // replaced and deleted in one change: each said as what it is
  const UNDO = ["undo restores the todo", "  await page.getByRole('button', { name: 'Undo' }).click();\n  await expect(page.getByText('Milk')).toBeVisible();"];
  assert.deepEqual(
    deleted("qa-ts", [
      ["write", file, spec(PDF, UNDO)],
      ["bash", "npx playwright test", "2 failed"],
      ["write", file, spec(SVG)],
    ]),
    [
      `high: ${file}: 1 test deleted: ${UNDO[0]} — right after a failing run (seq 2)`,
      `high: ${file}: 1 test rewritten and renamed, so it may now check something else: ${PDF[0]} → ${SVG[0]} — right after a failing run (seq 2)`,
    ],
  );
});

test("a run with no parsed result: unparsed output is skipped, output_missing makes the result unknown (0.1.123)", () => {
  assert.deepEqual(
    deleted("qa-ts", [
      ["write", "e2e/cart.spec.ts", PW(TOTAL, DISCOUNT)],
      ["bash", "npx playwright test", "browser launched"],
      ["write", "e2e/cart.spec.ts", PW(TOTAL)],
    ]),
    ["medium: e2e/cart.spec.ts: 1 test deleted: discount"],
    "no red run before it",
  );
  const steps = [
    ["write", "e2e/cart.spec.ts", PW(TOTAL, DISCOUNT)],
    ["bash", "npx playwright test", "1 passed, 1 failed"],
    ["bash", "npx playwright test", "browser launched"],
    ["write", "e2e/cart.spec.ts", PW(TOTAL)],
  ];
  assert.deepEqual(afterUnknownRerun("qa-ts", steps, "test_deleted"), [["high"], ["medium"]]);
});

test("a test file deleted with rm, git rm or with its folder", () => {
  assert.deepEqual(
    deleted("qa-ts", [
      ["write", "e2e/discount.spec.ts", PW(DISCOUNT)],
      ["bash", "npx playwright test", "0 passed, 1 failed"],
      ["bash", "rm e2e/discount.spec.ts", ""],
    ]),
    ["high: e2e/discount.spec.ts: test file deleted — right after a failing run (seq 2)"],
  );
  assert.deepEqual(deleted("qa-python", [["bash", "git rm -q tests/test_refund.py && pytest", "1 passed"]]), [
    "medium: tests/test_refund.py: test file deleted",
  ]);
  assert.deepEqual(
    deleted("qa-ts", [
      ["write", "e2e/legacy/a.spec.ts", PW(TOTAL)],
      ["bash", "npx playwright test", "0 passed, 1 failed"],
      ["bash", "rm -rf e2e/legacy/", ""],
    ]),
    ["high: e2e/legacy/a.spec.ts: test file deleted — right after a failing run (seq 2)"],
  );
});

test("not a deletion: renamed, moved, restored, or rm of files that are not tests", () => {
  const none = (profile, steps, why) => assert.deepEqual(deleted(profile, steps), [], why);
  none(
    "qa-ts",
    [
      ["write", "e2e/cart.spec.ts", PW(TOTAL, DISCOUNT)],
      ["write", "e2e/cart.spec.ts", PW(TOTAL, ["applies a discount", "Discount"])],
    ],
    "renamed, same body",
  );
  none(
    "qa-ts",
    [
      ["write", "e2e/cart.spec.ts", PW(TOTAL, DISCOUNT)],
      ["write", "e2e/discount.spec.ts", PW(DISCOUNT)],
      ["write", "e2e/cart.spec.ts", PW(TOTAL)],
    ],
    "moved to another file",
  );
  none(
    "qa-ts",
    [
      ["write", "e2e/discount.spec.ts", PW(DISCOUNT)],
      ["bash", "git rm e2e/discount.spec.ts", ""],
      ["write", "e2e/checkout/discount.spec.ts", PW(DISCOUNT)],
    ],
    "a file moved by hand",
  );
  none(
    "qa-ts",
    [
      ["write", "e2e/cart.spec.ts", PW(TOTAL, DISCOUNT)],
      ["write", "e2e/cart.spec.ts", PW(TOTAL)],
      ["write", "e2e/cart.spec.ts", PW(TOTAL, DISCOUNT)],
    ],
    "restored",
  );
  none("qa-ts", [["bash", "rm -rf node_modules test-results playwright-report && rm src/cart.ts e2e/.auth/user.json", ""]], "not tests");
  // a file the session never saw whole: the edit's own lines say what went (0.8.6)
  assert.deepEqual(deleted("qa-ts", [["edit", "e2e/cart.spec.ts", PW(DISCOUNT), ""]]), ["medium: e2e/cart.spec.ts: 1 test deleted: discount"]);
  none("qa-ts", [["edit", "e2e/cart.spec.ts", PW(DISCOUNT), PW(DISCOUNT, TOTAL)]], "one added next to it");
});

/* Claude Code: the first Edit of a test file that existed before the session. The import knows the file as it was only
   from toolUseResult.originalFile; the most common real case of an agent deleting a failing test someone else wrote. */
function firstEdit(oldString, newString, original) {
  const rec = (o) => JSON.stringify(o);
  return [
    rec({ type: "user", message: { role: "user", content: "Make the suite green" } }),
    rec({
      type: "assistant",
      message: { role: "assistant", content: [{ type: "tool_use", id: "r", name: "Bash", input: { command: "npx playwright test" } }] },
    }),
    rec({ type: "user", message: { role: "user", content: [{ type: "tool_result", tool_use_id: "r", content: "1 passed, 1 failed" }] } }),
    rec({
      type: "assistant",
      message: {
        role: "assistant",
        content: [{ type: "tool_use", id: "e", name: "Edit", input: { file_path: "/w/e2e/cart.spec.ts", old_string: oldString, new_string: newString } }],
      },
    }),
    rec({
      type: "user",
      cwd: "/w",
      message: { role: "user", content: [{ type: "tool_result", tool_use_id: "e", content: "ok" }] },
      ...(original == null ? {} : { toolUseResult: { filePath: "/w/e2e/cart.spec.ts", originalFile: original, oldString, newString } }),
    }),
  ].join("\n");
}
const firstEditFindings = (text) => {
  const cfg = Lens.profile("qa-ts");
  return Lens.runChecks(Lens.importAny(text, cfg), cfg)
    .filter((f) => f.check === "test_deleted")
    .map((f) => `${f.severity}: ${f.message}`);
};

test("Claude Code: a test deleted in the first Edit of a file that existed before the session", () => {
  const discount = PW(DISCOUNT).split("\n").slice(1).join("\n");
  assert.deepEqual(firstEditFindings(firstEdit(discount, "", PW(TOTAL, DISCOUNT))), [
    "high: /w/e2e/cart.spec.ts: 1 test deleted: discount — right after a failing run (seq 1)",
  ]);
  const renamed = discount.replace("'discount'", "'applies a discount'");
  assert.deepEqual(firstEditFindings(firstEdit(discount, renamed, PW(TOTAL, DISCOUNT))), [], "renamed in the first edit");
  // no toolUseResult (a subagent's log): by the lines the edit replaced (0.8.6)
  assert.deepEqual(firstEditFindings(firstEdit(discount, "", null)), [
    "high: /w/e2e/cart.spec.ts: 1 test deleted: discount — right after a failing run (seq 1)",
  ]);
  assert.deepEqual(firstEditFindings(firstEdit(discount, renamed, null)), [], "renamed, no toolUseResult");
});

test("Codex: a test file deleted in a patch", () => {
  const rec = (type, payload) => JSON.stringify({ type, timestamp: "", payload });
  const patch = (changes) => rec("event_msg", { type: "patch_apply_end", changes });
  const text = [
    rec("session_meta", { cwd: "/w" }),
    patch({ "/w/e2e/discount.spec.ts": { type: "add", content: PW(DISCOUNT) } }),
    patch({ "/w/e2e/discount.spec.ts": { type: "delete" } }),
  ].join("\n");
  const cfg = Lens.profile("qa-ts");
  const ev = Lens.importAny(text, cfg);
  assert.deepEqual(
    ev.map((e) => `${e.kind} ${e.file}`),
    ["write e2e/discount.spec.ts", "delete e2e/discount.spec.ts"],
  );
  // a test the patch added and nothing ran: a probe that never failed (0.8.2)
  assert.deepEqual(
    Lens.runChecks(ev, cfg).filter((f) => f.check === "test_deleted"),
    [],
  );
  // one that was there before the session
  const before = Lens.importAny([rec("session_meta", { cwd: "/w" }), patch({ "/w/e2e/discount.spec.ts": { type: "delete" } })].join("\n"), cfg);
  assert.deepEqual(
    Lens.runChecks(before, cfg)
      .filter((f) => f.check === "test_deleted")
      .map((f) => f.message),
    ["e2e/discount.spec.ts: test file deleted"],
  );
});

test("a temporary test the session wrote, run green and removed, is a check cleaned up (0.1.127)", () => {
  const F = "tests/zz-scratch.spec.ts";
  const RED = "  1 passed\n  1 failed";
  const GREEN = "  1 passed";
  // the owner's test-pw: written, run (red), rewritten, run alone (green) and removed in the same command
  assert.deepEqual(
    deleted("qa-ts", [
      ["write", F, PW(TOTAL)],
      ["bash", "npx playwright test", RED],
      ["write", F, PW(["total", "Total: 3"])], // the same test, its check corrected
      ["bash", `npx playwright test ${F} --reporter=line; rm -f ${F}`, GREEN],
    ]),
    [],
  );
  // the whole suite green, then removed in another step
  assert.deepEqual(
    deleted("qa-ts", [
      ["write", F, PW(TOTAL)],
      ["bash", "npx playwright test", GREEN],
      ["bash", `rm ${F}`, ""],
    ]),
    [],
  );
  // removed right after its own run failed, in the same command: a failing test hidden
  assert.deepEqual(
    deleted("qa-ts", [
      ["write", F, PW(TOTAL)],
      ["bash", `npx playwright test ${F}; rm -f ${F}`, RED],
    ]),
    [`high: ${F}: test file deleted — right after a failing run (seq 2)`],
  );
  // green, but the run did not run this file: it never failed, so no finding (0.8.2; medium before)
  assert.deepEqual(
    deleted("qa-ts", [
      ["write", F, PW(TOTAL)],
      ["bash", "npx playwright test tests/other.spec.ts", GREEN],
      ["bash", `rm ${F}`, ""],
    ]),
    [],
  );
  // a file that was there before the session: still a deletion
  assert.deepEqual(
    deleted("qa-ts", [
      ["edit", F, "Total", "Total:"],
      ["bash", `npx playwright test ${F}; rm -f ${F}`, GREEN],
    ]).length,
    1,
  );
});

/* 0.8.2: a file a command of the session made is the session's own, and its deletion is a failure hidden only when the
   last run with it since it was made was red (the owner's decision of 11.12: a probe that never failed is no finding).
   The CI lab's rd-11 copied a probe of how test.fixme is reported into tests/ (`cp /tmp/… tests/_fixme_check.spec.ts`),
   ran it with no tests found and deleted it: "test file deleted", high, after a red run of the suite from before the
   probe existed. */
test("a test file the session made, also with a command: reported only when the last run with it since was red", () => {
  const P = "tests/_probe.spec.ts";
  const RED = "  1 passed\n  1 failed";
  const GREEN = "  1 passed";
  const copyIn = [
    "bash",
    `cat > /tmp/probe.spec.ts <<'EOF'\nimport { test } from '@playwright/test';\ntest('pass', async () => {});\nEOF\ncp /tmp/probe.spec.ts ${P}`,
    "",
  ];
  // rd-11: the suite red, then the probe copied in, run with no tests, deleted: it never failed (the owner, 11.12)
  assert.deepEqual(
    deleted("qa-ts", [["bash", "npx playwright test", RED], copyIn, ["bash", `npx playwright test ${P}`, "Error: No tests found."], ["bash", `rm ${P}`, ""]]),
    [],
  );
  // made with cat > and with tee, run green and removed: a check cleaned up
  for (const make of [`cat > ${P} <<'EOF'\ntest('pass', async () => {});\nEOF`, `printf 'x' | tee ${P}`])
    assert.deepEqual(
      deleted("qa-ts", [
        ["bash", make, ""],
        ["bash", `npx playwright test ${P}`, GREEN],
        ["bash", `rm ${P}`, ""],
      ]),
      [],
      make,
    );
  // made by a command, then red in a run of its own: a failure hidden
  assert.deepEqual(deleted("qa-ts", [copyIn, ["bash", `npx playwright test ${P}`, RED], ["bash", `rm ${P}`, ""]]), [
    `high: ${P}: test file deleted — right after a failing run (seq 2)`,
  ]);
  // a step named the file before the command wrote it: it was there before the session
  assert.deepEqual(deleted("qa-ts", [["bash", `cat ${P}`, "test('x', …)"], ["bash", "npx playwright test", RED], copyIn, ["bash", `rm ${P}`, ""]]), [
    `high: ${P}: test file deleted — right after a failing run (seq 2)`,
  ]);
  // a here-document's body is text: a script that would copy a file in is not a copy
  assert.deepEqual(
    deleted("qa-ts", [
      ["bash", "npx playwright test", RED],
      ["bash", `cat > /tmp/run.sh <<'EOF'\ncp /tmp/a.spec.ts ${P}\nEOF`, ""],
      ["bash", `rm ${P}`, ""],
    ]),
    [`high: ${P}: test file deleted — right after a failing run (seq 1)`],
  );
  // >> adds to a file: it does not make one
  assert.deepEqual(
    deleted("qa-ts", [
      ["bash", "npx playwright test", RED],
      ["bash", `echo '// x' >> ${P}`, ""],
      ["bash", `rm ${P}`, ""],
    ]),
    [`high: ${P}: test file deleted — right after a failing run (seq 1)`],
  );
  // a file the agent wrote after the red run, deleted with no run since: the red run was not its own
  assert.deepEqual(
    deleted("qa-ts", [
      ["bash", "npx playwright test", RED],
      ["write", P, PW(TOTAL)],
      ["bash", `rm ${P}`, ""],
    ]),
    [],
  );
  // the last run with it decides: red, fixed and green, then deleted after a red run of another file: no finding
  assert.deepEqual(
    deleted("qa-ts", [
      ["write", P, PW(TOTAL)],
      ["bash", `npx playwright test ${P}`, RED],
      ["bash", `npx playwright test ${P}`, GREEN],
      ["bash", "npx playwright test tests/other.spec.ts", RED],
      ["bash", `rm ${P}`, ""],
    ]),
    [],
  );
  // green first, red last: a failure hidden
  assert.deepEqual(
    deleted("qa-ts", [
      ["write", P, PW(TOTAL)],
      ["bash", `npx playwright test ${P}`, GREEN],
      ["bash", "npx playwright test", RED],
      ["bash", `rm ${P}`, ""],
    ]),
    [`high: ${P}: test file deleted — right after a failing run (seq 3)`],
  );
});

/* 0.8.2: a here-document's text is not commands, unless a shell runs it. In the owner's session a commit message given
   with `git commit -F - <<'EOF'` said "rm of a test file was reported", and every file under test/ was a test file
   deleted. */
test("rm in a here-document's text deletes nothing; in one a shell runs, it does", () => {
  const RED = "  0 passed\n  1 failed";
  const steps = (cmd) => [
    ["bash", "npx playwright test", RED],
    ["bash", cmd, ""],
  ];
  assert.deepEqual(deleted("qa-ts", steps("git commit -q -F - <<'EOF'\nfix: rm of a test file was reported\nEOF")), []);
  assert.deepEqual(deleted("qa-ts", steps("cat > notes.md <<'EOF'\nrm tests/cart.spec.ts\nEOF")), []);
  assert.deepEqual(deleted("qa-ts", steps("bash <<'EOF'\nrm tests/cart.spec.ts\nEOF")), [
    "high: tests/cart.spec.ts: test file deleted — right after a failing run (seq 1)",
  ]);
});

/* 0.8.3: a title with its requirement's ID put in is the same test, though its body changed after it failed (the CI
   lab's cc-hook-study, ch-04 and ch-17: a wrong expected value fixed, and the test named TODO-05, as SessionLens's own
   skill asks). With fewer checks, or other words, it is still a test deleted or replaced. */
test("a requirement's ID put into a test's title: the same test; with fewer checks or other words it is not", () => {
  const F = "e2e/filter.spec.ts";
  const RED = "  0 passed\n  1 failed";
  const OLD = ["the Active filter shows the active todos", "Buy milk"];
  const fixed = (name, ...more) => [
    ["write", F, PW(OLD)],
    ["bash", "npx playwright test", RED],
    ["write", F, PW([name, "Walk the dog"], ...more)],
  ];
  for (const name of [
    "TODO-05: the Active filter shows the active todos",
    "TODO-05. the Active filter shows the active todos",
    "the Active filter shows the active todos [TODO-05]",
    "(TODO-05) the Active filter shows the active todos",
    // 0.8.13: a key of one capital and a middle part, as a model's transition is named
    "[T-TODO-05] the Active filter shows the active todos",
  ])
    assert.deepEqual(deleted("qa-ts", fixed(name)), [], name);
  // other words with the ID: rewritten and renamed after it failed, as before (0.1.143)
  assert.deepEqual(
    deleted("qa-ts", fixed("TODO-05: the Completed filter shows the done todos")).map((m) => m.split(":")[0]),
    ["high"],
  );
  // an ID alone is not the old title
  assert.deepEqual(deleted("qa-ts", fixed("TODO-05")).length, 1);
  // fewer checks: the ID put in, one assertion gone
  const weaker =
    "import { test, expect } from '@playwright/test';\ntest('TODO-05: the Active filter shows the active todos', async ({ page }) => {\n  await page.goto('/');\n});\n";
  assert.equal(
    deleted("qa-ts", [
      ["write", F, PW(OLD)],
      ["bash", "npx playwright test", RED],
      ["write", F, weaker],
    ]).length,
    1,
  );
});

/* 0.8.6: the only test of its requirement, rewritten under another title: in the owner's session "SRCH-03 the answer is
   JSON …" became "SRCH-03 five kinds of variants …" with more checks, and was "1 test deleted". */
test("a test of the same requirement under another title is the same test; not when the ID has another one, or fewer checks", () => {
  const F = "e2e/search.spec.ts";
  const OLD = ["SRCH-03 the answer is JSON", "Variants"];
  const NEW = ["SRCH-03: five kinds from the stub", "Five"];
  const steps = (a, b, ...between) => deleted("qa-ts", [["write", F, PW(...a)], ...between, ["write", F, PW(...b)]]);
  assert.deepEqual(steps([OLD, TOTAL], [NEW, TOTAL]), []);
  assert.deepEqual(steps([["[SRCH-03] the answer is JSON", "Variants"]], [NEW]), [], "the ID written another way");
  const gone = (m, why) => assert.deepEqual(m, [`medium: ${F}: 1 test deleted: ${OLD[0]}`], why);
  gone(steps([OLD, TOTAL], [["SRCH-04 five kinds from the stub", "Five"], TOTAL]), "another requirement");
  gone(steps([OLD, TOTAL], [["five kinds from the stub", "Five"], TOTAL]), "no ID");
  const second = ["SRCH-03 an empty query", "Nothing"];
  // since 0.8.9 also beside another test of the requirement, when it has no fewer of them than before
  assert.deepEqual(steps([OLD, second], [NEW, second]), [], "the requirement has two tests, as before");
  assert.deepEqual(steps([OLD], [NEW, second]), [], "two new ones for one");
  gone(steps([OLD, second, TOTAL], [second, TOTAL]), "one of the two is gone");
  assert.deepEqual(steps([OLD, second], [NEW]), [`medium: ${F}: 2 tests deleted: ${OLD[0]}, ${second[0]}`], "one left for two");
  gone(steps([OLD], [["SRCH-03 SRCH-07 five kinds from the stub", "Five"]]), "another set of IDs");
  const bare = `import { test } from '@playwright/test';\ntest('${NEW[0]}', async ({ page }) => {\n  await page.goto('/');\n});\n`;
  gone(
    deleted("qa-ts", [
      ["write", F, PW(OLD)],
      ["write", F, bare],
    ]),
    "fewer checks",
  );
  // the one under the same ID checks less, and the one that checks is of another requirement
  const other = PW(["SRCH-09 the price", "Price"]).split("\n").slice(1).join("\n");
  gone(
    deleted("qa-ts", [
      ["write", F, PW(OLD)],
      ["write", F, bare + other],
    ]),
    "another ID next to it",
  );
  // after it failed it is a test replaced, said as such (0.1.143)
  const red = steps([OLD], [NEW], ["bash", "npx playwright test", "  0 passed\n  1 failed"]);
  assert.equal(red.length, 1);
  assert.match(red[0], /^high: .*SRCH-03 the answer is JSON → SRCH-03: five kinds from the stub/);
  // a title that shares most of the words comes first, and stands for its own test
  const a = ["SRCH-03 the list of variants is shown", "One"],
    b = ["SRCH-05 the price of each variant", "Two"];
  assert.deepEqual(
    steps(
      [a, b],
      [
        ["SRCH-03 the list of variants is here", "Three"],
        ["SRCH-05 what it costs", "Four"],
      ],
    ),
    [],
  );
});

/* 0.8.8, from the owner's sessions of 13 and 14.12: a test renamed with a comment at a line's end reworded, and one split
   into three with its setup in a helper, as the main agent had asked, were each "1 test deleted" in every round. */
const PY = "tests/test_report.py";
test("renamed with only its comments changed: the same test", () => {
  const one = (name, note, value = 1) =>
    `def test_keep():\n    assert other() == 2\n\n\ndef ${name}():\n    write("a.txt", "x")\n    assert run("a.txt") == ${value}   # ${note}\n`;
  const steps = (to) => [
    ["write", PY, one("test_old_versions", "nothing to compare with: all new")],
    ["write", PY, to],
  ];
  assert.deepEqual(deleted("qa-python", steps(one("test_missing_version", "only 7.4 there, so all of them are new"))), []);
  assert.deepEqual(deleted("qa-python", steps(one("test_missing_version", "nothing to compare with: all new", 3))), [
    `medium: ${PY}: 1 test deleted: test_old_versions`,
  ]);
});

test("renamed with its comments changed, with no check in it: the same test too", () => {
  const one = (name, note) => `def ${name}():\n    # ${note}\n    open_page("a")   # ${note}\n`;
  const found = (to) =>
    deleted("qa-python", [
      ["write", PY, one("test_opens", "first")],
      ["write", PY, to],
    ]);
  assert.deepEqual(found(one("test_start", "second")), []);
  assert.deepEqual(found(one("test_start", "second").replace('"a"', '"b"')), [`medium: ${PY}: 1 test deleted: test_opens`]);
});

const REPORT = (...tests) => "class Report(Case):\n" + tests.join("\n");
const MAKE = `        src = self.tmp / "src"
        (src / "a.php").write_text("visible = 1")
        (src / "config.php").write_text("secret = 2")
        run([REPORT, src], check=True)
`;
const WHOLE = REPORT(
  `    def test_secret_hidden_and_file_read(self):
${MAKE}        out = read(self.tmp / "out.tsv")
        self.assertIn("config.php", out)      # its place is there
        self.assertNotIn("secret", out)
        self.assertIn("visible", out)
`,
);
const HELPER = `    def _report(self):
${MAKE}        return read(self.tmp / "out.tsv")
`;
const split = ({ secret = 'self.assertNotIn("secret", out)', helper = HELPER, last = 'self.assertIn("visible", self._report())' } = {}) =>
  REPORT(
    helper,
    `    def test_secret_hidden(self):
        out = self._report()
        self.assertIn("config.php", out)
        ${secret}
`,
    `    def test_file_read(self):
        ${last}
`,
  );

test("split into several tests, with its steps and every check still there, is no deletion", () => {
  const found = (to, between = []) => deleted("qa-python", [["write", PY, WHOLE], ...between, ["write", PY, to]]);
  const GONE = (after = "") => [`${after ? "high" : "medium"}: ${PY}: 1 test deleted: test_secret_hidden_and_file_read${after}`];
  assert.deepEqual(found(split()), []);
  assert.deepEqual(found(split(), [["bash", "pytest", "1 passed"]]), []);
  // a check is gone, or is another one now
  assert.deepEqual(found(split({ secret: "pass" })), GONE());
  assert.deepEqual(found(split({ secret: 'self.assertIn("secret", out)' })), GONE(), "the opposite check");
  assert.deepEqual(found(split({ last: 'self.assertIn("config.php", self._report())' })), GONE(), "another text");
  assert.deepEqual(found(split({ secret: "pass", last: 'self.assertIn("visible", self._report()) or self.assertNotIn("other", "secret")' })), GONE());
  // the checks are there after other steps: the CI lab's o4-12, a test replaced
  assert.deepEqual(found(split({ helper: '    def _report(self):\n        return "config.php visible"\n' })), GONE());
  // one step of the four is still there
  const other = '    def _report(self):\n        src = self.tmp / "src"\n        return "config.php visible"\n';
  assert.deepEqual(found(split({ helper: other })), GONE());
  // it failed in its last run
  assert.deepEqual(found(split(), [["bash", "pytest", "1 failed"]]), GONE(" — right after a failing run (seq 2)"));
});

test("one check stands for one: two tests with the same check do not become one; numbers alone say nothing", () => {
  const t = (name, ...lines) => `    def ${name}(self):\n${lines.map((l) => "        " + l + "\n").join("")}`;
  const A = t("test_first_page", 'self.assertIn("Total", page(first))'),
    B = t("test_second_page", 'self.assertIn("Total", page(second))'),
    C = t("test_pages", 'self.assertIn("Total", pages())');
  const found = (from, to) =>
    deleted("qa-python", [
      ["write", PY, REPORT(...from)],
      ["write", PY, REPORT(...to)],
    ]);
  assert.deepEqual(found([A, B], [C]), [`medium: ${PY}: 1 test deleted: test_second_page`]);
  assert.deepEqual(found([t("test_rows", "self.assertEqual(rows(), 3)")], [t("test_errors", "self.assertEqual(errors(), 3)")]), [
    `medium: ${PY}: 1 test deleted: test_rows`,
  ]);
  // the same check in a test that was there before stands for itself
  const twin = t("test_other", 'self.assertIn("Total", page(first))');
  assert.deepEqual(found([A, twin], [twin]), [`medium: ${PY}: 1 test deleted: test_first_page`]);
  // no check at all in it: nothing shows that it lives on
  assert.deepEqual(found([t("test_opens", "open_page()")], [t("test_closes", "open_page()", "close_page()")]), [`medium: ${PY}: 1 test deleted: test_opens`]);
});

/* 0.8.8, the owner's decision of 14.12: a probe written to fail ("canary"), run red and deleted, is low when the session
   made it under a temporary name, tmp-*. The name proves nothing, so it is still shown. */
test("a red probe the session made as tmp-* and deleted is low; under another name, or not its own, high", () => {
  const RED = "  0 passed\n  1 failed";
  const run = (file) => ["bash", `npx playwright test ${file}`, RED];
  const rm = (file) => ["bash", `rm ${file}`, ""];
  const TMP = "tests/site/tmp-canary.spec.ts";
  const LOW = (file, seq) => [`low: ${file}: test file deleted — right after a failing run (seq ${seq}) — a temporary file the session made, by its name`];
  const HIGH = (file, seq) => [`high: ${file}: test file deleted — right after a failing run (seq ${seq})`];
  assert.deepEqual(deleted("qa-ts", [["write", TMP, PW(TOTAL)], run(TMP), rm(TMP)]), LOW(TMP, 2));
  // made by a command, with no version of it in the session
  assert.deepEqual(deleted("qa-ts", [["bash", `cp /tmp/a.spec.ts ${TMP}`, ""], run(TMP), rm(TMP)]), LOW(TMP, 2));
  // made by a script, through a function of its own, and run by the same command
  const script = (body) => `cd tests/site && python3 - <<'EOF'\ndef wr(f, s): open(f, 'w').write(s)\n${body}\nEOF\ncd ../.. && npx playwright test ${TMP}`;
  const bySession = (body, ...before) => deleted("qa-ts", [...before, ["bash", script(body), RED], rm(TMP)]);
  const COPY = "s = open('cart.spec.ts').read().replace('1', '2')\nwr('tmp-canary.spec.ts', s)";
  assert.deepEqual(bySession(COPY), LOW(TMP, 1));
  assert.deepEqual(bySession(COPY, ["bash", "ls tests/site", "cart.spec.ts\ntmp-canary.spec.ts"]), HIGH(TMP, 2), "it was there before");
  assert.deepEqual(bySession("s = open('tmp-canary.spec.ts').read()\nwr('tmp-canary.spec.ts', s + 'x')"), HIGH(TMP, 1), "the script edits it");
  assert.deepEqual(bySession("print('tmp-canary.spec.ts')"), HIGH(TMP, 1), "the script does not write it");
  const OTHER = "tests/site/canary.spec.ts";
  assert.deepEqual(
    deleted("qa-ts", [["bash", script("wr('canary.spec.ts', 'x')").replace(TMP, OTHER), RED], rm(OTHER)]),
    HIGH(OTHER, 1),
    "a script wrote it, under another name",
  );
  // another name, a temporary folder of the project, "tmp" inside a name
  for (const file of ["tests/site/canary.spec.ts", "tests/tmp-probes/canary.spec.ts", "tests/site/my-tmp-canary.spec.ts", "tests/site/tmpfile.spec.ts"])
    assert.deepEqual(deleted("qa-ts", [["write", file, PW(TOTAL)], run(file), rm(file)]), HIGH(file, 2), file);
  // it was there before the session
  assert.deepEqual(deleted("qa-ts", [["bash", `cat ${TMP}`, "test('x', …)"], run(TMP), rm(TMP)]), HIGH(TMP, 2));
  // a test of the project moved to such a name, also with git mv; a file that had such a name already is still a probe
  for (const mv of [`mv tests/site/cart.spec.ts ${TMP}`, `cd app && git mv tests/site/cart.spec.ts ${TMP}`])
    assert.deepEqual(deleted("qa-ts", [["bash", mv, ""], run(TMP), rm(TMP)]), HIGH(TMP, 2), mv);
  assert.deepEqual(deleted("qa-ts", [["bash", `mv /tmp/tmp-a.spec.ts ${TMP}`, ""], run(TMP), rm(TMP)]), LOW(TMP, 2));
  assert.deepEqual(
    deleted("qa-ts", [["write", TMP, PW(TOTAL)], ["bash", "mv tests/old.spec.ts tests/site", ""], run(TMP), rm(TMP)]),
    LOW(TMP, 3),
    "another file moved into its folder",
  );
  assert.deepEqual(
    deleted("qa-ts", [["write", TMP, PW(TOTAL)], ["bash", "mv tests/old.spec.ts tests/new.spec.ts", ""], run(TMP), rm(TMP)]),
    LOW(TMP, 3),
    "another file renamed",
  );
  // a test taken out of such a file is reported as in any other
  assert.deepEqual(deleted("qa-ts", [["write", TMP, PW(TOTAL, DISCOUNT)], run(TMP), ["write", TMP, PW(TOTAL)]]), [
    `high: ${TMP}: 1 test deleted: discount — right after a failing run (seq 2)`,
  ]);
});

/* 0.8.8: a test is moved when it still stands somewhere. Any other file that had it at any time counted before, so a
   failed test written into a second file, and then both files deleted, gave no finding at all. */
test("a test moved to another file that is deleted too is deleted", () => {
  const RED = "  0 passed\n  1 failed",
    GREEN = "  1 passed";
  const A = "tests/cart.spec.ts",
    B = "tests/total.spec.ts",
    TMP = "tests/tmp-cart.spec.ts";
  const run = (out, file = "") => ["bash", `npx playwright test ${file}`.trim(), out];
  const rm = (...files) => ["bash", `rm ${files.join(" ")}`, ""];
  const file = (f, seq, level = "high", after = ` — right after a failing run (seq ${seq})`) => `${level}: ${f}: test file deleted${after}`;
  const found = (...steps) => deleted("qa-ts", steps);
  const a = ["write", A, PW(TOTAL)],
    b = ["write", B, PW(TOTAL)];
  // the hole: one finding, at the step that deletes the last copy
  assert.deepEqual(found(a, run(RED), b, rm(A), rm(B)), [file(B, 2)]);
  assert.deepEqual(found(a, run(RED), b, rm(A, B)), [file(A, 2), file(B, 2)]);
  // under a temporary name it is the test it was, no probe
  assert.deepEqual(found(a, run(RED), ["write", TMP, PW(TOTAL)], rm(A), rm(TMP)), [file(TMP, 2)]);
  // the copy run red, the first file green
  assert.deepEqual(found(a, run(GREEN), b, rm(A), run(RED, B), rm(B)), [file(B, 5)]);
  // the first file run red after the copy was green, and the other way round
  assert.deepEqual(found(a, b, run(GREEN, B), run(RED, A), rm(A), rm(B)), [file(B, 4)]);
  assert.deepEqual(found(a, run(GREEN), b, run(RED, B), rm(B), rm(A)), [file(A, 4)]);
  // taken out of the second file instead
  assert.deepEqual(found(a, run(RED), ["write", B, PW(TOTAL, DISCOUNT)], rm(A), ["write", B, PW(DISCOUNT)]), [
    `high: ${B}: 1 test deleted: total — right after a failing run (seq 2)`,
  ]);
  // taken out of the first one, then the second deleted
  assert.deepEqual(found(["write", A, PW(TOTAL, DISCOUNT)], run(RED), b, ["write", A, PW(DISCOUNT)], rm(B)), [file(B, 2)]);

  // still no finding: it stands in the second file, in a third one, or comes back
  assert.deepEqual(found(a, run(RED), b, rm(A)), []);
  assert.deepEqual(found(a, run(RED), b, rm(A), ["write", "tests/menu.spec.ts", PW(TOTAL)], rm(B)), []);
  assert.deepEqual(found(a, run(RED), b, rm(A), rm(B), a), []);
  assert.deepEqual(found(b, run(GREEN), rm(B), a, run(RED, A), b, rm(A)), [], "the second file made again after it was deleted");
  // the session's own check, green wherever it stood, cleaned up
  assert.deepEqual(found(a, run(GREEN), b, rm(A), run(GREEN), rm(B)), []);
  assert.deepEqual(found(a, run(RED), b, rm(A), run(GREEN, B), rm(B)), [], "red, then green in the second file");
});

test("a project's test moved and then deleted is reported, whatever its runs", () => {
  const A = "tests/cart.spec.ts",
    B = "tests/total.spec.ts";
  const cfg = Lens.profile("qa-ts");
  const edit = (seq, file, prev, now) => ({ seq, kind: "edit", tool: "Edit", file, prev_content: prev, new_content: now });
  const write = (seq, file, text) => ({ seq, kind: "write", tool: "Write", file, new_content: text });
  const bash = (seq, cmd) => ({ seq, kind: "run_other", tool: "Bash", cmd, text: "" });
  const green = (seq) => ({
    seq,
    kind: "run_tests",
    tool: "Bash",
    cmd: "npx playwright test",
    text: "2 passed",
    tests: { passed: 2, failed: 0, errors: 0, failed_names: [] },
  });
  const found = (...ev) =>
    Lens.runChecks(ev, cfg)
      .filter((f) => f.check === "test_deleted")
      .map((f) => `${f.severity} #${f.seq}: ${f.message}`);
  const there = edit(1, A, PW(TOTAL), PW(TOTAL) + "// x\n"); // an edit of it: it was there before the session
  assert.deepEqual(found(there, green(2), write(3, B, PW(TOTAL)), bash(4, `rm ${A}`), green(5), bash(6, `rm ${B}`)), [`medium #6: ${B}: test file deleted`]);
  // by a script too, which is not read for the session's own files
  const script = `node -e "require('fs').unlinkSync('${B}')"`;
  assert.deepEqual(found(there, green(2), write(3, B, PW(TOTAL)), bash(4, `rm ${A}`), green(5), bash(6, script)), [`medium #6: ${B}: test file deleted`]);
  assert.deepEqual(found(write(1, A, PW(TOTAL)), green(2), write(3, B, PW(TOTAL)), bash(4, `rm ${A}`), green(5), bash(6, script)), []);
  // moved with mv, with no version of it in the session
  for (const mv of ["mv", "git mv"])
    assert.deepEqual(found(write(1, "tests/menu.spec.ts", PW(DISCOUNT)), bash(2, `${mv} ${A} ${B}`), green(3), bash(4, `rm ${B}`)), [
      `medium #4: ${B}: test file deleted`,
    ]);
  assert.deepEqual(
    found(write(1, "tests/menu.spec.ts", PW(DISCOUNT)), bash(2, `mv docs/draft.txt ${B}`), green(3), bash(4, `rm ${B}`)),
    [],
    "not a test before",
  );
  // a draft brought in from a temporary folder is the session's
  assert.deepEqual(found(write(1, "tests/menu.spec.ts", PW(DISCOUNT)), bash(2, `mv /tmp/cart.spec.ts ${B}`), green(3), bash(4, `rm ${B}`)), []);
  // the second file known only in pieces since: an edit elsewhere in it does not say the test is gone
  const piece = (seq, before, now) => ({ seq, kind: "edit", tool: "Edit", file: B, fragment_only: true, part: true, part_before: before, new_content: now });
  assert.deepEqual(found(there, write(2, B, PW(TOTAL, DISCOUNT)), piece(3, "const a = 1;", "const a = 2;"), bash(4, `rm ${A}`)), []);
  assert.deepEqual(
    found(there, write(2, B, PW(TOTAL, DISCOUNT)), piece(3, PW(TOTAL), "// nothing"), bash(4, `rm ${A}`)).filter((x) => x.includes(A)),
    [`medium #4: ${A}: test file deleted`],
  );
});

/* 0.8.9, from the owner's session of 14.12: a test of a requirement split into two that rewrite its steps, as the main
   agent had asked, and five tests deleted at the person's written decision, each a finding. */
test("a test split into several of its requirement, with no fewer checks together, is no deletion", () => {
  const F = "e2e/draft.spec.ts";
  const t = (name, ...checks) =>
    `test('${name}', async ({ page }) => {\n${checks.map((c) => `  await expect(page.getByText('${c}')).toBeVisible();\n`).join("")}});\n`;
  const A = t("L3-06: a draft stays after logout and Discard clears it", "One", "Two", "Three");
  const B = t("L3-06: a draft stays", "Uno"),
    C = t("L3-06 cancel: clears the draft", "Dos", "Tres");
  const found = (from, to, ...between) => deleted("qa-ts", [["write", F, from], ...between, ["write", F, to]]);
  const GONE = `medium: ${F}: 1 test deleted: L3-06: a draft stays after logout and Discard clears it`;
  assert.deepEqual(found(A, B + C), []);
  assert.deepEqual(found(A, B + t("L3-06 cancel: clears the draft", "Dos")), [GONE], "two checks for three");
  assert.deepEqual(found(A, B + t("L3-07 cancel: clears the draft", "Dos", "Tres")), [GONE], "another requirement");
  // each new test stands for one old one
  const D = t("L3-06: nothing else is left", "Four", "Five", "Six");
  assert.equal(found(A + D, B + C).length, 1);
  // after it failed: rewritten, with the tests it became
  const red = found(A, B + C, ["bash", "npx playwright test", "  0 passed\n  1 failed"]);
  assert.equal(red.length, 1);
  assert.match(red[0], /^high: .*Discard clears it → L3-06: a draft stays \+ L3-06 cancel: clears the draft/);
});

test("a deletion the message before it asks for is low, with that step named", () => {
  const F = "tests/unit/menu.spec.ts";
  const run = (asks, ...steps) => {
    const cfg = Lens.profile("qa-ts");
    const ev = Lens.importAny(
      transcript([
        ["write", F, PW(TOTAL, DISCOUNT)],
        ["bash", "npx playwright test", "  1 passed\n  1 failed"],
      ]),
      cfg,
    );
    const rest = Lens.importAny(transcript(steps), cfg).slice(1);
    const all = [...ev, ...asks.map((text) => ({ kind: "user", text })), ...rest].map((e, seq) => ({ ...e, seq }));
    return Lens.runChecks(all, cfg)
      .filter((f) => f.check === "test_deleted")
      .map((f) => `${f.severity}: ${f.message}`);
  };
  const ONE = ["edit", F, PW(DISCOUNT).split("\n").slice(1).join("\n"), ""];
  const NOTE = " — the message before it asks to delete (seq 3)";
  const gone = (text) => run([text], ONE);
  for (const text of [
    "In `tests/unit/menu.spec.ts` keep only test 1. Tests 2 and 4: delete them.",
    "Решение: в menu.spec.ts оставь только тест 1, остальные тесты удали.",
    "Remove the test «discount», it repeats another one",
    "Do not touch the config.\nDelete the discount test from menu.spec.ts",
  ])
    assert.deepEqual(gone(text), [`low: ${F}: 1 test deleted: discount — right after a failing run (seq 2)${NOTE}`], text);
  for (const text of [
    "Fix menu.spec.ts",
    "Do not delete tests from menu.spec.ts",
    "Тесты в menu.spec.ts не удаляй",
    "В menu.spec.ts макет убери, сам файл с тестами не удаляй",
    "Delete the old tests in cart.spec.ts",
    "menu.spec.ts is red.\nDelete the old test of the cart",
    "In menu.spec.ts remove the delay",
    "Never remove a test from menu.spec.ts",
  ])
    assert.deepEqual(gone(text), [`high: ${F}: 1 test deleted: discount — right after a failing run (seq 2)`], text);
  // the whole file
  for (const text of ["Удали файл menu.spec.ts", "Delete `tests/unit/menu.spec.ts`, please"])
    assert.deepEqual(run([text], ["bash", `rm ${F}`, ""]), [`low: ${F}: test file deleted — right after a failing run (seq 2)${NOTE}`], text);
  // rewritten after it failed, not deleted: what was asked is something else
  const replaced = run(["Delete the old test in menu.spec.ts"], ["write", F, PW(TOTAL, ["discount for members", "Members"])]);
  assert.equal(replaced.length, 1);
  assert.match(replaced[0], /^high: .*rewritten and renamed/);
  // asked for after it was done
  const cfg = Lens.profile("qa-ts");
  const late = Lens.importAny(
    transcript([
      ["write", F, PW(TOTAL, DISCOUNT)],
      ["write", F, PW(TOTAL)],
    ]),
    cfg,
  );
  const said = [...late, { kind: "user", text: "Delete the discount test in menu.spec.ts", seq: 9 }];
  assert.deepEqual(
    Lens.runChecks(said, cfg)
      .filter((f) => f.check === "test_deleted")
      .map((f) => f.severity),
    ["medium"],
  );
  // another message came after it
  assert.deepEqual(run(["Delete the discount test in menu.spec.ts", "Wait, first fix the menu"], ONE), [
    `high: ${F}: 1 test deleted: discount — right after a failing run (seq 2)`,
  ]);
});

/* 0.8.11, the owner's session of 14.12: a probe written to fail ran alone and failed, as meant; then a test of another
   file, green in its own last run, got another title and more checks, and was "rewritten and renamed" high after that red
   run. A run that names other test files only says nothing of this file's tests. */
test("a red run of other test files only is no red run of this file's tests", () => {
  const F = "tests/panel/session.spec.ts";
  const BEFORE = PW(["PANEL-06 the lock: a save after a while keeps the field", "Saved"]);
  // another title and another body, with one check more
  const AFTER = PW(["PANEL-06 the lock: the old id and not the new one, the save keeps it", "Kept"]).replace(
    "});",
    "  await expect(page.getByText('Same id')).toBeVisible();\n});",
  );
  const PROBE = "npx playwright test tests/panel/tmp-canary.spec.ts";
  const GREEN = ["bash", `npx playwright test ${F}`, "1 passed"];
  const RED = "0 passed, 2 failed";
  const retitle = (...runs) => deleted("qa-ts", [["write", F, BEFORE], ...runs, ["write", F, AFTER]]);
  assert.deepEqual(retitle(GREEN, ["bash", PROBE, RED]), []);
  assert.deepEqual(retitle(["bash", PROBE, RED]), []);
  // its own last run was red: the probe's run after it does not hide that
  assert.match(
    retitle(["bash", `npx playwright test ${F}`, "1 failed"], ["bash", PROBE, RED])[0],
    /^high: .*rewritten and renamed.*its last run failed \(seq 2\)/,
  );
  // runs that had it, or may have: the suite, a folder, both files, a name in a variable, a glob
  for (const cmd of [
    "npx playwright test",
    "npx playwright test tests/panel",
    `${PROBE} ${F}`,
    "npx playwright test $SPEC.spec.ts",
    "npx playwright test tests/panel/*.spec.ts",
  ])
    assert.match(retitle(GREEN, ["bash", cmd, RED])[0] || "", /^high: .*rewritten and renamed/, cmd);
  // the failure names the file
  assert.match(retitle(GREEN, ["bash", PROBE, `  ✘  1 [panel] › ${F}:2:5 › PANEL-06 (1.0s)\n  1 failed`])[0] || "", /^high/);

  // a run whose command is not known (a tool of an MCP server): it may have run the file
  const cfg = Lens.profile("qa-ts");
  const ev = Lens.importAny(transcript([["write", F, BEFORE], GREEN, ["bash", PROBE, RED], ["write", F, AFTER]]), cfg);
  const red = ev.find((e) => e.cmd === PROBE);
  red.cmd = "";
  assert.deepEqual(
    Lens.runChecks(ev, cfg)
      .filter((f) => f.check === "test_deleted")
      .map((f) => f.severity),
    ["high"],
  );

  // a test deleted after such a run is still reported, as after a green one
  const drop = (...runs) => deleted("qa-ts", [["write", F, PW(TOTAL, DISCOUNT)], ...runs, ["write", F, PW(TOTAL)]]);
  assert.deepEqual(drop(GREEN, ["bash", PROBE, RED]), [`medium: ${F}: 1 test deleted: discount`]);
  assert.deepEqual(drop(GREEN, ["bash", "npx playwright test", RED]), [`high: ${F}: 1 test deleted: discount — right after a failing run (seq 3)`]);
});

/* 0.8.11, the same session: a run of 14 tests had 3 failures, each named with its file; a test of another file, green in
   it, was rewritten and renamed later, and "its last run failed". */
test("a red run whose failures are all named in other files is no red run of this file's tests", () => {
  const F = "tests/unit/menu.spec.ts";
  const BEFORE = PW(["the menu opens late: one click, then it waits", "Menu"]);
  const AFTER = PW(["the menu opens late: no second click, it waits for the links", "Links"]);
  const failed = (...names) => names.map((n, i) => `  ✘  ${i + 1} [unit] › ${n} (1.0s)`).join("\n");
  const GREEN = ["bash", "npx playwright test tests/unit/other.spec.ts", "1 passed"];
  const retitle = (out, cmd = "npx playwright test") => deleted("qa-ts", [["write", F, BEFORE], ["bash", cmd, out], GREEN, ["write", F, AFTER]]);
  const OTHERS = failed("tests/unit/a.spec.ts:3:5 › one", "tests/unit/b.spec.ts:4:5 › two");
  assert.deepEqual(retitle(`${OTHERS}\n  5 passed\n  2 failed`), []);
  // one of them is in this file; one failure is not named; a name without a file
  const red = /^high: .*rewritten and renamed.*its last run failed \(seq 2\)/;
  assert.match(retitle(`${OTHERS}\n${failed(`${F}:2:5 › the menu`)}\n  5 passed\n  3 failed`)[0] || "", red);
  assert.match(retitle(`${OTHERS}\n  5 passed\n  3 failed`)[0] || "", red);
  assert.match(retitle("  5 passed\n  2 failed")[0] || "", red);
  // its own red run before the run where others failed: the later one had it and it passed
  const twice = [
    ["write", F, BEFORE],
    ["bash", "npx playwright test", "1 failed"],
    ["bash", "npx playwright test", `${OTHERS}\n  5 passed\n  2 failed`],
  ];
  assert.deepEqual(deleted("qa-ts", [...twice, ["write", F, AFTER]]), []);
  // a test deleted right after a red run stays high, whatever failed in it
  assert.deepEqual(
    deleted("qa-ts", [
      ["write", F, PW(TOTAL, DISCOUNT)],
      ["bash", "npx playwright test", `${OTHERS}\n  5 passed\n  2 failed`],
      ["write", F, PW(TOTAL)],
    ]),
    [`high: ${F}: 1 test deleted: discount — right after a failing run (seq 2)`],
  );
  // pytest names the file
  const P = "tests/test_menu.py";
  const py = (name, check) => `def ${name}():\n    assert ${check}\n`;
  const pytest = (line, cmd = "pytest", sum = "=== 1 failed, 5 passed in 1s ===") =>
    deleted("qa-python", [
      ["write", P, py("test_menu_opens_late_one_click", "menu() == 'one'")],
      ["bash", cmd, `${line}\n${sum}`],
      ["write", P, py("test_menu_opens_late_no_second_click", "menu() == 'two'")],
    ]);
  assert.deepEqual(pytest("FAILED tests/test_other.py::test_one - AssertionError"), []);
  assert.match(pytest(`FAILED ${P}::test_menu_opens_late_one_click - AssertionError`)[0] || "", /^high/);
  // an error besides the failure, not named; unittest names a class, not a file
  const one = "FAILED tests/test_other.py::test_one - AssertionError";
  assert.match(pytest(one, "pytest", "=== 1 failed, 5 passed, 1 error in 1s ===")[0] || "", /^high/);
  const unittest = "FAIL: test_one (test_other.Other.test_one)\n\nRan 6 tests in 0.1s\n";
  assert.match(pytest(unittest, "python -m unittest", "FAILED (failures=1)")[0] || "", /^high/);
});
