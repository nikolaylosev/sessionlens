"use strict";
/* The model's findings the verification dropped, under the review (0.8.13): the count says how many repeat a formal
   finding, also for a session stored before, whose `duplicate` was false since the verifier's words were not known.
   The reason is shown once: for a finding dropped as not true it is the model's own words, and they were shown twice,
   the second time under the key "model_said", which had no text. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { load } = require("./helpers");
const { bootHost, openPage } = require("./host-panel");

const { Lens } = load();

test("dropped findings: the repeats of a formal finding counted, each reason shown once", async () => {
  const { createStore } = require("../store.js");
  const at = new Date(2026, 11, 23, 12).toISOString();
  const ai = (message, extra) => ({ check: "ai_purpose", severity: "high", seq: -1, source: "ai", message, ...extra });
  const s = {
    id: "dr1",
    name: "dropped",
    profile: "qa-ts",
    created: at,
    events: [{ seq: 0, kind: "user", text: "Write the cart tests" }],
    findings: [],
    verdicts: {},
    dropped: [
      // stored before 0.8.13: the verifier's words were not taken for a repeat
      ai("The test is deleted", {
        why: "Duplicates the formal finding test_deleted.",
        model_why: "Duplicates the formal finding test_deleted.",
        duplicate: false,
      }),
      ai("The plan was skipped", { why: "Nothing in the session shows it.", model_why: "Nothing in the session shows it.", duplicate: false }),
      ai("The total is wrong", { why: "no line quoted", model_why: "The total is computed twice.", duplicate: false }),
      // kept by the verifier but with no quote: dropped for that, whatever its words
      ai("The cart is empty", { why: "no line quoted", model_why: "Duplicates the formal finding, and it is right.", duplicate: false }),
    ],
  };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sl-dropped-"));
  const st = createStore({ dir: path.join(dir, "sessions") });
  await st.open();
  await st.put(s, { analyzedGen: Lens.analysisGen({ ruleOverrides: {}, lint: false, epoch: 0 }) });
  const h = bootHost({
    storageDir: dir,
    globalState: { storageVersion: 2, settings: { profile: "qa-ts", lint: false, rulesTarget: "claude", modelPool: [], defaultModelId: null } },
  });
  const p = await openPage(h, { sessionId: s.id });
  await p.ready();
  assert.equal(p.document.querySelector("#dropped-count").textContent, "(4, 1 of them a repeat of a formal finding)");
  const items = [...p.document.querySelectorAll("#dropped p")];
  assert.deepEqual(
    items.map((x) => (x.textContent.match(/Duplicates the formal finding test_deleted\./g) || []).length),
    [1, 0, 0, 0],
    "the reason once",
  );
  assert.ok(!p.document.querySelector("#dropped").textContent.includes("model_said"));
  // the model's words beside a reason of the check's own
  assert.match(items[2].textContent, /no line quoted\s*the model said: The total is computed twice\./);
  assert.deepEqual(p.errors, []);
  p.close();
});
