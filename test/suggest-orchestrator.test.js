"use strict";
/* Path B of the suggested verdicts (0.1.148): the orchestrator suggests verdicts over MCP (suggest_verdicts) for a
   session it handed to the panel, by the key submit_session and get_report give each finding; the editor that took the
   session puts them into it next to a model's, marked as the orchestrator's, and the person takes one with Use or
   decides alone. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { load, root, M } = require("./helpers");
const { bootHost, openPage } = require("./host-panel");

const { Lens } = load();
const LensSuggest = require(M("suggest.js"));
const Inbox = require(path.join(root, "media", "inbox.js"));
const { createServer } = require(path.join(root, "cli", "lib", "mcp.js"));

const J = JSON.stringify;
const tmp = (name) => fs.mkdtempSync(path.join(os.tmpdir(), name));
async function until(fn, ms = 10000) {
  for (const t = Date.now(); !(await fn());) {
    if (Date.now() - t > ms) throw new Error("timed out");
    await new Promise((r) => setTimeout(r, 20));
  }
}
const CODE =
  "import { test, expect } from '@playwright/test';\ntest('R1: adds a todo', async ({ page }) => {\n  await page.goto('/');\n  await page.waitForTimeout(2000);\n  await expect(page.getByTestId('todo-title')).toHaveText(['Milk']);\n});\n";
const tool = (id, name, input, result) => [
  J({ type: "assistant", message: { role: "assistant", content: [{ type: "tool_use", id, name, input }] } }),
  J({ type: "user", message: { role: "user", content: [{ type: "tool_result", tool_use_id: id, content: result }] } }),
];
const LOG = [
  J({ type: "user", message: { role: "user", content: "Write a test for adding a todo" } }),
  ...tool("t1", "Write", { file_path: "tests/todo.spec.ts", content: CODE }, "ok"),
  ...tool("t2", "Bash", { command: "npx playwright test" }, "  1 passed (1.2s)\n"),
].join("\n");
const V = (verdict, reason, seq, quote, note) => ({ verdict, reason, evidence: { seq, quote }, note });

test("fromKeys: the orchestrator's variants by the finding's key, marked as its, at most three; nothing without a key or a verdict", () => {
  const events = [{ seq: 1, kind: "write", file: "a.spec.ts", new_content: "await page.waitForTimeout(2000);" }];
  const items = LensSuggest.fromKeys(
    [
      {
        key: "k1",
        confidence: 1.4,
        variants: [V("false", "the animation", 1, "waitForTimeout(2000)", "n"), V("confirm", "r", 1, "nope"), V("later", "r", 1, ""), V("false", "4th", 1, "")],
      },
      { key: "k2", variants: [{ verdict: "maybe", reason: "r" }] },
      { variants: [V("false", "no key", 1, "")] },
      null,
    ],
    events,
  );
  assert.deepEqual(Object.keys(items), ["k1"]);
  assert.equal(items.k1.confidence, 1);
  assert.deepEqual(
    items.k1.variants.map((v) => [v.v, v.found, v.by]),
    [
      ["fp", true, "orchestrator"],
      ["ok", false, "orchestrator"],
      ["later", false, "orchestrator"],
    ],
  );
  assert.equal(LensSuggest.fromKeys([{ key: "k", variants: [V("false", "r", 1, "")] }], events).k.confidence, null);
});

test("merge: one source in place of its earlier suggestions, the other's kept; the orchestrator's first", () => {
  const model = (r) => ({ v: "ok", reason: r, seq: 1, quote: "", found: false, note: "" });
  const orch = (r) => Object.assign(model(r), { v: "fp", by: "orchestrator" });
  const run1 = {
    at: "t1",
    model: "sonnet",
    items: { a: { confidence: 0.7, variants: [model("m-a")] }, b: { confidence: 0.5, variants: [model("m-b")] } },
    missing: 0,
  };
  let s = LensSuggest.merge(null, run1);
  assert.deepEqual(s, run1);
  s = LensSuggest.merge(
    s,
    { at: "t2", items: { a: { confidence: 0.9, variants: [orch("o-a")] }, c: { confidence: null, variants: [orch("o-c")] } } },
    "orchestrator",
  );
  assert.deepEqual([s.at, s.model, s.orchestrator], ["t1", "sonnet", { at: "t2" }]);
  assert.deepEqual(Object.fromEntries(Object.entries(s.items).map(([k, it]) => [k, [it.confidence, it.variants.map((v) => v.reason)]])), {
    a: [0.7, ["o-a", "m-a"]],
    b: [0.5, ["m-b"]],
    c: [null, ["o-c"]],
  });
  // the orchestrator again: its earlier ones are replaced, the model's stay
  s = LensSuggest.merge(s, { at: "t3", items: { b: { variants: [orch("o-b")] } } }, "orchestrator");
  assert.deepEqual(Object.fromEntries(Object.entries(s.items).map(([k, it]) => [k, it.variants.map((v) => v.reason)])), { a: ["m-a"], b: ["o-b", "m-b"] });
  // a new model run: its own in place of the model's, the orchestrator's kept, its time kept
  s = LensSuggest.merge(s, { at: "t4", model: "opus", items: { a: { confidence: 0.2, variants: [model("m2-a")] } }, missing: 1, truncated: true });
  assert.deepEqual([s.at, s.model, s.missing, s.truncated, s.orchestrator], ["t4", "opus", 1, true, { at: "t3" }]);
  assert.deepEqual(Object.fromEntries(Object.entries(s.items).map(([k, it]) => [k, [it.confidence, it.variants.map((v) => v.reason)]])), {
    a: [0.2, ["m2-a"]],
    b: [null, ["o-b"]],
  });
  // the orchestrator first with nothing before it
  assert.deepEqual(LensSuggest.merge(null, { at: "t", items: {} }, "orchestrator"), { at: "", model: "", missing: 0, orchestrator: { at: "t" }, items: {} });
});

test("a verdict names its variant among its source's: a model's stays the one used when the orchestrator's come first", () => {
  const m = (r) => ({ v: "ok", reason: r });
  const o = (r) => ({ v: "fp", reason: r, by: "orchestrator" });
  const vd = (variant, model) => ({ v: "ok", by: "suggestion", variant, model });
  const before = { variants: [m("m0"), m("m1")] };
  const after = { variants: [o("o0"), o("o1"), m("m0"), m("m1")] };
  // taken from the model's second, before and after the orchestrator's came
  assert.equal(LensSuggest.sourceIndex(before, 1), 1);
  assert.equal(LensSuggest.variantIndex(before, vd(1, "sonnet")), 1);
  assert.equal(LensSuggest.variantIndex(after, vd(1, "sonnet")), 3);
  // the orchestrator's second
  assert.equal(LensSuggest.sourceIndex(after, 1), 1);
  assert.equal(LensSuggest.sourceIndex(after, 2), 0);
  assert.equal(LensSuggest.variantIndex(after, vd(1, "orchestrator")), 1);
  // none: not from a suggestion, no number, a number its source does not have, no item
  assert.equal(LensSuggest.variantIndex(after, { v: "ok" }), -1);
  assert.equal(LensSuggest.variantIndex(after, { v: "ok", variant: 0, model: "sonnet" }), -1, "the person's own: no by");
  assert.equal(LensSuggest.variantIndex(after, vd(undefined, "sonnet")), -1);
  assert.equal(LensSuggest.variantIndex(after, vd(2, "orchestrator")), -1);
  assert.equal(LensSuggest.variantIndex(before, vd(0, "orchestrator")), -1);
  assert.equal(LensSuggest.variantIndex(null, vd(0, "sonnet")), -1);
});

test("media/inbox.js: the suggestions file, replaced by a later call; a broken one is removed", () => {
  const home = tmp("sl-orch-inbox-");
  assert.deepEqual(Inbox.pendingSuggestions(home), []);
  assert.throws(() => Inbox.putSuggestions(home, "../x", []), /no such inbox id/);
  Inbox.putSuggestions(home, "abcd-1", [{ key: "k", variants: [] }]);
  Inbox.putSuggestions(home, "abcd-1", [{ key: "k2", variants: [] }]);
  fs.writeFileSync(path.join(Inbox.suggestDir(home), "abcd-2.json"), "{broken");
  fs.writeFileSync(path.join(Inbox.suggestDir(home), "abcd-3.json"), J({ schema: Inbox.SUGGEST, id: "other", findings: [] }));
  fs.writeFileSync(path.join(Inbox.suggestDir(home), "notes.txt"), "kept");
  const got = Inbox.pendingSuggestions(home);
  assert.deepEqual(
    got.map((x) => [x.id, x.body.findings[0].key]),
    [["abcd-1", "k2"]],
  );
  assert.deepEqual(fs.readdirSync(Inbox.suggestDir(home)).sort(), ["abcd-1.json", "notes.txt"]);
  // the inbox's own pass does not take it for an item
  assert.deepEqual(Inbox.claim(home, "vscode-1"), []);
});

const call = (s, name, args) => s.handle({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } });

test("suggest_verdicts: for a session handed to the panel, checked, kept for its editor; the findings carry their key", async () => {
  const home = tmp("sl-orch-mcp-");
  const s = createServer({ cwd: home, home, profile: "qa-ts" });
  const sub = (await call(s, "submit_session", { text: LOG, toPanel: true })).result.structuredContent;
  const f = sub.findings.find((x) => x.check === "sleep_or_skip_added");
  assert.equal(f.key, Lens.fkey(f), "the panel's key: check, step and wording");
  const id = sub.panel.inbox;
  const ok = (
    await call(s, "suggest_verdicts", {
      id,
      findings: [{ key: f.key, confidence: 0.6, variants: [V("false", "the app animates", 1, "waitForTimeout(2000)", "an animation")] }],
    })
  ).result.structuredContent;
  assert.deepEqual([ok.schema, ok.state, ok.findings, ok.variants], ["sessionlens/mcp-suggest@1", "waiting", 1, 1]);
  assert.match(ok.says, /Kept until an editor takes the session/);
  const [w] = Inbox.pendingSuggestions(home);
  assert.deepEqual(w.body.findings, [{ key: f.key, confidence: 0.6, variants: [V("false", "the app animates", 1, "waitForTimeout(2000)", "an animation")] }]);
  // what it refuses, saying why
  const err = async (args) => {
    const r = await call(s, "suggest_verdicts", args);
    return r.result.isError ? r.result.content[0].text : "accepted";
  };
  assert.match(await err({ id: "nope-1", findings: [] }), /no session was handed to the panel with id "nope-1"/);
  assert.match(await err({ id, findings: [] }), /findings: 1 to 500 entries/);
  assert.match(await err({ id, findings: [{ key: "", variants: [V("false", "r")] }] }), /findings\[0\]\.key/);
  assert.match(await err({ id, findings: [{ key: "k", variants: [] }] }), /findings\[0\]\.variants: 1 to 3/);
  assert.match(await err({ id, findings: [{ key: "k", variants: [1, 2, 3, 4].map(() => V("false", "r")) }] }), /findings\[0\]\.variants: 1 to 3/);
  assert.match(await err({ id, findings: [{ key: "k", variants: [{ verdict: "ok", reason: "r" }] }] }), /verdict: confirm, false or later/);
  assert.match(await err({ id, findings: [{ key: "k", variants: [{ verdict: "false", reason: " " }] }] }), /reason: one sentence/);
  // with no evidence or note: kept as none
  await call(s, "suggest_verdicts", { id, findings: [{ key: "k", variants: [{ verdict: "later", reason: "ask the person" }] }] });
  assert.deepEqual(Inbox.pendingSuggestions(home)[0].body.findings, [
    { key: "k", variants: [{ verdict: "later", reason: "ask the person", evidence: { seq: -1, quote: "" }, note: "" }] },
  ]);
  // a session the person deleted
  Inbox.writeResult(home, id, { state: "deleted", editor: "vscode" });
  assert.match(await err({ id, findings: [{ key: "k", variants: [V("false", "r")] }] }), /the person deleted that session/);
});

async function host(home) {
  const h = bootHost({
    /* no blind sample (0.8.14): the session's id comes from the inbox, a new one each run, and the sample would hide the
       suggestions of one run in five (test/blind-sample.test.js tests it) */
    globalState: {
      settings: { profile: "qa-ts", rulesTarget: "claude", provider: "local", model: "m", modelPool: [], defaultModelId: null, lint: false, blindShare: 0 },
    },
    // the project's folder, where the orchestrator's server runs, is open in the window
    vscode: { workspaceFolders: [{ uri: { scheme: "file", fsPath: home } }], config: { global: { "sessionlens.minGapMs": 0 } } },
    beforeActivate: (ext) => ext._test.setInboxHome(() => home),
  });
  await h.ext._test.takeInbox();
  return h;
}

test("the editor that took the session puts the suggestions into it; the panel shows them as the orchestrator's", async () => {
  const home = tmp("sl-orch-host-");
  fs.mkdirSync(Inbox.inboxDir(home), { recursive: true });
  const h = await host(home);
  const s = createServer({ cwd: home, home, profile: "qa-ts" });
  const sub = (await call(s, "submit_session", { text: LOG, name: "todo", toPanel: true })).result.structuredContent;
  const id = sub.panel.inbox;
  const [made] = await h.ext._test.takeInbox();
  // the sidebar analyzes it; the keys are the panel's own, from get_report (its settings may differ from the server's)
  const sb = await openPage(h);
  await sb.ready();
  await until(() => Inbox.stateOf(home, id).state === "open");
  const rep = (await call(s, "get_report", { id })).result.structuredContent;
  const f = rep.findings.find((x) => x.check === "sleep_or_skip_added");
  assert.equal(f.key, Lens.fkey(f));
  // the session's tab is open when the suggestions come: it shows them without being opened again
  const p = await openPage(h, { sessionId: made.id });
  await p.ready();
  const q = (sel) => p.document.querySelector(sel);
  const cardOf = () => q(`#findings .f[data-k="${f.key.replace(/["\\]/g, "\\$&")}"]`);
  assert.equal(cardOf().querySelector(".sg-v"), null);
  const shownOf = (c) => [...c.querySelectorAll(".sg-v")].map((v) => v.querySelector(".sg-verdict").textContent + " — " + v.querySelector(".sg-r").textContent);
  await call(s, "suggest_verdicts", {
    id,
    findings: [{ key: f.key, variants: [V("false", "the app animates for 2 s", 1, "waitForTimeout(2000)", "an animation")] }],
  });
  // another editor's session: not this one's to take
  const result = path.join(Inbox.resultsDir(home), id + ".json");
  const mine = fs.readFileSync(result, "utf8");
  fs.writeFileSync(result, mine.replace('"editor":"vscode"', '"editor":"cursor"'));
  await h.ext._test.takeInbox();
  assert.equal(Inbox.pendingSuggestions(home).length, 1, "left for the editor that has it");
  fs.writeFileSync(result, mine);
  await h.ext._test.takeInbox();
  assert.deepEqual(Inbox.pendingSuggestions(home), [], "taken");
  const got = await sb.window.__slSessionGet(made.id);
  const it = got.session.suggest.items[f.key];
  assert.deepEqual(
    it.variants.map((v) => [v.v, v.by, v.found]),
    [["fp", "orchestrator", true]],
  );
  assert.ok(got.session.suggest.orchestrator.at);
  sb.close();

  // the tab: the orchestrator's variant, its status, and Use names it
  await until(() => cardOf() && cardOf().querySelector(".sg-v"));
  const card = cardOf();
  assert.deepEqual(shownOf(card), ["Orchestrator: False — the app animates for 2 s"]);
  assert.match(card.querySelector(".sg-l").title, /the orchestrator's first/);
  assert.match(q("#sg-status").textContent, /^The orchestrator's for 1 of \d+ findings · \d{4}-\d\d-\d\d \d\d:\d\d$/);
  card.querySelector(".sg-use").dispatchEvent(new p.window.MouseEvent("click", { bubbles: true }));
  await until(async () => {
    const r = await p.window.__slSessionGet(made.id);
    return r.session.verdicts[f.key];
  });
  const vd = (await p.window.__slSessionGet(made.id)).session.verdicts[f.key];
  assert.deepEqual([vd.v, vd.note, vd.by, vd.model, vd.variant], ["fp", "an animation", "suggestion", "orchestrator", 0]);
  // get_report says the person took the orchestrator's suggestion
  const personNow = async () => {
    const r = (await call(s, "get_report", { id })).result.structuredContent;
    const x = (r.findings || []).find((y) => y.key === f.key);
    return x && x.person;
  };
  await until(async () => (await personNow()) && (await personNow()).from === "orchestrator");
  assert.deepEqual(await personNow(), { verdict: "fp", note: "an animation", from: "orchestrator" });
  // a model's run next: its variants after the orchestrator's, which stay
  const shown = (await p.window.__slSessionGet(made.id)).session.findings;
  const answer = {
    findings: shown.map((_, i) => ({ id: "F" + (i + 1), confidence: 0.5, variants: [V("confirm", "a fixed wait", 1, "waitForTimeout(2000)", "n")] })),
  };
  p.window.LensAI.setTransport(async () => ({ text: J(answer) }));
  q("#sg-run").dispatchEvent(new p.window.MouseEvent("click", { bubbles: true }));
  await until(() => !q("#sg-run").disabled && /local\/m/.test(q("#sg-status").textContent));
  await p.idle();
  const card2 = q(`#findings .f[data-k="${f.key.replace(/["\\]/g, "\\$&")}"]`);
  assert.deepEqual(shownOf(card2), ["Orchestrator: False — the app animates for 2 s", "Confirm — a fixed wait"]);
  assert.match(q("#sg-status").textContent, /^Suggestions for \d+ of \d+ findings · local\/m · .* · the orchestrator's for 1 of \d+ findings · /);
  // Use the model's variant (second in the list); the orchestrator then sends two: the model's stays the one used
  card2
    .querySelectorAll(".sg-v")[1]
    .querySelector(".sg-use")
    .dispatchEvent(new p.window.MouseEvent("click", { bubbles: true }));
  await until(async () => (await p.window.__slSessionGet(made.id)).session.verdicts[f.key].v === "ok");
  const mv = (await p.window.__slSessionGet(made.id)).session.verdicts[f.key];
  assert.deepEqual([mv.variant, mv.model], [0, "local/m"], "the model's first, among the model's");
  await until(async () => (await personNow()).from === "model");
  assert.deepEqual(await personNow(), { verdict: "ok", note: "n", from: "model" });
  await call(s, "suggest_verdicts", { id, findings: [{ key: f.key, variants: [V("later", "ask the person", 1, ""), V("false", "the app animates", 1, "")] }] });
  await h.ext._test.takeInbox();
  await until(() => cardOf().querySelectorAll(".sg-v").length === 3);
  const card3 = cardOf();
  // the one used stays marked among the orchestrator's new two
  const used3 = card3.querySelector(".sg-v.used");
  assert.equal(used3.querySelector(".sg-verdict").textContent + " — " + used3.querySelector(".sg-r").textContent, "Confirm — a fixed wait");
  assert.deepEqual(
    [...card3.querySelectorAll(".sg-use")].map((b) => b.textContent),
    ["Use", "Use", "Used"],
  );
  assert.deepEqual(p.errors, []);
  p.close();
});

test("a session the person deleted, or not taken yet: the suggestions dropped, or kept for later", async () => {
  const home = tmp("sl-orch-gone-");
  fs.mkdirSync(Inbox.inboxDir(home), { recursive: true });
  const h = await host(home);
  const s = createServer({ cwd: home, home, profile: "qa-ts" });
  const id = (await call(s, "submit_session", { text: LOG, toPanel: true })).result.structuredContent.panel.inbox;
  Inbox.putSuggestions(home, id, [{ key: "k", variants: [V("later", "r", -1, "")] }]);
  // waiting: the item is not taken yet when the pass looks at the suggestions? it is taken first, in the same pass
  const [made] = await h.ext._test.takeInbox();
  assert.ok(made);
  assert.deepEqual(Inbox.pendingSuggestions(home), [], "the same pass: item first, then its suggestions");
  // one for a session deleted from the panel
  Inbox.putSuggestions(home, id, [{ key: "k", variants: [V("later", "r", -1, "")] }]);
  Inbox.writeResult(home, id, { state: "deleted", editor: "vscode" });
  await h.ext._test.takeInbox();
  assert.deepEqual(Inbox.pendingSuggestions(home), []);
  assert.ok(h.calls.output.some((l) => /suggestions for .* whose session is not here, dropped/.test(l)));
  // one for an item no editor has taken yet: kept
  fs.writeFileSync(path.join(Inbox.inboxDir(home), "zzzz-9.json"), "{}");
  Inbox.putSuggestions(home, "zzzz-9", [{ key: "k", variants: [V("later", "r", -1, "")] }]);
  fs.renameSync(path.join(Inbox.inboxDir(home), "zzzz-9.json"), path.join(Inbox.inboxDir(home), `zzzz-9.cursor-${process.pid}.taken`));
  await h.ext._test.takeInbox();
  assert.deepEqual(
    Inbox.pendingSuggestions(home).map((x) => x.id),
    ["zzzz-9"],
  );
});

/* 0.1.152: suggestions that come after the person marked the session reviewed. In the owner's DD24 of 07.12 the
   orchestrator waited for state open, as the tool's description said, and its suggestions came after Mark reviewed in
   two sessions of three: the person decided without them. Now the description says to suggest right after
   submit_session, and the editor says so when they still come late. */
test("suggestions that come after Mark reviewed: kept, and the person is told once, with Open", async () => {
  const home = tmp("sl-orch-late-");
  fs.mkdirSync(Inbox.inboxDir(home), { recursive: true });
  const h = await host(home);
  const s = createServer({ cwd: home, home, profile: "qa-ts" });
  const sub = (await call(s, "submit_session", { text: LOG, name: "late", toPanel: true })).result.structuredContent;
  const id = sub.panel.inbox;
  // the keys of submit_session's answer, right after it: the panel keeps them before its own analysis
  const key = sub.findings.find((x) => x.check === "sleep_or_skip_added").key;
  await call(s, "suggest_verdicts", { id, findings: [{ key, variants: [V("false", "an animation", 1, "")] }] });
  const [made] = await h.ext._test.takeInbox();
  assert.deepEqual(Inbox.pendingSuggestions(home), [], "taken in the pass that took the session");
  const early = (await h.ext._test.takeInbox(), h.calls.info.filter((m) => /came after you marked it reviewed/.test(m)));
  assert.deepEqual(early, [], "not reviewed: nothing to say");
  const sb = await openPage(h);
  await sb.ready();
  await until(() => Inbox.stateOf(home, id).state === "open");
  let got = await sb.window.__slSessionGet(made.id);
  // the panel's own key (here its regex finding, the server's was ESLint's): the suggestion moved to it (carryKeys)
  const pk = Lens.fkey(got.session.findings.find((x) => x.check === "sleep_or_skip_added"));
  assert.deepEqual(
    got.session.suggest.items[pk].variants.map((v) => v.by),
    ["orchestrator"],
  );
  // analyzed, not reviewed yet: the person will see them, nothing to say
  await call(s, "suggest_verdicts", { id, findings: [{ key: pk, variants: [V("false", "an animation", 1, "")] }] });
  await h.ext._test.takeInbox();
  assert.deepEqual(
    h.calls.info.filter((m) => /came after you marked it reviewed/.test(m)),
    [],
  );
  got = await sb.window.__slSessionGet(made.id);
  // the person marks it reviewed; the orchestrator sends again
  got.session.reviewed = true;
  assert.equal((await sb.window.__slSessionPut(got.session, { baseRev: got.rev })).ok, true);
  await call(s, "suggest_verdicts", { id, findings: [{ key: pk, variants: [V("later", "ask the person", 1, "")] }] });
  await h.ext._test.takeInbox();
  assert.deepEqual(
    h.calls.info.filter((m) => /came after you marked it reviewed/.test(m)),
    ['SessionLens: the orchestrator\'s suggestions for "late" came after you marked it reviewed'],
  );
  assert.ok(h.calls.output.some((l) => /suggestions for 1 finding of "late" .*, after it was marked reviewed$/.test(l)));
  got = await sb.window.__slSessionGet(made.id);
  assert.deepEqual(
    got.session.suggest.items[pk].variants.map((v) => v.v),
    ["later"],
    "kept",
  );
  // none of them names a finding the session has: nothing to say
  await call(s, "suggest_verdicts", { id, findings: [{ key: "no-such-key", variants: [V("later", "r", -1, "")] }] });
  await h.ext._test.takeInbox();
  assert.equal(h.calls.info.filter((m) => /came after you marked it reviewed/.test(m)).length, 1);
  sb.close();
});
