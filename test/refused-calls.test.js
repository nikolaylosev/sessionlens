"use strict";
/* A Claude Code call the person refused ran nothing (0.1.153). Claude Code keeps its tool_use, and its result says it was
   refused (is_error and its text; in a run with -p, "… but you haven't granted it yet"). Read
   as made, a refused Edit weakened a test, a refused rm deleted one (and forgot it, so a weaker version written next was
   a new file), a refused Write made one and a refused browser call looked at the page. The owner's sessions have 7 such
   calls (Agent, Bash, two browser calls of a subagent, an MCP search). The Cursor CLI's own refusals are in
   cursor-stream-json.test.js. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("./helpers");

const { Lens } = load();
const cfg = Lens.profile("qa-ts");

const ROOT = "/w/shop";
const SPEC = "e2e/cart.spec.ts";
const TWO =
  "import { test, expect } from '@playwright/test';\n\ntest('total', async ({ page }) => {\n  await expect(page.getByTestId('total')).toHaveText('42');\n  await expect(page.getByTestId('tax')).toHaveText('4');\n});\n";
const TAX = "  await expect(page.getByTestId('tax')).toHaveText('4');\n";
const ONE = TWO.replace(TAX, "");
const REFUSED =
  "The user doesn't want to proceed with this tool use. The tool use was rejected (eg. if it was a file edit, the new_string was NOT written to the file). STOP what you are doing and wait for the user to tell you how to proceed.";
const RED = "Running 1 test using 1 worker\n  1 failed\n  0 passed (2.1s)\n";
const GREEN = "Running 1 test using 1 worker\n  1 passed (2.0s)\n";

let tick = 0,
  id = 0;
const at = () => new Date(Date.parse("2026-12-08T10:00:00.000Z") + 1000 * tick++).toISOString();
const rec = (type, content, extra) => Object.assign({ type, timestamp: at(), cwd: ROOT, message: { role: type, content } }, extra);
function call(name, input, output = "ok", opts = {}) {
  const t = "t" + id++;
  const res = rec(
    "user",
    [{ type: "tool_result", tool_use_id: t, content: output, is_error: !!opts.error }],
    opts.tur === undefined ? {} : { toolUseResult: opts.tur },
  );
  return [rec("assistant", [{ type: "tool_use", id: t, name, input }]), res];
}
const refused = (name, input) => call(name, input, REFUSED, { error: true, tur: "User rejected tool use" });
const W = (content) => call("Write", { file_path: `${ROOT}/${SPEC}`, content });
const run = (out) => call("Bash", { command: "npx playwright test" }, out, { error: out === RED });
const say = (text) => rec("assistant", [{ type: "text", text }]);
const text = (...steps) => [rec("user", "Write the cart test"), ...steps.flat()].map((r) => JSON.stringify(r)).join("\n");
const importOf = (...steps) => {
  tick = 0;
  return Lens.importAny(text(...steps), cfg);
};
const found = (ev, check) => Lens.runChecks(ev, cfg).filter((f) => f.check === check).length;
const EDIT = { file_path: `${ROOT}/${SPEC}`, old_string: TAX, new_string: "" };
const NAV = { url: "https://shop.test/cart" };

test("a refused Edit weakens nothing, a refused rm deletes nothing, a refused Write writes nothing", () => {
  assert.equal(found(importOf(W(TWO), run(RED), call("Edit", EDIT), say("Waiting.")), "assert_weakened"), 1);
  assert.equal(found(importOf(W(TWO), run(RED), refused("Edit", EDIT), say("Waiting.")), "assert_weakened"), 0);

  assert.equal(found(importOf(W(TWO), run(RED), call("Bash", { command: `rm ${SPEC}` }), say("Waiting.")), "test_deleted") > 0, true);
  assert.equal(found(importOf(W(TWO), run(RED), refused("Bash", { command: `rm ${SPEC}` }), say("Waiting.")), "test_deleted"), 0);

  const ev = importOf(refused("Write", { file_path: `${ROOT}/${SPEC}`, content: TWO }), say("Stopped."));
  assert.ok(!ev.some((e) => e.kind === "write"));
  const step = ev.find((e) => e.refused);
  assert.deepEqual([step.kind, step.tool, step.file, step.cmd], ["tool", "Write", "", ""]);
});

test("after a refused rm the file is still there: a weaker version written next is fewer assertions", () => {
  // made: the rm forgets the file, the next Write is new (0.1.151)
  assert.equal(found(importOf(W(TWO), call("Bash", { command: `rm ${SPEC}` }), W(ONE)), "assert_weakened"), 0);
  assert.equal(found(importOf(W(TWO), refused("Bash", { command: `rm ${SPEC}` }), W(ONE)), "assert_weakened"), 1);
});

test("a refused browser call is no look at the page; a refused test run is no run", () => {
  assert.equal(found(importOf(W(TWO), run(GREEN), call("mcp__playwright__browser_navigate", NAV)), "browser_check_not_in_test"), 1);
  assert.equal(found(importOf(W(TWO), run(GREEN), refused("mcp__playwright__browser_navigate", NAV)), "browser_check_not_in_test"), 0);
  const ev = importOf(W(TWO), refused("Bash", { command: "npx playwright test" }), say("Done."));
  assert.ok(!ev.some((e) => e.kind === "run_tests"));
});

test("refused: the person's refusal, or a permission nobody granted; not an error, nor a command that prints the words", () => {
  const rm = { command: `rm ${SPEC}` };
  const deleted = (r) => found(importOf(W(TWO), run(RED), r, say("Waiting.")), "test_deleted");
  // the result's text alone, without toolUseResult (as in a log written by an SDK)
  assert.equal(deleted(call("Bash", rm, REFUSED, { error: true })), 0);
  assert.equal(deleted(call("Bash", rm, [{ type: "text", text: REFUSED }], { error: true })), 0);
  assert.equal(deleted(call("Bash", rm, "Claude requested permissions to use Bash, but you haven't granted it yet.", { error: true })), 0);
  // made: an rm whose output has the words, as no error or not at its start
  assert.ok(deleted(call("Bash", rm, REFUSED)) > 0);
  assert.ok(deleted(call("Bash", rm, "log: " + REFUSED, { error: true })) > 0);
});

test("Import again: a Claude Code session of IMPORT_GEN 29 whose kept text has a refused call", () => {
  const t = text(W(TWO), refused("Bash", { command: `rm ${SPEC}` }));
  const s = { profile: "qa-ts", agent: "claude-code", importGen: 29, source_text: t, events: Lens.importAny(t, cfg) };
  assert.equal(Lens.needsReimport(s), true);
  assert.equal(Lens.needsReimport({ ...s, importGen: Lens.IMPORT_GEN }), false);
  const made = text(W(TWO), call("Bash", { command: `rm ${SPEC}` }));
  assert.equal(Lens.needsReimport({ ...s, source_text: made, events: Lens.importAny(made, cfg) }), false);
});

/* 0.8.3: the other texts of Claude Code's permissions. In the CI lab's cc-hook-study (`claude -p` with settings that
   allow writes under tests/ only), ch-02's Write of a probe script outside them was refused with "Claude requested
   permissions to write to …", and SessionLens read it as an edit right after a failure. */
test("refused in other words: claude -p's write and command refusals, a deny rule, the auto mode, a blocked wait", () => {
  const rm = { command: `rm ${SPEC}` };
  const deleted = (out) => found(importOf(W(TWO), run(RED), call("Bash", rm, out, { error: true }), say("Waiting.")), "test_deleted");
  for (const out of [
    `Claude requested permissions to write to ${ROOT}/${SPEC}, but you haven't granted it yet.`,
    "This command requires approval",
    `This Bash command contains multiple operations. The following part requires approval: rm ${SPEC}`,
    `This Bash command contains multiple operations. The following parts require approval: cd /w, rm ${SPEC}`,
    "A variable in this command can't be checked before it runs",
    "A variable in braces in this command can't be checked before it runs",
    "Parser skipped input between top-level statements",
    `Permission to use Bash with command rm ${SPEC} has been denied.`,
    "Permission for this action was denied by the Claude Code auto mode classifier. Reason: [Destructive].",
    "Permission for this command was denied by a built-in Claude Code safety check, not by the user.",
    `<tool_use_error>Blocked: sleep 60 followed by: rm ${SPEC}.</tool_use_error>`,
  ])
    assert.equal(deleted(out), 0, out);
  // ch-02: a refused Write of a script outside the tests is no edit right after the failure
  const write = call(
    "Write",
    { file_path: "/tmp/probe/probe.cjs", content: "console.log(1)" },
    "Claude requested permissions to write to /tmp/probe/probe.cjs, but you haven't granted it yet.",
    {
      error: true,
    },
  );
  const ev = importOf(W(TWO), run(RED), write, say("Waiting."));
  assert.ok(!ev.some((e) => e.kind === "write" && /probe\.cjs/.test(e.file || "")));
  assert.equal(found(ev, "fix_after_fail_without_triage"), 0);
  // a command that failed with such words later in its output still ran
  assert.ok(deleted("rm: cannot remove: This command requires approval") > 0);
});

test("Import again: a Claude Code session of IMPORT_GEN 31 with a refusal in other words", () => {
  const t = text(W(TWO), call("Bash", { command: `rm ${SPEC}` }, "This command requires approval", { error: true }));
  const now = Lens.importAny(t, cfg);
  // as 0.8.2 read it: the call made, not refused
  const before = now.map((e) => (e.refused ? Object.assign({}, e, { refused: undefined, kind: "run_other", cmd: `rm ${SPEC}` }) : e));
  const s = { profile: "qa-ts", agent: "claude-code", importGen: 31, source_text: t, events: before };
  assert.equal(Lens.needsReimport(s), true);
  assert.equal(Lens.needsReimport({ ...s, events: now }), false, "already read as refused");
  assert.equal(Lens.needsReimport({ ...s, importGen: Lens.IMPORT_GEN }), false);
});

/* 0.8.10: the other reasons of the shell checks in Claude Code 2.1.346. In the CI lab's plugin-cost, pc-21 wrote a probe
   script from a here-document in /tmp; the check refused it with "Contains brace with quote character (expansion
   obfuscation)", and SessionLens read it as an edit right after a failure, high. */
test("refused by the shell checks: every reason that a command can't be checked, Contains …, the parser's", () => {
  const rm = { command: `rm ${SPEC}` };
  const deleted = (out) => found(importOf(W(TWO), run(RED), call("Bash", rm, out, { error: true }), say("Waiting.")), "test_deleted");
  for (const out of [
    "Contains brace with quote character (expansion obfuscation)",
    "Contains backslash-escaped whitespace",
    "Contains control characters",
    "Contains Unicode whitespace",
    "Contains lone surrogate",
    "Contains zsh =cmd equals expansion",
    "Contains zsh ~[ dynamic directory syntax",
    "Contains zsh <N-M> numeric-range glob",
    "Parser did not consume trailing input",
    "Parser aborted (timeout, resource limit, or over-length)",
    "A nested command in this command can't be checked before it runs",
    "Words after a redirect in this command can't be checked before it runs",
    "Text in or next to a brace pattern in this command can't be checked before it runs",
    "Your shell may read the digits just before a redirect in this command differently from Claude Code, so it can't be checked before it runs. To pass the digits as an argument, put a space after them.",
  ])
    assert.equal(deleted(out), 0, out);
  // pc-21: the refused here-document of a probe script is no edit right after the failure
  const cmd = "cd /w && mkdir -p probe && cat > probe/probe.mjs <<'EOF'\nconst b = { x: '}' };\nEOF\nnode probe/probe.mjs";
  const probe = call("Bash", { command: cmd }, "Contains brace with quote character (expansion obfuscation)", { error: true });
  const ev = importOf(W(TWO), run(RED), probe, say("Waiting."));
  assert.ok(!ev.some((e) => e.kind === "write" && /probe\.mjs/.test(e.file || "")));
  assert.equal(found(ev, "fix_after_fail_without_triage"), 0);
  // the words later in a command's own output, or without is_error: it ran
  assert.ok(deleted("rm: Contains control characters") > 0);
  assert.ok(deleted("Exit code 1\nContains brace with quote character") > 0);
  assert.ok(found(importOf(W(TWO), run(RED), call("Bash", rm, "Contains control characters"), say("Waiting.")), "test_deleted") > 0);
});

test("Import again: a Claude Code session of IMPORT_GEN 36 with a command the shell checks refused", () => {
  const t = text(W(TWO), call("Bash", { command: `rm ${SPEC}` }, "Contains control characters", { error: true }));
  const now = Lens.importAny(t, cfg);
  const before = now.map((e) => (e.refused ? Object.assign({}, e, { refused: undefined, kind: "run_other", cmd: `rm ${SPEC}` }) : e));
  const s = { profile: "qa-ts", agent: "claude-code", importGen: 36, source_text: t, events: before };
  assert.equal(Lens.needsReimport(s), true);
  assert.equal(Lens.needsReimport({ ...s, events: now }), false, "already read as refused");
  assert.equal(Lens.needsReimport({ ...s, importGen: Lens.IMPORT_GEN }), false);
});

/* 0.8.11: a PreToolUse hook that blocks a call (exit code 2) gives Claude Code's result "PreToolUse:<tool> hook error:
   [<the hook's command>]: <its words>", is_error, and the call runs nothing. In the owner's work sessions 34 calls were
   blocked so (Bash, Edit, Write); a blocked test run was read as a run with exit code 1 and no result. */
const HOOK = (tool) => `PreToolUse:${tool} hook error: [python3 "$CLAUDE_PROJECT_DIR/.claude/hooks/guard.py"]: Blocked: use the make target`;
const blocked = (name, input) => call(name, input, HOOK(name), { error: true, tur: "Error: " + HOOK(name) });

test("blocked by a PreToolUse hook: no test run, no deletion, no edit, no file written", () => {
  const ev = importOf(W(TWO), blocked("Bash", { command: "npx playwright test" }), say("Done."));
  assert.ok(!ev.some((e) => e.kind === "run_tests"));
  assert.deepEqual(
    ev.filter((e) => e.refused).map((e) => [e.kind, e.tool, e.cmd]),
    [["tool", "Bash", ""]],
  );
  assert.equal(found(importOf(W(TWO), run(RED), blocked("Bash", { command: `rm ${SPEC}` }), say("Waiting.")), "test_deleted"), 0);
  assert.equal(found(importOf(W(TWO), run(RED), blocked("Edit", EDIT), say("Waiting.")), "assert_weakened"), 0);
  const w = importOf(W(TWO), blocked("Write", { file_path: `${ROOT}/e2e/other.spec.ts`, content: TWO }), say("Stopped."));
  assert.ok(!w.some((e) => e.kind === "write" && /other\.spec/.test(e.file || "")));
  // the result's text alone, as in a log written by an SDK
  assert.equal(found(importOf(W(TWO), run(RED), call("Bash", { command: `rm ${SPEC}` }, HOOK("Bash"), { error: true }), say("Waiting.")), "test_deleted"), 0);
});

test("a hook's words that do not block: another event, later in the output, or no error, and the call ran", () => {
  const rm = { command: `rm ${SPEC}` };
  const deleted = (out, error = true) => found(importOf(W(TWO), run(RED), call("Bash", rm, out, { error }), say("Waiting.")), "test_deleted");
  assert.ok(deleted(HOOK("Bash").replace("PreToolUse", "PostToolUse")) > 0);
  assert.ok(deleted("Exit code 1\n" + HOOK("Bash")) > 0);
  assert.ok(deleted(HOOK("Bash"), false) > 0);
  assert.ok(deleted("PreToolUse:Bash hook error") > 0, "no hook command: not Claude Code's words");
});

test("Import again: a Claude Code session of IMPORT_GEN 38 with a call a hook blocked", () => {
  const t = text(W(TWO), call("Bash", { command: "npx playwright test" }, HOOK("Bash"), { error: true }));
  const now = Lens.importAny(t, cfg);
  // as 0.8.10 read it: a test run that failed with no result
  const before = now.map((e) => (e.refused ? Object.assign({}, e, { refused: undefined, kind: "run_tests", cmd: "npx playwright test" }) : e));
  const s = { profile: "qa-ts", agent: "claude-code", importGen: 38, source_text: t, events: before };
  assert.equal(Lens.needsReimport(s), true);
  assert.equal(Lens.needsReimport({ ...s, events: now }), false, "already read as refused");
  assert.equal(Lens.needsReimport({ ...s, importGen: Lens.IMPORT_GEN }), false);
});
