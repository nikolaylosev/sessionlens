// @ts-check
const vscode = require("vscode");
const crypto = require("crypto");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { runClaude, checkClaude, runCodex, checkCodex, runCursor, checkCursor, cursorProjectSlug, PATH_RX } = require("./cli.js");
const { cursorOutputs, transcriptId } = require("./cursor-db.js");
const CursorHooks = require("./cursor-hooks.js");
const Lens = require("./media/lens.js"); // shared with the webview: verdict(), same rules for the same data
const LensAI = require("./media/ai.js"); // shared too: the provider table and each provider's request shape
const I18N = require("./media/i18n.js");
const { claudeSubagents, claudeProjectsFor } = require("./media/claude-subagents.js"); // shared with the CLI
const { claudeOutputs } = require("./media/claude-outputs.js"); // shared with the CLI
const { withFiles } = require("./media/claude-files.js"); // shared with the CLI
const Inbox = require("./media/inbox.js"); // shared with the CLI's MCP server (exp/mcp)
const LensSpec = require("./media/spec.js"); // an inbox session's specification, as the panel takes it (0.8.23)
const LensSuggest = require("./media/suggest.js"); // the orchestrator's suggested verdicts into a session (0.1.148)
const LensReport = require("./media/report.js"); // the Report .json, as the panel exports it: an inbox item's result
const Secrets = require("./secrets.js");
const { createProviderCall, validUrl } = require("./providers.js");
const V = require("./validate.js");
const PresetWrite = require("./presetwrite.js");
const LensLint = require("./media/lint.js"); // its rule maps: an editor diagnostic → a check (0.1.158)
const LensChecks = require("./media/checks.js");
const { createStores, storeDir } = require("./stores.js");
const { withLatestState } = require("./latest-state.js");
const DevLog = require("./devlog.js");
const { createUsageLog, summarize: summarizeUsage, KEEP_MONTHS } = require("./usage.js");

// The page's own scripts (after vscode-bridge.js, inserted separately below).
const SCRIPT_FILES = [
  "lint-robot.js",
  "checks.js",
  "lens.js",
  "lint.js",
  "rules.js",
  "spec.js",
  "analyze.js",
  "report.js",
  "ai.js",
  "suggest.js",
  "segment.js",
  "dialogs.js",
  "demo-session.js",
  "app.js",
];
// Phase 5: the lint engines are not <script>s of the page. lint.js (LensLint.ensure) loads the ones a session's language
// needs, when it is analyzed; their webview URIs travel as one data-engines attribute (JSON), read by vscode-bridge.js.
// Must list every file of lint.js's ENGINE_FILES (a test checks it).
const ENGINE_SCRIPTS = [
  "vendor-eslint.js",
  "vendor-eslint-cypress.js",
  "vendor-eslint-detox.js",
  "tree-sitter.js",
  "lint-java.js",
  "lint-csharp.js",
  "lint-php.js",
  "vendor-ruff.js",
  "lint-ruff.js",
  "lint-python.js",
];
// Binary WASM assets are not <script>s — they can't go through SCRIPT_FILES/asWebviewUri-in-src-attribute
// the way the files above do. lint-java.js/lint-csharp.js/lint-python.js need their webview URIs at
// runtime (to hand to web-tree-sitter's Parser.init({ locateFile }) / Language.load()), so they travel
// the same way the open-session id already does below: as a data-attribute on <body>, read into a plain
// global by vscode-bridge.js before app.js runs (an inline <script> here would be silently blocked —
// script-src has no 'unsafe-inline'). tree-sitter.wasm (the core runtime) is shared by all three grammars.
// ruff.wasm (0.1.129) is Ruff's, the second half of the Python engine (lint-ruff.js).
const WASM_ASSETS = ["tree-sitter.wasm", "tree-sitter-java.wasm", "tree-sitter-c_sharp.wasm", "tree-sitter-php.wasm", "tree-sitter-python.wasm", "ruff.wasm"];

function buildHtml(webview, extensionUri, initialSessionId) {
  const mediaUri = vscode.Uri.joinPath(extensionUri, "media");
  const asUri = (name) => webview.asWebviewUri(vscode.Uri.joinPath(mediaUri, name)).toString();

  let html = fs.readFileSync(vscode.Uri.joinPath(mediaUri, "sidepanel.html").fsPath, "utf8");

  html = html.replace('href="styles.css"', `href="${asUri("styles.css")}"`);
  // A dedicated per-session tab shows only the Review view — no Sessions/Calibration/Rules/
  // Settings nav. The session id travels as a data-attribute (not an inline <script>, which
  // the page's CSP below blocks — script-src has no 'unsafe-inline'); vscode-bridge.js reads
  // it into window.SL_OPEN_SESSION before app.js runs. The body class hides the header (see
  // styles.css); app.js also locks show(v) to "review" whenever SL_OPEN_SESSION is set, so
  // nothing (e.g. deleting the session) can flip this tab over to another view.
  // The four WASM asset URIs (see WASM_ASSETS above) travel the same way, always — not just for
  // a session tab — since every view (including the plain sidebar) may need to run qa-java checks.
  // So do the engine scripts' URIs (ENGINE_SCRIPTS): nothing is fetched until lint.js asks for a file.
  const attr = (v) => String(v).replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  const engineUris = {};
  for (const f of ENGINE_SCRIPTS) engineUris[f] = asUri(f);
  const wasmAttrs =
    WASM_ASSETS.map((f) => `data-${f.replace(/\.wasm$/, "").replace(/[^a-z0-9]+/gi, "-")}-wasm="${asUri(f)}"`).join(" ") +
    ` data-engines="${attr(JSON.stringify(engineUris))}"` +
    (inCursor() ? " data-in-cursor" : "") + // the Source list starts at Cursor Agent there
    (dev.log ? " data-dev-log" : ""); // the page sends what it does to the developer's log (0.1.141)
  if (initialSessionId) {
    const idAttr = String(initialSessionId).replace(/"/g, "&quot;");
    html = html.replace("<body>", `<body class="sl-session" data-open-session="${idAttr}" ${wasmAttrs}>`);
  } else {
    html = html.replace("<body>", `<body ${wasmAttrs}>`);
  }
  // The bridge must load before every other script (it defines window.chrome).
  html = html.replace('<script src="i18n.js"></script>', `<script src="${asUri("vscode-bridge.js")}"></script>\n<script src="${asUri("i18n.js")}"></script>`);
  for (const f of SCRIPT_FILES) {
    html = html.replace(`<script src="${f}"></script>`, `<script src="${asUri(f)}"></script>`);
  }

  // connect-src is only the extension's own files: web-tree-sitter fetches its .wasm by webview URI (see
  // WASM_ASSETS above), and with 'none' qa-java/qa-csharp/qa-python would lose their tree-sitter checks
  // without a word. The AI providers are no longer called from here: the host makes those requests (providers.js).
  // 'wasm-unsafe-eval' is for qa-java's tree-sitter engine (media/lint-java.js): it only allows
  // WebAssembly.compile()/instantiate(), not eval()/new Function() — a much narrower grant than
  // 'unsafe-eval', which the ESLint bundles deliberately avoid needing at all (see their
  // meta.schema = false patch in lint.js's header comment). Without it, WebAssembly is blocked
  // from loading in this webview entirely, same as any other CSP-restricted page.
  const csp = [
    "default-src 'none'",
    `img-src ${webview.cspSource} data:`,
    `style-src ${webview.cspSource} 'unsafe-inline'`,
    `script-src ${webview.cspSource} 'wasm-unsafe-eval'`,
    `connect-src ${webview.cspSource}`,
  ].join("; ");
  html = html.replace("<head>", `<head>\n<meta http-equiv="Content-Security-Policy" content="${csp}">`);

  return html;
}

/* The host's own strings are English whatever the language of VS Code, like the panel (0.1.110: the Russian
   translation of the host was removed; half a Russian window around an English panel read worse than English).
   t() fills {0}, {1}… as vscode.l10n.t did, so the calls stay as they are. */
const fmt = (message, args) => String(message).replace(/\{(\d+)\}/g, (m, i) => (args[i] !== undefined ? String(args[i]) : m));
// an existing skill read to be updated (open:skill-folder): its text files only, and not too much of them
const SKILL_READ_FILES = 80,
  SKILL_READ_BYTES = 1500000,
  SKILL_TEXT_RX = /\.(?:md|markdown|txt|sh|bash|mjs|cjs|js|ts|py|json|ya?ml)$/i;
function t(message, ...args) {
  return fmt(message, args);
}
const COUNT_FORMS = {
  finding: { one: "{0} finding", other: "{0} findings" },
  verdict: { one: "{0} verdict", other: "{0} verdicts" },
  hidden: { one: "{0} hidden by calibration", other: "{0} hidden by calibration" },
};
function countLabel(n, kind) {
  const forms = COUNT_FORMS[kind];
  return fmt(n === 1 ? forms.one : forms.other, [n]);
}
// what the tree, Open session… and a tab's title show for a session: its name, or the task id (Lens.displayName)
/* The date is the one the Sessions tree groups by (0.1.124): when the agent ran the session, or when it was imported for
   a transcript with no times, as the local day. Until 0.1.124 it was the import's, so a session imported today that ran
   last week sat under "Earlier" with today's date. */
// "1 session", "2 sessions": a count in the host's log (0.1.159; it said "session(s)")
const counted = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
function describeSession(s) {
  const n = s.findingsCount || 0,
    done = s.verdictsCount || 0;
  const date = localDay(sessionTime(s));
  const bits = [s.profile, countLabel(n, "finding")];
  // 0.1.116: a green session can still have findings an "off" check hides; the colour alone would say "nothing"
  if (s.hiddenCount) bits.push(countLabel(s.hiddenCount, "hidden"));
  if (done) bits.push(countLabel(done, "verdict"));
  if (date) bits.push(date);
  return bits.filter(Boolean).join(" · ");
}
const cliMovedText = () =>
  t("SessionLens: the path to the CLI you entered in the panel is now a setting (sessionlens.claudeCliPath / sessionlens.codexCliPath).");

/* Phase 3: what a webview must not decide on its own. The CLI paths are machine-scoped VS Code settings
   (package.json: a workspace's .vscode/settings.json cannot set them); the address of a local server or of Qwen
   lives in HOST_BASE_KEY, which no storage message can read or write, and changes only after the person confirms it
   in a VS Code dialog (baseurl:set). */
const CONFIG = "sessionlens";
const CLI_SETTINGS = { claude: "claudeCliPath", codex: "codexCliPath", cursor: "cursorCliPath" };
const HOST_BASE_KEY = "hostBaseUrls";
const BASEURL_PROVIDERS = Object.keys(LensAI.PROVIDERS).filter((n) => LensAI.PROVIDERS[n].local || LensAI.PROVIDERS[n].editableBase);
const HTTP_PROVIDERS = Object.keys(LensAI.PROVIDERS).filter((n) => !LensAI.PROVIDERS[n].cli);
function cliPathFor(kind) {
  try {
    return String(vscode.workspace.getConfiguration(CONFIG).get(CLI_SETTINGS[kind]) || "").trim();
  } catch {
    return "";
  }
}
/* The variables the Claude Code extension starts `claude` with, from its claudeCode.environmentVariables
   ([{name, value}]), so SessionLens signs in to the same Claude as the Claude Code panel (0.1.149): an editor profile
   that sets CLAUDE_CONFIG_DIR there ran our `claude` on ~/.claude, the person's other account. The user's (or the
   profile's) value only, never a workspace's: a repository's .vscode/settings.json could point CLAUDE_CONFIG_DIR at a
   folder of its own, whose settings run commands (hooks, apiKeyHelper). */
function claudeEnv() {
  /** @type {Record<string, string>} */
  const env = {};
  try {
    const got = vscode.workspace.getConfiguration("claudeCode").inspect("environmentVariables");
    const list = got && got.globalValue;
    if (Array.isArray(list)) for (const e of list) if (e && typeof e.name === "string" && typeof e.value === "string") env[e.name] = e.value;
  } catch {
    /* no such setting */
  }
  return env;
}
const sameUrl = (a, b) =>
  String(a || "")
    .trim()
    .replace(/\/+$/, "") ===
  String(b || "")
    .trim()
    .replace(/\/+$/, "");
// "" = the provider's default address
function normBaseUrl(prov, url) {
  const u = validUrl(url);
  return !u || sameUrl(u, LensAI.PROVIDERS[prov].defaultBaseUrl) ? "" : u;
}
// settings as a webview may write them: no CLI paths, no local/Qwen address (those are the host's)
function stripHostOwned(settings) {
  if (!settings || typeof settings !== "object") return settings;
  const out = Object.assign({}, settings);
  delete out.cliPath;
  delete out.cliPaths;
  if (out.baseUrls && typeof out.baseUrls === "object") {
    out.baseUrls = Object.assign({}, out.baseUrls);
    for (const p of BASEURL_PROVIDERS) delete out.baseUrls[p];
  }
  return out;
}

/* Phase 6: five settings live in VS Code Settings (package.json contributes.configuration, scope "application":
   Settings Sync carries them, a workspace's .vscode/settings.json cannot change them). The panel keeps reading and
   writing them as part of `settings` (app.js does not know about VS Code settings): storage:get lays the configured
   values over the stored ones, storage:set writes them into the configuration and keeps them out of globalState.
   Whether a value is set at all matters (media/ai.js gives a local server other defaults when minGapMs/maxCode are
   missing), so a value stays unset until the panel or the person sets one, and one that was set stays set, even when
   it equals the default. Numbers are rounded and kept inside the range package.json declares. */
const CONFIG_SETTINGS = {
  minGapMs: { min: 0, max: 600000 },
  maxCode: { min: 1000, max: 2000000 },
  verify: { bool: true },
  lint: { bool: true },
  rulesTarget: { values: ["claude", "codex", "cursor", "both"] },
};
// → the value to use, or undefined when it cannot be one
function normConfigValue(key, v) {
  const spec = CONFIG_SETTINGS[key];
  if (spec.bool) return typeof v === "boolean" ? v : undefined;
  if (spec.values) return spec.values.includes(v) ? v : undefined;
  if (typeof v !== "number" || !Number.isFinite(v)) return undefined;
  return Math.min(spec.max, Math.max(spec.min, Math.round(v)));
}
// the values set in the user's settings (never the workspace's: the scope already ignores those)
function configuredSettings(logBad) {
  const out = {};
  let cfg;
  try {
    cfg = vscode.workspace.getConfiguration(CONFIG);
  } catch {
    return out;
  }
  for (const k of Object.keys(CONFIG_SETTINGS)) {
    let v;
    try {
      const i = cfg.inspect(k);
      v = i ? i.globalValue : undefined;
    } catch {
      v = undefined;
    }
    if (v === undefined) continue;
    const n = normConfigValue(k, v);
    if (n === v) out[k] = v;
    else if (n !== undefined) {
      out[k] = n;
      if (logBad) host.log(`sessionlens.${k} is outside its range; ${n} is used`);
    } else if (logBad) host.log(`sessionlens.${k} has a value SessionLens does not accept; the default is used`);
  }
  return out;
}
/* storage:set: writes the configuration keys the panel changed. → the keys that could not be written (they stay in
   globalState so nothing is lost; the next save tries again). */
/* known: what the writing page last saw of these settings (its storage:get, or its own last write), updated here. The
   page sends all five with every save, so a value it did not change is the one it saw: written back, it would undo an
   edit of settings.json whose refresh has not reached the page yet. Such a value is not written. */
async function writeConfigSettings(settings, known) {
  const failed = [];
  if (!settings || typeof settings !== "object") return failed;
  const cfg = vscode.workspace.getConfiguration(CONFIG);
  for (const k of Object.keys(CONFIG_SETTINGS)) {
    if (!(k in settings)) continue;
    const v = normConfigValue(k, settings[k]);
    if (v === undefined) continue; // not a usable value: dropped, the default applies
    if (known && Object.prototype.hasOwnProperty.call(known, k) && known[k] === v) continue; // unchanged by the page
    let cur;
    try {
      const i = cfg.inspect(k);
      cur = i ? i.globalValue : undefined;
    } catch {
      cur = undefined;
    }
    if (cur !== v) {
      try {
        await cfg.update(k, v, vscode.ConfigurationTarget.Global);
      } catch (e) {
        failed.push(k);
        host.log(`could not write the setting sessionlens.${k}: ` + String((e && e.message) || e));
        continue; // kept in globalState; the next save tries again
      }
    }
    if (known) known[k] = v;
  }
  return failed;
}
function withoutConfigSettings(settings, keep = []) {
  if (!settings || typeof settings !== "object") return settings;
  const out = Object.assign({}, settings);
  for (const k of Object.keys(CONFIG_SETTINGS)) if (!keep.includes(k)) delete out[k];
  return out;
}
/* 0.1.130: the person's prices per million tokens, for a session's cost (Lens.usageCost). Only in settings.json (an
   object the Settings page cannot edit as a field); the page reads them with its settings and never writes them. */
function tokenPrices() {
  try {
    return Lens.normPrices(vscode.workspace.getConfiguration(CONFIG).get("tokenPrices"));
  } catch {
    return {};
  }
}

// ESLint on or off as the next analysis will see it (migrateSessions computes the gen with it)
function lintEnabled(stored) {
  const c = configuredSettings(false);
  return "lint" in c ? c.lint : !(stored && stored.lint === false);
}

// Every open webview (the sidebar + every session tab) — kept so a write from one can refresh
// all the others straight away, not just when a hidden one becomes visible again.
const activeWebviews = new Set();
/* What changed decides what a page re-reads (phase 4): { scope: "keys" } settings and other small keys,
   { scope: "session", sessionId, meta } one session (meta null: deleted), { scope: "index" } the whole list,
   { scope: "projects" } the window shows other projects' sessions than before (the sidebar's lists),
   { scope: "focus" } the page became visible again (keys and list). */
function broadcastRefresh(except, what = { scope: "keys" }) {
  if (what.meta) what = Object.assign({}, what, { meta: forPage(what.meta) });
  for (const w of activeWebviews) {
    if (w === except) continue;
    try {
      w.postMessage(Object.assign({ __slRefresh: true }, what));
    } catch (e) {
      activeWebviews.delete(w);
    } // a stale/disposed reference — drop it, keep going for the rest
  }
}

// Where to point the "choose a transcript" dialog: one level *inside* ~/.claude or ~/.codex, not at
// the home folder. Both are dot-folders that native open dialogs hide by default (and, on desktop
// VS Code, there is no API to ask the dialog to reveal them — see microsoft/vscode#160351) — but
// only that outer folder is hidden. Once the dialog opens already inside it, every session file and
// project/date subfolder underneath is a perfectly ordinary, visible entry.
// `source` is what the Source list above Profile says, or for Import again the session's agent (app.js):
// "claude" or "codex" go straight to that folder (or the home folder if it turns out not to exist);
// "cursor" goes to ~/.cursor/projects, one folder per workspace, so a transcript of another workspace is a click away
// (until 0.1.125 it went straight into this workspace's agent-transcripts, and there was no way up from there);
// anything else ("somewhere else", or no source at all) goes to the home folder, same as a plain
// "Choose file" always did — the person is browsing for it themselves, not being pointed anywhere.
function guessTranscriptDefaultUri(source) {
  const home = os.homedir();
  // Claude Code: the projects folder of the config with this workspace's newest session (CLAUDE_CONFIG_DIR, ~/.claude-*)
  const here = (vscode.workspace.workspaceFolders || []).filter((f) => f.uri && f.uri.scheme === "file").map((f) => f.uri.fsPath);
  const wanted =
    source === "codex"
      ? path.join(home, ".codex", "sessions")
      : source === "claude"
        ? claudeProjectsFor(home, Object.assign({}, process.env, claudeEnv()), here)
        : source === "cursor"
          ? path.join(home, ".cursor", "projects")
          : null;
  return vscode.Uri.file(wanted && isDir(wanted) ? wanted : home);
}

function isDir(p) {
  try {
    return fs.statSync(p).isDirectory();
  } catch {
    return false;
  }
}

// API keys (phase 2): SecretStorage + host-side provider calls. Set up in activate(); `ready` is the one-time
// migration of keys out of globalState, which every storage/secret/AI message waits for, so no webview can
// read settings before the keys are gone from them. Activation itself does not wait (a keychain can be slow).
/** @typedef {{ secrets: any, call: any, ready: Promise<any>, store: any, storeOpen: boolean, log: (m: string) => void }} HostBase */
/** @type {HostBase & { usage?: ReturnType<typeof createUsageLog>, output?: any }} */
const host = { secrets: null, call: null, ready: Promise.resolve(), store: null, storeOpen: false, log: (m) => console.warn("SessionLens: " + m) };

// Moves keys out of globalState.settings into SecretStorage. Idempotent; on a keychain failure the keys stay
// where they are (and still work, see Secrets.resolveKey) until the next start.
/* Moves what the panel used to own into the host (phase 3): the CLI paths into the machine-scoped settings, the
   local/Qwen addresses into HOST_BASE_KEY. Existing data, so no confirmation. Idempotent; a setting that could not be
   written leaves the old field where it is, for the next start. */
async function migrateHostOwned(context) {
  const st = context.globalState.get("settings");
  if (!st || typeof st !== "object") return;
  const next = Object.assign({}, st);
  let changed = false;

  const cliPaths = st.cliPaths && typeof st.cliPaths === "object" ? st.cliPaths : {};
  const wanted = { claude: cliPaths.claudecli || st.cliPath || "", codex: cliPaths.codexcli || "" };
  let moved = false,
    failed = false;
  for (const kind of Object.keys(CLI_SETTINGS)) {
    const v = String(wanted[kind] || "").trim();
    if (!v) continue;
    if (!PATH_RX.test(v)) {
      host.log(`not moving the ${kind} CLI path to the settings: it has characters the CLI launcher refuses`);
      continue;
    }
    try {
      const cfg = vscode.workspace.getConfiguration(CONFIG);
      const i = cfg.inspect(CLI_SETTINGS[kind]);
      if (i && i.globalValue !== undefined) continue; // the person already set it: theirs wins
      await cfg.update(CLI_SETTINGS[kind], v, vscode.ConfigurationTarget.Global);
      moved = true;
    } catch (e) {
      failed = true;
      host.log(`could not move the ${kind} CLI path to the settings: ` + String((e && e.message) || e));
    }
  }
  if (!failed && ("cliPath" in st || "cliPaths" in st)) {
    delete next.cliPath;
    delete next.cliPaths;
    changed = true;
  }

  const hb = Object.assign({}, context.globalState.get(HOST_BASE_KEY) || {});
  let hbChanged = false;
  const urls = st.baseUrls && typeof st.baseUrls === "object" ? st.baseUrls : {};
  for (const prov of BASEURL_PROVIDERS) {
    const u = urls[prov] || (st.provider === prov ? st.baseUrl : "");
    if (hb[prov] === undefined && u) {
      hb[prov] = normBaseUrl(prov, u);
      hbChanged = true;
    }
    if (prov in urls) {
      next.baseUrls = Object.assign({}, next.baseUrls);
      delete next.baseUrls[prov];
      changed = true;
    }
  }
  if (hbChanged) await context.globalState.update(HOST_BASE_KEY, hb);
  if (changed) await context.globalState.update("settings", next);
  if (moved) vscode.window.showInformationMessage(cliMovedText());
}

/* Phase 6: the five CONFIG_SETTINGS move from globalState.settings into the user's VS Code settings. Existing data,
   so no confirmation. A value the person already set in Settings wins. A field is removed from globalState only after
   its value is in the configuration (or the configuration already had one); on a failure it stays for the next start.
   A value that cannot be used (wrong type) is dropped: the panel ignored it before too. Idempotent. */
async function migrateSettingsToConfig(context) {
  const st = context.globalState.get("settings");
  if (!st || typeof st !== "object") return;
  const present = Object.keys(CONFIG_SETTINGS).filter((k) => k in st);
  if (!present.length) return;
  const cfg = vscode.workspace.getConfiguration(CONFIG);
  const next = Object.assign({}, st);
  const moved = [],
    theirs = [],
    dropped = [],
    failed = [];
  for (const k of present) {
    const v = normConfigValue(k, st[k]);
    let cur;
    try {
      const i = cfg.inspect(k);
      cur = i ? i.globalValue : undefined;
    } catch {
      cur = undefined;
    }
    if (cur !== undefined) {
      delete next[k];
      theirs.push(k);
      continue;
    }
    if (v === undefined) {
      delete next[k];
      dropped.push(k);
      continue;
    }
    try {
      await cfg.update(k, v, vscode.ConfigurationTarget.Global);
      delete next[k];
      moved.push(k);
    } catch (e) {
      failed.push(k);
      host.log(`migration: could not move ${k} to the setting sessionlens.${k}: ` + String((e && e.message) || e));
    }
  }
  await context.globalState.update("settings", next);
  const list = (a) => a.map((k) => "sessionlens." + k).join(", ");
  host.log(
    "migration: panel settings to VS Code settings:" +
      (moved.length ? ` moved ${list(moved)};` : "") +
      (theirs.length ? ` already set in Settings, kept: ${list(theirs)};` : "") +
      (dropped.length ? ` unusable value dropped: ${list(dropped)};` : "") +
      (failed.length ? ` not moved yet: ${list(failed)} (next start tries again)` : ""),
  );
}

/* Phase 4: sessions move from globalState["sessions"] into files (store.js). Idempotent. storageVersion is set only
   after every session was written and read back; until then the old key stays and the next start tries again,
   skipping a session whose file was changed since (rev > 1). The key is removed last. */
async function migrateSessions(context, store) {
  const log = host.log;
  const version = context.globalState.get("storageVersion") || 0;
  const old = context.globalState.get("sessions");
  if (version < 2) {
    const ids = old && typeof old === "object" && !Array.isArray(old) ? Object.keys(old) : [];
    if (ids.length) {
      const t0 = Date.now();
      const st = context.globalState.get("settings") || {};
      const gen = Lens.analysisGen({
        ruleOverrides: context.globalState.get("ruleOverrides") || {},
        lint: lintEnabled(st),
        epoch: context.globalState.get("analysisEpoch") || 0,
      });
      let moved = 0,
        skipped = 0,
        bytes = 0,
        order = 0;
      const work = async (progress) => {
        for (const id of ids) {
          order++;
          const s = old[id];
          if (!s || typeof s !== "object" || typeof s.id !== "string") {
            log(`migration: skipped an entry that is not a session: ${String(id).slice(0, 60)}`);
            skipped++;
            continue;
          }
          if (s.id !== id) log(`migration: session stored under "${String(id).slice(0, 60)}" has id "${String(s.id).slice(0, 60)}"; the id inside is kept`);
          const cur = store.meta(s.id);
          if (cur && cur.rev > 1) {
            log(`migration: ${s.id} was changed after an earlier, unfinished migration; kept as it is`);
            skipped++;
            continue;
          }
          await store.put(s, { rev: 1, order, analyzedGen: gen });
          const back = await store.get(s.id);
          if (!back || JSON.stringify(back.session) !== JSON.stringify(s)) throw new Error(`session ${s.id} reads back different from what was written`);
          bytes += back.meta.size;
          moved++;
          if (progress) progress.report({ message: `${moved}/${ids.length}` });
        }
      };
      if (ids.length > 20 && vscode.window.withProgress)
        await vscode.window.withProgress(
          { location: vscode.ProgressLocation ? vscode.ProgressLocation.Window : 10, title: t("SessionLens: moving sessions to files") },
          work,
        );
      else await work(null);
      log(
        `migration: ${counted(moved, "session")}, ${Math.round(bytes / 1024)} KB, moved from globalState to ${store.dir} in ${Date.now() - t0} ms` +
          (skipped ? `; ${skipped} skipped` : ""),
      );
    }
    await context.globalState.update("storageVersion", 2);
  }
  if (context.globalState.get("sessions") !== undefined) await context.globalState.update("sessions", undefined);
}

async function migrateSecrets(context) {
  const settings = context.globalState.get("settings");
  const r = await Secrets.extractSecrets(settings, host.secrets, LensAI.PROVIDERS, (m) => host.log(String(m).replace(/^SessionLens: /, "")));
  if (r.error) {
    host.log("could not move API keys to SecretStorage yet: " + String((r.error && r.error.message) || r.error));
    return;
  }
  if (r.changed) await context.globalState.update("settings", r.settings);
}

/* Phase 6: a failed CLI run or check in the Output channel: which CLI, the error code and how long it took. The
   message is added only where it cannot hold model output or the prompt (a path, a timeout in seconds). */
const CLI_LOG_MESSAGE = new Set(["notfound", "timeout"]);
async function logCli(kind, what, fn) {
  const t0 = Date.now();
  const r = await fn();
  const ms = Date.now() - t0;
  try {
    if (r && r.error) {
      const code = String(r.error.code || "failed").slice(0, 40);
      const extra = CLI_LOG_MESSAGE.has(code) && r.error.message ? ` (${String(r.error.message).slice(0, 200)})` : "";
      host.log(`${kind} CLI ${what} failed after ${ms} ms: ${code}${extra}`);
    } else if (what === "check" && r && r.installed === false) {
      host.log(`${kind} CLI not found: ${String(r.cmd || "").slice(0, 200)} (${ms} ms)`);
    }
    // Cursor keeps a copy of every request; cli.js removes it after the run and says whether it could (0.1.121)
    if (r && r.traces === "failed") host.log(`${kind} CLI: could not remove Cursor's copy of the request from ~/.cursor`);
    else if (r && r.traces === "none" && !r.error) host.log(`${kind} CLI: found no copy of the request in ~/.cursor to remove`);
  } catch {
    /* logging never breaks a reply */
  }
  return r;
}

// Shared by the sidebar view and every per-session editor-tab panel: all of them read/write
// the same context.globalState, so a verdict set in one place is visible to the others.
// Returns { dispose } — the caller runs it when the view/tab goes away, to abort its in-flight AI requests.
function wireMessages(
  context,
  webview,
  { onOpenSession, onClose, onReady, where = "" } = /** @type {{ onOpenSession?: Function, onClose?: Function, onReady?: Function, where?: string }} */ ({}),
) {
  const inflight = new Set(); // AbortControllers of this webview's pending ai:call requests
  let gone = false; // the view or tab is closed: an ai:call that was still waiting for host.ready never starts (0.1.124)
  let knownConfig = null; // the five VS Code settings as this page last saw them (writeConfigSettings); null: not read yet
  const keyStatus = () => Secrets.keyStatus(host.secrets, context.globalState.get("settings"), LensAI.PROVIDERS);
  const vctx = {
    httpProviders: HTTP_PROVIDERS,
    keyProviders: Secrets.keyProviders(LensAI.PROVIDERS),
    baseUrlProviders: BASEURL_PROVIDERS,
    // before the store is open the handler checks again after host.ready
    sessionExists: (id) => !host.storeOpen || host.store.has(id),
    profiles: [...Lens.PROFILES, ...Object.keys(Lens.ALIAS || {})],
  };
  webview.onDidReceiveMessage(async (msg) => {
    if (!msg || !msg.__sl) return;
    // the tab may have been closed while a request was running; its reply has nowhere to go
    const reply = (result) => {
      try {
        webview.postMessage({ __slReply: true, id: msg.id, result });
      } catch (e) {
        /* disposed */
      }
    };
    // every message is checked before anything happens, as if an attacker had written it (see validate.js)
    const bad = V.validate(msg.type, msg.payload, vctx);
    if (bad) {
      host.log(`refused ${String(msg.type).slice(0, 40)}: ${bad}`);
      reply({ error: "SessionLens: " + bad });
      return;
    }
    try {
      if (msg.type === "storage:get") {
        await host.ready;
        const out = {};
        for (const k of msg.payload.keys) out[k] = context.globalState.get(k);
        if (out.settings) {
          out.settings = Secrets.stripSecrets(out.settings); // keys never reach a webview
          // the local/Qwen addresses are the host's; the panel gets them to show in its form
          const hb = context.globalState.get(HOST_BASE_KEY) || {};
          const shown = {};
          for (const p of BASEURL_PROVIDERS) if (hb[p]) shown[p] = hb[p];
          if (Object.keys(shown).length) out.settings.baseUrls = Object.assign({}, out.settings.baseUrls, shown);
        }
        if (msg.payload.keys.includes("settings")) {
          // the five VS Code settings (phase 6) over whatever the panel stored before
          const conf = configuredSettings(false);
          knownConfig = Object.assign({}, conf);
          if (Object.keys(conf).length) out.settings = Object.assign({}, out.settings || {}, conf);
          // the person's prices, read only (0.1.130); none set: nothing added, as for the settings above
          const prices = tokenPrices();
          if (Object.keys(prices).length) out.settings = Object.assign({}, out.settings || {}, { tokenPrices: prices });
        }
        reply(out);
      } else if (msg.type === "storage:set") {
        await host.ready;
        const values = Object.assign({}, msg.payload.values);
        if (dev.log) devStorage(context, where, values);
        if (values.settings) values.settings = stripHostOwned(values.settings); // CLI paths and addresses: never from a webview
        if (values.settings && typeof values.settings === "object") {
          values.settings = Object.assign({}, values.settings);
          delete values.settings.tokenPrices; // the setting's, read only (0.1.130)
        }
        // the five VS Code settings (phase 6) go to the configuration; only what could not be written stays here
        if (values.settings) values.settings = withoutConfigSettings(values.settings, await writeConfigSettings(values.settings, knownConfig));
        // A settings object that still carries a key (old data from before phase 2) has it moved to SecretStorage
        // before it is written. If that fails, it is written as is: losing the key would be worse.
        if (Secrets.hasSecretFields(values.settings)) {
          const r = await Secrets.extractSecrets(values.settings, host.secrets, LensAI.PROVIDERS, (m) => host.log(String(m).replace(/^SessionLens: /, "")));
          if (r.error) host.log("could not move an API key to SecretStorage: " + String((r.error && r.error.message) || r.error));
          else values.settings = r.settings;
        }
        for (const [k, v] of Object.entries(values)) {
          await context.globalState.update(k, v);
        }
        reply(true);
        broadcastRefresh(webview, { scope: "keys" }); // settings, rules and the other small keys; sessions have their own messages
        if ("external" in values) writeVerdictCounts(); // verdicts imported without a session count too
      } else if (msg.type === "session:list") {
        await host.ready;
        reply({ items: host.store.list().map(forPage), project: narrowed() ? scopeName() : "" });
      } else if (msg.type === "session:get") {
        await host.ready;
        const r = await host.store.get(msg.payload.id);
        reply(r ? Object.assign({}, r, { meta: forPage(r.meta) }) : { error: "SessionLens: no such session" });
      } else if (msg.type === "session:put") {
        await host.ready;
        const p = msg.payload,
          id = p.session.id;
        // the sidebar's background re-analysis leaves a session that is open in a tab to that tab
        if (p.background && sessionPanels.has(id)) {
          reply({ skipped: true });
          return;
        }
        // whether the person marked it reviewed or took that back, for the developer's log
        const was = dev.log ? host.store.list().find((m) => m.id === id) : null;
        /* the project it came in with (0.8.5): a page does not know the folder, so a session new here gets the one open,
           and a later save of it keeps the one it has */
        if (!p.session.folder && id !== DEMO_ID) {
          const folder = host.store.has(id) ? host.store.meta(id).folder : toHome(openFolders()[0] || "");
          if (folder) p.session.folder = folder;
        }
        const r = await host.store.put(p.session, { baseRev: p.baseRev, analyzedGen: p.analyzedGen });
        reply(r.ok ? { ok: true, rev: r.rev, meta: forPage(r.meta) } : r);
        if (r.ok) {
          if (diag.sub && !p.background) scheduleDiagnostics();
          if (was && !!was.reviewed !== !!p.session.reviewed) devWrite("reviewed", devSessionRef(p.session, { reviewed: !!p.session.reviewed }));
          broadcastRefresh(webview, { scope: "session", sessionId: id, meta: r.meta });
          if (sessionsTreeProvider) sessionsTreeProvider.refresh();
          writeVerdictCounts();
          writeInboxResult(p.session, !!(r.meta && r.meta.analyzedGen));
          const panel = sessionPanels.get(id);
          if (panel) {
            try {
              panel.title = Lens.displayName(r.meta) || "SessionLens";
            } catch {
              /* disposed */
            }
          }
        }
      } else if (msg.type === "session:delete") {
        await host.ready;
        const gone = await host.store.get(msg.payload.id).catch(() => null);
        await host.store.delete(msg.payload.id);
        devWrite("delete", gone && gone.session ? devSessionRef(gone.session) : { session: msg.payload.id });
        if (gone && gone.session) writeInboxResult(gone.session, false, "deleted");
        reply({ ok: true });
        // the badge counts the newest session there is (0.1.159: it kept a deleted one's); no editor change to wait for
        if (diag.sub) scheduleDiagnostics(0);
        writeVerdictCounts();
        broadcastRefresh(webview, { scope: "session", sessionId: msg.payload.id, meta: null });
        if (sessionsTreeProvider) sessionsTreeProvider.refresh();
      } else if (msg.type === "projects:all") {
        reply(true);
        await setAllProjects(true);
      } else if (msg.type === "session:scope") {
        await host.ready;
        reply(sessionScope());
      } else if (msg.type === "session:clear") {
        await host.ready;
        // what the window shows, as the question said: other projects' sessions stay (0.8.5; until then all went)
        const going = visibleSessions();
        // the orchestrator's sessions are in their group (a person may move one out: then it keeps its last state)
        const gone = [];
        for (const m of going.filter((x) => x.group === INBOX_GROUP)) gone.push(await host.store.get(m.id).catch(() => null));
        const kept = host.store.list().length - going.length;
        for (const m of going) await host.store.delete(m.id);
        devWrite("clear", { sessions: going.length, fromOrchestrator: gone.length, kept });
        for (const g of gone) if (g && g.session) writeInboxResult(g.session, false, "deleted");
        reply({ ok: true });
        if (diag.sub) scheduleDiagnostics(0);
        writeVerdictCounts();
        broadcastRefresh(webview, { scope: "index" });
        if (sessionsTreeProvider) sessionsTreeProvider.refresh();
      } else if (msg.type === "secret:status") {
        await host.ready;
        reply(await keyStatus());
      } else if (msg.type === "secret:set" || msg.type === "secret:delete") {
        await host.ready;
        const prov = msg.payload && msg.payload.provider;
        if (msg.type === "secret:set") await host.secrets.set(prov, msg.payload.key);
        else {
          await host.secrets.delete(prov);
          // a key the migration could not move yet would otherwise still count as saved
          const st = context.globalState.get("settings");
          if (st && Secrets.collectKeys(st, LensAI.PROVIDERS)[prov]) {
            const keys = Object.assign({}, st.keys || {});
            delete keys[prov];
            const next = Object.assign({}, st, { keys });
            if ((LensAI.PROVIDERS[st.provider] ? st.provider : "anthropic") === prov) delete next.apiKey;
            await context.globalState.update("settings", next);
          }
        }
        reply(await keyStatus());
        broadcastRefresh(webview, { scope: "keys" }); // the other views/tabs re-read the status (this one updates from the reply)
      } else if (msg.type === "baseurl:set") {
        await host.ready;
        const prov = msg.payload.provider,
          p = LensAI.PROVIDERS[prov];
        const url = normBaseUrl(prov, msg.payload.url);
        if (msg.payload.url.trim() && !url && !sameUrl(msg.payload.url, p.defaultBaseUrl)) {
          reply({ error: "SessionLens: not a valid http(s) address" });
          return;
        }
        const hb = Object.assign({}, context.globalState.get(HOST_BASE_KEY) || {});
        if (!sameUrl(hb[prov] || "", url)) {
          // back to the built-in default needs no question; any other address does
          if (url) {
            const withKey = !p.local && !p.noKey && !!(await keyStatus())[prov];
            const yes = t("Use this address");
            const pick = await vscode.window.showWarningMessage(
              t("SessionLens: send {0} requests to {1}?", p.label || prov, url),
              { modal: true, detail: withKey ? t("Your saved {0} API key will be sent to this address with every request.", p.label || prov) : undefined },
              yes,
            );
            if (pick !== yes) {
              reply({ ok: false, cancelled: true });
              return;
            }
          }
          hb[prov] = url;
          await context.globalState.update(HOST_BASE_KEY, hb);
          broadcastRefresh(webview, { scope: "keys" });
        }
        reply({ ok: true, url: url || p.defaultBaseUrl || "" });
      } else if (msg.type === "ai:call") {
        await host.ready;
        if (gone) return; // closed meanwhile: nobody would read the reply, and a local request has no time limit
        const ctl = new AbortController();
        inflight.add(ctl);
        try {
          const t0 = Date.now();
          const r = await host.call(Object.assign({}, msg.payload), ctl.signal);
          reply(r);
          recordUsage(msg.payload.provider, msg.payload, r, t0);
          devModel("model", where, msg.payload, r, t0);
        } finally {
          inflight.delete(ctl);
        }
      } else if (msg.type === "clipboard:write") {
        await vscode.env.clipboard.writeText(msg.payload.text);
        reply(true);
      } else if (msg.type === "save:file") {
        // only a file name is taken from the panel; the dialog starts in the workspace (or the home folder)
        const folders = vscode.workspace.workspaceFolders;
        const dir = (folders && folders.length && folders[0].uri) || vscode.Uri.file(os.homedir());
        const uri = await vscode.window.showSaveDialog({ defaultUri: vscode.Uri.joinPath(dir, V.safeBasename(msg.payload.name)) });
        if (uri) {
          await vscode.workspace.fs.writeFile(uri, Buffer.from(msg.payload.content, "utf8"));
          vscode.window.showInformationMessage(t("SessionLens: saved to {0}", uri.fsPath));
        }
        reply(!!uri);
      } else if (msg.type === "diag:topics") {
        reply(diag.last);
      } else if (msg.type === "project:manifests") {
        reply(await projectManifests(msg.payload.dir));
      } else if (msg.type === "write:project") {
        reply(await writeToProject(context, msg.payload));
      } else if (msg.type === "save:folder-files") {
        const picked = await vscode.window.showOpenDialog({ canSelectFolders: true, canSelectFiles: false, canSelectMany: false, openLabel: t("Save here") });
        if (!picked || !picked.length) {
          reply(false);
          return;
        }
        // Nested under skills/, not dropped straight into the picked folder: this is the shared path a
        // generated CLAUDE.md/AGENTS.md stub points at (see skillStubPath in app.js) — pick your project
        // root here and the two stay in sync without you having to edit either by hand.
        // skillName and every path were checked by validate.js (whitelisted characters, no .., backslash, colon, reserved names);
        // the resolved target is checked once more before anything is written
        const name = msg.payload.skillName || "generated-skill";
        const root = vscode.Uri.joinPath(picked[0], "skills", name);
        /* the skill's history (skill-history/…, 0.1.141) goes outside the skill, to .sessionlens/skill-history/<name>/
           of the same folder: for people, and out of what an agent loads with the skill */
        const history = vscode.Uri.joinPath(picked[0], ".sessionlens", "skill-history", name);
        const targets = msg.payload.files.map((f) => {
          const h = /^skill-history\//.test(f.path);
          const base = h ? history : root;
          return { f, base, uri: vscode.Uri.joinPath(base, ...(h ? f.path.slice("skill-history/".length) : f.path).split("/")) };
        });
        if (
          !V.isInside(picked[0].fsPath, root.fsPath) ||
          !V.isInside(picked[0].fsPath, history.fsPath) ||
          targets.some((t) => !V.isInside(t.base.fsPath, t.uri.fsPath))
        ) {
          reply({ error: "SessionLens: a file would land outside the skill folder" });
          return;
        }
        for (const { f, uri: fileUri } of targets) {
          const dirUri = vscode.Uri.joinPath(fileUri, "..");
          await vscode.workspace.fs.createDirectory(dirUri);
          await vscode.workspace.fs.writeFile(fileUri, Buffer.from(f.content, "utf8"));
        }
        const kept = targets.some((x) => x.base === history);
        vscode.window.showInformationMessage(
          kept ? t("SessionLens: skill saved to {0}, its history to {1}", root.fsPath, history.fsPath) : t("SessionLens: skill saved to {0}", root.fsPath),
        );
        reply(root.fsPath);
      } else if (msg.type === "open:skill-folder") {
        /* an existing skill to update (0.1.141): its folder (the one with SKILL.md), read as text. Only the skill's own
           text files, at most SKILL_READ_FILES of them and SKILL_READ_BYTES in all; no node_modules or .git */
        const picked = await vscode.window.showOpenDialog({
          canSelectFolders: true,
          canSelectFiles: false,
          canSelectMany: false,
          openLabel: t("Update this skill"),
        });
        if (!picked || !picked.length) {
          reply(null);
          return;
        }
        const root = picked[0];
        const files = [];
        let bytes = 0;
        const walk = async (dir, rel) => {
          for (const [name, type] of await vscode.workspace.fs.readDirectory(dir)) {
            if (files.length >= SKILL_READ_FILES) return;
            const path2 = rel ? rel + "/" + name : name;
            if (type === vscode.FileType.Directory) {
              if (!/^(?:node_modules|\.git)$/.test(name)) await walk(vscode.Uri.joinPath(dir, name), path2);
            } else if (type === vscode.FileType.File && SKILL_TEXT_RX.test(name)) {
              const buf = await vscode.workspace.fs.readFile(vscode.Uri.joinPath(dir, name));
              if ((bytes += buf.length) > SKILL_READ_BYTES) return;
              files.push({ path: path2, content: Buffer.from(buf).toString("utf8") });
            }
          }
        };
        await walk(root, "");
        if (!files.some((f) => f.path === "SKILL.md")) {
          reply({ error: t("SessionLens: no SKILL.md in {0}", root.fsPath) });
          return;
        }
        reply({ name: path.basename(root.fsPath), files: files.sort((a, b) => a.path.localeCompare(b.path)) });
      } else if (msg.type === "open:transcript") {
        const picked = await vscode.window.showOpenDialog({
          canSelectFiles: true,
          canSelectFolders: false,
          canSelectMany: false,
          defaultUri: guessTranscriptDefaultUri(msg.payload && msg.payload.source),
        });
        if (!picked || !picked.length) {
          reply(null);
          return;
        }
        reply(await readTranscriptAt(picked[0]));
      } else if (msg.type === "session:source") {
        /* Import again (0.1.147): the file the session was imported from, read again as Choose file reads it. Only the
           path the stored session names with the host's signature (sourceSig), never one the page sends or made up:
           { missing: true } when it has none, its signature does not match or the file is gone */
        await host.ready;
        const got = await host.store.get(msg.payload.id).catch(() => null);
        const s = got && got.session;
        const file = sourceSigned(s) ? s.source_file : "";
        if (!file || !path.isAbsolute(file) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
          reply({ missing: true });
          return;
        }
        reply(await readTranscriptAt(vscode.Uri.file(file)));
      } else if (/^(?:claude|codex|cursor):run$/.test(msg.type)) {
        // the user's own CLI (Claude Code, Codex, Cursor Agent), see cli.js; the path is the machine setting, never the payload's
        const kind = msg.type.slice(0, msg.type.indexOf(":")),
          run = { claude: runClaude, codex: runCodex, cursor: runCursor }[kind];
        const t0 = Date.now();
        // the environment too is the host's, never the payload's: Claude Code's from the person's settings, or none
        const env = kind === "claude" ? claudeEnv() : undefined;
        const r = await logCli(kind, "run", () => run(Object.assign({}, msg.payload, { cliPath: cliPathFor(kind), env })));
        reply(r);
        recordUsage(kind + "cli", msg.payload, r && !r.error ? Object.assign({}, r, { usage: LensAI.replyUsage(r.usage) }) : r, t0);
        devModel("cli", where, Object.assign({ cli: kind }, msg.payload), r, t0);
      } else if (msg.type === "claude:check") {
        reply(await logCli("claude", "check", () => checkClaude({ cliPath: cliPathFor("claude"), env: claudeEnv() })));
      } else if (msg.type === "codex:check") {
        reply(await logCli("codex", "check", () => checkCodex({ cliPath: cliPathFor("codex") })));
      } else if (msg.type === "cursor:check") {
        reply(await logCli("cursor", "check", () => checkCursor({ cliPath: cliPathFor("cursor") })));
      } else if (msg.type === "cursor:log") {
        const log = CursorHooks.readLog({ home: cursorHome(), id: msg.payload.id });
        reply(log && (log.outputs.length || log.edits.length || log.usage) ? log : {});
      } else if (msg.type === "settings:open") {
        await vscode.commands.executeCommand("workbench.action.openSettings", "sessionlens.");
        reply(true);
      } else if (msg.type === "session:open") {
        await host.ready;
        if (!host.store.has(msg.payload.id)) {
          reply({ error: "SessionLens: no such session" });
          return;
        }
        if (onOpenSession) onOpenSession(msg.payload && msg.payload.id);
        reply(true);
      } else if (msg.type === "panel:close") {
        reply(true);
        if (onClose) onClose(); // the session this tab was showing no longer exists — close the tab itself
      } else if (msg.type === "page:ready") {
        reply(true);
        if (onReady) onReady();
      } else if (msg.type === "log:timing") {
        reply(true);
        const p = msg.payload;
        host.log(`analysis (${p.event}): ${p.profile}, ${p.events} events, ${p.ms} ms`);
      } else if (msg.type === "tab:active") {
        reply(true);
        setActiveTab((msg.payload && msg.payload.tab) || "");
      } else if (msg.type === "usage:summary") {
        // Settings → Statistics (0.1.142): the requests since a time, added up; first: when the oldest of them was made
        const list = host.usage ? await host.usage.entries({ since: msg.payload.since || 0 }) : [];
        reply({ rows: summarizeUsage(list), first: list.length ? list[0].t : null });
      } else if (msg.type === "dev:event") {
        reply(true);
        devEvent(where, msg.payload.kind, msg.payload.data);
      } else {
        reply({ error: "SessionLens: unknown message" }); // not reachable: validate.js refuses unknown types
      }
    } catch (e) {
      reply({ error: String((e && e.message) || e) });
    }
  });
  return {
    dispose() {
      gone = true;
      for (const c of inflight) c.abort("disposed");
      inflight.clear();
    },
  };
}

/* Import again reads the file a session names (source_file, 0.1.147) only with the host's signature of its path
   (source_sig): the page writes the sessions, and a path it made up must not become a file the host reads for it. The
   key stays in the host's globalState, under a key the page's storage messages cannot name (validate.js). */
const SOURCE_KEY = "sourceFileKey";
let sourceKey = null;
const sourceSig = (file) => (sourceKey && file ? crypto.createHmac("sha256", sourceKey).update(String(file)).digest("hex") : "");
const sourceSigned = (s) => !!s && typeof s.source_file === "string" && typeof s.source_sig === "string" && s.source_sig === sourceSig(s.source_file);

/* A transcript file as Choose file gives it to the page (0.1.121–0.1.142): a Cursor chat with what Cursor's database and
   the hook kept of it, a Claude Code session with its subagents and the outputs it saved. `file`: its path, which the
   session keeps (source_file), so that Import again reads it again without a dialog (0.1.147). */
async function readTranscriptAt(uri) {
  const file = uri.scheme === "file" ? uri.fsPath : undefined;
  return Object.assign(await readTranscriptText(uri), file ? { file, fileSig: sourceSig(file) } : {});
}
async function readTranscriptText(uri) {
  const text = Buffer.from(await vscode.workspace.fs.readFile(uri)).toString("utf8");
  // a Cursor transcript keeps no command output; Cursor's own database may (cursor-db.js, 0.1.121)
  if (uri.scheme === "file" && Lens.isCursorJsonl(text.trimStart())) {
    const r = withHookLog(cursorOutputs(uri.fsPath), transcriptId(uri.fsPath), uri.fsPath);
    host.log(r.outputs ? `cursor: the output of ${r.outputs.length} commands from the ${r.source}` : `cursor: no command output (${r.reason || "none kept"})`);
    if (r.edits) host.log(`cursor: the file before and after ${r.edits.length} edits from the ${r.editSource || r.source}`);
    // ~/.cursor/projects/<workspace>/agent-transcripts/…: the folder's name gives the workspace's path (0.1.122)
    const parts = uri.fsPath.split(/[\\/]/),
      at = parts.lastIndexOf("agent-transcripts");
    return {
      name: path.basename(uri.fsPath),
      text,
      cursorOutputs: r.outputs || undefined,
      cursorEdits: r.edits || undefined,
      cursorProject: at > 0 ? parts[at - 1] : undefined,
      cursorId: transcriptId(uri.fsPath) || undefined,
      cursorUsage: r.usage || undefined,
    };
  } else {
    // a Claude Code session's subagents are in <session>/subagents/ next to its file (0.1.127)
    const subs = uri.scheme === "file" ? claudeSubagents(uri.fsPath) : [];
    if (subs.length) host.log(`claude: ${counted(subs.length, "subagent transcript")} added to ${path.basename(uri.fsPath)}`);
    const joined = subs.length ? Lens.joinSubagents(text, subs) : text;
    // the whole of a document's output that Claude Code saved to <session>/tool-results/ (0.1.142)
    const outs = uri.scheme === "file" ? claudeOutputs(uri.fsPath, Lens.persistedWanted(joined)) : [];
    if (outs.length) host.log(`claude: ${counted(outs.length, "saved command output")} added to ${path.basename(uri.fsPath)}`);
    // the files a command left in a text the log does not show, from the folders open here (media/claude-files.js, 0.8.4)
    const roots = (vscode.workspace.workspaceFolders || []).filter((f) => f.uri.scheme === "file").map((f) => f.uri.fsPath);
    const all = outs.length ? Lens.joinOutputs(joined, outs) : joined;
    const left = uri.scheme === "file" && roots.length ? withFiles(all, roots) : { text: all, files: 0 };
    if (left.files) host.log(`claude: ${counted(left.files, "file")} read as ${path.basename(uri.fsPath)} left them`);
    return { name: path.basename(uri.fsPath), text: left.text };
  }
}

// id -> the editor-tab WebviewPanel currently open for that session (at most one per session).
const sessionPanels = new Map();

function sessionTitle(context, id) {
  const m = host.storeOpen ? host.store.meta(id) : null;
  return Lens.displayName(m) || "SessionLens";
}

// The page became visible again: pick up what another window wrote, then let it re-read.
async function refreshOnFocus(webview) {
  takeInbox("focus").catch(() => {});
  try {
    await host.ready;
    const changed = host.storeOpen ? await host.store.refreshIfChanged() : [];
    // another window changed the sessions, or the list of groups (0.1.127)
    if ((changed.length || groupsMtime() !== groupsSeen) && sessionsTreeProvider) sessionsTreeProvider.refresh();
  } catch (e) {
    host.log("could not re-read the session folder: " + String((e && e.message) || e));
  }
  try {
    webview.postMessage({ __slRefresh: true, scope: "focus" });
  } catch {
    /* disposed */
  }
}

function openSessionPanel(context, id) {
  if (!id) return;
  const existing = sessionPanels.get(id);
  if (existing) {
    try {
      existing.reveal(vscode.ViewColumn.Active);
      return;
    } catch (e) {
      // The tab was already closed but its onDidDispose cleanup hadn't landed yet — drop the
      // stale reference and open a fresh one below. Reading a property (even .webview) off an
      // already-disposed panel throws the same "Webview is disposed" error, so don't touch it.
      sessionPanels.delete(id);
    }
  }
  const panel = vscode.window.createWebviewPanel("sessionlensSession", sessionTitle(context, id), vscode.ViewColumn.Active, {
    enableScripts: true,
    retainContextWhenHidden: true,
    localResourceRoots: [vscode.Uri.joinPath(context.extensionUri, "media")],
  });
  setupSessionPanel(context, panel, id);
}

// Shared by a freshly opened session tab and one VS Code is reviving after a restart
// (see SessionPanelSerializer below) — everything past "the panel shell already exists".
function setupSessionPanel(context, panel, id) {
  panel.webview.options = { enableScripts: true, localResourceRoots: [vscode.Uri.joinPath(context.extensionUri, "media")] };
  panel.iconPath = vscode.Uri.joinPath(context.extensionUri, "media", "icon.png");
  // phase 6: a tab VS Code restores after a restart keeps the title it had then; the session may have been renamed since
  try {
    panel.title = sessionTitle(context, id);
  } catch {
    /* disposed */
  }
  /* Kept here: a closed tab throws "Webview is disposed" on .webview, also inside its own onDidDispose. Until 0.1.124
     the handler below read it there and stopped at that line, so the closed tab stayed in sessionPanels: the sidebar's
     background analysis then skipped its session until the window was reloaded, and every close logged the error. */
  const webview = panel.webview;
  webview.html = buildHtml(webview, context.extensionUri, id);
  const wired = wireMessages(context, webview, {
    onOpenSession: (otherId) => openSessionPanel(context, otherId),
    onClose: () => panel.dispose(),
    where: "tab",
  });
  activeWebviews.add(webview);
  // Refresh from storage whenever the tab regains focus, so edits made in another
  // tab (or the sidebar) while this one was hidden aren't shown stale.
  panel.onDidChangeViewState((e) => {
    if (!e.webviewPanel.visible) return;
    refreshOnFocus(webview);
    // the session a note for review is about, when this tab is the one in front (0.1.141)
    devEvent("tab", "view", { tab: "review", session: id, name: sessionTitle(context, id) });
  });
  sessionPanels.set(id, panel);
  panel.onDidDispose(() => {
    wired.dispose();
    activeWebviews.delete(webview);
    if (sessionPanels.get(id) === panel) sessionPanels.delete(id);
  });
}

// Lets VS Code reopen a session's editor tab on its own after the window (or VS Code itself)
// is closed and reopened. The id to restore comes from `state`, which is whatever the webview's
// own script last passed to vscode.setState() (see vscode-bridge.js) — VS Code persists that
// for us per tab. Registered in activate() together with the "onWebviewPanel:sessionlensSession"
// activation event in package.json, which is what makes VS Code launch the extension for this.
class SessionPanelSerializer {
  constructor(context) {
    this.context = context;
  }
  async deserializeWebviewPanel(panel, state) {
    const id = state && state.sessionId;
    await host.ready; // the store may still be migrating
    if (!id || !host.storeOpen || !host.store.has(id)) {
      panel.dispose();
      return;
    } // deleted while VS Code was closed
    setupSessionPanel(this.context, panel, id);
  }
}

class SessionLensViewProvider {
  constructor(context) {
    this.context = context;
    this.view = null;
    this.resetReady();
  }
  /* Phase 6: whether the sidebar page has started (it says so with page:ready). A palette command for the sidebar
     waits for it; a hidden sidebar has no page (retainContextWhenHidden is off), so hiding resets it. */
  resetReady() {
    this.isReady = false;
    this.ready = new Promise((r) => {
      this._resolveReady = r;
    });
  }
  markReady() {
    this.isReady = true;
    this._resolveReady();
  }
  whenReady(ms) {
    if (this.isReady) return Promise.resolve(true);
    return new Promise((resolve) => {
      const timer = setTimeout(() => resolve(false), ms);
      this.ready.then(() => {
        clearTimeout(timer);
        resolve(true);
      });
    });
  }

  resolveWebviewView(webviewView) {
    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [vscode.Uri.joinPath(this.context.extensionUri, "media")],
    };
    webviewView.webview.html = buildHtml(webviewView.webview, this.context.extensionUri);
    this.view = webviewView;
    this.resetReady();
    diagBadge();
    const wired = wireMessages(this.context, webviewView.webview, {
      onOpenSession: (id) => openSessionPanel(this.context, id),
      onReady: () => this.markReady(),
      where: "sidebar",
    });
    // kept here: a view that is gone throws "Webview is disposed" on .webview, also inside its own onDidDispose
    const webview = webviewView.webview;
    activeWebviews.add(webview);
    webviewView.onDidDispose(() => {
      wired.dispose();
      activeWebviews.delete(webview);
      if (this.view === webviewView) {
        this.view = null;
        this.resetReady();
      }
      setActiveTab("");
    });
    webviewView.onDidChangeVisibility(() => {
      if (webviewView.visible) refreshOnFocus(webviewView.webview);
      else {
        // phase 6: with the panel collapsed the Sessions tree is shown (its when-clause: no tab or "sessions"); the
        // page says which tab it shows again when it is visible (app.js, on boot and on the "focus" refresh)
        setActiveTab("");
        this.resetReady();
      }
    });
  }
}

function setActiveTab(tab) {
  setContextKey("sessionlens.activeTab", tab);
}
function setContextKey(key, value) {
  try {
    Promise.resolve(vscode.commands.executeCommand("setContext", key, value)).catch(() => {});
  } catch {
    /* ignore */
  }
}

/* 0.1.124: the Sessions tree puts its sessions in groups, by the setting sessionlens.sessionsGroupBy (the button in the
   tree's title sets it). By date is the default: Today, Yesterday, This week (since Monday) and Earlier, by when the
   agent ran the session (the summary's started), or when it was imported (created) for a transcript with no times. A
   group with no session is not shown. Groups start expanded; VS Code remembers the ones the person collapsed by their
   ids. Each group holds the summaries it shows, so a group's children need no second pass over the store. */
const GROUP_BY = {
  date: { label: "Date", detail: "Today, Yesterday, This week, Earlier" },
  profile: { label: "Profile", detail: "qa-ts, qa-python, …" },
  verdict: { label: "Verdict", detail: "Red, Yellow, Green" },
  agent: { label: "Agent", detail: "Claude Code, Codex, Cursor, …" },
  project: { label: "Project", detail: "the folder the agent worked in" },
  custom: { label: "My groups", detail: "the groups you make: right-click a session → Move to group…" },
};
const DATE_GROUPS = { today: "Today", yesterday: "Yesterday", week: "This week", earlier: "Earlier" };
const VERDICT_GROUPS = { red: "Red", yellow: "Yellow", green: "Green" };
const AGENT_GROUPS = { "claude-code": "Claude Code", codex: "Codex", cursor: "Cursor", "claude-ai": "claude.ai", text: "Text transcript", "": "Unknown agent" };
let nowMs = () => Date.now(); // tests set it (_test.setNow)
/* The last pick of the title button in this window. It is used even when the setting could not be written: a .vsix
   installed into an open window runs its code before VS Code registers its settings, and the write is refused until
   the window is reloaded (the owner's first try of 0.1.124). A change of the setting drops it. */
let groupByPicked = null;
function sessionsGroupBy() {
  if (groupByPicked) return groupByPicked;
  try {
    const v = vscode.workspace.getConfiguration(CONFIG).get("sessionsGroupBy");
    return Object.prototype.hasOwnProperty.call(GROUP_BY, v) ? v : "date";
  } catch {
    return "date";
  }
}
// when the agent ran the session, or when it was imported; NaN when neither is a date
function sessionTime(m) {
  return Date.parse(m.started || m.created || "");
}
// YYYY-MM-DD of the local day; "" for NaN
function localDay(ms) {
  if (isNaN(ms)) return "";
  const d = new Date(ms),
    p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
// → the key of the date group, by the local day: today, yesterday, week (from Monday on), earlier
function dateGroup(m, now) {
  const t = sessionTime(m);
  if (isNaN(t)) return "earlier";
  const day = new Date(now);
  day.setHours(0, 0, 0, 0);
  if (t >= day.getTime()) return "today"; // a time ahead of this clock too
  const yesterday = new Date(day);
  yesterday.setDate(day.getDate() - 1);
  if (t >= yesterday.getTime()) return "yesterday";
  const monday = new Date(day);
  monday.setDate(day.getDate() - ((day.getDay() + 6) % 7));
  return t >= monday.getTime() ? "week" : "earlier";
}
/* 0.1.127: "Project". A session's project (the summary's, Lens.projectOf) is a path, from the home folder (~/…) or
   absolute, or for a Cursor transcript the name of its folder in ~/.cursor/projects: the path with every character but
   letters and digits made "-". Both are keyed the way Cursor names that folder, so a project's Claude Code and Cursor
   sessions are one group; the label is the path when a session of the group has one. */
function projectKey(p) {
  if (!p) return "";
  const abs = p.startsWith("~/") ? path.join(os.homedir(), p.slice(2)) : p;
  return /[\\/]/.test(abs) ? cursorProjectSlug(abs) : p;
}
function projectLabel(items) {
  const withPath = items.map((m) => m.project).find((p) => /[\\/]/.test(p || ""));
  if (withPath) return Lens.homeless(withPath);
  const slug = (items[0] && items[0].project) || "",
    home = cursorProjectSlug(os.homedir()) + "-";
  return slug.startsWith(home) ? "~/" + slug.slice(home.length) : slug;
}
/* 0.8.5: a window shows the sessions of the project open in it (the owner's decision of 12 Dec 2026: every window showed
   the sessions of all of them, and a deletion of all took the others' too). A session is of the project its agent worked
   in (project), and of the one it came in with (folder: the folder of the orchestrator's server, or the one open in the
   window where the person imported it, or put it with Add to this project). Of the open folder is a path that is it,
   lies in it (a worktree, a package), or is around it (the window has a part of the project open), but not the home
   folder or one above it, which are around everything. A Cursor transcript names its folder as a slug: that folder only.
   With no folder open every session is shown, as before.
   What a window shows is the setting sessionlens.sessionsScope: the open project's sessions, those of its group of
   projects (sessionlens.projectGroups; a project in none: its own), or all of them, as before 0.8.5. The button in the
   list's title turns from it in one workspace: "all", or "narrow" where the setting is all. */
const SCOPES = ["project", "group", "all"];
const SCOPE_CHOICE_KEY = "sessionlens.scopeChoice";
let scopeChoice = ""; // "" follows the setting
const openFolders = () => (vscode.workspace.workspaceFolders || []).filter((f) => f.uri && f.uri.scheme === "file").map((f) => f.uri.fsPath);
const scopeConfig = (key) => {
  try {
    return vscode.workspace.getConfiguration(CONFIG).get(key);
  } catch {
    return undefined;
  }
};
const scopeSetting = () => (SCOPES.includes(scopeConfig("sessionsScope")) ? scopeConfig("sessionsScope") : "project");
// → [{ name, folders }] of the setting, written by hand or by Projects shown…: what is not a list of paths is left out
function projectGroups() {
  const v = scopeConfig("projectGroups");
  return Object.entries(v && typeof v === "object" && !Array.isArray(v) ? v : {})
    .map(([name, folders]) => ({ name, folders: (Array.isArray(folders) ? folders : []).filter((p) => typeof p === "string" && path.isAbsolute(fromHome(p))) }))
    .filter((g) => g.name.trim() && g.folders.length);
}
// the group the open project is in: the first one with a folder that is it, or related to it as a session's is
const groupHere = () => projectGroups().find((g) => g.folders.some((p) => openFolders().some((f) => related(f, fromHome(p))))) || null;
// "" with no folder open, "all", or what the window narrows to: "this" project or its "group"
function projectScope() {
  if (!openFolders().length) return "";
  const set = scopeSetting();
  if (scopeChoice === "all" || (set === "all" && scopeChoice !== "narrow")) return "all";
  return set === "group" && groupHere() ? "group" : "this";
}
const narrowed = () => ["this", "group"].includes(projectScope());
const fromHome = (p) => p.replace(/^~(?=[\\/]|$)/, os.homedir());
// the way back, for what is kept: no name of the person's in a session's file
const toHome = (p) => (p && V.isInside(os.homedir(), p) ? "~" + p.slice(os.homedir().length) : p);
// a path inside a folder: V.isInside; the folder itself counts too
const within = (root, p) => V.isInside(root, path.join(p, "x"));
const related = (root, p) => within(root, p) || (within(p, root) && !within(p, os.homedir()));
function pathIsIn(p, roots) {
  const abs = fromHome(p);
  return path.isAbsolute(abs) ? roots.some((f) => related(f, abs)) : roots.some((f) => cursorProjectSlug(f) === p);
}
/* true: of one of the folders (the open ones); false: of another project; null: nothing says whose it is (pasted text, a
   claude.ai export) */
function isHere(m, roots = openFolders()) {
  if (m.id === DEMO_ID) return true;
  const of = [m.folder, m.project].filter((p) => typeof p === "string" && p);
  return of.length ? of.some((p) => pathIsIn(p, roots)) : null;
}
// the folders whose sessions the window shows: the open ones, with the group's
function shownFolders() {
  const g = projectScope() === "group" ? groupHere() : null;
  return [...openFolders(), ...(g ? g.folders.map(fromHome) : [])];
}
// the sessions this window shows: its project's or its group's, and nobody's
function visibleSessions() {
  const list = host.storeOpen ? host.store.list() : [];
  if (!narrowed()) return list;
  const roots = shownFolders();
  return list.filter((m) => isHere(m, roots) !== false);
}
function projectName() {
  const open = (vscode.workspace.workspaceFolders || []).filter((f) => f.uri && f.uri.scheme === "file");
  return open.length > 1 ? t("{0} folders", open.length) : open.length ? open[0].name || path.basename(open[0].uri.fsPath) : "";
}
// whose sessions the window shows, by name: the project's or the group's
const scopeName = () => (projectScope() === "group" ? groupHere().name : projectName());
// what the panel says before it deletes: the project or the group with its folders, the sessions shown, the others'
function sessionScope() {
  const here = visibleSessions().length;
  const group = projectScope() === "group" ? groupHere() : null;
  return {
    scope: projectScope(),
    project: scopeName(),
    folders: group ? group.folders.map(toHome) : [],
    here,
    elsewhere: (host.storeOpen ? host.store.list().length : 0) - here,
  };
}
/* A summary as the pages get it: one of another project is marked, so the sidebar leaves it out of the confirmed
   findings, the statistics and the exports (0.8.5). The calibration counts it all the same: how reliable a check is does
   not depend on the project. */
const forPage = (meta) => (meta && narrowed() && isHere(meta, shownFolders()) === false ? Object.assign({}, meta, { elsewhere: true }) : meta);
// the button in the list's title: away from the setting, or back to it
async function setAllProjects(on) {
  const all = scopeSetting() === "all";
  await setScopeChoice(on ? (all ? "" : "all") : all ? "narrow" : "");
}
async function setScopeChoice(choice) {
  scopeChoice = choice;
  showScope();
  try {
    if (sessionsTreeProvider) await sessionsTreeProvider.context.workspaceState.update(SCOPE_CHOICE_KEY, choice || undefined);
  } catch (e) {
    host.log("could not keep the choice of projects: " + String((e && e.message) || e));
  }
}
async function writeScopeSettings(values) {
  try {
    for (const [k, v] of Object.entries(values)) await vscode.workspace.getConfiguration(CONFIG).update(k, v, vscode.ConfigurationTarget.Global);
  } catch (e) {
    const why = String((e && e.message) || e);
    host.log("could not write the setting of the projects shown: " + why);
    vscode.window.showErrorMessage(t("SessionLens: the choice of projects could not be saved. Reload the window and try again."));
    return false;
  }
  await setScopeChoice(""); // what was just chosen, not an earlier turn away from the setting
  return true;
}
/* Projects shown… (0.8.5), in the menu of the list's title and in the palette: whose sessions the windows show, for all
   of them (the setting), and the group of the project open here. */
const groupFolders = (g) => g.folders.map((p) => path.basename(fromHome(p))).join(", ");
async function chooseProjects() {
  await host.ready;
  const cur = scopeSetting(),
    group = groupHere(),
    open = openFolders().length > 0;
  const tick = (v) => (v === cur ? "$(check) " : "");
  /** @type {Array<import("vscode").QuickPickItem & { action: string }>} */
  const items = [
    { label: tick("project") + t("This project"), description: t("the project open in the window"), action: "project" },
    {
      label: tick("group") + t("Project group"),
      description: group
        ? `"${group.name}": ${groupFolders(group)}`
        : open
          ? t("this project is in no group yet: make one")
          : t("the group of the project open in the window"),
      action: "group",
    },
    { label: tick("all") + t("All projects"), description: t("every session in every window"), action: "all" },
  ];
  if (group) {
    items.push({ label: "$(edit) " + t('Change the group "{0}"…', group.name), action: "edit" });
    items.push({ label: "$(trash) " + t('Delete the group "{0}"', group.name), description: t("its sessions stay"), action: "delete" });
  }
  const pick = await vscode.window.showQuickPick(items, { title: t("SessionLens: sessions of which projects"), placeHolder: t("Applies to every window") });
  if (!pick) return;
  if (pick.action === "edit" || (pick.action === "group" && open && !group)) return editProjectGroup(group);
  if (pick.action === "delete") {
    const rest = Object.fromEntries(Object.entries(scopeConfig("projectGroups") || {}).filter(([name]) => name !== group.name));
    await writeScopeSettings({ projectGroups: rest });
    return;
  }
  await writeScopeSettings({ sessionsScope: pick.action });
}
/* A group: its name, then its projects, ticked in a list of the folders the sessions are from. The project open here is
   always in it. A folder is in one group only: ticked here, it leaves the other. */
async function editProjectGroup(group) {
  const all = projectGroups();
  const typed = await vscode.window.showInputBox({
    title: group ? t("SessionLens: change the project group") : t("SessionLens: new project group"),
    prompt: t("Group name"),
    value: group ? group.name : "",
    validateInput: (v) => {
      const bad = checkGroupName(v);
      if (bad) return bad;
      return all.some((g) => (!group || g.name !== group.name) && g.name === v.trim()) ? t('There is a group "{0}" already.', v.trim()) : null;
    },
  });
  const name = typed === undefined ? "" : typed.trim();
  if (!name) return;
  const here = openFolders();
  const had = group ? group.folders.map(fromHome) : [];
  // the folders of the sessions, without a worktree or a package of one that is listed, the widest first
  const known = [];
  const from = host.storeOpen ? host.store.list().flatMap((m) => [m.folder, m.project]) : [];
  for (const p of [...new Set([...from, ...all.flatMap((g) => g.folders)].filter(Boolean).map(fromHome))].sort((x, y) => x.length - y.length))
    if (path.isAbsolute(p) && ![...here, ...had, ...known].some((k) => within(k, p)) && !within(p, os.homedir())) known.push(p);
  const others = (p) => all.find((g) => (!group || g.name !== group.name) && g.folders.some((x) => fromHome(x) === p));
  /** @type {Array<import("vscode").QuickPickItem & { folder?: string }>} */
  const items = [...had.filter((p) => !here.includes(p)), ...known].map((p) => ({
    label: path.basename(p),
    description: Lens.homeless(p) + (others(p) ? " · " + t('in "{0}"', others(p).name) : ""),
    picked: had.includes(p),
    folder: p,
  }));
  items.push({ label: "$(folder-opened) " + t("Another folder…") });
  const picks = /** @type {any} */ (
    await vscode.window.showQuickPick(items, {
      title: t('SessionLens: projects of "{0}", with {1}', name, projectName()),
      placeHolder: t("Tick the projects whose sessions the windows of this group show"),
      canPickMany: true,
      matchOnDescription: true,
    })
  );
  if (!Array.isArray(picks)) return; // Escape
  const more = picks.some((x) => !x.folder)
    ? await vscode.window.showOpenDialog({ canSelectFiles: false, canSelectFolders: true, canSelectMany: true, openLabel: t("Add to the group") })
    : [];
  const folders = [...new Set([...here, ...picks.map((x) => x.folder).filter(Boolean), ...(more || []).map((u) => u.fsPath)])];
  const next = {};
  for (const g of all) {
    if (group && g.name === group.name) continue;
    const left = g.folders.filter((p) => !folders.includes(fromHome(p)));
    if (left.length) next[g.name] = left;
  }
  next[name] = folders.map(toHome);
  await writeScopeSettings({ projectGroups: next, sessionsScope: "group" });
}
let scopeShown = ""; // an unset key is "", as with no folder open
function showScope() {
  if (projectScope() !== scopeShown) setContextKey("sessionlens.projectScope", (scopeShown = projectScope())); // the button in the tree's title
  if (sessionsTreeProvider) sessionsTreeProvider.refresh();
  broadcastRefresh(null, { scope: "projects" });
}
/* Where a project's sessions are kept (0.8.5, the owner's wish of 13 Dec 2026): the setting sessionlens.storageFolders, a
   project's folder → a folder whose SUBFOLDER holds its sessions (stores.js). It says where the files are, not what a
   window shows. It is the machine's own: no workspace can send the sessions elsewhere. */
function storagePlaces() {
  const v = scopeConfig("storageFolders");
  return Object.entries(v && typeof v === "object" && !Array.isArray(v) ? v : {})
    .filter(([root, folder]) => typeof folder === "string" && path.isAbsolute(fromHome(root)) && path.isAbsolute(fromHome(folder)))
    .map(([root, folder]) => ({ root: path.resolve(fromHome(root)), folder: path.resolve(fromHome(folder)) }));
}
/* The folders that were in the setting once, so that sessions left in one taken out by hand are not forgotten. Kept in
   globalState; one with no session in it any more goes. */
const KNOWN_STORAGE_KEY = "storageFoldersSeen";
const hasSessions = (folder) => {
  try {
    return fs.readdirSync(storeDir(folder)).some((n) => n.endsWith(".meta.json"));
  } catch {
    return false;
  }
};
const knownStorage = () => {
  const v = sessionsTreeProvider && sessionsTreeProvider.context.globalState.get(KNOWN_STORAGE_KEY);
  return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
};
function leftBehind() {
  const now = new Set(storagePlaces().map((p) => p.folder));
  return knownStorage().filter((f) => !now.has(f) && hasSessions(f));
}
// the setting or the disk changed: the store looks again, and the list and the pages with it
async function syncStorage() {
  await host.ready;
  if (!host.storeOpen) return;
  const changed = await host.store.sync();
  const now = storagePlaces().map((p) => p.folder);
  const known = knownStorage();
  const next = [...new Set([...known.filter((f) => now.includes(f) || hasSessions(f)), ...now])];
  if (JSON.stringify(next) !== JSON.stringify(known)) await sessionsTreeProvider.context.globalState.update(KNOWN_STORAGE_KEY, next);
  if (changed) broadcastRefresh(null, { scope: "projects" });
  if (sessionsTreeProvider) sessionsTreeProvider.refresh();
}
async function writeStorageFolders(next) {
  try {
    await vscode.workspace.getConfiguration(CONFIG).update("storageFolders", next, vscode.ConfigurationTarget.Global);
  } catch (e) {
    host.log("could not write the setting sessionlens.storageFolders: " + String((e && e.message) || e));
    vscode.window.showErrorMessage(t("SessionLens: the storage folder could not be saved in the settings. Nothing was moved."));
    return false;
  }
  await syncStorage();
  return true;
}
// moves them and says what came of it; what could not be moved stays where it was
async function moveSessions(ids, opts, where) {
  const r = await host.store.move(ids, opts);
  broadcastRefresh(null, { scope: "projects" });
  if (sessionsTreeProvider) sessionsTreeProvider.refresh();
  if (r.failed.length)
    vscode.window.showWarningMessage(
      t(
        "SessionLens: {0} moved to {1}; {2} could not be moved and stay where they were. The Output channel says why.",
        counted(r.moved, "session"),
        where,
        r.failed.length,
      ),
    );
  else if (r.moved) vscode.window.showInformationMessage(t("SessionLens: {0} moved to {1}", counted(r.moved, "session"), where));
  return r;
}
const common = () => t("the common storage");
/* Storage folder…, in the menu of the list's title and in the palette: for the project open here, or its group. Nothing
   is written or moved before the person said yes to how many sessions go where. */
async function chooseStorage() {
  await host.ready;
  if (!host.storeOpen) return;
  const here = openFolders().map((f) => path.resolve(f));
  if (!here.length) {
    vscode.window.showInformationMessage(t("SessionLens: open the project's folder first; its sessions can then be kept in a folder of their own."));
    return;
  }
  const places = storagePlaces();
  const cur = places.filter((p) => here.includes(p.root));
  const group = groupHere();
  /** @type {Array<import("vscode").QuickPickItem & { roots: string[], back?: boolean }>} */
  const items = [{ label: "$(folder-opened) " + t('Keep the sessions of "{0}" in a folder of their own…', projectName()), roots: here }];
  if (group)
    items.push({
      label: "$(folder-opened) " + t('Keep the sessions of the group "{0}" in one folder…', group.name),
      description: groupFolders(group),
      roots: [...new Set([...here, ...group.folders.map((p) => path.resolve(fromHome(p)))])],
    });
  if (cur.length)
    items.push({ label: "$(discard) " + t("Back to the common storage"), description: cur.map((p) => toHome(p.folder)).join(", "), roots: here, back: true });
  const pick = await vscode.window.showQuickPick(items, {
    title: t("SessionLens: where the sessions are kept"),
    placeHolder: t("Now: {0}", cur.length ? cur.map((p) => toHome(p.folder)).join(", ") : common()),
  });
  if (!pick) return;
  const rest = places.filter((p) => !pick.roots.includes(p.root));
  const asSetting = (list) => Object.fromEntries(list.map((p) => [toHome(p.root), toHome(p.folder)]));
  // of one of these projects, by the place it would have
  const theirs = (m) =>
    [m.project, m.folder].some(
      (p) => typeof p === "string" && p && pick.roots.some((r) => (path.isAbsolute(fromHome(p)) ? within(r, fromHome(p)) : cursorProjectSlug(r) === p)),
    );
  if (pick.back) {
    const ids = host.store
      .list()
      .filter((m) => cur.some((p) => p.folder === host.store.folderOf(m.id)) && theirs(m))
      .map((m) => m.id);
    const away = host.store.unavailable().filter((f) => cur.some((p) => p.folder === f));
    if (away.length) {
      vscode.window.showErrorMessage(t("SessionLens: {0} is not available. Its sessions can be moved back when it is.", away.map(toHome).join(", ")));
      return;
    }
    const yes = t("Move back");
    const ok = await vscode.window.showWarningMessage(
      t("SessionLens: keep the sessions of this project in the common storage again?"),
      { modal: true, detail: t("{0} will be moved from {1}.", counted(ids.length, "session"), cur.map((p) => toHome(p.folder)).join(", ")) },
      yes,
    );
    if (ok !== yes) return;
    // moved first: with the setting gone, that folder is no longer open
    const r = ids.length ? await moveSessions(ids, { toMain: true }, common()) : { failed: [] };
    if (!r.failed.length) await writeStorageFolders(asSetting(rest));
    return;
  }
  const got = await vscode.window.showOpenDialog({
    canSelectFiles: false,
    canSelectFolders: true,
    canSelectMany: false,
    openLabel: t("Keep the sessions here"),
  });
  const folder = got && got[0] ? path.resolve(got[0].fsPath) : "";
  if (!folder) return;
  if (within(path.dirname(host.store.dir), folder)) {
    vscode.window.showErrorMessage(t("SessionLens: that is the extension's own storage. Choose another folder."));
    return;
  }
  const ids = host.store
    .list()
    .filter((m) => theirs(m) && host.store.folderOf(m.id) !== folder)
    .map((m) => m.id);
  const inProject = pick.roots.some((r) => within(r, folder));
  const yes = ids.length ? t("Move") : t("Use this folder");
  const ok = await vscode.window.showWarningMessage(
    t("SessionLens: keep the sessions in {0}?", toHome(folder)),
    {
      modal: true,
      detail:
        (ids.length
          ? t("{0} will be moved there, and new ones of the project go there too.", counted(ids.length, "session"))
          : t("New sessions of the project go there.")) +
        " " +
        t(
          "What a session's result tells an orchestrator (~/.sessionlens), the rules, the model's saved replies and the statistics of requests stay where they are.",
        ) +
        (inProject ? "\n\n" + t("The folder is inside the project: keep it out of the repository.") : ""),
    },
    yes,
  );
  if (ok !== yes) return;
  if (!(await writeStorageFolders(asSetting([...rest, ...pick.roots.map((root) => ({ root, folder }))])))) return;
  if (ids.length) await moveSessions(ids, {}, toHome(folder));
}
// the row "not in the storage folder": the ones this window shows
async function moveToStorage() {
  await host.ready;
  if (!host.storeOpen) return;
  const shown = new Set(visibleSessions().map((m) => m.id));
  const list = host.store.misplaced().filter((m) => shown.has(m.id));
  if (!list.length) return;
  const to = [...new Set(list.map((m) => (host.store.placeOf(m) ? toHome(host.store.placeOf(m).folder) : common())))].join(", ");
  const yes = t("Move");
  const ok = await vscode.window.showWarningMessage(t("SessionLens: move {0} to {1}?", counted(list.length, "session"), to), { modal: true }, yes);
  if (ok === yes)
    await moveSessions(
      list.map((m) => m.id),
      {},
      to,
    );
}
/* The row "in a folder no longer in the setting": the folder is named again for as long as its sessions are moved to the
   common storage, by a store of its own, so the setting is not written. */
async function bringBackStorage() {
  await host.ready;
  if (!host.storeOpen) return;
  for (const folder of leftBehind()) {
    const yes = t("Bring back");
    const ok = await vscode.window.showWarningMessage(
      t("SessionLens: bring the sessions in {0} back into the common storage?", toHome(folder)),
      { modal: true },
      yes,
    );
    if (ok !== yes) continue;
    const ids = await host.store.adopt(folder);
    await moveSessions(ids, { toMain: true }, common());
  }
  await syncStorage();
}

/* Add to this project, from a session's menu: for one that ran in a folder nothing ties to the project (a worktree in a
   temporary folder), or in none. */
async function addToProject(arg, selected) {
  await host.ready;
  if (!host.storeOpen) return;
  const ids = sessionIdsOf(arg, selected).filter((x) => host.store.has(x));
  const [folder] = openFolders();
  if (!ids.length || !folder) return;
  const n = await changeSessions(ids, "project", (s) => {
    if (isHere({ id: s.id, folder: s.folder, project: (host.store.meta(s.id) || {}).project })) return false;
    s.folder = toHome(folder);
    return true;
  });
  const name = projectName();
  const off = host.store.misplaced().filter((m) => ids.includes(m.id));
  if (off.length) await host.store.move(off.map((m) => m.id)); // the project has a storage folder: now these are its too
  vscode.window.showInformationMessage(n ? t('SessionLens: {0} added to "{1}"', counted(n, "session"), name) : t('SessionLens: already in "{0}"', name));
}

/* → [{ key, label, items }] in the order shown; list is store.list() (newest import first). By date, a group lists its
   sessions by sessionTime, newest first, so a transcript imported today that ran last week sits with that week's. */
function groupSessions(list, by, now) {
  let order, labels, keyOf;
  if (by === "profile") {
    keyOf = (m) => m.profile || "";
    const seen = [...new Set(list.map(keyOf))];
    order = [...Lens.PROFILES.filter((p) => seen.includes(p)), ...seen.filter((p) => !Lens.PROFILES.includes(p)).sort()];
    labels = Object.fromEntries(order.map((p) => [p, p || "No profile"]));
  } else if (by === "verdict") {
    keyOf = (m) => (VERDICT_GROUPS[m.verdict] ? m.verdict : "green");
    [order, labels] = [Object.keys(VERDICT_GROUPS), VERDICT_GROUPS];
  } else if (by === "agent") {
    keyOf = (m) => (Object.prototype.hasOwnProperty.call(AGENT_GROUPS, m.agent) ? m.agent : "");
    [order, labels] = [Object.keys(AGENT_GROUPS), AGENT_GROUPS];
  } else if (by === "project") {
    // by the project's name, then the sessions with none (a text transcript, a claude.ai export)
    keyOf = (m) => projectKey(m.project);
    const keys = [...new Set(list.map(keyOf))];
    labels = Object.fromEntries(keys.map((k) => [k, k ? projectLabel(list.filter((m) => keyOf(m) === k)) : t("No project")]));
    order = [...keys.filter(Boolean).sort((a, b) => labels[a].localeCompare(labels[b])), ...keys.filter((k) => !k)];
  } else if (by === "custom") {
    // the person's own groups by name, then the sessions in none
    keyOf = (m) => m.group || "";
    order = [...groupNames(list), ""];
    labels = Object.fromEntries(order.map((g) => [g, g || t("No group")]));
  } else {
    keyOf = (m) => dateGroup(m, now);
    [order, labels] = [Object.keys(DATE_GROUPS), DATE_GROUPS];
    list = list
      .map((m, i) => ({ m, i, t: sessionTime(m) }))
      .sort((a, b) => (isNaN(b.t) ? -Infinity : b.t) - (isNaN(a.t) ? -Infinity : a.t) || a.i - b.i)
      .map((x) => x.m);
  }
  // a group of the person's own is shown with no session in it too (0.1.127): a place to drop sessions onto
  return order
    .map((key) => ({ key, label: labels[key], items: list.filter((m) => keyOf(m) === key) }))
    .filter((g) => g.items.length || (by === "custom" && g.key));
}

/* 0.1.124: "My groups". A group is a name kept on the session (its group field; the summary has it, cleaned by
   Lens.cleanGroup), so it travels with the session's file, and two windows see the same. A group exists while a session
   is in it: Move to group… makes one, Delete group and moving its last session out end it. */
// a typed name that is a group there is, in any case, is that group (two groups that look the same would confuse)
function existingGroup(list, name) {
  const g = Lens.cleanGroup(name);
  return groupNames(list).find((x) => x.localeCompare(g, undefined, { sensitivity: "base" }) === 0) || g;
}
/* 0.1.127: a group stays until Delete group, also with no session in it. Its name is kept in <global storage>/groups.json
   ({ groups: [names] }), which every window reads: a group made by + New group with no session ticked, or one whose
   last session moved out, is still a group to drop sessions onto. A group a session has is a group too (0.1.124). */
let groupsFile = ""; // set in activate()
let groupsSeen = 0; // the file's mtime the tree was last drawn with, to redraw when another window changes it
function keptGroups() {
  try {
    const o = JSON.parse(fs.readFileSync(groupsFile, "utf8"));
    return Array.isArray(o && o.groups) ? o.groups.map((g) => Lens.cleanGroup(g)).filter(Boolean) : [];
  } catch {
    return [];
  }
}
function keepGroups(add = [], remove = []) {
  if (!groupsFile) return;
  const out = new Map(keptGroups().map((g) => [g.toLowerCase(), g]));
  for (const g of remove.map((x) => Lens.cleanGroup(x)).filter(Boolean)) out.delete(g.toLowerCase());
  for (const g of add.map((x) => Lens.cleanGroup(x)).filter(Boolean)) out.set(g.toLowerCase(), g);
  const tmp = `${groupsFile}.${process.pid}.tmp`;
  try {
    fs.mkdirSync(path.dirname(groupsFile), { recursive: true });
    fs.writeFileSync(tmp, JSON.stringify({ groups: [...out.values()] }));
    fs.renameSync(tmp, groupsFile);
  } catch (e) {
    host.log("could not write the list of groups: " + String((e && e.message) || e));
  }
}
const groupsMtime = () => {
  try {
    return fs.statSync(groupsFile).mtimeMs;
  } catch {
    return 0;
  }
};
// the sessions' groups and the kept ones, one per name in any case, by name
function groupNames(list) {
  const out = new Map();
  for (const g of [...list.map((m) => m.group).filter(Boolean), ...keptGroups()]) if (!out.has(g.toLowerCase())) out.set(g.toLowerCase(), g);
  return [...out.values()].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
}
/* Writes the group of each session. → how many sessions changed. */
async function setSessionGroups(ids, group) {
  const g = Lens.cleanGroup(group);
  // the group they go to and the ones they leave stay groups, empty or not (0.1.127)
  keepGroups([g, ...ids.map((id) => (host.store.has(id) ? host.store.meta(id).group || "" : ""))]);
  return changeSessions(ids, "group", (s) => {
    if (Lens.cleanGroup(s.group) === g) return false;
    if (g) s.group = g;
    else delete s.group;
    return true;
  });
}
/* Changes each session in the store (one by one, with its rev, as Rename from the tree does): a tab that has the session
   open gets a conflict at its next save, reads it again and keeps the change. change(session) → false: as it should be.
   → how many sessions changed. */
async function changeSessions(ids, what, change) {
  let changed = 0;
  for (const id of ids) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const r = await host.store.get(id);
      if (!r || !change(r.session)) break;
      const w = await host.store.put(r.session, { baseRev: r.rev });
      if (w.ok) {
        changed++;
        broadcastRefresh(null, { scope: "session", sessionId: id, meta: w.meta });
        break;
      }
      if (attempt === 2) host.log(`${what} of ${String(id).slice(0, 60)}: the session kept changing, not moved`);
    }
  }
  if (sessionsTreeProvider) sessionsTreeProvider.refresh();
  return changed;
}

/* 0.1.124: the Sessions tree's filter (the search button in its title). text: a part of the name, task or profile;
   red: only the sessions with a red verdict; open: only the ones with a finding that has no verdict yet (the summary's
   openCount: a review not started, or started and not finished). The three combine. This window only: a reload shows
   every session again. */
const sessionFilter = { text: "", red: false, open: false };
const filterActive = () => !!(sessionFilter.text || sessionFilter.red || sessionFilter.open);
// a summary written by a version before 0.1.124 in another window has no openCount (open() rebuilds it at the next start)
const openFindings = (m) => (typeof m.openCount === "number" ? m.openCount : Math.max(0, (m.findingsCount || 0) - (m.verdictsCount || 0)));
function matchesFilter(m, f) {
  if (f.red && m.verdict !== "red") return false;
  if (f.open && !(openFindings(m) > 0)) return false;
  if (!f.text) return true;
  const q = f.text.toLocaleLowerCase();
  return [Lens.displayName(m), m.name, m.task, m.profile, m.group].some((x) =>
    String(x || "")
      .toLocaleLowerCase()
      .includes(q),
  );
}
function filterLabel(f) {
  const bits = [];
  if (f.text) bits.push(`"${f.text}"`);
  if (f.red) bits.push(t("Only Red"));
  if (f.open) bits.push(t("With findings without a verdict"));
  return t("Filter: {0}", bits.join(" · "));
}
function setSessionFilter(next) {
  Object.assign(sessionFilter, next);
  setContextKey("sessionlens.sessionsFiltered", filterActive()); // the Clear filter button in the tree's title
  if (sessionsTreeProvider) sessionsTreeProvider.refresh();
}

// Native tree list of sessions, shown above the webview in the same sidebar container. A plain
// webview list needs an initial click just to hand its iframe mouse/keyboard focus — harmless the
// very first time, but every session tab it opens takes that focus away again, so the very next
// click back in the sidebar repeats the same "focus, then click" pattern. A TreeView is native
// VS Code UI, not embedded content, so its items open on the first real click every time.
let sessionsTreeProvider = null;
const LOOSE = "\nloose"; // the key of the group of sessions with no project: no profile, verdict or agent is named so
class SessionsTreeProvider {
  constructor(context) {
    this.context = context;
    this._onDidChangeTreeData = new vscode.EventEmitter();
    this.onDidChangeTreeData = this._onDidChangeTreeData.event;
  }
  refresh() {
    this._onDidChangeTreeData.fire();
  }
  getTreeItem(item) {
    return item;
  }
  /* The summaries only (store.js meta files), never the sessions themselves. The root has the groups, a group its
     sessions; with a filter, the root starts with a row that says what it is and clears it when clicked. */
  async getChildren(element) {
    if (element) return (element.sessions || []).map((s) => this.toItem(s));
    await host.ready;
    const all = host.storeOpen ? host.store.list() : [];
    if (!all.length) return []; // package.json's viewsWelcome (text + Import button) shows instead
    const list = visibleSessions();
    const by = sessionsGroupBy();
    groupsSeen = groupsMtime();
    const rows = all.length > list.length ? [this.toProjectRow(all.length - list.length)] : [];
    const none = (id, text) => {
      const item = new vscode.TreeItem(text, vscode.TreeItemCollapsibleState.None);
      item.id = id;
      return item;
    };
    rows.push(...this.storageRows(list));
    if (!list.length) return rows.concat(none("project\nnone", t("No session of this project yet")));
    const shown = filterActive() ? list.filter((m) => matchesFilter(m, sessionFilter)) : list;
    if (filterActive()) rows.push(this.toFilterRow(shown.length, list.length));
    if (!shown.length) rows.push(none("filter\nnone", t("No session matches the filter")));
    return rows.concat(this.groupsOf(shown, by, all).map((g) => this.toGroup(by, g)));
  }
  /* The groups of the sessions shown. In a window that shows its project's, the sessions nothing ties to a project are
     in a group of their own at the end (by project and in My groups they have their place), and a group of the person's
     that only other projects' sessions are in is not shown as an empty one. */
  groupsOf(shown, by, all) {
    const mine = narrowed();
    if (by === "custom" && mine) {
      const seen = new Set(visibleSessions().map((m) => m.id));
      const theirs = new Set(all.filter((m) => m.group && !seen.has(m.id)).map((m) => m.group));
      return groupSessions(shown, by, nowMs()).filter((g) => g.items.length || !theirs.has(g.key));
    }
    if (by === "project" || by === "custom" || !mine) return groupSessions(shown, by, nowMs());
    const loose = shown.filter((m) => isHere(m) === null); // with no path at all: whatever the window shows
    const groups = groupSessions(
      shown.filter((m) => !loose.includes(m)),
      by,
      nowMs(),
    );
    return loose.length ? [...groups, { key: LOOSE, label: t("No project"), items: loose }] : groups;
  }
  // what is not as the setting of the storage folders says (0.8.5): each row says it and leads to the way out
  storageRows(list) {
    const row = (id, label, description, tooltip, command, icon) => {
      const item = new vscode.TreeItem(label, vscode.TreeItemCollapsibleState.None);
      Object.assign(item, { id: "storage\n" + id, description, tooltip, iconPath: new vscode.ThemeIcon(icon), contextValue: "sessionlensStorage" });
      item.command = { command: "sessionlens." + command, title: label };
      return item;
    };
    const out = [];
    const away = host.store.unavailable();
    if (away.length)
      out.push(
        row(
          "away",
          t("Storage folder not available"),
          away.map(toHome).join(", "),
          t("The sessions kept there are not in the list, and new ones of that project cannot be saved until the folder is back. Click to look again."),
          "checkStorage",
          "warning",
        ),
      );
    const shown = new Set(list.map((m) => m.id));
    const n = host.store.misplaced().filter((m) => shown.has(m.id)).length;
    if (n)
      out.push(
        row(
          "move",
          t("{0} not in the storage folder of the project", counted(n, "session")),
          t("Move…"),
          t("The setting sessionlens.storageFolders says where this project's sessions are kept. Click to move these there."),
          "moveToStorage",
          "archive",
        ),
      );
    const left = leftBehind();
    if (left.length)
      out.push(
        row(
          "left",
          t("Sessions in a folder no longer in the setting"),
          left.map((x) => toHome(x)).join(", "),
          t("They are not in the list. Click to bring them back into the common storage."),
          "bringBackStorage",
          "archive",
        ),
      );
    return out;
  }
  toProjectRow(hidden) {
    const group = projectScope() === "group" ? groupHere() : null;
    const item = new vscode.TreeItem(scopeName(), vscode.TreeItemCollapsibleState.None);
    item.id = "project\n"; // no session id has a control character (validate.js checkId)
    item.description = t("{0} in other projects — Show all", hidden);
    item.tooltip = group
      ? t("This window shows the sessions of the project group {0}: {1}. Click to show every session.", group.name, group.folders.map(toHome).join(", "))
      : t("This window shows the sessions of the project open in it. Click to show every session.");
    item.iconPath = new vscode.ThemeIcon("root-folder");
    item.command = { command: "sessionlens.showAllProjects", title: t("Show all projects") };
    item.contextValue = "sessionlensProject";
    return item;
  }
  toFilterRow(shown, total) {
    const item = new vscode.TreeItem(filterLabel(sessionFilter), vscode.TreeItemCollapsibleState.None);
    item.id = "filter\n"; // no session id has a control character (validate.js checkId)
    item.description = t("{0} of {1} — Clear", shown, total);
    item.tooltip = t("Click to show every session again");
    item.iconPath = new vscode.ThemeIcon("filter-filled");
    item.command = { command: "sessionlens.clearSessionFilter", title: t("Clear filter") };
    item.contextValue = "sessionlensFilter";
    return item;
  }
  toGroup(by, g) {
    const item = /** @type {import("vscode").TreeItem & { sessions?: object[], groupName?: string }} */ (
      new vscode.TreeItem(g.label, vscode.TreeItemCollapsibleState.Expanded)
    );
    // a session id is never empty and has no "\n" (validate.js checkId), so it cannot be a group's id
    item.id = `group\n${by}\n${g.key}`;
    item.description = String(g.items.length);
    if (!g.items.length) {
      item.description = t("empty — drag sessions here");
      item.collapsibleState = vscode.TreeItemCollapsibleState.None;
    }
    // a group of the person's own has Rename group… and Delete group in its menu
    item.contextValue = by === "custom" && g.key ? "sessionlensGroupCustom" : "sessionlensGroup";
    if (by === "custom") item.groupName = g.key;
    /* No group says how to make a group: on hover, and in its line while there is none yet (My groups chosen before
       any group was made showed every session under No group, and nothing said what to do next) */
    if (by === "custom" && g.key === "") {
      item.tooltip = t("Make a group with + New group in the title, or right-click a session → Move to group…, then drag sessions onto it.");
      if (host.storeOpen && !groupNames(host.store.list()).length) item.description = t("{0} · make a group: + New group above", g.items.length);
    }
    if (g.key === LOOSE) item.tooltip = t("Nothing says which project these are of. Right-click one → Add to this project.");
    if (by === "project" && g.key === "") item.tooltip = t("A text transcript or a claude.ai export names no folder.");
    if (by === "agent" && g.key === "")
      item.tooltip = t("Imported before SessionLens 0.1.124 from a transcript too long to keep. Import again in the session's tab tells the agent.");
    item.sessions = g.items;
    return item;
  }
  toItem(s) {
    const label = Lens.displayName(s) || s.id;
    const item = new vscode.TreeItem(label, vscode.TreeItemCollapsibleState.None);
    item.id = s.id; // the context menu's commands get the item; the id is how they find the session
    item.description = describeSession(s);
    // the other name, then the agent and the session's own group when it has them (0.1.124)
    const other = Lens.otherName(s);
    const tip = [
      other && other !== label ? other : "",
      s.agent && AGENT_GROUPS[s.agent] ? t("Agent: {0}", AGENT_GROUPS[s.agent]) : "",
      s.group ? t("Group: {0}", s.group) : "",
    ];
    if (tip.some(Boolean)) item.tooltip = tip.filter(Boolean).join("\n");
    const colorId = s.verdict === "red" ? "charts.red" : s.verdict === "yellow" ? "charts.yellow" : "charts.green";
    item.iconPath = new vscode.ThemeIcon(s.reviewed ? "check" : "circle-filled", new vscode.ThemeColor(colorId));
    item.command = { command: "sessionlens.openSessionFromTree", title: t("Open session"), arguments: [s.id] };
    item.contextValue = "sessionlensSession";
    return item;
  }
}

/* Phase 6: palette and tree-menu commands. Import and Export verdicts run the sidebar's own code (the page parses and
   analyzes transcripts and builds the export), so the host shows the sidebar, waits for its page:ready and sends it
   { __slCommand }. Open, Rename and Delete are the host's. */
let readyTimeoutMs = 10000; // tests shorten it (module.exports._test)
let viewProvider = null;
const sessionIdOf = (arg) => (typeof arg === "string" ? arg : arg && typeof arg.id === "string" ? arg.id : null);
/* The sessions a menu command is for (0.1.124: the tree can select several). VS Code passes the item clicked and the
   items selected; the selection counts when the clicked one is in it, else only the clicked one. Groups and the filter
   row are left out. */
function sessionIdsOf(arg, selected) {
  const id = sessionIdOf(arg);
  if (!id) return [];
  const sel = (Array.isArray(selected) ? selected : []).filter((it) => it && it.contextValue === "sessionlensSession").map((it) => it.id);
  return sel.includes(id) ? [...new Set(sel)] : [id];
}

async function runInSidebar(name) {
  try {
    await vscode.commands.executeCommand("sessionlensView.focus");
  } catch (e) {
    host.log("could not show the panel: " + String((e && e.message) || e));
  }
  const ok = viewProvider ? await viewProvider.whenReady(readyTimeoutMs) : false;
  if (!ok || !viewProvider.view) {
    host.log(`command ${name}: the panel did not start within ${readyTimeoutMs / 1000} s`);
    vscode.window.showErrorMessage(t("SessionLens: the panel did not open in time. Try again."));
    return false;
  }
  try {
    await viewProvider.view.webview.postMessage({ __slCommand: true, name });
    return true;
  } catch (e) {
    host.log(`command ${name}: ` + String((e && e.message) || e));
    return false;
  }
}

async function openSessionPick(context) {
  await host.ready;
  const list = visibleSessions();
  if (!list.length) {
    vscode.window.showInformationMessage(t("SessionLens: no sessions yet. Import a transcript first."));
    return;
  }
  /** @type {Array<import("vscode").QuickPickItem & { id: string }>} */
  // a session's own group is in its line too, so typing a group's name finds its sessions (0.1.124)
  const items = list.map((m) => ({
    label: Lens.displayName(m) || m.id,
    description: describeSession(m) + (m.group ? " · $(folder) " + m.group : ""),
    detail: Lens.otherName(m) || undefined,
    id: m.id,
  }));
  const pick = await vscode.window.showQuickPick(items, { placeHolder: t("Open a session"), matchOnDescription: true, matchOnDetail: true });
  if (pick) openSessionPanel(context, pick.id);
}

/* The button in the Sessions tree's title (0.1.124): what to group the sessions by. Written to the user's settings, so
   every window groups the same way; the change of the setting redraws the tree (activate()). */
async function pickGroupBy() {
  const cur = sessionsGroupBy();
  /** @type {Array<import("vscode").QuickPickItem & { value: string }>} */
  const items = Object.entries(GROUP_BY).map(([value, g]) => ({
    label: (value === cur ? "$(check) " : "") + t(g.label),
    description: t(g.detail),
    value,
  }));
  const pick = await vscode.window.showQuickPick(items, { title: t("SessionLens: group sessions by"), placeHolder: t(GROUP_BY[cur].label) });
  if (!pick || pick.value === cur) return;
  groupByPicked = pick.value;
  if (sessionsTreeProvider) sessionsTreeProvider.refresh();
  try {
    await vscode.workspace.getConfiguration(CONFIG).update("sessionsGroupBy", pick.value, vscode.ConfigurationTarget.Global);
  } catch (e) {
    const why = String((e && e.message) || e);
    host.log("could not write the setting sessionlens.sessionsGroupBy: " + why);
    vscode.window.showWarningMessage(
      t(
        "SessionLens: the sessions are grouped by {0} in this window, but the choice could not be saved. Reload the window and choose it again.",
        t(GROUP_BY[pick.value].label).toLowerCase(),
      ),
    );
  }
}

/* Move to group… (0.1.124), from a session's menu: one of the groups there are, a new one, or out of its group. The
   sessions are grouped by "My groups" afterwards when they were not: the move would not show otherwise. */
/* + New group (0.1.124), the button in the Sessions tree's title: a name, then the sessions to put into it (a list with
   ticks). A group exists while a session is in it, so none picked makes none. A name there is already adds to that
   group: its sessions come ticked. The tree is grouped by "My groups" afterwards when it was not. */
async function newGroup() {
  await host.ready;
  const list = visibleSessions();
  if (!list.length) {
    vscode.window.showInformationMessage(t("SessionLens: no sessions yet. Import a transcript first."));
    return;
  }
  const name = await vscode.window.showInputBox({ title: t("SessionLens: new group"), prompt: t("Group name"), validateInput: checkGroupName });
  const group = name === undefined ? "" : existingGroup(host.store.list(), name);
  if (!group) return;
  /** @type {Array<import("vscode").QuickPickItem & { id: string }>} */
  const items = list.map((m) => ({
    label: Lens.displayName(m) || m.id,
    description: (m.group && m.group !== group ? t('in "{0}"', m.group) + " · " : "") + describeSession(m),
    picked: m.group === group,
    id: m.id,
  }));
  const picks = /** @type {any} */ (
    await vscode.window.showQuickPick(items, {
      title: t('SessionLens: sessions for "{0}"', group),
      placeHolder: t("Tick the sessions to put into the group"),
      canPickMany: true,
      matchOnDescription: true,
    })
  );
  if (!Array.isArray(picks)) return; // Escape
  // no session ticked: an empty group, to drag sessions onto later (0.1.127)
  if (!picks.length) {
    keepGroups([group]);
    if (sessionsTreeProvider) sessionsTreeProvider.refresh();
  } else
    await setSessionGroups(
      picks.map((p) => p.id),
      group,
    );
  if (sessionsGroupBy() !== "custom") await showMyGroups();
}

async function moveToGroup(arg, selected) {
  await host.ready;
  if (!host.storeOpen) return;
  const ids = sessionIdsOf(arg, selected).filter((x) => host.store.has(x));
  if (!ids.length) return;
  // the group they are all in, if one ("" for none or for several different ones)
  const groupsOf = [...new Set(ids.map((x) => host.store.meta(x).group || ""))];
  const cur = groupsOf.length === 1 ? groupsOf[0] : "";
  const inSome = groupsOf.some(Boolean);
  /** @type {Array<import("vscode").QuickPickItem & { group?: string, make?: boolean }>} */
  const items = [
    ...groupNames(host.store.list())
      .filter((g) => g !== cur)
      .map((g) => ({ label: "$(folder) " + g, group: g })),
    { label: "$(new-folder) " + t("New group…"), make: true },
  ];
  if (cur) items.push({ label: "$(close) " + t('Out of "{0}"', cur), group: "" });
  else if (inSome) items.push({ label: "$(close) " + t("Out of their groups"), group: "" });
  const title = ids.length > 1 ? t("SessionLens: move {0} sessions to a group", ids.length) : t("SessionLens: move to group");
  const pick = await vscode.window.showQuickPick(items, { title, placeHolder: t("Pick a group, or make a new one") });
  if (!pick) return;
  let group = pick.group;
  if (pick.make) {
    const name = await vscode.window.showInputBox({ title: t("SessionLens: new group"), prompt: t("Group name"), validateInput: checkGroupName });
    if (name === undefined || !Lens.cleanGroup(name)) return;
    group = existingGroup(host.store.list(), name);
  }
  await setSessionGroups(ids, group || "");
  if (group && sessionsGroupBy() !== "custom") await showMyGroups();
}
function checkGroupName(v) {
  const s = String(v);
  if (/[\u0000-\u001f\u007f]/.test(s)) return t("A group name is one line.");
  if (s.trim().length > Lens.GROUP_MAX) return t("The name is too long ({0} characters at most).", Lens.GROUP_MAX);
  return null;
}
// groups the tree by "My groups", the same way as a pick of the title button
async function showMyGroups() {
  groupByPicked = "custom";
  if (sessionsTreeProvider) sessionsTreeProvider.refresh();
  try {
    await vscode.workspace.getConfiguration(CONFIG).update("sessionsGroupBy", "custom", vscode.ConfigurationTarget.Global);
  } catch (e) {
    host.log("could not write the setting sessionlens.sessionsGroupBy: " + String((e && e.message) || e));
  }
}
const groupOf = (arg) => (arg && typeof arg.groupName === "string" ? arg.groupName : typeof arg === "string" ? arg : "");
async function renameGroup(arg) {
  const from = groupOf(arg);
  if (!from) return;
  await host.ready;
  const value = await vscode.window.showInputBox({ title: t("SessionLens: rename group"), prompt: t("New name"), value: from, validateInput: checkGroupName });
  // into a group there is in any case (they merge); the group itself is left out, so only its case can change too
  const to =
    value === undefined || !Lens.cleanGroup(value)
      ? ""
      : existingGroup(
          host.store.list().filter((m) => m.group !== from),
          value,
        );
  if (!to || to === from) return;
  await setSessionGroups(
    // the sessions this window shows: the group's sessions of other projects stay where they are (0.8.5)
    visibleSessions()
      .filter((m) => m.group === from)
      .map((m) => m.id),
    to,
  );
  keepGroups([to], [from]); // the kept name moves too: removed first, so a change of case only is kept
  if (sessionsTreeProvider) sessionsTreeProvider.refresh();
}
async function deleteGroup(arg) {
  const name = groupOf(arg);
  if (!name) return;
  await host.ready;
  const ids = visibleSessions() // not the other projects' sessions, which the person does not see (0.8.5)
    .filter((m) => m.group === name)
    .map((m) => m.id);
  const yes = t("Delete group");
  const pick = await vscode.window.showWarningMessage(
    t('SessionLens: delete the group "{0}"?', name),
    { modal: true, detail: t("Its sessions are kept and go to No group.") },
    yes,
  );
  if (pick !== yes) return;
  await setSessionGroups(ids, "");
  keepGroups([], [name]); // after: the sessions leaving it would keep it otherwise
  if (sessionsTreeProvider) sessionsTreeProvider.refresh();
}
/* Dragging sessions onto a group in "My groups" moves them there: onto a group, or onto a session of that group;
   onto No group takes them out. In the other groupings a drop does nothing (a date or a verdict is not chosen). */
const DRAG_MIME = "application/vnd.code.tree.sessionlenssessionstree";
const sessionsDragAndDrop = {
  dragMimeTypes: [DRAG_MIME],
  dropMimeTypes: [DRAG_MIME],
  handleDrag(source, dataTransfer) {
    const ids = source.filter((it) => it && it.contextValue === "sessionlensSession").map((it) => it.id);
    if (ids.length) dataTransfer.set(DRAG_MIME, new vscode.DataTransferItem(ids));
  },
  async handleDrop(target, dataTransfer) {
    if (!target || sessionsGroupBy() !== "custom") return;
    const item = dataTransfer.get(DRAG_MIME);
    const ids = item && Array.isArray(item.value) ? item.value.filter((id) => typeof id === "string" && host.store.has(id)) : [];
    if (!ids.length) return;
    let group;
    if (typeof target.groupName === "string") group = target.groupName;
    else if (target.contextValue === "sessionlensSession" && host.store.has(target.id)) group = host.store.meta(target.id).group || "";
    else return;
    await setSessionGroups(ids, group);
  },
};

/* The search button in the Sessions tree's title (0.1.124). One QuickPick: what is typed filters by name, task or
   profile, and the quick filters below it are switched on and off (a tick shows the ones on). */
async function pickSessionFilter() {
  /** @type {import("vscode").QuickPick<import("vscode").QuickPickItem & { action: string }>} */
  const qp = vscode.window.createQuickPick();
  qp.title = t("SessionLens: filter sessions");
  qp.placeholder = t("Type a part of the name, task or profile, or pick a quick filter");
  qp.value = sessionFilter.text;
  const build = () => {
    const v = qp.value.trim();
    const tick = (on) => (on ? "$(check) " : "");
    const items = [];
    if (v) items.push({ label: "$(search) " + t('Name, task or profile containing "{0}"', v), alwaysShow: true, action: "text" });
    else if (sessionFilter.text) items.push({ label: "$(close) " + t('Without "{0}"', sessionFilter.text), alwaysShow: true, action: "notext" });
    items.push(
      { label: tick(sessionFilter.red) + t("Only Red"), description: t("a red verdict"), alwaysShow: true, action: "red" },
      {
        label: tick(sessionFilter.open) + t("With findings without a verdict"),
        description: t("a review not started or not finished"),
        alwaysShow: true,
        action: "open",
      },
    );
    if (filterActive()) items.push({ label: "$(clear-all) " + t("Clear filter"), alwaysShow: true, action: "clear" });
    qp.items = items;
  };
  build();
  qp.onDidChangeValue(build);
  const pick = await new Promise((resolve) => {
    qp.onDidAccept(() => resolve(qp.selectedItems[0] || qp.activeItems[0]));
    qp.onDidHide(() => resolve(undefined));
    qp.show();
  });
  const text = qp.value.trim().slice(0, 200);
  qp.hide();
  qp.dispose();
  if (!pick) return;
  if (pick.action === "text") setSessionFilter({ text });
  else if (pick.action === "notext") setSessionFilter({ text: "" });
  else if (pick.action === "red") setSessionFilter({ red: !sessionFilter.red });
  else if (pick.action === "open") setSessionFilter({ open: !sessionFilter.open });
  else if (pick.action === "clear") setSessionFilter({ text: "", red: false, open: false });
}

async function renameSession(context, arg) {
  const id = sessionIdOf(arg);
  if (!id) return;
  await host.ready;
  if (!host.storeOpen || !host.store.has(id)) return;
  const m = host.store.meta(id);
  const value = await vscode.window.showInputBox({
    title: t("SessionLens: rename session"),
    prompt: t("New name"),
    value: m.name || Lens.displayName(m),
    validateInput: (v) => (String(v).length > 200 ? t("The name is too long (200 characters at most).") : null),
  });
  if (value === undefined) return;
  const next = value.trim();
  if (!next) return;
  // Open in a tab: the tab renames it, so its own copy and rev stay current (a write from here would conflict with it).
  const panel = sessionPanels.get(id);
  if (panel) {
    try {
      await panel.webview.postMessage({ __slCommand: true, name: "rename", value: next });
      return;
    } catch {
      sessionPanels.delete(id);
    }
  }
  for (let attempt = 0; attempt < 3; attempt++) {
    const r = await host.store.get(id);
    if (!r) return;
    r.session.name = next;
    r.session.nameSet = true;
    const w = await host.store.put(r.session, { baseRev: r.rev });
    if (w.ok) {
      broadcastRefresh(null, { scope: "session", sessionId: id, meta: w.meta });
      if (sessionsTreeProvider) sessionsTreeProvider.refresh();
      return;
    }
  }
  host.log(`rename of ${String(id).slice(0, 60)}: the session kept changing, not renamed`);
  vscode.window.showErrorMessage(t("SessionLens: could not rename the session. Try again."));
}

// one question for every session selected (0.1.124), the names of up to five of them in it
async function deleteSession(context, arg, selected) {
  await host.ready;
  if (!host.storeOpen) return;
  const ids = sessionIdsOf(arg, selected).filter((x) => host.store.has(x));
  if (!ids.length) return;
  const names = ids.map((x) => Lens.displayName(host.store.meta(x)) || x);
  const yes = t("Delete");
  const pick = await vscode.window.showWarningMessage(
    ids.length === 1 ? t('SessionLens: delete the session "{0}"?', names[0]) : t("SessionLens: delete {0} sessions?", ids.length),
    {
      modal: true,
      detail:
        (ids.length === 1
          ? t("Its findings and verdicts are deleted with it. This cannot be undone.")
          : t("Their findings and verdicts are deleted with them. This cannot be undone.")) +
        (ids.length > 1 ? "\n\n" + names.slice(0, 5).join("\n") + (ids.length > 5 ? "\n" + t("and {0} more", ids.length - 5) : "") : ""),
    },
    yes,
  );
  if (pick !== yes) return;
  for (const id of ids) {
    const panel = sessionPanels.get(id);
    if (panel) {
      sessionPanels.delete(id);
      try {
        panel.dispose();
      } catch {
        /* already closed */
      }
    }
    await host.store.delete(id);
    broadcastRefresh(null, { scope: "session", sessionId: id, meta: null });
  }
  if (sessionsTreeProvider) sessionsTreeProvider.refresh();
}

/* 0.1.130: Record Cursor agent runs / Stop recording (the palette, in Cursor only). A Cursor transcript keeps the agent's
   commands but not their output; the hook (media/cursor-hook.js, set up by cursor-hooks.js) writes it to a log the
   import of a Cursor session reads. Only in a local window: the hook runs where the agent runs. */
let cursorHome = () => os.homedir(); // tests set it (_test.setHome)
const inCursor = () => /cursor/i.test((vscode.env && vscode.env.appName) || "");
const hookSource = (context) => fs.readFileSync(vscode.Uri.joinPath(context.extensionUri, "media", "cursor-hook.js").fsPath, "utf8");

async function recordCursorRuns(context) {
  if (vscode.env.remoteName) {
    vscode.window.showWarningMessage(t("SessionLens: recording Cursor agent runs works in a local window only."));
    return;
  }
  const home = cursorHome(),
    p = CursorHooks.paths(home);
  if (CursorHooks.isRecording({ home })) {
    CursorHooks.refresh({ home, hookSource: hookSource(context), exe: process.execPath });
    vscode.window.showInformationMessage(t("SessionLens: Cursor agent runs are already recorded."));
    return;
  }
  // the SessionLens plugin for Cursor records them with its own hook (0.8.0, H4a): a second hook would add nothing
  const plugin = CursorHooks.pluginInstalled({ home });
  if (plugin) {
    host.log("cursor hook: not set, the plugin records the runs: " + plugin);
    vscode.window.showInformationMessage(t("SessionLens: the SessionLens plugin for Cursor ({0}) records the agent's runs already.", plugin));
    return;
  }
  const yes = t("Record");
  const pick = await vscode.window.showWarningMessage(
    t("SessionLens: record what the Cursor agent runs?"),
    {
      modal: true,
      detail: t(
        "A Cursor transcript keeps the agent's commands but not their output, so SessionLens cannot tell a red test run from a green one. SessionLens adds a hook to {0}: after each command and file edit of the agent, Cursor runs {1}, which writes the command's output and the edit to {2}. A Cursor session you import then gets them. Your own hooks are kept. The logs are removed after {3} days. Stop recording removes the hook.",
        p.hooksFile,
        p.wrapper,
        p.logDir,
        CursorHooks.LOG_DAYS,
      ),
    },
    yes,
  );
  if (pick !== yes) return;
  const r = CursorHooks.install({ home, hookSource: hookSource(context), exe: process.execPath });
  if (!r.ok) {
    host.log("cursor hook: could not turn recording on: " + r.error);
    vscode.window.showErrorMessage(t("SessionLens: could not turn recording on: {0}", r.error));
    return;
  }
  host.log(`cursor hook: on, ${p.hooksFile}` + (r.created ? " (new file)" : "") + (r.backup ? `; the file before it: ${p.backup}` : ""));
  const reload = t("Reload Window");
  const next = await vscode.window.showInformationMessage(
    t("SessionLens: Cursor agent runs are recorded from now on. Reload the window so that Cursor picks up the hook."),
    reload,
  );
  if (next === reload) await vscode.commands.executeCommand("workbench.action.reloadWindow");
}

async function stopRecordingCursorRuns() {
  const home = cursorHome();
  const r = CursorHooks.uninstall({ home });
  if (!r.ok) {
    host.log("cursor hook: could not turn recording off: " + r.error);
    vscode.window.showErrorMessage(t("SessionLens: could not turn recording off: {0}", r.error));
    return;
  }
  if (!r.was) {
    vscode.window.showInformationMessage(t("SessionLens: Cursor agent runs are not recorded."));
    return;
  }
  host.log("cursor hook: off" + (r.removedFile ? ", hooks.json removed (nothing else was in it)" : ""));
  vscode.window.showInformationMessage(
    t("SessionLens: recording stopped. The logs in {0} are kept for import and removed after {1} days.", CursorHooks.paths(home).logDir, CursorHooks.LOG_DAYS),
  );
}

/* At each start in Cursor: while recording is on, the copy of the hook becomes this version's; old logs go */
function maintainCursorHook(context) {
  if (!inCursor() || vscode.env.remoteName) return;
  try {
    const home = cursorHome();
    if (CursorHooks.refresh({ home, hookSource: hookSource(context), exe: process.execPath })) host.log("cursor hook: updated to this version");
    const gone = CursorHooks.cleanLogs({ home });
    if (gone) host.log(`cursor hook: ${counted(gone, "log")} older than ${CursorHooks.LOG_DAYS} days removed`);
  } catch (e) {
    host.log("cursor hook: " + String((e && e.message) || e));
  }
}

/* What a picked Cursor transcript gets (0.1.130): the hook's log of its chat over Cursor's database (cursor-db.js), each
   part for itself: the log has every command's output and every edit while recording was on; the database what it
   kept. db: cursorOutputs()'s result; → the same shape, source/editSource naming where each part comes from.
   0.8.13: with no log of this machine's hook, a journal of the chat's Cursor events that another tool wrote, next to the
   transcript (file; CursorHooks.readLogNear): a colleague's transcript with their hooks' journal. Its commands and
   outputs are masked as the hook masks its own. */
function withHookLog(db, id, file) {
  const own = id ? CursorHooks.readLog({ home: cursorHome(), id }) : null;
  const near = !own && id && file ? CursorHooks.readLogNear({ file, id, mask: (s) => Lens.redactSecrets(s).text }) : null;
  if (near) host.log(`cursor: the hook journal next to the transcript: ${path.basename(near.file)}`);
  const log = own || near;
  const out = Object.assign({}, db, { source: db.outputs ? db.source + " database" : db.source });
  if (db.edits) out.editSource = db.source + " database";
  const from = own ? "hook log" : "hook journal next to the transcript";
  if (log && log.outputs.length) Object.assign(out, { outputs: log.outputs, source: from });
  if (log && log.edits.length) Object.assign(out, { edits: log.edits, editSource: from });
  if (log && log.usage) out.usage = log.usage;
  return out;
}

/* 0.1.142: one line per request to a model in <global storage>/usage/ (usage.js), for Settings → Statistics: the task,
   the provider and model, whether it answered, how long, and the tokens the answer reported (r.usage, already in the
   shape of LensAI.replyUsage). An aborted request (the view was closed) counts too. Never the request or the answer. */
function recordUsage(provider, payload, r, t0) {
  if (!host.usage) return;
  try {
    const p = LensAI.PROVIDERS[provider] || {};
    host.usage.record({
      task: payload && payload.task,
      provider,
      model: (payload && typeof payload.model === "string" && payload.model) || p.defaultModel || "",
      ok: !!(r && !r.error),
      ms: Date.now() - t0,
      usage: r && !r.error ? r.usage || null : null,
      error: r && r.error ? String(r.error.code || "failed") : undefined,
    });
  } catch (e) {
    host.log("could not count a request's tokens: " + String((e && e.message) || e));
  }
}

/* 0.1.141: the developer's log (devlog.js). While the setting sessionlens.devLog is on, what the person does in the
   panel (dev:event from the page: imports, analyses, verdicts, skills, errors) and what the host does in reply (each
   model or CLI request and its answer, the Output channel's lines, changed settings) go to
   ~/.sessionlens/dev/<day>-<editor>.jsonl, so a run can be read afterwards as it was. A note for review (a command)
   adds what the person saw, with the session that was in front. The status bar says that it is on. Local only. */
let devHome = () => os.homedir(); // tests set it (_test.setDevHome)
const DEV_WIN = Math.random().toString(36).slice(2, 8); // this window, in each line
/** @typedef {{ log: ReturnType<typeof DevLog.createDevLog> | null, item: any, picked: boolean | null }} DevState */
/** @type {DevState & { lastView: object | null, lastVerdict: object | null, context: any }} */
const dev = { log: null, item: null, picked: null, lastView: null, lastVerdict: null, context: null };
const devDir = () => path.join(devHome(), ".sessionlens", "dev");
// the last Start or Stop in this window wins until the setting changes (a .vsix installed into an open window cannot write it)
function devLogSetting() {
  if (dev.picked !== null) return dev.picked;
  try {
    const i = vscode.workspace.getConfiguration(CONFIG).inspect("devLog");
    return !!(i && i.globalValue === true);
  } catch {
    return false;
  }
}
/* Write to project (Phase 12, step C, 0.1.155; the owner's decision 3c, 08.12): the files of a preset of rules, as the
   page built them (validate.js lets through only presetwrite.js's paths), into the first folder of the workspace. Every
   file that changes is shown as a diff of what is there and what is proposed; nothing is written until the person says
   so. Then one WorkspaceEdit: the files open in the editor unsaved, Undo takes it back, the person saves. A file or a
   block with text SessionLens did not write is named first. With exclude, the files of SessionLens's own (not
   CLAUDE.md or AGENTS.md) get a line in .git/info/exclude, git's own list of files to ignore in this copy only. */
/* The editor's diagnostics (Phase 12, step F, 0.1.158; the owner's decision 4b of 08.12). While the setting
   sessionlens.watchDiagnostics is on (off by default), the host counts the problems ESLint and Ruff report in the test
   files the agent wrote or edited in the newest imported session, by the topic of the check each maps to (the lint
   rule maps: playwright/no-raw-locators → raw_locator → locators), and shows the count as a badge on the SessionLens
   view, not a notification. Only those files: a diagnostic says nothing of who wrote the code, so the agent's own
   files keep the signal about the agent. Starter rules show the counts by their topics. Counted again 3 s after the
   diagnostics change, and when a session is imported. */
const DIAG_DELAY_MS = 3000;
const diag = { sub: null, timer: null, last: null };
const DIAG_CHECKS = Object.assign({}, ...Object.values(LensLint.RULE_MAPS));
const watchDiagnostics = () => vscode.workspace.getConfiguration(CONFIG).get("watchDiagnostics") === true;
// the key a lint rule map uses for an editor diagnostic: ESLint's rule id as it is, Ruff's code after "ruff/"
function diagKey(d) {
  const code = d && d.code && typeof d.code === "object" ? d.code.value : d && d.code;
  if (code == null) return null;
  const src = String((d && d.source) || "").toLowerCase();
  return src === "eslint" ? String(code) : src === "ruff" ? "ruff/" + code : null;
}
async function countDiagnostics() {
  await host.ready;
  const m = visibleSessions().find((x) => x.id !== DEMO_ID);
  if (!m) return null;
  const got = await host.store.get(m.id).catch(() => null);
  const s = got && got.session;
  if (!s || !Array.isArray(s.events)) return null;
  const cfg = Lens.profile(s.profile);
  const root = String(s.project || "").replace(/^~(?=[\\/]|$)/, os.homedir());
  const files = [...new Set(s.events.filter((e) => (e.kind === "write" || e.kind === "edit") && e.file && Lens.isTestFile(e.file, cfg)).map((e) => e.file))];
  const topics = {};
  let total = 0,
    withProblems = 0;
  for (const f of files) {
    const abs = String(f).replace(/^~(?=[\\/]|$)/, os.homedir());
    // resolved, so that a path from ~ (with "/") has the separators of this system (Windows: "\\")
    const full = path.isAbsolute(abs) ? path.resolve(abs) : root ? path.resolve(root, abs) : null;
    if (!full) continue;
    let n = 0;
    for (const d of vscode.languages.getDiagnostics(vscode.Uri.file(full)) || []) {
      const hit = DIAG_CHECKS[diagKey(d)];
      const topic = hit && (LensChecks.CHECKS[hit[0]] || {}).topic;
      if (!topic) continue;
      const t = (topics[topic] = topics[topic] || { problems: 0, files: new Set() });
      t.problems++;
      t.files.add(f);
      n++;
    }
    total += n;
    if (n) withProblems++;
  }
  return {
    session: Lens.displayName(m) || m.id,
    files: files.length,
    withProblems,
    total,
    topics: Object.fromEntries(Object.entries(topics).map(([k, v]) => [k, { problems: v.problems, files: v.files.size }])),
  };
}
function diagBadge() {
  const v = viewProvider && viewProvider.view;
  if (!v) return;
  const d = diag.last;
  try {
    v.badge =
      d && d.total
        ? {
            value: d.total,
            tooltip: t(
              "SessionLens: the editor reports problems in the tests the agent wrote in {1}: {2} ({0} in all). Starter rules on the Calibration tab have these topics.",
              d.total,
              d.session,
              Object.entries(d.topics)
                .sort((a, b) => b[1].problems - a[1].problems)
                .map(([k, x]) => `${I18N.t("topic_" + k).toLowerCase()} ${x.problems}`)
                .join(", "),
            ),
          }
        : undefined;
  } catch {
    /* the view is gone */
  }
}
async function recountDiagnostics() {
  diag.timer = null;
  const before = JSON.stringify(diag.last);
  diag.last = diag.sub ? await countDiagnostics().catch(() => null) : null;
  diagBadge();
  if (JSON.stringify(diag.last) !== before) {
    broadcastRefresh(null, { scope: "diagnostics", diagnostics: diag.last });
    devWrite("diagnostics", diag.last ? { total: diag.last.total, files: diag.last.files, topics: diag.last.topics } : { off: true });
  }
}
function scheduleDiagnostics(ms = DIAG_DELAY_MS) {
  if (diag.timer) clearTimeout(diag.timer);
  diag.timer = setTimeout(() => recountDiagnostics(), ms);
}
// on and off with the setting: off drops the listener, the count and the badge
function applyDiagnostics(context) {
  const on = watchDiagnostics() && !!(vscode.languages && vscode.languages.onDidChangeDiagnostics);
  if (on && !diag.sub) {
    diag.sub = vscode.languages.onDidChangeDiagnostics(() => scheduleDiagnostics());
    context.subscriptions.push(diag.sub);
    scheduleDiagnostics(0);
  } else if (!on && diag.sub) {
    diag.sub.dispose();
    diag.sub = null;
    scheduleDiagnostics(0);
  }
}

/* The manifests of a session's project folder (0.1.157), for the hint of a profile at import (Lens.profileHint): only
   when that folder is open in this window (a workspace folder or inside one), since its path comes from a transcript;
   only the names Lens.MANIFEST_NAMES lists and up to 5 *.csproj, each up to 256 KB, as text. Anything else: none. */
const MANIFEST_MAX = 256 * 1024;
async function projectManifests(dir) {
  const expand = String(dir).replace(/^~(?=[\\/]|$)/, os.homedir());
  if (!path.isAbsolute(expand)) return { files: [] };
  const folders = (vscode.workspace.workspaceFolders || []).map((f) => f.uri.fsPath);
  const same = (a, b) => (process.platform === "win32" || process.platform === "darwin" ? a.toLowerCase() === b.toLowerCase() : a === b);
  if (!folders.some((f) => same(path.resolve(f), path.resolve(expand)) || V.isInside(f, expand))) return { files: [] };
  let names = [];
  try {
    names = fs.readdirSync(expand);
  } catch {
    return { files: [] };
  }
  const want = [...Lens.MANIFEST_NAMES.filter((n) => names.includes(n)), ...names.filter((n) => /\.csproj$/i.test(n)).slice(0, 5)];
  const files = [];
  for (const name of want)
    try {
      const full = path.join(expand, name);
      const st = fs.statSync(full);
      if (st.isFile() && st.size <= MANIFEST_MAX) files.push({ name, text: fs.readFileSync(full, "utf8") });
    } catch {
      /* gone or unreadable: left out */
    }
  return { files };
}

const PRESET_SCHEME = "sessionlens-preset";
const PRESET_HASHES = "presetWrites"; // globalState: { "<folder>|<path>": the hashes of what SessionLens last wrote there }
const presetProposed = new Map(); // a diff's right side (and an empty left one), by its URI
let presetSeq = 0;
async function readText(uri) {
  try {
    await vscode.workspace.fs.stat(uri);
  } catch {
    return null;
  }
  // an open document's text, with what the person has not saved yet
  return (await vscode.workspace.openTextDocument(uri)).getText();
}
async function writeToProject(context, payload) {
  const folder = (vscode.workspace.workspaceFolders || [])[0];
  if (!folder) return { error: t("Open your project's folder in this window first: the files go into it.") };
  const hashes = Object.assign({}, context.globalState.get(PRESET_HASHES) || {});
  const plan = [];
  for (const f of payload.files) {
    const uri = vscode.Uri.joinPath(folder.uri, ...f.path.split("/"));
    if (!V.isInside(folder.uri.fsPath, uri.fsPath)) return { error: t("SessionLens: a file would land outside the project's folder") };
    const current = await readText(uri);
    const key = folder.uri.fsPath + "|" + f.path;
    const next = f.mode === "block" ? PresetWrite.blockText(current, f.content) : PresetWrite.fileText(current, f.content, hashes[key]);
    if (!PresetWrite.same(next.text, current)) plan.push({ path: f.path, mode: f.mode, uri, current, text: next.text, edited: next.edited, key });
  }
  const exclude = payload.exclude ? payload.files.filter((f) => f.mode === "file").map((f) => f.path) : [];
  if (!plan.length && !exclude.length) return { ok: true, same: true };
  for (const x of plan) {
    const n = ++presetSeq;
    const right = vscode.Uri.parse(`${PRESET_SCHEME}:/${x.path}?proposed-${n}`);
    presetProposed.set(right.toString(), x.text);
    let left = x.uri;
    if (x.current == null) {
      left = vscode.Uri.parse(`${PRESET_SCHEME}:/${x.path}?none-${n}`);
      presetProposed.set(left.toString(), "");
    }
    await vscode.commands.executeCommand("vscode.diff", left, right, t("{0} ↔ SessionLens's proposal", x.path), { preview: false });
  }
  const write = t("Write");
  const list = plan.map((x) => x.path).join(", ");
  const edited = plan.filter((x) => x.edited).map((x) => x.path);
  const answer = !plan.length
    ? write
    : edited.length
      ? await vscode.window.showWarningMessage(
          t("SessionLens: {0} has text SessionLens did not write. Look at the diff: it would be replaced. Write anyway?", edited.join(", ")),
          write,
        )
      : await vscode.window.showInformationMessage(
          t("SessionLens: write {0}? The diff shows what changes; the files stay unsaved until you save them.", list),
          write,
        );
  if (answer !== write) return { ok: false, cancelled: true };
  if (plan.length) {
    const edit = new vscode.WorkspaceEdit();
    for (const x of plan) {
      if (x.current == null) {
        edit.createFile(x.uri, { ignoreIfExists: true });
        edit.insert(x.uri, new vscode.Position(0, 0), x.text);
      } else {
        const doc = await vscode.workspace.openTextDocument(x.uri);
        edit.replace(x.uri, new vscode.Range(doc.positionAt(0), doc.positionAt(doc.getText().length)), x.text);
      }
    }
    if (!(await vscode.workspace.applyEdit(edit))) return { error: t("SessionLens: the editor did not take the change") };
    for (const x of plan) {
      if (x.mode === "file") hashes[x.key] = PresetWrite.storedAfter(hashes[x.key], x.text);
      await vscode.window.showTextDocument(x.uri, { preview: false });
    }
    await context.globalState.update(PRESET_HASHES, hashes);
  }
  // .git/info/exclude: only where the folder is a repository's own (a worktree's .git is a file: left alone)
  let excluded = [],
    noGit = false;
  if (exclude.length) {
    const git = vscode.Uri.joinPath(folder.uri, ".git");
    let isDir = false;
    try {
      isDir = (await vscode.workspace.fs.stat(git)).type === vscode.FileType.Directory;
    } catch {
      isDir = false;
    }
    if (!isDir) noGit = true;
    else {
      const file = vscode.Uri.joinPath(git, "info", "exclude");
      let cur = null;
      try {
        cur = Buffer.from(await vscode.workspace.fs.readFile(file)).toString("utf8");
      } catch {
        cur = null;
      }
      const ex = PresetWrite.excludeText(cur, exclude);
      if (ex.added.length) {
        await vscode.workspace.fs.createDirectory(vscode.Uri.joinPath(git, "info"));
        await vscode.workspace.fs.writeFile(file, Buffer.from(ex.text, "utf8"));
      }
      excluded = ex.added;
    }
  }
  devWrite("write-project", { files: plan.map((x) => ({ path: x.path, mode: x.mode, edited: x.edited, created: x.current == null })), excluded, noGit });
  return { ok: true, files: plan.map((x) => x.path), excluded, noGit };
}

function devWrite(kind, data) {
  if (dev.log) dev.log.write(kind, data);
}
// a session as the developer's log names it: its id and name, and the orchestrator's id when it came from the inbox
function devSessionRef(s, extra) {
  return Object.assign({ session: s.id, name: String(s.name || "") }, s.inbox && s.inbox.id ? { inbox: s.inbox.id } : {}, extra || {});
}
// a page's own event: its kind is from validate.js's list, its data an object
function devEvent(where, kind, data) {
  if (!dev.log) return;
  const d = Object.assign({ page: where }, data);
  if (kind === "view") dev.lastView = d;
  if (kind === "verdict") dev.lastVerdict = d;
  devWrite(kind, d);
}
// a model or CLI request and its answer; payload: what the page sent (no key: the host adds it, the page never has it)
function devModel(kind, where, payload, r, t0) {
  if (!dev.log) return;
  const p = Object.assign({}, payload);
  delete p.baseUrl; // the host's, not the page's
  if (p.schema) p.schema = true;
  devWrite(
    kind,
    Object.assign(
      { page: where, ms: Date.now() - t0 },
      p,
      r && r.error ? { error: r.error } : { text: r && r.text, costUsd: r && r.costUsd, usage: r && r.usage },
    ),
  );
}
// storage:set: the settings that changed (without keys) and the other keys written; the rules' switches with their values
function devStorage(context, where, values) {
  const out = { page: where, keys: Object.keys(values) };
  if (values.settings && typeof values.settings === "object") {
    const before = Object.assign({}, Secrets.stripSecrets(context.globalState.get("settings") || {}), configuredSettings(false));
    const after = Secrets.stripSecrets(values.settings);
    const changed = {};
    for (const k of new Set([...Object.keys(before), ...Object.keys(after)]))
      if (JSON.stringify(before[k]) !== JSON.stringify(after[k]) && k !== "tokenPrices") changed[k] = after[k] === undefined ? null : after[k];
    if (!Object.keys(changed).length && out.keys.length === 1) return; // a save that changed nothing
    out.settings = changed;
  }
  if (values.ruleOverrides) out.ruleOverrides = values.ruleOverrides;
  devWrite("storage", out);
}
function devStartInfo(context, why, removed) {
  return {
    why,
    file: dev.log.file(),
    version: context.extension && context.extension.packageJSON ? context.extension.packageJSON.version : "",
    editor: (vscode.env && vscode.env.appName) || "",
    editorVersion: vscode.version || "",
    remote: vscode.env.remoteName || "",
    platform: process.platform,
    sessions: host.storeOpen ? host.store.list().length : null,
    settings: Object.assign({}, Secrets.stripSecrets(context.globalState.get("settings") || {}), configuredSettings(false)),
    removedOld: removed,
  };
}
// starts or stops the log as the setting (or this window's last pick) says; why: what made it change
function applyDevLog(why) {
  const context = dev.context;
  const on = devLogSetting();
  if (on && !dev.log) {
    let failed = false;
    dev.log = DevLog.createDevLog({
      dir: devDir(),
      editor: inCursor() ? "cursor" : "vscode",
      win: DEV_WIN,
      redact: (text) => Lens.redactSecrets(text).text,
      onError: (e) => {
        if (failed) return; // once: host.log writes to this log too
        failed = true;
        host.log("dev log: could not write: " + String((e && e.message) || e));
      },
    });
    const removed = dev.log.clean();
    dev.log.write("start", devStartInfo(context, why, removed));
    host.log(`dev log: on, ${dev.log.file()}`);
    /* at the start of a window the store is not open yet, and the start line has sessions: null (22 of 25 in the
       owner's log): their count follows once it is (0.1.159) */
    if (!host.storeOpen)
      Promise.resolve(host.ready)
        .then(() => {
          if (dev.log && host.storeOpen) dev.log.write("store", { sessions: host.store.list().length });
        })
        .catch(() => {});
  } else if (!on && dev.log) {
    host.log("dev log: off");
    dev.log.write("stop", { why });
    dev.log = null;
    dev.lastView = dev.lastVerdict = null;
  } else return;
  showDevItem(!!dev.log);
  // the pages start or stop sending their events
  for (const w of activeWebviews) {
    try {
      w.postMessage({ __slDev: true, on: !!dev.log });
    } catch {
      activeWebviews.delete(w);
    }
  }
}
function showDevItem(on) {
  if (!dev.item) {
    if (!on || !vscode.window.createStatusBarItem) return;
    dev.item = vscode.window.createStatusBarItem(vscode.StatusBarAlignment ? vscode.StatusBarAlignment.Left : 1, -100);
    dev.item.name = "SessionLens dev log";
    dev.item.text = "$(record) SessionLens dev log";
    dev.item.command = "sessionlens.devLogMenu";
    if (dev.context) dev.context.subscriptions.push(dev.item);
  }
  dev.item.tooltip = t("SessionLens is writing a developer's log to {0}. Click for a note for review, the log, or Stop.", devDir());
  if (on) dev.item.show();
  else dev.item.hide();
}
async function setDevLog(on) {
  dev.picked = on;
  applyDevLog("command");
  try {
    await vscode.workspace.getConfiguration(CONFIG).update("devLog", on, vscode.ConfigurationTarget.Global);
  } catch (e) {
    host.log("could not write the setting sessionlens.devLog: " + String((e && e.message) || e) + "; this window keeps the choice");
  }
}
async function startDevLog() {
  if (dev.log) {
    vscode.window.showInformationMessage(t("SessionLens: the dev log is already on: {0}", dev.log.file()));
    return;
  }
  await setDevLog(true);
  vscode.window.showInformationMessage(
    t(
      "SessionLens: the dev log is on. What you do in SessionLens and every model request go to {0}, on this computer only.",
      dev.log ? dev.log.file() : devDir(),
    ),
  );
}
async function stopDevLog() {
  if (!dev.log) {
    vscode.window.showInformationMessage(t("SessionLens: the dev log is off."));
    return;
  }
  await setDevLog(false);
  vscode.window.showInformationMessage(t("SessionLens: the dev log is off. Its files stay in {0} for {1} days.", devDir(), DevLog.KEEP_DAYS));
}
async function openDevFolder() {
  try {
    fs.mkdirSync(devDir(), { recursive: true });
  } catch {
    /* openExternal says so */
  }
  await vscode.env.openExternal(vscode.Uri.file(devDir()));
}
async function openDevFile() {
  if (!dev.log) return openDevFolder();
  await dev.log.flush();
  await vscode.commands.executeCommand("vscode.open", vscode.Uri.file(dev.log.file()));
}
// a line for whoever reads the log: what happened, what was expected; the session in front and the last verdict with it
async function devNote() {
  if (!dev.log) {
    const start = t("Start dev log");
    const pick = await vscode.window.showInformationMessage(t("SessionLens: the dev log is off. A note goes into it."), start);
    if (pick !== start) return;
    await setDevLog(true);
    if (!dev.log) return;
  }
  const view = dev.lastView;
  const text = await vscode.window.showInputBox({
    title: t("SessionLens: note for review"),
    prompt: view && view.session ? t("About {0}: what happened, and what you expected", view.name || view.session) : t("What happened, and what you expected"),
    validateInput: (v) => (String(v).length > 5000 ? t("The note is too long (5000 characters at most).") : null),
  });
  if (!text || !text.trim()) return;
  devWrite("note", { text: text.trim(), view, lastVerdict: dev.lastVerdict });
  vscode.window.showInformationMessage(t("SessionLens: noted in {0}", dev.log.file()));
}
// the status bar item's menu
async function devMenu() {
  /** @type {Array<import("vscode").QuickPickItem & { run: () => any }>} */
  const items = [
    { label: "$(note) " + t("Note for review…"), run: devNote },
    { label: "$(go-to-file) " + t("Open today's log"), run: openDevFile },
    { label: "$(folder-opened) " + t("Open dev log folder"), run: openDevFolder },
    { label: "$(debug-stop) " + t("Stop dev log"), run: stopDevLog },
  ];
  const pick = await vscode.window.showQuickPick(items, { title: t("SessionLens dev log") });
  if (pick) await pick.run();
}

/* The migrations, in order, then the session store (phase 7: one function, so the integration tests can run it
   again on data they wrote in the old formats). Each step logs its own failure and the next one still runs. */
function runMigrations(context) {
  return migrateSecrets(context)
    .catch((e) => host.log("API key migration failed: " + String((e && e.message) || e)))
    .then(() => migrateHostOwned(context))
    .catch((e) => host.log("settings migration failed: " + String((e && e.message) || e)))
    .then(() => migrateSettingsToConfig(context))
    .catch((e) => host.log("migration to VS Code settings failed: " + String((e && e.message) || e)))
    .then(async () => {
      await host.store.open();
      host.storeOpen = true;
      try {
        await migrateSessions(context, host.store);
      } catch (e) {
        const why = String((e && e.message) || e);
        host.log("migration of sessions to files stopped: " + why + ". The old data is kept; the next start tries again.");
        const openLog = t("Open log");
        Promise.resolve(
          vscode.window.showErrorMessage && vscode.window.showErrorMessage(t("SessionLens: could not move sessions to files: {0}", why), openLog),
        ).then((pick) => {
          if (pick === openLog && host.output) host.output.show();
        });
      }
      if (sessionsTreeProvider) sessionsTreeProvider.refresh(); // pages ask for the list only after this (session:list waits for host.ready)
    })
    .catch((e) => host.log("could not open the session folder: " + String((e && e.stack) || e)));
}

/* exp/mcp, PR 2: the orchestrator's inbox (media/inbox.js). `sessionlens mcp` puts a session a person should look at
   into ~/.sessionlens/inbox/ (submit_session with toPanel); this window takes it at its start, when it comes back into
   focus and every 20 seconds, imports it as a file the person picked would be, into the group "From orchestrator",
   and says so. The import is the host's (Lens.importAny, as the CLI does it); the analysis is the sidebar's, which
   analyzes in the background every session saved with analyzedGen "", and a session's tab when it opens. Never
   written into the store behind a page's back: through host.store, as a page's session:put is.
   While the inbox folder exists, the counts of this editor's verdicts go to ~/.sessionlens/verdicts/<editor>.json
   after each change, for the server's calibration. No folder, no file: nothing for a person who never used it.
   sessionlens.orchestratorInbox turns both off. */
let inboxHome = () => os.homedir(); // tests set it (_test.setInboxHome)
let inboxContext = null;
const INBOX_GROUP = "From orchestrator";
const INBOX_EVERY_MS = 20000;
const editorTag = () => (inCursor() ? "cursor" : "vscode");
function inboxOn() {
  try {
    return vscode.workspace.getConfiguration(CONFIG).get("orchestratorInbox") !== false;
  } catch {
    return true;
  }
}
// one pass after another: a timer and a focus at once would take each item once anyway (the rename), not list twice
let inboxQueue = Promise.resolve([]);
function takeInbox(why, now) {
  inboxQueue = inboxQueue.then(
    () => takeInboxNow(why, now),
    () => takeInboxNow(why, now),
  );
  return inboxQueue;
}
/* Whose an item is (0.8.5). Every window looks into the one inbox, so the first to look took the session and showed its
   message: in the owner's case the window of another project. A window takes at once the items of a folder it has open:
   the one the orchestrator's server runs in, or the one the session ran in. The others it leaves for that window, which
   looks every 20 seconds, and takes after OTHERS_MS: the project may not be open at all. An item that says neither
   folder is anybody's. */
const OTHERS_MS = 30000;
const ranIn = (item) => (item && typeof item.text === "string" ? Lens.transcriptOrigin(item.text, {}).project : "");
function wantsItem(item, age) {
  /* its project's storage folder is not there (0.8.5): the session waits in the inbox until it is, rather than being kept
     elsewhere or set aside as one that cannot be read */
  const at = host.store.placeOf({ project: ranIn(item), folder: item && item.folder });
  if (at && host.store.unavailable().includes(at.folder)) return false;
  if (age >= OTHERS_MS) return true;
  const ran = ranIn(item);
  return isHere({ folder: item && item.folder, project: ran }) !== false;
}
/* What another window wrote into the store since this one looked: its list is read again, so a session that window took
   is here too, and not only once this window comes into focus (0.8.5). */
let resultsSeen = 0;
async function seeOtherWindows() {
  let at = 0;
  try {
    at = fs.statSync(Inbox.resultsDir(inboxHome())).mtimeMs; // each change to a session of the inbox writes its result
  } catch {
    return; // none yet
  }
  if (at === resultsSeen || !host.storeOpen) return;
  resultsSeen = at;
  const changed = await host.store.refreshIfChanged();
  // one by one, not "index": that draws an open session again, and a note the person is typing there would be lost
  for (const id of changed) broadcastRefresh(null, { scope: "session", sessionId: id, meta: host.store.meta(id) || null });
  if (changed.length && sessionsTreeProvider) sessionsTreeProvider.refresh();
}
async function takeInboxNow(why, now = Date.now()) {
  if (!inboxOn() || !fs.existsSync(Inbox.inboxDir(inboxHome()))) return [];
  await host.ready;
  if (host.storeOpen && host.store.unavailable().length) await syncStorage(); // a disk that is back
  const made = [];
  await seeOtherWindows();
  for (const t of Inbox.claim(inboxHome(), `${editorTag()}-${process.pid}`, now, wantsItem)) {
    try {
      const s = sessionFromInbox(t.item);
      const r = await host.store.put(s, { analyzedGen: "" });
      if (!r.ok) throw new Error(r.error || "the store did not take it");
      Inbox.done(t.file);
      writeInboxResult(s, false);
      made.push(s);
      host.log(`inbox: "${s.name}" from the orchestrator, ${s.events.length} steps (${why})`);
    } catch (e) {
      Inbox.bad(t.file, t.id);
      host.log(`inbox: ${t.id} could not be imported and is kept as ${t.id}.bad: ${String((e && e.message) || e)}`);
    }
  }
  await takeSuggestions(why, now);
  if (!made.length) return made;
  broadcastRefresh(null, { scope: "index" });
  if (sessionsTreeProvider) sessionsTreeProvider.refresh();
  writeVerdictCounts();
  const msg =
    made.length === 1 ? `SessionLens: a session from the orchestrator, "${made[0].name}"` : `SessionLens: ${made.length} sessions from the orchestrator`;
  Promise.resolve(vscode.window.showInformationMessage(msg, "Open")).then(
    (b) => {
      if (b === "Open" && inboxContext)
        for (const s of made)
          try {
            openSessionPanel(inboxContext, s.id);
          } catch (e) {
            host.log(`inbox: could not open "${s.name}": ${String((e && e.message) || e)}`);
          }
    },
    () => {},
  );
  return made;
}
/* 0.1.148, path B: the verdicts an orchestrator suggested (suggest_verdicts, inbox/suggest/<id>.json) into the session
   of its inbox item, next to a model's (LensSuggest.fromKeys, merge): only by the editor that took the item, so VS Code
   and Cursor open at once do not race. A session not taken yet keeps the file; one deleted, or gone, drops it. Another
   window of this editor may have taken the session after this one read its list (0.8.5: the owner's suggestions were
   dropped so): seeOtherWindows() reads it again first, and a session that is not there keeps the file for a while. */
const SUGGEST_WAIT_MS = 10 * 60000;
async function takeSuggestions(why, now = Date.now()) {
  const home = inboxHome();
  for (const w of Inbox.pendingSuggestions(home)) {
    const at = Inbox.stateOf(home, w.id);
    if (at && at.state === "waiting") continue;
    if (at && at.result && at.result.editor && at.result.editor !== editorTag()) continue; // the other editor's
    const id = at && at.state !== "deleted" ? await sessionOfInbox(w.id) : null;
    if (!id) {
      if (!(at && at.state === "deleted") && now - Date.parse(w.body.at) < SUGGEST_WAIT_MS) continue;
      fs.rmSync(w.file, { force: true });
      host.log(`inbox: suggestions for ${w.id}, whose session is not here, dropped`);
      continue;
    }
    let n = 0,
      reviewed = false,
      named = 0; // of them, those that name a finding the session has
    for (let attempt = 0; attempt < 3; attempt++) {
      const r = await host.store.get(id);
      if (!r) break;
      reviewed = !!r.session.reviewed;
      const items = LensSuggest.fromKeys(w.body.findings, r.session.events || []);
      n = Object.keys(items).length;
      const has = new Set([...(r.session.findings || []), ...(r.session.calibHidden || [])].map((f) => Lens.fkey(f)));
      named = Object.keys(items).filter((k) => has.has(k)).length;
      r.session.suggest = LensSuggest.merge(r.session.suggest || null, { at: String(w.body.at || ""), items }, "orchestrator");
      const put = await host.store.put(r.session, { baseRev: r.rev });
      if (put.ok) {
        broadcastRefresh(null, { scope: "session", sessionId: id, meta: put.meta });
        break;
      }
    }
    fs.rmSync(w.file, { force: true });
    const name = (host.store.meta(id) || {}).name || id;
    host.log(`inbox: the orchestrator's suggestions for ${counted(n, "finding")} of "${name}" (${why})${reviewed ? ", after it was marked reviewed" : ""}`);
    /* 0.1.152: they came after the person marked the session reviewed, so the person decided without them (the owner's
       DD24 of 07.12: two sessions of three). Said once, with Open: the verdicts may be worth a second look. */
    if (reviewed && named)
      Promise.resolve(
        vscode.window.showInformationMessage(`SessionLens: the orchestrator's suggestions for "${name}" came after you marked it reviewed`, "Open"),
      ).then(
        (b) => {
          if (b === "Open" && inboxContext)
            try {
              openSessionPanel(inboxContext, id);
            } catch (e) {
              host.log(`inbox: could not open "${name}": ${String((e && e.message) || e)}`);
            }
        },
        () => {},
      );
    // for the developer's log (0.1.148): how many it sent and how many name a finding the session has, no text
    if (dev.log) {
      const r = await host.store.get(id).catch(() => null);
      const keys = new Set(r ? [...(r.session.findings || []), ...(r.session.calibHidden || [])].map((f) => Lens.fkey(f)) : []);
      const sent = (w.body.findings || []).filter((x) => x && typeof x.key === "string");
      devWrite("suggest-orchestrator", {
        inbox: w.id,
        session: id,
        name: (host.store.meta(id) || {}).name || "",
        findings: sent.length,
        matched: sent.filter((x) => keys.has(x.key)).length,
        variants: n ? sent.reduce((t, x) => t + (Array.isArray(x.variants) ? x.variants.length : 0), 0) : 0,
        reviewed, // 0.1.152: they came after the person marked it reviewed
      });
    }
  }
}
// the session that came from inbox item `inboxId`: the group From orchestrator first, then the others (moved by hand)
async function sessionOfInbox(inboxId) {
  const metas = host.store.list();
  for (const m of [...metas.filter((x) => x.group === INBOX_GROUP), ...metas.filter((x) => x.group !== INBOX_GROUP)]) {
    const r = await host.store.get(m.id).catch(() => null);
    if (r && r.session && r.session.inbox && r.session.inbox.id === inboxId) return m.id;
  }
  return null;
}
// as the sidebar's importText builds a session, without its analysis (the page's, see above)
function sessionFromInbox(item) {
  if (!Lens.PROFILES.includes(item.profile)) throw new Error(`unknown profile "${item.profile}"`);
  const cfg = Lens.profile(item.profile);
  const text = item.text;
  const res = Lens.importAny(text, cfg, {});
  const convs = Array.isArray(res) && res.length && res[0].events ? res : [{ events: res }];
  const events = (convs[0] && convs[0].events) || [];
  if (!events.length) throw new Error("no steps read");
  const origin = Lens.transcriptOrigin(text, {});
  const s = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name: String(item.name || "session").slice(0, 200),
    nameSet: true,
    task: String(item.task || "").slice(0, 200),
    profile: cfg.profile,
    created: new Date().toISOString(),
    events,
    findings: [],
    verdicts: {},
    spec: String(item.spec || ""),
    dropped: [],
    source_text: text.length < 400000 ? text : "",
    agent: origin.agent,
    project: origin.project,
    usage: Lens.usageOf(text, {}) || undefined,
    seg: null,
    importGen: Lens.IMPORT_GEN,
    group: INBOX_GROUP,
    folder: typeof item.folder === "string" && path.isAbsolute(item.folder) ? toHome(item.folder) : undefined, // its project (0.8.5)
    inbox: { id: String(item.id || ""), created: String(item.created || "") },
    // the log's path, when the orchestrator gave one: Import again reads it again (0.1.147)
    source_file: typeof item.file === "string" && path.isAbsolute(item.file) ? item.file : undefined,
    source_sig: typeof item.file === "string" && path.isAbsolute(item.file) ? sourceSig(item.file) : undefined,
  };
  LensSpec.takeSpec(s, cfg);
  return s;
}
/* PR 3: what became of a session from the inbox, for the orchestrator's get_report (media/inbox.js): its state, the
   person's "reviewed" and, once analyzed, its report with the person's verdicts. Only for a session with an inbox id,
   while the setting is on. analyzed: the store holds an analysis of it (its analyzedGen). */
function writeInboxResult(s, analyzed, state) {
  const id = s && s.inbox && s.inbox.id;
  if (!id || !inboxOn()) return null;
  try {
    const body = {
      state: state || (!analyzed ? "imported" : s.reviewed ? "reviewed" : "open"),
      editor: editorTag(),
      name: String(s.name || ""),
      task: String(s.task || ""),
      profile: String(s.profile || ""),
      spec: String(s.spec || ""),
      reviewed: !!s.reviewed,
      report: analyzed && !state ? LensReport.json(s) : null,
    };
    const file = Inbox.writeResult(inboxHome(), id, body);
    // what get_report will read: the state and how many findings the person judged, not their text
    if (dev.log) {
      const fs_ = (body.report && body.report.findings) || [];
      const by = (v) => fs_.filter((f) => f.verdict && f.verdict.v === v && !Lens.notWorker(f.verdict)).length;
      const notWorker = fs_.filter((f) => Lens.notWorker(f.verdict)).length; // right, not the work (0.8.12)
      devWrite("inbox-result", { inbox: id, name: body.name, state: body.state, findings: fs_.length, confirmed: by("ok"), notWorker, false: by("fp") });
    }
    return file;
  } catch (e) {
    host.log(`inbox: could not write what became of ${id}: ${String((e && e.message) || e)}`);
    return null;
  }
}
// the counts as the Calibration tab adds them up (calibStatsBySource): the summaries' sourceStats without the demo,
// and the verdicts imported without a session of their own (the "external" key)
const DEMO_ID = "demo-login-tests"; // media/demo-session.js
let countsTimer = null;
function writeVerdictCounts() {
  if (countsTimer) clearTimeout(countsTimer);
  countsTimer = setTimeout(() => writeVerdictCountsNow().catch(() => {}), 1000);
  if (countsTimer.unref) countsTimer.unref();
}
async function writeVerdictCountsNow() {
  if (!inboxOn() || !fs.existsSync(Inbox.inboxDir(inboxHome()))) return null;
  await host.ready;
  const st = {};
  const at = (check, src) => {
    const per = (st[check] = st[check] || {});
    return (per[src] = per[src] || { total: 0, ok: 0, fp: 0 });
  };
  let n = 0;
  for (const m of host.store.list())
    if (m.id !== DEMO_ID)
      for (const [check, per] of Object.entries(m.sourceStats || {}))
        for (const [src, c] of Object.entries(per || {})) {
          const x = at(check, src);
          x.total += c.total || 0;
          x.ok += c.ok || 0;
          x.fp += c.fp || 0;
          n += (c.ok || 0) + (c.fp || 0);
        }
  const external = inboxContext ? inboxContext.globalState.get("external") : null;
  for (const f of Array.isArray(external) ? external : []) {
    if (!f || !f.check) continue;
    const x = at(f.check, f.source || "external");
    x.total++;
    if (f.verdict === "ok" || f.verdict === "fp") {
      x[f.verdict]++;
      n++;
    }
  }
  try {
    return Inbox.writeCounts(inboxHome(), editorTag(), st, n);
  } catch (e) {
    host.log("could not write the verdicts' counts: " + String((e && e.message) || e));
    return null;
  }
}

function activate(context) {
  const out = vscode.window.createOutputChannel ? vscode.window.createOutputChannel("SessionLens") : null;
  if (out) {
    context.subscriptions.push(out);
    host.log = (m) => out.appendLine(`[${new Date().toISOString()}] ${m}`);
    host.output = out;
  }
  {
    // the Output channel's lines go to the developer's log too, while it is on (0.1.141)
    const toOutput = host.log;
    host.log = (m) => {
      toOutput(m);
      devWrite("host", { text: String(m) });
    };
  }
  // from here on a write to globalState does not bring back an older value of another key (0.8.23)
  context = withLatestState(context, { log: (m) => host.log("globalState: " + m) });
  dev.context = context;
  sourceKey = context.globalState.get(SOURCE_KEY) || null;
  if (!sourceKey) {
    sourceKey = crypto.randomBytes(32).toString("hex");
    Promise.resolve(context.globalState.update(SOURCE_KEY, sourceKey)).catch(() => {});
  }
  host.storeOpen = false;
  host.store = createStores({
    dir: path.join(context.globalStorageUri.fsPath, "sessions"),
    places: storagePlaces,
    isIn: (p, root) => (path.isAbsolute(fromHome(p)) ? within(root, fromHome(p)) : cursorProjectSlug(root) === p),
    projectOf: (s) => Lens.sessionSummary(s), // where it ran and what it came in with, as the list will have them
    log: (m) => host.log("store: " + m),
  });
  groupsFile = path.join(context.globalStorageUri.fsPath, "groups.json");
  host.usage = createUsageLog({
    dir: path.join(context.globalStorageUri.fsPath, "usage"),
    onError: (e) => host.log("could not write the token count: " + String((e && e.message) || e)),
  });
  try {
    const gone = host.usage.clean();
    if (gone) host.log(`token counts: ${counted(gone, "month")} older than ${KEEP_MONTHS} removed`);
  } catch {
    /* the next start tries again */
  }
  host.secrets = Secrets.createSecrets(context.secrets, LensAI.PROVIDERS);
  host.call = createProviderCall({
    LensAI,
    i18n: I18N,
    getKey: (prov) => Secrets.resolveKey(host.secrets, prov, context.globalState.get("settings"), LensAI.PROVIDERS),
    getBaseUrl: async (prov) => (context.globalState.get(HOST_BASE_KEY) || {})[prov] || "",
    remoteName: vscode.env.remoteName || "",
  });
  host.ready = runMigrations(context);
  const provider = new SessionLensViewProvider(context);
  viewProvider = provider;
  context.subscriptions.push(vscode.window.registerWebviewViewProvider("sessionlensView", provider));
  context.subscriptions.push(vscode.commands.registerCommand("sessionlens.focus", () => vscode.commands.executeCommand("sessionlensView.focus")));
  // the right side of a diff that Write to project shows, and the empty left side of a file not there yet (0.1.155)
  context.subscriptions.push(
    vscode.workspace.registerTextDocumentContentProvider(PRESET_SCHEME, { provideTextDocumentContent: (uri) => presetProposed.get(uri.toString()) || "" }),
  );
  sessionsTreeProvider = new SessionsTreeProvider(context);
  // the project's sessions or every one's: the choice of this workspace (0.8.5)
  scopeChoice = String((context.workspaceState && context.workspaceState.get(SCOPE_CHOICE_KEY)) || "");
  showScope();
  if (vscode.workspace.onDidChangeWorkspaceFolders) context.subscriptions.push(vscode.workspace.onDidChangeWorkspaceFolders(showScope));
  // a tree view, not only a data provider: sessions are dragged onto a group of "My groups" (0.1.124)
  context.subscriptions.push(
    vscode.window.createTreeView("sessionlensSessionsTree", {
      treeDataProvider: sessionsTreeProvider,
      dragAndDropController: sessionsDragAndDrop,
      canSelectMany: true,
      showCollapseAll: true, // with groups, a button to fold them all
    }),
  );
  context.subscriptions.push(
    // a click opens one; Open in the menu opens every session selected
    vscode.commands.registerCommand("sessionlens.openSessionFromTree", (arg, selected) => {
      for (const id of sessionIdsOf(arg, selected)) openSessionPanel(context, id);
    }),
    vscode.commands.registerCommand("sessionlens.importTranscript", () => runInSidebar("import")),
    vscode.commands.registerCommand("sessionlens.exportVerdicts", () => runInSidebar("exportVerdicts")),
    vscode.commands.registerCommand("sessionlens.openSession", () => openSessionPick(context)),
    vscode.commands.registerCommand("sessionlens.openSettings", () =>
      vscode.commands.executeCommand("workbench.action.openSettings", "@ext:" + context.extension.id),
    ),
    vscode.commands.registerCommand("sessionlens.renameSession", (arg) => renameSession(context, arg)),
    vscode.commands.registerCommand("sessionlens.deleteSession", (arg, selected) => deleteSession(context, arg, selected)),
    vscode.commands.registerCommand("sessionlens.groupSessions", () => pickGroupBy()),
    vscode.commands.registerCommand("sessionlens.moveToGroup", (arg, selected) => moveToGroup(arg, selected)),
    vscode.commands.registerCommand("sessionlens.newGroup", () => newGroup()),
    vscode.commands.registerCommand("sessionlens.renameGroup", (arg) => renameGroup(arg)),
    vscode.commands.registerCommand("sessionlens.deleteGroup", (arg) => deleteGroup(arg)),
    vscode.commands.registerCommand("sessionlens.filterSessions", () => pickSessionFilter()),
    vscode.commands.registerCommand("sessionlens.showAllProjects", () => setAllProjects(true)),
    vscode.commands.registerCommand("sessionlens.showThisProject", () => setAllProjects(false)),
    vscode.commands.registerCommand("sessionlens.chooseProjects", () => chooseProjects()),
    vscode.commands.registerCommand("sessionlens.chooseStorage", () => chooseStorage()),
    vscode.commands.registerCommand("sessionlens.moveToStorage", () => moveToStorage()),
    vscode.commands.registerCommand("sessionlens.bringBackStorage", () => bringBackStorage()),
    vscode.commands.registerCommand("sessionlens.checkStorage", () => syncStorage()),
    vscode.commands.registerCommand("sessionlens.addToProject", (arg, selected) => addToProject(arg, selected)),
    vscode.commands.registerCommand("sessionlens.clearSessionFilter", () => setSessionFilter({ text: "", red: false, open: false })),
    vscode.commands.registerCommand("sessionlens.recordCursorRuns", () => recordCursorRuns(context)),
    vscode.commands.registerCommand("sessionlens.stopRecordingCursorRuns", () => stopRecordingCursorRuns()),
    vscode.commands.registerCommand("sessionlens.devLogStart", () => startDevLog()),
    vscode.commands.registerCommand("sessionlens.devLogStop", () => stopDevLog()),
    vscode.commands.registerCommand("sessionlens.devLogOpenFolder", () => openDevFolder()),
    vscode.commands.registerCommand("sessionlens.devLogNote", () => devNote()),
    vscode.commands.registerCommand("sessionlens.devLogMenu", () => devMenu()),
  );
  applyDevLog("start of the window");
  inboxContext = context;
  takeInbox("start").catch(() => {});
  // which storage folders the setting names now: one taken out while no window was open is remembered (0.8.5)
  syncStorage().catch((e) => host.log("storage folders: " + String((e && e.message) || e)));
  {
    const timer = setInterval(() => takeInbox("timer").catch(() => {}), INBOX_EVERY_MS);
    if (timer.unref) timer.unref();
    context.subscriptions.push({ dispose: () => clearInterval(timer) });
  }
  applyDiagnostics(context);
  // the two commands are in the palette in Cursor only (an unset key is false: nothing is set in VS Code)
  if (inCursor()) setContextKey("sessionlens.inCursor", true);
  maintainCursorHook(context);
  // phase 6: a change in Settings (by hand, from another window, Settings Sync) reaches every page like a panel save
  if (vscode.workspace.onDidChangeConfiguration) {
    context.subscriptions.push(
      vscode.workspace.onDidChangeConfiguration((e) => {
        if (e.affectsConfiguration(CONFIG + ".devLog")) {
          dev.picked = null; // the setting holds the choice now
          applyDevLog("setting");
        }
        if (e.affectsConfiguration(CONFIG + ".watchDiagnostics")) applyDiagnostics(context);
        if (e.affectsConfiguration(CONFIG + ".sessionsScope"))
          setScopeChoice(""); // the setting holds the choice now
        else if (e.affectsConfiguration(CONFIG + ".projectGroups")) showScope();
        if (e.affectsConfiguration(CONFIG + ".storageFolders")) syncStorage().catch((x) => host.log("storage folders: " + String((x && x.message) || x)));
        if (e.affectsConfiguration(CONFIG + ".sessionsGroupBy")) {
          groupByPicked = null; // the setting holds the choice now (this window's write, or one from elsewhere)
          if (sessionsTreeProvider) sessionsTreeProvider.refresh();
        }
        // the prices per million tokens: every page reads them again with its settings (0.1.130)
        if (e.affectsConfiguration(CONFIG + ".tokenPrices")) broadcastRefresh(null, { scope: "keys" });
        const which = Object.keys(CONFIG_SETTINGS).filter((k) => e.affectsConfiguration(CONFIG + "." + k));
        if (!which.length) return; // the CLI paths are read when a CLI starts
        host.log("settings changed: " + which.map((k) => "sessionlens." + k).join(", "));
        configuredSettings(true);
        broadcastRefresh(null, { scope: "keys" });
      }),
    );
  }
  context.subscriptions.push(vscode.window.registerWebviewPanelSerializer("sessionlensSession", new SessionPanelSerializer(context)));
  if (process.env.SESSIONLENS_TEST === "1") return testApi(context); // phase 7 (7B.8): only for test-integration/
}

/* What the integration tests (a real VS Code, test-integration/) need and cannot reach from outside: the globalState,
   running the migrations again, and sending a message the way a webview does (the webview itself is out of reach). */
function testApi(context) {
  return {
    context,
    host,
    runMigrations: () => runMigrations(context),
    async send(type, payload) {
      /** @type {(msg: object) => Promise<void>} */
      let handler = async () => {};
      const replies = [];
      wireMessages(context, {
        onDidReceiveMessage: (cb) => {
          handler = cb;
          return { dispose() {} };
        },
        postMessage: (m) => {
          replies.push(m);
          return Promise.resolve(true);
        },
        asWebviewUri: (u) => u,
      });
      await handler({ __sl: true, id: 1, type, payload });
      const r = replies.find((m) => m && m.__slReply && m.id === 1);
      return r ? r.result : undefined;
    },
  };
}

function deactivate() {
  // the last lines reach the file (VS Code waits for a promise returned here)
  return dev.log ? dev.log.flush() : undefined;
}

module.exports = {
  activate,
  deactivate,
  _test: {
    setReadyTimeout(ms) {
      readyTimeoutMs = ms;
    },
    // the clock the date groups of the Sessions tree are counted from
    setNow(fn) {
      nowMs = fn;
    },
    // the home folder whose ~/.cursor the Cursor hook commands change
    setHome(fn) {
      cursorHome = fn;
    },
    // the home folder of ~/.sessionlens/dev (0.1.141), and the log itself
    setDevHome(fn) {
      devHome = fn;
    },
    // the home folder of ~/.sessionlens/inbox and ~/.sessionlens/verdicts (exp/mcp)
    setInboxHome(fn) {
      inboxHome = fn;
    },
    takeInbox: (why, now) => takeInbox(why || "test", now),
    store: () => host.store,
    writeVerdictCounts: () => writeVerdictCountsNow(),
    writeInboxResult: (s, analyzed, state) => writeInboxResult(s, analyzed, state),
    dev: () => dev,
  },
};
