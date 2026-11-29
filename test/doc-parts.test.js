"use strict";
/* A document the person named, read in parts (0.1.142): by Read with an offset and a limit, or printed by the shell
   (cat, sed -n 'a,bp', head, tail). Like one read whole by Read (0.1.140), it keeps its text once every line is known, so
   the review can offer it as the specification. In the owner's sessions the agent read a to-do list it was pointed to
   with `cd …; cat SessionLens-TODO.md`, and its text was not kept. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load, M } = require("./helpers");

const { Lens } = load();
const LensSpec = require(M("spec.js"));
const ts = Lens.profile("qa-ts");

const ROOT = "/Users/me/shop";
let tick = 0,
  id = 0;
const at = () => new Date(Date.parse("2026-11-29T10:00:00.000Z") + 1000 * tick++).toISOString();
const rec = (type, content, extra) => Object.assign({ type, timestamp: at(), cwd: ROOT, message: { role: type, content } }, extra);
function call(name, input, output, tur, isError) {
  const t = "t" + id++;
  const res = Object.assign({ type: "tool_result", tool_use_id: t, content: output }, isError ? { is_error: true } : {});
  return [rec("assistant", [{ type: "tool_use", id: t, name, input }]), rec("user", [res], tur ? { toolUseResult: tur } : {})];
}
const bash = (command, output, tur, isError) => call("Bash", { command }, output, tur || { stdout: output, stderr: "" }, isError);
// Claude Code's Read of lines start…start+n-1 of a file of `total` lines
function read(file, lines, start, total) {
  const content = lines.join("\n");
  const filePath = `${ROOT}/${file}`;
  return call("Read", { file_path: filePath, offset: start, limit: lines.length }, content, {
    type: "text",
    file: { filePath, content, numLines: lines.length, startLine: start, totalLines: total },
  });
}
const ASK = "Write the e2e tests from the specification in docs/checkout.md";
const importOf = (ask, ...steps) => {
  tick = 0;
  return Lens.importAny([rec("user", ask), ...steps.flat()].map((r) => JSON.stringify(r)).join("\n"), ts);
};
const kept = (ev) => ev.filter((e) => typeof e.doc_content === "string").map((e) => [e.seq, e.tool, e.doc_file || e.file, e.doc_content]);

// a document of 8 lines with a blank line in it and at its end
const DOC = ["# Checkout", "", "1. The cart shows the total.", "2. Paying empties the cart.", "3. A declined card shows an error.", "", "## Notes", ""];
const TEXT = DOC.join("\n");
// what Claude Code keeps of a command's output: no blank lines at its ends
const out = (lines) => lines.join("\n").replace(/^\n+|\n+$/g, "");

test("shellDocRead: the commands that print one file or a part of it", () => {
  const yes = [
    ["cat docs/checkout.md", { file: "docs/checkout.md", start: 1, end: 0, toEnd: true, cd: "" }],
    ["cat 'docs/check out.md' 2>/dev/null", { file: "docs/check out.md", start: 1, end: 0, toEnd: true, cd: "" }],
    ["sed -n '4,$p' docs/checkout.md", { file: "docs/checkout.md", start: 4, end: 0, toEnd: true, cd: "" }],
    ["sed -n 3,5p docs/checkout.md", { file: "docs/checkout.md", start: 3, end: 5, toEnd: false, cd: "" }],
    ['sed -n "1,40p" docs/checkout.md', { file: "docs/checkout.md", start: 1, end: 40, toEnd: false, cd: "" }],
    ["head -n 20 docs/checkout.md", { file: "docs/checkout.md", start: 1, end: 20, toEnd: false, cd: "" }],
    ["head -5 docs/checkout.md", { file: "docs/checkout.md", start: 1, end: 5, toEnd: false, cd: "" }],
    ["tail -n +6 docs/checkout.md", { file: "docs/checkout.md", start: 6, end: 0, toEnd: true, cd: "" }],
    ["cd docs && cat checkout.md", { file: "checkout.md", start: 1, end: 0, toEnd: true, cd: "docs" }],
    ['cd "/Users/me/shop"; head -n 3 docs/checkout.md', { file: "docs/checkout.md", start: 1, end: 3, toEnd: false, cd: "/Users/me/shop" }],
  ];
  const no = [
    "cat docs/a.md docs/b.md",
    "cat docs/checkout.md | grep cart",
    "cat > docs/checkout.md",
    "sed -n '/^## Notes/,/^## /p' docs/checkout.md",
    "sed -i '' 's/a/b/' docs/checkout.md",
    "tail -n 5 docs/checkout.md",
    "head docs/checkout.md",
    "grep -n cart docs/checkout.md",
    "echo cat docs/checkout.md",
    "",
  ];
  for (const [c, want] of yes) assert.deepEqual(Lens.shellDocRead(c), want, c);
  for (const c of no) assert.equal(Lens.shellDocRead(c), null, c);
});

test("a named document read in parts keeps its text at the part that completes it", () => {
  // Read 1–3, then Read 4–8: the second has it
  let ev = importOf(ASK, read("docs/checkout.md", DOC.slice(0, 3), 1, 8), read("docs/checkout.md", DOC.slice(3), 4, 8));
  let r = ev.filter((e) => e.tool === "Read");
  assert.deepEqual(kept(ev), [[r[1].seq, "Read", "docs/checkout.md", TEXT]]);
  // Read 1–3, then the shell prints the rest without its blank last line: a line it was asked for and did not print is blank
  ev = importOf(ASK, read("docs/checkout.md", DOC.slice(0, 3), 1, 8), bash("sed -n '4,20p' docs/checkout.md", out(DOC.slice(3))));
  const sh = ev.find((e) => e.tool === "Bash");
  assert.deepEqual(kept(ev), [[sh.seq, "Bash", "docs/checkout.md", TEXT]]);
  assert.equal(sh.file, "");
  // the same to the end with sed …,$p: Read's 8 lines stay the document's, not the 7 the command printed
  ev = importOf(ASK, read("docs/checkout.md", DOC.slice(0, 3), 1, 8), bash("sed -n '4,$p' docs/checkout.md", out(DOC.slice(3))));
  assert.equal(kept(ev)[0][3], TEXT);
  // the shell first, in two parts; its end from tail +K
  ev = importOf(ASK, bash("head -n 2 docs/checkout.md", out(DOC.slice(0, 2))), bash("tail -n +3 docs/checkout.md", out(DOC.slice(2))));
  r = ev.filter((e) => e.tool === "Bash");
  assert.deepEqual(kept(ev), [[r[1].seq, "Bash", "docs/checkout.md", DOC.slice(0, 7).join("\n")]]);
  // in the order the parts come: the last part first
  ev = importOf(ASK, read("docs/checkout.md", DOC.slice(4), 5, 8), read("docs/checkout.md", DOC.slice(0, 4), 1, 8));
  assert.equal(kept(ev)[0][3], TEXT);
});

test("not complete: a line no part gave, and a part shorter than asked is no end", () => {
  // lines 4–5 never read
  let ev = importOf(ASK, read("docs/checkout.md", DOC.slice(0, 3), 1, 8), read("docs/checkout.md", DOC.slice(5), 6, 8));
  assert.deepEqual(kept(ev), []);
  // Read gives lines 4–8; the shell prints lines 1–2 as one line (its blank line 2 dropped): line 3 is still unknown
  ev = importOf(ASK, read("docs/checkout.md", DOC.slice(3), 4, 8), bash("sed -n 1,2p docs/checkout.md", out(DOC.slice(0, 2))));
  assert.deepEqual(kept(ev), []);
  // a part only: no end is known
  ev = importOf(ASK, bash("head -n 20 docs/checkout.md", out(DOC)));
  assert.deepEqual(kept(ev), []);
});

test("a named document printed whole by cat, also after a cd, keeps its text", () => {
  let ev = importOf(ASK, bash("cat docs/checkout.md", out(DOC)));
  assert.deepEqual(kept(ev), [[ev.find((e) => e.tool === "Bash").seq, "Bash", "docs/checkout.md", DOC.slice(0, 7).join("\n")]]);
  for (const cmd of [
    "cd docs && cat checkout.md",
    "cd ~/shop/docs; cat ./checkout.md",
    "cd /Users/me/shop/docs && cat checkout.md",
    "cd docs/x && cat ../checkout.md",
  ]) {
    ev = importOf(ASK, bash(cmd, out(DOC)));
    assert.deepEqual(
      kept(ev).map((k) => k[2]),
      ["docs/checkout.md"],
      cmd,
    );
  }
  // the review offers it as the specification the person named
  ev = importOf(ASK, bash("cat docs/checkout.md", out(DOC)));
  assert.deepEqual(
    LensSpec.offers(ev).map((o) => [o.file, o.kind, o.n]),
    [["docs/checkout.md", "named", 3]],
  );
});

test("not kept: a document not named, not a document, an error, an output Claude Code cut", () => {
  const none = (ask, cmd, output, tur, isError) => assert.deepEqual(kept(importOf(ask, bash(cmd, output, tur, isError))), [], cmd);
  none("Write the e2e tests", "cat docs/checkout.md", out(DOC));
  none(ASK, "cat docs/other.md", out(DOC));
  none("Write the tests for docs/checkout.py", "cat docs/checkout.py", out(DOC));
  none(ASK, "cat docs/checkout.md", "cat: docs/checkout.md: No such file or directory", null, true);
  none(ASK, "cd ~/other && cat checkout.md", out(DOC));
  const preview = `<persisted-output>\nOutput too large (37.2KB). Full output saved to: /x/tool-results/a.txt\n\nPreview (first 2KB):\n${out(DOC)}\n</persisted-output>`;
  none(ASK, "cat docs/checkout.md", preview, { stdout: out(DOC), stderr: "" });
  none(ASK, "cat docs/checkout.md", out(DOC), { stdout: out(DOC), stderr: "", persistedOutputPath: "/x/tool-results/a.txt", persistedOutputSize: 38000 });
  none(ASK, "cat docs/checkout.md", out(DOC) + "\n[... 120 lines truncated ...]");
  none(ASK, "cat docs/checkout.md", out(DOC) + "\n" + "x".repeat(30000));
});

test("Import again: a session of IMPORT_GEN 21 whose agent printed a named document with the shell", () => {
  assert.ok(Lens.IMPORT_GEN >= 22);
  const s = (importGen, step) => ({
    profile: "qa-ts",
    importGen,
    findings: [],
    events: [{ seq: 1, kind: "user", text: ASK }, Object.assign({ seq: 2, tool: "Bash" }, step)],
  });
  assert.equal(Lens.needsReimport(s(21, { kind: "run_other", cmd: "cat docs/checkout.md" })), true);
  assert.equal(Lens.needsReimport(s(21, { kind: "run_other", cmd: "sed -n '1,40p' docs/checkout.md" })), true);
  assert.equal(Lens.needsReimport(s(21, { kind: "read", tool: "Read", file: "docs/checkout.md" })), true, "a Read in parts");
  assert.equal(Lens.needsReimport(s(22, { kind: "run_other", cmd: "cat docs/checkout.md" })), false);
  assert.equal(Lens.needsReimport(s(21, { kind: "run_other", cmd: "cat docs/checkout.md", doc_content: "x" })), false);
  assert.equal(Lens.needsReimport(s(21, { kind: "run_other", cmd: "cat docs/other.md" })), false);
  assert.equal(Lens.needsReimport(s(21, { kind: "run_other", cmd: "grep cart docs/checkout.md" })), false);
});
