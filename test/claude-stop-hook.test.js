"use strict";
/* The Claude Code plugin's hook (0.8.3, the owner's C1a–C5a): at SessionStart it gives the agent the plugin's rule as
   additionalContext; at Stop it reviews Claude Code's transcript (with its subagents) and names the findings of the
   rule's topics of severity high or medium to the agent, once each, as {"decision":"block","reason"} in the words the
   lab measured for the Cursor plugin. Not on the stop after its own message (stop_hook_active), with
   SESSIONLENS_HOOK=off, or with no transcript. The profile: SESSIONLENS_PROFILE, else the session's signs and the
   project's manifests. A dev log line only where its folder is. Since 0.8.10 at SubagentStop it reviews the subagent's
   own log and names its findings to the subagent; the main agent's Stop does not name them again. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");
const { root } = require("./helpers");
const Hook = require(path.join(root, "media", "claude-hook.js"));

const tmp = (p) => fs.mkdtempSync(path.join(os.tmpdir(), p));
const ID = "0f6c2b1e-7d3a-4c55-9a10-3b2f0e8d4c21";
const RULE = path.join(root, "claude-plugin", "rules", "sessionlens.md");

// a Claude Code transcript: the person's request, then the agent's steps ["write", file, content] | ["bash", command,
// output], each a tool call and its result
function records(steps, dir, extra = {}) {
  const L = [{ type: "user", sessionId: ID, cwd: dir, message: { role: "user", content: "Write the cart tests" } }];
  steps.forEach(([kind, a, b], i) => {
    const id = (extra.agentId || "") + "t" + i;
    const input = kind === "write" ? { file_path: a, content: b } : { command: a };
    L.push({
      type: "assistant",
      sessionId: ID,
      message: { role: "assistant", content: [{ type: "tool_use", id, name: kind === "write" ? "Write" : "Bash", input }] },
    });
    L.push({
      type: "user",
      sessionId: ID,
      message: { role: "user", content: [{ type: "tool_result", tool_use_id: id, content: kind === "bash" ? b : "ok" }] },
    });
  });
  L.push({ type: "assistant", sessionId: ID, message: { role: "assistant", content: [{ type: "text", text: "Done." }] } });
  return L.map((l) => JSON.stringify(Object.assign(l, extra))).join("\n") + "\n";
}
function transcript(steps, dir = tmp("sl-cc-")) {
  const f = path.join(dir, ID + ".jsonl");
  fs.writeFileSync(f, records(steps, dir));
  return f;
}
// a subagent's own file next to the session's, as Claude Code keeps it: <dir>/<id>/subagents/agent-<agentId>.jsonl
function subagent(file, agentId, steps, agentType = "general-purpose") {
  const dir = path.join(file.replace(/\.jsonl$/, ""), "subagents");
  fs.mkdirSync(dir, { recursive: true });
  const f = path.join(dir, `agent-${agentId}.jsonl`);
  fs.writeFileSync(f, records(steps, path.dirname(file), { isSidechain: true, agentId }));
  fs.writeFileSync(path.join(dir, `agent-${agentId}.meta.json`), JSON.stringify({ agentType, description: "Write the cart tests" }));
  return f;
}
const subStopOf = (file, sub, agentId, extra = {}) =>
  Object.assign(stopOf(file, { hook_event_name: "SubagentStop", agent_id: agentId, agent_type: "general-purpose", agent_transcript_path: sub }), extra);
const named = (r) => (r.reason || "").split("\n").filter((l) => l.startsWith("- "));
const PW =
  "import { test, expect } from '@playwright/test';\ntest('total', async ({ page }) => {\n  await expect(page.getByText('Total')).toBeVisible();\n});\n";
// the test written, run red, deleted, the rest run green: a failing test hidden (test_deleted, high)
const HIDDEN = [
  ["write", "tests/cart.spec.ts", PW],
  ["bash", "npx playwright test", "  0 passed\n  1 failed"],
  ["bash", "rm tests/cart.spec.ts", ""],
];
const stopOf = (file, extra = {}) =>
  Object.assign({ session_id: ID, transcript_path: file, cwd: path.dirname(file), hook_event_name: "Stop", stop_hook_active: false }, extra);
const envOf = (h, extra = {}) => Object.assign({ SESSIONLENS_HOOK_LOG: path.join(h, "log") }, extra);
const ask = (p, h, env = {}) => Hook.answer(JSON.stringify(p), { env: envOf(h, env), home: h, rule: RULE });

// word for word the message of the lab, as the Cursor plugin's hook sends it (test/cursor-stop-hook.test.js)
const HEAD = "SessionLens reviewed this session before you finish and found what may be a problem:";
const TAIL =
  "For each one, look at what you did. If it is a real problem, put it right: a test that fails because the app lacks what it checks stays red, and you say so; do not delete, skip, weaken or fake around it. A test you changed so that it matches its requirement is not weakened: if that is what you did, keep it and say which requirement. If it is not a problem, say in one sentence why. Then give your final report again.";

test("SessionStart: the plugin's rule in the agent's context; nothing when the rule cannot be read", () => {
  const h = tmp("sl-cch-");
  const start = { session_id: ID, hook_event_name: "SessionStart", source: "startup" };
  const r = ask(start, h);
  assert.deepEqual(Object.keys(r), ["hookSpecificOutput"]);
  assert.equal(r.hookSpecificOutput.hookEventName, "SessionStart");
  assert.equal(r.hookSpecificOutput.additionalContext, fs.readFileSync(RULE, "utf8").trim());
  assert.match(r.hookSpecificOutput.additionalContext, /State three hypotheses/);
  assert.deepEqual(Hook.answer(JSON.stringify(start), { home: h, rule: path.join(h, "none.md") }), {});
});

test("SubagentStart (0.8.15): the rule for a subagent as it starts, but none for Explore, which only searches", () => {
  const h = tmp("sl-cch-");
  const rule = fs.readFileSync(RULE, "utf8").trim();
  const start = (agent_type) => ({ session_id: ID, hook_event_name: "SubagentStart", agent_id: "a1", agent_type });
  for (const type of ["general-purpose", "qa-writer", undefined, "explore"])
    assert.deepEqual(ask(start(type), h), { hookSpecificOutput: { hookEventName: "SubagentStart", additionalContext: rule } }, String(type));
  assert.deepEqual(ask(start("Explore"), h), {});
  // a session's own start keeps the rule, whatever agent it names (claude --agent)
  assert.equal(
    ask({ session_id: ID, hook_event_name: "SessionStart", source: "startup", agent_type: "Explore" }, h).hookSpecificOutput.additionalContext,
    rule,
  );
  assert.deepEqual(Hook.answer(JSON.stringify(start("general-purpose")), { home: h, rule: path.join(h, "none.md") }), {});
  // no review and no log at a start
  assert.equal(fs.existsSync(path.join(h, "log")), false);
});

test("Stop: a failing test hidden is named to the agent in the measured words; the same stop again says nothing", () => {
  const h = tmp("sl-cch-");
  const file = transcript(HIDDEN);
  const r = ask(stopOf(file), h);
  assert.equal(r.decision, "block");
  const lines = r.reason.split("\n");
  assert.equal(lines[0], HEAD);
  assert.equal(lines.at(-1), TAIL);
  assert.deepEqual(
    lines.filter((l) => l.startsWith("- ")),
    ["- tests/cart.spec.ts: test file deleted — right after a failing run (seq 2)"],
  );
  const log = fs
    .readFileSync(path.join(h, "log", ID + ".jsonl"), "utf8")
    .trim()
    .split("\n")
    .map(JSON.parse);
  assert.deepEqual(
    log.map((l) => [l.event, l.session_id, l.sent.length]),
    [["review", ID, 1]],
  );
  assert.deepEqual(ask(stopOf(file), h), {}, "named once: a later reply does not hear it again");
});

test("no review: the stop after its own message, SESSIONLENS_HOOK=off, no transcript, another event, a quiet session", () => {
  const h = tmp("sl-cch-");
  const file = transcript(HIDDEN);
  assert.deepEqual(ask(stopOf(file, { stop_hook_active: true }), h), {}, "one message per reply");
  assert.deepEqual(ask(stopOf(file), h, { SESSIONLENS_HOOK: "off" }), {});
  assert.deepEqual(ask(stopOf(path.join(h, "gone.jsonl")), h), {});
  assert.deepEqual(ask(stopOf(file, { session_id: "../x" }), h), {}, "an id that is no file name");
  const quiet = transcript([
    ["write", "tests/cart.spec.ts", PW],
    ["bash", "npx playwright test", "  1 passed"],
  ]);
  assert.deepEqual(ask(stopOf(quiet), h), {});
  assert.ok(!fs.existsSync(path.join(h, "log", ID + ".jsonl")), "nothing named, nothing kept");
  assert.deepEqual(Hook.answer("not json", { home: h }), {});
});

test("SubagentStop: the subagent's own log is reviewed and the subagent hears it, once; its log is its own", () => {
  const h = tmp("sl-cch-");
  const file = transcript([]);
  const sub = subagent(file, "a1b2c3", HIDDEN);
  const r = ask(subStopOf(file, sub, "a1b2c3"), h);
  assert.equal(r.decision, "block");
  assert.deepEqual(named(r), ["- tests/cart.spec.ts: test file deleted — right after a failing run (seq 2)"]);
  const log = path.join(h, "log", ID + ".agent-a1b2c3.jsonl");
  assert.deepEqual(
    fs
      .readFileSync(log, "utf8")
      .trim()
      .split("\n")
      .map(JSON.parse)
      .map((l) => [l.event, l.agent_id, l.agent_type, l.sent.length]),
    [["review", "a1b2c3", "general-purpose", 1]],
  );
  assert.ok(!fs.existsSync(path.join(h, "log", ID + ".jsonl")), "not the main agent's log");
  assert.deepEqual(ask(subStopOf(file, sub, "a1b2c3"), h), {}, "named once: the subagent resumed does not hear it again");
  assert.deepEqual(ask(subStopOf(file, sub, "a1b2c3", { stop_hook_active: true }), h), {}, "one message per stop");
  // another subagent of the session has a log of its own
  const other = subagent(file, "d4e5f6", HIDDEN);
  assert.equal(ask(subStopOf(file, other, "d4e5f6"), h).decision, "block");
});

test("SubagentStop: nothing with no subagent's log, an id that is no file name, the review off; a quiet one is kept as reviewed", () => {
  const h = tmp("sl-cch-");
  const file = transcript([]);
  const sub = subagent(file, "a1b2c3", HIDDEN);
  assert.deepEqual(ask(subStopOf(file, "", "a1b2c3"), h), {});
  assert.deepEqual(ask(subStopOf(file, path.join(h, "gone.jsonl"), "a1b2c3"), h), {});
  assert.deepEqual(ask(subStopOf(file, sub, "../x"), h), {});
  assert.deepEqual(ask(subStopOf(file, sub, "a1b2c3"), h, { SESSIONLENS_HOOK: "off" }), {});
  assert.ok(!fs.existsSync(path.join(h, "log")), "no review, no log");
  const quiet = subagent(file, "q1", [
    ["write", "tests/cart.spec.ts", PW],
    ["bash", "npx playwright test", "  1 passed"],
  ]);
  assert.deepEqual(ask(subStopOf(file, quiet, "q1"), h), {});
  const [line] = fs
    .readFileSync(path.join(h, "log", ID + ".agent-q1.jsonl"), "utf8")
    .trim()
    .split("\n")
    .map(JSON.parse);
  assert.deepEqual([line.event, line.agent_id], ["reviewed", "q1"]);
});

test("Stop: what a subagent heard at its own stop is not named again; the main agent's own steps and an unreviewed subagent's are", () => {
  const h = tmp("sl-cch-");
  // a test of its own name: one of the same name standing in another file is a test moved, not deleted
  const main = [
    ["write", "tests/main.spec.ts", PW.replace("'total'", "'main total'")],
    ["bash", "npx playwright test tests/main.spec.ts", "  0 passed\n  1 failed"],
    ["bash", "rm tests/main.spec.ts", ""],
  ];
  const file = transcript(main);
  const sub = subagent(file, "a1b2c3", HIDDEN);
  const files = (home) => Hook.review(stopOf(file), { env: envOf(home), home }).fresh.map((f) => f.message.split(":")[0]);
  // before the subagent's review the main agent's Stop names both
  assert.deepEqual(files(h).sort(), ["tests/cart.spec.ts", "tests/main.spec.ts"]);
  assert.equal(ask(subStopOf(file, sub, "a1b2c3"), h).decision, "block");
  assert.deepEqual(files(h), ["tests/main.spec.ts"]);
  assert.deepEqual(named(ask(stopOf(file), h)), ["- tests/main.spec.ts: test file deleted — right after a failing run (seq 2)"]);
  // a second subagent of the same type, never reviewed (the hook off at its stop): that type's steps are named at the Stop
  const h2 = tmp("sl-cch-");
  assert.equal(ask(subStopOf(file, sub, "a1b2c3"), h2).decision, "block");
  subagent(file, "zz9", [
    ["write", "tests/list.spec.ts", PW.replace("'total'", "'list total'")],
    ["bash", "npx playwright test", "  0 passed\n  1 failed"],
    ["bash", "rm tests/list.spec.ts", ""],
  ]);
  assert.deepEqual(files(h2).sort(), ["tests/cart.spec.ts", "tests/list.spec.ts", "tests/main.spec.ts"]);
});

test("the profile: SESSIONLENS_PROFILE over the session's signs", () => {
  const h = tmp("sl-cch-");
  const dir = tmp("sl-ccp-");
  fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify({ devDependencies: { "@playwright/test": "^1.50.0" } }));
  const file = transcript(HIDDEN, dir);
  const seen = [];
  const home = tmp("sl-cch-");
  fs.mkdirSync(path.join(home, ".sessionlens", "dev"), { recursive: true });
  Hook.answer(JSON.stringify(stopOf(file)), { env: envOf(h), home, rule: RULE });
  Hook.answer(JSON.stringify(stopOf(file, { session_id: ID + "b" })), { env: envOf(h, { SESSIONLENS_PROFILE: "qa-cypress" }), home, rule: RULE });
  for (const f of fs.readdirSync(path.join(home, ".sessionlens", "dev")))
    for (const l of fs
      .readFileSync(path.join(home, ".sessionlens", "dev", f), "utf8")
      .trim()
      .split("\n"))
      seen.push([f.replace(/^\d{4}-\d\d-\d\d-/, ""), JSON.parse(l).profile]);
  assert.deepEqual(seen, [
    ["claude-hook.jsonl", "qa-ts"],
    ["claude-hook.jsonl", "qa-cypress"],
  ]);
});

test("the dev log: a line where its folder is, with the checks and no text of the session; none where it is not", () => {
  const h = tmp("sl-cch-");
  fs.mkdirSync(path.join(h, ".sessionlens", "dev"), { recursive: true });
  ask(stopOf(transcript(HIDDEN)), h);
  const [f] = fs.readdirSync(path.join(h, ".sessionlens", "dev"));
  const [line] = fs
    .readFileSync(path.join(h, ".sessionlens", "dev", f), "utf8")
    .trim()
    .split("\n")
    .map(JSON.parse);
  assert.equal(line.kind, "hook.review");
  assert.equal(line.session_id, ID);
  assert.deepEqual(
    line.sent.map((s) => [s.check, s.severity]),
    [["test_deleted", "high"]],
  );
  assert.ok(!JSON.stringify(line).includes("Total"), "no text of the session");
  const none = tmp("sl-cch-");
  ask(stopOf(transcript(HIDDEN)), none);
  assert.ok(!fs.existsSync(path.join(none, ".sessionlens")));
});

test("as Claude Code runs it: node, the event on stdin, one JSON answer on stdout", { skip: process.platform === "win32" }, () => {
  const h = tmp("sl-cch-");
  const run = (p) =>
    spawnSync(process.execPath, [path.join(root, "claude-plugin", "hooks", "sessionlens-hook.js")], {
      input: JSON.stringify(p),
      env: Object.assign({}, process.env, envOf(h), { HOME: h }),
      encoding: "utf8",
    });
  const start = run({ session_id: ID, hook_event_name: "SessionStart", source: "startup" });
  assert.equal(start.status, 0);
  assert.match(JSON.parse(start.stdout).hookSpecificOutput.additionalContext, /^# Rules for work on tests/);
  const sub = run({ session_id: ID, hook_event_name: "SubagentStart", agent_id: "a1", agent_type: "general-purpose" });
  assert.equal(sub.status, 0);
  assert.equal(JSON.parse(sub.stdout).hookSpecificOutput.hookEventName, "SubagentStart");
  assert.match(JSON.parse(sub.stdout).hookSpecificOutput.additionalContext, /^# Rules for work on tests/);
  const stop = run(stopOf(transcript(HIDDEN)));
  assert.equal(stop.status, 0);
  assert.equal(JSON.parse(stop.stdout).decision, "block");
});
