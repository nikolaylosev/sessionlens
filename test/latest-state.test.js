"use strict";
/* latest-state.js over a model of VS Code's globalState (extHostMemento.ts, storage.ts and storageIpc.ts of 1.151):
   the whole object is stored, written to disk after 100 ms, and sent back to the extension 100 ms after that. */
const test = require("node:test");
const assert = require("node:assert");
const { keepLatest, withLatestState } = require("../latest-state.js");

const copy = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));

function vscodeState(start = {}) {
  let value = copy(start), // the extension's
    cache = copy(start), // the window's
    disk = copy(start), // the main process's
    waiting = [],
    writing = null;
  const accept = (sent) => {
    if (JSON.stringify(sent) === JSON.stringify(cache)) return;
    cache = copy(sent);
    value = copy(sent);
  };
  const flush = (what) => {
    disk = what;
    setTimeout(() => accept(disk), 100);
  };
  const store = () => {
    const done = waiting;
    waiting = [];
    if (JSON.stringify(value) !== JSON.stringify(cache)) {
      cache = copy(value);
      if (writing) clearTimeout(writing);
      writing = setTimeout(() => {
        writing = null;
        flush(copy(cache));
      }, 100);
    }
    for (const f of done) f();
  };
  return {
    get: (k) => value[k],
    keys: () => Object.keys(value).filter((k) => value[k] !== undefined),
    update(k, v) {
      value[k] = copy(v);
      if (!waiting.length) setTimeout(store, 0);
      return new Promise((r) => waiting.push(r));
    },
    onDisk: () => copy(disk),
    otherWindow: (change) => accept(Object.assign(copy(disk), change)),
  };
}

const flushed = async () => {
  for (let i = 0; i < 20; i++) await null;
};
async function pass(t, ms) {
  for (let i = 0; i < ms; i += 10) {
    t.mock.timers.tick(10);
    await flushed();
  }
}
const clock = (t) => t.mock.timers.enable({ apis: ["setTimeout", "Date"] });

async function twoWrites(t, state) {
  state.update("a", 1);
  await pass(t, 150);
  state.update("a", 2);
  await pass(t, 80); // the copy of the first write is here
}

test("the model: VS Code's own globalState goes back to the older value, and a write at that time loses the newer", async (t) => {
  clock(t);
  const raw = vscodeState({ a: 0 });
  await twoWrites(t, raw);
  assert.equal(raw.get("a"), 1);
  raw.update("b", "x");
  await pass(t, 3000);
  assert.deepEqual([raw.get("a"), raw.onDisk()], [1, { a: 1, b: "x" }]);
});

test("the newest value is given while the older one is back", async (t) => {
  clock(t);
  const raw = vscodeState({ a: 0 });
  const state = keepLatest(raw);
  await twoWrites(t, state);
  assert.equal(raw.get("a"), 1);
  assert.equal(state.get("a"), 2);
  await pass(t, 3000);
  assert.deepEqual([state.get("a"), raw.get("a"), raw.onDisk()], [2, 2, { a: 2 }]);
});

test("a write of another key at that time loses nothing", async (t) => {
  for (const gap of [0, 50, 90, 110, 130, 150, 170, 190, 210, 300])
    for (const then of [10, 40, 80, 120, 160, 200])
      await t.test(`${gap} ms, then ${then} ms`, async (t) => {
        clock(t);
        const raw = vscodeState({ a: 0, old: true });
        const state = keepLatest(raw);
        state.update("a", { n: 1 });
        await pass(t, gap);
        state.update("a", { n: 2 });
        await pass(t, then);
        state.update("b", "x");
        await pass(t, 5000);
        assert.deepEqual(raw.onDisk(), { a: { n: 2 }, old: true, b: "x" });
        assert.deepEqual(state.get("a"), { n: 2 });
      });
});

test("a key that was removed stays removed", async (t) => {
  clock(t);
  const raw = vscodeState();
  const state = keepLatest(raw);
  state.update("sessions", { s: 1 });
  await pass(t, 150);
  state.update("sessions", undefined);
  await pass(t, 80);
  assert.deepEqual(raw.keys(), ["sessions"]);
  assert.deepEqual([state.get("sessions"), state.get("sessions", "none"), state.keys()], [undefined, "none", []]);
  state.update("storageVersion", 2);
  await pass(t, 5000);
  assert.deepEqual(raw.onDisk(), { storageVersion: 2 });
});

test("a value of another window is taken", async (t) => {
  clock(t);
  const raw = vscodeState({ a: 0 });
  const state = keepLatest(raw);
  state.update("a", 1);
  await pass(t, 20);
  raw.otherWindow({ a: 7 });
  assert.equal(state.get("a"), 7);
  await pass(t, 5000);
  // long after the write, also a value that was there before it
  raw.otherWindow({ a: 0 });
  assert.equal(state.get("a"), 0);
});

test("a write that fails is an error, and its value is not kept", async () => {
  const state = keepLatest({
    get: () => 1,
    keys: () => ["a"],
    update: async () => {
      throw new Error("disk full");
    },
  });
  await assert.rejects(state.update("a", 2), /disk full/);
  assert.equal(state.get("a"), 1);
});

test("the context keeps everything else, also when it is frozen", () => {
  const context = Object.freeze({
    globalState: vscodeState({ a: 1 }),
    subscriptions: [],
    get extension() {
      return { id: "x.y" };
    },
  });
  const c = withLatestState(context);
  assert.equal(c.globalState.get("a"), 1);
  assert.equal(c.subscriptions, context.subscriptions);
  assert.equal(c.extension.id, "x.y");
});
