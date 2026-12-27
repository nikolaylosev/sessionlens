// @ts-check
/* SessionLens panel — export of verdicts and the Calibration tab. Part of the panel's source (src/webview); `npm run build` bundles it into
   media/app.js. Split out of the single app.js in phase 7 (7B.4) without changing behaviour. */
import { $, SEV, T, devLog, esc, fkey, genId, rulesFileText, rulesTargetLabel, save, srcLabel, state } from "./common.js";
import {
  blindStatsBySource,
  calibStatsBySource,
  curS,
  fetchSessions,
  isDemo,
  metas,
  needEngine,
  onGenChanged,
  scopeNote,
  sessionStore,
  shownMetas,
  updateSession,
} from "./store.js";
import { readFile, renderList, show } from "./sessions.js";
import { blindLabel, blindShare, compact, renderReview, sessionCost, sessionLimits } from "./review.js";
import { profileChecks } from "./rules.js";

// set in initCalibration(), in the order the single app.js ran its statements
export let CAL_LOG_KEEP, CAL_LOG_MAX_CHARS, EXAMPLE_FILES_PER_RULE, EXAMPLE_MAX_CHARS, skillStubPath, stubText;

export function initCalibration() {
  $("#export-json").addEventListener("click", () => {
    const s = curS();
    download(`${(s.task || s.name).replace(/\W+/g, "-")}-review.json`, JSON.stringify(reportObj(s), null, 1));
  });
  $("#export-md").addEventListener("click", async () => {
    const s = curS();
    const miss = highWithoutVerdict(s);
    if (miss.length) {
      await alertDialog(T("export_block", { n: miss.length }));
      return;
    }
    const r = reportObj(s);
    const m = s.metrics || {};
    const sev = { high: "🔴", medium: "🟡", low: "⚪" };
    const md = [
      T("md_title", { t: r.task || r.session }),
      ``,
      T("md_verdict", { v: LensReport.verdictLabel(r), p: r.profile, r: m.reads, e: m.edits, re: m.readEdit ?? "—", runs: m.runs, g: m.editsToGreen ?? "—" }),
      // the session's tokens, when its transcript had them (0.1.130)
      ...(s.usage
        ? [
            T("md_tokens", {
              in: compact(s.usage.input),
              p: s.usage.input ? Math.round((100 * (s.usage.cached || 0)) / s.usage.input) : 0,
              out: compact(s.usage.output),
              req: Number.isInteger(s.usage.requests) ? ", " + T("m_tokens_req", { n: s.usage.requests }) : "",
            }),
          ]
        : []),
      // the cost, when every model of the session has a price (0.1.130)
      ...((c) => (c && c.cost !== null ? [T("md_cost", { c: c.text })] : []))(sessionCost(s)),
      ...((l) => (l ? [l.md] : []))(sessionLimits(s)),
      r.spec && r.spec.n
        ? T("md_spec", {
            n: r.spec.n,
            // requirements the parser numbered have no IDs a test can name: their coverage is not checked (LensSpec.checks)
            unc:
              r.spec.hasIds === false
                ? T("spec_auto")
                : s.coverage
                  ? T("md_unc", { list: s.coverage.uncovered.length ? s.coverage.uncovered.join(", ") : T("md_none") })
                  : "",
          })
        : T("md_no_spec"),
      ...((l) => (l ? [l] : []))(LensReport.newTestsLine(s)),
      ...LensReport.fileNotes(s),
      ``,
      T("md_confirmed"),
      ...r.findings
        .filter((f) => f.verdict && f.verdict.v === "ok" && !Lens.notWorker(f.verdict))
        .map(
          (f) =>
            `- ${sev[f.severity]} **${SEV[f.severity]}** ${f.message}${f.seq >= 0 ? ` _(seq ${f.seq})_` : ""}${f.verdict.note ? ` — ${f.verdict.note}` : ""}`,
        ),
      ``,
      // right, but the work is not at fault (0.8.12): a list of its own, only when there is one
      ...((l) => (l.length ? [T("md_not_worker"), ...l, ``] : []))(
        r.findings
          .filter((f) => Lens.notWorker(f.verdict))
          .map((f) => `- ${sev[f.severity]} ${f.message}${f.seq >= 0 ? ` _(seq ${f.seq})_` : ""}${f.verdict.note ? ` — ${f.verdict.note}` : ""}`),
      ),
      T("md_false"),
      ...r.findings.filter((f) => f.verdict && f.verdict.v === "fp").map((f) => `- ~~${f.message}~~${f.verdict.note ? ` — ${f.verdict.note}` : ""}`),
      ``,
      T("md_undecided"),
      ...r.findings
        .filter((f) => !Lens.decided(f.verdict))
        .map((f) => `- ${sev[f.severity]} ${f.message}${f.verdict ? ` _(${T("md_later")}${f.verdict.note ? `: ${f.verdict.note}` : ""})_` : ""}`),
      ``,
      ...hiddenMd(r.hiddenByCalibration, sev),
      `_sessionlens · ${new Date().toISOString().slice(0, 10)}_`,
    ].join("\n");
    navigator.clipboard.writeText(md).then(() => {
      $("#export-md").textContent = T("md_copied");
      setTimeout(() => ($("#export-md").textContent = T("md_btn")), 1500);
    });
    download(`${(s.task || s.name).replace(/\W+/g, "-")}-review.md`, md);
  });
  $("#rename").addEventListener("click", async () => {
    const s = curS();
    const name = await promptDialog(T("rename_prompt"), s.name);
    if (name === null) return;
    await renameCurrent(name.trim() || s.name);
  });
  $("#del-session").addEventListener("click", async () => {
    if (!(await confirmDialog(T("del_confirm")))) return;
    const id = state.current;
    await sessionStore.delete(id);
    delete state.loaded[id];
    delete state.index[id];
    state.current = null;
    // A dedicated session tab has nothing left to show once its session is gone — close it
    // instead of leaving an empty "pick a session" tab behind.
    if (window.SL_OPEN_SESSION) {
      window.__slCloseSelf();
      return;
    }
    show("sessions");
  });
  $("#mark-reviewed").addEventListener("click", async () => {
    const val = !curS().reviewed;
    await updateSession(state.current, (s) => {
      s.reviewed = val;
    });
    renderReview();
    renderList();
  });
  $("#rules-restore").addEventListener("click", async () => {
    if (!(await confirmDialog(T("rules_restore_confirm")))) return;
    state.rulesDismissed = {};
    await save();
    renderCalib();
  });
  $("#min-count").addEventListener("change", renderCalib);
  $("#rules-target").addEventListener("change", async (e) => {
    state.settings.rulesTarget = e.target.value;
    await save();
    renderCalib();
  });
  $("#rules-pick-all").addEventListener("click", () =>
    $("#rules")
      .querySelectorAll(".rule-pick")
      .forEach((c) => {
        c.checked = true;
      }),
  );
  $("#rules-pick-none").addEventListener("click", () =>
    $("#rules")
      .querySelectorAll(".rule-pick")
      .forEach((c) => {
        c.checked = false;
      }),
  );
  $("#copy-rules").addEventListener("click", async () => {
    const md = T("rules_title", { f: rulesTargetLabel() }) + "\n\n" + (pickedRulesMd() || T("rules_none") + "\n");
    await navigator.clipboard.writeText(rulesFileText(md));
    $("#copy-rules").textContent = T("rules_copied");
    setTimeout(() => ($("#copy-rules").textContent = T("rules_copy")), 1500);
  });
  /* Every request made from this tab is kept as it was sent and answered, like the model log inside a session:
     the last few, newest first, failures included. Segmentation and the review log their exchange in the session. */
  CAL_LOG_KEEP = 6;
  CAL_LOG_MAX_CHARS = 300000;
  $("#cal-raw-copy").addEventListener("click", async () => {
    await navigator.clipboard.writeText($("#cal-raw").value);
    $("#cal-raw-copy").textContent = T("copied");
    setTimeout(() => ($("#cal-raw-copy").textContent = T("copy")), 1200);
  });
  $("#cal-raw-dl").addEventListener("click", () => download("model-dump-calibration.txt", $("#cal-raw").value));
  $("#cal-raw-clear").addEventListener("click", async () => {
    if (!(await confirmDialog(T("cal_raw_clear_confirm")))) return;
    state.calibLog = [];
    await save();
    renderCalLog();
  });
  $("#compress-rules").addEventListener("click", async () => {
    const btn = $("#compress-rules"),
      st = $("#compress-status");
    const body = pickedRulesMd();
    if (!body.trim()) {
      st.textContent = T("compress_none");
      return;
    }
    const md = T("rules_title", { f: rulesTargetLabel() }) + "\n\n" + body;
    {
      const miss = LensAI.missingKey(state.settings, "compress");
      if (miss) {
        st.textContent = T("err_no_key_for", { p: miss });
        return;
      }
    }
    const prevList = state.compressResults || [];
    let overwriteId = null;
    if (prevList.length && prevList[0].body === body) {
      const choice = await chooseDialog(T("gen_dup_msg"), [
        { label: T("gen_dup_overwrite"), value: "overwrite", primary: true },
        { label: T("gen_dup_new"), value: "new" },
      ]);
      if (choice === null) return;
      if (choice === "overwrite") overwriteId = prevList[0].id;
    }
    btn.disabled = true;
    st.textContent = T("compress_wait");
    try {
      const r = await LensAI.compressRules(md, state.settings, undefined, rulesTargetLabel());
      if (overwriteId) {
        state.compressResults = state.compressResults.map((x) =>
          x.id === overwriteId ? { id: overwriteId, at: new Date().toISOString(), markdown: r.markdown, body } : x,
        );
        await save();
        renderCompressResults(overwriteId);
      } else {
        const id = genId();
        state.compressResults = [{ id, at: new Date().toISOString(), markdown: r.markdown, body }, ...(state.compressResults || [])];
        await save();
        renderCompressResults(id);
      }
      st.textContent = "";
      await logCal("compress", r.raw);
      devLog("compress", { target: rulesTargetLabel(), chars: md.length, result: String(r.markdown || "").length, overwrite: !!overwriteId });
    } catch (e) {
      st.textContent = T("error") + e.message;
      if (e.raw) await logCal("compress", e.raw, e.message);
      devLog("compress", { target: rulesTargetLabel(), chars: md.length, error: String(e.message || e) });
    }
    btn.disabled = false;
  });

  /* examples/ for a generated skill: the real files the agent wrote in the sessions where a rule's finding was
     confirmed, exactly as written except for masked secrets. Nothing here is written by a model, so nothing is
     invented. Rules about process (no test run, no triage) have no file and therefore no example. */
  EXAMPLE_FILES_PER_RULE = 2;
  EXAMPLE_MAX_CHARS = 40000;

  // The thin CLAUDE.md/AGENTS.md pointer both agents can share, instead of duplicating the skill's
  // content into each: a plain line of prose, so it needs no vendor-specific discovery folder — the
  // entry-point file just tells the agent to go read it, the same way for either agent. For Cursor's
  // .mdc target it is the whole file, frontmatter included.
  skillStubPath = (skillName) => `skills/${skillName}/SKILL.md`;
  stubText = (refPath) => rulesFileText(`Refer to \`${refPath}\` for domain-specific automation rules and code style.\n`);
  /* Generate skill, or update a skill that exists (0.1.141): the same rules; an update starts from the skill's folder,
     keeps its files the model does not change, and writes what changed to its history */
  const runSkill = async (update) => {
    const btn = $("#gen-skill"),
      upd = $("#gen-skill-update"),
      st = $("#gen-skill-status");
    const body = pickedRulesMd();
    if (!body.trim()) {
      st.textContent = T("compress_none");
      return;
    }
    {
      const miss = LensAI.missingKey(state.settings, "skill");
      if (miss) {
        st.textContent = T("err_no_key_for", { p: miss });
        return;
      }
    }
    let picked = null;
    if (update) {
      picked = await window.__slOpenSkillFolder();
      if (!picked) return;
      if (picked.error) {
        st.textContent = picked.error;
        return;
      }
    }
    // the skill's own files: an old one's examples/ (before 0.1.141) is history, to delete from it
    const before = picked ? picked.files.filter((f) => !/^(?:examples|skill-history)\//.test(f.path)) : [];
    const stale = picked ? picked.files.filter((f) => /^examples\//.test(f.path)).map((f) => f.path) : [];
    const prevList = state.skillResults || [];
    let overwriteId = null;
    if (!update && prevList.length && prevList[0].body === body) {
      const choice = await chooseDialog(T("gen_dup_msg"), [
        { label: T("gen_dup_overwrite"), value: "overwrite", primary: true },
        { label: T("gen_dup_new"), value: "new" },
      ]);
      if (choice === null) return;
      if (choice === "overwrite") overwriteId = prevList[0].id;
    }
    const keys = pickedRuleKeys();
    const full = await skillSessions(keys);
    // the sessions' whole files go to the skill's history, outside the skill; the model never sees them (0.1.141)
    const ex = $("#gen-skill-examples").checked
      ? LensRules.skillExamples(keys, (k) => confirmedFor(k, full), { perRule: EXAMPLE_FILES_PER_RULE, maxChars: EXAMPLE_MAX_CHARS })
      : { files: [], rows: [], masked: 0 };
    // without the evidence's sessions and steps: a skill keeps no history (0.1.141)
    const md = T("rules_title", { f: rulesTargetLabel() }) + "\n\n" + LensRules.skillInput(body);
    btn.disabled = upd.disabled = true;
    st.textContent = T(update ? "gen_skill_update_wait" : "gen_skill_wait");
    try {
      const r = await LensAI.generateSkill(md, state.settings, undefined, rulesTargetLabel(), update ? before : undefined);
      if (update) r.skill_name = picked.name; // the skill keeps its name and its folder
      const at = new Date().toISOString();
      // the skill as the model wrote it (an update: over the files as they were), its line that names the history
      const wrote = r.files.filter((f) => !/^(?:examples|skill-history)\//.test(f.path));
      const remove = [...new Set([...(r.remove || []), ...stale])];
      const own = (update ? LensRules.mergeSkill(before, wrote, remove) : wrote).map((f) =>
        f.path === "SKILL.md"
          ? {
              ...f,
              content: f.content
                .replace(/\n*History of the reviews behind this skill[^\n]*\n?/g, "\n")
                .replace(/\s*$/, "\n\n" + LensRules.historyLine(r.skill_name) + "\n"),
            }
          : f,
      );
      const history = LensRules.skillHistory(keys, (k) => reviewedFor(k, full), { name: r.skill_name, at, bad: ex.files.length > 0 });
      const changed = new Set(wrote.map((f) => f.path));
      const kept = before.map((f) => f.path).filter((p) => !changed.has(p) && !remove.includes(p));
      if (update) history.push(LensRules.skillChanges({ name: r.skill_name, at, changes: r.changes || [], remove, kept }));
      r.files = own.concat(history, ex.files);
      // checked without a model: sizes, numbering, history, the examples' names and rules, the script (0.1.141)
      try {
        r.check = LensRules.checkSkill(r.files, Object.assign(await skillContext(full), update ? { before } : {}));
      } catch (e) {
        r.check = null;
      }
      const entry = { at, skill_name: r.skill_name, files: r.files, body, check: r.check, ...(update ? { updated: true } : {}) };
      if (overwriteId) {
        state.skillResults = state.skillResults.map((x) => (x.id === overwriteId ? { id: overwriteId, ...entry } : x));
        await save();
        renderSkillResults(overwriteId);
      } else {
        const id = genId();
        state.skillResults = [{ id, ...entry }, ...(state.skillResults || [])];
        await save();
        renderSkillResults(id);
      }
      await logCal("skill", r.raw);
      const exNote = $("#gen-skill-examples").checked
        ? ex.rows.length
          ? T("gen_examples_added", { n: ex.files.length - 1, r: ex.masked }) // the files, without the README (0.1.139: a file may serve two rules)
          : T("gen_examples_none")
        : "";
      st.textContent = update ? [T("gen_skill_updated", { name: r.skill_name, n: wrote.length, k: kept.length }), exNote].filter(Boolean).join(" ") : exNote;
      // what came out, and what the check found (0.1.141); the model's request and answer are the host's lines
      devLog("skill", {
        update,
        name: r.skill_name,
        rules: keys,
        sessions: Object.keys(full).length,
        files: r.files.map((f) => ({ path: f.path, chars: f.content.length })),
        wrote: wrote.map((f) => f.path),
        changes: r.changes || [],
        remove,
        kept,
        check: r.check,
      });
    } catch (e) {
      st.textContent = T("error") + e.message;
      if (e.raw) await logCal("skill", e.raw, e.message);
      devLog("skill", { update, rules: keys, error: String(e.message || e) });
    }
    btn.disabled = upd.disabled = false;
  };
  $("#gen-skill").addEventListener("click", () => runSkill(false));
  $("#gen-skill-update").addEventListener("click", () => runSkill(true));
  initStarter();
  $("#export-verdicts").addEventListener("click", () => exportVerdicts());
  $("#import-file").addEventListener("change", (ev) => {
    const f = ev.target.files[0];
    if (f) readFile(f, importVerdicts);
    ev.target.value = "";
  });
}

// ---------- export ----------
// which model found a model finding, and which one verified it (media/report.js)
const modelOf = (f) => LensReport.modelOf(f);

// the PR report names the hidden high findings one by one and counts the rest; nothing when calibration hid nothing
function hiddenMd(rows, sev) {
  if (!rows.length) return [];
  const high = rows.filter((f) => f.severity === "high"),
    rest = rows.length - high.length;
  return [
    T("md_hidden"),
    ...high.map(
      (f) =>
        `- ${sev.high} ${f.message}${f.seq >= 0 ? ` _(seq ${f.seq})_` : ""} — ${f.check}, ${srcLabel(f.source)}${f.precision != null ? `: ${T("md_hidden_why", { p: Math.round(f.precision * 100), n: f.verdicts })}` : ""}`,
    ),
    ...(rest ? [T("md_hidden_rest", { n: rest })] : []),
    ``,
  ];
}

// the Report .json, shared with the CLI (media/report.js)
export function reportObj(s) {
  return LensReport.json(s);
}

export function highWithoutVerdict(s) {
  return s.findings.filter((f) => f.severity === "high" && !Lens.decided(s.verdicts[fkey(f)]));
}

// nameSet (phase 6): a name given here is what the session is called from now on (Lens.displayName), also in the
// tab title and the Sessions tree; the host renames through here too when this session is open in a tab
export async function renameCurrent(name) {
  const s = curS();
  if (!s) return;
  const next = String(name || "").trim();
  if (!next) return;
  await updateSession(state.current, (x) => {
    x.name = next;
    x.nameSet = true;
  });
  renderReview();
  renderList();
}

// ---------- calibration ----------
export function renderCalib() {
  renderStarter();
  renderCalLog();
  renderCompressResults();
  renderSkillResults();
  $("#calib-prec-d").open = state.settings.calibPrecOpen !== false;
  $("#calib-rules-d").open = state.settings.calibRulesOpen !== false;
  $("#c-rules-title").textContent = T("c_rules", { f: rulesTargetLabel() });
  $("#rules-target").value = state.settings.rulesTarget || "claude";
  const stats = calibStatsBySource(),
    blind = blindStatsBySource();
  // 0.1.121: an empty table says why. A first try is often the demo alone, and its verdicts never count here, so the
  // table had only its header and looked broken
  const precEmpty = !Object.keys(stats).length;
  scopeNote($("#precision"), "scope_shared");
  scopeNote($("#rules"), "scope_rules");
  const confirmed = [];
  // the confirmed findings as the summaries keep them (message cut to 90 characters, snippet precomputed): all this list shows
  for (const m of shownMetas()) for (const c of m.confirmed || []) confirmed.push({ s: m, f: c, vd: { v: "ok", note: c.note } });
  $("#precision").innerHTML =
    `<tr>${T("prec_hdr")
      .map((h) => `<th>${esc(h)}</th>`)
      .join("")}</tr>` +
    // phase 8: one row per check AND source, with the status calibrate() really applies to it
    Object.entries(stats)
      .flatMap(([k, per]) => Object.entries(per).map(([src, st]) => [k, src, st]))
      .sort((a, b) => b[2].total - a[2].total)
      .map(([k, src, st]) => {
        const { n, p, level } = Lens.calibLevel(st);
        let status = level === "need" ? T(Lens.isTrial(k) ? "st_trial" : "st_need", { n: 10 - n }) : T("st_" + level),
          why = level === "need" && Lens.isTrial(k) ? T("trial_hint") : "";
        if (!Lens.isCalibrated(k, src)) {
          status = T("st_not_calibrated");
          // a source calibrate() otherwise applies to: the registry keeps this check out (calibrate: false)
          why = T(src === "ai" ? "st_why_ai" : src === "spec" ? "st_why_fact" : src === "external" ? "st_why_external" : "st_why_kept");
        } else if (level === "off" && (state.ruleOverrides[k] || {}).enabled === true) {
          status = T("st_by_hand");
          why = T("st_by_hand_hint", { p: Math.round(p * 100) });
        }
        return `<tr><td>${esc(k)}</td><td>${esc(srcLabel(src))}</td><td>${esc(st.total)}</td><td>${esc(st.ok)}</td><td>${esc(st.fp)}</td><td style="color:${p == null ? "var(--muted)" : p < 0.5 ? "var(--red)" : p < 0.8 ? "var(--amber)" : "var(--green)"}">${p == null ? "—" : Math.round(p * 100) + "%"}</td>${blindCell((blind[k] || {})[src])}<td class="muted"${why ? ` title="${esc(why)}"` : ""}>${esc(status)}</td></tr>`;
      })
      .join("") +
    (precEmpty ? `<tr><td colspan="${T("prec_hdr").length}" class="muted prec-empty">${esc(T("prec_empty"))}</td></tr>` : "");
  for (const o of Array.from(/** @type {HTMLSelectElement} */ ($("#blind-share")).options)) o.textContent = blindLabel(Number(o.value));
  $("#blind-share").value = String(blindShare());
  $("#blind-sum").textContent = blindSum(blind);
  const min = +$("#min-count").value || 1,
    by = {};
  for (const c of confirmed) (by[c.f.check] = by[c.f.check] || []).push(c);
  const rules = Object.entries(by)
    .filter(([k, l]) => l.length >= min && !state.rulesDismissed[k])
    .sort((a, b) => b[1].length - a[1].length);
  // the rule's Markdown (LensRules.ruleMarkdown, 0.1.139): a reviewer's mark is no evidence, "Not like this" is code only
  const marks = LensRules.markNotes(confirmed);
  const ruleMd = (k, l) => LensRules.ruleMarkdown(k, l, marks, state.ruleOverrides);
  $("#rules-pick-row").hidden = !rules.length;
  const dismissedCount = Object.keys(state.rulesDismissed).length;
  $("#dismissed-row").hidden = !dismissedCount;
  if (dismissedCount) $("#dismissed-note").textContent = T("dismissed_note", { n: dismissedCount });
  $("#rules").innerHTML = rules.length
    ? rules
        .map(([k, l]) => {
          const ap = state.rulesApplied[k];
          const eff = ap ? effect(k, ap) : null;
          const evOpen = (state.settings.rulesEvOpen || {})[k] === true;
          return `<div class="rule" data-k="${esc(k)}" data-md="${esc(encodeURIComponent(ruleMd(k, l)))}">
        <div class="rule-top"><input type="checkbox" class="rule-pick" checked><b>${esc(T("rule_hdr", { k, n: l.length, s: new Set(l.map((x) => x.s.id)).size }))}</b></div>
        ${esc(LensRules.ruleText(k, state.ruleOverrides))}
        <details class="sec-d ev-d" data-check="${esc(k)}" ${evOpen ? "open" : ""}><summary class="h2">${T("ev_summary")}</summary><div class="ev">${l
          .slice(0, 5)
          .map(
            (x) =>
              `${esc(LensRules.sessionLabel(x.s))}, ${esc(LensRules.where(x.f))}: ${esc(String(x.f.message || "").slice(0, 90))}${x.vd.note ? ` — «${esc(x.vd.note)}»` : ""}`,
          )
          .join("<br>")}</div></details>
        <div class="row actions rule-actions">${ap ? `<span class="applied">${esc(T("applied", { f: rulesTargetLabel() }))}</span><input type="date" class="applied-at" value="${esc(String(ap).slice(0, 10))}" title="${esc(T("applied_at_title", { f: rulesTargetLabel() }))}"><button class="btn tiny ghost unmark-applied">${T("unmark_applied")}</button>` : `<button class="btn tiny ghost mark-applied">${esc(T("mark_applied", { f: rulesTargetLabel() }))}</button>`}<button class="btn tiny ghost danger del-rule">${T("delete")}</button></div>
        ${ap ? `<div class="effect">${eff}</div>` : ""}</div>`;
        })
        .join("")
    : `<p class="muted">${T("no_rules")}</p>`;
  $("#rules")
    .querySelectorAll(".ev-d")
    .forEach((d) => {
      d.addEventListener("toggle", async () => {
        state.settings.rulesEvOpen = Object.assign({}, state.settings.rulesEvOpen, { [d.dataset.check]: d.open });
        await save();
      });
    });
  $("#rules")
    .querySelectorAll(".mark-applied")
    .forEach((b) =>
      b.addEventListener("click", async () => {
        state.rulesApplied[b.closest(".rule").dataset.k] = new Date().toISOString();
        await save();
        renderCalib();
      }),
    );
  // 0.1.121: the day the rule was moved can be set by hand (a rule often goes into the file before its sessions are
  // reviewed); a day in the future is refused. The day starts at 00:00 UTC, as the date is shown.
  $("#rules")
    .querySelectorAll(".applied-at")
    .forEach((inp) =>
      inp.addEventListener("change", async () => {
        const el = /** @type {HTMLInputElement} */ (inp),
          k = /** @type {HTMLElement} */ (el.closest(".rule")).dataset.k,
          at = Date.parse(el.value + "T00:00:00.000Z");
        if (isNaN(at) || at > Date.now()) {
          el.value = String(state.rulesApplied[k]).slice(0, 10);
          return;
        }
        state.rulesApplied[k] = new Date(at).toISOString();
        await save();
        renderCalib();
      }),
    );
  $("#rules")
    .querySelectorAll(".unmark-applied")
    .forEach((b) =>
      b.addEventListener("click", async () => {
        if (!(await confirmDialog(T("unmark_applied_confirm", { f: rulesTargetLabel() })))) return;
        delete state.rulesApplied[b.closest(".rule").dataset.k];
        await save();
        renderCalib();
      }),
    );
  $("#rules")
    .querySelectorAll(".del-rule")
    .forEach((b) =>
      b.addEventListener("click", async () => {
        const k = b.closest(".rule").dataset.k;
        if (!(await confirmDialog(T("rule_del_confirm", { f: rulesTargetLabel() })))) return;
        state.rulesDismissed[k] = true;
        await save();
        renderCalib();
      }),
    );
}

/* The blind sample's column (0.8.14): the verdicts given with the suggestions hidden (Lens.blindOf), how many and the
   share confirmed ("right, not the work" is confirmed: the check was right); on hover, the model's suggestions on them.
   "—" for none. */
const pct = (a, n) => Math.round((100 * a) / n) + "%";
function blindCell(b) {
  const n = b ? b.ok + b.fp : 0;
  if (!n) return `<td class="muted">—</td>`;
  const tip = T("prec_blind_tip", { ok: b.ok, fp: b.fp }) + (b.sg ? " " + T("prec_blind_sg", { first: b.first, any: b.any, n: b.sg }) : "");
  return `<td title="${esc(tip)}">${esc(n)} · ${esc(pct(b.ok, n))}</td>`;
}
// under the table: all the blind verdicts, and how often the model's first suggestion, or one of them, was the verdict
function blindSum(blind) {
  const x = { n: 0, sg: 0, first: 0, any: 0 };
  for (const per of Object.values(blind))
    for (const b of Object.values(per)) {
      x.n += b.ok + b.fp;
      x.sg += b.sg;
      x.first += b.first;
      x.any += b.any;
    }
  if (!x.n) return T("blind_sum_none");
  return T("blind_sum", { n: x.n }) + (x.sg ? " " + T("blind_sum_sg", { first: x.first, any: x.any, n: x.sg, p: pct(x.first, x.sg) }) : "");
}
/* Starter rules (Phase 12, 0.1.154): the rules of a profile's checks for an agent before it works, from the rule book
   with the Rules tab's edits and without the checks switched off there or by the verdicts (LensRules.presetRows), as
   SessionLens will check them. The topics of the rule go into a file the agent always reads, those of the skill into a
   SKILL.md it loads when it writes tests (decided 08.12). Working with a person is unticked at first (decision 2b). A
   topic says how many sessions have a confirmed finding of it, the model's included (decision 1b). */
const starterProfile = () =>
  Lens.PROFILES.includes(state.settings.starterProfile)
    ? state.settings.starterProfile
    : Lens.PROFILES.includes(state.settings.profile)
      ? state.settings.profile
      : "qa-ts";
const starterPicked = (id) => {
  const own = (state.settings.starterTopics || {})[id];
  return own !== undefined ? own === true : id !== "with_person";
};
function starterPreset() {
  const p = starterProfile();
  const rows = LensRules.presetRows(profileChecks(p), state.ruleOverrides, calibStatsBySource());
  return LensRules.preset(rows, Object.keys(LensChecks.TOPICS).filter(starterPicked), p);
}
const STARTER_RULE_FILE = { claude: "sessionlens.md", codex: "sessionlens-rules.md", cursor: "sessionlens.mdc", both: "sessionlens-rules.md" };
export function renderStarter() {
  const p = starterProfile(),
    pr = starterPreset(),
    target = state.settings.rulesTarget || "claude";
  $("#calib-starter-d").open = state.settings.calibStarterOpen !== false;
  $("#c-starter-title").textContent = T("c_starter", { p });
  // sessions with a confirmed finding of each topic (the demo's verdicts never count)
  const seen = {};
  for (const m of shownMetas()) {
    if (isDemo(m)) continue;
    for (const c of m.confirmed || []) {
      const t = (LensChecks.CHECKS[c.check] || {}).topic;
      if (t) (seen[t] = seen[t] || new Set()).add(m.id);
    }
  }
  // the editor's diagnostics in the agent's test files, by topic (0.1.158, sessionlens.watchDiagnostics): asked once
  if (state.diagnostics === undefined && typeof window.__slDiagnostics === "function") {
    state.diagnostics = null;
    Promise.resolve(window.__slDiagnostics()).then((d) => {
      if (d && !d.error) {
        state.diagnostics = d;
        renderStarter();
      }
    });
  }
  const diagOf = (id) => (state.diagnostics && state.diagnostics.topics && state.diagnostics.topics[id]) || null;
  const box = (t) =>
    `<label class="starter-topic${t.n ? "" : " muted"}"${t.id === "with_person" ? ` title="${esc(T("starter_with_person_hint"))}"` : ""}><input type="checkbox" class="starter-pick" id="starter-${esc(t.id)}" data-topic="${esc(t.id)}"${starterPicked(t.id) ? " checked" : ""}${t.n ? "" : " disabled"}> ${esc(T("topic_" + t.id))} <span class="muted">· ${esc(T("starter_n", { n: t.n }))}${seen[t.id] ? ` · ${esc(T("starter_seen", { n: seen[t.id].size }))}` : ""}${diagOf(t.id) ? ` · <span class="starter-diag">${esc(T("starter_diag", { n: diagOf(t.id).problems, f: diagOf(t.id).files }))}</span>` : ""}</span></label>`;
  const part = (form, text, where, kind) => `<div class="starter-part" data-kind="${kind}">
      <div class="h2">${esc(T(form === "rule" ? "starter_rule_hdr" : "starter_skill_hdr"))}</div>
      ${pr.topics
        .filter((t) => t.form === form)
        .map(box)
        .join("")}
      <textarea class="starter-out" readonly style="height:200px;font-family:monospace;font-size:12px">${esc(text || T("starter_none"))}</textarea>
      <p class="muted">${esc(where)}</p>
      <div class="row actions"><button class="btn tiny ghost starter-copy"${text ? "" : " disabled"}>${T("copy")}</button><button class="btn tiny ghost starter-save"${text ? "" : " disabled"}>${T("starter_save")}</button><button class="btn tiny ghost starter-write"${text ? "" : " disabled"} title="${esc(
        T("starter_write_title", {
          f: LensRules.presetTargets(target, kind, pr.name)
            .map((x) => x.path)
            .join(", "),
        }),
      )}">${T("starter_write")}</button><span class="muted starter-status"></span></div>
    </div>`;
  $("#starter").innerHTML =
    `<label class="muted" style="display:block;margin:6px 0"><span>${esc(T("starter_profile_lbl"))}</span> <select id="starter-profile" style="width:auto">${Lens.PROFILES.map((x) => `<option value="${esc(x)}"${x === p ? " selected" : ""}>${esc(x)}</option>`).join("")}</select></label>` +
    part("rule", pr.rule ? rulesFileText(pr.rule) : "", T("starter_rule_where_" + target), "rule") +
    part("skill", pr.skill, T("starter_skill_where", { name: pr.name }), "skill") +
    `<label class="muted" style="display:block;margin:6px 0"><input type="checkbox" id="starter-exclude"${state.settings.starterExclude ? " checked" : ""}> ${esc(T("starter_exclude_lbl"))}</label>`;
}
function initStarter() {
  const root = $("#starter");
  root.addEventListener("change", async (e) => {
    const el = /** @type {HTMLInputElement} */ (e.target);
    if (el.id === "starter-profile") state.settings.starterProfile = el.value;
    else if (el.id === "starter-exclude") state.settings.starterExclude = el.checked;
    else if (el.classList.contains("starter-pick"))
      state.settings.starterTopics = Object.assign({}, state.settings.starterTopics, { [el.dataset.topic]: el.checked });
    else return;
    await save();
    renderStarter();
  });
  root.addEventListener("click", async (e) => {
    const b = /** @type {HTMLElement} */ (e.target).closest("button");
    if (!b) return;
    const part = /** @type {HTMLElement} */ (b.closest(".starter-part")),
      st = part.querySelector(".starter-status"),
      pr = starterPreset();
    const text = part.dataset.kind === "rule" ? rulesFileText(pr.rule) : pr.skill;
    if (b.classList.contains("starter-copy")) {
      await navigator.clipboard.writeText(text);
      b.textContent = T("copied");
      setTimeout(() => (b.textContent = T("copy")), 1200);
    } else if (b.classList.contains("starter-write")) {
      // the host shows each diff and asks (0.1.155); the rule's text as Save gives it
      const files = LensRules.presetTargets(state.settings.rulesTarget || "claude", part.dataset.kind, pr.name).map((f) => ({ ...f, content: text }));
      b.disabled = true;
      const r = await window.__slWriteProject(files, !!state.settings.starterExclude);
      b.disabled = false;
      st.textContent =
        !r || r.error
          ? (r && r.error) || T("starter_cancelled")
          : r.cancelled
            ? T("starter_cancelled")
            : [
                r.same ? T("starter_same") : r.files && r.files.length ? T("starter_written", { f: r.files.join(", ") }) : "",
                r.excluded && r.excluded.length ? T("starter_excluded", { f: r.excluded.join(", ") }) : "",
                r.noGit ? T("starter_no_git") : "",
              ]
                .filter(Boolean)
                .join(" ");
    } else if (b.classList.contains("starter-save")) {
      if (part.dataset.kind === "rule") download(STARTER_RULE_FILE[state.settings.rulesTarget || "claude"] || "sessionlens.md", text);
      else {
        const saved = await window.__slSaveFolder(pr.name, [{ path: "SKILL.md", content: text }]);
        st.textContent = saved && saved.error ? saved.error : saved ? T("gen_skill_saved", { p: saved }) : "";
        setTimeout(() => (st.textContent = ""), 4000);
      }
    }
    devLog("starter", {
      action: b.classList.contains("starter-copy") ? "copy" : b.classList.contains("starter-write") ? "write" : "save",
      kind: part.dataset.kind,
      profile: starterProfile(),
      topics: pr.topics.filter((t) => t.n && starterPicked(t.id)).map((t) => t.id),
    });
  });
}

/* Only the rule blocks whose checkbox is still ticked go into "Copy rules.md" / "Compress rules.md". */
export function pickedRulesMd() {
  const parts = [];
  $("#rules")
    .querySelectorAll(".rule")
    .forEach((d) => {
      const cb = d.querySelector(".rule-pick");
      if (cb && cb.checked) parts.push(decodeURIComponent(d.dataset.md));
    });
  return parts.join("\n");
}

/* How often the agent made the finding per session before and after the rule was moved to the target file (since).
   0.1.116: a session counts when the agent ran it (Lens.sessionSummary's started; created, the time of the import,
   when the transcript has no times); only sessions of the profiles that can report the check, a session without the
   finding as 0; the demo session never. Every source together: the effect is about what the agent does, and a
   finding an engine started to report is not the rule's failure.
   0.8.17, confounded (owner, 24.12): a change after the move is not this rule's alone when other rules were moved within
   GROUP_DAYS of it, or when fewer than ENOUGH_AFTER sessions ran after it. All 11 of the owner's moved rules were marked
   on one day, so each rule's bar showed what the eleven did together, and what else changed in the work then. Such a
   chart is drawn in no colour of its own, the note says why, and with other rules moved then a second line gives their
   effect together: their findings per session before the first of them was moved and after the last. */
const DAY = 86400000,
  GROUP_DAYS = 7,
  ENOUGH_AFTER = 5;
/* the sessions that can report any of the checks: the sum of their findings per session, before `from` and from `to`
   on (a session between the two counts for neither); late, those imported after `from` that ran before it */
function aroundMove(checks, from, to) {
  const before = [],
    after = [],
    can = new Map(); // profile → the checks of these it can report
  let late = 0; // imported after the move, but the agent ran it before: the date may be later than the real move
  for (const m of shownMetas()) {
    if (isDemo(m)) continue;
    if (!can.has(m.profile)) {
      const pc = profileChecks(m.profile);
      can.set(
        m.profile,
        checks.filter((c) => pc.has(c)),
      );
    }
    const own = can.get(m.profile);
    if (!own.length) continue;
    const n = own.reduce((x, c) => x + ((m.checkStats || {})[c] || { total: 0 }).total, 0);
    const t = Date.parse(m.started || m.created);
    // a session without a readable time goes before, as it did when created was compared as text
    if (t >= to) after.push(n);
    else if (!(t >= from)) before.push(n);
    if (m.started && Date.parse(m.started) < from && Date.parse(m.created) >= from) late++;
  }
  return { before, after, late };
}
const avgNum = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const avgText = (a) => {
  const v = avgNum(a);
  return v == null ? "—" : v.toFixed(2);
};
// " — −40%": how much fewer after than before, when there is a before to compare with
const change = (before, after) => {
  const b = +avgText(before),
    a = +avgText(after);
  const d = before.length && b > 0 ? Math.round((1 - a / b) * 100) : null;
  return d != null ? ` — ${d > 0 ? "−" : "+"}${Math.abs(d)}%` : "";
};
export function effect(check, since) {
  const at = Date.parse(since);
  const { before, after, late } = aroundMove([check], at, at);
  // the other rules moved within GROUP_DAYS of this one, by name
  const group = Object.entries(state.rulesApplied || {})
    .filter(([k, d]) => k !== check && Math.abs(Date.parse(d) - at) <= GROUP_DAYS * DAY)
    .map(([k]) => k)
    .sort();
  const list = group.slice(0, 3).join(", ") + (group.length > 3 ? ", …" : "");
  const groupNote = group.length ? T("eff_conf_group", { n: group.length, list, days: GROUP_DAYS }) : "";
  // what the rules moved then did together: before the first of them, after the last
  const together = () => {
    if (!group.length) return "";
    const days = [at, ...group.map((k) => Date.parse(state.rulesApplied[k]))];
    const g = aroundMove([check, ...group], Math.min(...days), Math.max(...days));
    return `<div class="eff-note eff-group">${esc(
      T("eff_group", { n: group.length + 1, b: avgText(g.before), nb: g.before.length, a: avgText(g.after), na: g.after.length, d: change(g.before, g.after) }),
    )}</div>`;
  };
  // only while the "after" row is empty: that is when a date later than the real move hides the effect
  const lateNote = late ? T("eff_late", { n: late }) : "";
  // 0.1.121: the chart is drawn before the first session after the move too, its "after" row empty. Until then it
  // showed only the note, and since 0.1.116 a transcript imported after the move but run before it no longer starts
  // the "after" row, so a rule could show no chart for a long time.
  if (!after.length)
    return `<div class="eff-chart">
      <div class="eff-row"><span class="eff-lbl">${T("eff_before")}</span><div class="eff-track"><div class="eff-bar" style="width:${avgNum(before) ? 100 : 0}%"></div></div><span class="eff-val">${avgText(before)}</span></div>
      <div class="eff-row"><span class="eff-lbl">${T("eff_after")}</span><div class="eff-track"></div><span class="eff-val">—</span></div>
    </div><div class="eff-note">${T("eff_no_after", { b: avgText(before), n: before.length })}${lateNote}${esc(groupNote)}</div>${together()}`;
  const bNum = avgNum(before),
    aNum = avgNum(after);
  const fewNote = after.length < ENOUGH_AFTER ? T("eff_conf_few", { n: after.length, need: ENOUGH_AFTER }) : "";
  const note = T("eff", {
    b: avgText(before),
    nb: before.length,
    a: avgText(after),
    na: after.length,
    d: change(before, after),
    few: fewNote + groupNote,
  });
  const max = Math.max(bNum || 0, aNum, 0.01);
  const bw = bNum ? Math.max(3, Math.round((bNum / max) * 100)) : 0;
  const aw = Math.max(3, Math.round((aNum / max) * 100));
  // confounded: no colour that says the rule helped or hurt
  const dir = fewNote || groupNote ? "" : bNum == null ? "flat" : aNum < bNum ? "good" : aNum > bNum ? "bad" : "flat";
  const chart = `<div class="eff-chart">
      <div class="eff-row"><span class="eff-lbl">${T("eff_before")}</span><div class="eff-track"><div class="eff-bar" style="width:${bw}%"></div></div><span class="eff-val">${avgText(before)}</span></div>
      <div class="eff-row"><span class="eff-lbl">${T("eff_after")}</span><div class="eff-track"><div class="eff-bar${dir ? " " + dir : ""}" style="width:${aw}%"></div></div><span class="eff-val">${avgText(after)}</span></div>
    </div>`;
  return chart + `<div class="eff-note">${esc(note)}</div>${together()}`;
}

export async function logCal(task, raw, error) {
  if (!raw) return;
  state.calibLog = [
    { at: new Date().toISOString(), task, raw: String(raw).slice(0, CAL_LOG_MAX_CHARS), error: error || null },
    ...(state.calibLog || []),
  ].slice(0, CAL_LOG_KEEP);
  await save();
  renderCalLog();
}

export function calLogText() {
  const label = { compress: T("p_compress"), skill: T("p_gen_skill") };
  return (state.calibLog || [])
    .map((en) => `######## ${en.at.replace("T", " ").slice(0, 19)} · ${label[en.task] || en.task}${en.error ? " · " + T("raw_error") : ""} ########\n${en.raw}`)
    .join("\n\n\n");
}

export function renderCalLog() {
  const d = $("#cal-raw-d"),
    log = state.calibLog || [];
  if (!state.settings.debugModel) {
    d.hidden = true;
    return;
  }
  if (!log.length) {
    d.hidden = true;
    return;
  }
  d.hidden = false;
  $("#cal-raw").value = calLogText();
  $("#cal-raw-count").textContent = T("cal_raw_count", { n: log.length }) + (log[0].error ? " " + T("raw_error") : "");
}

// Cursor's .mdc target is a file of its own: the stub is saved as it is, not added to an entry-point file
const cursorTarget = () => state.settings.rulesTarget === "cursor";
const stubTitle = () => (cursorTarget() ? T("gen_skill_stub_title_cursor") : T("gen_skill_stub_title"));
const stubNote = () => (cursorTarget() ? T("gen_skill_stub_note_cursor") : T("gen_skill_stub_note", { f: rulesTargetLabel() }));
const stubHeight = () => (cursorTarget() ? "110px" : "48px");

export function renderCompressResults(openId) {
  const list = state.compressResults || [];
  $("#compress-d").hidden = !list.length;
  $("#compress-results").innerHTML = list
    .map(
      (r) => `<details class="sec-d gen-result" data-id="${esc(r.id)}" ${r.id === openId ? "open" : ""}>
      <summary class="h2">${esc(r.at.replace("T", " ").slice(0, 19))}</summary>
      <textarea class="compress-out" readonly style="height:220px;font-family:monospace;font-size:12px">${esc(r.markdown)}</textarea>
      <div class="row actions"><button class="btn tiny ghost gr-copy">${T("copy")}</button><button class="btn tiny ghost gr-dl">${T("compress_dl")}</button><button class="btn tiny ghost danger gr-del">${T("delete")}</button></div>
      <details class="gen-file"><summary>${esc(stubTitle())}</summary>
        <p class="muted">${esc(stubNote())}</p>
        <textarea readonly class="stub-text" style="height:${stubHeight()};font-family:monospace;font-size:12px">${esc(stubText("rules-policy.md"))}</textarea>
        <div class="row actions"><button class="btn tiny ghost stub-copy">${T("copy")}</button></div>
      </details>
    </details>`,
    )
    .join("");
  $("#compress-results")
    .querySelectorAll(".gen-result")
    .forEach((d) => {
      const id = d.dataset.id,
        ta = d.querySelector(".compress-out");
      const copyBtn = d.querySelector(".gr-copy");
      copyBtn.addEventListener("click", async () => {
        await navigator.clipboard.writeText(ta.value);
        copyBtn.textContent = T("copied");
        setTimeout(() => (copyBtn.textContent = T("copy")), 1200);
      });
      d.querySelector(".gr-dl").addEventListener("click", () => download("rules-policy.md", ta.value));
      d.querySelector(".stub-copy").addEventListener("click", async () => {
        await navigator.clipboard.writeText(d.querySelector(".stub-text").value);
        const b = d.querySelector(".stub-copy");
        b.textContent = T("copied");
        setTimeout(() => (b.textContent = T("copy")), 1200);
      });
      d.querySelector(".gr-del").addEventListener("click", async () => {
        if (!(await confirmDialog(T("gen_result_del_confirm")))) return;
        state.compressResults = (state.compressResults || []).filter((x) => x.id !== id);
        await save();
        renderCompressResults();
      });
    });
}

export function pickedRuleKeys() {
  const ks = [];
  $("#rules")
    .querySelectorAll(".rule")
    .forEach((d) => {
      const cb = d.querySelector(".rule-pick");
      if (cb && cb.checked) ks.push(d.dataset.k);
    });
  return ks;
}

export function confirmedFor(k, full) {
  const out = [];
  for (const m of shownMetas()) {
    const s = full[m.id];
    if (!s) continue;
    for (const f of s.findings) {
      const vd = s.verdicts[fkey(f)];
      // not "right, not the work" (0.8.12): the agent did nothing wrong there, so its file is no example of what not to do
      if (f.check === k && vd && vd.v === "ok" && !Lens.notWorker(vd)) out.push({ s, f });
    }
  }
  return out;
}

/* What a generated skill is checked against (0.1.141): the code the sessions of its rules wrote (a name in its examples
   that none of it has may be invented), and the checks of their profile on a snippet: the lint engine and the regex
   checks that read code alone. A check that needs a session (a run, a plan, a number that needs its test) is left out. */
const SNIPPET_CHECKS = new Set(["sleep_or_skip_added", "focused_test", "debug_leftover", "weak_assert", "fragile_wait", "hardcoded_secret"]);
// the sessions a skill of these rules is made from: each with a finding of one of them (0.1.141: for the history too)
async function skillSessions(keys) {
  const full = {};
  await fetchSessions(
    shownMetas()
      .filter((m) => !isDemo(m) && (keys.some((k) => m.checkStats && m.checkStats[k]) || (m.confirmed || []).some((c) => keys.includes(c.check))))
      .map((m) => m.id),
    (s) => {
      full[s.id] = s;
    },
  );
  return full;
}
// every finding of a check with a verdict, shown or hidden by calibration: the history's reviews
function reviewedFor(k, full) {
  const out = [];
  for (const s of Object.values(full))
    for (const f of [...(s.findings || []), ...(s.calibHidden || [])]) {
      const vd = s.verdicts && s.verdicts[fkey(f)];
      if (f.check === k && vd) out.push({ s, f, vd });
    }
  return out;
}
async function skillContext(full) {
  const sessions = Object.values(full);
  const code = sessions.flatMap((s) => (s.events || []).map((e) => e.new_content).filter((t) => typeof t === "string"));
  const count = {};
  for (const s of sessions) count[s.profile] = (count[s.profile] || 0) + 1;
  const profile = Object.keys(count).sort((a, b) => count[b] - count[a])[0] || state.settings.profile;
  if (profile) await needEngine(profile);
  const cfg = Lens.profile(profile);
  const check = (snippet, lang) => {
    const py = /^(?:py|python)$/.test(lang);
    if (lang && !py && !/^(?:ts|typescript|js|javascript|tsx|jsx|mjs|cjs)$/.test(lang)) return [];
    const file = py ? "test_skill_example.py" : "skill-example.spec.ts";
    const out = new Map();
    for (const f of Lens.runChecks([{ seq: 0, ts: "", kind: "write", file, new_content: snippet }], cfg))
      if (SNIPPET_CHECKS.has(f.check)) out.set(f.check, { check: f.check, line: f.line });
    if (state.settings.lint !== false) {
      const lr = LensLint.run({ events: [{ seq: 0, kind: "message", new_content: snippet }] }, cfg, state.settings);
      if (lr.ran) for (const f of lr.findings) if (!out.has(f.check)) out.set(f.check, { check: f.check, line: f.line });
    }
    return [...out.values()];
  };
  return { code, check };
}

function skillCheckHtml(c) {
  if (!c) return "";
  const e = c.issues.filter((i) => i.level === "error").length,
    w = c.issues.length - e;
  return `<details class="gen-file gen-check"${c.issues.length ? " open" : ""}><summary>${esc(c.issues.length ? T("sc_title", { e, w }) : T("sc_ok"))}</summary>
        <p class="muted">${esc(T("sc_stats", { s: c.stats.skill, d: c.stats.description, r: c.stats.read, f: c.stats.files }))}</p>
        ${c.issues.length ? `<ul class="sc-list">${c.issues.map((i) => `<li class="sc-${esc(i.level)}" data-key="${esc(i.key)}">${esc(i.text)}</li>`).join("")}</ul>` : ""}
      </details>`;
}

export function renderSkillResults(openId) {
  const list = state.skillResults || [];
  $("#gen-skill-d").hidden = !list.length;
  $("#gen-skill-results").innerHTML = list
    .map(
      (r) => `<details class="sec-d gen-result" data-id="${esc(r.id)}" ${r.id === openId ? "open" : ""}>
      <summary class="h2">${esc(r.at.replace("T", " ").slice(0, 19))} — ${esc(r.skill_name)}</summary>
      ${skillCheckHtml(r.check)}
      <div class="gen-skill-files">${r.files.map((f, i) => `<details class="gen-file"${i === 0 ? " open" : ""}><summary>${esc(f.path)}</summary><textarea readonly style="height:160px;font-family:monospace;font-size:12px">${esc(f.content)}</textarea></details>`).join("")}</div>
      <p class="muted">${T("gen_skill_note")}</p>
      <details class="gen-file"><summary>${esc(stubTitle())}</summary>
        <p class="muted">${esc(stubNote())}</p>
        <textarea readonly class="stub-text" style="height:${stubHeight()};font-family:monospace;font-size:12px">${esc(stubText(skillStubPath(r.skill_name)))}</textarea>
        <div class="row actions"><button class="btn tiny ghost stub-copy">${T("copy")}</button></div>
      </details>
      <div class="row actions"><button class="btn tiny ghost gs-save">${T("gen_skill_save")}</button><span class="muted gs-save-status"></span><button class="btn tiny ghost danger gr-del">${T("delete")}</button></div>
    </details>`,
    )
    .join("");
  $("#gen-skill-results")
    .querySelectorAll(".gen-result")
    .forEach((d) => {
      const id = d.dataset.id;
      d.querySelector(".stub-copy").addEventListener("click", async () => {
        await navigator.clipboard.writeText(d.querySelector(".stub-text").value);
        const b = d.querySelector(".stub-copy");
        b.textContent = T("copied");
        setTimeout(() => (b.textContent = T("copy")), 1200);
      });
      d.querySelector(".gs-save").addEventListener("click", async () => {
        const r = (state.skillResults || []).find((x) => x.id === id);
        if (!r) return;
        const stEl = d.querySelector(".gs-save-status");
        {
          const savedPath = await window.__slSaveFolder(r.skill_name, r.files);
          stEl.textContent = savedPath && savedPath.error ? savedPath.error : savedPath ? T("gen_skill_saved", { p: savedPath }) : "";
        }
        setTimeout(() => {
          stEl.textContent = "";
        }, 4000);
      });
      d.querySelector(".gr-del").addEventListener("click", async () => {
        if (!(await confirmDialog(T("gen_result_del_confirm")))) return;
        state.skillResults = (state.skillResults || []).filter((x) => x.id !== id);
        await save();
        renderSkillResults();
      });
    });
}

export async function exportVerdicts() {
  const rows = [];
  await fetchSessions(
    // the demo is made up: its verdicts do not count for calibration (calibStatsBySource), here or where the file goes
    shownMetas()
      .filter((m) => !isDemo(m))
      .map((m) => m.id),
    (s) => {
      // with the findings an "off" check hides (calibHidden): their verdicts are what keep the check off (0.1.116)
      const hidden = new Set(s.calibHidden || []);
      for (const f of [...s.findings, ...(s.calibHidden || [])]) {
        const vd = s.verdicts[fkey(f)];
        if (vd)
          rows.push({
            schema: "sessionlens/finding@1",
            session: s.name,
            task: s.task,
            profile: s.profile,
            check: f.check,
            severity: f.severity,
            seq: f.seq,
            message: f.message,
            source: f.source || "formal",
            ...modelOf(f),
            verdict: vd.v,
            ...(Lens.notWorker(vd) ? { notWorker: true } : {}), // right, not the work (0.8.12): "ok" for calibration
            note: vd.note,
            at: vd.at,
            // taken from a model's suggestion (exp/verdict-suggest): the CLI's --verdicts does not calibrate with it either
            ...(vd.by ? { by: vd.by } : {}),
            // the blind verdict (0.8.14), which calibrates in its place: the panel and the CLI's --verdicts read it
            ...(Lens.blindOf(vd) ? { blind: Lens.blindOf(vd), blindAt: vd.blind.at } : {}),
            ...(hidden.has(f) ? { hidden: true } : {}),
          });
      }
    },
  );
  download("verdicts.json", JSON.stringify(rows, null, 1));
}

export async function importVerdicts(text) {
  let rows;
  try {
    rows = JSON.parse(text);
    if (rows.findings) rows = rows.findings.map((f) => ({ ...f, session: rows.session }));
  } catch {
    $("#import-status").textContent = T("imp_not_json");
    return;
  }
  if (!Array.isArray(rows)) {
    $("#import-status").textContent = T("imp_not_array");
    return;
  }
  let merged = 0,
    ext = 0,
    dup = 0;
  // an imported row already kept: the same file imported twice must not count its verdicts twice (0.1.116)
  const extKey = (x) => [x.check, x.source || "external", x.session || "", String(x.message)].join("|");
  const known = new Set(state.external.map(extKey));
  // sessions are found by name or task in the summaries and read once; the verdicts are then saved per session
  const read = {},
    ops = {},
    all = metas();
  for (const r of rows) {
    if (!r || !r.check || !r.message) continue;
    const m = all.find((x) => x.name === r.session || (r.task && x.task === r.task));
    if (m && !read[m.id]) read[m.id] = state.loaded[m.id] ? { session: state.loaded[m.id], rev: state.revs[m.id], meta: m } : await sessionStore.get(m.id);
    const s = m && read[m.id] ? read[m.id].session : null;
    /* a finding shown or hidden by an "off" check: both carry the session's verdicts. Its whole text first (0.8.19: two
       findings whose texts part after 40 characters are two); a file of an older version may hold a shorter one */
    const exact = (x) => x.check === r.check && String(x.message) === String(r.message);
    const same = (x) => x.check === r.check && String(x.message).slice(0, 40) === String(r.message).slice(0, 40);
    const pool = s ? [...s.findings, ...(s.calibHidden || [])] : [];
    const f = pool.find(exact) || pool.find(same);
    const raw = r.verdict && (r.verdict.v || r.verdict);
    const by = r.by || (r.verdict && r.verdict.by); // a Report .json keeps it in the verdict
    const v = raw === "ok" || raw === "fp" ? raw : null; // what the panel gives; anything else counts as no verdict
    if (s && f && v) {
      const k = fkey(f);
      if (!s.verdicts[k]) {
        s.verdicts[k] = {
          v,
          note: r.note || (r.verdict && r.verdict.note) || "",
          at: r.at || new Date().toISOString(),
          imported: true,
          ...(r.notWorker === true ? { notWorker: true } : {}), // right, not the work (0.8.12): Lens.notWorker reads it on "ok" only
          ...(Lens.takenOver(by) ? { by } : {}),
          ...(r.blind === "ok" || r.blind === "fp" ? { blind: { v: r.blind, at: r.blindAt || r.at || "" } } : {}),
        };
        (ops[s.id] = ops[s.id] || []).push([k, s.verdicts[k]]);
        merged++;
      }
    } else if (!s || !f) {
      const row = {
        check: r.check,
        severity: r.severity || "medium",
        message: r.message,
        session: r.session,
        source: r.source || "external",
        verdict: v,
        ...(Lens.takenOver(by) ? { by } : {}),
        ...(r.blind === "ok" || r.blind === "fp" ? { blind: r.blind } : {}),
      };
      if (known.has(extKey(row))) {
        dup++;
        continue;
      }
      known.add(extKey(row));
      state.external.push(row);
      ext++;
    }
  }
  for (const id of Object.keys(ops))
    await updateSession(
      id,
      (s) => {
        for (const [k, vd] of ops[id]) if (!s.verdicts[k]) s.verdicts[k] = vd;
      },
      { from: state.loaded[id] ? null : read[id] },
    );
  // the calibration changed for every session: 0.1.100 re-analyzed them all here; now they are marked stale
  state.analysisEpoch = (state.analysisEpoch || 0) + 1;
  await save();
  onGenChanged();
  renderCalib();
  $("#import-status").textContent = T("imp_done", { m: merged, e: ext }) + (dup ? T("imp_dup", { n: dup }) : "");
  devLog("import-verdicts", { rows: rows.length, merged, external: ext, duplicates: dup, sessions: Object.keys(ops).length });
}

export function download(name, text) {
  window.__slSaveFile(name, text);
}
