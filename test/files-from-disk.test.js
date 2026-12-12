"use strict";
/* The files a command left in a text the log does not show, read from the disk when a Claude Code log is imported (0.8.4,
   Lens.finalWanted, media/claude-files.js, Lens.joinFiles). In a subagent's log `sed -i` and `python3 - <<EOF` leave no
   trace of the new text, so the review knew only the older one. The file on the disk is what the session left only when
   it was last changed while the write or the command that names it ran: in the owner's sessions 177 of 268 files had last
   been changed by a git checkout, merge or rebase. With the text before it known it is an edit after that command, as
   one of Claude Code's own diff; else it is for the model's review only. Never a file outside the folder that is open.
   Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");
const { load, root, M } = require("./helpers");
const { fakeVscode, loadExtension, fakeContext, fakeWebviewView } = require("./fake-vscode");

const { Lens } = load();
const LensAI = require(M("ai.js"));
const LensSuggest = require(path.join(root, "media", "suggest.js"));
const { claudeFiles } = require(M("claude-files.js"));
const { reviewText } = require(path.join(root, "cli", "lib", "session.js"));
const cfg = Lens.profile("qa-ts");

const top = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), "sl-final-")));
test.after(() => fs.rmSync(top, { recursive: true, force: true }));
const T0 = Date.parse("2026-12-12T10:00:00.000Z");
const F = "tests/cart.spec.ts";
const CODE = (v) =>
  `import { test, expect } from '@playwright/test';\ntest('R1: total', async ({ page }) => {\n  await expect(page.getByText('${v}')).toBeVisible();\n});\n`;

/* A project folder and a subagent's log of it: step i is called at T0 + 10 s × i and its result comes 4 s later. steps:
   ["write", file, content] | ["edit", file, old, new] | ["bash", command, output]. disk: { file: [text, when] }, when:
   the step it was last changed in (2 s after the call), or a time from T0 in seconds. */
let n = 0;
function project(steps, disk, { mainText } = {}) {
  const dir = path.join(top, "p" + n++);
  fs.mkdirSync(dir, { recursive: true });
  const cwd = dir.replace(/\\/g, "/");
  const time = (s) => new Date(T0 + s * 1000).toISOString();
  const L = [JSON.stringify({ type: "user", timestamp: time(-5), sessionId: "s", cwd, message: { role: "user", content: mainText || "Write the tests" } })];
  steps.forEach(([kind, a, b, c], i) => {
    const id = "t" + i;
    const file = /^\//.test(a) ? a : `${cwd}/${a}`;
    const input = kind === "write" ? { file_path: file, content: b } : kind === "edit" ? { file_path: file, old_string: b, new_string: c } : { command: a };
    const name = { write: "Write", edit: "Edit", bash: "Bash" }[kind];
    const rec = (type, s, content) => L.push(JSON.stringify({ type, timestamp: time(s), sessionId: "s", cwd, message: { role: type, content } }));
    rec("assistant", i * 10, [{ type: "tool_use", id, name, input }]);
    rec("user", i * 10 + 4, [{ type: "tool_result", tool_use_id: id, content: (kind === "bash" && b) || "ok" }]);
  });
  for (const [f, [text, step, sec]] of Object.entries(disk)) {
    const p = path.join(dir, f);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, text);
    const at = new Date(T0 + (sec ?? step * 10 + 2) * 1000);
    fs.utimesSync(p, at, at);
  }
  const log = path.join(dir, "log.jsonl");
  fs.writeFileSync(log, L.join("\n") + "\n");
  return { dir, log, text: L.join("\n") + "\n" };
}
const review = (p, cwd = p.dir) => reviewText(fs.readFileSync(p.log, "utf8"), { file: p.log, label: "log", cfg, spec: "R1: the cart shows the total", cwd }).s;
const steps = (s) => s.events.filter((e) => e.file).map((e) => [e.seq, e.kind, e.file, !!e.at_end, e.text_at_end != null]);
const shown = (s) => LensAI.buildPrompt(s).user.split("# Test code\n")[1];

const W = ["write", F, CODE("Old")];
const SED = ["bash", `sed -i '' 's/Old/New/' ${F}`];

test("a file a command changed is an edit after that command, with the text the disk has", () => {
  const s = review(project([W, SED], { [F]: [CODE("New"), 1] }));
  assert.deepEqual(steps(s), [
    [1, "write", F, false, false],
    [3, "edit", F, true, false],
  ]);
  assert.equal(s.events[3].new_content, CODE("New"));
  assert.equal(s.events[3].prev_content, CODE("Old"));
  assert.equal(s.outdated, undefined, "nothing is out of date any more");
  const t = shown(s);
  assert.match(t, /getByText\('New'\)/);
  assert.doesNotMatch(t, /later command changed it|getByText\('Old'\)\)\.toBeVisible\(\);\n}\);\n\n\[commands/);
});

test("an assertion a command weakened is seen: the checks read the new text", () => {
  const weak = CODE("Old").replace("await expect(page.getByText('Old')).toBeVisible();", "");
  const p = project([W, ["bash", `python3 - <<'EOF'\np='${F}'\ns=open(p).read()\nopen(p,'w').write(s.replace(A, ''))\nEOF`]], { [F]: [weak, 1] });
  const weakened = (s) => s.findings.filter((f) => f.check === "assert_weakened").length;
  assert.equal(weakened(review(p)), 1);
  assert.equal(weakened(review(p, "")), 0, "not known without the file");
});

test("a command that edits the file and then runs the tests: the edit is a step before the run", () => {
  const s = review(project([W, ["bash", `sed -i '' 's/Old/New/' ${F} && npx playwright test`, "  1 failed\n"]], { [F]: [CODE("New"), 1] }));
  const run = s.events.findIndex((e) => e.kind === "run_tests");
  assert.equal(s.events[run - 1].at_end, true);
  assert.deepEqual(
    s.events.map((e) => e.seq),
    s.events.map((_, i) => i),
  );
  assert.equal(s.findings.filter((f) => f.check === "fix_after_fail_without_triage").length, 0);
});

test("the last of several commands by the time the file changed; one that changed nothing is no edit", () => {
  // two commands name the file and the first one wrote it last: the second found nothing to replace
  const s = review(project([W, SED, ["bash", `git checkout -- ${F}`]], { [F]: [CODE("New"), 1] }));
  assert.deepEqual(
    s.events.filter((e) => e.at_end).map((e) => e.seq),
    [3],
  );
  assert.equal(s.outdated, undefined);
  // the command wrote the same text back
  const back = review(project([W, SED], { [F]: [CODE("Old"), 1] }));
  assert.equal(back.events.filter((e) => e.at_end).length, 0);
  assert.equal(back.outdated, undefined);
  // the file was not changed after the Write: its text is the one known, and there is no note
  const same = review(project([W, SED], { [F]: [CODE("Old"), 0] }));
  assert.equal(same.events.filter((e) => e.at_end).length, 0);
  assert.equal(same.outdated, undefined);
  assert.doesNotMatch(shown(same), /later command changed it/);
});

test("changed at another time, the disk is not what the session left: the note stays", () => {
  for (const [why, sec] of [
    ["after the session", 3600],
    ["between two calls", 18],
    ["before the session", -60],
  ]) {
    const s = review(project([W, SED, ["bash", "ls"]], { [F]: [CODE("Other"), 0, sec] }));
    assert.deepEqual(s.outdated, [{ file: F, known: 1, steps: [2] }], why);
    assert.doesNotMatch(shown(s), /Other/, why);
  }
  assert.ok(review(project([W, SED], {})).outdated, "no such file any more");
});

test("a command that moves the working copy to other commits does not say what the session left", () => {
  for (const git of [
    "git checkout main",
    "git -C . pull -q",
    "git stash",
    "git switch -q main",
    "git merge origin/main",
    "git rebase origin/main",
    "gh pr merge 5 --squash --delete-branch",
  ]) {
    const s = review(project([W, ["bash", `${SED[1]} && git commit -qam x && ${git}`]], { [F]: [CODE("Main"), 1] }));
    assert.ok(s.outdated, git);
    assert.doesNotMatch(shown(s), /Main/, git);
  }
  // putting the file back is the session's own
  assert.equal(review(project([W, ["bash", `git checkout -- ${F}`]], { [F]: [CODE("Was"), 1] })).outdated, undefined);
});

test("after a git pull in between the text is shown, and its changes are not the agent's", () => {
  const s = review(project([W, ["bash", "git pull -q"], SED], { [F]: [CODE("New"), 2] }));
  assert.equal(s.events.filter((e) => e.at_end).length, 0);
  assert.equal(s.events[1].text_at_end, CODE("New"));
  assert.equal(s.events[1].new_content, CODE("Old"));
  assert.equal(s.outdated, undefined);
  assert.match(shown(s), /getByText\('New'\)/);
});

test("a file known by an edit's lines: the model gets the whole of it, the checks only the edit", () => {
  const p = project([["edit", F, "'Old'", "'New'"]], { [F]: [CODE("New"), 0] });
  const s = review(p),
    bare = review(p, "");
  const step = s.events.find((e) => e.file === F);
  assert.equal(step.fragment_only, true);
  assert.equal(step.new_content, "'New'");
  assert.equal(step.text_at_end, CODE("New"));
  assert.match(shown(bare), /only the lines of an edit/);
  assert.doesNotMatch(shown(s), /only the lines of an edit/);
  assert.match(shown(s), /test\('R1: total'/);
  assert.deepEqual(
    s.findings.map((f) => f.check),
    bare.findings.map((f) => f.check),
  );
  // the materials of suggested verdicts too
  const materials = (x) => LensSuggest.materials(x, [{ check: "c", severity: "high", message: `${F}: m`, seq: step.seq }]).text;
  assert.match(materials(s), /tests\/cart\.spec\.ts after step 1 \(final version\)[\s\S]*R1: total/);
  assert.doesNotMatch(materials(bare), /\(final version\)/);
});

test("only files of the folder that is open: not outside it, not by a link, no other file than code, 200 KB each", () => {
  const p = project([W, SED], { [F]: [CODE("New"), 1] });
  const wanted = Lens.finalWanted(Lens.importAny(p.text, cfg));
  assert.deepEqual(
    wanted.map((w) => [w.file, w.calls.map((c) => c.id)]),
    [[F, ["t0", "t1"]]],
  );
  assert.equal(claudeFiles(wanted, p.dir, [p.dir]).length, 1);
  assert.equal(claudeFiles(wanted, p.dir, [path.dirname(p.dir)]).length, 1, "a folder inside the open one");
  assert.deepEqual(claudeFiles(wanted, p.dir, []), []);
  const near = p.dir + "-other"; // begins with the same name
  fs.cpSync(p.dir, near, { recursive: true, preserveTimestamps: true });
  assert.equal(claudeFiles(wanted, near, [near]).length, 1);
  assert.deepEqual(claudeFiles(wanted, near, [p.dir]), []);
  assert.deepEqual(claudeFiles([{ file: `../${path.basename(p.dir)}/${F}`, calls: wanted[0].calls }], near, [near]), [], "up and out of it");
  assert.deepEqual(claudeFiles(wanted, "", [p.dir]), [], "no folder known");
  if (process.platform !== "win32") {
    const q = project([W, SED], {});
    fs.mkdirSync(path.join(q.dir, "tests"));
    fs.symlinkSync(path.join(p.dir, F), path.join(q.dir, F));
    assert.deepEqual(claudeFiles(wanted, q.dir, [q.dir]), []);
  }
  const big = project([W, SED], { [F]: ["x".repeat(200001), 1] });
  assert.deepEqual(claudeFiles(wanted, big.dir, [big.dir]), []);
  // a file the session did not write, and one that is not code
  const env = project([W, ["write", ".env", "A=1"], ["bash", "sed -i '' 's/1/2/' .env src/app.ts"]], { ".env": ["A=2", 2], "src/app.ts": ["x", 2] });
  assert.deepEqual(Lens.finalWanted(Lens.importAny(env.text, cfg)), []);
});

test("nothing to read: the text is the same; a stored session's steps ask for nothing", () => {
  const p = project([W], { [F]: [CODE("Later"), 0] });
  assert.deepEqual(Lens.finalWanted(Lens.importAny(p.text, cfg)), [], "its text is in the log");
  const q = project([W, SED], { [F]: [CODE("New"), 1] });
  assert.deepEqual(Lens.finalWanted(JSON.parse(JSON.stringify(Lens.importAny(q.text, cfg)))), []);
  assert.deepEqual(Lens.finalWanted(Lens.importAny("plain text", cfg)), []);
  // a log's text given with no file (the MCP server's text) reads nothing
  assert.ok(reviewText(q.text, { label: "text", cfg, cwd: q.dir }).s.outdated);
  // the text kept with the file in it gives the same steps again, with the file gone from the disk
  const r = reviewText(q.text, { file: q.log, label: "log", cfg, cwd: q.dir });
  fs.rmSync(path.join(q.dir, F));
  assert.deepEqual(JSON.parse(JSON.stringify(Lens.importAny(r.text, cfg))), JSON.parse(JSON.stringify(r.s.events)));
  assert.equal(reviewText(r.text, { file: q.log, label: "log", cfg, cwd: q.dir }).text, r.text);
  const e = project([["edit", F, "'Old'", "'New'"]], { [F]: [CODE("New"), 0] });
  const whole = reviewText(e.text, { file: e.log, label: "log", cfg, cwd: e.dir }).text;
  assert.equal(reviewText(whole, { file: e.log, label: "log", cfg, cwd: e.dir }).text, whole, "read once");
});

test("a project in /tmp: its files are the project's, not the agent's temporary scripts", () => {
  const p = project([W, SED], {});
  const cwd = p.dir.replace(/\\/g, "/");
  const text = Lens.joinFiles(p.text.split(cwd).join("/tmp/shop"), [{ toolUseId: "t1", path: `/tmp/shop/${F}`, text: CODE("New") }]);
  assert.equal(Lens.importAny(text, cfg).filter((e) => e.at_end && e.file === F).length, 1);
});

async function picked(file, folder) {
  const { vscode, registered } = fakeVscode({ openDialogAnswer: [{ scheme: "file", fsPath: file, toString: () => "file://" + file }] });
  vscode.workspace.workspaceFolders = folder
    ? [{ uri: { scheme: "file", fsPath: folder, toString: () => "file://" + folder }, name: "shop", index: 0 }]
    : undefined;
  loadExtension(vscode).activate(fakeContext({ globalState: { settings: {}, sessions: {} } }));
  const wv = fakeWebviewView();
  registered.views.sessionlensView.resolveWebviewView(wv.view);
  return (await wv.send("open:transcript", { source: "claude" })).text;
}

test("the panel reads them from the open folder; the hook of the Claude Code plugin from the project's", async () => {
  const p = project([W, SED], { [F]: [CODE("New"), 1] });
  assert.equal((await picked(p.log, p.dir)).split("\n").filter((l) => l.includes('"sessionlens-file"')).length, 1);
  assert.equal(await picked(p.log, path.join(root, "test")), p.text);
  assert.equal(await picked(p.log, ""), p.text);

  // a red run, then a command that takes the assertion out: what it took out is known only when the hook sees the file
  const weak = CODE("Old").replace("await expect(page.getByText('Old')).toBeVisible();", "");
  const q = project([W, ["bash", "npx playwright test", "  1 failed\n"], ["bash", `sed -i '' '3d' ${F}`]], { [F]: [weak, 2] });
  const home = fs.mkdtempSync(path.join(top, "home-"));
  const stop = (cwd) =>
    JSON.parse(
      spawnSync(process.execPath, [path.join(root, "media", "claude-hook.js")], {
        input: JSON.stringify({ hook_event_name: "Stop", session_id: "a".repeat(8) + "-1", transcript_path: q.log, cwd }),
        env: Object.assign({}, process.env, { HOME: home, USERPROFILE: home, CLAUDE_PLUGIN_DATA: path.join(home, cwd ? "a" : "b") }),
        encoding: "utf8",
      }).stdout || "{}",
    );
  const [seen, unseen] = [stop(q.dir).reason || "", stop("").reason || ""];
  assert.match(seen, /ssertion/);
  assert.doesNotMatch(unseen, /ssertion/);
  // the edit itself is read from the command (0.8.5)
  for (const r of [seen, unseen]) assert.match(r, /cart\.spec\.ts right after a failure/);
});
