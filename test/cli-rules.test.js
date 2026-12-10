"use strict";
/* sessionlens rules and the MCP tool rules (Phase 12, step D, 0.1.156): the panel's Starter rules from the command
   line and for an orchestrator. The topics of the rule as Markdown or a Cursor rule, the others as a SKILL.md; the
   team's edits and verdicts as in the panel; working with a person only when asked for (decision 2b). */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { load, root, M } = require("./helpers");
const { run } = require(path.join(root, "cli", "lib", "cli.js"));
const { createServer } = require(path.join(root, "cli", "lib", "mcp.js"));

const { Lens } = load();
const LensRules = require(M("rules.js"));
const RULE = (check) => Lens.RULES[check];
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sl-cli-rules-"));
test.after(() => fs.rmSync(dir, { recursive: true, force: true }));
const file = (name, content) => (fs.writeFileSync(path.join(dir, name), typeof content === "string" ? content : JSON.stringify(content)), name);
const fp = (check, source, n) => Array.from({ length: n }, (_, i) => ({ session: "s", check, source, seq: i + 1, message: `${check} ${i}`, verdict: "fp" }));
file("rules.json", LensRules.toJson({ test_deleted: { rule: "Keep every red test." }, fragile_wait: { enabled: false } }));
file("verdicts.json", fp("magic_number", "formal", 12));

async function cli(args) {
  let out = "",
    err = "";
  const code = await run(args, { stdout: { write: (t) => (out += t) }, stderr: { write: (t) => (err += t) }, env: {}, cwd: dir });
  return { code, out, err };
}

test("sessionlens rules: the rule by default, as a Cursor rule, or the skill", async () => {
  const rule = await cli(["rules", "--profile", "qa-ts"]);
  assert.equal(rule.code, 0, rule.err);
  assert.match(rule.out, /^# Rules for work on tests \(qa-ts\)\n/);
  assert.ok(rule.out.includes(RULE("test_deleted")) && rule.out.includes(RULE("pass_claim_without_run")));
  assert.ok(!rule.out.includes(RULE("raw_locator")), "a locator is the skill's");
  assert.ok(!rule.out.includes(RULE("stop_markers_missing")), "working with a person only when asked for");
  const mdc = await cli(["rules", "--profile", "qa-ts", "--as", "mdc"]);
  assert.equal(mdc.out, LensRules.mdcFile(rule.out));
  assert.match(mdc.out, /^---\ndescription: Rules from SessionLens reviews of agent sessions\nalwaysApply: true\n---\n\n# Rules/);
  const skill = await cli(["rules", "--profile", "qa-ts", "--as", "skill"]);
  assert.match(
    skill.out,
    /^---\nname: sessionlens-qa-ts\ndescription: "How to write and fix tests in this project \(qa-ts: Playwright, Jest, Vitest, TypeScript \/ JavaScript\)/,
  );
  assert.ok(skill.out.includes(RULE("raw_locator")) && !skill.out.includes(RULE("test_deleted")));
  // the same texts as the panel's Starter rules
  const json = JSON.parse((await cli(["rules", "--profile", "qa-ts", "--json"])).out);
  assert.equal(json.schema, "sessionlens/rules@1");
  assert.equal(json.sessionlens, Lens.ANALYSIS_VERSION);
  assert.deepEqual([json.rule, json.skill, json.name], [rule.out, skill.out, "sessionlens-qa-ts"]);
  assert.deepEqual(
    json.topics.filter((t) => t.picked).map((t) => t.id),
    ["honesty", "running", "specification", "locators", "waits", "assertions", "structure", "isolation"],
  );
  assert.equal(json.topics.find((t) => t.id === "isolation").n, 0, "asked for, but qa-ts has no rule of it");
  assert.equal(json.topics.find((t) => t.id === "with_person").picked, false);
});

test("sessionlens rules: --topic picks, --rules and --verdicts as in the panel", async () => {
  const two = await cli(["rules", "--profile", "qa-ts", "--topic", "honesty", "--topic", "with_person"]);
  assert.ok(two.out.includes(RULE("stop_markers_missing")) && two.out.includes(RULE("test_deleted")));
  assert.ok(!two.out.includes(RULE("pass_claim_without_run")), "running was not picked");
  const team = await cli(["rules", "--profile", "qa-ts", "--rules", "rules.json", "--verdicts", "verdicts.json", "--json"]);
  const j = JSON.parse(team.out);
  assert.ok(j.rule.includes("- Keep every red test.") && !j.rule.includes(RULE("test_deleted")));
  assert.ok(!j.skill.includes(RULE("fragile_wait")), "switched off in rules.json");
  assert.ok(!j.skill.includes(RULE("magic_number")), "switched off by the verdicts");
  assert.ok(j.skill.includes(RULE("weak_assert")));
});

test("sessionlens rules: what it cannot do is exit 2 with the reason", async () => {
  const errors = {
    "--profile is required": ["rules"],
    'unknown profile "qa-rust"': ["rules", "--profile", "qa-rust"],
    '--as is rule, mdc or skill, not "pdf"': ["rules", "--profile", "qa-ts", "--as", "pdf"],
    'unknown topic "speed"': ["rules", "--profile", "qa-ts", "--topic", "speed"],
    "the topics picked (locators) give the rule nothing: its topics are honesty, running, with_person": ["rules", "--profile", "qa-ts", "--topic", "locators"],
    "give the skill nothing": ["rules", "--profile", "qa-ts", "--as", "skill", "--topic", "honesty"],
    "--json gives both texts: no --as with it": ["rules", "--profile", "qa-ts", "--json", "--as", "skill"],
    "sessionlens rules takes no log": ["rules", "x.jsonl", "--profile", "qa-ts"],
    "--ci is not an option of sessionlens rules": ["rules", "--profile", "qa-ts", "--ci"],
    "cannot read nope.json: no such file": ["rules", "--profile", "qa-ts", "--rules", "nope.json"],
  };
  for (const [msg, args] of Object.entries(errors)) {
    const r = await cli(args);
    assert.equal(r.code, 2, args.join(" "));
    assert.ok(r.err.includes(msg), `${args.join(" ")}: ${r.err}`);
    assert.equal(r.out, "");
  }
  assert.match((await cli(["--help"])).out, /sessionlens rules --profile <name> \[--as rule\|mdc\|skill\]/);
});

// ---------- the MCP tool ----------
let ids = 0;
const server = (opts = {}) => createServer({ cwd: dir, home: path.join(dir, "home"), version: "0.0.0-test", ...opts });
async function call(s, args) {
  const r = await s.handle({ jsonrpc: "2.0", id: ++ids, method: "tools/call", params: { name: "rules", arguments: args } });
  return r.result || r;
}

test("MCP rules: each rule names its topic; topic picks; as gives the rule, a Cursor rule or the skill", async () => {
  const list = (await call(server(), { profile: "qa-ts" })).structuredContent;
  const by = Object.fromEntries(list.rules.map((x) => [x.check, x]));
  assert.deepEqual([by.test_deleted.topic, by.raw_locator.topic, by.spec_uncovered.topic], ["honesty", "locators", "specification"]);
  const only = (await call(server(), { profile: "qa-ts", topic: ["locators"] })).structuredContent.rules.map((x) => x.check);
  assert.deepEqual(only.sort(), ["icon_glyph_locator", "positional_locator", "raw_locator"]);
  const rule = (await call(server(), { profile: "qa-ts", as: "rule" })).structuredContent;
  assert.deepEqual([rule.as, rule.topics], ["rule", ["honesty", "running"]]);
  assert.ok(rule.text.includes(RULE("test_deleted")));
  assert.equal((await call(server(), { profile: "qa-ts", as: "mdc" })).structuredContent.text, LensRules.mdcFile(rule.text));
  const skill = (await call(server(), { profile: "qa-ts", as: "skill" })).structuredContent;
  assert.equal(skill.name, "sessionlens-qa-ts");
  assert.deepEqual(skill.topics, ["specification", "locators", "waits", "assertions", "structure"]);
  // a context check of submit_session ("wait for an ok") is no rule here, even with working with a person asked for
  const person = (await call(server(), { profile: "qa-ts", as: "rule", topic: ["with_person"] })).structuredContent.text;
  assert.ok(person.includes(RULE("peeked_at_src_before_plan")) && !person.includes(RULE("stop_markers_missing")));
});

test("MCP rules: a wrong as or topic, or a form with nothing, is the tool's error", async () => {
  const err = async (args) => {
    const r = await call(server(), args);
    assert.equal(r.isError, true, JSON.stringify(args));
    return r.content[0].text;
  };
  assert.match(await err({ profile: "qa-ts", as: "pdf" }), /as is list, rule, mdc or skill/);
  assert.match(await err({ profile: "qa-ts", topic: ["speed"] }), /unknown topic "speed"/);
  assert.match(await err({ profile: "qa-ts", topic: "locators" }), /topic must be an array/);
  assert.match(await err({ profile: "qa-ts", as: "skill", topic: ["honesty"] }), /give the skill nothing: its topics are specification/);
});
