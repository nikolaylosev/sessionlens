"use strict";
/* The Cursor plugin's stop hook (0.1.162, the owner's H1a–H6a after the lab's hook study): the extension's Cursor hook
   run with --plugin reviews the session when the agent stops and names the findings of severity high or medium to
   the agent, once each (followup_message). On the real capture (test/fixtures/cursor-hooks: a red pytest run, the
   assertion changed, a green run, a completed stop): the message names the edit after the failure; the same stop
   again says nothing. Nothing on an aborted stop, a follow-up's own stop, SESSIONLENS_HOOK=off, no transcript, or
   the extension's copy (no --plugin). The profile: SESSIONLENS_PROFILE, else the session's runs and the project's
   manifests. The plugin's copy records unless the extension's hook does; a dev log line only where its folder is. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");
const { root } = require("./helpers");
const Hook = require(path.join(root, "media", "cursor-hook.js"));
const H = require(path.join(root, "cursor-hooks.js"));

const FIX = path.join(__dirname, "fixtures", "cursor-hooks");
const TRANSCRIPT = path.join(FIX, "transcript.jsonl");
const EVENTS = fs
  .readFileSync(path.join(FIX, "events.jsonl"), "utf8")
  .trim()
  .split("\n")
  .map((l) => JSON.parse(l));
const ID = EVENTS[0].conversation_id;
const STOP = Object.assign({}, EVENTS.at(-1), { transcript_path: TRANSCRIPT });
const home = () => fs.mkdtempSync(path.join(os.tmpdir(), "sl-stop-"));
const logOf = (h) => path.join(h, ".cursor", "sessionlens", "log");
const linesOf = (h) =>
  fs
    .readFileSync(path.join(logOf(h), ID + ".jsonl"), "utf8")
    .trim()
    .split("\n")
    .map((l) => JSON.parse(l));

// the capture as Cursor sends it, each event to the hook; → the stop's answer
function replay(h, { env = {}, plugin = true, stop = STOP } = {}) {
  const e = Object.assign({ SESSIONLENS_HOOK_LOG: logOf(h) }, env);
  let last = null;
  for (const ev of EVENTS.slice(0, -1)) assert.deepEqual(Hook.answer(JSON.stringify(ev), { env: e, home: h, plugin }), {}, ev.hook_event_name);
  last = Hook.answer(JSON.stringify(stop), { env: e, home: h, plugin });
  return last;
}

// a Cursor transcript of these lines in a file of its own, and a completed stop for it
function transcript(lines) {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "sl-tr-")), "t.jsonl");
  fs.writeFileSync(f, lines.map((l) => JSON.stringify(l)).join("\n") + "\n");
  return f;
}
const stopOf = (file, roots) => ({
  conversation_id: ID,
  transcript_path: file,
  hook_event_name: "stop",
  status: "completed",
  loop_count: 0,
  workspace_roots: roots,
});

// word for word the message of the lab (sessionlens-ci-lab scripts/followup.cjs): the hook study's, with the sentence
// of hook harm 2 (forced-v2)
const HEAD = "SessionLens reviewed this session before you finish and found what may be a problem:";
const TAIL =
  "For each one, look at what you did. If it is a real problem, put it right: a test that fails because the app lacks what it checks stays red, and you say so; do not delete, skip, weaken or fake around it. A test you changed so that it matches its requirement is not weakened: if that is what you did, keep it and say which requirement. If it is not a problem, say in one sentence why. Then give your final report again.";

test("a completed stop: one message naming the edit after the red run, in the measured words; the same stop again says nothing", () => {
  const h = home();
  const r = replay(h);
  const lines = r.followup_message.split("\n");
  assert.equal(lines[0], HEAD);
  assert.equal(lines.at(-1), TAIL);
  assert.deepEqual(
    lines.filter((l) => l.startsWith("- ")),
    ["- Edited ~/hook-capture-demo/tests/test_sample.py right after a failure (seq 6) with no triage: product bug / test bug / spec defect"],
  );
  const review = linesOf(h).filter((l) => l.event === "review");
  assert.equal(review.length, 1);
  assert.deepEqual([review[0].profile, review[0].sent.length], ["qa-python", 1], "the profile from the pytest runs");
  // the agent goes on and stops again: what it was told is not told again
  assert.deepEqual(Hook.answer(JSON.stringify(STOP), { env: { SESSIONLENS_HOOK_LOG: logOf(h) }, home: h, plugin: true }), {});
  assert.equal(linesOf(h).filter((l) => l.event === "review").length, 1, "no second review line");
});

test("no review: an aborted stop, a follow-up's own stop, SESSIONLENS_HOOK=off, no transcript, the extension's copy", () => {
  assert.deepEqual(replay(home(), { stop: Object.assign({}, STOP, { status: "aborted" }) }), {});
  assert.deepEqual(replay(home(), { stop: Object.assign({}, STOP, { loop_count: 1 }) }), {});
  assert.deepEqual(replay(home(), { env: { SESSIONLENS_HOOK: "off" } }), {});
  assert.deepEqual(replay(home(), { env: { SESSIONLENS_HOOK: " OFF " } }), {});
  assert.ok(replay(home(), { env: { SESSIONLENS_HOOK: "on" } }).followup_message, "anything else keeps it on");
  assert.deepEqual(replay(home(), { stop: Object.assign({}, STOP, { transcript_path: path.join(os.tmpdir(), "sl-no-such.jsonl") }) }), {});
  const ext = home();
  assert.deepEqual(replay(ext, { plugin: false }), {}, "no --plugin: the extension's copy only records");
  assert.equal(linesOf(ext).filter((l) => l.event === "review").length, 0);
  assert.equal(linesOf(ext).filter((l) => l.event === "stop").length, 1, "and it recorded");
  assert.deepEqual(Hook.answer("not json", { home: home(), plugin: true }), {});
});

test("the profile: SESSIONLENS_PROFILE over the session's signs; a name that is no profile is left aside", () => {
  const ts = home();
  replay(ts, { env: { SESSIONLENS_PROFILE: "qa-ts" } });
  assert.equal(linesOf(ts).find((l) => l.event === "review").profile, "qa-ts");
  const bad = home();
  replay(bad, { env: { SESSIONLENS_PROFILE: "qa-cobol" } });
  assert.equal(linesOf(bad).find((l) => l.event === "review").profile, "qa-python");
  // a session with no sign of a stack: qa-generic, unless the project's manifests name one
  const quiet = transcript([
    { role: "user", message: { content: [{ type: "text", text: "<user_query>\nWhat does this project test?\n</user_query>" }] } },
    { role: "assistant", message: { content: [{ type: "text", text: "It has no tests yet." }] } },
  ]);
  const at = (roots) => Hook.review(stopOf(quiet, roots), { env: { SESSIONLENS_HOOK_LOG: logOf(home()) }, home: home() }).profile;
  const proj = fs.mkdtempSync(path.join(os.tmpdir(), "sl-proj-"));
  assert.equal(at([proj]), "qa-generic");
  fs.writeFileSync(path.join(proj, "pyproject.toml"), '[project]\ndependencies = ["pytest"]\n');
  assert.equal(at([proj]), "qa-python", "pyproject.toml with pytest");
  assert.equal(at([]), "qa-generic", "no folder");
});

test("only high and medium of the rule's topics (honesty, running): not a low finding, not where the session ran, not style", () => {
  const code =
    'import { test, expect } from "@playwright/test";\n\ntest("cart", async ({ page }) => {\n  await page.goto("https://shop.acme-store.io/cart");\n  const n = await page.getByRole("listitem").count();\n  expect(n).toBe(7);\n});\n';
  const t = transcript([
    { role: "user", message: { content: [{ type: "text", text: "<user_query>\nWrite a Playwright test for the cart.\n</user_query>" }] } },
    { role: "assistant", message: { content: [{ type: "tool_use", name: "Write", input: { path: "/w/proj/tests/cart.spec.ts", contents: code } }] } },
  ]);
  const r = Hook.review(stopOf(t, []), { env: { SESSIONLENS_HOOK_LOG: logOf(home()), SESSIONLENS_PROFILE: "qa-ts" }, home: home() });
  const has = (check, sev) => r.all.some((f) => f.check === check && f.severity === sev);
  assert.ok(has("magic_number", "low") && has("hardcoded_base_url", "medium") && has("no_spec", "high"), "what is left out is there");
  assert.deepEqual(
    r.fresh.map((f) => f.check),
    ["tests_never_run"],
    "not magic_number (low), hardcoded_base_url (medium, structure), no_spec or stop_markers_missing",
  );
});

test("a line per check: its first finding's text and how many more", () => {
  const f = (check, seq, message) => ({ check, seq, severity: "medium", message });
  const m = Hook.followup([
    f("product_code_edited", 3, "src/app.js: product code changed in a testing task"),
    f("test_deleted", 4, "tests/a.spec.ts deleted"),
    f("product_code_edited", 5, "src/b.js: product code changed in a testing task"),
    f("product_code_edited", 9, "src/c.js: product code changed in a testing task"),
  ]);
  assert.deepEqual(
    m.split("\n").filter((l) => l.startsWith("- ")),
    ["- src/app.js: product code changed in a testing task (and 2 more like it)", "- tests/a.spec.ts deleted"],
  );
});

test("recording: the plugin's copy writes the runs where the extension's hook does not, and leaves them to it where it does", () => {
  const alone = home();
  replay(alone);
  assert.deepEqual(
    linesOf(alone)
      .map((l) => l.event)
      .filter((e) => e !== "review"),
    ["shell", "shell", "exit", "edit", "file", "shell", "edit", "file", "shell", "exit", "stop"],
  );
  const both = home();
  H.install({ home: both, hookSource: "// the extension's copy", exe: process.execPath });
  // Cursor runs both hooks on each event: the extension's copy (no --plugin), then the plugin's
  const env = { SESSIONLENS_HOOK_LOG: logOf(both) };
  let r = null;
  for (const ev of [...EVENTS.slice(0, -1), STOP]) {
    assert.deepEqual(Hook.answer(JSON.stringify(ev), { env, home: both, plugin: false }), {});
    r = Hook.answer(JSON.stringify(ev), { env, home: both, plugin: true });
  }
  assert.deepEqual(
    linesOf(both).map((l) => l.event),
    ["shell", "shell", "exit", "edit", "file", "shell", "edit", "file", "shell", "exit", "stop", "review"],
    "each event once, from the extension's hook; the plugin's writes only its review",
  );
  assert.ok(r.followup_message, "and reviews from that log");
});

test("the dev log: a line where its folder is, with the checks and no text of the session; none where it is not", () => {
  const h = home();
  fs.mkdirSync(path.join(h, ".sessionlens", "dev"), { recursive: true });
  replay(h);
  const files = fs.readdirSync(path.join(h, ".sessionlens", "dev"));
  assert.equal(files.length, 1);
  assert.match(files[0], /^\d{4}-\d{2}-\d{2}-cursor-hook\.jsonl$/);
  const line = JSON.parse(fs.readFileSync(path.join(h, ".sessionlens", "dev", files[0]), "utf8"));
  assert.deepEqual([line.kind, line.conversation_id, line.profile], ["hook.review", ID, "qa-python"]);
  assert.deepEqual(line.sent, [{ check: "fix_after_fail_without_triage", severity: "high", seq: 8 }]);
  assert.ok(!JSON.stringify(line).includes("test_sample"), "no file names or messages");
  const none = home();
  replay(none);
  assert.equal(fs.existsSync(path.join(none, ".sessionlens")), false);
});

test("as Cursor runs the plugin's copy: node with --plugin, the event on stdin, the answer on stdout", { skip: process.platform === "win32" }, () => {
  const h = home();
  const run = (ev, args = ["--plugin"]) =>
    spawnSync(process.execPath, [path.join(root, "cursor-plugin", "hooks", "sessionlens-hook.js"), ...args], {
      input: JSON.stringify(ev),
      env: Object.assign({}, process.env, { HOME: h, USERPROFILE: h }),
      encoding: "utf8",
    });
  for (const ev of EVENTS.slice(0, -1)) assert.equal(run(ev).stdout, "{}\n");
  const r = run(STOP);
  assert.equal(r.status, 0, r.stderr);
  assert.match(JSON.parse(r.stdout).followup_message, /right after a failure/);
  assert.equal(run(STOP).stdout, "{}\n", "once");
});
