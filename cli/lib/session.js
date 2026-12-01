"use strict";
/* One session log's text → the session analyzed, as `sessionlens analyze` and `sessionlens mcp` both review it: the
   subagents and the saved outputs of a Claude Code session joined from the files next to it, the import, the analysis
   of media/analyze.js with the given overrides and calibration.

   ciContext(hasSpec): the checks --ci and the MCP server set aside as context.
   reviewText(text, o) → { s, subagents, noToolCalls, text } or { reason } when the text cannot be reviewed; text: the
   log with its subagents and saved outputs joined in, as the panel would import it.
   o: { file, label, name, cfg, spec, task, overrides, calibStats, warn }. name: the session's; without it, a
   subagent's description (subagentMeta) or the log's file name. file: the log's absolute path, for the files next
   to it (none for a text that came without a file); label: how the reasons and warnings name the log; warn(msg): a
   note about the review that does not stop it (subagents missing, no tool calls). */
const path = require("path");

const MEDIA = require("./media");
const Lens = require(path.join(MEDIA, "lens.js"));
const LensAnalyze = require(path.join(MEDIA, "analyze.js"));
const { claudeSubagents, subagentMeta } = require(path.join(MEDIA, "claude-subagents.js"));
const { claudeOutputs } = require(path.join(MEDIA, "claude-outputs.js"));

/* In CI nobody can approve a plan, and nobody can be asked for a specification: these describe where the session ran,
   not how the agent worked. With --spec, no_spec is a finding again: it then says the file has no requirements. The
   same holds for a session an orchestrator hands to sessionlens mcp. */
const ciContext = (hasSpec) => new Set(hasSpec ? ["stop_markers_missing"] : ["no_spec", "stop_markers_missing"]);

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
  const text = outputs.length ? Lens.joinOutputs(joined, outputs) : joined;
  const res = Lens.importAny(text, o.cfg, {});
  const convs = Array.isArray(res) && res.length && res[0].events ? res : [{ events: res }];
  if (convs.length > 1) return { reason: `${log} holds ${convs.length} conversations; give the CLI one session per file` };
  const events = convs[0].events || [];
  if (!events.length) return { reason: `${log}: no steps read; is it a session log of Claude Code, Codex or Cursor?` };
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
  LensAnalyze.analyze(s, { settings: {}, overrides: o.overrides || {}, calibStats: o.calibStats });
  if (s.lintPending) return { reason: "the lint engine was still loading" };
  return { s, subagents: subagents.length, noToolCalls, text };
}

module.exports = { reviewText, ciContext };
