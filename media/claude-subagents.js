// @ts-check
/* The subagents of a Claude Code session file <dir>/<id>.jsonl: <dir>/<id>/subagents/agent-<agentId>.jsonl, each with
   agent-<agentId>.meta.json ({ agentType, description, … }). [] when there is no such folder; a file that cannot be read
   is left out. Lens.joinSubagents puts them into the session's text. Node only: the host and the CLI read the files,
   the page gets the joined text. */
const fs = require("fs");
const path = require("path");

function claudeSubagents(file) {
  if (!/\.jsonl$/i.test(file)) return [];
  const dir = path.join(file.replace(/\.jsonl$/i, ""), "subagents");
  let names;
  try {
    names = fs.readdirSync(dir).filter((n) => /^agent-[\w-]+\.jsonl$/.test(n));
  } catch {
    return [];
  }
  const out = [];
  for (const n of names.sort()) {
    const agentId = n.replace(/^agent-|\.jsonl$/g, "");
    let meta = {};
    try {
      meta = JSON.parse(fs.readFileSync(path.join(dir, `agent-${agentId}.meta.json`), "utf8")) || {};
    } catch {
      /* no meta: the agent's type stays unknown */
    }
    try {
      out.push({ agentId, agentType: typeof meta.agentType === "string" ? meta.agentType : "", text: fs.readFileSync(path.join(dir, n), "utf8") });
    } catch {
      /* unreadable: left out */
    }
  }
  return out;
}

/* The meta of a subagent's own file, <dir>/subagents/agent-<agentId>.jsonl (0.1.147): agent-<agentId>.meta.json next to
   it ({ agentType, description, … }, the description being the one the main agent gave its Agent call). {} when the
   file is not a subagent's or its meta cannot be read. An orchestrator gives sessionlens mcp that file, and its name
   alone (agent-ae89….jsonl) told two of the owner's sessions in the panel apart by nothing. */
function subagentMeta(file) {
  const m = /^agent-([\w-]+)\.jsonl$/i.exec(path.basename(String(file || "")));
  if (!m || path.basename(path.dirname(file)) !== "subagents") return {};
  try {
    const meta = JSON.parse(fs.readFileSync(path.join(path.dirname(file), `agent-${m[1]}.meta.json`), "utf8"));
    return meta && typeof meta === "object" && !Array.isArray(meta) ? meta : {};
  } catch {
    return {};
  }
}

/* Where Claude Code keeps its sessions (0.1.147): <config>/projects/<the folder's path, every other character a dash>/,
   the config being CLAUDE_CONFIG_DIR when it is set, ~/.claude, and any other ~/.claude-<name> with a projects folder.
   The owner runs one project's chats with CLAUDE_CONFIG_DIR=~/.claude-work, and the editor's own process does not have
   that variable: the dialog showed ~/.claude/projects, where none of those sessions are. → the projects folders that
   exist: CLAUDE_CONFIG_DIR's first, then ~/.claude's, then the others by name. */
const claudeSlug = (cwd) => String(cwd).replace(/[^A-Za-z0-9]/g, "-");
function claudeProjectRoots(home, env) {
  const configs = [];
  const set = env && typeof env.CLAUDE_CONFIG_DIR === "string" && env.CLAUDE_CONFIG_DIR.trim();
  if (set) configs.push(path.resolve(home, set.replace(/^~(?=$|[\\/])/, home)));
  configs.push(path.join(home, ".claude"));
  try {
    for (const n of fs.readdirSync(home).sort()) if (/^\.claude-[\w.-]+$/.test(n)) configs.push(path.join(home, n));
  } catch {
    /* no home folder to list */
  }
  const isDir = (p) => {
    try {
      return fs.statSync(p).isDirectory();
    } catch {
      return false;
    }
  };
  return [...new Set(configs.map((c) => path.join(c, "projects")))].filter(isDir);
}
// the time the newest file of a folder changed, 0 for none or no folder
function newestIn(dir) {
  let t = 0;
  try {
    for (const n of fs.readdirSync(dir)) {
      try {
        t = Math.max(t, fs.statSync(path.join(dir, n)).mtimeMs);
      } catch {
        /* gone meanwhile */
      }
    }
  } catch {
    /* no folder */
  }
  return t;
}
/* The projects folder to open a dialog at for these workspace folders: the one whose folder of one of them has the newest
   session, else the first there is. null when Claude Code keeps none. */
function claudeProjectsFor(home, env, cwds) {
  const roots = claudeProjectRoots(home, env);
  let best = null,
    when = 0;
  for (const r of roots)
    for (const cwd of cwds || []) {
      const t = newestIn(path.join(r, claudeSlug(cwd)));
      if (t > when) [best, when] = [r, t];
    }
  return best || roots[0] || null;
}

module.exports = { claudeSubagents, subagentMeta, claudeSlug, claudeProjectRoots, claudeProjectsFor };
