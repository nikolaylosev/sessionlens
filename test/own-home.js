"use strict";
/* A home folder of its own for every test process, in the system's temp folder. The extension and the CLI look for
   files in os.homedir(): the orchestrator's inbox (~/.sessionlens), the agents' logs (~/.claude, ~/.codex, ~/.cursor).
   Until 13 Dec 2026 the tests had the person's own: each `npm test` activated the extension with it, and the extension
   took the sessions waiting in the real inbox into a test's temporary store. Two sessions the owner's orchestrator had
   handed over were lost that way, and get_report said "imported". Required by what loads the extension
   (fake-vscode.js), by helpers.js, and by tmp-cleanup.js, so a file run alone with `node --test` has it too. A process
   a test starts gets it with the environment. */
const fs = require("fs");
const os = require("os");
const path = require("path");

const real = os.homedir();
const home = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), "sl-own-home-")));
process.env.HOME = home; // os.homedir() reads these at each call: HOME, and USERPROFILE on Windows
process.env.USERPROFILE = home;
delete process.env.CLAUDE_CONFIG_DIR; // names the person's own logs wherever the home is
process.on("exit", () => {
  try {
    fs.rmSync(home, { recursive: true, force: true });
  } catch {
    // still in use (Windows): the system's temp folder is cleaned in its own time
  }
});

module.exports = { home, real };
