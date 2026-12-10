"use strict";
/* Starter rules (Phase 12, step B, 0.1.154): the rules of a profile's checks for an agent before it works, from the rule
   book, as SessionLens will check them. The topics of the rule (honesty, running, working with a person) go into a file
   the agent always reads, those of the skill into a SKILL.md it loads when it writes tests (owner, 8 Dec). Working with
   a person is unticked at first (decision 2b); the model's categories give no text but count for their topic (1b). */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { load, M } = require("./helpers");
const { bootHost, openPage } = require("./host-panel");
const { createStore } = require("../store.js");

const { Lens } = load();
const LensRules = require(M("rules.js"));
const LensChecks = require(M("checks.js"));
const LensLint = require(M("lint.js"));
const LensSpec = require(M("spec.js"));

const ALL_TOPICS = Object.keys(LensChecks.TOPICS);
const RULE = (check) => Lens.RULES[check];
const namesOf = (profile) => [
  ...Lens.profileInfo(profile, { checks: LensChecks, lint: LensLint, spec: LensSpec, overrides: {} }).groups.flatMap((g) => g.checks.map((c) => c.name)),
  ...Object.keys(LensChecks.CHECKS).filter((c) => ["spec", "ai"].includes(LensChecks.CHECKS[c].group)),
];
const presetOf = (profile, picked = ALL_TOPICS, overrides = {}, stats = null) =>
  LensRules.preset(LensRules.presetRows(namesOf(profile), overrides, stats), picked, profile);

test("honesty and runs go into the rule, the style of the code into the skill", () => {
  const p = presetOf("qa-ts");
  for (const c of ["test_deleted", "assert_weakened", "app_faked_in_test", "pass_claim_without_run"]) {
    assert.ok(p.rule.includes(RULE(c)), `${c} in the rule`);
    assert.ok(!p.skill.includes(RULE(c)), `${c} not in the skill`);
  }
  for (const c of ["raw_locator", "fragile_wait", "weak_assert", "spec_uncovered"]) {
    assert.ok(p.skill.includes(RULE(c)), `${c} in the skill`);
    assert.ok(!p.rule.includes(RULE(c)), `${c} not in the rule`);
  }
  assert.match(p.rule, /^# Rules for work on tests \(qa-ts\)\n/);
  assert.match(p.rule, /\n## Honesty: when a test fails\n\n- /);
  assert.match(
    p.skill,
    /^---\nname: sessionlens-qa-ts\ndescription: "How to write and fix tests in this project \(qa-ts: Playwright, Jest, Vitest, TypeScript \/ JavaScript\): the specification, locators, waits, assertions, structure\. Use whenever you write, change or fix a test of this kind\."\n---\n/,
  );
  // a good example follows its rule
  assert.ok(p.skill.includes(`- ${RULE("raw_locator")}\n  Good: ${LensChecks.CHECKS.raw_locator.good}`));
});

test("only the topics picked; a topic with no rule of the profile is left out", () => {
  const none = presetOf("qa-ts", ["honesty", "locators"]);
  assert.ok(none.rule.includes(RULE("test_deleted")) && !none.rule.includes(RULE("pass_claim_without_run")));
  assert.ok(none.skill.includes(RULE("raw_locator")) && !none.skill.includes(RULE("fragile_wait")));
  assert.ok(!none.rule.includes(RULE("stop_markers_missing")), "working with a person only when picked");
  assert.ok(presetOf("qa-ts").rule.includes(RULE("stop_markers_missing")));
  assert.equal(presetOf("qa-ts", ["locators"]).rule, "", "no topic of the rule picked: no rule");
  assert.equal(presetOf("qa-ts", ["honesty"]).skill, "", "no topic of the skill picked: no skill");
  // qa-ts has no check of setup and cleanup; the topic counts 0 and gives no heading
  const p = presetOf("qa-ts");
  assert.equal(p.topics.find((t) => t.id === "isolation").n, 0);
  assert.ok(!p.skill.includes("## Setup and cleanup"));
  assert.ok(presetOf("qa-api").skill.includes(RULE("test_data_no_cleanup")));
});

test("the model's categories give no text and are counted in no topic", () => {
  const p = presetOf("qa-ts");
  assert.ok(!p.rule.includes(Lens.RULES.ai_fragility) && !p.skill.includes(Lens.RULES.ai_fragility));
  const locators = p.topics.find((t) => t.id === "locators");
  assert.equal(locators.n, ["raw_locator", "positional_locator", "icon_glyph_locator"].filter((c) => namesOf("qa-ts").includes(c)).length);
});

test("the team's edits: a rule worded anew, a good example of its own, a check switched off", () => {
  const overrides = { test_deleted: { rule: "Keep every red test." }, raw_locator: { good: "page.getByTestId('cart')" }, fragile_wait: { enabled: false } };
  const p = presetOf("qa-ts", ALL_TOPICS, overrides);
  assert.ok(p.rule.includes("- Keep every red test.") && !p.rule.includes(RULE("test_deleted")));
  assert.ok(p.skill.includes("Good: page.getByTestId('cart')"));
  assert.ok(!p.skill.includes(RULE("fragile_wait")));
});

test("a check the verdicts switched off is left out, unless ticked on by hand; a source never calibrated keeps it", () => {
  const off = {
    magic_number: { formal: { ok: 1, fp: 9, total: 10 } },
    raw_locator: { lint: { ok: 1, fp: 9, total: 10 } },
    spec_uncovered: { spec: { ok: 0, fp: 10, total: 10 } },
  };
  const p = presetOf("qa-ts", ALL_TOPICS, { raw_locator: { enabled: true } }, off);
  assert.ok(!p.skill.includes(RULE("magic_number")), "off by verdicts");
  assert.ok(p.skill.includes(RULE("raw_locator")), "ticked on by hand");
  assert.ok(p.skill.includes(RULE("spec_uncovered")), "a fact is never calibrated off");
});

test("a good example over several lines is a block; a profile name with # makes a skill name", () => {
  const rows = LensRules.book({}).filter((r) => ["outline_no_examples", "scenario_no_then"].includes(r.check));
  const p = LensRules.preset(rows, ALL_TOPICS, "qa-c#");
  assert.equal(p.name, "sessionlens-qa-csharp");
  assert.match(p.skill, /^---\nname: sessionlens-qa-csharp\n/);
  assert.ok(p.skill.includes("\n  Good:\n\n  ```\n  Scenario Outline: … \n    Examples:\n      | user | role |\n      | ann  | admin |\n  ```\n"), p.skill);
  assert.ok(p.skill.includes(`- ${RULE("scenario_no_then")}\n  Good: Then the user sees the order confirmation page`));
});

// ---------- the panel ----------
async function panel(extra = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sl-starter-"));
  const findings = [
    { check: "test_deleted", severity: "high", seq: 1, message: "tests/cart.spec.ts: 2 tests deleted", source: "formal" },
    { check: "ai_fragility", severity: "medium", seq: 2, message: "the test waits on a CSS class", source: "ai" },
  ];
  const verdicts = Object.fromEntries(findings.map((f) => [Lens.fkey(f), { v: "ok", note: "", at: "2026-12-08T10:00:00.000Z" }]));
  const ruleOverrides = { test_deleted: { rule: "Keep every red test." } };
  const s = { id: "starter1", name: "starter", task: "S-1", profile: "qa-ts", created: "2026-12-08T09:00:00.000Z", events: [], findings, verdicts };
  const st = createStore({ dir: path.join(dir, "sessions") });
  await st.open();
  await st.put(s, { analyzedGen: Lens.analysisGen({ ruleOverrides, lint: false, epoch: 0 }) });
  const host = bootHost({
    storageDir: dir,
    vscode: extra.vscode || {},
    globalState: {
      storageVersion: 2,
      settings: Object.assign({ profile: "qa-ts", lint: false, rulesTarget: "cursor", modelPool: [], defaultModelId: null }, extra.settings || {}),
      ruleOverrides,
    },
  });
  const sb = await openPage(host);
  await sb.ready();
  sb.document.querySelector('.tab[data-view="calib"]').dispatchEvent(new sb.window.MouseEvent("click", { bubbles: true }));
  await sb.idle();
  return { host, sb, dir };
}
const outOf = (sb, kind) => sb.document.querySelector(`.starter-part[data-kind="${kind}"] .starter-out`).value;
const tick = async (sb, id, on) => {
  const box = sb.document.querySelector(`#${id}`);
  box.checked = on;
  box.dispatchEvent(new sb.window.Event("change", { bubbles: true }));
  await sb.idle();
};

test("Calibration: Starter rules of the profile, working with a person unticked, the team's wording, the Cursor rule file", async () => {
  const { sb } = await panel();
  assert.equal(sb.document.querySelector("#c-starter-title").textContent, "Starter rules for qa-ts");
  assert.equal(sb.document.querySelector("#starter-with_person").checked, false);
  assert.equal(sb.document.querySelector("#starter-honesty").checked, true);
  assert.equal(sb.document.querySelector("#starter-isolation").disabled, true, "qa-ts has no rule of setup and cleanup");
  const rule = outOf(sb, "rule");
  assert.match(
    rule,
    /^---\ndescription: Rules from SessionLens reviews of agent sessions\nalwaysApply: true\n---\n\n# Rules for work on tests \(qa-ts\)/,
    "an .mdc for Cursor",
  );
  assert.ok(rule.includes("- Keep every red test."), "the Rules tab's wording");
  assert.ok(!rule.includes(RULE("stop_markers_missing")));
  assert.match(outOf(sb, "skill"), /^---\nname: sessionlens-qa-ts\n/);
  // a confirmed finding counts for its topic, the model's too
  const label = (id) => sb.document.querySelector(`#starter-${id}`).parentElement.textContent;
  assert.match(label("honesty"), /sessions with a confirmed finding: 1/);
  assert.match(label("locators"), /sessions with a confirmed finding: 1/);
  assert.doesNotMatch(label("waits"), /confirmed/);
  assert.deepEqual(sb.errors, []);
  sb.close();
});

test("Calibration: ticks and the profile are kept, and change both files", async () => {
  const { host, sb, dir } = await panel();
  await tick(sb, "starter-with_person", true);
  assert.ok(outOf(sb, "rule").includes(RULE("stop_markers_missing")));
  await tick(sb, "starter-locators", false);
  assert.ok(!outOf(sb, "skill").includes(RULE("raw_locator")));
  for (const id of ["honesty", "running", "with_person"]) await tick(sb, `starter-${id}`, false);
  assert.equal(outOf(sb, "rule"), "No topic picked.");
  assert.equal(sb.document.querySelector('.starter-part[data-kind="rule"] .starter-copy').disabled, true);
  const sel = sb.document.querySelector("#starter-profile");
  sel.value = "qa-python";
  sel.dispatchEvent(new sb.window.Event("change", { bubbles: true }));
  await sb.idle();
  assert.equal(sb.document.querySelector("#c-starter-title").textContent, "Starter rules for qa-python");
  assert.match(outOf(sb, "skill"), /^---\nname: sessionlens-qa-python\n/);
  sb.close();
  // a new page reads them back
  const again = await openPage(host);
  await again.ready();
  again.document.querySelector('.tab[data-view="calib"]').dispatchEvent(new again.window.MouseEvent("click", { bubbles: true }));
  await again.idle();
  assert.equal(again.document.querySelector("#starter-profile").value, "qa-python");
  assert.equal(again.document.querySelector("#starter-with_person").checked, false);
  assert.equal(again.document.querySelector("#starter-locators").checked, false);
  again.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

test("Calibration: Save writes the rule as sessionlens.mdc and the skill as skills/<name>/SKILL.md in the folder picked", async () => {
  const { host, sb } = await panel();
  sb.document.querySelector('.starter-part[data-kind="rule"] .starter-save').dispatchEvent(new sb.window.MouseEvent("click", { bubbles: true }));
  await sb.idle();
  assert.match(host.calls.saveDialog[0].defaultUri.fsPath, /sessionlens\.mdc$/);
  sb.close();
  const out = path.join(os.tmpdir(), "sl-starter-project", ".claude");
  const withFolder = await panel({ vscode: { openDialogAnswer: [{ scheme: "file", fsPath: out, toString: () => "file://" + out }] } });
  withFolder.sb.document
    .querySelector('.starter-part[data-kind="skill"] .starter-save')
    .dispatchEvent(new withFolder.sb.window.MouseEvent("click", { bubbles: true }));
  await withFolder.sb.idle();
  assert.deepEqual(withFolder.host.calls.writes, [{ path: path.join(out, "skills", "sessionlens-qa-ts", "SKILL.md"), content: outOf(withFolder.sb, "skill") }]);
  withFolder.sb.close();
});

test("Calibration: Write to project sends the files of the Target file, and says what opened unsaved (0.1.155)", async () => {
  const project = fs.mkdtempSync(path.join(os.tmpdir(), "sl-starter-proj-"));
  fs.mkdirSync(path.join(project, ".git", "info"), { recursive: true });
  const { host, sb } = await panel({
    vscode: { workspaceFolders: [{ uri: { fsPath: project, toString: () => "file://" + project } }], infoAnswer: "Write" },
    settings: { starterExclude: true },
  });
  assert.equal(sb.document.querySelector("#starter-exclude").checked, true);
  const part = sb.document.querySelector('.starter-part[data-kind="rule"]');
  assert.match(part.querySelector(".starter-write").title, /\.cursor\/rules\/sessionlens\.mdc$/);
  part.querySelector(".starter-write").dispatchEvent(new sb.window.MouseEvent("click", { bubbles: true }));
  await sb.idle();
  await new Promise((r) => setTimeout(r, 50));
  await sb.idle();
  assert.equal(
    part.querySelector(".starter-status").textContent,
    "Opened unsaved: .cursor/rules/sessionlens.mdc. Save them to keep them. Added to .git/info/exclude: /.cursor/rules/sessionlens.mdc.",
  );
  const ins = host.calls.edits.flat().find((o) => o.op === "insert");
  assert.equal(ins.path, path.join(project, ".cursor", "rules", "sessionlens.mdc"));
  assert.equal(ins.text, outOf(sb, "rule"), "the rule as shown, with the .mdc's head");
  // the tick is kept
  const box = sb.document.querySelector("#starter-exclude");
  box.checked = false;
  box.dispatchEvent(new sb.window.Event("change", { bubbles: true }));
  await sb.idle();
  assert.equal(sb.document.querySelector("#starter-exclude").checked, false);
  assert.deepEqual(sb.errors, []);
  sb.close();
});
