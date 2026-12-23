// @ts-check
/* Browser tree-sitter layer for qa-php (0.8.12). Same recipe and same {lint,RULES} interface as media/lint-java.js
   and media/lint-csharp.js: see lint-java.js's header for the rationale (engine-agnostic dispatch, async readiness,
   'wasm-unsafe-eval'). Only the grammar (tree-sitter-php.wasm from tree-sitter-wasms 0.1.13, made by
   scripts/vendor-tree-sitter-php.js) and the rule bodies below differ; the node and field names were read off a dump
   of real parse trees. The same four checks as Java and C#, as PHPUnit and Pest write tests:
   - PHPUnit runs a public method whose name starts with "test" (lower case), or one marked #[Test] or @test. A method
     that reads like a test in a test class and is none of these never runs.
   - A test that calls other code and asserts nothing: PHPUnit's assert…(), a Laravel response's ->assert…(),
     expectException…(), a mock's expectation, Pest's expect() or ->throws(), or a method of the same class that
     asserts (one level of helpers, then their callers, as lint.js does for JS).
   - An empty catch block.
   - assertEquals/assertSame(actual, literal): the expected value goes first. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else /** @type {any} */ (root).LensLintPhp = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  let language = null,
    bootError = null,
    booting = null,
    cachedTS = null;

  function boot(opts) {
    opts = opts || {};
    if (booting) return booting;
    const TS = typeof TreeSitter !== "undefined" ? TreeSitter : typeof require === "function" ? require("web-tree-sitter") : null;
    if (!TS) {
      bootError = "tree-sitter core (TreeSitter/web-tree-sitter) not loaded";
      return Promise.resolve();
    }
    cachedTS = TS;
    booting = TS.init(opts.locateCore ? { locateFile: opts.locateCore } : undefined)
      .then(() => TS.Language.load(opts.phpWasmUrl || "tree-sitter-php.wasm"))
      .then((lang) => {
        language = lang;
      })
      .catch((e) => {
        bootError = String((e && e.message) || e);
      });
    return booting;
  }

  const isReady = () => !!language;

  const LITERAL_TYPES = new Set(["integer", "float", "string", "boolean", "null"]);
  // a double-quoted string is a literal unless it interpolates a variable
  const isLiteral = (n) =>
    !!n &&
    (LITERAL_TYPES.has(n.type) ||
      (n.type === "encapsed_string" && n.namedChildren.every((c) => c.type === "string_content" || c.type === "escape_sequence")) ||
      (n.type === "unary_op_expression" && n.namedChildCount === 1 && LITERAL_TYPES.has(n.namedChild(0).type)));
  const CALLS = ["member_call_expression", "scoped_call_expression", "nullsafe_member_call_expression", "function_call_expression"];
  const callName = (c) => {
    const n = c.childForFieldName(c.type === "function_call_expression" ? "function" : "name");
    return n ? n.text.split("\\").pop() : "";
  };
  // in the order they are in the file
  const callsIn = (node) => CALLS.flatMap((t) => node.descendantsOfType(t)).sort((a, b) => a.startIndex - b.startIndex);
  // what asserts: PHPUnit and Laravel's assert…(), expectException…(), a mock's expectation, Pest's expect(),
  // a test marked incomplete or skipped (no action to verify), and a call of the class's own asserting methods
  const ASSERT = /^(?:assert|expect|should(?:Receive|HaveReceived|NotHaveReceived|NotReceive)$|fail$|markTest)/;
  const isAssertion = (c, own) => {
    const name = callName(c);
    if (ASSERT.test(name)) return true;
    if (c.type === "function_call_expression") return false;
    const obj = c.childForFieldName(c.type === "scoped_call_expression" ? "scope" : "object");
    return !!obj && /^(?:\$this|self|static|parent)$/.test(obj.text) && own.has(name);
  };

  const methodsOf = (cls) => {
    const body = cls.childForFieldName("body");
    return body ? body.namedChildren.filter((m) => m.type === "method_declaration") : [];
  };
  const nameOf = (m) => {
    const n = m.childForFieldName("name");
    return n ? n.text : "";
  };
  const attrNames = (m) => {
    const a = m.childForFieldName("attributes");
    if (!a) return [];
    return a.descendantsOfType("attribute").map((x) => (x.namedChild(0) ? x.namedChild(0).text.split("\\").pop() : ""));
  };
  // the docblock right above a method: the comment that is its previous sibling
  const docOf = (m) => {
    const p = m.previousNamedSibling;
    return p && p.type === "comment" && p.text.startsWith("/**") ? p.text : "";
  };
  const has = (m, type) => m.namedChildren.some((c) => c.type === type);
  const visibility = (m) => {
    const v = m.namedChildren.find((c) => c.type === "visibility_modifier");
    return v ? v.text : "public";
  };
  const marked = (m) => attrNames(m).includes("Test") || /@test\b/.test(docOf(m));
  // what PHPUnit runs
  const runs = (m) => visibility(m) === "public" && !has(m, "abstract_modifier") && (/^test/.test(nameOf(m)) || marked(m));
  const isTestClass = (cls) => {
    const n = cls.childForFieldName("name");
    return !!n && /Tests?$/.test(n.text) && !cls.namedChildren.some((c) => c.type === "abstract_modifier");
  };
  // the methods of a class that a data provider names: they are called by PHPUnit, not tests
  const providers = (cls) => {
    const out = new Set();
    for (const m of methodsOf(cls)) {
      for (const a of m.childForFieldName("attributes") ? m.childForFieldName("attributes").descendantsOfType("attribute") : [])
        if (/DataProvider$/.test(a.namedChild(0) ? a.namedChild(0).text : "")) for (const s of a.descendantsOfType("string_content")) out.add(s.text);
      for (const x of docOf(m).matchAll(/@dataProvider\s+(\w+)/g)) out.add(x[1]);
    }
    return out;
  };
  // the class's methods that assert, directly or through another of them
  function assertingMethods(cls) {
    const own = new Set();
    for (let changed = true; changed;) {
      changed = false;
      for (const m of methodsOf(cls)) {
        const b = m.childForFieldName("body");
        if (!b || own.has(nameOf(m))) continue;
        if (callsIn(b).some((c) => isAssertion(c, own))) {
          own.add(nameOf(m));
          changed = true;
        }
      }
    }
    return own;
  }
  // Pest's it()/test() calls with their closure, and whether ->throws() or another expectation is chained on them
  function pestTests(root) {
    const out = [];
    for (const c of root.descendantsOfType("function_call_expression")) {
      if (!/^(?:it|test)$/.test(callName(c))) continue;
      const args = c.childForFieldName("arguments");
      const fn =
        args &&
        args.namedChildren
          .map((a) => a.namedChild(0))
          .find((x) => x && /^(?:anonymous_function_creation_expression|anonymous_function|arrow_function)$/.test(x.type));
      if (!fn) continue;
      let chained = false;
      for (let p = c.parent; p && p.type === "member_call_expression"; p = p.parent) if (/^(?:throws|throwsIf|expect)/.test(callName(p))) chained = true;
      out.push({ node: c, body: fn.childForFieldName("body"), chained });
    }
    return out;
  }

  const RULE_IMPLS = {
    // A method that reads like a test in a test class, which PHPUnit never runs: not public, or named Test…/it_…/
    // should… with no #[Test] or @test
    "unannotated-test-method"(root, report) {
      for (const cls of root.descendantsOfType("class_declaration")) {
        if (!isTestClass(cls)) continue;
        const called = providers(cls);
        for (const m of methodsOf(cls)) {
          const name = nameOf(m);
          if (!name || has(m, "abstract_modifier") || called.has(name)) continue;
          const reads = /^test/i.test(name) || /^(?:it|should)_/.test(name) || marked(m);
          if (!reads || runs(m)) continue;
          report(
            m,
            visibility(m) !== "public"
              ? `${name}() is ${visibility(m)}: PHPUnit runs only public test methods, so this one never runs`
              : `${name}() looks like a test (class ${cls.childForFieldName("name").text}) but has no #[Test] or @test and its name does not start with "test": PHPUnit never runs it`,
          );
        }
      }
    },
    // A test that calls other code but asserts nothing
    "no-assertion-after-action"(root, report) {
      for (const cls of root.descendantsOfType("class_declaration")) {
        if (!isTestClass(cls)) continue;
        const own = assertingMethods(cls);
        for (const m of methodsOf(cls)) {
          if (!runs(m)) continue;
          const b = m.childForFieldName("body");
          const calls = b ? callsIn(b) : [];
          if (calls.length && !calls.some((c) => isAssertion(c, own)))
            report(m, `${nameOf(m)}() calls other code but asserts nothing (assert…(), expect…(), a mock's expectation) — nothing is verified`);
        }
      }
      for (const t of pestTests(root)) {
        const calls = t.body
          ? t.body.type === "compound_statement"
            ? callsIn(t.body)
            : [t.body, ...callsIn(t.body)].filter((x) => CALLS.includes(x.type))
          : [];
        if (t.chained || !calls.length || calls.some((c) => isAssertion(c, new Set()))) continue;
        const title = t.node.childForFieldName("arguments").namedChild(0);
        report(
          t.node,
          `${callName(t.node)}(${title ? title.text : ""}) calls other code but asserts nothing (expect(), assert…(), ->throws()) — nothing is verified`,
        );
      }
    },
    // An empty (or comment-only) catch block swallows whatever the try block threw
    "swallowed-exception"(root, report) {
      for (const c of root.descendantsOfType("catch_clause")) {
        const b = c.childForFieldName("body");
        if (b && !b.namedChildren.some((n) => n.type !== "comment"))
          report(c, "empty catch block — an exception here is silently swallowed and the test passes regardless");
      }
    },
    // assertEquals($actual, 5) (with a message too): PHPUnit's order is (expected, actual), so a failure reads backwards
    "assert-args-reversed"(root, report) {
      for (const c of callsIn(root)) {
        const name = callName(c);
        if (!/^assert(?:Not)?(?:Equals|Same)$/.test(name)) continue;
        const args = c.childForFieldName("arguments");
        const list = args ? args.namedChildren.filter((a) => a.type === "argument") : [];
        if (list.length < 2 || list.length > 3) continue; // the third is the message
        const a0 = list[0].namedChild(0),
          a1 = list[1].namedChild(0);
        if (a0 && a1 && !isLiteral(a0) && isLiteral(a1))
          report(c, `${name}(${a0.text}, ${a1.text}) — the expected value goes first, the value under test second; this reads reversed`);
      }
    },
  };

  function lint(code, { rules, filename = "block" } = /** @type {{ rules?: object, filename?: string }} */ ({})) {
    if (!isReady()) return { messages: [], error: bootError || "tree-sitter-php: still loading" };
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
      const impl = RULE_IMPLS[ruleId.replace(/^php\//, "")];
      if (!impl) continue;
      try {
        impl(tree.rootNode, (node, message) => messages.push({ ruleId, message, line: node.startPosition.row + 1 }));
      } catch (e) {
        return { messages, error: `${ruleId}: ${String((e && e.message) || e)}` };
      }
    }
    void filename;
    return { messages };
  }

  const RULES = { php: Object.keys(RULE_IMPLS).map((n) => "php/" + n) };
  return { lint, RULES, boot, isReady, bootError: () => bootError };
});
