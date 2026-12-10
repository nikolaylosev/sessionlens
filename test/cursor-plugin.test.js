"use strict";
/* The Cursor plugin (0.1.160, the owner's decisions P1a–P9a of 10 Dec): cursor-plugin/ is what scripts/build-plugin.js
   builds from the Starter rules generator, a valid plugin by the spec of github.com/cursor/plugins (a manifest with a
   kebab-case name; rules as .mdc with frontmatter; skills/<name>/SKILL.md with name and description), one rule for
   every stack and a skill per profile, and none of it in the .vsix. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { load, root } = require("./helpers");
const Plugin = require(path.join(root, "scripts", "build-plugin.js"));
const Preset = require(path.join(root, "cli", "lib", "preset.js"));
const PKG = require(path.join(root, "package.json"));
const CursorHooks = require(path.join(root, "cursor-hooks.js"));

const { Lens, I18N } = load();
const built = Plugin.files();
const text = (rel) => String(built[rel]);
const RULE = (check) => Lens.RULES[check];

test("the committed plugin is what the build makes, file for file", () => {
  for (const [rel, content] of Object.entries(built)) {
    const full = path.join(root, rel);
    assert.ok(fs.existsSync(full), `${rel}: run npm run build`);
    assert.equal(Buffer.compare(fs.readFileSync(full), Buffer.isBuffer(content) ? content : Buffer.from(content)), 0, rel);
  }
});

test("the manifest and the marketplace entry", () => {
  const m = JSON.parse(text("cursor-plugin/.cursor-plugin/plugin.json"));
  assert.match(m.name, /^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/, "kebab-case, as the spec asks");
  assert.equal(m.version, PKG.version, "the extension's version");
  assert.equal(m.license, "MIT");
  assert.deepEqual([m.rules, m.skills, m.hooks], ["./rules/", "./skills/", "./hooks/hooks.json"]);
  assert.ok(!("mcpServers" in m) && !("agents" in m), "no MCP server, no agents");
  assert.ok(built["cursor-plugin/" + m.logo], "the logo is in the folder");
  const mk = JSON.parse(text(".cursor-plugin/marketplace.json"));
  assert.deepEqual(
    mk.plugins.map((p) => [p.name, p.source]),
    [[m.name, "cursor-plugin"]],
  );
});

test("one rule for every stack: honesty and running of all profiles, each check once; no skill topics, no person", () => {
  const rule = text("cursor-plugin/rules/sessionlens.mdc");
  assert.match(rule, /^---\ndescription: [^\n]+\nalwaysApply: true\n---\n\n# Rules for work on tests\n/);
  for (const check of ["test_deleted", "assert_weakened", "pass_claim_without_run", "app_faked_in_test", "api_mocked"].filter((c) => RULE(c)))
    assert.equal(rule.split(RULE(check)).length, 2, `${check}: once`);
  for (const check of ["raw_locator", "fragile_wait", "stop_markers_missing", "assumption_instead_of_question"])
    assert.ok(!RULE(check) || !rule.includes(RULE(check)), `${check}: not in the rule`);
});

test("a skill per profile, as Starter rules makes it, its description naming the stack", () => {
  const skills = Object.keys(built).filter((f) => /^cursor-plugin\/skills\/[^/]+\/SKILL\.md$/.test(f));
  const want = Lens.PROFILES.map((p) => ({ p, ...Preset.presetOf(p) })).filter((x) => x.skill);
  assert.equal(skills.length, want.length);
  assert.ok(want.length >= 10);
  for (const { p, name, skill } of want) {
    const f = `cursor-plugin/skills/${name}/SKILL.md`;
    assert.equal(text(f), skill, p);
    assert.match(skill, new RegExp(`^---\\nname: ${name}\\ndescription: "[^\\n]*\\(${p.replace(/[#]/g, "\\$&")}: `), p);
    assert.ok(skill.split("\n---\n")[0].includes(I18N.t("profile_desc_" + p)), `${p}: the stack in the description`);
  }
  assert.ok(built["cursor-plugin/skills/sessionlens-qa-csharp/SKILL.md"], "a name with # in it");
});

/* A frontmatter line as a YAML parser reads it: a plain value may not hold ": " or " #", nor start with one of YAML's
   indicators; a double-quoted one is a JSON string. Cursor drops a skill whose frontmatter it cannot parse: the hook
   study's probe (10.12) saw the plugin's skills missing while a probe's skill with a plain description was there. */
const yamlLine = (l) => {
  const m = /^([a-zA-Z][a-zA-Z-]*): (.*)$/.exec(l);
  if (!m) return false;
  const v = m[2];
  if (v.startsWith('"')) {
    try {
      return typeof JSON.parse(v) === "string";
    } catch {
      return false;
    }
  }
  return !/: | #/.test(v) && !/^[-?:,[\]{}#&*!|>'"%@`]/.test(v);
};

test("every frontmatter of the plugin is YAML a strict parser reads", () => {
  const files = Object.keys(built).filter((f) => /\.(md|mdc)$/.test(f) && /^---\n/.test(text(f)));
  assert.ok(files.length >= 11, "the rule and the skills");
  for (const f of files) {
    const head = /^---\n([\s\S]*?)\n---\n/.exec(text(f));
    assert.ok(head, f);
    for (const l of head[1].split("\n")) assert.ok(yamlLine(l), `${f}: ${l}`);
  }
  assert.equal(yamlLine("description: How to (qa-ts: Playwright): tests"), false, "the line before 0.1.161");
});

test("the README lists every skill; the plugin stays out of the .vsix", () => {
  const readme = text("cursor-plugin/README.md");
  for (const f of Object.keys(built).filter((x) => x.endsWith("/SKILL.md"))) assert.ok(readme.includes("`" + f.split("/")[2] + "`"), f);
  assert.match(readme, /Version \d+\.\d+\.\d+/);
  const ignore = fs.readFileSync(path.join(root, ".vscodeignore"), "utf8").split("\n");
  assert.ok(ignore.includes("cursor-plugin/**") && ignore.includes(".cursor-plugin/**"));
});

/* 0.1.162 (H1a, H3a, H4a): the plugin's hooks are the extension's five events, each running the extension's own hook
   (media/cursor-hook.js, a copy in the plugin) by node with --plugin; the stop once per reply, with time to review. */
test("the hooks: the extension's five events, its own hook with --plugin, the stop with loop_limit 1", () => {
  const h = JSON.parse(text("cursor-plugin/hooks/hooks.json"));
  assert.equal(h.version, 1);
  assert.deepEqual(Object.keys(h.hooks), CursorHooks.HOOK_EVENTS);
  for (const [ev, list] of Object.entries(h.hooks)) {
    assert.equal(list.length, 1, ev);
    assert.equal(list[0].command, 'node "${CURSOR_PLUGIN_ROOT}/hooks/sessionlens-hook.js" --plugin', ev);
    assert.ok(list[0].timeout > 0, ev);
  }
  assert.equal(h.hooks.stop[0].loop_limit, 1, "one message per reply");
  assert.ok(h.hooks.stop[0].timeout > 25, "longer than the script's own limit for a review");
  assert.equal(text("cursor-plugin/hooks/sessionlens-hook.js"), fs.readFileSync(path.join(root, "media", "cursor-hook.js"), "utf8"), "the extension's hook");
  assert.match(text("cursor-plugin/README.md"), /SESSIONLENS_HOOK=off[\s\S]*-p/, "how to turn it off, and that the CLI with -p runs no hook");
});

test("the hook speaks of the topics of the plugin's rule, which the agent has in every chat", () => {
  const Hook = require(path.join(root, "media", "cursor-hook.js"));
  assert.deepEqual(
    Hook.TOPICS,
    Preset.DEFAULT_TOPICS.filter((t) => Preset.topicsOf("rule").includes(t)),
  );
});
