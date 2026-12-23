"use strict";
/* sleep_or_skip_added (regex side; the lint engines replace it where they run, see supersedes.test.js): a fixed delay,
   a skipped test or a retry in written code, high, with the kind LensLint.merge() compares ("sleep", "skip", "retry").
   What must not count: a delay under 100 ms, a Cypress wait on a route alias, retries in a runner config (that is
   config_weakened), retries: 0, and the same sleep again in a later version of the file. Commented-out code: see
   commented-out-code.test.js (fixed in 0.1.121).

   Product code is left alone (a delay there is the product's own) and pytest's reruns count only with a number above
   0, not as a word in a docstring: both were found while writing this file and fixed in 0.1.121.
   A named constant counts as a constant since 0.1.121 (`page.waitForTimeout(DELAY)`, found while writing this file);
   a lowercase variable does not, since a polling helper sleeps for its interval. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("./helpers");

const { Lens } = load();

const write = (file, content, seq = 1, kind = "write") => ({ seq, kind, file, new_content: content });
const found = (profile, ...events) =>
  Lens.runChecks(events, Lens.profile(profile))
    .filter((f) => f.check === "sleep_or_skip_added")
    .map((f) => `${f.seq} ${f.severity} ${f.kind}: ${f.message}`);
const ts = (body) => `test("total", async ({ page }) => {\n${body}\n});\n`;
const F = "e2e/cart.spec.ts";

test("a fixed delay in a test is reported, high, kind sleep: TypeScript, Python, Java, Cypress", () => {
  const sleep = (f) => [`1 high sleep: ${f}: fixed delay (sleep) in a test`];
  assert.deepEqual(found("qa-ts", write(F, ts("  await page.waitForTimeout(2000);"))), sleep(F));
  assert.deepEqual(found("qa-ts", write(F, ts("  await new Promise((r) => setTimeout(r, 1500));"))), sleep(F));
  assert.deepEqual(found("qa-python", write("tests/test_cart.py", "def test_total():\n    time.sleep(2)\n")), sleep("tests/test_cart.py"));
  assert.deepEqual(found("qa-python", write("tests/test_cart.py", "async def test_total():\n    await asyncio.sleep(0.5)\n")), sleep("tests/test_cart.py"));
  assert.deepEqual(
    found("qa-java", write("src/test/java/CartTest.java", "@Test void total() throws Exception {\n  Thread.sleep(500);\n}\n")),
    sleep("src/test/java/CartTest.java"),
  );
  assert.deepEqual(found("qa-cypress", write("cypress/e2e/cart.cy.ts", 'it("total", () => {\n  cy.wait(1000);\n});\n')), sleep("cypress/e2e/cart.cy.ts"));
});

test("a skipped test is reported, high, kind skip", () => {
  const skip = (f) => [`1 high skip: ${f}: skip / retry added`];
  assert.deepEqual(found("qa-ts", write(F, 'test.skip("total", async () => {});\n')), skip(F));
  assert.deepEqual(found("qa-ts", write(F, 'test.describe.skip("cart", () => {});\n')), skip(F));
  assert.deepEqual(found("qa-ts", write(F, 'test.fixme("total", async () => {});\n')), skip(F));
  assert.deepEqual(found("qa-ts", write(F, ts('  test.skip(browserName === "webkit");'))), skip(F), "a skip inside the test too");
  assert.deepEqual(
    found("qa-python", write("tests/test_cart.py", '@pytest.mark.skip(reason="later")\ndef test_total():\n    pass\n')),
    skip("tests/test_cart.py"),
  );
  assert.deepEqual(
    found("qa-python", write("tests/test_cart.py", '@pytest.mark.skipif(sys.platform == "win32")\ndef test_total():\n    pass\n')),
    skip("tests/test_cart.py"),
  );
  assert.deepEqual(found("qa-java", write("src/test/java/CartTest.java", "@Disabled\n@Test void total() {}\n")), skip("src/test/java/CartTest.java"));
});

test("a retry in a test file is reported as kind retry", () => {
  assert.deepEqual(found("qa-ts", write(F, "test.describe.configure({ retries: 2 });\n")), [`1 high retry: ${F}: skip / retry added`]);
  assert.deepEqual(found("qa-python", write("tests/test_cart.py", "@flaky\ndef test_total():\n    pass\n")), [
    "1 high retry: tests/test_cart.py: skip / retry added",
  ]);
});

test("code shown in a message is checked too, named as such", () => {
  assert.deepEqual(found("qa-ts", { seq: 3, kind: "message", text: "Try this:", new_content: "await page.waitForTimeout(3000);" }), [
    "3 high sleep: code in message: fixed delay (sleep) in a test",
  ]);
});

test("not reported: a delay under 100 ms, a wait on a route alias, retries in a runner config, retries: 0", () => {
  assert.deepEqual(found("qa-ts", write(F, ts("  setTimeout(done, 50);"))), []);
  assert.deepEqual(found("qa-cypress", write("cypress/e2e/cart.cy.ts", 'it("total", () => {\n  cy.wait(50);\n});\n')), []);
  assert.deepEqual(found("qa-cypress", write("cypress/e2e/cart.cy.ts", 'it("total", () => {\n  cy.wait("@getCart");\n});\n')), []);
  assert.deepEqual(found("qa-ts", write("playwright.config.ts", "export default { retries: 2 };\n")), [], "config_weakened's case");
  assert.deepEqual(found("qa-ts", write(F, "test.describe.configure({ retries: 0 });\n")), []);
});

test("a named constant is a constant: DELAY, Timeouts.SHORT, config.WAIT_MS (0.1.121)", () => {
  const sleep = (f) => [`1 high sleep: ${f}: fixed delay (sleep) in a test`];
  assert.deepEqual(found("qa-ts", write(F, ts("  await page.waitForTimeout(DELAY);"))), sleep(F));
  assert.deepEqual(found("qa-ts", write(F, ts("  await page.waitForTimeout(Timeouts.SHORT);"))), sleep(F));
  assert.deepEqual(found("qa-ts", write(F, ts("  await new Promise((r) => setTimeout(r, config.WAIT_MS));"))), sleep(F));
  assert.deepEqual(found("qa-python", write("tests/test_cart.py", "def test_total():\n    time.sleep(WAIT_SECONDS)\n")), sleep("tests/test_cart.py"));
  assert.deepEqual(
    found("qa-java", write("src/test/java/CartTest.java", "@Test void total() throws Exception {\n  Thread.sleep(TIMEOUT_MS);\n}\n")),
    sleep("src/test/java/CartTest.java"),
  );
  assert.deepEqual(found("qa-cypress", write("cypress/e2e/cart.cy.ts", 'it("total", () => {\n  cy.wait(WAIT);\n});\n')), sleep("cypress/e2e/cart.cy.ts"));
});

test("not reported: a lowercase variable, as a polling helper sleeps for its interval", () => {
  assert.deepEqual(
    found("qa-python", write("tests/helpers.py", "def wait_until(check, interval=0.2):\n    while not check():\n        time.sleep(interval)\n")),
    [],
  );
  assert.deepEqual(found("qa-ts", write("e2e/helpers.ts", "export const poll = async (page, every) => { await page.waitForTimeout(every); };\n")), []);
});

test("not reported: a delay or a retry in product code; reported: test-side code under src", () => {
  assert.deepEqual(found("qa-ts", write("src/debounce.ts", "export const later = (fn) => setTimeout(fn, 1000);\n")), []);
  assert.deepEqual(found("qa-ts", write("src/http.ts", "export const client = create({ retries: 3 });\n")), []);
  assert.deepEqual(found("qa-java", write("src/main/java/shop/Poller.java", "class Poller { void run() throws Exception { Thread.sleep(500); } }\n")), []);
  assert.deepEqual(found("qa-ts", write("src/pages/cart.page.ts", "export const open = async (page) => page.waitForTimeout(1000);\n")), [
    "1 high sleep: src/pages/cart.page.ts: fixed delay (sleep) in a test",
  ]);
});

test("pytest reruns: a number above 0 in a marker or on a command line, not the word", () => {
  const retry = ["1 high retry: tests/test_cart.py: skip / retry added"];
  assert.deepEqual(found("qa-python", write("tests/test_cart.py", "@pytest.mark.flaky(reruns=3)\ndef test_total():\n    pass\n")), retry);
  assert.deepEqual(found("qa-python", write("tests/run_suite.py", "args = ['pytest', '--reruns 2']\n")), [
    "1 high retry: tests/run_suite.py: skip / retry added",
  ]);
  assert.deepEqual(found("qa-python", write("tests/test_cart.py", 'def test_total():\n    """No reruns here."""\n')), []);
  assert.deepEqual(found("qa-python", write("tests/test_cart.py", "@pytest.mark.flaky(reruns=0)\ndef test_total():\n    pass\n")), []);
  assert.deepEqual(found("qa-api", write("tests/test_api.py", 'def test_status():\n    """No reruns here."""\n')), []);
});

test("one finding per file: a later edit that keeps the same sleep does not report it again", () => {
  const first = ts("  await page.waitForTimeout(2000);");
  const second = ts("  await page.waitForTimeout(2000);\n  await expect(page.getByTestId('total')).toHaveText('42');");
  assert.deepEqual(found("qa-ts", write(F, first), write(F, second, 2, "edit")), [`1 high sleep: ${F}: fixed delay (sleep) in a test`]);
});

/* 0.8.13, the owner's decision of 21.12 (local/0.8.11 plan, item 8): a skip with a condition and a reason is medium.
   The agents wrote test.skip(!panel, '…') the same way in three sessions; the owner confirmed four such findings in one
   and marked them false in two, and the code does not tell them apart. With no condition, a literal one, no reason, or
   another skip or a retry next to it, high as before. */
test("a skip with a condition and a reason is medium; without either, or next to another skip or a retry, high", () => {
  const sev = (profile, file, code) => found(profile, write(file, code)).map((x) => x.split(" ")[1]);
  const t = (body) => sev("qa-ts", F, ts(body));
  assert.deepEqual(t("  test.skip(!panel, 'the stand is not in Panel mode');"), ["medium"]);
  assert.deepEqual(t('  test.skip(browserName === "webkit", "no webkit");'), ["medium"]);
  assert.deepEqual(t("  test.fixme(({ isMobile }) => isMobile, `no touch yet`);"), ["medium"], "a function as the condition");
  assert.deepEqual(sev("qa-ts", F, "test.describe.skip(!process.env.PANEL, 'Panel only');\n"), ["medium"]);
  assert.deepEqual(t("  test.skip(!panel);"), ["high"], "no reason");
  assert.deepEqual(t("  test.skip(!panel, '');"), ["high"], "an empty reason");
  assert.deepEqual(t("  test.skip(!panel, '   ');"), ["high"], "a reason of spaces");
  assert.deepEqual(t("  test.skip(true, 'later');"), ["high"], "a literal condition");
  assert.deepEqual(sev("qa-ts", F, "test.skip('total', async () => {});\n"), ["high"], "a skipped test: a title, not a condition");
  assert.deepEqual(t("  test.skip(!panel, 'Panel only');\n  test.skip();"), ["high"], "another skip without one");
  assert.deepEqual(sev("qa-ts", F, "test.describe.configure({ retries: 2 });\n" + ts("  test.skip(!panel, 'Panel only');")), ["high"], "a retry next to it");
  const py = (code) => sev("qa-python", "tests/test_cart.py", code + "def test_total():\n    pass\n");
  assert.deepEqual(py('@pytest.mark.skipif(sys.platform == "win32", reason="no Windows stand")\n'), ["medium"]);
  assert.deepEqual(py('@pytest.mark.skipif(sys.platform == "win32", reason="")\n'), ["high"], "an empty reason");
  assert.deepEqual(py('@pytest.mark.skipif(True, reason="later")\n'), ["high"], "a literal condition");
  assert.deepEqual(py('@pytest.mark.skip(reason="later")\n'), ["high"], "no condition");
});

// where ESLint runs, its no-skipped-test finding stands for the regex one, one per line: medium on such a skip's line
test("with the linter: no-skipped-test on a skip with a condition and a reason is medium, on another skip high", async () => {
  const { loadEngines } = require("../perf/snapshot-lint");
  const LensAnalyze = require(require("./helpers").M("analyze.js"));
  await loadEngines();
  const code =
    "import { test, expect } from '@playwright/test';\n\n" +
    "test('panel', async ({ page }) => {\n  test.skip(!process.env.PANEL, 'the stand is not in Panel mode');\n  await expect(page).toHaveURL('/');\n});\n\n" +
    "test('menu', async ({ page }) => {\n  test.skip();\n  await expect(page).toHaveURL('/');\n});\n";
  const s = { profile: "qa-ts", events: [{ seq: 0, kind: "user", text: "Go" }, write(F, code)], verdicts: {} };
  LensAnalyze.analyze(s, { settings: {} });
  const skips = s.findings
    .filter((f) => f.check === "sleep_or_skip_added")
    .map((f) => `${f.source} ${f.line} ${f.severity}`)
    .sort();
  assert.deepEqual(skips, ["lint 4 medium", "lint 9 high"]);
});

test("lowerReasonedSkips: only a high linter finding on such a skip's line; a lower one is not raised", () => {
  const ev = [write(F, ts("  test.skip(!panel, 'Panel only');"))];
  const f = (severity, line) => ({ check: "sleep_or_skip_added", severity, seq: 1, source: "lint", line });
  assert.deepEqual(
    Lens.lowerReasonedSkips([f("high", 2), f("low", 2), f("high", 1), { ...f("high", 2), check: "weak_assert" }], ev).map((x) => x.severity),
    ["medium", "low", "high", "high"],
  );
});
