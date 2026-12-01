// @ts-check
/* Verdict suggestions (exp/verdict-suggest): a model's variants of a verdict for each finding, kept on the session as
   s.suggest; the person picks one and presses Use, or decides alone. No DOM.

   The model reads the session and answers per finding with one to three variants, the most likely first. Variants can
   differ in their verdict, or share it with another reason (the owner's decision, 01.12.2026). Measured before this
   was built (local/verdict-suggest, 01.12.2026): with the prompt that only lets "false" stand when the facts or the
   task say so, the first variant was right for 38 of 38 false findings of two DD24 sessions and 19 of 24 of seven lab
   sessions, and called 9 of 50 and 2 of 26 true findings false.

   fromAnswer(answer, findings, events, meta) → { at, model, items, missing }: answer { findings: [{ id, confidence,
     variants: [{ verdict, reason, evidence: { seq, quote }, note }] }] }, the findings in the order the materials
     numbered them (ids F1, F2…, idOf). items: { [fkey]: { confidence, variants: [{ v, reason, seq, quote, found, note }] } }
     with v "ok", "fp" or "later" as the verdict buttons have it; missing: the findings the answer gave nothing for.
   quoteFound(events, seq, quote): the quote is in the step it names (its command, thought, text or file as it was
     after it), or for seq -1 in the last version of a file the agent wrote. A quote the session does not have is shown
     as such: the measurement found 95–99% of the quotes at their step.
   itemFor(s, k): the suggestion for the finding with key k, or null. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./lens.js"));
  else /** @type {any} */ (root).LensSuggest = factory(/** @type {any} */ (root).Lens);
})(typeof self !== "undefined" ? self : this, function (/** @type {any} */ Lens) {
  "use strict";
  const VERDICT = { confirm: "ok", false: "fp", later: "later" };
  const MAX_VARIANTS = 3;
  const norm = (/** @type {any} */ t) =>
    String(t == null ? "" : t)
      .replace(/\s+/g, " ")
      .trim();
  const cut = (/** @type {any} */ t, /** @type {number} */ n) => {
    const s = String(t == null ? "" : t).trim();
    return s.length > n ? s.slice(0, n - 1) + "…" : s;
  };
  const idOf = (/** @type {number} */ i) => "F" + (i + 1);

  function quoteFound(events, seq, quote) {
    const q = norm(quote).replace(/…$/, "");
    if (!q || !Array.isArray(events)) return false;
    const has = (/** @type {any} */ t) => norm(t).includes(q);
    if (Number.isInteger(seq) && seq >= 0) {
      const e = events.find((x) => x.seq === seq);
      if (e && [e.cmd, e.thought, e.text, e.new_content].some(has)) return true;
      // a file as it was at that step: its last version written at or before it
      const last = new Map();
      for (const x of events) if (x.seq <= seq && x.file && x.new_content != null) last.set(x.file, x);
      return [...last.values()].some((x) => has(x.new_content));
    }
    const last = new Map();
    for (const x of events) if (x.file && x.new_content != null && !x.fragment_only) last.set(x.file, x);
    return [...last.values()].some((x) => has(x.new_content));
  }

  function variantOf(/** @type {any} */ x, /** @type {any[]} */ events) {
    if (!x || typeof x !== "object") return null;
    const v = VERDICT[String(x.verdict || "").toLowerCase()];
    if (!v) return null;
    const ev = x.evidence && typeof x.evidence === "object" ? x.evidence : {};
    const seq = Number.isInteger(Number(ev.seq)) ? Number(ev.seq) : -1;
    const quote = cut(ev.quote, 200);
    return { v, reason: cut(x.reason, 300), seq, quote, found: quoteFound(events, seq, quote), note: cut(x.note, 1000) };
  }

  function fromAnswer(answer, findings, events, meta) {
    const list = answer && Array.isArray(answer.findings) ? answer.findings : [];
    const byId = new Map(list.filter((x) => x && typeof x === "object").map((x) => [String(x.id), x]));
    const items = {};
    let missing = 0;
    (findings || []).forEach((f, i) => {
      const a = byId.get(idOf(i));
      const variants =
        a && Array.isArray(a.variants)
          ? a.variants
              .map((x) => variantOf(x, events))
              .filter(Boolean)
              .slice(0, MAX_VARIANTS)
          : [];
      if (!variants.length) {
        missing++;
        return;
      }
      const c = Number(a.confidence);
      items[Lens.fkey(f)] = { confidence: Number.isFinite(c) ? Math.max(0, Math.min(1, c)) : null, variants };
    });
    const m = meta || {};
    return { at: m.at || new Date().toISOString(), model: String(m.model || ""), items, missing };
  }

  function itemFor(s, k) {
    const it = s && s.suggest && s.suggest.items && s.suggest.items[k];
    return it && Array.isArray(it.variants) && it.variants.length ? it : null;
  }

  return { fromAnswer, quoteFound, itemFor, idOf, VERDICT, MAX_VARIANTS };
});
