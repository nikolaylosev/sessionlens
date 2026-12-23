"use strict";
/* The characters a reader does not see (0.8.13, Lens.visible): in the owner's session 44 a finding of the model's
   review called a branch unreachable because it read `== ""` where the code had `== "\u0080"`. They are written out as
   ⟨U+0080⟩ in the panel and in what a model reads, and a model's quote of such a line is checked against the session read
   the same way. Made-up content only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { load, M } = require("./helpers");
const { bootHost, openPage } = require("./host-panel");

const { Lens } = load();
require(M("i18n.js")).set("en");
const LensAI = require(M("ai.js"));
const LensSuggest = require(M("suggest.js"));

const CODE = 'def split_case(value):\n    if value == "\u0080":\n        return None  # the marker of an empty case\n    return value.strip()\n';

test("visible: control, C1, zero-width, bidirectional and BOM characters written out; tab, line breaks, no-break space and emoji kept", () => {
  assert.equal(Lens.visible('a == "\u0080"'), 'a == "⟨U+0080⟩"');
  assert.equal(Lens.visible("\u0000\u0007\u001b\u007f\u009f"), "⟨U+0000⟩⟨U+0007⟩⟨U+001B⟩⟨U+007F⟩⟨U+009F⟩");
  assert.equal(
    Lens.visible("soft\u00adhyphen zero\u200bwidth \u200e\u202e\u2066 \ufeffbom"),
    "soft⟨U+00AD⟩hyphen zero⟨U+200B⟩width ⟨U+200E⟩⟨U+202E⟩⟨U+2066⟩ ⟨U+FEFF⟩bom",
  );
  assert.equal(Lens.visible("a\tb\nc\r\nd\u00a0e ⚠️ ок"), "a\tb\nc\r\nd\u00a0e ⚠️ ок");
  assert.equal(Lens.visible("a\u034fb\u115fc"), "a⟨U+034F⟩b⟨U+115F⟩c", "a combining joiner, a Hangul filler");
  assert.equal(Lens.visible(null), "");
});

test("a model reads them written out, and its quote of such a line is found; the misread one is not", async () => {
  const session = {
    spec: "",
    findings: [],
    events: [
      { seq: 0, kind: "user", text: "Check the case splitter" },
      { seq: 1, kind: "write", file: "qa/cases.py", new_content: CODE },
    ],
  };
  const sent = [];
  const verify = async (evidence) => {
    LensAI.setKeyStatus({ anthropic: true });
    LensAI.setTransport(async (a) => {
      sent.push(a.user);
      return { text: JSON.stringify([{ i: 0, keep: true, evidence, why: "x" }]) };
    });
    try {
      const f = [{ check: "ai_spec_defect", severity: "high", seq: -1, source: "ai", message: "The branch is unreachable", evidence: "" }];
      const r = await LensAI.verify(session, f, { provider: "anthropic", model: "m", minGapMs: 0, maxRetries: 0 });
      return r.kept.length ? "kept" : "dropped";
    } finally {
      LensAI.setTransport(null);
      LensAI.setKeyStatus(null);
    }
  };
  assert.equal(await verify('if value == "⟨U+0080⟩":\n        return None'), "kept");
  assert.ok(sent[0].includes('if value == "⟨U+0080⟩":') && !sent[0].includes("\u0080"), "the request has it written out");
  assert.equal(await verify('if value == "":\n        return None'), "dropped", "the misread line");
  assert.equal(LensAI.quoteStep(session.events, 'if value == "⟨U+0080⟩": return None # the marker'), 1);
  // a suggestion's quote, as the model copied it from its materials
  assert.equal(LensSuggest.quoteFound(session.events, 1, 'if value == "⟨U+0080⟩":'), true);
  assert.equal(LensSuggest.quoteFound(session.events, 1, 'if value == "":'), false);
});

test("in the panel: a finding's quote and code, and a step's command, show them written out and marked", async () => {
  const { createStore } = require("../store.js");
  const at = new Date(2026, 11, 23, 12).toISOString();
  const s = {
    id: "inv1",
    name: "invisible",
    profile: "qa-python",
    created: at,
    events: [
      { seq: 0, kind: "user", text: "Check the case\u200b splitter" },
      { seq: 1, kind: "write", file: "qa/cases.py", new_content: CODE },
      { seq: 2, kind: "run_other", tool: "Bash", cmd: "grep -n '\u0080' qa/cases.py" },
    ],
    findings: [
      {
        check: "ai_spec_defect",
        severity: "high",
        seq: -1,
        source: "ai",
        message: "The branch is unreachable",
        evidence: 'if value == "\u0080":',
        code: '    if value == "\u0080":',
      },
    ],
    verdicts: {},
  };
  // a model's suggestion quotes the line as its materials gave it
  s.suggest = LensSuggest.fromAnswer(
    {
      findings: [
        { id: "F1", variants: [{ verdict: "false", reason: "The marker is a character.", evidence: { seq: 1, quote: 'if value == "⟨U+0080⟩":' }, note: "" }] },
      ],
    },
    s.findings,
    s.events,
    { model: "sonnet", at },
  );
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sl-invisible-"));
  const st = createStore({ dir: path.join(dir, "sessions") });
  await st.open();
  await st.put(s, { analyzedGen: Lens.analysisGen({ ruleOverrides: {}, lint: false, epoch: 0 }) });
  const h = bootHost({
    storageDir: dir,
    globalState: { storageVersion: 2, settings: { profile: "qa-python", lint: false, rulesTarget: "claude", modelPool: [], defaultModelId: null } },
  });
  const p = await openPage(h, { sessionId: s.id });
  await p.ready();
  const card = p.document.querySelector("#findings .f.ai") || p.document.querySelector("#findings .f");
  assert.ok(card, "the finding's card");
  const marks = (el) => [...el.querySelectorAll(".inv")].map((x) => x.textContent);
  assert.deepEqual(marks(card), ["⟨U+0080⟩", "⟨U+0080⟩", "⟨U+0080⟩"], "in the quote, the code and the suggestion's quote");
  assert.ok(!card.querySelector(".sg-why .warn"), "the suggestion's quote is found");
  assert.ok(!card.textContent.includes("\u0080"));
  assert.deepEqual(marks(p.document.querySelector("#e2")), ["⟨U+0080⟩"], "in the step's command");
  assert.deepEqual(marks(p.document.querySelector("#e0")), ["⟨U+200B⟩"], "in a message");
  assert.deepEqual(p.errors, []);
  p.close();
});
