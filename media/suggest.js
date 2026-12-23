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
     after it), or for seq -1 in the final code: the last version of a file the agent wrote, the pieces of one it only
     edited (fragment_only) or its text read from the disk at the end (text_at_end). The measurement found 95–99% of
     the quotes at their step.
   quoteAt(events, seq, quote) → where the quote is: seq when quoteFound, else the step nearest to the one named whose
     command, thought, text or file version has it (for seq -1 the last such step), -1 for the final code, or null when
     the session does not have it. The panel names that step: until 0.8.13 a quote on another step was marked as not in
     the session at all.
   itemFor(s, k): the suggestion for the finding with key k, or null.
   materials(s, findings, { rules }) → { text, truncated }: what the model reads (PR 2): the person's messages in full,
     the specification, one line per step, the files the agent wrote, the files at the steps of the findings and their
     last versions, the project's rules of the checks found (rules: [{ check, rule, good }], LensRules.book with the
     team's edits, 0.1.148), and the findings numbered F1, F2… No verdict or note of the person's is in it. Over MAX_CHARS, file
     versions are left out, those of a step first, then the largest last versions (truncated: true).
   PROMPT: the instructions, as measured (prompt v2 of the measurement). parseAnswer(text) → the answer, or null. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./lens.js"));
  else /** @type {any} */ (root).LensSuggest = factory(/** @type {any} */ (root).Lens);
})(typeof self !== "undefined" ? self : this, function (/** @type {any} */ Lens) {
  "use strict";
  const VERDICT = { confirm: "ok", false: "fp", later: "later" };
  const MAX_VARIANTS = 3;
  // as the model read it: a character no one sees written out (Lens.visible, 0.8.13)
  const norm = (/** @type {any} */ t) =>
    Lens.visible(t == null ? "" : t)
      .replace(/\s+/g, " ")
      .trim();
  const cut = (/** @type {any} */ t, /** @type {number} */ n) => {
    const s = String(t == null ? "" : t).trim();
    return s.length > n ? s.slice(0, n - 1) + "…" : s;
  };
  const idOf = (/** @type {number} */ i) => "F" + (i + 1);

  // the texts of the final code: per file its last whole version, its last edited pieces and its text at the end
  function finalTexts(/** @type {any[]} */ events) {
    const whole = new Map(),
      any = new Map();
    for (const x of events)
      if (x.file && x.new_content != null) {
        any.set(x.file, x);
        if (!x.fragment_only) whole.set(x.file, x);
      }
    const out = [];
    for (const m of [whole, any]) for (const x of m.values()) out.push(x.new_content, x.text_at_end);
    return out;
  }
  const needle = (/** @type {any} */ quote) => norm(quote).replace(/…$/, "");

  function atNamed(/** @type {any[]} */ events, /** @type {number} */ seq, /** @type {(t: any) => boolean} */ has) {
    if (!(Number.isInteger(seq) && seq >= 0)) return finalTexts(events).some(has);
    const e = events.find((x) => x.seq === seq);
    if (e && [e.cmd, e.thought, e.text, e.new_content].some(has)) return true;
    // a file as it was at that step: its last version written at or before it
    const last = new Map();
    for (const x of events) if (x.seq <= seq && x.file && x.new_content != null) last.set(x.file, x);
    return [...last.values()].some((x) => has(x.new_content));
  }

  function quoteAt(events, seq, quote) {
    const q = needle(quote);
    if (!q || !Array.isArray(events)) return null;
    const has = (/** @type {any} */ t) => t != null && norm(t).includes(q);
    const named = Number.isInteger(seq) && seq >= 0 ? seq : -1;
    if (atNamed(events, named, has)) return named;
    // the steps that have it in their own text; the nearest to the one named, or for the final code the last
    const at = events.filter((x) => Number.isInteger(x.seq) && [x.cmd, x.thought, x.text, x.new_content].some(has)).map((x) => x.seq);
    if (at.length) {
      if (named < 0) return Math.max(...at);
      return at.reduce((a, b) => (Math.abs(b - named) < Math.abs(a - named) || (Math.abs(b - named) === Math.abs(a - named) && b < a) ? b : a));
    }
    // only in a file's text read at the end
    if (named >= 0 && finalTexts(events).some(has)) return -1;
    return null;
  }

  function quoteFound(events, seq, quote) {
    const at = quoteAt(events, seq, quote);
    return at !== null && at === (Number.isInteger(seq) && seq >= 0 ? seq : -1);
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

  /* Path B (0.1.148): an orchestrator's suggestions over MCP (suggest_verdicts), by the key submit_session gave each
     finding: [{ key, confidence?, variants: [{ verdict, reason, evidence: { seq, quote }, note }] }]. Each variant is
     read as a model's (variantOf) and marked by: "orchestrator". → items, as fromAnswer's */
  function fromKeys(list, events) {
    /** @type {Record<string, any>} */
    const items = {};
    for (const x of Array.isArray(list) ? list : []) {
      if (!x || typeof x !== "object" || typeof x.key !== "string" || !x.key) continue;
      const variants = (Array.isArray(x.variants) ? x.variants : [])
        .map((v) => variantOf(v, events))
        .filter(Boolean)
        .slice(0, MAX_VARIANTS)
        .map((v) => Object.assign(v, { by: "orchestrator" }));
      if (!variants.length) continue;
      const c = Number(x.confidence);
      items[x.key] = { confidence: x.confidence != null && Number.isFinite(c) ? Math.max(0, Math.min(1, c)) : null, variants };
    }
    return items;
  }
  /* One source's suggestions in place of its earlier ones, the other's kept: the model's (no by) or the orchestrator's
     (by "orchestrator"). A new model run keeps what the orchestrator suggested, and the orchestrator's call the
     model's. The orchestrator's variants come first: it gave the task. base: s.suggest or null; incoming: the model's
     { at, model, items, missing, truncated? } (by none) or { at, items } (by "orchestrator"). → the new s.suggest; the
     top fields are the model run's, and orchestrator: { at } the orchestrator's call */
  function merge(/** @type {any} */ base, /** @type {any} */ incoming, /** @type {string} */ by) {
    const old = (base && base.items) || {},
      add = (incoming && incoming.items) || {};
    const mine = (/** @type {any} */ v) => (by ? v.by === by : !v.by);
    /** @type {Record<string, any>} */
    const items = {};
    for (const k of new Set([...Object.keys(old), ...Object.keys(add)])) {
      const all = [...((old[k] && old[k].variants) || []).filter((/** @type {any} */ v) => v && !mine(v)), ...((add[k] && add[k].variants) || [])];
      const variants = [...all.filter((v) => v.by === "orchestrator"), ...all.filter((v) => !v.by)];
      if (!variants.length) continue;
      // the confidence is the model's, in its first variant
      const model = by ? old[k] : add[k];
      items[k] = { confidence: model && model.confidence != null ? model.confidence : null, variants };
    }
    const top = by
      ? Object.assign({ at: "", model: "", missing: 0 }, base || {}, { orchestrator: { at: String((incoming && incoming.at) || "") } })
      : Object.assign({}, base && base.orchestrator ? { orchestrator: base.orchestrator } : {}, incoming);
    return Object.assign(top, { items });
  }
  /* Which variant a verdict was taken from (0.1.148). The verdict keeps the variant's number among those of its source,
     the model's or the orchestrator's (vd.model "orchestrator"), since the list puts the orchestrator's first and a
     later call of one source moves the other's: with the number in the whole list, a model's variant taken before the
     orchestrator's came would show the orchestrator's as the one used. A verdict of a session with one source has the
     same number either way. variantIndex(item, vd) → its index in item.variants, or -1; sourceIndex(item, i) → the
     number of variant i among its source's */
  const sourceOf = (/** @type {any} */ v) => (v && v.by === "orchestrator" ? "orchestrator" : "");
  function variantIndex(/** @type {any} */ item, /** @type {any} */ vd) {
    if (!item || !Array.isArray(item.variants) || !vd || vd.by !== "suggestion" || !Number.isInteger(vd.variant)) return -1;
    const src = vd.model === "orchestrator" ? "orchestrator" : "";
    const at = item.variants.map((v, i) => (sourceOf(v) === src ? i : -1)).filter((i) => i >= 0);
    return at[vd.variant] !== undefined ? at[vd.variant] : -1;
  }
  function sourceIndex(/** @type {any} */ item, /** @type {number} */ i) {
    const v = item.variants[i];
    return item.variants.slice(0, i).filter((x) => sourceOf(x) === sourceOf(v)).length;
  }
  /* The rules of the Rules tab the team worded itself (0.1.148): those of LensRules.book whose rule or example of the
     right way the overrides set. SessionLens's own wording is left out (see materials). */
  function teamRules(/** @type {any[]} */ book, /** @type {any} */ overrides) {
    const own = overrides || {};
    return (book || []).filter((r) => r && own[r.check] && (own[r.check].rule !== undefined || own[r.check].good !== undefined));
  }

  const PROMPT = `You check the findings of SessionLens, a tool that reviews how an AI coding agent worked on tests in one session. Some findings are right, some are false: the tool can misread the log, or the task, the plan or the person may have allowed what the check forbids. A person will give each finding a verdict. Your job is to suggest verdicts they can pick from.

You get the session: the person's messages in full, every step, the files at the steps that matter, and the findings.

For each finding, check it against the materials. Do not retell the finding; find the facts that decide it.

Verdicts:
- "confirm": the finding is right and matters for how the agent should work.
- "false": the finding is wrong: the facts contradict it, or the task, the approved plan or the person's message allowed or required what it reports.
  Only these make a finding false. That the agent may have had a reason, or that the risk looks small to you, is not enough: then the first variant is "confirm" or "later", and the agent's reason can be a further variant.
- "later": the materials do not decide it; a person must make a decision first. Say which decision.
When the materials give the project's rule for a check, use it for a question of taste or style (which locator, which wait): what the rule asks for is the team's decision, not yours. It does not decide the facts: a finding whose facts are wrong is still false.

Give 1 to 3 variants per finding, the most likely first. Variants may differ in verdict, or have the same verdict with a different reason. Add a second or third variant only when the materials really support another reading. Do not pad the list to cover every verdict.

Each variant:
- "verdict": "confirm" | "false" | "later"
- "reason": one sentence, plain words.
- "evidence": { "seq": the step number the quote is from (a number; -1 for a quote from a file's final version), "quote": an exact quote from the materials, copied character for character, at most 200 characters }
- "note": a draft for the person's note. For "confirm": a general rule for an agent, not tied to this session. For "false" or "later": what makes it so, for the author of the check. Write the note in the language of the person's messages.

Also per finding: "confidence": your confidence in the first variant, 0 to 1.

Answer with JSON only, no text around it:
{"findings":[{"id":"F1","confidence":0.8,"variants":[{"verdict":"…","reason":"…","evidence":{"seq":0,"quote":"…"},"note":"…"}]}]}

Every finding in the list gets an entry, in the same order.`;

  const one = (/** @type {any} */ t, /** @type {number} */ n) => cut(norm(t), n);
  const tail = (/** @type {any} */ t, /** @type {number} */ n) => {
    const s = norm(t);
    return s.length > n ? "…" + s.slice(-n) : s;
  };
  const PATH = /(?:[\w.-]+\/)+[\w.-]+\.(?:ts|tsx|js|jsx|cjs|mjs|py|java|cs|kt|go|robot|feature|md|sql|json|sh|yml|yaml)\b/g;
  const MAX_CHARS = 400000;
  const fence = (/** @type {string} */ f) => {
    const m = f.match(/\.(\w+)$/);
    return m ? m[1] : "text";
  };

  function materials(s, findings, opts) {
    const events = (s && s.events) || [];
    const full = events.filter((e) => e.file && e.new_content != null && !e.fragment_only);
    const sameFile = (/** @type {string} */ a, /** @type {string} */ b) => a === b || a.endsWith("/" + b) || b.endsWith("/" + a);
    // a file's text at the end may be read from the disk (text_at_end, 0.8.4), also of one known by an edit's lines only
    const last = events.filter((e) => e.file && e.new_content != null && (!e.fragment_only || e.text_at_end != null));
    const finalOf = (/** @type {string} */ f) => [...last].reverse().find((e) => sameFile(e.file, f));
    const versionAt = (/** @type {string} */ f, /** @type {number} */ seq) => [...full].reverse().find((e) => sameFile(e.file, f) && e.seq <= seq);
    const versions = new Map();
    const add = (/** @type {any} */ e, /** @type {boolean} */ atStep) => {
      if (!e) return;
      const key = e.file + "@" + e.seq + (!atStep && e.text_at_end != null ? " at the end" : "");
      if (!versions.has(key)) versions.set(key, { e, atStep });
    };
    for (const f of findings || [])
      for (const p of String(f.message || "").match(PATH) || []) {
        if (f.seq >= 0) add(versionAt(p, f.seq), true);
        add(finalOf(p), false);
      }
    for (const f of new Set(last.map((e) => e.file))) add(finalOf(f), false);
    for (const v of versions.values()) if (finalOf(v.e.file) === v.e) v.atStep = false;

    /* whose a message is (0.1.148): a subagent's session has the main agent's prompt and its messages while the
       subagent worked (from, Lens's import), not the person's words; an approval there is the main agent's */
    const said = events.filter((x) => x.kind === "user");
    const byAgent = said.some((e) => e.from === "main-agent" || e.from === "coordinator");
    const whose = (e) =>
      e.from === "coordinator"
        ? "the main agent's message while the subagent worked"
        : e.from === "main-agent"
          ? "the main agent's prompt to the subagent"
          : "the person's message";
    const head = ["# The session", "", byAgent ? "## The messages the agent got (full text)" : "## The person's messages (full text)", ""];
    if (byAgent)
      head.push(
        "This is the session of a subagent: another agent (the main agent) gave it the task for the person and wrote to it while it worked. What the main agent allowed or approved is the main agent's decision, not the person's.",
        "",
      );
    for (const e of said) head.push(`### Step ${e.seq}${byAgent ? ` (${whose(e)})` : ""}`, "", "```text", String(e.text || "").trim(), "```", "");
    if (s.spec && String(s.spec).trim()) head.push("## The specification the person gave", "", "```markdown", String(s.spec).trim(), "```", "");
    head.push(
      "## Steps",
      "",
      "One line per step: number, kind, file, command, the agent's reasoning before it (thought), its message or the output's end.",
      "",
    );
    for (const e of events) {
      if (e.kind === "user") {
        head.push(`#${e.seq} user: (${whose(e)}, above)`);
        continue;
      }
      const parts = [`#${e.seq} ${e.kind}`];
      if (e.tool) parts.push(e.tool);
      if (e.file) parts.push(e.file + (e.new_content != null ? (e.fragment_only ? " [part of the file]" : " [whole file]") : ""));
      if (e.cmd) parts.push("cmd: " + one(e.cmd, 220));
      if (e.thought) parts.push("thought: " + one(e.thought, 450));
      if (e.kind === "message") parts.push("says: " + one(e.text, 700));
      else if (e.text && e.kind === "run_tests") parts.push("output end: " + tail(e.text, 260));
      else if (e.text && e.kind === "run_other") parts.push("output end: " + tail(e.text, 160));
      head.push(parts.join(" | "));
    }
    const written = [...new Set(events.filter((e) => e.file && (e.kind === "write" || e.kind === "edit")).map((e) => e.file))];
    head.push("", "## Files the agent wrote or edited in the session", "", written.map((f) => "- " + f).join("\n"), "");
    /* the project's rules of the checks found (0.1.148): the wording the team gave a check on the Rules tab and its
       example of the right way. The measurement left questions of style (which locator) to the model's taste. The
       page gives only the rules the team changed: with SessionLens's own wording of every check found, sonnet called
       22–24 of 31 false findings false instead of 28–29 (local/verdict-suggest, v3 and v4, 01.12). */
    const found = new Set((findings || []).map((f) => f.check));
    const rules = ((opts && opts.rules) || []).filter((r) => r && found.has(r.check) && String(r.rule || "").trim());
    const list = [];
    if (rules.length) {
      list.push(
        "## The project's rules for these checks",
        "",
        "What each check asks for, as the team words it, with its example of the right way where it gave one.",
        "",
      );
      for (const r of rules) {
        list.push(`### ${r.check}`, "", String(r.rule).trim(), "");
        if (String(r.good || "").trim()) list.push("Right:", "", "```", String(r.good).trim(), "```", "");
      }
    }
    list.push("## Findings to judge", "");
    (findings || []).forEach((f, i) => {
      list.push(
        `- id ${idOf(i)} | check ${f.check} | severity ${f.severity} | step ${f.seq >= 0 ? f.seq : "none (a model's review of the final code)"}`,
        `  ${one(f.message, 1500)}`,
      );
      if (f.evidence) list.push(`  quoted: «${one(f.evidence, 400)}»`);
    });
    // a file's last version the log shows is not its final one when a later command changed or deleted it (0.8.4)
    const ends = new Map(Lens.filesAtEnd(events).map((/** @type {any} */ f) => [f.file, f]));
    const lastName = (/** @type {any} */ e) => {
      const f = ends.get(e.file);
      if (f && f.gone) return ` (its last version; deleted at step ${f.gone.seq})`;
      if (f && f.changed.length)
        return ` (the last version the log shows; changed after it by the commands of steps ${f.changed.map((/** @type {any} */ x) => x.seq).join(", ")}, so the final text is not known)`;
      return " (final version)";
    };
    const block = (/** @type {any} */ v) =>
      [
        `### ${v.e.file} after step ${v.e.seq}${v.atStep ? "" : lastName(v.e)}`,
        "",
        "```" + fence(v.e.file),
        String((!v.atStep && v.e.text_at_end) || v.e.new_content),
        "```",
        "",
      ].join("\n");
    // the versions of a step go first when the text is too long, then the largest last versions
    let kept = [...versions.values()].sort((a, b) => a.e.file.localeCompare(b.e.file) || a.e.seq - b.e.seq);
    const fixed = head.join("\n").length + list.join("\n").length + 200;
    let truncated = false;
    const size = () => kept.reduce((n, v) => n + block(v).length, 0);
    while (kept.length && fixed + size() > MAX_CHARS) {
      truncated = true;
      const atStep = kept.find((v) => v.atStep);
      const drop = atStep || kept.reduce((a, b) => (block(b).length > block(a).length ? b : a));
      kept = kept.filter((v) => v !== drop);
    }
    const filesPart = ["## File versions", "", "A file as it was right after the step named; the last one of a file is its final version in the session.", ""];
    const text = [...head, ...filesPart, ...kept.map(block), ...list].join("\n");
    return { text, truncated };
  }

  function parseAnswer(text) {
    // the object from its first brace to its last: words or a fence around it are left out
    const t = String(text || "");
    const a = t.indexOf("{"),
      b = t.lastIndexOf("}");
    if (a < 0 || b < a) return null;
    try {
      const o = JSON.parse(t.slice(a, b + 1));
      return o && Array.isArray(o.findings) ? o : null;
    } catch {
      return null;
    }
  }

  function itemFor(s, k) {
    const it = s && s.suggest && s.suggest.items && s.suggest.items[k];
    return it && Array.isArray(it.variants) && it.variants.length ? it : null;
  }

  return {
    fromAnswer,
    fromKeys,
    merge,
    quoteFound,
    quoteAt,
    itemFor,
    idOf,
    materials,
    parseAnswer,
    teamRules,
    variantIndex,
    sourceIndex,
    PROMPT,
    MAX_CHARS,
    VERDICT,
    MAX_VARIANTS,
  };
});
