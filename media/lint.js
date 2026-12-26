// @ts-check
/* Browser linter layer for qa-ts, qa-cypress and qa-detox.
   vendor-eslint.js is a prebuilt bundle (see vendor/BUILD.md): ESLint's Linter + eslint-plugin-playwright,
   with TypeScript handled by stripping types first — line numbers stay identical to the original source.
   vendor-eslint-cypress.js is a second, independent bundle — ESLint's Linter + eslint-plugin-cypress —
   used for the qa-cypress profile; see ENGINES below for how a profile picks its bundle and rule map.
   vendor-eslint-detox.js is a third bundle — ESLint's Linter + our own hand-authored rules (the upstream
   eslint-plugin-detox package has zero real rules, only a globals declaration, so there is nothing to
   bundle from it — see src.js in vendor-build/detox for the rules themselves).
   If a profile's bundle is absent or throws, nothing happens: the regex checks stay as they are.
   Phase 5: the engines are not <script>s of the page any more. ensure(language) loads the files one language needs
   (ENGINE_FILES), boots a tree-sitter engine, and reports "ready", "none" (no engine for that language) or "failed".
   While an engine that is going to load is not ready yet, run() says so ({ pending: true }, note lint_loading)
   instead of reporting a result, and app.js does not count such an analysis as done (analysisGen ""). */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else /** @type {any} */ (root).LensLint = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const T = (k, v) => (typeof I18N !== "undefined" ? I18N : require("./i18n.js")).t(k, v);

  // eslint rule → (our check, severity). Unmapped rules report as lint_<rule> / medium.
  const RULE_MAP = {
    "playwright/no-wait-for-timeout": ["sleep_or_skip_added", "high"],
    "playwright/no-skipped-test": ["sleep_or_skip_added", "high"],
    "playwright/no-focused-test": ["focused_test", "high"],
    "playwright/no-networkidle": ["fragile_wait", "medium"],
    "playwright/expect-expect": ["no_assertion_after_action", "high"],
    "playwright/no-useless-not": ["weak_assert", "low"],
    "playwright/valid-expect": ["weak_assert", "medium"],
    "playwright/no-standalone-expect": ["weak_assert", "medium"],
    // expect(locator).toBeVisible() with no await: the test goes on, and can end green before the check has run (0.8.21)
    "playwright/missing-playwright-await": ["weak_assert", "high"],
    // expect(await x.isVisible()).toBeTruthy() reads the page once and never retries: toBeVisible() does (0.1.125)
    "playwright/prefer-web-first-assertions": ["weak_assert", "medium"],
    "playwright/no-conditional-in-test": ["conditional_logic", "low"],
    "playwright/no-conditional-expect": ["conditional_logic", "medium"],
    "playwright/no-element-handle": ["fragile_wait", "low"],
    "playwright/no-force-option": ["fragile_wait", "low"],
    "playwright/no-eval": ["fragile_wait", "low"],
    "playwright/no-page-pause": ["debug_leftover", "medium"],
    "playwright/no-wait-for-selector": ["fragile_wait", "low"],
    "playwright/no-unsafe-references": ["fragile_wait", "medium"],
    "playwright/valid-title": ["lint_valid_title", "low"],
    // brittle by our own standard: a CSS selector is a guess about markup, a positional pick depends on order
    "playwright/no-raw-locators": ["raw_locator", "low"],
    "playwright/no-nth-methods": ["positional_locator", "low"],
  };
  // Same idea, for Cypress specs: eslint-plugin-cypress rule → (our check, severity), via the
  // separate vendor-eslint-cypress.js bundle (its own copy of ESLint's Linter — small and easy to
  // keep independent of the Playwright bundle, rather than rebuilding that one to add a plugin it
  // was never built with).
  const CYPRESS_RULE_MAP = {
    "cypress/no-unnecessary-waiting": ["sleep_or_skip_added", "high"],
    "cypress/no-pause": ["debug_leftover", "medium"],
    "cypress/no-force": ["fragile_wait", "medium"],
    "cypress/no-async-tests": ["cypress_async_test", "medium"],
    "cypress/no-async-before": ["cypress_async_test", "medium"],
    "cypress/assertion-before-screenshot": ["weak_assert", "low"],
    "cypress/no-assigning-return-values": ["fragile_wait", "low"],
    "cypress/unsafe-to-chain-command": ["fragile_wait", "medium"],
    "cypress/no-chained-get": ["raw_locator", "low"],
    "cypress/no-xpath": ["raw_locator", "low"],
    "cypress/require-data-selectors": ["raw_locator", "low"],
    "cypress/no-debug": ["debug_leftover", "medium"],
  };
  // Same idea, for Detox specs: our own rule ids (vendor-eslint-detox.js — hand-authored, no upstream
  // plugin has real rules for Detox) → (our check, severity).
  const DETOX_RULE_MAP = {
    "detox/no-hardcoded-wait": ["sleep_or_skip_added", "high"],
    "detox/waitfor-requires-timeout": ["fragile_wait", "medium"],
    // index-based disambiguation is the same brittleness as a positional locator elsewhere
    "detox/no-index-matcher": ["positional_locator", "low"],
    "detox/expect-after-action": ["no_assertion_after_action", "high"],
    "detox/require-reload-before-each": ["no_app_reset", "medium"],
  };
  // Same idea again, for Java specs: media/lint-java.js's own rule ids (a tree-sitter-based engine, not
  // ESLint — see that file's header for why it exposes the identical {lint,RULES} shape anyway) →
  // (our check, severity). no-assertion-after-action reuses the same check name Detox's engine reports —
  // same concept (action with no assertion), same severity, different language underneath.
  const JAVA_RULE_MAP = {
    "java/unannotated-test-method": ["unannotated_test_method", "high"],
    "java/no-assertion-after-action": ["no_assertion_after_action", "high"],
    "java/swallowed-exception": ["swallowed_exception", "high"],
    "java/assert-args-reversed": ["assert_args_reversed", "medium"],
  };
  // Same rule vocabulary again for C# (media/lint-csharp.js) — the concepts (missing test attribute,
  // action with no assertion, empty catch, reversed assertEquals args) transfer directly from Java, so
  // the same four check names are reused rather than inventing csharp-flavoured ones.
  const CSHARP_RULE_MAP = {
    "csharp/unannotated-test-method": ["unannotated_test_method", "high"],
    "csharp/no-assertion-after-action": ["no_assertion_after_action", "high"],
    "csharp/swallowed-exception": ["swallowed_exception", "high"],
    "csharp/assert-args-reversed": ["assert_args_reversed", "medium"],
  };
  // PHP (media/lint-php.js, 0.8.12): the same four, as PHPUnit and Pest write tests
  const PHP_RULE_MAP = {
    "php/unannotated-test-method": ["unannotated_test_method", "high"],
    "php/no-assertion-after-action": ["no_assertion_after_action", "high"],
    "php/swallowed-exception": ["swallowed_exception", "high"],
    "php/assert-args-reversed": ["assert_args_reversed", "medium"],
  };
  // Python (media/lint-python.js) only reuses three of the four — pytest's name-based test collection
  // has no missing-annotation smell to detect, so there is no python/unannotated-test-method rule at all.
  /* print() and pprint() in Python (Ruff's T201, T203) are debug_leftover only in a test file: test_*.py, *_test.py,
     conftest.py (0.1.151). In a script they are its output: in the owner's sessions of 03–07.12 all 33 such findings
     were on the print() of run.py, compare.py and other command-line tools next to the tests, marked false. A
     breakpoint() (T100) is a leftover anywhere. So too PT018, "split assert a and b" (0.8.13): a pytest rule, and in
     the owner's 68 sessions all 5 such findings were on a one-off script in a temporary folder, marked false. */
  const OUTPUT_RULES = new Set(["ruff/T201", "ruff/T203", "ruff/PT018"]);
  const PY_TEST_FILE = /(?:^|\/)(?:test_[^/]*|[^/]*_test|conftest)\.py$/;
  const PYTHON_RULE_MAP = {
    "python/no-assertion-after-action": ["no_assertion_after_action", "high"],
    "python/swallowed-exception": ["swallowed_exception", "high"],
    "python/assert-args-reversed": ["assert_args_reversed", "medium"],
    // Ruff (lint-ruff.js, 0.1.129): what each rule finds in a test, under the check that already names it
    "ruff/B015": ["weak_assert", "high"], // `r.status_code == 201` with no assert: checks nothing
    "ruff/PT011": ["weak_assert", "medium"], // pytest.raises(ValueError) with no match=: any such error passes
    "ruff/B017": ["weak_assert", "medium"], // pytest.raises(Exception): any error at all passes
    "ruff/PT018": ["assertion_roulette", "low"], // assert a and b: a failure does not say which
    "ruff/BLE001": ["swallowed_exception", "high"], // except Exception: also catches the test's AssertionError
    "ruff/E722": ["swallowed_exception", "high"], // a bare except: the same, and more
    "ruff/T100": ["debug_leftover", "medium"], // breakpoint(), pdb.set_trace()
    "ruff/T201": ["debug_leftover", "low"], // print()
    "ruff/T203": ["debug_leftover", "low"], // pprint()
    "ruff/F811": ["test_shadowed", "high"], // a second def test_x: the first never runs (only test_… names, lint-ruff.js)
  };
  // Robot Framework (media/lint-robot.js) — a hand-written parser, not tree-sitter or ESLint (see that
  // file's header), still mapped the same way: three of the four reuse existing check vocabulary
  // (sleep/skip, no-assertion-after-action, and Gherkin's own duplicate_step_text — the "two things share
  // the exact same steps" concept transfers verbatim); only empty_test_case is genuinely new.
  const ROBOT_RULE_MAP = {
    "robot/empty-test-case": ["empty_test_case", "high"],
    "robot/no-assertion-after-action": ["no_assertion_after_action", "high"],
    "robot/sleep-or-skip": ["sleep_or_skip_added", "high"],
    "robot/duplicate-steps": ["duplicate_step_text", "low"],
  };
  // Which vendor bundle + rule map a profile's language uses. Both bundles expose the identical
  // lint(code, {rules, filename}) -> {messages, error} shape, so run()/merge() below don't need to
  // know which one they're calling.
  const ENGINES = {
    typescript: { core: () => (typeof LensLintCore !== "undefined" ? LensLintCore : null), map: RULE_MAP },
    javascript: { core: () => (typeof LensLintCore !== "undefined" ? LensLintCore : null), map: RULE_MAP },
    cypress: { core: () => (typeof LensLintCypress !== "undefined" ? LensLintCypress : null), map: CYPRESS_RULE_MAP },
    detox: { core: () => (typeof LensLintDetox !== "undefined" ? LensLintDetox : null), map: DETOX_RULE_MAP },
    java: { core: () => (typeof LensLintJava !== "undefined" ? LensLintJava : null), map: JAVA_RULE_MAP },
    csharp: { core: () => (typeof LensLintCSharp !== "undefined" ? LensLintCSharp : null), map: CSHARP_RULE_MAP },
    php: { core: () => (typeof LensLintPhp !== "undefined" ? LensLintPhp : null), map: PHP_RULE_MAP },
    python: { core: () => (typeof LensLintPython !== "undefined" ? LensLintPython : null), map: PYTHON_RULE_MAP },
    robot: { core: () => (typeof LensLintRobot !== "undefined" ? LensLintRobot : null), map: ROBOT_RULE_MAP },
  };
  // regex checks an engine can do better — dropped when it ran, so nothing is reported twice. Only where the engine of
  // the profile's language looks for the same thing itself (SAME_AS_REGEX): Java, C# and Python have no rule for sleeps
  // or skips, so their regex findings must stay (until 0.1.113 any engine that parsed the file dropped them all).
  // weak_assert since 0.1.130: only its "awaited" kind, a page's state read once (prefer-web-first-assertions finds it too)
  const SUPERSEDES = new Set(["sleep_or_skip_added", "fragile_wait", "conditional_logic", "focused_test", "debug_leftover", "weak_assert"]);
  /* engine rule → the kinds of regex finding ("check|kind", Lens sets kind on these four checks) it finds just as well.
     An engine rule reported under one of these names but looking for something else (playwright/no-force-option,
     detox/waitfor-requires-timeout…) replaces nothing: [] — listed, so that a new rule has to be decided
     (test/supersedes.test.js). Nothing replaces an exact element count or a debugger statement. */
  const SAME_AS_REGEX = {
    "playwright/no-wait-for-timeout": ["sleep_or_skip_added|sleep"],
    "playwright/no-skipped-test": ["sleep_or_skip_added|skip"],
    "playwright/no-focused-test": ["focused_test|only"],
    "playwright/no-page-pause": ["debug_leftover|pause"],
    "playwright/no-networkidle": ["fragile_wait|networkidle"],
    "playwright/no-conditional-in-test": ["conditional_logic|branch"],
    "cypress/no-unnecessary-waiting": ["sleep_or_skip_added|sleep"],
    "cypress/no-pause": ["debug_leftover|pause"],
    "cypress/no-debug": ["debug_leftover|debug"],
    "detox/no-hardcoded-wait": ["sleep_or_skip_added|sleep"],
    "robot/sleep-or-skip": ["sleep_or_skip_added|sleep", "sleep_or_skip_added|skip"],
    "ruff/T100": ["debug_leftover|breakpoint"],
    "playwright/prefer-web-first-assertions": ["weak_assert|awaited"],
    // reported under these names, but looking for something else: they replace no regex finding
    "playwright/no-conditional-expect": [],
    "playwright/no-element-handle": [],
    "playwright/no-force-option": [],
    "playwright/no-eval": [],
    "playwright/no-wait-for-selector": [],
    "playwright/no-unsafe-references": [],
    "cypress/no-force": [],
    "cypress/no-assigning-return-values": [],
    "cypress/unsafe-to-chain-command": [],
    "detox/waitfor-requires-timeout": [],
    "ruff/T201": [], // print(): no regex check looks for it
    // reported as weak_assert, but each looks for something else than the regex's toBeTruthy()/toBeDefined()
    "playwright/no-useless-not": [],
    "playwright/valid-expect": [],
    "playwright/no-standalone-expect": [],
    "playwright/missing-playwright-await": [],
    "cypress/assertion-before-screenshot": [],
    "ruff/B015": [],
    "ruff/PT011": [],
    "ruff/B017": [],
    "ruff/T203": [],
  };
  // → Set of "check|kind" the engine of `language` finds itself: what merge() may drop
  function covers(language) {
    const engine = ENGINES[language];
    const out = new Set();
    if (engine) for (const ruleId of Object.keys(engine.map)) for (const k of SAME_AS_REGEX[ruleId] || []) out.add(k);
    return out;
  }

  // ---------- lazy loading (phase 5) ----------
  // Which files a language's engine needs, in load order. robot is not here: lint-robot.js is small, synchronous and
  // part of the page. api, mobile, any and go have no engine at all; php has one since 0.8.12.
  const ENGINE_FILES = {
    typescript: { js: ["vendor-eslint.js"] },
    javascript: { js: ["vendor-eslint.js"] },
    cypress: { js: ["vendor-eslint-cypress.js"] },
    detox: { js: ["vendor-eslint-detox.js"] },
    java: { js: ["tree-sitter.js", "lint-java.js"], boot: "java" },
    csharp: { js: ["tree-sitter.js", "lint-csharp.js"], boot: "csharp" },
    php: { js: ["tree-sitter.js", "lint-php.js"], boot: "php" },
    // Ruff before lint-python.js, whose boot() boots it too (0.1.129)
    python: { js: ["tree-sitter.js", "vendor-ruff.js", "lint-ruff.js", "lint-python.js"], boot: "python" },
  };
  const G = typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : this;
  // Options for a tree-sitter engine's boot(): the WASM URIs vscode-bridge.js read from <body>. Without them (a page
  // extension.js did not build) the engine is not booted and ensure() reports it as "failed".
  const BOOT_OPTS = {
    java: () => G.SL_WASM_URIS_JAVA && { locateCore: () => G.SL_WASM_URIS_JAVA.core, javaWasmUrl: G.SL_WASM_URIS_JAVA.java },
    csharp: () => G.SL_WASM_URIS_CSHARP && { locateCore: () => G.SL_WASM_URIS_CSHARP.core, csharpWasmUrl: G.SL_WASM_URIS_CSHARP.csharp },
    php: () => G.SL_WASM_URIS_PHP && { locateCore: () => G.SL_WASM_URIS_PHP.core, phpWasmUrl: G.SL_WASM_URIS_PHP.php },
    python: () =>
      G.SL_WASM_URIS_PYTHON && {
        locateCore: () => G.SL_WASM_URIS_PYTHON.core,
        pythonWasmUrl: G.SL_WASM_URIS_PYTHON.python,
        ruffWasmUrl: G.SL_WASM_URIS_PYTHON.ruff,
      },
  };
  // A page loads engines; Node (tests, the host) does not: there an engine is present as a global or not at all.
  const LOADER = typeof document !== "undefined" && typeof document.createElement === "function";
  const ENGINE_TIMEOUT_MS = 30000;
  const engineStates = {},
    enginePromises = {},
    scriptPromises = {};

  // "none" (no engine for the language) | "static" (Node: no loader) | "idle" | "loading" | "ready" | "failed"
  function engineState(language) {
    if (!ENGINE_FILES[language]) return "none";
    if (!LOADER) return "static";
    return engineStates[language] || "idle";
  }
  // an engine that is not ready yet but is going to be loaded in this page
  const mayLoad = (language) => {
    const st = engineState(language);
    return st === "idle" || st === "loading";
  };

  // extension.js hands the webview URIs over as data-engines (vscode-bridge.js → SL_ENGINE_URIS); without them the file
  // name is used as it is, relative to sidepanel.html
  const urlOf = (file) => (G.SL_ENGINE_URIS && G.SL_ENGINE_URIS[file]) || file;
  // One <script> per file per page (tree-sitter.js is shared by three languages). A file that failed is not retried.
  function loadScript(file) {
    if (!scriptPromises[file])
      scriptPromises[file] = new Promise((resolve, reject) => {
        const el = document.createElement("script");
        el.src = urlOf(file);
        el.async = false;
        el.onload = () => resolve();
        el.onerror = () => reject(new Error(`${file} did not load`));
        (document.head || document.documentElement).appendChild(el);
      });
    return scriptPromises[file];
  }
  function announce(language, st) {
    if (typeof G.dispatchEvent !== "function" || typeof G.CustomEvent !== "function") return;
    G.dispatchEvent(new G.CustomEvent(st === "ready" ? "sl:engine-ready" : "sl:engine-failed", { detail: { language, state: st } }));
  }
  /* Loads and boots the engine of a language, once per page. → Promise of "ready" | "none" | "failed" (Node: "static"). */
  function ensure(language) {
    if (!ENGINE_FILES[language]) return Promise.resolve("none");
    if (!LOADER) return Promise.resolve("static");
    if (enginePromises[language]) return enginePromises[language];
    engineStates[language] = "loading";
    const spec = ENGINE_FILES[language],
      engine = ENGINES[language];
    const work = (async () => {
      if (!engine.core()) for (const f of spec.js) await loadScript(f);
      const core = engine.core();
      if (!core || typeof core.lint !== "function") return "failed";
      if (spec.boot && typeof core.isReady === "function" && !core.isReady()) {
        const opts = BOOT_OPTS[spec.boot]();
        if (!opts) return "failed";
        await core.boot(opts);
        if (!core.isReady()) return "failed";
      }
      return "ready";
    })().catch((e) => {
      if (typeof console !== "undefined") console.warn(`SessionLens: the ${language} engine did not load: ${(e && e.message) || e}`);
      return "failed";
    });
    let final = null;
    // first result wins; after a timeout ("failed") only a late "ready" changes it
    const settle = (st) => {
      if (final === "ready" || (final && st !== "ready")) return;
      final = st;
      engineStates[language] = st;
      announce(language, st);
    };
    // a late success after the timeout still makes the engine usable
    work.then(settle);
    let timer = null;
    const timeout = new Promise((r) => {
      timer = setTimeout(() => r("failed"), ENGINE_TIMEOUT_MS);
    });
    enginePromises[language] = Promise.race([work, timeout]).then((st) => {
      clearTimeout(timer);
      settle(st);
      return engineStates[language];
    });
    return enginePromises[language];
  }

  const available = (language) => {
    const e = ENGINES[language || "typescript"];
    return !!(e && e.core() && typeof e.core().lint === "function");
  };

  /* engine rule → its options (every other rule runs with the engine's defaults). A spec written with Page Objects
     asserts through them: `await searchPage.expectSearchOpen()`, the expect() inside the method. expect-expect counts
     only expect() itself, so every such test had "no assertions" (0.1.125). The plugin matches the called method's own
     name, not the object's: "^expect[A-Z]" takes expectSearchOpen and expectResultsFor, not expected() or expectation(). */
  const RULE_OPTIONS = {
    "playwright/expect-expect": [{ assertFunctionPatterns: ["^expect[A-Z]"] }],
  };
  function rulesConfig(map, extra) {
    const rules = {};
    for (const r of Object.keys(map)) rules[r] = RULE_OPTIONS[r] ? ["warn", ...RULE_OPTIONS[r]] : "warn";
    for (const r of extra || []) rules[r] = "warn";
    return rules;
  }

  /* The code with its comments and the text of its strings blanked, length for length: an expect( in a comment or a
     string is no call, and a { in one opens no body. A template's ${…} goes with its text. */
  function blankCode(code) {
    let out = "",
      q = "";
    for (let i = 0; i < code.length; i++) {
      const c = code[i],
        n = code[i + 1];
      if (q === "//") {
        if (c === "\n") q = "";
        out += c === "\n" ? c : " ";
      } else if (q === "/*") {
        if (c === "*" && n === "/") {
          q = "";
          out += "  ";
          i++;
        } else out += c === "\n" ? c : " ";
      } else if (q) {
        if (c === "\\" && n !== undefined) {
          out += n === "\n" ? " \n" : "  ";
          i++;
        } else if (c === q) {
          q = "";
          out += c;
        } else out += c === "\n" ? c : " ";
      } else if (c === "/" && (n === "/" || n === "*")) {
        q = "/" + n;
        out += "  ";
        i++;
      } else if (c === "/" && /(?:^|[(,=:[!&|?{};+\-*%<>~^]|\breturn|\btypeof)\s*$/.test(out.slice(-12))) {
        // a regex literal, /\bF\("(…)"/g: its quotes and brackets are no code; a / inside […] does not end it
        let j = i + 1,
          cls = false;
        for (; j < code.length && code[j] !== "\n"; j++) {
          if (code[j] === "\\") j++;
          else if (code[j] === "[") cls = true;
          else if (code[j] === "]") cls = false;
          else if (code[j] === "/" && !cls) break;
        }
        if (code[j] !== "/") out += c;
        else {
          out += "/" + " ".repeat(j - i - 1) + "/";
          i = j;
        }
      } else {
        if (c === "'" || c === '"' || c === "`") q = c;
        out += c;
      }
    }
    return out;
  }
  // where the bracket opened at `from` closes (its index), counting ( [ { ; -1 when it does not
  function closing(s, from) {
    let depth = 0;
    for (let i = from; i < s.length; i++) {
      if ("([{".includes(s[i])) depth++;
      else if (")]}".includes(s[i]) && --depth === 0) return i;
    }
    return -1;
  }
  const NOT_A_FUNCTION = new Set(["if", "for", "while", "switch", "catch", "with", "return", "function", "await", "typeof", "new", "super", "do", "else"]);
  const FUNCTION_HEADS = [
    // function measure(…) {   async function* gen<T>(…) {
    /(?<![\w$.])function\s*\*?\s*([A-Za-z_$][\w$]*)\s*(?:<[^>\n]*>)?\s*(?=\()/g,
    // const measure = async (…) => …   const check = function (…) {
    /(?<![\w$.])(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*(?::[^=;\n]+)?=\s*(?:async\s+)?(?:function\b\s*\*?\s*[\w$]*\s*)?(?=\()/g,
    // a method of a class or an object: async expectTotal(…) {
    /^[ \t]*(?:(?:public|private|protected|static|readonly|override|async|get|set)\s+)*([A-Za-z_$][\w$]*)\s*(?:<[^>\n]*>)?\s*(?=\()/gm,
  ];
  /* A function's body after its parameter list ends at `at`: { … } (a return type before it is skipped), or the
     expression an arrow returns, up to a ; , ) ] } or a line break outside brackets. null when no body follows (a call). */
  function bodyAfter(s, at) {
    let i = at;
    while (/\s/.test(s[i] || "")) i++;
    if (s[i] === ":") {
      // a return type: up to the { or => outside its brackets, <…> included (Promise<{ at: () => number }>)
      let depth = 0;
      for (i++; i < s.length; i++) {
        const c = s[i];
        if (c === "=" && s[i + 1] === ">") {
          if (depth === 0) break;
          i++;
        } else if ("([{<".includes(c)) {
          if (c === "{" && depth === 0) break;
          depth++;
        } else if (")]}>".includes(c)) depth--;
        else if (c === ";" && depth === 0) return null;
      }
    }
    while (/\s/.test(s[i] || "")) i++;
    let arrow = false;
    if (s[i] === "=" && s[i + 1] === ">") {
      arrow = true;
      i += 2;
      while (/\s/.test(s[i] || "")) i++;
    }
    if (s[i] === "{") {
      const end = closing(s, i);
      return end < 0 ? s.slice(i) : s.slice(i, end + 1);
    }
    if (!arrow) return null;
    let depth = 0,
      j = i;
    for (; j < s.length; j++) {
      const c = s[j];
      if ("([{".includes(c)) depth++;
      else if (")]}".includes(c)) {
        if (depth === 0) break;
        depth--;
      } else if (depth === 0 && (c === ";" || c === "," || c === "\n")) break;
    }
    return s.slice(i, j);
  }
  /* The functions of a file that assert (0.1.140): a named function, arrow function or method whose body calls
     expect(), expect.poll(…), expect.soft(…), or another such function of the file. expect-expect counts a call of one
     as an assertion, the way it counts expectTotal() of a page object (RULE_OPTIONS): in the owner's session a test
     checked its timing through measure(), with three expect() in it, and read as "no assertions". */
  function assertingFunctions(code, imported = []) {
    const s = blankCode(code);
    const fns = new Map();
    for (const rx of FUNCTION_HEADS)
      for (const m of s.matchAll(rx)) {
        const name = m[1];
        if (NOT_A_FUNCTION.has(name)) continue;
        const open = m.index + m[0].length;
        const close = closing(s, open);
        if (close < 0) continue;
        const body = bodyAfter(s, close + 1);
        if (body !== null) fns.set(name, (fns.get(name) || "") + "\n" + body);
      }
    const called = (body, name) => new RegExp(`(?<![\\w$])${name.replace(/\$/g, "\\$")}\\s*\\(`).test(body);
    const asserting = new Set(imported);
    for (const [name, body] of fns) if (/(?<![\w$.])expect\s*(?:\.\s*\w+\s*)*\(/.test(body)) asserting.add(name);
    for (let grew = true; grew;) {
      grew = false;
      for (const [name, body] of fns)
        if (!asserting.has(name) && [...asserting].some((a) => called(body, a))) {
          asserting.add(name);
          grew = true;
        }
    }
    return [...asserting].sort();
  }
  /* The functions a file imports from another file of the session that assert there (0.8.8). In the owner's session of
     14.12 a test called a menu helper of another file, with two expect() in it, and read as "no assertions",
     high. → the names the file calls them by. files: name → code, the last text of each code file the session knows, also
     the edited pieces of one it does not know whole; a relative import only, since an alias needs the project's config.
     A helper may assert through one it imports itself, or pass it on (export … from) (seen: the files on the way, so a circle ends). */
  const IMPORT = /\b(?:import|export)\s+(?:type\s+)?(?:[\w$]+\s*,\s*)?(?:\{([^}]*)\}|\*(?:\s*as\s+[\w$]+)?)\s*from\s*(['"])(\.[^'"\n]*)\2/g;
  const REQUIRE = /\b(?:const|let|var)\s+(?:\{([^}]*)\}|[\w$]+)\s*=\s*(?:await\s+)?(?:require|import)\s*\(\s*(['"])(\.[^'"\n]*)\2\s*\)/g;
  const bareName = (f) => f.replace(/(?:\/index)?\.[cm]?[jt]sx?$/, "");
  function importedFrom(file, spec, files) {
    const at = file.split("/").slice(0, -1);
    for (const part of spec.split("/")) {
      if (part === "..") {
        if (!at.length) return "";
        at.pop();
      } else if (part !== ".") at.push(part);
    }
    const path = bareName(at.join("/"));
    const all = [...files.keys()].filter((f) => f !== file);
    // the session may name one file from two folders: qa/helpers/site.ts and helpers/site.ts
    const tail = (f) => path.includes("/") && (bareName(f).endsWith("/" + path) || path.endsWith("/" + bareName(f)));
    return all.find((f) => bareName(f) === path) || all.find(tail) || "";
  }
  function importedAsserting(file, code, files, seen = new Set()) {
    const out = new Set();
    if (seen.has(file)) return [];
    const way = new Set([...seen, file]);
    for (const m of [...code.matchAll(IMPORT), ...code.matchAll(REQUIRE)]) {
      const from = importedFrom(file, m[3], files);
      if (!from) continue;
      const there = files.get(from) || "";
      const asserting = new Set(assertingFunctions(there, importedAsserting(from, there, files, way)));
      // a namespace (import * as panel) is called as panel.showMenu(): the rule reads the method's own name
      if (m[1] === undefined) for (const n of asserting) out.add(n);
      else
        for (const one of m[1].split(",")) {
          const [name, as] = one.split(/\s+as\s+|\s*:\s*/).map((x) => x.trim());
          if (name && asserting.has(name)) out.add(as || name);
        }
    }
    return [...out];
  }
  /* A test that is only a note of one to write (0.8.8): test.fixme or test.skip with nothing but comments in its body. It
     never runs, so "no assertions" says nothing about it; sleep_or_skip_added reports the fixme itself. */
  function emptyPending(code, line) {
    const s = blankCode(code);
    const at =
      s
        .split("\n")
        .slice(0, line - 1)
        .join("\n").length + (line > 1 ? 1 : 0);
    const m = /^\s*(?:test|it)\.(?:fixme|skip)\s*\(/.exec(s.slice(at));
    if (!m) return false;
    const open = at + m[0].length - 1;
    const close = closing(s, open);
    return close > 0 && /\{\s*\}\s*,?\s*$/.test(s.slice(open + 1, close));
  }
  // the rules for one block: expect-expect also knows the asserting functions of the block and of what it imports
  function rulesFor(rules, code, imported) {
    const ee = rules["playwright/expect-expect"];
    if (!Array.isArray(ee)) return rules;
    const names = assertingFunctions(code, imported());
    if (!names.length) return rules;
    return { ...rules, "playwright/expect-expect": [ee[0], { ...ee[1], assertFunctionNames: names }] };
  }

  // one block per file — its last version; linting every intermediate edit would repeat the same findings
  // rules that a fragment of code in a message breaks by being a fragment (0.1.127)
  // missing-playwright-await (0.8.21): the await may be on a line the fragment leaves out (await Promise.all([ …)
  const FRAGMENT_SKIP = new Set(["playwright/no-standalone-expect", "playwright/missing-playwright-await"]);
  /* A check of Playwright's that has to be awaited (0.8.21). qa-ts reads Jest and Vitest files too, and there
     expect(element).toBeVisible() of jest-dom is a plain call, so the rule counts only in a file whose expect or test is
     Playwright's: imported from @playwright/…, or from a module of the project (its own fixtures) with no other test
     library in the file. Jest's expect is a global, so a file that imports none is not Playwright's.
     Not reported: a check put in a list for a later await Promise.all(list), which the rule cannot follow. */
  const OTHER_RUNNER = /['"](?:vitest|jest|@jest\/[^'"]+|@testing-library\/[^'"]+|@storybook\/[^'"]+|storybook\/[^'"]+|bun:test|node:test|chai)['"]/;
  const TEST_IMPORT =
    /\bimport\s+(?:[\w$]+\s*,\s*)?\{[^}]*\b(?:expect|test)\b[^}]*\}\s*from\s*['"]|\b(?:const|let|var)\s+\{[^}]*\b(?:expect|test)\b[^}]*\}\s*=\s*require\s*\(/;
  const playwrightFile = (code) => /['"]@playwright\/[^'"]+['"]/.test(code) || (TEST_IMPORT.test(code) && !OTHER_RUNNER.test(code));
  const collected = (lines, n) => /\.push\(\s*$/.test(lines[n - 2] || "") || /\.push\(\s*(?:expect|test\.step)\b/.test(lines[n - 1] || "");
  function codeBlocks(session, cfg) {
    // a session writes config, docs and lockfiles too — only source files go to the linter
    const isSource = (name) => {
      const ext = (cfg.code_ext || []).find((x) => name.endsWith(x));
      return !!ext && !/\.(?:json|jsonc|md|txt|ya?ml|lock|gitignore|env)$/i.test(name);
    };
    const byName = new Map();
    for (const e of session.events) {
      if (!e.new_content) continue;
      // a profile whose engine reads only some of its files (qa-api: .py), and no code from a message
      if (cfg.lint_ext && !(e.file && cfg.lint_ext.some((x) => e.file.endsWith(x)))) continue;
      const name = e.file || `${T("in_msg")} (seq ${e.seq})`;
      if (e.file && !isSource(name)) continue; // code shown in a message has no name: keep it
      // part: the lines of the edits of a file the session does not know whole (0.8.6)
      byName.set(name, { seq: e.seq, name, code: e.new_content, fromMessage: !e.file, part: !!e.part });
    }
    return [...byName.values()];
  }

  // the engine's name in the note under the findings, as What this profile checks names it (0.1.129: it said ESLint
  // for tree-sitter and the Robot Framework parser too); "tree-sitter and Ruff" once Ruff has run with it
  const engineName = (lang, core) =>
    T(
      lang === "robot"
        ? "pi_eng_robot-parser"
        : ENGINE_FILES[lang] && ENGINE_FILES[lang].boot
          ? typeof core.withRuff === "function" && core.withRuff()
            ? "pi_eng_tree-sitter-ruff"
            : "pi_eng_tree-sitter"
          : "pi_eng_eslint",
    );

  /* A locator the session explains (0.1.140): the code says why, or the person named it. Testing rules allow a CSS or
     positional locator where an element has no role with a name, with the reason in a comment; in the owner's session
     the agent wrote "// locator-exception: the tour window has no role, there are two Close buttons" above
     page.locator('#step-0'), and the task listed both such locators under "do not touch". Each was still a finding.
     A finding of these checks is left out when the comment on its line, or the comments right above it, say
     "locator-exception" (or "locator exception") with a reason of a few words; or, for a raw locator, when a message of
     the person before it quotes the line's selector (`following::input[1]` for 'xpath=following::input[1]': a string
     with a CSS or XPath sign, as a whole). An eslint-disable comment the engine honours itself. */
  const LOCATOR_CHECKS = new Set(["raw_locator", "positional_locator"]);
  const EXCEPTION = /locator[- ]exception\b/i;
  const COMMENT_LINE = /^\s*(?:\/\/|\/\*|\*)/;
  function noteAt(lines, n) {
    const own = lines[n - 1] || "";
    const parts = [/\/\/(.*)$/.test(own) ? own.replace(/^.*?\/\//, "") : ""];
    for (let i = n - 2; i >= 0 && COMMENT_LINE.test(lines[i]); i--) parts.push(lines[i]);
    return parts.join("\n");
  }
  // a string that reads as a selector: a CSS or XPath sign in it ('label' or 'row' of a getByRole is a name, not one)
  const SELECTOR = /[#.[\]:=>/@*]/;
  const SELECTOR_MIN = 4;
  const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  function explainedLocator(lines, n, check, said) {
    const note = noteAt(lines, n);
    if (EXCEPTION.test(note) && (note.replace(EXCEPTION, " ").match(/\p{L}{2,}/gu) || []).length >= 3) return true;
    if (check !== "raw_locator" || !said) return false;
    for (const m of (lines[n - 1] || "").matchAll(/(['"`])((?:\\.|(?!\1).)*)\1/g)) {
      const sel = m[2].replace(/^(?:xpath|css)=/, "");
      // the whole selector, not a part of a longer word: "label" in whitelabel_config is none
      if (sel.length >= SELECTOR_MIN && SELECTOR.test(sel) && new RegExp(`(?<![\\w-])${esc(sel)}(?![\\w-])`).test(said)) return true;
    }
    return false;
  }

  /* Lint every code block of the session. Returns { findings, note, ran } and, while the engine is still loading in
     this page, pending: true (note lint_loading) — the result is then not final. */
  function run(session, cfg, settings) {
    const lang = cfg.lint_language || cfg.language; // qa-api: the Python engine for its .py files (0.1.129)
    const engine = ENGINES[lang];
    if (!engine) return { findings: [], note: T("lint_profile"), ran: false };
    const core = engine.core();
    const loading = () => ({ findings: [], note: T("lint_loading"), ran: false, pending: true });
    if (!core && !mayLoad(lang)) return { findings: [], note: T("lint_missing"), ran: false };
    const blocks = codeBlocks(session, cfg);
    if (!core) return blocks.length ? loading() : { findings: [], note: T("lint_missing"), ran: false };
    if (!blocks.length) return { findings: [], note: T("lint_nocode"), ran: false };
    // a tree-sitter engine whose file is here but whose boot() has not finished
    if (typeof core.isReady === "function" && !core.isReady() && !(typeof core.bootError === "function" && core.bootError()) && mayLoad(lang)) return loading();
    const rules = rulesConfig(engine.map, (settings && settings.lintExtraRules) || []);
    // what the person wrote before a step: a selector they quote is one they chose
    const asked = (seq) =>
      session.events
        .filter((e) => e.kind === "user" && e.seq < seq)
        .map((e) => e.text || "")
        .join("\n");
    const findings = [];
    // each code file's last text in the session, written or read, for what a test file imports (importedAsserting)
    const files = new Map();
    for (const e of session.events) {
      const text = e.file && (e.new_content || e.seen_content);
      if (text) files.set(e.file, text);
    }
    let errors = 0,
      parsed = 0;
    const why = [];
    for (const b of blocks) {
      let r;
      try {
        r = core.lint(b.code, { rules: rulesFor(rules, b.code, () => (b.fromMessage ? [] : importedAsserting(b.name, b.code, files))), filename: b.name });
      } catch (e) {
        const msg = String((e && e.message) || e);
        // Manifest V3 forbids new Function; the bundle avoids it, so this means an old vendor-eslint.js is cached
        if (/Content Security|Evaluating a string as JavaScript|unsafe-eval/i.test(msg))
          return { findings: [], ran: false, errors: blocks.length, why: [msg.slice(0, 200)], note: T("lint_csp") };
        errors++;
        why.push(`${b.name}: ${msg.slice(0, 160)}`);
        continue;
      }
      if (r.error) {
        errors++;
        why.push(`${b.name}: ${String(r.error).slice(0, 160)}`);
        continue;
      }
      let fatal = false;
      const lines = b.code.split("\n");
      const context = (n) =>
        lines
          .slice(Math.max(0, n - 3), n + 2)
          .map((l, i) => `${Math.max(1, n - 2) + i}${Math.max(1, n - 2) + i === n ? " ▸" : "  "} ${l}`.slice(0, 160))
          .join("\n");
      // a rule can report one line twice (no-conditional-in-test: the `if` and the `&&` in it): once is enough (0.1.125)
      const same = new Set();
      for (const m of r.messages) {
        if (m.fatal) {
          fatal = true;
          if (b.part) continue; // pieces of a file seldom parse: no error to show
          errors++;
          why.push(`${b.name}:${m.line} ${m.message}`.slice(0, 160));
          continue;
        }
        // a fragment shown in a message is no whole test file: its expect() is inside a test the message leaves out
        if ((b.fromMessage || b.part) && FRAGMENT_SKIP.has(m.ruleId)) continue;
        if (m.ruleId === "playwright/expect-expect" && m.line && emptyPending(b.code, m.line)) continue;
        // the rule knows Playwright's test() alone: in a Jest or Vitest file every expect() in an it() was "outside a test" (0.8.22)
        if (m.ruleId === "playwright/no-standalone-expect" && !playwrightFile(b.code)) continue;
        if (m.ruleId === "playwright/missing-playwright-await" && (!playwrightFile(b.code) || collected(lines, m.line))) continue;
        // print() and pprint() are a leftover in a test, and a script's output elsewhere (0.1.151); PT018 too (0.8.13)
        if (OUTPUT_RULES.has(m.ruleId) && !PY_TEST_FILE.test(b.name)) continue;
        const key = `${m.ruleId}|${m.line}|${m.message}`;
        if (same.has(key)) continue;
        same.add(key);
        const [check, severity] = engine.map[m.ruleId] || ["lint_" + String(m.ruleId).split("/").pop(), "medium"];
        if (LOCATOR_CHECKS.has(check) && m.line && explainedLocator(lines, m.line, check, asked(b.seq))) continue;
        findings.push({
          check,
          severity,
          seq: b.seq,
          source: "lint",
          rule: m.ruleId,
          line: m.line,
          code: m.line ? context(m.line) : "",
          message: `${b.name}:${m.line} — ${String(m.message).replace(/\.$/, "")} [${m.ruleId}]`,
        });
      }
      if (!fatal) parsed++;
    }
    // A style rule can fire thirty times in one file. Keep the first few per check per file and count the rest,
    // so one habit does not bury everything else.
    const CAP = 3;
    /* 0.8.8: the order of an assertion's arguments is one habit of the file, the same remark on every line: once, with the
       count. In the owner's session it was three findings a file, after each of five rounds. */
    const capOf = (/** @type {string} */ check) => (check === "assert_args_reversed" ? 1 : CAP);
    const counted = {},
      capped = [];
    for (const f of findings) {
      const key = `${f.check}|${f.seq}`;
      counted[key] = (counted[key] || 0) + 1;
      if (counted[key] <= capOf(f.check)) capped.push(f);
    }
    for (const f of capped) {
      const cap = capOf(f.check);
      const extra = counted[`${f.check}|${f.seq}`] - cap;
      if (extra > 0 && counted[`${f.check}|${f.seq}`] && capped.filter((x) => x.check === f.check && x.seq === f.seq).indexOf(f) === cap - 1)
        f.message += " " + T("lint_more", { n: extra });
    }
    findings.length = 0;
    findings.push(...capped);

    // If nothing parsed, the linter is not usable here — say why and let the regex checks stand.
    const ran = parsed > 0;
    const log = [
      `profile ${cfg.profile} · ${blocks.length} block(s) · ${Object.keys(rules).length} rules`,
      ...blocks.map((b) => `  ${b.name}: ${b.code.split("\n").length} lines`),
      ...Object.entries(findings.reduce((a, f) => ((a[f.rule] = (a[f.rule] || 0) + 1), a), {}))
        .sort((a, b2) => b2[1] - a[1])
        .map(([r, n]) => `  ${r}: ${n}`),
    ];
    return {
      findings,
      ran,
      errors,
      parsed,
      why,
      log,
      note: ran
        ? T("lint_ran", { engine: engineName(lang, core), n: findings.length, b: blocks.length, e: errors ? T("lint_errors", { n: errors }) : "" })
        : !why.length // only files known in pieces, which did not parse (0.8.6)
          ? T("lint_pieces", { engine: engineName(lang, core) })
          : T("lint_failed", { engine: engineName(lang, core), n: blocks.length, why: why[0] || "?" }),
    };
  }

  /* language: the engine's (Lens.lintLanguage: the profile's, or python for qa-api) — the engine whose findings these
     are. A regex finding is dropped only when that engine looks for the same check and the same kind (every regex
     finding of a SUPERSEDES check has one). */
  const merge = (regexFindings, lintFindings, language) => {
    const c = covers(language);
    return regexFindings.filter((f) => !SUPERSEDES.has(f.check) || !c.has(f.check + "|" + f.kind)).concat(lintFindings);
  };

  /* Every engine's rule-id → check map, keyed like ENGINES minus the javascript alias; the consistency test reads it. */
  const RULE_MAPS = {
    typescript: RULE_MAP,
    cypress: CYPRESS_RULE_MAP,
    detox: DETOX_RULE_MAP,
    java: JAVA_RULE_MAP,
    csharp: CSHARP_RULE_MAP,
    php: PHP_RULE_MAP,
    python: PYTHON_RULE_MAP,
    robot: ROBOT_RULE_MAP,
  };
  return {
    run,
    merge,
    assertingFunctions,
    covers,
    available,
    ensure,
    engineState,
    ENGINE_FILES,
    RULE_MAP,
    CYPRESS_RULE_MAP,
    DETOX_RULE_MAP,
    RULE_MAPS,
    SUPERSEDES,
    SAME_AS_REGEX,
  };
});
