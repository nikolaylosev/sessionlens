"use strict";
/* The tests never touch the person's home folder (test/own-home.js). A session waits in the inbox of a home that stands
   for the person's: a test file that activates the extension leaves it there. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");
const { home, real } = require("./own-home");
const Inbox = require("../media/inbox.js");

const files = (dir) => fs.readdirSync(dir, { recursive: true }).map(String).sort();

test("the home folder of a test process is its own", () => {
  assert.equal(os.homedir(), home);
  assert.notEqual(home, real);
  assert.ok(home.startsWith(fs.realpathSync.native(os.tmpdir())));
  assert.equal(process.env.CLAUDE_CONFIG_DIR, undefined);
});

test("a test file that activates the extension, run alone, leaves the person's inbox as it is", () => {
  const person = fs.mkdtempSync(path.join(os.tmpdir(), "sl-person-"));
  Inbox.put(person, { name: "waiting", profile: "qa-ts", text: '{"type":"user","message":{"role":"user","content":"Go"}}\n' });
  const before = files(person);
  // without NODE_TEST_CONTEXT the child is a test run of its own
  const env = { ...process.env, HOME: person, USERPROFILE: person };
  delete env.NODE_TEST_CONTEXT;
  const r = spawnSync(process.execPath, ["--test", path.join(__dirname, "session-usage.test.js")], { env, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /pass [1-9]/);
  assert.deepEqual(files(person), before);
});

test("every test file that loads the extension, the panel's host or the CLI has it", () => {
  const dir = __dirname;
  const needs = /require\([^)]*(?:extension\.js|fake-vscode|host-panel|cli(?:\.js|\/lib|", "lib))/;
  const has = (file, seen = new Set()) => {
    if (seen.has(file) || !fs.existsSync(file)) return false;
    seen.add(file);
    const text = fs.readFileSync(file, "utf8");
    if (/require\("\.\/own-home"\)/.test(text)) return true;
    return [...text.matchAll(/require\("(\.\/[\w-]+)"\)/g)].some((m) => has(path.join(dir, m[1] + ".js"), seen));
  };
  const without = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".test.js") && needs.test(fs.readFileSync(path.join(dir, f), "utf8")) && !has(path.join(dir, f)));
  assert.deepEqual(without, []);
});
