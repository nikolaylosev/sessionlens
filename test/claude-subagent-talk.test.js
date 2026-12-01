"use strict";
/* A subagent the main agent runs in the background talks with it through Claude Code (0.1.147): the main agent's message
   while it works is a record marked isMeta with origin.kind "coordinator", and the subagent's report is its call of
   SubagentHandback({ message }). The orchestrator gives SessionLens the subagent's file alone; until 0.1.147 the plan it
   reported and the approval it got were in neither the review nor the Transcript (the owner's DD24 run of 01.12: "Code
   written without a plan" for a plan the main agent had approved). Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load, M } = require("./helpers");

const { Lens } = load();
const LensSpec = require(M("spec.js"));
const cfg = Lens.profile("qa-ts");

const T = (s) => `2026-12-01T06:${String(s).padStart(2, "0")}:00.000Z`;
const line = (o) => JSON.stringify(o);
const side = { isSidechain: true, agentId: "a1" };
const user = (t, text, extra) => line(Object.assign({ type: "user", timestamp: T(t), cwd: "/p", message: { role: "user", content: text } }, extra));
const use = (t, id, name, input, extra) =>
  line(
    Object.assign({ type: "assistant", timestamp: T(t), cwd: "/p", message: { role: "assistant", content: [{ type: "tool_use", id, name, input }] } }, extra),
  );
const result = (t, id, content, extra) =>
  line(
    Object.assign({ type: "user", timestamp: T(t), cwd: "/p", message: { role: "user", content: [{ type: "tool_result", tool_use_id: id, content }] } }, extra),
  );
const coordinator = (t, text) =>
  user(t, `The coordinator sent a message while you were working:\n${text}\n\nAddress this before completing your current task.`, {
    ...side,
    isMeta: true,
    origin: { kind: "coordinator" },
  });

const PLAN = "## PLAN\n\n| ID | Test |\n|---|---|\n| CART-01 | tests/cart.spec.ts |\n| CART-02 | tests/cart.spec.ts |";
const REPORT = "Wrote 2 tests: CART-01 green, CART-02 not written: the stand has no such product.";
const SUB = [
  user(1, "Read docs/brief.md and do it. Agree the plan first.", side),
  use(2, "h1", "SubagentHandback", { message: PLAN }, side),
  result(3, "h1", "Report delivered to your caller.", side),
  coordinator(4, "The plan is approved, go on. В-1 (the cart type, CART-02): find it on the stand."),
  use(5, "w1", "Write", { file_path: "/p/tests/cart.spec.ts", content: "test('CART-01. add', async () => {\n  expect(1).toBe(1);\n});\n" }, side),
  result(6, "w1", "File created", side),
  use(7, "h2", "SubagentHandback", { message: REPORT }, side),
  result(8, "h2", "Report delivered to your caller.", side),
].join("\n");

test("a subagent's file alone: its reports are the agent's messages, the main agent's message is the task giver's", () => {
  const ev = Lens.importAny(SUB, cfg);
  assert.deepEqual(
    ev.map((e) => [e.seq, e.kind, e.from || "", e.tool || ""]),
    [
      [0, "user", "main-agent", ""], // the main agent's prompt (0.1.148)
      [1, "message", "", ""],
      [2, "user", "coordinator", ""],
      [3, "write", "", "Write"],
      [4, "message", "", ""],
    ],
  );
  assert.equal(ev[1].text, PLAN);
  assert.equal(ev[4].text, REPORT);
  // Claude Code's line before and after the message is not the message
  assert.equal(
    ev[2].text,
    "The plan is approved, go on. В-1 (the cart type, CART-02): find it on the stand.\n\nAddress this before completing your current task.",
  );
  // the result "delivered" is no step's output
  assert.ok(!ev.some((e) => /delivered/.test(e.text || e.output || "")));
});

test("another isMeta record stays out, as before; a handback with no message is a tool step", () => {
  const ev = Lens.importAny(
    [
      user(1, "Write the tests."),
      user(2, "Continue from where you left off.", { isMeta: true }),
      user(3, "From someone else", { isMeta: true, origin: { kind: "task-notification" } }),
      use(4, "h1", "SubagentHandback", {}),
      result(5, "h1", "Report delivered to your caller."),
    ].join("\n"),
    cfg,
  );
  assert.deepEqual(
    ev.map((e) => [e.kind, e.tool || "", e.text || ""]),
    [
      ["user", "", "Write the tests."],
      ["tool", "SubagentHandback", "Report delivered to your caller."],
    ],
  );
});

test("only SubagentHandback is a report: the main agent's SendMessage with a message stays a tool step", () => {
  const ev = Lens.importAny(
    [user(1, "Run it."), use(2, "s1", "SendMessage", { to: "a1", message: "The plan is approved." }), result(3, "s1", "Sent.")].join("\n"),
    cfg,
  );
  assert.deepEqual(
    ev.map((e) => [e.kind, e.tool || ""]),
    [
      ["user", ""],
      ["tool", "SendMessage"],
    ],
  );
});

test("a test in a report's code block is code the agent showed, as in any message of it", () => {
  const code = "test('CART-01. add', async ({ page }) => {\n  await expect(page.getByText('1 item')).toBeVisible();\n});";
  const ev = Lens.importAny([user(1, "Do it.", side), use(2, "h1", "SubagentHandback", { message: "Done:\n```ts\n" + code + "\n```" }, side)].join("\n"), cfg);
  assert.equal(ev[1].kind, "message");
  assert.equal(ev[1].new_content, code + "\n");
});

test("next to the main session, the subagent's report is its message and the message to it stays out", () => {
  const MAIN = [
    user(0, "Run the brief in a subagent."),
    use(1, "m1", "Agent", { subagent_type: "general-purpose", prompt: "Read docs/brief.md and do it." }),
    result(9, "m1", "Started in the background."),
  ].join("\n");
  const ev = Lens.importAny(Lens.joinSubagents(MAIN, [{ agentId: "a1", agentType: "general-purpose", text: SUB }]), cfg);
  assert.deepEqual(
    ev.filter((e) => e.kind === "user").map((e) => e.text),
    ["Run the brief in a subagent."],
  );
  assert.deepEqual(
    ev.filter((e) => e.kind === "message").map((e) => [e.agent, e.text]),
    [
      ["general-purpose", PLAN],
      ["general-purpose", REPORT],
    ],
  );
});

test("the main agent's message naming one ID does not narrow the task to it; the person's does", () => {
  const DOC = "### CART-01. Add\n### CART-02. Delete\n### CART-03. Update";
  const ev = Lens.importAny(SUB, cfg);
  const r = LensSpec.checks(LensSpec.parse(DOC), ev, "typescript");
  assert.equal(r.coverage.asked, null);
  assert.deepEqual(r.coverage.uncovered, ["CART-02", "CART-03"]);
  // the same words from the person: the task names CART-02, the only one that can be uncovered
  const person = ev.map((e) => (e.from ? Object.assign({}, e, { from: undefined }) : e));
  assert.deepEqual(LensSpec.checks(LensSpec.parse(DOC), person, "typescript").coverage.asked, ["CART-02"]);
});

test("a Claude Code session imported before 0.1.147 with a subagent's report or a message to it asks to be imported again", () => {
  const base = { profile: "qa-ts", agent: "claude-code", importGen: 24, events: [{ seq: 0, kind: "user", text: "Do it." }] };
  const handback = Object.assign({}, base, { events: [...base.events, { seq: 1, kind: "tool", tool: "SubagentHandback" }] });
  assert.equal(Lens.needsReimport(base), false);
  assert.equal(Lens.needsReimport(handback), true);
  assert.equal(Lens.needsReimport(Object.assign({}, handback, { importGen: Lens.IMPORT_GEN })), false);
  assert.equal(Lens.needsReimport(Object.assign({}, handback, { agent: "cursor" })), false);
  assert.equal(Lens.needsReimport(Object.assign({}, base, { source_text: SUB })), true);
  assert.equal(Lens.needsReimport(Object.assign({}, base, { source_text: user(1, "Do it.") })), false);
});
