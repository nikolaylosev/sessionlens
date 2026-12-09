"use strict";
/* The editor's diagnostics (Phase 12, step F, 0.1.158; the owner's decision 4b of 8 Dec): with the setting
   sessionlens.watchDiagnostics on (off by default), the problems ESLint and Ruff report in the test files the agent wrote
   in the newest imported session are counted by topic and shown as a badge on the SessionLens view, and in Starter
   rules; nothing else. Made-up sessions and diagnostics only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { fakeVscode, loadExtension, fakeContext, fakeWebviewView } = require("./fake-vscode");
const { bootHost, openPage } = require("./host-panel");
const { createStore } = require("../store.js");

const PROJECT = path.join(os.tmpdir(), "sl-diag-shop");
const at = (f) => path.join(PROJECT, f);
const eslint = (rule) => ({ source: "eslint", code: { value: rule, target: {} }, message: rule });
const session = (id, created, files, extra = {}) => ({
  id,
  name: id,
  task: "",
  profile: "qa-ts",
  created,
  project: PROJECT,
  events: files.map((file, i) => ({ seq: i, kind: "write", file, new_content: "test('x', async () => {})" })),
  findings: [],
  verdicts: {},
  ...extra,
});
// the newest session wrote two test files and a page object; an older one wrote another test file
const NEWEST = session("newest", "2026-12-08T12:00:00.000Z", ["tests/cart.spec.ts", "tests/login.spec.ts", "src/pages/cart.ts"]);
const OLDER = session("older", "2026-12-07T12:00:00.000Z", ["tests/old.spec.ts"]);
const DIAGS = {
  [at("tests/cart.spec.ts")]: [
    eslint("playwright/no-raw-locators"),
    eslint("playwright/no-raw-locators"),
    eslint("playwright/no-wait-for-timeout"),
    { source: "ts", code: 2304, message: "Cannot find name" }, // not a lint rule SessionLens knows
    eslint("no-unused-vars"), // ESLint, but no check of SessionLens
    { source: "SonarLint", code: "playwright/no-raw-locators", message: "x" }, // another linter: its codes are its own
  ],
  [at("tests/login.spec.ts")]: [eslint("playwright/no-nth-methods")],
  [at("src/pages/cart.ts")]: [eslint("playwright/no-raw-locators")], // not a test file
  [at("tests/old.spec.ts")]: [eslint("playwright/no-raw-locators")], // an older session's
};

// waits for a condition, up to 3 s
async function until(ok) {
  for (let i = 0; i < 150 && !(await ok()); i++) await new Promise((r) => setTimeout(r, 20));
}
async function seeded(sessions) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sl-diag-"));
  const st = createStore({ dir: path.join(dir, "sessions") });
  await st.open();
  for (const s of sessions) await st.put(s);
  return dir;
}
async function host({ on = true, diagnostics = DIAGS, sessions = [OLDER, NEWEST] } = {}) {
  const dir = await seeded(sessions);
  const fake = fakeVscode({ config: { global: on ? { "sessionlens.watchDiagnostics": true } : {} }, diagnostics: Object.assign({}, diagnostics) });
  const ext = loadExtension(fake.vscode);
  ext.activate(fakeContext({ globalState: { settings: {}, storageVersion: 2 }, storageDir: dir }));
  const wv = fakeWebviewView();
  fake.registered.views.sessionlensView.resolveWebviewView(wv.view);
  await wv.send("secret:status", {});
  await new Promise((r) => setTimeout(r, 60)); // the first count, right after the start
  return { ...fake, wv };
}

test("off by default: no count, no badge", async () => {
  const { wv } = await host({ on: false });
  assert.equal(await wv.send("diag:topics", {}), null);
  assert.equal(wv.view.badge, undefined);
});

test("on: only ESLint and Ruff in the test files of the newest session, by topic; a badge, not a notification", async () => {
  const { wv, calls } = await host();
  const d = await wv.send("diag:topics", {});
  assert.deepEqual(d, {
    session: "newest",
    files: 2,
    withProblems: 2,
    total: 4,
    topics: { locators: { problems: 3, files: 2 }, waits: { problems: 1, files: 1 } },
  });
  assert.equal(wv.view.badge.value, 4);
  assert.equal(
    wv.view.badge.tooltip,
    "SessionLens: the editor reports problems in the tests the agent wrote in newest: locators 3, waits 1 (4 in all). Starter rules on the Calibration tab have these topics.",
  );
  assert.deepEqual([calls.info, calls.warning], [[], []], "no notification");
});

test("Ruff's codes count for a Python session; a path from the home folder is found", async () => {
  const py = session("py", "2026-12-08T13:00:00.000Z", ["~/sl-diag-py/tests/test_cart.py"], { profile: "qa-python", project: "" });
  const file = path.join(os.homedir(), "sl-diag-py", "tests", "test_cart.py");
  const { wv } = await host({ sessions: [py], diagnostics: { [file]: [{ source: "Ruff", code: { value: "PT018", target: {} } }] } });
  assert.deepEqual((await wv.send("diag:topics", {})).topics, { assertions: { problems: 1, files: 1 } });
});

test("a project folder kept from the home folder (~/…) is found", async () => {
  const s = session("home", "2026-12-08T13:00:00.000Z", ["tests/cart.spec.ts"], { project: "~/sl-diag-home" });
  const file = path.join(os.homedir(), "sl-diag-home", "tests", "cart.spec.ts");
  const { wv } = await host({ sessions: [s], diagnostics: { [file]: [eslint("playwright/no-raw-locators")] } });
  assert.equal((await wv.send("diag:topics", {})).total, 1);
});

test("counted again when the diagnostics change, and gone when the setting is turned off", async () => {
  const { wv, setDiagnostics, setConfig } = await host();
  setDiagnostics(at("tests/login.spec.ts"), []);
  await new Promise((r) => setTimeout(r, 3300)); // the count waits 3 s after the last change
  assert.equal(wv.view.badge.value, 3);
  const pushed = wv.posted.filter((m) => m.__slRefresh && m.scope === "diagnostics").pop();
  assert.equal(pushed.diagnostics.topics.locators.problems, 2, "the pages hear of it");
  setConfig("sessionlens.watchDiagnostics", false);
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(wv.view.badge, undefined);
  assert.equal(await wv.send("diag:topics", {}), null);
});

test("a session imported is counted: the newest one is the agent's latest work", async () => {
  const { wv } = await host();
  const next = session("next", "2026-12-08T14:00:00.000Z", ["tests/login.spec.ts"]);
  assert.equal((await wv.send("session:put", { session: next })).ok, true);
  await new Promise((r) => setTimeout(r, 3300));
  const d = await wv.send("diag:topics", {});
  assert.deepEqual([d.session, d.total], ["next", 1]);
  assert.equal(wv.view.badge.value, 1);
});

test("counted again when a session is deleted or all are cleared: the badge is never a gone session's", async () => {
  const { wv } = await host();
  assert.equal(wv.view.badge.value, 4);
  assert.deepEqual(await wv.send("session:delete", { id: "newest" }), { ok: true });
  // the count runs at once but takes its time under load (0.1.159: a fixed 60 ms failed now and then)
  await until(async () => ((await wv.send("diag:topics", {})) || {}).session === "older");
  const d = await wv.send("diag:topics", {});
  assert.deepEqual([d.session, d.total], ["older", 1], "the newest there is now");
  assert.equal(wv.view.badge.value, 1);
  assert.deepEqual(await wv.send("session:clear", {}), { ok: true });
  await until(async () => (await wv.send("diag:topics", {})) === null);
  assert.equal(await wv.send("diag:topics", {}), null);
  assert.equal(wv.view.badge, undefined);
});

test("no badge without problems, and none from the demo session", async () => {
  const demo = session("demo-login-tests", "2026-12-09T00:00:00.000Z", ["tests/cart.spec.ts"]);
  const { wv } = await host({ sessions: [demo] });
  assert.equal(await wv.send("diag:topics", {}), null, "the demo is not the agent's work");
  const clean = await host({ diagnostics: {} });
  assert.equal((await clean.wv.send("diag:topics", {})).total, 0);
  assert.equal(clean.wv.view.badge, undefined);
});

test("Starter rules show the editor's count by topic", async () => {
  const dir = await seeded([NEWEST]);
  const h = bootHost({
    storageDir: dir,
    vscode: { config: { global: { "sessionlens.watchDiagnostics": true } }, diagnostics: Object.assign({}, DIAGS) },
    globalState: { storageVersion: 2, settings: { profile: "qa-ts", lint: false, rulesTarget: "claude", modelPool: [], defaultModelId: null } },
  });
  await new Promise((r) => setTimeout(r, 60));
  const sb = await openPage(h);
  await sb.ready();
  sb.document.querySelector('.tab[data-view="calib"]').dispatchEvent(new sb.window.MouseEvent("click", { bubbles: true }));
  await sb.idle();
  await new Promise((r) => setTimeout(r, 50));
  await sb.idle();
  const label = (id) => sb.document.querySelector(`#starter-${id}`).parentElement.textContent;
  assert.match(label("locators"), /problems the editor reports in the agent's files: 3/);
  assert.match(label("waits"), /problems the editor reports in the agent's files: 1/);
  assert.doesNotMatch(label("assertions"), /the editor reports/);
  assert.deepEqual(sb.errors, []);
  sb.close();
});
