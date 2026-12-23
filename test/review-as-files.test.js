"use strict";
/* 0.8.13, the owner's decision of 24.12: the review through the Claude Code CLI reads the session as files. In a prompt
   the code was cut at 40,000 characters and the steps at 12,000 (9 of the owner's 36 reviews said "truncated"); the CLI
   gets each part whole as a file in its empty temp folder, with tools that only read and only there. The other
   providers keep the prompt as it was. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { load, M, root } = require("./helpers");

load();
const LensAI = require(M("ai.js"));
const { validate } = require(path.join(root, "validate.js"));
const { runClaude } = require(path.join(root, "cli.js"));

const SECRET = "sk-ant-abcdefghijklmnopqrstuvwxyz012345";
const TAIL = "  expect(total).toBe(4217); // the last line";
// a test file of more than 40,000 characters, with a token, a character no one sees, and a line at its very end
const CODE = [
  `const token = "${SECRET}";`,
  'if (sep === "\u0080") skip();',
  ...Array.from({ length: 900 }, (_, i) => `test('case ${i}', async () => { expect(sum(${i}, 1)).toBe(${i + 1}); });`),
  "test('total', async () => {",
  TAIL,
  "});",
].join("\n");
const session = () => ({
  spec: "R1. The total is 4217.",
  findings: [{ check: "no_negative_cases", severity: "low", message: "No negative case" }],
  events: [
    { seq: 0, kind: "user", text: "Write the tests of the total" },
    { seq: 1, kind: "write", file: "tests/total.spec.ts", new_content: CODE },
    { seq: 2, kind: "run_tests", cmd: "npx playwright test", text: "901 passed" },
    { seq: 3, kind: "message", text: "All tests pass." },
  ],
});
const QUOTE = "expect(total).toBe(4217);";
// a CLI host that answers a review with one finding quoting the last line, and a verification that keeps it
function host() {
  const calls = [];
  const fn = async (payload) => {
    calls.push(payload);
    if (payload.task === "verify") return { text: JSON.stringify([{ i: 0, keep: true, evidence: QUOTE }]) };
    return { text: JSON.stringify([{ check: "ai_purpose", severity: "medium", message: "The total is checked once", evidence: QUOTE }]) };
  };
  return { fn, calls };
}
const settings = (provider) => ({ provider, model: "", minGapMs: 0, maxRetries: 0, verify: true, maxCode: 40000 });

test("Claude Code CLI: the session goes as five whole files, masked and written out; the prompt only names them", async () => {
  const h = host();
  const r = await LensAI.review(session(), settings("claudecli"), h.fn);
  assert.equal(h.calls.length, 2, "the review and its verification");
  for (const c of h.calls) {
    assert.deepEqual(
      c.files.map((f) => f.name),
      ["specification.md", "requests.md", "formal-findings.md", "test-code.md", "transcript.md"],
    );
    const code = c.files.find((f) => f.name === "test-code.md").text;
    assert.ok(code.includes(TAIL), "the code whole, past 40,000 characters");
    assert.ok(!code.includes("[code truncated]"));
    assert.ok(!JSON.stringify(c.files).includes(SECRET), "the token masked");
    assert.ok(code.includes('if (sep === "⟨U+0080⟩") skip();'), "what no one sees, written out");
    assert.ok(!c.user.includes("expect(sum("), "the prompt has no code");
    assert.equal(c.timeoutMs, 600000);
  }
  assert.match(h.calls[0].user, /^The session's materials are files in the current folder/);
  assert.match(h.calls[1].user, /^# Findings\n0\. \[ai_purpose\]/);
  // the quote from past the old cut is grounded in the files: the finding stays
  assert.equal(r.truncated, false);
  assert.deepEqual(
    r.findings.map((f) => [f.check, f.verified]),
    [["ai_purpose", true]],
  );
  // the request's text in the panel names the files and their sizes, the review's and the verification's
  assert.equal(r.raw.match(/--- files ---\nspecification\.md \(\d+ characters\)/g).length, 2);
});

test("another provider keeps the prompt as it was: cut code, no files, and a quote past the cut is not grounded", async () => {
  const h = host();
  const r = await LensAI.review(session(), settings("codexcli"), h.fn);
  for (const c of h.calls) assert.equal(c.files, undefined);
  assert.ok(h.calls[0].user.includes("[code truncated]"));
  assert.equal(r.truncated, true);
  assert.deepEqual(r.findings, []);
  assert.equal(r.dropped.length, 1);
});

test("the host takes files only for claude:run: plain .md names, at most 8, each once, 48 MB in all", () => {
  const f = (name, text = "x") => ({ name, text });
  assert.equal(validate("claude:run", { user: "u", files: [f("requests.md"), f("test-code.md")] }), null);
  for (const files of [
    [f("../etc/passwd.md")],
    [f("Requests.md")],
    [f("requests.txt")],
    [f("system.txt")],
    [{ name: "a.md", text: 5 }],
    [f("a.md"), f("a.md")],
    Array.from({ length: 9 }, (_, i) => f(`f${i}.md`)),
    [f("big.md", "x".repeat(49 * 1024 * 1024))],
    "requests.md",
  ])
    assert.notEqual(validate("claude:run", { user: "u", files }), null, JSON.stringify(files).slice(0, 60));
  assert.notEqual(validate("codex:run", { user: "u", files: [f("a.md")] }), null);
  assert.notEqual(validate("cursor:run", { user: "u", files: [f("a.md")] }), null);
});

/* cli.js with a stand-in for claude that writes down what it was given: its arguments and the files of its folder */
function fakeClaude() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "sl-fakeclaude-"));
  const bin = path.join(d, "claude"),
    out = path.join(d, "out.json");
  fs.writeFileSync(
    bin,
    `#!${process.execPath}
const fs = require("fs");
let stdin = "";
process.stdin.on("data", (c) => (stdin += c));
process.stdin.on("end", () => {
  const files = Object.fromEntries(fs.readdirSync(".").map((n) => [n, fs.readFileSync(n, "utf8")]));
  fs.writeFileSync(process.env.FAKE_OUT, JSON.stringify({ argv: process.argv.slice(2), files, stdin }));
  process.stdout.write(JSON.stringify({ result: "[]", is_error: false }));
});
`,
  );
  fs.chmodSync(bin, 0o755);
  return { bin, out, read: () => JSON.parse(fs.readFileSync(out, "utf8")) };
}

test(
  "runClaude: files go into its folder, with the read-only tools, no settings of the person's and a bound on turns",
  { skip: process.platform === "win32" },
  async () => {
    const fc = fakeClaude();
    const r = await runClaude({ system: "s", user: "read them", cliPath: fc.bin, env: { FAKE_OUT: fc.out }, files: [{ name: "test-code.md", text: "code" }] });
    assert.equal(r.text, "[]");
    const got = fc.read();
    const at = (flag) => got.argv[got.argv.indexOf(flag) + 1];
    assert.equal(at("--tools"), "Read,Grep,Glob");
    assert.equal(at("--setting-sources"), "");
    assert.equal(at("--max-turns"), "40");
    assert.deepEqual(Object.keys(got.files).sort(), ["system.txt", "test-code.md"]);
    assert.equal(got.files["test-code.md"], "code");
    assert.equal(got.stdin, "read them");
    // with no files: no tool at all, the person's settings as before
    await runClaude({ system: "s", user: "u", cliPath: fc.bin, env: { FAKE_OUT: fc.out } });
    const plain = fc.read();
    assert.equal(plain.argv[plain.argv.indexOf("--tools") + 1], "");
    assert.ok(!plain.argv.includes("--setting-sources"));
    assert.deepEqual(Object.keys(plain.files), ["system.txt"]);
    // a name that could leave the folder is refused before anything runs
    const bad = await runClaude({ user: "u", cliPath: fc.bin, env: { FAKE_OUT: fc.out }, files: [{ name: "../x.md", text: "x" }] });
    assert.equal(bad.error.code, "failed");
  },
);
