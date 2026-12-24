"use strict";
/* The blind sample (0.8.14): of the findings with no verdict yet, one in five by default hides its suggested verdicts
   until the person decides (Lens.blindPick). The first verdict given so is kept as vd.blind and calibrates in place of
   any later one (Lens.blindOf, Lens.calibVerdict); the summaries count the blind verdicts and how the model's
   suggestion did on them (blindStats), and the Calibration table shows them. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { load, M, root } = require("./helpers");
const { bootHost, openPage } = require("./host-panel");
const { createStore } = require("../store.js");

const { Lens } = load();
const LensSuggest = require(M("suggest.js"));
const { readVerdicts } = require(path.join(root, "cli", "lib", "verdicts.js"));

const F = (check, seq, message, extra) => Object.assign({ check, severity: "high", seq, message, source: "formal" }, extra);
const at = new Date(2026, 11, 24, 12).toISOString();
const click = (w, el) => el.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
async function until(fn, ms = 5000) {
  for (let t = Date.now(); !fn(); await new Promise((r) => setTimeout(r, 20))) if (Date.now() - t > ms) throw new Error("timed out");
}

test("blindPick: the same pick for the same session, check and message, at any step; about the share asked; none at 0", () => {
  const f = F("scope_creep", 3, "a.ts: not in the plan");
  const picks = (share) => Array.from({ length: 2000 }, (_, i) => Lens.blindPick("s" + i, f, share));
  const at20 = picks(20);
  const n = at20.filter(Boolean).length;
  assert.ok(n > 300 && n < 500, `about one in five: ${n} of 2000`);
  // close to the share on many: 20% is 4000 of 20000 give or take 57, so 21% is well out
  const many = Array.from({ length: 20000 }, (_, i) => Lens.blindPick("m" + i, f, 20)).filter(Boolean).length;
  assert.ok(many > 3850 && many < 4150, String(many));
  assert.deepEqual(picks(20), at20, "deterministic");
  // the step is no part of it: Import again can renumber the steps
  assert.deepEqual(
    Array.from({ length: 2000 }, (_, i) => Lens.blindPick("s" + i, { ...f, seq: 40 }, 20)),
    at20,
  );
  // a larger share keeps every pick of a smaller one, so another share and back picks the same
  const at33 = picks(33);
  assert.ok(at20.every((x, i) => !x || at33[i]));
  assert.ok(at33.filter(Boolean).length > n);
  for (const share of [0, -5, "x", undefined, null]) assert.equal(picks(share).filter(Boolean).length, 0, String(share));
  // the check and the message are part of it
  const other = Array.from({ length: 2000 }, (_, i) => Lens.blindPick("s" + i, { ...f, check: "weak_assert" }, 20));
  const text = Array.from({ length: 2000 }, (_, i) => Lens.blindPick("s" + i, { ...f, message: "b.ts: not in the plan" }, 20));
  assert.notDeepEqual(other, at20);
  assert.notDeepEqual(text, at20);
  assert.equal(Lens.blindPick("s1", null, 20), false);
  assert.deepEqual(Lens.BLIND_SHARES, [0, 10, 20, 33]);
  assert.equal(Lens.BLIND_SHARE, 20);
});

test("blindOf and calibVerdict: the blind verdict calibrates, also when the verdict now was taken from a suggestion", () => {
  const cases = [
    [{ v: "ok" }, null, "ok"],
    [{ v: "ok", by: "suggestion" }, null, null],
    [{ v: "later" }, null, null],
    [null, null, null],
    [{ v: "fp", by: "suggestion", blind: { v: "ok", at } }, "ok", "ok"],
    [{ v: "ok", blind: { v: "fp", at } }, "fp", "fp"],
    [{ v: "later", blind: { v: "fp", at } }, "fp", "fp"],
    [{ v: "ok", blind: { v: "later", at } }, null, "ok"],
    [{ v: "ok", by: "suggestion", blind: true }, null, null],
  ];
  assert.deepEqual(
    cases.map(([vd]) => [Lens.blindOf(vd), Lens.calibVerdict(vd)]),
    cases.map(([, b, c]) => [b, c]),
  );
});

test("a session's summary: blind verdicts per check and source, and the model's suggestion on them; the orchestrator's left out", () => {
  const fs_ = [
    F("scope_creep", 3, "a.ts: not in the plan"),
    F("scope_creep", 5, "b.ts: not in the plan"),
    F("scope_creep", 7, "c.ts: not in the plan"),
    F("weak_assert", 8, "toBeTruthy on a count", { source: "lint" }),
    F("scope_creep", 9, "d.ts: not in the plan"),
  ];
  const [a, b, c, d, e] = fs_.map((f) => Lens.fkey(f));
  const variants = (...vs) => ({ variants: vs.map((v) => (typeof v === "string" ? { v, reason: "r", seq: -1, quote: "" } : v)) });
  const s = {
    id: "b1",
    name: "b1",
    events: [],
    findings: fs_,
    verdicts: {
      // blind ok, then changed with the suggestion in sight: the blind one counts
      [a]: { v: "fp", by: "suggestion", variant: 0, blind: { v: "ok", at } },
      // blind "right, not the work": ok
      [b]: { v: "ok", notWorker: true, blind: { v: "ok", at } },
      [c]: { v: "fp", blind: { v: "fp", at } },
      [d]: { v: "fp", blind: { v: "fp", at } },
      // not blind: counts for calibration as before, not in blindStats
      [e]: { v: "ok" },
    },
    suggest: {
      model: "sonnet",
      at,
      items: {
        [a]: variants("fp", "ok"), // first wrong, one right
        [b]: variants({ v: "ok", by: "orchestrator", reason: "r", seq: -1, quote: "" }, "fp"), // the model's alone: wrong
        [c]: variants({ v: "fp", by: "orchestrator", reason: "r", seq: -1, quote: "" }), // the orchestrator's alone: none
        [d]: variants("fp"),
      },
    },
  };
  const sum = Lens.sessionSummary(s);
  assert.deepEqual(sum.blindStats, {
    scope_creep: { formal: { ok: 2, fp: 1, sg: 2, first: 0, any: 1 } },
    weak_assert: { lint: { ok: 0, fp: 1, sg: 1, first: 1, any: 1 } },
  });
  assert.deepEqual(sum.sourceStats.scope_creep.formal, { total: 4, ok: 3, fp: 1 });
  assert.deepEqual(sum.checkStats.weak_assert, { total: 1, ok: 0, fp: 1 });
  // hidden by an "off" check: counted too, as calibration counts them
  const hid = Lens.sessionSummary({ ...s, findings: [], calibHidden: fs_ });
  assert.deepEqual(hid.blindStats, sum.blindStats);
  assert.deepEqual(Lens.sessionSummary({ id: "b2", events: [], findings: fs_, verdicts: {} }).blindStats, {});
});

// a session id under which the first finding is in the sample at 20% and the second is not
const FINDINGS = [
  F("fix_after_fail_without_triage", 3, "Edited tests/cart.spec.ts right after a failure"),
  F("scope_creep", 3, "tests/helpers/x.ts: not in the plan"),
];
let SID = "";
for (let i = 0; !SID; i++) if (Lens.blindPick("bl" + i, FINDINGS[0], 20) && !Lens.blindPick("bl" + i, FINDINGS[1], 20)) SID = "bl" + i;
const EVENTS = [
  { seq: 0, kind: "user", text: "Write the cart tests." },
  { seq: 1, kind: "write", file: "tests/cart.spec.ts", new_content: "test('adds', async () => {\n  expect(total).toBe(3);\n});\n" },
  { seq: 2, kind: "run_tests", cmd: "npx playwright test", text: "1 failed: expected 3, received 2" },
  {
    seq: 3,
    kind: "edit",
    file: "tests/cart.spec.ts",
    thought: "The fixture adds two items.",
    new_content: "test('adds', async () => {\n  expect(total).toBe(2);\n});\n",
  },
];
const v = (verdict, note) => ({ verdict, reason: "The thought names the cause.", evidence: { seq: 3, quote: "The fixture adds two items." }, note });

async function hostWith(sessions, settings) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sl-blind-"));
  const st = createStore({ dir: path.join(dir, "sessions") });
  await st.open();
  for (const s of sessions) await st.put(s, { analyzedGen: Lens.analysisGen({ ruleOverrides: {}, lint: false, epoch: 0 }) });
  const h = bootHost({
    storageDir: dir,
    globalState: { storageVersion: 2, settings: { profile: "qa-ts", lint: false, rulesTarget: "claude", modelPool: [], defaultModelId: null, ...settings } },
  });
  const saved = async (id) => {
    const st2 = createStore({ dir: path.join(dir, "sessions") });
    await st2.open();
    return st2.get(id);
  };
  return { h, saved };
}
function suggested(id, verdicts) {
  const s = { id, name: "blind " + id, task: "", profile: "qa-ts", created: at, events: EVENTS, findings: FINDINGS, verdicts: verdicts || {}, spec: "" };
  s.suggest = LensSuggest.fromAnswer(
    {
      findings: [
        { id: "F1", variants: [v("false", "Triage was in the thought."), v("confirm", "Say the cause first.")] },
        { id: "F2", variants: [v("confirm", "Keep to the plan.")] },
      ],
    },
    s.findings,
    s.events,
    { model: "sonnet", at },
  );
  return s;
}
const card = (p, f) => p.document.querySelector(`#findings .f[data-k="${Lens.fkey(f).replace(/["\\]/g, "\\$&")}"]`);

test("in the panel: a finding in the sample hides its suggestions until a verdict; Later does not open them; the first verdict is kept", async () => {
  const s = suggested(SID);
  const { h, saved } = await hostWith([s]);
  const p = await openPage(h, { sessionId: s.id });
  await p.ready();
  let c = card(p, FINDINGS[0]);
  assert.equal(c.querySelectorAll(".sg-v").length, 0, "no variant, so no Use");
  assert.equal(c.querySelector(".sg.sg-blind .muted").textContent, "Hidden until your verdict: this finding is in the blind sample (1 in 5).");
  assert.match(c.querySelector(".sg-l").title, /Later does not open them/);
  // the other finding shows its suggestion as before
  assert.equal(card(p, FINDINGS[1]).querySelectorAll(".sg-v").length, 1);
  assert.equal(card(p, FINDINGS[1]).querySelector(".sg-blind"), null);
  // Later: still hidden, and no blind verdict
  click(p.window, c.querySelector(".v-later"));
  await p.idle();
  c = card(p, FINDINGS[0]);
  assert.ok(c.querySelector(".sg-blind"), "Later leaves them hidden");
  assert.equal((await saved(s.id)).session.verdicts[Lens.fkey(FINDINGS[0])].blind, undefined);
  // Confirm: the blind verdict, and the suggestions open, marked
  click(p.window, c.querySelector(".v-ok"));
  await p.idle();
  let vd = (await saved(s.id)).session.verdicts[Lens.fkey(FINDINGS[0])];
  assert.deepEqual([vd.v, vd.blind && vd.blind.v, vd.blind && vd.blind.at === vd.at], ["ok", "ok", true]);
  c = card(p, FINDINGS[0]);
  assert.equal(c.querySelectorAll(".sg-v").length, 2);
  assert.equal(c.querySelector(".sg-l .muted").textContent, "· opened after your verdict");
  // a verdict on the other finding is no blind one
  click(p.window, card(p, FINDINGS[1]).querySelector(".v-fp"));
  await p.idle();
  assert.equal((await saved(s.id)).session.verdicts[Lens.fkey(FINDINGS[1])].blind, undefined);
  // Use on a variant now: the verdict is the suggestion's, the blind one stays; so does it through a note and Later
  click(p.window, card(p, FINDINGS[0]).querySelectorAll(".sg-use")[0]);
  await p.idle();
  vd = (await saved(s.id)).session.verdicts[Lens.fkey(FINDINGS[0])];
  assert.deepEqual([vd.v, vd.by, vd.blind.v], ["fp", "suggestion", "ok"]);
  const note = card(p, FINDINGS[0]).querySelector(".note");
  note.value = "changed my mind";
  note.dispatchEvent(new p.window.Event("change", { bubbles: true }));
  await p.idle();
  click(p.window, card(p, FINDINGS[0]).querySelector(".v-later"));
  await p.idle();
  const r = await saved(s.id);
  vd = r.session.verdicts[Lens.fkey(FINDINGS[0])];
  assert.deepEqual([vd.v, vd.blind.v], ["later", "ok"]);
  assert.ok(!card(p, FINDINGS[0]).querySelector(".sg-blind"), "once decided, the suggestions stay open");
  // the summary counts the blind verdict: for calibration, as Confirm, and in blindStats with the model's first wrong
  assert.deepEqual(r.meta.sourceStats.fix_after_fail_without_triage.formal, { total: 1, ok: 1, fp: 0 });
  assert.deepEqual(r.meta.blindStats, { fix_after_fail_without_triage: { formal: { ok: 1, fp: 0, sg: 1, first: 0, any: 1 } } });
  assert.deepEqual(p.errors, []);
  p.close();
});

test("in the panel: Not the work as a blind verdict is ok; the share off hides nothing; a verdict given before is not hidden", async () => {
  const s = suggested(SID);
  const one = await hostWith([s]);
  const p = await openPage(one.h, { sessionId: s.id });
  await p.ready();
  click(p.window, card(p, FINDINGS[0]).querySelector(".v-nw"));
  await p.idle();
  const vd = (await one.saved(s.id)).session.verdicts[Lens.fkey(FINDINGS[0])];
  assert.deepEqual([vd.v, vd.notWorker, vd.blind.v], ["ok", true, "ok"]);
  p.close();
  // off: the variants are shown, and a verdict is no blind one
  const off = await hostWith([suggested(SID)], { blindShare: 0 });
  const q = await openPage(off.h, { sessionId: SID });
  await q.ready();
  assert.equal(card(q, FINDINGS[0]).querySelectorAll(".sg-v").length, 2);
  click(q.window, card(q, FINDINGS[0]).querySelector(".v-ok"));
  await q.idle();
  assert.equal((await off.saved(SID)).session.verdicts[Lens.fkey(FINDINGS[0])].blind, undefined);
  q.close();
  // decided before the sample was there (owner, 24.12): left as it was
  const before = await hostWith([suggested(SID, { [Lens.fkey(FINDINGS[0])]: { v: "fp", note: "", at } })]);
  const r = await openPage(before.h, { sessionId: SID });
  await r.ready();
  assert.equal(card(r, FINDINGS[0]).querySelectorAll(".sg-v").length, 2);
  assert.equal(card(r, FINDINGS[0]).querySelector(".sg-l .muted"), null);
  // and a Later taken from a suggestion: they were seen
  const later = await hostWith([suggested(SID, { [Lens.fkey(FINDINGS[0])]: { v: "later", note: "", at, by: "suggestion", variant: 0, model: "sonnet" } })]);
  const t = await openPage(later.h, { sessionId: SID });
  await t.ready();
  assert.equal(card(t, FINDINGS[0]).querySelectorAll(".sg-v").length, 2);
  assert.deepEqual([...r.errors, ...t.errors], []);
  r.close();
  t.close();
});

test("the dev log's verdict says blind for the blind verdict only", async () => {
  const { h } = await hostWith([suggested(SID)]);
  const p = await openPage(h, { sessionId: SID });
  await p.ready();
  const logged = [];
  p.window.SL_DEV_LOG = true;
  p.window.__slDevLog = (kind, data) => logged.push([kind, data]);
  click(p.window, card(p, FINDINGS[0]).querySelector(".v-ok"));
  await p.idle();
  click(p.window, card(p, FINDINGS[0]).querySelector(".v-fp"));
  await p.idle();
  click(p.window, card(p, FINDINGS[1]).querySelector(".v-ok"));
  await p.idle();
  const verdicts = logged.filter(([k]) => k === "verdict").map(([, d]) => [d.fkey === Lens.fkey(FINDINGS[0]), d.blind, d.after.blind && d.after.blind.v]);
  assert.deepEqual(verdicts, [
    [true, true, "ok"],
    [true, undefined, "ok"],
    [false, undefined, undefined],
  ]);
  p.close();
});

test("the Calibration table: a blind column per check and source, the sum under it, and the share's list", async () => {
  const s = suggested(SID, {
    [Lens.fkey(FINDINGS[0])]: { v: "fp", note: "", at, by: "suggestion", variant: 0, model: "sonnet", blind: { v: "ok", at } },
    [Lens.fkey(FINDINGS[1])]: { v: "ok", note: "", at },
  });
  // a second session with a blind verdict on the same check: the column adds them up
  const s2 = suggested(SID + "x", { [Lens.fkey(FINDINGS[0])]: { v: "fp", note: "", at, blind: { v: "fp", at } } });
  delete s2.suggest;
  const { h } = await hostWith([s, s2]);
  const sb = await openPage(h);
  await sb.ready();
  sb.document.querySelector('.tab[data-view="calib"]').dispatchEvent(new sb.window.MouseEvent("click", { bubbles: true }));
  await sb.idle();
  const rows = [...sb.document.querySelectorAll("#precision tr")].map((tr) => [...tr.children]);
  const col = rows[0].findIndex((th) => th.textContent === "blind");
  assert.equal(col, 6);
  const row = (check) => rows.find((r) => r[0].textContent === check);
  assert.equal(row("fix_after_fail_without_triage")[col].textContent, "2 · 50%");
  assert.equal(
    row("fix_after_fail_without_triage")[col].title,
    "Verdicts given with the suggestions hidden: 1 confirmed, 1 false. They count for calibration in place of a later verdict. The model's suggestion on them: the first variant was the verdict for 0 of 1, one of the variants for 1 of 1.",
  );
  // the blind verdicts calibrate: one confirmed, though the verdict now is False from a suggestion
  assert.deepEqual(
    row("fix_after_fail_without_triage")
      .slice(2, 5)
      .map((td) => td.textContent),
    ["2", "1", "1"],
  );
  assert.equal(row("scope_creep")[col].textContent, "—");
  assert.equal(
    sb.document.querySelector("#blind-sum").textContent,
    "Blind verdicts: 2. The model's first suggestion was your verdict for 0 of 1 (0%), one of its variants for 1 of 1.",
  );
  const sel = sb.document.querySelector("#blind-share");
  assert.deepEqual(
    [...sel.options].map((o) => o.textContent),
    ["off", "1 in 10", "1 in 5", "1 in 3"],
  );
  assert.equal(sel.value, "20");
  sel.value = "33";
  sel.dispatchEvent(new sb.window.Event("change", { bubbles: true }));
  await sb.idle();
  const set = sb.sent.filter((m) => m.type === "storage:set" && m.payload.values.settings).pop();
  assert.equal(set.payload.values.settings.blindShare, 33);
  assert.deepEqual(sb.errors, []);
  sb.close();
});

test("verdicts.json: the blind verdict goes out and back in, and the CLI's --verdicts counts it over a suggestion's", async () => {
  // findings the analysis makes again when the page opens the session, so their keys stay
  const events = [{ seq: 1, kind: "write", file: "e2e/a.spec.ts", new_content: "test('a', async ({ page }) => {\n  await page.waitForTimeout(3000);\n});\n" }];
  const all = Lens.runChecks(events, Lens.profile("qa-ts"));
  const f = all.find((x) => x.check === "sleep_or_skip_added");
  const s = { id: "bj1", name: "blind json", task: "", profile: "qa-ts", created: at, events, findings: all, spec: "" };
  const blindVd = { v: "fp", note: "", at, by: "suggestion", variant: 0, model: "sonnet", blind: { v: "ok", at: "2026-12-24T10:00:00.000Z" } };
  const { h } = await hostWith([{ ...s, verdicts: { [Lens.fkey(f)]: blindVd } }]);
  const p = await openPage(h);
  await p.ready();
  click(p.window, p.document.querySelector("#export-verdicts"));
  await until(() => p.sent.some((m) => m.type === "save:file"));
  const rows = JSON.parse(p.sent.find((m) => m.type === "save:file").payload.content);
  const row = rows.find((r) => r.check === "sleep_or_skip_added");
  assert.deepEqual([row.verdict, row.by, row.blind, row.blindAt], ["fp", "suggestion", "ok", "2026-12-24T10:00:00.000Z"]);
  p.close();
  // the CLI: the blind verdict, though the row's verdict was taken from a suggestion
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sl-blind-cli-"));
  const other = { ...row, message: "another", by: "suggestion", blind: undefined, verdict: "ok" };
  fs.writeFileSync(path.join(dir, "verdicts.json"), JSON.stringify([row, other]));
  const r = readVerdicts([path.join(dir, "verdicts.json")], dir);
  assert.deepEqual(r.stats.sleep_or_skip_added.formal, { total: 1, ok: 1, fp: 0 });
  // back into a session with no verdict on it: the blind verdict comes along
  const fresh = await hostWith([{ ...s, id: "bj2", verdicts: {} }]);
  const q = await openPage(fresh.h);
  await q.ready();
  const input = q.document.querySelector("#import-file");
  Object.defineProperty(input, "files", { value: [new q.window.File([JSON.stringify([row])], "verdicts.json")], configurable: true });
  input.dispatchEvent(new q.window.Event("change", { bubbles: true }));
  await until(() => /1/.test(q.document.querySelector("#import-status").textContent));
  await q.idle();
  const vd = (await fresh.saved("bj2")).session.verdicts[Lens.fkey(f)];
  assert.deepEqual([vd.v, vd.by, vd.blind], ["fp", "suggestion", { v: "ok", at: "2026-12-24T10:00:00.000Z" }]);
  q.close();
});

test("the demo hides nothing: its verdicts count for nothing, so none is blind", async () => {
  const D = require(M("demo-session.js"));
  // a message under which the demo's id picks the finding
  let i = 0;
  while (!Lens.blindPick(D.ID, { ...FINDINGS[0], message: FINDINGS[0].message + " " + i }, 20)) i++;
  const f = { ...FINDINGS[0], message: FINDINGS[0].message + " " + i };
  const s = suggested(D.ID);
  s.findings = [f];
  s.suggest = LensSuggest.fromAnswer({ findings: [{ id: "F1", variants: [v("false", "n")] }] }, s.findings, s.events, { model: "sonnet", at });
  const { h, saved } = await hostWith([s]);
  const p = await openPage(h, { sessionId: s.id });
  await p.ready();
  const c = p.document.querySelector(`#findings .f[data-k="${Lens.fkey(f).replace(/["\\]/g, "\\$&")}"]`);
  assert.equal(c.querySelectorAll(".sg-v").length, 1);
  click(p.window, c.querySelector(".v-ok"));
  await p.idle();
  assert.equal((await saved(s.id)).session.verdicts[Lens.fkey(f)].blind, undefined);
  p.close();
});

test("the share set on the Calibration tab reaches a session's tab that is open", async () => {
  const { h } = await hostWith([suggested(SID)]);
  const tab = await openPage(h, { sessionId: SID });
  await tab.ready();
  assert.ok(card(tab, FINDINGS[0]).querySelector(".sg-blind"));
  const sb = await openPage(h);
  await sb.ready();
  const sel = sb.document.querySelector("#blind-share");
  sel.value = "0";
  sel.dispatchEvent(new sb.window.Event("change", { bubbles: true }));
  await sb.idle();
  await until(() => card(tab, FINDINGS[0]).querySelectorAll(".sg-v").length === 2);
  assert.deepEqual([...tab.errors, ...sb.errors], []);
  tab.close();
  sb.close();
});
