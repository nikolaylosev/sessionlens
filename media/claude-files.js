// @ts-check
/* The files a Claude Code session left in a text its log does not show, read from the disk (0.8.4). A command that
   changes a file (`sed -i`, `python3 - <<EOF`) leaves no trace of the new text in a subagent's log, so the review knew
   only the text before it. wanted: [{ file, calls: [{ id, from, to }] }] from Lens.finalWanted: the files the agent
   itself wrote, with the calls that may have written each last. base: the session's folder; roots: the folders that may
   be read (the editor's open folders, the folder the CLI or the MCP server runs in), since the paths come from a log,
   which may be a copy from elsewhere.
   A file is read only when it lies in one of them, links resolved, is a file of at most 200 KB (2 MB in all), and was last
   changed while one of those calls ran: later, somebody else may have changed it, and the review keeps saying that its
   text is not known. → [{ toolUseId, path, text }]; Lens.joinFiles puts them into the session's text. Node only, like
   claude-outputs.js: the host and the CLI read the files, the page gets the joined text. */
const fs = require("fs");
const os = require("os");
const path = require("path");
const Lens = require("./lens.js");

const ONE = 200000,
  ALL = 2000000;

const real = (/** @type {string} */ p) => {
  try {
    return fs.realpathSync.native(p);
  } catch {
    return "";
  }
};
const fromHome = (/** @type {string} */ p) => p.replace(/^~(?=[\\/]|$)/, os.homedir());

/** @param {Array<{ file: string, calls: Array<{ id: string, from: number, to: number }> }>} wanted
    @param {string} base @param {string[]} roots */
function claudeFiles(wanted, base, roots) {
  const within = (roots || []).map(real).filter(Boolean);
  if (!Array.isArray(wanted) || !wanted.length || !within.length) return [];
  const out = [];
  let bytes = 0;
  for (const w of wanted) {
    // a path in the session's folder is named from it: put back as the import cut it, so that it finds the file again
    const own = fromHome(w.file);
    const full = path.isAbsolute(own) ? own : base ? `${fromHome(String(base))}/${own}` : "";
    const at = full ? real(full) : "";
    if (!at || !within.some((r) => at.startsWith(r.endsWith(path.sep) ? r : r + path.sep))) continue;
    try {
      const st = fs.statSync(at);
      // the latest call first: one that ran along with another
      const call = [...w.calls].reverse().find((c) => st.mtimeMs >= c.from && st.mtimeMs <= c.to);
      if (!call || !st.isFile() || !st.size || st.size > ONE || bytes + st.size > ALL) continue;
      const text = fs.readFileSync(at, "utf8");
      if (fs.statSync(at).mtimeMs !== st.mtimeMs) continue; // being written right now
      bytes += st.size;
      out.push({ toolUseId: call.id, path: full, text });
    } catch {
      /* gone or unreadable: left out */
    }
  }
  return out;
}

/* A session log's text with those files in it: → { text, files: how many }. roots as above; events: the text's steps as
   Lens.importAny gave them, when the caller has them (any profile). The text is the same when there are none. */
/** @param {string} text @param {string[]} roots @param {any} [events] */
function withFiles(text, roots, events) {
  const origin = Lens.transcriptOrigin(text);
  if (origin.agent !== "claude-code") return { text, files: 0 };
  const wanted = Lens.finalWanted(events || Lens.importAny(text, Lens.profile("qa-generic"), {}));
  const files = claudeFiles(wanted, origin.project, roots);
  return { text: files.length ? Lens.joinFiles(text, files) : text, files: files.length };
}

module.exports = { claudeFiles, withFiles };
