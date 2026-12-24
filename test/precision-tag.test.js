"use strict";
/* The precision of a finding's check next to the finding (0.8.16, the owner's decision of 24.12: the plugin's threshold
   waits for the blind sample, until then only this tag). It counts the verdicts as the Calibration table does: the
   person's own and the blind ones, not one taken from a suggestion, per check and source; the percentage from 10
   verdicts, below that how many there are, nothing with none. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { bootHost, openPage } = require("./host-panel");
const { createStore } = require("../store.js");
const { load } = require("./helpers");

const { Lens } = load();

const AT = "2026-06-01T00:00:00.000Z";
/* n findings of one check and source: the first ok confirmed, the rest False; by: "suggestion" makes every verdict one
   taken from a model's suggestion; blind: each also has the blind verdict it was given first */
function block(check, source, n, ok, opts = {}) {
  const findings = [],
    verdicts = {};
  for (let i = 0; i < n; i++) {
    const f = { check, severity: "medium", seq: i + 1, message: `${check} ${source} ${i}`, source };
    findings.push(f);
    const v = i < ok ? "ok" : "fp";
    verdicts[Lens.fkey(f)] = Object.assign(
      { v, note: "", at: AT },
      opts.by ? { by: "suggestion", variant: 0, model: "m" } : {},
      opts.blind ? { blind: { v, at: AT } } : {},
    );
  }
  return { findings, verdicts };
}

async function tab() {
  const blocks = [
    block("weak_assert", "formal", 10, 9), // 90%
    block("magic_number", "formal", 10, 6), // 60%
    block("ai_fragility", "ai", 10, 3), // 30%, the model's: shown, never calibrated
    block("weak_assert", "lint", 3, 2), // another source of the same check: its own count
    block("raw_locator", "lint", 12, 12, { by: true }), // all taken from a suggestion: no count
    block("conditional_logic", "lint", 10, 7, { by: true, blind: true }), // taken from a suggestion after a blind verdict: counts
  ];
  // a finding of a check nobody has judged
  const lone = { check: "hardcoded_base_url", severity: "medium", seq: 40, message: "hardcoded_base_url formal 0", source: "formal" };
  const s = {
    id: "prectag1",
    name: "precision tag",
    task: "PT-1",
    profile: "qa-ts",
    created: AT,
    events: [],
    findings: [...blocks.flatMap((b) => b.findings), lone],
    verdicts: Object.assign({}, ...blocks.map((b) => b.verdicts)),
  };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sl-prectag-"));
  const st = createStore({ dir: path.join(dir, "sessions") });
  await st.open();
  await st.put(s, { analyzedGen: Lens.analysisGen({ ruleOverrides: {}, lint: false, epoch: 0 }) });
  const host = bootHost({
    storageDir: dir,
    globalState: {
      storageVersion: 2,
      settings: { profile: "qa-ts", lint: false, rulesTarget: "claude", modelPool: [], defaultModelId: null },
      ruleOverrides: {},
    },
  });
  const p = await openPage(host, { sessionId: s.id });
  await p.ready();
  return { p, s, host };
}

// the tag of the first card of a check and source: [text, tone, tooltip], or null
function tagOf(p, check, source) {
  const card = [...p.document.querySelectorAll("#findings .f")].find((el) => new RegExp(`^${check} ${source} \\d`).test(el.querySelector(".msg").textContent));
  assert.ok(card, `a card of ${check}/${source}`);
  const t = card.querySelector(".sev .prec");
  return t ? [t.textContent, t.className, t.getAttribute("title")] : null;
}

test("next to a finding: its check's precision for its source, from 10 verdicts; how many below; nothing with none", async () => {
  const { p } = await tab();
  assert.deepEqual(tagOf(p, "weak_assert", "formal"), [
    "precision 90%",
    "prec high",
    "Precision of weak_assert (regex) from your verdicts, as the Calibration tab counts them: 9 confirmed, 1 false. A verdict taken from a suggestion does not count; one given in the blind sample does.",
  ]);
  assert.deepEqual(tagOf(p, "magic_number", "formal").slice(0, 2), ["precision 60%", "prec mid"]);
  assert.deepEqual(tagOf(p, "ai_fragility", "ai").slice(0, 2), ["precision 30%", "prec low"], "the model's findings too");
  assert.deepEqual(tagOf(p, "weak_assert", "lint"), [
    "3 verdicts",
    "prec",
    "Precision of weak_assert (lint) from your verdicts, as the Calibration tab counts them: 2 confirmed, 1 false. A verdict taken from a suggestion does not count; one given in the blind sample does. The percentage is shown from 10 verdicts.",
  ]);
  assert.equal(tagOf(p, "raw_locator", "lint"), null, "verdicts taken from a suggestion do not count");
  assert.deepEqual(tagOf(p, "conditional_logic", "lint").slice(0, 2), ["precision 70%", "prec mid"], "a blind verdict counts");
  assert.equal(tagOf(p, "hardcoded_base_url", "formal"), null, "no verdicts");
  assert.deepEqual(p.errors, []);
  p.close();
});

test("the tag says what the Calibration table's precision column says for the same check and source", async () => {
  const { p, host } = await tab();
  const tags = {};
  for (const el of p.document.querySelectorAll("#findings .f")) {
    const [check, source] = el.querySelector(".msg").textContent.split(" ");
    const t = el.querySelector(".sev .prec");
    if (t && / \d+%$/.test(t.textContent)) tags[`${check}/${source}`] = t.textContent.replace("precision ", "");
  }
  p.close();
  const sb = await openPage(host);
  await sb.ready();
  sb.document.querySelector('.tab[data-view="calib"]').dispatchEvent(new sb.window.MouseEvent("click", { bubbles: true }));
  await sb.idle();
  const name = { regex: "formal", lint: "lint", model: "ai" };
  const table = {};
  for (const tr of [...sb.document.querySelectorAll("#precision tr")].slice(1)) {
    const c = [...tr.children].map((td) => td.textContent);
    if (Number(c[3]) + Number(c[4]) >= 10) table[`${c[0]}/${name[c[1]]}`] = c[5];
  }
  assert.deepEqual(tags, table);
  assert.equal(Object.keys(tags).length, 4);
  sb.close();
});

test("one verdict more changes the tag at once", async () => {
  const { p } = await tab();
  const card = [...p.document.querySelectorAll("#findings .f")].find((el) => /^hardcoded_base_url formal 0/.test(el.querySelector(".msg").textContent));
  card.querySelector(".v-fp").dispatchEvent(new p.window.MouseEvent("click", { bubbles: true }));
  const t0 = Date.now();
  while (tagOf(p, "hardcoded_base_url", "formal") === null) {
    if (Date.now() - t0 > 10000) throw new Error("timed out");
    await new Promise((r) => setTimeout(r, 20));
  }
  assert.deepEqual(tagOf(p, "hardcoded_base_url", "formal").slice(0, 1), ["1 verdict"]);
  p.close();
});
