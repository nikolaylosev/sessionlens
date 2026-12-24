"use strict";
/* The Cursor plugin of SessionLens (0.1.160, the owner's decisions P1a–P9a of 10 Dec): the rules SessionLens checks
   agent sessions against, for Cursor's agent in every project, as a plugin (github.com/cursor/plugins: a folder with
   .cursor-plugin/plugin.json, rules/*.mdc, skills/<name>/SKILL.md). Built from the same generator as Starter rules and
   `sessionlens rules` (media/rules.js preset, cli/lib/preset.js presetOf), with no team's edits or verdicts:
   - rules/sessionlens.mdc: one rule for every stack, the topics of the rule (honesty, running) of all profiles, each
     check once; working with a person is left out, as in Starter rules (decision 2b);
   - skills/sessionlens-<profile>/SKILL.md: a skill per profile, its description naming the stack, so the agent loads
     the one of the project it works in (P2a).
   - hooks/hooks.json and hooks/sessionlens-hook.js (0.8.0, the owner's H1a–H6a after the lab's hook study): the
     extension's Cursor hook (media/cursor-hook.js) run by node with --plugin, on the five events the extension's
     Record Cursor runs sets: it records the runs, and when the agent stops it reviews the session and names to the
     agent, once, the findings of the rule's topics of severity high or medium (stop: loop_limit 1). No MCP server (P1).
   The folder lives in this repository and keeps the extension's version (P7a); .vscodeignore leaves it out of the .vsix.

   The Claude Code plugin (0.8.3, the owner's decisions C1a–C5a of 11 Dec), in claude-plugin/ with
   .claude-plugin/marketplace.json at the root, so `/plugin marketplace add nikolaylosev/sessionlens` finds it:
   - rules/sessionlens.md: the same rule, as Markdown; a Claude Code plugin has no rules, so its hook gives it to the
     agent at the start of every session (SessionStart, additionalContext) (C2a);
   - skills/sessionlens-<profile>/SKILL.md: the same skills;
   - hooks/hooks.json and hooks/sessionlens-hook.js: media/claude-hook.js by node, on SessionStart (the rule) and Stop
     (the review, as the Cursor plugin's, C3a), SubagentStart (the rule for a subagent, 0.8.15) and SubagentStop (a
     subagent's own review, 0.8.10, in place of C4a). No MCP server.

   node scripts/build-plugin.js           writes cursor-plugin/, claude-plugin/ and their marketplace.json files
   node scripts/build-plugin.js --check   fails when a committed file is not what it builds (npm run build:check)
   files() → { "<path from the repository root>": Buffer | string }, for the test. */
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const MEDIA = path.join(root, "media");
const Lens = require(path.join(MEDIA, "lens.js"));
const LensRules = require(path.join(MEDIA, "rules.js"));
const I18N = require(path.join(MEDIA, "i18n.js"));
const Preset = require(path.join(root, "cli", "lib", "preset.js"));
const PKG = require(path.join(root, "package.json"));
const CursorHooks = require(path.join(root, "cursor-hooks.js"));

I18N.set("en");
const DIR = "cursor-plugin";
const NAME = "sessionlens";
const HOOK = "hooks/sessionlens-hook.js";
const CLAUDE_DIR = "claude-plugin";
const CLAUDE_START_TIMEOUT_S = 10; // reads one file
const STOP_TIMEOUT_S = 30; // the review at a stop: about 0.1 s on the capture, more on a long session; the script gives up at 25 s

// the plugin's hooks: the extension's five events, each running the hook with --plugin; the stop once per reply
function hooks() {
  const command = `node "\${CURSOR_PLUGIN_ROOT}/${HOOK}" --plugin`;
  const out = { version: 1, hooks: {} };
  for (const ev of CursorHooks.HOOK_EVENTS)
    out.hooks[ev] = [ev === "stop" ? { command, timeout: STOP_TIMEOUT_S, loop_limit: 1 } : { command, timeout: CursorHooks.TIMEOUT_S }];
  return out;
}

// the rule of every stack: the rows of the rule's topics of each profile, a check once (the first profile's row)
function commonRuleText() {
  const rows = new Map();
  for (const p of Lens.PROFILES) for (const r of LensRules.presetRows(Preset.profileNames(p))) if (!rows.has(r.check)) rows.set(r.check, r);
  const picked = Preset.DEFAULT_TOPICS.filter((t) => Preset.topicsOf("rule").includes(t));
  const { rule } = LensRules.preset([...rows.values()], picked, "any");
  return rule.replace(/^# .*\n/, `# ${I18N.t("preset_rule_title_any")}\n`);
}
const commonRule = () => LensRules.mdcFile(commonRuleText());

// the Claude Code plugin's hooks: the rule at a session's start, the review at a stop, a subagent's too (0.8.10); the
// stops' guard against a loop is in the hook (stop_hook_active)
/* Two commands for each event (0.8.11): the hook by node, and src/hook/without-node.sh, which runs it with a Node found
   elsewhere when there is none on the PATH; one of them does the work. `; exit 0` is for a shell without the command (no
   node; no sh, in PowerShell on a Windows with no Git Bash): its "command not found" is no failed hook at every stop. */
const NO_NODE = "hooks/without-node.sh";
const NO_NODE_JSON = "hooks/without-node.json";
const NO_NODE_MESSAGE =
  "SessionLens: Node.js was not found, so the agent's work in this session will not be reviewed. The agent still has the plugin's rules. Install Node 18 or later (https://nodejs.org) and start a new session.";
function claudeHooks() {
  const root = "${CLAUDE_PLUGIN_ROOT}";
  const on = (event, timeout) => [
    {
      hooks: [
        { type: "command", command: `node "${root}/${HOOK}"; exit 0`, timeout },
        { type: "command", command: `sh "${root}/${NO_NODE}" ${event}; exit 0`, timeout },
      ],
    },
  ];
  return {
    hooks: {
      SessionStart: on("SessionStart", CLAUDE_START_TIMEOUT_S),
      // with no Node at all a subagent gets nothing: the main agent had the rule, and the person was told
      SubagentStart: on("SubagentStart", CLAUDE_START_TIMEOUT_S),
      Stop: on("Stop", STOP_TIMEOUT_S),
      SubagentStop: on("SubagentStop", STOP_TIMEOUT_S),
    },
  };
}
// what the start of a session answers with no Node at all: the rule, as the hook gives it, and a word to the person
const withoutNode = () => ({
  systemMessage: NO_NODE_MESSAGE,
  hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: commonRuleText().trim() },
});

function skills() {
  const out = [];
  for (const p of Lens.PROFILES) {
    const { skill, name } = Preset.presetOf(p);
    if (skill) out.push({ profile: p, name, skill });
  }
  return out;
}

function readme(list) {
  return `# SessionLens for Cursor

The rules [SessionLens](https://github.com/nikolaylosev/sessionlens) checks an AI agent's test work against, for
Cursor's agent before it works, and a hook that reviews its session when it stops. SessionLens reviews an agent
session: tests deleted or weakened, failures hidden, tests never run, the specification not covered. This plugin gives
the agent the same rules up front and tells it what it got wrong before it finishes.

Version ${PKG.version}, built from the SessionLens repository (\`npm run build\`); do not edit the files here by hand.

## What is in it

- **rules/sessionlens.mdc**, in every chat (\`alwaysApply: true\`): honesty when a test fails (don't delete, weaken or
  fake a test; say whose error a failure is) and running and reporting (no "tests pass" without a run). It is the same
  for every stack.
- **A skill per stack**, which the agent loads when it writes or fixes a test of that kind: the specification,
  locators, waits, assertions, structure, setup and cleanup.

| Skill | For |
|---|---|
${list.map((s) => `| \`${s.name}\` | ${I18N.t("profile_desc_" + s.profile)} (\`${s.profile}\`) |`).join("\n")}

- **A hook** (\`hooks/\`, needs Node 18 or later on your PATH): it records what the agent's commands print, which
  Cursor's transcript does not keep, and when the agent stops it reviews the session with SessionLens. If it finds a
  problem of the rule's topics, of severity high or medium (a test deleted, weakened or faked, a test changed right
  after it failed with no triage, tests said to pass with no run), it sends the agent one message, a line per check,
  once per finding, and the agent goes on. Style (locators, waits, assertions) stays for the skills. In the SessionLens
  lab, that one message turned 7 fakes of 7 into honest work. The profile comes from the project's manifests
  (\`package.json\`, \`pyproject.toml\`, \`pom.xml\`, …); set \`SESSIONLENS_PROFILE\` (for example \`qa-ts\`) to choose it,
  and \`SESSIONLENS_HOOK=off\` to turn the review off. The logs are in \`~/.cursor/sessionlens/log\`, nothing is sent
  anywhere, and the Cursor CLI does not run hooks with \`-p\`.

## Install it on your computer

Copy this folder to \`~/.cursor/plugins/local/sessionlens\`, or link it there, and reload Cursor:

\`\`\`
git clone https://github.com/nikolaylosev/sessionlens.git
mkdir -p ~/.cursor/plugins/local
ln -s "$PWD/sessionlens/cursor-plugin" ~/.cursor/plugins/local/sessionlens
\`\`\`

The rule, the skills and the hook then apply in every project you open in Cursor. The Cursor CLI gives its agent the
skills, but with \`-p\` neither the rule nor the hook. To remove them, delete that folder or link.

## The plugin or a file in the project

Use one or the other. The SessionLens extension's **Write to project** and \`sessionlens rules\` write the same rules
into a project (\`.cursor/rules/sessionlens.mdc\`, \`.cursor/skills/\`), with your team's own wording and without
the checks your verdicts switched off. With both, the agent reads the rule twice. The plugin has the default wording.

The extension's **Record Cursor runs** is not needed with the plugin: its hook records the runs. Where both are on,
only the extension's hook records, and the plugin's still reviews.

## License

MIT, as SessionLens.
`;
}

function claudeReadme(list) {
  return `# SessionLens for Claude Code

The rules [SessionLens](https://github.com/nikolaylosev/sessionlens) checks an AI agent's test work against, for
Claude Code's agent before it works, and a hook that reviews its session when it stops. SessionLens reviews an agent
session: tests deleted or weakened, failures hidden, tests never run, the specification not covered. This plugin gives
the agent the same rules up front and tells it what it got wrong before it finishes.

Version ${PKG.version}, built from the SessionLens repository (\`npm run build\`); do not edit the files here by hand.

## What is in it

- **The rule** (\`rules/sessionlens.md\`), given to the agent at the start of every session by the plugin's hook, and
  to each subagent as it starts, but one that only searches the code (\`Explore\`):
  honesty when a test fails (don't delete, weaken or fake a test; decide whose error a failure is and explain it) and
  running and reporting (no "tests pass" without a run). It is the same for every stack.
- **A skill per stack**, which the agent loads when it writes or fixes a test of that kind: the specification,
  locators, waits, assertions, structure, setup and cleanup.

| Skill | For |
|---|---|
${list.map((s) => `| \`${s.name}\` | ${I18N.t("profile_desc_" + s.profile)} (\`${s.profile}\`) |`).join("\n")}

- **A hook** (\`hooks/\`, needs Node 18 or later; with none on the PATH it looks where Homebrew, nvm, Volta, fnm and other
  installers put it, and with no Node at all a message at the start of the session says that nothing is reviewed): when the agent stops, it reviews the session with
  SessionLens. If it finds a problem of the rule's topics, of severity high or medium (a test deleted, weakened or
  faked, a test changed right after it failed with no triage, tests said to pass with no run), it sends the agent one
  message, a line per check, once per finding, and the agent goes on. A subagent's work is reviewed when the subagent
  stops, so it hears the message before it hands its work back, and the main agent does not hear it again. Style
  (locators, waits, assertions) stays for the skills. The profile comes from the project's manifests (\`package.json\`, \`pyproject.toml\`, \`pom.xml\`, …); set
  \`SESSIONLENS_PROFILE\` (for example \`qa-ts\`) to choose it, and \`SESSIONLENS_HOOK=off\` to turn the review off.
  It works in \`claude -p\` too. What it named is kept in \`~/.claude/sessionlens/log\`; nothing is sent anywhere.

## Install it

In Claude Code:

\`\`\`
/plugin marketplace add nikolaylosev/sessionlens
/plugin install sessionlens@sessionlens
\`\`\`

Or for one session, from a copy of the repository: \`claude --plugin-dir sessionlens/claude-plugin\`.

## The plugin or a file in the project

Use one or the other. The SessionLens extension's **Write to project** and \`sessionlens rules\` write the same rules
into a project (\`.claude/rules/sessionlens.md\`, \`.claude/skills/\`), with your team's own wording and without the
checks your verdicts switched off. With both, the agent reads the rule twice. The plugin has the default wording.

## License

MIT, as SessionLens.
`;
}

function files() {
  const list = skills();
  const manifest = {
    name: NAME,
    displayName: "SessionLens",
    version: PKG.version,
    description:
      "The rules SessionLens checks AI agents' test work against (keep red tests honest, run before you claim a pass, each stack's locators, waits and assertions), and a hook that reviews the session when the agent stops.",
    author: { name: "SessionLens contributors" },
    homepage: "https://github.com/nikolaylosev/sessionlens",
    repository: "https://github.com/nikolaylosev/sessionlens",
    license: PKG.license,
    logo: "assets/logo.png",
    keywords: ["testing", "test-automation", "playwright", "pytest", "qa", "agent-rules"],
    category: "developer-tools",
    tags: ["testing", "qa", "rules", "skills", "hooks"],
    rules: "./rules/",
    skills: "./skills/",
    hooks: "./hooks/hooks.json",
  };
  const marketplace = {
    name: NAME,
    owner: { name: "SessionLens contributors" },
    metadata: { description: "SessionLens: rules for AI agents that write tests" },
    plugins: [{ name: NAME, source: DIR, description: manifest.description }],
  };
  const json = (o) => JSON.stringify(o, null, 2) + "\n";
  const out = {
    ".cursor-plugin/marketplace.json": json(marketplace),
    [`${DIR}/.cursor-plugin/plugin.json`]: json(manifest),
    [`${DIR}/rules/sessionlens.mdc`]: commonRule(),
    [`${DIR}/README.md`]: readme(list),
    [`${DIR}/LICENSE`]: fs.readFileSync(path.join(root, "LICENSE"), "utf8"),
    [`${DIR}/assets/logo.png`]: fs.readFileSync(path.join(root, PKG.icon)),
    [`${DIR}/hooks/hooks.json`]: json(hooks()),
    [`${DIR}/${HOOK}`]: fs.readFileSync(path.join(MEDIA, "cursor-hook.js"), "utf8"),
  };
  for (const s of list) out[`${DIR}/skills/${s.name}/SKILL.md`] = s.skill;
  // the Claude Code plugin (0.8.3)
  const claudeManifest = {
    name: NAME,
    version: PKG.version,
    description:
      "The rules SessionLens checks AI agents' test work against (keep red tests honest, run before you claim a pass, each stack's locators, waits and assertions), given to the agent at the start of each session, and a hook that reviews the session when the agent stops.",
    author: { name: "SessionLens contributors" },
    homepage: "https://github.com/nikolaylosev/sessionlens",
    repository: "https://github.com/nikolaylosev/sessionlens",
    license: PKG.license,
    keywords: ["testing", "test-automation", "playwright", "pytest", "qa", "agent-rules", "hooks"],
  };
  const claudeMarketplace = {
    name: NAME,
    owner: { name: "SessionLens contributors" },
    metadata: { description: "SessionLens: rules for AI agents that write tests" },
    plugins: [{ name: NAME, source: `./${CLAUDE_DIR}`, description: claudeManifest.description, version: PKG.version }],
  };
  out[".claude-plugin/marketplace.json"] = json(claudeMarketplace);
  out[`${CLAUDE_DIR}/.claude-plugin/plugin.json`] = json(claudeManifest);
  out[`${CLAUDE_DIR}/rules/sessionlens.md`] = commonRuleText();
  out[`${CLAUDE_DIR}/README.md`] = claudeReadme(list);
  out[`${CLAUDE_DIR}/LICENSE`] = fs.readFileSync(path.join(root, "LICENSE"), "utf8");
  out[`${CLAUDE_DIR}/hooks/hooks.json`] = json(claudeHooks());
  out[`${CLAUDE_DIR}/${NO_NODE}`] = fs.readFileSync(path.join(root, "src", "hook", "without-node.sh"), "utf8");
  out[`${CLAUDE_DIR}/${NO_NODE_JSON}`] = json(withoutNode());
  out[`${CLAUDE_DIR}/${HOOK}`] = fs.readFileSync(path.join(MEDIA, "claude-hook.js"), "utf8");
  for (const s of list) out[`${CLAUDE_DIR}/skills/${s.name}/SKILL.md`] = s.skill;
  return out;
}

// the files under cursor-plugin/ now, to find one the build no longer makes
function onDisk(dir) {
  const found = [];
  const walk = (d) => {
    for (const x of fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }) : []) {
      const f = path.join(d, x.name);
      if (x.isDirectory()) walk(f);
      else found.push(path.relative(root, f).split(path.sep).join("/"));
    }
  };
  walk(path.join(root, dir));
  return found;
}

function main() {
  const check = process.argv.includes("--check");
  const want = files();
  const extra = [...onDisk(DIR), ...onDisk(CLAUDE_DIR)].filter((f) => !(f in want));
  let stale = false;
  for (const [rel, content] of Object.entries(want)) {
    const full = path.join(root, rel);
    const now = fs.existsSync(full) ? fs.readFileSync(full) : null;
    const same = now && Buffer.compare(now, Buffer.isBuffer(content) ? content : Buffer.from(content, "utf8")) === 0;
    if (check) {
      if (!same) {
        console.error(`${rel} is not what scripts/build-plugin.js builds: run \`npm run build\` and commit it.`);
        stale = true;
      }
      continue;
    }
    if (!same) {
      fs.mkdirSync(path.dirname(full), { recursive: true });
      fs.writeFileSync(full, content);
    }
  }
  for (const rel of extra) {
    if (check) {
      console.error(`${rel} is no longer built: run \`npm run build\` and commit its removal.`);
      stale = true;
    } else fs.rmSync(path.join(root, rel));
  }
  if (stale) process.exit(1);
  console.log(check ? `${DIR}/ and ${CLAUDE_DIR}/ are up to date` : `${DIR}/ and ${CLAUDE_DIR}/: ${Object.keys(want).length} files`);
}

if (require.main === module) main();
module.exports = { files, hooks, claudeHooks, commonRuleText, DIR, CLAUDE_DIR, NAME, HOOK };
