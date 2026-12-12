"use strict";
/* Loaded into every test process (`node --import ./test/tmp-cleanup.js --test`, package.json): a folder a test makes
   with fs.mkdtempSync in the system's temp folder is removed when that process ends. The tests made such folders
   (sl-global-…, sl-home-…, sl-usage-…) and left them: on the owner's machine 12,497 of them by 8 Dec 2026, about a
   hundred more each `npm test`. A folder made elsewhere (in the project, in a folder a test chose) is left alone. */
require("./own-home");
const fs = require("fs");
const os = require("os");
const path = require("path");

const roots = [os.tmpdir()];
try {
  roots.push(fs.realpathSync(os.tmpdir()));
} catch {
  // the temp folder as given is enough
}
const inTemp = (d) => roots.some((r) => path.resolve(String(d)).startsWith(r + path.sep));
const made = [];
const mkdtempSync = fs.mkdtempSync;
fs.mkdtempSync = function (prefix, options) {
  const dir = mkdtempSync.call(this, prefix, options);
  if (typeof dir === "string" && inTemp(dir)) made.push(dir);
  return dir;
};
process.on("exit", () => {
  for (const dir of made)
    try {
      fs.rmSync(dir, { recursive: true, force: true });
    } catch {
      // still in use (Windows) or gone: nothing to do
    }
});
