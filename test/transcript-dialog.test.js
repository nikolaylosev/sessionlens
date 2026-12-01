"use strict";
/* Where the "choose a transcript" dialog opens (open:transcript) for each value of the Source list:
   the real extension.js under the fake "vscode" module, with a temporary home. Cursor opens ~/.cursor/projects, one
   folder per workspace (0.1.121–0.1.124 went straight into this workspace's agent-transcripts, with no way up). */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { fakeVscode, loadExtension, fakeContext, fakeWebviewView } = require("./fake-vscode");

// the folder the dialog was opened at, for `source`, with these workspace folders, in the home `h`
async function dialogFolder(h, source, folders, configDir, config) {
  const env = { HOME: process.env.HOME, USERPROFILE: process.env.USERPROFILE, CLAUDE_CONFIG_DIR: process.env.CLAUDE_CONFIG_DIR };
  process.env.HOME = h; // os.homedir() reads these
  process.env.USERPROFILE = h;
  if (configDir === undefined) delete process.env.CLAUDE_CONFIG_DIR;
  else process.env.CLAUDE_CONFIG_DIR = configDir;
  try {
    const { vscode, registered, calls } = fakeVscode({
      workspaceFolders: folders && folders.map((p) => ({ uri: { scheme: "file", fsPath: p } })),
      config,
    });
    loadExtension(vscode).activate(fakeContext({ globalState: { settings: {}, sessions: {} } }));
    const wv = fakeWebviewView();
    registered.views.sessionlensView.resolveWebviewView(wv.view);
    assert.equal(await wv.send("open:transcript", source ? { source } : {}), null); // the dialog was cancelled
    assert.equal(calls.openDialog.length, 1);
    return calls.openDialog[0].defaultUri.fsPath;
  } finally {
    for (const k of Object.keys(env))
      if (env[k] === undefined) delete process.env[k];
      else process.env[k] = env[k];
  }
}
const home = () => fs.mkdtempSync(path.join(os.tmpdir(), "sl-dialog-"));
const mk = (...p) => {
  fs.mkdirSync(path.join(...p), { recursive: true });
  return path.join(...p);
};

test("Cursor Agent: ~/.cursor/projects, even when this workspace has an agent-transcripts folder", async () => {
  const h = home();
  const projects = mk(h, ".cursor", "projects");
  mk(projects, "Users-me-shop", "agent-transcripts");
  mk(projects, "Users-me-other", "agent-transcripts");
  assert.equal(await dialogFolder(h, "cursor", ["/Users/me/shop"]), projects);
  assert.equal(await dialogFolder(h, "cursor", ["/Users/me/web", "/Users/me/shop"]), projects);
  assert.equal(await dialogFolder(h, "cursor", undefined), projects); // no workspace open
});

test("Cursor Agent: no Cursor at all → the home folder", async () => {
  const h = home();
  assert.equal(await dialogFolder(h, "cursor", ["/Users/me/shop"]), h);
  mk(h, ".cursor"); // Cursor, but no agent session yet
  assert.equal(await dialogFolder(h, "cursor", ["/Users/me/shop"]), h);
});

test("Claude Code, Codex and somewhere else open where they did before", async () => {
  const h = home();
  assert.equal(await dialogFolder(h, "claude"), h);
  assert.equal(await dialogFolder(h, "codex"), h);
  const claude = mk(h, ".claude", "projects");
  const codex = mk(h, ".codex", "sessions");
  mk(h, ".cursor", "projects");
  assert.equal(await dialogFolder(h, "claude"), claude);
  assert.equal(await dialogFolder(h, "codex"), codex);
  assert.equal(await dialogFolder(h, undefined), h);
});

/* 0.1.147: Claude Code keeps sessions in the config CLAUDE_CONFIG_DIR names, and the owner runs one project's chats with
   ~/.claude-work, which the editor's process does not have: the dialog opens the projects folder of the config with this
   workspace's newest session, then CLAUDE_CONFIG_DIR's, then ~/.claude's */
const session = (dir, when) => {
  fs.mkdirSync(dir, { recursive: true });
  const f = path.join(dir, "s.jsonl");
  fs.writeFileSync(f, "{}\n");
  fs.utimesSync(f, when, when);
};
test("Claude Code: the config with this workspace's newest session, ~/.claude-<name> too", async () => {
  const h = home();
  const main = mk(h, ".claude", "projects");
  const work = mk(h, ".claude-work", "projects");
  mk(h, ".claude-empty"); // no projects folder: not one
  session(path.join(work, "-Users-me-shop"), 2_000_000);
  session(path.join(main, "-Users-me-shop"), 1_000_000);
  session(path.join(main, "-Users-me-web"), 3_000_000);
  assert.equal(await dialogFolder(h, "claude", ["/Users/me/shop"]), work);
  assert.equal(await dialogFolder(h, "claude", ["/Users/me/web"]), main);
  assert.equal(await dialogFolder(h, "claude", ["/Users/me/shop", "/Users/me/web"]), main, "the newest of all the workspace's folders");
  // no session of this workspace, or no workspace: ~/.claude's
  assert.equal(await dialogFolder(h, "claude", ["/Users/me/none"]), main);
  assert.equal(await dialogFolder(h, "claude"), main);
});

test("Claude Code: CLAUDE_CONFIG_DIR before ~/.claude, with ~ in it too; only a config with a projects folder", async () => {
  const h = home();
  const main = mk(h, ".claude", "projects");
  const alt = mk(h, "cfg", "alt", "projects");
  assert.equal(await dialogFolder(h, "claude", ["/Users/me/shop"], path.join(h, "cfg", "alt")), alt);
  assert.equal(await dialogFolder(h, "claude", ["/Users/me/shop"], "~/cfg/alt"), alt);
  assert.equal(await dialogFolder(h, "claude", ["/Users/me/shop"], path.join(h, "nowhere")), main);
  assert.equal(await dialogFolder(h, "claude", ["/Users/me/shop"], "  "), main);
  // the workspace's newest session decides over the variable
  session(path.join(main, "-Users-me-shop"), 1_000_000);
  assert.equal(await dialogFolder(h, "claude", ["/Users/me/shop"], path.join(h, "cfg", "alt")), main);
  // no ~/.claude: another config there is
  const h2 = home();
  const work = mk(h2, ".claude-work", "projects");
  assert.equal(await dialogFolder(h2, "claude", ["/Users/me/shop"]), work);
});

/* 0.1.149: an editor profile gives Claude Code CLAUDE_CONFIG_DIR in claudeCode.environmentVariables, not the editor's
   process: the user's value counts as the variable would, a workspace's does not */
test("Claude Code: CLAUDE_CONFIG_DIR from Claude Code's settings of the user, not of the workspace", async () => {
  const h = home();
  const main = mk(h, ".claude", "projects");
  const alt = mk(h, "cfg", "alt", "projects");
  const vars = [{ name: "CLAUDE_CONFIG_DIR", value: path.join(h, "cfg", "alt") }];
  assert.equal(await dialogFolder(h, "claude", ["/Users/me/shop"], undefined, { global: { "claudeCode.environmentVariables": vars } }), alt);
  assert.equal(await dialogFolder(h, "claude", ["/Users/me/shop"], undefined, { workspace: { "claudeCode.environmentVariables": vars } }), main);
});
