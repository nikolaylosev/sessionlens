"use strict";
/* The assertions of pytest.raises and unittest.mock (0.8.6): until then a Python test with these alone showed 0 under
   Assertions, and no check saw one made weaker or taken out. On 27,301 tests of Python's own suite they add 638
   assertions, and the findings of the owner's sessions stay the same. Made-up code only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load, M } = require("./helpers");

const { Lens } = load();
const cfg = Lens.profile("qa-python");
const FILE = "tests/test_mail.py";
const suite = (lines) => ["def test_mail(send, shop):", ...lines.map((l) => "    " + l), ""].join("\n");
const compare = (a, b, profile = cfg, file = FILE) => Lens.compareAsserts(suite(a), suite(b), profile, file);
const weakened = (a, b, ...rest) => compare(a, b, ...rest).weakened.map((w) => w.reason);
const found = (a, b, check) => {
  const ev = [{ seq: 1, kind: "edit", file: FILE, prev_content: suite(a), new_content: suite(b), assert_delta: compare(a, b) }];
  return Lens.runChecks(ev, cfg).filter((f) => f.check === check);
};

test("each counts as an assertion; a helper of the project's own, a comment and a plain with do not", () => {
  const count = (line, profile) => compare([line], [line], profile).new;
  for (const line of [
    "with pytest.raises(ValueError):",
    'with pytest.raises(ValueError, match="empty") as error:',
    "with pytest.warns(UserWarning):",
    "with raises(ValueError):",
    "async with raises(ValueError):",
    "pytest.raises(ValueError, parse, 'x')",
    "send.assert_called_once_with('a@b.c')",
    "shop.mail.send.assert_called()",
    "send.assert_not_called()",
    "send.assert_has_calls([call(1), call(2)])",
    "send.assert_any_call(1)",
    "send.assert_awaited_once()",
  ]) {
    assert.equal(count(line), 1, line);
    for (const p of ["qa-api", "qa-mobile"]) assert.equal(count(line, Lens.profile(p)), 1, `${p}: ${line}`);
  }
  for (const line of ["shop.assert_log_lines(3)", "# send.assert_called()", "with open(path) as f:", "send.assert_called_once", "raises(ValueError)"])
    assert.equal(count(line), 0, line);
});

test("a mock: what it was called with, and then only that it was", () => {
  const exact = "send.assert_called_once_with('a@b.c')";
  for (const now of ["send.assert_called()", "send.assert_called_once()", "assert send.called", "self.assertTrue(send.called)"])
    assert.deepEqual(weakened([exact], [now]), [`${exact} → ${now}`]);
  assert.equal(weakened(["send.assert_has_calls([call(1)])"], ["send.assert_called()"]).length, 1);
  assert.equal(weakened(["send.assert_awaited_with(1)"], ["send.assert_awaited()"]).length, 1);
  assert.equal(weakened(["send.assert_called_with(", "    'a@b.c',", ")"], ["send.assert_called()"]).length, 1, "over several lines");
  assert.equal(found([exact], ["send.assert_called()"], "assert_weakened")[0].severity, "high");

  const none = (a, b, why) => assert.deepEqual(weakened(a, b), [], why);
  none([exact], ["send.assert_called_once_with('new@b.c')"], "other arguments");
  none([exact], ["shop.assert_called()"], "another mock");
  none(["shop.mail.assert_called_with(1)"], ["shop.sms.assert_called()"], "another mock of the same object");
  none([exact], ["assert shop.send.called"], "a longer name that ends the same");
  none([exact], ["send.assert_called_once()", "assert send.call_args.args == ('a@b.c',)"], "checked in another way");
  none([exact], ["send.assert_called()", exact], "added next to it");
  none(["send.assert_called_once()"], ["send.assert_called()"], "neither says with what");
  none(["assert a == 1"], ["send.assert_called()"], "a plain comparison is no mock's");
  none([exact], ["send.assert_called_with('b')", "send.assert_called()"], "other arguments, and that it was called");
  none(["shop.assert_same_with(1)"], ["shop.assert_called()"], "a helper of the project's own is no mock's assertion");
  none(["send.assert_called_with('a'"], ["send.assert_called()"], "a call with no end: cut code");
  none([exact, "assert send.called"], ["assert send.called"], "it was there: one taken out, not replaced");
  // what another mock was called with says nothing of this one
  assert.equal(weakened([exact], ["send.assert_called()", "sms.assert_called_with(2)"]).length, 1);
  assert.equal(weakened([exact], ["send.assert_called()", "assert sms.call_args == call(2)"]).length, 1);
});

test("an expected error: without its text, or any error at all", () => {
  const withText = 'with pytest.raises(ValueError, match="empty"):';
  assert.deepEqual(weakened([withText], ["with pytest.raises(ValueError):"]), [
    'with pytest.raises(ValueError, match="empty") → with pytest.raises(ValueError)',
  ]);
  assert.equal(weakened(["with pytest.raises(ValueError):"], ["with pytest.raises(Exception):"]).length, 1);
  assert.equal(weakened(["with self.assertRaisesRegex(ValueError, 'empty'):"], ["with self.assertRaises(ValueError):"]).length, 1);
  assert.equal(weakened(["with self.assertRaises(KeyError):"], ["with self.assertRaises(BaseException):"]).length, 1);

  const none = (a, b, why) => assert.deepEqual(weakened(a, b), [], why);
  none(["with pytest.raises(ValueError):"], [withText], "the text added");
  none([withText], ['with pytest.raises(ValueError, match="no items"):'], "another text");
  none(["with pytest.raises(ValueError):"], ["with pytest.raises(KeyError):"], "another error");
  none([withText], ["with pytest.raises(ValueError) as error:", "    parse('')", "assert 'empty' in str(error.value)"], "the test reads the error");
  none(["with pytest.raises(ValueError):"], ['with pytest.raises(Exception, match="empty"):'], "any error, by its text");
  none(["with pytest.raises(Exception):"], ["with pytest.raises(BaseException):"], "both any");
  none(["assert total == 3"], ["with pytest.raises(ValueError):", "    total()"], "a comparison and an error are not compared");
});

test("taken out: fewer assertions", () => {
  const two = ["assert total == 3", "send.assert_called_once()"];
  assert.match(found(two, two.slice(0, 1), "assert_weakened")[0].message, /fewer assertions \(2 → 1\)/);
  const raises = ["assert total == 3", "with pytest.raises(ValueError):", "    parse('')"];
  assert.equal(found(raises, ["assert total == 3", "parse('')"], "assert_weakened").length, 1);
});

test("assertion_roulette: they say themselves what failed", () => {
  const mocks = ["a.assert_called()", "b.assert_called()", "c.assert_called()", "with pytest.raises(ValueError):"];
  assert.deepEqual(found(mocks, mocks, "assertion_roulette"), []);
});

test("a session imported before gets its numbers at the next analysis", () => {
  const LensAnalyze = require(M("analyze.js"));
  const session = (importGen) => ({
    profile: "qa-python",
    importGen,
    findings: [],
    verdicts: {},
    events: [
      {
        seq: 1,
        kind: "edit",
        file: FILE,
        prev_content: suite(["send.assert_called_with(1)"]),
        new_content: suite(["send.assert_called()"]),
        assert_delta: { old: 0, new: 0, weakened: [], removed: [] },
      },
    ],
  });
  assert.ok(Lens.IMPORT_GEN >= 35);
  const s = LensAnalyze.analyze(session(34), { settings: { lint: false } });
  assert.deepEqual([s.events[0].assert_delta.old, s.events[0].assert_delta.new], [1, 1]);
  assert.ok(s.findings.some((f) => f.check === "assert_weakened"));
  assert.equal(Lens.needsReimport(session(34)), false);
  assert.equal(LensAnalyze.analyze(session(Lens.IMPORT_GEN), { settings: { lint: false } }).events[0].assert_delta.new, 0);
});
