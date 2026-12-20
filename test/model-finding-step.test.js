"use strict";
/* A model finding leads to a step of the timeline (0.8.11). The model names no step, so until then its card had no link;
   now the step is the one its quote is from (LensAI.quoteStep), found when the card is drawn: stored findings get it too,
   and their key, with their verdict, stays. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { M } = require("./helpers");
const { bootHost, openPage } = require("./host-panel");
const { createStore } = require("../store.js");

require(M("i18n.js")).set("en");
const LensAI = require(M("ai.js"));
const Lens = require(M("lens.js"));

const LINE = "await expect(page.getByText('Total')).toBeVisible();";
const events = [
  { seq: 0, kind: "user", text: "Write the tests of the cart page, one per rule" },
  { seq: 1, kind: "read", file: "e2e/old.spec.ts", text: `// before\n${LINE}\nconst RATE_LIMIT_OF_THE_SHOP = 30;` },
  { seq: 2, kind: "write", file: "e2e/cart.spec.ts", new_content: `test('total', async ({ page }) => {\n  ${LINE}\n});\n` },
  { seq: 3, kind: "run_tests", cmd: "npx playwright test e2e/cart.spec.ts --workers=1", text: "Error: strict mode violation on the total row" },
  { seq: 4, kind: "message", text: "The cart page is covered by one test for now.", thought: "I will leave the empty cart out of it" },
  { seq: 5, kind: "edit", file: "e2e/cart.spec.ts", new_content: `test('total', async ({ page }) => {\n  ${LINE}\n  await page.close();\n});\n` },
];

test("the step a quote is from: the first that wrote or said it, else the first that shows it", () => {
  for (const [quote, seq] of [
    [LINE, 2], // written at 2 and 5, read at 1 before that
    ["await page.close(); is the last line", -1], // too little of it
    ["  await page.close();\n});", 5],
    ["const RATE_LIMIT_OF_THE_SHOP = 30;", 1], // only read
    ["strict mode violation on the total row", 3],
    ["npx playwright test e2e/cart.spec.ts", 3],
    ["one per rule, of the cart page", -1],
    ["Write the tests of the cart page", 0],
    ["The `cart page` is **covered** by one test", 4],
    ["I will leave the empty cart out of it", 4],
    ["The cart page is covered by one test for now, and the rest is missing", 4], // changed at its end
    ["CART-01 The total is shown in EUR", -1], // the specification's
    ["total", -1],
    ["", -1],
  ])
    assert.equal(LensAI.quoteStep(events, quote), seq, quote);
  assert.equal(LensAI.quoteStep(undefined, LINE), -1);
  // the quote as it is at a later step before a half of it at an earlier one
  const half = [
    { seq: 7, kind: "message", text: "The cart page is covered by one test for now, the menu by none" },
    { seq: 8, kind: "message", text: "The cart page is covered by one test for now, and the rest is missing" },
  ];
  assert.equal(LensAI.quoteStep(half, "The cart page is covered by one test for now, and the rest is missing"), 8);
});

test("the panel: a model finding's card links to that step, the step is marked, the verdict stays", async () => {
  const ai = (message, evidence) => ({ check: "ai_fragility", severity: "high", seq: -1, message, evidence, source: "ai", model: "anthropic/x" });
  const found = ai("the total is only looked at", LINE);
  const spec = ai("the currency is never checked", "CART-01 The total is shown in EUR");
  const said = ai("the empty cart is left out", "covered by one test for now"); // a step with no other finding
  const at = "2026-12-21T00:00:00.000Z";
  const s = {
    id: "modelstep1",
    name: "steps",
    task: "",
    profile: "qa-ts",
    created: at,
    events,
    findings: [found, spec, said],
    verdicts: { [Lens.fkey(found)]: { v: "ok", note: "yes", at } },
    spec: "CART-01 The total is shown in EUR",
  };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sl-modelstep-"));
  const st = createStore({ dir: path.join(dir, "sessions") });
  await st.open();
  await st.put(s, { analyzedGen: "" });
  const host = bootHost({
    storageDir: dir,
    globalState: { storageVersion: 2, settings: { profile: "qa-ts", lint: false, rulesTarget: "claude", modelPool: [], defaultModelId: null } },
  });
  const tab = await openPage(host, { sessionId: s.id });
  await tab.ready();
  const cards = [...tab.document.querySelectorAll("#findings .f.ai")];
  const card = (f) => cards.find((x) => x.textContent.includes(f.message));
  const link = card(found).querySelector(".chk a");
  assert.equal(link.getAttribute("href"), "#e2");
  assert.equal(link.textContent, "seq 2");
  assert.equal(card(said).querySelector(".chk a").getAttribute("href"), "#e4");
  assert.ok(tab.document.querySelector("#e4").classList.contains("flag"), "the step is marked in the timeline");
  assert.ok(!tab.document.querySelector("#e0").classList.contains("flag"));
  assert.ok(card(found).querySelector(".v-ok").classList.contains("on"), "its verdict is still there");
  assert.equal(card(spec).querySelector(".chk a"), null, "a quote from the specification is from no step");
  assert.deepEqual(tab.errors, []);
  tab.close();
});
