"use strict";
/* A requirement covered by a test in a language the session's profile does not read (0.8.7). In the owner's session with
   qa-ts the data checks of a brief were Python tests, and the same three or four requirements were "with no test", high,
   after each of seven rounds. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load, M } = require("./helpers");

const { Lens } = load();
const LensSpec = require(M("spec.js"));
const LensAnalyze = require(M("analyze.js"));

const ROOT = "/w/shop";
let tick = 0,
  id = 0;
const at = () => new Date(Date.parse("2026-12-15T10:00:00.000Z") + 1000 * tick++).toISOString();
const rec = (type, content) => ({ type, timestamp: at(), cwd: ROOT, message: { role: type, content } });
function call(name, input) {
  const t = "t" + id++;
  return [rec("assistant", [{ type: "tool_use", id: t, name, input }]), rec("user", [{ type: "tool_result", tool_use_id: t, content: "ok" }])];
}
const write = (file, content) => call("Write", { file_path: file.startsWith("/") ? file : `${ROOT}/${file}`, content });
const importOf = (profile, ...steps) =>
  Lens.importAny([rec("user", "Write the tests of the brief"), ...steps.flat()].map((r) => JSON.stringify(r)).join("\n"), Lens.profile(profile));
const SPEC = "SHOP-01. The cart shows the total.\nSHOP-02. The price list has no empty price.\nSHOP-03. The export has every order.\n";
const TS =
  "import { test, expect } from '@playwright/test';\ntest('SHOP-01 total', async ({ page }) => {\n  await expect(page.getByTestId('total')).toHaveText('3');\n});\n";
const PY = "import unittest\n\n\nclass Prices(unittest.TestCase):\n    def test_shop_02_no_empty_price(self):\n        self.assertEqual([], empty(load()))\n";
const review = (profile, events) =>
  LensAnalyze.analyze({ profile, events, spec: SPEC, findings: [], verdicts: {}, importGen: Lens.IMPORT_GEN }, { settings: { lint: false } });
const uncovered = (profile, ...steps) => review(profile, importOf(profile, ...steps)).coverage.uncovered;

test("a Python test covers a requirement in a qa-ts session, a Playwright test in a qa-python one", () => {
  assert.deepEqual(uncovered("qa-ts", write("e2e/cart.spec.ts", TS)), ["SHOP-02", "SHOP-03"]);
  const s = review("qa-ts", importOf("qa-ts", write("e2e/cart.spec.ts", TS), write("qa/test_prices.py", PY)));
  assert.deepEqual(s.coverage.uncovered, ["SHOP-03"]);
  assert.deepEqual(s.coverage.covered["SHOP-02"], ["test_shop_02_no_empty_price"]);
  assert.equal(s.findings.filter((f) => f.check === "spec_uncovered").length, 1);
  assert.deepEqual(uncovered("qa-python", write("qa/test_prices.py", PY), write("e2e/cart.spec.ts", TS)), ["SHOP-03"]);
  const JAVA = "class ExportTest {\n  // SHOP-03\n  @Test\n  void everyOrder() {\n    assertEquals(3, export().size());\n  }\n}\n";
  assert.deepEqual(uncovered("qa-ts", write("e2e/cart.spec.ts", TS), write("src/test/ExportTest.java", JAVA)), ["SHOP-02"]);
});

test("it covers and no more: no check reads it, and it is no test without a requirement or of an out-of-scope item", () => {
  const loose = PY.replace("test_shop_02_no_empty_price", "test_anything").replace("self.assertEqual([], empty(load()))", "time.sleep(5)\n        assert True");
  const bare = review("qa-ts", importOf("qa-ts", write("e2e/cart.spec.ts", TS)));
  const s = review("qa-ts", importOf("qa-ts", write("e2e/cart.spec.ts", TS), write("qa/test_prices.py", loose)));
  const checks = (x) => x.findings.map((f) => f.check).sort();
  assert.deepEqual(checks(s), checks(bare));
  const e = s.events.find((x) => x.file === "qa/test_prices.py");
  assert.deepEqual([e.new_content, e.other_tests], [undefined, loose]);
  assert.deepEqual(
    s.coverage.tests.map((t) => t.name),
    ["SHOP-01 total"],
  );
  // with no test file the profile reads there is no coverage to speak of, as before
  assert.equal(review("qa-ts", importOf("qa-ts", write("qa/test_prices.py", PY))).coverage, null);
});

test("one copy, of the last version; not a helper, nor a copy in a temporary folder", () => {
  const ev = importOf(
    "qa-ts",
    write("qa/test_prices.py", PY.replace("_02_", "_03_")),
    write("qa/test_prices.py", PY),
    write("qa/prices.py", "# SHOP-03\ndef load(): ...\n"),
    write("/private/tmp/x/test_prices.py", PY.replace("_02_", "_03_")),
  );
  assert.deepEqual(
    ev.filter((e) => e.other_tests).map((e) => [e.seq, e.file, e.other_tests]),
    [[2, "qa/test_prices.py", PY]],
  );
  assert.deepEqual(LensSpec.coverage(LensSpec.parse(SPEC), [...ev, ...importOf("qa-ts", write("e2e/cart.spec.ts", TS))], "typescript").uncovered, ["SHOP-03"]);
});

test("Import again: a session with such a file and a requirement with no test", () => {
  assert.ok(Lens.IMPORT_GEN >= 36);
  const s = review("qa-ts", importOf("qa-ts", write("e2e/cart.spec.ts", TS), write("qa/test_prices.py", PY)));
  const stored = (change = {}, importGen = 35) => {
    const x = JSON.parse(JSON.stringify({ ...s, importGen, ...change }));
    if (!change.events) for (const e of x.events) delete e.other_tests;
    return x;
  };
  assert.equal(Lens.needsReimport(stored()), true);
  assert.equal(Lens.needsReimport(stored({}, Lens.IMPORT_GEN)), false);
  assert.equal(Lens.needsReimport(stored({ coverage: { ...s.coverage, uncovered: [] } })), false, "every requirement has one");
  assert.equal(Lens.needsReimport(stored({ coverage: { ...s.coverage, hasIds: false } })), false, "nothing is reported without IDs");
  assert.equal(Lens.needsReimport(stored({ coverage: null })), false);
  assert.equal(Lens.needsReimport(stored({ events: s.events })), false, "its text is there");
  assert.equal(Lens.needsReimport(stored({ events: s.events.filter((e) => !e.other_tests) })), false, "no such file");
  const disk = stored();
  disk.events[1].at_end = true;
  assert.equal(Lens.needsReimport(disk), false, "a new import would lose the edit whose text came from the disk");
});
