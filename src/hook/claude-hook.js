// @ts-check
/* The Claude Code plugin's hook of SessionLens (0.8.3, the owner's decisions C1a–C5a of 11 Dec, after step 0: in
   `claude -p` a plugin's SessionStart hook adds to the agent's context, its skills are there, and its Stop hook runs,
   can send the agent back to work with {"decision":"block","reason"}, and gets the second stop with stop_hook_active).
   claude-plugin/hooks/hooks.json runs it, by node, on three events:

   - SessionStart: it gives the agent the plugin's rule (rules/sessionlens.md next to the hooks' folder) as
     additionalContext: a Claude Code plugin has no rules of its own, and the rule holds when it is in every session
     (the lab's rule studies), as the Cursor plugin's alwaysApply rule is.
   - Stop: as the Cursor plugin's hook (H3a narrowed, the owner's C3a), it reviews the session and names to the agent,
     once, the findings of the rule's topics of severity high or medium (review.js), with the text the lab measured,
     and the agent goes on. Not on the stop that comes after such a message (stop_hook_active): one message per reply,
     as Cursor's loop_limit 1. The transcript (transcript_path) is Claude Code's own log, with what the commands printed;
     its subagents and saved outputs next to it are joined in, as the CLI reads a session (cli/lib/session.js). The
     keys of what it named go into its log, ~/.claude/sessionlens/log/<session_id>.jsonl (CLAUDE_CONFIG_DIR's, or
     SESSIONLENS_HOOK_LOG), so work put right does not hear them again in a later reply.
   - SubagentStart (0.8.15, the owner's word of 24 Dec): the same rule for a subagent as it starts. In the owner's work
     the tests are a subagent's, from the coordinator's brief, and the rule went to the main agent only; a subagent has
     the skills in its list but never loads one (0 of every subagent's logs on two accounts). Checked live first: the
     hook's additionalContext reaches the subagent and not the main agent. Not for a subagent that only searches the
     code (NO_RULE_AGENTS: Explore), which writes no test.
   - SubagentStop (0.8.10, the owner's word of 15 Dec, in place of C4a): a subagent's own log (agent_transcript_path)
     is reviewed the same way, and the subagent hears it before it hands its work back. In the owner's sessions the work
     is a subagent's (55 of 58), and the Stop's message went to the main agent, after the subagent was done. Its log is
     <session_id>.agent-<agent_id>.jsonl, written at every review of it; at the main agent's Stop a finding on a step of
     a subagent is not named again when every subagent of that type was reviewed at its own stop. SESSIONLENS_HOOK=off turns the review off, SESSIONLENS_PROFILE
     picks the profile. With a dev log folder (~/.sessionlens/dev) it adds a line there.

   Never in the agent's way: whatever happens, it prints a JSON object and exits 0. Built into media/claude-hook.js,
   one file with what it needs from lens.js, by `npm run build`; the plugin has a copy. */
"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");
const Lens = require("../../media/lens.js");
const { claudeSubagents } = require("../../media/claude-subagents.js");
const { claudeOutputs } = require("../../media/claude-outputs.js");
const { withFiles } = require("../../media/claude-files.js");
const { MAX_TRANSCRIPT, reviewOff, sentKeys, analyzeSession, followup, devLine } = require("./review.js");

const VERSION = 1;
// a session id is a file name here: nothing that could leave the log folder
const SAFE_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
const MAX_RULE = 64 * 1024;
const str = (v) => (typeof v === "string" ? v : "");
// the subagents that get no rule at their start: Claude Code's own that only search and read
const NO_RULE_AGENTS = new Set(["Explore"]);

const logDir = (env, home) => env.SESSIONLENS_HOOK_LOG || path.join(env.CLAUDE_CONFIG_DIR || path.join(home, ".claude"), "sessionlens", "log");

// the log of a subagent's reviews: next to its session's, by the subagent's id (a file name too)
const subagentLog = (dir, id, agentId) => path.join(dir, `${id}.agent-${agentId}.jsonl`);

/* the session of a Stop or SubagentStop event, analyzed → review.js analyzeSession's answer with subagent (the
   subagent's id, or "" at a Stop), or null when there is nothing to review: another event, the stop after the hook's
   own message, the review turned off, no transcript */
function review(p, { env = process.env, home = os.homedir() } = {}) {
  if (!p || (p.hook_event_name !== "Stop" && p.hook_event_name !== "SubagentStop") || p.stop_hook_active) return null;
  if (reviewOff(env)) return null;
  const sub = p.hook_event_name === "SubagentStop";
  const id = str(p.session_id),
    tp = str(p.transcript_path),
    agentId = sub ? str(p.agent_id) : "",
    file = sub ? str(p.agent_transcript_path) : tp;
  if (!SAFE_ID.test(id) || !file || (sub && !SAFE_ID.test(agentId))) return null;
  let text;
  try {
    if (fs.statSync(file).size > MAX_TRANSCRIPT) return null;
    text = fs.readFileSync(file, "utf8");
  } catch (e) {
    return null;
  }
  const dir = logDir(env, home);
  let subagents = [];
  // at a Stop its subagents, and the outputs Claude Code saved apart (in the session's folder, a subagent's too), as the
  // CLI joins them (cli/lib/session.js reviewText)
  try {
    if (!sub) subagents = claudeSubagents(tp);
    if (subagents.length) text = Lens.joinSubagents(text, subagents);
    const outputs = tp ? claudeOutputs(tp, Lens.persistedWanted(text)) : [];
    if (outputs.length) text = Lens.joinOutputs(text, outputs);
    // and the files a command left in a text the log does not show, from the project's folder (0.8.4)
    if (str(p.cwd)) text = withFiles(text, [str(p.cwd)]).text;
  } catch (e) {
    /* the session alone */
  }
  const imp = (profile) => {
    const r = Lens.importAny(text, Lens.profile(profile), {});
    return Array.isArray(r) && r.length && r[0] && r[0].events ? r[r.length - 1].events : r;
  };
  const r = analyzeSession(imp, { env, root: str(p.cwd), sent: sentKeys(sub ? subagentLog(dir, id, agentId) : path.join(dir, id + ".jsonl")) });
  if (!r) return null;
  /* at a Stop: not again what a subagent heard at its own stop. Its steps carry its type (Lens: the agent of a joined
     subagent's records), so a type counts when every subagent of it was reviewed */
  const types = new Map();
  for (const s of subagents) {
    const t = s.agentType || "subagent";
    types.set(t, (types.get(t) ?? true) && fs.existsSync(subagentLog(dir, id, s.agentId)));
  }
  const heard = (f) => {
    const e = r.events.find((x) => x.seq === f.seq);
    return !!(e && e.agent && types.get(e.agent));
  };
  if (types.size) r.fresh = r.fresh.filter((f) => !heard(f));
  return Object.assign(r, { subagent: agentId });
}

// the plugin's rule, for the agent's context at the start of a session; "" when it cannot be read
function ruleText(file) {
  try {
    const st = fs.statSync(file);
    return st.isFile() && st.size <= MAX_RULE ? fs.readFileSync(file, "utf8").trim() : "";
  } catch (e) {
    return "";
  }
}

/* stdin text → what to print (an object); never throws. opts.rule: the rule's file */
function answer(input, { env = process.env, home = os.homedir(), now = new Date(), rule = "" } = {}) {
  let p;
  try {
    p = JSON.parse(input);
  } catch (e) {
    return {};
  }
  if (!p || typeof p !== "object") return {};
  // the rule at a session's start, and at a subagent's (0.8.15)
  if (p.hook_event_name === "SessionStart" || p.hook_event_name === "SubagentStart") {
    if (p.hook_event_name === "SubagentStart" && NO_RULE_AGENTS.has(str(p.agent_type))) return {};
    const text = ruleText(rule);
    return text ? { hookSpecificOutput: { hookEventName: p.hook_event_name, additionalContext: text } } : {};
  }
  try {
    const r = review(p, { env, home });
    if (!r) return {};
    const sent = r.fresh.map((f) => ({ check: f.check, severity: f.severity, seq: f.seq }));
    const who = r.subagent ? { agent_id: r.subagent, agent_type: str(p.agent_type) } : {};
    try {
      devLine(home, now, "claude", Object.assign({ session_id: p.session_id }, who, { profile: r.profile, findings: r.findings, sent }));
    } catch (e) {
      /* the dev log is for the developer: never in the way */
    }
    const dir = logDir(env, home);
    const log = r.subagent ? subagentLog(dir, p.session_id, r.subagent) : path.join(dir, p.session_id + ".jsonl");
    // a subagent reviewed: its log says so even with nothing named, for the main agent's Stop
    if (r.subagent && !r.fresh.length) {
      fs.mkdirSync(dir, { recursive: true });
      fs.appendFileSync(log, JSON.stringify(Object.assign({ v: VERSION, ts: now.toISOString(), session_id: p.session_id }, who, { event: "reviewed" })) + "\n");
    }
    if (!r.fresh.length) return {};
    fs.mkdirSync(dir, { recursive: true });
    const line = Object.assign({ v: VERSION, ts: now.toISOString(), session_id: p.session_id }, who, {
      event: "review",
      profile: r.profile,
      sent: r.fresh.map(Lens.fkey),
    });
    fs.appendFileSync(log, JSON.stringify(line) + "\n");
    return { decision: "block", reason: followup(r.fresh) };
  } catch (e) {
    return {};
  }
}

/* Reads stdin to its end and answers once: also when stdin fails, something throws, or stdin never closes (then {}
   after 25 s, inside the plugin's 30 s timeout) */
function main() {
  const rule = path.join(__dirname, "..", "rules", "sessionlens.md");
  const chunks = [];
  let done = false;
  const finish = (write) => {
    if (done) return;
    done = true;
    const reply = write ? answer(Buffer.concat(chunks).toString("utf8"), { rule }) : {};
    try {
      process.stdout.write(JSON.stringify(reply) + "\n");
    } catch (e) {
      /* nobody reads it: fine */
    }
    process.exit(0);
  };
  process.on("uncaughtException", () => finish(false));
  setTimeout(() => finish(false), 25000).unref();
  process.stdin.on("data", (c) => chunks.push(c));
  process.stdin.on("error", () => finish(false));
  process.stdin.on("end", () => finish(true));
}

module.exports = { answer, review, ruleText, logDir, subagentLog, VERSION };
if (require.main === module) main();
