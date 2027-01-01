// @ts-check
/* What SessionLens's agent hooks say when the agent stops (0.8.0 for Cursor, 0.8.3 for Claude Code): the review of a
   session, the findings to name and the message, the same for both, so the text the lab measured is the text both
   send. The Cursor plugin's hook (cursor-hook.js) and the Claude Code plugin's (claude-hook.js) each read their
   editor's transcript and keep their own log of what they named; this module does the rest. */
"use strict";
const fs = require("fs");
const path = require("path");
const Lens = require("../../media/lens.js");
const LensAnalyze = require("../../media/analyze.js");
const LensChecks = require("../../media/checks.js");
const I18N = require("../../media/i18n.js");

I18N.set("en"); // the UI is English only (0.1.110)

const OFF = /^(?:off|0|false|no)$/i;
const str = (v) => (typeof v === "string" ? v : "");
// where the session ran, not how the agent worked: set aside as the CLI's --ci and the MCP server do (cli/lib/session.js)
const CONTEXT = new Set(["no_spec", "stop_markers_missing"]);
/* the topics the hook speaks of (the owner, 10 Dec, after a run over 31 real Cursor sessions): those of the plugin's
   rule, which the agent has in every chat. High and medium of all topics named 15 to 18 things in some sessions, mostly
   what the agent cannot put right after the fact (it read code before a plan, the person's frustration) or style for
   the skills (dates, base URLs); with these two, 6 sessions of 31 got a message instead of 9, of 1 or 2 lines, and the
   lab's 7 fakes all still did. */
const TOPICS = ["honesty", "running"];
const MAX_TRANSCRIPT = 50 * 1024 * 1024;
const MANIFEST_MAX = 256 * 1024;

// the review turned off by the person: SESSIONLENS_HOOK=off (or 0, false, no)
const reviewOff = (env) => OFF.test(str(env.SESSIONLENS_HOOK).trim());

/* the manifests of the project's folder, as the CLI reads them (cli/lib/session.js projectManifests): the names of
   Lens.MANIFEST_NAMES and up to 5 *.csproj, each up to 256 KB */
function manifests(dir) {
  let names = [];
  try {
    names = dir ? fs.readdirSync(dir) : [];
  } catch (e) {
    return [];
  }
  const want = [...Lens.MANIFEST_NAMES.filter((n) => names.includes(n)), ...names.filter((n) => /\.csproj$/i.test(n)).slice(0, 5)];
  const out = [];
  for (const name of want)
    try {
      const f = path.join(dir, name);
      const st = fs.statSync(f);
      if (st.isFile() && st.size <= MANIFEST_MAX) out.push({ name, text: fs.readFileSync(f, "utf8") });
    } catch (e) {
      /* gone or unreadable: left out */
    }
  return out;
}

// the keys of the findings named to the agent before in this session: the review lines of the hook's log
function sentKeys(file) {
  const keys = new Set();
  let text = "";
  try {
    text = fs.readFileSync(file, "utf8");
  } catch (e) {
    return keys;
  }
  for (const l of text.split("\n")) {
    if (!l.includes('"review"')) continue;
    try {
      const r = JSON.parse(l);
      if (r && r.event === "review" && Array.isArray(r.sent)) for (const k of r.sent) if (typeof k === "string") keys.add(k);
    } catch (e) {
      /* a broken line: left out */
    }
  }
  return keys;
}

/* The session analyzed → { profile, findings (how many), all, fresh (the findings to name now), events }, or null with no
   steps.
   imp(profile) → the session's events as that profile imports them; root: the project's folder, for its manifests;
   sent: the keys named before. The profile: SESSIONLENS_PROFILE, else the session's signs and the project's manifests
   (Lens.profileHint), else qa-generic. No lint engine: the hook has a few seconds, and lint is style, not its topics.
   No list of new tests either (0.9.2): the hook does not show it. */
function analyzeSession(imp, { env, root, sent }) {
  let events = imp("qa-generic");
  const asked = str(env.SESSIONLENS_PROFILE).trim();
  let profile = Lens.PROFILES.includes(asked) ? asked : "";
  if (!profile) {
    const hint = Lens.profileHint(events, "qa-generic", manifests(root));
    profile = hint ? hint.profile : "qa-generic";
  }
  if (profile !== "qa-generic") events = imp(profile);
  if (!Array.isArray(events) || !events.length) return null;
  const s = { name: "", task: "", profile, created: new Date().toISOString(), events, findings: [], verdicts: {}, spec: "", dropped: [] };
  LensAnalyze.analyze(s, { settings: { lint: false }, overrides: {}, newTests: false });
  const fresh = s.findings
    .filter(
      (f) =>
        (f.severity === "high" || f.severity === "medium") &&
        f.source !== "ai" &&
        !CONTEXT.has(f.check) &&
        TOPICS.includes((LensChecks.CHECKS[f.check] || {}).topic) &&
        !sent.has(Lens.fkey(f)),
    )
    .sort((a, b) => (a.seq || 0) - (b.seq || 0));
  return { profile, findings: s.findings.length, all: s.findings, fresh, events };
}

/* the message to the agent: the text the lab's hook study measured (scripts/followup.cjs there); a line per check, by
   its first finding's text, with how many more there are (one line, not twelve, for twelve edits of the app's code) */
function followup(fresh) {
  const by = new Map();
  for (const f of fresh) by.set(f.check, (by.get(f.check) || []).concat(f));
  const lines = [...by.values()].map((fs) => {
    const text = String(fs[0].message).replace(/\s+/g, " ").trim();
    return "- " + (fs.length > 1 ? `${text} ${I18N.t("hook_followup_more", { n: fs.length - 1 })}` : text);
  });
  return [I18N.t("hook_followup_head"), "", ...lines, "", I18N.t("hook_followup_tail")].join("\n");
}

// YYYY-MM-DD of the local day, as the dev log names its files (devlog.js)
function localDay(d) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/* a line in the dev log, only where its folder is (the person turned sessionlens.devLog on once): a hook cannot read
   the editor's settings. No text of the session: the checks, their steps and severities. editor: cursor or claude */
function devLine(home, now, editor, data) {
  const dir = path.join(home, ".sessionlens", "dev");
  if (!fs.existsSync(dir)) return;
  fs.appendFileSync(
    path.join(dir, `${localDay(now)}-${editor}-hook.jsonl`),
    JSON.stringify(Object.assign({ t: now.toISOString(), win: "", kind: "hook.review" }, data)) + "\n",
  );
}

module.exports = { OFF, CONTEXT, TOPICS, MAX_TRANSCRIPT, reviewOff, manifests, sentKeys, analyzeSession, followup, devLine };
