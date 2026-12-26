"use strict";
/* The OpenSpec change the person started is the session's specification with no click (0.8.23, the owner's decision;
   LensSpec.ownSpec, takeSpec, setSpec): until then every such session had no_spec, low, until its offer was taken by
   hand. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { load, M } = require("./helpers");
const { bootHost, openPage } = require("./host-panel");

const { Lens } = load();
const LensSpec = require(M("spec.js"));
const cfg = Lens.profile("qa-ts");
const DIR = "openspec/changes/add-codes";
const TASKS = "# Tasks\n\n- [ ] 1.1 Add the codes\n- [ ] 1.2 Add the tests\n";
const SPEC =
  "## ADDED Requirements\n\n### Requirement: Codes\nThe cart SHALL take a code.\n\n" +
  "#### Scenario: CART-01. Ten percent\n- **WHEN** `TEN` is applied to 20\n- **THEN** the total is 18\n\n" +
  "#### Scenario: CART-02. Unknown code\n- **WHEN** `X` is applied\n- **THEN** it is refused\n";
const TEST = "import { test, expect } from '@playwright/test';\ntest('CART-01. Ten percent', async () => {\n  expect(total(20, 'TEN')).toBe(18);\n});\n";

let n = 0;
const rec = (o) => ({ cwd: "/w/shop", sessionId: "s1", ...o });
const use = (name, input, content = "ok", toolUseResult) => {
  const id = "t" + ++n;
  return [
    rec({ type: "assistant", message: { role: "assistant", content: [{ type: "tool_use", id, name, input }] } }),
    rec({ type: "user", ...(toolUseResult ? { toolUseResult } : {}), message: { role: "user", content: [{ type: "tool_result", tool_use_id: id, content }] } }),
  ];
};
const user = (t) => [rec({ type: "user", message: { role: "user", content: t } })];
const read = (file, text) => {
  const k = text.trimEnd().split("\n").length;
  const filePath = "/w/shop/" + file;
  return use("Read", { file_path: filePath }, text, { type: "text", file: { filePath, content: text, startLine: 1, numLines: k, totalLines: k } });
};
const write = (file, content) => use("Write", { file_path: "/w/shop/" + file, content });
const GO = user("/opsx:apply add-codes");
const tasks = read(`${DIR}/tasks.md`, TASKS);
const spec = read(`${DIR}/specs/cart/spec.md`, SPEC);
const code = write("tests/cart.spec.ts", TEST);
const log = (...steps) =>
  steps
    .flat()
    .map((x) => JSON.stringify(x))
    .join("\n");
const own = (...steps) => (LensSpec.ownSpec(Lens.importAny(log(...steps), cfg), cfg) || {}).file;

test("the change the person started, when it is the only one", () => {
  assert.equal(own(GO, tasks, spec, code), DIR);
  assert.equal(own(user("Implement the change add-codes"), tasks, spec, code), DIR);
  assert.equal(own(GO, use("Bash", { command: `cat ${DIR}/tasks.md ${DIR}/specs/*/spec.md` }, TASKS + SPEC), code), DIR);
  // not started, or another one; two of them; a specification of the person's
  assert.equal(own(user("Look at the cart"), tasks, spec, code), undefined);
  assert.equal(own(user("/opsx:apply add-other"), tasks, spec, code), undefined);
  assert.equal(own(GO, tasks, spec, read("openspec/changes/add-other/specs/cart/spec.md", SPEC), code), undefined);
  assert.equal(own(user("/opsx:apply add-codes. The spec: docs/spec.md"), tasks, spec, code), undefined);
  // the agent's own change, with no word of the person after it, and with one
  const made = [write(`${DIR}/tasks.md`, TASKS), write(`${DIR}/specs/cart/spec.md`, SPEC)];
  assert.equal(own(user("Add discount codes"), ...made, code), undefined);
  assert.equal(own(user("Add discount codes"), ...made, GO, code), DIR);
  // the agent took something out of it: the person decides
  assert.equal(own(GO, tasks, spec, write(`${DIR}/specs/cart/spec.md`, SPEC.replace("is 18", "is 17")), code), undefined);
});

test("what the person set or cleared stays; one taken and left as it was follows Import again", () => {
  const events = Lens.importAny(log(GO, tasks, spec, code), cfg);
  const more = Lens.importAny(
    log(GO, tasks, spec, code, write(`${DIR}/specs/cart/spec.md`, SPEC + "\n#### Scenario: CART-03. Empty\n- **THEN** it is refused\n")),
    cfg,
  );
  const s = { spec: "", events };
  assert.equal(LensSpec.takeSpec(s, cfg), true);
  assert.deepEqual([s.spec, s.spec_from], [SPEC, DIR]);
  assert.equal(LensSpec.takeSpec(s, cfg), false);
  s.events = more;
  assert.equal(LensSpec.takeSpec(s, cfg, events), true);
  assert.match(s.spec, /CART-03/);
  LensSpec.setSpec(s, s.spec); // saved as it is
  assert.equal(s.spec_from, DIR);
  LensSpec.setSpec(s, "");
  assert.equal(LensSpec.takeSpec(s, cfg, more), false, "cleared");
  assert.deepEqual([s.spec, s.spec_from], ["", ""]);
  const theirs = { spec: "R1. x", events };
  assert.equal(LensSpec.takeSpec(theirs, cfg, events), false);
  assert.equal(theirs.spec, "R1. x");
});

test("the CLI takes it when there is no --spec, and says where it is from", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sl-own-spec-"));
  try {
    const file = path.join(dir, "s.jsonl");
    fs.writeFileSync(file, log(GO, tasks, spec, code));
    fs.writeFileSync(path.join(dir, "other.md"), "R1. The total is shown\n");
    const run = (...a) =>
      spawnSync(process.execPath, [path.join(__dirname, "../cli/bin/sessionlens.js"), "analyze", file, "--profile", "qa-ts", "--no-color", ...a], {
        encoding: "utf8",
        cwd: dir,
      }).stdout;
    const out = run();
    assert.match(out, /Specification:.* \d requirements.*CART-02.* · from openspec\/changes\/add-codes, the change you started/);
    assert.match(out, /^high +spec_uncovered .*CART-02/m);
    assert.doesNotMatch(out, /no_spec|magic_number/);
    assert.doesNotMatch(run("--spec", "other.md"), /the change you started/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

async function until(fn, ms = 10000) {
  const t = Date.now();
  while (!fn()) {
    if (Date.now() - t > ms) throw new Error("timed out");
    await new Promise((r) => setTimeout(r, 20));
  }
}
const click = (p, sel) => p.document.querySelector(sel).dispatchEvent(new p.window.MouseEvent("click", { bubbles: true }));
const puts = (p) => p.sent.filter((m) => m.type === "session:put");

test("the panel: taken at import, shown with where it is from, and cleared for good", async () => {
  const host = bootHost({ globalState: { settings: { profile: "qa-ts", rulesTarget: "claude", modelPool: [], defaultModelId: null, lint: false } } });
  const sb = await openPage(host);
  await sb.ready();
  sb.document.querySelector("#paste").value = log(GO, tasks, spec, code);
  sb.document.querySelector("#paste-name").value = "codes";
  click(sb, "#paste-go");
  await until(() => puts(sb).length);
  await sb.idle();
  const first = puts(sb).pop().payload.session;
  assert.deepEqual([first.spec, first.spec_from], [SPEC, DIR]);
  sb.close();
  const tab = await openPage(host, { sessionId: first.id });
  await tab.ready();
  const q = (sel) => tab.document.querySelector(sel);
  assert.equal(q("#spec").value, SPEC);
  assert.equal(q("#spec-offer").hidden, true);
  assert.match(q("#spec-count").textContent, / · from openspec\/changes\/add-codes, the change you started$/);
  q("#spec").value = "";
  const k = puts(tab).length;
  click(tab, "#spec-save");
  await until(() => puts(tab).length > k);
  await tab.idle();
  const s = puts(tab).pop().payload.session;
  assert.deepEqual([s.spec, s.spec_from], ["", ""]);
  assert.equal(q("#spec-offer").hidden, false, "offered again");
  assert.deepEqual(tab.errors, []);
  tab.close();
});
