"use strict";
/* The person's verdict of the round before, as a hint (0.9.1). A worker's log grows with each round and each round is a
   session of its own, so the same findings came without their verdicts and were judged again. The card shows what the
   person said the last time, with Use; nothing is taken over by itself, and one taken so does not calibrate again.
   Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { load, root } = require("./helpers");
const { bootHost, openPage } = require("./host-panel");
const { readVerdicts } = require(path.join(root, "cli", "lib", "verdicts.js"));

const { Lens } = load();
const F = (check, seq, message, extra) => ({ check, severity: "high", seq, message, source: "formal", ...extra });
const step = (seq, cmd, extra) => ({ seq, ts: `2026-12-27T10:00:0${seq % 10}.${100 + seq}Z`, kind: "run_other", tool: "Bash", cmd, ...extra });
const STEPS = [{ ...step(0, ""), kind: "user", tool: "", text: "Test the cart" }, ...["ls", "cat a", "cat b", "cat c", "cat d"].map((c, i) => step(i + 1, c))];
const round = (id, day, events, findings, verdicts = {}, extra) => ({
  id,
  name: "Cart " + id,
  nameSet: true,
  profile: "qa-ts",
  created: `2026-12-${day}T12:00:00.000Z`,
  events,
  findings,
  verdicts: Object.fromEntries(
    findings.flatMap((f, i) => (verdicts[i] ? [[Lens.fkey(f), { note: "", at: `2026-12-${day}T13:05:00.000Z`, ...verdicts[i] }]] : [])),
  ),
  spec: "",
  dropped: [],
  ...extra,
});
const said = (s, ...rounds) =>
  Object.fromEntries(
    Object.entries(Lens.priorVerdicts(s, rounds)).map(([k, p]) => [
      k.split("@").slice(0, 2).join("@"),
      `${p.v}${p.notWorker ? " nw" : ""} ${p.session}#${p.seq}`,
    ]),
  );

test("logKey: the rounds of one log share it, other logs do not", () => {
  const key = (events) => Lens.logKey({ events });
  assert.match(key(STEPS), /^[0-9a-f]{16}$/);
  assert.equal(key([...STEPS, step(6, "npx playwright test")]), key(STEPS), "a longer log");
  assert.notEqual(key(STEPS.map((e) => ({ ...e, ts: e.ts.replace("T10", "T11") }))), key(STEPS));
  assert.notEqual(key([{ ...STEPS[0], text: "Test the order" }, ...STEPS.slice(1)]), key(STEPS));
  // a transcript with no times (Cursor's) tells nothing
  assert.equal(key(STEPS.map(({ ts, ...e }) => e)), "");
  assert.equal(Lens.logKey({}), "");
  assert.equal(Lens.logKey(null), "");
  assert.equal(Lens.sessionSummary(round("a", 20, STEPS, [])).log, key(STEPS));
});

test("priorVerdicts: the same check and text on the same step, or the only one of its text", () => {
  const was = [F("scope_creep", 2, "a.ts: not in the plan"), F("weak_assert", 3, "2 weak checks"), F("no_spec", 5, "No specification")];
  const old = round("r1", 20, STEPS, was, [{ v: "fp", note: "asked for" }, { v: "ok" }, { v: "ok", notWorker: true }]);
  const longer = [...STEPS, step(6, "cat e"), step(7, "cat f")];
  // a finding about the whole session moved to the new last step
  const now = round("r2", 21, longer, [was[0], was[1], F("no_spec", 7, "No specification"), F("scope_creep", 6, "b.ts: not in the plan")]);
  assert.deepEqual(said(now, old), { "scope_creep@2": "fp r1#2", "weak_assert@3": "ok r1#3", "no_spec@7": "ok nw r1#5" });
  const p = Lens.priorVerdicts(now, [old])[Lens.fkey(was[0])];
  assert.deepEqual(p, { v: "fp", note: "asked for", at: "2026-12-20T13:05:00.000Z", seq: 2, session: "r1", name: "Cart r1" });
  // an import that numbers the steps anew, and a number in the text
  const moved = [STEPS[0], { ...step(9, "new"), seq: 1 }, ...STEPS.slice(1).map((e) => ({ ...e, seq: e.seq + 1 }))];
  assert.deepEqual(said(round("r2", 21, moved, [F("scope_creep", 3, was[0].message), F("weak_assert", 4, "3 weak checks")]), old), {
    "scope_creep@3": "fp r1#2",
    "weak_assert@4": "ok r1#3",
  });
  // another step with the numbers changed, another text, another check: not the same finding
  for (const f of [F("weak_assert", 6, "3 weak checks"), F("weak_assert", 3, "a weak check in b.ts"), F("scope_creep", 3, "2 weak checks")])
    assert.deepEqual(said(round("r2", 21, longer, [f]), old), {}, JSON.stringify(f));
  // twice with one text, on other steps: which of them it was is not known
  const twice = [F("scope_creep", 6, was[0].message), F("scope_creep", 7, was[0].message)];
  assert.deepEqual(said(round("r2", 21, longer, twice), old), {});
  // a finding calibration hides, in either round
  assert.deepEqual(said({ ...now, findings: [], calibHidden: now.findings.slice(0, 1) }, { ...old, findings: [], calibHidden: was }), {
    "scope_creep@2": "fp r1#2",
  });
});

test("priorVerdicts: the newest round that decided it; Later decides nothing", () => {
  const f = F("scope_creep", 2, "a.ts: not in the plan");
  const r = (id, day, v) => round(id, day, STEPS, [f], [v]);
  const now = round("r4", 24, STEPS, [f]);
  assert.deepEqual(said(now, r("r3", 23, { v: "later" }), r("r2", 22, { v: "ok" }), r("r1", 21, { v: "fp" })), { "scope_creep@2": "ok r2#2" });
  assert.deepEqual(said(now, r("r3", 23, null)), {});
  // Later beside a finding that is decided
  const two = [f, F("weak_assert", 3, "a weak check")];
  assert.deepEqual(said(round("r5", 25, STEPS, two), round("r3", 23, STEPS, two, [{ v: "later" }, { v: "ok" }])), { "weak_assert@3": "ok r3#3" });
});

test("a verdict taken over is the person's, and calibrates nothing", () => {
  for (const by of ["previous", "suggestion"]) assert.equal(Lens.calibVerdict({ v: "ok", by }), null, by);
  assert.equal(Lens.decided({ v: "ok", by: "previous" }), true);
  assert.equal(Lens.calibVerdict({ v: "ok" }), "ok");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sl-previous-"));
  try {
    const count = (data) => {
      const file = path.join(dir, "v.json");
      fs.writeFileSync(file, JSON.stringify(data));
      return readVerdicts([file], dir).verdicts;
    };
    const row = { check: "scope_creep", message: "a.ts", seq: 1 };
    assert.deepEqual(
      [{}, { by: "previous" }, { by: "suggestion" }].map((x) => count([{ ...row, verdict: "ok", ...x }])),
      [1, 0, 0],
    );
    // a Report .json has it in the verdict
    const inReport = (verdict) => count({ session: "s", findings: [{ ...row, verdict }] });
    assert.deepEqual(
      [{ v: "ok" }, { v: "ok", by: "previous" }, { v: "ok", by: "suggestion" }, { v: "ok", by: "suggestion", blind: { v: "fp" } }].map(inReport),
      [1, 0, 0, 1],
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

const click = (p, el) => el.dispatchEvent(new p.window.MouseEvent("click", { bubbles: true }));
async function until(fn, ms = 5000) {
  for (let t = Date.now(); !(await fn()); await new Promise((r) => setTimeout(r, 20))) if (Date.now() - t > ms) throw new Error("timed out");
}
// two real sessions of one log: the page analyzes them itself, so the findings are the checks' own
const TEXT = "test('total', async () => {\n  await page.waitForTimeout(5000);\n});\n";
const EVENTS = [STEPS[0], { ...step(1, ""), kind: "write", tool: "Write", file: "tests/cart.spec.ts", new_content: TEXT }, step(2, "ls")];
const pages = async (settings, second = {}) => {
  const cfg = Lens.profile("qa-ts");
  const found = Lens.runChecks(EVENTS, cfg);
  const verdicts = {};
  for (const f of found) verdicts[Lens.fkey(f)] = { v: "fp", note: "asked <b>for</b>", at: "2026-12-20T13:05:00.000Z" };
  const first = { ...round("r1", 20, EVENTS, found), verdicts };
  // another log with the same findings, judged otherwise and later than the round before
  const other = {
    ...round(
      "o1",
      20,
      EVENTS.map((e) => ({ ...e, ts: e.ts.replace("T10", "T11") })),
      found,
    ),
    created: "2026-12-20T18:00:00.000Z",
    verdicts: Object.fromEntries(Object.entries(verdicts).map(([k, v]) => [k, { ...v, v: "ok" }])),
  };
  const host = bootHost({ globalState: { settings, sessions: { r1: first, o1: other, r2: { ...round("r2", 21, EVENTS, found), ...second } } } });
  const page = await openPage(host, { sessionId: "r2" });
  await page.ready();
  return { host, page, card: (check) => [...page.document.querySelectorAll("#findings .f")].find((d) => d.textContent.includes(check)) };
};

test("the card: the verdict of the round before with Use; taken only by a click", async () => {
  const { host, page, card } = await pages({ blindShare: 0, lint: false });
  await until(() => page.document.querySelector(".pr-use"));
  const stored = async () => (await host.ext._test.store().get("r2")).session.verdicts;
  assert.deepEqual(await stored(), {}, "nothing by itself");
  const c = card("tests_never_run");
  assert.match(c.querySelector(".pr").textContent, /Your verdict in the previous round · Cart r1 · 2026-12-20 13:05/);
  assert.equal(c.querySelector(".pr .sg-verdict").textContent, "False");
  assert.equal(c.querySelector(".pr .sg-note").textContent.trim(), "Note: asked <b>for</b>");
  const key = c.dataset.k;
  click(page, c.querySelector(".pr-use"));
  await until(() => card("tests_never_run").querySelector(".pr-v.used"));
  await until(async () => (await stored())[key]); // saved after it is drawn
  const vd = (await stored())[key];
  assert.deepEqual({ ...vd, at: "" }, { v: "fp", note: "asked <b>for</b>", at: "", by: "previous", previous: "r1" });
  // the note edited keeps where it is from; a verdict button drops it, and the hint goes
  const note = card("tests_never_run").querySelector(".note");
  note.value = "still so";
  note.dispatchEvent(new page.window.Event("change", { bubbles: true }));
  await until(() => card("tests_never_run").querySelector(".note").value === "still so" && card("tests_never_run").querySelector(".pr-v.used"));
  await until(async () => (await stored())[key].note === "still so");
  assert.equal((await stored())[key].by, "previous");
  click(page, card("tests_never_run").querySelector(".v-ok"));
  await until(() => !card("tests_never_run").querySelector(".pr"));
  await until(async () => (await stored())[key].v === "ok");
  assert.equal((await stored())[key].by, undefined);
  page.close();
});

test("the card: a note the person typed stays; hidden in the blind sample; none in the first round", async () => {
  const a = await pages({ blindShare: 0, lint: false });
  await until(() => a.page.document.querySelector(".pr-use"));
  a.card("tests_never_run").querySelector(".note").value = "my own";
  click(a.page, a.card("tests_never_run").querySelector(".pr-use"));
  await until(() => a.card("tests_never_run").querySelector(".pr-v.used"));
  assert.equal(a.card("tests_never_run").querySelector(".note").value, "my own");
  a.page.close();

  // opened from the first of two rounds, of which the second has verdicts
  const c = await pages({ blindShare: 0, lint: false }, { created: "2026-12-19T12:00:00.000Z" });
  await new Promise((r) => setTimeout(r, 300));
  assert.ok(c.card("tests_never_run"));
  assert.equal(c.page.document.querySelector(".pr"), null, "a round after it is no round before");
  c.page.close();

  const b = await pages({ blindShare: 33, lint: false });
  await until(() => b.page.document.querySelector(".pr-use, .sg-blind"));
  for (const d of b.page.document.querySelectorAll("#findings .f")) {
    const f = Lens.runChecks(EVENTS, Lens.profile("qa-ts")).find((x) => Lens.fkey(x) === d.dataset.k);
    const blind = Lens.blindPick("r2", f, 33);
    assert.equal(!!d.querySelector(".pr-use"), !blind, f.check);
    assert.equal(!!d.querySelector(".sg-blind"), blind, f.check);
  }
  b.page.close();
});
