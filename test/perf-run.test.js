"use strict";
/* `npm run perf` still works (0.9.2): a small run of perf/run.js. It times functions of app.js by their names, and it had
   stopped with an error since analyze() got a second argument, which nobody saw, as no check runs it. The times themselves
   are not checked: they depend on the machine. */
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { spawnSync } = require("child_process");
const { root } = require("./helpers");

test("perf/run.js measures every step on a small fixture", () => {
  const args = ["--n", "5", "--kb", "20", "--runs", "1", "--long-kb", "100", "--json"];
  const r = spawnSync(process.execPath, [path.join(root, "perf", "run.js"), ...args], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  const res = JSON.parse(r.stdout);
  assert.deepEqual(res.errors, []);
  for (const [name, ms] of Object.entries({
    boot: res.bootMs,
    analyze: res.analyzeMsMedian,
    tabAnalyze: res.rules.tabAnalyzeMs,
    tabRender: res.rules.tabRenderMs,
    half: res.long.halfMs,
    long: res.long.ms,
  }))
    assert.ok(Number.isFinite(ms) && ms >= 0, `${name}: ${ms}`);
});
