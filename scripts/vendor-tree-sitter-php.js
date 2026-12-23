"use strict";
/* The PHP grammar for the qa-php engine (0.8.12): media/tree-sitter-php.wasm, the unmodified out/tree-sitter-php.wasm
   of the npm package tree-sitter-wasms 0.1.13 (tree-sitter-php 0.22, built with tree-sitter-cli 0.20.8, so
   web-tree-sitter 0.20.8 loads it, as it loads the Java, C# and Python grammars of the same package, which are
   byte for byte the ones in media/). The package is 49 MB of grammars, so it is no devDependency: this script
   fetches the pinned tarball with `npm pack`, checks it against the integrity npm publishes for it, and takes the
   one file out.
   node scripts/vendor-tree-sitter-php.js          writes the file (needs the npm registry)
   node scripts/vendor-tree-sitter-php.js --check  fails if the file is not the pinned one (no network) */
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const { execFileSync } = require("child_process");

const PACKAGE = "tree-sitter-wasms@0.1.13";
const INTEGRITY = "sha512-wT+cR6DwaIz80/vho3AvSF0N4txuNx/5bcRKoXouOfClpxh/qqrF4URNLQXbbt8MaAxeksZcZd1j8gcGjc+QxQ==";
const FILE = "package/out/tree-sitter-php.wasm";
const SHA256 = "55bb617b6f01e14bab997861f0b20a2420cf6ba3199ffeb295b9ec398966d8a3";
const OUT = path.join(__dirname, "..", "media", "tree-sitter-php.wasm");

const sha256 = (buf) => crypto.createHash("sha256").update(buf).digest("hex");

function fetchWasm() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sl-ts-php-"));
  try {
    const npm = process.platform === "win32" ? "npm.cmd" : "npm";
    const tgz = execFileSync(npm, ["pack", PACKAGE, "--silent", "--ignore-scripts"], { cwd: dir, encoding: "utf8", shell: process.platform === "win32" })
      .trim()
      .split("\n")
      .pop();
    const bytes = fs.readFileSync(path.join(dir, tgz));
    const got = "sha512-" + crypto.createHash("sha512").update(bytes).digest("base64");
    if (got !== INTEGRITY) throw new Error(`vendor-tree-sitter-php: ${tgz} is not the published ${PACKAGE} (${got})`);
    execFileSync("tar", ["-xzf", tgz, FILE], { cwd: dir });
    const wasm = fs.readFileSync(path.join(dir, FILE));
    if (sha256(wasm) !== SHA256) throw new Error(`vendor-tree-sitter-php: ${FILE} of ${PACKAGE} is not the pinned one`);
    return wasm;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

if (require.main === module) {
  if (process.argv.includes("--check")) {
    if (!fs.existsSync(OUT) || sha256(fs.readFileSync(OUT)) !== SHA256) {
      console.error("media/tree-sitter-php.wasm is not the pinned grammar: run node scripts/vendor-tree-sitter-php.js");
      process.exit(1);
    }
    console.log("vendor-tree-sitter-php: up to date");
  } else {
    const wasm = fetchWasm();
    fs.writeFileSync(OUT, wasm);
    console.log(`vendor-tree-sitter-php: media/tree-sitter-php.wasm (${wasm.length} bytes, from ${PACKAGE})`);
  }
}

module.exports = { PACKAGE, INTEGRITY, SHA256, OUT, sha256 };
