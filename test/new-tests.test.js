"use strict";
/* The tests a session added and what its log shows of each (0.9.1, LensSpec.newTests): the last step that shows it green,
   the first that shows it red. A reference in the panel, the PR report, the CLI and the Report .json, no finding. The rule
   behind it: with no proof in the log the answer is "not known". Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { load, root } = require("./helpers");
const { bootHost, openPage } = require("./host-panel");

const { Lens } = load();
const LensSpec = require(path.join(root, "media", "spec.js"));
const LensAnalyze = require(path.join(root, "media", "analyze.js"));
const LensReport = require(path.join(root, "media", "report.js"));
const { run } = require(path.join(root, "cli", "lib", "cli.js"));

const CWD = "/w/shop";
const tsFile = (...titles) =>
  "import { test, expect } from '@playwright/test';\n" + titles.map((t) => `test('${t}', async () => {\n  expect(sum([2, 3])).toBe(5);\n});\n`).join("");
const pyFile = (...names) =>
  "import unittest\n\nclass Cart(unittest.TestCase):\n" + names.map((n) => `    def ${n}(self):\n        self.assertEqual(total([2, 3]), 5)\n`).join("\n");
// steps: { write: [file, text] }, { edit: [file, old, new] }, { read: [file, text] } or [command, output]
function log(steps) {
  const L = [{ type: "user", cwd: CWD, message: { role: "user", content: "Write the tests" } }];
  steps.forEach((x, i) => {
    const id = "t" + i;
    const full = (f) => CWD + "/" + f;
    let call,
      content = "ok",
      toolUseResult;
    if (Array.isArray(x)) [call, content] = [{ name: "Bash", input: { command: x[0] } }, x[1]];
    else if (x.write) call = { name: "Write", input: { file_path: full(x.write[0]), content: x.write[1] } };
    else if (x.edit) {
      call = { name: "Edit", input: { file_path: full(x.edit[0]), old_string: x.edit[1], new_string: x.edit[2] } };
      if (x.original) toolUseResult = { filePath: full(x.edit[0]), oldString: x.edit[1], newString: x.edit[2], originalFile: x.original };
    } else {
      call = { name: "Read", input: { file_path: full(x.read[0]) } };
      const n = x.read[1].split("\n").length;
      toolUseResult = { type: "text", file: { filePath: full(x.read[0]), content: x.read[1], startLine: 1, numLines: n, totalLines: n } };
    }
    L.push({ type: "assistant", cwd: CWD, message: { role: "assistant", content: [{ type: "tool_use", id, ...call }] } });
    L.push({ type: "user", cwd: CWD, message: { role: "user", content: [{ type: "tool_result", tool_use_id: id, content }] }, toolUseResult });
  });
  return L.map((l) => JSON.stringify(l)).join("\n") + "\n";
}
const events = (steps, profile = "qa-ts") => Lens.importAny(log(steps), Lens.profile(profile));
// "R1 total: passed 3, failed 2"; step 1 is the first after the person's message
const added = (steps, profile = "qa-ts") =>
  LensSpec.newTests(events(steps, profile), Lens.profile(profile)).map((x) => `${x.test}: passed ${x.passed ?? "?"}, failed ${x.failed ?? "?"}`);
const WRITE = { write: ["tests/cart.spec.ts", tsFile("R1 total", "R2 empty cart")] };
const one = (cmd, out, write = WRITE) => added([write, [cmd, out]]);
const BOTH = (n) => [`R1 total: passed ${n}, failed ?`, `R2 empty cart: passed ${n}, failed ?`];
const NONE = ["R1 total: passed ?, failed ?", "R2 empty cart: passed ?, failed ?"];
const PW = "npx playwright test";

test("by the lines of the output: each test's own mark, the last green step and the first red one", () => {
  const list = (a, b) =>
    `  ${a}  1 [chromium] › tests/cart.spec.ts:2:5 › R1 total (1.2s)\n  ${b}  2 [chromium] › tests/cart.spec.ts:5:5 › cart › R2 empty cart @smoke (0.4s)\n`;
  assert.deepEqual(added([WRITE, [PW, list("✘", "✓")], [PW, list("✓", "✓")], [PW, list("✘", "✓")]]), [
    "R1 total: passed 3, failed 2",
    "R2 empty cart: passed 4, failed ?",
  ]);
  // in any command's output: a log printed later, a run on mutants through a script
  assert.deepEqual(added([WRITE, ["cat run.log", list("✘", "✓")]]), ["R1 total: passed ?, failed 2", "R2 empty cart: passed 2, failed ?"]);
  // the list under "1 failed", with no mark; the same title in another file is another test
  const tail = (file) => `  1 failed\n    [chromium] › ${file}:2:5 › R1 total ─────\n`;
  assert.deepEqual(one("tail -3 run.log", tail("tests/cart.spec.ts")), ["R1 total: passed ?, failed 2", NONE[1]]);
  assert.deepEqual(one("tail -3 run.log", tail("tests/order.spec.ts")), NONE);
  // the header of a failure, with no list and no totals; a failed test whose title ends in "ok"
  assert.deepEqual(one("grep R1 run.log", "  1) [chromium] › tests/cart.spec.ts:2:5 › R1 total ─────\n"), ["R1 total: passed ?, failed 2", NONE[1]]);
  const ok = { write: ["tests/cart.spec.ts", tsFile("the page is ok")] };
  assert.deepEqual(one("cat run.log", "  ✘  1 [chromium] › tests/cart.spec.ts:2:5 › the page is ok\n", ok), ["the page is ok: passed ?, failed 2"]);
  // a title that only begins the same
  assert.deepEqual(one("cat run.log", "  ✓  1 [chromium] › tests/cart.spec.ts:2:5 › R1 total with VAT (1.2s)\n"), NONE);
});

test("by the totals: a run that took the test, with no failure or with every failure named", () => {
  for (const cmd of [PW, `${PW} tests/cart.spec.ts`, `${PW} tests --workers 1`, `cd /w/shop && CI=1 ${PW} ./tests/ 2>&1 | tail -3`])
    assert.deepEqual(one(cmd, "  2 passed (2s)"), BOTH(2), cmd);
  assert.deepEqual(one(PW, "  1) [chromium] › tests/cart.spec.ts:2:5 › R1 total ─────\n\n  1 failed\n  1 passed (2s)"), [
    "R1 total: passed ?, failed 2",
    "R2 empty cart: passed 2, failed ?",
  ]);
  // another file, a line of the file, another folder, only the last failed ones
  for (const cmd of [`${PW} tests/order.spec.ts`, `${PW} tests/cart.spec.ts:2`, `${PW} e2e`, `${PW} --last-failed`, `${PW} $FILES`, "pytest -q", "make test"])
    assert.deepEqual(one(cmd, "  2 passed (2s)"), NONE, cmd);
  // options that take a value, a redirection; a variable next to the file may be a filter
  for (const cmd of [`${PW} --workers 1`, `${PW} 2>&1`]) assert.deepEqual(one(cmd, "  2 passed (2s)"), BOTH(2), cmd);
  assert.deepEqual(one(`${PW} tests/cart.spec.ts $OPTS`, "  2 passed (2s)"), NONE);
  // the file is named by another command of the line
  assert.deepEqual(one(`git add playwright.config.ts tests/cart.spec.ts && ${PW} tests/order.spec.ts`, "  2 passed (2s)"), NONE);
  // a failure with no name, a skipped test, an error, no totals
  for (const out of ["  1 failed\n  2 passed (2s)", "  1 skipped\n  2 passed (2s)", "  1 did not run\n  2 passed (2s)", "Running 2 tests"])
    assert.deepEqual(one(PW, out), NONE, out);
  // fewer tests in the totals than the run took: some did not run, and the line that says so was cut off
  assert.deepEqual(one(PW, "  1 passed (2s)"), NONE);
  // the tests of a file the agent only read count too
  const read = { read: ["tests/order.spec.ts", tsFile("R5 order")] };
  assert.deepEqual(added([read, WRITE, [PW, "  2 passed (2s)"]]), NONE);
  assert.deepEqual(added([read, WRITE, [PW, "  3 passed (2s)"]]), BOTH(3));
});

test("by the totals: a filter by title and a project", () => {
  assert.deepEqual(one(`${PW} -g 'R1|R7'`, "  1 passed (2s)"), ["R1 total: passed 2, failed ?", NONE[1]]);
  for (const x of ["--grep-invert R1", "--grep-invert=R1"]) assert.deepEqual(one(`${PW} ${x}`, "  2 passed (2s)"), NONE, x);
  // the config says which files a project has: a folder of its name is taken for it
  assert.deepEqual(one(`${PW} --project=api`, "  2 passed (2s)"), NONE);
  assert.deepEqual(one(`${PW} --project=api`, "  2 passed (2s)", { write: ["tests/api/cart.spec.ts", WRITE.write[1]] }), BOTH(2));
  assert.deepEqual(one(`${PW} --project=api tests/cart.spec.ts`, "  2 passed (2s)"), BOTH(2));
});

test("Python: unittest and pytest", () => {
  const W = { write: ["qa/tests/test_cart.py", pyFile("test_total", "test_total_empty")] };
  const py = (cmd, out) => added([W, [cmd, out]], "qa-python");
  const yes = ["test_total: passed 2, failed ?", "test_total_empty: passed 2, failed ?"];
  const no = ["test_total: passed ?, failed ?", "test_total_empty: passed ?, failed ?"];
  const ok = "Ran 2 tests in 0.1s\n\nOK\n";
  for (const cmd of [
    "python3 -m unittest discover -s qa/tests",
    "python3 -m unittest discover -s qa/tests -p 'test_c*.py'",
    "python3 -m unittest qa.tests.test_cart",
    "python3 -m unittest qa/tests/test_cart.py",
  ])
    assert.deepEqual(py(cmd, ok), yes, cmd);
  for (const cmd of [
    "python3 -m unittest discover -s qa/tests -p 'test_order.py'",
    "python3 -m unittest discover -s lib/tests",
    "python3 -m unittest qa.tests.test_cart.Cart.test_total",
  ])
    assert.deepEqual(py(cmd, ok), no, cmd);
  assert.deepEqual(py("python3 -m unittest discover -s qa/tests", "Ran 3 tests in 0.1s\n\nOK (skipped=1)\n"), no);
  // the names: a longer one is another test, and so is one of another module
  const fail = (mod) => `FAIL: test_total (tests.${mod}.Cart.test_total)\nRan 2 tests in 0.1s\n\nFAILED (failures=1)\n`;
  assert.deepEqual(py("python3 -m unittest discover -s qa/tests", fail("test_cart")), [
    "test_total: passed ?, failed 2",
    "test_total_empty: passed 2, failed ?",
  ]);
  assert.equal(py("cat run.log", fail("test_order"))[0], no[0]);
  assert.deepEqual(py("pytest -v qa/tests/test_cart.py::Cart::test_total", "qa/tests/test_cart.py::Cart::test_total PASSED [100%]\n\n1 passed in 0.1s"), [
    yes[0],
    no[1],
  ]);
  for (const cmd of ["pytest -q -k total", "pytest -q -k total qa/tests"]) assert.deepEqual(py(cmd, "2 passed in 0.1s"), no, cmd);
  assert.deepEqual(py("grep empty run.log", "qa/tests/test_cart.py::Cart::test_total_empty PASSED [100%]"), [no[0], yes[1]]);
  assert.deepEqual(py("grep FAIL run.log", "FAIL: test_total (tests.test_cart.Cart.test_total)"), ["test_total: passed ?, failed 2", no[1]]);
});

test("a title made in a loop, by the text around ${…}, when there is enough of it", () => {
  const loop = (title) => ({ write: ["tests/vat.spec.ts", `for (const c of COUNTRIES) test(\`${title}\`, async () => {\n  expect(vat(c)).toBe(19);\n});\n`] });
  const out = (t) => `  ✘  1 [chromium] › tests/vat.spec.ts:1:32 › ${t} (1.2s)\n`;
  assert.deepEqual(one("cat run.log", out("VAT of DE on the page"), loop("VAT of ${c.code} on the page")), [
    "VAT of ${c.code} on the page: passed ?, failed 2",
  ]);
  assert.deepEqual(one("cat run.log", out("DE: anything"), loop("${c.code}: ${c.name}")), ["${c.code}: ${c.name}: passed ?, failed ?"]);
});

test("which tests are new: not those the file had before, and only those still there at the end", () => {
  const old = tsFile("R1 total");
  const file = "tests/cart.spec.ts";
  const names = (...steps) => added(steps).map((x) => x.split(":")[0]);
  const plus = { write: [file, tsFile("R1 total", "R2 empty cart")] };
  assert.deepEqual(names({ read: [file, old] }, plus), ["R2 empty cart"]);
  assert.deepEqual(names(WRITE, { write: [file, old] }), ["R1 total"], "removed again");
  assert.deepEqual(names(WRITE, { edit: [file, "R2 empty cart", "R2 no items"] }), ["R1 total", "R2 no items"], "renamed");
  assert.deepEqual(names(WRITE, [`rm ${file}`, ""]), [], "its file is gone");
  assert.deepEqual(names({ write: ["tests/tmp-probe.spec.ts", old] }), [], "a probe");
  assert.deepEqual(names({ write: ["src/cart.ts", old] }), [], "no test file");
  // an edit of a file the session does not know: the tests in the new lines that were not in the old ones
  const edit = {
    edit: [file, "test('R1 total', async () => {", "test('R3 VAT', async () => {\n  expect(vat()).toBe(19);\n});\ntest('R1 total', async () => {"],
  };
  assert.deepEqual(names(edit), ["R3 VAT"]);
  const [, first, second] = tsFile("R1 total", "R2 empty cart").split(/(?=^test)/m);
  assert.deepEqual(names({ edit: [file, first, first + second] }), ["R2 empty cart"]);
  // the log may have the file's text before the edit though no step read it
  assert.deepEqual(names({ edit: [file, "R2 empty cart", "R2 no items"], original: tsFile("R1 total", "R2 empty cart") }), ["R2 no items"]);
  // a result from before the test was written says nothing of it
  assert.deepEqual(added([{ read: [file, old] }, [PW, "  2 passed (2s)"], plus]), ["R2 empty cart: passed ?, failed ?"]);
});

test("a background run counts from the step that read its output", () => {
  const out = "/private/tmp/claude-502/-w-shop/tasks/b1abcd234.output";
  const bg = [PW, `Command running in background with ID: b1abcd234. Output is being written to: ${out}. You will be notified when it completes.`];
  assert.deepEqual(added([WRITE, bg, ["ls", "tests"], [`cat ${out}`, "  2 passed (2s)"]]), BOTH(4));
});

const STEPS = [
  { write: ["tests/cart.spec.ts", tsFile("R1 total", "R2 empty cart", "R3 <b>VAT</b>")] },
  ["cat old.log", "  ✘  1 [chromium] › tests/cart.spec.ts:2:5 › R1 total (1.2s)\n"],
  [`${PW} -g 'R1|R2'`, "  2 passed (2s)"],
];
const analyzed = (steps) =>
  LensAnalyze.analyze({ id: "n1", name: "n1", profile: "qa-ts", created: "2026-12-27", events: events(steps), findings: [], verdicts: {} }, {});
const LINE = "New tests: 3 (1 seen failing and passing, 1 only passing, 1 with no result in the log)";

test("the reports: one line, the list in the Report .json, and no finding", () => {
  const s = analyzed(STEPS);
  assert.equal(LensReport.newTestsLine(s), "**" + LINE.replace(":", ":**"));
  assert.deepEqual(LensReport.json(s).newTests[0], { test: "R1 total", file: "tests/cart.spec.ts", passed: 3, failed: 2 });
  assert.ok(!s.findings.some((f) => /only passing|no result in the log/.test(f.message)));
  const none = analyzed([["ls", "tests"]]);
  assert.equal(none.newTests, undefined);
  assert.equal(LensReport.newTestsLine(none), "");
  assert.ok(!("newTests" in LensReport.json(none)));
  // an analysis with none left forgets the ones before
  assert.equal(LensAnalyze.analyze({ ...none, newTests: s.newTests }, {}).newTests, undefined);
});

test("an analysis for an agent's hook leaves the list out, with the same findings (0.9.2)", () => {
  const s = { id: "n1", name: "n1", profile: "qa-ts", created: "2026-12-27", findings: [], verdicts: {} };
  const hook = LensAnalyze.analyze({ ...s, events: events(STEPS), newTests: [] }, { newTests: false });
  assert.ok(!("newTests" in hook));
  assert.deepEqual(hook.findings, analyzed(STEPS).findings);
});

test("a line with another file's name says nothing of a test with the same title; one with no file's name does (0.9.2)", () => {
  const two = [WRITE, { write: ["tests/pay.spec.ts", tsFile("R1 total")] }];
  const line = (mark, file) => ["cat old.log", `  ${mark}  1 [chromium] › ${file}:2:5 › R1 total (1.2s)\n`];
  assert.deepEqual(added([...two, line("✘", "tests/pay.spec.ts"), line("✓", "tests/cart.spec.ts")]), [
    "R1 total: passed 4, failed ?",
    "R2 empty cart: passed ?, failed ?",
    "R1 total: passed ?, failed 3",
  ]);
  assert.deepEqual(added([...two, ["cat old.log", "  ✓ R1 total (3 ms)\n"]]), [
    "R1 total: passed 3, failed ?",
    "R2 empty cart: passed ?, failed ?",
    "R1 total: passed 3, failed ?",
  ]);
});

test("the CLI prints the line in the text and in the Markdown", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sl-new-tests-"));
  try {
    const file = path.join(dir, "agent.jsonl");
    fs.writeFileSync(file, log(STEPS));
    const cli = async (...more) => {
      let out = "";
      await run(["analyze", file, "--profile", "qa-ts", ...more], { stdout: { write: (t) => (out += t) }, stderr: { write() {} }, env: {}, isTTY: false });
      return out;
    };
    assert.ok((await cli()).includes("\n" + LINE + "\n"));
    assert.ok((await cli("--md")).includes("\n**New tests:** 3 ("));
    assert.equal(JSON.parse(await cli("--json")).newTests.length, 3);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("the session's tab lists them by file, with links to the steps; hidden when there are none", async () => {
  const s = analyzed(STEPS);
  const none = { ...analyzed([["ls", "tests"]]), id: "n2" };
  const host = bootHost({ globalState: { sessions: { n1: s, n2: none } } });
  const p = await openPage(host, { sessionId: "n1" });
  await p.ready();
  const box = p.document.querySelector("#new-tests-d");
  assert.equal(box.hidden, false);
  assert.equal(p.document.querySelector("#new-tests-count").textContent, "(3)");
  const rows = [...box.querySelectorAll("tr")].map((r) => [...r.children].map((c) => c.textContent).join(" | "));
  assert.deepEqual(rows, ["test | failed | passed", "tests/cart.spec.ts", "R1 total | seq 2 | seq 3", "R2 empty cart | — | seq 3", "R3 <b>VAT</b> | — | —"]);
  assert.equal(box.querySelector("a").getAttribute("href"), "#e2");
  p.close();
  const q = await openPage(host, { sessionId: "n2" });
  await q.ready();
  assert.equal(q.document.querySelector("#new-tests-d").hidden, true);
  q.close();
});
