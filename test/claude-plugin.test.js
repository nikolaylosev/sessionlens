"use strict";
/* The Claude Code plugin (0.8.3, the owner's decisions C1a–C5a of 11 Dec): claude-plugin/ is what
   scripts/build-plugin.js builds, a plugin as Claude Code loads it (.claude-plugin/plugin.json, skills/<name>/SKILL.md,
   hooks/hooks.json; step 0 loaded it with --plugin-dir in `claude -p`), with .claude-plugin/marketplace.json at the
   root of the repository. The same rule and skills as the Cursor plugin; the rule goes to the agent by the hook at
   SessionStart (a Claude Code plugin has no rules), the review at Stop; none of it in the .vsix. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { root } = require("./helpers");
const Plugin = require(path.join(root, "scripts", "build-plugin.js"));
const PKG = require(path.join(root, "package.json"));

const built = Plugin.files();
const text = (rel) => String(built[rel]);

test("the manifest and the marketplace entry at the repository's root", () => {
  const m = JSON.parse(text("claude-plugin/.claude-plugin/plugin.json"));
  assert.equal(m.name, "sessionlens");
  assert.equal(m.version, PKG.version, "the extension's version");
  assert.equal(m.license, "MIT");
  assert.ok(!("mcpServers" in m) && !("agents" in m) && !("commands" in m), "no MCP server, no agents, no commands");
  const mk = JSON.parse(text(".claude-plugin/marketplace.json"));
  assert.equal(mk.name, "sessionlens");
  assert.deepEqual(
    mk.plugins.map((p) => [p.name, p.source, p.version]),
    [[m.name, "./claude-plugin", PKG.version]],
  );
});

test("the rule is the Cursor plugin's, as Markdown; the skills are the Cursor plugin's", () => {
  const rule = text("claude-plugin/rules/sessionlens.md");
  assert.match(rule, /^# Rules for work on tests\n/);
  assert.equal(text("cursor-plugin/rules/sessionlens.mdc").replace(/^---\n[\s\S]*?\n---\n\n/, ""), rule);
  const skills = (dir) =>
    Object.keys(built)
      .filter((f) => f.startsWith(dir + "/skills/"))
      .map((f) => f.slice(dir.length));
  assert.ok(skills("claude-plugin").length >= 10);
  assert.deepEqual(skills("claude-plugin"), skills("cursor-plugin"));
  for (const f of skills("claude-plugin")) assert.equal(text("claude-plugin" + f), text("cursor-plugin" + f), f);
});

test("the hooks: SessionStart, SubagentStart, Stop and SubagentStop, each the plugin's own hook by node and by sh with no node; the stops with time to review", () => {
  const h = JSON.parse(text("claude-plugin/hooks/hooks.json"));
  assert.deepEqual(Object.keys(h.hooks), ["SessionStart", "SubagentStart", "Stop", "SubagentStop"]);
  for (const [ev, list] of Object.entries(h.hooks)) {
    assert.equal(list.length, 1, ev);
    assert.deepEqual(
      list[0].hooks.map((x) => [x.type, x.command]),
      [
        ["command", 'node "${CLAUDE_PLUGIN_ROOT}/hooks/sessionlens-hook.js"; exit 0'],
        ["command", `sh "\${CLAUDE_PLUGIN_ROOT}/hooks/without-node.sh" ${ev}; exit 0`],
      ],
      ev,
    );
  }
  for (const ev of ["Stop", "SubagentStop"]) for (const x of h.hooks[ev][0].hooks) assert.ok(x.timeout > 25, "longer than the script's own limit for a review");
  assert.deepEqual(
    h.hooks.SubagentStart[0].hooks.map((x) => x.timeout),
    h.hooks.SessionStart[0].hooks.map((x) => x.timeout),
    "a start reads one file",
  );
  assert.equal(text("claude-plugin/hooks/sessionlens-hook.js"), fs.readFileSync(path.join(root, "media", "claude-hook.js"), "utf8"));
});

test("the README lists every skill and how to install; the plugin stays out of the .vsix", () => {
  const readme = text("claude-plugin/README.md");
  for (const f of Object.keys(built).filter((x) => x.startsWith("claude-plugin/") && x.endsWith("/SKILL.md")))
    assert.ok(readme.includes("`" + f.split("/")[2] + "`"), f);
  assert.match(readme, /\/plugin marketplace add nikolaylosev\/sessionlens\n\/plugin install sessionlens@sessionlens/);
  assert.match(readme, /SESSIONLENS_HOOK=off/);
  const ignore = fs.readFileSync(path.join(root, ".vscodeignore"), "utf8").split("\n");
  for (const x of ["claude-plugin/**", ".claude-plugin/**", "media/claude-hook.js"]) assert.ok(ignore.includes(x), x);
});
