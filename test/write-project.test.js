"use strict";
/* Write to project (Phase 12, step C, 0.1.155; the owner's decision 3c of 8 Dec): a preset's files go into the project
   only after a diff and the person's yes, as an unsaved edit; CLAUDE.md and AGENTS.md get a block between markers, and
   a block or a file with text SessionLens did not write is named first; with "Keep out of git" SessionLens's own files
   get a line in .git/info/exclude. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const PW = require("../presetwrite.js");
const V = require("../validate.js");
const { fakeVscode, loadExtension, fakeContext, fakeWebviewView } = require("./fake-vscode");
const { M } = require("./helpers");
const LensRules = require(M("rules.js"));

// ---------- the text ----------
test("a block: added after the person's text, replaced in place, an edit by hand seen", () => {
  const first = PW.blockText(null, "# Rules\n\n- one");
  assert.match(first.text, /^<!-- BEGIN SESSIONLENS: rules sha=[0-9a-f]{8} -->\n# Rules\n\n- one\n<!-- END SESSIONLENS: rules -->\n$/);
  assert.equal(first.edited, false);
  const mine = "# Our project\n\nUse pnpm.\n";
  const added = PW.blockText(mine, "# Rules\n\n- one");
  assert.ok(added.text.startsWith("# Our project\n\nUse pnpm.\n\n<!-- BEGIN SESSIONLENS: rules"), "the person's text first, then a blank line");
  // written again with new rules: only the block changes, the rest stays where it is
  const around = "Before.\n\n" + first.text + "After.\n";
  const again = PW.blockText(around, "# Rules\n\n- two");
  assert.equal(again.edited, false);
  assert.ok(again.text.startsWith("Before.\n\n<!-- BEGIN SESSIONLENS: rules sha="));
  assert.ok(again.text.includes("- two\n<!-- END SESSIONLENS: rules -->\nAfter.\n") && !again.text.includes("- one"));
  // the person changed the block by hand: seen
  const byHand = around.replace("- one", "- one, and ours");
  assert.equal(PW.blockText(byHand, "# Rules\n\n- two").edited, true);
});

test("a file of its own: new, as written last, changed by hand since, or there before", () => {
  assert.deepEqual(PW.fileText(null, "x"), { text: "x\n", edited: false });
  const stored = PW.sha8("x\n");
  assert.equal(PW.fileText("x\n", "y", stored).edited, false, "as SessionLens wrote it");
  assert.equal(PW.fileText("x, edited\n", "y", stored).edited, true, "changed since");
  assert.equal(PW.fileText("someone's\n", "y", undefined).edited, true, "there before, not SessionLens's");
  assert.equal(PW.fileText("y\n", "y", undefined).edited, false, "there before, the same text");
});

test("a file of its own closed without saving: what SessionLens wrote before, or empty, is not text by hand", () => {
  // written x and saved, then y and closed unsaved: the file still has x, the newest hash is y's
  const stored = PW.storedAfter(PW.storedAfter(undefined, "x\n"), "y\n");
  assert.deepEqual(stored, [PW.sha8("x\n"), PW.sha8("y\n")]);
  assert.equal(PW.fileText("x\n", "z", stored).edited, false, "an older write");
  assert.equal(PW.fileText("x, edited\n", "z", stored).edited, true, "still seen");
  // a new file the person closed unsaved: the editor made it, empty, on disk
  assert.equal(PW.fileText("", "z", stored).edited, false);
  assert.equal(PW.fileText(" \n", "z", undefined).edited, false);
  assert.equal(PW.fileText("x\n", "z", PW.sha8("x\n")).edited, false, "one hash, as 0.1.155 kept it");
  // a text written again moves to the end; only the last ones stay
  assert.deepEqual(PW.storedAfter(stored, "x\n"), [PW.sha8("y\n"), PW.sha8("x\n")]);
  const many = ["1", "2", "3", "4", "5", "6"].reduce((h, t) => PW.storedAfter(h, t), undefined);
  assert.equal(many.length, PW.KEEP_HASHES);
  assert.deepEqual([many[0], many.at(-1)], [PW.sha8("2"), PW.sha8("6")]);
});

test("line ends do not count: a file saved with CRLF (a new file on Windows, a person's AGENTS.md) is the same text", () => {
  const written = PW.blockText("# Ours\n", "# Rules\n\n- one").text;
  const crlf = written.replace(/\n/g, "\r\n");
  const again = PW.blockText(crlf, "# Rules\n\n- one");
  assert.equal(again.edited, false, "not an edit by hand");
  assert.equal((again.text.match(/BEGIN SESSIONLENS/g) || []).length, 1, "the block is found, not added twice");
  assert.ok(PW.same(again.text, crlf), "nothing to write");
  assert.ok(PW.blockText(crlf, "# Rules\n\n- two").text.includes("- two"));
  assert.deepEqual(PW.fileText("x\r\n", "x", PW.sha8("x\n")), { text: "x\n", edited: false });
  assert.equal(PW.fileText("x\r\n", "x", undefined).edited, false);
  assert.equal(PW.same("a\r\nb", "a\nb"), true);
  assert.equal(PW.same(null, ""), false);
});

test(".git/info/exclude: a line per file, a skill's folder, none twice", () => {
  const r = PW.excludeText("# git ls-files --others --exclude-from=.git/info/exclude\n/.claude/rules/sessionlens.md", [
    ".claude/rules/sessionlens.md",
    ".claude/skills/sessionlens-qa-ts/SKILL.md",
  ]);
  assert.deepEqual(r.added, ["/.claude/skills/sessionlens-qa-ts/"]);
  assert.equal(r.text, "# git ls-files --others --exclude-from=.git/info/exclude\n/.claude/rules/sessionlens.md\n/.claude/skills/sessionlens-qa-ts/\n");
  assert.deepEqual(PW.excludeText(r.text, [".claude/rules/sessionlens.md"]).added, []);
  assert.deepEqual(PW.excludeText(null, [".cursor/rules/sessionlens.mdc"]), {
    text: "/.cursor/rules/sessionlens.mdc\n",
    added: ["/.cursor/rules/sessionlens.mdc"],
  });
});

test("where a preset goes, by the Target file; the host lets through only those paths", () => {
  const paths = (target, kind) => LensRules.presetTargets(target, kind, "sessionlens-qa-ts").map((f) => `${f.mode}:${f.path}`);
  assert.deepEqual(paths("claude", "rule"), ["file:.claude/rules/sessionlens.md"]);
  assert.deepEqual(paths("codex", "rule"), ["block:AGENTS.md"]);
  assert.deepEqual(paths("cursor", "rule"), ["file:.cursor/rules/sessionlens.mdc"]);
  assert.deepEqual(paths("both", "rule"), ["file:.claude/rules/sessionlens.md", "block:AGENTS.md"]);
  assert.deepEqual(paths("claude", "skill"), ["file:.claude/skills/sessionlens-qa-ts/SKILL.md"]);
  assert.deepEqual(paths("codex", "skill"), ["file:.agents/skills/sessionlens-qa-ts/SKILL.md"]);
  assert.deepEqual(paths("cursor", "skill"), ["file:.cursor/skills/sessionlens-qa-ts/SKILL.md"]);
  assert.deepEqual(paths("both", "skill"), ["file:.claude/skills/sessionlens-qa-ts/SKILL.md", "file:.agents/skills/sessionlens-qa-ts/SKILL.md"]);
  for (const target of ["claude", "codex", "cursor", "both"])
    for (const kind of ["rule", "skill"]) {
      const files = LensRules.presetTargets(target, kind, "sessionlens-qa-c-sharp").map((f) => ({ ...f, content: "x" }));
      assert.equal(V.validate("write:project", { files, exclude: true }), null, `${target} ${kind}`);
    }
  const bad = (files, exclude) => assert.ok(V.validate("write:project", { files, exclude }), JSON.stringify(files));
  bad([{ path: "CLAUDE.md", mode: "file", content: "x" }]); // the person's file is never written whole
  bad([{ path: ".claude/rules/sessionlens.md", mode: "block", content: "x" }]);
  bad([{ path: "../AGENTS.md", mode: "block", content: "x" }]);
  bad([{ path: ".claude/rules/other.md", mode: "file", content: "x" }]);
  bad([{ path: ".claude/skills/other/SKILL.md", mode: "file", content: "x" }]);
  bad([{ path: ".claude/skills/sessionlens-x/../../evil/SKILL.md", mode: "file", content: "x" }]);
  bad([{ path: ".claude/rules/sessionlens.md", content: "x" }]);
  bad([{ path: ".claude/rules/sessionlens.md", mode: "file", content: "x".repeat(1024 * 1024 + 1) }]);
  bad([
    { path: "AGENTS.md", mode: "block", content: "x" },
    { path: "AGENTS.md", mode: "block", content: "y" },
  ]);
  bad([{ path: "AGENTS.md", mode: "block", content: "x" }], "yes");
  bad([]);
});

// ---------- the host ----------
async function boot(opts = {}) {
  const project = fs.mkdtempSync(path.join(os.tmpdir(), "sl-project-"));
  if (opts.git) fs.mkdirSync(path.join(project, ".git", "info"), { recursive: true });
  for (const [f, text] of Object.entries(opts.files || {})) {
    fs.mkdirSync(path.dirname(path.join(project, f)), { recursive: true });
    fs.writeFileSync(path.join(project, f), text);
  }
  const { vscode, registered, calls } = fakeVscode(
    Object.assign({ workspaceFolders: opts.noFolder ? undefined : [{ uri: { fsPath: project, toString: () => "file://" + project } }] }, opts.vscode),
  );
  const ext = loadExtension(vscode);
  const context = fakeContext({ globalState: Object.assign({ settings: {} }, opts.globalState) });
  ext.activate(context);
  const wv = fakeWebviewView();
  registered.views.sessionlensView.resolveWebviewView(wv.view);
  await wv.send("secret:status", {});
  return { project, wv, calls, registered, context };
}
const rule = (content = "# Rules\n\n- keep red tests") => [{ path: ".claude/rules/sessionlens.md", mode: "file", content }];
const opsOf = (calls) => calls.edits.flat().map((o) => `${o.op}:${path.basename(path.dirname(o.path))}/${path.basename(o.path)}`);

test("host: a diff of each file, then nothing until the person says Write", async () => {
  const { wv, calls, registered } = await boot({ vscode: { infoAnswer: undefined } });
  const r = await wv.send("write:project", { files: rule() });
  assert.deepEqual(r, { ok: false, cancelled: true });
  assert.deepEqual(calls.edits, [], "nothing written");
  const diff = calls.commands.find((c) => c[0] === "vscode.diff");
  assert.ok(diff, "a diff was shown");
  assert.equal(diff[3], ".claude/rules/sessionlens.md ↔ SessionLens's proposal");
  // a new file: the left side is empty, the right one the proposal
  const show = (u) => registered.contentProviders["sessionlens-preset"].provideTextDocumentContent(u);
  assert.equal(show(diff[1]), "");
  assert.equal(show(diff[2]), "# Rules\n\n- keep red tests\n");
  assert.match(calls.info.at(-1), /write \.claude\/rules\/sessionlens\.md\? The diff shows what changes; the files stay unsaved/);
});

test("host: Write makes one unsaved edit, opens the files, and remembers what it wrote", async () => {
  const { wv, calls, context, project } = await boot({ vscode: { infoAnswer: "Write" }, files: { "AGENTS.md": "# Ours\n" } });
  const r = await wv.send("write:project", { files: [...rule(), { path: "AGENTS.md", mode: "block", content: "# Rules\n\n- keep red tests" }] });
  assert.deepEqual(r, { ok: true, files: [".claude/rules/sessionlens.md", "AGENTS.md"], excluded: [], noGit: false });
  assert.deepEqual(opsOf(calls), ["create:rules/sessionlens.md", "insert:rules/sessionlens.md", "replace:" + path.basename(project) + "/AGENTS.md"]);
  const agents = calls.edits[0].find((o) => o.op === "replace");
  assert.ok(agents.text.startsWith("# Ours\n\n<!-- BEGIN SESSIONLENS: rules sha="));
  assert.deepEqual([agents.from, agents.to], [0, "# Ours\n".length], "the whole file, as the editor has it");
  assert.deepEqual(calls.shown, [path.join(project, ".claude", "rules", "sessionlens.md"), path.join(project, "AGENTS.md")]);
  assert.equal(fs.existsSync(path.join(project, ".claude")), false, "the editor writes, when the person saves");
  const hashes = context.globalState.get("presetWrites");
  assert.deepEqual(Object.keys(hashes), [project + "|.claude/rules/sessionlens.md"], "a block keeps its hash in its marker");
  assert.deepEqual(hashes[project + "|.claude/rules/sessionlens.md"], [PW.sha8("# Rules\n\n- keep red tests\n")]);
});

test("host: text SessionLens did not write is named before anything is written", async () => {
  const file = ".claude/rules/sessionlens.md";
  const { wv, calls, project } = await boot({ vscode: { warningAnswer: undefined }, files: { [file]: "# Ours\n" } });
  assert.deepEqual(await wv.send("write:project", { files: rule() }), { ok: false, cancelled: true });
  assert.match(
    calls.warning.at(-1)[0],
    /\.claude\/rules\/sessionlens\.md has text SessionLens did not write\. Look at the diff: it would be replaced\. Write anyway\?/,
  );
  assert.equal(calls.commands.find((c) => c[0] === "vscode.diff")[1].fsPath, path.join(project, file), "the diff starts from the file as it is");
  assert.deepEqual(calls.edits, []);
});

test("host: a write the person closed without saving is not named as text by hand the next time", async () => {
  // the first write made the file: the editor leaves it empty on disk when the person closes it unsaved
  const { wv, calls, project } = await boot({ vscode: { infoAnswer: "Write" } });
  assert.equal((await wv.send("write:project", { files: rule() })).ok, true);
  const file = path.join(project, ".claude", "rules", "sessionlens.md");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, "");
  assert.equal((await wv.send("write:project", { files: rule("# Rules\n\n- two") })).ok, true);
  // saved now, then written again and closed unsaved: the file keeps the older write
  fs.writeFileSync(file, "# Rules\n\n- two\n");
  assert.equal((await wv.send("write:project", { files: rule("# Rules\n\n- three") })).ok, true);
  assert.equal((await wv.send("write:project", { files: rule("# Rules\n\n- four") })).ok, true);
  assert.deepEqual(calls.warning, [], "no false warning");
  assert.equal(calls.info.length, 4);
});

test("host: a file saved with CRLF is the same text: nothing to write, no warning", async () => {
  const { wv, calls } = await boot({ files: { ".claude/rules/sessionlens.md": "# Rules\r\n\r\n- keep red tests\r\n" } });
  assert.deepEqual(await wv.send("write:project", { files: rule() }), { ok: true, same: true });
  assert.deepEqual([calls.warning.length, calls.commands.filter((c) => c[0] === "vscode.diff").length], [0, 0]);
});

test("host: nothing to write when the project has it already; no folder open, no write", async () => {
  const file = ".claude/rules/sessionlens.md";
  const { wv, calls } = await boot({ files: { [file]: "# Rules\n\n- keep red tests\n" } });
  assert.deepEqual(await wv.send("write:project", { files: rule() }), { ok: true, same: true });
  assert.equal(calls.commands.filter((c) => c[0] === "vscode.diff").length, 0);
  const none = await boot({ noFolder: true });
  const r = await none.wv.send("write:project", { files: rule() });
  assert.match(r.error, /Open your project's folder in this window first/);
});

test("host: an unsaved change the person made is what a write would replace", async () => {
  const file = ".claude/rules/sessionlens.md";
  const text = "# Rules\n\n- keep red tests\n";
  const project = fs.mkdtempSync(path.join(os.tmpdir(), "sl-project-"));
  fs.mkdirSync(path.join(project, ".claude", "rules"), { recursive: true });
  fs.writeFileSync(path.join(project, file), text);
  const { vscode, registered, calls } = fakeVscode({
    workspaceFolders: [{ uri: { fsPath: project, toString: () => "file://" + project } }],
    unsaved: { [path.join(project, file)]: text + "- and ours\n" },
    warningAnswer: undefined,
  });
  const ext = loadExtension(vscode);
  ext.activate(fakeContext({ globalState: { settings: {} } }));
  const wv = fakeWebviewView();
  registered.views.sessionlensView.resolveWebviewView(wv.view);
  await wv.send("secret:status", {});
  assert.deepEqual(await wv.send("write:project", { files: rule() }), { ok: false, cancelled: true });
  assert.match(calls.warning.at(-1)[0], /has text SessionLens did not write/);
});

test("host: Keep out of git adds SessionLens's own files to .git/info/exclude, never CLAUDE.md or AGENTS.md", async () => {
  const { wv, calls, project } = await boot({ git: true, vscode: { infoAnswer: "Write" } });
  const files = [...rule(), { path: "AGENTS.md", mode: "block", content: "# Rules" }];
  const r = await wv.send("write:project", { files, exclude: true });
  assert.deepEqual(r.excluded, ["/.claude/rules/sessionlens.md"]);
  assert.deepEqual(calls.writes, [{ path: path.join(project, ".git", "info", "exclude"), content: "/.claude/rules/sessionlens.md\n" }]);
  // a worktree's .git is a file: nothing is added
  const wt = await boot({ files: { ".git": "gitdir: /elsewhere\n" }, vscode: { infoAnswer: "Write" } });
  const r2 = await wt.wv.send("write:project", { files: rule(), exclude: true });
  assert.equal(r2.noGit, true);
  assert.deepEqual(wt.calls.writes, []);
  // without the tick, no line
  const off = await boot({ git: true, vscode: { infoAnswer: "Write" } });
  await off.wv.send("write:project", { files: rule() });
  assert.deepEqual(off.calls.writes, []);
});

test("host: a path the page should not send is refused before anything is read or shown", async () => {
  const { wv, calls } = await boot({ vscode: { infoAnswer: "Write" } });
  const r = await wv.send("write:project", { files: [{ path: "../CLAUDE.md", mode: "block", content: "x" }] });
  assert.ok(r && r.error);
  assert.deepEqual([calls.commands.filter((c) => c[0] === "vscode.diff").length, calls.edits.length], [0, 0]);
});
