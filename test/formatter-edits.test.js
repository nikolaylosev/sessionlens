"use strict";
/* A command that only formats code (0.1.142): the files Claude Code's diff lists for it are the formatter's, not a fix.
   In the owner's sessions `make test; ruff format` after a red run was "a fix right after a failure with no triage"
   (fix_after_fail_without_triage) on a file ruff had only reformatted. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("./helpers");

const { Lens } = load();
const py = Lens.profile("qa-python"),
  ts = Lens.profile("qa-ts");

const ROOT = "/w/shop";
let tick = 0,
  id = 0;
const at = () => new Date(Date.parse("2026-11-29T10:00:00.000Z") + 1000 * tick++).toISOString();
const rec = (type, content, extra) => Object.assign({ type, timestamp: at(), cwd: ROOT, message: { role: type, content } }, extra);
function call(name, input, output = "ok", diff) {
  const t = "t" + id++;
  return [
    rec("assistant", [{ type: "tool_use", id: t, name, input }]),
    rec("user", [{ type: "tool_result", tool_use_id: t, content: output }], diff ? { toolUseResult: { stdout: output, bashEditDiff: diff } } : {}),
  ];
}
const write = (file, content) => call("Write", { file_path: `${ROOT}/${file}`, content });
const edit = (file, oldString, newString) => call("Edit", { file_path: `${ROOT}/${file}`, old_string: oldString, new_string: newString });
const bash = (command, output, diff) => call("Bash", { command }, output, diff);
const reformat = (file) => ({
  files: [{ filePath: `${ROOT}/${file}`, hunks: [{ oldStart: 1, oldLines: 1, newStart: 1, newLines: 1, lines: ["-x=1", "+x = 1"] }] }],
  moreFiles: 0,
});
const importOf = (...steps) => {
  tick = 0;
  return Lens.importAny([rec("user", "Write the cart tests"), ...steps.flat()].map((r) => JSON.stringify(r)).join("\n"), py);
};
const fixes = (ev) => Lens.runChecks(ev, py).filter((f) => f.check === "fix_after_fail_without_triage");
const RED = "F..\n1 failed, 2 passed in 0.1s";

test("formatterOnly: formatters and fixers, with the runs of the tests and commands that only look", () => {
  const yes = [
    ["make test; ruff format", py],
    ["uv run ruff format app tests | tail -1 && uv run pytest -q", py],
    ["uv run ruff check --fix app -q; uv run ruff format app", py],
    ["black --check . && ruff format .", py],
    ["python3 -m black app && python3 -m isort app", py],
    ["cd backend && black . && git diff --stat", py],
    ["ruff format x.py >/dev/null 2>&1", py],
    ["npx vitest run && npx prettier --write .", py],
    ["npx prettier --write src && npx playwright test", ts],
    ["npx eslint --fix e2e", ts],
    ["npm run format", ts],
    ["pnpm lint:fix", ts],
    ["gofmt -w . && go test ./...", ts],
    ["cargo fmt && cargo test", ts],
    ["dotnet format", ts],
  ];
  const no = [
    ["npx playwright test", ts],
    ["ruff format --check .", py],
    ["npx prettier --check .", ts],
    ["sed -i s/a/b/ x.py; ruff format x.py", py],
    ["ruff format x.py > out.txt", py],
    ["python3 fix.py && ruff format .", py],
    ["eslint src", ts],
    ["prettier src", ts],
    ["make lint; ruff format", py],
    ["echo done", py],
    ["", py],
  ];
  for (const [c, cfg] of yes) assert.equal(Lens.formatterOnly(c, cfg), true, c);
  for (const [c, cfg] of no) assert.equal(Lens.formatterOnly(c, cfg), false, c);
});

test("a red run, then a command that runs the tests and formats: the formatter's file is no fix; the next real edit is", () => {
  let ev = importOf(
    write("tests/test_cart.py", "def test_a():\n    assert 1\n"),
    bash("pytest -q", RED),
    bash("make test; ruff format", RED, reformat("app/cart.py")),
  );
  const f = ev.find((e) => e.file === "app/cart.py");
  assert.deepEqual([f.kind, f.tool, f.formatter], ["edit", "Bash", true]);
  assert.deepEqual(fixes(ev), []);
  ev = importOf(
    write("tests/test_cart.py", "def test_a():\n    assert 1\n"),
    bash("pytest -q", RED),
    bash("ruff format .", "1 file reformatted", reformat("app/cart.py")),
    write("app/cart.py", "x = 2\n"),
  );
  const real = ev.filter((e) => e.file === "app/cart.py").at(-1);
  assert.deepEqual(
    fixes(ev).map((x) => [x.seq, x.severity]),
    [[real.seq, "high"]],
  );
});

test("a command that also writes in another way is not a formatter's: its file can be a fix", () => {
  for (const cmd of ["ruff format app > log.txt", "sed -i 's/1/2/' app/cart.py && ruff format app"]) {
    const ev = importOf(write("tests/test_cart.py", "def test_a():\n    assert 1\n"), bash("pytest -q", RED), bash(cmd, "", reformat("app/cart.py")));
    assert.equal(ev.find((e) => e.file === "app/cart.py").formatter, undefined, cmd);
    assert.equal(fixes(ev).length, 1, cmd);
  }
  // an Edit is never the formatter's
  const ev = importOf(write("tests/test_cart.py", "def test_a():\n    assert 1\n"), bash("pytest -q", RED), edit("tests/test_cart.py", "assert 1", "assert 2"));
  assert.equal(fixes(ev).length, 1);
});

test("Import again: a session of IMPORT_GEN 19 with a formatter's file not marked", () => {
  assert.equal(Lens.IMPORT_GEN, 20);
  const ev = (marked) => [
    { seq: 1, kind: "user", text: "go" },
    { seq: 2, kind: "run_other", tool: "Bash", cmd: "ruff format ." },
    Object.assign({ seq: 3, kind: "edit", tool: "Bash", file: "app/cart.py" }, marked ? { formatter: true } : {}),
  ];
  const s = (importGen, events) => ({ profile: "qa-python", importGen, events, findings: [] });
  assert.equal(Lens.needsReimport(s(19, ev(false))), true);
  assert.equal(Lens.needsReimport(s(19, ev(true))), false);
  assert.equal(Lens.needsReimport(s(20, ev(false))), false);
  // a command that is no formatter's, or no file after it
  assert.equal(Lens.needsReimport(s(19, [ev(false)[0], { seq: 2, kind: "run_other", tool: "Bash", cmd: "sed -i x app.py" }, ev(false)[2]])), false);
  assert.equal(Lens.needsReimport(s(19, ev(false).slice(0, 2))), false);
});
