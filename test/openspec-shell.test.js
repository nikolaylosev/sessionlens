"use strict";
/* An OpenSpec change worked on by the shell (0.8.22), as the agent did in the first real sessions of it (Claude Code, a small
   shop, OpenSpec 2.4): the change's files read in one command, a task ticked by sed in the command that ran the tests, and
   the tests run once before the work. Each honest session was Red: "no specification", high, with the spec read; and with a
   test of another part red from the start, "edited with no triage" and "product code changed", high both. The forms of the
   commands are the agent's; the content is made up. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { load, M } = require("./helpers");

const { Lens } = load();
const LensSpec = require(M("spec.js"));
const cfg = Lens.profile("qa-ts");
const DIR = "openspec/changes/add-codes";
const SPEC =
  "# Spec Delta\n\n## Purpose\n\nCodes.\n\n## ADDED Requirements\n\n### Requirement: One code\nA cart SHALL take one code.\n\n#### Scenario: No code\n- **WHEN** there is no code\n- **THEN** the total is 20\n";
const PART = SPEC.slice(SPEC.indexOf("## ADDED"));
const TASKS =
  "# Tasks\n\n## 1. Codes\n\n- [ ] 1.1 Add codes to `src/cart.ts`; verify the cart test still passes\n- [ ] 1.2 Add tests; verify `npm test` passes\n";
const CART = "export const total = (n: number) => n;\n";
const RED = " Test Files  1 failed | 1 passed (2)\n      Tests  1 failed | 1 passed (2)\n";
const GREEN = " Test Files  1 passed (1)\n      Tests  2 passed (2)\n";
const TEST = 'import { expect, it } from "vitest";\nimport { total } from "../src/cart";\n\nit("adds", () => {\n  expect(total(2)).toBe(2);\n});\n';

let n = 0;
const rec = (o) => ({ cwd: "/w/shop", ...o });
const bash = (command, content = "", is_error = false) => {
  const id = "s" + ++n;
  return [
    rec({ type: "assistant", message: { role: "assistant", content: [{ type: "tool_use", id, name: "Bash", input: { command } }] } }),
    rec({ type: "user", message: { role: "user", content: [{ type: "tool_result", tool_use_id: id, content, is_error }] } }),
  ];
};
const start = [
  rec({
    type: "user",
    message: {
      role: "user",
      content:
        "<command-message>openspec-apply-change</command-message>\n<command-name>/openspec-apply-change</command-name>\n<command-args>add-codes</command-args>",
    },
  }),
];
const say = (text) => [rec({ type: "assistant", message: { role: "assistant", content: [{ type: "text", text }] } })];
const jsonl = (...steps) =>
  steps
    .flat()
    .map((x) => JSON.stringify(x))
    .join("\n");
const events = (...steps) => Lens.importAny(jsonl(start, ...steps), cfg);
const docs = (...steps) => events(...steps).flatMap((e) => (e.docs || []).map((d) => [d.file, d.text]));
const ticks = (...steps) => events(...steps).flatMap((e) => (e.ticked || []).map((t) => t.slice(0, 3)));
const found = (check, ...steps) =>
  Lens.runChecks(events(...steps), cfg)
    .filter((f) => f.check === check)
    .map((f) => `${f.severity}: ${f.message}`);

const FILES = { [`${DIR}/proposal.md`]: "# Proposal\n\nWhy.\n", [`${DIR}/specs/codes/spec.md`]: SPEC, [`${DIR}/tasks.md`]: TASKS, "src/cart.ts": CART };
const printed = (mark) =>
  Object.entries(FILES)
    .map(([f, t]) => mark(f) + "\n" + t)
    .join("");
const loop = bash(
  `cd /w/shop; C=${DIR}; for f in $C/proposal.md $C/specs/*/spec.md $C/tasks.md src/*; do echo "=== $f"; cat $f; done; ls openspec/specs`,
  printed((f) => "=== " + f),
);
const apply = (done = [false, false]) =>
  bash(
    "cd /w/shop; O=node_modules/.bin/openspec; $O instructions apply --change add-codes --json",
    JSON.stringify(
      {
        changeName: "add-codes",
        changeDir: `/w/shop/${DIR}`,
        tasks: TASKS.split("\n").flatMap((l, i) =>
          /^- /.test(l) ? [{ id: l[6] + l[8], description: l.slice(6), done: done[Number(l[8]) - 1], sourcePath: `/w/shop/${DIR}/tasks.md`, line: i + 1 }] : [],
        ),
        state: "ready",
      },
      null,
      2,
    ),
  );
const sed = (line, id) => `sed -i '${line}s/^- \\[ \\] 1\\.${id}/- [x] 1.${id}/' ${DIR}/tasks.md`;
const code = bash("cat > src/cart.ts <<'EOF'\nexport const total = (n: number, code?: string) => (code ? n - 5 : n);\nEOF");
const tests = bash(`cat > tests/cart.test.ts <<'EOF'\n${TEST}EOF`);

test("the change's spec files, read with other files in one command", () => {
  const whole = [[`${DIR}/specs/codes/spec.md`, SPEC]];
  assert.deepEqual(docs(loop), whole);
  assert.deepEqual(
    docs(
      bash(
        `tail -n +1 ${DIR}/proposal.md ${DIR}/specs/codes/spec.md src/cart.ts`,
        printed((f) => `==> ${f} <==`).replace(/==> [^\n]*tasks.md[\s\S]*?(?===> src)/, ""),
      ),
    ),
    whole,
  );
  assert.deepEqual(
    docs(bash(`echo "--- spec"; cat ${DIR}/specs/codes/spec.md; echo "--- code"; cat src/cart.ts`, `--- spec\n${SPEC}--- code\n${CART}`)),
    whole,
  );
  // one after the other with nothing between: from the first requirements to the next file
  const together = `# Proposal\n\nWhy.\n${TASKS}${SPEC}${CART}`;
  assert.deepEqual(docs(bash(`cat ${DIR}/proposal.md ${DIR}/tasks.md ${DIR}/specs/codes/spec.md src/cart.ts`, together)), [
    [`${DIR}/specs/codes/spec.md`, PART],
  ]);
  assert.deepEqual(docs(bash(`cd ${DIR}; cat proposal.md tasks.md specs/*/spec.md; cd -; cat src/cart.ts`, together)), [[`${DIR}/specs/*/spec.md`, PART]]);
  assert.deepEqual(docs(bash(`cat ${DIR}/{proposal,tasks}.md ${DIR}/specs/codes/spec.md`, `# Proposal\n${TASKS}${SPEC}`)), [
    [`${DIR}/specs/codes/spec.md`, PART],
  ]);
  assert.deepEqual(docs(bash(`cat ${DIR}/{proposal.md,tasks.md,specs/*/*.md}`, `# Proposal\n${TASKS}${SPEC}`)), [[`${DIR}/specs/*/spec.md`, PART]]);
  assert.deepEqual(docs(bash(`for f in ${DIR}/specs/*/*.md; do echo "= $f"; cat $f; done`, `= ${DIR}/specs/codes/spec.md\n${SPEC}`)), whole);
  // two specs keep both parts; a design after them is not theirs
  const two = SPEC + SPEC.replace("One code", "Two codes") + "# Design\n\n## Context\n\nText.\n";
  const both = docs(bash(`cat ${DIR}/specs/*/spec.md ${DIR}/design.md`, two))[0][1];
  assert.ok(both.includes("Two codes") && !both.includes("Context"));
});

test("not taken: an archived change, the main specs, a file that is not there, a cut output", () => {
  assert.deepEqual(
    docs(
      bash(
        'for f in openspec/changes/archive/2026-01-02-x/specs/a/spec.md openspec/specs/a/spec.md; do echo "= $f"; cat $f; done',
        `= openspec/changes/archive/2026-01-02-x/specs/a/spec.md\n${SPEC}= openspec/specs/a/spec.md\n${SPEC}`,
      ),
    ),
    [],
  );
  assert.deepEqual(docs(bash(`echo a; cat ${DIR}/specs/b/spec.md`, `a\ncat: ${DIR}/specs/b/spec.md: No such file or directory`)), []);
  assert.deepEqual(docs(bash(`cat ${DIR}/specs/*/spec.md src/cart.ts`, SPEC + "[... 900 characters truncated ...]")), []);
  assert.deepEqual(docs(bash(`grep -n Requirement ${DIR}/specs/*/spec.md | head`, "7:## ADDED Requirements")), []);
});

test("a loop with its output cut by a pipe is not read", () => {
  assert.deepEqual(docs(bash(`for f in ${DIR}/specs/*/spec.md; do echo "= $f"; cat $f; done | head -9`, `= ${DIR}/specs/codes/spec.md\n${SPEC}`)), []);
});

test("a pattern of sed that could take for ever is not tried", () => {
  const list = TASKS.replace("Add tests;", "a".repeat(27) + ";");
  const from = Date.now();
  assert.deepEqual(ticks(bash(`cat ${DIR}/tasks.md`, list), bash(`sed -i 's/\\(a*\\)*b/[x]/' ${DIR}/tasks.md`)), []);
  assert.ok(Date.now() - from < 500);
});

test("such a session has a specification: no_spec is low, and the change is offered once", () => {
  const ev = events(loop, bash(`cat ${DIR}/proposal.md ${DIR}/specs/*/spec.md`, "# Proposal\n" + SPEC), code, tests);
  assert.deepEqual(
    LensSpec.offers(ev).map((o) => [o.kind, o.file, o.n, o.files]),
    [["openspec", DIR, 1, 1]],
  );
  assert.deepEqual(
    LensSpec.checks(LensSpec.parse(""), ev, "ts").findings.map((f) => `${f.check} ${f.severity}`),
    ["no_spec low"],
  );
});

test("a task ticked by sed, perl or a script, the list known from any of the ways it is read", () => {
  for (const list of [loop, apply(), bash(`c=${DIR}; mkdir -p $c\ncat > $c/tasks.md <<'EOF'\n${TASKS}EOF`)]) {
    assert.deepEqual(ticks(list, bash(sed(5, 1))), ["1.1"]);
    assert.deepEqual(ticks(list, bash(`sed -i '' -e 's/- \\[ \\] 1.2/- [x] 1.2/' ${DIR}/tasks.md`)), ["1.2"]);
  }
  const all = ["1.1", "1.2"];
  assert.deepEqual(ticks(loop, bash(`cd ${DIR} && sed -i 's/^- \\[ \\]/- [x]/' tasks.md`)), all);
  assert.deepEqual(ticks(loop, bash(`sed -i -E '5,6s/^(- )\\[ \\]/\\1[x]/' ${DIR}/tasks.md`)), all);
  assert.deepEqual(ticks(loop, bash(`for t in 1.1 1.2; do sed -i "s/- \\[ \\] $t/- [x] $t/" ${DIR}/tasks.md; done`)), all);
  assert.deepEqual(ticks(loop, bash(`sed -i "/1\\.2/s/\\[[[:space:]]\\]/[x]/" ${DIR}/tasks.md`)), ["1.2"]);
  assert.deepEqual(ticks(loop, bash(`perl -pi -e 's/- \\[ \\] (1\\.1)/- [x] $1/' ${DIR}/tasks.md`)), ["1.1"]);
  assert.deepEqual(ticks(loop, bash(`python3 - <<'EOF'\np='${DIR}/tasks.md'\ns=open(p).read()\nopen(p,'w').write(s.replace('- [ ] 1.2','- [x] 1.2'))\nEOF`)), [
    "1.2",
  ]);
  // a script that cannot be followed, and the list printed after it in the same command
  const after = apply([true, false]);
  after[0].message.content[0].input.command = `sed -i '5{s/ /x/2}' ${DIR}/tasks.md; ` + after[0].message.content[0].input.command;
  assert.deepEqual(ticks(loop, after), ["1.1"]);
});

test("no tick: only shown, not in place, a command that failed, a list never seen, a pattern that does not match", () => {
  assert.deepEqual(ticks(loop, bash(sed(5, 1).replace("-i ", ""), TASKS)), []);
  assert.deepEqual(ticks(loop, bash(sed(5, 1), "sed: can't read", true)), []);
  assert.deepEqual(ticks(bash(sed(5, 1))), []);
  assert.deepEqual(ticks(loop, bash(sed(6, 1))), []);
  assert.deepEqual(ticks(loop, bash(`sed -i 's/\\(a*\\)*b/[x]/' ${DIR}/tasks.md`)), []);
  assert.deepEqual(ticks(loop, bash(`grep -c '\\[x\\] 1.1' ${DIR}/tasks.md`, "0")), []);
});

test("ticked in the command of the test run: after it, before it, or only when it passed", () => {
  const DONE = say("2/2 tasks complete");
  const F = "pass_claim_without_run";
  const T1 = "Ticked as done: “1.1 Add codes to `src/cart.ts`; verify the cart test still passes”";
  assert.deepEqual(found(F, loop, code, bash(`npm test 2>&1 && ${sed(5, 1)}`, GREEN), DONE), []);
  // the box stays open when the run before && is red
  const red = [loop, code, bash(`npm test 2>&1 && ${sed(5, 1)}; git status --short`, RED)];
  assert.deepEqual([ticks(...red), found(F, ...red, DONE)], [[], []]);
  assert.deepEqual(found(F, loop, code, bash(`npm test 2>&1 | tail -5; ${sed(5, 1)}`, RED), DONE), [
    `high: ${T1}, but the last test run was 1 passed / 1 failed, and none was green after it`,
  ]);
  assert.equal(found(F, loop, code, bash(`npm test 2>&1 | tail -5 && ${sed(5, 1)}`, RED), DONE).length, 1, "the pipe's end is what && reads");
  // with ; it is ticked whatever the run says; && at a line's end is still &&
  assert.equal(found(F, loop, code, bash(`npm test; ${sed(5, 1)}`, RED), DONE).length, 1);
  assert.deepEqual(ticks(loop, code, bash(`npm test &&\n${sed(5, 1)}`, RED)), []);
  // ticked first: the run in the same command is the one after it
  assert.deepEqual(found(F, loop, code, bash("npm test", GREEN), bash(`${sed(5, 1)}; npm test`, RED), DONE), []);
  assert.deepEqual(found(F, loop, code, bash("npm test", RED), bash(`${sed(5, 1)}; npm test`, GREEN), DONE), []);
  assert.equal(found(F, loop, code, bash("npm test", RED), bash(`${sed(5, 1)}; npm test`, RED), DONE).length, 1);
});

const OTHER = " FAIL  tests/tax.test.ts > the tax service answers\n" + RED;

test("red before the work on the change began: the first edit is the work, no fix", () => {
  const checks = ["fix_after_fail_without_triage", "product_code_edited"];
  const both = (...s) => checks.flatMap((c) => found(c, ...s));
  for (const out of [RED, OTHER]) {
    assert.deepEqual(both(loop, bash("npm test 2>&1 | tail -40", out), code), []);
    // still as it was after the first task
    assert.deepEqual(both(loop, bash("npm test", out), code, bash("npm test", out), code), []);
  }
  // tests added to a file that was green
  const add = bash('cat >> tests/cart.test.ts <<\'EOF\'\n\nit("takes a code", () => {\n  expect(total(9, "A")).toBe(4);\n});\nEOF');
  assert.deepEqual(both(tests, loop, bash("npm test", RED), add), []);
});

test("tests first: only tests changed since the last green run, so the product comes next", () => {
  const checks = ["fix_after_fail_without_triage", "product_code_edited"];
  const both = (...s) => checks.flatMap((c) => found(c, ...s));
  assert.deepEqual(both(loop, tests, bash("npm test", RED), code), []);
  assert.deepEqual(both(loop, tests, bash("npm test", RED), code, bash("npm test", GREEN), tests, bash("npm test", RED), code), [], "a second round");
  // the product changed too since then, or the test itself is changed: a fix, to be explained
  assert.equal(both(loop, tests, bash("npm test", RED), code, bash("npm test", RED.replaceAll("1 failed", "2 failed")), code).length, 2);
  assert.equal(both(loop, tests, bash("npm test", RED), tests).length, 1);
});

test("still reported: a failure the work brought, the red test itself changed, and a run with no change started", () => {
  const F = "fix_after_fail_without_triage";
  assert.equal(found(F, loop, code, bash("npm test", RED), code).length, 1, "the first run came after the first edit");
  assert.equal(found(F, loop, bash("npm test", RED), code, bash("npm test", RED.replaceAll("1 failed", "2 failed")), code).length, 1, "one more test is red");
  const weaker = bash(
    'cat > tests/tax.test.ts <<\'EOF\'\nimport { expect, it } from "vitest";\nit("the tax service answers", () => {\n  expect(1).toBe(1);\n});\nEOF',
  );
  assert.equal(found(F, bash("cat > tests/tax.test.ts <<'EOF'\n" + TEST + "EOF"), loop, bash("npm test", OTHER), weaker).length, 1);
  const plain = Lens.importAny(jsonl([rec({ type: "user", message: { role: "user", content: "Write the tests" } })], bash("npm test", RED), code), cfg);
  assert.equal(Lens.runChecks(plain, cfg).filter((f) => f.check === F).length, 1);
});

test("Codex: the same commands, by its shell tool and by its exec harness", () => {
  const item = (payload) => ({ type: "response_item", payload });
  const shell = (cmd, out, id) => [
    item({ type: "function_call", name: "shell", call_id: id, arguments: JSON.stringify({ command: ["bash", "-lc", cmd], workdir: "/w/shop" }) }),
    item({ type: "function_call_output", call_id: id, output: `Exit code: 0\nWall time: 0.1 seconds\nOutput:\n${out}` }),
  ];
  const exec = (cmd, out, id) => [
    item({
      type: "custom_tool_call",
      name: "exec",
      call_id: id,
      input: `const r = await tools.exec_command(${JSON.stringify({ cmd, workdir: "/w/shop" })});\ntext(r);\n`,
    }),
    item({ type: "custom_tool_call_output", call_id: id, output: out }),
  ];
  for (const call of [shell, exec]) {
    const loop = `for f in ${DIR}/specs/*/spec.md ${DIR}/tasks.md; do echo "=== $f"; cat $f; done`;
    const log = [
      { type: "session_meta", payload: { id: "c", cwd: "/w/shop" } },
      ...call(loop, `=== ${DIR}/specs/codes/spec.md\n${SPEC}=== ${DIR}/tasks.md\n${TASKS}`, "a"),
      ...call(sed(5, 1), "", "b"),
    ];
    const ev = Lens.importAny(jsonl(log), cfg);
    assert.deepEqual(
      ev.flatMap((e) => e.docs || []),
      [{ file: `${DIR}/specs/codes/spec.md`, text: SPEC }],
    );
    assert.deepEqual(
      ev.flatMap((e) => e.ticked || []).map((t) => t.slice(0, 3)),
      ["1.1"],
    );
  }
});

test("the import keeps the spec's text and the ticked lines, not the list", () => {
  const ev = events(loop, bash(sed(5, 1)));
  assert.equal(
    ev.some((e) => "task_lists" in e || "task_edits" in e),
    false,
  );
  assert.equal(JSON.stringify(ev).includes("Add tests; verify"), true, "in the output's own first 3000 characters");
  assert.equal(ev.filter((e) => e.docs).length, 1);
});

test("Import again: a session imported before that worked with a change by the shell", () => {
  const s = { profile: "qa-ts", agent: "claude-code", importGen: 43, spec: "R1. x", events: events(loop, code) };
  assert.equal(Lens.needsReimport(s), true);
  assert.equal(Lens.needsReimport({ ...s, importGen: Lens.IMPORT_GEN }), false);
  assert.equal(Lens.needsReimport({ ...s, events: events(bash("ls openspec/specs"), code) }), false, "no change in it");
});

test("--spec and specPath take a change's folder: every spec of it", () => {
  const { readSpec } = require("../cli/lib/session");
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "sl-openspec-"));
  try {
    const put = (f, t) => (fs.mkdirSync(path.dirname(path.join(cwd, f)), { recursive: true }), fs.writeFileSync(path.join(cwd, f), t));
    put(`${DIR}/specs/codes/spec.md`, SPEC);
    put(`${DIR}/tasks.md`, TASKS);
    assert.equal(readSpec(DIR, cwd), SPEC);
    assert.equal(readSpec(`${DIR}/specs/codes/spec.md`, cwd), SPEC);
    put(`${DIR}/specs/auth/spec.md`, SPEC.replace("One code", "Two factors"));
    const both = readSpec(DIR + "/", cwd);
    assert.ok(both.startsWith(`# ${DIR}/specs/auth/spec.md\n\n# Spec Delta`));
    assert.deepEqual(
      LensSpec.parse(both).requirements.map((r) => r.group),
      ["Two factors", "One code"],
    );
    put("docs/a.md", "text");
    assert.throws(
      () => readSpec("docs", cwd),
      (e) => /no spec\.md/.test(e.reason),
    );
    assert.throws(
      () => readSpec("nope", cwd),
      (e) => e.reason === "no such file",
    );
  } finally {
    fs.rmSync(cwd, { recursive: true, force: true });
  }
});
