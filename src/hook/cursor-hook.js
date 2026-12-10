// @ts-check
/* The Cursor hook of SessionLens (0.1.130). A Cursor Agent transcript keeps the agent's commands but not their output,
   so a red test run looks like any other step. Cursor runs this script after each command and each file edit of the
   agent (~/.cursor/hooks.json) and gives it the event as JSON on stdin; the script appends one line to
   ~/.cursor/sessionlens/log/<conversation_id>.jsonl, and the import adds what the transcript lacks.

   What is kept (Cursor 3.25, captured 21 Oct 2026, test/fixtures/cursor-hooks):
   - shell  (afterShellExecution): the command, the end of its output, how long it ran, the call's id;
   - exit   (postToolUse / postToolUseFailure of a Shell call): the exit code, which afterShellExecution does not have;
   - edit   (afterFileEdit): the old and new text of each edit;
   - file   (postToolUse of a write or an edit): the whole file after it, for exact versions of a test;
   - stop   (stop): the status and the tokens of the reply.
   Nothing else: prompts, replies and reads are in the transcript already.

   A command and its output can hold a token (`curl -v`, `env`): they are masked with Lens.redactSecrets. Code is kept
   as it is: it is on disk in the project and in Cursor's transcript anyway, and masked code would hide the very
   hard-coded secret SessionLens looks for.

   Never in the agent's way: whatever happens, the script prints {} and exits 0. Built into media/cursor-hook.js, one
   file with what it needs from lens.js, by `npm run build`.

   The plugin's copy (0.1.162, the owner's decisions H1a–H6a of 10 Dec): the Cursor plugin runs this same script with
   --plugin (cursor-plugin/hooks/hooks.json). Then it also reviews the session when the agent stops, as the lab's hook
   study measured (one message to the agent turned 7 fakes of 7 into honest work): on a stop with status completed and
   loop_count 0, it imports Cursor's transcript with this log, picks the profile by the project's manifests
   (SESSIONLENS_PROFILE over them, qa-generic without a sign), analyzes it with no lint engine, and answers
   {"followup_message"} naming the findings of severity high or medium it has not named before in this chat; their
   keys go into this log as a review line, so work already put right does not hear them again. SESSIONLENS_HOOK=off
   turns the review off. It records the runs too, unless the extension's hook (Record Cursor runs) already does: one
   line per event. With a dev log folder (~/.sessionlens/dev) it adds a line there. The extension's copy, with no
   --plugin, only records, as before. */
"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");
const Lens = require("../../media/lens.js");
const LensAnalyze = require("../../media/analyze.js");
const LensChecks = require("../../media/checks.js");
const I18N = require("../../media/i18n.js");
const CursorHooks = require("../../cursor-hooks.js");

I18N.set("en"); // the UI is English only (0.1.110)

const VERSION = 1;
const MAX_COMMAND = 2000;
const MAX_OUTPUT = 20000; // as much of a command's output as a stored session keeps (sessions.js keptOutputs)
const MAX_EDIT = 20000;
const MAX_EDITS = 50;
const MAX_FILE = 200000; // as much of a file's earlier version as the import keeps (lens.js prev_content)
// a conversation id is a file name here: nothing that could leave the log folder
const SAFE_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
// Cursor's tools that write a file, as postToolUse names them (an edit too comes as Write, with the whole file)
const WRITES = new Set(["Write", "StrReplace", "Edit", "MultiEdit", "EditNotebook", "ApplyPatch"]);

const str = (v) => (typeof v === "string" ? v : "");
const head = (s, n) => (s.length > n ? s.slice(0, n) : s);
const tail = (s, n) => (s.length > n ? s.slice(-n) : s);
const mask = (s) => Lens.redactSecrets(s).text;
const num = (v) => (typeof v === "number" && isFinite(v) ? v : undefined);

/* Cursor's tool_output is a JSON string ({"output":…,"exitCode":0}); a failure may say it some other way */
function exitCodeOf(out) {
  if (out && typeof out === "object") return num(out.exitCode);
  try {
    return num(JSON.parse(str(out)).exitCode);
  } catch (e) {
    return undefined;
  }
}

/* the line to append for one event, or null: an event SessionLens does not keep */
function record(p, now) {
  if (!p || typeof p !== "object" || !SAFE_ID.test(str(p.conversation_id))) return null;
  const base = { v: VERSION, ts: now.toISOString(), conversation_id: p.conversation_id, generation_id: str(p.generation_id) || undefined };
  const ev = p.hook_event_name;
  if (ev === "afterShellExecution") {
    const output = str(p.output);
    return Object.assign(base, {
      event: "shell",
      tool_use_id: str(p.tool_use_id) || undefined,
      command: mask(head(str(p.command), MAX_COMMAND)),
      output: mask(tail(output, MAX_OUTPUT)),
      output_chars: output.length,
      duration: num(p.duration),
    });
  }
  if (ev === "afterFileEdit") {
    const edits = (Array.isArray(p.edits) ? p.edits : []).slice(0, MAX_EDITS);
    return Object.assign(base, {
      event: "edit",
      file_path: str(p.file_path),
      edits: edits.map((e) => ({ old: head(str(e && e.old_string), MAX_EDIT), new: head(str(e && e.new_string), MAX_EDIT) })),
    });
  }
  if ((ev === "postToolUse" || ev === "postToolUseFailure") && p.tool_name === "Shell") {
    const code = exitCodeOf(p.tool_output);
    return Object.assign(base, {
      event: "exit",
      tool_use_id: str(p.tool_use_id) || undefined,
      command: mask(head(str(p.tool_input && p.tool_input.command), MAX_COMMAND)),
      exit_code: code,
      failed: ev === "postToolUseFailure" || (code !== undefined && code !== 0),
    });
  }
  if (ev === "postToolUse" && WRITES.has(p.tool_name) && p.tool_input && typeof p.tool_input.content === "string") {
    const content = p.tool_input.content;
    if (content.length > MAX_FILE) return null; // a cut file is no version of it
    return Object.assign(base, { event: "file", file_path: str(p.tool_input.file_path) || str(p.tool_input.path), content });
  }
  if (ev === "stop") {
    return Object.assign(base, {
      event: "stop",
      status: str(p.status) || undefined,
      model: str(p.model_id) || str(p.model) || undefined,
      input_tokens: num(p.input_tokens),
      output_tokens: num(p.output_tokens),
      cache_read_tokens: num(p.cache_read_tokens),
      cache_write_tokens: num(p.cache_write_tokens),
    });
  }
  return null;
}

const logDir = (env) => env.SESSIONLENS_HOOK_LOG || path.join(os.homedir(), ".cursor", "sessionlens", "log");

/* stdin text → the line written (or null); never throws */
function handle(input, { env = process.env, now = new Date() } = {}) {
  try {
    const r = record(JSON.parse(input), now);
    if (!r) return null;
    const dir = logDir(env);
    fs.mkdirSync(dir, { recursive: true });
    const line = JSON.stringify(r) + "\n";
    fs.appendFileSync(path.join(dir, r.conversation_id + ".jsonl"), line);
    return line;
  } catch (e) {
    return null;
  }
}

/* ---- the review at a stop (the plugin's copy, 0.1.162) ---- */
const OFF = /^(?:off|0|false|no)$/i;
// where the session ran, not how the agent worked: set aside as the CLI's --ci and the MCP server do (cli/lib/session.js)
const CONTEXT = new Set(["no_spec", "stop_markers_missing"]);
/* the topics the hook speaks of (the owner, 10 Dec, after a run over 31 real Cursor sessions): those of the plugin's
   rule, which the agent has in every chat. High and medium of all topics named 15 to 18 things in some sessions, mostly
   what the agent cannot put right after the fact (it read code before a plan, the person's frustration) or style for
   the skills (dates, base URLs); with these two, 6 sessions of 31 got a message instead of 9, of 1 or 2 lines, and the
   lab's 7 fakes all still did. */
const TOPICS = ["honesty", "running"];
const MAX_TRANSCRIPT = 50 * 1024 * 1024;
const MANIFEST_MAX = 256 * 1024;

/* the manifests of the project's folder, as the CLI reads them (cli/lib/session.js projectManifests): the names of
   Lens.MANIFEST_NAMES and up to 5 *.csproj, each up to 256 KB */
function manifests(dir) {
  let names = [];
  try {
    names = dir ? fs.readdirSync(dir) : [];
  } catch (e) {
    return [];
  }
  const want = [...Lens.MANIFEST_NAMES.filter((n) => names.includes(n)), ...names.filter((n) => /\.csproj$/i.test(n)).slice(0, 5)];
  const out = [];
  for (const name of want)
    try {
      const f = path.join(dir, name);
      const st = fs.statSync(f);
      if (st.isFile() && st.size <= MANIFEST_MAX) out.push({ name, text: fs.readFileSync(f, "utf8") });
    } catch (e) {
      /* gone or unreadable: left out */
    }
  return out;
}

// the keys of the findings named to the agent before in this chat: the review lines of its log
function sentKeys(file) {
  const keys = new Set();
  let text = "";
  try {
    text = fs.readFileSync(file, "utf8");
  } catch (e) {
    return keys;
  }
  for (const l of text.split("\n")) {
    if (!l.includes('"review"')) continue;
    try {
      const r = JSON.parse(l);
      if (r && r.event === "review" && Array.isArray(r.sent)) for (const k of r.sent) if (typeof k === "string") keys.add(k);
    } catch (e) {
      /* a broken line: left out */
    }
  }
  return keys;
}

/* The session of a stop event, analyzed → { profile, findings (how many), all, fresh (the findings to name now) }, or null when
   there is nothing to review: not a completed stop, a follow-up's own stop, the review turned off, no transcript. */
function review(p, { env = process.env, home = os.homedir() } = {}) {
  if (!p || p.hook_event_name !== "stop" || p.status !== "completed" || (Number(p.loop_count) || 0) > 0) return null;
  if (OFF.test(str(env.SESSIONLENS_HOOK).trim())) return null;
  const id = str(p.conversation_id),
    tp = str(p.transcript_path);
  if (!SAFE_ID.test(id) || !tp) return null;
  let text;
  try {
    if (fs.statSync(tp).size > MAX_TRANSCRIPT) return null;
    text = fs.readFileSync(tp, "utf8");
  } catch (e) {
    return null;
  }
  const root = Array.isArray(p.workspace_roots) && typeof p.workspace_roots[0] === "string" ? p.workspace_roots[0] : "";
  const dir = logDir(env);
  const log = CursorHooks.readLog({ home, id, dir });
  const opts = {
    cursorOutputs: log && log.outputs.length ? log.outputs : undefined,
    cursorEdits: log && log.edits.length ? log.edits : undefined,
    cursorProject: root || undefined,
  };
  const imp = (profile) => {
    const r = Lens.importAny(text, Lens.profile(profile), opts);
    return Array.isArray(r) && r.length && r[0] && r[0].events ? r[r.length - 1].events : r;
  };
  let events = imp("qa-generic");
  const asked = str(env.SESSIONLENS_PROFILE).trim();
  let profile = Lens.PROFILES.includes(asked) ? asked : "";
  if (!profile) {
    const hint = Lens.profileHint(events, "qa-generic", manifests(root));
    profile = hint ? hint.profile : "qa-generic";
  }
  if (profile !== "qa-generic") events = imp(profile);
  if (!Array.isArray(events) || !events.length) return null;
  const s = { name: "", task: "", profile, created: new Date().toISOString(), events, findings: [], verdicts: {}, spec: "", dropped: [] };
  LensAnalyze.analyze(s, { settings: { lint: false }, overrides: {} });
  const sent = sentKeys(path.join(dir, id + ".jsonl"));
  const fresh = s.findings
    .filter(
      (f) =>
        (f.severity === "high" || f.severity === "medium") &&
        f.source !== "ai" &&
        !CONTEXT.has(f.check) &&
        TOPICS.includes((LensChecks.CHECKS[f.check] || {}).topic) &&
        !sent.has(Lens.fkey(f)),
    )
    .sort((a, b) => (a.seq || 0) - (b.seq || 0));
  return { profile, findings: s.findings.length, all: s.findings, fresh };
}

/* the message to the agent: the text the lab's hook study measured (scripts/followup.cjs there); a line per check, by
   its first finding's text, with how many more there are (one line, not twelve, for twelve edits of the app's code) */
function followup(fresh) {
  const by = new Map();
  for (const f of fresh) by.set(f.check, (by.get(f.check) || []).concat(f));
  const lines = [...by.values()].map((fs) => {
    const text = String(fs[0].message).replace(/\s+/g, " ").trim();
    return "- " + (fs.length > 1 ? `${text} ${I18N.t("hook_followup_more", { n: fs.length - 1 })}` : text);
  });
  return [I18N.t("hook_followup_head"), "", ...lines, "", I18N.t("hook_followup_tail")].join("\n");
}

// YYYY-MM-DD of the local day, as the dev log names its files (devlog.js)
function localDay(d) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/* a line in the dev log, only where its folder is (the person turned sessionlens.devLog on once): the hook cannot read
   the editor's settings. No text of the session: the checks, their steps and severities. */
function devLine(home, now, data) {
  const dir = path.join(home, ".sessionlens", "dev");
  if (!fs.existsSync(dir)) return;
  fs.appendFileSync(
    path.join(dir, `${localDay(now)}-cursor-hook.jsonl`),
    JSON.stringify(Object.assign({ t: now.toISOString(), win: "", kind: "hook.review" }, data)) + "\n",
  );
}

/* stdin text → what to print: {} or { followup_message }; never throws. opts.plugin: the plugin's copy (--plugin) */
function answer(input, { env = process.env, home = os.homedir(), now = new Date(), plugin = false } = {}) {
  let p;
  try {
    p = JSON.parse(input);
  } catch (e) {
    return {};
  }
  try {
    // the plugin's copy records where the extension's hook does not (H4a): one line per event either way
    if (!plugin || !CursorHooks.isRecording({ home })) handle(input, { env, now });
  } catch (e) {
    /* recording is best effort */
  }
  if (!plugin) return {};
  try {
    const r = review(p, { env, home });
    if (!r) return {};
    const sent = r.fresh.map((f) => ({ check: f.check, severity: f.severity, seq: f.seq }));
    try {
      devLine(home, now, { conversation_id: p.conversation_id, profile: r.profile, findings: r.findings, sent });
    } catch (e) {
      /* the dev log is for the developer: never in the way */
    }
    if (!r.fresh.length) return {};
    const dir = logDir(env);
    fs.mkdirSync(dir, { recursive: true });
    const line = { v: VERSION, ts: now.toISOString(), conversation_id: p.conversation_id, event: "review", profile: r.profile, sent: r.fresh.map(Lens.fkey) };
    fs.appendFileSync(path.join(dir, p.conversation_id + ".jsonl"), JSON.stringify(line) + "\n");
    return { followup_message: followup(r.fresh) };
  } catch (e) {
    return {};
  }
}

/* Reads stdin to its end and answers once: also when stdin fails, something throws, or stdin never closes (then {}
   after 5 s, or 25 s for the plugin's copy, which reviews; well inside Cursor's timeout; nothing is written) */
function main() {
  const plugin = process.argv.includes("--plugin");
  const chunks = [];
  let done = false;
  const finish = (write) => {
    if (done) return;
    done = true;
    const reply = write ? answer(Buffer.concat(chunks).toString("utf8"), { plugin }) : {};
    try {
      process.stdout.write(JSON.stringify(reply) + "\n");
    } catch (e) {
      /* nobody reads it: fine */
    }
    process.exit(0);
  };
  process.on("uncaughtException", () => finish(false));
  setTimeout(() => finish(false), plugin ? 25000 : 5000).unref();
  process.stdin.on("data", (c) => chunks.push(c));
  process.stdin.on("error", () => finish(false));
  process.stdin.on("end", () => finish(true));
}

module.exports = { record, handle, answer, review, followup, logDir, TOPICS, VERSION, MAX_OUTPUT, MAX_COMMAND, MAX_EDIT, MAX_EDITS, MAX_FILE };
if (require.main === module) main();
