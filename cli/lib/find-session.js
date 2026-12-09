"use strict";
/* --latest: the newest session of an agent that worked in this folder, so nobody has to look for its file (phase 11). Where
   each agent keeps its sessions:
   - Claude Code: ~/.claude/projects/<the folder's path, every other character a dash>/<id>.jsonl, or the same under
     CLAUDE_CONFIG_DIR or another ~/.claude-<name> (0.1.147)
   - Cursor: ~/.cursor/projects/<the same, without the leading dash>/agent-transcripts/<id>/<id>.jsonl
   - Codex: ~/.codex/sessions/YYYY/MM/DD/rollout-*.jsonl, one folder for all, each naming its cwd on its first line

   latestSession(cwd, home, env) → { file, agent } of the file changed last, or null; a Claude Code log the agent never
   answered in is passed over (0.1.159). sessionFiles(folder): the logs in a folder. */
const fs = require("fs");
const path = require("path");
const { claudeProjectRoots, claudeSlug: slug } = require(path.join(require("./media"), "claude-subagents.js"));

// Codex's folders hold every project's sessions: how many of the newest to open, and how much of each, to find the cwd
const CODEX_NEWEST = 200;
const HEAD_BYTES = 256 * 1024;

const list = (dir) => {
  try {
    return fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
};
const jsonl = (dir) =>
  list(dir)
    .filter((x) => x.isFile() && x.name.endsWith(".jsonl"))
    .map((x) => path.join(dir, x.name));
const changed = (file) => {
  try {
    return fs.statSync(file).mtimeMs;
  } catch {
    return 0;
  }
};

// every config Claude Code may keep them in: CLAUDE_CONFIG_DIR, ~/.claude, ~/.claude-<name> (0.1.147)
const claude = (cwd, home, env) => claudeProjectRoots(home, env).flatMap((r) => jsonl(path.join(r, slug(cwd))));

function cursor(cwd, home) {
  const dir = path.join(home, ".cursor", "projects", slug(cwd).replace(/^-+/, ""), "agent-transcripts");
  return [
    ...jsonl(dir),
    ...list(dir)
      .filter((x) => x.isDirectory())
      .flatMap((x) => jsonl(path.join(dir, x.name))),
  ];
}

// the cwd a rollout's session_meta names, from the start of the file: its first line can be very long
function codexCwd(file) {
  let fd;
  try {
    fd = fs.openSync(file, "r");
    const buf = Buffer.alloc(HEAD_BYTES);
    const head = buf.toString("utf8", 0, fs.readSync(fd, buf, 0, HEAD_BYTES, 0));
    const m = /"cwd"\s*:\s*("(?:[^"\\]|\\.)*")/.exec(head);
    return m ? JSON.parse(m[1]) : "";
  } catch {
    return "";
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
}
function codex(cwd, home) {
  const root = path.join(home, ".codex", "sessions");
  const all = [];
  const walk = (dir, depth) => {
    for (const x of list(dir)) {
      if (x.isDirectory() && depth < 3) walk(path.join(dir, x.name), depth + 1);
      else if (x.isFile() && /^rollout-.*\.jsonl$/.test(x.name)) all.push(path.join(dir, x.name));
    }
  };
  walk(root, 0);
  return all
    .sort((a, b) => changed(b) - changed(a))
    .slice(0, CODEX_NEWEST)
    .filter((f) => codexCwd(f) === cwd);
}

/* A Claude Code log the agent answered in (0.1.159): one with only the person's commands (/status, /dashboard, a
   session opened and closed) has no "assistant" record, and --latest took it and stopped with exit 2. Read a part at a
   time until one is found: the newest log is often the long session in progress. */
const CHUNK = 1024 * 1024;
function agentAnswered(file) {
  let fd;
  try {
    fd = fs.openSync(file, "r");
    const buf = Buffer.alloc(CHUNK);
    let tail = "",
      at = 0,
      n;
    while ((n = fs.readSync(fd, buf, 0, CHUNK, at)) > 0) {
      const text = tail + buf.toString("utf8", 0, n);
      if (/"type"\s*:\s*"assistant"/.test(text)) return true;
      tail = text.slice(-64);
      at += n;
    }
    return false;
  } catch {
    return false;
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
}
function latestSession(cwd, home, env = process.env) {
  const found = [
    ...claude(cwd, home, env).map((file) => ({ file, agent: "Claude Code" })),
    ...cursor(cwd, home).map((file) => ({ file, agent: "Cursor" })),
    ...codex(cwd, home).map((file) => ({ file, agent: "Codex" })),
  ];
  return found.sort((a, b) => changed(b.file) - changed(a.file)).find((x) => x.agent !== "Claude Code" || agentAnswered(x.file)) || null;
}

/* A folder's logs, in its subfolders too, in order of their paths. A subagent's file is part of its session, and Cursor's
   compaction folder holds no session. */
function sessionFiles(root) {
  const out = [];
  const walk = (dir) => {
    for (const x of list(dir)) {
      if (x.isDirectory()) {
        if (x.name !== "subagents" && x.name !== "compaction" && x.name !== "node_modules") walk(path.join(dir, x.name));
      } else if (x.isFile() && x.name.endsWith(".jsonl")) out.push(path.join(dir, x.name));
    }
  };
  walk(root);
  return out.sort();
}

module.exports = { latestSession, sessionFiles };
