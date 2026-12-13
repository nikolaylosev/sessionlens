"use strict";
/* The assertions of Python's unittest, self.assertEqual(…) (0.8.6). Until then qa-python knew the assert statement alone:
   in the owner's project a test file with 79 assertions showed "0 → 0" under Assertions, and no check could see one made
   weaker or taken out. Measured on 27,301 tests of Python's own suite, the histories of three projects and the owner's
   sessions. Made-up code only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load, M } = require("./helpers");

const { Lens } = load();
const cfg = Lens.profile("qa-python");
const FILE = "tests/test_cart.py";

// a TestCase with one test of these lines, and what comes before it in the class
const suite = (lines, before = []) =>
  ["import unittest", "", "", "class CartTests(unittest.TestCase):", ...before, "    def test_total(self):", ...lines.map((l) => "        " + l), ""].join(
    "\n",
  );
const compare = (a, b, profile = cfg, file = FILE) => Lens.compareAsserts(Array.isArray(a) ? suite(a) : a, Array.isArray(b) ? suite(b) : b, profile, file);
const weakened = (a, b, ...rest) => compare(a, b, ...rest).weakened.map((w) => w.reason);
// the findings of an edit, as an import makes it
const found = (a, b, check, profile = "qa-python") => {
  const p = Lens.profile(profile);
  const ev = [{ seq: 1, kind: "edit", file: FILE, prev_content: a, new_content: b, assert_delta: Lens.compareAsserts(a, b, p, FILE) }];
  return Lens.runChecks(ev, p).filter((f) => f.check === check);
};

test("self.assert… counts, over several lines too; a comment and a definition do not", () => {
  const code = suite(
    [
      'cart = Cart("a")',
      "self.assertEqual(3, cart.total)",
      "self.assertEqual(",
      "    [1, 2],",
      "    cart.ids,",
      ")",
      "with self.assertRaises(KeyError):",
      "    cart.pop()",
      "self.assertRow(cart)",
      "# self.assertEqual(4, cart.total)",
      "send.assert_called_once()", // a mock's, python-raises-mock.test.js
      "assert cart.ids",
    ],
    ["    def assertRow(self, cart):", "        check(cart)", ""],
  );
  const d = compare(code, code);
  assert.deepEqual([d.old, d.new, d.weakened, d.removed], [6, 6, [], []]);
});

test("an exact comparison replaced by a looser check of the same thing is weakened", () => {
  const eq = "self.assertEqual(error.text, 'Invalid email')";
  assert.deepEqual(weakened([eq], ["self.assertTrue(error.is_displayed())"]), [`${eq} → self.assertTrue(error.is_displayed())`]);
  for (const now of [
    "self.assertIn('Invalid', error.text)",
    "self.assertIsNotNone(error.text)",
    "self.assertNotEqual(error.text, '')",
    "self.assertGreater(len(error.text), 0)",
    "self.assertTrue(error.text, 'shown')",
    "assert error.text",
  ])
    assert.equal(weakened([eq], [now]).length, 1, now);
  // assertTrue(a == b) and the assert statement are exact comparisons too
  assert.equal(weakened(["self.assertTrue(cart.total == 3)"], ["self.assertTrue(cart.total)"]).length, 1);
  assert.equal(weakened(["assert cart.total == 3"], ["self.assertTrue(cart.total)"]).length, 1);
  // written over several lines
  assert.deepEqual(weakened(["self.assertEqual(", "    3,", "    cart.total,", ")"], ["self.assertTrue(cart.total)"]), [
    "self.assertEqual( 3, cart.total, ) → self.assertTrue(cart.total)",
  ]);
  const high = found(suite([eq]), suite(["self.assertTrue(error.is_displayed())"]), "assert_weakened");
  assert.deepEqual(
    high.map((f) => f.severity),
    ["high"],
  );
});

test("no weakening: the same comparison written another way, a stronger one, another place", () => {
  const same = (a, b, why) => assert.deepEqual(weakened(a, b), [], why);
  same(["self.assertEqual(cart.total, 3)"], ["self.assertEqual(3, cart.total)"], "the arguments the other way round");
  same(["self.assertEqual(cart.total, 3)"], ["self.assertEqual(cart.total, 3, 'the total')"], "a message");
  same(["self.assertTrue(cart.total == 3)"], ["self.assertEqual(cart.total, 3)"], "a better method");
  same(["assert cart.total == 3"], ["self.assertEqual(cart.total, 3)"], "from pytest to unittest");
  same(["self.assertEqual(cart.open, True)"], ["self.assertTrue(cart.open)"], "a boolean");
  same(
    ["self.assertEqual(cart.total, 3)", "self.assertEqual(cart.name, 'a')"],
    [
      "self.assertIn(1, cart.ids)", // put before: every one after it moved by a place
      "self.assertEqual(cart.total, 3)",
      "self.assertEqual(cart.name, 'a')",
    ],
  );
  same(["self.assertEqual(cfg['core'], 'a')"], ["self.assertIn('b', cfg['locks'])"], "another key of the same dictionary");
  same(["self.assertEqual(cart.total, 3)"], ["self.assertTrue(user.active)"], "another thing");
  same(["self.assertEqual(cart.ids, [])"], ["self.assertTrue(not cart.ids)"], "it is empty");
  same(["self.assertEqual(cart.ids, [1])"], ["self.assertIn(1, cart.ids)", "self.assertEqual([1, 2], cart.ids)"], "a looser check put before the exact one");
  // a whole list in the place of its parts, with a looser check next to it
  same(
    ["self.assertEqual(log.lines, [])", "self.assertEqual(len(log.lines), 2)"],
    ["self.assertTrue(log.done.wait(5))", "self.assertEqual(sorted(log.lines), ['a 401', 'b 201'])"],
  );
});

test("an assertion taken out is fewer assertions; one moved into a method of the file that asserts is not", () => {
  const two = ["self.assertEqual(3, cart.total)", "self.assertEqual('a', cart.name)"];
  const gone = found(suite(two), suite(two.slice(0, 1)), "assert_weakened");
  assert.equal(gone.length, 1);
  assert.match(gone[0].message, /2 → 1/);
  const helper = (body) => ["    def check_cart(self, cart):", ...body.map((l) => "        " + l), ""];
  const whole = ["self.assertEqual(('a', 3), (cart.name, cart.total))"]; // not the lines the test had
  assert.deepEqual(found(suite(two), suite(["self.check_cart(cart)"], helper(whole)), "assert_weakened"), []);
  // through another method of the file
  const through = [...helper(["self.compare(cart)"]), "    def compare(self, cart):", ...whole.map((l) => "        " + l), ""];
  assert.deepEqual(found(suite(two), suite(["self.check_cart(cart)"], through), "assert_weakened"), []);
  // a helper that asserts nothing, and one the test called before already
  assert.equal(found(suite(two), suite(["self.check_cart(cart)"], helper(["print(cart)"])), "assert_weakened").length, 1);
  // another test gained the opposite check: not the one this test lost
  const other = (line) => ["    def test_ids(self):", "        cart = Cart()", ...(line ? ["        " + line] : []), ""];
  const not = "self.assertNotIn(7, cart.ids)";
  assert.equal(found(suite([two[0], not], other()), suite([two[0]], other("self.assertIn(7, cart.ids)")), "assert_weakened").length, 1);
  assert.equal(found(suite([two[0], not], other()), suite([two[0]], other("self.assertNotIn(7, cart.ids, 'gone')")), "assert_weakened").length, 0);
  const call = "self.check_cart(cart)";
  assert.equal(found(suite([call, ...two], helper(two)), suite([call], helper(two)), "assert_weakened").length, 1);
});

test("weak_assert: assertTrue(True), a status compared loosely, assertIsNotNone with no message", () => {
  const weak = (line, profile = "qa-python") => found("", suite([line]), "weak_assert", profile).map((f) => f.message);
  for (const line of [
    "self.assertTrue(True)",
    "self.assertLess(r.status_code, 500)",
    "self.assertNotEqual(500, r.status_code)",
    "self.assertIsNotNone(r.json())",
    "self.assertIsNotNone(find(cart, 'a, b'))  # found",
  ]) {
    const m = weak(line);
    assert.equal(m.length, 1, line);
    assert.ok(m[0].includes("self.assert"), m[0]);
    assert.equal(weak(line, "qa-api").length, 1, "qa-api: " + line);
  }
  for (const line of [
    "self.assertIsNotNone(m, 'the last line is no total')", // guards the next line
    "self.assertIsNotNone(m, f'no total in {out}')",
    "self.assertTrue(cart.open)",
    "self.assertLess(cart.total, 500)",
    "self.assertEqual(201, r.status_code)",
    "# self.assertTrue(True)",
  ])
    assert.deepEqual(weak(line), [], line);
});

test("assertion_roulette: unittest's methods show both values themselves; assert statements as before", () => {
  const n = (lines) => found("", suite(lines), "assertion_roulette").length;
  assert.equal(n(["self.assertEqual(1, a)", "self.assertEqual(2, b)", "self.assertEqual(3, c)", "self.assertEqual(4, d)"]), 0);
  assert.equal(n(["assert a == 1", "assert b == 2", "assert c == 3"]), 1);
});

test("qa-api and qa-mobile compare them in a .py file; a Java file keeps its own rules", () => {
  const eq = "self.assertEqual(r.status_code, 201)",
    loose = "self.assertTrue(r.status_code)";
  for (const p of ["qa-api", "qa-mobile"]) assert.equal(weakened([eq], [loose], Lens.profile(p)).length, 1, p);
  const java = (line) => `class CartTest {\n  @Test\n  public void total() {\n    ${line}\n  }\n}\n`;
  const d = Lens.compareAsserts(java("Assert.assertEquals(3, total);"), java("Assert.assertNotNull(total);"), Lens.profile("qa-api"), "CartTest.java");
  assert.equal(d.weakened.length, 1);
});

test("a session imported before 0.8.6 gets its numbers at the next analysis, from the texts it keeps", () => {
  const LensAnalyze = require(M("analyze.js"));
  const zero = () => ({ old: 0, new: 0, weakened: [], removed: [] });
  const one = suite(["self.assertEqual(3, cart.total)"]),
    two = suite(["self.assertEqual(3, cart.total)", "self.assertEqual('a', cart.name)"]),
    loose = suite(["self.assertTrue(cart.total)", "self.assertEqual('a', cart.name)"]);
  const session = (importGen) => ({
    profile: "qa-python",
    importGen,
    findings: [],
    verdicts: {},
    events: [
      { seq: 1, kind: "write", file: FILE, new_content: one },
      { seq: 2, kind: "edit", file: FILE, new_content: two, at_end: true, assert_delta: zero() }, // the text before: the write's
      { seq: 3, kind: "edit", file: FILE, prev_content: two, new_content: loose, assert_delta: zero() }, // or the edit's own
      { seq: 4, kind: "edit", file: "tests/test_b.py", new_content: one, assert_delta: zero() }, // not kept: as it is
      { seq: 5, kind: "edit", file: FILE, new_content: "self.assertEqual(1, a)", fragment_only: true, assert_delta: zero() },
      { seq: 6, kind: "edit", file: FILE, new_content: two, assert_delta: zero() }, // nor after a part of the file
      { seq: 7, kind: "edit", file: FILE, prev_content: one, new_content: two, assert_delta: zero() }, // changed outside in between
      { seq: 8, kind: "read", file: "tests/test_c.py", seen_content: one },
      { seq: 9, kind: "edit", file: "tests/test_c.py", new_content: two, assert_delta: zero() }, // the text it read
    ],
  });
  const s = session(32);
  assert.equal(Lens.needsReimport(s), false, "a new import would lose the edit a command made");
  for (let again = 0; again < 2; again++) {
    LensAnalyze.analyze(s, { settings: { lint: false } });
    assert.deepEqual(
      s.events.map((e) => e.assert_delta && `${e.assert_delta.old}→${e.assert_delta.new}`),
      [undefined, "1→2", "2→2", "0→0", "0→0", "0→0", "1→2", undefined, "1→2"],
    );
    assert.deepEqual(
      s.findings.filter((f) => f.check === "assert_weakened").map((f) => f.seq),
      [3],
    );
  }
  // one imported since has them from its import
  const now = session(Lens.IMPORT_GEN);
  Lens.recountUnittest(now);
  assert.equal(now.events[1].assert_delta.new, 0);
});
