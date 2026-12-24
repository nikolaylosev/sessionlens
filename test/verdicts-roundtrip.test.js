"use strict";
/* 0.1.116: verdicts.json round trip. The export leaves out no verdict an "off" check keeps hidden (calibHidden), the
   import finds those findings too, and importing the same file twice does not count its rows twice. Only "ok" and
   "fp" count for calibration, as in Lens.sessionSummary. The real panel and host. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { bootHost, openPage } = require("./host-panel");
const { createStore } = require("../store.js");
const { load, M } = require("./helpers");

const { Lens } = load();
const LensDemo = require(M("demo-session.js"));
const cfg = Lens.profile("qa-ts");
const at = "2026-10-01T00:00:00.000Z";
const EVENTS = [{ seq: 1, kind: "write", file: "e2e/a.spec.ts", new_content: "test('a', async ({ page }) => {\n  await page.waitForTimeout(3000);\n});\n" }];

// a session whose sleep finding an "off" check hides, with a verdict on it and on a shown finding
function session(withVerdicts = true) {
  const all = Lens.runChecks(EVENTS, cfg);
  const sleep = all.find((f) => f.check === "sleep_or_skip_added");
  const shown = all.filter((f) => f !== sleep);
  const verdicts = withVerdicts ? { [Lens.fkey(sleep)]: { v: "fp", note: "", at }, [Lens.fkey(shown[0])]: { v: "ok", note: "", at } } : {};
  return { id: "rt1", name: "round trip", task: "", profile: "qa-ts", created: at, events: EVENTS, findings: shown, calibHidden: [sleep], verdicts, spec: "" };
}
async function host(sessions) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sl-rt-"));
  const st = createStore({ dir: path.join(dir, "sessions") });
  await st.open();
  for (const s of sessions) await st.put(s, { analyzedGen: Lens.analysisGen({ ruleOverrides: {}, lint: false, epoch: 0 }) });
  const h = bootHost({
    storageDir: dir,
    globalState: { storageVersion: 2, settings: { profile: "qa-ts", lint: false, rulesTarget: "claude", modelPool: [], defaultModelId: null } },
  });
  const p = await openPage(h);
  await p.ready();
  return { dir, p };
}
async function until(fn, ms = 5000) {
  for (let t = Date.now(); !fn(); await new Promise((r) => setTimeout(r, 20))) if (Date.now() - t > ms) throw new Error("timed out");
}
async function importFile(p, rows) {
  const input = p.document.querySelector("#import-file");
  const file = new p.window.File([JSON.stringify(rows)], "verdicts.json", { type: "application/json" });
  Object.defineProperty(input, "files", { value: [file], configurable: true });
  const before = p.document.querySelector("#import-status").textContent;
  input.dispatchEvent(new p.window.Event("change", { bubbles: true }));
  await until(() => p.document.querySelector("#import-status").textContent !== before);
  await p.idle();
  return p.document.querySelector("#import-status").textContent;
}
const external = (p) => {
  const m = p.sent.filter((x) => x.type === "storage:set" && x.payload.values.external).pop();
  return m ? m.payload.values.external : [];
};

test("Export verdicts.json writes the verdicts of hidden findings too, marked hidden", async () => {
  const { p } = await host([session()]);
  p.document.querySelector("#export-verdicts").dispatchEvent(new p.window.MouseEvent("click", { bubbles: true }));
  await until(() => p.sent.some((m) => m.type === "save:file"));
  const rows = JSON.parse(p.sent.find((m) => m.type === "save:file").payload.content);
  assert.deepEqual(
    rows.map((r) => [r.check, r.verdict, r.hidden]).sort(),
    [
      ["sleep_or_skip_added", "fp", true],
      [session().findings[0].check, "ok", undefined],
    ].sort(),
  );
  assert.deepEqual(p.errors, []);
  p.close();
});

test("Export verdicts.json leaves out the demo session: it does not count for calibration, here or where the file goes", async () => {
  const demo = Object.assign(session(), { id: LensDemo.ID, name: LensDemo.NAME });
  const { p } = await host([session(), demo]);
  p.document.querySelector("#export-verdicts").dispatchEvent(new p.window.MouseEvent("click", { bubbles: true }));
  await until(() => p.sent.some((m) => m.type === "save:file"));
  const rows = JSON.parse(p.sent.find((m) => m.type === "save:file").payload.content);
  assert.deepEqual([...new Set(rows.map((r) => r.session))], ["round trip"]);
  assert.equal(rows.length, 2);
  p.close();
});

test("importing the same verdicts.json twice keeps its rows once", async () => {
  const rows = [
    { session: "elsewhere", check: "weak_assert", source: "formal", message: "e2e/b.spec.ts: weak assert", verdict: "fp" },
    { session: "elsewhere", check: "magic_number", source: "formal", message: "e2e/b.spec.ts: magic number 3000", verdict: "ok" },
    { session: "elsewhere", check: "fragile_wait", source: "lint", message: "e2e/b.spec.ts: networkidle", verdict: "skip" },
  ];
  const { p } = await host([]);
  assert.match(await importFile(p, rows), /external findings added: 3$/);
  assert.equal(external(p).length, 3);
  assert.match(await importFile(p, rows), /external findings added: 0 · 3 rows already imported, skipped$/);
  assert.equal(external(p).length, 3, "no second copy");
  assert.equal(external(p).find((r) => r.check === "fragile_wait").verdict, null, "an unknown verdict is no verdict");
  p.close();
});

test("an imported verdict lands on a finding an off check hides, in the session itself", async () => {
  const exported = [
    { session: "round trip", check: "sleep_or_skip_added", source: "formal", message: session().calibHidden[0].message, verdict: "fp", hidden: true },
  ];
  const { dir, p } = await host([session(false)]);
  assert.match(await importFile(p, exported), /verdicts merged: 1, external findings added: 0$/);
  assert.equal(external(p).length, 0);
  const st = createStore({ dir: path.join(dir, "sessions") });
  await st.open();
  const s = (await st.get("rt1")).session;
  assert.deepEqual(
    Object.values(s.verdicts).map((v) => v.v),
    ["fp"],
  );
  p.close();
});

test("a verdict taken from a suggestion keeps its source through Export and Import (exp/verdict-suggest)", async () => {
  // exported: by "suggestion" on its row
  const s = session();
  const shownKey = Lens.fkey(s.findings[0]);
  s.verdicts[shownKey] = { v: "ok", note: "taken", at, by: "suggestion", variant: 1, model: "sonnet" };
  const { p } = await host([s]);
  p.document.querySelector("#export-verdicts").dispatchEvent(new p.window.MouseEvent("click", { bubbles: true }));
  await until(() => p.sent.some((m) => m.type === "save:file"));
  const rows = JSON.parse(p.sent.find((m) => m.type === "save:file").payload.content);
  assert.deepEqual(
    rows.map((r) => [r.verdict, r.by]).sort(),
    [
      ["fp", undefined],
      ["ok", "suggestion"],
    ].sort(),
  );
  p.close();
  // imported into a session without verdicts: merged with its source; a row that matches nothing stays external with it
  const { dir, p: q } = await host([session(false)]);
  const shown = session().findings[0];
  const back = [
    { session: "round trip", check: shown.check, source: "formal", message: shown.message, verdict: "ok", by: "suggestion" },
    { session: "elsewhere", check: "weak_assert", source: "formal", message: "e2e/b.spec.ts: weak assert", verdict: "fp", by: "suggestion" },
  ];
  assert.match(await importFile(q, back), /verdicts merged: 1, external findings added: 1$/);
  assert.equal(external(q)[0].by, "suggestion");
  const st = createStore({ dir: path.join(dir, "sessions") });
  await st.open();
  const vd = (await st.get("rt1")).session.verdicts[Lens.fkey(shown)];
  assert.deepEqual([vd.v, vd.by], ["ok", "suggestion"]);
  // and the Calibration table counts neither as confirmed or false
  q.document.querySelector('.tab[data-view="calib"]').dispatchEvent(new q.window.MouseEvent("click", { bubbles: true }));
  await q.idle();
  const row = (check) =>
    [...q.document.querySelectorAll("#precision tr")].map((tr) => [...tr.children].map((td) => td.textContent)).find((r) => r[0] === check);
  assert.deepEqual(row("weak_assert").slice(2, 5), ["1", "0", "0"], "the external row: counted, neither confirmed nor false");
  assert.deepEqual(row(shown.check).slice(2, 5), ["1", "0", "0"], "the merged verdict: the same");
  assert.deepEqual(q.errors, []);
  q.close();
});

test("two rows whose findings' texts part after 40 characters land on two findings (0.8.19)", async () => {
  const P = "e2e/tests/site-panel/tmp-canary-session37.spec.ts";
  const a = { check: "weak_assert", severity: "medium", seq: 1, message: `${P}:26 — a weak assertion: toBeTruthy()`, source: "formal" };
  const b = { ...a, message: `${P}:35 — a weak assertion: toBeTruthy()` };
  const s = Object.assign(session(false), { findings: [a, b], calibHidden: [] });
  const { dir, p } = await host([s]);
  const row = (x, verdict) => ({ session: "round trip", check: x.check, source: "formal", message: x.message, verdict });
  assert.match(await importFile(p, [row(a, "ok"), row(b, "fp")]), /verdicts merged: 2, external findings added: 0$/);
  const st = createStore({ dir: path.join(dir, "sessions") });
  await st.open();
  const got = (await st.get("rt1")).session.verdicts;
  assert.deepEqual([got[Lens.fkey(a)].v, got[Lens.fkey(b)].v], ["ok", "fp"]);
  p.close();
});
