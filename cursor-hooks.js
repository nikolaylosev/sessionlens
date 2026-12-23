// @ts-check
/* Turning the Cursor hook on and off (0.1.130). The hook itself is media/cursor-hook.js (built from src/hook): after
   each command and file edit of a Cursor agent it appends a line to ~/.cursor/sessionlens/log/<conversation_id>.jsonl.

   Record Cursor agent runs (extension.js) calls install(): the script is copied to ~/.cursor/sessionlens/hook.js, out
   of the extension's folder, which changes with every update; next to it a small wrapper (hook.sh, or hook.cmd on
   Windows) runs it with the Cursor the extension runs in, as Node (ELECTRON_RUN_AS_NODE=1: there whatever the person's
   PATH or Node version; a plain node ignores the variable). Five entries go into the user's ~/.cursor/hooks.json, each
   with the wrapper's path relative to ~/.cursor, where Cursor runs user hooks (seen on Cursor 3.25, macOS). The
   person's own hooks are kept; the file as it was before the first install is kept next to it as
   hooks.json.sessionlens-backup. A project's .cursor/hooks.json is never touched: it would go into the team's git.

   Stop recording calls uninstall(): only our entries go; a hooks.json left with no hook at all that SessionLens made
   is removed. The logs stay for the import and are removed after 30 days (cleanLogs, at each start). Every function
   takes the home folder, so the tests run in a temporary one. Windows is not checked on a real Cursor yet. */
"use strict";
const fs = require("fs");
const path = require("path");

const HOOK_EVENTS = ["afterShellExecution", "afterFileEdit", "postToolUse", "postToolUseFailure", "stop"];
const TIMEOUT_S = 10; // Cursor's limit for one call; the hook answers in about 0.1 s, a first cold start took 5 s
const LOG_DAYS = 30;
// an entry of ours: its command runs ~/.cursor/sessionlens/hook.sh or hook.cmd
const OURS = /(^|[\\/"'\s])sessionlens[\\/]hook\.(?:sh|cmd)\b/;

function paths(home, platform = process.platform) {
  const cursor = path.join(home, ".cursor"),
    dir = path.join(cursor, "sessionlens");
  const win = platform === "win32";
  return {
    cursor,
    dir,
    hooksFile: path.join(cursor, "hooks.json"),
    backup: path.join(cursor, "hooks.json.sessionlens-backup"),
    script: path.join(dir, "hook.js"),
    wrapper: path.join(dir, win ? "hook.cmd" : "hook.sh"),
    logDir: path.join(dir, "log"),
    // as hooks.json gives it: relative to ~/.cursor
    command: win ? ".\\sessionlens\\hook.cmd" : "./sessionlens/hook.sh",
  };
}

// a value inside "…" for sh: \ " $ ` escaped
const shQuote = (s) => '"' + String(s).replace(/([\\"$`])/g, "\\$1") + '"';

/* the wrapper that runs hook.js next to it with `exe` (the Cursor binary, or node) as Node */
function wrapperText(exe, platform = process.platform) {
  if (platform === "win32")
    return [
      "@echo off",
      "rem SessionLens: runs the Cursor hook (hook.js next to this file). Written by Record Cursor agent runs.",
      "set ELECTRON_RUN_AS_NODE=1",
      `"${String(exe).replace(/"/g, "")}" "%~dp0hook.js"`,
      "",
    ].join("\r\n");
  return [
    "#!/bin/sh",
    "# SessionLens: runs the Cursor hook (hook.js next to this file). Written by Record Cursor agent runs.",
    `ELECTRON_RUN_AS_NODE=1 exec ${shQuote(exe)} "$(dirname "$0")/hook.js"`,
    "",
  ].join("\n");
}

const isOurs = (entry) => !!entry && typeof entry === "object" && typeof entry.command === "string" && OURS.test(entry.command);

/* → { json, exists } or { error }: a hooks.json that is not a JSON object is never written over */
function readHooks(file) {
  let text;
  try {
    text = fs.readFileSync(file, "utf8");
  } catch (e) {
    if (e && e.code === "ENOENT") return { json: { version: 1, hooks: {} }, exists: false };
    return { error: `cannot read ${file}: ${(e && e.message) || e}` };
  }
  try {
    const json = JSON.parse(text.replace(/^﻿/, ""));
    if (!json || typeof json !== "object" || Array.isArray(json)) return { error: `${file} is not a JSON object` };
    if (json.hooks !== undefined && (typeof json.hooks !== "object" || Array.isArray(json.hooks) || json.hooks === null))
      return { error: `"hooks" in ${file} is not an object` };
    return { json, exists: true };
  } catch (e) {
    return { error: `${file} is not valid JSON: ${(e && e.message) || e}` };
  }
}

/* a copy of hooks.json with one entry of ours on each of the five events (not a second one) */
function withHooks(json, command) {
  const out = Object.assign({ version: 1 }, json, { hooks: Object.assign({}, json.hooks) });
  for (const ev of HOOK_EVENTS) {
    const list = Array.isArray(out.hooks[ev]) ? out.hooks[ev].slice() : [];
    if (!list.some(isOurs)) list.push({ command, timeout: TIMEOUT_S });
    out.hooks[ev] = list;
  }
  return out;
}

/* a copy without our entries; an event left with none is left out */
function withoutHooks(json) {
  const out = Object.assign({}, json, { hooks: {} });
  for (const [ev, list] of Object.entries(json.hooks || {})) {
    const kept = Array.isArray(list) ? list.filter((e) => !isOurs(e)) : list;
    if (!Array.isArray(kept) || kept.length) out.hooks[ev] = kept;
  }
  return out;
}

const installed = (json) => !!json && HOOK_EVENTS.some((ev) => Array.isArray(json.hooks && json.hooks[ev]) && json.hooks[ev].some(isOurs));

// written whole or not at all: a half-written hooks.json would break every hook of the person's
function writeAtomic(file, text, mode) {
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, text, mode ? { mode } : undefined);
  fs.renameSync(tmp, file);
}

/* The script and its wrapper (a wrapper is executable on macOS and Linux) */
function writeScript(p, hookSource, exe, platform) {
  fs.mkdirSync(p.dir, { recursive: true });
  writeAtomic(p.script, hookSource);
  writeAtomic(p.wrapper, wrapperText(exe, platform), platform === "win32" ? undefined : 0o755);
}

/* → { ok: true, created, backup } or { ok: false, error } */
function install({ home, hookSource, exe, platform = process.platform }) {
  const p = paths(home, platform);
  const r = readHooks(p.hooksFile);
  if (r.error) return { ok: false, error: r.error };
  try {
    writeScript(p, hookSource, exe, platform);
    let backup = false;
    if (r.exists && !installed(r.json) && !fs.existsSync(p.backup)) {
      fs.copyFileSync(p.hooksFile, p.backup);
      backup = true;
    }
    fs.mkdirSync(p.cursor, { recursive: true });
    writeAtomic(p.hooksFile, JSON.stringify(withHooks(r.json, p.command), null, 2) + "\n");
    return { ok: true, created: !r.exists, backup, paths: p };
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e) };
  }
}

/* → { ok: true, removedFile, was } or { ok: false, error }; was: whether our entries were there */
function uninstall({ home, platform = process.platform }) {
  const p = paths(home, platform);
  const r = readHooks(p.hooksFile);
  if (r.error) return { ok: false, error: r.error };
  if (!r.exists || !installed(r.json)) return { ok: true, removedFile: false, was: false };
  const next = withoutHooks(r.json);
  try {
    // nothing else in it, and no file of the person's before ours: the file is SessionLens's, removed whole
    const onlyOurs = !Object.keys(next.hooks).length && Object.keys(next).every((k) => k === "version" || k === "hooks");
    if (onlyOurs && !fs.existsSync(p.backup)) {
      fs.unlinkSync(p.hooksFile);
      return { ok: true, removedFile: true, was: true };
    }
    writeAtomic(p.hooksFile, JSON.stringify(next, null, 2) + "\n");
    return { ok: true, removedFile: false, was: true };
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e) };
  }
}

/* At each start, while recording is on: the copy of the script and its wrapper become this version's (an update of the
   extension, or of Cursor's path). → whether anything was written */
function refresh({ home, hookSource, exe, platform = process.platform }) {
  const p = paths(home, platform);
  const r = readHooks(p.hooksFile);
  if (r.error || !installed(r.json)) return false;
  const same = (file, text) => {
    try {
      return fs.readFileSync(file, "utf8") === text;
    } catch {
      return false;
    }
  };
  if (same(p.script, hookSource) && same(p.wrapper, wrapperText(exe, platform))) return false;
  writeScript(p, hookSource, exe, platform);
  return true;
}

/* the logs older than LOG_DAYS (by when they were last written) → how many were removed */
function cleanLogs({ home, now = Date.now(), days = LOG_DAYS, platform = process.platform }) {
  const dir = paths(home, platform).logDir;
  let names;
  try {
    names = fs.readdirSync(dir);
  } catch {
    return 0;
  }
  let removed = 0;
  for (const n of names) {
    if (!n.endsWith(".jsonl")) continue;
    try {
      const f = path.join(dir, n);
      if (now - fs.statSync(f).mtimeMs > days * 86400000) {
        fs.unlinkSync(f);
        removed++;
      }
    } catch {
      /* gone meanwhile, or not ours to remove: left */
    }
  }
  return removed;
}

/* ---- a line of the log, from one of Cursor's hook events (the hook's own code until 0.8.13) ----
   What is kept (Cursor 3.25, captured 21 Oct 2026, test/fixtures/cursor-hooks): shell (afterShellExecution: the
   command, the end of its output, how long it ran, the call's id), exit (postToolUse / postToolUseFailure of a Shell
   call: the exit code), edit (afterFileEdit: the old and new text of each edit), file (postToolUse of a write: the
   whole file after it), stop (the status and the tokens of the reply). Here so that the hook writes its lines with it
   and the import reads a journal of Cursor's events as another tool wrote them (readLogNear) the same way. */
const VERSION = 1;
const MAX_COMMAND = 2000;
const MAX_OUTPUT = 20000; // as much of a command's output as a stored session keeps (sessions.js keptOutputs)
const MAX_EDIT = 20000;
const MAX_EDITS = 50;
const MAX_FILE = 200000; // as much of a file's earlier version as the import keeps (lens.js prev_content)
// a conversation id is a file name in the log folder: nothing that could leave it
const SAFE_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
// Cursor's tools that write a file, as postToolUse names them (an edit too comes as Write, with the whole file)
const WRITES = new Set(["Write", "StrReplace", "Edit", "MultiEdit", "EditNotebook", "ApplyPatch"]);

const str = (v) => (typeof v === "string" ? v : "");
const head = (s, n) => (s.length > n ? s.slice(0, n) : s);
const tail = (s, n) => (s.length > n ? s.slice(-n) : s);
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

/* One of Cursor's hook events → the line the log keeps of it, or null: an event SessionLens does not keep.
   mask(text) → the text with its tokens hidden (Lens.redactSecrets): commands and outputs go through it. */
function fromPayload(p, now, mask) {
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

/* The log of one chat as the import of a Cursor transcript takes Cursor's database (cursor-db.js), or null when there
   is none: { outputs: [{ command, output, exitCode }], edits: [{ path, before, after }], usage }, in the order they
   came; usage: the tokens of its replies, as Lens.usageOf gives them (null without a stop line).
   An output's exit code is the one postToolUse gave for the same call (a red run has none: Cursor sent no postToolUse
   after it, only postToolUseFailure). An edit is a file line (the whole file after it) with the file before: the last
   version of it in the log, or for its first edit, the file after with the edit undone (afterFileEdit's old and new
   text); a file whose version before cannot be told is not an edit here, its later ones are. */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function readLog({ home, id, platform = process.platform, dir = "" }) {
  if (typeof id !== "string" || !UUID.test(id)) return null;
  let text;
  try {
    // dir: the log folder itself (the hook's SESSIONLENS_HOOK_LOG, 0.8.0); else the one under home
    text = fs.readFileSync(path.join(dir || paths(home, platform).logDir, id + ".jsonl"), "utf8");
  } catch {
    return null;
  }
  return fromLines(linesOf(text, id));
}
/* The lines of one chat in a log's text: the hook's own (v 1), and since 0.8.13 Cursor's events as they came, turned
   into the same lines (asPayload); mask: as fromPayload's (none needed for the hook's own lines, which it masked when
   it wrote them). */
function linesOf(text, id, mask = (s) => s) {
  const lines = [],
    when = new Date(0);
  for (const l of text.split("\n")) {
    try {
      const r = JSON.parse(l);
      if (!r || r.conversation_id !== id) continue;
      if (r.v === 1) lines.push(r);
      else {
        const x = fromPayload(asPayload(r), when, mask);
        if (x) lines.push(x);
      }
    } catch {
      /* a half-written or broken line: left out */
    }
  }
  return lines;
}
/* A line of another tool's journal as Cursor sends the event: the event's name in hook_event_name, or in event
   (afterShellExecution, afterFileEdit…); an edit's texts in edits [{ old_string, new_string }], or in changes, one
   { old, new } or a list of them (the shape of a colleague's journal, from its documentation). */
const EVENTS = new Set(["afterShellExecution", "afterFileEdit", "postToolUse", "postToolUseFailure", "stop"]);
function asPayload(r) {
  const name = typeof r.hook_event_name === "string" ? r.hook_event_name : EVENTS.has(r.event) ? r.event : "";
  if (!name) return null;
  const p = Object.assign({}, r, { hook_event_name: name });
  if (!Array.isArray(p.edits) && p.changes && typeof p.changes === "object")
    p.edits = (Array.isArray(p.changes) ? p.changes : [p.changes]).map((c) => ({
      old_string: c && (typeof c.old === "string" ? c.old : c.old_string),
      new_string: c && (typeof c.new === "string" ? c.new : c.new_string),
    }));
  return p;
}
// a chat's lines → { outputs, edits, usage }
function fromLines(lines) {
  /* Cursor's postToolUseFailure names no exit code, seen on Cursor 3.27 (0.1.138): the line says failed, and such a command
     counts as exit code 1, so it is not taken for one that passed. */
  const exit = new Map();
  for (const r of lines) {
    if (r.event !== "exit" || !r.tool_use_id) continue;
    if (Number.isInteger(r.exit_code)) exit.set(r.tool_use_id, r.exit_code);
    else if (r.failed === true) exit.set(r.tool_use_id, 1);
  }
  const outputs = [],
    edits = [],
    known = new Map(), // path → the file as the last line of it left it
    pending = new Map(); // path → afterFileEdit's edits, waiting for the file line that follows them
  for (const r of lines) {
    if (r.event === "shell" && typeof r.command === "string" && typeof r.output === "string")
      outputs.push({ command: r.command, output: r.output, exitCode: exit.has(r.tool_use_id) ? exit.get(r.tool_use_id) : undefined });
    else if (r.event === "edit" && typeof r.file_path === "string" && Array.isArray(r.edits)) pending.set(r.file_path, r.edits);
    else if (r.event === "file" && typeof r.file_path === "string" && typeof r.content === "string") {
      const before = known.has(r.file_path) ? known.get(r.file_path) : undone(r.content, pending.get(r.file_path));
      pending.delete(r.file_path);
      known.set(r.file_path, r.content);
      if (typeof before === "string") edits.push({ path: r.file_path, before, after: r.content });
    }
  }
  // the tokens of each reply Cursor ended (stop), for the session's metrics (0.1.130); its input_tokens has the cached part in it
  const stops = lines.filter((r) => r.event === "stop" && (r.input_tokens || r.output_tokens));
  const n = (v) => (Number.isFinite(v) && v > 0 ? v : 0);
  const usage = stops.length
    ? {
        input: stops.reduce((a, r) => a + n(r.input_tokens), 0),
        cached: stops.reduce((a, r) => a + n(r.cache_read_tokens), 0),
        cacheWrite: stops.reduce((a, r) => a + n(r.cache_write_tokens), 0),
        output: stops.reduce((a, r) => a + n(r.output_tokens), 0),
        requests: stops.length,
        models: [...new Set(stops.map((r) => r.model).filter((m) => typeof m === "string" && m))],
        // per model, for the cost (Lens.usageCost)
        byModel: stops.reduce((o, r) => {
          const k = typeof r.model === "string" ? r.model : "";
          const b = o[k] || (o[k] = { input: 0, cached: 0, cacheWrite: 0, output: 0 });
          b.input += n(r.input_tokens);
          b.cached += n(r.cache_read_tokens);
          b.cacheWrite += n(r.cache_write_tokens);
          b.output += n(r.output_tokens);
          return o;
        }, {}),
      }
    : null;
  return { outputs, edits, usage };
}
// the file before its edits: each new text put back to the old one, from the last edit; null when that is not certain
function undone(after, eds) {
  if (!Array.isArray(eds) || !eds.length) return null;
  let s = after;
  for (const e of eds.slice().reverse()) {
    const o = typeof e.old === "string" ? e.old : null,
      n = typeof e.new === "string" ? e.new : null;
    if (o === null || n === null) return null;
    if (n === "" || s.indexOf(n) < 0 || s.indexOf(n) !== s.lastIndexOf(n)) return null; // not found, or not once
    s = s.replace(n, () => o);
  }
  return s;
}

/* 0.8.13: the journal of a Cursor chat that another tool wrote, such as a colleague's hooks, next to its transcript:
   a .jsonl file in the transcript's folder, in a folder inside it, or in the folder above, with lines of this chat
   (conversation_id) that are the hook's own or Cursor's events as they came (hook_event_name, command, output,
   file_path, edits). Lines of other chats in the same file are left out. Only the first such file, looked for in that
   order and by name: two journals of one chat (a colleague's own and SessionLens's) would give each command twice.
   Read when the chat has no log of this machine's hook (readLog). file: the transcript; mask: as fromPayload's.
   → as readLog gives it, with file: the journal read; or null */
const NEAR_FILES = 300;
const NEAR_MAX = 50 * 1024 * 1024;
function readLogNear({ file, id, mask = (s) => s }) {
  if (typeof id !== "string" || !UUID.test(id) || typeof file !== "string" || !file) return null;
  const dir = path.dirname(file),
    self = path.resolve(file);
  const entries = (d) => {
    try {
      return fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    } catch {
      return [];
    }
  };
  const found = [];
  const look = (d) => {
    for (const e of entries(d)) if (e.isFile() && e.name.endsWith(".jsonl") && path.resolve(d, e.name) !== self) found.push(path.join(d, e.name));
  };
  look(dir);
  for (const e of entries(dir)) if (e.isDirectory()) look(path.join(dir, e.name));
  if (path.dirname(dir) !== dir) look(path.dirname(dir));
  for (const f of found.slice(0, NEAR_FILES)) {
    let text;
    try {
      if (fs.statSync(f).size > NEAR_MAX) continue;
      text = fs.readFileSync(f, "utf8");
    } catch {
      continue;
    }
    if (!text.includes(id)) continue;
    const lines = linesOf(text, id, mask);
    if (lines.length) return Object.assign(fromLines(lines), { file: f });
  }
  return null;
}

function isRecording({ home, platform = process.platform }) {
  const r = readHooks(paths(home, platform).hooksFile);
  return !r.error && r.exists && installed(r.json);
}

/* The SessionLens plugin for Cursor (0.8.0, the owner's H4a): its hooks record the runs as this hook does, so Record
   Cursor runs is not needed where it is. Found as a local install (~/.cursor/plugins/local/<folder> whose manifest is
   named sessionlens) or one from a marketplace (~/.cursor/plugins/cache/<marketplace>/sessionlens). → the folder, or "" */
const PLUGIN = "sessionlens";
function pluginInstalled({ home }) {
  const base = path.join(home, ".cursor", "plugins");
  const dirs = (d) => {
    try {
      return fs.readdirSync(d, { withFileTypes: true }).filter((x) => x.isDirectory() || x.isSymbolicLink());
    } catch {
      return [];
    }
  };
  for (const x of dirs(path.join(base, "local"))) {
    const d = path.join(base, "local", x.name);
    try {
      if (JSON.parse(fs.readFileSync(path.join(d, ".cursor-plugin", "plugin.json"), "utf8")).name === PLUGIN) return d;
    } catch {
      /* no manifest, or not one of ours */
    }
  }
  for (const m of dirs(path.join(base, "cache"))) {
    const d = path.join(base, "cache", m.name, PLUGIN);
    if (fs.existsSync(d)) return d;
  }
  return "";
}

module.exports = {
  pluginInstalled,
  HOOK_EVENTS,
  TIMEOUT_S,
  LOG_DAYS,
  paths,
  wrapperText,
  isOurs,
  readHooks,
  withHooks,
  withoutHooks,
  installed,
  install,
  uninstall,
  refresh,
  cleanLogs,
  isRecording,
  readLog,
  readLogNear,
  fromPayload,
  VERSION,
  MAX_COMMAND,
  MAX_OUTPUT,
  MAX_EDIT,
  MAX_EDITS,
  MAX_FILE,
};
