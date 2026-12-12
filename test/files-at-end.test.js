"use strict";
/* The files as the session left them (0.8.4, Lens.filesAtEnd). A command can change a file with no trace of the new text
   in the log: Claude Code writes a diff of it next to the result (bashEditDiff), but never in a subagent's log, and in a
   main one not always. In the owner's project 14 files of 35 in subagents' sessions were known in an older text, and the
   model's review reported code a `python3 - <<EOF` had replaced. Such a file is named in the reports and marked in what
   the model reads; a deleted one and the agent's own scripts in a temporary folder are left out. Checked when written on
   5,323 commands with a diff (93% of the changed files found, 94% of the named ones changed) and on 236 lab runs whose
   tests were kept: 213 files with no mark are byte for byte as the run left them. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { bootHost, openPage } = require("./host-panel");
const { createStore } = require("../store.js");
const { load, root, M } = require("./helpers");

const { Lens } = load();
const LensAI = require(M("ai.js"));
const LensAnalyze = require(path.join(root, "media", "analyze.js"));
const LensReport = require(path.join(root, "media", "report.js"));
const LensSuggest = require(path.join(root, "media", "suggest.js"));
const Cli = require(path.join(root, "cli", "lib", "report.js"));
const cfg = Lens.profile("qa-ts");

const F = "tests/cart.spec.ts";
const CODE = (v) =>
  `import { test, expect } from '@playwright/test';\ntest('R1: total', async ({ page }) => {\n  await expect(page.getByText('${v}')).toBeVisible();\n});\n`;
// steps: ["write", file, content] | ["edit", file, old, new] | ["bash", command, output, error?], as a subagent's log has them: no toolUseResult
function events(steps) {
  const L = [JSON.stringify({ type: "user", cwd: "/w/shop", message: { role: "user", content: "Write the tests" } })];
  steps.forEach(([kind, a, b, c], i) => {
    const id = "t" + i;
    const input =
      kind === "scratch"
        ? { file_path: a, content: b }
        : kind === "write"
          ? { file_path: "/w/shop/" + a, content: b }
          : kind === "edit"
            ? { file_path: "/w/shop/" + a, old_string: b, new_string: c }
            : { command: a };
    const name = { write: "Write", scratch: "Write", edit: "Edit", bash: "Bash" }[kind];
    L.push(JSON.stringify({ type: "assistant", cwd: "/w/shop", message: { role: "assistant", content: [{ type: "tool_use", id, name, input }] } }));
    L.push(
      JSON.stringify({
        type: "user",
        cwd: "/w/shop",
        message: {
          role: "user",
          content: [{ type: "tool_result", tool_use_id: id, content: kind === "bash" ? b || "" : "ok", is_error: kind === "bash" && !!c }],
        },
      }),
    );
  });
  return Lens.importAny(L.join("\n"), cfg);
}
const W = ["write", F, CODE("Total")];
const state = (...steps) => {
  const f = Lens.filesAtEnd(events(steps)).find((x) => x.file === F);
  return f.gone ? "gone" : f.moved ? "moved: " + f.moved : f.changed.length ? "changed" : "known";
};
const after = (cmd, ...more) => state(W, ["bash", cmd], ...more);
const py = (body, how = "python3 - ") => `${how}<<'EOF'\n${body}\nEOF`;

test("a command that edits the file after its last text: the end is not known", () => {
  for (const cmd of [
    `sed -i '' 's/Total/Sum/g' ${F}`,
    `cd /w/shop && sed -i -E "s/a;b/c/" ${F} && npx playwright test`,
    `gsed --in-place 's/Total/Sum/' ${F}`,
    `perl -pi -e 's/Total/Sum/' ${F}`,
    "sed -i 's/Total/Sum/' tests/*.spec.ts",
    `for f in tests/a.spec.ts ${F}; do sed -i 's/Total/Sum/' "$f"; done`,
    "grep -rl Total tests | xargs sed -i 's/Total/Sum/'",
    `echo '// end' >> ${F}`,
    `echo '// end' | tee -a ${F}`,
    `cp /tmp/new.ts ${F}`,
    `git checkout -- ${F}`,
    `git restore ${F}`,
    py(`p='${F}'; s=open(p).read()\ns=s.replace("Total","Sum")\nopen(p,'w').write(s)`),
    py(`p='${F}'; s=open(p).read()\nopen(p,'w').write(s)`, "python3 -I - "),
    py(`import pathlib\np=pathlib.Path('${F}')\np.write_text(p.read_text().replace('Total','Sum'))`),
    py(`from pathlib import Path\nPath("${F}").write_text("x")`),
    py(`for p in ['tests/a.spec.ts', '${F}']:\n    s=open(p).read()\n    open(p, 'w').write(s)`),
    py(`files = [\n  '${F}',\n]\nfor p in files:\n    open(p, mode='w').write('x')`),
    py(`def sub(p, old, new):\n    s=open(p).read()\n    open(p,'w').write(s.replace(old,new))\nsub('${F}', 'Total', 'Sum')`),
    `node -e "const fs=require('fs');fs.writeFileSync('${F}', 'x')"`,
    `python3 -c "open('${F}','a').write('x')"`,
  ])
    assert.equal(after(cmd), "changed", cmd);
});

test("a command that reads the file, formats it, or writes another one changes nothing", () => {
  for (const cmd of [
    `npx playwright test ${F}`,
    `sed -n 1,40p ${F}`,
    `grep -n Total ${F} > /tmp/out.txt`,
    `npx prettier --write ${F}`,
    `cp ${F} /tmp/copy.ts`,
    `git add ${F} && git commit -q -m "sed -i ${F}"`,
    "git checkout -q -b feat/cart",
    py(`s=open('${F}').read()\nprint(len(s))`),
    py(`s=open('${F}').read()\nopen('docs/list.md','w').write(s)`),
    // the path is in the text the script puts into another file, through its own function
    py(
      `def sub(p, old, new):\n    s=open(p).read()\n    open(p,'w').write(s.replace(old,new))\nsub('docs/list.md', 'a', 'see ${F}')\nsub("docs/b.md", "x", "${F}")`,
    ),
    py(`code = """open('${F}', 'w').write('x')"""\nprint(code)`),
  ])
    assert.equal(after(cmd), "known", cmd);
});

test("the text is known again after a later Write, a here-document or Claude Code's own diff", () => {
  const sed = ["bash", `sed -i '' 's/Total/Sum/' ${F}`];
  assert.equal(state(W, sed, ["write", F, CODE("Sum")]), "known");
  assert.equal(state(W, sed, ["bash", `cat > ${F} <<'EOF'\n${CODE("Sum")}EOF`]), "known");
  // a main session's log has the diff: the importer makes the new version from it
  const rec = (type, content, extra) => JSON.stringify({ type, cwd: "/w/shop", message: { role: type, content }, ...extra });
  const hunks = [
    {
      oldStart: 3,
      oldLines: 1,
      newStart: 3,
      newLines: 1,
      lines: ["-  await expect(page.getByText('Total')).toBeVisible();", "+  await expect(page.getByText('Sum')).toBeVisible();"],
    },
  ];
  const main = [
    rec("user", "Write the tests"),
    rec("assistant", [{ type: "tool_use", id: "a", name: "Write", input: { file_path: "/w/shop/" + F, content: CODE("Total") } }]),
    rec("user", [{ type: "tool_result", tool_use_id: "a", content: "ok" }]),
    rec("assistant", [{ type: "tool_use", id: "b", name: "Bash", input: { command: sed[1] } }]),
    rec("user", [{ type: "tool_result", tool_use_id: "b", content: "" }], {
      toolUseResult: { bashEditDiff: { files: [{ filePath: "/w/shop/" + F, hunks }] } },
    }),
  ];
  const [f] = Lens.filesAtEnd(Lens.importAny(main.join("\n"), cfg));
  assert.equal(f.changed.length, 0);
  assert.equal(f.last.new_content, CODE("Sum"));
  // a command refused by the permissions ran nothing
  assert.equal(state(W, ["bash", sed[1], "This command requires approval", true]), "known");
});

test("deleted, made again, moved", () => {
  assert.equal(after(`rm ${F}`), "gone");
  assert.equal(after("rm -rf tests"), "gone");
  assert.equal(after(`rm ${F}`, W), "known");
  assert.equal(after(`rm ${F}; cat > ${F} <<'EOF'\n${CODE("Sum")}EOF`), "known");
  assert.equal(after(`cat > ${F} <<'EOF'\n${CODE("Sum")}EOF\nnpx playwright test; rm ${F}`), "gone");
  assert.equal(after(`mv ${F} /tmp/cart.spec.ts`), "gone");
  assert.equal(after(`git mv ${F} tests/shop/basket.spec.ts`), "moved: tests/shop/basket.spec.ts");
  assert.equal(after(`mv ${F} tests/shop/`), "moved: tests/shop/cart.spec.ts");
  // the moved file edited under its new name by a command
  const ev = events([W, ["bash", `mv ${F} tests/b.spec.ts`], ["bash", "sed -i '' 's/Total/Sum/' tests/b.spec.ts"]]);
  assert.deepEqual(
    Lens.outdatedFiles(ev, cfg).map((f) => [f.file, f.steps.length]),
    [["tests/b.spec.ts", 1]],
  );
});

const codePart = (steps) =>
  LensAI.buildPrompt({ profile: "qa-ts", events: events(steps), spec: "", findings: [] })
    .user.split("# Test code\n")[1]
    .split("\n\n# Transcript (compressed)")[0];

test("what the model reads: files as they ended, as before when the log shows them all", () => {
  assert.equal(codePart([W, ["write", "tests/b.spec.ts", "B"]]), `### ${F}\n${CODE("Total")}\n\n### tests/b.spec.ts\nB`);
  assert.equal(codePart([["bash", "ls"]]), "(no code found in the session)");
});

test("what the model reads: a file changed later says so, with the commands; deleted files and the agent's scripts are left out", () => {
  const cmd = py(`p='${F}'; s=open(p).read()\nopen(p,'w').write(s.replace("Total","Sum"))`);
  const t = codePart([
    W,
    ["write", "tests/tmp-probe.spec.ts", "PROBE"],
    ["scratch", "/tmp/x/parse.ts", "SCRIPT"],
    ["bash", cmd],
    ["bash", "rm tests/tmp-probe.spec.ts"],
  ]);
  assert.match(t, /^Some files below are not as the session left them/);
  assert.match(t, /### tests\/cart\.spec\.ts \(as of step 1; a later command changed it and the log does not show the result\)/);
  assert.ok(t.includes("[commands that changed tests/cart.spec.ts after this text]\nstep 4: " + cmd), t);
  assert.ok(!t.includes("PROBE") && !t.includes("SCRIPT"));
  assert.match(t, /\(deleted by the session, not shown: tests\/tmp-probe\.spec\.ts\)$/);
  // the first edit of a file the log never had whole
  assert.match(codePart([["edit", F, "'Total'", "'Sum'"]]), /### tests\/cart\.spec\.ts \(only the lines of an edit: the log does not hold the whole file\)/);
  // more commands than are shown
  const many = codePart([W, ...Array.from({ length: 7 }, (_, i) => ["bash", `sed -i '' 's/${i}/x/' ${F}`])]);
  assert.match(many, /after this text, the last 5 of 7\]/);
});

test("the verdict suggestions: a file's last text is not called final when a command changed or deleted it", () => {
  const finding = { check: "weak_assert", severity: "medium", seq: 1, message: `${F}: weak`, source: "formal" };
  const text = (steps) => LensSuggest.materials({ profile: "qa-ts", events: events(steps), spec: "" }, [finding]).text;
  assert.match(text([W]), /### tests\/cart\.spec\.ts after step 1 \(final version\)/);
  assert.match(
    text([W, ["bash", `sed -i '' 's/Total/Sum/' ${F}`]]),
    /after step 1 \(the last version the log shows; changed after it by the commands of steps 2, so the final text is not known\)/,
  );
  assert.match(text([W, ["bash", `rm ${F}`]]), /after step 1 \(its last version; deleted at step 2\)/);
});

test("the reports name such files: the Report .json, the CLI's text and Markdown; nothing when there are none", () => {
  const session = (steps) =>
    LensAnalyze.analyze(
      { name: "s", task: "", profile: "qa-ts", created: "2026-12-12T10:00:00.000Z", events: events(steps), findings: [], verdicts: {}, spec: "", dropped: [] },
      { settings: { lint: false } },
    );
  const s = session([W, ["bash", `sed -i '' 's/Total/Sum/' ${F}`]]);
  assert.deepEqual(LensReport.json(s).outdatedFiles, [{ file: F, known: 1, steps: [2] }]);
  const line = `1 file was changed by a command whose result this log does not show, so the findings may speak of an older text of it: ${F} (known as of step 1, changed at 2)`;
  assert.equal(LensReport.outdatedLine(s), line);
  assert.ok(Cli.text(s).includes("\n" + line + "\n"));
  assert.ok(Cli.md(s).includes("\n**Note:** " + line + "\n"));
  const clean = session([W]);
  assert.ok(!("outdatedFiles" in LensReport.json(clean)) && !("outdated" in clean));
  assert.equal(LensReport.outdatedLine(clean), "");
  // analyzed again after the log has the text: the note goes
  s.events = clean.events;
  assert.ok(!("outdated" in LensAnalyze.analyze(s, { settings: { lint: false } })));
  const many = { outdated: Array.from({ length: 7 }, (_, i) => ({ file: `t${i}.spec.ts`, known: 1, steps: [2] })) };
  assert.match(LensReport.outdatedLine(many), /^7 files were changed .* of them: .*t4\.spec\.ts \(known as of step 1, changed at 2\); and 2 more$/);
});

test("sessionlens mcp: the note is in the answer's notes", async () => {
  const { createServer } = require(path.join(root, "cli", "lib", "mcp.js"));
  const log = (cmd) =>
    [
      { type: "user", message: { role: "user", content: "Write the tests" } },
      {
        type: "assistant",
        message: { role: "assistant", content: [{ type: "tool_use", id: "a", name: "Write", input: { file_path: F, content: CODE("Total") } }] },
      },
      { type: "user", message: { role: "user", content: [{ type: "tool_result", tool_use_id: "a", content: "ok" }] } },
      { type: "assistant", message: { role: "assistant", content: [{ type: "tool_use", id: "b", name: "Bash", input: { command: cmd } }] } },
      { type: "user", message: { role: "user", content: [{ type: "tool_result", tool_use_id: "b", content: "" }] } },
    ]
      .map((x) => JSON.stringify(x))
      .join("\n");
  const notes = async (cmd) => {
    const server = createServer({ version: "0", cwd: os.tmpdir(), home: fs.mkdtempSync(path.join(os.tmpdir(), "sl-end-")) });
    await server.handle({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "0" } },
    });
    const r = await server.handle({
      jsonrpc: "2.0",
      id: 2,
      method: "tools/call",
      params: { name: "submit_session", arguments: { text: log(cmd), profile: "qa-ts" } },
    });
    return (r.result.structuredContent.notes || []).join("\n");
  };
  assert.match(await notes(`sed -i '' 's/Total/Sum/' ${F}`), /1 file was changed by a command whose result this log does not show/);
  assert.doesNotMatch(await notes("ls"), /changed by a command/);
});

test("the panel: the note under the session's numbers, and in the PR report; none when the log shows every file", async () => {
  // a requirement and a green run: no high finding, for which the PR report would wait for a verdict
  const GREEN = ["bash", "npx playwright test", "  1 passed"];
  const open = async (steps) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sl-end-"));
    const st = createStore({ dir: path.join(dir, "sessions") });
    await st.open();
    // not analyzed yet: the page analyzes it when it opens
    await st.put(
      {
        id: "e1",
        name: "cart",
        task: "",
        profile: "qa-ts",
        created: "2026-12-12T10:00:00.000Z",
        events: events(steps),
        findings: [],
        verdicts: {},
        spec: "R1. The total is shown.",
      },
      {},
    );
    const h = await bootHost({
      storageDir: dir,
      globalState: { storageVersion: 2, settings: { profile: "qa-ts", lint: false, rulesTarget: "claude", modelPool: [], defaultModelId: null } },
    });
    const p = await openPage(h, { sessionId: "e1" });
    await p.ready();
    Object.defineProperty(p.window.navigator, "clipboard", { value: { writeText: async () => {} }, configurable: true });
    const note = p.document.querySelector("#outdated");

    p.document.querySelector("#export-md").dispatchEvent(new p.window.MouseEvent("click", { bubbles: true }));
    let md = "";
    for (let t = Date.now(); !md && Date.now() - t < 5000; await new Promise((r) => setTimeout(r, 20))) {
      const m = p.sent.find((x) => x.type === "save:file" && /\.md$/.test(x.payload.name));
      if (m) md = m.payload.content;
    }
    const out = { hidden: note.hidden, text: note.textContent, md };
    assert.deepEqual(p.errors, []);
    p.close();
    return out;
  };
  const changed = await open([W, GREEN, ["bash", `sed -i '' 's/Total/Sum/' ${F}`]]);
  assert.equal(changed.hidden, false);
  assert.match(changed.text, /^1 file was changed by a command .*cart\.spec\.ts \(known as of step 1, changed at 3\)$/);
  assert.ok(changed.md.includes("\n" + changed.text + "\n"));
  const clean = await open([W, GREEN]);
  assert.equal(clean.hidden, true);
  assert.equal(clean.text, "");
  assert.ok(clean.md && !/changed by a command/.test(clean.md));
});
