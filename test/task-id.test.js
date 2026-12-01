"use strict";
/* The task a session is named by (Lens.guessTask, Lens.taskId): a tracker key, ABC-123, and since 0.1.147 one with a
   middle part in capitals and digits, as a specification's ID may have (spec.js KEY). The owner's brief of 01.12 named
   SITE-L2-09…12, and the session from the orchestrator was given the task "L2-09". Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("./helpers");

const { Lens } = load();

test("a key with a middle part is the task, whole", () => {
  assert.equal(Lens.guessTask("Тесты по брифу: SITE-L2-09…12, корзина"), "SITE-L2-09");
  assert.equal(Lens.guessTask("see SHOP-BE2-7 and TODO-1"), "SHOP-BE2-7");
  assert.equal(Lens.guessTask("TODO-1 first"), "TODO-1");
  assert.equal(Lens.guessTask("PROJ-1234"), "PROJ-1234");
});

test("not a word in the middle, and not what looks like a key and is none", () => {
  // a file's name: no task in it, as before
  assert.equal(Lens.guessTask("docs/drafts/E2E-tests-2026-11-30.md"), "");
  assert.equal(Lens.guessTask("E2E-auth-01"), "");
  // the first part decides what is no key, with a middle part too
  assert.equal(Lens.guessTask("UTF-8, ISO-WEEK-2, SHA-256"), "");
  assert.equal(Lens.guessTask("ISO-WEEK-2 then CART-13"), "CART-13");
});

test("the person's message names the task before the steps do", () => {
  const ev = [
    { seq: 0, kind: "user", text: "Write the tests of SITE-L2-09…12" },
    { seq: 1, kind: "write", file: "tests/CART-01.spec.ts", cmd: "" },
  ];
  assert.equal(Lens.taskId(ev), "SITE-L2-09");
});
