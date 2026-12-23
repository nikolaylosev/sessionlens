"use strict";
/* Every literal key of the UI's strings has English text (0.8.13). T() gives the key itself for a key it does not know,
   and nothing failed: "model_said" and "dropped_count_dup" were never in media/i18n.js, and the panel showed the raw key
   under every dropped finding. A key built while running ("sev_" + k) is not read here. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { root } = require("./helpers");

const I18N = require(path.join(root, "media", "i18n.js"));
const GENERATED = /^(?:app|claude-hook|cursor-hook|tree-sitter|vendor-.*)\.js$/;
const files = [
  ...["src/webview", "src/hook", "cli/lib", "media"].flatMap((d) =>
    fs
      .readdirSync(path.join(root, d))
      .filter((f) => f.endsWith(".js") && !(d === "media" && GENERATED.test(f)))
      .map((f) => path.join(d, f)),
  ),
  "extension.js",
];
// T("key"), I18N.t("key"), I().t("key"): a string literal as the whole first argument
const CALL = /(?:\bT|\.t)\(\s*(["'`])([a-z][a-z0-9_]*)\1\s*[,)]/g;
// T(cond ? "a" : "b"): both keys
const PICK = /(?:\bT|\.t)\([^"'`;\n]*?\?\s*(["'])([a-z][a-z0-9_]*)\1\s*:\s*(["'])([a-z][a-z0-9_]*)\3/g;

test("each key the code names has English text", () => {
  const missing = [];
  let seen = 0;
  for (const f of files) {
    const text = fs.readFileSync(path.join(root, f), "utf8");
    for (const m of text.matchAll(CALL)) {
      seen++;
      if (!I18N.has("en", m[2])) missing.push(`${f}: ${m[2]}`);
    }
    for (const m of text.matchAll(PICK))
      for (const k of [m[2], m[4]]) {
        seen++;
        if (!I18N.has("en", k)) missing.push(`${f}: ${k}`);
      }
  }
  const html = fs.readFileSync(path.join(root, "media", "sidepanel.html"), "utf8");
  for (const m of html.matchAll(/data-i18n(?:-[a-z]+)?="([a-z][a-z0-9_]*)"/g)) {
    seen++;
    if (!I18N.has("en", m[1])) missing.push(`media/sidepanel.html: ${m[1]}`);
  }
  assert.ok(seen > 500, `${seen} keys read: the pattern still finds the calls`);
  assert.deepEqual(missing, []);
});
