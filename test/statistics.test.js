"use strict";
/* Settings → Statistics (0.1.142): SessionLens's own requests to a model by what they were for and the model that answered
   (the host's count, usage.js), and the agents' sessions by model (each session's summary keeps its tokens), for the
   period picked. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { summarize } = require("../usage.js");
const { load } = require("./helpers");
const { bootHost, openPage } = require("./host-panel");
const { createStore } = require("../store.js");

const { Lens } = load();
const tmp = (name) => fs.mkdtempSync(path.join(os.tmpdir(), name));
const month = (ms) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};
const DAY = 86400000;

test("summarize: one row per task and model, the most tokens first; failures and requests with no count", () => {
  const e = (task, model, ok, input, output, counted = true) => ({
    task,
    provider: "anthropic",
    model,
    ok,
    ms: 100,
    input,
    cached: 1,
    cacheWrite: 0,
    output,
    counted,
  });
  const rows = summarize([
    e("review", "m1", true, 100, 10),
    e("review", "m1", true, 50, 5),
    e("review", "m1", false, 0, 0, false),
    e("skill", "m2", true, 900, 90),
    e("verify", "m1", true, 0, 0, false),
    { t: "x" }, // a line with nothing: a request of no task and no model
  ]);
  assert.deepEqual(
    rows.map((r) => [r.task, r.model, r.requests, r.counted, r.errors, r.input, r.cached, r.output, r.ms]),
    [
      ["skill", "m2", 1, 1, 0, 900, 1, 90, 100],
      ["review", "m1", 3, 2, 1, 150, 3, 15, 300],
      ["verify", "m1", 1, 0, 0, 0, 1, 0, 100],
      ["", "", 1, 0, 1, 0, 0, 0, 0],
    ],
  );
  assert.deepEqual(summarize([]), []);
});

test("a session's summary keeps its tokens by model; none for a session without", () => {
  const u = {
    input: 10,
    cached: 4,
    cacheWrite: 1,
    output: 2,
    requests: 3,
    models: ["a"],
    byModel: { a: { input: 10, cached: 4, cacheWrite: 1, output: 2, extra: 9 } },
    limits: {},
  };
  assert.deepEqual(Lens.sessionSummary({ id: "x", events: [], findings: [], usage: u }).usage, {
    input: 10,
    cached: 4,
    cacheWrite: 1,
    output: 2,
    byModel: { a: { input: 10, cached: 4, cacheWrite: 1, output: 2 } },
  });
  assert.equal(Lens.sessionSummary({ id: "x", events: [], findings: [] }).usage, null);
  assert.equal(Lens.sessionSummary({ id: "x", events: [], findings: [], usage: { input: 0, output: 0 } }).usage, null);
  const many = {};
  for (let i = 0; i < 30; i++) many["m" + i] = { input: 1, output: 1 };
  assert.equal(
    Object.keys(Lens.sessionSummary({ id: "x", events: [], findings: [], usage: { input: 30, output: 30, byModel: many } }).usage.byModel).length,
    20,
  );
});

async function setup(prices) {
  const now = Date.now();
  const dir = tmp("sl-stats-");
  // SessionLens's own requests: two today, one 10 days ago, one 40 days ago
  const line = (t, task, provider, model, ok, input, cached, output, counted = true) =>
    JSON.stringify({ t: new Date(t).toISOString(), task, provider, model, ok, ms: 900, input, cached, cacheWrite: 0, output, counted }) + "\n";
  const lines = [
    [now - 40 * DAY, "segment", "google", "gemini-x", true, 5000, 0, 500],
    [now - 10 * DAY, "skill", "anthropic", "claude-x", true, 30000, 0, 8000],
    [now - 1000, "review", "anthropic", "claude-x", true, 12000, 10000, 900],
    [now - 500, "review", "anthropic", "claude-x", false, 0, 0, 0, false],
    [now - 400, "verify", "codexcli", "", true, 0, 0, 0, false],
  ];
  fs.mkdirSync(path.join(dir, "usage"), { recursive: true });
  for (const [t, ...rest] of lines) fs.appendFileSync(path.join(dir, "usage", month(t) + ".jsonl"), line(t, ...rest));
  // the agents' sessions: today with two models, 10 days ago with one, one without tokens, and the demo
  const st = createStore({ dir: path.join(dir, "sessions") });
  await st.open();
  const gen = Lens.analysisGen({ ruleOverrides: {}, lint: false, epoch: 0 });
  const sess = (id, created, usage) => ({
    id,
    name: id,
    profile: "qa-ts",
    created: new Date(created).toISOString(),
    events: [],
    findings: [],
    verdicts: {},
    spec: "",
    usage,
  });
  await st.put(
    sess("today", now - 2000, {
      input: 3000000,
      cached: 2500000,
      cacheWrite: 100000,
      output: 40000,
      byModel: {
        "claude-opus-x": { input: 2000000, cached: 1800000, cacheWrite: 100000, output: 30000 },
        "claude-haiku-x": { input: 1000000, cached: 700000, cacheWrite: 0, output: 10000 },
      },
    }),
    { analyzedGen: gen },
  );
  await st.put(
    sess("older", now - 10 * DAY, {
      input: 500000,
      cached: 0,
      cacheWrite: 0,
      output: 5000,
      byModel: { "claude-opus-x": { input: 500000, cached: 0, cacheWrite: 0, output: 5000 } },
    }),
    {
      analyzedGen: gen,
    },
  );
  await st.put(sess("plain", now - 3000), { analyzedGen: gen });
  const demo = require("../media/demo-session.js");
  await st.put(Object.assign(sess(demo.ID, now, { input: 999, cached: 0, cacheWrite: 0, output: 9, byModel: { demo: { input: 999, output: 9 } } })), {
    analyzedGen: gen,
  });
  const host = bootHost({
    storageDir: dir,
    globalState: { storageVersion: 2, settings: { profile: "qa-ts", lint: false, rulesTarget: "claude", modelPool: [], defaultModelId: null } },
    vscode: prices ? { config: { global: { "sessionlens.tokenPrices": prices } } } : {},
  });
  return { host, now };
}
const rowsOf = (el) => [...el.querySelectorAll("tr")].slice(1).map((tr) => [...tr.children].map((td) => td.textContent));

test("in the panel: Statistics is read only when opened; both tables for the period, and another period", async () => {
  const { host } = await setup();
  const p = await openPage(host);
  await p.ready();
  p.document.querySelector('.tab[data-view="settings"]').dispatchEvent(new p.window.MouseEvent("click", { bubbles: true }));
  await p.idle();
  assert.equal(p.document.querySelector("#s-stats-d").open, false);
  assert.ok(!p.sent.some((m) => m.type === "usage:summary"), "closed: nothing read");
  p.document.querySelector("#s-stats-d").open = true;
  p.document.querySelector("#s-stats-d").dispatchEvent(new p.window.Event("toggle"));
  await p.idle();
  assert.equal(p.document.querySelector("#s-stats-period").value, "30", "the last 30 days by default");
  const own = p.document.querySelector("#s-stats-own");
  assert.deepEqual(rowsOf(own), [
    ["Generate skill", "Anthropic (Claude) · claude-x", "1", "30k", "0", "8k", ""],
    ["Semantic review", "Anthropic (Claude) · claude-x", "2", "12k", "10k", "900", "1"],
    ["Verification", "Codex (subscription)", "1", "0", "0", "0", ""],
    ["Total", "", "4", "42k", "10k", "9k", "1"],
  ]);
  assert.equal(own.querySelector("td.n[title]").title, "30,000 tokens");
  assert.match(own.textContent, /Counted since \d{4}-\d{2}-\d{2}\. 1 request with no token count/);
  // no prices: no cost column, and how to get one
  assert.ok(![...own.querySelectorAll("th")].some((th) => th.textContent === "Cost"));
  assert.match(
    own.textContent,
    /To see the cost here too, put your prices per million tokens into sessionlens\.tokenPrices in your user settings\.json: the command Preferences: Open User Settings \(JSON\) opens it\. With editor profiles, use the Default profile's file\./,
  );
  const sessions = p.document.querySelector("#s-stats-sessions");
  assert.deepEqual(rowsOf(sessions), [
    ["claude-opus-x", "2", "2.5M", "1.8M", "35k"],
    ["claude-haiku-x", "1", "1M", "700k", "10k"],
    ["Total", "2", "3.5M", "2.5M", "45k"],
  ]);
  assert.match(sessions.textContent, /1 session in this period without token counts/);
  assert.ok(!sessions.textContent.includes("demo"), "the demo is left out");
  // today only
  const sel = p.document.querySelector("#s-stats-period");
  sel.value = "today";
  sel.dispatchEvent(new p.window.Event("change"));
  await p.idle();
  assert.deepEqual(
    rowsOf(own).map((r) => r[0]),
    ["Semantic review", "Verification", "Total"],
  );
  assert.deepEqual(
    rowsOf(sessions).map((r) => [r[0], r[1]]),
    [
      ["claude-opus-x", "1"],
      ["claude-haiku-x", "1"],
      ["Total", "1"],
    ],
  );
  // all time: the request of 40 days ago too
  sel.value = "all";
  sel.dispatchEvent(new p.window.Event("change"));
  await p.idle();
  assert.ok(rowsOf(own).some((r) => r[0] === "Segmentation" && r[1] === "Google (Gemini) · gemini-x"));
  // the choices are kept
  const saved = host.context.globalState.data.settings;
  assert.deepEqual([saved.statsOpen, saved.statsPeriod], [true, "all"]);
  assert.deepEqual(p.errors, []);
  p.close();
});

test("in the panel: the cost with the person's prices; a model with no price is a dash, and so is its total", async () => {
  const { host } = await setup({
    "claude-x": { input: 3, output: 15, cacheRead: 0.3 },
    "claude-opus-*": { input: 10, output: 50, cacheRead: 1, cacheWrite: 20, label: "API equivalent" },
  });
  const p = await openPage(host);
  await p.ready();
  p.document.querySelector('.tab[data-view="settings"]').dispatchEvent(new p.window.MouseEvent("click", { bubbles: true }));
  await p.idle();
  p.document.querySelector("#s-stats-d").open = true;
  p.document.querySelector("#s-stats-d").dispatchEvent(new p.window.Event("toggle"));
  await p.idle();
  const own = p.document.querySelector("#s-stats-own");
  assert.equal(own.querySelectorAll("th")[7].textContent, "Cost");
  // skill: (30000 × 3 + 8000 × 15) / 1e6; review: (2000 × 3 + 10000 × 0.3 + 900 × 15) / 1e6; Codex: no tokens, no cost
  assert.deepEqual(
    rowsOf(own).map((r) => [r[0], r[7]]),
    [
      ["Generate skill", "0.21"],
      ["Semantic review", "0.02"],
      ["Verification", ""],
      ["Total", "0.23"],
    ],
  );
  assert.match(own.textContent, /Cost with your prices per million tokens, from sessionlens\.tokenPrices/);
  const sessions = p.document.querySelector("#s-stats-sessions");
  // opus: (600000 × 10 + 1800000 × 1 + 100000 × 20 + 35000 × 50) / 1e6; haiku has no price
  assert.deepEqual(
    rowsOf(sessions).map((r) => [r[0], r[5]]),
    [
      ["claude-opus-x", "11.55"],
      ["claude-haiku-x", "—"],
      ["Total", "—"],
    ],
  );
  assert.equal(sessions.querySelectorAll("tr")[2].children[5].title, "No price for claude-haiku-x in sessionlens.tokenPrices");
  assert.match(sessions.textContent, /Cost with your prices per million tokens \(API equivalent\)/);
  assert.deepEqual(p.errors, []);
  p.close();
});

test("in the panel: nothing counted yet says so", async () => {
  const dir = tmp("sl-stats-");
  const host = bootHost({
    storageDir: dir,
    globalState: { storageVersion: 2, settings: { profile: "qa-ts", lint: false, modelPool: [], defaultModelId: null, statsOpen: true } },
  });
  const p = await openPage(host);
  await p.ready();
  p.document.querySelector('.tab[data-view="settings"]').dispatchEvent(new p.window.MouseEvent("click", { bubbles: true }));
  await p.idle();
  assert.equal(p.document.querySelector("#s-stats-own").textContent, "No request to a model in this period.");
  assert.equal(p.document.querySelector("#s-stats-sessions").textContent, "No session with token counts in this period.");
  p.close();
});

test("usage:summary: since is a time in ms", async () => {
  const V = require("../validate.js");
  assert.equal(V.validate("usage:summary", { since: 0 }), null);
  assert.equal(V.validate("usage:summary", {}), null);
  assert.equal(V.validate("usage:summary", { since: -1 }), "since must be a time in ms");
  assert.equal(V.validate("usage:summary", { since: "2026" }), "since must be a time in ms");
});
