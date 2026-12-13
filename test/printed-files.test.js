"use strict";
/* The text of a code file from what a command printed (0.8.6, Lens.printedFiles): an agent that reads its tests by `cat`
   leaves no file in a subagent's log, so an Edit of it was known by its own lines only, and the linter could not read
   it. On the owner's logs 134 files put together this way were compared with git: 129 are a committed version to the
   byte, and the other five, each printed whole by one cat, look like a working copy that was never committed. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load, M } = require("./helpers");
const { loadEngines } = require("../perf/snapshot-lint");

const { Lens } = load();
const LensLint = require(M("lint.js"));
const cfg = Lens.profile("qa-ts");
test.before(() => loadEngines());

const ROOT = "/w/shop";
// the files a command printed, as name → text; a part of one is "name:start-end", and "name$" says it is the end
const printed = (cmd, out, counts = {}) =>
  Object.fromEntries(
    Lens.printedFiles(cmd, Array.isArray(out) ? out.join("\n") : out, ROOT, counts).map((p) => [
      `${p.file.replace(ROOT + "/", "")}${p.start > 1 || !p.end ? `:${p.start}-${p.start - 1 + p.lines.length}` : ""}${p.end ? "$" : ""}`,
      p.lines.join("|"),
    ]),
  );

test("one file, whole: cat, cat -n, a range longer than the file, after a cd or an assignment", () => {
  assert.deepEqual(printed("cat a.ts", ["1", "", "3"]), { "a.ts$": "1||3" });
  assert.deepEqual(printed("cd e2e && cat 'a b.ts' 2>/dev/null", ["1"]), { "e2e/a b.ts$": "1" });
  assert.deepEqual(printed("X=1; cd /w/shop/e2e; cat ../a.ts", ["1"]), { "a.ts$": "1" });
  assert.deepEqual(printed("cat -n a.ts", ["     1\tone", "     2\t", "     3\t  three"]), { "a.ts$": "one||  three" });
  assert.deepEqual(printed("sed -n '1,200p' a.ts", ["1", "2"]), { "a.ts$": "1|2" });
  assert.deepEqual(printed("sed -n 5,\\$p a.ts", ["5", "6"]), {}, "an escape in the range: not read");
  assert.deepEqual(printed("sed -n '5,$p' a.ts", ["5", "6"]), { "a.ts:5-6$": "5|6" });
});

test("a range a few lines short is no end of the file: Claude Code cuts blank lines at the end of an output", () => {
  assert.deepEqual(printed("sed -n 1,4p a.ts", ["1", "2", "3"]), { "a.ts:1-3": "1|2|3" });
  assert.deepEqual(printed("head -n 4 a.ts", ["1", "2", "3", "4"]), { "a.ts:1-4": "1|2|3|4" });
  assert.deepEqual(printed("sed -n 1,3p a.ts", ["1", "2", "3"], { "/w/shop/a.ts": 3 }), { "a.ts$": "1|2|3" }, "wc -l said so");
});

test("several files are cut where the output says: echo's lines, wc -l's counts, cat -n's numbers", () => {
  assert.deepEqual(printed("cat a.ts; echo '=== b'; cat b.ts", ["a1", "a2", "=== b", "b1"]), { "a.ts$": "a1|a2", "b.ts$": "b1" });
  assert.deepEqual(printed("cat a.ts; echo ---; grep -n x c.ts; echo ---; cat b.ts", ["a1", "---", "4:x", "---", "b1"]), { "a.ts$": "a1", "b.ts$": "b1" });
  // the counts of this command, and of one before it
  const counts = {};
  const wc = ["       2 a.md", "       3 b.spec.ts", "       5 total"];
  assert.deepEqual(printed("wc -l a.* b.*; cat b.spec.ts", [...wc, "b1", "b2", "b3"], counts), { "b.spec.ts$": "b1|b2|b3" });
  assert.deepEqual(printed("cat a.md b.spec.ts", ["a1", "a2", "b1", "b2", "b3"], counts), { "a.md$": "a1|a2", "b.spec.ts$": "b1|b2|b3" });
  assert.deepEqual(printed("cat c.ts; sed -n 1,50p b.spec.ts", ["c1", "c2", "b1", "b2", "b3"], counts), { "c.ts$": "c1|c2", "b.spec.ts$": "b1|b2|b3" });
  // a file's own first lines are no counts
  assert.deepEqual(printed("wc -l a.ts; cat a.ts", ["  3 a.ts", "3 mugs", "2", "1"]), { "a.ts$": "3 mugs|2|1" });
  assert.deepEqual(printed("wc -l a.* b.*; cat c.ts", [...wc, "3 mugs", "2"]), { "c.ts$": "3 mugs|2" });
  const n = (...ls) => ls.map((l, i) => `     ${i + 1}\t${l}`);
  assert.deepEqual(printed("cat -n a.ts b.ts", [...n("a1", "a2"), ...n("b1")]), { "a.ts$": "a1|a2", "b.ts$": "b1" });
});

test("nothing is taken at a guess", () => {
  const none = (cmd, out, counts) => assert.deepEqual(printed(cmd, out, counts), {}, cmd);
  none("cat a.ts b.ts", ["a1", "b1"]); // where a ends is not said
  none("cat a.ts; git status", ["a1", "M b"]);
  none("cat a.ts b.ts", ["a1", "b1", "b2", "b3"], { "/w/shop/a.ts": 1, "/w/shop/b.ts": 1 }); // the counts do not add up
  none("cat a.ts; echo ---; cat b.ts", ["a1", "---", "a3", "---", "b1"]); // the mark is in a file too
  none("cat a.ts; echo ---; cat b.ts", ["a1", "b1"]);
  none("cat a.ts b.ts", ["cat: a.ts: No such file or directory", "b1"]);
  none("cat a.ts", ["cat: a.ts: No such file or directory"]);
  none("cat -n a.ts", ["     1\ta1", "     3\ta3"]);
  for (const cmd of [
    "cat a.ts | head -5",
    "cat a.ts > b.ts",
    "cat <a.ts",
    "cat *.ts",
    "cat $F",
    'cat "$F"',
    "cat <<'EOF'\na1\nEOF",
    "cat a.ts || true",
    "cat $(ls)",
    "(cat a.ts)",
    "for f in a.ts; do cat a.ts; done",
    "cat -v a.ts",
    "cat a.ts &",
    "ls",
  ])
    none(cmd, ["a1"]);
});

// ---- in a session
let tick = 0,
  id = 0;
const at = () => new Date(Date.parse("2026-12-14T10:00:00.000Z") + 1000 * tick++).toISOString();
const rec = (type, content) => ({ type, timestamp: at(), cwd: ROOT, message: { role: type, content } });
function call(name, input, text = "ok", error = false) {
  const t = "t" + id++;
  return [
    rec("assistant", [{ type: "tool_use", id: t, name, input }]),
    rec("user", [{ type: "tool_result", tool_use_id: t, content: text, ...(error ? { is_error: true } : {}) }]),
  ];
}
const bash = (command, text, error) => call("Bash", { command }, text, error);
const SPEC = "e2e/cart.spec.ts";
const edit = (old_string, new_string) => call("Edit", { file_path: `${ROOT}/${SPEC}`, old_string, new_string });
const importOf = (...steps) => Lens.importAny([rec("user", "Fix the cart tests"), ...steps.flat()].map((r) => JSON.stringify(r)).join("\n"), cfg);
const changes = (ev) => ev.filter((e) => ["write", "edit"].includes(e.kind));
const found = (ev, check) =>
  Lens.runChecks(ev, cfg)
    .filter((f) => f.check === check)
    .map((f) => `${f.severity}: ${f.message}`);
const T = (title, ...body) => [`test('${title}', async ({ page }) => {`, ...body.map((l) => "  " + l), "});"].join("\n");
const CART = `import { test, expect } from '@playwright/test';\n${T("total", "await page.locator('#buy').click();", "await expect(page.getByTestId('total')).toHaveText('3');")}\n`;

test("an edit of a file the agent printed is an edit of the whole file, and the linter reads it", () => {
  const ev = importOf(bash(`cat ${SPEC}`, CART.trimEnd()), edit("'3'", "'4'"));
  const [e] = changes(ev);
  assert.deepEqual([e.part, e.fragment_only, e.prev_content, e.new_content], [undefined, false, CART, CART.replace("'3'", "'4'")]);
  assert.deepEqual([e.assert_delta.old, e.assert_delta.new], [1, 1]);
  const lint = LensLint.run({ events: ev }, cfg, {});
  assert.ok(
    lint.findings.some((f) => f.check === "raw_locator"),
    lint.note,
  );
  // known by the lines of the edit alone: not read, and the note says why
  const bare = LensLint.run({ events: importOf(edit("  // a {", "  // b {\n  if (x) {")) }, cfg, {});
  assert.equal(bare.ran, false);
  assert.match(bare.note, /only the edited lines/);
});

test("a file read in parts is known once every line is; not after a command that may write, a failed one or a cut output", () => {
  const ls = Array.from({ length: 12 }, (_, i) => `// ${i + 1}`);
  const first = bash(`sed -n 1,6p ${SPEC}`, ls.slice(0, 6).join("\n"));
  const rest = bash(`sed -n 7,80p ${SPEC}`, ls.slice(6).join("\n"));
  const whole = (...steps) => changes(importOf(...steps, edit("// 12", "// the end")))[0].part === undefined;
  assert.equal(whole(first, rest), true);
  assert.equal(whole(first, bash("npx playwright test", "  1 passed"), rest), true, "a run of the tests writes none");
  assert.equal(whole(first), false);
  assert.equal(whole(first, bash(`sed -i '' 's/a/b/' ${SPEC}`, ""), rest), false);
  assert.equal(whole(bash(`cat ${SPEC}`, ls.join("\n"), true)), false);
  assert.equal(whole(bash(`cat ${SPEC}`, ls.join("\n") + "\n[... 300 lines truncated ...]")), false);
  // the count of an earlier command is of the file as it was then
  const count = bash(`wc -l a.ts ${SPEC}`, `  1 a.ts\n  12 ${SPEC}\n  13 total`);
  const both = bash(`cat a.ts ${SPEC}`, ["// a", ...ls].join("\n"));
  assert.equal(whole(count, both), true);
  assert.equal(whole(count, bash("python3 fix.py", ""), both), false);
  // a file of another kind is not kept, and a text the session knows already stays
  assert.equal(
    changes(importOf(bash("cat a.md", "# A"), call("Edit", { file_path: `${ROOT}/a.md`, old_string: "A", new_string: "B" })))[0].fragment_only,
    true,
  );
});

test("sleep_or_skip_added: not what the file had before the session; one more of the same is added", () => {
  const old = CART.replace("await page.locator", "await page.waitForTimeout(500);\n  await page.locator") + "test.fixme('name', async () => {});\n";
  const read = bash(`cat ${SPEC}`, old.trimEnd());
  const skips = (...steps) => found(importOf(read, ...steps), "sleep_or_skip_added");
  assert.deepEqual(skips(edit("'3'", "'4'")), []);
  assert.deepEqual(skips(edit("'3'", "'4'"), edit("test.fixme(", "test.skip(")), [`high: ${SPEC}: skip / retry added`]);
  assert.deepEqual(skips(edit("  await expect", "  await page.waitForTimeout(500);\n  await expect")), [`high: ${SPEC}: fixed delay (sleep) in a test`]);
  // a file it does not know as it was: as before
  assert.equal(found(importOf(edit("a", "  await page.waitForTimeout(500);")), "sleep_or_skip_added").length, 1);
});

test("assert_weakened: a check written and taken back between two runs is a draft; one a run saw is not", () => {
  const read = bash(`cat ${SPEC}`, CART.trimEnd());
  const run = bash("npx playwright test", "  1 passed (2.0s)");
  const CHECK = "  await expect(page.getByTestId('name')).toHaveText('Mug');\n";
  // a test of its own, as the file had none by this name (back to how the file was is no weakening since 0.1.144)
  const NEW = T("name", CHECK.trim(), "await expect(page).toHaveURL('/cart');") + "\n";
  const add = edit("test('total'", NEW + "test('total'"),
    drop = edit(CHECK, "");
  const gone = (...steps) => found(importOf(...steps), "assert_weakened").length;
  assert.equal(gone(read, add, drop, run), 0);
  assert.equal(gone(read, run, add, drop, run), 0);
  assert.equal(gone(read, add, run, drop, run), 1, "a run saw it");
  assert.equal(gone(read, add, drop), 1, "nothing ran after it");
  assert.equal(gone(read, edit("  await expect(page.getByTestId('total')).toHaveText('3');\n", ""), run), 1, "a check the file had");
  // a file known in pieces at the last run: what was not in it is not known
  assert.equal(gone(edit("// a", "// b"), run, edit(CHECK + "  // c", "  // c"), run), 1);
});
