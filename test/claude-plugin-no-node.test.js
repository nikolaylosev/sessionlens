"use strict";
/* The Claude Code plugin's hook with no `node` on the PATH (0.8.11). On 17 Dec, in the owner's chat, every run of the
   hook failed with "node: command not found" (exit 127) and nobody saw it: an editor started from the Dock has not the
   PATH of a terminal. Each event now has a second command, hooks/without-node.sh, which does nothing when there is a node,
   runs the hook with a Node found where installers put it when there is not, and with none at all gives the agent the
   rule at the start of a session and tells the person. On Windows with no Git Bash the commands run in PowerShell: the
   hook goes on as before there, and the second command says nothing. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");
const { root } = require("./helpers");

const PLUGIN = path.join(root, "claude-plugin");
const hooks = JSON.parse(fs.readFileSync(path.join(PLUGIN, "hooks", "hooks.json"), "utf8")).hooks;
const RULE = fs.readFileSync(path.join(PLUGIN, "rules", "sessionlens.md"), "utf8").trim();
const START = JSON.stringify({ hook_event_name: "SessionStart", session_id: "s1", source: "startup" });
const STOP = JSON.stringify({ hook_event_name: "Stop", session_id: "s1", transcript_path: "" });
const posix = { skip: process.platform === "win32" };

/* a copy of the plugin in a folder of its own, and the places installers put a Node under `sys` there: the script's
   absolute paths (/opt, /usr, /home, /c) lead into it, so this computer's own Node is not found */
function setup() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sl-nonode-"));
  const plugin = path.join(dir, "plugin");
  fs.cpSync(PLUGIN, plugin, { recursive: true });
  const script = path.join(plugin, "hooks", "without-node.sh");
  const sys = path.join(dir, "sys");
  fs.writeFileSync(script, fs.readFileSync(script, "utf8").replace(/(?<=[\s"]|^)\/(opt|usr|home|c)\//gm, `${sys}/$1/`));
  const home = path.join(dir, "home");
  const bin = path.join(dir, "bin"); // the PATH: sh and cat, no node
  fs.mkdirSync(home);
  fs.mkdirSync(bin);
  for (const t of ["sh", "cat"]) fs.symlinkSync(spawnSync("/bin/sh", ["-c", `command -v ${t}`], { encoding: "utf8" }).stdout.trim(), path.join(bin, t));
  // a Node of its own: the one running the tests, or a script that says it is too old
  const put = (rel, old) => {
    const f = path.join(dir, rel);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    // Node 16: what it is asked with -e sees that version; anything else it would run, it does not
    if (old)
      fs.writeFileSync(
        f,
        `#!/bin/sh\n[ "$1" = -e ] && exec "${process.execPath}" -e "const process = { versions: { node: '16.20.2' }, exit: (c) => globalThis.process.exit(c) }; $2"\necho OLD\n`,
        { mode: 0o755 },
      );
    else fs.symlinkSync(process.execPath, f);
    return f;
  };
  const env = { PATH: bin, HOME: home, SESSIONLENS_HOOK_LOG: path.join(dir, "log"), CLAUDE_PLUGIN_ROOT: plugin };
  const run = (command, input) =>
    spawnSync("/bin/sh", ["-c", command.replace(/\$\{CLAUDE_PLUGIN_ROOT\}/g, plugin)], { input, env, encoding: "utf8", timeout: 20000 });
  return { dir, plugin, bin, env, put, run };
}
const [MAIN, NO_NODE] = hooks.SessionStart[0].hooks.map((h) => h.command);
const stopNoNode = hooks.Stop[0].hooks[1].command;

test("with a node on the PATH the second command does nothing; the hook gives the rule as before", posix, () => {
  const t = setup();
  t.env.PATH = `${path.dirname(process.execPath)}:${t.bin}`;
  const second = t.run(NO_NODE, START);
  assert.equal(second.status, 0);
  assert.equal(second.stdout, "");
  const first = t.run(MAIN, START);
  assert.equal(first.status, 0);
  assert.equal(JSON.parse(first.stdout).hookSpecificOutput.additionalContext, RULE);
});

test("no node on the PATH: the hook by node fails quietly, the second runs it with a Node found where installers put it", posix, () => {
  const t = setup();
  const first = t.run(MAIN, START);
  assert.equal(first.status, 0, "not 127");
  assert.equal(first.stdout, "");
  for (const where of ["home/.nvm/versions/node/v22.11.0/bin/node", "home/.volta/bin/node", "sys/opt/homebrew/bin/node", "sys/usr/local/bin/node"]) {
    const u = setup();
    u.put(where);
    const r = u.run(NO_NODE, START);
    assert.equal(r.status, 0, where);
    assert.deepEqual(JSON.parse(r.stdout), { hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: RULE } }, where);
    // a stop: the hook reads the event from stdin (here a stop with no transcript, so nothing to say)
    const s = u.run(stopNoNode, STOP);
    assert.equal(s.status, 0, where);
    assert.deepEqual(JSON.parse(s.stdout), {}, where);
  }
  // one too old (or broken) is passed over for the next
  const u = setup();
  u.put("home/.volta/bin/node", true);
  u.put("sys/usr/bin/node");
  assert.deepEqual(JSON.parse(u.run(NO_NODE, START).stdout), { hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: RULE } });
  // a Node 18 or later is taken, though one is not found to be old (the check itself, not only the list)
  const v = setup();
  v.put("home/.volta/bin/node", true);
  assert.match(v.run(NO_NODE, START).stdout, /"systemMessage"/);
});

test("no Node at all: the start gives the rule and tells the person; a stop says nothing; no failure", posix, () => {
  const t = setup();
  t.put("home/.volta/bin/node", true);
  const r = t.run(NO_NODE, START);
  assert.equal(r.status, 0);
  const out = JSON.parse(r.stdout);
  assert.match(out.systemMessage, /^SessionLens: Node\.js was not found, so the agent's work in this session will not be reviewed\./);
  assert.deepEqual(out.hookSpecificOutput, { hookEventName: "SessionStart", additionalContext: RULE });
  for (const ev of ["Stop", "SubagentStop"]) {
    const s = t.run(hooks[ev][0].hooks[1].command, STOP);
    assert.equal(s.status, 0, ev);
    assert.equal(s.stdout, "", ev);
  }
});

/* As Claude Code runs it on Windows with no Git Bash: PowerShell (pwsh, else Windows PowerShell), ${CLAUDE_PLUGIN_ROOT} as
   ${env:CLAUDE_PLUGIN_ROOT}, and no sh on the PATH. The hook by node does there what the command of 0.8.10 did, whatever
   that is (how PowerShell hands the event to node is Claude Code's), and the second command is no failure and no output. */
test(
  "Windows with no Git Bash: in PowerShell the hook does what it did, the second command says nothing",
  { skip: process.platform !== "win32", timeout: 200000 },
  (t) => {
    const sysRoot = process.env.SystemRoot || "C:\\Windows";
    const where = (exe) => spawnSync("where.exe", [exe], { encoding: "utf8" }).stdout.split(/\r?\n/)[0].trim();
    const shells = ["pwsh.exe", "powershell.exe"].map(where).filter(Boolean);
    assert.ok(shells.length, "a PowerShell");
    for (const shell of shells) {
      // the runner's own environment (PATHEXT, …), with a PATH that has node and no sh
      const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => k.toUpperCase() !== "PATH"));
      Object.assign(env, {
        PATH: [path.join(sysRoot, "System32"), path.dirname(shell), path.dirname(process.execPath)].join(";"),
        CLAUDE_PLUGIN_ROOT: PLUGIN,
        SESSIONLENS_HOOK_LOG: path.join(os.tmpdir(), "sl-nonode-log"),
      });
      assert.notEqual(spawnSync("where.exe", ["sh"], { env }).status, 0, "no sh on this PATH");
      const ps = (command, input) => {
        const r = spawnSync(shell, ["-NoProfile", "-NonInteractive", "-Command", command.replace(/\$\{CLAUDE_PLUGIN_ROOT\}/g, "${env:CLAUDE_PLUGIN_ROOT}")], {
          input,
          env,
          encoding: "utf8",
          timeout: 20000,
        });
        return { status: r.status, stdout: r.stdout, stderr: String(r.stderr || "").slice(0, 400) };
      };
      // as a spawned PowerShell 5.1 with the event on stdin may wait for its end: the same for the command of 0.8.10, so the
      // new ones are compared with what that one and an empty command do in this shell, not with an exit code of their own
      const before = ps('node "${CLAUDE_PLUGIN_ROOT}/hooks/sessionlens-hook.js"', START);
      const now = ps(MAIN, START);
      t.diagnostic(`${shell}: the command of 0.8.10 exits ${before.status}, prints ${before.stdout.length} characters; ${before.stderr}`);
      assert.equal(now.stdout, before.stdout, shell);
      assert.ok(now.status === 0 || now.status === before.status, `${shell}: ${now.status}, before ${before.status}`);
      const empty = ps("exit 0", START);
      const second = ps(NO_NODE, START);
      assert.ok(second.status === 0 || second.status === empty.status, `${shell}: ${second.status}, an empty command ${empty.status}`);
      assert.equal(second.stdout.trim(), "", shell);
      if (before.status === 0) assert.equal(JSON.parse(now.stdout).hookSpecificOutput.additionalContext, RULE, shell);
    }
  },
);
