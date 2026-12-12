// @ts-check
/* SessionLens panel — the ⚙ Settings tab. Part of the panel's source (src/webview); `npm run build` bundles it into
   media/app.js. Split out of the single app.js in phase 7 (7B.4) without changing behaviour. */
import { $, T, applyTheme, esc, hostTheme, save, state } from "./common.js";
import { curS, isDemo, loadIndex, onGenChanged, scopeNote, sessionStore, shownMetas } from "./store.js";
import { renderList } from "./sessions.js";
import { compact, money, renderRaw, renderReview } from "./review.js";
import { renderCalLog } from "./calibration.js";

// set in initSettings(), in the order the single app.js ran its statements
export let ROUTE_TASKS, SETTINGS_DEFAULTS;

// the strings of a CLI provider: cli_note for Claude Code, cli_note_codex, cli_note_cursor
const cliSuffix = (p) => (p.cliKind === "claude" ? "" : "_" + p.cliKind);

export function initSettings() {
  $("#s-add-provider").addEventListener("change", (e) => renderAddForm(e.target.value));
  $("#s-add-key-del").addEventListener("click", async () => {
    const prov = $("#s-add-provider").value,
      p = LensAI.PROVIDERS[prov],
      st2 = $("#s-add-status");
    if (!(await confirmDialog(T("key_delete_confirm", { p: p.label })))) return;
    const r = await window.__slSecretDelete(prov);
    if (!r || r.error) {
      st2.className = "err";
      st2.textContent = T("key_save_failed", { msg: (r && r.error) || "?" });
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
    const prov = $("#s-add-provider").value,
      p = LensAI.PROVIDERS[prov],
      suf = cliSuffix(p);
    const check = { claude: window.__slClaudeCheck, codex: window.__slCodexCheck, cursor: window.__slCursorCheck }[p.cliKind];
    const st = $("#s-add-cli-status");
    st.className = "muted";
    st.textContent = T("cli_checking");
    const r = await check({});
    if (!r || !r.installed) {
      st.className = "err";
      st.textContent = T("cli_err_notfound" + suf, { cmd: (r && r.cmd) || { claude: "claude", codex: "codex", cursor: "cursor-agent" }[p.cliKind] });
      return;
    }
    if (!r.loggedIn) {
      st.className = "err";
      st.textContent = T("cli_check_nologin" + suf, { v: r.version });
      return;
    }
    const who = [r.account, r.plan].filter(Boolean).join(", ");
    st.className = r.apiKeyEnv ? "err" : "muted";
    st.textContent =
      T("cli_check_ok" + suf, { v: r.version, who: who ? " (" + who + ")" : "" }) +
      (r.cmd ? " · " + r.cmd : "") +
      (r.apiKeyEnv ? " " + T("cli_check_apikey" + suf) : "");
  });
  $("#s-add-model-btn").addEventListener("click", async () => {
    const prov = $("#s-add-provider").value,
      p = LensAI.PROVIDERS[prov];
    const key = $("#s-add-key").value.trim(),
      model = $("#s-add-model").value.trim() || p.defaultModel;
    const label = $("#s-add-label").value.trim();
    const needsKey = !p.local && !p.noKey,
      hasKey = key || LensAI.hasKey(state.settings, prov);
    const st2 = $("#s-add-status");
    if (needsKey && !hasKey) {
      st2.className = "err";
      st2.textContent = T("s_models_key_missing_err", { p: p.label });
      return;
    }
    state.settings.baseUrls = state.settings.baseUrls || {};
    // straight into the host's SecretStorage; the model is added only once the key is really stored
    if (key && needsKey) {
      const r = await window.__slSecretSet(prov, key);
      if (!r || r.error) {
        st2.className = "err";
        st2.textContent = T("key_save_failed", { msg: (r && r.error) || "?" });
        return;
      }
      LensAI.setKeyStatus(r);
    }
    if (p.local || p.editableBase) {
      // the host keeps this address and asks the person to confirm a new one in a VS Code dialog
      const r = await window.__slBaseUrlSet(prov, $("#s-add-baseurl").value.trim());
      if (!r || r.error) {
        st2.className = "err";
        st2.textContent = T("s_baseurl_failed", { msg: (r && r.error) || "?" });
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

  // ---------- settings: model per request ----------
  ROUTE_TASKS = [
    ["segment", "p_segment", "p_segment_sub"],
    ["review", "p_review", "p_review_sub"],
    ["verify", "p_verify", "p_verify_sub"],
    ["compress", "p_compress", "p_compress_sub"],
    ["skill", "p_gen_skill", "p_gen_skill_sub"],
    ["suggest", "p_suggest", "p_suggest_sub"],
  ];
  $("#s-addmodel-d").addEventListener("toggle", async () => {
    state.settings.addModelOpen = $("#s-addmodel-d").open;
    await save();
  });
  $("#s-routes-d").addEventListener("toggle", async () => {
    state.settings.routesOpen = $("#s-routes-d").open;
    await save();
  });
  // Statistics (0.1.142): read when it is opened, and again for another period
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
    renderList(); // the button is on the Sessions tab
  });
  $("#s-debug-model").addEventListener("change", async () => {
    state.settings.debugModel = $("#s-debug-model").checked;
    await save();
    if (state.current && curS()) renderRaw(curS());
    renderCalLog();
  });
  $("#s-save").addEventListener("click", async () => {
    state.settings.routes = collectRoutes();
    state.settings.maxCode = +$("#s-maxcode").value || 40000;
    state.settings.minGapMs = Math.max(0, +$("#s-gap").value || 0);
    state.settings.verify = $("#s-verify").checked;
    const lintChanged = state.settings.lint !== $("#s-lint").checked;
    state.settings.lint = $("#s-lint").checked;
    await save();
    if (lintChanged) onGenChanged(); // ESLint findings depend on the toggle
    renderSettings();
    $("#s-status").textContent = T("saved");
    setTimeout(() => ($("#s-status").textContent = ""), 1500);
  });
  /* Every setting on this page back to what a fresh install has. Sessions, verdicts, rules, prompts and the profile
     (which live on other pages) are left alone. Saved keys and configured models go too, hence the confirmation. */
  SETTINGS_DEFAULTS = {
    provider: "",
    apiKey: "",
    model: "",
    baseUrl: "",
    minGapMs: 6500,
    maxCode: 40000,
    verify: true,
    lint: true,
    debugModel: false,
    hideDemo: false,
  };
  $("#s-reset-settings").addEventListener("click", async () => {
    if (!(await confirmDialog(T("s_reset_settings_confirm")))) return;
    const st = state.settings,
      lintChanged = st.lint !== SETTINGS_DEFAULTS.lint;
    Object.assign(st, SETTINGS_DEFAULTS, { keys: {}, models: {}, baseUrls: {}, cliPaths: {}, routes: {}, modelPool: [], defaultModelId: null });
    delete st.cliPath;
    delete st.theme; // the theme follows VS Code again
    {
      // the keys themselves are in the host's SecretStorage
      delete st.apiKey;
      delete st.keys;
      const ks = LensAI.getKeyStatus() || {};
      for (const prov of Object.keys(ks))
        if (ks[prov]) {
          const r = await window.__slSecretDelete(prov);
          if (r && !r.error) LensAI.setKeyStatus(r);
        }
      // back to the default addresses (the host keeps them; returning to a default asks nothing)
      for (const prov of Object.keys(LensAI.PROVIDERS))
        if (LensAI.PROVIDERS[prov].local || LensAI.PROVIDERS[prov].editableBase) await window.__slBaseUrlSet(prov, "");
    }
    applyTheme(hostTheme());
    await save();
    renderSettings();
    if (state.current) renderReview();
    renderList();
    if (lintChanged) onGenChanged(); // ESLint findings depend on the toggle
    $("#s-reset-settings-status").textContent = T("s_reset_settings_done");
    setTimeout(() => ($("#s-reset-settings-status").textContent = ""), 2500);
  });
  $("#s-reset-all").addEventListener("click", async () => {
    // a window shows its project's sessions (0.8.5): only those go, and what all projects share stays
    const at = await window.__slSessionScope();
    if (at && at.elsewhere > 0) {
      const n = { p: at.project, n: at.here, m: at.elsewhere, list: (at.folders || []).join(", ") };
      if (!(await confirmDialog(T(at.scope === "group" ? "s_reset_group_confirm" : "s_reset_here_confirm", n)))) return;
      await sessionStore.clear();
      Object.assign(state, { loaded: {}, revs: {}, gens: {}, current: null });
      await loadIndex();
      $("#s-reset-status").textContent = T("s_reset_here_done", { p: at.project });
      setTimeout(() => ($("#s-reset-status").textContent = ""), 2000);
      renderList();
      return;
    }
    if (!(await confirmDialog(T("s_reset_all_confirm")))) return;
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
    setTimeout(() => ($("#s-reset-status").textContent = ""), 2000);
    renderList();
  });
}

// ---------- settings: models ----------
// A model is added once (provider + model name, with its key/base URL/CLI path saved per provider),
// then every request (segment/review/verify/compress/skill) just picks one from that list — the
// routing no longer depends on which provider happens to be selected anywhere else on this page.
// Existing installs had a single active provider/model plus free-text per-task routes; lift whatever
// was actually configured (a real key, or a keyless/local provider) into the new pool, once.
export function migrateModelPool() {
  const st = state.settings;
  if (Array.isArray(st.modelPool)) return;
  st.modelPool = [];
  st.defaultModelId = null;
  const seen = new Set();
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

export function modelLabel(m) {
  const p = LensAI.PROVIDERS[m.provider] || {};
  return (m.label && m.label.trim()) || `${p.label || m.provider} — ${m.model}`;
}

export function findPoolEntry(prov, model) {
  return (state.settings.modelPool || []).find((m) => m.provider === prov && m.model === model);
}

export function setDefaultModel(id) {
  const st = state.settings,
    m = (st.modelPool || []).find((x) => x.id === id);
  if (!m) return;
  const p = LensAI.PROVIDERS[m.provider] || {};
  st.defaultModelId = id;
  st.provider = m.provider;
  st.model = m.model;
  st.baseUrl = (st.baseUrls || {})[m.provider] || p.defaultBaseUrl || "";
}

export function removeModel(id) {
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

export function defaultModelLabel() {
  const m = (state.settings.modelPool || []).find((x) => x.id === state.settings.defaultModelId);
  return m ? modelLabel(m) : T("s_models_none");
}

export function renderModelPool() {
  const pool = state.settings.modelPool || [],
    el = $("#s-model-list");
  if (!pool.length) {
    el.innerHTML = `<div class="muted">${esc(T("s_models_empty"))}</div>`;
    return;
  }
  el.innerHTML = pool
    .map(
      (
        m,
      ) => `<div class="row" data-id="${esc(m.id)}" style="justify-content:space-between;align-items:center;border:1px solid var(--rail);border-radius:6px;padding:6px 8px;margin-top:6px">
      <div><b>${esc(modelLabel(m))}</b>${m.id === state.settings.defaultModelId ? ` <span class="muted">· ${esc(T("s_models_default"))}</span>` : ""}</div>
      <div class="row" style="gap:6px;margin:0">
        ${m.id === state.settings.defaultModelId ? "" : `<button class="btn tiny ghost m-default" data-id="${esc(m.id)}">${esc(T("s_models_set_default"))}</button>`}
        <button class="btn tiny danger m-remove" data-id="${esc(m.id)}">${esc(T("s_models_remove"))}</button>
      </div></div>`,
    )
    .join("");
  el.querySelectorAll(".m-default").forEach((b) =>
    b.addEventListener("click", async () => {
      setDefaultModel(b.dataset.id);
      await save();
      renderModelPool();
      renderRoutes();
    }),
  );
  el.querySelectorAll(".m-remove").forEach((b) =>
    b.addEventListener("click", async () => {
      if (!(await confirmDialog(T("s_models_remove_confirm")))) return;
      removeModel(b.dataset.id);
      await save();
      renderModelPool();
      renderRoutes();
    }),
  );
}

// populates the "add a model" form for the chosen provider; nothing here is saved until Add is pressed
export function renderAddForm(prov) {
  const p = LensAI.PROVIDERS[prov];
  // the key itself is never shown: only whether the host has one (VS Code build)
  const saved = LensAI.hasKey(state.settings, prov),
    needsKeyHere = !p.local && !p.noKey;
  $("#s-add-key-label").textContent = T("key_label", { p: p.label }) + (needsKeyHere ? " · " + T(saved ? "key_saved" : "key_not_set") : "");
  $("#s-add-key").placeholder = saved ? T("key_keep_ph") : p.keyHint;
  $("#s-add-key").value = "";
  $("#s-add-key-del").style.display = saved && needsKeyHere ? "inline-block" : "none";
  $("#s-add-model").value = "";
  $("#s-add-model").placeholder = p.defaultModel;
  $("#s-add-model-hint").textContent = T("model_default", { m: p.defaultModel }) + (prov === "local" ? T("local_model_hint") : "");
  $("#s-add-label").value = "";
  const baseRow = $("#s-add-base-row"),
    keyRow = $("#s-add-key").closest("label");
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
    // the path is a machine-scoped VS Code setting (see package.json), not something this page can set
    $("#s-add-cli-settings").textContent = T("s_cli_open_settings");
    $("#s-add-cli-hint").textContent = T("s_cli_hint" + suf);
    $("#s-add-cli-check").textContent = T("cli_check_btn" + suf);
    $("#s-add-cli-status").textContent = "";
  }
}

export function renderRoutes() {
  const st = state.settings,
    routes = st.routes || {},
    pool = st.modelPool || [];
  const opt = (v, label, sel) => `<option value="${esc(v)}" ${sel ? "selected" : ""}>${esc(label)}</option>`;
  $("#s-routes").innerHTML = ROUTE_TASKS.map(([task, lk, sk]) => {
    const r = routes[task] || {},
      match = r.provider ? findPoolEntry(r.provider, r.model) : null;
    return `<div class="route-row" data-task="${esc(task)}" style="margin-top:8px">
        <b>${esc(T(lk))}</b> <span class="muted">${esc(T(sk))}</span>
        <select class="route-model" style="width:100%">
          ${opt("", T("route_default", { m: defaultModelLabel() }), !match)}
          ${pool.map((m) => opt(m.id, modelLabel(m), !!match && match.id === m.id)).join("")}
        </select></div>`;
  }).join("");
}

export function collectRoutes() {
  const out = {};
  $("#s-routes")
    .querySelectorAll(".route-row")
    .forEach((row) => {
      const v = row.querySelector(".route-model").value,
        task = row.dataset.task;
      if (!v) return; // "" = default, nothing to store
      const m = (state.settings.modelPool || []).find((x) => x.id === v);
      if (m) out[task] = { provider: m.provider, model: m.model };
    });
  return out;
}

// ---------- settings: everything else on this page ----------
export function renderSettings() {
  renderAddForm($("#s-add-provider").value || "anthropic");
  renderModelPool();
  renderRoutes();
  $("#s-maxcode").value = state.settings.maxCode || 40000;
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

/* ---------- settings: Statistics (0.1.142) ----------
   Two tables for the period picked: SessionLens's own requests to a model (the host's count, usage.js), by what they were
   for and the model that answered; and the agents' sessions, by model, from each session's summary (Lens.sessionSummary
   usage), by when the agent ran it. Read only while the section is open. */
const STAT_PERIODS = ["today", "7", "30", "all"];
export function statsPeriod() {
  return STAT_PERIODS.includes(state.settings.statsPeriod) ? state.settings.statsPeriod : "30";
}
// the start of the period, in ms (0: all time); today is from the local midnight
export function periodStart(period, now = Date.now()) {
  if (period === "all") return 0;
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  if (period !== "today") d.setDate(d.getDate() - (Number(period) - 1));
  return d.getTime();
}
const TASK_LABEL = {
  review: "st_task_review",
  verify: "st_task_verify",
  segment: "st_task_segment",
  compress: "st_task_compress",
  skill: "st_task_skill",
  "skill-update": "st_task_skill_update",
  suggest: "st_task_suggest",
};
const num = (n) => `<td class="n" title="${esc(T("st_full", { n: (n || 0).toLocaleString("en-US") }))}">${compact(n)}</td>`;
const tokenCells = (r) => num(r.input) + num(r.cached) + num(r.output);
/* The cost (PR 3 of Statistics): with the person's prices (sessionlens.tokenPrices, as a session's header uses them), a
   column more. A row is priced by its model (Lens.usageCost); a model with no price is "—", and so is the total then. */
const prices = () => (state.settings && state.settings.tokenPrices) || {};
const hasPrices = () => Object.keys(prices()).length > 0;
// → { cost (null: a model with no price), labels } for rows of { model, input, cached, cacheWrite, output }
export function costOf(rows) {
  let cost = 0,
    priced = true,
    counted = false;
  const labels = [],
    missing = [];
  for (const r of rows) {
    const c = Lens.usageCost({ byModel: { [r.model || ""]: r } }, prices());
    if (!c) continue; // no tokens in it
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
  if (!c.counted) return `<td class="n"></td>`; // no tokens: nothing to price
  if (c.cost === null) return `<td class="n" title="${esc(T("st_cost_missing", { m: c.missing.map((m) => m || T("st_no_model")).join(", ") }))}">—</td>`;
  return `<td class="n">${money(c.cost)}</td>`;
}
// under a table: what the cost is, or how to get one
function costNote(rows) {
  if (!hasPrices()) return `<p class="muted">${esc(T("st_cost_hint"))}</p>`;
  const l = costOf(rows).labels;
  return `<p class="muted">${esc(T("st_cost_note", { l: l.length ? " (" + l.join(", ") + ")" : "" }))}</p>`;
}
const costHead = () => (hasPrices() ? ["st_cost"] : []);
// head: the columns' strings; the ones from `numbers` on hold counts, right-aligned
function statsTable(head, numbers, rows, total) {
  const th = head.map((h, i) => `<th${i >= numbers ? ' class="n"' : ""}>${esc(T(h))}</th>`).join("");
  return `<div class="stats-wrap"><table class="stats"><tr>${th}</tr>${rows.join("")}${total}</table></div>`;
}
// SessionLens's own requests: one row per task and model, then the total
export function ownStatsHtml(res) {
  const rows = (res && Array.isArray(res.rows) && res.rows) || [];
  if (!rows.length) return `<p class="muted">${T("st_own_none")}</p>`;
  const sum = { requests: 0, counted: 0, errors: 0, input: 0, cached: 0, output: 0 };
  for (const r of rows) for (const k of Object.keys(sum)) sum[k] += r[k] || 0;
  const model = (r) => esc(((LensAI.PROVIDERS[r.provider] || {}).label || r.provider) + (r.model ? " · " + r.model : ""));
  const line = (r) =>
    `<tr><td>${esc(T(TASK_LABEL[r.task] || "st_task_other"))}</td><td>${model(r)}</td><td class="n">${r.requests}</td>${tokenCells(r)}<td class="n">${r.errors || ""}</td>${costCell([r])}</tr>`;
  const total = `<tr class="total"><td>${T("st_total")}</td><td></td><td class="n">${sum.requests}</td>${tokenCells(sum)}<td class="n">${sum.errors || ""}</td>${costCell(rows)}</tr>`;
  const notes = [
    res.first ? T("st_own_since", { d: String(res.first).slice(0, 10) }) : "",
    sum.requests - sum.counted - sum.errors > 0 ? T("st_own_uncounted", { n: sum.requests - sum.counted - sum.errors }) : "",
  ].filter(Boolean);
  return (
    statsTable(["st_task", "st_model", "st_requests", "st_input", "st_cached", "st_output", "st_errors", ...costHead()], 2, rows.map(line), total) +
    (notes.length ? `<p class="muted">${esc(notes.join(" "))}</p>` : "") +
    costNote(rows)
  );
}
/* The agents' sessions by model, from their summaries: a session with two models is in both rows, and once in the
   total. since: the start of the period (ms), by when the agent ran the session (or its import, for a transcript with
   no times). */
export function sessionStats(list, since) {
  const by = new Map();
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
export function sessionStatsHtml(st) {
  const notes = st.without ? `<p class="muted">${T("st_sessions_without", { n: st.without })}</p>` : "";
  if (!st.rows.length) return `<p class="muted">${T("st_sessions_none")}</p>` + notes;
  const line = (r) => `<tr><td>${esc(r.model || T("st_no_model"))}</td><td class="n">${r.sessions}</td>${tokenCells(r)}${costCell([r])}</tr>`;
  const total = `<tr class="total"><td>${T("st_total")}</td><td class="n">${st.total.sessions}</td>${tokenCells(st.total)}${costCell(st.rows)}</tr>`;
  return statsTable(["st_model", "st_sessions", "st_input", "st_cached", "st_output", ...costHead()], 1, st.rows.map(line), total) + notes + costNote(st.rows);
}
let statsTicket = 0;
export async function renderStats() {
  if (!$("#s-stats-d").open) return;
  const period = statsPeriod();
  $("#s-stats-period").value = period;
  const since = periodStart(period);
  scopeNote($("#s-stats-sessions"), "scope_stats");
  $("#s-stats-sessions").innerHTML = sessionStatsHtml(sessionStats(shownMetas(), since));
  const ticket = ++statsTicket;
  $("#s-stats-own").innerHTML = `<p class="muted">${T("st_loading")}</p>`;
  const res = window.__slUsageSummary ? await window.__slUsageSummary(since) : null;
  if (ticket !== statsTicket) return; // another period was picked meanwhile
  $("#s-stats-own").innerHTML = res && res.error ? `<p class="muted">${esc(res.error)}</p>` : ownStatsHtml(res);
}
