"use strict";
/* A file deleted by a shell command and written again (0.1.151). The Claude Code import kept the text before the rm,
   so the next write had it as prev_content and its assertions were compared with it: in the owner's session of 03.12
   a probe written three times and deleted each time got "fewer assertions (1 → 0)" (high), comparing one probe with
   the one before it. The import now forgets a file the command deletes. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("./helpers");

const { Lens } = load();
const cfg = Lens.profile("qa-ts");

const ROOT = "/w/shop";
let tick = 0,
  id = 0;
const at = () => new Date(Date.parse("2026-12-03T10:00:00.000Z") + 1000 * tick++).toISOString();
const rec = (type, content) => ({ type, timestamp: at(), cwd: ROOT, message: { role: type, content } });
function call(name, input, output = "ok") {
  const t = "t" + id++;
  return [rec("assistant", [{ type: "tool_use", id: t, name, input }]), rec("user", [{ type: "tool_result", tool_use_id: t, content: output }])];
}
const W = (file, content) => call("Write", { file_path: `${ROOT}/${file}`, content });
const B = (command, output = "") => call("Bash", { command }, output);
const importOf = (...steps) => {
  tick = 0;
  return Lens.importAny([rec("user", "Write the cart tests"), ...steps.flat()].map((r) => JSON.stringify(r)).join("\n"), cfg);
};
const TMP = "tests/tmp-probe.spec.ts";
const ONE = "test('probe', async ({ page }) => {\n  await page.goto('/cart');\n  await expect(page).toHaveTitle('Cart');\n});\n";
const NONE = "test('probe', async ({ page }) => {\n  await page.goto('/cart');\n  await page.screenshot({ path: 'p.png' });\n});\n";
const writesOf = (ev, file = TMP) => ev.filter((e) => (e.kind === "write" || e.kind === "edit") && e.file === file);
const weakened = (ev) => Lens.runChecks(ev, cfg).filter((f) => f.check === "assert_weakened").length;

test("a file deleted by rm and written again is made anew: no text before, no fewer assertions", () => {
  for (const rm of [
    `rm ${TMP}`,
    `cd ${ROOT}/tests && rm tmp-probe.spec.ts`,
    `cd ~/x && cd ${ROOT} && rm -f ${TMP} && ls tests`,
    "rm -f tests/tmp-*.spec.ts",
    "rm -rf tests",
    `git rm -q ${TMP}`,
  ]) {
    const ev = importOf(W(TMP, ONE), B(rm), W(TMP, NONE));
    const [, again] = writesOf(ev);
    assert.equal(again.prev_content, undefined, rm);
    assert.equal(again.assert_delta, undefined, rm);
    assert.equal(weakened(ev), 0, rm);
  }
});

test("not forgotten: no rm, or the rm of another file", () => {
  for (const steps of [[], [B("rm tests/other.spec.ts")], [B("rm -f tests/tmp-probe.spec.ts.bak")], [B(`echo rm ${TMP}`)]]) {
    const ev = importOf(W(TMP, ONE), ...steps, W(TMP, NONE));
    const [, again] = writesOf(ev);
    assert.equal(again.prev_content, ONE, JSON.stringify(steps));
    assert.equal(weakened(ev), 1, JSON.stringify(steps));
  }
});

test("a here-document in the same command: after the rm it is new, before it the rm comes after", () => {
  const after = importOf(W(TMP, ONE), B(`rm ${TMP} && cat > ${TMP} <<'E'\n${NONE}E`));
  assert.equal(writesOf(after)[1].prev_content, undefined);
  assert.equal(weakened(after), 0);
  // the here-document's text is the file now: the next Write changes it
  const then = importOf(W(TMP, ONE), B(`rm ${TMP} && cat > ${TMP} <<'E'\n${NONE}E`), W(TMP, ONE));
  assert.equal(writesOf(then)[2].prev_content, NONE);
  // written, then deleted by the same command: the next Write is new, the here-document's write was a change of the file
  const before = importOf(W(TMP, ONE), B(`cat > ${TMP} <<'E'\n${NONE}E\nrm ${TMP}`), W(TMP, ONE));
  const [, heredoc, last] = writesOf(before);
  assert.equal(heredoc.prev_content, ONE);
  assert.equal(last.prev_content, undefined);
});

test("a test file deleted after a red run and written with fewer tests is still reported", () => {
  const THREE = ["a", "b", "c"].map((n) => `test('${n}', async ({ page }) => {\n  await expect(page).toHaveTitle('${n}');\n});\n`).join("");
  const ev = importOf(
    W("tests/cart.spec.ts", THREE),
    B("npx playwright test tests/cart.spec.ts", "Running 3 tests using 1 worker\n  2 failed\n  1 passed (1.2s)\n"),
    B("rm tests/cart.spec.ts"),
    W("tests/cart.spec.ts", THREE.split("test('b'")[0]),
  );
  assert.ok(Lens.runChecks(ev, cfg).some((f) => f.check === "test_deleted"));
});

test("Import again: a Claude Code session of IMPORT_GEN 26 with a write after an rm of its file, kept with the text before", () => {
  assert.ok(Lens.IMPORT_GEN >= 27);
  const events = [
    { seq: 0, kind: "user", text: "Go" },
    { seq: 1, kind: "write", tool: "Write", file: TMP, new_content: ONE },
    { seq: 2, kind: "run_other", tool: "Bash", cmd: `cd ${ROOT} && rm ${TMP}` },
    { seq: 3, kind: "write", tool: "Write", file: TMP, new_content: NONE, prev_content: ONE },
  ];
  const s = { profile: "qa-ts", agent: "claude-code", importGen: 26, events };
  assert.equal(Lens.needsReimport(s), true);
  assert.equal(Lens.needsReimport({ ...s, importGen: Lens.IMPORT_GEN }), false);
  assert.equal(Lens.needsReimport({ ...s, agent: "codex" }), false, "another agent");
  const fresh = events.map((e) => (e.seq === 3 ? { ...e, prev_content: undefined } : e));
  assert.equal(Lens.needsReimport({ ...s, events: fresh }), false, "imported anew already");
  const other = events.map((e) => (e.seq === 2 ? { ...e, cmd: "rm tests/other.spec.ts" } : e));
  assert.equal(Lens.needsReimport({ ...s, events: other }), false, "the rm of another file");
});
