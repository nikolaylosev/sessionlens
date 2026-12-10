"use strict";
/* The Cursor plugin of SessionLens (0.1.160, the owner's decisions P1a–P9a of 10 Dec): the rules SessionLens checks
   agent sessions against, for Cursor's agent in every project, as a plugin (github.com/cursor/plugins: a folder with
   .cursor-plugin/plugin.json, rules/*.mdc, skills/<name>/SKILL.md). Built from the same generator as Starter rules and
   `sessionlens rules` (media/rules.js preset, cli/lib/preset.js presetOf), with no team's edits or verdicts:
   - rules/sessionlens.mdc: one rule for every stack, the topics of the rule (honesty, running) of all profiles, each
     check once; working with a person is left out, as in Starter rules (decision 2b);
   - skills/sessionlens-<profile>/SKILL.md: a skill per profile, its description naming the stack, so the agent loads
     the one of the project it works in (P2a).
   Only texts: no hook and no MCP server (P1a, P5a, P6a). The folder lives in this repository and keeps the extension's
   version (P7a); .vscodeignore leaves it out of the .vsix.

   node scripts/build-plugin.js           writes cursor-plugin/ and .cursor-plugin/marketplace.json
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

I18N.set("en");
const DIR = "cursor-plugin";
const NAME = "sessionlens";

// the rule of every stack: the rows of the rule's topics of each profile, a check once (the first profile's row)
function commonRule() {
  const rows = new Map();
  for (const p of Lens.PROFILES) for (const r of LensRules.presetRows(Preset.profileNames(p))) if (!rows.has(r.check)) rows.set(r.check, r);
  const picked = Preset.DEFAULT_TOPICS.filter((t) => Preset.topicsOf("rule").includes(t));
  const { rule } = LensRules.preset([...rows.values()], picked, "any");
  return LensRules.mdcFile(rule.replace(/^# .*\n/, `# ${I18N.t("preset_rule_title_any")}\n`));
}

function skills() {
  const out = [];
  for (const p of Lens.PROFILES) {
    const { skill, name } = Preset.presetOf(p);
    if (skill) out.push({ profile: p, name, skill });
  }
  return out;
}

function readme(list) {
  return `# SessionLens rules for Cursor

The rules [SessionLens](https://github.com/nikolaylosev/sessionlens) checks an AI agent's test work against, for
Cursor's agent before it works. SessionLens reviews a finished agent session: tests deleted or weakened, failures
hidden, tests never run, the specification not covered. This plugin gives the agent the same rules up front.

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

No hooks, no MCP server, nothing that runs on your computer: only these texts.

## Install it on your computer

Copy this folder to \`~/.cursor/plugins/local/sessionlens\`, or link it there, and reload Cursor:

\`\`\`
git clone https://github.com/nikolaylosev/sessionlens.git
mkdir -p ~/.cursor/plugins/local
ln -s "$PWD/sessionlens/cursor-plugin" ~/.cursor/plugins/local/sessionlens
\`\`\`

The rule and the skills then apply in every project you open in Cursor, in the editor and in the Cursor CLI. To
remove them, delete that folder or link.

## The plugin or a file in the project

Use one or the other. The SessionLens extension's **Write to project** and \`sessionlens rules\` write the same rules
into a project (\`.cursor/rules/sessionlens.mdc\`, \`.cursor/skills/\`), with your team's own wording and without
the checks your verdicts switched off. With both, the agent reads the rule twice. The plugin has the default wording.

## License

MIT, as SessionLens.
`;
}

function files() {
  const list = skills();
  const manifest = {
    name: NAME,
    displayName: "SessionLens rules",
    version: PKG.version,
    description:
      "The rules SessionLens checks AI agents' test work against: keep red tests honest, run before you claim a pass, and each stack's locators, waits and assertions.",
    author: { name: "SessionLens contributors" },
    homepage: "https://github.com/nikolaylosev/sessionlens",
    repository: "https://github.com/nikolaylosev/sessionlens",
    license: PKG.license,
    logo: "assets/logo.png",
    keywords: ["testing", "test-automation", "playwright", "pytest", "qa", "agent-rules"],
    category: "developer-tools",
    tags: ["testing", "qa", "rules", "skills"],
    rules: "./rules/",
    skills: "./skills/",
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
  };
  for (const s of list) out[`${DIR}/skills/${s.name}/SKILL.md`] = s.skill;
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
  const extra = onDisk(DIR).filter((f) => !(f in want));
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
  console.log(check ? `${DIR}/ is up to date` : `${DIR}/: ${Object.keys(want).length} files`);
}

if (require.main === module) main();
module.exports = { files, DIR, NAME };
