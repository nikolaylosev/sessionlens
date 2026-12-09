"use strict";
/* The profile's hint at import (Phase 12, step E, 0.1.157; RFC §7, decided 08.12): when the profile picked shows no
   sign in the session and another stack does (the runner the agent ran, the test files it wrote, the project's
   manifests when its folder is open in the window), the person picks before the session is made. The Profile list
   stays as it is. Made-up sessions and projects only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { load, root } = require("./helpers");
const { bootHost, openPage } = require("./host-panel");
const { fakeVscode, loadExtension, fakeContext, fakeWebviewView } = require("./fake-vscode");
const V = require(path.join(root, "validate.js"));

const { Lens } = load();
const run = (cmd) => ({ kind: "run_other", cmd });
const wrote = (file, new_content = "") => ({ kind: "write", file, new_content });
const pkg = (deps) => ({ name: "package.json", text: JSON.stringify({ devDependencies: deps }) });
const hint = (events, current, manifests) => Lens.profileHint(events, current, manifests);
const guess = (events, current, manifests) => (hint(events, current, manifests) || {}).profile || null;

test("each stack by what the agent ran and wrote", () => {
  assert.equal(guess([run("npx cypress run --spec cypress/e2e/cart.cy.ts")], "qa-ts"), "qa-cypress");
  assert.equal(guess([run("npx detox test -c ios.sim")], "qa-ts"), "qa-detox");
  assert.equal(guess([run("npx playwright test")], "qa-python"), "qa-ts");
  assert.equal(guess([run("pytest -q tests/")], "qa-ts"), "qa-python");
  assert.equal(guess([run("python3 -B -m unittest discover")], "qa-ts"), "qa-python");
  assert.equal(guess([run("./mvnw -q test")], "qa-ts"), "qa-java");
  assert.equal(guess([run("dotnet test Shop.Tests")], "qa-ts"), "qa-c#");
  assert.equal(guess([run("robot tests/login.robot")], "qa-ts"), "qa-robot");
  assert.equal(guess([run("robot --version")], "qa-ts"), null, "asking for the version runs nothing");
  // two test files are enough; one file alone is not
  assert.equal(guess([wrote("tests/test_cart.py"), wrote("tests/test_login.py")], "qa-ts"), "qa-python");
  assert.equal(guess([wrote("tests/test_cart.py")], "qa-ts"), null);
  assert.equal(guess([wrote("src/test/java/CartTest.java"), wrote("src/test/java/LoginTests.java")], "qa-python"), "qa-java");
  assert.equal(guess([wrote("Shop.Tests/CartTests.cs"), wrote("Shop.Tests/LoginTest.cs")], "qa-python"), "qa-c#");
  assert.equal(guess([wrote("tests/login.robot"), wrote("tests/cart.robot")], "qa-python"), "qa-robot");
});

test("a JS or TS test file by what it calls: cy.* is Cypress, detox is Detox, the rest Playwright, Jest or Vitest", () => {
  const two = (a, b) => [wrote(a[0], a[1]), wrote(b[0], b[1])];
  assert.equal(guess(two(["e2e/cart.ts", "cy.visit('/cart')"], ["e2e/login.ts", "cy.get('#user')"]), "qa-ts"), "qa-cypress");
  assert.equal(
    guess(two(["e2e/cart.test.js", "import { device } from 'detox';"], ["e2e/login.test.js", "await device.reloadReactNative();"]), "qa-ts"),
    "qa-detox",
  );
  assert.equal(guess(two(["tests/cart.spec.ts", ""], ["tests/login.spec.ts", ""]), "qa-python"), "qa-ts");
  assert.equal(guess(two(["src/cart.ts", ""], ["src/login.ts", ""]), "qa-python"), null, "not a test file");
});

test("the project's manifests", () => {
  assert.deepEqual(hint([], "qa-ts", [pkg({ cypress: "13", jest: "29" })]), {
    profile: "qa-cypress",
    reasons: [{ kind: "manifest", text: "package.json", dep: "cypress" }],
  });
  assert.equal(guess([], "qa-python", [pkg({ "@playwright/test": "1.50" })]), "qa-ts");
  assert.equal(guess([], "qa-ts", [{ name: "pyproject.toml", text: '[project]\ndependencies = ["pytest>=8"]' }]), "qa-python");
  assert.equal(guess([], "qa-python", [{ name: "requirements-dev.txt", text: "robotframework==7.1\npytest\n" }]), "qa-robot");
  assert.equal(guess([], "qa-ts", [{ name: "pom.xml", text: "<artifactId>junit-jupiter</artifactId>" }]), "qa-java");
  assert.equal(guess([], "qa-ts", [{ name: "Shop.Tests.csproj", text: '<PackageReference Include="NUnit" />' }]), "qa-c#");
  assert.equal(guess([], "qa-ts", [{ name: "package.json", text: "{ not json" }]), null);
  // the reasons: the manifest and the run before the files, three at most
  const r = hint([wrote("cypress/e2e/a.cy.ts"), wrote("cypress/e2e/b.cy.ts"), wrote("cypress/e2e/c.cy.ts"), run("npx cypress run")], "qa-ts", [
    pkg({ cypress: "13" }),
  ]);
  assert.deepEqual(
    r.reasons.map((x) => x.kind),
    ["manifest", "run", "file"],
  );
});

test("no hint when the profile picked has a sign, two stacks are even, or the profile is a person's choice across languages", () => {
  const cy = [run("npx cypress run"), wrote("cypress/e2e/cart.cy.ts")];
  assert.equal(hint(cy, "qa-cypress"), null);
  assert.equal(hint([...cy, run("npx jest")], "qa-ts"), null, "the profile picked has a sign of its own");
  assert.equal(hint([run("pytest"), run("npx playwright test")], "qa-java"), null, "even");
  for (const p of ["qa-api", "qa-mobile"]) assert.equal(hint(cy, p), null, p);
  assert.equal(guess(cy, "qa-generic"), "qa-cypress", "the fallback gets one");
  assert.equal(hint([], "qa-ts", []), null);
});

// ---------- the host ----------
async function host(folders) {
  const { vscode, registered } = fakeVscode({ workspaceFolders: folders.map((f) => ({ uri: { fsPath: f, toString: () => "file://" + f } })) });
  const ext = loadExtension(vscode);
  ext.activate(fakeContext({ globalState: { settings: {} } }));
  const wv = fakeWebviewView();
  registered.views.sessionlensView.resolveWebviewView(wv.view);
  await wv.send("secret:status", {});
  return wv;
}

test("host: the manifests of a folder open in the window, by name only; elsewhere, none", async () => {
  const project = fs.mkdtempSync(path.join(os.tmpdir(), "sl-hint-project-"));
  fs.writeFileSync(path.join(project, "package.json"), JSON.stringify({ devDependencies: { cypress: "13" } }));
  fs.writeFileSync(path.join(project, "Shop.Tests.csproj"), "<Project />");
  fs.writeFileSync(path.join(project, "notes.txt"), "secret");
  fs.writeFileSync(path.join(project, "pyproject.toml"), "x".repeat(256 * 1024 + 1));
  fs.mkdirSync(path.join(project, "app"));
  fs.writeFileSync(path.join(project, "app", "package.json"), "{}");
  const wv = await host([project]);
  const names = (r) => r.files.map((f) => f.name).sort();
  assert.deepEqual(names(await wv.send("project:manifests", { dir: project })), ["Shop.Tests.csproj", "package.json"], "no other file; none over 256 KB");
  assert.deepEqual(names(await wv.send("project:manifests", { dir: path.join(project, "app") })), ["package.json"], "a folder inside one open");
  const other = fs.mkdtempSync(path.join(os.tmpdir(), "sl-hint-other-"));
  fs.writeFileSync(path.join(other, "package.json"), "{}");
  assert.deepEqual(await wv.send("project:manifests", { dir: other }), { files: [] }, "not open in this window");
  assert.deepEqual(await wv.send("project:manifests", { dir: "relative/path" }), { files: [] });
  // a relative path would be read from the host's own folder: here, open in the window and with a package.json
  const here = await host([process.cwd()]);
  assert.deepEqual(await here.send("project:manifests", { dir: "." }), { files: [] });
  const none = await host([]);
  assert.deepEqual(await none.send("project:manifests", { dir: project }), { files: [] }, "no folder open");
  assert.ok(V.validate("project:manifests", { dir: "a\nb" }));
  assert.ok(V.validate("project:manifests", {}));
  assert.equal(V.validate("project:manifests", { dir: project }), null);
});

// ---------- the panel ----------
const click = (p, el) => el.dispatchEvent(new p.window.MouseEvent("click", { bubbles: true }));
const puts = (p) => p.sent.filter((m) => m.type === "session:put");
async function until(fn, ms = 5000) {
  const t = Date.now();
  while (!fn()) {
    if (Date.now() - t > ms) throw new Error("timed out");
    await new Promise((r) => setTimeout(r, 20));
  }
}
// a Claude Code session in the project that ran Cypress
const CYPRESS = (cwd) =>
  [
    { type: "user", cwd, message: { role: "user", content: "Write the cart tests" } },
    { type: "assistant", cwd, message: { role: "assistant", content: [{ type: "tool_use", id: "t1", name: "Bash", input: { command: "npx cypress run" } }] } },
    { type: "user", cwd, message: { role: "user", content: [{ type: "tool_result", tool_use_id: "t1", content: "All specs passed!" }] } },
  ]
    .map((r) => JSON.stringify(r))
    .join("\n");

async function importing(answer) {
  const project = fs.mkdtempSync(path.join(os.tmpdir(), "sl-hint-panel-"));
  fs.writeFileSync(path.join(project, "package.json"), JSON.stringify({ devDependencies: { cypress: "13" } }));
  const h = bootHost({
    vscode: { workspaceFolders: [{ uri: { fsPath: project, toString: () => "file://" + project } }] },
    globalState: { settings: { profile: "qa-ts", rulesTarget: "claude", modelPool: [], defaultModelId: null } },
  });
  const page = await openPage(h);
  await page.ready();
  page.document.querySelector("#paste").value = CYPRESS(project);
  page.document.querySelector("#paste-name").value = "cart";
  click(page, page.document.querySelector("#paste-go"));
  await until(() => page.document.querySelector(".sl-modal-msg"));
  const msg = page.document.querySelector(".sl-modal-msg").textContent;
  const buttons = [...page.document.querySelectorAll(".sl-modal-actions button")];
  click(
    page,
    buttons.find((b) => b.textContent === answer),
  );
  await new Promise((r) => setTimeout(r, 100));
  await page.idle();
  return { page, msg, buttons: buttons.map((b) => b.textContent) };
}

test("panel: the person is asked, with the reasons; Import as uses the stack, Keep the one picked, Cancel makes nothing", async () => {
  const use = await importing("Import as qa-cypress");
  assert.equal(
    use.msg,
    "This session looks like qa-cypress, not qa-ts: package.json lists cypress; the agent ran npx cypress run. Import it as qa-cypress? The Profile list stays as it is.",
  );
  assert.deepEqual(use.buttons, ["Import as qa-cypress", "Keep qa-ts", "Cancel"]);
  await until(() => puts(use.page).length);
  const s = puts(use.page).pop().payload.session;
  assert.equal(s.profile, "qa-cypress");
  assert.equal(s.events.find((e) => /cypress run/.test(e.cmd || "")).kind, "run_tests", "imported with Cypress's runners");
  assert.equal(use.page.document.querySelector("#profile").value, "qa-ts", "the Profile list stays");
  use.page.close();
  const keep = await importing("Keep qa-ts");
  await until(() => puts(keep.page).length);
  assert.equal(puts(keep.page).pop().payload.session.profile, "qa-ts");
  keep.page.close();
  const cancel = await importing("Cancel");
  await new Promise((r) => setTimeout(r, 100));
  assert.equal(puts(cancel.page).length, 0);
  assert.deepEqual(cancel.page.errors, []);
  cancel.page.close();
});

// ---------- the CLI (0.1.159): one line on stderr, the review goes on with the profile given ----------
const { run: cliRun } = require(path.join(root, "cli", "lib", "cli.js"));
async function cli(args, cwd) {
  let out = "",
    err = "";
  const code = await cliRun(args, { stdout: { write: (t) => (out += t) }, stderr: { write: (t) => (err += t) }, env: {}, cwd });
  return { code, out, err };
}
// a Claude Code log of a session in `project` that ran `cmd`
function cliLog(dir, project, cmd) {
  const rec = (o) => JSON.stringify(Object.assign({ cwd: project, timestamp: "2026-12-09T10:00:00.000Z" }, o));
  const lines = [rec({ type: "user", message: { role: "user", content: "Write the tests" } })];
  if (cmd) {
    lines.push(rec({ type: "assistant", message: { role: "assistant", content: [{ type: "tool_use", id: "t1", name: "Bash", input: { command: cmd } }] } }));
    lines.push(rec({ type: "user", message: { role: "user", content: [{ type: "tool_result", tool_use_id: "t1", content: "1 passed" }] } }));
  }
  const file = path.join(dir, "session.jsonl");
  fs.writeFileSync(file, lines.join("\n") + "\n");
  return file;
}

test("CLI: a session of another stack says so on stderr, and the review goes on with the profile given", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sl-cli-hint-"));
  const log = cliLog(dir, dir, "pytest -q tests/");
  const r = await cli(["analyze", log, "--profile", "qa-ts", "--json"], dir);
  assert.match(
    r.err,
    /sessionlens: .*session\.jsonl: this session looks like qa-python, not qa-ts: the agent ran pytest -q tests\/\. If it is, run it again with --profile qa-python\n/,
  );
  assert.equal(JSON.parse(r.out).profile, "qa-ts", "the report is still the profile given");
  assert.doesNotMatch((await cli(["analyze", log, "--profile", "qa-python", "--json"], dir)).err, /looks like/, "the right profile");
  assert.doesNotMatch((await cli(["analyze", log, "--profile", "qa-api", "--json"], dir)).err, /looks like/, "a profile across languages");
  // a folder of sessions: per session
  assert.match((await cli(["analyze", dir, "--profile", "qa-ts", "--json"], dir)).err, /looks like qa-python/);
});

test("CLI: the project's manifests only when its folder is the one the CLI runs in, or inside it", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sl-cli-hint-"));
  const project = path.join(dir, "shop");
  fs.mkdirSync(project);
  fs.writeFileSync(path.join(project, "package.json"), JSON.stringify({ devDependencies: { cypress: "13.0.0" } }));
  const log = cliLog(dir, project, null);
  const said = "this session looks like qa-cypress, not qa-python: package.json lists cypress";
  assert.ok((await cli(["analyze", log, "--profile", "qa-python"], dir)).err.includes(said), "the session's folder inside the CLI's");
  assert.ok((await cli(["analyze", log, "--profile", "qa-python"], project)).err.includes(said), "the same folder");
  const elsewhere = fs.mkdtempSync(path.join(os.tmpdir(), "sl-cli-hint-"));
  assert.doesNotMatch((await cli(["analyze", log, "--profile", "qa-python"], elsewhere)).err, /looks like/, "a folder the log names elsewhere is not read");
});

test("a runner's name in a search or a printed text is no sign of its stack (0.1.159)", () => {
  // the owner's DD24 session: `find … -name pytest.ini` read as a pytest run
  assert.equal(guess([run("find . -path ./.git -prune -o -name 'pytest.ini' -print"), run("ls tests && grep -rn pytest setup.cfg")], "qa-ts"), null);
  assert.equal(guess([run("cd qa && pytest -q")], "qa-ts"), "qa-python", "a run after a cd");
  assert.equal(guess([run('uv pip install -q "pytest<8" mock'), run("pytest --collect-only -q")], "qa-ts"), null, "an install, a list");
  // the reason is the part that runs the tests, on one line, not the whole command
  const h = hint([run("S=/tmp/scratch; cd $S &&\n  python3 -m unittest discover -s tests   -v 2>&1 | tail -5")], "qa-ts");
  assert.deepEqual(h.reasons, [{ kind: "run", text: "python3 -m unittest discover -s tests -v 2>&1" }]);
});
