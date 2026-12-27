/* Generated from src/webview by `npm run build` (scripts/build-webview.js). Do not edit: change src/webview. */
(() => {
  // src/webview/common.js
  var $;
  var esc;
  var escVis;
  var fkey;
  var genId;
  var srcLabel;
  var RULES_TARGET_FILES;
  var rulesTargetFiles;
  var rulesTargetLabel;
  var rulesFileText;
  var T;
  var LABEL;
  var SEV;
  var VCOL;
  var hostTheme;
  var store;
  var state;
  var SMALL_KEYS;
  var save;
  function initCommon() {
    $ = (s) => document.querySelector(s);
    esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
    escVis = (s) => esc(Lens.visible(s)).replace(/⟨U\+[0-9A-F]{4,5}⟩/g, (m) => `<span class="inv">${m}</span>`);
    fkey = (f) => Lens.fkey(f);
    genId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    RULES_TARGET_FILES = { claude: ["CLAUDE.md"], codex: ["AGENTS.md"], cursor: [".cursor/rules/sessionlens.mdc"], both: ["CLAUDE.md", "AGENTS.md"] };
    rulesTargetFiles = () => RULES_TARGET_FILES[state.settings.rulesTarget] || RULES_TARGET_FILES.claude;
    rulesTargetLabel = () => rulesTargetFiles().join(" and ");
    rulesFileText = (md) => state.settings.rulesTarget === "cursor" ? LensRules.mdcFile(md) : md;
    T = (k, v) => I18N.t(k, v);
    const SRC_KEYS = { formal: "chip_formal", lint: "chip_lint", spec: "chip_spec", ai: "chip_ai", gherkin: "src_gherkin", external: "src_external" };
    srcLabel = (src) => SRC_KEYS[src || "formal"] ? T(SRC_KEYS[src || "formal"]) : String(src);
    LABEL = new Proxy({}, { get: (_, k) => T(k) });
    SEV = new Proxy({}, { get: (_, k) => T("sev_" + /** @type {string} */
    k) });
    VCOL = { red: "var(--red)", yellow: "var(--amber)", green: "var(--green)" };
    hostTheme = () => document.body.classList.contains("vscode-dark") || document.body.classList.contains("vscode-high-contrast") ? "dark" : "light";
    applyTheme(hostTheme());
    new MutationObserver(() => applyTheme(hostTheme())).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    store = {
      async get() {
        const r = await chrome.storage.local.get([
          "settings",
          "rulesApplied",
          "rulesDismissed",
          "external",
          "ruleOverrides",
          "calibLog",
          "compressResults",
          "skillResults",
          "analysisEpoch",
          "lintRepair"
        ]);
        return {
          calibLog: r.calibLog || [],
          compressResults: r.compressResults || [],
          skillResults: r.skillResults || [],
          analysisEpoch: Number.isInteger(r.analysisEpoch) ? r.analysisEpoch : 0,
          lintRepair: Number.isInteger(r.lintRepair) ? r.lintRepair : 0,
          ruleOverrides: r.ruleOverrides || {},
          settings: Object.assign(
            {
              profile: "qa-ts",
              provider: "",
              apiKey: "",
              model: "",
              keys: {},
              models: {},
              baseUrls: {},
              minGapMs: 6500,
              maxCode: 4e4,
              verify: true,
              lint: true,
              debugModel: false,
              rulesTarget: "claude",
              prompts: {}
            },
            r.settings || {}
          ),
          rulesApplied: r.rulesApplied || {},
          rulesDismissed: r.rulesDismissed || {},
          external: r.external || []
        };
      },
      async set(o) {
        await chrome.storage.local.set(o);
      }
    };
    state = {
      calibLog: [],
      compressResults: [],
      skillResults: [],
      index: {},
      loaded: {},
      revs: {},
      gens: {},
      analysisEpoch: 0,
      lintRepair: 0,
      settings: {},
      rulesApplied: {},
      rulesDismissed: {},
      external: [],
      ruleOverrides: {},
      current: null,
      rounds: {},
      // session id → the earlier rounds of its log, read once (review.js, roundsOf)
      filter: { src: { formal: true, lint: true, spec: true, ai: true }, sev: { high: true, medium: true, low: true }, undecided: false }
    };
    SMALL_KEYS = ["settings", "rulesApplied", "rulesDismissed", "external", "ruleOverrides", "calibLog", "compressResults", "skillResults", "analysisEpoch"];
    save = () => saveKeys(SMALL_KEYS);
  }
  function applyTheme(t) {
    document.documentElement.dataset.theme = t;
  }
  function saveKeys(keys) {
    const o = {};
    for (const k of keys) o[k] = state[k];
    return store.set(o);
  }
  function devLog(kind, data) {
    try {
      if (window.SL_DEV_LOG && typeof window.__slDevLog === "function") window.__slDevLog(kind, data);
    } catch (e) {
    }
  }
  function devFinding(f) {
    return f ? { check: f.check, severity: f.severity, source: f.source || "formal", seq: f.seq, message: String(f.message || "").slice(0, 500) } : null;
  }

  // src/webview/analysis.js
  function initAnalysis() {
  }
  function analyze(s, event) {
    const t0 = Date.now();
    analyzeNow(s);
    const ms = Math.max(0, Date.now() - t0);
    try {
      window.__slLogTiming(event || "reanalyze", String(s.profile || ""), ms, Array.isArray(s.events) ? s.events.length : 0);
    } catch (e) {
    }
    if (window.SL_DEV_LOG) devLog("analyze", analyzeSummary(s, event || "reanalyze", ms));
  }
  function analyzeSummary(s, event, ms) {
    const by = (list, key) => {
      const out = {};
      for (const f of list || []) out[f[key]] = (out[f[key]] || 0) + 1;
      return out;
    };
    return {
      session: s.id,
      name: s.name,
      event,
      profile: s.profile,
      ms,
      events: Array.isArray(s.events) ? s.events.length : 0,
      findings: (s.findings || []).length,
      severity: by(s.findings, "severity"),
      checks: by(s.findings, "check"),
      hidden: by(s.calibHidden, "check"),
      lintPending: !!s.lintPending
    };
  }
  function analyzeNow(s) {
    LensAnalyze.analyze(s, { settings: state.settings, calibStats: calibStatsBySource(), overrides: state.ruleOverrides });
    state.gens[s.id] = s.lintPending ? "" : genNow();
  }

  // src/webview/rules.js
  var rulesTimer;
  var rulesStatus;
  function initRules() {
    rulesTimer = null;
    rulesStatus = null;
    window.addEventListener("pagehide", () => {
      flushRules();
    });
    $("#rules-export").addEventListener("click", () => download("rules.json", LensRules.toJson(state.ruleOverrides)));
    $("#rules-file").addEventListener("change", (ev) => {
      const f = ev.target.files[0];
      if (f)
        readFile(f, async (text) => {
          let res;
          try {
            res = LensRules.fromJson(text);
          } catch (e) {
            $("#rules-status").textContent = String(e.message || e);
            return;
          }
          state.ruleOverrides = res.overrides;
          const why = res.ignored.map((x) => T("rules_ign_" + x.reason, { check: x.check, row: x.index + 1 })).join("; ");
          await saveRules(
            T("rules_imported", { n: Object.keys(res.overrides).length }) + (res.ignored.length ? " " + T("rules_ignored", { n: res.ignored.length, why }) : "")
          );
          renderRules();
        });
      ev.target.value = "";
    });
    $("#rules-profile").addEventListener("change", async (e) => {
      state.settings.rulesProfile = e.target.value;
      renderRules();
      await save();
    });
    $("#rules-reset").addEventListener("click", async () => {
      if (!await confirmDialog(T("rules_reset_confirm"))) return;
      state.ruleOverrides = {};
      await saveRules();
      renderRules();
    });
  }
  function rulesProfile() {
    const p = state.settings.rulesProfile;
    if (p === "" || Lens.PROFILES.includes(p)) return p;
    return Lens.PROFILES.includes(state.settings.profile) ? state.settings.profile : "";
  }
  function profileChecks(p) {
    const own = Lens.profileInfo(p, piDeps(p)).groups.flatMap((g) => g.checks.map((c) => c.name));
    const anyProfile = Object.keys(LensChecks.CHECKS).filter((c) => ["spec", "ai"].includes(LensChecks.CHECKS[c].group));
    return /* @__PURE__ */ new Set([...own, ...anyProfile]);
  }
  function renderRules() {
    const all = LensRules.book(state.ruleOverrides);
    const prof = rulesProfile();
    const shown = prof ? profileChecks(prof) : null;
    const book = shown ? all.filter((r) => shown.has(r.check)) : all;
    $("#rules-profile").innerHTML = `<option value="" ${prof ? "" : "selected"}>${esc(T("rules_for_all"))}</option>` + Lens.PROFILES.map((p) => `<option value="${esc(p)}" ${p === prof ? "selected" : ""}>${esc(p)}</option>`).join("");
    $("#rules-shown").textContent = shown ? T("rules_shown", { n: book.length, all: all.length, p: prof }) : "";
    const groups = Object.fromEntries(LensChecks.GROUPS_ORDER.map((g) => [g, T("g_" + g)]));
    const calib = calibStatsBySource();
    const levels = (check) => Object.entries(calib[check] || {}).filter(([src]) => Lens.isCalibrated(check, src)).map(([src, st]) => Object.assign({ src }, Lens.calibLevel(st)));
    const demotedHint = (r) => {
      const own = state.ruleOverrides[r.check] || {};
      const d = own.severity && levels(r.check).find((x) => x.level === "demoted");
      return d ? `<span class="r-demoted" title="${esc(T("rules_demoted_hint", { p: Math.round(d.p * 100) }))}">ⓘ</span>` : "";
    };
    const byHand = (r) => {
      const off = (state.ruleOverrides[r.check] || {}).enabled === true && levels(r.check).find((x) => x.level === "off");
      return off ? `<span class="tagx r-by-hand" title="${esc(T("rules_by_hand_hint", { src: srcLabel(off.src), p: Math.round(off.p * 100) }))}">${T("rules_by_hand")}</span>` : "";
    };
    const openMap = state.settings.ruleGroupsOpen || {};
    $("#rules-list").innerHTML = Object.entries(groups).map(([g, label]) => {
      const rows = book.filter((r) => r.group === g);
      if (!rows.length) return "";
      const isOpen = openMap[g] === true;
      return `<details class="sec-d" data-group="${esc(g)}" ${isOpen ? "open" : ""}><summary class="h2">${esc(label)}</summary>` + rows.map(
        (r) => `<div class="rule-row ${r.enabled ? "" : "off"}" data-check="${esc(r.check)}">
        <div class="rule-head"><b>${esc(r.check)}</b>
          <select class="r-sev">${LensChecks.SEVERITIES.map((s3) => `<option value="${esc(s3)}" ${r.severity === s3 ? "selected" : ""}>${esc(SEV[s3])}</option>`).join("")}</select>${demotedHint(r)}
          <label class="r-on"><input type="checkbox" class="r-enabled" ${r.enabled ? "checked" : ""}> ${T("rules_on")}</label>${byHand(r)}
          ${r.edited ? `<span class="tagx">${T("rules_edited")}</span>` : ""}</div>
        <textarea class="r-text" rows="1" placeholder="${T("rules_text_ph")}">${esc(r.rule)}</textarea>
        <textarea class="r-text r-good" rows="1" placeholder="${T("rules_good_ph")}">${esc(r.good)}</textarea></div>`
      ).join("") + `</details>`;
    }).join("");
    $("#rules-list").querySelectorAll(".rule-row").forEach((row) => {
      const check = row.dataset.check;
      const put = (patch) => {
        state.ruleOverrides[check] = Object.assign({}, state.ruleOverrides[check], patch);
        saveRules();
      };
      row.querySelector(".r-sev").addEventListener("change", (e) => put({ severity: e.target.value }));
      row.querySelector(".r-enabled").addEventListener("change", (e) => {
        put({ enabled: e.target.checked });
        row.classList.toggle("off", !e.target.checked);
      });
      row.querySelector(".r-text").addEventListener("change", (e) => put({ rule: e.target.value }));
      row.querySelector(".r-good").addEventListener("change", (e) => put({ good: e.target.value }));
    });
    $("#rules-list").querySelectorAll("details.sec-d").forEach((d) => {
      d.addEventListener("toggle", async () => {
        state.settings.ruleGroupsOpen = Object.assign({}, state.settings.ruleGroupsOpen, { [d.dataset.group]: d.open });
        await save();
      });
    });
  }
  function saveRules(status) {
    if (status) rulesStatus = status;
    clearTimeout(rulesTimer);
    rulesTimer = setTimeout(flushRules, 300);
  }
  async function flushRules() {
    if (rulesTimer === null) return;
    clearTimeout(rulesTimer);
    rulesTimer = null;
    const status = rulesStatus;
    rulesStatus = null;
    await saveKeys(["ruleOverrides"]);
    $("#rules-status").textContent = status || T("saved");
    if (!status)
      setTimeout(() => {
        $("#rules-status").textContent = "";
      }, 1200);
    onGenChanged();
  }

  // src/webview/calibration.js
  var CAL_LOG_KEEP;
  var CAL_LOG_MAX_CHARS;
  var EXAMPLE_FILES_PER_RULE;
  var EXAMPLE_MAX_CHARS;
  var skillStubPath;
  var stubText;
  function initCalibration() {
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
        ...s.usage ? [
          T("md_tokens", {
            in: compact(s.usage.input),
            p: s.usage.input ? Math.round(100 * (s.usage.cached || 0) / s.usage.input) : 0,
            out: compact(s.usage.output),
            req: Number.isInteger(s.usage.requests) ? ", " + T("m_tokens_req", { n: s.usage.requests }) : ""
          })
        ] : [],
        // the cost, when every model of the session has a price (0.1.130)
        ...((c) => c && c.cost !== null ? [T("md_cost", { c: c.text })] : [])(sessionCost(s)),
        ...((l) => l ? [l.md] : [])(sessionLimits(s)),
        r.spec && r.spec.n ? T("md_spec", {
          n: r.spec.n,
          // requirements the parser numbered have no IDs a test can name: their coverage is not checked (LensSpec.checks)
          unc: r.spec.hasIds === false ? T("spec_auto") : s.coverage ? T("md_unc", { list: s.coverage.uncovered.length ? s.coverage.uncovered.join(", ") : T("md_none") }) : ""
        }) : T("md_no_spec"),
        .../* @__PURE__ */ ((l) => l ? [l] : [])(LensReport.newTestsLine(s)),
        ...LensReport.fileNotes(s),
        ``,
        T("md_confirmed"),
        ...r.findings.filter((f) => f.verdict && f.verdict.v === "ok" && !Lens.notWorker(f.verdict)).map(
          (f) => `- ${sev[f.severity]} **${SEV[f.severity]}** ${f.message}${f.seq >= 0 ? ` _(seq ${f.seq})_` : ""}${f.verdict.note ? ` — ${f.verdict.note}` : ""}`
        ),
        ``,
        // right, but the work is not at fault (0.8.12): a list of its own, only when there is one
        ...((l) => l.length ? [T("md_not_worker"), ...l, ``] : [])(
          r.findings.filter((f) => Lens.notWorker(f.verdict)).map((f) => `- ${sev[f.severity]} ${f.message}${f.seq >= 0 ? ` _(seq ${f.seq})_` : ""}${f.verdict.note ? ` — ${f.verdict.note}` : ""}`)
        ),
        T("md_false"),
        ...r.findings.filter((f) => f.verdict && f.verdict.v === "fp").map((f) => `- ~~${f.message}~~${f.verdict.note ? ` — ${f.verdict.note}` : ""}`),
        ``,
        T("md_undecided"),
        ...r.findings.filter((f) => !Lens.decided(f.verdict)).map((f) => `- ${sev[f.severity]} ${f.message}${f.verdict ? ` _(${T("md_later")}${f.verdict.note ? `: ${f.verdict.note}` : ""})_` : ""}`),
        ``,
        ...hiddenMd(r.hiddenByCalibration, sev),
        `_sessionlens · ${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}_`
      ].join("\n");
      navigator.clipboard.writeText(md).then(() => {
        $("#export-md").textContent = T("md_copied");
        setTimeout(() => $("#export-md").textContent = T("md_btn"), 1500);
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
      if (!await confirmDialog(T("del_confirm"))) return;
      const id = state.current;
      await sessionStore.delete(id);
      delete state.loaded[id];
      delete state.index[id];
      state.current = null;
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
      if (!await confirmDialog(T("rules_restore_confirm"))) return;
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
    $("#rules-pick-all").addEventListener(
      "click",
      () => $("#rules").querySelectorAll(".rule-pick").forEach((c) => {
        c.checked = true;
      })
    );
    $("#rules-pick-none").addEventListener(
      "click",
      () => $("#rules").querySelectorAll(".rule-pick").forEach((c) => {
        c.checked = false;
      })
    );
    $("#copy-rules").addEventListener("click", async () => {
      const md = T("rules_title", { f: rulesTargetLabel() }) + "\n\n" + (pickedRulesMd() || T("rules_none") + "\n");
      await navigator.clipboard.writeText(rulesFileText(md));
      $("#copy-rules").textContent = T("rules_copied");
      setTimeout(() => $("#copy-rules").textContent = T("rules_copy"), 1500);
    });
    CAL_LOG_KEEP = 6;
    CAL_LOG_MAX_CHARS = 3e5;
    $("#cal-raw-copy").addEventListener("click", async () => {
      await navigator.clipboard.writeText($("#cal-raw").value);
      $("#cal-raw-copy").textContent = T("copied");
      setTimeout(() => $("#cal-raw-copy").textContent = T("copy"), 1200);
    });
    $("#cal-raw-dl").addEventListener("click", () => download("model-dump-calibration.txt", $("#cal-raw").value));
    $("#cal-raw-clear").addEventListener("click", async () => {
      if (!await confirmDialog(T("cal_raw_clear_confirm"))) return;
      state.calibLog = [];
      await save();
      renderCalLog();
    });
    $("#compress-rules").addEventListener("click", async () => {
      const btn = $("#compress-rules"), st = $("#compress-status");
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
          { label: T("gen_dup_new"), value: "new" }
        ]);
        if (choice === null) return;
        if (choice === "overwrite") overwriteId = prevList[0].id;
      }
      btn.disabled = true;
      st.textContent = T("compress_wait");
      try {
        const r = await LensAI.compressRules(md, state.settings, void 0, rulesTargetLabel());
        if (overwriteId) {
          state.compressResults = state.compressResults.map(
            (x) => x.id === overwriteId ? { id: overwriteId, at: (/* @__PURE__ */ new Date()).toISOString(), markdown: r.markdown, body } : x
          );
          await save();
          renderCompressResults(overwriteId);
        } else {
          const id = genId();
          state.compressResults = [{ id, at: (/* @__PURE__ */ new Date()).toISOString(), markdown: r.markdown, body }, ...state.compressResults || []];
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
    EXAMPLE_FILES_PER_RULE = 2;
    EXAMPLE_MAX_CHARS = 4e4;
    skillStubPath = (skillName) => `skills/${skillName}/SKILL.md`;
    stubText = (refPath) => rulesFileText(`Refer to \`${refPath}\` for domain-specific automation rules and code style.
`);
    const runSkill = async (update) => {
      const btn = $("#gen-skill"), upd = $("#gen-skill-update"), st = $("#gen-skill-status");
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
      const before = picked ? picked.files.filter((f) => !/^(?:examples|skill-history)\//.test(f.path)) : [];
      const stale = picked ? picked.files.filter((f) => /^examples\//.test(f.path)).map((f) => f.path) : [];
      const prevList = state.skillResults || [];
      let overwriteId = null;
      if (!update && prevList.length && prevList[0].body === body) {
        const choice = await chooseDialog(T("gen_dup_msg"), [
          { label: T("gen_dup_overwrite"), value: "overwrite", primary: true },
          { label: T("gen_dup_new"), value: "new" }
        ]);
        if (choice === null) return;
        if (choice === "overwrite") overwriteId = prevList[0].id;
      }
      const keys = pickedRuleKeys();
      const full = await skillSessions(keys);
      const ex = $("#gen-skill-examples").checked ? LensRules.skillExamples(keys, (k) => confirmedFor(k, full), { perRule: EXAMPLE_FILES_PER_RULE, maxChars: EXAMPLE_MAX_CHARS }) : { files: [], rows: [], masked: 0 };
      const md = T("rules_title", { f: rulesTargetLabel() }) + "\n\n" + LensRules.skillInput(body);
      btn.disabled = upd.disabled = true;
      st.textContent = T(update ? "gen_skill_update_wait" : "gen_skill_wait");
      try {
        const r = await LensAI.generateSkill(md, state.settings, void 0, rulesTargetLabel(), update ? before : void 0);
        if (update) r.skill_name = picked.name;
        const at = (/* @__PURE__ */ new Date()).toISOString();
        const wrote = r.files.filter((f) => !/^(?:examples|skill-history)\//.test(f.path));
        const remove = [.../* @__PURE__ */ new Set([...r.remove || [], ...stale])];
        const own = (update ? LensRules.mergeSkill(before, wrote, remove) : wrote).map(
          (f) => f.path === "SKILL.md" ? {
            ...f,
            content: f.content.replace(/\n*History of the reviews behind this skill[^\n]*\n?/g, "\n").replace(/\s*$/, "\n\n" + LensRules.historyLine(r.skill_name) + "\n")
          } : f
        );
        const history = LensRules.skillHistory(keys, (k) => reviewedFor(k, full), { name: r.skill_name, at, bad: ex.files.length > 0 });
        const changed = new Set(wrote.map((f) => f.path));
        const kept = before.map((f) => f.path).filter((p) => !changed.has(p) && !remove.includes(p));
        if (update) history.push(LensRules.skillChanges({ name: r.skill_name, at, changes: r.changes || [], remove, kept }));
        r.files = own.concat(history, ex.files);
        try {
          r.check = LensRules.checkSkill(r.files, Object.assign(await skillContext(full), update ? { before } : {}));
        } catch (e) {
          r.check = null;
        }
        const entry = { at, skill_name: r.skill_name, files: r.files, body, check: r.check, ...update ? { updated: true } : {} };
        if (overwriteId) {
          state.skillResults = state.skillResults.map((x) => x.id === overwriteId ? { id: overwriteId, ...entry } : x);
          await save();
          renderSkillResults(overwriteId);
        } else {
          const id = genId();
          state.skillResults = [{ id, ...entry }, ...state.skillResults || []];
          await save();
          renderSkillResults(id);
        }
        await logCal("skill", r.raw);
        const exNote = $("#gen-skill-examples").checked ? ex.rows.length ? T("gen_examples_added", { n: ex.files.length - 1, r: ex.masked }) : T("gen_examples_none") : "";
        st.textContent = update ? [T("gen_skill_updated", { name: r.skill_name, n: wrote.length, k: kept.length }), exNote].filter(Boolean).join(" ") : exNote;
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
          check: r.check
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
  var modelOf = (f) => LensReport.modelOf(f);
  function hiddenMd(rows, sev) {
    if (!rows.length) return [];
    const high = rows.filter((f) => f.severity === "high"), rest = rows.length - high.length;
    return [
      T("md_hidden"),
      ...high.map(
        (f) => `- ${sev.high} ${f.message}${f.seq >= 0 ? ` _(seq ${f.seq})_` : ""} — ${f.check}, ${srcLabel(f.source)}${f.precision != null ? `: ${T("md_hidden_why", { p: Math.round(f.precision * 100), n: f.verdicts })}` : ""}`
      ),
      ...rest ? [T("md_hidden_rest", { n: rest })] : [],
      ``
    ];
  }
  function reportObj(s) {
    return LensReport.json(s);
  }
  function highWithoutVerdict(s) {
    return s.findings.filter((f) => f.severity === "high" && !Lens.decided(s.verdicts[fkey(f)]));
  }
  async function renameCurrent(name) {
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
  function renderCalib() {
    renderStarter();
    renderCalLog();
    renderCompressResults();
    renderSkillResults();
    $("#calib-prec-d").open = state.settings.calibPrecOpen !== false;
    $("#calib-rules-d").open = state.settings.calibRulesOpen !== false;
    $("#c-rules-title").textContent = T("c_rules", { f: rulesTargetLabel() });
    $("#rules-target").value = state.settings.rulesTarget || "claude";
    const stats = calibStatsBySource(), blind = blindStatsBySource();
    const precEmpty = !Object.keys(stats).length;
    scopeNote($("#precision"), "scope_shared");
    scopeNote($("#rules"), "scope_rules");
    const confirmed = [];
    for (const m of shownMetas()) for (const c of m.confirmed || []) confirmed.push({ s: m, f: c, vd: { v: "ok", note: c.note } });
    $("#precision").innerHTML = `<tr>${T("prec_hdr").map((h) => `<th>${esc(h)}</th>`).join("")}</tr>` + // phase 8: one row per check AND source, with the status calibrate() really applies to it
    Object.entries(stats).flatMap(([k, per]) => Object.entries(per).map(([src, st]) => [k, src, st])).sort((a, b) => b[2].total - a[2].total).map(([k, src, st]) => {
      const { n, p, level } = Lens.calibLevel(st);
      let status = level === "need" ? T(Lens.isTrial(k) ? "st_trial" : "st_need", { n: 10 - n }) : T("st_" + level), why = level === "need" && Lens.isTrial(k) ? T("trial_hint") : "";
      if (!Lens.isCalibrated(k, src)) {
        status = T("st_not_calibrated");
        why = T(src === "ai" ? "st_why_ai" : src === "spec" ? "st_why_fact" : src === "external" ? "st_why_external" : "st_why_kept");
      } else if (level === "off" && (state.ruleOverrides[k] || {}).enabled === true) {
        status = T("st_by_hand");
        why = T("st_by_hand_hint", { p: Math.round(p * 100) });
      }
      return `<tr><td>${esc(k)}</td><td>${esc(srcLabel(src))}</td><td>${esc(st.total)}</td><td>${esc(st.ok)}</td><td>${esc(st.fp)}</td><td style="color:${p == null ? "var(--muted)" : p < 0.5 ? "var(--red)" : p < 0.8 ? "var(--amber)" : "var(--green)"}">${p == null ? "—" : Math.round(p * 100) + "%"}</td>${blindCell((blind[k] || {})[src])}<td class="muted"${why ? ` title="${esc(why)}"` : ""}>${esc(status)}</td></tr>`;
    }).join("") + (precEmpty ? `<tr><td colspan="${T("prec_hdr").length}" class="muted prec-empty">${esc(T("prec_empty"))}</td></tr>` : "");
    for (const o of Array.from(
      /** @type {HTMLSelectElement} */
      $("#blind-share").options
    )) o.textContent = blindLabel(Number(o.value));
    $("#blind-share").value = String(blindShare());
    $("#blind-sum").textContent = blindSum(blind);
    const min = +$("#min-count").value || 1, by = {};
    for (const c of confirmed) (by[c.f.check] = by[c.f.check] || []).push(c);
    const rules = Object.entries(by).filter(([k, l]) => l.length >= min && !state.rulesDismissed[k]).sort((a, b) => b[1].length - a[1].length);
    const marks = LensRules.markNotes(confirmed);
    const ruleMd = (k, l) => LensRules.ruleMarkdown(k, l, marks, state.ruleOverrides);
    $("#rules-pick-row").hidden = !rules.length;
    const dismissedCount = Object.keys(state.rulesDismissed).length;
    $("#dismissed-row").hidden = !dismissedCount;
    if (dismissedCount) $("#dismissed-note").textContent = T("dismissed_note", { n: dismissedCount });
    $("#rules").innerHTML = rules.length ? rules.map(([k, l]) => {
      const ap = state.rulesApplied[k];
      const eff = ap ? effect(k, ap) : null;
      const evOpen = (state.settings.rulesEvOpen || {})[k] === true;
      return `<div class="rule" data-k="${esc(k)}" data-md="${esc(encodeURIComponent(ruleMd(k, l)))}">
        <div class="rule-top"><input type="checkbox" class="rule-pick" checked><b>${esc(T("rule_hdr", { k, n: l.length, s: new Set(l.map((x) => x.s.id)).size }))}</b></div>
        ${esc(LensRules.ruleText(k, state.ruleOverrides))}
        <details class="sec-d ev-d" data-check="${esc(k)}" ${evOpen ? "open" : ""}><summary class="h2">${T("ev_summary")}</summary><div class="ev">${l.slice(0, 5).map(
        (x) => `${esc(LensRules.sessionLabel(x.s))}, ${esc(LensRules.where(x.f))}: ${esc(String(x.f.message || "").slice(0, 90))}${x.vd.note ? ` — «${esc(x.vd.note)}»` : ""}`
      ).join("<br>")}</div></details>
        <div class="row actions rule-actions">${ap ? `<span class="applied">${esc(T("applied", { f: rulesTargetLabel() }))}</span><input type="date" class="applied-at" value="${esc(String(ap).slice(0, 10))}" title="${esc(T("applied_at_title", { f: rulesTargetLabel() }))}"><button class="btn tiny ghost unmark-applied">${T("unmark_applied")}</button>` : `<button class="btn tiny ghost mark-applied">${esc(T("mark_applied", { f: rulesTargetLabel() }))}</button>`}<button class="btn tiny ghost danger del-rule">${T("delete")}</button></div>
        ${ap ? `<div class="effect">${eff}</div>` : ""}</div>`;
    }).join("") : `<p class="muted">${T("no_rules")}</p>`;
    $("#rules").querySelectorAll(".ev-d").forEach((d) => {
      d.addEventListener("toggle", async () => {
        state.settings.rulesEvOpen = Object.assign({}, state.settings.rulesEvOpen, { [d.dataset.check]: d.open });
        await save();
      });
    });
    $("#rules").querySelectorAll(".mark-applied").forEach(
      (b) => b.addEventListener("click", async () => {
        state.rulesApplied[b.closest(".rule").dataset.k] = (/* @__PURE__ */ new Date()).toISOString();
        await save();
        renderCalib();
      })
    );
    $("#rules").querySelectorAll(".applied-at").forEach(
      (inp) => inp.addEventListener("change", async () => {
        const el = (
          /** @type {HTMLInputElement} */
          inp
        ), k = (
          /** @type {HTMLElement} */
          el.closest(".rule").dataset.k
        ), at = Date.parse(el.value + "T00:00:00.000Z");
        if (isNaN(at) || at > Date.now()) {
          el.value = String(state.rulesApplied[k]).slice(0, 10);
          return;
        }
        state.rulesApplied[k] = new Date(at).toISOString();
        await save();
        renderCalib();
      })
    );
    $("#rules").querySelectorAll(".unmark-applied").forEach(
      (b) => b.addEventListener("click", async () => {
        if (!await confirmDialog(T("unmark_applied_confirm", { f: rulesTargetLabel() }))) return;
        delete state.rulesApplied[b.closest(".rule").dataset.k];
        await save();
        renderCalib();
      })
    );
    $("#rules").querySelectorAll(".del-rule").forEach(
      (b) => b.addEventListener("click", async () => {
        const k = b.closest(".rule").dataset.k;
        if (!await confirmDialog(T("rule_del_confirm", { f: rulesTargetLabel() }))) return;
        state.rulesDismissed[k] = true;
        await save();
        renderCalib();
      })
    );
  }
  var pct = (a, n) => Math.round(100 * a / n) + "%";
  function blindCell(b) {
    const n = b ? b.ok + b.fp : 0;
    if (!n) return `<td class="muted">—</td>`;
    const tip = T("prec_blind_tip", { ok: b.ok, fp: b.fp }) + (b.sg ? " " + T("prec_blind_sg", { first: b.first, any: b.any, n: b.sg }) : "");
    return `<td title="${esc(tip)}">${esc(n)} · ${esc(pct(b.ok, n))}</td>`;
  }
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
  var starterProfile = () => Lens.PROFILES.includes(state.settings.starterProfile) ? state.settings.starterProfile : Lens.PROFILES.includes(state.settings.profile) ? state.settings.profile : "qa-ts";
  var starterPicked = (id) => {
    const own = (state.settings.starterTopics || {})[id];
    return own !== void 0 ? own === true : id !== "with_person";
  };
  function starterPreset() {
    const p = starterProfile();
    const rows = LensRules.presetRows(profileChecks(p), state.ruleOverrides, calibStatsBySource());
    return LensRules.preset(rows, Object.keys(LensChecks.TOPICS).filter(starterPicked), p);
  }
  var STARTER_RULE_FILE = { claude: "sessionlens.md", codex: "sessionlens-rules.md", cursor: "sessionlens.mdc", both: "sessionlens-rules.md" };
  function renderStarter() {
    const p = starterProfile(), pr = starterPreset(), target = state.settings.rulesTarget || "claude";
    $("#calib-starter-d").open = state.settings.calibStarterOpen !== false;
    $("#c-starter-title").textContent = T("c_starter", { p });
    const seen = {};
    for (const m of shownMetas()) {
      if (isDemo(m)) continue;
      for (const c of m.confirmed || []) {
        const t = (LensChecks.CHECKS[c.check] || {}).topic;
        if (t) (seen[t] = seen[t] || /* @__PURE__ */ new Set()).add(m.id);
      }
    }
    if (state.diagnostics === void 0 && typeof window.__slDiagnostics === "function") {
      state.diagnostics = null;
      Promise.resolve(window.__slDiagnostics()).then((d) => {
        if (d && !d.error) {
          state.diagnostics = d;
          renderStarter();
        }
      });
    }
    const diagOf = (id) => state.diagnostics && state.diagnostics.topics && state.diagnostics.topics[id] || null;
    const box = (t) => `<label class="starter-topic${t.n ? "" : " muted"}"${t.id === "with_person" ? ` title="${esc(T("starter_with_person_hint"))}"` : ""}><input type="checkbox" class="starter-pick" id="starter-${esc(t.id)}" data-topic="${esc(t.id)}"${starterPicked(t.id) ? " checked" : ""}${t.n ? "" : " disabled"}> ${esc(T("topic_" + t.id))} <span class="muted">· ${esc(T("starter_n", { n: t.n }))}${seen[t.id] ? ` · ${esc(T("starter_seen", { n: seen[t.id].size }))}` : ""}${diagOf(t.id) ? ` · <span class="starter-diag">${esc(T("starter_diag", { n: diagOf(t.id).problems, f: diagOf(t.id).files }))}</span>` : ""}</span></label>`;
    const part = (form, text, where, kind) => `<div class="starter-part" data-kind="${kind}">
      <div class="h2">${esc(T(form === "rule" ? "starter_rule_hdr" : "starter_skill_hdr"))}</div>
      ${pr.topics.filter((t) => t.form === form).map(box).join("")}
      <textarea class="starter-out" readonly style="height:200px;font-family:monospace;font-size:12px">${esc(text || T("starter_none"))}</textarea>
      <p class="muted">${esc(where)}</p>
      <div class="row actions"><button class="btn tiny ghost starter-copy"${text ? "" : " disabled"}>${T("copy")}</button><button class="btn tiny ghost starter-save"${text ? "" : " disabled"}>${T("starter_save")}</button><button class="btn tiny ghost starter-write"${text ? "" : " disabled"} title="${esc(
      T("starter_write_title", {
        f: LensRules.presetTargets(target, kind, pr.name).map((x) => x.path).join(", ")
      })
    )}">${T("starter_write")}</button><span class="muted starter-status"></span></div>
    </div>`;
    $("#starter").innerHTML = `<label class="muted" style="display:block;margin:6px 0"><span>${esc(T("starter_profile_lbl"))}</span> <select id="starter-profile" style="width:auto">${Lens.PROFILES.map((x) => `<option value="${esc(x)}"${x === p ? " selected" : ""}>${esc(x)}</option>`).join("")}</select></label>` + part("rule", pr.rule ? rulesFileText(pr.rule) : "", T("starter_rule_where_" + target), "rule") + part("skill", pr.skill, T("starter_skill_where", { name: pr.name }), "skill") + `<label class="muted" style="display:block;margin:6px 0"><input type="checkbox" id="starter-exclude"${state.settings.starterExclude ? " checked" : ""}> ${esc(T("starter_exclude_lbl"))}</label>`;
  }
  function initStarter() {
    const root = $("#starter");
    root.addEventListener("change", async (e) => {
      const el = (
        /** @type {HTMLInputElement} */
        e.target
      );
      if (el.id === "starter-profile") state.settings.starterProfile = el.value;
      else if (el.id === "starter-exclude") state.settings.starterExclude = el.checked;
      else if (el.classList.contains("starter-pick"))
        state.settings.starterTopics = Object.assign({}, state.settings.starterTopics, { [el.dataset.topic]: el.checked });
      else return;
      await save();
      renderStarter();
    });
    root.addEventListener("click", async (e) => {
      const b = (
        /** @type {HTMLElement} */
        e.target.closest("button")
      );
      if (!b) return;
      const part = (
        /** @type {HTMLElement} */
        b.closest(".starter-part")
      ), st = part.querySelector(".starter-status"), pr = starterPreset();
      const text = part.dataset.kind === "rule" ? rulesFileText(pr.rule) : pr.skill;
      if (b.classList.contains("starter-copy")) {
        await navigator.clipboard.writeText(text);
        b.textContent = T("copied");
        setTimeout(() => b.textContent = T("copy"), 1200);
      } else if (b.classList.contains("starter-write")) {
        const files = LensRules.presetTargets(state.settings.rulesTarget || "claude", part.dataset.kind, pr.name).map((f) => ({ ...f, content: text }));
        b.disabled = true;
        const r = await window.__slWriteProject(files, !!state.settings.starterExclude);
        b.disabled = false;
        st.textContent = !r || r.error ? r && r.error || T("starter_cancelled") : r.cancelled ? T("starter_cancelled") : [
          r.same ? T("starter_same") : r.files && r.files.length ? T("starter_written", { f: r.files.join(", ") }) : "",
          r.excluded && r.excluded.length ? T("starter_excluded", { f: r.excluded.join(", ") }) : "",
          r.noGit ? T("starter_no_git") : ""
        ].filter(Boolean).join(" ");
      } else if (b.classList.contains("starter-save")) {
        if (part.dataset.kind === "rule") download(STARTER_RULE_FILE[state.settings.rulesTarget || "claude"] || "sessionlens.md", text);
        else {
          const saved = await window.__slSaveFolder(pr.name, [{ path: "SKILL.md", content: text }]);
          st.textContent = saved && saved.error ? saved.error : saved ? T("gen_skill_saved", { p: saved }) : "";
          setTimeout(() => st.textContent = "", 4e3);
        }
      }
      devLog("starter", {
        action: b.classList.contains("starter-copy") ? "copy" : b.classList.contains("starter-write") ? "write" : "save",
        kind: part.dataset.kind,
        profile: starterProfile(),
        topics: pr.topics.filter((t) => t.n && starterPicked(t.id)).map((t) => t.id)
      });
    });
  }
  function pickedRulesMd() {
    const parts = [];
    $("#rules").querySelectorAll(".rule").forEach((d) => {
      const cb = d.querySelector(".rule-pick");
      if (cb && cb.checked) parts.push(decodeURIComponent(d.dataset.md));
    });
    return parts.join("\n");
  }
  var DAY = 864e5;
  var GROUP_DAYS = 7;
  var ENOUGH_AFTER = 5;
  function aroundMove(checks, from, to) {
    const before = [], after = [], can = /* @__PURE__ */ new Map();
    let late = 0;
    for (const m of shownMetas()) {
      if (isDemo(m)) continue;
      if (!can.has(m.profile)) {
        const pc = profileChecks(m.profile);
        can.set(
          m.profile,
          checks.filter((c) => pc.has(c))
        );
      }
      const own = can.get(m.profile);
      if (!own.length) continue;
      const n = own.reduce((x, c) => x + ((m.checkStats || {})[c] || { total: 0 }).total, 0);
      const t = Date.parse(m.started || m.created);
      if (t >= to) after.push(n);
      else if (!(t >= from)) before.push(n);
      if (m.started && Date.parse(m.started) < from && Date.parse(m.created) >= from) late++;
    }
    return { before, after, late };
  }
  var avgNum = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  var avgText = (a) => {
    const v = avgNum(a);
    return v == null ? "—" : v.toFixed(2);
  };
  var change = (before, after) => {
    const b = +avgText(before), a = +avgText(after);
    const d = before.length && b > 0 ? Math.round((1 - a / b) * 100) : null;
    return d != null ? ` — ${d > 0 ? "−" : "+"}${Math.abs(d)}%` : "";
  };
  function effect(check, since) {
    const at = Date.parse(since);
    const { before, after, late } = aroundMove([check], at, at);
    const group = Object.entries(state.rulesApplied || {}).filter(([k, d]) => k !== check && Math.abs(Date.parse(d) - at) <= GROUP_DAYS * DAY).map(([k]) => k).sort();
    const list = group.slice(0, 3).join(", ") + (group.length > 3 ? ", …" : "");
    const groupNote = group.length ? T("eff_conf_group", { n: group.length, list, days: GROUP_DAYS }) : "";
    const together = () => {
      if (!group.length) return "";
      const days = [at, ...group.map((k) => Date.parse(state.rulesApplied[k]))];
      const g = aroundMove([check, ...group], Math.min(...days), Math.max(...days));
      return `<div class="eff-note eff-group">${esc(
        T("eff_group", { n: group.length + 1, b: avgText(g.before), nb: g.before.length, a: avgText(g.after), na: g.after.length, d: change(g.before, g.after) })
      )}</div>`;
    };
    const lateNote = late ? T("eff_late", { n: late }) : "";
    if (!after.length)
      return `<div class="eff-chart">
      <div class="eff-row"><span class="eff-lbl">${T("eff_before")}</span><div class="eff-track"><div class="eff-bar" style="width:${avgNum(before) ? 100 : 0}%"></div></div><span class="eff-val">${avgText(before)}</span></div>
      <div class="eff-row"><span class="eff-lbl">${T("eff_after")}</span><div class="eff-track"></div><span class="eff-val">—</span></div>
    </div><div class="eff-note">${T("eff_no_after", { b: avgText(before), n: before.length })}${lateNote}${esc(groupNote)}</div>${together()}`;
    const bNum = avgNum(before), aNum = avgNum(after);
    const fewNote = after.length < ENOUGH_AFTER ? T("eff_conf_few", { n: after.length, need: ENOUGH_AFTER }) : "";
    const note = T("eff", {
      b: avgText(before),
      nb: before.length,
      a: avgText(after),
      na: after.length,
      d: change(before, after),
      few: fewNote + groupNote
    });
    const max = Math.max(bNum || 0, aNum, 0.01);
    const bw = bNum ? Math.max(3, Math.round(bNum / max * 100)) : 0;
    const aw = Math.max(3, Math.round(aNum / max * 100));
    const dir = fewNote || groupNote ? "" : bNum == null ? "flat" : aNum < bNum ? "good" : aNum > bNum ? "bad" : "flat";
    const chart = `<div class="eff-chart">
      <div class="eff-row"><span class="eff-lbl">${T("eff_before")}</span><div class="eff-track"><div class="eff-bar" style="width:${bw}%"></div></div><span class="eff-val">${avgText(before)}</span></div>
      <div class="eff-row"><span class="eff-lbl">${T("eff_after")}</span><div class="eff-track"><div class="eff-bar${dir ? " " + dir : ""}" style="width:${aw}%"></div></div><span class="eff-val">${avgText(after)}</span></div>
    </div>`;
    return chart + `<div class="eff-note">${esc(note)}</div>${together()}`;
  }
  async function logCal(task, raw, error) {
    if (!raw) return;
    state.calibLog = [
      { at: (/* @__PURE__ */ new Date()).toISOString(), task, raw: String(raw).slice(0, CAL_LOG_MAX_CHARS), error: error || null },
      ...state.calibLog || []
    ].slice(0, CAL_LOG_KEEP);
    await save();
    renderCalLog();
  }
  function calLogText() {
    const label = { compress: T("p_compress"), skill: T("p_gen_skill") };
    return (state.calibLog || []).map((en) => `######## ${en.at.replace("T", " ").slice(0, 19)} · ${label[en.task] || en.task}${en.error ? " · " + T("raw_error") : ""} ########
${en.raw}`).join("\n\n\n");
  }
  function renderCalLog() {
    const d = $("#cal-raw-d"), log = state.calibLog || [];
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
  var cursorTarget = () => state.settings.rulesTarget === "cursor";
  var stubTitle = () => cursorTarget() ? T("gen_skill_stub_title_cursor") : T("gen_skill_stub_title");
  var stubNote = () => cursorTarget() ? T("gen_skill_stub_note_cursor") : T("gen_skill_stub_note", { f: rulesTargetLabel() });
  var stubHeight = () => cursorTarget() ? "110px" : "48px";
  function renderCompressResults(openId) {
    const list = state.compressResults || [];
    $("#compress-d").hidden = !list.length;
    $("#compress-results").innerHTML = list.map(
      (r) => `<details class="sec-d gen-result" data-id="${esc(r.id)}" ${r.id === openId ? "open" : ""}>
      <summary class="h2">${esc(r.at.replace("T", " ").slice(0, 19))}</summary>
      <textarea class="compress-out" readonly style="height:220px;font-family:monospace;font-size:12px">${esc(r.markdown)}</textarea>
      <div class="row actions"><button class="btn tiny ghost gr-copy">${T("copy")}</button><button class="btn tiny ghost gr-dl">${T("compress_dl")}</button><button class="btn tiny ghost danger gr-del">${T("delete")}</button></div>
      <details class="gen-file"><summary>${esc(stubTitle())}</summary>
        <p class="muted">${esc(stubNote())}</p>
        <textarea readonly class="stub-text" style="height:${stubHeight()};font-family:monospace;font-size:12px">${esc(stubText("rules-policy.md"))}</textarea>
        <div class="row actions"><button class="btn tiny ghost stub-copy">${T("copy")}</button></div>
      </details>
    </details>`
    ).join("");
    $("#compress-results").querySelectorAll(".gen-result").forEach((d) => {
      const id = d.dataset.id, ta = d.querySelector(".compress-out");
      const copyBtn = d.querySelector(".gr-copy");
      copyBtn.addEventListener("click", async () => {
        await navigator.clipboard.writeText(ta.value);
        copyBtn.textContent = T("copied");
        setTimeout(() => copyBtn.textContent = T("copy"), 1200);
      });
      d.querySelector(".gr-dl").addEventListener("click", () => download("rules-policy.md", ta.value));
      d.querySelector(".stub-copy").addEventListener("click", async () => {
        await navigator.clipboard.writeText(d.querySelector(".stub-text").value);
        const b = d.querySelector(".stub-copy");
        b.textContent = T("copied");
        setTimeout(() => b.textContent = T("copy"), 1200);
      });
      d.querySelector(".gr-del").addEventListener("click", async () => {
        if (!await confirmDialog(T("gen_result_del_confirm"))) return;
        state.compressResults = (state.compressResults || []).filter((x) => x.id !== id);
        await save();
        renderCompressResults();
      });
    });
  }
  function pickedRuleKeys() {
    const ks = [];
    $("#rules").querySelectorAll(".rule").forEach((d) => {
      const cb = d.querySelector(".rule-pick");
      if (cb && cb.checked) ks.push(d.dataset.k);
    });
    return ks;
  }
  function confirmedFor(k, full) {
    const out = [];
    for (const m of shownMetas()) {
      const s = full[m.id];
      if (!s) continue;
      for (const f of s.findings) {
        const vd = s.verdicts[fkey(f)];
        if (f.check === k && vd && vd.v === "ok" && !Lens.notWorker(vd)) out.push({ s, f });
      }
    }
    return out;
  }
  var SNIPPET_CHECKS = /* @__PURE__ */ new Set(["sleep_or_skip_added", "focused_test", "debug_leftover", "weak_assert", "fragile_wait", "hardcoded_secret"]);
  async function skillSessions(keys) {
    const full = {};
    await fetchSessions(
      shownMetas().filter((m) => !isDemo(m) && (keys.some((k) => m.checkStats && m.checkStats[k]) || (m.confirmed || []).some((c) => keys.includes(c.check)))).map((m) => m.id),
      (s) => {
        full[s.id] = s;
      }
    );
    return full;
  }
  function reviewedFor(k, full) {
    const out = [];
    for (const s of Object.values(full))
      for (const f of [...s.findings || [], ...s.calibHidden || []]) {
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
      const out = /* @__PURE__ */ new Map();
      for (const f of Lens.runChecks([{ seq: 0, ts: "", kind: "write", file, new_content: snippet }], cfg))
        if (SNIPPET_CHECKS.has(f.check)) out.set(f.check, { check: f.check, line: f.line });
      if (state.settings.lint !== false) {
        const lr = LensLint.run({ events: [{ seq: 0, kind: "message", new_content: snippet }] }, cfg, state.settings);
        if (lr.ran) {
          for (const f of lr.findings) if (!out.has(f.check)) out.set(f.check, { check: f.check, line: f.line });
        }
      }
      return [...out.values()];
    };
    return { code, check };
  }
  function skillCheckHtml(c) {
    if (!c) return "";
    const e = c.issues.filter((i) => i.level === "error").length, w = c.issues.length - e;
    return `<details class="gen-file gen-check"${c.issues.length ? " open" : ""}><summary>${esc(c.issues.length ? T("sc_title", { e, w }) : T("sc_ok"))}</summary>
        <p class="muted">${esc(T("sc_stats", { s: c.stats.skill, d: c.stats.description, r: c.stats.read, f: c.stats.files }))}</p>
        ${c.issues.length ? `<ul class="sc-list">${c.issues.map((i) => `<li class="sc-${esc(i.level)}" data-key="${esc(i.key)}">${esc(i.text)}</li>`).join("")}</ul>` : ""}
      </details>`;
  }
  function renderSkillResults(openId) {
    const list = state.skillResults || [];
    $("#gen-skill-d").hidden = !list.length;
    $("#gen-skill-results").innerHTML = list.map(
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
    </details>`
    ).join("");
    $("#gen-skill-results").querySelectorAll(".gen-result").forEach((d) => {
      const id = d.dataset.id;
      d.querySelector(".stub-copy").addEventListener("click", async () => {
        await navigator.clipboard.writeText(d.querySelector(".stub-text").value);
        const b = d.querySelector(".stub-copy");
        b.textContent = T("copied");
        setTimeout(() => b.textContent = T("copy"), 1200);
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
        }, 4e3);
      });
      d.querySelector(".gr-del").addEventListener("click", async () => {
        if (!await confirmDialog(T("gen_result_del_confirm"))) return;
        state.skillResults = (state.skillResults || []).filter((x) => x.id !== id);
        await save();
        renderSkillResults();
      });
    });
  }
  async function exportVerdicts() {
    const rows = [];
    await fetchSessions(
      // the demo is made up: its verdicts do not count for calibration (calibStatsBySource), here or where the file goes
      shownMetas().filter((m) => !isDemo(m)).map((m) => m.id),
      (s) => {
        const hidden = new Set(s.calibHidden || []);
        for (const f of [...s.findings, ...s.calibHidden || []]) {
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
              ...Lens.notWorker(vd) ? { notWorker: true } : {},
              // right, not the work (0.8.12): "ok" for calibration
              note: vd.note,
              at: vd.at,
              // taken from a model's suggestion (exp/verdict-suggest): the CLI's --verdicts does not calibrate with it either
              ...vd.by ? { by: vd.by } : {},
              // the blind verdict (0.8.14), which calibrates in its place: the panel and the CLI's --verdicts read it
              ...Lens.blindOf(vd) ? { blind: Lens.blindOf(vd), blindAt: vd.blind.at } : {},
              ...hidden.has(f) ? { hidden: true } : {}
            });
        }
      }
    );
    download("verdicts.json", JSON.stringify(rows, null, 1));
  }
  async function importVerdicts(text) {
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
    let merged = 0, ext = 0, dup = 0;
    const extKey = (x) => [x.check, x.source || "external", x.session || "", String(x.message)].join("|");
    const known = new Set(state.external.map(extKey));
    const read = {}, ops = {}, all = metas();
    for (const r of rows) {
      if (!r || !r.check || !r.message) continue;
      const m = all.find((x) => x.name === r.session || r.task && x.task === r.task);
      if (m && !read[m.id]) read[m.id] = state.loaded[m.id] ? { session: state.loaded[m.id], rev: state.revs[m.id], meta: m } : await sessionStore.get(m.id);
      const s = m && read[m.id] ? read[m.id].session : null;
      const exact = (x) => x.check === r.check && String(x.message) === String(r.message);
      const same = (x) => x.check === r.check && String(x.message).slice(0, 40) === String(r.message).slice(0, 40);
      const pool = s ? [...s.findings, ...s.calibHidden || []] : [];
      const f = pool.find(exact) || pool.find(same);
      const raw = r.verdict && (r.verdict.v || r.verdict);
      const by = r.by || r.verdict && r.verdict.by;
      const v = raw === "ok" || raw === "fp" ? raw : null;
      if (s && f && v) {
        const k = fkey(f);
        if (!s.verdicts[k]) {
          s.verdicts[k] = {
            v,
            note: r.note || r.verdict && r.verdict.note || "",
            at: r.at || (/* @__PURE__ */ new Date()).toISOString(),
            imported: true,
            ...r.notWorker === true ? { notWorker: true } : {},
            // right, not the work (0.8.12): Lens.notWorker reads it on "ok" only
            ...Lens.takenOver(by) ? { by } : {},
            ...r.blind === "ok" || r.blind === "fp" ? { blind: { v: r.blind, at: r.blindAt || r.at || "" } } : {}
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
          ...Lens.takenOver(by) ? { by } : {},
          ...r.blind === "ok" || r.blind === "fp" ? { blind: r.blind } : {}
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
        { from: state.loaded[id] ? null : read[id] }
      );
    state.analysisEpoch = (state.analysisEpoch || 0) + 1;
    await save();
    onGenChanged();
    renderCalib();
    $("#import-status").textContent = T("imp_done", { m: merged, e: ext }) + (dup ? T("imp_dup", { n: dup }) : "");
    devLog("import-verdicts", { rows: rows.length, merged, external: ext, duplicates: dup, sessions: Object.keys(ops).length });
  }
  function download(name, text) {
    window.__slSaveFile(name, text);
  }

  // src/webview/prompts.js
  function initPrompts() {
    $("#prompts-reset").addEventListener("click", async () => {
      state.settings.prompts = {};
      pushPrompts();
      await save();
      renderPrompts();
    });
  }
  function promptDefaults() {
    return Object.assign({}, LensSeg.DEFAULTS, LensAI.DEFAULTS);
  }
  function pushPrompts() {
    const p = state.settings.prompts || {};
    LensAI.setPrompts(p);
    LensSeg.setPrompts(p);
  }
  function renderPrompts() {
    const def = promptDefaults(), own = state.settings.prompts || {};
    const label = {
      segment: T("p_segment"),
      segment_local: T("p_segment") + " — local model",
      review: T("p_review"),
      review_local: T("p_review_local"),
      verify: T("p_verify"),
      compress: T("p_compress"),
      generate_skill: T("p_gen_skill"),
      update_skill: T("p_update_skill"),
      suggest: T("p_suggest")
    };
    const sub = {
      segment: T("p_segment_sub"),
      segment_local: T("p_segment_sub"),
      review: T("p_review_sub"),
      review_local: T("p_review_local_sub"),
      verify: T("p_verify_sub"),
      compress: T("p_compress_sub", { f: rulesTargetLabel() }),
      generate_skill: T("p_gen_skill_sub"),
      update_skill: T("p_update_skill_sub"),
      suggest: T("p_suggest_sub")
    };
    const openMap = state.settings.promptsOpen || {};
    $("#prompts-list").innerHTML = Object.keys(def).map(
      (k) => `<details class="sec-d" data-key="${esc(k)}" ${openMap[k] === true ? "open" : ""}>
      <summary class="h2">${esc(label[k] || k)}</summary>
      <p class="muted">${esc(sub[k] || "")}</p>
      <textarea class="p-box" data-key="${esc(k)}" rows="8">${esc(own[k] !== void 0 ? own[k] : def[k])}</textarea>
    </details>`
    ).join("");
    $("#prompts-list").querySelectorAll(".p-box").forEach(
      (t) => t.addEventListener("change", async () => {
        const k = t.dataset.key, def2 = promptDefaults();
        state.settings.prompts = state.settings.prompts || {};
        if (t.value.trim() === String(def2[k]).trim()) delete state.settings.prompts[k];
        else state.settings.prompts[k] = t.value;
        pushPrompts();
        await save();
        $("#prompts-status").textContent = T("prompts_saved");
        setTimeout(() => {
          $("#prompts-status").textContent = "";
        }, 1500);
      })
    );
    $("#prompts-list").querySelectorAll("details.sec-d").forEach((d) => {
      d.addEventListener("toggle", async () => {
        state.settings.promptsOpen = Object.assign({}, state.settings.promptsOpen, { [d.dataset.key]: d.open });
        await save();
      });
    });
  }

  // src/webview/settings.js
  var ROUTE_TASKS;
  var SETTINGS_DEFAULTS;
  var cliSuffix = (p) => p.cliKind === "claude" ? "" : "_" + p.cliKind;
  function initSettings() {
    $("#s-add-provider").addEventListener("change", (e) => renderAddForm(e.target.value));
    $("#s-add-key-del").addEventListener("click", async () => {
      const prov = $("#s-add-provider").value, p = LensAI.PROVIDERS[prov], st2 = $("#s-add-status");
      if (!await confirmDialog(T("key_delete_confirm", { p: p.label }))) return;
      const r = await window.__slSecretDelete(prov);
      if (!r || r.error) {
        st2.className = "err";
        st2.textContent = T("key_save_failed", { msg: r && r.error || "?" });
        return;
      }
      LensAI.setKeyStatus(r);
      renderAddForm(prov);
      st2.className = "muted";
      st2.textContent = T("key_deleted");
      setTimeout(() => {
        st2.textContent = "";
      }, 1500);
    });
    $("#s-add-cli-settings").addEventListener("click", () => {
      window.__slOpenSettings();
    });
    $("#s-add-cli-check").addEventListener("click", async () => {
      const prov = $("#s-add-provider").value, p = LensAI.PROVIDERS[prov], suf = cliSuffix(p);
      const check = { claude: window.__slClaudeCheck, codex: window.__slCodexCheck, cursor: window.__slCursorCheck }[p.cliKind];
      const st = $("#s-add-cli-status");
      st.className = "muted";
      st.textContent = T("cli_checking");
      const r = await check({});
      if (!r || !r.installed) {
        st.className = "err";
        st.textContent = T("cli_err_notfound" + suf, { cmd: r && r.cmd || { claude: "claude", codex: "codex", cursor: "cursor-agent" }[p.cliKind] });
        return;
      }
      if (!r.loggedIn) {
        st.className = "err";
        st.textContent = T("cli_check_nologin" + suf, { v: r.version });
        return;
      }
      const who = [r.account, r.plan].filter(Boolean).join(", ");
      st.className = r.apiKeyEnv ? "err" : "muted";
      st.textContent = T("cli_check_ok" + suf, { v: r.version, who: who ? " (" + who + ")" : "" }) + (r.cmd ? " · " + r.cmd : "") + (r.apiKeyEnv ? " " + T("cli_check_apikey" + suf) : "");
    });
    $("#s-add-model-btn").addEventListener("click", async () => {
      const prov = $("#s-add-provider").value, p = LensAI.PROVIDERS[prov];
      const key = $("#s-add-key").value.trim(), model = $("#s-add-model").value.trim() || p.defaultModel;
      const label = $("#s-add-label").value.trim();
      const needsKey = !p.local && !p.noKey, hasKey = key || LensAI.hasKey(state.settings, prov);
      const st2 = $("#s-add-status");
      if (needsKey && !hasKey) {
        st2.className = "err";
        st2.textContent = T("s_models_key_missing_err", { p: p.label });
        return;
      }
      state.settings.baseUrls = state.settings.baseUrls || {};
      if (key && needsKey) {
        const r = await window.__slSecretSet(prov, key);
        if (!r || r.error) {
          st2.className = "err";
          st2.textContent = T("key_save_failed", { msg: r && r.error || "?" });
          return;
        }
        LensAI.setKeyStatus(r);
      }
      if (p.local || p.editableBase) {
        const r = await window.__slBaseUrlSet(prov, $("#s-add-baseurl").value.trim());
        if (!r || r.error) {
          st2.className = "err";
          st2.textContent = T("s_baseurl_failed", { msg: r && r.error || "?" });
          return;
        }
        if (!r.ok) {
          st2.className = "err";
          st2.textContent = T("s_baseurl_cancelled");
          return;
        }
        state.settings.baseUrls[prov] = r.url;
      }
      const id = "m_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      state.settings.modelPool = state.settings.modelPool || [];
      state.settings.modelPool.push({ id, provider: prov, model, label });
      if (!state.settings.defaultModelId) setDefaultModel(id);
      await save();
      st2.className = "muted";
      st2.textContent = T("saved");
      setTimeout(() => {
        st2.textContent = "";
      }, 1500);
      renderAddForm(prov);
      renderModelPool();
      renderRoutes();
    });
    ROUTE_TASKS = [
      ["segment", "p_segment", "p_segment_sub"],
      ["review", "p_review", "p_review_sub"],
      ["verify", "p_verify", "p_verify_sub"],
      ["compress", "p_compress", "p_compress_sub"],
      ["skill", "p_gen_skill", "p_gen_skill_sub"],
      ["suggest", "p_suggest", "p_suggest_sub"]
    ];
    $("#s-addmodel-d").addEventListener("toggle", async () => {
      state.settings.addModelOpen = $("#s-addmodel-d").open;
      await save();
    });
    $("#s-routes-d").addEventListener("toggle", async () => {
      state.settings.routesOpen = $("#s-routes-d").open;
      await save();
    });
    $("#s-stats-d").addEventListener("toggle", async () => {
      if (state.settings.statsOpen === $("#s-stats-d").open) return;
      state.settings.statsOpen = $("#s-stats-d").open;
      renderStats();
      await save();
    });
    $("#s-stats-period").addEventListener("change", async () => {
      state.settings.statsPeriod = $("#s-stats-period").value;
      renderStats();
      await save();
    });
    $("#s-hide-demo").addEventListener("change", async () => {
      state.settings.hideDemo = $("#s-hide-demo").checked;
      await save();
      renderList();
    });
    $("#s-debug-model").addEventListener("change", async () => {
      state.settings.debugModel = $("#s-debug-model").checked;
      await save();
      if (state.current && curS()) renderRaw(curS());
      renderCalLog();
    });
    $("#s-save").addEventListener("click", async () => {
      state.settings.routes = collectRoutes();
      state.settings.maxCode = +$("#s-maxcode").value || 4e4;
      state.settings.minGapMs = Math.max(0, +$("#s-gap").value || 0);
      state.settings.verify = $("#s-verify").checked;
      const lintChanged = state.settings.lint !== $("#s-lint").checked;
      state.settings.lint = $("#s-lint").checked;
      await save();
      if (lintChanged) onGenChanged();
      renderSettings();
      $("#s-status").textContent = T("saved");
      setTimeout(() => $("#s-status").textContent = "", 1500);
    });
    SETTINGS_DEFAULTS = {
      provider: "",
      apiKey: "",
      model: "",
      baseUrl: "",
      minGapMs: 6500,
      maxCode: 4e4,
      verify: true,
      lint: true,
      debugModel: false,
      hideDemo: false
    };
    $("#s-reset-settings").addEventListener("click", async () => {
      if (!await confirmDialog(T("s_reset_settings_confirm"))) return;
      const st = state.settings, lintChanged = st.lint !== SETTINGS_DEFAULTS.lint;
      Object.assign(st, SETTINGS_DEFAULTS, { keys: {}, models: {}, baseUrls: {}, cliPaths: {}, routes: {}, modelPool: [], defaultModelId: null });
      delete st.cliPath;
      delete st.theme;
      {
        delete st.apiKey;
        delete st.keys;
        const ks = LensAI.getKeyStatus() || {};
        for (const prov of Object.keys(ks))
          if (ks[prov]) {
            const r = await window.__slSecretDelete(prov);
            if (r && !r.error) LensAI.setKeyStatus(r);
          }
        for (const prov of Object.keys(LensAI.PROVIDERS))
          if (LensAI.PROVIDERS[prov].local || LensAI.PROVIDERS[prov].editableBase) await window.__slBaseUrlSet(prov, "");
      }
      applyTheme(hostTheme());
      await save();
      renderSettings();
      if (state.current) renderReview();
      renderList();
      if (lintChanged) onGenChanged();
      $("#s-reset-settings-status").textContent = T("s_reset_settings_done");
      setTimeout(() => $("#s-reset-settings-status").textContent = "", 2500);
    });
    $("#s-reset-all").addEventListener("click", async () => {
      const at = await window.__slSessionScope();
      if (at && at.elsewhere > 0) {
        const n = { p: at.project, n: at.here, m: at.elsewhere, list: (at.folders || []).join(", ") };
        if (!await confirmDialog(T(at.scope === "group" ? "s_reset_group_confirm" : "s_reset_here_confirm", n))) return;
        await sessionStore.clear();
        Object.assign(state, { loaded: {}, revs: {}, gens: {}, current: null });
        await loadIndex();
        $("#s-reset-status").textContent = T("s_reset_here_done", { p: at.project });
        setTimeout(() => $("#s-reset-status").textContent = "", 2e3);
        renderList();
        return;
      }
      if (!await confirmDialog(T("s_reset_all_confirm"))) return;
      await sessionStore.clear();
      state.index = {};
      state.loaded = {};
      state.revs = {};
      state.gens = {};
      state.rulesApplied = {};
      state.rulesDismissed = {};
      state.external = [];
      state.calibLog = [];
      state.compressResults = [];
      state.skillResults = [];
      state.current = null;
      await save();
      $("#s-reset-status").textContent = T("s_reset_all_done");
      setTimeout(() => $("#s-reset-status").textContent = "", 2e3);
      renderList();
    });
  }
  function migrateModelPool() {
    const st = state.settings;
    if (Array.isArray(st.modelPool)) return;
    st.modelPool = [];
    st.defaultModelId = null;
    const seen = /* @__PURE__ */ new Set();
    const tryAdd = (prov, model) => {
      const p = LensAI.PROVIDERS[prov];
      if (!prov || !p) return null;
      const hasCred = p.local || p.noKey || LensAI.hasKey(st, prov);
      if (!hasCred) return null;
      model = model || (st.models || {})[prov] || p.defaultModel;
      const dupKey = prov + "|" + model;
      if (seen.has(dupKey)) return null;
      seen.add(dupKey);
      const id = "m_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      st.modelPool.push({ id, provider: prov, model });
      return id;
    };
    if (st.provider) {
      const id = tryAdd(st.provider, st.model);
      if (id) st.defaultModelId = id;
    }
    for (const r of Object.values(st.routes || {})) if (r && r.provider) tryAdd(r.provider, r.model);
    if (!st.defaultModelId && st.modelPool[0]) st.defaultModelId = st.modelPool[0].id;
  }
  function modelLabel(m) {
    const p = LensAI.PROVIDERS[m.provider] || {};
    return m.label && m.label.trim() || `${p.label || m.provider} — ${m.model}`;
  }
  function findPoolEntry(prov, model) {
    return (state.settings.modelPool || []).find((m) => m.provider === prov && m.model === model);
  }
  function setDefaultModel(id) {
    const st = state.settings, m = (st.modelPool || []).find((x) => x.id === id);
    if (!m) return;
    const p = LensAI.PROVIDERS[m.provider] || {};
    st.defaultModelId = id;
    st.provider = m.provider;
    st.model = m.model;
    st.baseUrl = (st.baseUrls || {})[m.provider] || p.defaultBaseUrl || "";
  }
  function removeModel(id) {
    const st = state.settings;
    st.modelPool = (st.modelPool || []).filter((m) => m.id !== id);
    if (st.defaultModelId === id) {
      const next = st.modelPool[0];
      if (next) setDefaultModel(next.id);
      else {
        st.defaultModelId = null;
        st.provider = "";
        st.model = "";
        st.baseUrl = "";
      }
    }
  }
  function defaultModelLabel() {
    const m = (state.settings.modelPool || []).find((x) => x.id === state.settings.defaultModelId);
    return m ? modelLabel(m) : T("s_models_none");
  }
  function renderModelPool() {
    const pool = state.settings.modelPool || [], el = $("#s-model-list");
    if (!pool.length) {
      el.innerHTML = `<div class="muted">${esc(T("s_models_empty"))}</div>`;
      return;
    }
    el.innerHTML = pool.map(
      (m) => `<div class="row" data-id="${esc(m.id)}" style="justify-content:space-between;align-items:center;border:1px solid var(--rail);border-radius:6px;padding:6px 8px;margin-top:6px">
      <div><b>${esc(modelLabel(m))}</b>${m.id === state.settings.defaultModelId ? ` <span class="muted">· ${esc(T("s_models_default"))}</span>` : ""}</div>
      <div class="row" style="gap:6px;margin:0">
        ${m.id === state.settings.defaultModelId ? "" : `<button class="btn tiny ghost m-default" data-id="${esc(m.id)}">${esc(T("s_models_set_default"))}</button>`}
        <button class="btn tiny danger m-remove" data-id="${esc(m.id)}">${esc(T("s_models_remove"))}</button>
      </div></div>`
    ).join("");
    el.querySelectorAll(".m-default").forEach(
      (b) => b.addEventListener("click", async () => {
        setDefaultModel(b.dataset.id);
        await save();
        renderModelPool();
        renderRoutes();
      })
    );
    el.querySelectorAll(".m-remove").forEach(
      (b) => b.addEventListener("click", async () => {
        if (!await confirmDialog(T("s_models_remove_confirm"))) return;
        removeModel(b.dataset.id);
        await save();
        renderModelPool();
        renderRoutes();
      })
    );
  }
  function renderAddForm(prov) {
    const p = LensAI.PROVIDERS[prov];
    const saved = LensAI.hasKey(state.settings, prov), needsKeyHere = !p.local && !p.noKey;
    $("#s-add-key-label").textContent = T("key_label", { p: p.label }) + (needsKeyHere ? " · " + T(saved ? "key_saved" : "key_not_set") : "");
    $("#s-add-key").placeholder = saved ? T("key_keep_ph") : p.keyHint;
    $("#s-add-key").value = "";
    $("#s-add-key-del").style.display = saved && needsKeyHere ? "inline-block" : "none";
    $("#s-add-model").value = "";
    $("#s-add-model").placeholder = p.defaultModel;
    $("#s-add-model-hint").textContent = T("model_default", { m: p.defaultModel }) + (prov === "local" ? T("local_model_hint") : "");
    $("#s-add-label").value = "";
    const baseRow = $("#s-add-base-row"), keyRow = $("#s-add-key").closest("label");
    baseRow.style.display = p.local || p.editableBase ? "block" : "none";
    $("#s-add-baseurl-hint").textContent = T(p.editableBase ? "s_baseurl_hint_qwen" : "s_baseurl_hint");
    $("#s-add-baseurl").placeholder = p.defaultBaseUrl || "";
    $("#s-add-baseurl").value = "";
    keyRow.style.display = p.local || p.noKey ? "none" : "block";
    $("#s-add-cli-row").style.display = p.cli ? "block" : "none";
    if (p.cli) {
      const suf = cliSuffix(p);
      $("#s-add-model-hint").textContent = T("model_hint_cli" + suf);
      $("#s-add-cli-note").textContent = T("cli_note" + suf);
      $("#s-add-cli-path-label").textContent = T("s_cli_path" + suf);
      $("#s-add-cli-settings").textContent = T("s_cli_open_settings");
      $("#s-add-cli-hint").textContent = T("s_cli_hint" + suf);
      $("#s-add-cli-check").textContent = T("cli_check_btn" + suf);
      $("#s-add-cli-status").textContent = "";
    }
  }
  function renderRoutes() {
    const st = state.settings, routes = st.routes || {}, pool = st.modelPool || [];
    const opt = (v, label, sel) => `<option value="${esc(v)}" ${sel ? "selected" : ""}>${esc(label)}</option>`;
    $("#s-routes").innerHTML = ROUTE_TASKS.map(([task, lk, sk]) => {
      const r = routes[task] || {}, match = r.provider ? findPoolEntry(r.provider, r.model) : null;
      return `<div class="route-row" data-task="${esc(task)}" style="margin-top:8px">
        <b>${esc(T(lk))}</b> <span class="muted">${esc(T(sk))}</span>
        <select class="route-model" style="width:100%">
          ${opt("", T("route_default", { m: defaultModelLabel() }), !match)}
          ${pool.map((m) => opt(m.id, modelLabel(m), !!match && match.id === m.id)).join("")}
        </select></div>`;
    }).join("");
  }
  function collectRoutes() {
    const out = {};
    $("#s-routes").querySelectorAll(".route-row").forEach((row) => {
      const v = row.querySelector(".route-model").value, task = row.dataset.task;
      if (!v) return;
      const m = (state.settings.modelPool || []).find((x) => x.id === v);
      if (m) out[task] = { provider: m.provider, model: m.model };
    });
    return out;
  }
  function renderSettings() {
    renderAddForm($("#s-add-provider").value || "anthropic");
    renderModelPool();
    renderRoutes();
    $("#s-maxcode").value = state.settings.maxCode || 4e4;
    $("#s-gap").value = Number.isFinite(state.settings.minGapMs) ? state.settings.minGapMs : 6500;
    $("#s-verify").checked = state.settings.verify !== false;
    $("#s-lint").checked = state.settings.lint !== false;
    $("#s-hide-demo").checked = state.settings.hideDemo === true;
    $("#s-debug-model").checked = state.settings.debugModel === true;
    $("#s-addmodel-d").open = state.settings.addModelOpen === true;
    $("#s-routes-d").open = state.settings.routesOpen === true;
    $("#s-stats-d").open = state.settings.statsOpen === true;
    renderStats();
  }
  var STAT_PERIODS = ["today", "7", "30", "all"];
  function statsPeriod() {
    return STAT_PERIODS.includes(state.settings.statsPeriod) ? state.settings.statsPeriod : "30";
  }
  function periodStart(period, now = Date.now()) {
    if (period === "all") return 0;
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    if (period !== "today") d.setDate(d.getDate() - (Number(period) - 1));
    return d.getTime();
  }
  var TASK_LABEL = {
    review: "st_task_review",
    verify: "st_task_verify",
    segment: "st_task_segment",
    compress: "st_task_compress",
    skill: "st_task_skill",
    "skill-update": "st_task_skill_update",
    suggest: "st_task_suggest"
  };
  var num = (n) => `<td class="n" title="${esc(T("st_full", { n: (n || 0).toLocaleString("en-US") }))}">${compact(n)}</td>`;
  var tokenCells = (r) => num(r.input) + num(r.cached) + num(r.output);
  var prices = () => state.settings && state.settings.tokenPrices || {};
  var hasPrices = () => Object.keys(prices()).length > 0;
  function costOf(rows) {
    let cost = 0, priced = true, counted = false;
    const labels = [], missing = [];
    for (const r of rows) {
      const c = Lens.usageCost({ byModel: { [r.model || ""]: r } }, prices());
      if (!c) continue;
      counted = true;
      for (const l of c.labels) if (!labels.includes(l)) labels.push(l);
      if (c.cost === null) {
        priced = false;
        if (!missing.includes(r.model || "")) missing.push(r.model || "");
      } else cost += c.cost;
    }
    return { cost: priced ? cost : null, labels, missing, counted };
  }
  function costCell(rows) {
    if (!hasPrices()) return "";
    const c = costOf(rows);
    if (!c.counted) return `<td class="n"></td>`;
    if (c.cost === null) return `<td class="n" title="${esc(T("st_cost_missing", { m: c.missing.map((m) => m || T("st_no_model")).join(", ") }))}">—</td>`;
    return `<td class="n">${money(c.cost)}</td>`;
  }
  function costNote(rows) {
    if (!hasPrices()) return `<p class="muted">${esc(T("st_cost_hint"))}</p>`;
    const l = costOf(rows).labels;
    return `<p class="muted">${esc(T("st_cost_note", { l: l.length ? " (" + l.join(", ") + ")" : "" }))}</p>`;
  }
  var costHead = () => hasPrices() ? ["st_cost"] : [];
  function statsTable(head, numbers, rows, total) {
    const th = head.map((h, i) => `<th${i >= numbers ? ' class="n"' : ""}>${esc(T(h))}</th>`).join("");
    return `<div class="stats-wrap"><table class="stats"><tr>${th}</tr>${rows.join("")}${total}</table></div>`;
  }
  function ownStatsHtml(res) {
    const rows = res && Array.isArray(res.rows) && res.rows || [];
    if (!rows.length) return `<p class="muted">${T("st_own_none")}</p>`;
    const sum = { requests: 0, counted: 0, errors: 0, input: 0, cached: 0, output: 0 };
    for (const r of rows) for (const k of Object.keys(sum)) sum[k] += r[k] || 0;
    const model = (r) => esc(((LensAI.PROVIDERS[r.provider] || {}).label || r.provider) + (r.model ? " · " + r.model : ""));
    const line = (r) => `<tr><td>${esc(T(TASK_LABEL[r.task] || "st_task_other"))}</td><td>${model(r)}</td><td class="n">${r.requests}</td>${tokenCells(r)}<td class="n">${r.errors || ""}</td>${costCell([r])}</tr>`;
    const total = `<tr class="total"><td>${T("st_total")}</td><td></td><td class="n">${sum.requests}</td>${tokenCells(sum)}<td class="n">${sum.errors || ""}</td>${costCell(rows)}</tr>`;
    const notes = [
      res.first ? T("st_own_since", { d: String(res.first).slice(0, 10) }) : "",
      sum.requests - sum.counted - sum.errors > 0 ? T("st_own_uncounted", { n: sum.requests - sum.counted - sum.errors }) : ""
    ].filter(Boolean);
    return statsTable(["st_task", "st_model", "st_requests", "st_input", "st_cached", "st_output", "st_errors", ...costHead()], 2, rows.map(line), total) + (notes.length ? `<p class="muted">${esc(notes.join(" "))}</p>` : "") + costNote(rows);
  }
  function sessionStats(list, since) {
    const by = /* @__PURE__ */ new Map();
    const total = { sessions: 0, input: 0, cached: 0, output: 0 };
    let without = 0;
    for (const m of list) {
      if (isDemo(m)) continue;
      const t = Date.parse(m.started || m.created || "");
      if (since && !(t >= since)) continue;
      const u = m.usage;
      if (!u) {
        without++;
        continue;
      }
      total.sessions++;
      for (const k of ["input", "cached", "output"]) total[k] += u[k] || 0;
      const models = Object.entries(u.byModel || {});
      for (const [model, b] of models.length ? models : [["", u]]) {
        const r = by.get(model) || { model, sessions: 0, input: 0, cached: 0, cacheWrite: 0, output: 0 };
        r.sessions++;
        for (const k of ["input", "cached", "cacheWrite", "output"]) r[k] += b[k] || 0;
        by.set(model, r);
      }
    }
    return { rows: [...by.values()].sort((a, b) => b.input + b.output - (a.input + a.output)), total, without };
  }
  function sessionStatsHtml(st) {
    const notes = st.without ? `<p class="muted">${T("st_sessions_without", { n: st.without })}</p>` : "";
    if (!st.rows.length) return `<p class="muted">${T("st_sessions_none")}</p>` + notes;
    const line = (r) => `<tr><td>${esc(r.model || T("st_no_model"))}</td><td class="n">${r.sessions}</td>${tokenCells(r)}${costCell([r])}</tr>`;
    const total = `<tr class="total"><td>${T("st_total")}</td><td class="n">${st.total.sessions}</td>${tokenCells(st.total)}${costCell(st.rows)}</tr>`;
    return statsTable(["st_model", "st_sessions", "st_input", "st_cached", "st_output", ...costHead()], 1, st.rows.map(line), total) + notes + costNote(st.rows);
  }
  var statsTicket = 0;
  async function renderStats() {
    if (!$("#s-stats-d").open) return;
    const period = statsPeriod();
    $("#s-stats-period").value = period;
    const since = periodStart(period);
    scopeNote($("#s-stats-sessions"), "scope_stats");
    $("#s-stats-sessions").innerHTML = sessionStatsHtml(sessionStats(shownMetas(), since));
    const ticket = ++statsTicket;
    $("#s-stats-own").innerHTML = `<p class="muted">${T("st_loading")}</p>`;
    const res = window.__slUsageSummary ? await window.__slUsageSummary(since) : null;
    if (ticket !== statsTicket) return;
    $("#s-stats-own").innerHTML = res && res.error ? `<p class="muted">${esc(res.error)}</p>` : ownStatsHtml(res);
  }

  // src/webview/sessions.js
  var pendingImport;
  var drop;
  var piDeps;
  function initSessions() {
    pendingImport = null;
    document.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => show(
      /** @type {HTMLElement} */
      b.dataset.view
    )));
    drop = $("#drop");
    ["dragenter", "dragover"].forEach(
      (e) => drop.addEventListener(e, (ev) => {
        ev.preventDefault();
        drop.classList.add("over");
      })
    );
    ["dragleave", "drop"].forEach(
      (e) => drop.addEventListener(e, (ev) => {
        ev.preventDefault();
        drop.classList.remove("over");
      })
    );
    drop.addEventListener("drop", (ev) => {
      const f = ev.dataTransfer.files[0];
      if (f) readFile(f, askName);
    });
    $("#file").closest("label").addEventListener("click", async (e) => {
      e.preventDefault();
      await pickAndImport();
    });
    $("#name-go").addEventListener("click", confirmName);
    $("#name-input").addEventListener("keydown", (e) => {
      if (e.key === "Enter") confirmName();
      if (e.key === "Escape") {
        pendingImport = null;
        $("#name-row").hidden = true;
      }
    });
    $("#paste-toggle").addEventListener("click", () => {
      const h = $("#paste").hidden;
      $("#paste").hidden = !h;
      $("#paste-row").hidden = !h;
    });
    $("#paste-go").addEventListener("click", () => {
      const t = $("#paste").value;
      if (t.trim()) {
        importText(t, $("#paste-name").value || "pasted session");
        $("#paste").value = "";
        $("#paste-name").value = "";
        $("#paste").hidden = true;
        $("#paste-row").hidden = true;
      }
    });
    $("#demo-go").title = T("demo_try_title");
    $("#demo-go").addEventListener("click", () => openDemo());
    $("#source").title = T("pick_source_title");
    $("#source").addEventListener("change", async (e) => {
      state.settings.transcriptSource = e.target.value;
      await save();
    });
    $("#profile").addEventListener("change", async (e) => {
      state.settings.profile = e.target.value;
      renderProfileInfo();
      await save();
    });
    piDeps = (p) => ({
      checks: LensChecks,
      lint: LensLint,
      spec: LensSpec,
      overrides: state.ruleOverrides,
      settings: state.settings,
      verdicts: profileVerdicts(p)
    });
  }
  function show(v) {
    if (window.SL_OPEN_SESSION) v = "review";
    document.querySelectorAll(".tab").forEach((b) => b.classList.toggle(
      "active",
      /** @type {HTMLElement} */
      b.dataset.view === v
    ));
    document.querySelectorAll(".view").forEach((x) => x.classList.toggle("active", x.id === "view-" + v));
    if (v !== "sessions") {
      pendingImport = null;
      $("#name-row").hidden = true;
      $("#name-hint").textContent = "";
    }
    if (v === "rules") renderRules();
    if (v === "prompts") renderPrompts();
    if (v === "sessions") renderList();
    if (v === "review") renderReview();
    if (v === "calib") renderCalib();
    if (v === "settings") renderSettings();
    if (!window.SL_OPEN_SESSION) window.__slSetActiveTab(v);
    if (!window.SL_OPEN_SESSION) devLog("view", { tab: v });
  }
  var SOURCES = ["claude", "codex", "cursor", "other"];
  function transcriptSource() {
    const s = state.settings.transcriptSource;
    return SOURCES.includes(s) ? s : "inCursor" in document.body.dataset ? "cursor" : "claude";
  }
  async function pickAndImport() {
    const r = await pickTranscript(transcriptSource());
    if (r)
      askName(r.text, r.name.replace(/\.(jsonl|txt|md|log|json)$/i, ""), {
        cursorOutputs: r.cursorOutputs,
        cursorEdits: r.cursorEdits,
        cursorProject: r.cursorProject,
        cursorId: r.cursorId,
        cursorUsage: r.cursorUsage,
        file: r.file,
        fileSig: r.fileSig
      });
  }
  async function pickTranscript(source) {
    const r = await window.__slPickTranscript({ source: source === "other" ? void 0 : source });
    if (r && r.error) {
      await alertDialog(T("pick_failed", { e: r.error }));
      return null;
    }
    return r && typeof r.text === "string" ? r : null;
  }
  function askName(text, fallback, from) {
    const guess = Lens.guessTask(text.slice(0, 2e5));
    const uuidish = /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(fallback) || /^[0-9a-f]{12,}$/i.test(fallback);
    pendingImport = { text, fallback, from };
    $("#name-input").value = guess || (uuidish ? "" : fallback);
    $("#name-hint").textContent = T("name_from_file", { f: fallback.slice(0, 40) });
    $("#name-row").hidden = false;
    $("#name-input").focus();
    $("#name-input").select();
  }
  function confirmName() {
    if (!pendingImport) return;
    const { text, fallback, from } = pendingImport;
    pendingImport = null;
    $("#name-row").hidden = true;
    importText(text, $("#name-input").value.trim() || fallback, from);
  }
  function readFile(f, cb) {
    const r = new FileReader();
    r.onload = () => cb(r.result, f.name.replace(/\.(jsonl|txt|md|log|json)$/i, ""));
    r.readAsText(f);
  }
  function keptEdits(edits) {
    if (!Array.isArray(edits) || !edits.length) return void 0;
    const size = edits.reduce((n, e) => n + String(e.before || "").length + String(e.after || "").length, 0);
    return size < 4e5 ? edits.map((e) => ({ path: e.path, before: e.before, after: e.after })) : void 0;
  }
  function keptOutputs(outputs) {
    if (!Array.isArray(outputs) || !outputs.length) return void 0;
    return outputs.map((o) => ({ command: o.command, output: String(o.output || "").slice(-2e4), exitCode: o.exitCode }));
  }
  async function profileAtImport(convs, text, from, current) {
    const events = convs.flatMap((c) => c.events);
    const dir = Lens.transcriptOrigin(text, from).project;
    let manifests = [];
    if (dir && typeof window.__slProjectManifests === "function") {
      const r = await window.__slProjectManifests(dir);
      if (r && Array.isArray(r.files)) manifests = r.files;
    }
    const hint = Lens.profileHint(events, current, manifests);
    if (!hint) return current;
    const why = hint.reasons.map((r) => T(r.kind === "run" ? "guess_run" : r.kind === "file" ? "guess_file" : "guess_manifest", { x: r.text, d: r.dep })).join("; ");
    const choice = await chooseDialog(T("guess_msg", { p: hint.profile, cur: current, why }), [
      { label: T("guess_use", { p: hint.profile }), value: hint.profile, primary: true },
      { label: T("guess_keep", { p: current }), value: current }
    ]);
    devLog("import-hint", { hint: hint.profile, current, reasons: hint.reasons.map((r) => r.kind), choice });
    return choice;
  }
  async function importText(text, name, from = {}) {
    let cfg = Lens.profile(state.settings.profile);
    const parse = (c) => {
      const res = Lens.importAny(text, c, from);
      return Array.isArray(res) && res.length && res[0].events ? res : [{ name, events: res }];
    };
    let convs = parse(cfg);
    if (!convs.length || !convs[0].events.length) {
      await alertDialog(T("no_events"));
      return;
    }
    const picked = await profileAtImport(convs, text, from, cfg.profile);
    if (!picked) return;
    if (picked !== cfg.profile) {
      cfg = Lens.profile(picked);
      convs = parse(cfg);
    }
    if (convs.length === 1 && Lens.unreadToolCalls(text, convs[0].events) && !await confirmDialog(T("unread_tools"))) return;
    if (convs.length > 1) {
      const q = await promptDialog(T("many_convs", { n: convs.length })) || "";
      const sel = convs.filter((c) => c.name.toLowerCase().includes(q.toLowerCase()));
      if (sel.length) convs.splice(0, convs.length, ...sel);
    }
    let last = null;
    const made = [];
    await needEngine(cfg.profile);
    const origin = Lens.transcriptOrigin(text, from);
    for (const c of convs) {
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const s = {
        id,
        name: c.name,
        task: "",
        profile: cfg.profile,
        created: (/* @__PURE__ */ new Date()).toISOString(),
        events: c.events,
        findings: [],
        verdicts: {},
        spec: "",
        dropped: [],
        source_text: text.length < 4e5 ? text : "",
        // kept with the text, so Back to regex parsing and Import again parse it the same way
        source_outputs: text.length < 4e5 ? keptOutputs(from.cursorOutputs) : void 0,
        source_edits: text.length < 4e5 ? keptEdits(from.cursorEdits) : void 0,
        source_project: text.length < 4e5 ? from.cursorProject : void 0,
        // the chat's id: Import again asks the Cursor hook's log for it (0.1.130)
        source_cursor_id: from.cursorId || void 0,
        // the file's path on this machine: Import again reads it again, without a dialog (0.1.147)
        source_file: typeof from.file === "string" && from.file ? from.file : void 0,
        source_sig: typeof from.fileSig === "string" && from.fileSig ? from.fileSig : void 0,
        agent: origin.agent,
        project: origin.project,
        // the tokens of the whole session, from the whole text (0.1.130)
        usage: Lens.usageOf(text, from) || void 0,
        seg: null,
        importGen: Lens.IMPORT_GEN
      };
      LensSpec.takeSpec(s, cfg);
      analyze(s, "import");
      await putNew(s);
      last = id;
      made.push({ session: id, name: s.name, events: s.events.length, findings: s.findings.length });
    }
    devLog("import", {
      file: name,
      chars: text.length,
      profile: cfg.profile,
      agent: origin.agent,
      conversations: convs.length,
      kept: text.length < 4e5,
      cursor: { outputs: (from.cursorOutputs || []).length, edits: (from.cursorEdits || []).length, usage: !!from.cursorUsage },
      sessions: made
    });
    state.current = last;
    if (convs.length > 1) {
      show("sessions");
    } else {
      window.__slOpenSession(last);
      show("sessions");
    }
  }
  async function openDemo() {
    const D = LensDemo;
    if (!state.index[D.ID]) {
      const cfg = Lens.profile(D.PROFILE);
      await needEngine(cfg.profile);
      const s = {
        id: D.ID,
        name: D.NAME,
        nameSet: true,
        task: "",
        profile: cfg.profile,
        created: (/* @__PURE__ */ new Date()).toISOString(),
        events: Lens.importAny(D.TRANSCRIPT, cfg),
        findings: [],
        verdicts: {},
        spec: D.SPEC,
        dropped: [],
        source_text: D.TRANSCRIPT,
        ...Lens.transcriptOrigin(D.TRANSCRIPT),
        seg: null,
        importGen: Lens.IMPORT_GEN
      };
      analyze(s, "import");
      await putNew(s);
    }
    state.current = D.ID;
    window.__slOpenSession(D.ID);
    show("sessions");
  }
  function profileSummary(info) {
    const runners = info.runners.map((r) => r.trim());
    const spec = info.spec && info.spec.read.length ? T("pi_s_spec") : T("pi_s_nospec");
    return [
      T("profile_desc_" + info.profile),
      runners.slice(0, 4).join(", ") + (runners.length > 4 ? ", …" : ""),
      T("pi_s_checks", { n: info.count }),
      info.engine.kind === "none" ? T("pi_s_noengine") : T("pi_eng_" + info.engine.kind) + (info.engine.files ? " (" + T("pi_eng_files", { ext: info.engine.files.join(" ") }) + ")" : "") + (info.engine.state === "off" ? " (" + T("pi_off") + ")" : ""),
      spec,
      info.calibration.validated ? T("pi_validated") : T("pi_unvalidated_short")
    ].filter(Boolean).join(" · ");
  }
  function renderProfileInfo() {
    const el = $("#profile-info");
    if (!el) return;
    const p = $("#profile").value || state.settings.profile || Lens.PROFILES[0];
    const info = Lens.profileInfo(p, piDeps(p));
    const wasOpen = !!(el.querySelector("details") || {}).open;
    const li = (label, value) => `<li><span class="pi-k">${esc(label)}</span> ${value}</li>`;
    const code = (x) => `<code>${esc(x)}</code>`;
    const files = info.codeExt.length ? info.codeExt.map(code).join(" ") : esc(T("pi_any_file"));
    const eng = info.engine.kind === "none" ? esc(T("pi_eng_none")) : esc(T("pi_eng_" + info.engine.kind)) + (info.engine.files ? " " + esc("(" + T("pi_eng_files", { ext: info.engine.files.join(" ") }) + ")") : "") + " — " + esc(info.engine.state === "off" ? T("pi_off") : T("pi_on"));
    const sp = info.spec, spec = !sp ? "" : !sp.read.length ? esc(T("pi_spec_none")) : !sp.notRead.length && !sp.anyFile ? esc(T("pi_spec_all")) : sp.read.map(code).join(" ") + (sp.notRead.length && !sp.anyFile ? " · " + esc(T("pi_spec_not", { list: sp.notRead.join(" ") })) : "");
    const cal = info.calibration.validated ? esc(T(info.calibration.builtIn ? "pi_validated_builtin" : "pi_validated")) : esc(T("pi_unvalidated", { n: info.calibration.verdicts, min: info.calibration.min }));
    const groups = info.groups.map(
      (g) => `<div class="pi-g"><b>${esc(T("g_" + g.group))}</b> <span class="muted">(${esc(g.checks.length)})</span><div>${g.checks.map(
        (c) => `<code class="pi-c${c.off ? " off" : ""}" title="${esc(LensRules.ruleText(c.name, state.ruleOverrides))}">${esc(c.name)}</code>${c.off ? ` <span class="muted">${esc(T("pi_off_rules"))}</span>` : ""}${c.engineOnly ? ` <span class="muted">${esc(T("pi_engine_only"))}</span>` : ""}`
      ).join(" ")}</div></div>`
    ).join("");
    el.innerHTML = `<div class="pi-sum">${esc(profileSummary(info))}</div><details${wasOpen ? " open" : ""}><summary>${esc(T("pi_details"))}</summary><ul class="pi-l">${[
      li(T("pi_files"), files),
      li(T("pi_runners"), info.runners.map((r) => code(r.trim())).join(" ")),
      li(T("pi_engine"), eng),
      li(T("pi_spec"), spec),
      li(T("pi_asserts"), esc(T(info.asserts ? "pi_yes" : "pi_no"))),
      li(T("pi_calib"), cal)
    ].join("")}</ul><div class="muted">${esc(T("pi_gherkin"))}</div>${groups}</details>`;
  }
  function renderList() {
    const from = transcriptSource();
    $("#source").innerHTML = SOURCES.map((s) => `<option value="${s}" ${s === from ? "selected" : ""}>${esc(T("pick_source_" + s))}</option>`).join("");
    const sel = $("#profile");
    sel.innerHTML = Lens.PROFILES.map(
      (p) => `<option value="${esc(p)}" ${p === state.settings.profile ? "selected" : ""}>${esc(p)} — ${esc(T("profile_desc_" + p))}${!Lens.isValidated(p, profileVerdicts(p)) ? T("unverified_opt") : ""}</option>`
    ).join("");
    renderProfileInfo();
    $("#demo-go").hidden = state.settings.hideDemo === true;
    $("#session-list").innerHTML = "";
  }

  // src/webview/review.js
  function initReview() {
    $("#raw-copy").addEventListener("click", async () => {
      await navigator.clipboard.writeText($("#raw").value);
      $("#raw-copy").textContent = T("copied");
      setTimeout(() => $("#raw-copy").textContent = T("copy"), 1200);
    });
    $("#raw-dl").addEventListener("click", () => {
      const s = curS();
      download(`${(s.task || s.name).replace(/\W+/g, "-")}-model-dump.txt`, s.ai_raw || "");
    });
    $("#spec-file").addEventListener("change", (ev) => {
      const f = ev.target.files[0];
      if (f)
        readFile(f, (t) => {
          $("#spec").value = t;
        });
      ev.target.value = "";
    });
    $("#spec-offer").addEventListener("click", async (ev) => {
      const btn = (
        /** @type {HTMLElement} */
        ev.target.closest("[data-offer]")
      );
      if (!btn) return;
      const o = LensSpec.offers(curS().events)[Number(btn.getAttribute("data-offer"))];
      if (!o) return;
      await needEngine(curS().profile);
      await updateSession(state.current, (s) => {
        LensSpec.setSpec(s, o.text);
        analyze(s);
      });
      renderReview();
      $("#spec-d").open = true;
    });
    $("#spec-save").addEventListener("click", async () => {
      const spec = $("#spec").value;
      await needEngine(curS().profile);
      await updateSession(state.current, (s) => {
        LensSpec.setSpec(s, spec);
        analyze(s);
      });
      renderReview();
    });
    $("#seg-run").addEventListener("click", async () => {
      const sid = state.current, s = curS(), btn = $("#seg-run"), st = $("#seg-status");
      s.seg_error = null;
      s.seg_raw = null;
      {
        const miss = LensAI.missingKey(state.settings, "segment");
        if (miss) {
          st.textContent = T("err_no_key_for", { p: miss });
          st.className = "err";
          return;
        }
      }
      btn.disabled = true;
      st.textContent = T("seg_wait");
      const before = JSON.parse(JSON.stringify(s.events));
      try {
        const r = await LensSeg.segment(s, state.settings, LensAI.callModel, LensAI.parseArray);
        const seg = {
          at: (/* @__PURE__ */ new Date()).toISOString(),
          n: r.segments.length,
          coverage: r.coverage,
          chunks: r.chunks || null,
          spec_suggested: r.spec_suggested,
          raw: r.request + "\n\n" + T("resp") + "\n" + r.raw
        };
        const events = s.events;
        await needEngine(s.profile);
        await updateSession(sid, (x) => {
          x.events = events;
          x.seg = seg;
          x.seg_error = null;
          x.seg_raw = null;
          analyze(x);
        });
        renderReview();
        st.textContent = segStatus(curS());
      } catch (e) {
        const err = e.message, raw = e.raw || null;
        await updateSession(sid, (x) => {
          x.events = before;
          x.seg = null;
          x.seg_error = err;
          x.seg_raw = raw;
        });
        st.textContent = T("seg_fallback", { msg: e.message });
        renderReview();
        st.textContent = T("seg_fallback", { msg: e.message });
      }
      btn.disabled = false;
    });
    $("#seg-spec").addEventListener("click", async () => {
      const s = curS();
      if (!(s.seg && s.seg.spec_suggested)) return;
      await needEngine(s.profile);
      await updateSession(state.current, (x) => {
        if (x.seg && x.seg.spec_suggested) {
          LensSpec.setSpec(x, x.seg.spec_suggested);
          analyze(x);
        }
      });
      renderReview();
      $("#spec-d").open = true;
    });
    $("#seg-reset").addEventListener("click", async () => {
      const s = curS();
      if (!s.source_text) return;
      await needEngine(s.profile);
      await updateSession(state.current, (x) => {
        const cfg = Lens.profile(x.profile);
        const from = { cursorOutputs: x.source_outputs, cursorEdits: x.source_edits, cursorProject: x.source_project };
        x.events = Lens.pickConversation(x.events, Lens.importAny(x.source_text, cfg, from)) || x.events;
        x.seg = null;
        x.importGen = Lens.IMPORT_GEN;
        analyze(x);
      });
      renderReview();
      $("#seg-status").textContent = T("seg_none");
    });
    $("#reimport-go").addEventListener("click", () => reimport());
    $("#ai-run").addEventListener("click", async () => {
      const sid = state.current;
      const s = curS();
      const spec = $("#spec").value;
      LensSpec.setSpec(s, spec);
      const btn = $("#ai-run"), st = $("#ai-status");
      btn.disabled = true;
      st.textContent = state.settings.verify ? T("ai_wait_verify") : T("ai_wait");
      try {
        const r = await LensAI.review(s, state.settings);
        await needEngine(s.profile);
        await updateSession(sid, (cur) => {
          LensSpec.setSpec(cur, spec);
          cur.findings = cur.findings.filter((f) => f.source !== "ai");
          analyze(cur);
          cur.findings = Lens.sortFindings([...cur.findings, ...r.findings]);
          cur.dropped = r.dropped || [];
          cur.ai_at = (/* @__PURE__ */ new Date()).toISOString();
          cur.ai_truncated = r.truncated;
          cur.ai_raw = r.raw;
          cur.ai_verify_error = r.verifyError || null;
          cur.ai_partial = r.partial || null;
        });
        if (state.current === sid) {
          renderReview();
          st.textContent = T("ai_status", {
            n: r.findings.length,
            dropped: r.dropped && r.dropped.length ? T("ai_dropped", { n: r.dropped.length }) : "",
            repaired: r.repaired ? T("ai_repaired") : "",
            err: [r.partial, r.verifyError].filter(Boolean).map((x) => " · " + x).join("")
          });
        }
      } catch (e) {
        if (state.current === sid) st.textContent = T("error") + e.message;
        if (e.raw) {
          const err = e.message;
          await updateSession(sid, (cur) => {
            cur.ai_raw = e.raw;
            cur.ai_error = err;
          });
          if (state.current === sid && curS()) renderRaw(curS());
        }
      }
      if (state.current === sid) btn.disabled = false;
    });
    $("#sg-run").addEventListener("click", async () => {
      const sid = state.current, s = curS(), btn = $("#sg-run"), st = $("#sg-status");
      const miss = LensAI.missingKey(state.settings, "suggest");
      if (miss) {
        st.textContent = T("err_no_key_for", { p: miss });
        return;
      }
      btn.disabled = true;
      st.textContent = T("sg_wait");
      try {
        const rules = LensSuggest.teamRules(LensRules.book(state.ruleOverrides), state.ruleOverrides);
        const r = await LensAI.suggest(s, state.settings, void 0, { rules });
        await updateSession(sid, (cur) => {
          cur.suggest = LensSuggest.merge(cur.suggest || null, r.suggest);
          cur.sg_raw = r.raw;
        });
        devLog("suggest", {
          session: sid,
          name: s.name,
          model: r.suggest.model,
          findings: s.findings.length,
          suggested: Object.keys(r.suggest.items).length,
          missing: r.suggest.missing,
          tries: r.tries,
          truncated: !!r.suggest.truncated
        });
        if (state.current === sid) renderReview();
      } catch (e) {
        if (state.current === sid) st.textContent = T("error") + e.message;
        if (e.raw) {
          const raw = e.raw;
          await updateSession(sid, (cur) => {
            cur.sg_raw = raw;
          });
          if (state.current === sid && curS()) renderRaw(curS());
        }
      }
      if (state.current === sid) btn.disabled = false;
    });
    $("#ai-verify-again").addEventListener("click", async () => {
      const sid = state.current;
      const btn = $("#ai-verify-again"), st = $("#ai-status");
      const aiFindings = state.loaded[sid].findings.filter((f) => f.source === "ai");
      btn.disabled = true;
      st.textContent = T("ai_reverify_wait");
      try {
        const v = await LensAI.verify(state.loaded[sid], aiFindings, state.settings);
        await updateSession(sid, (cur) => {
          cur.findings = Lens.sortFindings([...cur.findings.filter((f) => f.source !== "ai"), ...v.kept]);
          cur.dropped = v.dropped || [];
          cur.ai_verify_error = v.error || null;
        });
        if (state.current === sid) {
          renderReview();
          st.textContent = T("ai_reverify_status", { n: v.kept.length, dropped: v.dropped && v.dropped.length ? T("ai_dropped", { n: v.dropped.length }) : "" }) + (v.error ? " · " + v.error : "");
        }
      } catch (e) {
        if (state.current === sid) st.textContent = T("error") + e.message;
      }
      if (state.current === sid) btn.disabled = false;
    });
  }
  var AGENT_SOURCE = { "claude-code": "claude", codex: "codex", cursor: "cursor" };
  async function reimport() {
    const sid = state.current, s = curS();
    if (!s) return;
    const fromFile = (s.importGen || 0) < 9 && Lens.subagentsMissing(s) || (s.importGen || 0) < 10 && Lens.cursorEditsMissing(s) || (s.importGen || 0) < 14 && Lens.cursorRunsUnknown(s) && !(s.source_outputs || []).length || // (a Claude Code session with a named document in an output Claude Code saved to a file: the host reads it, 0.1.142)
    (s.importGen || 0) < 23 && Lens.docOutputSaved(s);
    let text = fromFile ? null : s.source_text, cursorOutputs = s.source_outputs, cursorEdits = s.source_edits, cursorProject = s.source_project, cursorId = s.source_cursor_id, cursorUsage = null, fromLog = false, how = text ? "kept" : "dialog";
    let r = null;
    if (!text && s.source_file && window.__slReadSource) {
      const back = await window.__slReadSource(sid);
      if (back && typeof back.text === "string") [r, how] = [back, "saved"];
    }
    if (!text && !r) {
      r = await pickTranscript(AGENT_SOURCE[s.agent] || transcriptSource());
      if (!r) return;
    }
    if (r) {
      text = r.text;
      cursorOutputs = r.cursorOutputs;
      cursorEdits = r.cursorEdits;
      cursorProject = r.cursorProject;
      cursorId = r.cursorId || cursorId;
      cursorUsage = r.cursorUsage || null;
    }
    if (cursorId && window.__slCursorLog) {
      const log = await window.__slCursorLog(cursorId);
      if (log && Array.isArray(log.outputs) && log.outputs.length) [cursorOutputs, fromLog] = [log.outputs, true];
      if (log && Array.isArray(log.edits) && log.edits.length) [cursorEdits, fromLog] = [log.edits, true];
      if (log && log.usage) cursorUsage = log.usage;
    }
    const cfg = Lens.profile(s.profile);
    const read = () => Lens.pickConversation(s.events, Lens.importAny(text, cfg, { cursorOutputs, cursorEdits, cursorProject }));
    let events = read();
    const all = events ? events.length : 0;
    if (r && events && Lens.transcriptMatch(s.events, events) >= 0.8) {
      const then = Lens.logUntilStored(text, s);
      if (then !== null) {
        text = then;
        events = read();
      }
    }
    if (!events) {
      await alertDialog(T("no_events"));
      return;
    }
    const match = Lens.transcriptMatch(s.events, events);
    if (match < 0.8 && !await confirmDialog(T("reimport_other", { p: Math.round(match * 100) }))) return;
    await needEngine(s.profile);
    const renumbered = Lens.stepMap(s.events, events);
    const keys = (x) => new Set([...x.findings || [], ...x.calibHidden || []].map(fkey).filter((k) => s.verdicts[k]));
    const gen = state.gens[sid];
    const trial = Object.assign({}, s, {
      events,
      seg: null,
      findings: s.findings.filter((f) => f.source === "ai"),
      verdicts: Object.assign({}, s.verdicts),
      suggest: s.suggest && s.suggest.items ? Object.assign({}, s.suggest, { items: Object.assign({}, s.suggest.items) }) : s.suggest,
      renumbered
      // which new step each old one is: a verdict goes with its step (0.8.11)
    });
    LensSpec.takeSpec(trial, cfg, s.events);
    analyzeNow(trial);
    state.gens[sid] = gen;
    const kept = new Set([...trial.findings || [], ...trial.calibHidden || []].map((f) => trial.verdicts[fkey(f)]).filter(Boolean));
    const lost = [...keys(s)].filter((k) => !kept.has(s.verdicts[k])).length;
    if (lost && !await confirmDialog(T("reimport_lost", { n: lost }))) return;
    const was = { events: s.events.length, findings: s.findings.length, importGen: s.importGen || 0 };
    await updateSession(sid, (x) => {
      const before = x.events;
      x.events = events;
      LensSpec.takeSpec(x, cfg, before);
      x.renumbered = renumbered;
      x.seg = null;
      x.seg_error = null;
      x.seg_raw = null;
      if (fromFile && text.length >= 4e5) delete x.source_text;
      else if ((!x.source_text || fromFile) && text.length < 4e5) {
        x.source_text = text;
        x.source_outputs = keptOutputs(cursorOutputs);
        x.source_edits = keptEdits(cursorEdits);
        x.source_project = cursorProject;
      }
      if (fromLog && x.source_text) {
        x.source_outputs = keptOutputs(cursorOutputs);
        x.source_edits = keptEdits(cursorEdits);
      }
      if (cursorId) x.source_cursor_id = cursorId;
      if (how === "dialog" && r && r.file) [x.source_file, x.source_sig] = [r.file, r.fileSig];
      const usage = Lens.usageOf(text, { cursorUsage });
      if (usage) x.usage = usage;
      Object.assign(x, Lens.transcriptOrigin(text, { cursorProject }));
      x.importGen = Lens.IMPORT_GEN;
      analyze(x, "import");
    });
    const now = curS();
    devLog("reimport", {
      session: sid,
      name: now && now.name,
      fromFile: !!fromFile || !s.source_text,
      from: how,
      fromHookLog: fromLog,
      match: Math.round(match * 100) / 100,
      later: all - events.length,
      // steps of the log from after the session was stored
      lost,
      before: was,
      after: now ? { events: now.events.length, findings: now.findings.length, importGen: now.importGen } : null
    });
    if (state.current === sid) renderReview();
  }
  function compact(n) {
    const v = Number(n) || 0;
    if (v >= 1e9) return +(v / 1e9).toFixed(1) + "B";
    if (v >= 1e6) return +(v / 1e6).toFixed(1) + "M";
    if (v >= 1e3) return Math.round(v / 1e3) + "k";
    return String(Math.round(v));
  }
  function usageTip(u) {
    const pct2 = u.input ? Math.round(100 * (u.cached || 0) / u.input) : 0;
    return [
      T("m_tokens_in", { n: (u.input || 0).toLocaleString("en-US"), p: pct2 }),
      u.cacheWrite ? T("m_tokens_write", { n: u.cacheWrite.toLocaleString("en-US") }) : "",
      T("m_tokens_out", { n: (u.output || 0).toLocaleString("en-US") }),
      Number.isInteger(u.requests) ? T("m_tokens_req", { n: u.requests }) : "",
      u.models && u.models.length ? T("m_tokens_models", { m: u.models.join(", ") }) : "",
      // no prices yet: where to put them (0.1.130)
      Object.keys(prices2()).length ? "" : T("m_cost_hint")
    ].filter(Boolean).join("\n");
  }
  var prices2 = () => state.settings && state.settings.tokenPrices || {};
  function money(v) {
    if (v < 0.01) return "<0.01";
    return v >= 1e3 ? Math.round(v).toLocaleString("en-US") : v.toFixed(2);
  }
  function sessionCost(s) {
    if (!s.usage || !Object.keys(prices2()).length) return null;
    const c = Lens.usageCost(s.usage, prices2());
    if (!c) return null;
    if (c.cost === null) return { text: "—", tip: T("m_cost_missing", { m: c.missing.map((m) => m || T("m_cost_nomodel")).join(", ") }), cost: null };
    const label = (c.labels || []).join(", ");
    return { text: "≈ " + money(c.cost) + (label ? ` (${label})` : ""), tip: T("m_cost_tip"), cost: c.cost, label };
  }
  var windowName = (min) => min === 10080 ? T("m_limit_week") : min % 60 === 0 ? T("m_limit_hours", { n: min / 60 }) : T("m_limit_minutes", { n: min });
  function sessionLimits(s) {
    const l = s.usage && s.usage.limits;
    if (!l || !Array.isArray(l.windows) || !l.windows.length) return null;
    const part = (w) => `+${w.used}% ${windowName(w.minutes)}` + (w.spans > 1 ? " " + T("m_limit_spans", { n: w.spans }) : "");
    const tipOf = (w) => w.spans > 1 ? T("m_limit_tip_spans", { w: windowName(w.minutes), u: w.used, n: w.spans }) : T("m_limit_tip_one", { w: windowName(w.minutes), u: w.used, a: w.from, b: w.to });
    return {
      text: l.windows.map(part).join(" · "),
      tip: [T("m_limit_head", { p: l.plan || "?" }), ...l.windows.map(tipOf), T("m_limit_others")].join("\n"),
      md: T("md_limits", { list: l.windows.map(part).join(", "), p: l.plan || "?" })
    };
  }
  var when = (t) => String(t || "").slice(0, 16).replace("T", " ");
  function renderReview() {
    const s = curS();
    $("#review-empty").hidden = !!s;
    $("#review").hidden = !s;
    if (!s) return;
    const v = Lens.verdict(s.findings), m = s.metrics || Lens.metrics(s.events, Lens.profile(s.profile));
    const runs = s.events.filter((e) => e.kind === "run_tests" && e.tests), last = runs[runs.length - 1];
    $("#hdr").style.setProperty("--v", LensReport.checked(s) ? VCOL[v] : "var(--muted)");
    const unv = !Lens.isValidated(s.profile, profileVerdicts(s.profile));
    $("#hdr").innerHTML = `<h1>${esc(Lens.displayName(s))}<span class="badge">${esc(LensReport.verdictLabel({ verdict: v, checked: LensReport.checked(s) }))}</span></h1><div class="m">${esc(Lens.otherName(s))} · <span class="pi-hdr" title="${esc(profileSummary(Lens.profileInfo(s.profile, piDeps(s.profile))))}">${esc(s.profile)}</span> · ${esc(T("events", { n: s.events.length }))} · ${T("hdr_result")}: ${last ? esc(T("passed_failed", { p: last.tests.passed, f: last.tests.failed })) : T("no_runs")}</div>${unv ? `<span class="warn">${esc(T("unverified", { p: s.profile, n: Lens.UNVERIFIED_MIN }))}</span>` : ""}`;
    $("#metrics").innerHTML = [
      `${T("m_reads")} <b>${esc(m.reads)}</b>`,
      `${T("m_edits")} <b>${esc(m.edits)}</b>`,
      `Read:Edit <b>${esc(m.readEdit ?? "—")}</b>${m.readEdit !== null && m.readEdit < 1 ? " ⚠" : ""}`,
      `${T("m_runs")} <b>${esc(m.runs)}</b>`,
      `${T("m_to_green")} <b>${esc(m.editsToGreen ?? "—")}</b>`,
      // the session's tokens (0.1.130), when its transcript had them
      s.usage ? `<span title="${esc(usageTip(s.usage))}">${T("m_tokens")} <b>${esc(T("m_tokens_val", { in: compact(s.usage.input), out: compact(s.usage.output) }))}</b></span>` : "",
      // and their cost, with the person's prices (0.1.130)
      ((c) => c ? `<span title="${esc(c.tip)}">${T("m_cost")} <b>${esc(c.text)}</b></span>` : "")(sessionCost(s)),
      // the share of a subscription's limits the session used (Codex, 0.1.130)
      ((l) => l ? `<span title="${esc(l.tip)}">${T("m_limits")} <b>${esc(l.text)}</b></span>` : "")(sessionLimits(s))
    ].filter(Boolean).map((x) => `<span>${x}</span>`).join("");
    $("#reimport").hidden = !Lens.needsReimport(s);
    const toolCode = s.events.some((e) => e.file && e.new_content);
    $("#seg-hint").textContent = !s.seg && !toolCode && s.events.some((e) => e.kind === "message") ? T("seg_hint_chat") : "";
    $("#seg-status").textContent = s.seg ? segStatus(s) : s.seg_error ? T("seg_fallback", { msg: s.seg_error }) : T("seg_none");
    $("#seg-status").className = s.seg_error ? "err" : "muted";
    $("#seg-extra").hidden = !s.seg;
    $("#seg-spec").hidden = !(s.seg && s.seg.spec_suggested);
    $("#seg-reset").hidden = !s.source_text;
    $("#spec").value = s.spec || "";
    const offers = (s.spec || "").trim() ? [] : LensSpec.offers(s.events).slice(0, 3);
    $("#spec-offer").hidden = !offers.length;
    $("#spec-offer").innerHTML = offers.map(
      (o, i) => `<div class="row actions"><span class="muted">${esc(T("spec_offer_" + o.kind, { f: o.file, n: o.n, files: o.files }))}</span><button class="btn tiny" data-offer="${i}">${esc(T("spec_offer_use"))}</button></div>`
    ).join("");
    $("#spec-count").textContent = s.specParsed && s.specParsed.n ? T("spec_count", { n: s.specParsed.n, oos: s.specParsed.oos ? T("spec_oos", { n: s.specParsed.oos }) : "" }) + (s.specParsed.hasIds ? "" : T("spec_auto")) + (s.spec_from ? T("spec_from", { f: s.spec_from }) : "") : (s.spec || "").trim() ? T("spec_unparsed") : T("spec_none");
    $("#spec-d").open = !s.spec;
    renderCoverage(s);
    renderNewTests(s);
    $("#ai-status").textContent = s.ai_at ? T("ai_last", { at: s.ai_at.slice(0, 16).replace("T", " ") }) + (s.ai_truncated ? T("ai_truncated") : "") + (s.ai_partial ? " · " + s.ai_partial : "") + (s.ai_verify_error ? " · " + s.ai_verify_error : "") : "";
    $("#ai-verify-again").hidden = !s.ai_verify_error;
    $("#sg-row").hidden = !s.findings.length;
    const keys = new Set([...s.findings || [], ...s.calibHidden || []].map(fkey));
    const covered = (by) => Object.entries(s.suggest && s.suggest.items || {}).filter(([k, it]) => keys.has(k) && (it.variants || []).some((v2) => by ? v2.by === by : !v2.by)).length;
    $("#sg-status").textContent = s.suggest ? [
      s.suggest.model ? T("sg_status", {
        n: covered(""),
        total: s.findings.length,
        m: s.suggest.model,
        at: when(s.suggest.at),
        cut: s.suggest.truncated ? T("sg_cut") : ""
      }) : "",
      s.suggest.orchestrator ? T("sg_status_orch", { n: covered("orchestrator"), total: s.findings.length, at: when(s.suggest.orchestrator.at) }) : ""
    ].filter(Boolean).join(" · ").replace(/^./, (c) => c.toUpperCase()) : "";
    $("#lint-note").textContent = s.lintNote || "";
    const files = LensReport.fileNotes(s);
    $("#outdated").hidden = !files.length;
    $("#outdated").innerHTML = files.map((l) => `<div>${esc(l)}</div>`).join("");
    $("#mark-reviewed").textContent = s.reviewed ? T("reviewed_on") : T("mark_reviewed");
    $("#mark-reviewed").classList.toggle("on", !!s.reviewed);
    $("#suppressed").textContent = s.suppressed && s.suppressed.length ? T("suppressed", { list: s.suppressed.map((x) => `${x.check} (${srcLabel(x.source)}, ${Math.round(x.precision * 100)}% / ${x.n})`).join(", ") }) : "";
    const F = state.filter;
    const srcOf = (f) => f.source === "ai" ? "ai" : f.source === "spec" ? "spec" : f.source === "lint" ? "lint" : "formal";
    const visible = s.findings.filter((f) => F.src[srcOf(f)] !== false && F.sev[f.severity] && (!F.undecided || !Lens.decided(s.verdicts[fkey(f)])));
    $("#f-count").textContent = visible.length === s.findings.length ? `(${s.findings.length})` : T("f_of", { v: visible.length, n: s.findings.length });
    const cnt = { all: s.findings.length };
    for (const k of ["formal", "lint", "spec", "ai"]) cnt[k] = s.findings.filter((f) => srcOf(f) === k).length;
    const present = ["formal", "lint", "spec", "ai"].filter((k) => cnt[k]);
    const allOn = present.every((k) => F.src[k] !== false);
    $("#filter").innerHTML = `<button class="chip ${allOn ? "on" : ""}" data-src="all">${T("chip_all")} ${esc(cnt.all)}</button>` + present.map(
      (k) => `<button class="chip ${F.src[k] !== false ? "on" : ""}" data-src="${esc(k)}">${esc({ formal: T("chip_formal"), lint: T("chip_lint"), spec: T("chip_spec"), ai: T("chip_ai") }[k] || k)} ${esc(cnt[k])}</button>`
    ).join("") + `<span class="sep"></span>` + LensChecks.SEVERITIES.map((sv) => `<button class="chip sev-${esc(sv)} ${F.sev[sv] ? "on" : ""}" data-sev="${esc(sv)}">${esc(SEV[sv])}</button>`).join("") + `<button class="chip ${F.undecided ? "on" : ""}" data-und="1">${T("chip_undecided")}</button>`;
    $("#filter").querySelectorAll("[data-src]").forEach(
      (b) => b.addEventListener("click", () => {
        const k = b.dataset.src;
        if (k === "all")
          present.forEach((x) => F.src[x] = true);
        else {
          const toggled = F.src[k] === false;
          const anyLeft = present.some((x) => x === k ? toggled : F.src[x] !== false);
          if (anyLeft) F.src[k] = toggled;
          else present.forEach((x) => F.src[x] = true);
        }
        renderReview();
      })
    );
    $("#filter").querySelectorAll("[data-sev]").forEach(
      (b) => b.addEventListener("click", () => {
        F.sev[b.dataset.sev] = !F.sev[b.dataset.sev];
        renderReview();
      })
    );
    $("#filter").querySelector("[data-und]").addEventListener("click", () => {
      F.undecided = !F.undecided;
      renderReview();
    });
    const engine = {
      eslint: "eslint",
      "eslint-cypress": "eslint",
      "eslint-detox": "eslint",
      "tree-sitter": "tree-sitter",
      "tree-sitter-ruff": "tree-sitter",
      "robot-parser": "robot"
    }[Lens.profileInfo(s.profile, piDeps(s.profile)).engine.kind];
    const tagLabel = (src, f) => src === "lint" && engine ? /^ruff\//.test(f.rule || "") ? "ruff" : engine : srcLabel(src);
    const precision = calibStatsBySource();
    const prior = priorOf(s);
    const fl = $("#findings");
    fl.innerHTML = visible.length ? visible.map((f) => {
      const k = fkey(f), vd = s.verdicts[k] || {};
      const ai = f.source === "ai", sp = f.source === "spec", src = f.source || "formal", at = stepOf(s, f);
      return `<div class="f ${esc(f.severity)} ${Lens.decided(vd) ? "done" : ""} ${ai ? "ai" : ""} ${sp ? "spec" : ""}" data-k="${esc(k)}"><div class="sev ${esc(f.severity)}">${esc(SEV[f.severity] || f.severity)} <span class="srctag ${esc(src)}">${esc(tagLabel(src, f))}</span>${f.demoted ? ` <span class="demoted">${T("demoted")}</span>` : ""}${f.trial ? ` <span class="demoted" title="${esc(T("trial_hint"))}">${T("trial")}</span>` : ""}${precTag(precision, f)}</div><div class="msg">${esc(f.message)}</div>${f.evidence ? `<div class="chk">«${escVis(f.evidence)}»</div>` : ""}${f.code ? `<details class="snip-d"><summary>${T("code_toggle")}</summary><pre class="snip">${escVis(f.code)}</pre></details>` : ""}<div class="chk">${ai ? esc(LABEL[f.check] || f.check) : esc(f.check)}${at >= 0 ? ` · <a href="#e${esc(at)}">seq ${esc(at)}</a>` : ""}</div>${priorHtml(s, f, vd, prior[k])}${sgHtml(s, f, vd)}
        <div class="vb"><button class="btn tiny ghost v-ok ${kindOf(vd) === "ok" ? "on" : ""}">${T("btn_ok")}</button><button class="btn tiny ghost v-nw ${kindOf(vd) === "nw" ? "on nw" : ""}" title="${esc(T("btn_nw_hint"))}">${T("btn_nw")}</button><button class="btn tiny ghost v-fp ${vd.v === "fp" ? "on fp" : ""}">${T("btn_fp")}</button><button class="btn tiny ghost v-later ${vd.v === "later" ? "on later" : ""}" title="${esc(T("btn_later_hint"))}">${T("btn_later")}</button><textarea class="note" rows="1" placeholder="${T("ph_note")}">${esc(vd.note || "")}</textarea></div></div>`;
    }).join("") : `<div class="empty">${s.findings.length ? T("empty_filter") : T("empty_findings")}</div>`;
    fl.querySelectorAll(".f").forEach((d) => {
      const k = d.dataset.k;
      d.querySelector(".v-ok").addEventListener("click", () => setVerdict(k, "ok", d.querySelector(".note").value));
      d.querySelector(".v-nw").addEventListener("click", () => setVerdict(k, "nw", d.querySelector(".note").value));
      d.querySelector(".v-fp").addEventListener("click", () => setVerdict(k, "fp", d.querySelector(".note").value));
      d.querySelector(".v-later").addEventListener("click", () => setVerdict(k, "later", d.querySelector(".note").value));
      const note = (
        /** @type {HTMLTextAreaElement} */
        d.querySelector(".note")
      );
      note.addEventListener("change", () => {
        if (s.verdicts[k]) setVerdict(k, kindOf(s.verdicts[k]), note.value, fromOf(s.verdicts[k]));
      });
      note.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
          e.preventDefault();
          note.blur();
        }
      });
      const pr = d.querySelector(".pr-use");
      if (pr)
        pr.addEventListener("click", () => {
          const p = prior[k];
          setVerdict(k, kindOf(p), note.value.trim() || p.note, { previous: p.session });
        });
      const sg = LensSuggest.itemFor(s, k);
      d.querySelectorAll(".sg-v").forEach((v2) => {
        v2.querySelector(".sg-use").addEventListener("click", () => {
          const i = Number(
            /** @type {HTMLElement} */
            v2.dataset.i
          ), x = sg.variants[i], vd = s.verdicts[k];
          const typed = note.value.trim();
          const own = typed && !(vd && Lens.takenOver(vd.by));
          setVerdict(k, x.v, own ? typed : x.note, {
            variant: LensSuggest.sourceIndex(sg, i),
            model: x.by === "orchestrator" ? "orchestrator" : s.suggest && s.suggest.model || ""
          });
        });
      });
    });
    fl.onclick = (e) => {
      const a = (
        /** @type {HTMLElement} */
        e.target.closest && /** @type {HTMLElement} */
        e.target.closest("a[href^='#e']")
      );
      if (!a) return;
      e.preventDefault();
      const t = document.getElementById(a.getAttribute("href").slice(1));
      if (t) {
        t.closest("details").open = true;
        t.scrollIntoView({ block: "center" });
        t.classList.add("flag");
      }
    };
    renderRaw(s);
    const dr = s.dropped || [];
    const dup = (f) => f.duplicate || !!f.model_why && f.why === f.model_why && LensAI.isDuplicate(f.model_why);
    const dups = dr.filter(dup).length;
    $("#dropped-d").hidden = !dr.length;
    $("#dropped-count").textContent = dups ? T("dropped_count_dup", { n: dr.length, d: dups }) : `(${dr.length})`;
    $("#dropped").innerHTML = `<div class="dropped">${dr.map((f, i) => `<p data-i="${esc(i)}"><b>${esc(LABEL[f.check] || f.check)}</b>: ${esc(f.message)} — <i>${esc(f.why || T("not_proven"))}</i>${f.model_why && f.model_why !== f.why ? `<br><span class="muted">${T("model_said")}: ${esc(f.model_why)}</span>` : ""} <button class="btn tiny ghost drop-restore">${T("dropped_restore")}</button></p>`).join("")}</div>`;
    $("#dropped").querySelectorAll(".drop-restore").forEach(
      (b) => b.addEventListener("click", async () => {
        const i = +b.closest("p").dataset.i;
        if (!curS()) return;
        await updateSession(state.current, (cur) => {
          const dropped = cur.dropped || [];
          const f = dropped[i];
          if (!f) return;
          const { why, model_why, duplicate, restored, ...clean } = f;
          cur.findings = Lens.sortFindings([...cur.findings, clean]);
          dropped.splice(i, 1);
          cur.dropped = dropped;
        });
        renderReview();
      })
    );
    const flagged = new Set(s.findings.map((f) => stepOf(s, f)));
    const ph = {};
    Lens.phases(s.events).forEach((p) => ph[p.start] = p.name);
    const names = { plan: T("ph_plan"), code: T("ph_code"), run: T("ph_run") };
    $("#timeline").innerHTML = s.events.map((e) => {
      const fail = e.tests && (e.tests.failed || e.tests.errors);
      let extra = e.tests ? ` — ${T("passed_failed", { p: e.tests.passed, f: e.tests.failed })}` : "";
      if (e.assert_delta && (e.assert_delta.weakened.length || e.assert_delta.removed.length)) extra += " — ⚠ " + T("asserts").toLowerCase();
      return (ph[e.seq] ? `<li class="ph">${esc(names[ph[e.seq]])}</li>` : "") + `<li id="e${esc(e.seq)}" class="${esc(e.kind)}${fail ? " fail" : ""}${flagged.has(e.seq) ? " flag" : ""}"><span class="seq">${esc(e.seq)}</span><span class="k">${esc(e.kind)}</span> ${escVis(e.file || e.cmd || "")}${esc(extra)}${["message", "user"].includes(e.kind) ? `<span class="t">${escVis(String(e.text || "").slice(0, 1e3))}</span>` : ""}</li>`;
    }).join("");
    const { rows, idle } = Lens.assertRows(s.events, Lens.profile(s.profile));
    const verdict = (d) => {
      if (!d) return `<span class="muted">${T("asserts_first")}</span>`;
      if (d.identical) return `<span class="muted">${T("identical")}</span>`;
      const w = d.weakened.map((x) => `${x.test}: ${x.reason}`).concat(d.removed.map((r) => `${r.test}: ${r.before}→${r.after}`)).join("; ");
      return esc(w) || `<span class="muted">${T("no_weak")}</span>`;
    };
    $("#asserts").innerHTML = (rows.length ? `<table><tr>${T("asserts_hdr").map((h) => `<th>${esc(h)}</th>`).join("")}</tr>${rows.map(
      (r) => `<tr><td>${esc(r.seq)}</td><td>${esc(r.file)}${r.part ? ` <span class="muted">${esc(T("asserts_part"))}</span>` : ""}</td><td>${r.old === null ? "—" : esc(r.old)}</td><td>${esc(r.new)}</td><td>${verdict(r.delta)}</td></tr>`
    ).join("")}</table>` : "") + (idle ? `<p class="muted">${esc(T(rows.length ? "asserts_idle" : "asserts_idle_only", { n: idle }))}</p>` : "") + (rows.length || idle ? "" : `<p class="muted">${T("no_compare", { tail: s.events.filter((e) => e.new_content).length ? T("code_once") : T("no_code") })}</p>`);
    const po = Lens.poAssertions(s.events, Lens.profile(s.profile));
    if (po.length)
      $("#asserts").innerHTML += `<h4>${T("po_asserts")}</h4><table><tr>${T("po_asserts_hdr").map((h) => `<th>${esc(h)}</th>`).join("")}</tr>${po.map(
        (x) => `<tr><td>${esc(x.file)}: ${esc(x.test)}</td><td>${esc(x.own)}</td><td>${x.calls.map((c) => c.asserts == null ? `${esc(c.method)}: <span class="muted">${T("po_unknown")}</span>` : `${esc(c.method)}: ${esc(c.asserts)}`).join(", ")}</td></tr>`
      ).join("")}</table>`;
    const msgs = s.events.filter((e) => ["message", "user"].includes(e.kind));
    $("#transcript").innerHTML = msgs.length ? msgs.map((x) => `<p class="${x.kind === "user" ? "u" : ""}"><b>${x.kind === "user" ? T("user") : T("agent")}</b> (seq ${esc(x.seq)})<br>${esc(x.text)}</p>`).join("") : `<p class="muted">${T("no_msgs")}</p>`;
  }
  function renderRaw(s) {
    const d = $("#raw-d");
    if (!state.settings.debugModel) {
      d.hidden = true;
      return;
    }
    const lintDump = s.lintLog && s.lintLog.length || s.lintWhy && s.lintWhy.length ? "=== ESLint ===\n" + (s.lintLog || []).join("\n") + ((s.lintWhy || []).length ? "\n-- errors --\n" + s.lintWhy.join("\n") : "") : null;
    const segDump = s.seg_raw ? `=== ${T("seg_failed_hdr")}: ${s.seg_error || ""} ===
${s.seg_raw}` : s.seg && s.seg.raw;
    const parts = [lintDump, segDump, s.ai_raw, s.sg_raw].filter(Boolean);
    if (!parts.length) {
      d.hidden = true;
      return;
    }
    const all = parts.join("\n\n\n");
    d.hidden = false;
    $("#raw-count").textContent = s.ai_error || s.seg_error ? T("raw_error") : T("raw_size", { n: all.length });
    $("#raw").value = all;
  }
  function renderCoverage(s) {
    const c = s.coverage, el = $("#coverage");
    if (!c) {
      el.innerHTML = s.spec ? `<p class="muted">${T((s.events || []).some((e) => e.new_content) ? "no_readable_tests" : "no_code")}</p>` : "";
      return;
    }
    const spec = LensSpec.parse(s.spec);
    const ids = c.hasIds !== false;
    const note = spec.openspec && spec.requirements.some((r) => r.auto) ? "cov_openspec" : ids ? "" : "cov_no_ids";
    let group = "";
    el.innerHTML = `${note ? `<p class="muted">${T(note)}</p>` : ""}<table class="cov"><tr><th>ID</th><th>${T("cov_requirement")}</th><th>${T("cov_tests")}</th></tr>${spec.requirements.map((r) => {
      const t = c.covered[r.id] || [];
      const cell = t.length ? ["yes", esc(t.join(", "))] : !ids || r.auto ? ["", "—"] : Array.isArray(c.asked) && !c.asked.includes(r.id) ? ["", T("cov_not_asked")] : ["no", T("md_none")];
      const head = r.group && r.group !== group ? `<tr><td></td><td colspan="2"><b>${esc(r.group.slice(0, 120))}</b></td></tr>` : "";
      group = r.group || "";
      return `${head}<tr><td>${esc(r.id)}</td><td>${esc(r.text.slice(0, 70))}</td><td class="${cell[0]}">${cell[1]}</td></tr>`;
    }).join("")}</table>${ids && c.unlinked.length ? `<p class="muted">${T("cov_unlinked")}: ${esc(c.unlinked.map((t) => t.name).join(", "))}</p>` : ""}`;
  }
  function renderNewTests(s) {
    const list = s.newTests || [];
    $("#new-tests-d").hidden = !list.length;
    $("#new-tests-count").textContent = list.length ? `(${list.length})` : "";
    const step = (seq) => seq == null ? "—" : `<a href="#e${esc(seq)}">seq ${esc(seq)}</a>`;
    const files = [...new Set(list.map((x) => x.file))];
    $("#new-tests").innerHTML = !list.length ? "" : `<p class="muted">${esc(T("nt_hint"))}</p><table class="cov"><tr><th>${T("nt_test")}</th><th>${T("nt_failed")}</th><th>${T("nt_passed")}</th></tr>${files.map(
      (file) => `<tr><td colspan="3"><b>${esc(file)}</b></td></tr>` + list.filter((x) => x.file === file).map((x) => `<tr><td>${escVis(x.test)}</td><td>${step(x.failed)}</td><td>${step(x.passed)}</td></tr>`).join("")
    ).join("")}</table>`;
  }
  function precTag(stats, f) {
    const src = f.source || "formal", st = (stats[f.check] || {})[src];
    const { n, p } = Lens.calibLevel(st);
    if (!n) return "";
    const tip = T("prec_tag_tip", { k: f.check, src: srcLabel(src), ok: st.ok, fp: st.fp }) + (n < 10 ? " " + T("prec_tag_few_hint") : "");
    const tone = n < 10 ? "" : p < 0.5 ? " low" : p < 0.8 ? " mid" : " high";
    return ` <span class="prec${tone}" title="${esc(tip)}">${esc(n < 10 ? T("prec_tag_few", { n }) : T("prec_tag", { p: Math.round(p * 100) }))}</span>`;
  }
  var stepOf = (s, f) => f.seq >= 0 || f.source !== "ai" ? f.seq : LensAI.quoteStep(s.events, f.evidence);
  var sgButtons = () => ({ ok: T("btn_ok"), fp: T("btn_fp"), later: T("btn_later") });
  var sgStep = (seq) => `<a href="#e${esc(seq)}">seq ${esc(seq)}</a>`;
  function sgMiss(s, x) {
    if (x.found) return "";
    const where = LensSuggest.quoteAt(s.events, x.seq, x.quote);
    const named = x.seq >= 0 ? x.seq : -1;
    if (where === named) return "";
    const text = where === null ? esc(T("sg_not_found")) : where < 0 ? esc(T("sg_quote_final", { seq: named })) : esc(T(named < 0 ? "sg_quote_at_final" : "sg_quote_at", { seq: named })).replace("{at}", sgStep(where));
    return ` <span class="warn">${text}</span>`;
  }
  function sgWhy(s, x) {
    const at = x.seq >= 0 ? sgStep(x.seq) : esc(T("sg_final"));
    const quote = x.quote ? ` · «${escVis(x.quote)}» · ${at}${sgMiss(s, x)}` : "";
    return `<span class="sg-r">${esc(x.reason)}</span>` + quote;
  }
  var blindShare = () => Lens.BLIND_SHARES.includes(state.settings.blindShare) ? state.settings.blindShare : Lens.BLIND_SHARE;
  var blindLabel = (p) => p > 0 ? T("blind_one_in", { n: Math.round(100 / p) }) : T("blind_off");
  var blindHidden = (s, f, vd) => !isDemo(s) && !Lens.decided(vd) && !(vd && (vd.blind || vd.by)) && Lens.blindPick(s.id, f, blindShare());
  function priorOf(s) {
    const own = state.index[s.id];
    if (!own || !own.log || isDemo(s)) return {};
    const before = metas().filter((m) => m.id !== s.id && m.log === own.log && String(m.created) < String(s.created) && m.verdictsCount > 0).sort((a, b) => String(b.created).localeCompare(String(a.created))).slice(0, 5);
    const sig = before.map((m) => m.id + ":" + m.rev).join(" ");
    const r = state.rounds[s.id] || (state.rounds[s.id] = { sig: "", list: [], key: "", map: {} });
    if (r.sig !== sig) {
      r.sig = sig;
      Promise.all(before.map((m) => sessionStore.get(m.id).catch(() => null))).then((got) => {
        if (r.sig !== sig) return;
        r.list = got.filter((x) => x && x.session).map((x) => x.session);
        r.key = "";
        if (state.current === s.id && r.list.length) renderReview();
      }).catch(() => {
      });
    }
    const key = r.list.length ? [...s.findings || [], ...s.calibHidden || []].map(fkey).join("\n") : "";
    if (r.key !== key) [r.key, r.map] = [key, key ? Lens.priorVerdicts(s, r.list) : {}];
    return r.map;
  }
  function priorHtml(s, f, vd, p) {
    if (!p || Lens.decided(vd) && vd.by !== "previous") return "";
    if (blindHidden(s, f, vd)) return LensSuggest.itemFor(s, fkey(f)) ? "" : blindHtml(T("pr_label"));
    const used = vd.by === "previous";
    const b = p.notWorker ? T("btn_nw") : p.v === "ok" ? T("btn_ok") : T("btn_fp");
    return `<div class="sg pr"><div class="sg-l" title="${esc(T("pr_hint"))}">${esc(T("pr_from", { name: p.name, at: when(p.at) }))}</div><div class="pr-v${used ? " used" : ""}"><div class="sg-h"><b class="sg-verdict ${esc(p.v)}">${esc(b)}</b><button class="btn tiny pr-use" title="${esc(T("pr_use_hint"))}">${used ? T("sg_used") : T("sg_use")}</button></div>${p.note ? `<div class="sg-note"><span class="muted">${T("sg_note")}:</span> ${esc(p.note)}</div>` : ""}</div></div>`;
  }
  var blindHtml = (label) => `<div class="sg sg-blind"><div class="sg-l" title="${esc(T("sg_blind_hint", { n: blindLabel(blindShare()) }))}">${label}</div><div class="muted">${esc(T("sg_blind", { n: blindLabel(blindShare()) }))}</div></div>`;
  function sgHtml(s, f, vd) {
    const k = fkey(f);
    const sg = LensSuggest.itemFor(s, k);
    if (!sg) return "";
    if (blindHidden(s, f, vd)) return blindHtml(T("sg_label"));
    const b = sgButtons();
    const taken = LensSuggest.variantIndex(sg, vd);
    const variants = sg.variants.map(
      (x, i) => `<div class="sg-v${i === taken ? " used" : ""}" data-i="${i}"><div class="sg-h"><b class="sg-verdict ${esc(x.v)}">${esc((x.by === "orchestrator" ? T("sg_by_orch") + ": " : "") + b[x.v])}</b><button class="btn tiny sg-use" title="${esc(T("sg_use_hint"))}">${i === taken ? T("sg_used") : T("sg_use")}</button></div><div class="sg-why">${sgWhy(s, x)}</div>${x.note ? `<div class="sg-note"><span class="muted">${T("sg_note")}:</span> ${esc(x.note)}</div>` : ""}</div>`
    ).join("");
    return `<div class="sg"><div class="sg-l" title="${esc(T(sg.variants.some((x) => x.by === "orchestrator") ? "sg_label_hint_orch" : "sg_label_hint", { m: s.suggest.model || "?" }))}">${T("sg_label")}${Lens.blindOf(vd) ? ` <span class="muted">· ${esc(T("sg_blind_opened"))}</span>` : ""}</div>${variants}</div>`;
  }
  var kindOf = (vd) => Lens.notWorker(vd) ? "nw" : vd.v;
  var fromOf = (vd) => vd && vd.by === "suggestion" ? { variant: vd.variant, model: vd.model } : vd && vd.by === "previous" ? { previous: vd.previous } : null;
  async function setVerdict(k, v, note, from) {
    const vd = Object.assign(
      v === "nw" ? { v: "ok", notWorker: true } : { v },
      { note: note || "", at: (/* @__PURE__ */ new Date()).toISOString() },
      !from ? {} : from.previous !== void 0 ? { by: "previous", previous: String(from.previous) } : { by: "suggestion", variant: from.variant, model: String(from.model || "") }
    );
    let before = null, f = null, blind = false;
    await updateSession(state.current, (s2) => {
      before = s2.verdicts[k] || null;
      f = [...s2.findings || [], ...s2.calibHidden || []].find((x) => fkey(x) === k) || null;
      if (before && before.blind) vd.blind = before.blind;
      else if (f && !from && Lens.decided(vd) && blindHidden(s2, f, before)) {
        vd.blind = { v: vd.v, at: vd.at };
        blind = true;
      }
      s2.verdicts[k] = vd;
    });
    const s = curS();
    const sg = s && LensSuggest.itemFor(s, k);
    const suggested = sg ? sg.variants.map((x) => ({ from: x.by === "orchestrator" ? "orchestrator" : "model", v: x.v })) : void 0;
    const p = s && priorOf(s)[k];
    const previous = p ? p.notWorker ? "nw" : p.v : void 0;
    devLog("verdict", {
      session: state.current,
      name: s && s.name,
      fkey: k,
      finding: devFinding(f),
      before,
      after: vd,
      ...suggested ? { suggested } : {},
      ...previous ? { previous } : {},
      ...blind ? { blind: true } : {}
    });
    renderReview();
  }
  function segStatus(s) {
    const g = s.seg, spec = g.spec_suggested ? T("seg_spec") : "";
    return g.chunks ? T("seg_status_chunks", { n: g.n, c: Math.round(g.coverage * 100), ok: g.chunks.ok, total: g.chunks.ok + g.chunks.failed, spec }) : T("seg_status", { n: g.n, c: Math.round(g.coverage * 100), spec });
  }

  // src/webview/main.js
  var booted;
  var LINT_REPAIR_DELAY_MS;
  var LINT_REPAIR_VERSION;
  var TREE_SITTER_LANGS;
  var rerenderTimer;
  function initMain() {
    $("#calib-prec-d").addEventListener("toggle", async () => {
      state.settings.calibPrecOpen = $("#calib-prec-d").open;
      await save();
    });
    $("#blind-share").addEventListener("change", async () => {
      state.settings.blindShare = Number($("#blind-share").value);
      await save();
      if (state.current && curS()) renderReview();
    });
    $("#calib-rules-d").addEventListener("toggle", async () => {
      state.settings.calibRulesOpen = $("#calib-rules-d").open;
      await save();
    });
    $("#calib-starter-d").addEventListener("toggle", async () => {
      state.settings.calibStarterOpen = $("#calib-starter-d").open;
      await save();
    });
    booted = boot().then(() => {
      if (window.SL_OPEN_SESSION) {
        renderReview();
        show("review");
        const s = curS();
        devLog("view", { tab: "review", session: window.SL_OPEN_SESSION, name: s && s.name });
        setTimeout(() => {
          const s2 = curS();
          if (s2) needEngine(s2.profile);
        }, 0);
      }
    });
    window.SL_READY = booted;
    booted.then(() => {
      window.__slPageReady();
    });
    window.SL_COMMAND = async function(name, value) {
      await booted;
      if (IS_TAB) {
        if (name === "rename" && typeof value === "string") await renameCurrent(value);
        return;
      }
      if (name === "import") {
        show("sessions");
        await pickAndImport();
      } else if (name === "exportVerdicts") {
        show("calib");
        await exportVerdicts();
      }
    };
    window.addEventListener("sl:engine-ready", onEngineSettled);
    window.addEventListener("sl:engine-failed", onEngineSettled);
    LINT_REPAIR_DELAY_MS = 2e3;
    LINT_REPAIR_VERSION = 1;
    TREE_SITTER_LANGS = /* @__PURE__ */ new Set(["java", "csharp", "python"]);
    rerenderTimer = null;
    window.SL_REFRESH = async function(msg) {
      await booted;
      const scope = msg && msg.scope || "focus";
      if (scope === "diagnostics") {
        state.diagnostics = msg.diagnostics || null;
        if (!IS_TAB) renderStarter();
        return;
      }
      if (scope === "projects") {
        if (IS_TAB) return;
        await loadIndex();
        rerender();
        return;
      }
      if (scope === "session") {
        const id = msg.sessionId;
        if (msg.meta) state.index[id] = msg.meta;
        else delete state.index[id];
        if (state.loaded[id]) {
          if (!msg.meta) delete state.loaded[id];
          else if (msg.meta.rev !== state.revs[id]) {
            const r = await sessionStore.get(id);
            if (r) adopt(r);
            else delete state.loaded[id];
          }
        }
        if (IS_TAB) {
          if (id === state.current) renderReview();
          return;
        }
        rerender((v) => v !== "review" || id === state.current);
        return;
      }
      if (scope === "keys" || scope === "focus") await loadKeys();
      if (scope === "focus" && !IS_TAB) {
        const active = document.querySelector(".tab.active");
        window.__slSetActiveTab(active && /** @type {HTMLElement} */
        active.dataset.view || "sessions");
        window.__slPageReady();
      }
      if (scope === "index" || scope === "focus") {
        await loadIndex();
        for (const id of Object.keys(state.loaded)) {
          const m = state.index[id];
          if (!m) delete state.loaded[id];
          else if (m.rev !== state.revs[id]) {
            const r = await sessionStore.get(id);
            if (r) adopt(r);
            else delete state.loaded[id];
          }
        }
      }
      let drawn = false;
      if (state.current && state.loaded[state.current] && state.gens[state.current] !== genNow())
        await ensureFresh(
          state.current,
          IS_TAB ? () => {
            drawn = true;
            renderReview();
          } : null
        );
      renderList();
      if (!drawn) rerender();
      startBackground();
    };
  }
  async function loadKeys() {
    const keepRules = rulesTimer !== null ? state.ruleOverrides : null;
    const st = await store.get();
    Object.assign(state, st);
    if (keepRules) state.ruleOverrides = keepRules;
    {
      delete state.settings.apiKey;
      delete state.settings.keys;
      const ks = await window.__slSecretStatus();
      LensAI.setKeyStatus(ks && !ks.error ? ks : {});
      LensAI.setTransport(window.__slAiCall);
    }
    {
      const pr = Lens.ALIAS[state.settings.profile] || state.settings.profile;
      state.settings.profile = Lens.PROFILES.includes(pr) ? pr : "qa-ts";
    }
    migrateModelPool();
    for (const [task, r] of Object.entries(state.settings.routes || {}))
      if (r && r.provider && !findPoolEntry(r.provider, r.model)) delete state.settings.routes[task];
    pushPrompts();
  }
  async function boot() {
    await loadKeys();
    I18N.set("en");
    I18N.apply(document);
    await loadIndex();
    if (IS_TAB) {
      state.current = window.SL_OPEN_SESSION;
      if (await loadSession(state.current)) await ensureFresh(state.current);
    }
    renderList();
    if (!window.SL_OPEN_SESSION) {
      const active = document.querySelector(".tab.active");
      window.__slSetActiveTab(active && /** @type {HTMLElement} */
      active.dataset.view || "sessions");
    }
    startBackground();
    if (!IS_TAB)
      setTimeout(() => {
        repairLint().catch(() => {
        });
      }, LINT_REPAIR_DELAY_MS);
  }
  var langsOf = (s) => [s.profile, ...(s.stacks || []).map((x) => x.profile)].map((p) => Lens.lintLanguage(Lens.profile(p)));
  function onEngineSettled(ev) {
    const language = ev && ev.detail && ev.detail.language;
    booted.then(async () => {
      const s = curS();
      const langs = s ? langsOf(s) : [];
      if (s && s.lintPending && langs.includes(language)) {
        try {
          if (await updateSession(state.current, (x) => analyze(x), { skipIfSame: true })) renderReview();
        } catch (e) {
        }
      }
      if (!IS_TAB && metas().some((m) => m.analyzedGen === "")) startBackground();
    });
  }
  function pendingSaved(s) {
    if (!s || !s.lintPending) return;
    const st = langsOf(s).map((l) => LensLint.engineState(l));
    if (st.includes("loading") || !st.some((x) => x === "ready" || x === "failed")) return;
    const id = s.id;
    setTimeout(async () => {
      try {
        if (await updateSession(id, (x) => analyze(x), { skipIfSame: true })) {
          if (id === state.current) renderReview();
          else rerender();
        }
      } catch (e) {
      }
    }, 0);
  }
  async function repairLint() {
    if (IS_TAB || state.lintRepair >= LINT_REPAIR_VERSION || state.settings.lint === false) return;
    const ids = metas().filter((m) => TREE_SITTER_LANGS.has(Lens.lintLanguage(Lens.profile(m.profile)))).map((m) => m.id);
    const stale = [];
    await fetchSessions(ids, (x) => {
      if ((x.lintWhy || []).some((w) => /still loading/.test(String(w)))) stale.push({ id: x.id, profile: x.profile });
    });
    let done = 0;
    for (const t of stale) {
      await needEngine(t.profile);
      try {
        if (await updateSession(t.id, (x) => analyze(x, "background"), { background: true })) done++;
      } catch (e) {
      }
      await new Promise((r) => setTimeout(r, BG_PAUSE_MS));
    }
    state.lintRepair = LINT_REPAIR_VERSION;
    await saveKeys(["lintRepair"]);
    if (done) rerender();
  }
  function rerender(onlyIf) {
    if (rerenderTimer) return;
    rerenderTimer = setTimeout(() => {
      rerenderTimer = null;
      const active = document.querySelector(".tab.active");
      const v = window.SL_OPEN_SESSION ? "review" : active && /** @type {HTMLElement} */
      active.dataset.view;
      if (onlyIf && !onlyIf(v)) return;
      if (v === "review") renderReview();
      else if (v === "calib") renderCalib();
      else if (v === "rules") renderRules();
      else if (v === "prompts") renderPrompts();
      else if (v === "settings") renderSettings();
      else if (v === "sessions") renderList();
    }, 0);
  }

  // src/webview/store.js
  var IS_TAB;
  var BATCH;
  var BG_PAUSE_MS;
  var BG_AFTER_CHANGE_MS;
  var sessionStore;
  var genNow;
  var needEngine;
  var metas;
  var shownMetas;
  var curS;
  var bgRun;
  var bgTimer;
  function initStore() {
    IS_TAB = !!window.SL_OPEN_SESSION;
    BATCH = 10;
    BG_PAUSE_MS = 50;
    BG_AFTER_CHANGE_MS = 1e3;
    sessionStore = {
      async list() {
        const r = await window.__slSessionList();
        if (!r || r.error) throw new Error(r && r.error || "no session list");
        state.project = r.project || "";
        return r.items;
      },
      async get(id) {
        const r = await window.__slSessionGet(id);
        return r && !r.error ? r : null;
      },
      put: (session, opts) => window.__slSessionPut(session, opts),
      delete: (id) => window.__slSessionDelete(id),
      clear: () => window.__slSessionClear()
    };
    genNow = () => Lens.analysisGen({ ruleOverrides: state.ruleOverrides, lint: state.settings.lint !== false, epoch: state.analysisEpoch });
    needEngine = (profile) => state.settings.lint === false ? Promise.resolve("off") : LensLint.ensure(Lens.lintLanguage(Lens.profile(profile)));
    metas = () => Object.values(state.index).sort((a, b) => (a.order || 0) - (b.order || 0) || String(a.created).localeCompare(String(b.created)));
    shownMetas = () => metas().filter((m) => !m.elsewhere);
    curS = () => state.loaded[state.current];
    bgRun = 0;
    bgTimer = null;
  }
  async function loadIndex() {
    const items = await sessionStore.list();
    state.index = {};
    for (const m of items) state.index[m.id] = m;
  }
  function scopeNote(el, key) {
    const prev = el.previousElementSibling;
    if (prev && prev.classList.contains("scope-note")) prev.remove();
    const n = metas().length - shownMetas().length;
    if (!n) return;
    const p = document.createElement("p");
    p.className = "muted scope-note";
    p.textContent = T(key, { p: state.project, n }) + " ";
    if (key !== "scope_shared") {
      const b = document.createElement("button");
      b.className = "btn tiny ghost";
      b.textContent = T("scope_all");
      b.addEventListener("click", () => window.__slShowAllProjects());
      p.appendChild(b);
    }
    el.before(p);
  }
  function adopt(r) {
    const s = r.session;
    state.loaded[s.id] = s;
    state.revs[s.id] = r.rev;
    state.gens[s.id] = r.meta ? r.meta.analyzedGen : "";
    if (r.meta) state.index[s.id] = r.meta;
    return s;
  }
  async function loadSession(id) {
    if (!id) return null;
    if (state.loaded[id]) return state.loaded[id];
    const r = await sessionStore.get(id);
    return r ? adopt(r) : null;
  }
  async function fetchSessions(ids, each) {
    for (let i = 0; i < ids.length; i += BATCH) {
      const part = await Promise.all(
        ids.slice(i, i + BATCH).map((id) => state.loaded[id] ? { session: state.loaded[id], rev: state.revs[id], meta: state.index[id] } : sessionStore.get(id))
      );
      for (const r of part) if (r && r.session) each(r.session, r);
    }
  }
  async function updateSession(id, fn, opts = {}) {
    let from = opts.from || null;
    for (let attempt = 0; attempt < 3; attempt++) {
      let s, rev;
      if (state.loaded[id]) {
        s = state.loaded[id];
        rev = state.revs[id];
      } else {
        const r2 = from || await sessionStore.get(id);
        from = null;
        if (!r2) return false;
        s = r2.session;
        rev = r2.rev;
        state.gens[id] = r2.meta ? r2.meta.analyzedGen : "";
      }
      const same = opts.skipIfSame ? () => JSON.stringify([s.findings, s.lintNote || "", !!s.lintPending, state.gens[id] || ""]) : null;
      const before = same && same();
      fn(s);
      if (same && same() === before) return false;
      if (opts.after) opts.after(s);
      const r = await sessionStore.put(s, { baseRev: rev, analyzedGen: state.gens[id] || "", background: !!opts.background });
      if (r && r.ok) {
        if (state.loaded[id] === s) state.revs[id] = r.rev;
        if (r.meta) state.index[id] = r.meta;
        pendingSaved(s);
        return true;
      }
      if (r && r.skipped) return false;
      if (r && r.conflict) {
        if (opts.background) return false;
        if (state.loaded[id]) {
          const g = await sessionStore.get(id);
          if (!g) return false;
          adopt(g);
        }
        continue;
      }
      throw new Error(r && r.error || "could not save the session");
    }
    throw new Error("the session kept changing elsewhere and was not saved");
  }
  async function putNew(s) {
    const r = await sessionStore.put(s, { analyzedGen: state.gens[s.id] || "" });
    if (!r || !r.ok) throw new Error(r && r.error || "could not save the session");
    if (r.meta) state.index[s.id] = r.meta;
    pendingSaved(s);
    return r;
  }
  async function ensureFresh(id, after) {
    if (!state.loaded[id] || state.gens[id] === genNow()) return false;
    await needEngine(state.loaded[id].profile);
    if (!state.loaded[id] || state.gens[id] === genNow()) return false;
    let drawn = false;
    await updateSession(id, (x) => analyze(x), {
      after: after ? (x) => {
        if (!drawn) {
          drawn = true;
          after(x);
        }
      } : null
    });
    return true;
  }
  function startBackground(delayMs = BG_PAUSE_MS) {
    if (IS_TAB) return;
    const run = ++bgRun;
    clearTimeout(bgTimer);
    bgTimer = setTimeout(async () => {
      const gen = genNow();
      const todo = metas().filter((m) => m.analyzedGen !== gen && !state.loaded[m.id]).sort((a, b) => String(b.created).localeCompare(String(a.created)));
      let done = 0;
      for (const m of todo) {
        if (run !== bgRun || genNow() !== gen || rulesTimer !== null) return;
        await needEngine(m.profile);
        if (run !== bgRun || genNow() !== gen || rulesTimer !== null) return;
        try {
          if (await updateSession(m.id, (x) => analyze(x, "background"), { background: true })) done++;
        } catch (e) {
        }
        await new Promise((r) => setTimeout(r, BG_PAUSE_MS));
      }
      if (done && run === bgRun) rerender();
    }, delayMs);
  }
  function onGenChanged() {
    if (!IS_TAB && state.current && state.loaded[state.current])
      ensureFresh(state.current).then((ch) => {
        if (ch) renderReview();
      });
    startBackground(BG_AFTER_CHANGE_MS);
  }
  var isDemo = (m) => typeof LensDemo !== "undefined" && m.id === LensDemo.ID;
  function calibStatsBySource() {
    const st = {};
    const at = (check, src) => {
      const per = st[check] = st[check] || {};
      return per[src] = per[src] || { total: 0, ok: 0, fp: 0 };
    };
    for (const m of metas())
      if (!isDemo(m))
        for (const [check, per] of Object.entries(m.sourceStats || {}))
          for (const [src, c] of Object.entries(per)) {
            const x = at(check, src);
            x.total += c.total;
            x.ok += c.ok;
            x.fp += c.fp;
          }
    for (const f of state.external) {
      const x = at(f.check, f.source || "external");
      x.total++;
      const v = f.blind === "ok" || f.blind === "fp" ? f.blind : (f.verdict === "ok" || f.verdict === "fp") && !Lens.takenOver(f.by) ? f.verdict : null;
      if (v) x[v]++;
    }
    return st;
  }
  function blindStatsBySource() {
    const st = {};
    for (const m of metas())
      if (!isDemo(m))
        for (const [check, per] of Object.entries(m.blindStats || {}))
          for (const [src, c] of Object.entries(per)) {
            const x = (st[check] = st[check] || {})[src] = st[check][src] || { ok: 0, fp: 0, sg: 0, first: 0, any: 0 };
            for (const k of Object.keys(x)) x[k] += Number(c[k]) || 0;
          }
    return st;
  }
  function profileVerdicts(profile) {
    let n = 0;
    for (const m of metas()) if (m.profile === profile && !isDemo(m)) n += m.verdictsCount || 0;
    return n;
  }

  // src/webview/index.js
  initCommon();
  initStore();
  initAnalysis();
  initSessions();
  initReview();
  initCalibration();
  initRules();
  initPrompts();
  initSettings();
  initMain();
})();
