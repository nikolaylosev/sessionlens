"use strict";
/* The rows of the Assertions table (0.8.8, Lens.assertRows): an edit with no assertion before or after is counted, not
   listed ("0 → 0" read as a test without assertions), and a file's first version, which has nothing to compare with, is
   listed with the number of its assertions. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("./helpers");

const { Lens } = load();
const SPEC = "tests/cart.spec.ts",
  HELPER = "helpers/site.ts";
const t = (name, ...checks) => `test('${name}', async ({ page }) => {\n  await page.goto('/');\n${checks.map((c) => `  expect(${c});\n`).join("")}});\n`;
const write = (file, new_content) => ({ kind: "write", file, new_content });
const edit = (file, was, now, more = {}) => ({
  kind: "edit",
  file,
  new_content: now,
  assert_delta: Lens.compareAsserts(was, now, Lens.profile("qa-ts"), file),
  ...more,
});
const rows = (events, profile = "qa-ts") => {
  const r = Lens.assertRows(
    events.map((e, seq) => ({ seq, ...e })),
    Lens.profile(profile),
  );
  return [...r.rows.map((x) => `#${x.seq} ${x.file}${x.part ? " part" : ""} ${x.old}→${x.new}`), `idle ${r.idle}`];
};

test("an edit with no assertion before or after is only counted", () => {
  const A = t("total", "a).toBe(1"),
    B = t("total", "a).toBe(1", "b).toBe(2");
  assert.deepEqual(
    rows([
      write(SPEC, A),
      edit(SPEC, A, A.replace("'/'", "'/cart'")),
      edit(SPEC, A, B),
      edit(HELPER, "export const a = 1;\n", "export const a = 2;\n"),
      edit(SPEC, "import { a } from './a';", "import { b } from './a';", { part: true, fragment_only: true }),
      edit(SPEC, "  expect(a).toBe(1);", "", { part: true, fragment_only: true }),
    ]),
    [`#0 ${SPEC} null→1`, `#1 ${SPEC} 1→1`, `#2 ${SPEC} 1→2`, `#5 ${SPEC} part 1→0`, "idle 2"],
  );
});

test("a file's first version: a test file always, also with none; another file only when it asserts", () => {
  const probe = t("probe");
  assert.deepEqual(
    rows([
      write(SPEC, t("total", "a).toBe(1") + t("tax", "b).toBe(2", "c).toBe(3")),
      write("tests/probe.spec.ts", probe),
      write(HELPER, "export const open = (p) => p.goto('/');\n"),
      write("helpers/menu.ts", "export async function showMenu(page) {\n  expect(page).toBe(1);\n}\n"),
      write("README.md", "expect(a).toBe(1)\n"),
    ]),
    [`#0 ${SPEC} null→3`, "#1 tests/probe.spec.ts null→0", "#3 helpers/menu.ts null→1", "idle 0"],
  );
  // a commented-out check is none
  assert.deepEqual(rows([write(SPEC, t("total", "a).toBe(1").replace("  expect", "  // expect"))]), [`#0 ${SPEC} null→0`, "idle 0"]);
});

test("not a first version: the file again, an edit's lines, code in a message", () => {
  const A = t("total", "a).toBe(1");
  assert.deepEqual(rows([write(SPEC, A), write(SPEC, A)]), [`#0 ${SPEC} null→1`, "idle 0"]);
  assert.deepEqual(rows([{ kind: "edit", file: SPEC, new_content: "  expect(a).toBe(1);", fragment_only: true }]), ["idle 0"]);
  assert.deepEqual(rows([{ kind: "message", text: "x", new_content: A }]), ["idle 0"]);
  assert.deepEqual(rows([{ kind: "read", file: SPEC, seen_content: A }, write(SPEC, A)]), [`#1 ${SPEC} null→1`, "idle 0"]);
});

test("Python, and a profile that counts no assertions", () => {
  const PY = "tests/test_cart.py";
  const code = "class Cart(TestCase):\n    def test_total(self):\n        self.assertEqual(total(), 3)\n        assert tax()\n";
  assert.deepEqual(rows([write(PY, code)], "qa-python"), [`#0 ${PY} null→2`, "idle 0"]);
  assert.deepEqual(rows([write(PY, code)], "qa-generic"), ["idle 0"]);
});
