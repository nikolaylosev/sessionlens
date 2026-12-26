"use strict";
/* sessionlens analyze (phase 11, step 4): one agent session log → the review, in the terminal, as Markdown for a CI
   job's summary or as the Report .json. The same analysis as the panel (media/analyze.js) with the lint engine of the
   profile's language (cli/lib/engines.js). Without --verdicts, calibration stays at its defaults and a check on trial
   is low; with it, the panel's own thresholds on the team's verdicts. No network: nothing leaves the machine, unless
   --review asks a language model (cli/lib/model.js), whose findings do not count in the verdict.

   run(argv, io) → the exit code. io: { stdout, stderr, env, isTTY, cwd }, so tests run it without a process.
   0: the report is written (whatever its colour, unless --fail-on); 1: --fail-on matched the session's colour;
   2: the CLI could not do its work (a file, the profile, a log it cannot read, an engine that did not load). */
const fs = require("fs");
const os = require("os");
const path = require("path");
const { parseArgs } = require("node:util");
const { loadEngine } = require("./engines");
const report = require("./report");
const { readVerdicts, levels } = require("./verdicts");
const { latestSession, sessionFiles } = require("./find-session");

const MEDIA = require("./media");
const Lens = require(path.join(MEDIA, "lens.js"));
const LensRules = require(path.join(MEDIA, "rules.js"));
const LensReport = require(path.join(MEDIA, "report.js"));
const { reviewText, readSpec, withStackEngines, ciContext, profileHintLine } = require("./session");
const Preset = require("./preset");

const FAIL_ON = { none: [], red: ["red"], yellow: ["red", "yellow"] };

const USAGE = `Usage: sessionlens analyze <log> --profile <name> [options]
       sessionlens analyze --latest --profile <name> [options]
       sessionlens analyze <folder> --profile <name> [options]   every session in it, with a summary

Reviews an AI agent's session log (Claude Code, Codex, Cursor) for how the agent worked on the tests.

Options:
  --latest           the newest session of Claude Code, Codex or Cursor that worked in this folder, instead of <log>
  --profile <name>   the project's profile (required): ${Lens.PROFILES.join(", ")}
  --spec <file>      the specification the tests should cover, or the folder of an OpenSpec change
  --rules <file>     a rules.json exported from the Rules tab of the editor extension
  --verdicts <path>  a verdicts.json exported from the Calibration tab, or a folder of them, to calibrate the checks;
                     can be given several times
  --ci               stop_markers_missing (and no_spec, without --spec) are context, not counted in the verdict
  --fail-on <level>  none (default), red or yellow: exit with 1 when the session is that colour or worse
  --review           also ask a language model to review the session. This sends the specification, the test code and
                     a shortened transcript to the provider, with secrets masked. It does not change the verdict.
  --provider <name>  with --review: anthropic (ANTHROPIC_API_KEY), google (GEMINI_API_KEY), openai (OPENAI_API_KEY),
                     xai (XAI_API_KEY), deepseek (DEEPSEEK_API_KEY), qwen (DASHSCOPE_API_KEY) or local (no key)
  --model <name>     with --review: the model; without it, the provider's default in this version
  --base-url <url>   with --review and qwen or local: the server's address
  --json             the Report .json
  --md               Markdown, for a CI job's summary
  --json-file <file> also write the Report .json to this file, whatever is printed
  --no-color         no colours in the text (NO_COLOR does the same)
  -h, --help         this text
  --version          the version

Exit codes: 0 the report is written; 1 --fail-on matched; 2 the CLI could not do its work.

       sessionlens rules --profile <name> [--as rule|mdc|skill] [--topic <topic>]... [--rules <file>] [--verdicts <path>]

The rules of the profile's checks, to give an agent before it works, worded as this command checks them (the panel's
Starter rules). --as rule (default): the topics an agent should always have in its context, as Markdown for
.claude/rules/, CLAUDE.md or AGENTS.md; mdc: the same as a Cursor rule (.cursor/rules/sessionlens.mdc); skill: the
other topics as a SKILL.md the agent loads when it writes tests. --topic picks topics (can be given several times):
${Preset.TOPICS.join(", ")}; without it, all but with_person. --rules and --verdicts as above: a check switched off there is left
out. --json: both texts and the topics, as JSON.

       sessionlens mcp [--profile <name>] [--rules <file>] [--verdicts <path>]

An MCP server on stdin and stdout (experimental), for an agent that hands it the finished sessions of the agents it
gave tasks to. Tools: submit_session (the review, each finding with an action: block, ask or note), get_report and
rules. --profile is the default for a call that names none; --rules and --verdicts as above. Without --verdicts, the
counts the editor extension writes to ~/.sessionlens/verdicts/ calibrate, read again at each call. With toPanel, a
session also goes to ~/.sessionlens/inbox/, for the extension's panel; get_report gives back what the person made of
it. Nothing goes to the network.
`;

const OPTIONS = {
  profile: { type: "string" },
  spec: { type: "string" },
  rules: { type: "string" },
  latest: { type: "boolean" },
  verdicts: { type: "string", multiple: true },
  ci: { type: "boolean" },
  "fail-on": { type: "string" },
  json: { type: "boolean" },
  "json-file": { type: "string" },
  md: { type: "boolean" },
  review: { type: "boolean" },
  provider: { type: "string" },
  model: { type: "string" },
  "base-url": { type: "string" },
  "no-color": { type: "boolean" },
  as: { type: "string" },
  topic: { type: "string", multiple: true },
  help: { type: "boolean", short: "h" },
  version: { type: "boolean" },
};

async function run(argv, io) {
  const fail = (msg) => {
    io.stderr.write(`sessionlens: ${msg}\n`);
    return 2;
  };
  let args;
  try {
    args = parseArgs({ args: argv, options: OPTIONS, allowPositionals: true });
  } catch (e) {
    return fail(`${e.message}\nRun sessionlens --help for the options.`);
  }
  const o = args.values;
  if (o.help) {
    io.stdout.write(USAGE);
    return 0;
  }
  if (o.version) {
    io.stdout.write(Lens.ANALYSIS_VERSION + "\n");
    return 0;
  }
  const [command, given, ...rest] = args.positionals;
  if (command === "mcp") return mcp(o, given, rest, io, fail);
  if (command === "rules") return rules(o, given, rest, io, fail);
  if (command !== "analyze" || (!given && !o.latest) || rest.length)
    return fail(`expected: sessionlens analyze <log | folder | --latest> --profile <name>\nRun sessionlens --help for the options.`);
  if (given && o.latest) return fail("a log or --latest: one of them");
  if (!o.profile) return fail(`--profile is required: ${Lens.PROFILES.join(", ")}`);
  if (!Lens.PROFILES.includes(o.profile)) return fail(`unknown profile "${o.profile}": ${Lens.PROFILES.join(", ")}`);
  const failOn = o["fail-on"] || "none";
  if (!FAIL_ON[failOn]) return fail(`--fail-on is none, red or yellow, not "${failOn}"`);
  if (o.json && o.md) return fail("--json and --md: one output at a time");
  const model = o.review || o.provider || o.model || o["base-url"] ? require("./model") : null;
  const wrong = model && model.optionError(o);
  if (wrong) return fail(wrong);

  const cwd = io.cwd || process.cwd();
  let file = given;
  if (o.latest) {
    const found = latestSession(cwd, io.home || os.homedir(), io.env || process.env);
    if (!found) return fail(`no session of Claude Code, Codex or Cursor found for ${cwd}; give the log's path`);
    file = found.file;
    io.stderr.write(`sessionlens: the latest session here, ${found.agent}: ${file}\n`);
  }
  const isFolder = (() => {
    try {
      return fs.statSync(path.resolve(cwd, file)).isDirectory();
    } catch {
      return false;
    }
  })();
  if (isFolder && o.spec) return fail("--spec is for one session: a folder's sessions have tasks of their own");
  if (isFolder && o.review) return fail("--review is for one session: on a folder, each session would be a paid request to the model");

  const read = (p) => fs.readFileSync(path.resolve(cwd, p), "utf8");
  const files = {};
  for (const [key, p] of [
    ["spec", o.spec],
    ["rules", o.rules],
  ])
    if (p)
      try {
        files[key] = key === "spec" ? readSpec(p, cwd) : read(p);
      } catch (e) {
        return fail(`cannot read ${p}: ${e.reason || (e.code === "ENOENT" ? "no such file" : e.message)}`);
      }

  let overrides = {};
  if (files.rules)
    try {
      const r = LensRules.fromJson(files.rules);
      overrides = r.overrides;
      for (const x of r.ignored) io.stderr.write(`sessionlens: ${o.rules}: rule ${x.index + 1} (${x.check || "no check"}) is ignored: ${x.reason}\n`);
    } catch (e) {
      return fail(`${o.rules} is not a rules.json: ${e.message}`);
    }

  let calib = null;
  if (o.verdicts)
    try {
      calib = readVerdicts(o.verdicts, cwd);
    } catch (e) {
      return fail(e.message);
    }

  const cfg = Lens.profile(o.profile);
  const engine = await loadEngine(Lens.lintLanguage(cfg));
  if (engine.state === "failed") return fail(`the ${Lens.lintLanguage(cfg)} lint engine did not load: ${engine.error}`);

  const base = {
    version: Lens.ANALYSIS_VERSION,
    context: o.ci ? ciContext(!!o.spec) : null,
    specFile: o.spec,
    calibration: calib ? { verdicts: calib.verdicts, files: calib.files, ...levels(calib.stats, Lens, overrides) } : null,
    color: !!io.isTTY && !o["no-color"] && !(io.env && io.env.NO_COLOR),
  };

  /* One log → { s, opts } with its session analyzed, or { reason } when it cannot be reviewed. */
  const review = async (log) => {
    let raw;
    try {
      raw = read(log);
    } catch (e) {
      return { reason: `cannot read ${log}: ${e.code === "ENOENT" ? "no such file" : e.message}` };
    }
    const r = reviewText(raw, {
      file: path.resolve(cwd, log),
      cwd,
      label: log,
      cfg,
      spec: files.spec,
      overrides,
      calibStats: calib ? calib.stats : undefined,
      warn: (msg) => io.stderr.write(`sessionlens: ${msg}\n`),
    });
    if (r.reason) return r;
    await withStackEngines(r, { overrides, calibStats: calib ? calib.stats : undefined }); // a second stack's engine (0.8.12)
    const { s, subagents, noToolCalls } = r;
    // the profile given does not fit the session: said, the review goes on with it (0.1.159)
    const hint = profileHintLine(r.text, s.events, cfg.profile, cwd);
    if (hint) io.stderr.write(`sessionlens: ${log}: ${hint}\n`);
    return { s, opts: { ...base, file: log, subagents, noToolCalls } };
  };

  // before anything is printed: a file that cannot be written is exit 2, with nothing on stdout
  const writeJson = (content) => {
    if (!o["json-file"]) return null;
    try {
      const target = path.resolve(cwd, o["json-file"]);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, content);
      return null;
    } catch (e) {
      return `cannot write ${o["json-file"]}: ${e.message}`;
    }
  };

  if (isFolder) {
    const logs = sessionFiles(path.resolve(cwd, file));
    if (!logs.length) return fail(`${file}: no .jsonl logs in this folder`);
    const sessions = [],
      skipped = [];
    for (const full of logs) {
      const rel = path.relative(path.resolve(cwd, file), full);
      const r = await review(full);
      if (r.reason) skipped.push({ file: rel, reason: r.reason.split(full).join(rel) });
      else sessions.push({ s: r.s, opts: { ...r.opts, file: rel } });
    }
    if (!sessions.length) return fail(`${file}: none of its ${logs.length} logs could be reviewed: ${skipped[0].reason}`);
    const opts = { ...base, folder: file, profile: cfg.profile };
    const error = writeJson(report.summaryJson(sessions, skipped, opts));
    if (error) return fail(error);
    io.stdout.write(
      o.json ? report.summaryJson(sessions, skipped, opts) : o.md ? report.summaryMd(sessions, skipped, opts) : report.summaryText(sessions, skipped, opts),
    );
    return sessions.some(({ s }) => FAIL_ON[failOn].includes(LensReport.json(s, { context: base.context }).verdict)) ? 1 : 0;
  }

  const r = await review(file);
  if (r.reason) return fail(r.reason);
  const { s, opts } = r;
  if (o.review) {
    io.stderr.write(`sessionlens: --review: the specification, the test code and a shortened transcript go to ${model.destination(o)}, with secrets masked\n`);
    opts.modelReview = await model.review(s, o, io);
    const m = opts.modelReview;
    if (m.error) io.stderr.write(`sessionlens: the model review did not run: ${m.error}\n`);
    for (const note of [m.partial, m.verifyError]) if (note) io.stderr.write(`sessionlens: the model review: ${note}\n`);
  }
  const error = writeJson(report.json(s, opts));
  if (error) return fail(error);
  io.stdout.write(o.json ? report.json(s, opts) : o.md ? report.md(s, opts) : report.text(s, opts));
  return FAIL_ON[failOn].includes(LensReport.json(s, { context: opts.context }).verdict) ? 1 : 0;
}

/* sessionlens mcp: the server runs until stdin ends (cli/lib/mcp.js). Its options are read once, here, so a file that
   cannot be read stops it with exit 2 before any client talks to it. */
const MCP_OPTIONS = new Set(["profile", "rules", "verdicts"]);
async function mcp(o, given, rest, io, fail) {
  const other = Object.keys(o).find((k) => !MCP_OPTIONS.has(k));
  if (other) return fail(`--${other} is not an option of sessionlens mcp: --profile, --rules, --verdicts`);
  if (given || rest.length) return fail("sessionlens mcp takes no log: the client gives each session to submit_session");
  if (o.profile && !Lens.PROFILES.includes(o.profile)) return fail(`unknown profile "${o.profile}": ${Lens.PROFILES.join(", ")}`);
  if (!io.stdin) return fail("sessionlens mcp needs stdin");
  const team = readTeam(o, io);
  if (team.error) return fail(team.error);
  const { overrides, calib } = team;
  const { serve } = require("./mcp");
  const from = calib
    ? `${calib.verdicts} ${calib.verdicts === 1 ? "verdict" : "verdicts"} from ${calib.files} ${calib.files === 1 ? "file" : "files"}`
    : "calibrated by ~/.sessionlens/verdicts/ when it exists";
  io.stderr.write(`sessionlens: MCP server on stdio, ${from}\n`);
  return serve(io, { profile: o.profile, overrides, calib, version: Lens.ANALYSIS_VERSION });
}

/* --rules and --verdicts of sessionlens mcp and sessionlens rules, read once. → { overrides, calib } or { error } */
function readTeam(o, io) {
  const cwd = io.cwd || process.cwd();
  let overrides = {};
  if (o.rules) {
    let text;
    try {
      text = fs.readFileSync(path.resolve(cwd, o.rules), "utf8");
    } catch (e) {
      return { error: `cannot read ${o.rules}: ${e.code === "ENOENT" ? "no such file" : e.message}` };
    }
    try {
      const r = LensRules.fromJson(text);
      overrides = r.overrides;
      for (const x of r.ignored) io.stderr.write(`sessionlens: ${o.rules}: rule ${x.index + 1} (${x.check || "no check"}) is ignored: ${x.reason}\n`);
    } catch (e) {
      return { error: `${o.rules} is not a rules.json: ${e.message}` };
    }
  }
  let calib = null;
  if (o.verdicts)
    try {
      calib = readVerdicts(o.verdicts, cwd);
    } catch (e) {
      return { error: e.message };
    }
  return { overrides, calib };
}

/* sessionlens rules (Phase 12, step D, 0.1.156): a preset of the profile's rules on stdout (cli/lib/preset.js), as
   the panel's Starter rules give it. Exit 2 when an option is wrong or the topics picked have no rule in this form. */
const RULES_OPTIONS = new Set(["profile", "rules", "verdicts", "as", "topic", "json"]);
const AS = ["rule", "mdc", "skill"];
function rules(o, given, rest, io, fail) {
  const other = Object.keys(o).find((k) => !RULES_OPTIONS.has(k));
  if (other) return fail(`--${other} is not an option of sessionlens rules: --profile, --as, --topic, --rules, --verdicts, --json`);
  if (given || rest.length) return fail("sessionlens rules takes no log: it gives the rules of a profile");
  if (!o.profile) return fail(`--profile is required: ${Lens.PROFILES.join(", ")}`);
  if (!Lens.PROFILES.includes(o.profile)) return fail(`unknown profile "${o.profile}": ${Lens.PROFILES.join(", ")}`);
  const as = o.as || "rule";
  if (!AS.includes(as)) return fail(`--as is rule, mdc or skill, not "${as}"`);
  if (o.json && o.as) return fail("--json gives both texts: no --as with it");
  const topics = o.topic || [];
  const unknown = topics.find((t) => !Preset.TOPICS.includes(t));
  if (unknown) return fail(`unknown topic "${unknown}": ${Preset.TOPICS.join(", ")}`);
  const team = readTeam(o, io);
  if (team.error) return fail(team.error);
  const p = Preset.presetOf(o.profile, { overrides: team.overrides, stats: team.calib ? team.calib.stats : null, topics });
  if (o.json) {
    const out = {
      schema: "sessionlens/rules@1",
      sessionlens: Lens.ANALYSIS_VERSION,
      profile: o.profile,
      topics: p.topics.map((t) => ({ ...t, picked: p.picked.includes(t.id) })),
      rule: p.rule,
      skill: p.skill,
      name: p.name,
    };
    io.stdout.write(JSON.stringify(out, null, 1) + "\n");
    return 0;
  }
  const form = as === "skill" ? "skill" : "rule";
  const text = form === "skill" ? p.skill : p.rule;
  if (!text) return fail(`the topics picked (${p.picked.join(", ")}) give the ${form} nothing: its topics are ${Preset.topicsOf(form).join(", ")}`);
  io.stdout.write(as === "mdc" ? LensRules.mdcFile(text) : text);
  return 0;
}

module.exports = { run };
