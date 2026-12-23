"use strict";
/* The code files a session wrote that its profile does not read (0.8.4, Lens.unreadFiles). In the owner's project one
   subagent wrote tests in Python, PHP and TypeScript; under qa-ts most of them were not looked at, and the report did not
   say so. The panel, the PR report, the CLI, Report .json and the MCP server's notes name them with the profile that reads
   them. On 307 of the owner's and the lab's sessions, each under the profile its signs give, 15 have such a note. Made-up
   content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { load, root } = require("./helpers");
const { bootHost, openPage } = require("./host-panel");
const { createStore } = require("../store.js");

const { Lens } = load();
const LensAnalyze = require(path.join(root, "media", "analyze.js"));
const LensReport = require(path.join(root, "media", "report.js"));
const { run } = require(path.join(root, "cli", "lib", "cli.js"));
const { createServer } = require(path.join(root, "cli", "lib", "mcp.js"));

const TS =
  "import { test, expect } from '@playwright/test';\ntest('R1: total', async ({ page }) => {\n  await expect(page.getByText('Total')).toBeVisible();\n});\n";
const PY = "def test_total():\n    assert total([2, 3]) == 5\n";
// steps: [file, content] a Write; a string: a command
function log(steps) {
  const L = [{ type: "user", sessionId: "s", cwd: "/w/shop", message: { role: "user", content: "Write the tests" } }];
  steps.forEach((x, i) => {
    const id = "t" + i;
    const call =
      typeof x === "string"
        ? { name: "Bash", input: { command: x } }
        : { name: "Write", input: { file_path: x[0].startsWith("/") ? x[0] : "/w/shop/" + x[0], content: x[1] } };
    L.push({ type: "assistant", cwd: "/w/shop", message: { role: "assistant", content: [{ type: "tool_use", id, ...call }] } });
    L.push({
      type: "user",
      cwd: "/w/shop",
      message: {
        role: "user",
        content: [{ type: "tool_result", tool_use_id: id, content: typeof x === "string" && /playwright/.test(x) ? "  1 passed (2s)" : "ok" }],
      },
    });
  });
  return L.map((l) => JSON.stringify(l)).join("\n") + "\n";
}
const unread = (steps, profile = "qa-ts") => {
  const cfg = Lens.profile(profile);
  return Lens.unreadFiles(Lens.importAny(log(steps), cfg), cfg);
};
const MIXED = [
  ["e2e/cart.spec.ts", TS],
  ["api/test_a.py", PY],
  ["api/test_b.py", PY],
  ["api/test_c.py", PY],
  ["api/test_d.py", PY],
  ["app/cart.php", "<?php echo 1;\n"],
];

test("the files another profile reads, by that profile, most files first", () => {
  assert.deepEqual(unread(MIXED), [
    { profile: "qa-python", files: ["api/test_a.py", "api/test_b.py", "api/test_c.py", "api/test_d.py"] },
    { profile: "qa-php", files: ["app/cart.php"] },
  ]);
  assert.deepEqual(unread(MIXED, "qa-python"), [
    { profile: "qa-ts", files: ["e2e/cart.spec.ts"] },
    { profile: "qa-php", files: ["app/cart.php"] },
  ]);
  assert.deepEqual(unread(MIXED, "qa-generic"), [], "qa-generic reads any file");
  assert.deepEqual(unread(MIXED, "qa-api"), [{ profile: "qa-php", files: ["app/cart.php"] }]);
});

test("each profile named reads the files it is named for", () => {
  const ext = [".py", ".java", ".kt", ".cs", ".go", ".robot", ".resource", ".ts", ".tsx", ".js", ".mjs", ".cjs", ".jsx", ".mts", ".vue", ".php", ".rb", ".rs"];
  for (const e of ext)
    for (const p of Lens.PROFILES)
      for (const g of unread([["src/a" + e, "x = 1\n"]], p)) {
        const cfg = Lens.profile(g.profile);
        assert.ok(
          Lens.importAny(log([["src/a" + e, "x = 1\n"]]), cfg).some((x) => x.new_content),
          `${g.profile} for ${e}, under ${p}`,
        );
        assert.deepEqual(unread([["src/a" + e, "x = 1\n"]], g.profile), []);
      }
});

test("not listed: what is no program, a temporary script, a file deleted; a moved file under its new name", () => {
  assert.deepEqual(
    unread([
      ["e2e/cart.spec.ts", TS],
      ["app/cart.css", "a{}"],
      ["app/index.html", "<p>"],
      ["run.sh", "ls"],
      ["q.sql", "select 1"],
      ["README.md", "# x"],
      ["package.json", "{}"],
      ["/tmp/probe.py", PY],
      ["api/gone.py", PY],
      "rm api/gone.py",
    ]),
    [],
  );
  assert.deepEqual(unread([["api/a.py", PY], "mv api/a.py api/test_a.py"]), [{ profile: "qa-python", files: ["api/test_a.py"] }]);
});

/* since 0.8.12 the files of another single stack are checked by its code checks (second-stack.test.js): the line says
   so, and the unread line is left for the languages no such profile reads */
const LINE =
  "5 code files of another language were checked with the code checks of their own profile as well, the process with qa-ts: qa-python for api/test_a.py, api/test_b.py, api/test_c.py and 1 more; qa-php for app/cart.php";
const RB_LINE = (f) =>
  `1 code file of this session was not reviewed, as the profile qa-ts does not read it. To cover it, review the same log once more with another profile: qa-generic for ${f}`;

test("the line of the reports and Report .json", () => {
  const s = {
    name: "s",
    task: "",
    profile: "qa-ts",
    created: "",
    events: Lens.importAny(log(MIXED), Lens.profile("qa-ts")),
    findings: [],
    verdicts: {},
    spec: "",
    dropped: [],
  };
  LensAnalyze.analyze(s, { settings: { lint: false } });
  assert.equal(LensReport.stacksLine(s), LINE);
  assert.equal(LensReport.unreadLine(s), "", "every file is read by a stack");
  assert.deepEqual(LensReport.json(s).stacks, s.stacks);
  assert.equal("unreadFiles" in LensReport.json(s), false);
  // a language no single-stack profile reads is still named
  s.events = Lens.importAny(log([...MIXED, ["lib/x.rb", "x = 1\n"]]), Lens.profile("qa-ts"));
  LensAnalyze.analyze(s, { settings: { lint: false } });
  assert.equal(LensReport.unreadLine(s), RB_LINE("lib/x.rb"));
  assert.deepEqual(LensReport.json(s).unreadFiles, s.unread);
  // the same session under a profile that reads all of it
  s.profile = "qa-generic";
  LensAnalyze.analyze(s, { settings: { lint: false } });
  assert.ok(!("unread" in s) && !("unreadFiles" in LensReport.json(s)) && !("stacks" in s));
  assert.deepEqual(LensReport.fileNotes(s), [], "qa-generic reads every stack: no other profile is named");
  assert.match(
    LensReport.unreadLine({ profile: "qa-ts", unread: [{ profile: "qa-python", files: ["a.py"] }] }),
    /^1 code file of this session was not .* read it\. To cover it, .*: qa-python for a\.py$/,
  );
});

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sl-unread-"));
test.after(() => fs.rmSync(dir, { recursive: true, force: true }));

test("the CLI's text and Markdown, the MCP server's notes", async () => {
  const file = path.join(dir, "mixed.jsonl");
  fs.writeFileSync(file, log(MIXED));
  const cli = async (...args) => {
    let out = "";
    await run(["analyze", file, "--profile", "qa-ts", ...args], {
      stdout: { write: (t) => (out += t) },
      stderr: { write() {} },
      env: {},
      isTTY: false,
      cwd: dir,
    });
    return out;
  };
  assert.ok((await cli()).includes("\n" + LINE + "\n"));
  assert.match(await cli("--md"), /\n\*\*Note:\*\* 5 code files of another language were checked/);
  const server = createServer({ profile: "qa-ts", cwd: dir, home: dir, version: "0" });
  const r = await server.handle({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "submit_session", arguments: { path: file } } });
  assert.ok(JSON.stringify(r).includes("5 code files of another language were checked"));
});

test("the panel shows it, with a file that a command changed on a line of its own; so does the PR report", async () => {
  const store = path.join(dir, "store");
  const st = createStore({ dir: path.join(store, "sessions") });
  await st.open();
  const events = Lens.importAny(
    log([...MIXED, "npx playwright test", "sed -i '' 's/Total/Sum/' e2e/cart.spec.ts", ["lib/<img src=x>.rb", "x = 1"]]),
    Lens.profile("qa-ts"),
  );
  await st.put(
    {
      id: "u1",
      name: "<b>cart</b>",
      task: "",
      profile: "qa-ts",
      created: "2026-12-12T10:00:00.000Z",
      events,
      findings: [],
      verdicts: {},
      spec: "R1. The total is shown.",
    },
    {},
  );
  const h = await bootHost({
    storageDir: store,
    globalState: { storageVersion: 2, settings: { profile: "qa-ts", lint: false, rulesTarget: "claude", modelPool: [], defaultModelId: null } },
  });
  const p = await openPage(h, { sessionId: "u1" });
  await p.ready();
  const lines = [...p.document.querySelectorAll("#outdated > div")].map((x) => x.textContent);
  assert.equal(lines.length, 3);
  assert.match(lines[0], /^1 file was changed by a command/);
  assert.equal(lines[1], RB_LINE("lib/<img src=x>.rb"), "a file's name stays text");
  assert.equal(lines[2], LINE);
  assert.equal(p.document.querySelector("#outdated img"), null);
  assert.equal(p.document.querySelector("#outdated").hidden, false);

  Object.defineProperty(p.window.navigator, "clipboard", { value: { writeText: async () => {} }, configurable: true });
  p.document.querySelector("#export-md").dispatchEvent(new p.window.MouseEvent("click", { bubbles: true }));
  let md = "";
  for (let t = Date.now(); !md && Date.now() - t < 5000; await new Promise((r) => setTimeout(r, 20))) {
    const m = p.sent.find((x) => x.type === "save:file" && /\.md$/.test(x.payload.name));
    if (m) md = m.payload.content;
  }
  assert.ok(md.includes("\n" + lines.join("\n") + "\n"));
  p.close();
});
