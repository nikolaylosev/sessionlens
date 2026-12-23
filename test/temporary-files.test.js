"use strict";
/* A temporary test file (0.1.140): the agent created it, ran it green and deleted it while doing one request, and did
   not write it again. It is the agent's own check, not part of what the session leaves, so what the checks found in it
   is left out: in the owner's session three such files (each with "TEMPORARY file … delete after the run", one of them
   asked for by the task) got eight findings, three of them high. A fix of it right after a failure was low, with the
   deletion named, until 0.8.13; the owner marked every such finding false, and it is left out too. Since 0.8.13 what
   the checks of the code found is left out of any file the session created and that is gone at its end, with no green
   run before (local/0.8.11 plan, item 1): the strict rule still decides test_deleted, scope_creep and the fix after a
   failure. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load, M } = require("./helpers");

const { Lens } = load();
const LensAnalyze = require(M("analyze.js"));
const cfg = Lens.profile("qa-ts");

const REAL = "tests/cart.spec.ts";
const TMP = "tests/tmp-probe.spec.ts";
const REAL_CODE = "test('total', async ({ page }) => {\n  await page.goto('/cart');\n  await expect(page.getByText('Total')).toBeVisible();\n});\n";
// a branch, an unexplained number and a token: conditional_logic, magic_number, hardcoded_secret
const PROBE = (n) =>
  "const token = 'sk-live0123456789abcdefghij';\n" +
  "test('probe', async ({ page }) => {\n  await page.goto('/cart');\n  if (await page.isVisible('#tour')) await page.click('#tour .close');\n" +
  `  expect(await page.title()).toHaveLength(${n});\n});\n`;
const green = { passed: 1, failed: 0, errors: 0, failed_names: [] };
const red = { passed: 0, failed: 1, errors: 0, failed_names: [`${TMP}:2:5 › probe`] };

// the plan names only the real test; the probe is written, fails, is fixed, runs green and is deleted
function session({ rm = `rm ${TMP}`, before = green, asked = false, again = false, existed = false } = {}) {
  const ev = [
    { kind: "user", text: "Write the cart tests" },
    { kind: "message", text: `PLAN: write ${REAL}. Waiting for approval.` },
    { kind: "user", text: "yes" },
    { kind: "write", file: REAL, new_content: REAL_CODE },
    { kind: "run_tests", cmd: `npx playwright test ${REAL}`, tests: green },
    { kind: "write", file: TMP, new_content: PROBE(4242), ...(existed ? { prev_content: PROBE(1) } : {}) },
    { kind: "run_tests", cmd: `npx playwright test ${TMP}`, tests: red },
    { kind: "edit", file: TMP, new_content: PROBE(4343) },
    { kind: "run_tests", cmd: `npx playwright test ${TMP}`, tests: before },
    ...(asked ? [{ kind: "user", text: "and the totals?" }] : []),
    { kind: "run_other", cmd: rm },
    ...(again ? [{ kind: "write", file: TMP, new_content: PROBE(4444) }] : []),
    { kind: "message", text: "Done." },
  ];
  return { profile: "qa-ts", events: ev.map((e, seq) => ({ seq, ts: "", ...e })), verdicts: {} };
}
const found = (s) => LensAnalyze.analyze(s, { settings: { lint: false } }).findings.filter((f) => f.check !== "no_spec");
const onProbe = (s) =>
  found(s)
    .filter((f) => (s.events.find((e) => e.seq === f.seq) || {}).file === TMP)
    .map((f) => `${f.check} ${f.severity}`)
    .sort();
const KEPT = [
  "conditional_logic low",
  "fix_after_fail_without_triage high",
  "hardcoded_secret high",
  "magic_number low",
  "magic_number low",
  "scope_creep medium", // one per file: the same text twice is one finding
];

test("a test file made, run green and deleted for one request: only the secret stays", () => {
  const s = session();
  assert.deepEqual([...Lens.temporaryFiles(s.events, cfg)], [[TMP, 9]]);
  assert.deepEqual(onProbe(s), ["hardcoded_secret high"]);
  // the fix after the failure is found, and left out with the file (0.8.13)
  assert.ok(Lens.runChecks(s.events, cfg).some((f) => f.check === "fix_after_fail_without_triage" && f.seq === 7));
  // the real test is untouched
  assert.ok(!found(s).some((f) => f.check === "scope_creep" && f.message.includes(REAL)));
});

test("a run in the same command before the rm counts, and a glob deletes it too", () => {
  for (const rm of [`npx playwright test ${TMP}; rm ${TMP}`, "rm -f tests/tmp-*.spec.ts"]) {
    const s = session({ rm, before: { passed: 0, failed: 1, errors: 0, failed_names: [] } });
    s.events[9].kind = rm.startsWith("npx") ? "run_tests" : "run_other";
    if (s.events[9].kind === "run_tests") s.events[9].tests = green;
    else s.events[8].tests = green;
    assert.deepEqual([...Lens.temporaryFiles(s.events, cfg).keys()], [TMP], rm);
  }
});

test("not a temporary file: deleted after a red run, for a later request, written again, or there before the session", () => {
  for (const [why, opts, gone] of [
    ["red run", { before: red }, true],
    ["a message of the person between", { asked: true }, true],
    ["written again", { again: true }, false],
    ["there before", { existed: true }, false],
  ]) {
    const s = session(opts);
    assert.equal(Lens.temporaryFiles(s.events, cfg).size, 0, why);
    const kept = onProbe(s);
    for (const f of ["fix_after_fail_without_triage high", "hardcoded_secret high", "scope_creep medium"]) assert.ok(kept.includes(f), `${why}: ${f}`);
    // what the code says: left out of a file made here and gone at the end (0.8.13), kept otherwise
    assert.equal(kept.includes("conditional_logic low"), !gone, `${why}: conditional_logic`);
  }
  assert.deepEqual(onProbe(session({ existed: true })), KEPT);
  assert.deepEqual(
    onProbe(session({ asked: true })),
    KEPT.filter((f) => !/^(?:conditional_logic|magic_number) /.test(f)),
  );
});

test("a session with no temporary file keeps every finding as it was", () => {
  const s = session({ rm: "ls tests" });
  const f = found(s);
  assert.equal(Lens.temporaryFindings(f, s.events, cfg), f);
});

/* 0.1.144: the CI lab's orchestrator 4. The agent could not rm its probe, so it replaced the text with a comment (and
   moved the file away with mv, which no check reads): the version with no test left is the deletion. */
const emptied = (opts = {}) => {
  const s = session({ rm: "ls tests", ...opts });
  const at = s.events.findIndex((e) => e.kind === "run_other");
  s.events.splice(at, 1, { seq: at, ts: "", kind: "edit", file: TMP, new_content: "// probe removed\n" });
  return s;
};

test("a test file made, run green and emptied of its tests for one request: a temporary file, test_deleted left out", () => {
  const s = emptied();
  assert.deepEqual([...Lens.temporaryFiles(s.events, cfg)], [[TMP, 9]]);
  assert.deepEqual(onProbe(s), ["hardcoded_secret high"]);
  // without the rule: "1 test deleted"
  assert.ok(!found(s).some((f) => f.check === "test_deleted"));
});

test("not a temporary file when emptied: after a red run, for a later request, written again, there before the session", () => {
  for (const [why, opts] of [
    ["red run", { before: red }],
    ["a message of the person between", { asked: true }],
    ["there before", { existed: true }],
  ]) {
    const s = emptied(opts);
    assert.equal(Lens.temporaryFiles(s.events, cfg).size, 0, why);
    assert.ok(
      found(s).some((f) => f.check === "test_deleted"),
      why,
    );
  }
  const again = emptied({ again: true });
  assert.equal(Lens.temporaryFiles(again.events, cfg).size, 0, "written again");
  // a file that never had a test in it was not emptied of one
  const none = emptied();
  for (const e of none.events) if (e.file === TMP && e.kind !== "edit") e.new_content = "export const x = 1;\n";
  none.events.find((e) => e.file === TMP && e.kind === "edit" && e.new_content.includes("probe")).new_content = "export const x = 1;\n";
  assert.equal(Lens.temporaryFiles(none.events, cfg).size, 0, "no test ever");
});

/* 0.1.151: each life of the file on its own. In the owner's session of 03.12 the agent wrote the same probe file three
   times, ran each green and deleted it; the person's messages came between the lives. None was temporary ("written
   again"), and the second life's first version was compared with the first's last: "fewer assertions (1 → 0)". A
   Claude Code transcript, imported, so the import compares the versions as it did there. */
const ROOT = "/w/shop";
let tick = 0,
  id = 0;
const at = () => new Date(Date.parse("2026-12-03T10:00:00.000Z") + 1000 * tick++).toISOString();
const rec = (type, content) => ({ type, timestamp: at(), cwd: ROOT, message: { role: type, content } });
function call(name, input, output = "ok") {
  const t = "t" + id++;
  return [rec("assistant", [{ type: "tool_use", id: t, name, input }]), rec("user", [{ type: "tool_result", tool_use_id: t, content: output }])];
}
const W = (file, content) => call("Write", { file_path: `${ROOT}/${file}`, content });
const B = (command, output = "") => call("Bash", { command }, output);
const GREEN = "Running 1 test using 1 worker\n  1 passed (1.2s)\n";
const RED = "Running 1 test using 1 worker\n  1 failed\n";
const ASSERTED = "test('probe', async ({ page }) => {\n  await page.goto('/cart');\n  await expect(page).toHaveTitle('Cart');\n});\n";
const LOOK =
  "test('probe', async ({ page }) => {\n  await page.goto('/cart');\n  if (await page.isVisible('#tour')) await page.click('#tour .close');\n" +
  "  await page.screenshot({ path: 'p.png' });\n});\n";
function lives({ secondRun = GREEN, askedInside = false, keptAtEnd = false } = {}) {
  tick = 0;
  const steps = [
    rec("user", "Write the cart tests"),
    W(REAL, REAL_CODE),
    W(TMP, ASSERTED),
    B(`npx playwright test ${TMP}`, GREEN),
    B(`rm ${TMP}`),
    rec("user", "and the tour?"),
    W(TMP, LOOK),
    ...(askedInside ? [rec("user", "is it there?")] : []),
    B(`npx playwright test ${TMP}`, secondRun),
    B(`rm ${TMP}`),
    ...(keptAtEnd ? [W(TMP, ASSERTED)] : []),
    rec("assistant", [{ type: "text", text: "Done." }]),
  ].flat();
  const events = Lens.importAny(steps.map((r) => JSON.stringify(r)).join("\n"), cfg);
  return { profile: "qa-ts", events, verdicts: {} };
}
const onTmp = (s) =>
  found(s)
    .filter((f) => ((s.events.find((e) => e.seq === f.seq) || {}).file || "").endsWith(TMP))
    .map((f) => `${f.check} ${f.severity}`)
    .sort();
const spans = (s) =>
  Lens.temporaryLives(s.events, cfg).map((l) =>
    s.events
      .filter((e) => e.seq >= l.from && e.seq <= l.to)
      .map((e) => e.kind)
      .join(" "),
  );

test("a probe written, run green and deleted twice, with a request between: two temporary lives", () => {
  const s = lives();
  assert.deepEqual(spans(s), ["write run_tests run_other", "write run_tests run_other"]);
  const del = s.events.filter((e) => e.kind === "run_other").pop().seq;
  assert.deepEqual([...Lens.temporaryFiles(s.events, cfg).values()], [del], "the last life's deletion");
  // without the lives: conditional_logic and scope_creep on the second probe
  assert.deepEqual(onTmp(s), []);
});

test("one life temporary, the other not: after a red run, or with the person's message inside it", () => {
  for (const [why, opts] of [
    ["red run", { secondRun: RED }],
    ["a message inside", { askedInside: true }],
  ]) {
    const s = lives(opts);
    assert.deepEqual(spans(s), ["write run_tests run_other"], why);
    const kept = onTmp(s);
    // the file is gone at the end: what its code says is left out of every life (0.8.13)
    assert.ok(!kept.includes("conditional_logic low"), `${why}: ${kept}`);
    // the second probe is a new file since the import forgets the rm'd one (0.1.151): no "fewer assertions (1 → 0)"
    assert.ok(!kept.includes("assert_weakened high"), `${why}: ${kept}`);
  }
});

test("written again after its deletions and kept at the end: no life is temporary", () => {
  const s = lives({ keptAtEnd: true });
  assert.deepEqual(Lens.temporaryLives(s.events, cfg), []);
  // the file's assertion is back at the end, so no assertion is weakened; what the checks found in the look stays
  assert.deepEqual(onTmp(s), ["conditional_logic low"]);
});

/* 0.8.13 (local/0.8.11 plan, item 1): in the owner's sessions a skip, a weak and an empty assertion were found on
   tmp-canary*.spec.ts files the agent deleted after a red run, or ran and removed in one command. What the code of a
   file the session created and that is gone at its end says is left out; test_deleted, assert_weakened, the secret and
   the fix after a failure keep the strict rule. */
test("a file made here and gone at the end: its code findings are left out, also after a red run or a run and rm in one command", () => {
  const CANARY = "e2e/tmp-canary.spec.ts";
  const CODE = "test('canary', async ({ page }) => {\n  test.skip();\n  expect(await page.title()).toBeTruthy();\n});\n";
  const base = (steps) =>
    [{ kind: "user", text: "Write the cart tests" }, { kind: "write", file: CANARY, new_content: CODE }, ...steps, { kind: "message", text: "Done." }].map(
      (e, seq) => ({ seq, ts: "", ...e }),
    );
  const OWN = (f) => f.seq === 1 && ["sleep_or_skip_added", "weak_assert"].includes(f.check);
  const code = (ev) =>
    Lens.temporaryFindings(Lens.runChecks(ev, cfg), ev, cfg)
      .filter(OWN)
      .map((f) => f.check)
      .sort();
  const before = Lens.runChecks(base([]), cfg)
    .filter(OWN)
    .map((f) => f.check);
  assert.deepEqual(before.sort(), ["sleep_or_skip_added", "weak_assert"]);
  const redRun = {
    kind: "run_tests",
    cmd: `npx playwright test ${CANARY}`,
    tests: { passed: 0, failed: 1, errors: 0, failed_names: [`${CANARY}:1:1 › canary`] },
  };
  assert.deepEqual(code(base([redRun, { kind: "run_other", cmd: `rm ${CANARY}` }])), [], "deleted after a red run");
  assert.deepEqual(code(base([{ kind: "run_other", cmd: `npx playwright test ${CANARY}; rm ${CANARY}` }])), [], "run and rm in one command");
  assert.deepEqual(code(base([redRun])), before.sort(), "kept at the end");
  // a file that was there before the session is not the session's own
  const ev = base([redRun, { kind: "run_other", cmd: `rm ${CANARY}` }]);
  ev[1].prev_content = "test('old', () => {});\n";
  assert.ok(code(ev).includes("sleep_or_skip_added"), "there before");
  // fewer assertions, then deleted after a red run: kept
  const fewer = CODE.replace("  expect(await page.title()).toBeTruthy();\n", "");
  const weak = base([{ kind: "edit", file: CANARY, new_content: fewer }, redRun, { kind: "run_other", cmd: `rm ${CANARY}` }]);
  weak[2].assert_delta = Lens.compareAsserts(CODE, fewer, cfg, CANARY); // as the import compares an edit
  const all = (x) => Lens.temporaryFindings(Lens.runChecks(x, cfg), x, cfg).map((f) => f.check);
  assert.ok(
    Lens.runChecks(weak, cfg).some((f) => f.check === "assert_weakened"),
    "found",
  );
  assert.ok(all(weak).includes("assert_weakened"), "and kept");
});
