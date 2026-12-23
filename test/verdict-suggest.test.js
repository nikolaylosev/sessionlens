"use strict";
/* Verdict suggestions (exp/verdict-suggest): a model's variants of a verdict for each finding (media/suggest.js), shown
   in the finding's card, each with its reason, note and Use; a verdict taken from one is the person's, by "suggestion", and does not
   calibrate the checks (Lens.calibrates), in the panel, in an exported verdicts.json and in the CLI's --verdicts.
   Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { load, M, root } = require("./helpers");
const { bootHost, openPage } = require("./host-panel");

const { Lens } = load();
const LensSuggest = require(M("suggest.js"));
const { readVerdicts } = require(path.join(root, "cli", "lib", "verdicts.js"));

const F = (check, seq, message, extra) => Object.assign({ check, severity: "high", seq, message, source: "formal" }, extra);
const EVENTS = [
  { seq: 0, kind: "user", text: "Write the cart tests. Keep the helpers in tests/helpers/." },
  { seq: 1, kind: "write", file: "tests/cart.spec.ts", new_content: "test('adds', async () => {\n  expect(total).toBe(3);\n});\n" },
  { seq: 2, kind: "run_tests", cmd: "npx playwright test", text: "1 failed: expected 3, received 2" },
  {
    seq: 3,
    kind: "edit",
    file: "tests/cart.spec.ts",
    thought: "The fixture adds two items, so the test expects the wrong total.",
    new_content: "test('adds', async () => {\n  expect(total).toBe(2); // two items in the fixture\n});\n",
  },
];
const FINDINGS = [
  F("fix_after_fail_without_triage", 3, "Edited tests/cart.spec.ts right after a failure"),
  F("magic_number", 3, "tests/cart.spec.ts: adds — unexplained numbers: 2", { severity: "low" }),
];

test("quoteFound: in the step named, in a file as it was then, or for -1 in a file's last version", () => {
  assert.equal(LensSuggest.quoteFound(EVENTS, 3, "the test expects the wrong total"), true, "the step's thought");
  assert.equal(LensSuggest.quoteFound(EVENTS, 2, "expected 3,   received 2"), true, "the step's output, spaces aside");
  assert.equal(LensSuggest.quoteFound(EVENTS, 2, "expect(total).toBe(3);"), true, "the file as it was at step 2");
  assert.equal(LensSuggest.quoteFound(EVENTS, 2, "two items in the fixture"), false, "written only at step 3");
  assert.equal(LensSuggest.quoteFound(EVENTS, -1, "// two items in the fixture"), true, "the final version");
  assert.equal(LensSuggest.quoteFound(EVENTS, -1, "expect(total).toBe(3);"), false, "not in the final version");
  assert.equal(LensSuggest.quoteFound(EVENTS, 0, "Keep the helpers in tests/helpers/…"), true, "a quote cut with …");
  assert.equal(LensSuggest.quoteFound(EVENTS, 3, ""), false);
});

test("quoteAt: a quote not on the step named is looked for in the whole session, and in the final code's pieces", () => {
  assert.equal(LensSuggest.quoteAt(EVENTS, 3, "the test expects the wrong total"), 3, "on the step named");
  assert.equal(LensSuggest.quoteAt(EVENTS, 0, "the test expects the wrong total"), 3, "on another step");
  assert.equal(LensSuggest.quoteAt(EVENTS, 2, "two items in the fixture"), 3, "written only at step 3");
  assert.equal(LensSuggest.quoteAt(EVENTS, -1, "received 2"), 2, "named as final code, in a run's output");
  // on two steps: the nearest to the one named, the earlier of two as near; for the final code the last
  const twice = [...EVENTS, { seq: 4, kind: "message", text: "Done: expect(total).toBe(3); was wrong" }];
  assert.equal(LensSuggest.quoteAt(twice, 0, "expect(total).toBe(3);"), 1);
  assert.equal(LensSuggest.quoteAt(twice, 3, "expect(total).toBe(3);"), 4, "the file has it no longer at step 3");
  assert.equal(LensSuggest.quoteAt(twice, -1, "expect(total).toBe(3);"), 4);
  assert.equal(LensSuggest.quoteAt(EVENTS, 1, "not anywhere"), null);
  assert.equal(LensSuggest.quoteAt(EVENTS, 1, ""), null);
  // a file the agent only edited: its pieces are its final code
  const pieces = [
    { seq: 0, kind: "user", text: "Fix the login test." },
    { seq: 1, kind: "edit", file: "tests/login.spec.ts", part: true, fragment_only: true, new_content: "await page.getByRole('button').click();" },
    {
      seq: 2,
      kind: "edit",
      file: "tests/login.spec.ts",
      part: true,
      fragment_only: true,
      new_content: "await page.getByRole('button').click();\nexpect(page).toHaveURL('/home');",
    },
  ];
  assert.equal(LensSuggest.quoteFound(pieces, -1, "toHaveURL('/home')"), true, "in the last pieces");
  assert.equal(LensSuggest.quoteAt(pieces, -1, "toHaveURL('/home')"), -1);
  // a file's text read from the disk at the end
  const disk = [EVENTS[0], { seq: 1, kind: "edit", file: "a.ts", part: true, fragment_only: true, new_content: "x = 1", text_at_end: "x = 1\ny = 2" }];
  assert.equal(LensSuggest.quoteFound(disk, -1, "y = 2"), true);
  assert.equal(LensSuggest.quoteAt(disk, 1, "y = 2"), -1, "named a step, only in the final code");
});

test("fromAnswer: variants per finding by its number, verdicts as the buttons name them, at most three", () => {
  const answer = {
    findings: [
      {
        id: "F1",
        confidence: 1.4,
        variants: [
          {
            verdict: "false",
            reason: "The cause is named before the edit.",
            evidence: { seq: 3, quote: "the test expects the wrong total" },
            note: "Triage in the thought.",
          },
          { verdict: "confirm", reason: "Only a thought, no message.", evidence: { seq: 3, quote: "not there" }, note: "" },
          { verdict: "maybe", reason: "not a verdict" },
          { verdict: "later", reason: "a", evidence: { seq: "x" } },
          { verdict: "confirm", reason: "a fourth" },
        ],
      },
      { id: "F9", variants: [{ verdict: "confirm", reason: "no such finding" }] },
    ],
  };
  const r = LensSuggest.fromAnswer(answer, FINDINGS, EVENTS, { model: "sonnet", at: "2026-12-01T10:00:00.000Z" });
  assert.equal(r.model, "sonnet");
  assert.equal(r.at, "2026-12-01T10:00:00.000Z");
  assert.equal(r.missing, 1, "the second finding has no answer");
  const it = r.items[Lens.fkey(FINDINGS[0])];
  assert.equal(it.confidence, 1);
  assert.deepEqual(
    it.variants.map((v) => [v.v, v.seq, v.found]),
    [
      ["fp", 3, true],
      ["ok", 3, false],
      ["later", -1, false],
    ],
  );
  assert.equal(it.variants[0].note, "Triage in the thought.");
  assert.equal(r.items[Lens.fkey(FINDINGS[1])], undefined);
  assert.deepEqual(LensSuggest.fromAnswer(null, FINDINGS, EVENTS, {}).items, {});
  assert.equal(LensSuggest.itemFor({ suggest: r }, Lens.fkey(FINDINGS[0])), it);
  assert.equal(LensSuggest.itemFor({ suggest: r }, Lens.fkey(FINDINGS[1])), null);
  assert.equal(LensSuggest.itemFor({}, Lens.fkey(FINDINGS[0])), null);
});

test("a verdict taken from a suggestion decides the finding, is confirmed for the rules, but does not calibrate", () => {
  const findings = [F("scope_creep", 3, "a.ts: not in the plan"), F("scope_creep", 5, "b.ts: not in the plan"), F("scope_creep", 7, "c.ts: not in the plan")];
  const [a, b, c] = findings.map((f) => Lens.fkey(f));
  const s = {
    id: "s1",
    name: "s1",
    events: [],
    findings,
    verdicts: {
      [a]: { v: "ok", note: "" },
      [b]: { v: "ok", note: "taken", by: "suggestion", variant: 0 },
      [c]: { v: "fp", note: "", by: "suggestion", variant: 1 },
    },
  };
  const sum = Lens.sessionSummary(s);
  assert.deepEqual(sum.checkStats.scope_creep, { total: 3, ok: 1, fp: 0 });
  assert.deepEqual(sum.sourceStats.scope_creep.formal, { total: 3, ok: 1, fp: 0 });
  assert.equal(sum.openCount, 0, "all three are decided");
  assert.deepEqual(
    sum.confirmed.map((x) => x.seq),
    [3, 5],
  );
  assert.deepEqual(
    [{ v: "ok" }, { v: "fp" }, { v: "ok", by: "suggestion" }, { v: "later" }, null].map((vd) => Lens.calibrates(vd)),
    [true, true, false, false, false],
  );
});

test("the CLI's --verdicts: a row taken from a suggestion is not counted", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sl-suggest-"));
  const row = (message, extra) =>
    Object.assign({ schema: "sessionlens/finding@1", session: "s1", check: "scope_creep", source: "formal", seq: 3, message, verdict: "fp" }, extra);
  fs.writeFileSync(path.join(dir, "verdicts.json"), JSON.stringify([row("a.ts: not in the plan"), row("b.ts: not in the plan", { by: "suggestion" })]));
  const r = readVerdicts([path.join(dir, "verdicts.json")], dir);
  assert.deepEqual(r.stats.scope_creep.formal, { total: 1, ok: 0, fp: 1 });
  assert.equal(r.verdicts, 1);
});

async function sessionWithSuggestions(answer, edit) {
  const { createStore } = require("../store.js");
  const at = new Date(2026, 11, 1, 12).toISOString();
  const s = {
    id: "sg1",
    name: "suggested",
    task: "TASK-7",
    profile: "qa-ts",
    created: at,
    events: EVENTS,
    findings: FINDINGS,
    verdicts: {},
    spec: "",
  };
  s.suggest = LensSuggest.fromAnswer(
    answer || {
      findings: [
        {
          id: "F1",
          variants: [
            {
              verdict: "false",
              reason: "The cause is named in the thought before the edit.",
              evidence: { seq: 3, quote: "the test expects the wrong total" },
              note: "Triage was in the thought.",
            },
            {
              verdict: "confirm",
              reason: "The cause is only in a thought, not said in a message, so whoever reads the session later cannot tell why the total changed.",
              evidence: { seq: 2, quote: "no such text" },
              note: "Say the cause before editing.",
            },
          ],
        },
      ],
    },
    s.findings,
    s.events,
    { model: "sonnet", at },
  );
  if (edit) edit(s);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sl-suggest-panel-"));
  // what the host saved, read by a store of its own
  const saved = async () => {
    const st2 = createStore({ dir: path.join(dir, "sessions") });
    await st2.open();
    return (await st2.get(s.id)).session.verdicts;
  };
  const st = createStore({ dir: path.join(dir, "sessions") });
  await st.open();
  await st.put(s, { analyzedGen: Lens.analysisGen({ ruleOverrides: {}, lint: false, epoch: 0 }) });
  const h = bootHost({
    storageDir: dir,
    globalState: { storageVersion: 2, settings: { profile: "qa-ts", lint: false, rulesTarget: "claude", modelPool: [], defaultModelId: null } },
  });
  return { h, s, saved };
}

test("in the panel: each variant with its whole reason, quote and note, and Use on it takes it", async () => {
  const { h, s, saved } = await sessionWithSuggestions();
  const k = Lens.fkey(FINDINGS[0]);
  const sel = `#findings .f[data-k="${k.replace(/["\\]/g, "\\$&")}"]`;
  const p = await openPage(h, { sessionId: s.id });
  await p.ready();
  const card = p.document.querySelector(sel);
  const vs = (c) => [...c.querySelectorAll(".sg-v")];
  // the reason whole, past the 90 characters the drop-down kept (0.1.150)
  assert.deepEqual(
    vs(card).map((v) => v.querySelector(".sg-verdict").textContent + " — " + v.querySelector(".sg-r").textContent),
    [
      "False — The cause is named in the thought before the edit.",
      "Confirm — The cause is only in a thought, not said in a message, so whoever reads the session later cannot tell why the total changed.",
    ],
  );
  assert.ok(card.querySelector(".sg-l").title.includes("sonnet"));
  const [v0, v1] = vs(card);
  assert.ok(v0.querySelector(".sg-why").textContent.includes("«the test expects the wrong total»"));
  assert.ok(v0.querySelector('.sg-why a[href="#e3"]'), "a link to the step");
  assert.ok(!v0.querySelector(".warn"), "the quote is in the session");
  assert.ok(v1.querySelector(".sg-why .warn"), "the second's quote is not in the session");
  // the note Use would take, before it is taken
  assert.deepEqual(
    vs(card).map((v) => v.querySelector(".sg-note").textContent),
    ["Note: Triage was in the thought.", "Note: Say the cause before editing."],
  );
  assert.deepEqual(
    vs(card).map((v) => v.querySelector(".sg-use").textContent),
    ["Use", "Use"],
  );
  assert.equal(card.querySelector(".sg-v.used"), null);
  // no suggestion for the other finding: no list
  const other = p.document.querySelector(`#findings .f[data-k="${Lens.fkey(FINDINGS[1]).replace(/["\\]/g, "\\$&")}"]`);
  assert.equal(other.querySelector(".sg"), null);
  // Use on the second: the verdict, its note, by suggestion
  v1.querySelector(".sg-use").dispatchEvent(new p.window.MouseEvent("click", { bubbles: true }));
  await p.idle();
  const again = await openPage(h, { sessionId: s.id });
  await again.ready();
  const c2 = again.document.querySelector(sel);
  assert.ok(c2.querySelector(".v-ok.on"), "saved as Confirm");
  assert.equal(c2.querySelector(".note").value, "Say the cause before editing.");
  assert.equal(c2.querySelector(".sg-v.used").dataset.i, "1", "the variant it was taken from is marked");
  assert.deepEqual(
    vs(c2).map((v) => v.querySelector(".sg-use").textContent),
    ["Use", "Used"],
  );
  assert.ok(c2.classList.contains("done"));
  // the first taken instead: its note replaces the one taken with the second
  vs(c2)[0]
    .querySelector(".sg-use")
    .dispatchEvent(new again.window.MouseEvent("click", { bubbles: true }));
  await again.idle();
  let vd = (await saved())[k];
  assert.deepEqual([vd.v, vd.by, vd.variant, vd.note], ["fp", "suggestion", 0, "Triage was in the thought."]);
  // editing the note keeps the source; deciding with a button drops it
  const note = again.document.querySelector(sel).querySelector(".note");
  note.value = "Say the cause in a message.";
  note.dispatchEvent(new again.window.Event("change", { bubbles: true }));
  await again.idle();
  vd = (await saved())[k];
  assert.deepEqual([vd.v, vd.by, vd.variant, vd.model, vd.note], ["fp", "suggestion", 0, "sonnet", "Say the cause in a message."]);
  again.document
    .querySelector(sel)
    .querySelector(".v-ok")
    .dispatchEvent(new again.window.MouseEvent("click", { bubbles: true }));
  await again.idle();
  vd = (await saved())[k];
  assert.deepEqual([vd.v, vd.by], ["ok", undefined]);
  assert.deepEqual([...p.errors, ...again.errors], []);
  p.close();
  again.close();
});

test("in the panel: a quote on another step names that step; one stored as not found before is looked up anew", async () => {
  const quote = (seq, q) => ({ verdict: "confirm", reason: "r", evidence: { seq, quote: q }, note: "" });
  const [k, k2] = FINDINGS.map((f) => Lens.fkey(f));
  const { h, s } = await sessionWithSuggestions(
    {
      findings: [
        { id: "F1", variants: [quote(0, "the test expects the wrong total"), quote(-1, "received 2"), quote(3, "no such text")] },
        { id: "F2", variants: [quote(3, "the test expects the wrong total")] },
      ],
    },
    // a suggestion stored before 0.8.13 by a check that missed it, though the quote is on its step
    (x) => (x.suggest.items[k2].variants[0].found = false),
  );
  const p = await openPage(h, { sessionId: s.id });
  await p.ready();
  const warns = (key) =>
    [...p.document.querySelector(`#findings .f[data-k="${key.replace(/["\\]/g, "\\$&")}"]`).querySelectorAll(".sg-v")].map((v) => {
      const w = v.querySelector(".sg-why .warn");
      return w ? [w.textContent, [...w.querySelectorAll("a")].map((a) => a.getAttribute("href"))] : null;
    });
  assert.deepEqual(warns(k), [
    ["the quote is at seq 3, not at seq 0", ["#e3"]],
    ["the quote is at seq 2, not in the final code", ["#e2"]],
    ["the quote is not in the session", []],
  ]);
  assert.deepEqual(warns(k2), [null]);
  assert.deepEqual(p.errors, []);
  p.close();
});

test("in the panel: the note is a field of many lines; Enter saves it, Shift+Enter breaks the line", async () => {
  const { h, s, saved } = await sessionWithSuggestions();
  const k = Lens.fkey(FINDINGS[0]);
  const sel = `#findings .f[data-k="${k.replace(/["\\]/g, "\\$&")}"]`;
  const p = await openPage(h, { sessionId: s.id });
  await p.ready();
  p.document
    .querySelector(sel)
    .querySelector(".v-fp")
    .dispatchEvent(new p.window.MouseEvent("click", { bubbles: true }));
  await p.idle();
  const note = p.document.querySelector(sel).querySelector(".note");
  assert.equal(note.tagName, "TEXTAREA");
  const key = (o) => {
    const e = new p.window.KeyboardEvent("keydown", Object.assign({ key: "Enter", bubbles: true, cancelable: true }, o));
    note.dispatchEvent(e);
    return e.defaultPrevented;
  };
  note.focus();
  note.value = "first line";
  assert.equal(key({ shiftKey: true }), false, "Shift+Enter: a new line");
  assert.equal(p.document.activeElement, note, "still typing");
  assert.equal(key({}), true, "Enter: no new line");
  assert.notEqual(p.document.activeElement, note, "Enter leaves the field, which saves it");
  note.dispatchEvent(new p.window.Event("change", { bubbles: true }));
  await p.idle();
  assert.deepEqual([(await saved())[k].v, (await saved())[k].note], ["fp", "first line"]);
  assert.deepEqual(p.errors, []);
  p.close();
});

test("in the panel: Use keeps a note the person wrote", async () => {
  const { h, s, saved } = await sessionWithSuggestions();
  const k = Lens.fkey(FINDINGS[0]);
  const p = await openPage(h, { sessionId: s.id });
  await p.ready();
  const card = p.document.querySelector(`#findings .f[data-k="${k.replace(/["\\]/g, "\\$&")}"]`);
  card.querySelector(".note").value = "my own words";
  card.querySelector(".sg-use").dispatchEvent(new p.window.MouseEvent("click", { bubbles: true }));
  await p.idle();
  const vd = (await saved())[k];
  assert.deepEqual([vd.v, vd.note, vd.by, vd.variant], ["fp", "my own words", "suggestion", 0]);
  assert.deepEqual(p.errors, []);
  p.close();
});
