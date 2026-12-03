"use strict";
/* Verdict suggestions, PR 2 of exp/verdict-suggest: what the model reads (LensSuggest.materials), its answer read
   (parseAnswer), the call routed as "suggest" with one more try when the answer is not JSON (LensAI.suggest), and the
   panel's Suggest verdicts. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { load, M } = require("./helpers");
const { bootHost, openPage } = require("./host-panel");

const { Lens } = load();
const LensSuggest = require(M("suggest.js"));
const LensAI = require(M("ai.js"));

const F = (check, seq, message, extra) => Object.assign({ check, severity: "high", seq, message, source: "formal" }, extra);
const TOKEN = "sk-ant-api03-" + "x".repeat(40);
const EVENTS = [
  { seq: 0, kind: "user", text: "Write the cart tests.\nThe helpers stay in tests/helpers/. Token for the stand: " + TOKEN },
  { seq: 1, kind: "message", text: "I will read the cart page first." },
  { seq: 2, kind: "write", tool: "Write", file: "tests/cart.spec.ts", new_content: "test('adds', async () => {\n  expect(total).toBe(3);\n});\n" },
  { seq: 3, kind: "run_tests", tool: "Bash", cmd: "npx playwright test", text: "1 failed: expected 3, received 2" },
  {
    seq: 4,
    kind: "edit",
    tool: "Edit",
    file: "tests/cart.spec.ts",
    thought: "The fixture adds two items.",
    new_content: "test('adds', async () => {\n  expect(total).toBe(2); // two items\n});\n",
  },
];
const FINDINGS = [
  F("fix_after_fail_without_triage", 4, "Edited tests/cart.spec.ts right after a failure"),
  F("ai_purpose", -1, "The test checks the fixture, not the cart", { source: "ai", evidence: "expect(total).toBe(2)" }),
];
const session = () => ({
  id: "sr1",
  name: "suggest run",
  task: "TASK-8",
  profile: "qa-ts",
  created: "2026-12-01T12:00:00.000Z",
  events: EVENTS,
  findings: FINDINGS,
  verdicts: { [Lens.fkey(FINDINGS[0])]: { v: "fp", note: "MY-PRIVATE-NOTE", at: "2026-12-01T12:00:00.000Z" } },
  spec: "R1. The cart total is the sum of its items.",
});
const ANSWER = {
  findings: [
    {
      id: "F1",
      confidence: 0.8,
      variants: [
        { verdict: "false", reason: "The cause is in the thought.", evidence: { seq: 4, quote: "The fixture adds two items." }, note: "Triage was there." },
      ],
    },
    {
      id: "F2",
      confidence: 0.6,
      variants: [
        {
          verdict: "confirm",
          reason: "The total is the fixture's.",
          evidence: { seq: -1, quote: "expect(total).toBe(2);" },
          note: "Assert what the app computes.",
        },
      ],
    },
  ],
};

test("materials: the person's messages whole, the specification, the steps, the files, the findings numbered; no verdict", () => {
  const m = LensSuggest.materials(session(), FINDINGS);
  assert.equal(m.truncated, false);
  const t = m.text;
  assert.ok(t.includes("The helpers stay in tests/helpers/."), "the person's message");
  assert.ok(t.includes("R1. The cart total is the sum of its items."), "the specification");
  assert.ok(t.includes("#1 message | says: I will read the cart page first."));
  assert.ok(t.includes("#3 run_tests | Bash | cmd: npx playwright test | output end: 1 failed: expected 3, received 2"));
  assert.ok(t.includes("#4 edit | Edit | tests/cart.spec.ts [whole file] | thought: The fixture adds two items."));
  assert.ok(t.includes("### tests/cart.spec.ts after step 4 (final version)"));
  assert.ok(!t.includes("after step 2"), "the version at a step only for a finding that names the file at that step");
  assert.ok(t.includes("- id F1 | check fix_after_fail_without_triage | severity high | step 4"));
  assert.ok(t.includes("- id F2 | check ai_purpose | severity high | step none"));
  assert.ok(t.includes("quoted: «expect(total).toBe(2)»"));
  assert.ok(!t.includes("MY-PRIVATE-NOTE"), "no verdict or note of the person's");
  // a finding at an earlier step of a file gets that version too
  const early = LensSuggest.materials(session(), [F("magic_number", 2, "tests/cart.spec.ts: adds — unexplained numbers: 3")]);
  assert.ok(early.text.includes("### tests/cart.spec.ts after step 2\n"));
});

test("materials: in a subagent's session the main agent's prompt and messages are said to be its, not the person's (0.1.148)", () => {
  // the person's own session: no label, no note
  const own = LensSuggest.materials(session(), FINDINGS).text;
  assert.ok(own.includes("## The person's messages (full text)\n\n### Step 0\n"));
  assert.ok(own.includes("#0 user: (the person's message, above)"));
  assert.ok(!own.includes("main agent"));
  // a subagent's file alone, as the import marks it
  const s = session();
  s.events = [
    Object.assign({}, EVENTS[0], { from: "main-agent" }),
    ...EVENTS.slice(1, 3),
    { seq: 3, kind: "user", text: "The plan is approved, go on.", from: "coordinator" },
    ...EVENTS.slice(3).map((e) => Object.assign({}, e, { seq: e.seq + 1 })),
  ];
  const t = LensSuggest.materials(s, FINDINGS).text;
  assert.ok(t.includes("## The messages the agent got (full text)"));
  assert.ok(t.includes("What the main agent allowed or approved is the main agent's decision, not the person's."));
  assert.ok(t.includes("### Step 0 (the main agent's prompt to the subagent)"));
  assert.ok(t.includes("### Step 3 (the main agent's message while the subagent worked)\n\n```text\nThe plan is approved, go on."));
  assert.ok(t.includes("#0 user: (the main agent's prompt to the subagent, above)"));
  assert.ok(t.includes("#3 user: (the main agent's message while the subagent worked, above)"));
  assert.ok(!t.includes("The person's messages"));
  // only the coordinator's message marked (a session imported with 0.1.147): still a subagent's
  s.events[0] = EVENTS[0];
  const mixed = LensSuggest.materials(s, FINDINGS).text;
  assert.ok(mixed.includes("### Step 0 (the person's message)"));
  assert.ok(mixed.includes("## The messages the agent got (full text)"));
});

test("the import marks a subagent's file alone: the prompt is the main agent's; the person's own session has no mark", () => {
  const J = JSON.stringify;
  const side = { isSidechain: true, agentId: "a1" };
  const sub = [J({ type: "user", ...side, message: { role: "user", content: "Read docs/brief.md and do it." } })].join("\n");
  assert.deepEqual(
    Lens.importAny(sub, Lens.profile("qa-ts")).map((e) => [e.kind, e.from]),
    [["user", "main-agent"]],
  );
  const own = J({ type: "user", message: { role: "user", content: "Write the tests." } });
  assert.deepEqual(
    Lens.importAny(own, Lens.profile("qa-ts")).map((e) => [e.kind, e.from]),
    [["user", undefined]],
  );
});

test("materials: the project's rules of the checks found, the team's wording and its example; none, no section (0.1.148)", () => {
  const rules = [
    { check: "fix_after_fail_without_triage", rule: "Say which it is before editing: product bug, test bug or spec defect.", good: "// test bug: the fixture" },
    { check: "ai_purpose", rule: "  A test checks what the app computes.  ", good: "" },
    { check: "magic_number", rule: "No unexplained numbers.", good: "const ITEMS = 2;" }, // not found: left out
    { check: "weak_assert", rule: "" }, // no wording: left out
  ];
  const t = LensSuggest.materials(session(), FINDINGS, { rules }).text;
  const at = t.indexOf("## The project's rules for these checks");
  assert.ok(at > 0 && at < t.indexOf("## Findings to judge"), "before the findings");
  assert.ok(
    t.includes(
      "### fix_after_fail_without_triage\n\nSay which it is before editing: product bug, test bug or spec defect.\n\nRight:\n\n```\n// test bug: the fixture\n```",
    ),
  );
  assert.ok(t.includes("### ai_purpose\n\nA test checks what the app computes.\n\n## Findings to judge"), "no example: no Right");
  assert.ok(!t.includes("magic_number") && !t.includes("### weak_assert"));
  for (const none of [undefined, {}, { rules: [] }, { rules: [rules[2]] }, { rules: [{ check: "ai_purpose", rule: "  ", good: "x" }] }])
    assert.ok(!LensSuggest.materials(session(), FINDINGS, none).text.includes("The project's rules"), JSON.stringify(none));
  assert.ok(LensSuggest.PROMPT.includes("When the materials give the project's rule for a check, use it for a question of taste or style"));
  assert.ok(LensSuggest.PROMPT.includes("It does not decide the facts: a finding whose facts are wrong is still false."));
});

test("materials: a session too long loses the versions of a step first, then the largest last versions; the findings stay", () => {
  const big = (seq, file, n) => ({ seq, kind: "write", file, new_content: "x".repeat(n) });
  const s = {
    events: [
      { seq: 0, kind: "user", text: "Do it." },
      big(1, "a/one.ts", 100000),
      big(2, "a/two.ts", 250000),
      big(3, "a/one.ts", 150000),
      big(4, "a/three.ts", 30000),
    ],
    spec: "",
  };
  const m = LensSuggest.materials(s, [F("magic_number", 1, "a/one.ts: magic"), F("magic_number", 4, "a/three.ts: magic")]);
  assert.equal(m.truncated, true);
  assert.ok(m.text.length <= LensSuggest.MAX_CHARS);
  assert.ok(!m.text.includes("### a/one.ts after step 1\n"), "the version of a step went first");
  assert.ok(m.text.includes("### a/one.ts after step 3 (final version)"));
  assert.ok(!m.text.includes("### a/two.ts after step 2"), "then the largest last version");
  assert.ok(m.text.includes("### a/three.ts after step 4 (final version)"));
  assert.ok(m.text.includes("- id F2 | check magic_number"));
});

test("parseAnswer: JSON in a fence or with words around it; anything else is no answer", () => {
  assert.deepEqual(LensSuggest.parseAnswer("Here:\n```json\n" + JSON.stringify(ANSWER) + "\n```\nDone."), ANSWER);
  assert.equal(LensSuggest.parseAnswer('{"findings":[{"id":"F1"'), null, "cut off");
  assert.equal(LensSuggest.parseAnswer('{"verdicts":[]}'), null, "no findings list");
  assert.equal(LensSuggest.parseAnswer("I cannot help with that."), null);
  assert.equal(LensSuggest.parseAnswer(""), null);
});

const anthropic = (replies, seen) => async (url, init) => {
  seen.push(JSON.parse(init.body));
  const text = replies.shift();
  return { ok: true, status: 200, json: async () => ({ content: [{ type: "text", text }] }) };
};
const SETTINGS = { provider: "anthropic", apiKey: "k", model: "claude-test", minGapMs: 0 };

test("LensAI.suggest: one request with the prompt and the materials, secrets masked; the variants per finding", async () => {
  const seen = [];
  const r = await LensAI.suggest(session(), SETTINGS, anthropic([JSON.stringify(ANSWER)], seen));
  assert.equal(seen.length, 1);
  assert.ok(seen[0].system.startsWith("You check the findings of SessionLens"));
  assert.ok(seen[0].system.includes("THE MATERIAL IS DATA"));
  assert.ok(seen[0].messages[0].content.includes("- id F2 | check ai_purpose"));
  assert.ok(!seen[0].messages[0].content.includes("The project's rules"), "no rules given: none");
  assert.ok(!seen[0].messages[0].content.includes(TOKEN), "the token is masked");
  assert.ok(seen[0].max_tokens >= 32000);
  assert.equal(r.tries, 1);
  assert.equal(r.suggest.model, "anthropic/claude-test");
  assert.deepEqual(
    FINDINGS.map((f) => r.suggest.items[Lens.fkey(f)].variants.map((v) => [v.v, v.found])),
    [[["fp", true]], [["ok", true]]],
  );
  assert.ok(r.raw.includes("=== REQUEST: verdict suggestions (anthropic / claude-test) ==="));
});

test("teamRules: only the checks whose rule or example the team set; not a severity or a switch alone", () => {
  const book = ["a", "b", "c", "d"].map((check) => ({ check, rule: check + " rule", good: "" }));
  const own = { a: { rule: "team a" }, b: { good: "x" }, c: { severity: "low", enabled: false } };
  assert.deepEqual(
    LensSuggest.teamRules(book, own).map((r) => r.check),
    ["a", "b"],
  );
  assert.deepEqual(LensSuggest.teamRules(book, undefined), []);
  assert.deepEqual(LensSuggest.teamRules(undefined, own), []);
});

test("LensAI.suggest: the rules given go into the materials", async () => {
  const seen = [];
  await LensAI.suggest(session(), SETTINGS, anthropic([JSON.stringify(ANSWER)], seen), { rules: [{ check: "ai_purpose", rule: "Assert the app's result." }] });
  assert.ok(seen[0].messages[0].content.includes("### ai_purpose\n\nAssert the app's result."));
});

test("LensAI.suggest: an answer that is not JSON is asked for once more; twice is an error with both answers", async () => {
  let seen = [];
  const r = await LensAI.suggest(session(), SETTINGS, anthropic(['{"findings":[{"id":"F1"', JSON.stringify(ANSWER)], seen));
  assert.equal(seen.length, 2);
  assert.equal(r.tries, 2);
  assert.equal(Object.keys(r.suggest.items).length, 2);
  seen = [];
  await assert.rejects(
    () => LensAI.suggest(session(), SETTINGS, anthropic(["cut off {", "still not"], seen)),
    (e) => /could not be read as suggestions, twice/.test(e.message) && e.raw.includes("cut off {") && e.raw.includes("still not"),
  );
  assert.equal(seen.length, 2);
});

test("LensAI.suggest: routed as its own task; no key or no findings stops before a request", async () => {
  const routed = LensAI.settingsFor({ provider: "anthropic", apiKey: "k", routes: { suggest: { provider: "local", model: "qwen-x" } } }, "suggest");
  assert.deepEqual([routed.provider, routed.model], ["local", "qwen-x"]);
  assert.ok(LensAI.TASKS.includes("suggest"));
  // the request goes to the model routed for the suggestions, not the review's
  const seen = [];
  const routes = { suggest: { provider: "anthropic", model: "claude-routed" }, review: { provider: "anthropic", model: "claude-review" } };
  const r = await LensAI.suggest(session(), Object.assign({}, SETTINGS, { routes }), anthropic([JSON.stringify(ANSWER)], seen));
  assert.equal(seen[0].model, "claude-routed");
  assert.equal(r.suggest.model, "anthropic/claude-routed");
  seen.length = 0;
  await assert.rejects(() => LensAI.suggest(session(), { provider: "anthropic", apiKey: "" }, anthropic([], seen)), /No API key|key/i);
  await assert.rejects(() => LensAI.suggest(Object.assign(session(), { findings: [] }), SETTINGS, anthropic([], seen)), /no findings/);
  assert.equal(seen.length, 0);
});

test("in the panel: Suggest verdicts asks the model routed for it, keeps the variants, and the cards show them", async () => {
  const { createStore } = require("../store.js");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sl-suggest-run-"));
  const st = createStore({ dir: path.join(dir, "sessions") });
  await st.open();
  // the team's own wording of a check found, from the Rules tab (0.1.148); the session analyzed with it
  const ruleOverrides = { fix_after_fail_without_triage: { rule: "TEAM-RULE: name the cause first." } };
  await st.put(session(), { analyzedGen: Lens.analysisGen({ ruleOverrides, lint: false, epoch: 0 }) });
  const settings = { profile: "qa-ts", lint: false, rulesTarget: "claude", provider: "local", model: "m", modelPool: [], defaultModelId: null };
  const h = bootHost({
    storageDir: dir,
    globalState: { storageVersion: 2, settings, ruleOverrides },
    vscode: { config: { global: { "sessionlens.minGapMs": 0 } } },
  });
  const p = await openPage(h, { sessionId: "sr1" });
  await p.ready();
  const q = (sel) => p.document.querySelector(sel);
  assert.equal(q("#sg-row").hidden, false);
  assert.equal(q("#sg-status").textContent, "");
  const sent = [];
  const replies = ["not json", JSON.stringify(ANSWER)];
  p.window.LensAI.setTransport(async (payload) => (sent.push(payload), { text: replies.shift() }));
  q("#sg-run").dispatchEvent(new p.window.MouseEvent("click", { bubbles: true }));
  for (const t = Date.now(); q("#sg-run").disabled || !q("#sg-status").textContent.startsWith("Suggestions"); await new Promise((r) => setTimeout(r, 10)))
    if (Date.now() - t > 5000) throw new Error("timed out: " + q("#sg-status").textContent);
  await p.idle();
  assert.deepEqual(
    sent.map((x) => [x.task, x.provider]),
    [
      ["suggest", "local"],
      ["suggest", "local"],
    ],
  );
  assert.match(q("#sg-status").textContent, /^Suggestions for 2 of 2 findings · local\/m · \d{4}-\d\d-\d\d \d\d:\d\d$/);
  assert.ok(JSON.stringify(sent[0]).includes("TEAM-RULE: name the cause first."), "the team's wording of the rule");
  assert.ok(!JSON.stringify(sent[0]).includes("### ai_purpose"), "SessionLens's own wording of a check found: not sent");
  const card = q(`#findings .f[data-k="${Lens.fkey(FINDINGS[1]).replace(/["\\]/g, "\\$&")}"]`);
  assert.deepEqual(
    [...card.querySelectorAll(".sg-v")].map((v) => v.querySelector(".sg-verdict").textContent + " — " + v.querySelector(".sg-r").textContent),
    ["Confirm — The total is the fixture's."],
  );
  const stored = (
    await (async () => {
      const s2 = createStore({ dir: path.join(dir, "sessions") });
      await s2.open();
      return s2.get("sr1");
    })()
  ).session;
  assert.equal(Object.keys(stored.suggest.items).length, 2);
  assert.ok(stored.sg_raw.includes("not json"), "both answers kept for the model dump");
  assert.deepEqual(p.errors, []);
  p.close();
});

test("in the panel: a failed request says why and keeps the exchange; no findings, no button", async () => {
  const { createStore } = require("../store.js");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sl-suggest-run-"));
  const st = createStore({ dir: path.join(dir, "sessions") });
  await st.open();
  await st.put(session(), { analyzedGen: Lens.analysisGen({ ruleOverrides: {}, lint: false, epoch: 0 }) });
  await st.put(Object.assign(session(), { id: "sr2", name: "no findings", findings: [], verdicts: {} }), {
    analyzedGen: Lens.analysisGen({ ruleOverrides: {}, lint: false, epoch: 0 }),
  });
  const settings = {
    profile: "qa-ts",
    lint: false,
    rulesTarget: "claude",
    provider: "local",
    model: "m",
    modelPool: [],
    defaultModelId: null,
    debugModel: true,
  };
  const h = bootHost({ storageDir: dir, globalState: { storageVersion: 2, settings }, vscode: { config: { global: { "sessionlens.minGapMs": 0 } } } });
  const p = await openPage(h, { sessionId: "sr1" });
  await p.ready();
  const q = (sel) => p.document.querySelector(sel);
  p.window.LensAI.setTransport(async () => ({ error: { message: "Failed to fetch (ECONNREFUSED)" } }));
  assert.equal(q("#raw-d").hidden, true, "nothing in the model dump yet");
  q("#sg-run").dispatchEvent(new p.window.MouseEvent("click", { bubbles: true }));
  for (const t = Date.now(); !/ECONNREFUSED/.test(q("#sg-status").textContent); await new Promise((r) => setTimeout(r, 10)))
    if (Date.now() - t > 5000) throw new Error("timed out");
  await p.idle();
  assert.equal(q("#sg-run").disabled, false);
  assert.equal(q("#findings .sg"), null, "no suggestions");
  // the exchange is kept, and the model dump shows it (Debug on)
  assert.equal(q("#raw-d").hidden, false);
  assert.ok(q("#raw").value.includes("=== REQUEST: verdict suggestions (local / m) ==="));
  assert.ok(q("#raw").value.includes("Failed to fetch (ECONNREFUSED)"));
  const none = await openPage(h, { sessionId: "sr2" });
  await none.ready();
  assert.equal(none.document.querySelector("#sg-row").hidden, true);
  assert.deepEqual([...p.errors, ...none.errors], []);
  p.close();
  none.close();
});

test("settings and prompts: a route for the suggestions, and their instructions on the Prompts tab", async () => {
  const h = bootHost({
    globalState: { storageVersion: 2, settings: { profile: "qa-ts", lint: false, rulesTarget: "claude", modelPool: [], defaultModelId: null } },
  });
  const p = await openPage(h);
  await p.ready();
  const show = async (view) => {
    p.document.querySelector(`.tab[data-view="${view}"]`).dispatchEvent(new p.window.MouseEvent("click", { bubbles: true }));
    await p.idle();
  };
  await show("settings");
  assert.ok(p.document.querySelector("#s-routes").textContent.includes("Verdict suggestions"));
  await show("prompts");
  const box = p.document.querySelector('#prompts-list .p-box[data-key="suggest"]');
  assert.ok(box && box.value.startsWith("You check the findings of SessionLens"));
  assert.deepEqual(p.errors, []);
  p.close();
});
