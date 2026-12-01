"use strict";
/* The name of a subagent's session (0.1.147). An orchestrator gives sessionlens mcp the subagent's own file,
   <session>/subagents/agent-<id>.jsonl, and the owner's panel showed two sessions named agent-ae89….jsonl (the agent
   stopped at its plan, then finished): nothing told them apart. The session is named by the description the main agent
   gave its Agent call (agent-<id>.meta.json), and one handed to the panel without a name by the orchestrator gets the
   time it was handed over too. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { root } = require("./helpers");

const { subagentMeta } = require(path.join(root, "media", "claude-subagents.js"));
const Inbox = require(path.join(root, "media", "inbox.js"));
const { createServer } = require(path.join(root, "cli", "lib", "mcp.js"));

const J = JSON.stringify;
const LOG = [
  J({ type: "user", isSidechain: true, agentId: "a1", message: { role: "user", content: "Write a test" } }),
  J({
    type: "assistant",
    isSidechain: true,
    agentId: "a1",
    message: { role: "assistant", content: [{ type: "tool_use", id: "b", name: "Bash", input: { command: "npx playwright test" } }] },
  }),
  J({ type: "user", isSidechain: true, agentId: "a1", message: { role: "user", content: [{ type: "tool_result", tool_use_id: "b", content: "1 passed" }] } }),
].join("\n");
// <cwd>/s1/subagents/agent-a1.jsonl, with its meta when given
function folder(meta) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "sl-subname-"));
  const dir = path.join(cwd, "s1", "subagents");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "agent-a1.jsonl"), LOG);
  if (meta !== undefined) fs.writeFileSync(path.join(dir, "agent-a1.meta.json"), typeof meta === "string" ? meta : J(meta));
  return { cwd, file: path.join(dir, "agent-a1.jsonl"), rel: path.join("s1", "subagents", "agent-a1.jsonl") };
}

test("subagentMeta: the meta next to a subagent's own file; {} for any other file or a meta that cannot be read", () => {
  const { file, cwd } = folder({ agentType: "general-purpose", description: "Run the brief" });
  assert.deepEqual(subagentMeta(file), { agentType: "general-purpose", description: "Run the brief" });
  // the same name outside a subagents folder, and a session's own file
  const elsewhere = path.join(cwd, "agent-a1.jsonl");
  fs.writeFileSync(elsewhere, LOG);
  fs.writeFileSync(path.join(cwd, "agent-a1.meta.json"), J({ description: "not this" }));
  assert.deepEqual(subagentMeta(elsewhere), {});
  assert.deepEqual(subagentMeta(path.join(cwd, "s1.jsonl")), {});
  assert.deepEqual(subagentMeta(folder("{broken").file), {});
  assert.deepEqual(subagentMeta(folder(["a list"]).file), {});
  assert.deepEqual(subagentMeta(folder().file), {});
});

async function submit(cwd, args) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "sl-subname-home-"));
  const s = createServer({ cwd, home, profile: "qa-ts" });
  const r = await s.handle({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "submit_session", arguments: args } });
  return { r, items: Inbox.claim(home, "test-1").map((x) => x.item) };
}

test("submit_session: a subagent's session is named by its description; in the panel, with the time it was handed over", async () => {
  const { cwd, rel } = folder({ description: "  Run Kirby tests brief session 1 " });
  const { items } = await submit(cwd, { path: rel, toPanel: true });
  assert.match(items[0].name, /^Run Kirby tests brief session 1 · \d\d:\d\d$/);
  const [h, m] = items[0].name.slice(-5).split(":").map(Number);
  const now = new Date();
  assert.ok(Math.abs(h * 60 + m - (now.getHours() * 60 + now.getMinutes())) <= 1, "the local time of now");
  // a name the orchestrator gives is kept as it is
  assert.equal((await submit(cwd, { path: rel, toPanel: true, name: "Cart, try 2" })).items[0].name, "Cart, try 2");
  // no description, or not a string: the file's name, as before
  for (const meta of [{ agentType: "x" }, { description: 7 }, { description: "  " }, undefined]) {
    const f = folder(meta);
    assert.match((await submit(f.cwd, { path: f.rel, toPanel: true })).items[0].name, /^agent-a1\.jsonl · \d\d:\d\d$/, J(meta));
  }
  // a long description is cut at 200 characters, before the time
  const long = folder({ description: "x".repeat(300) });
  assert.equal((await submit(long.cwd, { path: long.rel, toPanel: true })).items[0].name.length, 200 + " · 00:00".length);
});

test("the time is the local one, two digits each: 09:05", async (t) => {
  const { cwd, rel } = folder({ description: "Morning run" });
  t.mock.timers.enable({ apis: ["Date"], now: new Date(2026, 11, 1, 9, 5, 30) });
  const { items } = await submit(cwd, { path: rel, toPanel: true });
  t.mock.timers.reset();
  assert.equal(items[0].name, "Morning run · 09:05");
});
