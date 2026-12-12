"use strict";
/* What counts as a check in a Python test, for no_assertion_after_action (0.8.4, media/lint-python.js). Until then only
   `assert`, a call named assert… and `with pytest.raises`. In the owner's project each test of a suite was
   `self.check("SITE-L1-01")`, the method comparing with the recorded answers by three assertions: a high finding on each
   of 52 tests. Playwright's expect(…) was no check either. On 2,151 real tests 229 findings became 56: tests with no
   check at all, and checks in another file or counted by the script itself. Real engine, made-up code. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load, M } = require("./helpers");
const { loadEngines } = require("../perf/snapshot-lint");

const { Lens } = load();
const LensLint = require(M("lint.js"));

test.before(() => loadEngines());
const RULE = "python/no-assertion-after-action";
// the tests reported as checking nothing, by name (the engine's own list: a report shows three of a kind in a file)
const bare = (code) =>
  globalThis.LensLintPython.lint(code, { rules: { [RULE]: "error" } })
    .messages.filter((m) => m.ruleId === RULE)
    .map((m) => /(\w+)\(\) calls other code/.exec(m.message)[1]);

test("a helper of the same file that checks: a method of the class, of its base, the module's, through another", () => {
  const code = `import unittest


def same(a, b):
    assert a == b


def compare(key):
    same(run(key), load(key))


class Base(unittest.TestCase):
    def check(self, req):
        self.assertEqual(load(req), run(req))


class TestSite(Base):
    def row(self, req):
        self.check(req)

    def test_base(self):
        self.check("L1-01")

    def test_super(self):
        super().check("L1-02")

    def test_through(self):
        self.row("L1-03")

    def test_by_class(self):
        Base.check(self, "L1-04")

    def test_module(self):
        compare("L1-05")


def test_function():
    compare("L1-06")
`;
  assert.deepEqual(bare(code), []);
  const found = (c) =>
    LensLint.run({ events: [{ seq: 1, kind: "write", file: "tests/test_orders.py", new_content: c }] }, Lens.profile("qa-python"), {}).findings.filter(
      (f) => f.check === "no_assertion_after_action",
    );
  assert.equal(found(code).length, 0);
  // the same file with nothing checked in the helpers: each test is reported
  const none = code.replace("assert a == b", "log(a, b)").replace("self.assertEqual(load(req), run(req))", "run(req)");
  assert.deepEqual(bare(none), ["test_base", "test_super", "test_through", "test_by_class", "test_module", "test_function"]);
  assert.equal(found(none)[0].severity, "high");
});

test("not a check: a helper that checks nothing, one of another class, an object's method of the same name, itself", () => {
  const code = `class Other:
    def check(self, x):
        assert x


class TestSite:
    def open(self, x):
        self.open(x)

    def test_other_class(self):
        self.check("a")

    def sure(self, x):
        assert x

    def test_object(self, client):
        client.sure("a")

    def test_itself(self):
        self.open("a")


def test_other_file():
    verify_total(run())
`;
  assert.deepEqual(bare(code), ["test_other_class", "test_object", "test_itself", "test_other_file"]);
  // a class that names itself as its base is read once
  assert.deepEqual(bare("class A(A):\n    def test_a(self):\n        self.check(1)\n"), ["test_a"]);
});

const one = (body) => bare(`def test_a(page):\n${body.replace(/^/gm, "    ")}\n`).length === 0;

test("a check by the name of a call", () => {
  for (const c of [
    "expect(page.get_by_text('Paid')).to_be_visible()",
    "search.expect_open()",
    "_assert_status(go(), 200)",
    "pytest.fail('x')",
    "self.fail('x')",
    "self.failUnless(go())",
    "pytest.raises(ValueError, go)",
    "with pytest.warns(UserWarning):\n    go()",
    "order.assert_called_once()",
  ])
    assert.equal(one(c), true, c);
  for (const c of [
    "page.get_by_text('Pay').click()",
    "with page.expect_popup() as p:\n    page.click('a')",
    "with page.expect_response('**/pay') as r:\n    page.click('a')",
    "page.expected()",
    "failover(page)",
    "go(failed=True)",
  ])
    assert.equal(one(c), false, c);
});

test("a raise of the test's own is a check; a fake's and one in an except are not", () => {
  assert.equal(one("try:\n    go()\nexcept ValueError:\n    pass\nelse:\n    raise Exception('must fail')"), true);
  assert.equal(one("if go() != 1:\n    raise RuntimeError('x')"), true);
  assert.equal(one("def boom():\n    raise ValueError('x')\ngo(boom)"), false);
  assert.equal(one("try:\n    go()\nexcept KeyError as e:\n    raise RuntimeError('x') from e"), false);
  assert.equal(one("try:\n    go()\nfinally:\n    stop()"), false);
});
