"use strict";
/* The panel in a window with a project open (0.8.5): the confirmed findings and the rules made of them, the effect of a
   moved rule, the skill, Export verdicts.json and the sessions' statistics are of that project's sessions, as the
   Sessions list is; a line says so and leads to all of them. The precision of the checks and the import of verdicts
   count every project. The real panel and host. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { load } = require("./helpers");
const { bootHost, openPage } = require("./host-panel");
const { createStore } = require("../store.js");

const { Lens } = load();
const base = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), "sl-panel-scope-")));
const SHOP = path.join(base, "shop"),
  API = path.join(base, "api");
const at = "2026-10-07T09:00:00.000Z";
const MOVED = "2026-10-01T12:00:00.000Z";
const f = (seq, message) => ({ check: "raw_locator", severity: "low", seq, message, source: "lint" });

function session(id, project, n) {
  const findings = Array.from({ length: n }, (_, i) => f(2 + i, `${id}.spec.ts:${i + 1} — raw locator`));
  return {
    id,
    name: id,
    task: "",
    profile: "qa-ts",
    created: at,
    agent: "claude-code",
    project,
    events: [
      { seq: 1, ts: at, kind: "user", text: "Go" },
      ...findings.map((x) => ({ seq: x.seq, ts: at, kind: "write", file: `${id}.spec.ts`, new_content: "await page.locator('#a').click();\n" })),
    ],
    findings,
    verdicts: Object.fromEntries(findings.map((x) => [Lens.fkey(x), { v: "ok", note: `note of ${id}`, at }])),
    spec: "",
    usage: { input: 1000 * n, cached: 0, cacheWrite: 0, output: 10, byModel: { ["model-" + id]: { input: 1000 * n, cached: 0, cacheWrite: 0, output: 10 } } },
  };
}
async function open(dirs = [SHOP]) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sl-panel-store-"));
  const st = createStore({ dir: path.join(dir, "sessions") });
  await st.open();
  const gen = Lens.analysisGen({ ruleOverrides: {}, lint: false, epoch: 0 });
  for (const s of [session("shop1", SHOP, 2), session("api1", API, 3)]) await st.put(s, { analyzedGen: gen });
  const h = bootHost({
    storageDir: dir,
    globalState: {
      storageVersion: 2,
      settings: { profile: "qa-ts", lint: false, rulesTarget: "claude", modelPool: [], defaultModelId: null },
      rulesApplied: {},
    },
    vscode: { workspaceFolders: dirs.map((d) => ({ name: path.basename(d), uri: { scheme: "file", fsPath: d } })) },
  });
  const p = await openPage(h);
  await p.ready();
  const $ = (sel) => p.document.querySelector(sel);
  const click = async (sel) => {
    $(sel).dispatchEvent(new p.window.MouseEvent("click", { bubbles: true }));
    await p.idle();
  };
  await click('.tab[data-view="calib"]');
  const min = $("#min-count");
  min.value = "1";
  min.dispatchEvent(new p.window.Event("change", { bubbles: true }));
  await p.idle();
  return { h, p, $, click, note: (sel) => (($(sel).previousElementSibling || {}).className === "muted scope-note" ? $(sel).previousElementSibling : null) };
}
async function until(fn, ms = 5000) {
  for (const t = Date.now(); !(await fn()); await new Promise((r) => setTimeout(r, 20))) if (Date.now() - t > ms) throw new Error("timed out");
}

test("the rules are made of the project's confirmed findings; the precision counts every project's", async () => {
  const { p, $, click, note } = await open();
  assert.match($("#rules").textContent, /shop1\.spec\.ts/);
  assert.doesNotMatch($("#rules").textContent, /api1/);
  assert.match(
    note("#rules").textContent,
    /^From the sessions of shop; those of other projects \(1\) are left out, also of Export verdicts\.json\. Show all projects$/,
  );
  assert.match($("#precision").textContent, /raw_locator.*5/, "2 and 3 verdicts");
  assert.match(note("#precision").textContent, /sessions of all projects/);

  // the line's button: every project, here and in the Sessions list, and no line
  note("#rules").querySelector("button").click();
  await until(() => /api1\.spec\.ts/.test($("#rules").textContent));
  assert.match($("#rules").textContent, /shop1\.spec\.ts/);
  assert.equal(note("#rules"), null);
  assert.equal(note("#precision"), null);
  await click('.tab[data-view="calib"]');
  assert.equal(p.document.querySelectorAll(".scope-note").length, 0);
  p.close();
});

test("Show this project only from the list's title reaches the open panel; a change to another project's session stays out", async () => {
  const { h, p, $, note } = await open();
  // a note half typed in a session's tab stays when the list is switched
  const tab = await openPage(h, { sessionId: "shop1" });
  await tab.ready();
  await tab.idle();
  const typed = tab.document.querySelector("#findings .f .note");
  typed.value = "half a sent";
  await h.registered.commands["sessionlens.showAllProjects"]();
  await until(() => /api1\.spec\.ts/.test($("#rules").textContent));
  await h.registered.commands["sessionlens.showThisProject"]();
  await until(() => !/api1\.spec\.ts/.test($("#rules").textContent));
  await tab.idle();
  assert.equal(tab.document.querySelector("#findings .f .note"), typed);
  tab.close();
  // a tab saves the other project's session: the host sends the sidebar its new summary
  const r = await h.ext._test.store().get("api1");
  const before = p.document.querySelectorAll(".scope-note").length;
  r.session.task = "T-9";
  const other = await openPage(h, { sessionId: "api1" });
  await other.ready();
  let got, put;
  do {
    got = await other.window.__slSessionGet("api1");
    put = await other.window.__slSessionPut(r.session, { baseRev: got.rev, analyzedGen: got.meta.analyzedGen });
  } while (put.conflict); // the page's own analysis saved it in between
  assert.equal(got.meta.elsewhere, true);
  assert.equal(put.meta.elsewhere, true);
  await p.idle();
  assert.doesNotMatch($("#rules").textContent, /api1/);
  assert.equal(p.document.querySelectorAll(".scope-note").length, before);
  assert.ok(note("#rules"));
  assert.equal((await h.ext._test.store().get("api1")).meta.elsewhere, undefined, "not written into the store");
  other.close();
  p.close();
});

test("no folder open: everything, and no line", async () => {
  const { p, $ } = await open([]);
  assert.match($("#rules").textContent, /shop1[^]*api1|api1[^]*shop1/);
  assert.equal(p.document.querySelectorAll(".scope-note").length, 0);
  p.close();
});

test("Export verdicts.json, the starter rules' counts and the statistics: the project's sessions", async () => {
  const { p, $, click, note } = await open();
  await click("#export-verdicts");
  await until(() => p.sent.some((m) => m.type === "save:file"));
  const rows = JSON.parse(p.sent.find((m) => m.type === "save:file").payload.content);
  assert.deepEqual([...new Set(rows.map((r) => r.session))], ["shop1"]);
  assert.match($("#starter").textContent, /sessions with a confirmed finding: 1\b/);

  await click('.tab[data-view="settings"]');
  $("#s-stats-d").open = true;
  $("#s-stats-d").dispatchEvent(new p.window.Event("toggle"));
  const sel = $("#s-stats-period");
  sel.value = "all";
  sel.dispatchEvent(new p.window.Event("change", { bubbles: true }));
  await until(() => /model-shop1/.test($("#s-stats-sessions").textContent));
  assert.doesNotMatch($("#s-stats-sessions").textContent, /model-api1/);
  assert.match(note("#s-stats-sessions").textContent, /^The sessions of shop; those of other projects \(1\) are left out\./);
  await p.idle(); // the statistics of the panel's own requests are read after the sessions'
  p.close();
});

test("the effect of a moved rule and a generated skill: the project's sessions", async () => {
  const { h, p, $, click } = await open();
  // the skill first, while the rule is one to move
  p.window.LensAI.missingKey = () => null;
  p.window.LensAI.generateSkill = async () => ({
    skill_name: "shop-tests",
    files: [{ path: "SKILL.md", content: "---\nname: shop-tests\n---\n\n- P-01 — Role locators.\n" }],
    raw: "",
  });
  await click("#gen-skill");
  const result = () => $("#gen-skill-results .gen-result");
  await until(result);
  const files = [...result().querySelectorAll("textarea")].map((x) => x.value).join("\n");
  assert.match(files, /note of shop1/);
  assert.doesNotMatch(files, /api1/);
  await h.context.globalState.update("rulesApplied", { raw_locator: MOVED });
  const q = await openPage(h);
  await q.ready();
  q.document.querySelector('.tab[data-view="calib"]').dispatchEvent(new q.window.MouseEvent("click", { bubbles: true }));
  const min = q.document.querySelector("#min-count");
  min.value = "1";
  min.dispatchEvent(new q.window.Event("change", { bubbles: true }));
  await q.idle();
  // one session after the move with its 2 findings; with the other project's it would be 2 sessions and 2.50
  const eff = q.document.querySelector('.rule[data-k="raw_locator"] .effect').textContent;
  assert.match(eff, /2\.00/);
  assert.doesNotMatch(eff, /2\.50/);
  q.close();
  p.close();
});
