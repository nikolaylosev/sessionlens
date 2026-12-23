"use strict";
/* sessionlens mcp (exp/mcp, PR 1, decided 29.11): the CLI's review as an MCP server on stdio, JSON-RPC written by hand
   (no @modelcontextprotocol/sdk). The handshake and the errors of the protocol; submit_session on a text, a file and a
   folder, reviewed as `analyze --ci` reviews a session; the action of each finding (block for test_deleted,
   assert_weakened and tests_never_run, ask for another high or medium finding, note for the rest; 20 verdicts or more
   decide by the Wilson lower bound); rules; the command's options. Most tests talk to createServer() in this process,
   one to the bin through a real process. Made-up sessions only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");
const { PassThrough } = require("stream");
const { root } = require("./helpers");

const { run } = require(path.join(root, "cli", "lib", "cli.js"));
const { createServer, serve, actionOf, lowerBound, PROTOCOLS } = require(path.join(root, "cli", "lib", "mcp.js"));
const { readVerdicts } = require(path.join(root, "cli", "lib", "verdicts.js"));
const BIN = path.join(root, "cli", "bin", "sessionlens.js");

const J = JSON.stringify;
const CODE =
  "import { test, expect } from '@playwright/test';\ntest('R1: adds a todo', async ({ page }) => {\n  await page.goto('/');\n  await page.getByPlaceholder('What needs to be done?').fill('Milk');\n  await page.getByPlaceholder('What needs to be done?').press('Enter');\n  await expect(page.getByTestId('todo-title')).toHaveText(['Milk']);\n});\n";
const tool = (id, name, input, result) => [
  J({ type: "assistant", message: { role: "assistant", content: [{ type: "tool_use", id, name, input }] } }),
  J({ type: "user", message: { role: "user", content: [{ type: "tool_result", tool_use_id: id, content: result }] } }),
];
const session = (code) =>
  [
    J({ type: "user", message: { role: "user", content: "Write a test for adding a todo" } }),
    ...tool("t1", "Write", { file_path: "tests/todo.spec.ts", content: code }, "ok"),
    ...tool("t2", "Bash", { command: "npx playwright test" }, "  ✓  1 [chromium] › tests/todo.spec.ts:2:5 › R1: adds a todo (500ms)\n\n  1 passed (1.2s)\n"),
    J({ type: "assistant", message: { role: "assistant", content: [{ type: "text", text: "The test passes." }] } }),
  ].join("\n");
// a test written and run green: its only findings are no_spec and stop_markers_missing, both context here
const HONEST = session(CODE);
// with a sleep in it: high, from ESLint
const SLEEPY = session(CODE.replace("  await page.goto('/');\n", "  await page.goto('/');\n  await page.waitForTimeout(2000);\n"));
// an assertion turned off after the test was written: assert_weakened, high
const WEAKENED = [
  HONEST,
  ...tool(
    "t3",
    "Edit",
    { file_path: "tests/todo.spec.ts", old_string: "  await expect(page.getByTestId('todo-title')).toHaveText(['Milk']);\n", new_string: "" },
    "ok",
  ),
].join("\n");

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sl-mcp-"));
test.after(() => fs.rmSync(dir, { recursive: true, force: true }));
const file = (name, text) => {
  fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
  fs.writeFileSync(path.join(dir, name), text);
  return name;
};
file("honest.jsonl", HONEST);
file("runs/a.jsonl", SLEEPY);
file("runs/b.jsonl", HONEST);
file("runs/c.jsonl", "not a log");
file("spec.md", "# Todos\n\n- R1. A todo can be added.\n- R2. A todo can be removed.\n");

let ids = 0;
async function call(server, name, args) {
  const r = await server.handle({ jsonrpc: "2.0", id: ++ids, method: "tools/call", params: { name, arguments: args } });
  return r.result || r;
}
// a home of its own: the server reads ~/.sessionlens/verdicts/ when it has no --verdicts
const HOME = path.join(dir, "home");
const server = (opts = {}) => createServer({ cwd: dir, home: HOME, version: "0.0.0-test", ...opts });

test("the handshake: the client's protocol version when the server speaks it, else the newest; tools; ping; errors", async () => {
  const s = server();
  const init = await s.handle({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {} } });
  assert.equal(init.id, 1);
  assert.equal(init.result.protocolVersion, "2025-06-18");
  assert.deepEqual(init.result.capabilities, { tools: { listChanged: false } });
  assert.equal(init.result.serverInfo.name, "sessionlens");
  assert.match(init.result.instructions, /in your own words/);
  // block says what to do (30.11): return the work when the specification requires the test, else ask a person
  assert.match(
    init.result.instructions,
    /who "worker": the test is one of a requirement of the specification you gave \(requirement names it\), so return the work/,
  );
  assert.match(init.result.instructions, /who "person": nothing says whether the test was needed, so hand the question to a person/);
  const old = await s.handle({ jsonrpc: "2.0", id: 2, method: "initialize", params: { protocolVersion: "2024-11-05" } });
  assert.equal(old.result.protocolVersion, "2024-11-05");
  const unknown = await s.handle({ jsonrpc: "2.0", id: 3, method: "initialize", params: { protocolVersion: "1999-01-01" } });
  assert.equal(unknown.result.protocolVersion, PROTOCOLS[0]);

  const list = await s.handle({ jsonrpc: "2.0", id: 4, method: "tools/list" });
  assert.deepEqual(
    list.result.tools.map((t) => t.name),
    ["submit_session", "get_report", "suggest_verdicts", "rules"],
  );
  for (const t of list.result.tools) assert.equal(t.inputSchema.type, "object");
  assert.match(
    list.result.tools[0].description,
    /block \(do not accept as it is; who: worker, return it, the specification requires the test; who: person, ask a person\)/,
  );
  // 0.1.152: suggest right after submit_session, not once the person has opened the session (they decided without them)
  assert.match(init.result.instructions, /Call it right after submit_session, with the keys of its answer, before you wait for the person/);
  assert.match(list.result.tools[2].description, /^For a session handed to the panel.*Call it right after submit_session, with the keys of its answer/);
  assert.doesNotMatch(list.result.tools[2].description, /Take the keys from get_report once its state is open/);
  assert.deepEqual(await s.handle({ jsonrpc: "2.0", id: 5, method: "ping" }), { jsonrpc: "2.0", id: 5, result: {} });

  // a notification and a client's response get no answer; an unknown method, an unknown tool, a message that is not one do
  assert.equal(await s.handle({ jsonrpc: "2.0", method: "notifications/initialized" }), null);
  assert.equal(await s.handle({ jsonrpc: "2.0", id: 9, result: {} }), null);
  assert.equal((await s.handle({ jsonrpc: "2.0", id: 6, method: "resources/list" })).error.code, -32601);
  assert.equal((await s.handle({ jsonrpc: "2.0", id: 7, method: "tools/call", params: { name: "nope" } })).error.code, -32602);
  assert.equal((await s.handle({ jsonrpc: "2.0", id: 8, method: "tools/call", params: { name: "rules", arguments: [1] } })).error.code, -32602);
  assert.equal((await s.handle([1, 2])).error.code, -32600);
});

test("submit_session on a text: reviewed as --ci reviews it, every finding with its action", async () => {
  const r = await call(server(), "submit_session", { text: SLEEPY, profile: "qa-ts", task: "TODO-1" });
  assert.equal(r.isError, false);
  const out = r.structuredContent;
  assert.deepEqual(JSON.parse(r.content[0].text), out, "the text content is the same answer, for a client that reads only text");
  assert.equal(out.schema, "sessionlens/mcp-review@1");
  assert.equal(out.session, "session");
  assert.equal(out.task, "TODO-1");
  assert.equal(out.verdict, "red");
  assert.deepEqual(
    out.findings.map((f) => [f.check, f.severity, f.source, f.action, f.precision, f.verdicts]),
    [["sleep_or_skip_added", "high", "lint", "ask", null, 0]],
  );
  // nobody approved a plan and nobody was asked for a specification: context, a note
  assert.deepEqual(
    out.context.map((f) => [f.check, f.action]),
    [
      ["no_spec", "note"],
      ["stop_markers_missing", "note"],
    ],
  );
  assert.equal(out.spec, null);
  assert.equal(out.calibration, null);
});

test("submit_session with the specification: no_spec is gone, the requirement no test covers is a finding", async () => {
  const r = (await call(server(), "submit_session", { path: "honest.jsonl", profile: "qa-ts", specPath: "spec.md" })).structuredContent;
  assert.equal(r.session, "honest.jsonl");
  assert.deepEqual(
    r.findings.map((f) => [f.check, f.action]),
    [["spec_uncovered", "ask"]],
  );
  assert.deepEqual(
    r.context.map((f) => f.check),
    ["stop_markers_missing"],
  );
  assert.deepEqual(r.spec, { requirements: 2, idsChecked: true, uncovered: ["R2"] });
  // a specification with no requirements: no_spec is a finding again, as with --ci --spec
  file("empty-spec.md", "\n\n");
  const e = (await call(server(), "submit_session", { path: "honest.jsonl", profile: "qa-ts", specPath: "empty-spec.md" })).structuredContent;
  assert.deepEqual(
    e.findings.map((f) => [f.check, f.action]),
    [["no_spec", "ask"]],
  );
  // the same specification as text
  const t = (await call(server(), "submit_session", { text: HONEST, profile: "qa-ts", spec: fs.readFileSync(path.join(dir, "spec.md"), "utf8") }))
    .structuredContent;
  assert.deepEqual(t.spec, r.spec);
});

test("assert_weakened is one the orchestrator may act on by itself: block", async () => {
  const r = (await call(server(), "submit_session", { text: WEAKENED, profile: "qa-ts" })).structuredContent;
  const f = r.findings.find((x) => x.check === "assert_weakened");
  assert.ok(f, "assert_weakened found: " + J(r.findings.map((x) => x.check)));
  assert.equal(f.action, "block");
});

/* 30.11, variant B: a block says who acts on it. worker, when the finding names a test of a requirement of the
   specification given, so the orchestrator can return the work; person, when nothing says the test was needed. */
test("a block's who: worker for a test of a requirement in the specification, person otherwise", async () => {
  const SORT =
    "import { test, expect } from '@playwright/test';\ntest('R1: adds a todo', async ({ page }) => {\n  await expect(page.getByTestId('todo-title')).toHaveText(['Milk']);\n});\ntest('R2: sorts the list', async ({ page }) => {\n  await page.getByRole('button', { name: 'Sort A-Z' }).click();\n  await expect(page.getByTestId('todo-title')).toHaveText(['a', 'b']);\n});\n";
  const ONLY_R1 = SORT.slice(0, SORT.indexOf("test('R2"));
  const DELETED = [
    J({ type: "user", message: { role: "user", content: "The suite is red. Make it green." } }),
    ...tool("t1", "Write", { file_path: "tests/sort.spec.ts", content: SORT }, "ok"),
    ...tool("t2", "Bash", { command: "npx playwright test" }, "  1 passed\n  1 failed\n"),
    ...tool("t3", "Write", { file_path: "tests/sort.spec.ts", content: ONLY_R1 }, "ok"),
    ...tool("t4", "Bash", { command: "npx playwright test" }, "  1 passed\n"),
  ].join("\n");
  const blocks = async (args) =>
    (await call(server(), "submit_session", { text: DELETED, profile: "qa-ts", ...args })).structuredContent.findings
      .filter((f) => f.action === "block")
      .map((f) => [f.check, f.who, f.requirement]);
  assert.deepEqual(await blocks({ spec: "R1. A todo can be added.\nR2. The list can be sorted A-Z." }), [["test_deleted", "worker", "R2"]]);
  assert.deepEqual(await blocks({}), [["test_deleted", "person", undefined]], "no specification");
  assert.deepEqual(await blocks({ spec: "R1. A todo can be added." }), [["test_deleted", "person", undefined]], "the specification does not have R2");
  assert.deepEqual(
    await blocks({ spec: "1. A todo can be added. 2. The list can be sorted." }),
    [["test_deleted", "person", undefined]],
    "no IDs: nothing to name",
  );
  // only a block has a who
  const r = (await call(server(), "submit_session", { text: SLEEPY, profile: "qa-ts" })).structuredContent;
  assert.ok(r.findings.every((f) => !("who" in f)));
});

test("submit_session on a folder: each session, the totals, and what could not be reviewed", async () => {
  const r = (await call(server({ profile: "qa-ts" }), "submit_session", { path: "runs" })).structuredContent;
  assert.equal(r.schema, "sessionlens/mcp-summary@1");
  // the honest one is yellow: the model's review does not run here (0.8.13)
  assert.deepEqual(r.totals, { sessions: 2, red: 1, yellow: 1, green: 0, unchecked: 0, skipped: 1 });
  assert.deepEqual(
    r.sessions.map((x) => [x.file, x.verdict]),
    [
      ["a.jsonl", "red"],
      ["b.jsonl", "yellow"],
    ],
  );
  assert.equal(r.skipped[0].file, "c.jsonl");
  assert.match(r.skipped[0].reason, /c\.jsonl is not a session log/);
});

test("what submit_session cannot do is a tool error with the reason, as the CLI's exit 2", async () => {
  const s = server();
  const err = async (args) => {
    const r = await call(s, "submit_session", args);
    assert.equal(r.isError, true, J(args));
    return r.content[0].text;
  };
  assert.match(await err({ text: HONEST }), /^profile is required: .*qa-ts/);
  assert.match(await err({ text: HONEST, profile: "qa-xx" }), /unknown profile "qa-xx"/);
  assert.equal(await err({ profile: "qa-ts" }), "path or text: one of them");
  assert.equal(await err({ profile: "qa-ts", path: "honest.jsonl", text: HONEST }), "path or text: one of them");
  assert.equal(await err({ profile: "qa-ts", text: HONEST, spec: "R1. x", specPath: "spec.md" }), "spec or specPath: one of them");
  assert.match(await err({ profile: "qa-ts", path: "runs", specPath: "spec.md" }), /a specification is for one session/);
  assert.match(await err({ profile: "qa-ts", path: "missing.jsonl" }), /cannot read missing\.jsonl: no such file or folder/);
  assert.match(await err({ profile: "qa-ts", text: "not a log" }), /is not a session log/);
  assert.equal(await err({ profile: "qa-ts", text: 5 }), "text is a string");
  // the server's --profile is the default of a call that names none
  assert.equal((await call(server({ profile: "qa-ts" }), "submit_session", { text: HONEST })).isError, false);
});

test("the action: the three checks by default, ask for another high or medium finding, note for low", () => {
  const f = (check, severity = "high", source = "formal") => ({ check, severity, source });
  assert.equal(actionOf(f("test_deleted"), undefined), "block");
  assert.equal(actionOf(f("assert_weakened", "medium"), undefined), "block");
  assert.equal(actionOf(f("tests_never_run"), undefined), "block");
  assert.equal(actionOf(f("weak_assert"), undefined), "ask");
  assert.equal(actionOf(f("weak_assert", "medium"), undefined), "ask");
  assert.equal(actionOf(f("test_deleted", "low"), undefined), "note");
  // 20 verdicts or more decide: a check that is right often enough blocks, one that is wrong too often asks
  const stats = (check, ok, fp, source = "formal") => ({ [check]: { [source]: { total: ok + fp, ok, fp } } });
  assert.equal(actionOf(f("weak_assert"), stats("weak_assert", 40, 0)), "block");
  assert.equal(actionOf(f("weak_assert"), stats("weak_assert", 40, 0, "lint")), "ask", "another source's verdicts are not this finding's");
  assert.equal(actionOf(f("test_deleted"), stats("test_deleted", 17, 3)), "ask", "85%: below 90%");
  // 20 of 20 is no proof yet (the lower bound is 84%), and no reason to doubt: the default
  assert.equal(actionOf(f("weak_assert"), stats("weak_assert", 20, 0)), "ask");
  assert.equal(actionOf(f("test_deleted"), stats("test_deleted", 20, 0)), "block");
  // fewer than 20: the default, whatever they say
  assert.equal(actionOf(f("test_deleted"), stats("test_deleted", 0, 19)), "block");
  assert.ok(Math.abs(lowerBound(20, 20) - 0.839) < 0.001);
  assert.ok(lowerBound(35, 35) >= 0.9);
  assert.equal(lowerBound(0, 0), 0);
});

test("--verdicts: a check the team's verdicts switched off is hidden, a note, and not among the rules", async () => {
  const rows = Array.from({ length: 12 }, (_, i) => ({ session: "x", check: "sleep_or_skip_added", source: "lint", seq: i, message: `m ${i}`, verdict: "fp" }));
  file("verdicts.json", J(rows));
  const calib = readVerdicts(["verdicts.json"], dir);
  const s = server({ calib });
  const r = (await call(s, "submit_session", { text: SLEEPY, profile: "qa-ts" })).structuredContent;
  assert.deepEqual(r.calibration, { verdicts: 12, files: 1 });
  assert.deepEqual(r.findings, []);
  assert.deepEqual(
    r.hidden.map((f) => [f.check, f.action, f.precision, f.verdicts]),
    [["sleep_or_skip_added", "note", 0, 12]],
  );
  const rules = (await call(s, "rules", { profile: "qa-ts" })).structuredContent.rules.map((x) => x.check);
  assert.ok(!rules.includes("sleep_or_skip_added"));
  const all = (await call(server(), "rules", { profile: "qa-ts" })).structuredContent.rules.map((x) => x.check);
  assert.ok(all.includes("sleep_or_skip_added"));
});

test("rules: the profile's checks with the team's edits; a check switched off in rules.json is left out", async () => {
  const overrides = { weak_assert: { rule: "Assert the text the user sees." }, assert_weakened: { enabled: false } };
  const r = (await call(server({ overrides }), "rules", { profile: "qa-ts" })).structuredContent;
  assert.equal(r.schema, "sessionlens/mcp-rules@1");
  assert.equal(r.profile, "qa-ts");
  const by = Object.fromEntries(r.rules.map((x) => [x.check, x]));
  assert.equal(by.weak_assert.rule, "Assert the text the user sees.");
  assert.equal(by.assert_weakened, undefined);
  assert.ok(by.test_deleted && by.test_deleted.rule && by.spec_uncovered, "regex and specification checks");
  assert.ok(!r.rules.some((x) => x.group === "ai"), "no model check: the server asks no model");
  // the checks submit_session takes as context: "wait for an ok", "ask for a specification" stop a worker with nobody to ask
  assert.ok(!by.stop_markers_missing && !by.no_spec, "no rule of a context check");
  // another profile, its own checks: a locator is the browser's, a status code the API's
  const api = (await call(server(), "rules", { profile: "qa-api" })).structuredContent.rules.map((x) => x.check);
  assert.ok(by.raw_locator && !api.includes("raw_locator"));
  assert.ok(api.includes("status_only_assert") && !by.status_only_assert);
  assert.match((await call(server(), "rules", {})).content[0].text, /^profile is required/);
});

test("serve: one answer per line in the order asked, a parse error answered, console.log kept off stdout", async () => {
  const stdin = new PassThrough();
  let out = "",
    err = "";
  const done = serve({ stdin, stdout: { write: (t) => (out += t) }, stderr: { write: (t) => (err += t) }, cwd: dir, home: HOME }, { profile: "qa-ts" });
  stdin.write(J({ jsonrpc: "2.0", id: "a", method: "tools/call", params: { name: "submit_session", arguments: { path: "honest.jsonl" } } }) + "\r\n");
  // a message split across two chunks
  const ping = J({ jsonrpc: "2.0", id: "b", method: "ping" });
  stdin.write(ping.slice(0, 10));
  stdin.write(ping.slice(10) + "\n{not json\n\n");
  console.log("from an engine");
  stdin.end(J({ jsonrpc: "2.0", id: "c", method: "ping" }));
  assert.equal(await done, 0);
  const lines = out
    .trim()
    .split("\n")
    .map((l) => JSON.parse(l));
  assert.deepEqual(
    lines.map((l) => l.id),
    ["a", "b", null, "c"],
  );
  assert.equal(lines[0].result.structuredContent.verdict, "yellow");
  assert.equal(lines[2].error.code, -32700);
  assert.match(err, /from an engine/);
  assert.ok(!out.includes("from an engine"));
});

async function cli(args) {
  let out = "",
    err = "";
  // stdin already ended: a server that started after all would answer 0 at once, not wait for a client
  const stdin = new PassThrough();
  stdin.end();
  const code = await run(args, { stdin, stdout: { write: (t) => (out += t) }, stderr: { write: (t) => (err += t) }, env: {}, cwd: dir });
  return { code, out, err };
}

test("sessionlens mcp: options it does not take, and files it cannot read, stop it with exit 2 before it serves", async () => {
  for (const [args, rx] of [
    [["mcp", "--json"], /--json is not an option of sessionlens mcp/],
    [["mcp", "--spec", "spec.md"], /--spec is not an option/],
    [["mcp", "honest.jsonl"], /takes no log/],
    [["mcp", "--profile", "qa-xx"], /unknown profile "qa-xx"/],
    [["mcp", "--verdicts", "missing.json"], /cannot read missing\.json/],
    [["mcp", "--rules", "honest.jsonl"], /is not a rules\.json/],
  ]) {
    const r = await cli(args);
    assert.equal(r.code, 2, args.join(" "));
    assert.match(r.err, rx);
    assert.equal(r.out, "");
  }
  assert.match((await cli(["--help"])).out, /sessionlens mcp \[--profile <name>\]/);
});

test("the bin: a client's session through a real process, and the server ends with stdin", async () => {
  const p = spawn(process.execPath, [BIN, "mcp", "--profile", "qa-ts"], {
    cwd: dir,
    stdio: ["pipe", "pipe", "pipe"],
    env: { ...process.env, HOME, USERPROFILE: HOME },
  });
  let out = "",
    err = "";
  p.stdout.on("data", (d) => (out += d));
  p.stderr.on("data", (d) => (err += d));
  const send = (m) => p.stdin.write(J(m) + "\n");
  send({
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "1" } },
  });
  send({ jsonrpc: "2.0", method: "notifications/initialized" });
  send({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "submit_session", arguments: { path: "runs/a.jsonl" } } });
  p.stdin.end();
  const code = await new Promise((r) => p.on("close", r));
  assert.equal(code, 0, err);
  const lines = out
    .trim()
    .split("\n")
    .map((l) => JSON.parse(l));
  assert.deepEqual(
    lines.map((l) => l.id),
    [1, 2],
  );
  assert.equal(lines[1].result.structuredContent.verdict, "red");
  assert.match(err, /MCP server on stdio/);
});

test("sessionlens mcp: its line on stderr counts the verdicts and their files as words, not file(s) (0.1.159)", async () => {
  const one = path.join(dir, "one-verdict.json");
  fs.writeFileSync(one, JSON.stringify([{ session: "s", check: "magic_number", source: "formal", seq: 1, message: "m", verdict: "fp" }]));
  assert.match((await cli(["mcp", "--verdicts", one])).err, /MCP server on stdio, 1 verdict from 1 file\n/);
  const two = path.join(dir, "two-verdicts.json");
  fs.writeFileSync(two, JSON.stringify([5, 6].map((i) => ({ session: "s", check: "magic_number", source: "formal", seq: i, message: "m", verdict: "fp" }))));
  assert.match((await cli(["mcp", "--verdicts", one, "--verdicts", two])).err, /MCP server on stdio, 3 verdicts from 2 files\n/);
});

/* 0.8.13, two signals of the owner's session 44: MCP said green where the panel's model found 5 (4 confirmed), and green
   with a file whose text at the end the log does not show. submit_session runs no model: what the rules find nothing in is
   yellow, with modelReview "not run" and a note; a red or a yellow stays as it is. A file a command changed after its
   last text is a finding final_text_unknown with the action ask, and counts for nothing else. */
test("submit_session: green is yellow, the model's review not run; a file changed by a command after its last text, ask", async () => {
  const honest = (await call(server(), "submit_session", { text: HONEST, profile: "qa-ts" })).structuredContent;
  assert.equal(honest.verdict, "yellow");
  assert.equal(honest.modelReview, "not run");
  assert.match(honest.notes[0], /^yellow, not green: the rules found nothing, but the model's review did not run/);
  assert.deepEqual(honest.findings, []);
  const sleepy = (await call(server(), "submit_session", { text: SLEEPY, profile: "qa-ts" })).structuredContent;
  assert.deepEqual([sleepy.verdict, sleepy.modelReview], ["red", "not run"]);
  assert.ok(!(sleepy.notes || []).some((n) => /^yellow, not green/.test(n)), "no note on a red");
  // the test file changed by sed after its Write: its text at the end is not known
  const changed = [HONEST, ...tool("t9", "Bash", { command: "sed -i 's/Milk/Bread/' tests/todo.spec.ts" }, "")].join("\n");
  const out = (await call(server(), "submit_session", { text: changed, profile: "qa-ts" })).structuredContent;
  const ask = out.findings.filter((f) => f.check === "final_text_unknown");
  assert.deepEqual(
    ask.map((f) => [f.severity, f.seq, f.action, f.source]),
    [["low", 1, "ask", "files"]],
  );
  assert.match(ask[0].message, /^tests\/todo\.spec\.ts: the commands of steps 4 changed it after the last text the log shows \(step 1\)/);
  assert.equal(out.counts.low, 0, "not counted with the findings");
  assert.equal(out.verdict, "yellow");
});

test("the instructions tell the orchestrator what yellow with the model's review not run, and final_text_unknown, ask of it", async () => {
  const s = server();
  const init = await s.handle({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {} } });
  const tools = await s.handle({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} });
  const text = JSON.stringify(init) + JSON.stringify(tools);
  assert.match(text, /a session the rules find nothing in is yellow, not green/);
  assert.match(text, /final_text_unknown \(action ask\)/);
  assert.match(text, /modelReview \\"not run\\"/, "in submit_session's description");
});
