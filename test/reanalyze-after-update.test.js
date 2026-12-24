"use strict";
/* 0.1.116: an update analyzes the stored sessions again. Until then the analysis generation hashed only the Rules
   overrides, the ESLint switch and the epoch, so a session analyzed by an older version kept that version's findings:
   the checks of 0.1.113 and 0.1.114 never showed up in it until a Rules edit. Now the version of the analysis is part
   of the generation, and carryVerdicts() keeps a verdict on a finding the new version words differently. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { bootHost, openPage } = require("./host-panel");
const { createStore } = require("../store.js");
const { load, M } = require("./helpers");
const PKG = require("../package.json");

const { Lens } = load();
const LensAnalyze = require(M("analyze.js"));
const cfg = Lens.profile("qa-ts");

// the generation as 0.1.115 computed it, for the same inputs (no version in it)
function genOf115({ ruleOverrides = {}, lint = true, epoch = 0 } = {}) {
  const src = JSON.stringify({ e: epoch, l: lint, r: ruleOverrides });
  let h = 0x811c9dc5;
  for (let i = 0; i < src.length; i++) {
    h ^= src.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return ("0000000" + h.toString(16)).slice(-8);
}
const EVENTS = [{ seq: 1, kind: "write", file: "e2e/a.spec.ts", new_content: "test('a', async ({ page }) => {\n  await page.waitForTimeout(3000);\n});\n" }];
const at = "2026-09-01T00:00:00.000Z";

test("the analysis version is package.json's, so a release always analyzes the stored sessions again", () => {
  assert.equal(Lens.ANALYSIS_VERSION, PKG.version);
  assert.notEqual(Lens.analysisGen({ lint: false }), genOf115({ lint: false }), "the version is in the generation");
  assert.equal(genOf115({ lint: false }), genOf115({ lint: false }));
});

test("carryVerdicts: a verdict follows its finding to the new wording, the same check and step only", () => {
  const f = (check, seq, message) => ({ check, seq, message, severity: "high", source: "formal" });
  const s = {
    findings: [f("sleep_or_skip_added", 1, "e2e/a.spec.ts: skip / retry added"), f("weak_assert", 2, "e2e/a.spec.ts: weak")],
    calibHidden: [f("magic_number", 3, "e2e/a.spec.ts: magic 3000 now")],
    verdicts: {
      [Lens.fkey(f("sleep_or_skip_added", 1, "e2e/a.spec.ts: skip / xfail / retry added"))]: { v: "fp", note: "x", at },
      [Lens.fkey(f("magic_number", 3, "e2e/a.spec.ts: magic 3000"))]: { v: "fp", note: "", at }, // a hidden finding
      [Lens.fkey(f("debug_leftover", 4, "e2e/a.spec.ts: page.pause()"))]: { v: "ok", note: "", at }, // gone for good
    },
  };
  assert.equal(Lens.carryVerdicts(s), 2);
  assert.deepEqual(s.verdicts[Lens.fkey(s.findings[0])], { v: "fp", note: "x", at });
  assert.ok(s.verdicts[Lens.fkey(s.calibHidden[0])]);
  assert.equal(Object.keys(s.verdicts).length, 3, "the finding that is gone keeps its verdict where it was");

  const two = {
    findings: [f("weak_assert", 2, "a.spec.ts: one"), f("weak_assert", 2, "a.spec.ts: two")],
    verdicts: { [Lens.fkey(f("weak_assert", 2, "a.spec.ts: old"))]: { v: "ok", note: "", at } },
  };
  assert.equal(Lens.carryVerdicts(two), 0, "two candidates: which one is unknown, nothing moves");
  assert.deepEqual(Object.keys(two.verdicts), [Lens.fkey(f("weak_assert", 2, "a.spec.ts: old"))], "the old key stays");
  const taken = {
    findings: [f("weak_assert", 2, "a.spec.ts: new")],
    verdicts: {
      [Lens.fkey(f("weak_assert", 2, "a.spec.ts: old"))]: { v: "fp", note: "", at },
      [Lens.fkey(f("weak_assert", 2, "a.spec.ts: new"))]: { v: "ok", note: "", at },
    },
  };
  assert.equal(Lens.carryVerdicts(taken), 0, "a finding with a verdict of its own keeps it");
  assert.equal(taken.verdicts[Lens.fkey(taken.findings[0])].v, "ok");
});

test("carryVerdicts: a verdict follows its finding to another step, by its check and wording (0.1.127)", () => {
  const f = (check, seq, message) => ({ check, seq, message, severity: "high", source: "formal" });
  const v = (note) => ({ v: "fp", note, at });
  // the steps were numbered anew; the numbers in the text moved too
  const moved = {
    findings: [f("fix_after_fail_without_triage", 101, "Edited a.ts right after a failure (seq 94)"), f("weak_assert", 7, "a.spec.ts: weak")],
    verdicts: { [Lens.fkey(f("fix_after_fail_without_triage", 88, "Edited a.ts right after a failure (seq 81)"))]: v("triaged in words") },
  };
  assert.equal(Lens.carryVerdicts(moved), 1);
  assert.deepEqual(moved.verdicts[Lens.fkey(moved.findings[0])], v("triaged in words"));
  // several of the same wording, as many as before: in the order of steps
  const W = "a.spec.ts: weak assertion expect(x).toBeTruthy()";
  const three = {
    findings: [f("weak_assert", 12, W), f("weak_assert", 20, W), f("weak_assert", 31, W)],
    verdicts: {
      [Lens.fkey(f("weak_assert", 5, W))]: v("first"),
      [Lens.fkey(f("weak_assert", 9, W))]: v("second"),
      [Lens.fkey(f("weak_assert", 15, W))]: v("third"),
    },
  };
  assert.equal(Lens.carryVerdicts(three), 3);
  assert.deepEqual(
    three.findings.map((x) => three.verdicts[Lens.fkey(x)].note),
    ["first", "second", "third"],
  );
  // a different number of them: which is which is unknown, nothing moves
  const more = { findings: [f("weak_assert", 12, W), f("weak_assert", 20, W)], verdicts: { [Lens.fkey(f("weak_assert", 5, W))]: v("only") } };
  assert.equal(Lens.carryVerdicts(more), 0);
  // another check of the same wording is not it
  const other = { findings: [f("magic_number", 12, W)], verdicts: { [Lens.fkey(f("weak_assert", 5, W))]: v("x") } };
  assert.equal(Lens.carryVerdicts(other), 0);
});

/* 0.8.11: in the owner's sessions a fresh import numbered the steps after 70 one lower and lost 3 to 4 verdicts of 8 to
   18: a verdict of a finding that is gone had the same wording as a moved one, or two findings of a step had one key. */
test("carryVerdicts with the steps of Import again: by its step, past a gone finding's verdict; two findings an old key named as one get its verdict each", () => {
  const f = (check, seq, message) => ({ check, seq, message, severity: "high", source: "formal" });
  const v = (note) => ({ v: "ok", note, at });
  const E = (seq) => `Edited e2e/a.spec.ts right after a failure (seq ${seq})`;
  const stale = () => ({
    findings: [f("fix_after_fail_without_triage", 279, E(278))],
    verdicts: {
      [Lens.fkey(f("fix_after_fail_without_triage", 268, E(267)))]: v("gone"),
      [Lens.fkey(f("fix_after_fail_without_triage", 280, E(279)))]: v("this one"),
    },
  });
  const was = stale();
  assert.equal(Lens.carryVerdicts(was), 0, "two old for one new: which is unknown without the steps");
  const now = Object.assign(stale(), { renumbered: { 1: 1, 268: 267, 280: 279 } });
  assert.equal(Lens.carryVerdicts(now), 1);
  assert.equal(now.verdicts[Lens.fkey(now.findings[0])].note, "this one");
  assert.ok(now.verdicts[Lens.fkey(f("fix_after_fail_without_triage", 268, E(267)))], "the gone one's verdict stays");
  // two findings of its check on its step: the one of its wording
  const both = {
    findings: [f("fix_after_fail_without_triage", 279, E(278)), f("fix_after_fail_without_triage", 279, "Edited helpers/stand.ts after a failure")],
    verdicts: {
      [Lens.fkey(f("fix_after_fail_without_triage", 268, E(267)))]: v("gone"),
      [Lens.fkey(f("fix_after_fail_without_triage", 280, E(279)))]: v("this one"),
    },
    renumbered: { 268: 267, 280: 279 },
  };
  assert.equal(Lens.carryVerdicts(both), 1);
  assert.equal(both.verdicts[Lens.fkey(both.findings[0])].note, "this one");
  // a new wording on its step too, and a step that is gone moves nothing by its number
  const worded = {
    findings: [f("weak_assert", 40, "e2e/a.spec.ts: new words")],
    verdicts: { [Lens.fkey(f("weak_assert", 41, "e2e/a.spec.ts: old words"))]: v("x") },
    renumbered: { 41: 40 },
  };
  assert.equal(Lens.carryVerdicts(worded), 1);
  const gone = {
    findings: [f("weak_assert", 41, "e2e/a.spec.ts: new words")],
    verdicts: { [Lens.fkey(f("weak_assert", 41, "e2e/b.spec.ts: x"))]: v("x") },
    renumbered: { 40: 39 },
  };
  assert.equal(Lens.carryVerdicts(gone), 0, "step 41 is no step now: the finding there is another one");
  // without the steps, the same number is the same step, as before
  assert.equal(Lens.carryVerdicts({ findings: gone.findings, verdicts: { ...gone.verdicts } }), 1);
  /* two findings whose first 40 characters are the same are two keys since 0.8.19; the key of an older version (no hash
     of the message, Lens.legacyKey) named them as one, and each gets that verdict, on its step or the step it is now */
  const M = "e2e/unit/menu.spec.ts: the menu never opens and an error is thrown";
  const two = {
    findings: [f("magic_number", 228, M + " (1500)"), f("magic_number", 228, M + " (2000)")],
    verdicts: { [Lens.legacyKey(f("magic_number", 228, M))]: v("both") },
  };
  assert.notEqual(Lens.fkey(two.findings[0]), Lens.fkey(two.findings[1]));
  assert.equal(Lens.legacyKey(two.findings[0]), Lens.legacyKey(two.findings[1]));
  assert.equal(Lens.carryVerdicts(two), 2);
  assert.deepEqual(
    two.findings.map((x) => two.verdicts[Lens.fkey(x)].note),
    ["both", "both"],
  );
  assert.notEqual(two.verdicts[Lens.fkey(two.findings[0])], two.verdicts[Lens.fkey(two.findings[1])], "a copy each");
  assert.equal(Object.keys(two.verdicts).length, 2, "the old key is gone");
  const pinned = Object.assign({}, two, { verdicts: { [Lens.legacyKey(f("magic_number", 229, M))]: v("both") }, renumbered: { 229: 228 } });
  assert.equal(Lens.carryVerdicts(pinned), 2);
  // a verdict of this version for a finding that is gone, and two findings of its wording elsewhere: not one of them
  const gone2 = { findings: two.findings, verdicts: { [Lens.fkey(f("magic_number", 229, M))]: v("which") } };
  assert.equal(Lens.carryVerdicts(gone2), 0);
});

test("stepMap: the old steps and the new ones paired by time, tool, file and command, in order", () => {
  const e = (seq, ts, tool, cmd) => ({ seq, ts, kind: tool ? "run_other" : "message", tool, cmd });
  const before = [e(0, "t1", "", ""), e(1, "t2", "Bash", "ls"), e(2, "t3", "Bash", "npx playwright test"), e(3, "t4", "Bash", "ls"), e(4, "t5", "", "")];
  // the blocked run is a refused step now (no command), and a step is added before it
  const after = [e(0, "t1", "", ""), e(1, "t2", "Bash", "ls"), e(2, "t2", "Read", ""), e(3, "t3", "Bash", ""), e(4, "t4", "Bash", "ls"), e(5, "t5", "", "")];
  assert.deepEqual(Lens.stepMap(before, after), { 0: 0, 1: 1, 3: 4, 4: 5 });
  // the same command again is paired in order, not with its first time
  const twice = [e(0, "", "Bash", "ls"), e(1, "", "Bash", "ls")];
  assert.deepEqual(Lens.stepMap(twice, [e(0, "", "", ""), ...twice.map((x) => ({ ...x, seq: x.seq + 1 }))]), { 0: 1, 1: 2 });
  assert.deepEqual(Lens.stepMap([], after), {});
  const long = Array.from({ length: 3001 }, (_, i) => e(i, "", "Bash", "ls"));
  assert.deepEqual(Lens.stepMap(long, long), {}, "too long to pair: nothing, as before 0.8.11");
});

test("analyze: the steps of Import again stay until an analysis with every engine has used them", () => {
  const s = { id: "x", profile: "qa-ts", events: EVENTS, findings: [], verdicts: {}, spec: "", renumbered: { 1: 1 } };
  LensAnalyze.analyze(s, { settings: { lint: false }, overrides: {} });
  assert.equal("renumbered" in s, false);
});

test("a session analyzed by 0.1.115 is analyzed again: the new checks show up and an old verdict moves with its finding", async () => {
  const now = Lens.runChecks(EVENTS, cfg).find((f) => f.check === "sleep_or_skip_added");
  const old = Object.assign({}, now, { message: now.message.replace(/^(.{20})/, "$1 (older wording)") });
  const s = {
    id: "old115",
    name: "analyzed by 0.1.115",
    task: "",
    profile: "qa-ts",
    created: at,
    events: EVENTS,
    findings: [old],
    verdicts: { [Lens.fkey(old)]: { v: "fp", note: "seen", at } },
    spec: "",
  };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sl-reanalyze-"));
  const st = createStore({ dir: path.join(dir, "sessions") });
  await st.open();
  await st.put(s, { analyzedGen: genOf115({ lint: false }) });
  const host = bootHost({
    storageDir: dir,
    globalState: { storageVersion: 2, settings: { profile: "qa-ts", lint: false, rulesTarget: "claude", modelPool: [], defaultModelId: null } },
  });
  const sb = await openPage(host);
  await sb.ready();
  /* the sidebar's background pass. Watched with refreshIfChanged(), which only reads: open() in the loop acted as a
     second window starting up, removed the host's unfinished write (*.tmp) or rebuilt the summary between the
     session and its summary, and the pass, which does not retry, left the old generation on disk (CI, PR #65). */
  const gen = () => st.refreshIfChanged().then(() => st.meta(s.id).analyzedGen);
  for (let t = Date.now(); (await gen()) !== Lens.analysisGen({ lint: false }); await new Promise((r) => setTimeout(r, 50)))
    if (Date.now() - t > 8000) throw new Error("not analyzed again");
  const r = await st.get(s.id);
  const checks = r.session.findings.map((f) => f.check).sort();
  assert.deepEqual(checks, ["no_spec", "sleep_or_skip_added", "stop_markers_missing", "tests_never_run"]);
  assert.deepEqual(r.session.verdicts, { [Lens.fkey(now)]: { v: "fp", note: "seen", at } }, "the verdict moved to the new wording");
  assert.equal(r.meta.sourceStats.sleep_or_skip_added.formal.fp, 1, "and still counts for calibration");
  assert.deepEqual(sb.errors, []);
  sb.close();
});
