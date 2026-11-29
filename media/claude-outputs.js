// @ts-check
/* The outputs Claude Code saved to files of their own, for a session file <dir>/<id>.jsonl (0.1.142). An output too long
   for the conversation is in <dir>/<id>/tool-results/<name>.txt; the record keeps its path (persistedOutputPath), a 2 KB
   preview and its first 30 000 bytes. wanted: [{ toolUseId, name }] from Lens.persistedWanted, the outputs of commands
   that print a document. A file is read from that folder by its own name only, never from the path the record gives: a
   transcript may be a copy from elsewhere, and its path may name any file. A link, a file over 1 MB, or one past 4 MB in
   all is left out. → [{ toolUseId, text }]; Lens.joinOutputs puts them into the session's text. Node only, like
   claude-subagents.js: the host and the CLI read the files, the page gets the joined text. */
const fs = require("fs");
const path = require("path");

const ONE = 1000000,
  ALL = 4000000;

/** @param {string} file @param {Array<{ toolUseId?: string, name?: string }>} wanted */
function claudeOutputs(file, wanted) {
  if (!/\.jsonl$/i.test(file) || !Array.isArray(wanted) || !wanted.length) return [];
  const dir = path.join(file.replace(/\.jsonl$/i, ""), "tool-results");
  const out = [];
  let bytes = 0;
  for (const w of wanted) {
    if (!w || typeof w.name !== "string" || !/^[\w-][\w.-]*$/.test(w.name)) continue;
    const p = path.join(dir, w.name);
    try {
      const st = fs.lstatSync(p);
      if (!st.isFile() || st.size > ONE || bytes + st.size > ALL) continue;
      bytes += st.size;
      out.push({ toolUseId: String(w.toolUseId || ""), text: fs.readFileSync(p, "utf8") });
    } catch {
      /* not there, or unreadable: left out */
    }
  }
  return out;
}

module.exports = { claudeOutputs };
