"use strict";
/* A model's suggested verdicts follow their finding (0.1.148). They are stored under the finding's key (check, step,
   wording), as verdicts are; an analysis that words a finding anew or numbers the steps anew (Import again after
   0.1.147 read a subagent's report as a step of its own) moved the verdict (carryVerdicts) and left the suggestion
   under the old key, so its row was gone. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("./helpers");

const { Lens } = load();

const F = (check, seq, message) => ({ check, seq, message, severity: "high", source: "formal" });
const item = (seq) => ({
  confidence: 0.8,
  variants: [
    { v: "ok", reason: "the run was red", seq, quote: "1 failed", found: true, note: "" },
    { v: "fp", reason: "the plan allowed it", seq: 2, quote: "go on", found: true, note: "" },
  ],
});

test("a suggestion moves with its finding: the same step new wording, or another step the same wording", () => {
  const old1 = F("weak_assert", 7, "a.spec.ts: weak assertion toBeDefined");
  const old2 = F("test_deleted", 9, "b.spec.ts: test file deleted");
  const s = {
    findings: [F("weak_assert", 7, "a.spec.ts: a weak assertion, toBeDefined"), F("test_deleted", 10, "b.spec.ts: test file deleted")],
    verdicts: { [Lens.fkey(old2)]: { v: "ok", note: "", at: "t" } },
    suggest: { at: "t", model: "sonnet", items: { [Lens.fkey(old1)]: item(7), [Lens.fkey(old2)]: item(9) } },
  };
  const before = JSON.parse(JSON.stringify(s.suggest.items));
  const kept = s.suggest.items[Lens.fkey(old2)];
  assert.equal(Lens.carryVerdicts(s), 1, "the count is of verdicts, as before");
  const [n1, n2] = s.findings.map(Lens.fkey);
  assert.deepEqual(Object.keys(s.suggest.items).sort(), [n1, n2].sort());
  assert.deepEqual(s.suggest.items[n1], before[Lens.fkey(old1)], "the same step: as it was");
  // another step: a quote on the finding's own step points at its new step, one elsewhere stays
  assert.deepEqual(
    s.suggest.items[n2].variants.map((v) => v.seq),
    [10, 2],
  );
  assert.deepEqual(kept, before[Lens.fkey(old2)], "a copy: the item it came from is as it was");
  assert.deepEqual(s.verdicts, { [n2]: { v: "ok", note: "", at: "t" } });
});

test("a finding that is gone keeps its suggestion under the old key; one with a suggestion of its own takes none", () => {
  const gone = F("magic_number", 3, "a.spec.ts: magic number 8");
  const here = F("weak_assert", 5, "a.spec.ts: weak assertion");
  const s = {
    findings: [here],
    verdicts: {},
    suggest: { items: { [Lens.fkey(gone)]: item(3), [Lens.fkey(here)]: item(5) } },
  };
  Lens.carryVerdicts(s);
  assert.deepEqual(Object.keys(s.suggest.items).sort(), [Lens.fkey(gone), Lens.fkey(here)].sort());
  // nothing to move, no suggestion, or no verdicts: as before
  assert.equal(Lens.carryVerdicts({ findings: [here], verdicts: {} }), 0);
  assert.equal(Lens.carryVerdicts({ findings: [here], suggest: { items: { [Lens.fkey(gone)]: item(3) } } }), 0);
  assert.equal(Lens.carryVerdicts(null), 0);
});
