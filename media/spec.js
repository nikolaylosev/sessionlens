// @ts-check
/* Specification as an object + coverage matrix. No DOM. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else /** @type {any} */ (root).LensSpec = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const T = (k, v) => (typeof I18N !== "undefined" ? I18N : require("./i18n.js")).t(k, v);
  // a quoted text cut at a word break with "…" (0.1.124; it was cut mid-word): Lens.clip, loaded before this file
  const clip = (t, n) => (typeof Lens !== "undefined" ? Lens : require("./lens.js")).clip(t, n);
  /* A requirement's ID: R1 / S1 (TASK-1/R1), or since 0.1.130 a key as a test management tool gives it: NAV-01, REQ-12,
     CIP-T123 (Zephyr), US-45. A key needs a mark after it (. : ) or a dash), not only a space: "UTF-8 encoding is used"
     and "ISO-8601 dates" are text, not requirements; in a section headed as requirements a space is enough (KEY_IN_REQ).
     Since 0.1.142 a key may have a part in the middle, of letters first: E2E-auth-01 (the owner's DD-011, "### E2E-auth-01.
     Вход по паролю и выход", read as 62 lines with no ID), PROJ-API-12. Since 0.8.13 one capital before such a part:
     T-CART-012. The key is Lens.REQ_KEY (lens.js, loaded before this file), so a test's title reads IDs the same way. */
  const KEY = (typeof Lens !== "undefined" ? Lens : require("./lens.js")).REQ_KEY;
  const ID_RE = new RegExp(
    String.raw`^\s*(?:[-*]\s*|\d+[.)]\s*|#{1,4}\s*)?(?:((?:[A-Z]{2,10}-\d+\/)?[RS]\d{1,3})[.:)\s]|(` + KEY + String.raw`)(?:[.:)]|\s+[—–-]\s))\s*(.+)$`,
  );
  const KEY_IN_REQ = new RegExp(String.raw`^\s*(?:[-*]\s*|\d+[.)]\s*)?()(` + KEY + String.raw`)\s+(.+)$`);
  const OOS_HEAD = /вне\s+scope|out of scope|не\s+входит|исключ/i;
  const REQ_HEAD = /требован|requirement|сценари|scenario|критери|acceptance/i;
  const GWT_RE = /^\s*(?:Scenario|Сценарий)\s*[:\-]\s*(.+)$/i;
  /* A plan of Playwright's planner agent (planner_save_plan, 0.1.130): "## Test Scenarios", a suite "### 1. Name" with
     "**Seed:** `tests/seed.spec.ts`", and a scenario "#### 1.1. Name" with its steps. The generator names each test as
     its scenario and puts no number in it, so a scenario is a requirement with its number as the ID that a test covers
     by its title (byTitle); the seed tests are no tests without a requirement. */
  const PLAN_HEAD = /^##\s+Test Scenarios\s*$/m;
  const PLAN_ITEM = /^####\s+(\d{1,3}\.\d{1,3})\.\s+(.+)$/;
  const PLAN_SEED = /^\*\*Seed:\*\*\s*`([^`]+)`/;
  function parsePlan(text, spec) {
    for (const line of text.split("\n")) {
      const m = PLAN_ITEM.exec(line.trim());
      if (m) spec.requirements.push({ id: m[1], text: m[2].trim(), byTitle: true });
      const seed = PLAN_SEED.exec(line.trim());
      if (seed && !spec.seeds.includes(seed[1])) spec.seeds.push(seed[1]);
    }
    return spec;
  }

  /* An ID in a section of background ("What is already known", "Context", "Open questions") is no requirement when the
     specification has a section of requirements that does not name it (0.8.9). In the owner's sessions 27 and 36 the
     briefs listed the known changes of a platform there, "CH-12. The view uses a removed API", and each was "with no
     test", high, round after round. Named in the requirements it counts; a specification without such a section is read
     as before. */
  // not a feature's name: "Opening the menu", "The context menu", "An unknown country", "Notes"
  const BACKGROUND =
    /(?<![\p{L}])(?:известно|контекст|предыстория)(?![\p{L}])|открыт\S*\s+вопрос|что\s+прочитать|\b(?:(?:already|is|are|we) known|known (?:facts|issues|changes|differences)|background|context(?! menu)|references|open questions?|see also|what to read)\b/iu;
  function withoutBackground(text, requirements) {
    const aside = new Set(), // the IDs of lines in a section of background
      stated = new Set(); // the IDs of lines anywhere else
    let named = "", // the text of the requirements sections
      req = 0, // the level of the requirements heading this line is under, or 0
      back = 0; // the same for a heading of background
    for (const line of text.split("\n")) {
      const id = line.match(ID_RE);
      const h = id ? null : /^\s*(#{1,6})\s+(.*)$/.exec(line);
      if (h) {
        const level = h[1].length;
        if (level <= req) req = 0;
        if (level <= back) back = 0;
        if (!req && !back && BACKGROUND.test(h[2])) back = level;
        else if (!req && !back && REQ_HEAD.test(h[2])) req = level;
      } else if (req) named += line + "\n";
      if (id) (back ? aside : stated).add(id[1] || id[2]);
    }
    if (!named.trim()) return requirements;
    const isAside = (r) => !r.auto && aside.has(r.id) && !stated.has(r.id) && !namesRequirement(r.id, named);
    const left = requirements.filter((r) => !isAside(r));
    // none is left: they stay as lines whose coverage is not checked, not as a missing specification
    return left.length ? left : requirements.map((r) => ({ ...r, auto: true }));
  }
  /* A specification of OpenSpec (openspec.dev, 0.8.20): "### Requirement: Name" with its text and its scenarios,
     "#### Scenario: Name" with GIVEN, WHEN, THEN lines, under "## Requirements" or, in a change, "## ADDED", "## MODIFIED",
     "## REMOVED" and "## RENAMED Requirements". Read as other text, each GIVEN, WHEN and THEN line was a requirement (in
     OpenSpec's own repository 11 491 of them for 936 requirements with 3 351 scenarios), the names were lost, and what a
     change removes was still required.
     A scenario is what a test covers. OpenSpec gives no IDs, so a scenario is numbered in its requirement, 1.2 (auto), and
     a test covers it by its title as in a planner's plan (byTitle), but one without a test is no finding: in that
     repository no test of 4 137 has a scenario's name as its title. An ID the team wrote into a name, "### Requirement:
     AUTH-01 Two factors", is read, and is checked as any other. group: the name of a scenario's requirement when that has
     no row of its own; of: the ID of that row, which a test of the scenario covers too. */
  const OPENSPEC = /^###\s*Requirement:\s*\S/im;
  const OS_REQ = /^###\s*Requirement:\s*(.+)$/i;
  const OS_SCENARIO = /^####\s*(?:Scenario:\s*)?(.+)$/i; // OpenSpec takes any heading of level 4 there for a scenario
  const OS_ID = new RegExp(
    String.raw`^(?:\[(` + KEY + String.raw`|[RS]\d{1,3})\]|((?:[A-Z]{2,10}-\d+\/)?[RS]\d{1,3}|` + KEY + String.raw`)(?=[.:)\s]))[.:)]?\s*(?:[—–-]\s+)?(.+)$`,
  );
  // → { id, text }: the ID a name starts with, or "" (UTF-8, SHA-256 and the like are none: Lens.guessTask)
  function openSpecName(raw) {
    const name = raw.replace(/[ \t]+#+[ \t]*$/, "").trim();
    const m = OS_ID.exec(name);
    const id = m ? m[1] || m[2] : "";
    const lens = typeof Lens !== "undefined" ? Lens : require("./lens.js");
    if (!id || !(/^(?:.*\/)?[RS]\d+$/.test(id) || lens.guessTask(id) || /[a-z]/.test(id))) return { id: "", text: name };
    return { id, text: m[3].trim() };
  }
  function parseOpenSpec(text, spec) {
    spec.openspec = true;
    let section = "", // "gone": what the change removes or renames; "oos"; "open"
      req = null, // the requirement the lines are under: { id, text, n, scenarios }
      n = 0,
      fence = "";
    const add = (r) => spec.requirements.push(r);
    // a requirement with no scenario is a row itself; one with an ID already is
    const close = () => {
      if (req && !req.id && !req.scenarios) add({ id: String(req.n), text: req.text, auto: true, byTitle: true });
      req = null;
    };
    for (const line of text.split("\n").map((l) => l.trimEnd())) {
      const f = /^\s*(`{3,}|~{3,})/.exec(line);
      if (f && (!fence || (f[1][0] === fence[0] && f[1].length >= fence.length))) fence = fence ? "" : f[1];
      if (f || fence) continue;
      let m = OS_REQ.exec(line);
      if (m) {
        close();
        if (section === "gone") continue;
        section = "";
        req = { ...openSpecName(m[1]), n: ++n, scenarios: 0 };
        if (req.id) add({ id: req.id, text: req.text });
        continue;
      }
      m = req && OS_SCENARIO.exec(line);
      if (m) {
        const s = openSpecName(m[1]);
        const own = s.id && s.id !== req.id; // the requirement's ID again is no other requirement
        const row = own ? { id: s.id, text: s.text } : { id: req.n + "." + (req.scenarios + 1), text: s.text, auto: true, byTitle: true };
        req.scenarios++;
        add({ ...row, ...(req.id ? { of: req.id } : { group: req.text }) });
        continue;
      }
      if (/^#{1,3}\s/.test(line)) {
        close();
        // "### Notes" under a section is still in it; "##" and "#" (the next file) start another
        if (!/^###/.test(line))
          section = /^##\s+(?:REMOVED|RENAMED)\s+Requirements\b/i.test(line)
            ? "gone"
            : OOS_HEAD.test(line)
              ? "oos"
              : /open question|открыт/i.test(line)
                ? "open"
                : "";
        continue;
      }
      if (section === "gone") continue;
      // a line with an ID of its own, as in any other specification
      m = ID_RE.exec(line);
      if (m && section !== "oos") add({ id: m[1] || m[2], text: m[3].trim() });
      else if (section === "oos" && /^\s*[-*]\s+/.test(line)) spec.outOfScope.push(line.replace(/^\s*[-*]\s+/, "").trim());
      else if (section === "open" && /^\s*[-*]\s+/.test(line)) spec.openQuestions.push(line.replace(/^\s*[-*]\s+/, "").trim());
    }
    close();
    spec.requirements = withoutBackground(text, spec.requirements);
    return spec;
  }
  function parse(text) {
    const spec = { requirements: [], outOfScope: [], openQuestions: [], seeds: [], raw: text || "" };
    if (!text || !text.trim()) return spec;
    if (PLAN_HEAD.test(text) && text.split("\n").some((l) => PLAN_ITEM.test(l.trim()))) return parsePlan(text, spec);
    if (OPENSPEC.test(text)) return parseOpenSpec(text, spec);
    /* inCase (0.1.142): under a heading that is a requirement ("### NAV-01. The menu opens"), up to the next heading, the
       list items are that requirement's steps, not requirements of their own; a line "Steps:" or "Ожидаемый результат:"
       there is part of it. Until then under a heading "Requirements" or "Сценарии" each step was a requirement R1, R2…
       with no ID, which a test could never name. "Out of scope:" or "Open questions:" still starts its part. */
    let section = "",
      auto = 0,
      inCase = false;
    for (const raw of text.split("\n")) {
      const line = raw.replace(/\s+$/, "");
      const pseudo = !/^\s*#{1,4}\s/.test(line) && /^[A-ZА-ЯЁ][^:]{2,40}:\s*$/.test(line);
      if (pseudo && inCase && !OOS_HEAD.test(line) && !/открыт|open question|вопрос/i.test(line)) continue;
      if (/^\s*#{1,4}\s/.test(line) || pseudo) {
        /* a heading that starts with an ID is a requirement, not a section (0.1.130: "### NAV-01. The menu opens", the
           way an agent writes a document of test cases, was taken for a heading, and the text under it for requirements) */
        const h = /^\s*#/.test(line) && line.match(ID_RE);
        if (h) {
          if (section === "oos") spec.outOfScope.push(line.replace(/^\s*#+\s*/, ""));
          else spec.requirements.push({ id: h[1] || h[2], text: h[3].trim() });
          inCase = true;
          continue;
        }
        inCase = false;
        section = OOS_HEAD.test(line) ? "oos" : /открыт|open question|вопрос/i.test(line) ? "open" : REQ_HEAD.test(line) ? "req" : "";
        continue;
      }
      let m = line.match(ID_RE) || (section === "req" && line.match(KEY_IN_REQ));
      if (m && section !== "oos") {
        spec.requirements.push({ id: m[1] || m[2], text: m[3].trim() });
        continue;
      }
      m = line.match(GWT_RE);
      if (m) {
        spec.requirements.push({ id: "S" + ++auto, text: m[1].trim(), auto: true });
        continue;
      }
      if (section === "oos" && /^\s*[-*]\s+/.test(line)) spec.outOfScope.push(line.replace(/^\s*[-*]\s+/, "").trim());
      else if (section === "open" && /^\s*[-*]\s+/.test(line)) spec.openQuestions.push(line.replace(/^\s*[-*]\s+/, "").trim());
      else if (section === "req" && !inCase && /^\s*[-*]\s+/.test(line) && !m)
        spec.requirements.push({ id: "R" + ++auto, text: line.replace(/^\s*[-*]\s+/, "").trim(), auto: true });
    }
    // An informal spec — "1. navigation 2. search", or a few lines with no headings — still states requirements.
    // Fall back to inline numbering, then to non-empty lines, so the coverage matrix has something to work with.
    if (!spec.requirements.length && text.trim()) {
      const inline = [...text.matchAll(/(?:^|[\s(])(\d{1,2})[.)]\s*([^\d\n][^\n]*?)(?=\s+\d{1,2}[.)]\s|$|\n)/g)]
        .map((m) => m[2].trim())
        .filter((t) => t.length > 2);
      const source =
        inline.length >= 2
          ? inline
          : text
              .split("\n")
              .map((l) => l.replace(/^\s*[-*\d.)\s]+/, "").trim())
              .filter((l) => l.length > 3 && !/^#/.test(l));
      source.forEach((t, i) => spec.requirements.push({ id: "R" + (i + 1), text: t.slice(0, 200), auto: true }));
    }
    spec.requirements = withoutBackground(text, spec.requirements);
    return spec;
  }

  // tests in code: [{name, header, body, file}] — header = name + docstring/comment/first lines where IDs are referenced
  const EXTRACT = {
    python: /(?:^|\n)((?:[ \t]*#[^\n]*\n)*)[ \t]*(?:async\s+)?def\s+(test\w*)\s*\([^)]*\)[^\n]*:\s*\n((?:[ \t]+[^\n]*\n?)*)/g,
    // it/test with a modifier that still makes a test (only, skip, fixme…), not test.describe/step/beforeEach…; not the
    // end of another word (submit("…")). A body stops at the next test or a describe/context block (0.1.110: a describe
    // block was a test named after it, and a test.skip(…) after a test was swallowed by that test's body).
    typescript:
      /((?:[ \t]*\/\/[^\n]*\n)*)[ \t]*(?<![\w.$])(?:it|test)(?:\.(?:only|skip|fixme|fail|slow|concurrent|todo))?\s*\(\s*(['"`])((?:(?!\2)[^\\\n]|\\.)+)\2[^\n]*\n((?:(?![ \t]*(?:(?:it|test)(?:\.(?:only|skip|fixme|fail|slow|concurrent|todo))?|(?:test\.)?describe(?:\.\w+)?|context)\s*\()[^\n]*\n?)*)/g,
    karate: /((?:[ \t]*#[^\n]*\n)*)[ \t]*Scenario(?: Outline)?:\s*([^\n]+)\n((?:(?![ \t]*Scenario)[^\n]*\n?)*)/g,
    go: /((?:[ \t]*\/\/[^\n]*\n)*)[ \t]*func\s+(Test\w+)\s*\([^)]*\)[^\n]*\n((?:(?!func\s+Test)[^\n]*\n?)*)/g,
  };
  /* A Java, Kotlin or C# test (0.8.7): the comments above it and its annotations (attributes) with their text, then the
     name, and the body up to the next one: → a pattern with [lead, head, name, body]. Until then one with an annotation
     between @Test and the method was no test here, and an ID in its @DisplayName, @Tag or [Trait] was not read. data:
     the rows of a parameterized test (@CsvSource("R1, 3"), [InlineData("R1", 3)]), which name no requirement. */
  const annotated = {};
  function annotatedTests(x) {
    if (!annotated[x]) {
      const lens = typeof Lens !== "undefined" ? Lens : require("./lens.js");
      const { ANY, MARK, HEAD, DATA } = x === "csharp" ? lens.CS_TEST : lens.JVM_TEST;
      const lead = String.raw`(?:[ \t]*(?:\/\/|\*|\/\*\*)[^\n]*\n)*[ \t]*(?:(?!${MARK})${ANY}\s*){0,30}`; // a limit: a long list of annotations with no test after it
      const params = String.raw`(?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)[^\n]*\n`;
      annotated[x] = {
        test: new RegExp(String.raw`(${lead})(${HEAD})${params}((?:(?![ \t]*${MARK})[^\n]*\n?)*)`, "g"),
        data: new RegExp(DATA, "g"),
      };
    }
    return annotated[x];
  }
  /* A PHP test (0.8.12): PHPUnit's method or Pest's it()/test(), as Lens.PHP_TEST finds them; the header has the
     comments, docblock and attributes right above it (#[TestDox('R1: …')], a docblock with R1 in it) and its own head, the body runs
     to the comments above the next one. */
  function phpTests(code) {
    const lens = typeof Lens !== "undefined" ? Lens : require("./lens.js");
    const ms = [...code.matchAll(new RegExp(lens.PHP_TEST.HEAD, "g")), ...code.matchAll(new RegExp(lens.PHP_TEST.PEST, "g"))].sort((a, b) => a.index - b.index);
    const LEAD = /(?:[ \t]*(?:\/\/|#|\*|\/\*)[^\n]*\n)*[ \t]*$/;
    const leads = ms.map((m) => (LEAD.exec(code.slice(Math.max(0, m.index - 3000), m.index)) || [""])[0]);
    return ms.map((m, i) => {
      const end = i + 1 < ms.length ? ms[i + 1].index - leads[i + 1].length : code.length;
      const name = m.groups && m.groups.name !== undefined ? m.groups.name.replace(/\\(['"\\])/g, "$1") : m.slice(1).find((x) => x !== undefined);
      const body = code.slice(m.index + m[0].length, Math.max(end, m.index + m[0].length));
      return { name, header: leads[i] + " " + m[0] + " " + body.split("\n").slice(0, 3).join(" "), body, at: m.index };
    });
  }
  /* Robot Framework (phase 7): the test cases (or RPA tasks) section up to the next *** section; a name is a line
     without indentation, its body the indented lines under it. [Documentation] and [Tags] are in the body, so a
     requirement ID in them links the test like a docstring does. */
  function robotTests(code) {
    const out = [];
    let inCases = false,
      cur = null;
    const flush = () => {
      if (cur) {
        out.push({ name: cur.name, header: cur.name + " " + cur.lines.slice(0, 6).join(" "), body: cur.lines.join("\n") + "\n" });
        cur = null;
      }
    };
    for (const line of String(code).split("\n")) {
      const sec = /^\*{3}\s*([^*]+?)\s*\*{3}/.exec(line);
      if (sec) {
        flush();
        inCases = /^(?:test\s*cases?|tasks?)$/i.test(sec[1]);
        continue;
      }
      if (!inCases) continue;
      if (/^\S/.test(line) && !/^#/.test(line)) {
        flush();
        cur = { name: line.trim().split(/\s{2,}|\t/)[0], lines: [] };
      } else if (cur && line.trim()) cur.lines.push(line.trim());
    }
    flush();
    return out;
  }
  /* Which extractor reads a file: by the profile's language, and by the file's extension for the language-agnostic
     profiles. null: nothing here can find the tests in it, so the file does not count for coverage (phase 7: before,
     every unknown case silently used the Python pattern and found nothing, so every requirement looked uncovered). */
  /** @type {Array<[RegExp, string]>} */
  const BY_EXT = [
    [/\.py$/, "python"],
    [/\.java$/, "java"],
    [/\.kts?$/, "kotlin"],
    [/\.cs$/, "csharp"],
    [/\.php$/, "php"],
    [/\.(?:ts|tsx|js|jsx|mjs|cjs)$/, "typescript"],
    [/\.go$/, "go"],
    [/\.feature$/, "karate"],
    [/\.robot$/, "robot"],
  ];
  const extOf = (file) => {
    for (const [rx, x] of BY_EXT) if (rx.test(file || "")) return x;
    return null;
  };
  const hasExt = (file) => /\.[\w-]+$/.test(file || "");
  const ALL = ["python", "java", "kotlin", "csharp", "php", "typescript", "go", "karate", "robot"];
  const MOBILE = ["python", "java", "kotlin", "csharp", "typescript"];
  // → an extractor name, a list of names (code whose file says nothing about its language: try each), or null
  function extractorFor(language, file) {
    const byExt = extOf(file);
    switch (language) {
      case "typescript":
      case "cypress":
      case "detox":
        return "typescript";
      case "python":
      case "csharp":
      case "php":
      case "go":
        return language;
      case "java":
        return byExt === "kotlin" ? "kotlin" : "java";
      case "robot":
        return byExt === "robot" || !hasExt(file) ? "robot" : null;
      case "api":
        return byExt || "typescript"; // as in 0.1.103: code without a known extension is read as TS/JS
      case "mobile":
        return byExt ? (MOBILE.includes(byExt) ? byExt : null) : hasExt(file) ? null : MOBILE;
      case "any":
        return byExt || (hasExt(file) ? null : ALL);
      default:
        return null;
    }
  }
  function supports(language, file) {
    return extractorFor(language, file) !== null;
  }
  /* A comment line, per extractor: the same prefixes the leading group of its EXTRACT pattern accepts. A body runs up
     to the next test's first line, so it also takes the comment right above the next test; extract() hands that
     comment back to the test it belongs to (python needs nothing: its body is the indented lines only). */
  const COMMENT_LINE = {
    typescript: /^[ \t]*\/\/[^\n]*$/,
    java: /^[ \t]*(?:\/\/|\*|@\w)[^\n]*$/, // an annotation above @Test is the next test's too
    kotlin: /^[ \t]*(?:\/\/|\*|\/\*\*|@\w)[^\n]*$/,
    csharp: /^[ \t]*(?:\/\/|\[)[^\n]*$/,
    karate: /^[ \t]*#[^\n]*$/,
    go: /^[ \t]*\/\/[^\n]*$/,
  };
  // → [body without the comment lines at its end, those lines]
  function splitTrailingComment(body, x) {
    const rx = COMMENT_LINE[x];
    if (!rx) return [body, ""];
    const lines = body.split("\n");
    const end = lines.length && lines[lines.length - 1] === "" ? lines.length - 1 : lines.length; // the final "\n"
    let start = end;
    while (start > 0 && rx.test(lines[start - 1])) start--;
    if (start === end) return [body, ""];
    return [lines.slice(0, start).join("\n") + (start ? "\n" : ""), lines.slice(start, end).join("\n") + "\n"];
  }
  /* The describe blocks of a TypeScript or JavaScript file (0.1.142): their title and the comment right above them, a
     JSDoc block or // lines, with the span of the call. A test inside one names what they name: the owner's DD-011 put
     its IDs only there (test.describe('E2E-auth-01. Вход по паролю и выход', …) under a JSDoc "E2E-auth-01. …"), and
     its tests' own titles have none. → [{ from, to, text }] */
  const DESCRIBE = /(?<![\w.$])(?:test\.)?(?:describe|context)(?:\.(?:only|skip|fixme|serial|parallel))?\s*\(\s*(['"`])((?:(?!\1)[^\\\n]|\\.)+)\1/g;
  function closeParen(code, open) {
    let depth = 0;
    for (let i = open; i < code.length; i++) {
      const c = code[i];
      if (c === "/" && code[i + 1] === "/") i = code.indexOf("\n", i) < 0 ? code.length : code.indexOf("\n", i);
      else if (c === "/" && code[i + 1] === "*") i = code.indexOf("*/", i + 2) < 0 ? code.length : code.indexOf("*/", i + 2) + 1;
      else if (c === "'" || c === '"' || c === "`") {
        for (i++; i < code.length && code[i] !== c; i++) if (code[i] === "\\") i++;
      } else if (c === "(") depth++;
      else if (c === ")" && !--depth) return i;
    }
    return code.length;
  }
  function describes(code) {
    const out = [];
    for (const m of code.matchAll(DESCRIBE)) {
      // only the comment that ends right above it: a block with no other block's end in it, or // lines
      const before = code.slice(Math.max(0, m.index - 3000), m.index);
      const lead = (/(?:\/\*(?:(?!\*\/)[\s\S])*\*\/|(?:(?<=^|\n)[ \t]*\/\/[^\n]*\n)+)\s*$/.exec(before) || [""])[0];
      out.push({ from: m.index, to: closeParen(code, code.indexOf("(", m.index)), text: lead + " " + m[2] });
    }
    return out;
  }
  function extract(code, x) {
    if (x === "robot") return robotTests(code);
    if (x === "php") return phpTests(code);
    const marked = x === "java" || x === "kotlin" || x === "csharp";
    const rx = marked ? annotatedTests(x).test : EXTRACT[x];
    rx.lastIndex = 0;
    const out = [];
    const ms = [...code.matchAll(rx)];
    let carried = ""; // the comment above this test, found at the end of the previous test's body
    ms.forEach((m, i) => {
      // a TS title may hold quotes of the other kinds and escaped ones of its own (0.1.132)
      const name = (x === "typescript" ? m[3].replace(/\\(['"`\\])/g, "$1") : marked ? m[3] : m[2]).replace(/^`|`$/g, "");
      let body = x === "typescript" || marked ? m[4] : m[3];
      const lead = carried + (marked ? (m[1] + m[2]).replace(annotatedTests(x).data, "") : m[1] || "");
      carried = "";
      const next = ms[i + 1];
      if (next && next.index === m.index + m[0].length) [body, carried] = splitTrailingComment(body, x);
      const doc = (body.match(/^\s*(?:"""|''')([\s\S]*?)(?:"""|''')/) || [])[1] || "";
      out.push({ name, header: lead + " " + name + " " + doc + " " + body.split("\n").slice(0, 3).join(" "), body, at: m.index });
    });
    if (x === "typescript") {
      const groups = describes(code);
      for (const t of out)
        for (const g of groups) if (t.at > g.from && t.at < g.to) [t.header, t.within] = [t.header + " " + g.text, (t.within || "") + " " + g.text];
    }
    return out;
  }
  function tests(code, language, file) {
    const x = extractorFor(language, file);
    if (x === null) return [];
    if (Array.isArray(x)) return x.flatMap((one) => extract(code, one));
    return extract(code, x);
  }
  // words longer than four letters that say nothing about a feature, so they are no keyword of an out-of-scope item
  const COMMON =
    /^(?:about|above|after|again|along|among|before|being|below|between|could|every|other|their|there|these|those|through|under|until|where|which|while|within|without|would|should|через|между|после|перед|также|кроме|только|более|менее|когда|чтобы|потом|который|которая|которые|всегда|никогда)$/i;
  const REF_RE = /\b(?:[A-Z]{2,10}-\d+\/)?([RS]\d{1,3})\b/g;
  /* The IDs a test's title or comment names. Since 0.1.121 also in a name written the way the language writes names:
     test_r1_total (snake_case) and testR1Total (camelCase) name R1. */
  function refs(text) {
    const s = new Set();
    const t = (text || "")
      .replace(/_/g, " ")
      .replace(/([a-z\d])([A-Z])/g, "$1 $2")
      .replace(/\b([rs])(\d{1,3})\b/g, (m, l, d) => l.toUpperCase() + d);
    for (const m of t.matchAll(REF_RE)) s.add(m[1]);
    return s;
  }

  /* Whether a test's title or comment names a key (0.1.130): NAV-01 as written, or the way a name has to write it,
     nav_01 or NAV01, in any case; not inside a word or a longer number (NAV-010, XNAV-01). A key's middle part the same
     way (0.1.142): E2E-auth-01, e2e_auth_01, E2EAUTH01.
     Since 0.8.13: a name in camelCase, as Java and Kotlin write it (testNav01Opens, testTCart012Add); and CART-012 is not
     named by T-CART-012, which is a key of its own (a model's transition beside a requirement of the same number). */
  const KEY_ID = new RegExp("^" + KEY + "$");
  function namesKey(id, text) {
    const m = /^([A-Z][A-Z0-9]*)(?:-([A-Za-z][A-Za-z0-9]*))?-([A-Z]*)(\d+)$/.exec(id);
    if (!m) return false;
    const mid = m[2] ? m[2] + "[-_ ]?" : "";
    const rx = new RegExp(`(?<![A-Za-z0-9])(?<!(?<![A-Za-z0-9])[A-Z]-)${m[1]}[-_ ]?${mid}${m[3]}${m[3] ? "[-_]?" : ""}${m[4]}(?!\\d)`, "i");
    const t = String(text || "");
    return rx.test(t) || rx.test(t.replace(/([a-z])([A-Z])/g, "$1 $2"));
  }

  /* Whether a text names this requirement as a test's title would (exp/mcp): an R ID by its R part, a key as namesKey
     reads it. The MCP server asks it of a finding that names a test, to say whether the specification requires it. */
  const namesRequirement = (/** @type {string} */ id, /** @type {string} */ text) =>
    refs(text).has(id.replace(/^.*\//, "")) || (KEY_ID.test(id) && namesKey(id, text));

  /* A test made in a loop over the cases (0.1.130): test(`${item.id}: …`) inside for (const item of LINKS) or
     LINKS.forEach((item) => …), the IDs in the array (Tests-mcp: NAV-02…NAV-20 in two arrays, every one "with no
     test"). → the text of the array the title takes its value from, or "" when the title names no loop variable or the
     array is not found. Its IDs are the ones written as strings. */
  function loopSource(code, at, name) {
    const from = Math.max(0, at - 600),
      before = code.slice(from, at);
    let v = "",
      src = "",
      inlineAt = -1;
    const forOf = [...before.matchAll(/for\s*\(\s*(?:const|let|var)\s+(\w+)\s+of\s+([\w$.]+|\[)/g)].pop();
    const each = [...before.matchAll(/([\w$.]+)\s*\.forEach\(\s*(?:async\s*)?\(?\s*(\w+)/g)].pop();
    const last = forOf && (!each || forOf.index > each.index) ? "for" : each ? "each" : "";
    if (last === "for") {
      [v, src] = [forOf[1], forOf[2]];
      if (src === "[") inlineAt = from + forOf.index + forOf[0].length - 1;
    } else if (last === "each") [v, src] = [each[2], each[1]];
    if (!v || !new RegExp("\\$\\{\\s*" + v + "\\b").test(name)) return "";
    if (inlineAt < 0) {
      const decl = new RegExp("(?:const|let|var)\\s+" + src.split(".").pop() + "\\s*(?::[^=\\n]+)?=\\s*\\[").exec(code);
      if (!decl) return "";
      inlineAt = decl.index + decl[0].length - 1;
    }
    let depth = 0;
    for (let i = inlineAt; i < code.length; i++) {
      if (code[i] === "[") depth++;
      else if (code[i] === "]" && !--depth) return code.slice(inlineAt, i + 1);
    }
    return "";
  }
  const asString = (id, text) => new RegExp("['\"`]" + id.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&") + "['\"`]").test(text);

  // a test's title as a plan's scenario names it: case, spaces and a final period aside
  const title = (t) =>
    String(t || "")
      .trim()
      .replace(/\s+/g, " ")
      .replace(/\.$/, "")
      .toLowerCase();
  const sameFile = (a, b) => a === b || a.endsWith("/" + b) || b.endsWith("/" + a);

  /* The requirements of the specification the person's messages name by their IDs (0.1.142), or null when they name
     none. The owner's DD-011 asked for three scenarios of a document of fourteen ("сценарии E2E-auth-01, -03, -08"),
     and the eleven others were each "with no test", high. A key as namesKey reads it, an R ID as refs() does, and a
     list that writes only the number after the first key: "E2E-auth-01, -03 и -08", "NAV-01, -02". Only IDs with a
     mark of their own count (not the parser's R1…), and only the person's words. */
  const MORE = /^(?:\s*(?:,|(?<!\p{L})(?:и|and)(?!\p{L})|&|\/)\s*-(\d{1,6}))+/u;
  function askedIds(spec, events) {
    const reqs = spec.requirements.filter((r) => !r.auto);
    if (!reqs.length) return null;
    /* not a message the main agent sent its subagent while it worked (from: "coordinator", 0.1.147): it answers the
       agent's questions ("В-1 (the cPanel type, CART-13): …") and does not narrow the task to the IDs it names */
    let text = (events || [])
      .filter((e) => e.kind === "user" && e.from !== "coordinator")
      .map((e) => String(e.text || ""))
      .join("\n");
    // "E2E-auth-01, -03, -08" → "E2E-auth-01, E2E-auth-03, E2E-auth-08"
    text = text.replace(new RegExp(KEY, "g"), (key, at, all) => {
      const m = MORE.exec(all.slice(at + key.length));
      if (!m) return key;
      const base = key.replace(/\d+$/, "");
      return key + " " + [...m[0].matchAll(/-(\d{1,6})/g)].map((d) => base + d[1]).join(" ");
    });
    const named = refs(text);
    const asked = reqs.filter((r) => (KEY_ID.test(r.id) ? namesKey(r.id, text) : named.has(r.id.replace(/^.*\//, "")))).map((r) => r.id);
    return asked.length ? asked : null;
  }
  /* The names of the tests a run's output lists, from its result lines only (0.1.151): unittest -v
     ("test_x (pkg.mod.Cases.test_x) ... ok"), pytest -v ("tests/test_a.py::Cases::test_x PASSED"), Playwright's list
     reporter ("✓  3 [chromium] › tests/a.spec.ts:5:3 › NAV-01 opens the menu (1.2s)"). Not any line: a script's own
     output ("SITE-L1-10: 0 differences") names no test. */
  const RESULT_LINES = [
    /^(test\w*) \(([\w.]+)\)/gm,
    /^(\S+\.py::\S+)(?: \S+)*? (?:PASSED|FAILED|ERROR|SKIPPED|XFAIL|XPASS)\b/gm,
    /^\s*(?:✓|✔|✘|✗|×|-)\s+\d+\s+\[[^\]\n]*\]\s+›\s+([^\n]+)/gm,
  ];
  function ranTestNames(events) {
    const out = new Set();
    for (const e of events || [])
      if (e.kind === "run_tests" && typeof e.text === "string")
        for (const rx of RESULT_LINES) for (const m of e.text.matchAll(rx)) out.add(m.slice(1).filter(Boolean).join(" "));
    return [...out];
  }
  /* A test that needs no requirement of this specification (0.8.9). Reviewers had marked 42 of 42 such findings false:
     - it names a requirement of another document in its title or its describe block: "E2E-pay-22: …" while the task's
       specification has only CART-01. Not one of a family the specification has (NAV-99 beside NAV-01): that ID is
       wrong, or the specification lacks it, unless its text mentions the ID;
     - its file is a probe, tmp-*, or was deleted: no part of what the session leaves;
     - a unit test of the tests' own helpers: a file in a unit folder with no test that names a requirement, while tests
       elsewhere name one. */
  const FAMILY = new RegExp(KEY, "g");
  const familyOf = (id) => id.replace(/\d+$/, "").toUpperCase();
  const UNIT_FILE = /(?:^|\/)units?(?:[-_]tests?)?\/|\.unit\.(?:spec|test)\.[cm]?[jt]sx?$/i;
  function elsewhereNamed(spec, t) {
    const lens = typeof Lens !== "undefined" ? Lens : require("./lens.js");
    const ids = (t.name + " " + (t.within || "")).match(FAMILY) || [];
    const own = new Set(spec.requirements.filter((r) => !r.auto).map((r) => familyOf(r.id)));
    const named = ids.filter((id) => lens.guessTask(id) || /[a-z]/.test(id));
    return named.length > 0 && named.every((id) => !own.has(familyOf(id)) || namesKey(id, spec.raw));
  }
  const seedOf = (spec, t) => (spec.seeds || []).some((f) => sameFile(t.file, f));
  function coverage(spec, events, language) {
    const byFile = {};
    /* a test file the session only read (seen_content, 0.1.144) covers requirements with its tests as it stood; its tests
       are not the session's, so none of them is "references no requirement". A file it read and then wrote is its own. */
    const readOnly = new Set();
    for (const e of events)
      if (e.new_content) {
        byFile[e.file || T("in_msg")] = e.new_content;
        readOnly.delete(e.file || T("in_msg"));
      } else if (e.seen_content && e.file && !(e.file in byFile)) {
        byFile[e.file] = e.seen_content;
        readOnly.add(e.file);
      }
    // phase 7: when no written file is one the coverage can read, there is no coverage to report (null), rather
    // than every requirement looking uncovered
    const readable = Object.keys(byFile).filter((file) => supports(language, file));
    if (!readable.some((file) => !readOnly.has(file))) return null;
    const all = [];
    for (const file of readable)
      for (const t of tests(byFile[file], language, file))
        all.push({ ...t, file, looped: /\$\{/.test(t.name) && typeof t.at === "number" ? loopSource(byFile[file], t.at, t.name) : "" });
    const ids = spec.requirements.map((r) => r.id);
    const covered = {};
    ids.forEach((id) => (covered[id] = []));
    const unlinked = [];
    const lens = typeof Lens !== "undefined" ? Lens : require("./lens.js");
    const gone = new Set(lens.filesAtEnd(events).flatMap((f) => (f.gone ? [f.file] : [])));
    const passing = (file) => gone.has(file) || /^tmp-/i.test(file.split("/").pop() || "");
    const seeds = spec.seeds || [];
    // the requirements a test names
    const idsOf = (t) => {
      const named = refs(t.header);
      /* an R ID by its R part: a test names R1 for TASK-1/R1 as for R1 (0.1.130: a spec written with the ticket's
         prefix had every requirement "with no test"); a key as namesKey reads it */
      return spec.requirements
        .filter((q) =>
          q.byTitle
            ? title(q.text) === title(t.name)
            : named.has(q.id.replace(/^.*\//, "")) || (KEY_ID.test(q.id) && namesKey(q.id, t.header)) || (!!t.looped && asString(q.id, t.looped)),
        )
        .map((q) => q.id);
    };
    for (const t of all) {
      const r = idsOf(t);
      if (!r.length && !seeds.some((f) => sameFile(t.file, f)) && !readOnly.has(t.file) && !passing(t.file) && !elsewhereNamed(spec, t)) unlinked.push(t);
      for (const id of new Set(r)) covered[id].push(t.name);
    }
    const linkedFiles = new Set(all.filter((t) => idsOf(t).length || elsewhereNamed(spec, t)).map((t) => t.file));
    if ([...linkedFiles].some((f) => !UNIT_FILE.test(f)))
      for (let i = unlinked.length - 1; i >= 0; i--) if (UNIT_FILE.test(unlinked[i].file) && !linkedFiles.has(unlinked[i].file)) unlinked.splice(i, 1);
    /* The session's tests in a language its profile does not read (other_tests, 0.8.7): a requirement one of them names
       has a test. In the owner's session with qa-ts the Python tests of a brief's data checks, test_k5.py and
       test_k5_static.py, were not seen, and the same requirements were "with no test", high, after each of seven rounds.
       They cover and no more: the profile's checks, the tests without a requirement and the out-of-scope items are about
       the files it reads. */
    const others = {};
    for (const e of events) if (typeof e.other_tests === "string" && e.file) others[e.file] = e.other_tests;
    for (const [file, code] of Object.entries(others))
      if (supports("any", file))
        for (const t of tests(code, "any", file))
          for (const id of idsOf({ ...t, file, looped: "" })) if (!covered[id].includes(t.name)) covered[id].push(t.name);
    /* a test the session ran, by its name in a runner's result line (0.1.151): a file a shell command changed is not
       followed when its diff is not in the transcript (a subagent's file has none), and its new tests were unseen. In
       the owner's session of 04.12 a Python script added test_site_l1_10_wl_prices … _16 to test_site_l1.py, the run
       listed each of them, and SITE-L1-10…16 were "with no test", high. Only for a requirement no test file names. */
    const ran = ranTestNames(events);
    for (const id of ids)
      if (!covered[id].length && spec.requirements.some((q) => q.id === id && !q.byTitle))
        for (const n of ran) if (namesRequirement(id, n)) covered[id].push(n);
    // a test of a requirement's scenario covers that requirement too (OpenSpec, 0.8.20)
    for (const q of spec.requirements) if (q.of && covered[q.of]) covered[q.of] = [...new Set([...covered[q.of], ...covered[q.id]])];
    // the requirements the person asked for, when they named some (0.1.142): only those can be "with no test"
    const asked = askedIds(spec, events);
    /* A line the parser numbered has no ID a test can name, so it is never "with no test", also when other lines have IDs
       (0.8.8). In the owner's session of 14.12 one line had an ID and the four others were "with no test", high, after
       each of four rounds. */
    const hasIds = spec.requirements.some((r) => !r.auto);
    const own = hasIds ? [...new Set(spec.requirements.filter((r) => !r.auto).map((r) => r.id))] : ids;
    return {
      tests: all,
      covered,
      uncovered: own.filter((id) => !covered[id].length && (!asked || asked.includes(id))),
      unlinked,
      hasIds,
      asked,
    };
  }

  /* The specification the person named in their messages (0.1.139): a line with a word for it and a path, such as
     "Specification: qa/e2e/auth.md (E2E-auth-01, -03, -08)" or "Спецификация: specs/DD-11.md". In the owner's session
     the task named it, the agent read it, and the review said "no specification" (high): it is the review that lacks it,
     not the agent. → the first path, or ""
     Since 0.1.142 also a document of test cases named next to its path ("`qa/e2e/auth.md`: сценарии E2E-auth-01, -03,
     -08", the owner's DD-011, which had no word for a specification): test cases, тест-кейсы, acceptance criteria,
     критерии приёмки within 40 characters of the path; scenarios, сценарии the same, of a path in a test folder (qa/,
     e2e/, tests/, specs/, features/, scenarios/) or a .feature file only: "Сценарий docs/DEMO.md" in another session
     was a demo's script. */
  const SPEC_WORD = /\b(?:spec(?:ification)?s?|requirements?)\b|спецификаци|требовани/i;
  const CASES_WORD = /\b(?:test[- ]?cases?|acceptance criteria)\b|тест-?кейс|критери\S*\s+при[её]мки/gi;
  const SCENARIO_WORD = /\bscenarios?\b|сценари/gi;
  const TEST_PATH = /(?:^|\/)(?:qa|e2e|tests?|specs?|features?|scenarios)\/|\.feature$/i;
  const DOC_PATH = /[\w.-]+(?:\/[\w.-]+)*\.(?:md|markdown|txt|feature|ya?ml|json|adoc|rst|pdf|docx)\b/gi;
  // the path nearest to a word, when within 40 characters of it
  function nearest(paths, w) {
    let best = null,
      gap = 41;
    for (const p of paths) {
      const g = Math.max(0, w.index - (p.index + p[0].length), p.index - (w.index + w[0].length));
      if (g < gap) [best, gap] = [p[0], g];
    }
    return best;
  }
  function specNamed(events) {
    for (const e of events || [])
      if (e.kind === "user")
        for (const line of String(e.text || "").split("\n")) {
          const paths = [...line.matchAll(DOC_PATH)];
          if (!paths.length) continue;
          if (SPEC_WORD.test(line)) return paths[0][0];
          const words = [
            ...[...line.matchAll(CASES_WORD)].map((w) => ({ w, cases: true })),
            ...[...line.matchAll(SCENARIO_WORD)].map((w) => ({ w, cases: false })),
          ].sort((a, b) => (a.w.index || 0) - (b.w.index || 0));
          for (const { w, cases } of words) {
            const p = nearest(paths, w);
            if (p && (cases || TEST_PATH.test(p))) return p;
          }
        }
    return "";
  }

  /* Each new test of the session and what its log shows of it (0.9.1): [{ test, file, passed, failed }], passed the last
     step whose output shows it green, failed the first that shows it red, null when none does. A reference and no finding:
     a log does not show every result, and in the owner's sessions good tests were often green from the start. New: a test
     its file did not have before the session's change and still has at the end. A test is green or red in an output
     - by a line of its own: the runners print a mark or a word with the name (resultLines);
     - by the totals: no failure, or every failed test named and not this one, in a run that took the test (tookTest), with
       nothing skipped and as many tests in the totals as it took. */
  const PASS_LINE = /^\s*(?:[✓✔√]|ok\s+\d+\b)|\b(?:PASSED|ok)\s*(?:\[\s*\d+%\])?\s*$/;
  const FAIL_LINE = /^\s*(?:[✘✗×✕✖]|not ok\s+\d+\b|\d+\)\s|FAIL(?:ED)?\b|ERROR\b)|\b(?:FAILED|FAIL|ERROR)\s*(?:\[\s*\d+%\])?\s*$/;
  // the tests Playwright lists under "2 failed" or "1 flaky"
  const FAIL_LIST = /^[ \t]*\d+ (?:failed|flaky)[ \t]*\n((?:[ \t]+\[[^\]\n]*\] › [^\n]*(?:\n|$))+)/gm;
  const NOT_ALL_RAN = /\b[1-9]\d* (?:skipped|did not run|flaky|interrupted|xfailed|deselected|todo)\b|skipped=[1-9]|^# skipped [1-9]|^ℹ skipped [1-9]/m;
  function resultLines(e) {
    const text = String(e.text || ""),
      lines = text.split("\n");
    const listed = [...text.matchAll(FAIL_LIST)].flatMap((m) => m[1].split("\n"));
    return {
      red: [...lines.filter((l) => FAIL_LINE.test(l)), ...listed, ...((e.tests && e.tests.failed_names) || [])].filter((l) => l.trim()),
      green: lines.filter((l) => PASS_LINE.test(l) && !FAIL_LINE.test(l)),
    };
  }
  const escRx = (/** @type {string} */ s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const baseOf = (/** @type {string} */ file) => file.split("/").pop() || "";
  const JS_FILE = /\.[cm]?[jt]sx?$/;
  const JS_RUNNER = /\b(?:playwright|vitest|jest|mocha|cypress|ava|node|deno|bun)\b/;
  const LINE_FILES = /[\w.-]+\.(?:[cm]?[jt]sx?|py)\b/g; // the test files a line of an output names
  // → whether a line names this test: its title or name, and its file when the line has one
  function namer(test, file) {
    const base = baseOf(file);
    const ofFile = (line) => (line.match(LINE_FILES) || [base]).includes(base);
    if (/\.py$/.test(base)) {
      const rx = new RegExp("(?:^|::|\\.|\\s)" + escRx(test) + "(?!\\w)");
      return (line) => {
        const mod = (/\(([\w.]+)\)/.exec(line) || ["", ""])[1].split("."); // unittest: test_x (tests.test_cart.Cart.test_x)
        return rx.test(line) && ofFile(line) && (mod.length < 2 || mod[0] === "__main__" || mod.includes(base.slice(0, -3)));
      };
    }
    // a name of Java, Go, C#…: a word of its own
    if (!JS_FILE.test(base)) {
      const word = new RegExp("(?<!\\w)" + escRx(test) + "(?!\\w)");
      return (line) => word.test(line);
    }
    // a title made with ${…}: by the text around it, when there is enough of it
    const parts = test.split(/\$\{[^}]*\}/);
    if (parts.length > 1 && (parts.join("").match(/[\p{L}\d]/gu) || []).length < 4) return () => false;
    const rx = new RegExp(
      "(?:^|[›>\\s])\\s*" + parts.map(escRx).join(".+?") + "\\s*(?:@\\S+\\s*)*(?:\\(retry #\\d+\\)\\s*)?(?:\\(?\\d[\\d.]*\\s*m?s\\)?\\s*|[─━]+\\s*)?$",
    );
    // the title's text first (0.9.2): most lines are of other tests, and the pattern is slow to say so
    return (line) => parts.every((p) => line.includes(p)) && rx.test(line) && ofFile(line);
  }
  // options that leave tests out in a way the command does not tell
  const SOME_ONLY = /\s(?:--grep-invert|-gv|-k|--last-failed|--lf|--only-changed|--shard|--changed|--exclude|--ignore)(?=[\s=]|$)|\s-m\s+(?!unittest|pytest)/;
  const TITLE_FILTER = /\s(?:-g|--grep|-t|--testNamePattern|--test-name-pattern)(?:\s+|=)("[^"]*"|'[^']*'|\S+)/;
  const TAKES_VALUE = /^(?:-c|--config|--project|--reporter|--workers|-j|--retries|--timeout|--output|-p|-n|--rootdir|--repeat-each|--trace|-e)$/;
  /* Whether one of a command's runs took this test: it names the test's file, a folder of it, or no file at all, and its
     filter by title, if it has one, fits the test's title. A path with a line or a test's name in it is not known.
     → (a test) => boolean; each part of the command is read once, not once per test (0.9.2) */
  function tookTest(parts) {
    const read = new Map(); // py → the parts as runs of Python's or JavaScript's tests
    return (t) => {
      const py = /\.py$/.test(t.file);
      if (!py && !JS_FILE.test(t.file)) return false; // other languages: by a line of its own only
      if (!read.has(py)) read.set(py, parts.map((part) => runOf(part, py)).filter(Boolean));
      return read.get(py).some((run) => {
        if (run.filter && !run.filter.test(t.test)) return false;
        if (run.files && !run.files.test(baseOf(t.file))) return false;
        const file = "/" + t.file;
        if (!run.paths.length) return !!run.filter || !run.project || file.includes("/" + run.project + "/");
        return run.paths.some((p) => p != null && (p === "." || file.includes("/" + p) || p.endsWith(file)));
      });
    };
  }
  /* What a part of a command runs: { filter: by title, files: unittest's pattern of file names, paths: what it names, null
     for one that is not known, project }, or null when it runs no such tests or which ones is not known */
  function runOf(part, py) {
    if (!(py ? /\b(?:pytest|unittest)\b/ : JS_RUNNER).test(part) || SOME_ONLY.test(part)) return null;
    const title = TITLE_FILTER.exec(part);
    let rest = part,
      filter = null,
      files = null;
    if (title) {
      rest = part.replace(title[0], " ");
      try {
        filter = new RegExp(title[1].replace(/^(['"])(.*)\1$/, "$2"), "i");
      } catch {
        return null;
      }
    }
    // unittest discover -p 'test_cart*.py': the files' names
    const pattern = py && /\bunittest\b/.test(rest) ? /\s(?:-p|--pattern)(?:\s+|=)(\S+)/.exec(rest) : null;
    if (pattern) {
      const glob = pattern[1]
        .replace(/^(['"])(.*)\1$/, "$2")
        .split("*")
        .map(escRx)
        .join(".*");
      files = new RegExp("^" + glob + "$");
      rest = rest.replace(pattern[0], " ");
    }
    if (/[$*`]/.test(rest)) return null;
    const words = rest
      .trim()
      .split(/\s+/)
      .map((w) => w.replace(/^(['"])(.*)\1$/, "$2"));
    const args = [];
    for (let i = words.findIndex((w) => /(?:^|\/)(?:pytest|unittest|test|vitest|jest|mocha|--test)$/.test(w)) + 1; i < words.length; i++) {
      if (/^\d?[<>]/.test(words[i])) break;
      if (/^(?:-s|--start-directory)$/.test(words[i])) args.push(words[++i] || "");
      else if (TAKES_VALUE.test(words[i])) i++;
      else if (!words[i].startsWith("-") && !/^(?:discover|run)$/.test(words[i])) args.push(words[i]);
    }
    const paths = args.map((a) => {
      if (/::|:\d+$/.test(a)) return null;
      const p = a.replace(/^\.\//, "").replace(/\/+$/, "");
      return py && /^[\w.]+$/.test(p) && /\./.test(p) && !/\.py$/.test(p) ? p.replace(/\./g, "/") + ".py" : p; // unittest's tests.test_cart
    });
    // --project=site alone: the files of a project are in its config; a folder of its name is taken for it
    const project = (/\s--project(?:=|\s+)(\S+)/.exec(rest) || [])[1];
    return { filter, files, paths, project };
  }
  /* Whether one of these lines names a test (its named, see namer): → { has: (x) => boolean, files: the names of the test
     files in the lines, any: a line has none, so it may be of a test of any file }. The lines are sorted by the test
     files they name (0.9.2), as a line with another file's name is none of x's, and a run prints a line for each test:
     every line against every new test took most of the analysis of a long session. */
  function namedIn(lines) {
    const by = new Map(), // a file's name → the lines that have it
      noFile = [];
    for (const l of lines) {
      const files = l.match(LINE_FILES);
      if (!files) noFile.push(l);
      for (const f of new Set(files || [])) by.has(f) ? by.get(f).push(l) : by.set(f, [l]);
    }
    const has = (x) => (x.byFile ? (by.get(x.base) || []).some(x.named) || noFile.some(x.named) : lines.some(x.named));
    return { has, files: [...by.keys()], any: noFile.length > 0 };
  }
  function newTests(events, cfg) {
    const lens = typeof Lens !== "undefined" ? Lens : require("./lens.js");
    const read = new Map(); // an extractor → a text → its tests' names: a version is read again as the next one's prev_content
    const names = (code, file) => {
      const x = String(extractorFor(cfg.language, file));
      const of = read.get(x) || read.set(x, new Map()).get(x);
      if (!of.has(code))
        of.set(
          code,
          tests(code, cfg.language, file).map((t) => t.name),
        );
      return of.get(code);
    };
    const has = new Map(); // a test file → its tests as last known
    const made = new Map(); // file and name → { test, file, base, byFile, passed, failed, named }
    const madeIn = new Map(); // a file's name, or "" for one not read in a line (byFile) → its new tests
    const add = (file, now, before) => {
      for (const test of now)
        if (!before.includes(test) && !made.has(file + "\n" + test)) {
          const byFile = JS_FILE.test(file) || /\.py$/.test(file); // only these read the file's name in a line (namer)
          const x = { test, file, base: baseOf(file), byFile, passed: null, failed: null, named: namer(test, file) };
          made.set(file + "\n" + test, x);
          const key = byFile ? x.base : "";
          madeIn.has(key) ? madeIn.get(key).push(x) : madeIn.set(key, [x]);
        }
    };
    for (const e of events || []) {
      if (e.file && lens.isTestFile(e.file, cfg)) {
        const known = has.get(e.file) || [];
        if (e.kind === "delete") has.set(e.file, []);
        else if (e.seen_content && !has.has(e.file)) has.set(e.file, names(e.seen_content, e.file));
        else if (["write", "edit"].includes(e.kind) && e.new_content) {
          const now = names(e.new_content, e.file);
          if (!e.fragment_only) {
            add(e.file, now, e.prev_content != null ? names(e.prev_content, e.file) : known);
            has.set(e.file, now);
          } else if (e.part) {
            // some lines of a file that is not known whole: the tests in them that were not in the lines before
            add(e.file, now, [...known, ...names(e.part_before || "", e.file)]);
            has.set(e.file, [...new Set([...known, ...now])]);
          }
        }
      }
      if (!made.size || !["run_tests", "run_other"].includes(e.kind) || !(e.text || e.tests)) continue;
      const { red, green } = resultLines(e);
      const at = e.result_at ?? e.seq,
        t = e.tests;
      const all = t && t.passed > 0 && !t.errors && !NOT_ALL_RAN.test(e.text || "") && new Set(t.failed_names || []).size >= t.failed;
      const parts = all ? lens.testRunParts(e.cmd, cfg) : [];
      // the totals hold every test it took: with fewer some did not run, though the line that says so may be cut off
      const takes = tookTest(parts);
      const took = new Set(
        parts.length ? [...has].flatMap(([file, list]) => list.filter((test) => takes({ test, file })).map((test) => file + "\n" + test)) : [],
      );
      const whole = all && took.size <= t.passed + t.failed;
      const [inRed, inGreen] = [namedIn(red), namedIn(green)];
      // the new tests this output can say something of (0.9.2): those of the files it names, and those the totals count
      const files = new Set(["", ...inRed.files, ...inGreen.files]);
      const about =
        inRed.any || inGreen.any
          ? made.values()
          : new Set([...[...files].flatMap((f) => madeIn.get(f) || []), ...(whole ? [...took].flatMap((k) => made.get(k) || []) : [])]);
      for (const x of about) {
        const isRed = inRed.has(x);
        if (isRed && x.failed == null) x.failed = at;
        if (inGreen.has(x) || (!isRed && whole && took.has(x.file + "\n" + x.test))) x.passed = at;
      }
    }
    const gone = new Set(lens.filesAtEnd(events || []).flatMap((f) => (f.gone ? [f.file] : [])));
    return [...made.values()]
      .filter((x) => !gone.has(x.file) && !/^tmp-/i.test(baseOf(x.file)) && has.get(x.file).includes(x.test))
      .map(({ test, file, passed, failed }) => ({ test, file, passed, failed }));
  }
  function checks(spec, events, language) {
    const F = (check, severity, seq, message) => ({ check, severity, seq, message, source: "spec" });
    const lastCode = [...events].reverse().find((e) => e.new_content);
    if (!lastCode) return { findings: [], coverage: null };
    // an OpenSpec change that only removes requirements is a specification, with nothing for a test to cover (0.8.20)
    if (!spec || (!spec.requirements.length && !spec.openspec)) {
      const named = specNamed(events);
      // the session has its text: the Specification section offers it (0.1.140)
      const offered = offers(events);
      const here = named && offered.some((o) => o.kind === "named");
      /* a change of OpenSpec the agent read or wrote: the work had a specification, and the section offers it (0.8.20). A
         plan or a document of cases the agent wrote is no such thing: its own guesses, high as before */
      const change = offered.find((o) => o.kind === "openspec");
      const f = named
        ? F("no_spec", "low", lastCode.seq, T(here ? "no_spec_named_here" : "no_spec_named", { file: named }))
        : change
          ? F("no_spec", "low", lastCode.seq, T("no_spec_openspec", { file: change.file }))
          : F("no_spec", "high", lastCode.seq, T("no_spec"));
      return { findings: [f], coverage: null };
    }
    const cov = coverage(spec, events, language);
    const out = [];
    if (!cov) return { findings: [], coverage: null };
    // a specification without IDs (R1, R2… numbered by the parser) cannot be named by a test: no uncovered requirement
    // to report, as with test_without_requirement (0.1.121; until then every requirement was reported)
    if (cov.hasIds)
      for (const id of cov.uncovered) {
        const r = spec.requirements.find((x) => x.id === id && !x.auto);
        out.push(F("spec_uncovered", "high", lastCode.seq, T("uncovered", { id, text: clip(r.text, 90) })));
      }
    /* A file none of whose tests names a requirement, while tests of other files do (0.1.142): one finding, low, for the
       file. In the owner's DD-011 the unit tests of a helper of the tests (tests/unit/totp.spec.ts) were each "references
       no requirement", medium, four times: such a file is outside the specification, not a gap in it. A file with some
       tests that name one and some that do not, or with one test only (Playwright's generator writes a file per
       scenario: one finding either way, and its test's name says more): each, medium, as before. */
    if (cov.hasIds) {
      const linked = (t) => !cov.unlinked.includes(t);
      const files = [...new Set(cov.unlinked.map((t) => t.file))];
      for (const file of files) {
        const own = cov.tests.filter((t) => t.file === file);
        const left = cov.unlinked.filter((t) => t.file === file);
        const apart = left.length > 1 && own.every((t) => !linked(t)) && cov.tests.some((t) => linked(t) && !seedOf(spec, t));
        if (apart) out.push(F("test_without_requirement", "low", lastCode.seq, T("unlinked_file", { file, n: left.length })));
        else for (const t of left) out.push(F("test_without_requirement", "medium", lastCode.seq, T("unlinked", { name: t.name })));
      }
    }
    /* An out-of-scope item's keywords: its first two words longer than four letters that are not common words and that
       no requirement uses ("payment" in "Payment by PayPal" when R1 is about the payment total). A test touches the
       item when one keyword starts a word of its name, or all of them start words of its body; until 0.1.119 any
       keyword anywhere counted, inside other words too ("#overflows" for "Refund flows"). */
    const reqWords = new Set(spec.requirements.flatMap((r) => r.text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []));
    for (const o of spec.outOfScope) {
      const kw = (o.match(/[\p{L}\p{N}]+/gu) || []).filter((w) => w.length > 4 && !COMMON.test(w) && !reqWords.has(w.toLowerCase())).slice(0, 2);
      if (!kw.length) continue;
      const rxs = kw.map((w) => new RegExp("(?<![\\p{L}\\p{N}_])" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "iu"));
      if (cov.tests.some((t) => rxs.some((rx) => rx.test(t.name)) || rxs.every((rx) => rx.test(t.body))))
        out.push(F("out_of_scope_tested", "medium", lastCode.seq, T("oos", { text: clip(o, 80) })));
    }
    return { findings: out, coverage: cov };
  }
  /* What the agent wrote in the session that could be its specification (0.1.130): a plan it saved with Playwright's
     planner (the step's plan), or a document it wrote (.md, .txt) whose requirements have IDs, two at least (a document
     of test cases: "### NAV-01. …"). The last version of each file, newest first. The panel offers them while the
     session has no specification; only a change the person started is taken with no click (ownSpec, 0.9.0).
     → [{ file, kind: "plan" | "cases" | "named" | "openspec", n, text }]
     Since 0.1.140 also the specification the person named (specNamed), as the session has its whole text: read whole
     (the import keeps it then) or written. Any requirement counts for it, with an ID or numbered by the parser: the
     person called it the specification. In one of our sessions the task named docs/spec.md, the agent read it, and the
     review said "no specification" with no way to take it from there.
     Since 0.8.20 also a change of OpenSpec the agent read or wrote (Lens.openSpecChange): the last version of each of its
     spec files, together, as one change may touch several (kind "openspec", file: the change's folder, files: how many).
     The person starts it by its name ("/openspec-apply-change add-2fa") and names no file. */
  function offers(events) {
    const lens = typeof Lens !== "undefined" ? Lens : require("./lens.js");
    const spec = specNamed(events);
    const last = new Map();
    for (const e of events || []) {
      // a document read in parts by the shell: the command's step has its text and its file (doc_file, 0.1.142)
      const file = e && (e.doc_file || e.file);
      // the spec files of an OpenSpec change a command printed with other files (0.9.0)
      for (const d of (e && e.docs) || []) last.set(d.file, { kind: "cases", text: d.text, seq: e.seq });
      if (!file) continue;
      if (typeof e.plan === "string" && e.plan) last.set(file, { kind: "plan", text: e.plan, seq: e.seq });
      else if (/\.(?:md|markdown|txt)$/i.test(file) && !e.fragment_only) {
        // the import keeps a document's text as doc_content: new_content is for code
        const text = typeof e.doc_content === "string" ? e.doc_content : e.new_content;
        if (typeof text === "string") last.set(file, { kind: "cases", text, seq: e.seq });
      }
    }
    const out = [];
    const changes = new Map(); // an OpenSpec change's folder → its spec files, in the order of their paths
    for (const [file, o] of [...last].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
      const change = lens.openSpecChange(file);
      // files read as one (specs/<any>/spec.md, their names not told apart) only when none of them is known by its name
      if (file.includes("*") && [...last.keys()].some((f) => !f.includes("*") && lens.openSpecChange(f) === change)) {
        last.delete(file);
        continue;
      }
      if (change && OPENSPEC.test(o.text) && !(spec && sameFile(file, spec))) changes.set(change, [...(changes.get(change) || []), { file, ...o }]);
    }
    for (const [change, parts] of changes) {
      for (const p of parts) last.delete(p.file);
      // a heading before each file, when there are several: it ends the section of the file before
      const text = parts.length > 1 ? parts.map((p) => "# " + p.file + "\n\n" + p.text.trim() + "\n").join("\n") : parts[0].text;
      const n = parse(text).requirements.length;
      if (n) out.push({ file: change, kind: "openspec", n, files: parts.length, text, seq: Math.max(...parts.map((p) => p.seq)) });
    }
    for (const [file, o] of last) {
      const reqs = parse(o.text).requirements;
      const n = reqs.filter((r) => !r.auto).length;
      if (o.kind === "cases" && spec && sameFile(file, spec) && reqs.length) out.push({ file, kind: "named", n: reqs.length, text: o.text, seq: o.seq });
      else if (o.kind === "plan" ? n >= 1 : n >= 2) out.push({ file, kind: o.kind, n, text: o.text, seq: o.seq });
    }
    // the named one first, then the newest
    return out
      .sort((a, b) => Number(b.kind === "named") - Number(a.kind === "named") || b.seq - a.seq)
      .map(({ file, kind, n, files, text }) => ({ file, kind, n, ...(files ? { files } : {}), text }));
  }
  /* The specification a session takes at import with no click (0.9.0, the owner's decision): the OpenSpec change the person
     started (Lens.openSpecPlan), when it is the only one of the session and the person named no specification. Not one the
     agent took something out of: what is left would read as covered. → an offer, or null */
  function ownSpec(events, cfg) {
    const lens = typeof Lens !== "undefined" ? Lens : require("./lens.js");
    if (specNamed(events) || (events || []).some((e) => e.spec_cuts)) return null;
    const changes = offers(events).filter((o) => o.kind === "openspec");
    if (changes.length !== 1) return null;
    const plan = lens.openSpecPlan(events, cfg);
    return plan && plan.from != null && changes[0].file.split("/").pop() === plan.name ? changes[0] : null;
  }
  /* Puts it into a session with no specification. s.spec_from: the change it is from; "" once the person has set or cleared
     the specification (setSpec), and then it is theirs. before: the steps an Import again replaces; a specification taken
     from them and left as it was is taken anew. → whether the specification changed */
  function takeSpec(s, cfg, before) {
    const has = !!String(s.spec || "").trim();
    if (has ? !s.spec_from || !before : s.spec_from != null) return false;
    if (has && (ownSpec(before, cfg) || { text: null }).text !== s.spec) return false;
    const own = ownSpec(s.events, cfg);
    if (!own || own.text === s.spec) return false;
    s.spec = own.text;
    s.spec_from = own.file;
    return true;
  }
  // the person's own: typed, loaded, taken by a button, or cleared
  function setSpec(s, text) {
    if (text !== (s.spec || "")) s.spec_from = "";
    s.spec = text;
  }
  return { parse, tests, coverage, checks, refs, supports, extractorFor, offers, ownSpec, takeSpec, setSpec, specNamed, namesRequirement, newTests };
});
