// @ts-check
/* Browser tree-sitter layer for qa-python. Same recipe as media/lint-java.js and media/lint-csharp.js —
   see lint-java.js's header for the shared rationale. Shares the same tree-sitter core, pinned
   web-tree-sitter@0.20.8 for the same ABI reason.

   Deliberately NOT a 1:1 port of the Java/C# rule set — two of the four don't transfer to Python's own
   testing model, found by dumping real parse trees rather than assumed:

   - No `unannotated-test-method` equivalent: pytest collects any `test_*`-named function automatically —
     no [Test]/@Test-equivalent annotation exists to be missing. The Java/C# smell ("looks like a test,
     runner never calls it") has no Python analogue; forcing the check on would only misfire.
   - `assert-args-reversed` only applies to unittest-style `self.assertEqual(a, b)` calls, not to a plain
     `assert actual == 5` statement — `==` is symmetric, so a bare assert has no "argument order" to get
     backwards in the first place.

   What DOES transfer, with adaptation: `no-assertion-after-action` also recognises Python's own `assert` statement (not
   just an assert*-named call), `pytest.raises(...)` / `pytest.warns(...)`, and since 0.8.4 Playwright's `expect(...)`,
   `pytest.fail(...)`, a `raise` of the test's own and a helper of the same file that checks (CHECK_CALL, helpersOf). `swallowed-exception` maps to
   Python's `except: pass` (Python can't have a truly empty block — `pass`, or a bare `...`, is its
   equivalent of an empty body).

   Since 0.1.129 Ruff (lint-ruff.js) is the engine's second half: boot() boots both, the engine is ready once
   tree-sitter is and Ruff has loaded or failed to, and lint() adds Ruff's messages for the "ruff/…" rules. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else /** @type {any} */ (root).LensLintPython = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  let language = null,
    bootError = null,
    booting = null,
    cachedTS = null;

  // Ruff's layer, when its files are loaded (the page: lint.js's ENGINE_FILES; Node: a global the tests set)
  const ruff = () => (typeof LensLintRuff !== "undefined" ? /** @type {any} */ (LensLintRuff) : null);

  function boot(opts) {
    opts = opts || {};
    if (booting) return booting;
    const r = ruff();
    if (r) booting = Promise.all([bootTreeSitter(opts), r.boot(opts)]).then(() => undefined);
    else booting = bootTreeSitter(opts);
    return booting;
  }

  function bootTreeSitter(opts) {
    const TS = typeof TreeSitter !== "undefined" ? TreeSitter : typeof require === "function" ? require("web-tree-sitter") : null;
    if (!TS) {
      bootError = "tree-sitter core (TreeSitter/web-tree-sitter) not loaded";
      return Promise.resolve();
    }
    cachedTS = TS;
    return TS.init(opts.locateCore ? { locateFile: opts.locateCore } : undefined)
      .then(() => TS.Language.load(opts.pythonWasmUrl || "tree-sitter-python.wasm"))
      .then((lang) => {
        language = lang;
      })
      .catch((e) => {
        bootError = String((e && e.message) || e);
      });
  }

  // a result with Ruff's findings, or without because Ruff did not load: never one taken while Ruff is still loading
  const isReady = () => !!language && (!ruff() || !booting || ruff().settled());
  const withRuff = () => !!(ruff() && ruff().isReady());

  const LITERAL_TYPES = new Set(["integer", "float", "true", "false", "none", "string", "ellipsis"]);

  // The function actually being defined, whether or not it's wrapped in a decorated_definition —
  // `definition` is a genuine named field there, unlike the attribute_list/modifiers situations in the
  // other two languages' grammars.
  const innerFunctionOf = (node) => (node.type === "decorated_definition" ? node.childForFieldName("definition") : node);
  const decoratorsOf = (node) =>
    node.type === "decorated_definition" ? node.namedChildren.filter((c) => c.type === "decorator").map((d) => d.namedChild(0)) : [];
  const isFixture = (node) => decoratorsOf(node).some((d) => /fixture/i.test(d.text));

  const callName = (call) => {
    const fn = call.childForFieldName("function");
    if (!fn) return null;
    if (fn.type === "identifier") return fn.text;
    if (fn.type === "attribute") {
      const a = fn.childForFieldName("attribute");
      return a ? a.text : null;
    }
    return null;
  };

  /* What counts as a check in a test (until 0.8.4 only `assert`, a call named assert… and `with pytest.raises`). By the
     name of a call: assertEqual, assert_that, _assert_status; Playwright's expect(…) and a method named expect_… (not the
     page's expect_popup and the like, which wait); pytest.fail, self.fail, failUnless…; pytest.raises / pytest.warns, in a
     `with` or given the function. Or a `raise` with an exception of the test's own (`else: raise Exception("must
     fail")`), not in a function it defines (a fake's) nor in an `except`, where it passes an error on. */
  const CHECK_CALL =
    /^_*[Aa]ssert|^_*expect(?:$|[A-Z]|_(?!(?:popup|page|request|request_finished|response|navigation|download|console_message|file_chooser|event|websocket|worker)$))|^fail(?:$|Unless|If)|^(?:raises|warns)$/;
  const hasAssertion = (body) => {
    if (body.descendantsOfType("assert_statement").length) return true;
    for (const call of body.descendantsOfType("call")) if (CHECK_CALL.test(callName(call) || "")) return true;
    for (const r of body.descendantsOfType("raise_statement")) {
      let up = r.parent;
      while (up && !["function_definition", "lambda", "except_clause"].includes(up.type)) up = up.parent;
      if (up && up.type === "function_definition" && up.startIndex < body.startIndex) return true;
    }
    return false;
  };
  /* The functions of the file, for a check in a helper: the module's by name, and each class's methods with its bases.
     In the owner's project every test of 52 was `self.check("SITE-L1-01")`, and the method compares with the recorded
     answers by three assertions: 52 high findings. As for Playwright's TypeScript tests (expect-expect, a function of the
     same file that calls expect()). */
  function helpersOf(root) {
    const functions = new Map(),
      classes = new Map();
    for (const fn of root.descendantsOfType("function_definition")) {
      const name = (fn.childForFieldName("name") || {}).text;
      let up = fn.parent;
      while (up && !["class_definition", "function_definition"].includes(up.type)) up = up.parent;
      if (up && up.type === "class_definition") {
        const cls = (up.childForFieldName("name") || {}).text;
        if (!classes.has(cls)) {
          const bases = up.childForFieldName("superclasses");
          classes.set(cls, { methods: new Map(), bases: bases ? bases.namedChildren.filter((b) => b.type === "identifier").map((b) => b.text) : [] });
        }
        classes.get(cls).methods.set(name, { fn, cls });
      } else functions.set(name, { fn, cls: "" });
    }
    const method = (cls, name, seen = new Set()) => {
      const c = classes.get(cls);
      if (!c || seen.has(cls)) return null;
      seen.add(cls);
      if (c.methods.has(name)) return c.methods.get(name);
      for (const b of c.bases) {
        const m = method(b, name, seen);
        if (m) return m;
      }
      return null;
    };
    // the function of this file a call runs, or null: check(…), self.check(…), cls.check(…), super().check(…), Cart.check(…)
    const called = (call, cls) => {
      const f = call.childForFieldName("function");
      if (!f) return null;
      if (f.type === "identifier") return functions.get(f.text) || null;
      const on = f.type === "attribute" ? f.childForFieldName("object") : null;
      if (!on) return null;
      return method(/^(?:self|cls|super\(.*\))$/.test(on.text) ? cls : on.text, callName(call));
    };
    const checks = ({ fn, cls }, seen = new Set()) => {
      const body = fn.childForFieldName("body");
      if (!body || seen.has(fn.startIndex)) return false;
      seen.add(fn.startIndex);
      if (hasAssertion(body)) return true;
      return body.descendantsOfType("call").some((c) => {
        const h = called(c, cls);
        return !!h && checks(h, seen);
      });
    };
    const classOf = (fn) => {
      let up = fn.parent;
      while (up && !["class_definition", "function_definition"].includes(up.type)) up = up.parent;
      return up && up.type === "class_definition" ? (up.childForFieldName("name") || {}).text : "";
    };
    return { checks: (fn) => checks({ fn, cls: classOf(fn) }) };
  }

  const RULE_IMPLS = {
    // Reuses the same check name Detox's and Java's engines report: a test function/method that calls
    // other code but never actually checks anything.
    "no-assertion-after-action"(root, report) {
      const helpers = helpersOf(root);
      for (const node of root.descendantsOfType(["function_definition", "decorated_definition"])) {
        // descendantsOfType with a decorated_definition ALSO returns the function_definition it wraps
        // (it's a descendant too) — skip a bare function_definition that is itself wrapped one level up,
        // so each test is only checked once, via its outermost (decorated) node.
        if (node.type === "function_definition" && node.parent && node.parent.type === "decorated_definition") continue;
        const fn = innerFunctionOf(node);
        const nameNode = fn.childForFieldName("name");
        if (!nameNode || !/^test/i.test(nameNode.text)) continue;
        if (isFixture(node)) continue;
        const body = fn.childForFieldName("body");
        if (!body) continue;
        const calls = body.descendantsOfType("call");
        if (!calls.length) continue;
        if (!helpers.checks(fn))
          report(
            fn,
            `${nameNode.text}() calls other code but has no assert/assert*(...)/pytest.raises(...) anywhere in its body — nothing is actually verified`,
          );
      }
    },
    // except Exception: pass (or a bare `...`) — Python can't write a truly empty block, so this is its
    // equivalent of Java's/C#'s empty catch: the exception is silently swallowed either way.
    "swallowed-exception"(root, report) {
      for (const ec of root.descendantsOfType("except_clause")) {
        // "body" is not a named field of except_clause in this grammar either — find the block by type.
        const block = ec.namedChildren.find((c) => c.type === "block");
        if (!block) continue;
        const real = block.namedChildren.filter((n) => n.type !== "comment");
        const isNoop =
          real.length > 0 &&
          real.every((n) => n.type === "pass_statement" || (n.type === "expression_statement" && n.namedChild(0) && n.namedChild(0).type === "ellipsis"));
        if (isNoop) report(ec, "except block only does pass/... — an exception here is silently swallowed and the test passes regardless");
      }
    },
    // unittest-style self.assertEqual(actual, 5) / assertEqual(actual, 5) — not plain `assert a == b`,
    // which has no argument order to get backwards (`==` is symmetric).
    "assert-args-reversed"(root, report) {
      for (const call of root.descendantsOfType("call")) {
        if (callName(call) !== "assertEqual") continue;
        const args = call.childForFieldName("arguments");
        if (!args || args.namedChildCount !== 2) continue;
        const [a0, a1] = args.namedChildren;
        if (!LITERAL_TYPES.has(a0.type) && LITERAL_TYPES.has(a1.type))
          report(
            call,
            `assertEqual(${a0.text}, ${a1.text}) — the literal usually goes first (expected), the value under test second (actual); this reads reversed`,
          );
      }
    },
  };

  function lint(code, { rules, filename = "block" } = /** @type {{ rules?: object, filename?: string }} */ ({})) {
    if (!isReady()) return { messages: [], error: bootError || "tree-sitter-python: still loading" };
    const TS = cachedTS || (typeof TreeSitter !== "undefined" ? TreeSitter : null) || (typeof require === "function" ? require("web-tree-sitter") : null);
    let tree;
    try {
      const parser = new TS();
      parser.setLanguage(language);
      tree = parser.parse(code);
    } catch (e) {
      return { messages: [], error: String((e && e.message) || e) };
    }
    const messages = [];
    for (const ruleId of Object.keys(rules || {})) {
      const name = ruleId.replace(/^python\//, "");
      const impl = RULE_IMPLS[name];
      if (!impl) continue;
      try {
        impl(tree.rootNode, (node, message) => messages.push({ ruleId, message, line: node.startPosition.row + 1 }));
      } catch (e) {
        return { messages, error: `${ruleId}: ${String((e && e.message) || e)}` };
      }
    }
    if (withRuff()) {
      // `except Exception: pass` is tree-sitter's swallowed-exception and Ruff's BLE001 on the same line: once is enough
      const swallowed = new Set(messages.filter((m) => m.ruleId === "python/swallowed-exception").map((m) => m.line));
      const r = ruff().lint(code, Object.keys(rules || {}));
      for (const m of r.messages) if (!(/^ruff\/(?:BLE001|E722)$/.test(m.ruleId) && swallowed.has(m.line))) messages.push(m);
    }
    return { messages };
  }

  const RULES = { python: Object.keys(RULE_IMPLS).map((n) => "python/" + n) };
  return { lint, RULES, boot, isReady, withRuff, bootError: () => bootError };
});
