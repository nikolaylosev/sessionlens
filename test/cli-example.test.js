"use strict";
/* cli/examples/cursor-agent.yml, the GitHub Actions example people copy (phase 11, step 6): the key only where the
   agent runs, the review and the log kept even when the agent fails, and SessionLens commands that the CLI of this
   checkout accepts, so the example does not go stale as options change: each `sessionlens-cli … analyze` line runs
   here on a small session. Read as text: no YAML parser among the dependencies. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { root } = require("./helpers");

const { run } = require(path.join(root, "cli", "lib", "cli.js"));

const text = fs.readFileSync(path.join(root, "cli", "examples", "cursor-agent.yml"), "utf8");
// the steps, each from its "- " line to the next one
const steps = text.split(/\n(?= {6}- )/).slice(1);
const step = (name) => steps.find((s) => s.includes(`name: ${name}\n`)) || "";
const J = JSON.stringify;

test("the example: run by hand, the key only in the agent's step, the review and the log kept even on failure", () => {
  assert.match(text, /\non:\n {2}workflow_dispatch:\n/);
  assert.match(text, /\npermissions:\n {2}contents: read\n/);
  const agent = step("The agent writes the tests");
  assert.match(agent, /CURSOR_API_KEY: \$\{\{ secrets\.CURSOR_API_KEY \}\}/);
  assert.match(agent, /PROMPT: \$\{\{ inputs\.prompt \}\}/);
  assert.match(agent, /run: agent -p "\$PROMPT" --force --output-format stream-json > "\$RUNNER_TEMP\/agent\.jsonl"/);
  assert.equal(text.match(/secrets\./g).length, 1, "the key in one step only");
  assert.match(step("SessionLens reviews the session"), /\n {8}if: always\(\)\n/);
  assert.match(step("Keep the log and the review"), /\n {8}if: always\(\)\n/);
});

test("every SessionLens command of the example is one the CLI accepts", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sl-example-"));
  try {
    const log = [
      J({ type: "user", message: { role: "user", content: "Write a test" } }),
      J({ type: "assistant", message: { role: "assistant", content: [{ type: "text", text: "Done." }] } }),
    ].join("\n");
    fs.writeFileSync(path.join(dir, "agent.jsonl"), log);
    const lines = text.split("\n").filter((l) => /npx -y sessionlens-cli@/.test(l));
    assert.equal(lines.length, 1, "one run gives the summary and the JSON");
    // npx -y sessionlens-cli@0.8 <args> >> <file>
    const args = lines[0]
      .replace(/^.*?sessionlens-cli@\S+\s+/, "")
      .replace(/\s*>>?\s*\S+$/, "")
      .replace(/"\$RUNNER_TEMP\/(\S+?)"/g, "$1")
      .split(/\s+/);
    let out = "",
      err = "";
    const code = await run(args, { stdout: { write: (t) => (out += t) }, stderr: { write: (t) => (err += t) }, env: {}, isTTY: false, cwd: dir });
    assert.equal(code, 0, `${lines[0]}\n${err}`);
    assert.match(out, /^## Session review/);
    assert.equal(JSON.parse(fs.readFileSync(path.join(dir, "review.json"), "utf8")).schema, "sessionlens/finding@1");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

/* 0.8.1: the release after 0.1.160 was 0.8.0, and the example said sessionlens-cli@0.1, which npx keeps on 0.1.160 for
   good. A version range in the example or in docs/CLI.md is the package's own major.minor, so the next jump updates it
   or fails here. */
test("the example and docs/CLI.md give the CLI's own major.minor", () => {
  const PKG = require(path.join(root, "cli", "package.json"));
  const own = PKG.version.split(".").slice(0, 2).join(".");
  const docs = fs.readFileSync(path.join(root, "docs", "CLI.md"), "utf8");
  for (const [name, t] of [
    ["cursor-agent.yml", text],
    ["docs/CLI.md", docs],
  ]) {
    const ranges = [...t.matchAll(/sessionlens-cli@(\d+\.\d+)(?![.\d])/g)].map((m) => m[1]);
    assert.ok(ranges.length, `${name} names a version range`);
    for (const r of ranges) assert.equal(r, own, `${name}: sessionlens-cli@${r}`);
  }
});
