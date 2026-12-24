"use strict";
/* The key a verdict is stored under (Lens.fkey, 0.8.19): check, step, the first 40 characters of the message and, for a
   longer message, a hash of all of it. Two findings of one check at one step whose messages part after 40 characters
   (a long file path first) are two keys, so each has its own verdict, suggestion and answer; until 0.8.19 they shared
   one. A key of an older version (Lens.legacyKey) is moved to every finding it was, on reading a stored session
   (store.js, Lens.moveLegacyKeys) and after each analysis (Lens.carryVerdicts). Must not count: a short message keeps
   the key it had; a finding whose key holds a verdict of its own is not overwritten; the same file's two rows of one
   finding still count once in --verdicts. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { load, root } = require("./helpers");
const { createStore } = require("../store.js");

const { Lens } = load();
const { readVerdicts } = require(path.join(root, "cli", "lib", "verdicts.js"));

const P = "qa-ts/tests/site-panel/tmp-canary-session37.spec.ts";
const f = (seq, message, check = "raw_locator") => ({ check, severity: "low", seq, message, source: "lint" });
const at26 = f(142, `${P}:26 — Usage of raw locator detected. Use methods like .getByRole()`);
const at35 = f(142, `${P}:35 — Usage of raw locator detected. Use methods like .getByRole()`);
const short = f(7, "weak assertion", "weak_assert");
const alone = f(9, `${P}:12 — expect(x).toBeTruthy() checks nothing about the value`, "weak_assert");

test("two findings of one check at one step whose messages part after 40 characters have two keys", () => {
  assert.equal(Lens.legacyKey(at26), Lens.legacyKey(at35), "the first 40 characters are the same");
  assert.notEqual(Lens.fkey(at26), Lens.fkey(at35));
  assert.match(Lens.fkey(at26), /^raw_locator@142@.{40}#[0-9a-f]{8}$/);
  // the same text is the same key, every time
  assert.equal(Lens.fkey(at26), Lens.fkey({ ...at26, severity: "high" }));
  // a message of 40 characters or fewer keeps the key it had
  assert.equal(Lens.fkey(short), "weak_assert@7@weak assertion");
  assert.equal(Lens.fkey(f(1, "x".repeat(40))), Lens.legacyKey(f(1, "x".repeat(40))));
  assert.notEqual(Lens.fkey(f(1, "x".repeat(41))), Lens.legacyKey(f(1, "x".repeat(41))));
});

const legacySession = () => ({
  id: "s1",
  findings: [at26, at35, short, alone],
  verdicts: {
    [Lens.legacyKey(at26)]: { v: "fp", note: "both shown with it", at: "2026-12-20" },
    [Lens.legacyKey(short)]: { v: "ok", note: "short", at: "2026-12-20" },
    [Lens.legacyKey(alone)]: { v: "ok", note: "alone", at: "2026-12-20" },
  },
  suggest: { items: { [Lens.legacyKey(at26)]: { confidence: null, variants: [{ v: "fp", reason: "r" }] } } },
});

test("an older version's key goes to every finding it was, each with its own copy; a short one stays", () => {
  const s = legacySession();
  assert.equal(Lens.moveLegacyKeys(s), 5, "two copies of the shared verdict, the long one alone, the shared suggestion twice");
  assert.deepEqual(
    [at26, at35].map((x) => s.verdicts[Lens.fkey(x)].note),
    ["both shown with it", "both shown with it"],
  );
  assert.notEqual(s.verdicts[Lens.fkey(at26)], s.verdicts[Lens.fkey(at35)], "each can be changed alone");
  assert.equal(s.verdicts[Lens.fkey(alone)].note, "alone");
  assert.equal(s.verdicts["weak_assert@7@weak assertion"].note, "short");
  assert.equal(s.verdicts[Lens.legacyKey(at26)], undefined, "the old key is gone");
  assert.equal(Object.keys(s.verdicts).length, 4);
  assert.deepEqual(Object.keys(s.suggest.items).sort(), [Lens.fkey(at26), Lens.fkey(at35)].sort());
  // nothing left to move the second time
  assert.equal(Lens.moveLegacyKeys(s), 0);
});

test("a finding that has a verdict under its new key keeps it", () => {
  const s = legacySession();
  s.verdicts[Lens.fkey(at35)] = { v: "ok", note: "decided after the update", at: "2026-12-25" };
  Lens.moveLegacyKeys(s);
  assert.equal(s.verdicts[Lens.fkey(at35)].note, "decided after the update");
  assert.equal(s.verdicts[Lens.fkey(at26)].note, "both shown with it");
});

test("the analysis moves an older version's key too (carryVerdicts)", () => {
  const s = legacySession();
  assert.equal(Lens.carryVerdicts(s), 3, "the two copies and the long one; the short key is the finding's own");
  assert.equal(Lens.carryVerdicts(s), 0);
  assert.deepEqual(
    [at26, at35, alone].map((x) => s.verdicts[Lens.fkey(x)].v),
    ["fp", "fp", "ok"],
  );
});

test("the store moves the keys of a session it reads, and its summary counts the verdicts", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sl-fkey-"));
  try {
    // a session an older version wrote, with no summary yet: open() builds it from the session
    fs.writeFileSync(path.join(dir, "s1.json"), JSON.stringify({ ...legacySession(), name: "n", created: "2026-12-20T00:00:00.000Z", events: [], __rev: 3 }));
    const store = createStore({ dir });
    await store.open();
    assert.equal(store.meta("s1").openCount, 0, "every finding is decided");
    const got = await store.get("s1");
    assert.equal(got.session.verdicts[Lens.fkey(at35)].v, "fp");
    assert.equal(got.session.verdicts[Lens.legacyKey(at26)], undefined);
    assert.equal(got.rev, 3);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("--verdicts counts two findings whose texts part after 40 characters as two, and one finding once", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sl-fkey-v-"));
  try {
    const row = (x, v) => ({ check: x.check, source: x.source, session: "s1", seq: x.seq, message: x.message, verdict: { v } });
    fs.writeFileSync(path.join(dir, "a.json"), JSON.stringify([row(at26, "fp"), row(at35, "ok"), row(at26, "fp")]));
    const { stats, verdicts } = readVerdicts(["a.json"], dir);
    assert.equal(verdicts, 2);
    assert.deepEqual(stats.raw_locator.lint, { total: 2, ok: 1, fp: 1 });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
