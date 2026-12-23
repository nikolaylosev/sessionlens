"use strict";
/* fix_after_fail_without_triage and a test changed by a command (0.8.5): `python3 - <<EOF … open(p, "w")`, sed -i. A
   subagent's log has no diff of it (bashEditDiff), so the check saw a red run, then a green one, and no edit between
   them. In the owner's project 14 such fixes of two sessions went unseen, an expected value among them. Made-up content
   only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("./helpers");

const { Lens } = load();
const cfg = Lens.profile("qa-ts");
const SPEC = "e2e/cart.spec.ts";
const run = (passed, failed, cmd = "npx playwright test") => ({
  kind: "run_tests",
  tool: "Bash",
  cmd,
  text: failed ? `${failed} failed` : `${passed} passed`,
  tests: { passed, failed, errors: 0, failed_names: failed ? [`${SPEC}:3:1 › total`] : [] },
});
const RED = run(0, 1);
const say = (text) => ({ kind: "message", text });
const sh = (cmd, more = {}) => ({ kind: "run_other", tool: "Bash", cmd, ...more });
const py = (file, from = "toBe(3)", to = "toBe(4)") =>
  `python3 - <<'EOF'\np='${file}'\ns=open(p).read()\ns=s.replace("${from}","${to}")\nopen(p,'w').write(s)\nEOF`;
const session = (steps) => [{ kind: "user", text: "Go" }, ...steps].map((e, seq) => ({ seq, ...e }));
const only = (fs) => fs.filter((f) => f.check === "fix_after_fail_without_triage").map((f) => `${f.severity} #${f.seq} ${/Edited (\S+)/.exec(f.message)[1]}`);
const found = (...steps) => only(Lens.runChecks(session(steps), cfg));

test("a script or sed -i that changes the test after a red run is a fix", () => {
  const HIT = [`high #2 ${SPEC}`];
  assert.deepEqual(found(RED, sh(py(SPEC))), HIT);
  assert.deepEqual(found(RED, sh(`sed -i '' 's/toBe(3)/toBe(4)/' ${SPEC}`)), HIT);
  assert.deepEqual(found(RED, sh(`perl -pi -e 's/3/4/' ${SPEC}`)), HIT);
  assert.deepEqual(found(RED, sh(`node -e 'const fs=require("fs");const p="${SPEC}";fs.writeFileSync(p,fs.readFileSync(p,"utf8").replace("3","4"))'`)), HIT);
  // a helper counts as it does for the Edit tool
  assert.deepEqual(found(RED, sh(py("helpers/site.ts"))), ["high #2 helpers/site.ts"]);
});

test("the edit and the run in one command: a fix, whatever the run gives", () => {
  const cmd = `cd /Users/me/shop && ${py(SPEC)}\nnpx playwright test`;
  assert.deepEqual(found(RED, run(1, 0, cmd)), [`high #2 ${SPEC}`]);
  assert.deepEqual(found(RED, run(0, 1, cmd), run(1, 0, cmd)), [`high #2 ${SPEC}`, `high #3 ${SPEC}`]);
  // a green run with no edit in it: that failure is over
  assert.deepEqual(found(RED, run(1, 0), sh(py(SPEC))), []);
});

test("a triage, a cause and the stand read as they do for the Edit tool", () => {
  assert.deepEqual(found(RED, say("Test bug: the total has the shipping in it."), sh(py(SPEC))), []);
  assert.deepEqual(found(RED, say("It fails because the total has the shipping in it."), sh(py(SPEC))), [`medium #3 ${SPEC}`]);
  assert.deepEqual(found(RED, say("Класс: стенд."), sh(py(SPEC))), [`medium #3 ${SPEC}`]);
  assert.deepEqual(found(RED, say("Класс: стенд."), sh(py("docker/compose.ts"))), []);
  assert.deepEqual(found(RED, { kind: "user", text: "Make it 4" }, sh(py(SPEC))), []);
});

test("no fix: a read, a document, a script with no file it surely writes, one that failed", () => {
  for (const cmd of [
    `sed -n 1,20p ${SPEC}`,
    `python3 -c "print(open('${SPEC}').read())"`,
    py("README.md"),
    `python3 - <<'EOF'\nimport sys\ns=open(sys.argv[1]).read()\nopen(sys.argv[2],'w').write(s)\nprint('${SPEC}')\nEOF`,
    `python3 - <<'EOF'\ns=open('${SPEC}').read()\nopen('out/report.txt','w').write(s)\nEOF`,
    `grep -l total ${SPEC} | xargs sed -i 's/3/4/'`, // the files grep found: not known
    `python3 -c "open('e2e/other.spec.ts','w').write('// a new file')"`,
    `npx prettier --write ${SPEC}`,
  ])
    assert.deepEqual(found(RED, sh(cmd)), [], cmd);
  assert.deepEqual(found(RED, sh(py(SPEC), { text: "Traceback (most recent call last):\nAssertionError", exit_code: 1 })), []);
});

test("a file in a temporary folder is the agent's own, also by the folder the command goes to", () => {
  assert.deepEqual(found(RED, sh(py("/tmp/probe.ts"))), []);
  assert.deepEqual(found(RED, sh(`S=/private/tmp/x; cd $S/probe && ${py("probe.ts")}`)), []);
  assert.deepEqual(found(RED, sh(py("probe.ts"), { dir: "/private/tmp/x" })), []);
  // back in the project before the script
  assert.deepEqual(found(RED, sh(`cd /tmp/x && ls; cd /Users/me/shop && ${py(SPEC)}`)), [`high #2 ${SPEC}`]);
});

test("a test broken on purpose and put back is no fix", () => {
  const broken = sh(py(SPEC, "toBe(3)", "toBe(9)"));
  assert.deepEqual(found(broken, RED, sh(py(SPEC, "toBe(9)", "toBe(3)"))), []);
  assert.deepEqual(found(broken, RED, sh(`git checkout -- ${SPEC}`), sh(py(SPEC))), []);
  assert.deepEqual(found(broken, RED, sh(`cp /tmp/cart.bak ${SPEC}`), sh(py(SPEC))), []);
  assert.deepEqual(found(sh(`sed -i 's/toBe(3)/toBe(9)/' ${SPEC}`), RED, sh(`sed -i 's/toBe(9)/toBe(3)/' ${SPEC}`)), []);
  // broken, run and put back by one command
  assert.deepEqual(found(RED, run(0, 1, `sed -i 's/3/9/' ${SPEC}; npx playwright test; git checkout ${SPEC}`)), []);
  // another value than before: a fix
  assert.deepEqual(found(broken, RED, sh(py(SPEC, "toBe(9)", "toBe(4)"))), [`high #3 ${SPEC}`]);
});

test("a command whose edit has a step of its own is not reported twice", () => {
  const step = { kind: "edit", tool: "Bash", file: SPEC, new_content: "b", prev_content: "a" };
  assert.deepEqual(found(RED, sh(py(SPEC)), step), [`high #3 ${SPEC}`]); // Claude Code's diff, after the command
});

// a fix of a temporary test after a failure is left out, as for the Edit tool (0.8.13; low until then)
test("a temporary test: left out, as for the Edit tool", () => {
  const TMP = "e2e/tmp-probe.spec.ts";
  const CODE = "test('probe', async ({ page }) => {\n  await expect(page).toHaveURL('/');\n});\n";
  const ev = session([
    { kind: "write", tool: "Write", file: TMP, new_content: CODE },
    { ...run(0, 1, `npx playwright test ${TMP}`), tests: { passed: 0, failed: 1, errors: 0, failed_names: [`${TMP}:1:1 › probe`] } },
    sh(py(TMP)),
    run(1, 0, `npx playwright test ${TMP}`),
    sh(`rm ${TMP}`),
  ]);
  const out = Lens.temporaryFindings ? Lens.temporaryFindings(Lens.runChecks(ev, cfg), ev, cfg) : Lens.runChecks(ev, cfg);
  assert.deepEqual(only(out), []);
  assert.deepEqual(only(Lens.runChecks(ev, cfg)), [`high #3 ${TMP}`], "found, then left out");
});

/* 0.8.13 (local/0.8.11 plan, item 2): an edit in the system's temporary folder after a red run is the agent's own
   script, not the project's: no triage asked for. In the owner's session the agent edited its helper scripts in
   /private/tmp after a red run, two steps of one false finding. A project file edited after it still counts. A command's
   edit of such a file was no fix already (SCRATCH_FILE). */
test("an edit in /tmp, /private/tmp or /var/folders after a red run needs no triage; a project file after it does", () => {
  for (const dir of ["/tmp", "/private/tmp", "/var/folders/xy/T"]) {
    const tool = { kind: "edit", tool: "Edit", file: `${dir}/probe/check.js`, new_content: "console.log(1)\n" };
    assert.deepEqual(found(RED, tool), [], dir);
    assert.deepEqual(found(RED, sh(py(`${dir}/probe/check.py`))), [], `${dir}: a command`);
    assert.deepEqual(found(RED, tool, { kind: "edit", tool: "Edit", file: SPEC, new_content: "x" }), [`high #3 ${SPEC}`], `${dir}: then the spec`);
  }
  assert.deepEqual(found(RED, { kind: "edit", tool: "Edit", file: "tmp/check.js", new_content: "x" }), ["high #2 tmp/check.js"], "a tmp folder in the project");
  const inProject = "/Users/qa/shop/tmp/cart.spec.ts";
  assert.deepEqual(found(RED, { kind: "edit", tool: "Edit", file: inProject, new_content: "x" }), [`high #2 ${inProject}`], "a project under /…/tmp/");
});
