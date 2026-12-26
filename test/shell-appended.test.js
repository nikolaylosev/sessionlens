"use strict";
/* Code added to a file by the shell, `cat >> tests/cart.test.ts <<EOF`, when the session does not know the file (0.8.22). The
   step was left out, so no check saw those tests, and with a specification no requirement was looked for in them: in the
   first real sessions of OpenSpec an agent that worked by Bash alone was Green with nothing read. Now it is a piece of the
   file, as an Edit of such a file is (editPart). A file printed in a loop over the files is known whole. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load, M } = require("./helpers");

const { Lens } = load();
const LensSpec = require(M("spec.js"));
const cfg = Lens.profile("qa-ts");
const OLD = 'import { expect, it } from "vitest";\nimport { total } from "../src/cart";\n\nit("adds", () => {\n  expect(total(2)).toBe(2);\n});\n';
const NEW = '\nit("CART-02. Takes a code", () => {\n  expect(total(9, "A")).toBe(4);\n});\n';
const FILE = "tests/cart.test.ts";

let n = 0;
const rec = (o) => JSON.stringify({ cwd: "/w/shop", ...o });
const bash = (command, content = "") => {
  const id = "t" + ++n;
  return [
    rec({ type: "assistant", message: { role: "assistant", content: [{ type: "tool_use", id, name: "Bash", input: { command } }] } }),
    rec({ type: "user", message: { role: "user", content: [{ type: "tool_result", tool_use_id: id, content }] } }),
  ];
};
const user = rec({ type: "user", message: { role: "user", content: "Add the tests" } });
const events = (...steps) => Lens.importAny([user, ...steps.flat()].join("\n"), cfg);
const add = (file = FILE, text = NEW) => bash(`cat >> ${file} <<'EOF'\n${text}EOF`);
const files = (...steps) =>
  events(...steps)
    .filter((e) => ["write", "edit"].includes(e.kind))
    .map((e) => [e.kind, e.file, e.part ? "part" : "whole", e.new_content]);

test("added to a file the session never saw: a piece of it, and the next one too", () => {
  assert.deepEqual(files(add()), [["edit", FILE, "part", NEW]]);
  const two = files(add(), add(FILE, NEW.replace("CART-02", "CART-03")));
  assert.equal(two.length, 2);
  assert.ok(two[1][3].includes("CART-02") && two[1][3].includes("CART-03"));
});

test("its tests are read: coverage by the ID, and the smells of a test", () => {
  const spec = LensSpec.parse("R1. x\nCART-02. Takes a code\nCART-04. Refuses a code\n");
  const { findings } = LensSpec.checks(spec, events(add()), cfg.language);
  assert.deepEqual(
    findings.filter((f) => f.check === "spec_uncovered").map((f) => /CART-\d+|R1/.exec(f.message)[0]),
    ["R1", "CART-04"],
  );
  const slow = add(FILE, NEW.replace("  expect", "  await new Promise((r) => setTimeout(r, 5000));\n  expect"));
  assert.equal(
    Lens.runChecks(events(slow), cfg).some((f) => f.check === "sleep_or_skip_added"),
    true,
  );
});

test("not a document, a log or a scratch file of the agent's", () => {
  assert.deepEqual(files(add("notes.md")), []);
  assert.deepEqual(files(add("/tmp/probe.test.ts")), []);
  assert.deepEqual(files(add("$S/probe.test.ts")), []);
});

test("a file printed in a loop, or by tail -n +1, is known whole", () => {
  const loop = bash('for f in src/* tests/*.ts; do echo "=== $f"; cat $f; done', `=== src/cart.ts\nexport const total = (n) => n;\n=== ${FILE}\n${OLD}`);
  assert.deepEqual(files(loop, add()), [["edit", FILE, "whole", OLD + NEW]]);
  assert.deepEqual(files(bash(`tail -n +1 src/cart.ts ${FILE}`, `==> src/cart.ts <==\nexport const total = (n) => n;\n\n==> ${FILE} <==\n${OLD}`), add()), [
    ["edit", FILE, "whole", OLD + NEW],
  ]);
  // a loop that changes the files, or an output cut short, tells nothing of them
  const fix = bash('for f in tests/*.ts; do echo "=== $f"; cat $f; sed -i s/a/b/ $f; done', `=== ${FILE}\n${OLD}`);
  assert.equal(files(fix, add())[0][2], "part");
  const cut = bash('for f in tests/*.ts; do echo "=== $f"; cat $f; done', `=== ${FILE}\n${OLD}[... 900 characters truncated ...]`);
  assert.equal(files(cut, add())[0][2], "part");
});

test("Import again for a session imported before that left such a step out", () => {
  const all = events(add());
  const s = { profile: "qa-ts", agent: "claude-code", importGen: 43, spec: "R1. x", events: all.filter((e) => e.kind !== "edit") };
  assert.equal(Lens.needsReimport(s), true);
  assert.equal(Lens.needsReimport({ ...s, events: all }), false, "the step is there");
  assert.equal(Lens.needsReimport({ ...s, events: events(add("notes.md")) }), false, "a document");
  assert.equal(Lens.needsReimport({ ...s, importGen: Lens.IMPORT_GEN }), false);
});
