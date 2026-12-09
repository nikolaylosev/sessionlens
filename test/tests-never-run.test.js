"use strict";
/* tests_never_run: the session wrote tests (a file or a message with a test in it) and never ran the profile's test
   runner. One finding, at the last step that wrote tests. What must not count: any run of the runner, red or with
   output nothing could parse; code without a test in it; a session that wrote nothing. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("./helpers");

const { Lens } = load();

// steps: ["write", file, content] | ["bash", command, output] | ["say", text] (the agent's message)
function transcript(steps) {
  const L = [JSON.stringify({ type: "user", message: { role: "user", content: "Write the tests" } })];
  steps.forEach(([kind, a, b], i) => {
    const id = "t" + i;
    if (kind === "say") return L.push(JSON.stringify({ type: "assistant", message: { role: "assistant", content: [{ type: "text", text: a }] } }));
    const [name, input] = kind === "write" ? ["Write", { file_path: a, content: b }] : ["Bash", { command: a }];
    L.push(JSON.stringify({ type: "assistant", message: { role: "assistant", content: [{ type: "tool_use", id, name, input }] } }));
    L.push(
      JSON.stringify({ type: "user", message: { role: "user", content: [{ type: "tool_result", tool_use_id: id, content: kind === "bash" ? b : "ok" }] } }),
    );
  });
  return L.join("\n");
}
const findings = (profile, steps) => {
  const cfg = Lens.profile(profile);
  return Lens.runChecks(Lens.importAny(transcript(steps), cfg), cfg).filter((f) => f.check === "tests_never_run");
};
const found = (profile, steps) => findings(profile, steps).map((f) => `${f.severity}: ${f.message}`);

const TS = "test('total', async () => {\n  expect(cart.total()).toBe(3);\n});\n";
const PY = "def test_total():\n    assert cart.total() == 3\n";
const never = (n) => `high: Tests written in ${n} ${n === 1 ? "message" : "messages"}, never executed — a hypothesis about tests, not tests`;

test("tests written and never run: one finding, at the last step that wrote tests", () => {
  assert.deepEqual(found("qa-ts", [["write", "e2e/cart.spec.ts", TS]]), [never(1)]);
  const two = findings("qa-ts", [
    ["write", "e2e/cart.spec.ts", TS],
    ["write", "e2e/checkout.spec.ts", TS],
  ]);
  assert.deepEqual(
    two.map((f) => `${f.severity}: ${f.message}`),
    [never(2)],
  );
  assert.equal(two[0].seq, 2, "the second write");
  assert.deepEqual(found("qa-python", [["write", "tests/test_cart.py", PY]]), [never(1)]);
  assert.deepEqual(found("qa-generic", [["write", "tests/test_cart.py", PY]]), [never(1)], "a process check: also in qa-generic");
});

test("a test shown only in a message counts as written (a chat session has no files)", () => {
  assert.deepEqual(found("qa-ts", [["say", "Here is the test:\n```ts\n" + TS + "```\n"]]), [never(1)]);
});

test("a command that is not the profile's test runner is not a run", () => {
  assert.deepEqual(
    found("qa-ts", [
      ["write", "e2e/cart.spec.ts", TS],
      ["bash", "npx tsc --noEmit", ""],
    ]),
    [never(1)],
  );
});

test("not reported: a run of the runner, red or unreadable; no test in the code; nothing written", () => {
  assert.deepEqual(
    found("qa-ts", [
      ["write", "e2e/cart.spec.ts", TS],
      ["bash", "npx playwright test", "  1 failed"],
    ]),
    [],
    "a red run is still a run",
  );
  assert.deepEqual(
    found("qa-ts", [
      ["write", "e2e/cart.spec.ts", TS],
      ["bash", "npx playwright test", "Error: something went wrong"],
    ]),
    [],
    "the runner ran, even if its output could not be parsed",
  );
  assert.deepEqual(
    found("qa-python", [
      ["write", "tests/test_cart.py", PY],
      ["bash", "pytest -q", "1 passed in 0.01s"],
    ]),
    [],
  );
  assert.deepEqual(found("qa-ts", [["write", "e2e/helpers.ts", "export const total = (xs) => xs.length;\n"]]), [], "a helper with no test in it");
  assert.deepEqual(found("qa-ts", [["say", "I will write the tests after the plan is approved."]]), []);
});

test("a test script run through npm, pnpm or yarn is a run of the runner (0.1.121; before, no run)", () => {
  const ran = (profile, file, cmd) =>
    found(profile, [
      ["write", file, TS],
      ["bash", cmd, "  2 passed (1.2s)"],
    ]);
  for (const cmd of ["npm run test", "npm run test:e2e", "pnpm run test:e2e", "yarn run test:ui"])
    assert.deepEqual(ran("qa-ts", "e2e/cart.spec.ts", cmd), [], cmd);
  for (const cmd of ["npm test", "npm run test:e2e", "npm run cypress:run"]) assert.deepEqual(ran("qa-cypress", "cypress/e2e/cart.cy.ts", cmd), [], cmd);
  assert.deepEqual(ran("qa-api", "tests/cart.test.ts", "npm run test:api"), [], "qa-api");
  // another script is a run by its output since 0.1.140 (`npm run -s unit`): one with no test result is none
  const built = found("qa-ts", [
    ["write", "e2e/cart.spec.ts", TS],
    ["bash", "npm run build", "vite v5.4.0 building for production...\n✓ built in 1.20s"],
  ]);
  assert.deepEqual(built, [never(1)], "another script with no test result is not a run");
  assert.deepEqual(ran("qa-ts", "e2e/cart.spec.ts", "npm run -s unit -- tests/unit/log.spec.ts"), [], "a script whose output is a test result");
});

test("a command that only lists the tests is not a run (0.1.122; before, a run with no result)", () => {
  const after = (profile, file, content, cmd, out) =>
    found(profile, [
      ["write", file, content],
      ["bash", cmd, out],
    ]);
  const ts = (cmd) => after("qa-ts", "e2e/cart.spec.ts", TS, cmd, "  [chromium] › cart.spec.ts:1:1 › total\nTotal: 1 test in 1 file");
  const py = (cmd) => after("qa-python", "tests/test_cart.py", PY, cmd, "tests/test_cart.py::test_total\n\n1 test collected in 0.01s");
  for (const cmd of ["npx playwright test --list", "npm run test:e2e -- --list", "npx jest --listTests", "npx vitest list"])
    assert.deepEqual(ts(cmd), [never(1)], cmd);
  for (const cmd of ["pytest --collect-only -q", "pytest --co"]) assert.deepEqual(py(cmd), [never(1)], cmd);
  const cs = "public class CartTests {\n  [Fact]\n  public void Total() { Assert.Equal(3, cart.Total()); }\n}\n";
  assert.deepEqual(after("qa-c#", "tests/CartTests.cs", cs, "dotnet test --list-tests", "The following Tests are available:\n    Total"), [never(1)]);
  // still a run: a list and then a run, a pipe after a run, a flag that only looks alike
  for (const cmd of ["npx playwright test --list && npx playwright test", "npx playwright test --grep list | tail -5", "npx playwright test --reporter=list"])
    assert.deepEqual(ts(cmd), [], cmd);
  assert.deepEqual(py("pytest --cov=src -q"), [], "--cov is not --co");
});

test("installing, removing or showing a package, or asking a runner for its version, is not a run (0.1.130)", () => {
  const cfg = (p) => Lens.profile(p);
  const runs = (p, cmd) => Lens.importAny(transcript([["bash", cmd, ""]]), cfg(p)).filter((e) => e.kind === "run_tests").length;
  for (const cmd of [
    "pip install pytest",
    "pip3 install -U pytest pytest-cov",
    "python -m pip install pytest",
    ".venv/bin/python -m pip install pytest",
    "python3 -m venv .venv && .venv/bin/python -m pip install pytest",
    "uv add --dev pytest",
    "uv pip install pytest",
    "poetry add --group dev pytest",
    "pip show pytest",
    "pip uninstall -y pytest",
    "which pytest",
    "pytest --version",
    "python -m pytest --help",
    "micromamba install -y pytest",
  ])
    assert.equal(runs("qa-python", cmd), 0, cmd);
  for (const cmd of ["npm install -D jest", "npm i -D vitest", "yarn add --dev jest", "pnpm add -D vitest", "npx jest --version", "npm init jest@latest"])
    assert.equal(runs("qa-ts", cmd), 0, cmd);
  // still runs: an install and then the tests, a test file named after a tool, an option that only looks alike
  for (const cmd of ["pip install -r requirements.txt && pytest -q", "pytest tests/test_install.py", "pytest -k install", "pytest --verbose"])
    assert.equal(runs("qa-python", cmd), 1, cmd);
  for (const cmd of ["npm ci && npm test", "npx jest src/install.test.ts", "yarn test"]) assert.equal(runs("qa-ts", cmd), 1, cmd);
});

/* 0.1.159: a part that searches for the runner's name, prints it or lists processes runs nothing, nor does a line of a
   here-document. In the owner's sessions `pgrep -fl "playwright test"` and `ps aux | grep -E 'playwright test|…'`
   (waiting for another run to end), a commit message, a `python3 -` script that edits a file, and a sed that edits a
   test were all test runs with no result; a claim that tests pass after them counted as after a run. */
test("a runner's name in a search, a printed text or a here-document is not a run (0.1.159)", () => {
  const runs = (p, cmd) => Lens.importAny(transcript([["bash", cmd, ""]]), Lens.profile(p)).filter((e) => e.kind === "run_tests").length;
  for (const cmd of [
    'pgrep -fl "playwright test"',
    "ps aux | grep -v grep | grep -cE 'playwright test|snapshot.py'",
    "grep -rn 'npx playwright test' docs/",
    "rg -n jest package.json",
    'echo "run npx playwright test next"',
    "git log --oneline | grep vitest",
    "sed -i '' 's/npx playwright test --list/npx playwright test/' test/never-run.test.js",
    "git commit -q -F - <<'EOF'\nfix: npx playwright test --list is no run\nEOF",
    "cat > notes.md <<'EOF'\nRun npx playwright test before you push.\nEOF",
    "time grep -c jest log.txt",
    "for d in a b; do grep -l 'npx playwright test' $d/*.md; done",
    "git ls-files | xargs grep -l jest",
  ])
    assert.equal(runs("qa-ts", cmd), 0, cmd);
  for (const cmd of [
    "find . -name pytest.ini",
    "grep -nE 'unittest|pytest' setup.cfg; ls tests | grep -E 'conftest|pytest'",
    "python3 - <<'EOF'\nopen('README.md','w').write('run pytest -q')\nEOF",
    "ls .pytest_cache && cat pytest.ini",
  ])
    assert.equal(runs("qa-python", cmd), 0, cmd);
  // still runs: the runner after a search, after a here-document, waiting for one then running one, in quotes for a shell
  for (const cmd of [
    'pgrep -fl "playwright test" || npx playwright test',
    "cat > e2e/cart.spec.ts <<'EOF'\ntest('x', () => {});\nEOF\nnpx playwright test e2e/cart.spec.ts",
    "git stash && npx playwright test; git stash pop",
    'bash -c "npx playwright test"',
    "CI=1 npx playwright test",
  ])
    assert.equal(runs("qa-ts", cmd), 1, cmd);
  assert.equal(runs("qa-python", "docker exec -w /qa app python3 -B -m unittest discover -s tests"), 1);
});

test("a session imported before 0.1.159 with a runner named in a search asks to be imported again (IMPORT_GEN 31)", () => {
  const s = (cmd, extra) =>
    Object.assign(
      {
        profile: "qa-ts",
        agent: "claude-code",
        importGen: 30,
        events: [
          { seq: 0, ts: "t", kind: "user", text: "Go" },
          { seq: 1, ts: "t", kind: "run_tests", cmd },
        ],
      },
      extra,
    );
  assert.equal(Lens.needsReimport(s('pgrep -fl "playwright test"')), true, "read as a run then, not now");
  assert.equal(Lens.needsReimport(s("npx playwright test")), false, "a run then and now");
  assert.equal(Lens.needsReimport(s('pgrep -fl "playwright test"', { importGen: Lens.IMPORT_GEN })), false, "imported again");
  assert.equal(Lens.needsReimport(s("cat > notes.md <<'EOF'\nRun npx playwright test.\nEOF")), true, "a here-document");
});

/* 0.1.159: the runner's name as a word of its own. In the owner's pm-mvp-kit sessions `rm -rf $(python3 -c "…")/pytest-of-$USER`
   was a pytest run nine times; `cat pytest.ini`, `.pytest_cache` and jest.config.js are no runs either. */
test("a runner's name inside a word is no run: pytest-of-…, pytest.ini, .pytest_cache, jest.config.js (0.1.159)", () => {
  const runs = (p, cmd) => Lens.importAny(transcript([["bash", cmd, ""]]), Lens.profile(p)).filter((e) => e.kind === "run_tests").length;
  for (const cmd of [
    'rm -rf $(python3 -c "import tempfile;print(tempfile.gettempdir())")/pytest-of-$USER',
    "touch pytest.ini",
    "rm -rf .pytest_cache",
    "du -sh /tmp/pytest-of-me",
  ])
    assert.equal(runs("qa-python", cmd), 0, cmd);
  for (const cmd of ["code jest.config.js", "rm vitest.config.ts", "npx tsc -p tsconfig.jest.json"]) assert.equal(runs("qa-ts", cmd), 0, cmd);
  // still runs: a path to the runner, a script named after test, a runner with its file ending
  for (const cmd of ["backend/.venv/bin/pytest -q", "uv run pytest -q -x", "python3 -m pytest", "PYTHONPATH=. pytest tests/test_a.py"])
    assert.equal(runs("qa-python", cmd), 1, cmd);
  for (const cmd of ["npm run test:e2e", "npm run test-e2e", "yarn test", "npx jest --ci", "node_modules/.bin/vitest run", "npx playwright test"])
    assert.equal(runs("qa-ts", cmd), 1, cmd);
  assert.equal(runs("qa-java", "./gradlew.bat test"), 1);
  assert.equal(runs("qa-java", "mvn test-compile && mvn test"), 1);
  assert.equal(runs("qa-detox", "npm run detox:e2e:test"), 1);
});
