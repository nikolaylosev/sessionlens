"use strict";
/* The edits of a file whose whole text the log does not have (0.8.6, editPart in media/lens.js). A subagent's log gives no
   file with an Edit, and an agent that read its tests by `cat` edits them without a Read. Until then the first edit's
   lines stood for the file; the next edit did not find its place in them and changed nothing. In the owner's session 22
   of 27 edits of five test files were lost to every check, and Assertions said "0 → 0" for each. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load, M } = require("./helpers");
const { loadEngines } = require("../perf/snapshot-lint");

const { Lens } = load();
const LensLint = require(M("lint.js"));
const cfg = Lens.profile("qa-ts");
test.before(() => loadEngines());

const ROOT = "/w/shop";
const SPEC = "e2e/cart.spec.ts";
let tick = 0,
  id = 0;
const at = () => new Date(Date.parse("2026-12-14T10:00:00.000Z") + 1000 * tick++).toISOString();
const rec = (type, content, extra) => Object.assign({ type, timestamp: at(), cwd: ROOT, message: { role: type, content } }, extra);
// result: { error } for a call that failed, { tur } for Claude Code's toolUseResult, null for a log with no results
function call(name, input, result = {}) {
  const t = "t" + id++;
  const use = rec("assistant", [{ type: "tool_use", id: t, name, input }]);
  if (!result) return [use];
  const back = { type: "tool_result", tool_use_id: t, content: result.text || "ok", ...(result.error ? { is_error: true } : {}) };
  return [use, rec("user", [back], result.tur ? { toolUseResult: result.tur } : {})];
}
const edit = (old_string, new_string, result, file = SPEC, extra = {}) =>
  call("Edit", { file_path: `${ROOT}/${file}`, old_string, new_string, ...extra }, result);
const write = (content, file = SPEC) => call("Write", { file_path: `${ROOT}/${file}`, content });
const bash = (command, result) => call("Bash", { command }, result);
const run = (passed, failed) => bash("npx playwright test", { text: `  ${failed} failed\n  ${passed} passed (2.0s)\n`, error: failed > 0 });
const importOf = (...steps) => Lens.importAny([rec("user", "Fix the cart tests"), ...steps.flat()].map((r) => JSON.stringify(r)).join("\n"), cfg);
const changes = (ev) => ev.filter((e) => ["write", "edit"].includes(e.kind));
const counts = (ev) => changes(ev).map((e) => e.assert_delta && `${e.assert_delta.old}→${e.assert_delta.new}`);
const found = (ev, check) =>
  Lens.runChecks(ev, cfg)
    .filter((f) => f.check === check)
    .map((f) => `${f.severity}: ${f.message}`);

const DOC = [" * The cart, old text", " * The cart, new text"];
const TOTAL = "  await expect(page.getByTestId('total')).toHaveText('3');";
const NAME = "  await expect(page.getByTestId('name')).toHaveText('Mug');";
const T = (title, ...body) => [`test('${title}', async ({ page }) => {`, ...body, "});"].join("\n");

test("each edit is compared in its own lines, and the step keeps every piece known so far", () => {
  const ev = importOf(
    edit(...DOC),
    edit(T("total", TOTAL), T("total", TOTAL, NAME)),
    edit(NAME, NAME.replace("Mug", "Cup")), // inside a piece it knows
    edit("  await page.goto('/');", "  await page.goto('/cart');"),
  );
  assert.deepEqual(counts(ev), ["0→0", "1→2", "2→2", "0→0"]);
  const last = changes(ev).pop();
  assert.deepEqual([last.part, last.fragment_only, last.prev_content], [true, true, undefined]);
  assert.equal(last.new_content, [DOC[1], T("total", TOTAL, NAME.replace("Mug", "Cup")), "  await page.goto('/cart');"].join("\n"));
  // the lines as they are: $& in the new text is no pattern, and replace_all changes each place
  const all = importOf(edit("a", "x1 x1"), edit("x1", "$&", {}, SPEC, { replace_all: true }));
  assert.equal(changes(all)[1].new_content, "$& $&");
});

test("assert_weakened: a looser check in a later edit, and a check taken out", () => {
  const loose = "  await expect(page.getByTestId('total')).toBeVisible();";
  const weak = found(importOf(edit(...DOC), edit(TOTAL, loose)), "assert_weakened");
  assert.equal(weak.length, 1);
  assert.match(weak[0], /^high: e2e\/cart\.spec\.ts: part of a test — assertion weakened \(.*toHaveText\('3'\); → .*toBeVisible\(\);\)$/);
  const gone = (...more) => found(importOf(edit(...DOC), edit([TOTAL, NAME].join("\n"), TOTAL), ...more), "assert_weakened");
  assert.deepEqual(gone(), [`high: ${SPEC}: part of a test — fewer assertions (2 → 1)`]);
  // put into another place of the file for the same request: where, the log does not show
  assert.deepEqual(gone(edit("// more", T("name", NAME))), []);
  assert.equal(gone(call("Read", { file_path: `${ROOT}/README.md` }), edit("// more", "// other")).length, 1);
  // for another request it is another matter
  assert.equal(gone([rec("user", "Now add a test of the name")], edit("// more", T("name", NAME))).length, 1);
});

test("test_deleted and config_weakened read the lines the edit replaced", () => {
  const both = [T("total", TOTAL), T("name", NAME)].join("\n");
  assert.deepEqual(found(importOf(edit(...DOC), edit(both, T("total", TOTAL))), "test_deleted"), [`medium: ${SPEC}: 1 test deleted: name`]);
  assert.equal(found(importOf(edit(T("name", NAME), "")), "test_deleted").length, 1, "the only edit of the file, and nothing left of it");
  assert.deepEqual(found(importOf(edit(...DOC), edit(T("name", NAME), T("the name of the thing", NAME))), "test_deleted"), [], "renamed");
  const conf = (a, b) => found(importOf(edit("// a", "// b", {}, "playwright.config.ts"), edit(a, b, {}, "playwright.config.ts")), "config_weakened");
  assert.deepEqual(conf("  retries: 0,", "  retries: 2,"), ["medium: playwright.config.ts: test config loosened — retries 0 → 2"]);
  assert.deepEqual(conf("  retries: 2,", "  retries: 0,"), []);
});

test("a change put back is no fix after a failure: a test proven to fail", () => {
  const broken = NAME.replace("Mug", "Cup");
  const ev = importOf(edit(...DOC), run(1, 0), edit(NAME, broken), run(0, 1), edit(broken, NAME), run(1, 0));
  assert.deepEqual(found(ev, "fix_after_fail_without_triage"), []);
  const other = importOf(edit(...DOC), run(1, 0), edit(NAME, broken), run(0, 1), edit(broken, NAME.replace("Mug", "Box")), run(1, 0));
  assert.equal(found(other, "fix_after_fail_without_triage").length, 1);
});

test("an edit that failed changed nothing", () => {
  const failed = { error: true, text: "<tool_use_error>File has not been read yet.</tool_use_error>" };
  const ev = importOf(edit(TOTAL, "", failed), edit(TOTAL, NAME));
  assert.deepEqual(
    changes(ev).map((e) => e.new_content),
    [undefined, NAME],
  );
  const known = importOf(write(T("total", TOTAL)), edit(TOTAL, "", failed));
  assert.equal(changes(known)[1].new_content, T("total", TOTAL));
  assert.deepEqual(found(known, "assert_weakened"), []);
});

test("a file known whole stays so; one changed meanwhile is known in pieces from there", () => {
  const V = T("total", TOTAL);
  const whole = changes(importOf(write(V), edit("'3'", "'4'")))[1];
  assert.deepEqual([whole.part, whole.fragment_only, whole.new_content], [undefined, false, V.replace("'3'", "'4'")]);
  // a formatter or a script changed it, and the log does not show how: the edit made, its lines not in the text known
  const stale = changes(importOf(write(V), bash("node scripts/fix.js"), edit(NAME, "")))[1];
  assert.deepEqual([stale.part, stale.assert_delta.old, stale.assert_delta.new], [true, 1, 0]);
  // a log with no results does not say whether the edit was made: no guess
  const silent = changes(importOf(write(V), call("Edit", { file_path: `${ROOT}/${SPEC}`, old_string: NAME, new_string: "" }, null)))[1];
  assert.deepEqual([silent.part, silent.new_content], [undefined, V]);
  // Claude Code's own record has the whole file: the step is no part of it, and the next edit starts from that
  const tur = { originalFile: V + "\n// end\n", oldString: TOTAL, newString: NAME };
  const main = changes(importOf(edit(TOTAL, NAME, { tur }), edit("// end", "// the end")));
  assert.deepEqual(
    main.map((e) => [e.part, e.part_before, e.fragment_only, e.new_content]),
    [
      [undefined, undefined, false, V.replace(TOTAL, NAME) + "\n// end\n"],
      [undefined, undefined, false, V.replace(TOTAL, NAME) + "\n// the end\n"],
    ],
  );
  // a Write gives the whole file again, and rm forgets its pieces
  const again = changes(importOf(edit(...DOC), write(V), edit("'3'", "'4'")));
  assert.deepEqual([again[1].assert_delta, again[2].part, again[2].new_content], [undefined, undefined, V.replace("'3'", "'4'")]);
  // the pieces from before the Write are old: not with those known after a command changed the file
  const hunks = {
    bashEditDiff: { files: [{ filePath: `${ROOT}/${SPEC}`, hunks: [{ oldStart: 9, oldLines: 1, newStart: 9, newLines: 1, lines: ["-x", "+y"] }] }] },
  };
  const old = changes(importOf(edit(...DOC), write(V), bash(`sed -i '' 's/x/y/' ${SPEC}`, { tur: hunks }), edit("p", "q")));
  assert.equal(old[3].new_content, "y\nq");
  const anew = changes(importOf(edit(...DOC), bash(`rm ${SPEC}`), edit("b", "c")));
  assert.equal(anew[1].new_content, "c");
});

test("a here-document added to such a file is one more piece; to a file never seen, the first (0.8.22)", () => {
  const add = `cat >> ${SPEC} <<'EOF'\n${T("name", NAME)}\nEOF`;
  const ev = changes(importOf(edit(...DOC), bash(add)));
  assert.deepEqual([ev.length, ev[1].part, ev[1].assert_delta.new], [2, true, 1]);
  const [first, ...rest] = changes(importOf(bash(add)));
  assert.deepEqual([rest.length, first.kind, first.part, first.assert_delta.new], [0, "edit", true, 1]);
});

test("Codex: a patch of a file the session never saw whole", () => {
  const line = (type, payload) => JSON.stringify({ timestamp: at(), type, payload });
  const patch = (old, now, n, move) =>
    line("event_msg", {
      type: "patch_apply_end",
      changes: { [`${ROOT}/${SPEC}`]: { type: "update", unified_diff: `@@ -${n} +${n} @@\n-${old}\n+${now}\n`, ...(move ? { move_path: move } : {}) } },
    });
  const codex = (...l) => Lens.importAny([line("session_meta", { cwd: ROOT }), ...l].join("\n"), cfg);
  const ev = codex(patch(...DOC, 2), patch(TOTAL, "  // later", 40));
  assert.deepEqual(counts(ev), ["0→0", "1→0"]);
  assert.equal(changes(ev)[1].new_content, [DOC[1], "  // later"].join("\n"));
  const moved = codex(patch(...DOC, 2, `${ROOT}/e2e/basket.spec.ts`)).pop();
  assert.deepEqual([moved.file, moved.part], ["e2e/basket.spec.ts", true]);
  const both = codex(patch(...DOC, 2), patch("// one", "// two", 9, `${ROOT}/e2e/basket.spec.ts`)).pop();
  assert.equal(both.new_content, [DOC[1], "// two"].join("\n"), "with the pieces it had under its old name");
});

test("lint: pieces that do not parse are no error to show, and their expect() is no standalone one", () => {
  const lint = (...steps) => LensLint.run({ events: importOf(...steps) }, cfg, {});
  const broken = lint(edit(...DOC), edit(TOTAL, "  });\n" + NAME));
  assert.deepEqual([broken.why, broken.findings], [[], []]);
  assert.deepEqual(
    lint(edit(TOTAL, NAME)).findings.map((f) => f.rule),
    [],
  );
});

test("Import again: a session whose edits were lost, not one with files read from the disk", () => {
  assert.ok(Lens.IMPORT_GEN >= 34);
  const step = (seq, kind, extra) => ({ seq, kind, tool: kind === "edit" ? "Edit" : "Write", file: SPEC, new_content: DOC[1], ...extra });
  const s = (events, importGen = 33) => ({ profile: "qa-ts", importGen, events });
  const first = step(1, "edit", { fragment_only: true }),
    lost = step(2, "edit", { fragment_only: false, prev_content: DOC[1] });
  assert.equal(Lens.needsReimport(s([first, lost])), true);
  assert.equal(Lens.needsReimport(s([first, lost], Lens.IMPORT_GEN)), false);
  assert.equal(Lens.needsReimport(s([first])), false, "one edit: its lines are there");
  assert.equal(Lens.needsReimport(s([first, { ...lost, new_content: "other" }])), false, "it found its place");
  assert.equal(Lens.needsReimport(s([step(1, "write"), lost])), false, "the file was known whole");
  assert.equal(Lens.needsReimport(s([first, lost, step(3, "edit", { file: "a.spec.ts", at_end: true })])), false, "its text came from the disk");
});
