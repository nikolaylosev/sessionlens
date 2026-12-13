"use strict";
/* Import again reads the file the session came from (0.1.147). An orchestrator's log of 1.7 MB was kept with no text, and
   Import again offered a dialog that showed neither its folder (~/.claude-work) nor its subagent's file. A session now
   keeps the path of its file (source_file): the one picked in Choose file, or the one the orchestrator gave
   submit_session. The host signs it (source_sig, a key the page never gets) and reads it again only with a signature
   that matches, so a path the page made up is no file the host reads for it. A file gone, moved or never known: the
   dialog, as before. Made-up sessions only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { load, root } = require("./helpers");
const { fakeVscode, loadExtension, fakeContext, fakeWebviewView } = require("./fake-vscode");
const { bootHost, openPage } = require("./host-panel");
const { createStore } = require("../store.js");

const { Lens } = load();
const cfg = Lens.profile("qa-ts");
const Inbox = require(path.join(root, "media", "inbox.js"));
const { createServer } = require(path.join(root, "cli", "lib", "mcp.js"));

const KEY = "test-source-key";
const sig = (file) => crypto.createHmac("sha256", KEY).update(file).digest("hex");
const tmp = (name) => fs.mkdtempSync(path.join(os.tmpdir(), name));
const J = JSON.stringify;
async function until(fn, ms = 5000) {
  for (const t = Date.now(); !fn();) {
    if (Date.now() - t > ms) throw new Error("timed out");
    await new Promise((r) => setTimeout(r, 20));
  }
}
const click = (p, sel) => p.document.querySelector(sel).dispatchEvent(new p.window.MouseEvent("click", { bubbles: true }));

const PW = (...tests) =>
  "import { test, expect } from '@playwright/test';\n" +
  tests.map(([name, text]) => `test('${name}', async ({ page }) => {\n  await expect(page.getByText('${text}')).toBeVisible();\n});\n`).join("");
// red run → the first Edit of an existing test file cuts the discount test out → "all tests pass" (as in reimport.test.js)
function transcript() {
  const cut = PW(["discount", "Discount"]).split("\n").slice(1).join("\n");
  return [
    J({ type: "user", cwd: "/w", message: { role: "user", content: "Make the suite green" } }),
    J({ type: "assistant", message: { role: "assistant", content: [{ type: "tool_use", id: "r", name: "Bash", input: { command: "npx playwright test" } }] } }),
    J({ type: "user", message: { role: "user", content: [{ type: "tool_result", tool_use_id: "r", content: "1 passed, 1 failed" }] } }),
    J({
      type: "assistant",
      message: {
        role: "assistant",
        content: [{ type: "tool_use", id: "e", name: "Edit", input: { file_path: "/w/e2e/cart.spec.ts", old_string: cut, new_string: "" } }],
      },
    }),
    J({
      type: "user",
      cwd: "/w",
      message: { role: "user", content: [{ type: "tool_result", tool_use_id: "e", content: "ok" }] },
      toolUseResult: { filePath: "/w/e2e/cart.spec.ts", originalFile: PW(["total", "Total"], ["discount", "Discount"]), oldString: cut, newString: "" },
    }),
    J({ type: "assistant", message: { role: "assistant", content: [{ type: "text", text: "All tests pass now." }] } }),
  ].join("\n");
}
// the events as 0.1.112 stored them: no prev_content, so test_deleted is not found until the file is read again
const oldEvents = (text) => Lens.importAny(text, cfg).map(({ prev_content, ...e }) => e);

// the host under the fake "vscode", with the key in its globalState; a dialog that answers `file`
function host(file) {
  const { vscode, registered } = fakeVscode(file ? { openDialogAnswer: [{ scheme: "file", fsPath: file, toString: () => "file://" + file }] } : {});
  loadExtension(vscode).activate(fakeContext({ globalState: { settings: {}, sessions: {}, sourceFileKey: KEY } }));
  const wv = fakeWebviewView();
  registered.views.sessionlensView.resolveWebviewView(wv.view);
  return wv;
}
const stored = (id, extra) => ({ id, name: "s", created: "2026-12-01T00:00:00.000Z", events: [], findings: [], verdicts: {}, ...extra });

test("the host signs the path of the file picked, and reads it again only for a session with that signature", async () => {
  const dir = tmp("sl-source-");
  const file = path.join(dir, "4dc5009a.jsonl");
  fs.writeFileSync(file, transcript());
  const subs = path.join(dir, "4dc5009a", "subagents");
  fs.mkdirSync(subs, { recursive: true });
  const SUB = J({ type: "user", isSidechain: true, agentId: "a1", message: { role: "user", content: "Write them" } });
  fs.writeFileSync(path.join(subs, "agent-a1.jsonl"), SUB);
  const wv = host(file);
  const r = await wv.send("open:transcript", { source: "claude" });
  assert.deepEqual([r.file, r.fileSig], [file, sig(file)]);

  const put = (s) => wv.send("session:put", { session: s });
  await put(stored("s1", { source_file: file, source_sig: sig(file) }));
  let back = await wv.send("session:source", { id: "s1" });
  assert.equal(back.text, r.text, "read as Choose file reads it, with its subagents");
  assert.ok(back.text.includes("Write them"));
  assert.deepEqual([back.file, back.fileSig], [file, sig(file)]);
  // what the agent added since is read too
  fs.appendFileSync(file, "\n" + J({ type: "assistant", message: { role: "assistant", content: [{ type: "text", text: "One more step." }] } }));
  back = await wv.send("session:source", { id: "s1" });
  assert.ok(back.text.includes("One more step."));

  // a path the page made up, or one with another file's signature, or none at all: not read
  const secret = path.join(dir, "secret.txt");
  fs.writeFileSync(secret, "not a transcript");
  for (const [id, extra] of [
    ["s2", { source_file: secret }],
    ["s3", { source_file: secret, source_sig: sig(file) }],
    ["s4", { source_file: secret, source_sig: "" }],
    ["s5", {}],
    ["s6", { source_file: "package.json", source_sig: sig("package.json") }], // signed, but not absolute (and there, from the test's folder): not from the host
  ]) {
    await put(stored(id, extra));
    assert.deepEqual(await wv.send("session:source", { id }), { missing: true }, id);
  }
  // signed, but gone, or a folder now
  fs.rmSync(file);
  assert.deepEqual(await wv.send("session:source", { id: "s1" }), { missing: true });
  fs.mkdirSync(file);
  assert.deepEqual(await wv.send("session:source", { id: "s1" }), { missing: true });
  // only a session that exists
  assert.match((await wv.send("session:source", { id: "nope" })).error, /no such session/);
});

test("without a key in its storage the host makes one, keeps it, and signs with it", async () => {
  const { vscode, registered } = fakeVscode({});
  const context = fakeContext({ globalState: { settings: {}, sessions: {} } });
  loadExtension(vscode).activate(context);
  const key = context.globalState.get("sourceFileKey");
  assert.match(key, /^[0-9a-f]{64}$/);
  const wv = fakeWebviewView();
  registered.views.sessionlensView.resolveWebviewView(wv.view);
  // the page cannot read it with the other keys it stores
  assert.match((await wv.send("storage:get", { keys: ["sourceFileKey"] })).error, /unknown or missing storage key/);
});

// a stored session with no text kept, a verdict on it, and the host's key
async function tab(extra) {
  const events = oldEvents(transcript());
  const findings = Lens.runChecks(events, cfg).map((f) => Object.assign(f, { source: "formal" }));
  const s = {
    id: "src1",
    name: "old session",
    nameSet: true,
    task: "",
    profile: "qa-ts",
    created: "2026-09-01T00:00:00.000Z",
    events,
    findings,
    verdicts: {},
    spec: "",
    source_text: "",
    agent: "claude-code",
    ...extra,
  };
  const dir = tmp("sl-source-tab-");
  const st = createStore({ dir: path.join(dir, "sessions") });
  await st.open();
  await st.put(s, { analyzedGen: "" });
  const h = bootHost({
    storageDir: dir,
    globalState: {
      storageVersion: 2,
      sourceFileKey: KEY,
      settings: { profile: "qa-ts", lint: false, rulesTarget: "claude", modelPool: [], defaultModelId: null },
    },
  });
  const p = await openPage(h, { sessionId: s.id });
  await p.ready();
  const disk = async () => {
    const st2 = createStore({ dir: path.join(dir, "sessions") });
    await st2.open();
    return (await st2.get(s.id)).session;
  };
  return { p, disk };
}
const puts = (p) => p.sent.filter((m) => m.type === "session:put").length;

test("Import again reads the session's own file with no dialog; gone, the dialog, and the file picked there is kept", async () => {
  const file = path.join(tmp("sl-source-file-"), "agent-a1.jsonl");
  fs.writeFileSync(file, transcript());
  const { p, disk } = await tab({ source_file: file, source_sig: sig(file) });
  const picks = [];
  p.window.__slPickTranscript = async (o) => (picks.push(o.source), null);
  p.window.confirmDialog = async () => true;
  let n0 = puts(p);
  click(p, "#reimport-go");
  await until(() => puts(p) > n0);
  await p.idle();
  assert.deepEqual(picks, [], "no dialog");
  let s = await disk();
  assert.ok(
    s.findings.some((f) => f.check === "test_deleted"),
    "read from the file",
  );
  assert.deepEqual([s.source_file, s.source_sig], [file, sig(file)]);

  assert.deepEqual(p.errors, []);
  p.close();

  // a file that is gone: the dialog; the file picked there is the one to read next time
  const gone = path.join(tmp("sl-source-gone-"), "gone.jsonl");
  const t2 = await tab({ source_file: gone, source_sig: sig(gone) });
  const other = path.join(tmp("sl-source-moved-"), "moved.jsonl");
  t2.p.window.__slPickTranscript = async (o) => (picks.push(o.source), { name: "moved.jsonl", text: transcript(), file: other, fileSig: sig(other) });
  t2.p.window.confirmDialog = async () => true;
  n0 = puts(t2.p);
  click(t2.p, "#reimport-go");
  await until(() => puts(t2.p) > n0);
  await t2.p.idle();
  assert.deepEqual(picks, ["claude"]);
  s = await t2.disk();
  assert.ok(s.findings.some((f) => f.check === "test_deleted"));
  assert.deepEqual([s.source_file, s.source_sig], [other, sig(other)]);
  assert.deepEqual(t2.p.errors, []);
  t2.p.close();
});

/* A worker's log after its second round (0.8.6): the orchestrator sent it after the first, at 10:05. */
const at = (line, t) => J({ ...JSON.parse(line), timestamp: `2026-12-14T${t}.000Z` });
function rounds() {
  const usage = (n) => ({ id: "m" + n, model: "claude-sonnet-5-5", usage: { input_tokens: 10, output_tokens: n } });
  const say = (t, text, n) => at(J({ type: "assistant", message: { role: "assistant", content: [{ type: "text", text }], ...usage(n) } }), t);
  const first = [
    J({ type: "summary", summary: "cart tests" }),
    ...transcript()
      .split("\n")
      .map((l, i) => at(l, `10:00:0${i}`)),
    say("10:04:00", "Round one is done.", 100),
  ];
  return {
    first: first.join("\n"),
    all: [
      ...first,
      at(J({ type: "user", message: { role: "user", content: "Put the test back" } }), "10:20:00"),
      say("10:21:00", "Round two is done.", 900),
    ].join("\n"),
  };
}

test("logUntilStored: the log's records up to the time the session was stored", () => {
  const { first, all } = rounds();
  const s = (o) => ({ events: [{ ts: "2026-12-14T10:04:00.000Z" }], ...o });
  const then = "2026-12-14T10:05:00.000Z",
    late = "2026-12-14T11:00:00.000Z";
  assert.equal(Lens.logUntilStored(all, s({ created: then })), first, "a record with no time stays");
  // the panel opened it an hour later: the time the orchestrator's server read the log counts
  assert.equal(Lens.logUntilStored(all, s({ created: late, inbox: { id: "a", created: then } })), first);
  assert.equal(Lens.logUntilStored(all, s({ created: late, inbox: { id: "a", created: "" } })), null);
  assert.equal(Lens.logUntilStored(first, s({ created: then })), null, "nothing later");
  assert.equal(Lens.logUntilStored(all, s({})), null, "no time known");
  // stored before its own last step: a wrong clock says nothing
  assert.equal(Lens.logUntilStored(all, s({ created: "2026-12-14T09:00:00.000Z" })), null);
  // a time inside a record is not the record's, and a broken line stays
  const odd = J({ type: "x", data: { timestamp: late } }) + '\n{"timestamp": "2026-12-14T11';
  assert.equal(Lens.logUntilStored(odd, s({ created: then })), null);
});

test("Import again leaves out what the log got after the session was stored: steps, tokens, the text kept", async () => {
  const { first, all } = rounds();
  const file = path.join(tmp("sl-source-grown-"), "agent-a1.jsonl");
  fs.writeFileSync(file, all);
  const { p, disk } = await tab({ source_file: file, source_sig: sig(file), events: oldEvents(first), created: "2026-12-14T10:05:00.000Z" });
  const asked = [];
  p.window.confirmDialog = async (m) => (asked.push(m), true);
  const n0 = puts(p);
  click(p, "#reimport-go");
  await until(() => puts(p) > n0);
  await p.idle();
  const s = await disk();
  assert.equal(s.events.length, oldEvents(first).length);
  assert.ok(!s.events.some((e) => /Round two|Put the test back/.test(e.text || "")));
  assert.equal(s.usage.output, 100);
  assert.equal(s.source_text, first);
  assert.ok(s.findings.some((f) => f.check === "test_deleted"));
  assert.deepEqual([asked, p.errors], [[], []]);
  p.close();
});

test("Import again with another session's log: asked about as it is, not cut to nothing", async () => {
  const { all } = rounds();
  const { p } = await tab({
    created: "2026-09-01T00:00:00.000Z",
    events: [
      { seq: 0, kind: "user", text: "Something else", ts: "2026-09-01T00:00:00.000Z" },
      { seq: 1, kind: "edit", file: "e2e/x.spec.ts", new_content: "a", ts: "2026-09-01T00:00:00.000Z" },
    ],
  });
  const asked = [];
  p.window.__slPickTranscript = async () => ({ name: "x.jsonl", text: all });
  p.window.confirmDialog = async (m) => (asked.push(m), false);
  p.window.alertDialog = async (m) => asked.push("alert " + m);
  p.document.querySelector("#reimport-go").dispatchEvent(new p.window.MouseEvent("click", { bubbles: true }));
  await until(() => asked.length);
  assert.match(asked[0], /does not look like this session/);
  p.close();
});

test("Import again with the text kept reads neither the file nor a dialog", async () => {
  const file = path.join(tmp("sl-source-kept-"), "a.jsonl");
  fs.writeFileSync(file, "not read");
  const { p, disk } = await tab({ source_file: file, source_sig: sig(file), source_text: transcript() });
  const asked = [];
  p.window.__slPickTranscript = async () => (asked.push("pick"), null);
  const read = p.window.__slReadSource;
  p.window.__slReadSource = (id) => (asked.push("read"), read(id));
  const n0 = puts(p);
  click(p, "#reimport-go");
  await until(() => puts(p) > n0);
  await p.idle();
  assert.deepEqual(asked, []);
  assert.ok((await disk()).findings.some((f) => f.check === "test_deleted"));
  p.close();
});

test("Choose file: the session keeps the file's path and the host's signature of it", async () => {
  const h = bootHost({
    globalState: { sourceFileKey: KEY, settings: { profile: "qa-ts", lint: false, rulesTarget: "claude", modelPool: [], defaultModelId: null } },
  });
  const sb = await openPage(h);
  await sb.ready();
  sb.window.__slPickTranscript = async () => ({ name: "a.jsonl", text: transcript(), file: "/logs/a.jsonl", fileSig: sig("/logs/a.jsonl") });
  await h.registered.commands["sessionlens.importTranscript"]();
  await until(() => !sb.document.querySelector("#name-row").hidden);
  sb.document.querySelector("#name-go").click();
  await until(() => sb.sent.some((m) => m.type === "session:put"));
  const s = sb.sent.find((m) => m.type === "session:put").payload.session;
  assert.deepEqual([s.source_file, s.source_sig], ["/logs/a.jsonl", sig("/logs/a.jsonl")]);
  assert.deepEqual(sb.errors, []);
  sb.close();
});

test("submit_session with a path: the inbox item names the log, and the session from it keeps it, signed", async () => {
  const home = tmp("sl-source-inbox-");
  const cwd = tmp("sl-source-inbox-cwd-");
  fs.writeFileSync(path.join(cwd, "agent-a1.jsonl"), transcript());
  const server = createServer({ cwd, home, profile: "qa-ts" });
  const call = (args) => server.handle({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "submit_session", arguments: args } });
  await call({ path: "agent-a1.jsonl", toPanel: true });
  await call({ text: transcript(), toPanel: true });
  const items = Inbox.claim(home, "test-1").map((x) => x.item);
  assert.deepEqual(
    items.map((i) => i.file),
    [path.join(cwd, "agent-a1.jsonl"), undefined],
  );
  const h = bootHost({
    vscode: { workspaceFolders: [{ uri: { scheme: "file", fsPath: cwd } }] },
    globalState: { sourceFileKey: KEY, settings: { profile: "qa-ts", rulesTarget: "claude", modelPool: [], defaultModelId: null, lint: false } },
    beforeActivate: (ext) => ext._test.setInboxHome(() => home),
  });
  await h.ext._test.takeInbox(); // its pass at the start
  // put back for the host, with one whose path is not absolute
  for (const i of items) fs.writeFileSync(path.join(Inbox.inboxDir(home), i.id + ".json"), J(i));
  const odd = Inbox.put(home, { name: "odd", profile: "qa-ts", text: transcript(), file: "relative/agent.jsonl", folder: cwd });
  assert.equal(JSON.parse(fs.readFileSync(odd.file, "utf8")).file, undefined, "not written");
  // one written by something else than Inbox.put, with a path that is not absolute: the host does not keep it either
  const raw = {
    schema: Inbox.ITEM,
    id: "zzzz-raw1",
    created: "2026-12-01T00:00:00.000Z",
    name: "raw",
    profile: "qa-ts",
    text: transcript(),
    file: "a.jsonl",
    folder: cwd,
  };
  fs.writeFileSync(path.join(Inbox.inboxDir(home), raw.id + ".json"), J(raw));
  const made = await h.ext._test.takeInbox();
  const byItem = Object.fromEntries(made.map((s) => [s.inbox.id, s]));
  const fromPath = byItem[items[0].id];
  assert.deepEqual([fromPath.source_file, fromPath.source_sig], [items[0].file, sig(items[0].file)]);
  for (const s of [byItem[items[1].id], byItem[odd.id], byItem[raw.id]]) assert.deepEqual([s.source_file, s.source_sig], [undefined, undefined]);
});
