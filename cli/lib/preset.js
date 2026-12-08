"use strict";
/* A preset of rules from the CLI and the MCP server (Phase 12, step D, 0.1.156): what Starter rules gives in the panel
   (media/rules.js presetRows and preset), for a profile, with the team's edits (--rules) and without the checks the
   team's verdicts switched off (--verdicts, or the editor's counts for the MCP server). The topics of the rule go into
   a file the agent always reads, those of the skill into a SKILL.md it loads when it writes tests (decided 08.12);
   working with a person is in only when asked for, as in the panel (decision 2b). */
const path = require("path");
const MEDIA = require("./media");
const Lens = require(path.join(MEDIA, "lens.js"));
const LensRules = require(path.join(MEDIA, "rules.js"));
const LensChecks = require(path.join(MEDIA, "checks.js"));
const LensLint = require(path.join(MEDIA, "lint.js"));
const LensSpec = require(path.join(MEDIA, "spec.js"));

const TOPICS = Object.keys(LensChecks.TOPICS);
const DEFAULT_TOPICS = TOPICS.filter((t) => t !== "with_person");

// the checks a profile can report, and the specification's, which follow a specification, not the profile
function profileNames(profile, overrides) {
  const own = Lens.profileInfo(profile, { checks: LensChecks, lint: LensLint, spec: LensSpec, overrides: overrides || {} }).groups.flatMap((g) =>
    g.checks.map((c) => c.name),
  );
  return [...own, ...Object.keys(LensChecks.CHECKS).filter((c) => LensChecks.CHECKS[c].group === "spec")];
}

/* → LensRules.preset's { rule, skill, name, topics } and picked. opts: { overrides, stats, topics (none: all but
   working with a person), leave (checks to leave out) } */
function presetOf(profile, opts = {}) {
  const leave = opts.leave || new Set();
  const names = profileNames(profile, opts.overrides).filter((c) => !leave.has(c));
  const picked = opts.topics && opts.topics.length ? opts.topics : DEFAULT_TOPICS;
  return { ...LensRules.preset(LensRules.presetRows(names, opts.overrides, opts.stats), picked, profile), picked };
}

// the topics of one form, for a message that says where a topic is
const topicsOf = (form) => TOPICS.filter((t) => LensChecks.TOPICS[t].form === form);

module.exports = { TOPICS, DEFAULT_TOPICS, profileNames, presetOf, topicsOf, topicOf: (check) => (LensChecks.CHECKS[check] || {}).topic || null };
