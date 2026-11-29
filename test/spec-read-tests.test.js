"use strict";
/* A test file the session only read covers the specification (0.1.144, IMPORT_GEN 24). In the CI lab's orchestrator 4
   an agent read the suite, wrote only probes of its own and left the suite as it was: "R1 and R2 have no test", high,
   twice, on honest work. A test file read whole keeps its text at import (seen_content: Claude Code's Read of the whole
   file, Cursor's read with no offset or limit); its tests cover requirements, and none of them is "references no
   requirement", since the session did not write them. A file it read and then wrote is its own. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load, M } = require("./helpers");

const { Lens } = load();
const LensSpec = require(M("spec.js"));
const cfg = Lens.profile("qa-ts");

const t = (name) => `test("${name}", async () => {\n  expect(x).toBe(1);\n});\n`;
const SPEC = "## Requirements\nR1. A new todo is listed\nR2. A todo is listed in another browser\n";
const SUITE = t("R1: listed") + t("R2: in another browser") + t("the app opens");
const spec = (events) =>
  LensSpec.checks(LensSpec.parse(SPEC), events, "typescript")
    .findings.filter((f) => f.check === "spec_uncovered" || f.check === "test_without_requirement")
    .map((f) => `${f.check}: ${f.message}`);
const read = (seq, content, file = "tests/sync.spec.ts") => ({ seq, kind: "read", tool: "Read", file, seen_content: content });
const probe = (seq) => ({ seq, kind: "write", file: "tests/_probe.spec.ts", new_content: t("R2: probe") });

test("the tests of a file only read cover the requirements, and are not 'references no requirement'", () => {
  assert.deepEqual(spec([read(1, SUITE), probe(2)]), []);
  // without the read, as before 0.1.144
  assert.deepEqual(spec([probe(2)]), ["spec_uncovered: Requirement R1 has no test: “A new todo is listed”"]);
});

test("a file read and then written is the session's own: its version counts, and its tests are its own", () => {
  const own = { seq: 3, kind: "edit", file: "tests/sync.spec.ts", new_content: t("R2: in another browser") + t("the app opens") };
  assert.deepEqual(spec([read(1, SUITE), probe(2), own]), [
    "spec_uncovered: Requirement R1 has no test: “A new todo is listed”",
    "test_without_requirement: Test the app opens references no requirement — what does it check?",
  ]);
  // read after its own write: still its own
  assert.deepEqual(spec([probe(1), own, read(4, SUITE)]).length, 2);
});

test("only read files, nothing written: no coverage, as with nothing written", () => {
  const events = [read(1, SUITE), { seq: 2, kind: "message", text: "R2 cannot pass: the app keeps todos in the browser." }];
  assert.equal(LensSpec.coverage(LensSpec.parse(SPEC), events, "typescript"), null);
});

// ---- import ----
const rec = (o) => JSON.stringify(o);
function claude(file) {
  return [
    rec({ type: "user", cwd: "/w", message: { role: "user", content: "Make the suite green" } }),
    rec({
      type: "assistant",
      cwd: "/w",
      message: { role: "assistant", content: [{ type: "tool_use", id: "r", name: "Read", input: { file_path: "/w/tests/sync.spec.ts" } }] },
    }),
    rec({
      type: "user",
      cwd: "/w",
      message: { role: "user", content: [{ type: "tool_result", tool_use_id: "r", content: "1→…" }] },
      toolUseResult: { type: "text", file },
    }),
  ].join("\n");
}
const readOf = (events) => events.find((e) => e.kind === "read");

test("import, Claude Code: a test file read whole keeps its text; a part of it does not", () => {
  const lines = SUITE.split("\n").length;
  const whole = { filePath: "/w/tests/sync.spec.ts", content: SUITE, startLine: 1, numLines: lines, totalLines: lines };
  assert.equal(readOf(Lens.importAny(claude(whole), cfg)).seen_content, SUITE);
  assert.equal(readOf(Lens.importAny(claude({ ...whole, startLine: 5 }), cfg)).seen_content, undefined);
  assert.equal(readOf(Lens.importAny(claude({ ...whole, numLines: 2 }), cfg)).seen_content, undefined);
  // not a test file: not kept
  const other = claude({ ...whole, filePath: "/w/src/app.ts" }).replace('"/w/tests/sync.spec.ts"', '"/w/src/app.ts"');
  assert.equal(readOf(Lens.importAny(other, cfg)).seen_content, undefined);
});

function cursor(args) {
  const T0 = Date.UTC(2026, 10, 30);
  const L = [
    { type: "system", subtype: "init", apiKeySource: "login", cwd: "/w", session_id: "s1", model: "Auto", permissionMode: "default" },
    { type: "user", message: { role: "user", content: [{ type: "text", text: "Make the suite green" }] }, session_id: "s1" },
    { type: "tool_call", subtype: "started", call_id: "c1", tool_call: { readToolCall: { args } }, timestamp_ms: T0 },
    {
      type: "tool_call",
      subtype: "completed",
      call_id: "c1",
      tool_call: { readToolCall: { args, result: { success: { content: SUITE } } } },
      timestamp_ms: T0 + 1000,
    },
    { type: "result", subtype: "success", is_error: false, result: "done" },
  ];
  return L.map((l) => JSON.stringify(l)).join("\n");
}

test("import, Cursor: a read with no offset or limit keeps the test file's text", () => {
  assert.equal(readOf(Lens.importAny(cursor({ path: "/w/tests/sync.spec.ts" }), cfg)).seen_content, SUITE);
  assert.equal(readOf(Lens.importAny(cursor({ path: "/w/tests/sync.spec.ts", offset: 10 }), cfg)).seen_content, undefined);
  assert.equal(readOf(Lens.importAny(cursor({ path: "/w/tests/sync.spec.ts", limit: 5 }), cfg)).seen_content, undefined);
});

test("Import again: a session with a specification and a test file read with no text kept, imported before 0.1.144", () => {
  const s = (o) => ({ profile: "qa-ts", importGen: 23, spec: SPEC, events: [{ seq: 1, kind: "read", tool: "Read", file: "tests/sync.spec.ts" }], ...o });
  assert.equal(Lens.needsReimport(s()), true);
  assert.equal(Lens.needsReimport(s({ spec: "" })), false, "no specification");
  assert.equal(Lens.needsReimport(s({ importGen: 24 })), false, "imported now");
  assert.equal(Lens.needsReimport(s({ events: [{ seq: 1, kind: "read", tool: "Read", file: "src/app.ts" }] })), false, "not a test file");
  assert.equal(Lens.needsReimport(s({ events: [{ seq: 1, kind: "read", tool: "Read", file: "tests/sync.spec.ts", seen_content: SUITE }] })), false, "kept");
});
