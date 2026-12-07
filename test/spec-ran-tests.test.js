"use strict";
/* A test the session ran covers its requirement by the name a runner's result line gives it (0.1.151). A file a shell
   command changed is not followed when its diff is not in the transcript (a subagent's file has none): in the owner's
   session of 04.12 a Python script added test_site_l1_10_wl_prices … _16 to test_site_l1.py, the run listed each of
   them, and SITE-L1-10…16 were "with no test", high. Only result lines count, not a script's own output. Made-up
   content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
global.I18N = require("../media/i18n.js");
const S = require("../media/spec.js");

const SPEC = S.parse("CART-01. The total is the sum of the lines\nCART-02. An empty cart costs nothing\nCART-03. A coupon lowers the total\n");
// the session wrote a test file that names CART-01 only; CART-02 and CART-03 were added by a script, not followed
const WRITE = { seq: 1, kind: "write", file: "tests/test_cart.py", new_content: 'def test_cart_01_total():\n    """CART-01"""\n    assert total() == 3\n' };
const run = (text, seq = 2) => ({ seq, kind: "run_tests", cmd: "python3 -m unittest -v", text, tests: { passed: 3, failed: 0, errors: 0, failed_names: [] } });
const uncovered = (...events) =>
  S.checks(SPEC, [WRITE, ...events], "python")
    .findings.filter((f) => f.check === "spec_uncovered")
    .map((f) => f.message.match(/CART-\d+/)[0]);

test("a test the run lists by name covers its requirement: unittest, pytest, Playwright", () => {
  assert.deepEqual(uncovered(), ["CART-02", "CART-03"], "without a run");
  const UNITTEST =
    "test_cart_01_total (test_cart.Cart.test_cart_01_total) ... ok\ntest_cart_02_empty (test_cart.Cart.test_cart_02_empty) ... ok\n" +
    "test_coupon (test_cart.Cart03Coupon.test_coupon) ... FAIL\n\nRan 3 tests in 0.01s\n\nFAILED (failures=1)\n";
  assert.deepEqual(uncovered(run(UNITTEST)), [], "unittest -v, by the method or its class (Cart03Coupon)");
  const PYTEST = "tests/test_cart.py::test_cart_02_empty PASSED  [ 50%]\ntests/test_cart.py::TestCart::test_cart_03_coupon FAILED [100%]\n";
  assert.deepEqual(uncovered(run(PYTEST)), [], "pytest -v");
  const PW = "  ✓  1 [chromium] › tests/cart.spec.ts:3:5 › CART-02 empty cart (1.1s)\n  ✘  2 [chromium] › tests/cart.spec.ts:9:5 › CART-03 coupon (2.0s)\n";
  assert.deepEqual(uncovered(run(PW)), [], "Playwright's list reporter");
});

test("not covered by: a script's own output, another ID, a longer number, a run's command", () => {
  for (const text of [
    "CART-02: 0 differences\nCART-03: 0 differences\n", // run.py's report
    "test_cart_020_empty (test_cart.Cart.test_cart_020_empty) ... ok\ntest_xcart_03 (m.XCART03.test_xcart_03) ... ok\n", // CART-020, XCART-03
    "  1 passed (CART-02, CART-03)\n",
  ])
    assert.deepEqual(uncovered(run(text)), ["CART-02", "CART-03"], text);
  // the output of another kind of step is no run
  assert.deepEqual(uncovered({ seq: 2, kind: "run_other", cmd: "cat log", text: "test_cart_02_empty (test_cart.Cart.test_cart_02_empty) ... ok\n" }), [
    "CART-02",
    "CART-03",
  ]);
});
