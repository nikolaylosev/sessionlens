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
    // dir: the log folder itself (the hook's SESSIONLENS_HOOK_LOG, 0.1.162); else the one under home
    text = fs.readFileSync(path.join(dir || paths(home, platform).logDir, id + ".jsonl"), "utf8");
  } catch {
    return null;
  }
  const lines = [];
  for (const l of text.split("\n")) {
    try {
      const r = JSON.parse(l);
      if (r && r.v === 1 && r.conversation_id === id) lines.push(r);
    } catch {
      /* a half-written or broken line: left out */
    }
  }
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

function isRecording({ home, platform = process.platform }) {
  const r = readHooks(paths(home, platform).hooksFile);
  return !r.error && r.exists && installed(r.json);
}

/* The SessionLens plugin for Cursor (0.1.162, the owner's H4a): its hooks record the runs as this hook does, so Record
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
};
