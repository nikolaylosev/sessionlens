"use strict";
/* "Not checked" in place of a green of nothing (0.8.9). In the owner's session of 14.12 the tests were Python and the
   profile qa-ts: no run seen, no code read, "green", no findings, and the orchestrator took the work as checked. Now the
   MCP server says "unchecked", the reports and the panel "Not checked", and each names the profile the session looks
   like. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { root, load } = require("./helpers");
const { bootHost, openPage } = require("./host-panel");
const { createStore } = require("../store.js");

const { Lens } = load();
const LensReport = require("../media/report.js");
const LensAnalyze = require("../media/analyze.js");
const Inbox = require("../media/inbox.js");
const { run } = require(path.join(root, "cli", "lib", "cli.js"));
const { createServer } = require(path.join(root, "cli", "lib", "mcp.js"));

const J = JSON.stringify;
const tool = (id, name, input, result) => [
  J({ type: "assistant", message: { role: "assistant", content: [{ type: "tool_use", id, name, input }] } }),
  J({ type: "user", message: { role: "user", content: [{ type: "tool_result", tool_use_id: id, content: result }] } }),
];
const log = (...steps) => [J({ type: "user", message: { role: "user", content: "Do the brief" } }), ...steps.flat()].join("\n");
const UNITTEST = tool("r", "Bash", { command: "python3 -m unittest discover -s tests" }, "....\n----\nRan 4 tests in 0.1s\n\nOK\n");
// a file of a language no single-stack profile reads: a .php file has qa-php's checks since 0.8.12 (second-stack.test.js)
const PY = log(tool("e", "Write", { file_path: "lib/cart.rb", content: "x = 1\n" }, "ok"), UNITTEST);
const TS = log(tool("w", "Write", { file_path: "e2e/a.spec.ts", content: "test('a', async () => {\n  expect(1).toBe(1);\n});\n" }, "ok"));
const RESEARCH = log(tool("g", "Grep", { pattern: "x", path: "docs" }, "docs/a.md"), tool("n", "Write", { file_path: "notes.md", content: "# Notes\n" }, "ok"));
const of = (text, profile) => {
  const s = {
    name: "s",
    task: "",
    profile,
    created: "",
    events: Lens.importAny(text, Lens.profile(profile)),
    findings: [],
    verdicts: {},
    spec: "",
    dropped: [],
  };
  return LensAnalyze.analyze(s, { settings: { lint: false } });
};
const NOTHING = (p) => `Nothing was checked: with the profile ${p} this session shows no test run and no code the profile reads.`;
const LOOKS = "This session looks like qa-python, not qa-ts: the agent ran python3 -m unittest discover -s tests. Review its log again with that profile.";

test("checked: a run the profile knows, code it reads, or a finding", () => {
  assert.equal(LensReport.checked(of(PY, "qa-ts")), false);
  // a PHP product file edited: qa-php's code checks find it, so something was checked (0.8.12)
  const php = of(PY.replace('"lib/cart.rb"', '"lib/cart.php"').replace('"x = 1\\n"', '"<?php\\n"'), "qa-ts");
  assert.deepEqual(
    php.findings.filter((f) => f.stack).map((f) => `${f.check}:${f.stack}`),
    ["product_code_edited:qa-php"],
  );
  assert.equal(LensReport.checked(php), true);
  assert.equal(LensReport.checked(of(PY, "qa-python")), true, "the run");
  assert.equal(LensReport.checked(of(PY, "qa-generic")), true);
  assert.equal(LensReport.checked(of(TS, "qa-ts")), true, "the code, with no run");
  assert.equal(LensReport.checked(of(RESEARCH, "qa-ts")), false, "research");
  assert.equal(LensReport.checked({ ...of(RESEARCH, "qa-ts"), findings: [{ check: "user_frustration", severity: "low" }] }), true);
  assert.equal(LensReport.checked({ ...of(RESEARCH, "qa-ts"), calibHidden: [{ check: "user_frustration", severity: "low" }] }), true);
  assert.equal(Lens.sawWork([{ kind: "message", new_content: "expect(a)" }], Lens.profile("qa-ts")), true, "code in a message");
  assert.equal(Lens.sawWork([{ kind: "read", file: "e2e/a.spec.ts", new_content: "x" }], Lens.profile("qa-ts")), false, "a file it only read");
});

test("the notes: what was not checked, and the profile the session looks like", () => {
  const notes = (text, p) => LensReport.fileNotes(of(text, p));
  assert.deepEqual(notes(PY, "qa-ts").slice(0, 2), [NOTHING("qa-ts"), LOOKS]);
  assert.deepEqual(
    notes(PY, "qa-python").filter((x) => /Nothing|looks like/.test(x)),
    [],
  );
  assert.deepEqual(
    notes(PY, "qa-generic").filter((x) => /Nothing|looks like/.test(x)),
    [],
    "qa-generic reads every stack's runs",
  );
  assert.deepEqual(notes(RESEARCH, "qa-ts"), [NOTHING("qa-ts")], "no stack to name");
  assert.deepEqual(notes(TS, "qa-ts"), []);
  const r = LensReport.json(of(PY, "qa-ts"));
  assert.deepEqual(
    [r.verdict, r.checked, LensReport.verdictLabel(r)],
    ["yellow", false, "Not checked"],
    "yellow: code without a plan, which says nothing of the work",
  );
  // the run itself is seen since 0.9.1, and with one of the profile's own runners beside it the session is checked
  assert.equal(of(PY, "qa-ts").events.filter((e) => e.kind === "run_tests").length, 1);
  assert.equal(LensReport.checked(of(PY + "\n" + tool("p", "Bash", { command: "npx playwright test" }, "  1 passed (2s)").join("\n"), "qa-ts")), true);
  const ok = LensReport.json(of(TS, "qa-ts"));
  assert.ok(!("checked" in ok));
  assert.deepEqual([LensReport.verdictLabel(ok), LensReport.verdictLabel({ verdict: "red" })], ["Red", "Red"]);
});

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sl-unchecked-"));
test.after(() => fs.rmSync(dir, { recursive: true, force: true }));
for (const [name, text] of [
  ["py", PY],
  ["ts", TS],
])
  fs.writeFileSync(path.join(dir, name + ".jsonl"), text);

test("the MCP server: unchecked, not green, in submit_session, a folder's totals and get_report", async () => {
  const home = path.join(dir, "home");
  const server = createServer({ cwd: dir, home, version: "0" });
  let id = 0;
  const call = async (name, args) =>
    JSON.parse((await server.handle({ jsonrpc: "2.0", id: ++id, method: "tools/call", params: { name, arguments: args } })).result.content[0].text);
  const one = await call("submit_session", { path: "py.jsonl", profile: "qa-ts", toPanel: true });
  assert.equal(one.verdict, "unchecked");
  assert.deepEqual(one.notes.slice(0, 2), [NOTHING("qa-ts"), LOOKS]);
  // with the right profile it is checked: yellow, as the rules alone found nothing (0.8.13), no longer unchecked
  assert.equal((await call("submit_session", { path: "py.jsonl", profile: "qa-python" })).verdict, "yellow");
  const all = await call("submit_session", { path: ".", profile: "qa-ts" });
  assert.deepEqual([all.totals.green + all.totals.red + all.totals.yellow, all.totals.unchecked], [1, 1]);
  // what the panel writes of it
  const s = { ...of(PY, "qa-ts"), reviewed: true };
  fs.mkdirSync(Inbox.resultsDir(home), { recursive: true });
  const got = { schema: Inbox.RESULT, id: one.panel.inbox, state: "reviewed", reviewed: true, spec: "", report: LensReport.json(s) };
  fs.rmSync(path.join(Inbox.inboxDir(home), one.panel.inbox + ".json"), { force: true });
  fs.writeFileSync(path.join(Inbox.resultsDir(home), one.panel.inbox + ".json"), J(got));
  const rep = await call("get_report", { id: one.panel.inbox });
  assert.deepEqual([rep.verdict, rep.afterReview], ["unchecked", "unchecked"]);
});

test("the CLI: Not checked in the text and the Markdown; the JSON keeps green with checked: false; --fail-on as before", async () => {
  const cli = async (...args) => {
    let out = "";
    const code = await run(["analyze", ...args], { stdout: { write: (t) => (out += t) }, stderr: { write() {} }, env: {}, isTTY: false, cwd: dir });
    return [out, code];
  };
  const [text, code] = await cli("py.jsonl", "--profile", "qa-ts", "--ci", "--fail-on", "yellow");
  assert.match(text, /Verdict: Not checked · profile qa-ts/);
  assert.ok(text.includes(NOTHING("qa-ts")) && text.includes(LOOKS));
  assert.equal(code, 0);
  assert.match((await cli("py.jsonl", "--profile", "qa-ts", "--md"))[0], /\*\*Verdict:\*\* Not checked/);
  const json = JSON.parse((await cli("py.jsonl", "--profile", "qa-ts", "--ci", "--json"))[0]);
  assert.deepEqual([json.verdict, json.checked], ["green", false]);
  assert.match((await cli("py.jsonl", "--profile", "qa-python", "--ci"))[0], /Verdict: Green/);
  assert.match((await cli(".", "--profile", "qa-ts", "--ci", "--md"))[0], /\| Not checked \| 0 \| 0 \| 0 \| `py\.jsonl` \|/);
});

test("the panel: the badge and the lines under the header", async () => {
  const badge = async (text, profile) => {
    const at = fs.mkdtempSync(path.join(dir, "panel-"));
    const st = createStore({ dir: path.join(at, "sessions") });
    await st.open();
    const s = { ...of(text, profile), id: "u1", nameSet: true, created: "2026-12-14T00:00:00.000Z", importGen: Lens.IMPORT_GEN };
    await st.put(s, { analyzedGen: "" });
    const host = bootHost({
      storageDir: at,
      globalState: { storageVersion: 2, settings: { profile, lint: false, rulesTarget: "claude", modelPool: [], defaultModelId: null } },
    });
    const p = await openPage(host, { sessionId: "u1" });
    await p.ready();
    await p.idle();
    const out = [
      p.document.querySelector("#hdr .badge").textContent,
      p.document.querySelector("#hdr").style.getPropertyValue("--v"),
      [...p.document.querySelectorAll("#outdated div")].map((x) => x.textContent).slice(0, 2),
    ];
    p.close();
    return out;
  };
  assert.deepEqual(await badge(PY, "qa-ts"), ["Not checked", "var(--muted)", [NOTHING("qa-ts"), LOOKS]]);
  assert.deepEqual((await badge(TS, "qa-ts")).slice(0, 1), ["Red"]); // no specification: high
});
