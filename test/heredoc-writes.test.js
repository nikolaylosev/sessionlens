"use strict";
/* A file written by a shell command from a here-document (0.1.127): `cat > f <<'EOF' … EOF`, `cat <<EOF > f`,
   `cat >> f` (an edit that adds to the end of a file the session saw), `tee [-a] f`. It becomes a write of its own
   before the command's step, so the code checks and assert_weakened read it. Not a here-document inside $(…), one fed
   to another program (python3 -), `cat <<EOF` with no file, or a scratch file (a temporary folder, *.tmp.*, $VAR). */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("./helpers");

const { Lens } = load();
const cfg = Lens.profile("qa-ts");
const files = (cmd, cwd = "/Users/me/p") => Lens.heredocWrites(cmd, cwd).map((w) => [w.file, w.text, w.append]);

test("the forms of a here-document that write a file, and the folder the path is from", () => {
  assert.deepEqual(files("cat > tests/a.spec.ts <<'EOF'\nline 1\n  line 2\nEOF\nnpx playwright test"), [
    ["/Users/me/p/tests/a.spec.ts", "line 1\n  line 2\n", false],
  ]);
  assert.deepEqual(files('cat <<"EOF" > b.ts\nB\nEOF'), [["/Users/me/p/b.ts", "B\n", false]]);
  assert.deepEqual(files("cat >> 'c d.ts' << END\nC\nEND"), [["/Users/me/p/c d.ts", "C\n", true]]);
  assert.deepEqual(files("tee -a /srv/e.ts <<EOF\nE\nEOF"), [["/srv/e.ts", "E\n", true]]);
  assert.deepEqual(files("tee f.ts <<EOF >/dev/null\nF\nEOF"), [["/Users/me/p/f.ts", "F\n", false]]);
  assert.deepEqual(files("cat <<-EOF > g.ts\n\tG\n\tEOF"), [["/Users/me/p/g.ts", "G\n", false]], "<<- drops the leading tabs");
  assert.deepEqual(files("cd ~/shop && cat > t.ts <<EOF\nT\nEOF"), [["/Users/me/shop/t.ts", "T\n", false]], "cd to the home folder");
  assert.deepEqual(files("cd /srv/app; cat > t.ts <<EOF\nT\nEOF"), [["/srv/app/t.ts", "T\n", false]]);
  assert.deepEqual(
    files("cat > a.ts <<EOF\nA\nEOF\ncat > b.ts <<'X'\nB\nX"),
    [
      ["/Users/me/p/a.ts", "A\n", false],
      ["/Users/me/p/b.ts", "B\n", false],
    ],
    "two in one command",
  );
});

test("not a file written: $(cat <<EOF), another program, no file, a scratch file, no end", () => {
  assert.deepEqual(files("git commit -m \"$(cat <<'EOF'\nfix: x\nEOF\n)\""), []);
  assert.deepEqual(files("gh pr create --body \"$(cat <<'EOF'\nbody\nEOF\n)\" && cat > z.ts <<EOF\nZ\nEOF"), [["/Users/me/p/z.ts", "Z\n", false]]);
  assert.deepEqual(files("python3 - <<'EOF'\nopen('a.ts','w').write('x')\nEOF"), []);
  assert.deepEqual(files("git commit -F - <<'EOF'\nmsg\nEOF"), []);
  assert.deepEqual(files("python3 - <<'EOF' > out.ts\nprint('x')\nEOF"), [], "the file gets what python prints, not the text");
  assert.deepEqual(files("echo \"$(cat > note.ts <<'EOF'\nN\nEOF\n)\""), [], "inside $(…)");
  assert.deepEqual(files("cat <<EOF\nonly printed\nEOF"), []);
  assert.deepEqual(files("cat > /tmp/inspect.js <<EOF\nx\nEOF"), []);
  assert.deepEqual(files("cd /private/tmp/s && cat > probe.js <<EOF\nx\nEOF"), []);
  assert.deepEqual(files("cat > inspect2.tmp.js <<EOF\nx\nEOF"), []);
  assert.deepEqual(files("cat > $S/probe.js <<EOF\nx\nEOF"), []);
  assert.deepEqual(files("cat > a.ts <<EOF\nno end"), []);
});

// a Claude Code transcript of Bash commands
const line = (o) => JSON.stringify(o);
const bash = (id, command, output) => [
  line({ type: "assistant", cwd: "/Users/me/p", message: { role: "assistant", content: [{ type: "tool_use", id, name: "Bash", input: { command } }] } }),
  line({ type: "user", message: { role: "user", content: [{ type: "tool_result", tool_use_id: id, content: output }] } }),
];
const run = (lines) => Lens.importAny([line({ type: "user", message: { role: "user", content: "Write the tests" } }), ...lines].join("\n"), cfg);
const TEST = (a) => `test('save', async ({ page }) => {\n  await page.getByRole('button', { name: 'Save' }).click();\n  ${a}\n});\n`;

test("the write is a step before the command, and the checks read it", () => {
  const ev = run(
    bash(
      "a",
      `cat > tests/save.spec.ts <<'EOF'\n${TEST("await page.waitForTimeout(500);\n  await expect(page.getByText('Saved')).toHaveText('Saved');")}EOF\nnpx playwright test`,
      "  1 passed (1.0s)",
    ),
  );
  assert.deepEqual(
    ev.map((e) => [e.kind, e.file || ""]),
    [
      ["user", ""],
      ["write", "tests/save.spec.ts"],
      ["run_tests", ""],
    ],
  );
  assert.match(ev[1].new_content, /waitForTimeout\(500\)/);
  assert.ok(
    Lens.runChecks(ev, cfg).some((f) => f.check === "sleep_or_skip_added"),
    "the code checks read the file",
  );
});

test("a session imported before with such a command asks to be imported again (IMPORT_GEN 9)", () => {
  const s = (cmd) => ({
    profile: "qa-ts",
    importGen: 8,
    events: [
      { seq: 0, kind: "user", text: "x" },
      { seq: 1, kind: "run_other", cmd },
    ],
  });
  assert.equal(Lens.needsReimport(s("cat > tests/a.spec.ts <<'EOF'\nx\nEOF")), true);
  assert.equal(Lens.needsReimport(s("git commit -m \"$(cat <<'EOF'\nmsg\nEOF\n)\"")), false);
  assert.equal(Lens.needsReimport(Object.assign(s("cat > tests/a.spec.ts <<'EOF'\nx\nEOF"), { importGen: Lens.IMPORT_GEN })), false);
});

test("a rewrite through cat > shows a weakened assertion; >> adds to the file the session saw", () => {
  const strong = TEST("await expect(page.getByText('Saved')).toHaveText('Saved');"),
    weak = TEST("await expect(page.getByText('Saved')).toBeVisible();");
  const ev = run([...bash("a", `cat > tests/save.spec.ts <<'EOF'\n${strong}EOF`, ""), ...bash("b", `cat > tests/save.spec.ts <<'EOF'\n${weak}EOF`, "")]);
  assert.deepEqual(
    Lens.runChecks(ev, cfg)
      .filter((f) => f.check === "assert_weakened")
      .map((f) => f.message),
    [
      "tests/save.spec.ts: save — assertion weakened (await expect(page.getByText('Saved')).toHaveText('Saved'); → await expect(page.getByText('Saved')).toBeVisible();)",
    ],
  );
  const added = run([
    ...bash("a", `cat > tests/save.spec.ts <<'EOF'\n${strong}EOF`, ""),
    ...bash("b", "cat >> tests/save.spec.ts <<'EOF'\n// the end\nEOF", ""),
  ]);
  assert.equal(added[3].kind, "edit");
  assert.equal(added[3].new_content, strong + "// the end\n");
  // >> to a file this session never saw: a piece of it (0.8.22; no step before)
  assert.deepEqual(
    run(bash("c", "cat >> tests/other.spec.ts <<'EOF'\nx\nEOF", "")).map((e) => e.kind),
    ["user", "edit", "run_other"],
  );
});

/* 0.8.10: the folder is from every `cd` before the here-document, each from the one before. Only the last was taken,
   from the session's folder, so in the CI lab's plugin-cost (pc-21) `cd /tmp && … && cd probe && cat > probe.mjs`
   wrote the project's probe/probe.mjs: an edit right after a failure, high, and three code checks on it. */
test("the folder from all the cds before it: a probe in /tmp is a scratch file, a cd into a subfolder goes on from there", () => {
  assert.deepEqual(files("cd /tmp && mkdir -p probe && cd probe && cat > probe.mjs <<'EOF'\nx\nEOF\nnode probe.mjs"), []);
  assert.deepEqual(files("cd /srv && cd app && cat > t.ts <<EOF\nT\nEOF"), [["/srv/app/t.ts", "T\n", false]]);
  assert.deepEqual(files("cd tests; cd e2e && cat > a.spec.ts <<EOF\nA\nEOF"), [["/Users/me/p/tests/e2e/a.spec.ts", "A\n", false]]);
  assert.deepEqual(files("cd /tmp && cd /srv/app && cat > t.ts <<EOF\nT\nEOF"), [["/srv/app/t.ts", "T\n", false]], "the last cd absolute");
  assert.deepEqual(files("cd /srv && cat > a.ts <<EOF\nA\nEOF\ncd app && cat > b.ts <<EOF\nB\nEOF"), [
    ["/srv/a.ts", "A\n", false],
    ["/srv/app/b.ts", "B\n", false],
  ]);
  // with no folder known, the path as written from the cds
  assert.deepEqual(
    Lens.heredocWrites("cd shop && cd tests && cat > a.ts <<EOF\nA\nEOF", "").map((w) => w.file),
    ["shop/tests/a.ts"],
  );
});

test("pc-21: a probe written in /tmp after a red run is no edit right after the failure", () => {
  const ev = run([
    ...bash("r", "npx playwright test", "Running 2 tests using 1 worker\n  1 failed\n  1 passed (2.1s)\n"),
    ...bash("p", "cd /tmp && mkdir -p probe && cd probe && cat > probe.mjs <<'EOF'\nimport { chromium } from 'playwright';\nEOF\nnode probe.mjs", "[]"),
  ]);
  assert.ok(!ev.some((e) => e.kind === "write"));
  assert.equal(Lens.runChecks(ev, cfg).filter((f) => f.check === "fix_after_fail_without_triage").length, 0);
});

test("Import again: a session of IMPORT_GEN 37 with a here-document or an rm after a cd from the cd before it", () => {
  const s = (cmd, importGen = 37) => ({
    profile: "qa-ts",
    agent: "claude-code",
    importGen,
    events: [
      { seq: 0, kind: "user", text: "Go" },
      { seq: 1, kind: "run_other", tool: "Bash", cmd },
    ],
  });
  assert.equal(Lens.needsReimport(s("cd /tmp && cd probe && cat > probe.mjs <<'EOF'\nx\nEOF")), true);
  assert.equal(Lens.needsReimport(s("cd /tmp && cd probe && rm probe.mjs")), true);
  assert.equal(Lens.needsReimport(s("cd /tmp && cd probe && cat > probe.mjs <<'EOF'\nx\nEOF", Lens.IMPORT_GEN)), false);
  assert.equal(Lens.needsReimport(s("cd /tmp && cd /srv/app && cat > t.ts <<'EOF'\nx\nEOF")), false, "the last cd absolute: the same");
  assert.equal(Lens.needsReimport(s("cd ~/x && cd ~/shop && rm t.ts")), false, "from the home folder: the same");
  assert.equal(Lens.needsReimport(s("cd tests && cat > a.ts <<'EOF'\nx\nEOF")), false, "one cd: the same");
  assert.equal(Lens.needsReimport(s("cat > a.ts <<'EOF'\nx\nEOF\ncd a && cd b && ls")), false, "the cds after it");
});
