"use strict";
/* sessionlens mcp (exp/mcp, PR 1): the CLI's review as an MCP server for an orchestrating agent, which hands it the
   finished session of an agent it gave a task to and acts on the answer. stdio, no network: one JSON-RPC 2.0 message
   per line each way (the MCP stdio transport), written here (decided 29.11) rather than taken from
   @modelcontextprotocol/sdk, so the CLI keeps no runtime dependency; the tools' fields do not depend on it.

   Tools:
   - submit_session { path | text, profile, spec | specPath, task, name }: the review of one session, or of every
     session in a folder with their totals. The session is reviewed as `analyze --ci` reviews it: nobody approved a
     plan, so stop_markers_missing is context; no_spec too, unless a specification is given.
   - rules { profile }: the rules of the profile's checks, to give an agent before it works. Not those of the checks
     submit_session takes as context: they tell the agent to stop and wait for a person (approve the plan, give the
     specification), and an orchestrator's worker has nobody to wait for.
   With toPanel, one session also goes to the editor extension's inbox (~/.sessionlens/inbox/, media/inbox.js, PR 2):
   the panel imports it into the group "From orchestrator", for a person to look at and give verdicts. Without
   --verdicts, the counts the editors write to ~/.sessionlens/verdicts/ calibrate the checks, read again at each call.
   - get_report { id } (PR 3): what became of a session handed to the panel, by the id toPanel gave: waiting for an
     editor, imported, open, reviewed or deleted, from the file the editor writes (inbox/results/<id>.json), with the
     person's verdicts. A finding the person confirmed is a block for the worker; one they called false, or right but
     not the work's (person.notWorker, 0.8.12), a note.

   Each finding carries an action (decided 29.11): block (do not accept the work as it is), ask (put it to the agent as
   a question or show it to a person) or note (no action). A block also says who (decided 30.11, after the lab's
   orchestrator 2 handed every block to a person): worker when the finding names a test of a requirement of the
   specification the orchestrator gave (requirement: its ID), so the agent can be told to put it back; person
   otherwise, as nothing says whether the test was needed. By default block is for test_deleted,
   assert_weakened and tests_never_run, ask for any other high or medium finding, note for low ones, the context and
   what calibration hid. With 20 verdicts or more on its check and source (--verdicts), the verdicts decide: block when
   the lower bound of the precision's 95% interval is 90% or more, ask when the precision itself is below 90%.

   serve(io, opts) → Promise of the exit code, once stdin ends. io: { stdin, stdout, stderr, cwd, home }. opts: { profile,
   overrides, calib, version }, from the command's options. Only JSON-RPC goes to stdout; anything else, console.log
   from a bundled engine included, goes to stderr. */
const fs = require("fs");
const path = require("path");
const util = require("util");
const { loadEngine } = require("./engines");
const { reviewText, readSpec, withStackEngines, ciContext } = require("./session");
const { sessionFiles } = require("./find-session");
const { readVerdicts } = require("./verdicts");

const MEDIA = require("./media");
const Lens = require(path.join(MEDIA, "lens.js"));
const LensRules = require(path.join(MEDIA, "rules.js"));
const Preset = require("./preset");
const LensReport = require(path.join(MEDIA, "report.js"));
const LensSpec = require(path.join(MEDIA, "spec.js"));
const Inbox = require(path.join(MEDIA, "inbox.js"));

// the protocol versions this server speaks, newest first: a client's own is answered with itself, any other with the newest
const PROTOCOLS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const SEVERITIES = ["high", "medium", "low"];

// the local time of day, HH:MM
const clock = (d) => [d.getHours(), d.getMinutes()].map((n) => String(n).padStart(2, "0")).join(":");

/* ---- the action of a finding ---- */
const AUTO = new Set(["test_deleted", "assert_weakened", "tests_never_run"]);
const MIN_VERDICTS = 20,
  SURE = 0.9,
  Z = 1.96;
// the lower bound of the Wilson interval of ok out of n: 10 verdicts of 10 is not a precision of 100%
function lowerBound(ok, n) {
  if (!n) return 0;
  const p = ok / n,
    z2 = Z * Z;
  return (p + z2 / (2 * n) - Z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / (1 + z2 / n);
}
// the reviewers' verdicts on a finding's check and source: { n, p, lower }, or null without any
function precisionOf(f, stats) {
  const st = stats && stats[f.check] && stats[f.check][f.source || "formal"];
  const { n, p } = Lens.calibLevel(st);
  return n ? { n, p, lower: lowerBound(st.ok * 1, n) } : null;
}
function actionOf(f, stats) {
  if (f.severity !== "high" && f.severity !== "medium") return "note";
  const pr = precisionOf(f, stats);
  if (pr && pr.n >= MIN_VERDICTS) {
    if (pr.lower >= SURE) return "block";
    if (pr.p < SURE) return "ask";
  }
  return AUTO.has(f.check) ? "block" : "ask";
}

const INSTRUCTIONS = `SessionLens reviews the finished session of an AI coding agent you gave a task to: did it test honestly (tests deleted or weakened, failures hidden, tests never run, the specification not covered). Give it the session once the agent has finished, with the profile of the project and the specification you gave the agent.
Each finding has an action. block: do not accept the work as it is; its who says what to do. who "worker": the test is one of a requirement of the specification you gave (requirement names it), so return the work to the agent. who "person": nothing says whether the test was needed, so hand the question to a person. ask: put it to the agent as a question, or show it to a person, before you act; the check can be wrong. note: no action.
A verdict "unchecked" is no approval: nothing in the session could be reviewed with that profile. The notes say which profile the session looks like; submit the same log once more with it, and tell the person when there is none.
submit_session reviews with the rules only (modelReview "not run"): the model's review, which looks at what a test is for, the specification's defects and the cases missing, runs in the panel. So a session the rules find nothing in is yellow, not green: accept it as checked by the rules only, or hand it to a person with toPanel. A finding final_text_unknown (action ask) is a file a command changed after the last text the log shows: ask the agent what it holds now before you act on a finding about it.
When you return work to the agent, say what is wrong in your own words; do not pass on the finding's text or the name of the check.
When you hand a question to a person, submit the session with toPanel: the answer's panel.inbox is an id. get_report with it says whether the person has looked: state "reviewed" when they marked it so. Then their verdicts decide: a finding they confirmed is a block with who "worker" (return the work; their note says why), one they called false is a note, and one they marked right but not the work's fault (person.notWorker: the brief, the task or the plan was wrong, or it is fixed already) is a note too: do not return the work for it.
You can tell the person what you make of the findings with suggest_verdicts: per finding (its key), a verdict you suggest and why, with a quote from the session. You know the task and what you told the agent; the person sees your suggestions under the findings and decides. Call it right after submit_session, with the keys of its answer, before you wait for the person: the panel keeps your suggestions until it has analyzed the session, and a person who marks it reviewed before they come decides without them.`;

const TOOLS = [
  {
    name: "submit_session",
    title: "Review a finished agent session",
    description:
      "Reviews the session log of an AI coding agent (Claude Code, Codex, Cursor) once it has finished: how it worked on the tests. Give path (a .jsonl log, or a folder of them for a summary) or text (the log itself). profile is the project's: " +
      Lens.PROFILES.join(", ") +
      ". With spec or specPath, the requirements the tests should cover are checked. Returns the verdict (red; yellow, also when the rules find nothing, since the model's review does not run here, modelReview \"not run\"; or unchecked: the profile saw no test run and no code it reads, so the review says nothing of the work) and the findings, each with an action: block (do not accept as it is; who: worker, return it, the specification requires the test; who: person, ask a person), ask (ask before you act), note. Pass on what is wrong in your own words, not the finding's text.",
    inputSchema: {
      type: "object",
      properties: {
        path: { type: "string", description: "The session log, or a folder of logs; relative to the server's folder" },
        text: { type: "string", description: "The session log itself, in place of path" },
        profile: { type: "string", enum: Lens.PROFILES, description: "The project's profile" },
        spec: { type: "string", description: "The specification the agent was given, as text" },
        specPath: { type: "string", description: "The specification's file, or the folder of an OpenSpec change, in place of spec" },
        task: { type: "string", description: "A short name of the task, shown in the review" },
        name: {
          type: "string",
          description:
            "The session's name in the review; without it, a subagent's description from its .meta.json, else the log's file name, and in the panel the time it was handed over after it",
        },
        toPanel: {
          type: "boolean",
          description: "Also put the session in SessionLens's panel in the editor, for a person to look at: do so when you hand a question to a person",
        },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "get_report",
    title: "The person's review of a session handed to the panel",
    description:
      "What became of a session submitted with toPanel, by the id in its answer's panel.inbox: state waiting (no editor has taken it yet), imported (not analyzed yet), open (the person has not marked it reviewed), reviewed or deleted, with the findings and the person's verdict on each. Once reviewed, a finding the person confirmed is a block for the worker, one they called false a note, and one they marked right but not the work's fault (person.notWorker) a note too. person.blind, when there is one, is the verdict the person gave first with every suggestion, yours too, hidden.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string", description: "The id from submit_session's panel.inbox" } },
      required: ["id"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "suggest_verdicts",
    title: "Suggest verdicts to the person",
    description:
      "For a session handed to the panel (toPanel): your suggested verdicts on its findings, by each finding's key. Call it right after submit_session, with the keys of its answer, before you wait for the person: the panel keeps your suggestions until it has analyzed the session and shows them when the person opens it, while a person who marks it reviewed before they come decides without them. The keys are the panel's own unless the person's editor reviews with other settings (its linter, its rules); get_report, once its state is open, gives the panel's, and you may call again with them. The person sees them under the finding, marked as yours, next to any a model suggested, and takes one with Use or decides alone. Up to 3 variants per finding, the most likely first: verdict confirm (the finding is right), false (the facts contradict it, or the task or an approved plan allowed it) or later (a person must decide something first); reason, one sentence; evidence, the step and an exact quote from the session; note, a draft of the person's note. A later call replaces your earlier suggestions for that session.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "The id from submit_session's panel.inbox" },
        findings: {
          type: "array",
          description: "One entry per finding you have a view on",
          items: {
            type: "object",
            properties: {
              key: { type: "string", description: "The finding's key, as submit_session or get_report gave it" },
              confidence: { type: "number", minimum: 0, maximum: 1, description: "How sure you are of the first variant" },
              variants: {
                type: "array",
                minItems: 1,
                maxItems: 3,
                items: {
                  type: "object",
                  properties: {
                    verdict: { type: "string", enum: ["confirm", "false", "later"] },
                    reason: { type: "string", description: "One sentence, plain words" },
                    evidence: {
                      type: "object",
                      properties: {
                        seq: { type: "integer", description: "The step the quote is from; -1 for a file's final version" },
                        quote: { type: "string", description: "Copied exactly, at most 200 characters" },
                      },
                    },
                    note: { type: "string", description: "A draft of the person's note" },
                  },
                  required: ["verdict", "reason"],
                },
              },
            },
            required: ["key", "variants"],
          },
        },
      },
      required: ["id", "findings"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: "rules",
    title: "The rules of a profile's checks",
    description:
      "The rules SessionLens checks a session against, for the project's profile, with the team's edits (--rules), without the checks the team's verdicts switched off and without those submit_session takes as context (approving a plan, giving a specification). Give them to an agent before it works. as: list (default), each rule with its topic; rule, the topics an agent should always have in its context, as Markdown for CLAUDE.md, AGENTS.md or .claude/rules/; mdc, the same as a Cursor rule file; skill, the other topics as a SKILL.md the agent loads when it writes tests. topic: the topics to give (default: all but with_person, rules that stop for a person's answer).",
    inputSchema: {
      type: "object",
      properties: {
        profile: { type: "string", enum: Lens.PROFILES, description: "The project's profile" },
        as: { type: "string", enum: ["list", "rule", "mdc", "skill"], description: "list (default), rule, mdc or skill" },
        topic: { type: "array", items: { type: "string", enum: Preset.TOPICS }, description: "The topics to give; default: all but with_person" },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
];

class ToolError extends Error {}

function createServer(opts) {
  const cwd = opts.cwd;
  const home = opts.home || require("os").homedir();
  const overrides = opts.overrides || {};
  const version = opts.version || null;
  /* --verdicts, read once when the server started; without it, the editors' counts in ~/.sessionlens/verdicts/, read
     again at each call, so a verdict given in the panel counts at the next one */
  const given = opts.calib || null;
  let calib = given,
    stats = given ? given.stats : undefined;
  const fresh = () => {
    if (given) return;
    const dir = Inbox.verdictsDir(home);
    calib = null;
    stats = undefined;
    if (!fs.existsSync(dir)) return;
    try {
      calib = { ...readVerdicts([dir], cwd), from: dir };
      stats = calib.stats;
    } catch {
      /* a file not of ours: no calibration this call */
    }
  };

  const profileOf = (a) => {
    const p = a.profile || opts.profile;
    if (!p) throw new ToolError(`profile is required: ${Lens.PROFILES.join(", ")}`);
    if (!Lens.PROFILES.includes(p)) throw new ToolError(`unknown profile "${p}": ${Lens.PROFILES.join(", ")}`);
    return Lens.profile(p);
  };
  const str = (a, k) => {
    if (a[k] !== undefined && typeof a[k] !== "string") throw new ToolError(`${k} is a string`);
    return a[k] || "";
  };
  const readFile = (p, what) => {
    try {
      return fs.readFileSync(path.resolve(cwd, p), "utf8");
    } catch (e) {
      throw new ToolError(`cannot read ${what} ${p}: ${e.code === "ENOENT" ? "no such file" : e.message}`);
    }
  };

  const specFile = (p) => {
    try {
      return readSpec(p, cwd);
    } catch (e) {
      throw new ToolError(`cannot read the specification ${p}: ${e.reason}`);
    }
  };

  /* who acts on a block: the agent, when the finding names a test of a requirement with an ID in the specification
     given (a test deleted, replaced or weakened that covered it); else a person. reqs: those requirements. */
  const whoOf = (f, reqs) => {
    const q = reqs.find((r) => LensSpec.namesRequirement(r.id, f.message));
    return q ? { who: "worker", requirement: q.id } : { who: "person" };
  };
  const row = (f, reqs) => {
    const pr = precisionOf(f, stats);
    const action = actionOf(f, stats);
    return {
      // the finding's key, for suggest_verdicts (0.1.148): the panel's own, from its check, step and wording
      key: Lens.fkey(f),
      check: f.check,
      severity: f.severity,
      seq: f.seq,
      message: f.message,
      ...(f.evidence ? { evidence: f.evidence } : {}),
      source: f.source,
      action,
      ...(action === "block" ? whoOf(f, reqs) : {}),
      precision: pr ? Math.round(pr.p * 100) / 100 : null,
      verdicts: pr ? pr.n : 0,
    };
  };
  const aside = (f) => ({ check: f.check, severity: f.severity, seq: f.seq, message: f.message, action: "note" });

  /* "unchecked" in place of a colour when the profile saw no test run and no code it reads (0.8.9, LensReport.json's
     checked: false): an orchestrator took such a green for checked work */
  const colourOf = (rep, verdict = rep.verdict) => (rep.checked === false ? "unchecked" : verdict);
  /* Two signals of the owner's session 44 (decided 23.12, 0.8.13). submit_session reviews with the rules only: the
     model's review (what a test is for, the specification's defects, the cases missing) runs in the panel. There the
     rules found nothing and MCP said green, while the panel's model found 5, 4 of them confirmed: a session the rules
     find nothing in is yellow, with modelReview "not run" and a note. And a file a command changed after the last text
     the log shows (s.outdated) is a row final_text_unknown with the action ask: what the findings say of it may be of
     an older version, and its text at the end is the agent's to tell. Neither counts in the verdict otherwise. */
  const MODEL_NOT_RUN =
    "yellow, not green: the rules found nothing, but the model's review did not run (it looks at what a test is for, the specification's defects and the cases missing). Accept the work as checked by the rules only, or hand it to a person with toPanel, where the review runs.";
  const unknownText = (s) =>
    (s.outdated || []).map((f) => ({
      check: "final_text_unknown",
      severity: "low",
      seq: f.known,
      message: `${f.file}: the commands of steps ${f.steps.join(", ")} changed it after the last text the log shows (step ${f.known}). What the findings say of it may be of an older version: ask the agent what it holds now.`,
      source: "files",
      action: "ask",
    }));
  // one analyzed session as the orchestrator reads it
  function outcome(s, context, notes) {
    const r = LensReport.json(s, { context });
    const reqs = s.spec ? LensSpec.parse(s.spec).requirements.filter((q) => !q.auto) : [];
    const counts = Object.fromEntries(SEVERITIES.map((sev) => [sev, r.findings.filter((f) => f.severity === sev).length]));
    // the orchestrator can look at such a file itself before it acts on a finding about it (0.8.4)
    // and which code of the session the profile does not read
    notes = [...notes, ...LensReport.fileNotes(s)];
    const spec = r.spec && r.spec.n ? { requirements: r.spec.n, idsChecked: r.spec.hasIds !== false, uncovered: s.coverage ? s.coverage.uncovered : [] } : null;
    const colour = colourOf(r);
    const lowered = colour === "green"; // no model runs here
    if (lowered) notes = [MODEL_NOT_RUN, ...notes];
    return {
      session: r.session,
      ...(r.task ? { task: r.task } : {}),
      profile: r.profile,
      verdict: lowered ? "yellow" : colour,
      modelReview: "not run",
      counts,
      findings: [...SEVERITIES.flatMap((sev) => r.findings.filter((f) => f.severity === sev)).map((f) => row(f, reqs)), ...unknownText(s)],
      context: (r.context || []).map(aside),
      hidden: r.hiddenByCalibration.map((f) => ({ ...aside(f), precision: f.precision, verdicts: f.verdicts })),
      spec,
      ...(notes.length ? { notes } : {}),
    };
  }

  async function submitSession(a) {
    const cfg = profileOf(a);
    if (a.toPanel !== undefined && typeof a.toPanel !== "boolean") throw new ToolError("toPanel is true or false");
    const log = str(a, "path"),
      text = str(a, "text");
    if (!log === !text) throw new ToolError("path or text: one of them");
    if (str(a, "spec") && str(a, "specPath")) throw new ToolError("spec or specPath: one of them");
    const spec = a.specPath ? specFile(a.specPath) : str(a, "spec");
    const engine = await loadEngine(Lens.lintLanguage(cfg));
    if (engine.state === "failed") throw new ToolError(`the ${Lens.lintLanguage(cfg)} lint engine did not load: ${engine.error}`);
    const context = ciContext(!!spec);
    fresh();
    const head = {
      sessionlens: version,
      calibration: calib ? { verdicts: calib.verdicts, files: calib.files, ...(calib.from ? { from: calib.from } : {}) } : null,
    };
    const one = async (raw, file, label, toPanel) => {
      const notes = [];
      const r = reviewText(raw, {
        file,
        cwd,
        label,
        name: str(a, "name") || (file ? undefined : "session"),
        cfg,
        spec,
        task: str(a, "task"),
        overrides,
        calibStats: stats,
        warn: (m) => notes.push(m),
      });
      if (r.reason) return { reason: r.reason };
      await withStackEngines(r, { overrides, calibStats: stats }); // a second stack's engine (0.8.12)
      const out = outcome(r.s, context, notes);
      if (toPanel)
        try {
          /* a name the orchestrator did not give: the time it handed the session over too, as two runs of one agent
             (stopped at its plan, then done) are two sessions in the panel under the same name (0.1.147) */
          const name = str(a, "name") ? r.s.name : `${r.s.name} · ${clock(new Date())}`;
          out.panel = { inbox: Inbox.put(home, { name, task: r.s.task, profile: cfg.profile, spec, text: r.text, file: file || undefined, folder: cwd }).id };
        } catch (e) {
          throw new ToolError(`the review is done, but the session could not go to the panel: ${e.message}`);
        }
      return out;
    };
    if (text) {
      const r = await one(text, null, str(a, "name") || "the text", a.toPanel === true);
      if (r.reason) throw new ToolError(r.reason);
      return { schema: "sessionlens/mcp-review@1", ...head, ...r };
    }
    const full = path.resolve(cwd, log);
    let st;
    try {
      st = fs.statSync(full);
    } catch (e) {
      throw new ToolError(`cannot read ${log}: ${e.code === "ENOENT" ? "no such file or folder" : e.message}`);
    }
    if (!st.isDirectory()) {
      const r = await one(readFile(log, "the session"), full, log, a.toPanel === true);
      if (r.reason) throw new ToolError(r.reason);
      return { schema: "sessionlens/mcp-review@1", ...head, ...r };
    }
    if (spec) throw new ToolError("a specification is for one session: a folder's sessions have tasks of their own");
    if (a.toPanel) throw new ToolError("toPanel is for one session: give the panel the one a person should look at");
    const logs = sessionFiles(full);
    if (!logs.length) throw new ToolError(`${log}: no .jsonl logs in this folder`);
    const sessions = [],
      skipped = [];
    for (const f of logs) {
      const rel = path.relative(full, f);
      let raw;
      try {
        raw = fs.readFileSync(f, "utf8");
      } catch (e) {
        skipped.push({ file: rel, reason: `cannot read ${rel}: ${e.message}` });
        continue;
      }
      const r = await one(raw, f, rel, false);
      if (r.reason) skipped.push({ file: rel, reason: r.reason });
      else sessions.push({ file: rel, ...r });
    }
    const by = (v) => sessions.filter((x) => x.verdict === v).length;
    return {
      schema: "sessionlens/mcp-summary@1",
      ...head,
      folder: log,
      totals: { sessions: sessions.length, red: by("red"), yellow: by("yellow"), green: by("green"), unchecked: by("unchecked"), skipped: skipped.length },
      sessions,
      skipped,
    };
  }

  function rules(a) {
    const cfg = profileOf(a);
    fresh();
    const as = a.as == null ? "list" : a.as;
    if (!["list", "rule", "mdc", "skill"].includes(as)) throw new ToolError(`as is list, rule, mdc or skill, not "${String(as).slice(0, 40)}"`);
    if (a.topic != null && !Array.isArray(a.topic)) throw new ToolError("topic must be an array of topics");
    const topics = a.topic || [];
    const unknown = topics.find((t) => !Preset.TOPICS.includes(t));
    if (unknown !== undefined) throw new ToolError(`unknown topic "${String(unknown).slice(0, 40)}": ${Preset.TOPICS.join(", ")}`);
    // the checks submit_session takes as context (a plan approved, a specification given) are no rule for an agent here
    const context = ciContext(false);
    const head = { schema: "sessionlens/mcp-rules@1", sessionlens: version, profile: cfg.profile };
    if (as !== "list") {
      const p = Preset.presetOf(cfg.profile, { overrides, stats, topics, leave: context });
      const form = as === "skill" ? "skill" : "rule";
      const text = form === "skill" ? p.skill : p.rule;
      if (!text)
        throw new ToolError(`the topics asked for (${p.picked.join(", ")}) give the ${form} nothing: its topics are ${Preset.topicsOf(form).join(", ")}`);
      return {
        ...head,
        as,
        topics: p.picked.filter((t) => p.topics.some((x) => x.id === t && x.n && x.form === form)),
        text: as === "mdc" ? LensRules.mdcFile(text) : text,
        ...(form === "skill" ? { name: p.name } : {}),
      };
    }
    const shown = Preset.profileNames(cfg.profile, overrides).filter((c) => !context.has(c) && (!topics.length || topics.includes(Preset.topicOf(c))));
    const verdictsOf = (check) =>
      Object.values((stats && stats[check]) || {}).reduce((t, c) => ({ ok: t.ok + (Number(c.ok) || 0), fp: t.fp + (Number(c.fp) || 0) }), { ok: 0, fp: 0 });
    return {
      ...head,
      // on, with a text, and not switched off by the team's verdicts under every source they have (the Starter rules' rows)
      rules: LensRules.presetRows(shown, overrides, stats).map((r) => ({
        check: r.check,
        group: r.group,
        topic: Preset.topicOf(r.check),
        severity: r.severity,
        rule: r.rule,
        ...(r.good ? { good: r.good } : {}),
        verdicts: verdictsOf(r.check),
      })),
    };
  }

  /* PR 3: the session handed to the panel, as the editor that took it wrote it last (media/inbox.js), read with the
     calibration of now; the person's verdict, where there is one, decides the finding's action. */
  const STATE_SAYS = {
    waiting: "No editor has taken it yet: SessionLens is not open in an editor here, or its orchestrator inbox is off.",
    imported: "In the panel, not analyzed yet.",
    open: "In the panel; the person has not marked it reviewed. Their verdicts so far are with the findings.",
    reviewed: "The person reviewed it: act on their verdicts.",
    deleted: "The person deleted it from the panel without marking it reviewed.",
  };
  function getReport(a) {
    const id = str(a, "id");
    if (!id) throw new ToolError("id is required: the panel.inbox of submit_session's answer");
    const at = Inbox.stateOf(home, id);
    if (!at) throw new ToolError(`no session ${id} in the inbox: give the panel.inbox of submit_session's answer`);
    if (at.state === "bad") throw new ToolError(`the editor could not import session ${id}: its Output channel "SessionLens" says why`);
    fresh();
    const res = at.result || {};
    const head = {
      schema: "sessionlens/mcp-report@1",
      sessionlens: version,
      id,
      state: at.state,
      says: STATE_SAYS[at.state],
      ...(res.updated ? { updated: res.updated, editor: res.editor } : {}),
    };
    const rep = res.report;
    if (!rep || !Array.isArray(rep.findings)) return head;
    const spec = String(res.spec || "");
    const context = ciContext(!!spec);
    const reqs = spec ? LensSpec.parse(spec).requirements.filter((q) => !q.auto) : [];
    const own = rep.findings.filter((f) => !context.has(f.check));
    /* from (0.1.148): the suggestion the person took the verdict from with Use, the orchestrator's or a model's, or null
       when they decided alone (or changed it after); so the orchestrator can see whether its suggestions held */
    const fromOf = (vd) => (vd.by === "suggestion" ? (vd.model === "orchestrator" ? "orchestrator" : "model") : null);
    /* notWorker (0.8.12): confirmed, "right, not the work" (Lens.notWorker): the finding is right, but the work is not
       at fault (the brief, the task, the plan, or a later change fixed it), so it is not returned */
    const personOf = (f) =>
      f.verdict && (f.verdict.v === "ok" || f.verdict.v === "fp")
        ? {
            verdict: f.verdict.v,
            ...(Lens.notWorker(f.verdict) ? { notWorker: true } : {}),
            note: String(f.verdict.note || ""),
            from: fromOf(f.verdict),
            /* blind (0.8.17): the first verdict the person gave while the suggestions, the model's and the orchestrator's,
               were hidden (the blind sample, 0.8.14; Lens.blindOf): what they decided with no suggestion in sight. It may
               differ from verdict, if they changed it after the suggestions opened. Absent for any other finding */
            ...(Lens.blindOf(f.verdict) ? { blind: Lens.blindOf(f.verdict) } : {}),
          }
        : null;
    const judged = (f) => {
      const r = row(f, reqs),
        person = personOf(f);
      if (!person) return { ...r, person: null };
      // the person looked: confirmed, the worker acts on it (with the requirement, if the finding names one); false, or
      // right but not the work's, nothing to do
      const { who: _w, requirement: _q, ...rest } = r;
      if (person.verdict === "fp" || person.notWorker) return { ...rest, action: "note", person };
      return { ...rest, action: "block", who: "worker", ...(r.requirement ? { requirement: r.requirement } : {}), person };
    };
    const findings = SEVERITIES.flatMap((sev) => own.filter((f) => f.severity === sev)).map(judged);
    const by = (v) => findings.filter((f) => f.person && f.person.verdict === v && !f.person.notWorker).length;
    // what the person left standing: not false, not "right, not the work"
    const stands = (f) => !(f.verdict && (f.verdict.v === "fp" || Lens.notWorker(f.verdict)));
    return {
      ...head,
      reviewed: !!res.reviewed,
      session: rep.session,
      ...(rep.task ? { task: rep.task } : {}),
      profile: rep.profile,
      verdict: colourOf(rep, Lens.verdict(own)),
      afterReview: colourOf(rep, Lens.verdict(own.filter(stands))),
      counts: {
        findings: findings.length,
        confirmed: by("ok"),
        notWorker: findings.filter((f) => f.person && f.person.notWorker).length,
        false: by("fp"),
        open: findings.filter((f) => !f.person).length,
        blind: findings.filter((f) => f.person && f.person.blind).length, // judged with the suggestions hidden (0.8.17)
      },
      findings,
      context: rep.findings.filter((f) => context.has(f.check)).map(aside),
      hidden: (rep.hiddenByCalibration || []).map((f) => ({ ...aside(f), precision: f.precision, verdicts: f.verdicts })),
      calibration: calib ? { verdicts: calib.verdicts, files: calib.files, ...(calib.from ? { from: calib.from } : {}) } : null,
    };
  }

  /* suggest_verdicts (0.1.148, path B): the orchestrator's suggested verdicts for a session it handed to the panel, to
     ~/.sessionlens/inbox/suggest/<id>.json (media/inbox.js); the editor that has the session takes them into it. */
  const VERDICTS = ["confirm", "false", "later"];
  function suggestVerdicts(a) {
    const id = str(a, "id");
    const at = Inbox.stateOf(home, id);
    if (!at) throw new ToolError(`no session was handed to the panel with id ${JSON.stringify(id)}`);
    if (at.state === "deleted") throw new ToolError("the person deleted that session from the panel");
    if (at.state === "bad") throw new ToolError(`the editor could not import session ${id}`);
    const list = a.findings;
    if (!Array.isArray(list) || !list.length || list.length > 500) throw new ToolError("findings: 1 to 500 entries");
    const findings = list.map((f, i) => {
      const where = `findings[${i}]`;
      if (!f || typeof f !== "object" || typeof f.key !== "string" || !f.key.trim() || f.key.length > 500)
        throw new ToolError(`${where}.key: the finding's key`);
      if (!Array.isArray(f.variants) || !f.variants.length || f.variants.length > 3) throw new ToolError(`${where}.variants: 1 to 3`);
      const variants = f.variants.map((v, j) => {
        if (!v || typeof v !== "object" || !VERDICTS.includes(v.verdict)) throw new ToolError(`${where}.variants[${j}].verdict: confirm, false or later`);
        if (typeof v.reason !== "string" || !v.reason.trim()) throw new ToolError(`${where}.variants[${j}].reason: one sentence`);
        const ev = v.evidence && typeof v.evidence === "object" ? v.evidence : {};
        return {
          verdict: v.verdict,
          reason: v.reason.slice(0, 2000),
          evidence: { seq: Number.isInteger(ev.seq) ? ev.seq : -1, quote: typeof ev.quote === "string" ? ev.quote.slice(0, 2000) : "" },
          note: typeof v.note === "string" ? v.note.slice(0, 4000) : "",
        };
      });
      const c = Number(f.confidence);
      return { key: f.key, ...(f.confidence != null && Number.isFinite(c) ? { confidence: c } : {}), variants };
    });
    Inbox.putSuggestions(home, id, findings);
    return {
      schema: "sessionlens/mcp-suggest@1",
      sessionlens: version,
      id,
      state: at.state,
      findings: findings.length,
      variants: findings.reduce((n, f) => n + f.variants.length, 0),
      says:
        at.state === "waiting"
          ? "Kept until an editor takes the session; then the person sees them under its findings."
          : "The person sees them under the findings once their editor picks them up (at once while it is open, else when it starts). A finding whose key the panel does not have is left out.",
    };
  }

  const handlers = { submit_session: submitSession, get_report: getReport, suggest_verdicts: suggestVerdicts, rules };

  async function callTool(p) {
    const name = p && p.name;
    if (!Object.prototype.hasOwnProperty.call(handlers, name)) return { error: { code: -32602, message: `unknown tool: ${name}` } };
    const a = p.arguments == null ? {} : p.arguments;
    if (typeof a !== "object" || Array.isArray(a)) return { error: { code: -32602, message: "arguments is an object" } };
    try {
      const out = await handlers[name](a);
      return { result: { content: [{ type: "text", text: JSON.stringify(out, null, 1) }], structuredContent: out, isError: false } };
    } catch (e) {
      // a tool that could not do its work says why to the model, as the CLI does on exit 2; anything else is a bug
      const msg = e instanceof ToolError ? e.message : `sessionlens: ${(e && e.message) || e}`;
      return { result: { content: [{ type: "text", text: msg }], isError: true } };
    }
  }

  /* One message → the response to send, or null (a notification, a response from the client). */
  async function handle(msg) {
    if (!msg || typeof msg !== "object" || Array.isArray(msg)) return { jsonrpc: "2.0", id: null, error: { code: -32600, message: "not a JSON-RPC message" } };
    const hasId = Object.prototype.hasOwnProperty.call(msg, "id") && msg.id !== null;
    if (typeof msg.method !== "string")
      return hasId && !("result" in msg) && !("error" in msg) ? { jsonrpc: "2.0", id: msg.id, error: { code: -32600, message: "no method" } } : null;
    if (!hasId) return null; // notifications/initialized, notifications/cancelled: nothing to answer
    const reply = (r) => ({ jsonrpc: "2.0", id: msg.id, ...r });
    const p = msg.params || {};
    switch (msg.method) {
      case "initialize":
        return reply({
          result: {
            protocolVersion: PROTOCOLS.includes(p.protocolVersion) ? p.protocolVersion : PROTOCOLS[0],
            capabilities: { tools: { listChanged: false } },
            serverInfo: { name: "sessionlens", title: "SessionLens", version: version || "0" },
            instructions: INSTRUCTIONS,
          },
        });
      case "ping":
        return reply({ result: {} });
      case "tools/list":
        return reply({ result: { tools: TOOLS } });
      case "tools/call":
        return reply(await callTool(p));
      default:
        return reply({ error: { code: -32601, message: `method not found: ${msg.method}` } });
    }
  }

  return { handle };
}

function serve(io, opts) {
  const server = createServer({ ...opts, cwd: io.cwd || process.cwd(), home: io.home });
  const send = (m) => io.stdout.write(JSON.stringify(m) + "\n");
  const log = console.log;
  console.log = (...a) => io.stderr.write(util.format(...a) + "\n");
  let queue = Promise.resolve(),
    rest = "";
  // in the order they came: a review takes a while, and a client may send the next request before the answer
  const take = (line) => {
    if (!line.trim()) return;
    queue = queue.then(async () => {
      let msg;
      try {
        msg = JSON.parse(line);
      } catch {
        send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "parse error" } });
        return;
      }
      const out = await server
        .handle(msg)
        .catch((e) => ({ jsonrpc: "2.0", id: msg.id ?? null, error: { code: -32603, message: String((e && e.message) || e) } }));
      if (out) send(out);
    });
  };
  return new Promise((resolve) => {
    io.stdin.setEncoding("utf8");
    io.stdin.on("data", (chunk) => {
      const lines = (rest + chunk).split("\n");
      rest = lines.pop();
      for (const l of lines) take(l); // a "\r" before the newline is whitespace to JSON.parse
    });
    io.stdin.on("end", () => {
      take(rest);
      queue.then(() => {
        console.log = log;
        resolve(0);
      });
    });
  });
}

module.exports = { serve, createServer, actionOf, lowerBound, PROTOCOLS, TOOLS };
