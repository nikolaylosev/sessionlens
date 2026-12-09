// @ts-check
"use strict";
/* Write to project (Phase 12, step C, 0.1.155): the text of what the host writes into the person's project for a
   preset of rules, without require("vscode") (test/presetwrite.test.js). The page sends the files (media/rules.js
   presetTargets: their paths and modes); validate.js lets through only the paths below; extension.js shows the diff,
   asks, and applies the result as an unsaved edit.

   A file of its own (.claude/rules/sessionlens.md, .cursor/rules/sessionlens.mdc, a skill's SKILL.md) is SessionLens's:
   it is written whole. A file the person keeps (CLAUDE.md, AGENTS.md) gets a block between markers, and only the block
   changes. The BEGIN marker holds a hash of what SessionLens wrote, so a block the person edited by hand is seen and
   named before it is replaced (decided 08.12, 3c). */
const crypto = require("crypto");

// the files a preset may write, by mode (= validate.js: one list)
const FILE_RX =
  /^(?:\.claude\/rules\/sessionlens\.md|\.cursor\/rules\/sessionlens\.mdc|\.(?:claude|agents|cursor)\/skills\/sessionlens-[a-z0-9-]{1,60}\/SKILL\.md)$/;
const BLOCK_RX = /^(?:CLAUDE|AGENTS)\.md$/;
const BLOCK_ID = "rules";

/* Line ends do not count (0.1.155, the integration test on Windows): a file the editor makes there has CRLF, and a
   person's AGENTS.md may have them anywhere. Read with \r\n, a block was not found and came in twice, and what
   SessionLens wrote read as changed by hand. The editor puts a text in with the document's own line ends. */
const lf = (text) => String(text).replace(/\r\n/g, "\n");
const sha8 = (text) => crypto.createHash("sha256").update(lf(text), "utf8").digest("hex").slice(0, 8);
// the same text, whatever its line ends
const same = (a, b) => a != null && b != null && lf(a) === lf(b);
// the body as written: one newline at its end
const body = (content) => String(content).replace(/\s*$/, "") + "\n";
const markers = (id) => new RegExp(`<!-- BEGIN SESSIONLENS: ${id} sha=([0-9a-f]{8}) -->\\r?\\n([\\s\\S]*?)<!-- END SESSIONLENS: ${id} -->`);

/* The person's file with the block in it: replaced where its markers are, else added at the end. current: the file's
   text, or null when there is none. → { text, edited: the block's text is not what SessionLens wrote } */
function blockText(current, content, id = BLOCK_ID) {
  const b = body(content);
  const block = `<!-- BEGIN SESSIONLENS: ${id} sha=${sha8(b)} -->\n${b}<!-- END SESSIONLENS: ${id} -->`;
  const cur = current == null ? "" : String(current);
  const m = markers(id).exec(cur);
  if (m) return { text: cur.slice(0, m.index) + block + cur.slice(m.index + m[0].length), edited: sha8(m[2]) !== m[1] };
  return { text: (cur.trim() ? cur.replace(/\s*$/, "") + "\n\n" : "") + block + "\n", edited: false };
}

/* A file of its own: its whole text. stored: the hashes of what SessionLens wrote there, the last ones (or one, as
   0.1.155 kept it), or none. → { text, edited: the file has text SessionLens did not write (changed by hand since, or
   there before) }
   Any of the last ones, not only the newest (0.1.159): a write is an unsaved edit, so a person who closed the file
   without saving keeps what SessionLens wrote before, and a new file stays empty on disk. Neither is text by hand. */
const KEEP_HASHES = 5;
function fileText(current, content, stored) {
  const text = body(content);
  if (current == null || !String(current).trim()) return { text, edited: false };
  const now = sha8(current);
  return { text, edited: now !== sha8(text) && ![].concat(stored || []).includes(now) };
}
// the hashes to keep after a write of text: it last, the ones before it after it in time, up to KEEP_HASHES
function storedAfter(stored, text) {
  const h = sha8(text);
  return [...[].concat(stored || []).filter((x) => x !== h), h].slice(-KEEP_HASHES);
}

/* .git/info/exclude with a line for each path that is not there yet (a skill: its folder). → { text, added } */
function excludeText(current, paths) {
  const cur = current == null ? "" : String(current);
  const have = new Set(cur.split(/\r?\n/).map((l) => l.trim()));
  const lines = [...new Set(paths.map((p) => "/" + (/\/SKILL\.md$/.test(p) ? p.replace(/SKILL\.md$/, "") : p)))].filter((l) => !have.has(l));
  if (!lines.length) return { text: cur, added: [] };
  return { text: (cur && !cur.endsWith("\n") ? cur + "\n" : cur) + lines.join("\n") + "\n", added: lines };
}

module.exports = { FILE_RX, BLOCK_RX, BLOCK_ID, KEEP_HASHES, sha8, same, blockText, fileText, storedAfter, excludeText };
