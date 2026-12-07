"use strict";
/* vscode-bridge.js's copy (0.1.151). A webview's navigator.clipboard is a getter with no setter, as in Chromium: the
   bridge assigned it, which threw a TypeError in strict mode on every page load (the owner's dev log had 55 such
   errors in a week), and its fallback to the host's clipboard was never put in. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const { root } = require("./helpers");

const BRIDGE = fs.readFileSync(path.join(root, "media", "vscode-bridge.js"), "utf8");

/* native: undefined (no clipboard), or the browser's writeText. The clipboard sits behind a getter on Navigator's
   prototype, with no setter, as in the webview. */
function loadBridge(native) {
  const dom = new JSDOM("<body></body>", { runScripts: "outside-only", url: "https://panel.invalid/" });
  const w = dom.window,
    posted = [],
    errors = [];
  w.acquireVsCodeApi = () => ({ postMessage: (m) => posted.push(m), setState() {}, getState() {} });
  w.LensAI = { PROVIDERS: {} };
  if (native) {
    const clip = Object.create({ writeText: native });
    Object.defineProperty(w.Navigator.prototype, "clipboard", { get: () => clip, configurable: true });
  }
  try {
    w.eval(BRIDGE);
  } catch (e) {
    errors.push(e);
  }
  // the host answers clipboard:write at once
  const hostWrites = () => posted.filter((m) => m.type === "clipboard:write").map((m) => m.payload.text);
  const answer = () => {
    for (const m of posted.filter((x) => x.type === "clipboard:write" && !x.answered)) {
      m.answered = true;
      w.dispatchEvent(new w.MessageEvent("message", { data: { __slReply: true, id: m.id, result: true } }));
    }
  };
  return { w, errors, hostWrites, answer };
}
const copy = async (b, text) => {
  const p = b.w.navigator.clipboard.writeText(text);
  await new Promise((r) => setImmediate(r));
  b.answer();
  await p;
};

test("a clipboard behind a getter: the bridge loads with no error", () => {
  assert.deepEqual(loadBridge(async () => {}).errors, []);
  assert.deepEqual(loadBridge(undefined).errors, []);
});

test("the browser refuses the copy: the host's clipboard takes it", async () => {
  const b = loadBridge(async () => {
    throw new Error("Document is not focused.");
  });
  await copy(b, "the report");
  assert.deepEqual(b.hostWrites(), ["the report"]);
});

test("the browser copies: the host is not asked", async () => {
  const got = [];
  const b = loadBridge(async (t) => {
    got.push(t);
  });
  await copy(b, "rules.json");
  assert.deepEqual(got, ["rules.json"]);
  assert.deepEqual(b.hostWrites(), []);
});

test("no clipboard at all: the host's clipboard", async () => {
  const b = loadBridge(undefined);
  await copy(b, "x");
  assert.deepEqual(b.hostWrites(), ["x"]);
});
