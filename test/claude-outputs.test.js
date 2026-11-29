"use strict";
/* A command's output that Claude Code saved to a file of its own (0.1.142). An output too long for the conversation is
   in <session>/tool-results/<name>.txt; the record keeps its path, a 2 KB preview (<persisted-output>) and the first
   30 000 bytes. The host and the CLI read the ones of a command that prints a document (Lens.persistedWanted,
   media/claude-outputs.js) and append them to the session's text (Lens.joinOutputs), so a named document printed whole
   keeps its text. In the owner's DD-011 the agent printed the test cases it was pointed to, qa/e2e/auth.md (37 KB), with
   cat. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { load, M, root } = require("./helpers");
const { fakeVscode, loadExtension, fakeContext, fakeWebviewView } = require("./fake-vscode");

const { Lens } = load();
const { claudeOutputs } = require(M("claude-outputs.js"));
const { run } = require(path.join(root, "cli", "lib", "cli.js"));
const cfg = Lens.profile("qa-ts");

const ROOT = "/Users/me/shop";
const line = (o) => JSON.stringify(o);
let tick = 0;
const at = () => new Date(Date.parse("2026-11-29T10:00:00.000Z") + 1000 * tick++).toISOString();
const rec = (type, content, extra) => line(Object.assign({ type, timestamp: at(), cwd: ROOT, message: { role: type, content } }, extra));
// a Bash call; saved: the name of the file Claude Code saved its output to
function bash(id, command, output, saved) {
  const shown = saved
    ? `<persisted-output>\nOutput too large (40.1KB). Full output saved to: /elsewhere/${saved}\n\nPreview (first 2KB):\n${output.slice(0, 2000)}\n</persisted-output>`
    : output;
  const tur = saved
    ? { stdout: output.slice(0, 30000), stderr: "", persistedOutputPath: `/elsewhere/tool-results/${saved}`, persistedOutputSize: 41000 }
    : { stdout: output, stderr: "" };
  return [
    rec("assistant", [{ type: "tool_use", id, name: "Bash", input: { command } }]),
    rec("user", [{ type: "tool_result", tool_use_id: id, content: shown }], { toolUseResult: tur }),
  ];
}
const ASK = "Write the e2e tests from the specification in docs/checkout.md";
const CASES = ["# Checkout", "", ...Array.from({ length: 400 }, (_, i) => `${i + 1}. The cart shows the total of ${i + 1} items, each line with its price.`)];
const DOC = CASES.join("\n");
const TEST =
  "import { test, expect } from '@playwright/test';\ntest('total', async ({ page }) => {\n  await expect(page.getByText('Total')).toBeVisible();\n});\n";
const session = (...steps) => {
  tick = 0;
  return [
    rec("user", ASK),
    ...steps.flat(),
    rec("assistant", [{ type: "tool_use", id: "w1", name: "Write", input: { file_path: `${ROOT}/tests/checkout.spec.ts`, content: TEST } }]),
    rec("user", [{ type: "tool_result", tool_use_id: "w1", content: "ok" }]),
  ].join("\n");
};
const MAIN = session(bash("b1", "cat docs/checkout.md", DOC, "b1x.txt"), bash("b2", "npx playwright test", "x".repeat(50000) + "\n1 passed", "b2x.txt"));
const docOf = (ev) => ev.filter((e) => typeof e.doc_content === "string").map((e) => [e.doc_file || e.file, e.doc_content]);

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sl-outputs-"));
test.after(() => fs.rmSync(dir, { recursive: true, force: true }));
const results = path.join(dir, "s1", "tool-results");
fs.mkdirSync(results, { recursive: true });
fs.writeFileSync(path.join(dir, "s1.jsonl"), MAIN);
fs.writeFileSync(path.join(results, "b1x.txt"), DOC);
fs.writeFileSync(path.join(results, "b2x.txt"), "runner output");
fs.writeFileSync(path.join(dir, "alone.jsonl"), MAIN);

test("persistedWanted: the saved outputs of commands that print a document, by the file's name", () => {
  assert.deepEqual(Lens.persistedWanted(MAIN), [{ toolUseId: "b1", name: "b1x.txt" }]);
  // a Windows path; no saved output; a command that prints no document
  const win = MAIN.replace('"/elsewhere/tool-results/b1x.txt"', '"C:\\\\Users\\\\me\\\\.claude\\\\s1\\\\tool-results\\\\b1x.txt"');
  assert.deepEqual(Lens.persistedWanted(win), [{ toolUseId: "b1", name: "b1x.txt" }]);
  assert.deepEqual(Lens.persistedWanted(session(bash("b1", "cat docs/checkout.md", DOC))), []);
  assert.deepEqual(Lens.persistedWanted(session(bash("b1", "cat app/checkout.ts", DOC, "b1x.txt"))), []);
  assert.deepEqual(Lens.persistedWanted(session(bash("b1", "grep -n cart docs/checkout.md", DOC, "b1x.txt"))), []);
  assert.deepEqual(Lens.persistedWanted(""), []);
});

test("claudeOutputs: the files of the session's tool-results folder by their names only", () => {
  const file = path.join(dir, "s1.jsonl");
  assert.deepEqual(claudeOutputs(file, [{ toolUseId: "b1", name: "b1x.txt" }]), [{ toolUseId: "b1", text: DOC }]);
  fs.writeFileSync(path.join(dir, "secret.txt"), "not the session's");
  fs.writeFileSync(path.join(results, ".hidden"), "x");
  for (const name of ["../../secret.txt", "../secret.txt", "/etc/hosts", ".hidden", "missing.txt", "", undefined])
    assert.deepEqual(claudeOutputs(file, [{ toolUseId: "b1", name }]), [], String(name));
  // a link, even into the folder; a file over 1 MB; past 4 MB in all
  if (process.platform !== "win32") {
    // (a link needs rights on Windows)
    fs.symlinkSync(path.join(dir, "secret.txt"), path.join(results, "link.txt"));
    assert.deepEqual(claudeOutputs(file, [{ toolUseId: "b1", name: "link.txt" }]), []);
  }
  fs.writeFileSync(path.join(results, "big.txt"), "x".repeat(1000001));
  assert.deepEqual(claudeOutputs(file, [{ toolUseId: "b1", name: "big.txt" }]), []);
  const many = Array.from({ length: 5 }, (_, i) => {
    fs.writeFileSync(path.join(results, `m${i}.txt`), "y".repeat(900000));
    return { toolUseId: "m" + i, name: `m${i}.txt` };
  });
  assert.deepEqual(
    claudeOutputs(file, many).map((o) => o.toolUseId),
    ["m0", "m1", "m2", "m3"],
  );
  // a session with no such folder, a file that is no transcript, nothing wanted
  assert.deepEqual(claudeOutputs(path.join(dir, "alone.jsonl"), [{ toolUseId: "b1", name: "b1x.txt" }]), []);
  fs.mkdirSync(path.join(dir, "notes", "tool-results"), { recursive: true });
  fs.writeFileSync(path.join(dir, "notes", "tool-results", "b1x.txt"), DOC);
  assert.deepEqual(claudeOutputs(path.join(dir, "notes"), [{ toolUseId: "b1", name: "b1x.txt" }]), []);
  assert.deepEqual(claudeOutputs(file, []), []);
});

test("the import reads the whole output joined to the text in place of the preview", () => {
  assert.deepEqual(docOf(Lens.importAny(MAIN, cfg)), [], "the preview is not the document");
  const ev = Lens.importAny(Lens.joinOutputs(MAIN, [{ toolUseId: "b1", text: DOC }]), cfg);
  assert.deepEqual(docOf(ev), [["docs/checkout.md", DOC]]);
  // the step keeps the output as shown, a run's result as before
  assert.match(ev.find((e) => e.cmd === "cat docs/checkout.md").text, /^<persisted-output>/);
  // another command's output; one cut; an output with no saved file is read as shown
  assert.deepEqual(docOf(Lens.importAny(Lens.joinOutputs(MAIN, [{ toolUseId: "b2", text: DOC }]), cfg)), []);
  assert.deepEqual(docOf(Lens.importAny(Lens.joinOutputs(MAIN, [{ toolUseId: "b1", text: DOC + "\n[... 9 lines truncated ...]" }]), cfg)), []);
  const plain = session(bash("b1", "cat docs/checkout.md", CASES.slice(0, 5).join("\n")));
  assert.deepEqual(docOf(Lens.importAny(Lens.joinOutputs(plain, [{ toolUseId: "b1", text: DOC }]), cfg)), [["docs/checkout.md", CASES.slice(0, 5).join("\n")]]);
  // nothing to join: the text as it was
  assert.equal(Lens.joinOutputs(MAIN, []), MAIN + "\n");
  assert.equal(Lens.joinOutputs(MAIN, [null, { toolUseId: "", text: DOC }, { toolUseId: "b1" }]), MAIN + "\n");
});

async function picked(file) {
  const { vscode, registered } = fakeVscode({ openDialogAnswer: [{ scheme: "file", fsPath: file, toString: () => "file://" + file }] });
  loadExtension(vscode).activate(fakeContext({ globalState: { settings: {}, sessions: {} } }));
  const wv = fakeWebviewView();
  registered.views.sessionlensView.resolveWebviewView(wv.view);
  return wv.send("open:transcript", { source: "claude" });
}

test("the host adds the saved output to the text of the file picked", async () => {
  assert.equal((await picked(path.join(dir, "alone.jsonl"))).text, MAIN);
  const r = await picked(path.join(dir, "s1.jsonl"));
  assert.equal(r.text, Lens.joinOutputs(MAIN, [{ toolUseId: "b1", text: DOC }]));
  assert.deepEqual(docOf(Lens.importAny(r.text, cfg)), [["docs/checkout.md", DOC]]);
});

test("sessionlens analyze reads it: the session has the specification's text", async () => {
  const cli = async (file) => {
    let out = "";
    const code = await run(["analyze", file, "--profile", "qa-ts", "--json"], {
      stdout: { write: (t) => (out += t) },
      stderr: { write() {} },
      env: {},
      isTTY: false,
      cwd: dir,
    });
    assert.equal(code === 0 || code === 1, true);
    return JSON.parse(out).findings.find((f) => f.check === "no_spec").message;
  };
  assert.match(await cli("s1.jsonl"), /and the session has its text/);
  assert.doesNotMatch(await cli("alone.jsonl"), /and the session has its text/);
});

test("Import again: a session of IMPORT_GEN 22 with a named document in a saved output asks for the file", () => {
  assert.ok(Lens.IMPORT_GEN >= 23);
  const ev = Lens.importAny(MAIN, cfg);
  const s = (importGen, events) => ({ profile: "qa-ts", importGen, findings: [], events });
  assert.equal(Lens.docOutputSaved(s(22, ev)), true);
  assert.equal(Lens.needsReimport(s(22, ev)), true);
  assert.equal(Lens.needsReimport(s(23, ev)), false);
  const kept = Lens.importAny(Lens.joinOutputs(MAIN, [{ toolUseId: "b1", text: DOC }]), cfg);
  assert.equal(Lens.docOutputSaved(s(22, kept)), false, "its text kept");
  const other = Lens.importAny(MAIN.replace("from the specification in docs/checkout.md", "for the cart"), cfg);
  assert.equal(Lens.docOutputSaved(s(22, other)), false, "not named");
  const shown = Lens.importAny(session(bash("b1", "cat docs/checkout.md", DOC.slice(0, 2000))), cfg).map((e) =>
    Object.assign({}, e, { doc_content: undefined }),
  );
  assert.equal(Lens.docOutputSaved(s(22, shown)), false, "an output shown whole");
});

const until = async (fn, ms = 8000) => {
  const t = Date.now();
  while (!fn()) {
    if (Date.now() - t > ms) throw new Error("timed out");
    await new Promise((r) => setTimeout(r, 20));
  }
};

test("Import again in the panel: the file is picked, its saved output read, the session the same", async () => {
  const { bootHost, openPage } = require("./host-panel");
  const { createStore } = require("../store.js");
  const events = Lens.importAny(MAIN, cfg);
  const store = fs.mkdtempSync(path.join(os.tmpdir(), "sl-outputs-again-"));
  test.after(() => fs.rmSync(store, { recursive: true, force: true }));
  const st = createStore({ dir: path.join(store, "sessions") });
  await st.open();
  const findings = Lens.runChecks(events, cfg).map((f) => Object.assign(f, { source: "formal" }));
  await st.put(
    {
      id: "out1",
      name: "checkout",
      nameSet: true,
      task: "",
      profile: "qa-ts",
      created: "2026-11-29T00:00:00.000Z",
      agent: "claude-code",
      importGen: 22,
      source_text: MAIN,
      events,
      findings,
      verdicts: {},
    },
    { analyzedGen: "" },
  );
  const file = path.join(dir, "s1.jsonl");
  const host = bootHost({
    storageDir: store,
    globalState: { storageVersion: 2, settings: { profile: "qa-ts", lint: false, rulesTarget: "claude", modelPool: [], defaultModelId: null } },
    vscode: { openDialogAnswer: [{ scheme: "file", fsPath: file, toString: () => "file://" + file }] },
  });
  const p = await openPage(host, { sessionId: "out1" });
  await p.ready();
  assert.equal(p.document.querySelector("#reimport").hidden, false, "offered");
  p.window.confirmDialog = async () => true;
  const n0 = p.sent.filter((m) => m.type === "session:put").length;
  p.document.querySelector("#reimport-go").dispatchEvent(new p.window.MouseEvent("click", { bubbles: true }));
  await until(() => p.sent.filter((m) => m.type === "session:put").length > n0);
  await p.idle();
  assert.equal(host.calls.openDialog.length, 1, "the file is asked for: the kept text has no saved output");
  const st2 = createStore({ dir: path.join(store, "sessions") });
  await st2.open();
  const s = (await st2.get("out1")).session;
  assert.deepEqual(docOf(s.events), [["docs/checkout.md", DOC]]);
  assert.equal(s.source_text, Lens.joinOutputs(MAIN, [{ toolUseId: "b1", text: DOC }]), "kept for the next time");
  assert.equal(s.importGen, Lens.IMPORT_GEN);
  assert.equal(p.document.querySelector("#reimport").hidden, true, "not offered again");
  assert.deepEqual(p.errors, []);
  p.close();
});
