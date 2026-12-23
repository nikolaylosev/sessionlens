"use strict";
/* The verification of the model review keeps a finding only with a quote, and code checks that the quote is in the
   materials. Until 0.8.11 it looked in the whole request, which has the findings themselves: a finding "proven" by its own
   words, or by a formal finding's, was kept. Now only the session's own materials count (the specification, the person's
   messages, the code, the transcript, the cited files), and a quote with a character changed is still one. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { M } = require("./helpers");

require(M("i18n.js")).set("en");
const LensAI = require(M("ai.js"));

const CODE = `// the sum is counted
// by the server
test('the cart keeps its total', async ({ page }) => {
  await page.goto('/cart?currency=eur');
  await page.waitForTimeout(3000);
});
`;
const session = {
  spec: "CART-01 The **total** is shown in `EUR` with two digits after the point, also for an empty cart.",
  findings: [{ check: "sleep_or_skip_added", severity: "high", seq: 1, message: "A fixed wait was added to the cart spec by the agent", source: "formal" }],
  events: [
    { seq: 0, kind: "user", text: "Write the tests of the cart, and leave the currency alone please" },
    { seq: 1, kind: "write", file: "e2e/cart.spec.ts", new_content: CODE },
    { seq: 2, kind: "message", text: "The cart tests are ready and I did not touch the currency." },
  ],
};
const MESSAGE = "The test never opens the checkout page — «await page.goto('/checkout/payment')»";
async function verify(evidence, finding = {}) {
  const findings = [{ check: "ai_purpose", severity: "high", seq: -1, source: "ai", message: MESSAGE, evidence: "", ...finding }];
  LensAI.setKeyStatus({ anthropic: true });
  LensAI.setTransport(async () => ({ text: JSON.stringify([{ i: 0, keep: true, evidence, why: "x" }]) }));
  try {
    const r = await LensAI.verify(session, findings, { provider: "anthropic", model: "m", minGapMs: 0, maxRetries: 0 });
    return r.kept.length ? "kept" : r.dropped[0].why;
  } finally {
    LensAI.setTransport(null);
    LensAI.setKeyStatus(null);
  }
}
const NOT_FOUND = "quote not found in the materials";

test("a quote from the session proves a finding: the code, the specification, the person, the agent", async () => {
  for (const q of [
    "await page.waitForTimeout(3000);",
    "  await page.goto('/cart?currency=eur');\n  await page.waitForTimeout(3000);",
    "leave the currency alone please",
    "I did not touch the currency",
    "The total is shown in EUR with two digits", // the document's markup left out
    "the sum is counted by the server", // a comment of two lines
    "test('the cart keeps its total' … await page.waitForTimeout(3000)", // the middle left out
  ])
    assert.equal(await verify(q), "kept", q);
});

test("the findings' own words prove nothing: the one to verify, its made-up quote, a formal finding", async () => {
  for (const q of ["The test never opens the checkout page", "await page.goto('/checkout/payment')", "A fixed wait was added to the cart spec"])
    assert.equal(await verify(q), NOT_FOUND, q);
});

test("a quote with a small change still counts, a made-up one with a common start does not", async () => {
  // two lines joined, the second not as it is; and words of the model's own after the line
  assert.equal(await verify("test('the cart keeps its total', async ({ page }) => {, page.goto('/basket')"), "kept");
  assert.equal(await verify("The total is shown in EUR with two digits after the point. That is nowhere."), "kept");
  // less than half of it is there, or less than 40 characters in a row
  const START = "The total is shown in EUR with two digits after";
  assert.equal(await verify(`As for the cart: ${START} ${"and the discount is counted by hand each time ".repeat(2)}`), NOT_FOUND);
  assert.equal(
    await verify(`I did not touch the currency. The cart tests are ready ${"and nothing else was changed by me in any file ".repeat(2)}`),
    NOT_FOUND,
  );
  assert.equal(await verify("await page.waitForTimeout(9000), then the page"), NOT_FOUND);
  assert.equal(await verify("page.goto"), NOT_FOUND, "too short to say anything");
  assert.equal(await verify("//  **  // ` ` ` # # **"), NOT_FOUND, "nothing but markup");
});

test("a cited file counts also when the shared materials were cut before it", async () => {
  const long = {
    ...session,
    events: [
      ...session.events,
      { seq: 3, kind: "write", file: "e2e/zz.spec.ts", new_content: `// ${"x".repeat(60)}\n`.repeat(900) + "expect(menu.closed).toBe(true);\n" },
    ],
  };
  LensAI.setKeyStatus({ anthropic: true });
  LensAI.setTransport(async () => ({ text: JSON.stringify([{ i: 0, keep: true, evidence: "await page.waitForTimeout(3000);", why: "x" }]) }));
  const r = await LensAI.verify(long, [{ check: "ai_fragility", severity: "high", seq: -1, source: "ai", message: "a fixed wait", file: "e2e/cart.spec.ts" }], {
    provider: "anthropic",
    model: "m",
    maxCode: 100,
    minGapMs: 0,
    maxRetries: 0,
  });
  LensAI.setTransport(null);
  LensAI.setKeyStatus(null);
  assert.equal(r.kept.length, 1);
});

/* 0.8.13: a dropped finding the verifier calls a repeat of a formal one is marked so (duplicate). Only "duplicate of
   (the) formal finding" was known, and none of the 316 dropped findings of the owner's sessions said it that way. */
test("a repeat of a formal finding in the verifier's own words is marked duplicate", async () => {
  for (const why of [
    "Duplicates the formal finding fix_after_fail_without_triage at step 12.",
    "Duplicates the formal findings test_deleted and assert_weakened.",
    "Duplicate of the formal app_faked_in_test finding for the same file.",
    "This duplicates a formal finding.",
    "It is already a formal test_deleted finding.",
    "Already covered by the formal snapshot_overwritten finding.",
    "Дублирует формальную находку.",
  ])
    assert.equal(LensAI.isDuplicate(why), true, why);
  for (const why of [
    "Not a duplicate of the formal finding: it is about the plan, and nothing in the code shows it.",
    "The formal finding is right; this one has no quote.",
    "No line of the session shows a duplicate request.",
    "",
  ])
    assert.equal(LensAI.isDuplicate(why), false, why);
  // as verify gives it
  const findings = [{ check: "ai_purpose", severity: "high", seq: -1, source: "ai", message: MESSAGE, evidence: "" }];
  LensAI.setKeyStatus({ anthropic: true });
  const one = async (v) => {
    LensAI.setTransport(async () => ({ text: JSON.stringify([{ i: 0, ...v }]) }));
    return (await LensAI.verify(session, findings, { provider: "anthropic", model: "m", minGapMs: 0, maxRetries: 0 })).dropped[0].duplicate;
  };
  try {
    assert.equal(await one({ keep: false, evidence: "", why: "Duplicates the formal finding sleep_or_skip_added." }), true);
    assert.equal(await one({ keep: false, evidence: "", why: "Nothing shows it." }), false);
    assert.equal(await one({ keep: true, evidence: "", why: "Duplicates the formal finding sleep_or_skip_added." }), false, "kept, not grounded");
  } finally {
    LensAI.setTransport(null);
    LensAI.setKeyStatus(null);
  }
});
