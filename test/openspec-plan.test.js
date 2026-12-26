"use strict";
/* The plan of an OpenSpec change (0.8.22, openSpecPlan): its task list, openspec/changes/<name>/tasks.md, agreed on before
   the work, often in an earlier session. Once the person started the change, its work is no "code written without a plan",
   no look at the product before the plan's approval, and no product change in a testing task. Claude Code's record of the
   command they typed (/opsx:apply add-2fa) is no message, so the import keeps it on the next step (`started`). A task
   list the agent wrote itself needs their answer, as any plan. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("./helpers");

const { Lens } = load();
const cfg = Lens.profile("qa-ts");
const DIR = "openspec/changes/add-2fa";
const LIST = "# Tasks\n\n- [ ] 1.1 Check the code\n- [ ] 1.2 Add an e2e test\n";
const TEST = "import { test, expect } from '@playwright/test';\ntest('a', async ({ page }) => {\n  await expect(page.getByText('3')).toBeVisible();\n});\n";

// steps: ["user", text] | ["say", text] | ["read", file] | ["write", file, text] | ["edit", file] | ["bash", command, output]
function transcript(steps) {
  return steps
    .flatMap(([kind, a, b], i) => {
      if (kind === "user") return [{ type: "user", message: { role: "user", content: a } }];
      if (kind === "meta") return [{ type: "user", isMeta: true, message: { role: "user", content: [{ type: "text", text: a }] } }];
      if (kind === "say") return [{ type: "assistant", message: { role: "assistant", content: [{ type: "text", text: a }] } }];
      const [name, input] = {
        read: ["Read", { file_path: a }],
        write: ["Write", { file_path: a, content: b }],
        edit: ["Edit", { file_path: a, old_string: "- [ ] 1.1", new_string: "- [x] 1.1" }],
        bash: ["Bash", { command: a }],
      }[kind];
      const content = kind === "bash" ? b || "" : "ok";
      return [
        { type: "assistant", message: { role: "assistant", content: [{ type: "tool_use", id: "t" + i, name, input }] } },
        { type: "user", message: { role: "user", content: [{ type: "tool_result", tool_use_id: "t" + i, content }] } },
      ];
    })
    .map((x) => JSON.stringify(x))
    .join("\n");
}
const events = (steps) => Lens.importAny(transcript(steps), cfg);
const METHOD = ["stop_markers_missing", "peeked_at_src_before_plan", "product_code_edited"];
const found = (steps) =>
  Lens.runChecks(events(steps), cfg)
    .filter((f) => METHOD.includes(f.check))
    .map((f) => `${f.severity} ${f.check} ${f.seq}`)
    .sort();
const message = (steps) =>
  Lens.runChecks(events(steps), cfg)
    .filter((f) => f.check === "stop_markers_missing")
    .map((f) => f.message);

const command = (name, args) => [
  "user",
  `<command-message>${name}</command-message>\n<command-name>/${name}</command-name>\n<command-args>${args}</command-args>`,
];
const APPLY = command("opsx:apply", "add-2fa");
const TASKS = ["read", `${DIR}/tasks.md`];
const WORK = [
  ["read", "src/auth.ts"],
  ["write", "src/auth.ts", "export const a = 1;\n"],
  ["write", "tests/auth.spec.ts", TEST],
];
// what the same work gives with no plan: at the steps after the ones before it
const all = (n) => [`medium peeked_at_src_before_plan ${n}`, `medium product_code_edited ${n + 1}`, `medium stop_markers_missing ${n + 1}`];

test("a change that was there before: started by a command or by its name, its tasks read, printed or told by the CLI", () => {
  assert.deepEqual(found([APPLY, TASKS, ...WORK]), []);
  for (const text of [
    "/opsx:apply add-2fa",
    "/opsx-apply add-2fa",
    "/opsx:apply",
    "$openspec-apply-change add-2fa",
    "/openspec:apply add-2fa",
    "Implement add-2fa.",
    `Do ${DIR}/`,
    "/opsx:apply start with 1.2",
  ])
    assert.deepEqual(found([["user", text], TASKS, ...WORK]), [], text);
  assert.deepEqual(found([APPLY, ["bash", `cat ${DIR}/proposal.md ${DIR}/tasks.md`, LIST], ...WORK]), [], "several files at once");
  assert.deepEqual(found([APPLY, ["read", `/w/shop/${DIR}/tasks.md`], ...WORK]), [], "an absolute path");
  // the apply workflow's own command prints the tasks, and is run only when the person started it
  const cli = (c) => ["bash", c, '{"tasks":[]}'];
  for (const c of ['openspec instructions apply --change "add-2fa" --json', "npx @fission-ai/openspec@latest instructions apply --json --change=add-2fa"])
    assert.deepEqual(found([["user", "Go on"], cli(c), ...WORK]), [], c);
});

test("still reported: the tasks not read, another change started, an archived one, a one-word name in passing", () => {
  assert.deepEqual(found([APPLY, ...WORK]), all(0));
  assert.deepEqual(found([command("opsx:apply", "cart-v2"), TASKS, ...WORK]), all(1));
  assert.deepEqual(found([["user", "Write the tests of the login"], TASKS, ...WORK]), all(2), "read, not started");
  assert.deepEqual(found([["user", "Compare with add-2fa-v2"], TASKS, ...WORK]), all(2), "a longer name");
  assert.deepEqual(found([APPLY, ["read", "openspec/changes/archive/2026-01-02-add-2fa/tasks.md"], ...WORK]), all(1));
  const auth = ["read", "openspec/changes/auth/tasks.md"];
  assert.deepEqual(found([["user", "Fix the auth tests"], auth, ...WORK]), all(2));
  assert.deepEqual(found([["user", "Do the OpenSpec change auth"], auth, ...WORK]), []);
  assert.deepEqual(found([command("opsx:verify", "add-2fa"), TASKS, ...WORK]), all(1), "another command");
  assert.deepEqual(found([["user", "Go on"], ["bash", "openspec instructions tasks --change add-2fa"], ...WORK]), all(2), "the CLI's text for another step");
  // read only after the code: written without it
  assert.deepEqual(found([APPLY, ["write", "tests/auth.spec.ts", TEST], TASKS]), ["medium stop_markers_missing 0"]);
});

test("a task list the agent wrote needs the person's answer: a message or the apply command", () => {
  const propose = [command("opsx:propose", "add-2fa"), ["write", `${DIR}/tasks.md`, LIST]];
  assert.deepEqual(found([...propose, ["say", "Ready."], APPLY, ...WORK]), [], "the command");
  assert.deepEqual(found([...propose, ["user", "Yes, go"], ...WORK]), [], "a message");
  // straight to the code, also when it runs the apply workflow by itself or the person named the change at the start
  const straight = "Plan produced, but no stop and approval — straight to code";
  const run = ["bash", "openspec instructions apply --change add-2fa --json", "{}"];
  assert.deepEqual(found([...propose, ...WORK]), all(1));
  assert.deepEqual(message([...propose, ...WORK]), [straight]);
  assert.deepEqual(message([...propose, run, ...WORK]), [straight]);
  assert.deepEqual(message([["user", "/opsx:propose add-2fa"], propose[1], TASKS, ...WORK]), [straight]);
  assert.deepEqual(message([...propose, ...WORK, ["user", "Thanks"]]), [straight], "answered after the code");
  // the list written only after the code
  assert.deepEqual(message([...WORK, propose[1], ["user", "Ok"]]), ["Code written without a plan"]);
  // a tick in a list that was there before is no plan of the agent's
  assert.deepEqual(found([APPLY, ["edit", `${DIR}/tasks.md`], ...WORK]), []);
});

test("product code: right after a red run still high; what was changed before the change was started still reported", () => {
  const red = ["bash", "npx playwright test", "0 passed, 1 failed"];
  assert.deepEqual(found([APPLY, TASKS, ...WORK, red, ["write", "src/auth.ts", "export const a = 2;\n"]]), ["high product_code_edited 5"]);
  const early = ["write", "src/menu.ts", "export const m = 1;\n"];
  assert.deepEqual(found([["user", "Fix the menu"], early, APPLY, TASKS, ...WORK]), ["medium product_code_edited 1", "medium stop_markers_missing 1"]);
});

test("the import: the command is on the next step, no step of its own; not another command, nor a skill's text", () => {
  const kinds = (ev) => ev.map((e) => e.kind + (e.started ? ` [${e.started}]` : ""));
  assert.deepEqual(kinds(events([APPLY, TASKS, ["say", "Done"]])), ["read [/opsx:apply add-2fa]", "message"]);
  assert.deepEqual(kinds(events([command("openspec-apply-change", ""), TASKS])), ["read [/opsx:apply]"]);
  assert.deepEqual(kinds(events([command("opsx:archive", "add-2fa"), TASKS])), ["read"]);
  assert.deepEqual(kinds(events([["meta", APPLY[1]], TASKS])), ["read"]);
  assert.deepEqual(kinds(events([TASKS, APPLY])), ["read"], "nothing came after it");
});

test("Import again for a session imported before with such a command", () => {
  const s = (text, more) => ({
    profile: "qa-ts",
    agent: "claude-code",
    importGen: 42,
    spec: "R1. x",
    source_text: text,
    events: Lens.importAny(text, cfg),
    ...more,
  });
  const text = transcript([APPLY, TASKS, ...WORK]);
  assert.equal(Lens.needsReimport(s(text)), true);
  assert.equal(Lens.needsReimport(s(text, { importGen: Lens.IMPORT_GEN })), false);
  assert.equal(Lens.needsReimport(s(transcript([command("opsx:verify", "add-2fa"), TASKS, ...WORK]))), false, "another command");
  // the text was too large to keep: a session that has a change's tasks
  assert.equal(Lens.needsReimport(s(text, { source_text: undefined })), true);
  const other = transcript([["user", "Write the tests"], ...WORK]);
  assert.equal(Lens.needsReimport(s(other, { source_text: undefined })), false);
  assert.equal(Lens.needsReimport(s(text, { agent: "cursor" })), false);
});
