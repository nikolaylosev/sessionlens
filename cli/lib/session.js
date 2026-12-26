"use strict";
/* One session log's text → the session analyzed, as `sessionlens analyze` and `sessionlens mcp` both review it: the
   subagents and the saved outputs of a Claude Code session joined from the files next to it, the import, the analysis
   of media/analyze.js with the given overrides and calibration.

   ciContext(hasSpec): the checks --ci and the MCP server set aside as context.
   reviewText(text, o) → { s, subagents, noToolCalls, text } or { reason } when the text cannot be reviewed; text: the
   log with its subagents and saved outputs joined in, as the panel would import it.
   o: { file, label, name, cfg, spec, task, overrides, calibStats, warn, cwd }. name: the session's; without it, a
   subagent's description (subagentMeta) or the log's file name. file: the log's absolute path, for the files next
   to it (none for a text that came without a file); cwd: the folder whose files may be read as the session left them
   (media/claude-files.js; none without it); label: how the reasons and warnings name the log; warn(msg): a
   note about the review that does not stop it (subagents missing, no tool calls). */
const fs = require("fs");
const os = require("os");
const path = require("path");

const MEDIA = require("./media");
const Lens = require(path.join(MEDIA, "lens.js"));
const I18N = require(path.join(MEDIA, "i18n.js"));
I18N.set("en"); // the UI is English only (0.1.110)
const LensAnalyze = require(path.join(MEDIA, "analyze.js"));
const LensSpec = require(path.join(MEDIA, "spec.js"));
const { claudeSubagents, subagentMeta } = require(path.join(MEDIA, "claude-subagents.js"));
const { claudeOutputs } = require(path.join(MEDIA, "claude-outputs.js"));
const { withFiles } = require(path.join(MEDIA, "claude-files.js"));

/* In CI nobody can approve a plan, and nobody can be asked for a specification: these describe where the session ran,
   not how the agent worked. With --spec, no_spec is a finding again: it then says the file has no requirements. The
   same holds for a session an orchestrator hands to sessionlens mcp. */
const ciContext = (hasSpec) => new Set(hasSpec ? ["stop_markers_missing"] : ["no_spec", "stop_markers_missing"]);

/* The specification's text from --spec or specPath: a file, or since 0.8.22 the folder of an OpenSpec change
   (openspec/changes/<name>), a change may touch several specs: every spec.md in its specs/ folder, in the order of their
   paths, each under a heading with its path, as the panel's offer joins them (LensSpec.offers). Throws an error with a
   `reason` for the message. */
function readSpec(p, cwd) {
  const full = path.resolve(cwd, p);
  try {
    if (!fs.statSync(full).isDirectory()) return fs.readFileSync(full, "utf8");
    const files = [];
    const walk = (dir) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
        if (e.isDirectory()) walk(path.join(dir, e.name));
        else if (e.isFile() && e.name === "spec.md") files.push(path.join(dir, e.name));
      }
    };
    const specs = path.join(full, "specs");
    walk(fs.existsSync(specs) ? specs : full);
    if (!files.length) throw Object.assign(new Error("no spec.md"), { reason: "a folder with no spec.md in it (an OpenSpec change has them in specs/)" });
    const text = (f) => fs.readFileSync(f, "utf8");
    const name = (f) => path.relative(cwd, f).split(path.sep).join("/");
    return files.length === 1 ? text(files[0]) : files.map((f) => `# ${name(f)}\n\n${text(f).trim()}\n`).join("\n");
  } catch (e) {
    throw Object.assign(e, { reason: e.reason || (e.code === "ENOENT" ? "no such file" : e.message) });
  }
}

function reviewText(raw, o) {
  const log = o.label;
  const warn = o.warn || (() => {});
  // the panel reads pasted text as a conversation; here text in place of a log (an agent's error message, a log in
  // another encoding) would be a Green review of nothing
  if (Lens.transcriptOrigin(raw).agent === "text") return { reason: `${log} is not a session log of Claude Code, Codex or Cursor: it holds no JSON records` };
  // a Claude Code session's subagents lie next to its file: their steps are part of the session, as in the panel
  const subagents = o.file ? claudeSubagents(o.file) : [];
  const joined = subagents.length ? Lens.joinSubagents(raw, subagents) : raw;
  // and the whole of a document's output Claude Code saved to <session>/tool-results/ (0.1.142)
  const outputs = o.file ? claudeOutputs(o.file, Lens.persistedWanted(joined)) : [];
  let text = outputs.length ? Lens.joinOutputs(joined, outputs) : joined;
  let res = Lens.importAny(text, o.cfg, {});
  // and the files a command left in a text the log does not show, from the folder the CLI runs in (0.8.4)
  const left = o.file && o.cwd ? withFiles(text, [o.cwd], res) : { text, files: 0 };
  if (left.files) {
    text = left.text;
    res = Lens.importAny(text, o.cfg, {});
  }
  const convs = Array.isArray(res) && res.length && res[0].events ? res : [{ events: res }];
  if (convs.length > 1) return { reason: `${log} holds ${convs.length} conversations; give the CLI one session per file` };
  const events = convs[0].events || [];
  if (!events.length)
    // a log of a known agent with nothing of the agent in it (0.1.159): only commands such as /status, or no answer
    return {
      reason:
        ["codex", "cursor"].includes(Lens.transcriptOrigin(raw).agent) || /"sessionId"\s*:\s*"/.test(raw.slice(0, 200000))
          ? `${log}: the agent did nothing in this session: it holds only the person's messages or commands such as /status`
          : `${log}: no steps read; is it a session log of Claude Code, Codex or Cursor?`,
    };
  if (Lens.subagentsMissing({ events }))
    warn(`${log}: the session started subagents and their files are not next to it (<session>/subagents/); the review misses their steps`);
  const noToolCalls = events.every((e) => e.kind === "user" || e.kind === "message");
  if (Lens.unreadToolCalls(text, events)) warn(`${log}: its tool calls are in a format SessionLens does not read; the review has only the messages`);
  else if (noToolCalls) warn(`${log}: no tool calls in this log; the review has only the messages`);
  // a subagent's own file: the description its main agent gave it, not agent-<id>.jsonl (0.1.147)
  const about = o.file ? subagentMeta(o.file).description : "";
  const s = {
    name: o.name || (typeof about === "string" && about.trim() ? about.trim().slice(0, 200) : path.basename(log)),
    task: o.task || "",
    profile: o.cfg.profile,
    created: new Date().toISOString(),
    events,
    findings: [],
    verdicts: {},
    spec: o.spec || "",
    dropped: [],
    usage: Lens.usageOf(text, {}) || undefined,
  };
  LensSpec.takeSpec(s, o.cfg); // with no --spec, the OpenSpec change the person started (0.8.23)
  LensAnalyze.analyze(s, { settings: {}, overrides: o.overrides || {}, calibStats: o.calibStats });
  if (s.lintPending) return { reason: "the lint engine was still loading" };
  return { s, subagents: subagents.length, noToolCalls, text };
}

/* A second stack's lint engine (0.8.12): reviewText analyzes with the engines this process has loaded, the profile's
   own; a session with code files of another stack (Lens.secondStacks) gets that stack's engine loaded, and is analyzed
   once more when one came. o: the overrides and calibStats reviewText had. → r, its session analyzed with them */
async function withStackEngines(r, o = {}) {
  if (!r || !r.s || !r.s.stacks) return r;
  const { loadEngine } = require("./engines");
  const LensLint = require(path.join(MEDIA, "lint.js"));
  let came = false;
  for (const st of r.s.stacks) {
    const lang = Lens.lintLanguage(Lens.profile(st.profile));
    if (LensLint.available(lang)) continue;
    if ((await loadEngine(lang)).state === "ready") came = true;
  }
  if (came) LensAnalyze.analyze(r.s, { settings: {}, overrides: o.overrides || {}, calibStats: o.calibStats });
  return r;
}

/* The manifests of a session's project folder (0.1.159), as the panel's host reads them (extension.js
   projectManifests): only when that folder is the one the CLI runs in or inside it, since its path comes from the log;
   only the names of Lens.MANIFEST_NAMES and up to 5 *.csproj, each up to 256 KB. Anything else: none. */
const MANIFEST_MAX = 256 * 1024;
function projectManifests(dir, cwd) {
  if (!dir) return [];
  const full = path.resolve(cwd, String(dir).replace(/^~(?=[\\/]|$)/, os.homedir()));
  const rel = path.relative(path.resolve(cwd), full);
  if (rel.startsWith("..") || path.isAbsolute(rel)) return [];
  let names = [];
  try {
    names = fs.readdirSync(full);
  } catch {
    return [];
  }
  const want = [...Lens.MANIFEST_NAMES.filter((n) => names.includes(n)), ...names.filter((n) => /\.csproj$/i.test(n)).slice(0, 5)];
  const files = [];
  for (const name of want)
    try {
      const f = path.join(full, name);
      const st = fs.statSync(f);
      if (st.isFile() && st.size <= MANIFEST_MAX) files.push({ name, text: fs.readFileSync(f, "utf8") });
    } catch {
      /* gone or unreadable: left out */
    }
  return files;
}

/* The panel's question at import (Lens.profileHint, 0.1.157) as one line for stderr (0.1.159): the session shows no
   sign of the profile given and clear signs of another stack. → the line, or null. text: the log as reviewText joined
   it; cwd: the folder the CLI runs in. */
function profileHintLine(text, events, profile, cwd) {
  const hint = Lens.profileHint(events, profile, projectManifests(Lens.transcriptOrigin(text).project, cwd));
  if (!hint) return null;
  const why = hint.reasons
    .map((r) => I18N.t(r.kind === "run" ? "guess_run" : r.kind === "file" ? "guess_file" : "guess_manifest", { x: r.text, d: r.dep }))
    .join("; ");
  return I18N.t("guess_cli", { p: hint.profile, cur: profile, why });
}

module.exports = { reviewText, readSpec, withStackEngines, ciContext, profileHintLine, projectManifests };
