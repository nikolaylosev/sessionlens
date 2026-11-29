"use strict";
/* The tokens of SessionLens's own requests (0.1.142), the first part of Settings → Statistics: each answer's tokens read
   from what the provider or the CLI sent with it (LensAI.replyUsage), what each request is for (its task), and one line
   per request in <global storage>/usage/<month>.jsonl, without the request or the answer. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const http = require("http");
const LensAI = require("../media/ai.js");
const LensSeg = require("../media/segment.js");
const V = require("../validate.js");
const { createProviderCall } = require("../providers.js");
const { createUsageLog, entry, KEEP_MONTHS } = require("../usage.js");
const { fakeVscode, loadExtension, fakeContext, fakeWebviewView } = require("./fake-vscode");

const tmp = (name) => fs.mkdtempSync(path.join(os.tmpdir(), name));

test("replyUsage: every provider's shape in one, the cache counted inside the input", () => {
  // Anthropic and the Claude Code CLI: input_tokens leaves the cache out
  assert.deepEqual(
    LensAI.replyUsage({ usage: { input_tokens: 100, cache_read_input_tokens: 50, cache_creation_input_tokens: 10, output_tokens: 20, server_tool_use: {} } }),
    { input: 160, cached: 50, cacheWrite: 10, output: 20 },
  );
  // OpenAI-compatible: prompt_tokens has the cache in it
  assert.deepEqual(LensAI.replyUsage({ usage: { prompt_tokens: 200, completion_tokens: 30, prompt_tokens_details: { cached_tokens: 80 } } }), {
    input: 200,
    cached: 80,
    cacheWrite: 0,
    output: 30,
  });
  assert.deepEqual(LensAI.replyUsage({ usage: { prompt_tokens: 90, completion_tokens: 9, prompt_cache_hit_tokens: 40 } }), {
    input: 90,
    cached: 40,
    cacheWrite: 0,
    output: 9,
  });
  // Google: thinking is output too
  assert.deepEqual(
    LensAI.replyUsage({ usageMetadata: { promptTokenCount: 300, candidatesTokenCount: 40, thoughtsTokenCount: 5, cachedContentTokenCount: 100 } }),
    {
      input: 300,
      cached: 100,
      cacheWrite: 0,
      output: 45,
    },
  );
  // the Cursor CLI, and Codex (input_tokens with the cache in it)
  assert.deepEqual(LensAI.replyUsage({ inputTokens: 10, outputTokens: 2, cacheReadTokens: 5, cacheWriteTokens: 1 }), {
    input: 16,
    cached: 5,
    cacheWrite: 1,
    output: 2,
  });
  assert.deepEqual(LensAI.replyUsage({ input_tokens: 100, cached_input_tokens: 60, output_tokens: 7 }), { input: 100, cached: 60, cacheWrite: 0, output: 7 });
  // nothing said, zeros, junk
  for (const x of [null, "x", {}, { usage: { input_tokens: 0, output_tokens: 0 } }, { choices: [] }, { usage: { prompt_tokens: -5, completion_tokens: "7" } }])
    assert.equal(LensAI.replyUsage(x), null, JSON.stringify(x));
  assert.deepEqual(LensAI.addUsage({ input: 1, cached: 2, cacheWrite: 3, output: 4 }, { input: 10, cached: 20, cacheWrite: 30, output: 40 }), {
    input: 11,
    cached: 22,
    cacheWrite: 33,
    output: 44,
  });
  assert.equal(LensAI.addUsage(null, null), null);
  assert.deepEqual(LensAI.addUsage(null, { input: 1, cached: 0, cacheWrite: 0, output: 1 }), { input: 1, cached: 0, cacheWrite: 0, output: 1 });
});

test("every request says what it is for: the tasks, the same list in validate.js", async () => {
  assert.deepEqual(V.USAGE_TASKS, LensAI.USAGE_TASKS);
  assert.deepEqual(LensAI.USAGE_TASKS, [...LensAI.TASKS, "skill-update"]);
  const seen = [];
  LensAI.setKeyStatus({ anthropic: true, local: true });
  LensAI.setTransport(async (q) => {
    seen.push(q.task);
    return { text: "[]" };
  });
  const st = { provider: "anthropic", model: "m", minGapMs: 0, maxRetries: 0 };
  try {
    const s = {
      id: "t1",
      profile: "qa-ts",
      spec: "",
      events: [
        { seq: 1, kind: "user", text: "write the test" },
        { seq: 2, kind: "write", file: "a.spec.ts", new_content: "test('a', () => {});\n" },
      ],
      findings: [],
    };
    const quiet = (p) => p.catch(() => null);
    await quiet(LensAI.compressRules("# Rules\n", st));
    await quiet(LensAI.generateSkill("# Rules\n", st));
    await quiet(LensAI.generateSkill("# Rules\n", st, undefined, "CLAUDE.md", [{ path: "SKILL.md", content: "x" }]));
    await quiet(LensAI.verify(s, [{ check: "ai_x", severity: "low", message: "m", source: "ai" }], st));
    await quiet(LensAI.review(s, st));
    await quiet(LensSeg.segment(s, st, LensAI.callModel, LensAI.parseArray));
    // a local server reviews file by file
    await quiet(LensAI.review(s, { provider: "local", model: "l", minGapMs: 0, maxRetries: 0 }));
  } finally {
    LensAI.setTransport(null);
    LensAI.setKeyStatus(null);
  }
  assert.deepEqual([...new Set(seen)], ["compress", "skill", "skill-update", "verify", "review", "segment"]);
  assert.ok(!seen.includes(undefined), JSON.stringify(seen));
  // a CLI provider hands the task to the host too
  let got = null;
  await LensAI.PROVIDERS.claudecli.call({ model: "", system: "s", user: "u", task: "verify" }, async (p) => {
    got = p;
    return { text: "ok" };
  });
  assert.equal(got.task, "verify");
  // the host refuses a task it does not know
  const ctx = { httpProviders: ["anthropic"] };
  assert.equal(V.validate("ai:call", { provider: "anthropic", model: "m", task: "verify" }, ctx), null);
  assert.equal(V.validate("ai:call", { provider: "anthropic", model: "m", task: "steal" }, ctx), "unknown task");
  assert.equal(V.validate("claude:run", { user: "u", task: "steal" }, ctx), "unknown task");
  assert.equal(V.validate("claude:run", { user: "u", task: "segment" }, ctx), null);
});

test("providers.js: the answer's tokens come back with its text; none said, none given", async () => {
  const bodies = [];
  const fetchImpl = async () => {
    const b = bodies.shift();
    return { ok: b.ok !== false, status: b.ok === false ? 400 : 200, json: async () => b.json, text: async () => JSON.stringify(b.json) };
  };
  const call = createProviderCall({ LensAI, getKey: async () => "sk-test", fetchImpl });
  bodies.push({ json: { content: [{ type: "text", text: "hi" }], usage: { input_tokens: 7, output_tokens: 3, cache_read_input_tokens: 2 } } });
  assert.deepEqual(await call({ provider: "anthropic", model: "m", system: "s", user: "u" }), {
    text: "hi",
    usage: { input: 9, cached: 2, cacheWrite: 0, output: 3 },
  });
  bodies.push({
    json: { candidates: [{ content: { parts: [{ text: "g" }] }, finishReason: "STOP" }], usageMetadata: { promptTokenCount: 5, candidatesTokenCount: 1 } },
  });
  assert.deepEqual((await call({ provider: "google", model: "m", system: "s", user: "u" })).usage, { input: 5, cached: 0, cacheWrite: 0, output: 1 });
  // an OpenAI-compatible server that refuses json_schema is asked again: the answer that came counts
  bodies.push({ ok: false, json: { error: { message: "response_format json_schema unsupported" }, usage: { prompt_tokens: 999 } } });
  bodies.push({ json: { choices: [{ message: { content: "[]" } }], usage: { prompt_tokens: 40, completion_tokens: 4 } } });
  assert.deepEqual(await call({ provider: "openai", model: "m", system: "s", user: "u", schema: { type: "ARRAY" } }), {
    text: "[]",
    usage: { input: 40, cached: 0, cacheWrite: 0, output: 4 },
  });
  bodies.push({ json: { content: [{ type: "text", text: "plain" }] } });
  assert.deepEqual(await call({ provider: "anthropic", model: "m", system: "s", user: "u" }), { text: "plain" });
});

test("usage.js: one line per request, by month, without the text; read back since a time; old months removed", async () => {
  const dir = tmp("sl-usage-");
  let at = new Date(2026, 10, 29, 10).getTime();
  const log = createUsageLog({ dir, now: () => at });
  log.record({
    task: "skill",
    provider: "anthropic",
    model: "m",
    ok: true,
    ms: 1200,
    usage: { input: 10, cached: 4, cacheWrite: 1, output: 3 },
    user: "SECRET prompt",
  });
  at = new Date(2026, 11, 1, 9).getTime();
  log.record({ task: "verify", provider: "local", model: "x".repeat(300), ok: false, ms: 5, usage: null, error: "timeout" });
  await log.flush();
  assert.deepEqual(fs.readdirSync(dir).sort(), ["2026-11.jsonl", "2026-12.jsonl"]);
  const all = await log.entries();
  assert.deepEqual(
    all.map((e) => [e.task, e.provider, e.ok, e.ms, e.input, e.cached, e.cacheWrite, e.output, e.counted, e.error]),
    [
      ["skill", "anthropic", true, 1200, 10, 4, 1, 3, true, undefined],
      ["verify", "local", false, 5, 0, 0, 0, 0, false, "timeout"],
    ],
  );
  assert.equal(all[1].model.length, 100);
  assert.ok(!fs.readFileSync(path.join(dir, "2026-11.jsonl"), "utf8").includes("SECRET"));
  assert.deepEqual(
    (await log.entries({ since: new Date(2026, 10, 30).getTime() })).map((e) => e.task),
    ["verify"],
  );
  // a line that is not ours is skipped
  fs.appendFileSync(path.join(dir, "2026-12.jsonl"), "not json\n{}\n");
  assert.equal((await log.entries()).length, 2);
  // the last KEEP_MONTHS months stay
  for (const n of ["2025-11.jsonl", "2025-12.jsonl", "notes.txt"]) fs.writeFileSync(path.join(dir, n), "");
  assert.equal(KEEP_MONTHS, 13);
  assert.equal(log.clean(), 1);
  assert.deepEqual(fs.readdirSync(dir).sort(), ["2025-12.jsonl", "2026-11.jsonl", "2026-12.jsonl", "notes.txt"]);
  assert.equal(createUsageLog({ dir: path.join(dir, "none") }).clean(), 0);
  assert.deepEqual(await createUsageLog({ dir: path.join(dir, "none") }).entries(), []);
  // what a line keeps of odd values
  assert.deepEqual(entry({ task: 5, ok: "yes", ms: -1, usage: { input: 1.6 } }, 0), {
    t: new Date(0).toISOString(),
    task: "",
    provider: "",
    model: "",
    ok: true,
    ms: 0,
    input: 2,
    cached: 0,
    cacheWrite: 0,
    output: 0,
    counted: true,
  });
});

function boot(opts = {}) {
  const { vscode, registered, calls } = fakeVscode(opts);
  const ext = loadExtension(vscode);
  const context = fakeContext({ globalState: Object.assign({ settings: { profile: "qa-ts" } }, opts.globalState) });
  ext.activate(context);
  const wv = fakeWebviewView();
  registered.views.sessionlensView.resolveWebviewView(wv.view);
  const dir = path.join(context.globalStorageUri.fsPath, "usage");
  const lines = () => {
    const out = [];
    for (const n of fs.existsSync(dir) ? fs.readdirSync(dir).sort() : [])
      for (const l of fs.readFileSync(path.join(dir, n), "utf8").split("\n")) if (l) out.push(JSON.parse(l));
    return out;
  };
  return { ext, context, wv, calls, dir, lines };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// the host writes its lines after the reply: wait for n of them (a slow disk, as on Windows CI), then a little more, so
// that a line that should not be there has had its chance to appear
async function written(h, n) {
  for (const t = Date.now(); h.lines().length < n && Date.now() - t < 5000;) await sleep(10);
  await sleep(30);
}

test("the host counts each ai:call: the task, the model, the tokens; a failure counts as a request", async () => {
  let reply = {
    choices: [{ message: { content: "[]" } }],
    usage: { prompt_tokens: 120, completion_tokens: 12, prompt_tokens_details: { cached_tokens: 100 } },
  };
  const srv = await new Promise((r) => {
    const s = http.createServer((req, res) => {
      req.resume();
      req.on("end", () => {
        res.writeHead(reply ? 200 : 500, { "content-type": "application/json" });
        res.end(JSON.stringify(reply || { error: { message: "down" } }));
      });
    });
    s.listen(0, "127.0.0.1", () => r(s));
  });
  try {
    const h = boot({ globalState: { hostBaseUrls: { local: `http://127.0.0.1:${srv.address().port}/v1` } } });
    const r = await h.wv.send("ai:call", { provider: "local", model: "qwen", system: "s", user: "the code", task: "review" });
    assert.deepEqual(r, { text: "[]", usage: { input: 120, cached: 100, cacheWrite: 0, output: 12 } });
    reply = null;
    await h.wv.send("ai:call", { provider: "local", system: "s", user: "u", task: "verify" });
    await h.wv.send("ai:call", { provider: "local", model: "qwen", system: "s", user: "u", task: "steal" }); // refused: not counted
    await written(h, 2);
    const got = h.lines();
    assert.deepEqual(
      got.map((l) => [l.task, l.provider, l.model, l.ok, l.input, l.cached, l.output, l.counted, l.error]),
      [
        ["review", "local", "qwen", true, 120, 100, 12, true, undefined],
        ["verify", "local", LensAI.PROVIDERS.local.defaultModel, false, 0, 0, 0, false, "failed"], // a code only, never the text
      ],
    );
    assert.equal(typeof got[0].ms, "number");
    assert.ok(!JSON.stringify(got).includes("the code"));
  } finally {
    srv.close();
  }
});

test(
  "the host counts a CLI's request with the tokens the CLI printed",
  { skip: process.platform === "win32" && "a shell script stands for the CLI" },
  async () => {
    const bin = path.join(tmp("sl-fakecli-"), "claude");
    fs.writeFileSync(
      bin,
      "#!/bin/sh\ncat > /dev/null\n" +
        `echo '${JSON.stringify({ type: "result", result: "ok", total_cost_usd: 0.01, usage: { input_tokens: 5, cache_read_input_tokens: 300, output_tokens: 9, server_tool_use: { web_search_requests: 0 } } })}'\n`,
    );
    fs.chmodSync(bin, 0o755);
    const h = boot({ config: { global: { "sessionlens.claudeCliPath": bin } } });
    const r = await h.wv.send("claude:run", { user: "u", model: "sonnet", task: "skill" });
    assert.equal(r.text, "ok");
    assert.deepEqual(r.usage, { input_tokens: 5, cache_read_input_tokens: 300, output_tokens: 9 }, "only the counts travel");
    await written(h, 1);
    const [l] = h.lines();
    assert.deepEqual([l.task, l.provider, l.model, l.ok, l.input, l.cached, l.output], ["skill", "claudecli", "sonnet", true, 305, 300, 9]);
    // Codex reports each turn on its own (they add up), the Cursor CLI in its own names
    const fake = (name, out) => {
      const f = path.join(tmp("sl-fakecli-"), name);
      fs.writeFileSync(f, "#!/bin/sh\ncat > /dev/null\ncat <<'EOF'\n" + out + "\nEOF\n");
      fs.chmodSync(f, 0o755);
      return f;
    };
    const codex = fake(
      "codex",
      [
        { type: "item.completed", item: { type: "agent_message", text: "done" } },
        { type: "turn.completed", usage: { input_tokens: 100, cached_input_tokens: 80, output_tokens: 5 } },
        { type: "turn.completed", usage: { input_tokens: 50, cached_input_tokens: 0, output_tokens: 1 } },
      ]
        .map((x) => JSON.stringify(x))
        .join("\n"),
    );
    const cursor = fake(
      "agent",
      JSON.stringify({ type: "result", result: "fine", usage: { inputTokens: 10, outputTokens: 2, cacheReadTokens: 30, cacheWriteTokens: 4 } }),
    );
    const h3 = boot({ config: { global: { "sessionlens.codexCliPath": codex, "sessionlens.cursorCliPath": cursor } } });
    assert.equal((await h3.wv.send("codex:run", { user: "u", task: "review" })).text, "done");
    assert.equal((await h3.wv.send("cursor:run", { user: "u", task: "segment" })).text, "fine");
    await written(h3, 2);
    assert.deepEqual(
      h3.lines().map((x) => [x.task, x.provider, x.input, x.cached, x.cacheWrite, x.output]),
      [
        ["review", "codexcli", 150, 80, 0, 6],
        ["segment", "cursorcli", 44, 30, 4, 2],
      ],
    );
    // not found: a request that failed
    const h2 = boot({ config: { global: { "sessionlens.claudeCliPath": path.join(os.tmpdir(), "sl-no-such", "claude") } } });
    await h2.wv.send("claude:run", { user: "u", task: "compress" });
    await written(h2, 1);
    assert.deepEqual(
      h2.lines().map((x) => [x.task, x.provider, x.ok, x.error]),
      [["compress", "claudecli", false, "notfound"]],
    );
  },
);
