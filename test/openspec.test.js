"use strict";
/* A specification of OpenSpec (openspec.dev, 0.8.20): a scenario is what a test covers, numbered in its requirement (1.2)
   and covered by a test of its title, with no finding when there is none; what a change removes or renames is not
   required; an ID the team wrote into a name is checked as any other. And the change the agent read or wrote is offered
   as the specification, all its spec files together. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load, M } = require("./helpers");
const { bootHost, openPage } = require("./host-panel");

const { Lens } = load();
const LensSpec = require(M("spec.js"));
const cfg = Lens.profile("qa-ts");

const AUTH = `# Delta for Auth

## ADDED Requirements

### Requirement: Two-Factor Authentication
The system MUST support one-time codes.

#### Scenario: Enrollment shows a QR code
- GIVEN a user without a second factor
- WHEN the user turns it on
- THEN a QR code is shown

#### Scenario: A wrong code is refused
- **WHEN** the user enters a wrong code
- **THEN** the login fails

### Requirement: Backup codes
The system SHALL give ten backup codes.

## MODIFIED Requirements

### Requirement: Session expiration
The system MUST end a session after 15 minutes.
(Previously: 30 minutes)

#### Scenario: Idle timeout
- WHEN 15 minutes pass
- THEN the session ends

## REMOVED Requirements

### Requirement: Remember me
**Reason**: replaced by the second factor.

#### Scenario: The cookie is set
- WHEN the box is ticked
- THEN a cookie is set

## RENAMED Requirements
- FROM: \`### Requirement: Log in\`
- TO: \`### Requirement: Sign in\`
`;
const CART =
  "## ADDED Requirements\n\n### Requirement: Totals\nThe cart SHALL show the sum.\n\n#### Scenario: Two items\n- WHEN two items are in\n- THEN their sum is shown\n";
const rows = (text) => LensSpec.parse(text).requirements.map((r) => `${r.id} | ${r.text}`);
const pw = (name) => `test('${name}', async ({ page }) => {\n  await expect(page.getByText('3')).toBeVisible();\n});\n`;
const write = (seq, file, code) => ({ seq, kind: "write", file, new_content: code });
const checks = (text, code) => LensSpec.checks(LensSpec.parse(text), [write(1, "tests/auth.spec.ts", code)], "typescript");
const found = (r) => r.findings.map((f) => `${f.check}: ${f.message}`);

test("a scenario is a row, a requirement its group; removed and renamed ones are not required", () => {
  assert.deepEqual(rows(AUTH), ["1.1 | Enrollment shows a QR code", "1.2 | A wrong code is refused", "2 | Backup codes", "3.1 | Idle timeout"]);
  assert.deepEqual(
    LensSpec.parse(AUTH).requirements.map((r) => r.group || ""),
    ["Two-Factor Authentication", "Two-Factor Authentication", "", "Session expiration"],
  );
  // a main spec, with Windows line ends, a closing run of # and a heading of level 4 without "Scenario:"
  const main =
    "# Cart Specification\r\n\r\n## Purpose\r\nTotals.\r\n\r\n## Requirements\r\n### Requirement: Totals ##\r\nSHALL add.\r\n#### Empty cart\r\n- THEN 0\r\n";
  assert.deepEqual(rows(main), ["1.1 | Empty cart"]);
  assert.equal(LensSpec.parse(main).requirements[0].group, "Totals");
  // an example in a code block is no requirement
  assert.deepEqual(rows("### Requirement: Real\n```markdown\n### Requirement: Example\n#### Scenario: Example\n```\n#### Scenario: One\n"), ["1.1 | One"]);
});

test("without IDs: a test covers a scenario by its title, and a scenario with no test is no finding", () => {
  const r = checks(AUTH, pw("a wrong code  is refused") + pw("Something else"));
  assert.deepEqual(r.coverage.covered, { 1.1: [], 1.2: ["a wrong code  is refused"], 2: [], 3.1: [] });
  assert.equal(r.coverage.hasIds, false);
  assert.deepEqual(found(r), []);
});

test("an ID in a name is read and checked; a test of a scenario covers its requirement", () => {
  const spec = [
    "## ADDED Requirements",
    "### Requirement: AUTH-01 Two factors",
    "#### Scenario: AUTH-01 Enrollment", // the requirement's ID again: no other requirement
    "#### Scenario: Wrong code",
    "### Requirement: [AUTH-02] Backup codes",
    "#### Scenario: AUTH-02-A1: Ten codes", // no key: a scenario without an ID
    "### Requirement: E2E-auth-03. Logout",
    "### Requirement: R4: Expiry",
    "### Requirement: UTF-8 names are kept",
    "### Requirement: SHA-256 is used",
  ].join("\n");
  const ids = LensSpec.parse(spec)
    .requirements.filter((r) => !r.auto)
    .map((r) => `${r.id} | ${r.text}`);
  assert.deepEqual(ids, ["AUTH-01 | Two factors", "AUTH-02 | Backup codes", "E2E-auth-03 | Logout", "R4 | Expiry"]);
  const r = checks(spec, pw("Wrong code") + pw("R4: the session ends"));
  assert.deepEqual(r.coverage.covered["AUTH-01"], ["Wrong code"], "by its scenario's title");
  assert.deepEqual(found(r), [
    "spec_uncovered: Requirement AUTH-02 has no test: “Backup codes”",
    "spec_uncovered: Requirement E2E-auth-03 has no test: “Logout”",
  ]);
  // a scenario with an ID of its own: named by a test, it covers the requirement too
  const own = "### Requirement: AUTH-01. Two factors\n#### Scenario: AUTH-11. Enrollment\n#### Scenario: AUTH-12. Wrong code\n";
  const r2 = checks(own, pw("AUTH-11 enrollment"));
  assert.deepEqual(r2.coverage.covered, { "AUTH-01": ["AUTH-11 enrollment"], "AUTH-11": ["AUTH-11 enrollment"], "AUTH-12": [] });
  assert.deepEqual(found(r2), ["spec_uncovered: Requirement AUTH-12 has no test: “Wrong code”"]);
  // the requirement removed is not asked for, though it has an ID
  assert.deepEqual(
    found(
      checks("## REMOVED Requirements\n### Requirement: AUTH-09 Remember me\n## ADDED Requirements\n### Requirement: AUTH-01 Two factors\n", pw("AUTH-01 x")),
    ),
    [],
  );
});

test("the rest of the document is read as before: lines with an ID, out of scope; a change that only removes is a specification", () => {
  const p = LensSpec.parse("## Notes\nR7. The old login still works\n## Out of scope\n- Payments\n## ADDED Requirements\n### Requirement: Totals\n");
  assert.deepEqual(
    p.requirements.map((r) => `${r.id} | ${r.text}`),
    ["R7 | The old login still works", "1 | Totals"],
  );
  assert.deepEqual(p.outOfScope, ["Payments"]);
  const gone = checks("## REMOVED Requirements\n### Requirement: Remember me\n", pw("x"));
  assert.deepEqual(found(gone), [], "not “No specification”");
  assert.equal(checks("", pw("x")).findings[0].check, "no_spec");
});

const DIR = "openspec/changes/add-2fa";
test("offers: a change's spec files together, the last version of each; not the main specs, an archived change or a plan", () => {
  const ev = [
    { seq: 1, kind: "read", file: `${DIR}/specs/cart/spec.md`, doc_content: CART },
    { seq: 2, kind: "write", file: `${DIR}/specs/auth/spec.md`, doc_content: "### Requirement: Old\n" },
    { seq: 3, kind: "write", file: `${DIR}/specs/auth/spec.md`, doc_content: AUTH },
    { seq: 4, kind: "write", file: `${DIR}/proposal.md`, doc_content: "## Why\nSafety.\n" },
    { seq: 5, kind: "read", file: "openspec/specs/cart/spec.md", doc_content: CART },
    { seq: 6, kind: "read", file: "openspec/changes/archive/2026-01-02-old/specs/cart/spec.md", doc_content: CART },
  ];
  const [o, ...more] = LensSpec.offers(ev);
  assert.deepEqual(more, []);
  assert.deepEqual([o.file, o.kind, o.n, o.files], [DIR, "openspec", 5, 2]);
  assert.deepEqual(
    LensSpec.parse(o.text).requirements.map((r) => r.text),
    ["Enrollment shows a QR code", "A wrong code is refused", "Backup codes", "Idle timeout", "Two items"],
  );
  // a file that starts with no section of its own is not in the last section of the file before (RENAMED)
  const bare = [{ ...ev[0], doc_content: CART.replace("## ADDED Requirements\n\n", "") }, ev[2]];
  assert.equal(LensSpec.parse(LensSpec.offers(bare)[0].text).requirements.pop().text, "Two items");
  // one file: its text as it is
  assert.equal(LensSpec.offers(ev.slice(0, 1))[0].text, CART);
  // two changes are two offers, the newest first
  const two = [...ev, { seq: 9, kind: "read", file: "openspec/changes/cart-v2/specs/cart/spec.md", doc_content: CART }];
  assert.deepEqual(
    LensSpec.offers(two).map((x) => x.file),
    ["openspec/changes/cart-v2", DIR],
  );
  // the file the person named stays the named one
  const ask = { seq: 0, kind: "user", text: `Specification: ${DIR}/specs/cart/spec.md` };
  assert.deepEqual(
    LensSpec.offers([ask, ev[0]]).map((x) => [x.file, x.kind]),
    [[`${DIR}/specs/cart/spec.md`, "named"]],
  );
});

test("no_spec is low while a change is offered, and names it; high for a plan's or a document's own cases", () => {
  const code = { seq: 9, kind: "write", file: "tests/auth.spec.ts", new_content: pw("x") };
  const noSpec = (...ev) => LensSpec.checks(LensSpec.parse(""), [...ev, code], "typescript").findings.map((f) => `${f.severity}: ${f.message}`);
  const HIGH = ["high: No specification: impossible to tell which checks are requirements and which are the agent's guesses"];
  const read = { seq: 1, kind: "read", file: `${DIR}/specs/cart/spec.md`, doc_content: CART };
  const low = [
    `low: The session has a change of OpenSpec (${DIR}), but the review does not have it: take it under Specification (in the CLI: --spec ${DIR}) to check which tests cover its scenarios`,
  ];
  assert.deepEqual(noSpec(read), low);
  assert.deepEqual(noSpec({ ...read, kind: "write" }), low, "written by the agent");
  assert.deepEqual(noSpec({ ...read, file: "openspec/specs/cart/spec.md" }), HIGH, "the main specs are not offered");
  assert.deepEqual(noSpec({ ...read, doc_content: undefined }), HIGH, "no text: nothing to offer");
  assert.deepEqual(noSpec({ ...read, file: "docs/cases.md", doc_content: "### CART-01. One\n### CART-02. Two\n" }), HIGH, "the agent's own cases");
  const ask = { seq: 0, kind: "user", text: "Specification: docs/spec.md" };
  assert.match(noSpec(ask, read)[0], /^low: The task names a specification \(docs\/spec\.md\)/, "the one the person named comes first");
});

const line = (o) => JSON.stringify({ cwd: "/w/shop", ...o });
const use = (id, name, input) => line({ type: "assistant", message: { role: "assistant", content: [{ type: "tool_use", id, name, input }] } });
const result = (id, content, toolUseResult) =>
  line({ type: "user", ...(toolUseResult ? { toolUseResult } : {}), message: { role: "user", content: [{ type: "tool_result", tool_use_id: id, content }] } });
const readWhole = (id, file, text) => {
  const n = text.replace(/\n$/, "").split("\n").length;
  return [
    use(id, "Read", { file_path: file }),
    result(id, text, { type: "text", file: { filePath: file, content: text, startLine: 1, numLines: n, totalLines: n } }),
  ];
};
const session = (...steps) =>
  [
    line({ type: "user", message: { role: "user", content: "/openspec-apply-change add-2fa" } }), // names the change, not a file
    ...steps.flat(),
    use("w", "Write", { file_path: "/w/shop/tests/auth.spec.ts", content: "import { test, expect } from '@playwright/test';\n" + pw("Idle timeout") }),
    result("w", "ok"),
  ].join("\n");

test("the import keeps the text of a change's spec file the agent read, by Read or in the shell, though nobody named it", () => {
  const ev = Lens.importAny(
    session(
      readWhole("r1", `/w/shop/${DIR}/specs/auth/spec.md`, AUTH),
      readWhole("r2", "/w/shop/openspec/specs/auth/spec.md", CART),
      readWhole("r3", `/w/shop/${DIR}/design.md`, "# Design\n"),
      [use("c", "Bash", { command: `cat ${DIR}/specs/cart/spec.md` }), result("c", CART.trimEnd())],
    ),
    cfg,
    {},
  );
  assert.deepEqual(
    ev.filter((e) => e.doc_content != null).map((e) => e.doc_file || e.file),
    [`${DIR}/specs/auth/spec.md`, `${DIR}/specs/cart/spec.md`],
  );
  assert.deepEqual(
    LensSpec.offers(ev).map((o) => [o.file, o.kind, o.files]),
    [[DIR, "openspec", 2]],
  );
});

test("a Cursor Agent CLI log: the same of a read with no offset", () => {
  const rec = (o) => JSON.stringify({ session_id: "s", ...o });
  const call = (id, subtype, tool) => rec({ type: "tool_call", subtype, call_id: id, timestamp_ms: 1767000000000, tool_call: { readToolCall: tool } });
  const path = `/w/shop/${DIR}/specs/cart/spec.md`;
  const log = (args) =>
    [
      rec({ type: "system", subtype: "init", cwd: "/w/shop", model: "x" }),
      rec({ type: "user", message: { role: "user", content: [{ type: "text", text: "/openspec-apply-change add-2fa" }] } }),
      call("a", "started", { args }),
      call("a", "completed", { args, result: { success: { content: CART } } }),
    ].join("\n");
  assert.deepEqual(
    LensSpec.offers(Lens.importAny(log({ path }), cfg, {})).map((o) => [o.file, o.text === CART]),
    [[DIR, true]],
  );
  assert.deepEqual(LensSpec.offers(Lens.importAny(log({ path, offset: 3, limit: 2 }), cfg, {})), [], "a part");
});

test("Import again for a session imported before with such a read and no specification", () => {
  const ev = Lens.importAny(session(readWhole("r1", `/w/shop/${DIR}/specs/auth/spec.md`, AUTH)), cfg, {});
  const bare = ev.map(({ doc_content: _d, ...e }) => e);
  const old = { profile: "qa-ts", agent: "claude-code", importGen: 40, events: bare };
  assert.equal(Lens.needsReimport(old), true);
  assert.equal(Lens.needsReimport({ ...old, spec: "R1. x" }), false, "it has one");
  assert.equal(Lens.needsReimport({ ...old, events: ev }), false, "the text is kept");
  assert.equal(Lens.needsReimport({ ...old, importGen: Lens.IMPORT_GEN }), false);
  assert.equal(Lens.needsReimport({ ...old, agent: "cursor" }), false, "a transcript with no results has no text to give");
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

test("the tab offers the change, and its table shows each scenario under its requirement", async () => {
  const host = bootHost({ globalState: { settings: { profile: "qa-ts", rulesTarget: "claude", modelPool: [], defaultModelId: null, lint: false } } });
  const sb = await openPage(host);
  await sb.ready();
  sb.document.querySelector("#paste").value = session(readWhole("r1", `/w/shop/${DIR}/specs/auth/spec.md`, AUTH));
  sb.document.querySelector("#paste-name").value = "2fa";
  click(sb, "#paste-go");
  await until(() => puts(sb).length);
  await sb.idle();
  const id = puts(sb).pop().payload.session.id;
  sb.close();
  const tab = await openPage(host, { sessionId: id });
  await tab.ready();
  const q = (sel) => tab.document.querySelector(sel);
  assert.equal(q("#spec-offer").textContent, `The session has an OpenSpec change, ${DIR}: 4 requirements and scenarios in 1 spec file.Use as specification`);
  assert.equal(q("#spec").value, "", "nothing taken before the click");
  const n = puts(tab).length;
  click(tab, "#spec-offer [data-offer='0']");
  await until(() => puts(tab).length > n);
  await tab.idle();
  const s = puts(tab).pop().payload.session;
  assert.equal(s.spec, AUTH);
  assert.deepEqual(
    s.findings.filter((f) => f.source === "spec"),
    [],
  );
  assert.match(q("#coverage p").textContent, /^OpenSpec gives no IDs\./);
  assert.deepEqual(
    [...tab.document.querySelectorAll("#coverage tr")].slice(1).map((tr) => [...tr.children].map((c) => c.textContent).join(" | ")),
    [
      " | Two-Factor Authentication",
      "1.1 | Enrollment shows a QR code | —",
      "1.2 | A wrong code is refused | —",
      "2 | Backup codes | —",
      " | Session expiration",
      "3.1 | Idle timeout | Idle timeout",
    ],
  );
  assert.deepEqual(tab.errors, []);
  tab.close();
});
