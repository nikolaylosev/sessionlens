"use strict";
/* Phase 7 (7B.8): what only a real VS Code can show. Runs in the extension host; each case is a plain async function
   (no test framework in the host), a failure rejects run() and fails the process. The rest stays in the unit tests on
   test/fake-vscode.js. */
const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const vscode = require("vscode");

// the extension ID as VS Code builds it from the manifest (<publisher>.<name>)
const PKG = require("../package.json");
const ID = `${PKG.publisher}.${PKG.name}`;
const cases = [];
const it = (name, fn) => cases.push({ name, fn });
let api;

it("activates and returns the test API", async () => {
  const ext = vscode.extensions.getExtension(ID);
  assert.ok(ext, "the extension is installed");
  api = await ext.activate();
  assert.ok(api && typeof api.runMigrations === "function", "SESSIONLENS_TEST=1 gives the test API");
  await api.host.ready;
});

it("registers every contributed command", async () => {
  const pkg = vscode.extensions.getExtension(ID).packageJSON;
  const all = new Set(await vscode.commands.getCommands(true));
  for (const c of pkg.contributes.commands) assert.ok(all.has(c.command), c.command);
});

// 0.1.124: the owner's first try showed "not a registered configuration" (a .vsix installed into an open window)
it("the Sessions grouping setting is registered and can be written", async () => {
  const cfg = () => vscode.workspace.getConfiguration("sessionlens");
  assert.strictEqual(cfg().inspect("sessionsGroupBy").defaultValue, "date");
  await cfg().update("sessionsGroupBy", "verdict", vscode.ConfigurationTarget.Global);
  try {
    assert.strictEqual(cfg().get("sessionsGroupBy"), "verdict");
  } finally {
    await cfg().update("sessionsGroupBy", undefined, vscode.ConfigurationTarget.Global);
  }
});

it("the panel is above the Sessions tree (7A.2)", async () => {
  const views = vscode.extensions.getExtension(ID).packageJSON.contributes.views.sessionlens.map((v) => v.id);
  assert.deepStrictEqual(views, ["sessionlensView", "sessionlensSessionsTree"]);
});

it("migrates sessions from globalState (the 0.1.100 format) into files", async () => {
  const gs = api.context.globalState;
  const s = {
    id: "itest-1",
    name: "itest",
    task: "ITEST-1",
    profile: "qa-ts",
    created: "2026-06-01T00:00:00.000Z",
    events: [],
    findings: [],
    verdicts: {},
    spec: "",
  };
  await gs.update("storageVersion", undefined);
  await gs.update("sessions", { [s.id]: s });
  await api.runMigrations();
  assert.strictEqual(gs.get("sessions"), undefined, "the old key is removed after the move");
  assert.strictEqual(gs.get("storageVersion"), 2);
  assert.ok(
    api.host.store.list().some((m) => m.id === s.id),
    "the session is in the store",
  );
});

// 0.8.23: VS Code's late copy of an older write (latest-state.js), which made the case above fail once
it("a write keeps what was written just before it", async () => {
  const gs = api.context.globalState;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  await wait(500);
  await gs.update("itestKey", "older");
  await wait(150);
  await gs.update("itestKey", undefined);
  for (let i = 0; i < 20; i++) {
    assert.strictEqual(gs.get("itestKey"), undefined);
    if (i === 8) await gs.update("itestOther", 1);
    await wait(10);
  }
  await wait(600);
  assert.strictEqual(gs.get("itestKey"), undefined);
  assert.strictEqual(gs.get("itestOther"), 1);
  await gs.update("itestOther", undefined);
});

it("moves the five panel settings into VS Code settings (the 0.1.102 format)", async () => {
  const gs = api.context.globalState;
  await gs.update("settings", Object.assign({}, gs.get("settings") || {}, { minGapMs: 4321 }));
  // What the migration writes is checked, not what globalState holds afterwards: on CI VS Code sometimes puts the
  // value of the test's own write above back into the extension's copy of globalState after the migration's write
  // (seen in 3 of about 30 jobs, with that write as the only one logged, and still there after 3 s). The host's log
  // (Output channel only) and every write of "settings" with its caller go into the failure message.
  const logged = [],
    writes = [],
    log = api.host.log,
    update = gs.update;
  api.host.log = (m) => {
    logged.push(String(m));
    log(m);
  };
  gs.update = function (key, value) {
    if (key === "settings") {
      writes.push(value);
      logged.push(`write settings, minGapMs=${value && value.minGapMs}:\n` + new Error().stack);
    }
    return update.apply(this, arguments);
  };
  try {
    await api.runMigrations();
  } finally {
    api.host.log = log;
    gs.update = update;
  }
  const why = "\nhost log:\n" + logged.join("\n");
  assert.strictEqual(vscode.workspace.getConfiguration("sessionlens").get("minGapMs"), 4321, why);
  assert.ok(writes.length, "the migration wrote settings" + why);
  assert.strictEqual((writes[writes.length - 1] || {}).minGapMs, undefined, "the migration's write no longer has it" + why);
  await vscode.workspace.getConfiguration("sessionlens").update("minGapMs", undefined, vscode.ConfigurationTarget.Global);
});

it("opens a session in its own tab", async () => {
  await vscode.commands.executeCommand("sessionlens.openSessionFromTree", "itest-1");
  await new Promise((r) => setTimeout(r, 500));
  const labels = vscode.window.tabGroups.all.flatMap((g) => g.tabs.map((t) => t.label));
  assert.ok(labels.includes("ITEST-1"), labels.join(" | "));
});

it("refuses what validate.js refuses (the phase 3 boundary)", async () => {
  const unknownKey = await api.send("storage:set", { values: { notAKey: 1 } });
  assert.ok(unknownKey && unknownKey.error, JSON.stringify(unknownKey));
  const unknownType = await api.send("no:such-message", {});
  assert.ok(unknownType && unknownType.error, JSON.stringify(unknownType));
  // a field of the wrong type (no dialog is involved, so nothing waits for a person)
  const badTiming = await api.send("log:timing", { event: "import", profile: "qa-ts", ms: "free text", events: 1 });
  assert.ok(badTiming && badTiming.error, JSON.stringify(badTiming));
});

/* Write to project (0.1.155) leans on two things a fake cannot show: one WorkspaceEdit makes a file in folders that are
   not there yet and leaves it unsaved, and a diff opens with the proposal from the scheme sessionlens-preset. The
   person's "Write" itself is a click no test makes. */
it("Write to project: an edit makes the file in new folders, unsaved; the diff opens", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sl-itest-project-"));
  try {
    const uri = vscode.Uri.file(path.join(dir, ".claude", "rules", "sessionlens.md"));
    const mine = vscode.Uri.file(path.join(dir, "AGENTS.md"));
    fs.writeFileSync(mine.fsPath, "# Ours\n");
    const edit = new vscode.WorkspaceEdit();
    edit.createFile(uri, { ignoreIfExists: true });
    edit.insert(uri, new vscode.Position(0, 0), "# Rules\n");
    const doc = await vscode.workspace.openTextDocument(mine);
    edit.replace(mine, new vscode.Range(doc.positionAt(0), doc.positionAt(doc.getText().length)), "# Ours\n\nblock\n");
    assert.ok(await vscode.workspace.applyEdit(edit), "the editor took the edit");
    const made = await vscode.workspace.openTextDocument(uri);
    // a new file has the platform's line ends (CRLF on Windows): presetwrite.js does not count them
    assert.strictEqual(made.getText().replace(/\r\n/g, "\n"), "# Rules\n");
    assert.strictEqual(made.isDirty, true, "unsaved until the person saves");
    assert.strictEqual((await vscode.workspace.openTextDocument(mine)).getText(), "# Ours\n\nblock\n");
    assert.strictEqual(fs.readFileSync(mine.fsPath, "utf8"), "# Ours\n", "the person's file on disk is untouched until saved");
    await vscode.commands.executeCommand(
      "vscode.diff",
      vscode.Uri.parse("sessionlens-preset:/.claude/rules/sessionlens.md?none-itest"),
      vscode.Uri.parse("sessionlens-preset:/.claude/rules/sessionlens.md?proposed-itest"),
      "itest diff",
    );
    await new Promise((r) => setTimeout(r, 300));
    const labels = vscode.window.tabGroups.all.flatMap((g) => g.tabs.map((t) => t.label));
    assert.ok(labels.includes("itest diff"), labels.join(" | "));
    await vscode.commands.executeCommand("workbench.action.revertAndCloseActiveEditor");
    await vscode.commands.executeCommand("workbench.action.closeAllEditors");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

async function run() {
  const failed = [];
  for (const c of cases) {
    try {
      await c.fn();
      console.log(`ok - ${c.name}`);
    } catch (e) {
      failed.push(c.name);
      console.error(`not ok - ${c.name}\n${e && e.stack ? e.stack : e}`);
    }
  }
  if (failed.length) throw new Error(`${failed.length} of ${cases.length} integration cases failed: ${failed.join("; ")}`);
}

module.exports = { run };
