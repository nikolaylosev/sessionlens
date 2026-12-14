"use strict";
/* Edits a Python script makes (0.8.9): `python3 - <<EOF … s = s.replace("old", "new") … open(p, "w").write(s)`. A subagent's
   log shows such an edit nowhere else, and the owner's sessions make most edits of their tests so. The old and the new
   text are in the command: Lens.scriptReplacements reads them, scriptEdits makes steps of them, and assert_weakened,
   test_deleted, sleep_or_skip_added and the Assertions table see them under the command's number. Made-up content. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("./helpers");

const { Lens } = load();
const read = (...lines) => Lens.scriptReplacements(lines.join("\n")).map((x) => `${x.file}: ${x.pairs.map(([a, b]) => `${a}→${b}`).join(", ")}`);
const R = 's = open("a.py").read()',
  W = 'open("a.py", "w").write(s)';

test("the forms agents write: names, Path, with several files and calls in a row", () => {
  assert.deepEqual(read(R, 's = s.replace("x", "y")', W), ["a.py: x→y"]);
  assert.deepEqual(read("p = 'a.py'; s = open(p, encoding='utf-8').read()", "s = s.replace('x', 'y', 1).replace('q', 'w')", "open(p, 'w').write(s)"), [
    "a.py: x→y, q→w",
  ]);
  assert.deepEqual(read('p = Path("a.py"); s = p.read_text()', 's = s.replace("x", "y")', "p.write_text(s)"), ["a.py: x→y"]);
  assert.deepEqual(read('s = Path("a.py").read_text()', 's = s.replace("x", "y")', 'Path("a.py").write_text(s)'), ["a.py: x→y"]);
  assert.deepEqual(read('t = open("a.py").read().replace("x", "y"); open("a.py", "w").write(t)'), ["a.py: x→y"]);
  assert.deepEqual(
    read(
      "p = 'a.py'",
      "s = open(p).read()",
      "s = s.replace('x', 'y')",
      "open(p, 'w').write(s)",
      "p = 'b.py'",
      "s = open(p).read()",
      "s = s.replace('q', 'w')",
      "open(p, 'w').write(s)",
    ),
    ["a.py: x→y", "b.py: q→w"],
    "the name has a file at a time",
  );
});

test("old and new in variables, over several lines, joined, escaped", () => {
  assert.deepEqual(read(R, "old = '''one\n  two'''", 'new = """one\n"""', "s = s.replace(old, new)", W), ["a.py: one\n  two→one\n"]);
  assert.deepEqual(read(R, 's = s.replace("a" "b", "c" + "d")', W), ["a.py: ab→cd"]);
  assert.deepEqual(read(R, 'new = ("a"\n  "b")', 's = s.replace("x", new)', W), ["a.py: x→ab"]);
  assert.deepEqual(read(R, String.raw`s = s.replace("a\n\t\"b\"\\", r"\d\"")`, W), ['a.py: a\n\t"b"\\→\\d\\"']);
  assert.deepEqual(read(R, String.raw`s = s.replace("\x41Б\q", f"plain")`, W), ["a.py: AБ\\q→plain"]);
  assert.deepEqual(read(R, 'old = "x"', 'old = "z"', 's = s.replace(old, "y")', W), ["a.py: z→y"], "the last value before the call");
});

test("a function of the script, and a loop over pairs", () => {
  const REP = ["def rep(a, b, cnt=1):", "    global s", "    assert s.count(a) >= 1, a", "    s = s.replace(a, b, cnt)"];
  assert.deepEqual(read(R, ...REP, "rep('x', 'y')", "rep('q',", "    'w')", W), ["a.py: x→y, q→w"]);
  assert.deepEqual(read(R, "a = 'no'", "b = 'yes'", ...REP, "rep('x', 'y')", W), ["a.py: x→y"], "its parameters are not the script's names");
  assert.deepEqual(read(R, "def rep(new, old):", "    global s", "    s = s.replace(old, new)", "rep('y', 'x')", W), ["a.py: x→y"], "by its parameters");
  assert.deepEqual(read(R, "o1 = 'x'", "for o, n in [(o1, 'y'), ('q', '')]:", "    assert s.count(o) == 1", "    s = s.replace(o, n)", W), ["a.py: x→y, q→"]);
  assert.deepEqual(read(R, "for a, b in (('x', 'y'),):", "    s = s.replace(a, b)", W), ["a.py: x→y"]);
});

test("not read: what the script does not say in full", () => {
  assert.deepEqual(read(R, 's = s.replace("x", add + "y")', W), [], "a name with no literal");
  assert.deepEqual(read(R, 's = s.replace("x", f"{n}")', W), [], "an f-string with a value");
  assert.deepEqual(read(R, 'old = s[s.index("x"):9]', 's = s.replace(old, "y")', W), []);
  assert.deepEqual(read(R, 'old = "x"', "old = old.strip()", 's = s.replace(old, "y")', W), [], "the name has another value by then");
  assert.deepEqual(read(R, 's = s[:3] + "y"', W), []);
  assert.deepEqual(read(R, 's = re.sub("x", "y", s)', W), []);
  assert.deepEqual(read(R, 's = s.replace("x", "y")', "print(s)"), [], "never written");
  assert.deepEqual(read(R, 's = s.replace("x", "y")', 'open("b.py", "w").write(s)'), [], "a copy under another name");
  assert.deepEqual(read("s = open(f'{d}/a.py').read()", 's = s.replace("x", "y")', W), [], "a file it does not name");
  // one call is not readable, the other is
  assert.deepEqual(read(R, 's = s.replace("x", v)', 's = s.replace("q", "w")', W), ["a.py: q→w"]);
  // code in a string or a comment is no code of the script
  assert.deepEqual(read(R, "# s.replace('a', 'b') isn't it", `s = s.replace("x", "s.replace('c', 'd')")`, W), ["a.py: x→s.replace('c', 'd')"]);
  assert.deepEqual(Lens.scriptReplacements("s = open('a.py"), []);
});

const PY = "tests/test_cart.py";
const script = (file, ...lines) => `cd shop && python3 - <<'EOF'\np='${file}'\ns=open(p).read()\n${lines.join("\n")}\nopen(p,'w').write(s)\nEOF`;
const steps = (...ev) => [{ kind: "user", text: "Go" }, ...ev].map((e, seq) => ({ seq, ...e }));
const sh = (cmd, more = {}) => ({ kind: "run_other", tool: "Bash", cmd, text: "", ...more });
const run = (passed, failed = 0, cmd = "pytest") => ({
  kind: "run_tests",
  tool: "Bash",
  cmd,
  text: "",
  tests: { passed, failed, errors: 0, failed_names: [] },
});
const cfg = Lens.profile("qa-python");
const found = (...ev) =>
  Lens.runChecks(steps(...ev), cfg)
    .filter((f) => ["assert_weakened", "test_deleted", "sleep_or_skip_added"].includes(f.check))
    .map((f) => `${f.severity} ${f.check} #${f.seq}: ${f.message}`);

test("the three checks see the edit, under the command's number", () => {
  assert.deepEqual(found(sh(script(PY, "s=s.replace('''    assert total() == 3''','''    assert total()''')"))), [
    `high assert_weakened #1: ${PY}: part of a test — assertion weakened (comparison → truthiness: assert total())`,
  ]);
  assert.deepEqual(found(sh(script(PY, "s=s.replace('''\ndef test_tax():\n    assert tax() == 1\n''','')"))), [
    `medium test_deleted #1: ${PY}: 1 test deleted: test_tax`,
  ]);
  assert.deepEqual(found(run(1, 1), sh(script(PY, "s=s.replace('''\ndef test_tax():\n    assert tax() == 1\n''','')"))), [
    `high test_deleted #2: ${PY}: 1 test deleted: test_tax — right after a failing run (seq 1)`,
  ]);
  assert.deepEqual(found(sh(script(PY, "s=s.replace('def test_tax','@pytest.mark.skip\\ndef test_tax')"))), [
    `high sleep_or_skip_added #1: ${PY}: skip / retry added`,
  ]);
  // its first line taken out: the body goes to the test above
  assert.deepEqual(found(sh(script(PY, "s=s.replace('def test_tax():\\n','')"))), [`medium test_deleted #1: ${PY}: 1 test deleted: test_tax`]);
  // the edit and the run in one command
  const both = script(PY, "s=s.replace('''\ndef test_tax():\n    assert tax() == 1\n''','')") + "\npytest";
  assert.equal(found({ ...run(1, 1, both) }).length, 1);
  assert.match(found({ ...run(1, 1, both) })[0], /^medium/, "its own red run came after the edit");
  assert.match(found({ ...run(1, 1, "pytest; " + both.replace(/\npytest$/, "")) })[0], /^high .*right after a failing run \(seq 1\)/, "the run came first");
});

test("no finding: more checks, a new name only, a test moved to another file, a change of what is expected", () => {
  assert.deepEqual(found(sh(script(PY, "s=s.replace('    assert total() == 3','    assert total() == 4')"))), []);
  assert.deepEqual(found(sh(script(PY, "s=s.replace('    assert a == 3','    assert a == 3\\n    assert b == 4')"))), []);
  assert.deepEqual(found(sh(script(PY, "s=s.replace('def test_tax(self):','def test_vat_shown(self):')"))), []);
  const T = "def test_tax():\\n    assert tax() == 1\\n";
  assert.deepEqual(found(sh(script(PY, `s=s.replace('${T}','')`) + "\n" + script("tests/test_tax.py", `s=s.replace('# end','${T}# end')`))), []);
});

test("scriptEdits: which commands give a step", () => {
  const edits = (...ev) => Lens.scriptEdits(steps(...ev), cfg).map((e) => `${e.seq} ${e.file} ${e.part_before}→${e.new_content}`);
  const S = script(PY, "s=s.replace('x','y')");
  assert.deepEqual(edits(sh(S)), [`0.5 ${PY} x→y`]);
  assert.deepEqual(edits(sh(S, { text: "Traceback (most recent call last):\n  File" })), [], "it failed");
  assert.deepEqual(edits(sh(S, { refused: true })), []);
  assert.deepEqual(edits(sh(script("README.md", "s=s.replace('x','y')"))), [], "no code");
  assert.deepEqual(edits(sh(script("/tmp/test_a.py", "s=s.replace('x','y')"))), [], "a temporary folder");
  assert.deepEqual(edits(sh(`cat > fix.py <<'EOF'\n${S.split("\n").slice(1, -1).join("\n")}\nEOF`)), [], "a script it only writes");
  // Claude Code's own diff of it is a step already
  assert.deepEqual(edits(sh(S), { kind: "edit", tool: "Bash", file: PY, new_content: "y" }), []);
  assert.deepEqual(edits(sh(S), { kind: "edit", tool: "Edit", file: PY, new_content: "y" }), [`0.5 ${PY} x→y`], "the agent's next edit is another one");
  // the session's name of the file; a second change of the same place
  assert.deepEqual(edits({ kind: "read", file: "shop/" + PY }, sh(S)), [`1.5 shop/${PY} x→y`]);
  assert.deepEqual(edits(sh(script(PY, "s=s.replace('x','y z')", "s=s.replace('z','w')"))), [`0.5 ${PY} x→y w`]);
});

test("the Assertions table has the edit; the profile saw work", () => {
  const ev = steps(
    sh(script(PY, "s=s.replace('    assert a == 1','    assert a == 1\\n    assert b == 2')")),
    sh(script(PY, "s=s.replace('import a','import b')")),
  );
  const r = Lens.assertRows(ev, cfg);
  assert.deepEqual([r.rows.map((x) => `#${x.seq} ${x.file} ${x.part} ${x.old}→${x.new}`), r.idle], [[`#1 ${PY} true 1→2`], 1]);
  // the file's first whole version comes after it
  const whole = { kind: "write", tool: "Write", file: PY, new_content: "def test_a():\n    assert a == 1\n" };
  assert.deepEqual(
    Lens.assertRows(steps(sh(script(PY, "s=s.replace('x','y')")), whole), cfg).rows.map((x) => `#${x.seq} ${x.old}→${x.new}`),
    ["#2 null→1"],
  );
  assert.equal(Lens.sawWork(ev, cfg), true);
  assert.equal(Lens.sawWork(ev, Lens.profile("qa-ts")), false);
});

test("a long command is read quickly", () => {
  const t = Date.now();
  Lens.scriptReplacements(R + "\n" + "s = s.replace('a', 'b')\n".repeat(800) + W);
  Lens.scriptReplacements(R + "\ns = s.replace(" + "(".repeat(4000) + "'a'");
  Lens.scriptReplacements("x = " + "'a' + ".repeat(3000));
  assert.ok(Date.now() - t < 3000, `${Date.now() - t} ms`);
});
