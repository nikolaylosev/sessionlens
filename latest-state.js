// @ts-check
"use strict";
/* globalState that does not go back to an older value (0.8.23). Nothing here requires "vscode".

   VS Code sends each write of an extension's globalState back to the extension about 0.2 s later (the window writes
   to disk after 100 ms, the main process tells the windows after another 100 ms), and the extension takes that copy
   without a check. After two writes 100-200 ms apart the copy of the first comes after the second, and for up to
   0.2 s get() gives the older value. A write of any key at that time stores all of globalState as it was, so the
   second write is lost for good. Seen in VS Code 1.151.1.

   keepLatest() remembers what was written for a short time. A value that is one of those written over is the late
   copy: get() gives the newest one, and the next write puts it back first. Any other value came from another window
   and is taken. */

const SETTLE_MS = 2000; // after a write; the copy comes in about 0.2 s, later on a slow disk

/** @param {any} v */
const textOf = (v) => {
  const s = JSON.stringify(v);
  return s === undefined ? "" : s; // "" is a key that is not there: no JSON text is empty
};
/** @param {string} s */
const valueOf = (s) => (s === "" ? undefined : JSON.parse(s));

/**
 * @param {any} memento  context.globalState
 * @param {{ settleMs?: number, log?: (m: string) => void }} [opts]
 */
function keepLatest(memento, opts = {}) {
  const settleMs = opts.settleMs || SETTLE_MS;
  const log = opts.log || (() => {});
  /** @type {Map<string, { text: string, over: Set<string>, until: number }>} what was written lately, and what it was written over */
  const recent = new Map();
  /** @type {any} */
  let timer = null;

  // whether the memento shows a value that was written over
  const isStale = (key) => {
    const r = recent.get(key);
    if (!r) return false;
    const now = textOf(memento.get(key));
    if (now === r.text) return false;
    if (r.over.has(now)) return true;
    recent.delete(key); // another window's
    return false;
  };
  const get = (key, fallback) => {
    const r = recent.get(key);
    const v = r && isStale(key) ? valueOf(r.text) : memento.get(key);
    return v === undefined ? fallback : v;
  };
  const putBack = (except) => {
    const writes = [];
    for (const [key, r] of [...recent]) {
      if (key === except || !isStale(key)) continue;
      r.until = Date.now() + settleMs;
      writes.push(Promise.resolve(memento.update(key, valueOf(r.text))).catch((e) => log(`could not write ${key} again: ` + String((e && e.message) || e))));
    }
    return Promise.all(writes);
  };
  const settle = () => {
    timer = null;
    putBack(null);
    for (const [key, r] of [...recent]) if (r.until <= Date.now()) recent.delete(key);
    later();
  };
  function later() {
    if (timer || !recent.size) return;
    timer = setTimeout(settle, settleMs);
    if (timer.unref) timer.unref();
  }

  return {
    get,
    keys: () => {
      const all = new Set(memento.keys());
      for (const key of [...recent.keys()]) {
        if (get(key) === undefined) all.delete(key);
        else all.add(key);
      }
      return [...all];
    },
    async update(key, value) {
      const before = textOf(get(key));
      const text = textOf(value);
      const r = recent.get(key);
      const over = r ? r.over : new Set();
      over.add(before);
      over.delete(text);
      // all in one go, before anything is awaited: VS Code stores them together
      const others = putBack(key);
      recent.set(key, { text, over, until: Date.now() + settleMs });
      later();
      try {
        await memento.update(key, value);
      } catch (e) {
        recent.delete(key);
        throw e;
      }
      await others;
    },
    setKeysForSync: (keys) => memento.setKeysForSync && memento.setKeysForSync(keys),
  };
}

/* The extension's context with that globalState. VS Code's own is frozen, so it is the prototype of this one. */
/** @param {any} context @param {{ settleMs?: number, log?: (m: string) => void }} [opts] */
const withLatestState = (context, opts) => Object.create(context, { globalState: { value: keepLatest(context.globalState, opts), enumerable: true } });

module.exports = { keepLatest, withLatestState, SETTLE_MS };
