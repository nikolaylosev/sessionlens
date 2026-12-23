"use strict";
/* The verdict "right, not the work" (0.8.12): Confirm with notWorker, for a finding that is right while the work is not
   at fault (one of the owner's sessions: a right ai_spec_defect about the brief, which the agent had found itself; Confirm
   sent the work back to the agent for nothing, False would have taught calibration the check was wrong, Later left it
   open and the report red). It calibrates as confirmed, is no confirmed finding for the rules, a skill or its examples,
   has a list of its own in a skill's history and the review's .md, and get_report makes it a note (test/mcp-inbox).
   Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { load, M, root } = require("./helpers");
const { bootHost, openPage } = require("./host-panel");
const { createStore } = require("../store.js");
const { makeFixture } = require("../perf/fixtures");

const { Lens } = load();
const LensRules = require(M("rules.js"));
const { readVerdicts } = require(path.join(root, "cli", "lib", "verdicts.js"));

const F = (check, seq, message, extra) => Object.assign({ check, severity: "high", seq, message, source: "formal" }, extra);
const at = new Date(2026, 11, 23, 12).toISOString();
const click = (w, el) => el.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
async function until(fn, ms = 5000) {
  for (let t = Date.now(); !fn(); await new Promise((r) => setTimeout(r, 20))) if (Date.now() - t > ms) throw new Error("timed out");
}
async function hostWith(sessions) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sl-nw-"));
  const st = createStore({ dir: path.join(dir, "sessions") });
  await st.open();
  for (const s of sessions) await st.put(s, { analyzedGen: Lens.analysisGen({ ruleOverrides: {}, lint: false, epoch: 0 }) });
  return bootHost({
    storageDir: dir,
    globalState: { storageVersion: 2, settings: { profile: "qa-ts", lint: false, rulesTarget: "claude", modelPool: [], defaultModelId: null } },
  });
}

test("notWorker: only Confirm with the mark; it decides and calibrates", () => {
  const cases = [{ v: "ok", notWorker: true }, { v: "ok" }, { v: "fp", notWorker: true }, { v: "later", notWorker: true }, { v: "ok", notWorker: "yes" }, null];
  assert.deepEqual(
    cases.map((vd) => Lens.notWorker(vd)),
    [true, false, false, false, false, false],
  );
  assert.equal(Lens.decided({ v: "ok", notWorker: true }), true);
  assert.equal(Lens.calibrates({ v: "ok", notWorker: true }), true);
});

test("a session's summary: right, not the work, counts as confirmed for its check, but is no confirmed finding", () => {
  const findings = [F("ai_spec_defect", -1, "the brief's premise is wrong", { source: "ai" }), F("scope_creep", 5, "b.ts: not in the plan")];
  const [a, b] = findings.map((f) => Lens.fkey(f));
  const s = { id: "s1", name: "s1", events: [], findings, verdicts: { [a]: { v: "ok", notWorker: true, note: "the brief" }, [b]: { v: "ok", note: "" } } };
  const sum = Lens.sessionSummary(s);
  assert.deepEqual(sum.checkStats.ai_spec_defect, { total: 1, ok: 1, fp: 0 });
  assert.deepEqual(sum.sourceStats.ai_spec_defect, { ai: { total: 1, ok: 1, fp: 0 } });
  assert.deepEqual(
    sum.confirmed.map((x) => x.check),
    ["scope_creep"],
  );
  assert.equal(sum.openCount, 0);
});

test("a skill's history: right, not the work, in a list of its own after the confirmed", () => {
  const S = { id: "s1", name: "DD-011", task: "" };
  const reviewed = [
    { s: S, f: F("ai_spec_defect", 4, "the brief's premise is wrong"), vd: { v: "ok", notWorker: true, note: "the brief" } },
    { s: S, f: F("ai_spec_defect", 9, "a case the brief forgot"), vd: { v: "ok", note: "" } },
  ];
  const reviews = LensRules.skillHistory(["ai_spec_defect"], () => reviewed, { name: "t", at, bad: false })[1].content;
  assert.equal(
    reviews.split("## ai_spec_defect")[1],
    [
      "",
      "",
      "Confirmed (1):",
      "- DD-011, seq 9: a case the brief forgot",
      "",
      "Right, not the work (1):",
      "- DD-011, seq 4: the brief's premise is wrong — «the brief»",
      "",
    ].join("\n"),
  );
});

test("in the panel: Not the work is a button of its own, kept by an edited note and a reload, and Confirm undoes it", async () => {
  const FX = makeFixture({ n: 2, bytes: 8 * 1024, seed: 5 });
  const host = bootHost({ globalState: JSON.parse(JSON.stringify(Object.assign({ sessions: FX.sessions }, FX.storage))) });
  const id = Object.keys(FX.sessions)[0];
  const tab = await openPage(host, { sessionId: id });
  await tab.ready();
  const card = [...tab.document.querySelectorAll("#findings .f")].find((d) => !d.classList.contains("done"));
  const sel = `#findings .f[data-k="${card.dataset.k.replace(/"/g, '\\"')}"]`;
  const nw = card.querySelector(".v-nw");
  assert.equal(nw.textContent, "Not the work");
  assert.ok(nw.title.includes("counts as confirmed for calibration") && nw.title.includes("not sent back"));
  card.querySelector(".note").value = "the brief";
  click(tab.window, nw);
  await tab.idle();
  let d = tab.document.querySelector(sel);
  assert.ok(d.querySelector(".v-nw.on.nw") && !d.querySelector(".v-ok.on"), "Not the work, not Confirm");
  assert.ok(d.classList.contains("done"), "decided");
  // the note edited after it: still Not the work
  const note = d.querySelector(".note");
  note.value = "the brief is wrong";
  note.dispatchEvent(new tab.window.Event("change", { bubbles: true }));
  await tab.idle();
  const r = await openPage(host, { sessionId: id });
  await r.ready();
  d = r.document.querySelector(sel);
  assert.ok(d.querySelector(".v-nw.on.nw") && !d.querySelector(".v-ok.on"), "kept after a reload");
  assert.equal(d.querySelector(".note").value, "the brief is wrong");
  click(r.window, d.querySelector(".v-ok"));
  await r.idle();
  d = r.document.querySelector(sel);
  assert.ok(d.querySelector(".v-ok.on") && !d.querySelector(".v-nw.on"), "Confirm is Confirm again");
  assert.deepEqual([...tab.errors, ...r.errors], []);
  tab.close();
  r.close();
});

test("the review .md: right, not the work, in a list of its own, not among the confirmed", async () => {
  const ok = F("pass_claim_without_run", 2, "Claims tests pass, but no test run");
  const nw = F("scope_creep", 3, "helpers/log.ts: not in the plan", { severity: "medium" });
  const s = {
    id: "nw1",
    name: "not the work",
    task: "TASK-9",
    profile: "qa-ts",
    created: at,
    events: [],
    findings: [ok, nw],
    verdicts: { [Lens.fkey(ok)]: { v: "ok", note: "", at }, [Lens.fkey(nw)]: { v: "ok", notWorker: true, note: "the plan was mine", at } },
    spec: "",
  };
  const p = await openPage(await hostWith([s]), { sessionId: s.id });
  await p.ready();
  Object.defineProperty(p.window.navigator, "clipboard", { value: { writeText: async () => {} }, configurable: true });
  click(p.window, p.document.querySelector("#export-md"));
  await until(() => p.sent.some((x) => x.type === "save:file" && /\.md$/.test(x.payload.name)));
  const md = p.sent.find((x) => x.type === "save:file").payload.content;
  const part = (h1) => md.split(h1)[1].split("###")[0];
  assert.ok(part("### Confirmed findings").includes(ok.message));
  assert.ok(!part("### Confirmed findings").includes(nw.message));
  assert.ok(part("### Right, not the work").includes(`${nw.message} _(seq 3)_ — the plan was mine`));
  assert.ok(!part("### No verdict (medium/low)").includes(nw.message));
  // none such: no heading
  const plain = { ...s, id: "nw2", name: "plain", verdicts: { [Lens.fkey(ok)]: { v: "ok", note: "", at } } };
  const q = await openPage(await hostWith([plain]), { sessionId: plain.id });
  await q.ready();
  Object.defineProperty(q.window.navigator, "clipboard", { value: { writeText: async () => {} }, configurable: true });
  click(q.window, q.document.querySelector("#export-md"));
  await until(() => q.sent.some((x) => x.type === "save:file" && /\.md$/.test(x.payload.name)));
  assert.ok(!q.sent.find((x) => x.type === "save:file").payload.content.includes("Right, not the work"));
  assert.deepEqual([...p.errors, ...q.errors], []);
  p.close();
  q.close();
});

test("verdicts.json keeps the mark both ways, and --verdicts counts it as confirmed", async () => {
  // findings the analysis makes again when the page opens the session, so their keys stay
  const events = [{ seq: 1, kind: "write", file: "e2e/a.spec.ts", new_content: "test('a', async ({ page }) => {\n  await page.waitForTimeout(3000);\n});\n" }];
  const all = Lens.runChecks(events, Lens.profile("qa-ts"));
  const f = all.find((x) => x.check === "tests_never_run"),
    g = all.find((x) => x.check === "sleep_or_skip_added");
  const s = { id: "nw3", name: "marked", task: "", profile: "qa-ts", created: at, events, findings: all, spec: "" };
  const h = await hostWith([{ ...s, verdicts: { [Lens.fkey(f)]: { v: "ok", notWorker: true, note: "", at }, [Lens.fkey(g)]: { v: "ok", note: "", at } } }]);
  const p = await openPage(h);
  await p.ready();
  click(p.window, p.document.querySelector("#export-verdicts"));
  await until(() => p.sent.some((m) => m.type === "save:file"));
  const rows = JSON.parse(p.sent.find((m) => m.type === "save:file").payload.content);
  assert.deepEqual(rows.map((r) => [r.check, r.verdict, r.notWorker]).sort(), [
    ["sleep_or_skip_added", "ok", undefined],
    ["tests_never_run", "ok", true],
  ]);
  p.close();
  // read back into the same session without verdicts: the mark comes with it; on False it is no "not the work"
  const h2 = await hostWith([{ ...s, verdicts: {} }]);
  const q = await openPage(h2);
  await q.ready();
  const gi = rows.findIndex((x) => x.check === "sleep_or_skip_added");
  rows[gi] = { ...rows[gi], verdict: "fp", notWorker: true };
  const input = q.document.querySelector("#import-file");
  Object.defineProperty(input, "files", { value: [new q.window.File([JSON.stringify(rows)], "verdicts.json")], configurable: true });
  input.dispatchEvent(new q.window.Event("change", { bubbles: true }));
  await until(() => /2/.test(q.document.querySelector("#import-status").textContent));
  await q.idle();
  const r = await openPage(h2, { sessionId: s.id });
  await r.ready();
  const card = (m) => r.document.querySelector(`#findings .f[data-k="${Lens.fkey(m).replace(/"/g, '\\"')}"]`);
  assert.ok(card(f).querySelector(".v-nw.on.nw"), "the mark imported");
  assert.ok(card(g).querySelector(".v-fp.on") && !card(g).querySelector(".v-nw.on"), "no mark on False");
  assert.deepEqual([...q.errors, ...r.errors], []);
  q.close();
  r.close();
  // the CLI's --verdicts: the check was right, so it is ok
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sl-nwv-"));
  fs.writeFileSync(path.join(dir, "verdicts.json"), JSON.stringify(rows.filter((x) => x.notWorker && x.verdict === "ok")));
  assert.deepEqual(readVerdicts([path.join(dir, "verdicts.json")], dir).stats, { tests_never_run: { formal: { total: 1, ok: 1, fp: 0 } } });
});

test("a skill: no example from a session where it was right but not the work, and its history says so", async () => {
  const code = (id) => `await page.locator('#step-${id}').click();\n`;
  // the worker's session: two confirmed, so the rule is proposed (two by default); the brief's: one, not the work
  const one = (id, vds) => {
    const fs_ = vds.map((_, i) => ({ check: "raw_locator", severity: "low", seq: 4, message: `e2e/tour.spec.ts:${i + 1} — raw locator`, source: "lint" }));
    return {
      id,
      name: id,
      profile: "qa-ts",
      created: at,
      events: [{ seq: 4, kind: "write", file: "e2e/tour.spec.ts", new_content: code(id) }],
      findings: fs_,
      verdicts: Object.fromEntries(fs_.map((f, i) => [Lens.fkey(f), { ...vds[i], note: vds[i].note || "", at }])),
      spec: "",
    };
  };
  const h = await hostWith([one("worker", [{ v: "ok" }, { v: "ok" }]), one("brief", [{ v: "ok", notWorker: true, note: "the brief asked for it" }])]);
  const p = await openPage(h);
  await p.ready();
  p.window.LensAI.missingKey = () => null;
  p.window.LensAI.generateSkill = async () => ({
    skill_name: "tour-tests",
    files: [
      { path: "SKILL.md", content: "---\nname: tour-tests\n---\n\n## Rules\n\n- P-01 — Role locators.\n\n" },
      { path: "references/rules.md", content: "## P-01: Role locators\n\n**Bad:** `page.locator('#step-0')`\n" },
    ],
    raw: "",
  });
  click(p.window, p.document.querySelector('.tab[data-view="calib"]'));
  await p.idle();
  // the proposed rule: the worker's two confirmed findings, not the brief's
  assert.equal(p.document.querySelector('#rules .rule[data-k="raw_locator"] b').textContent, "raw_locator — 2 confirmed in 1 session");
  p.document.querySelector("#gen-skill").click();
  const result = () => p.document.querySelector("#gen-skill-results .gen-result");
  await until(result);
  const files = [...result().querySelectorAll(".gen-skill-files .gen-file")].map((d) => [
    d.querySelector("summary").textContent,
    d.querySelector("textarea").value,
  ]);
  const bad = files.filter(([n]) => /^skill-history\/bad\/raw_locator\//.test(n));
  assert.deepEqual(
    bad.map(([, t]) => t),
    [code("worker")],
    "only the worker's file",
  );
  const reviews = files.find(([n]) => n === "skill-history/reviews.md")[1];
  assert.match(reviews, /Confirmed \(2\):\n- worker, seq 4/);
  assert.match(reviews, /Right, not the work \(1\):\n- brief, seq 4: .* — «the brief asked for it»/);
  assert.deepEqual(p.errors, []);
  p.close();
});
