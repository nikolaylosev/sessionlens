"use strict";
/* Which methods are tests in Java and Kotlin (0.8.7): Lens.JVM_TEST for the checks' blocks, spec.js for the coverage.
   Until then qa-java wanted `void` on the line right after @Test, so a test with @DisplayName was none, nor was any
   @ParameterizedTest. Compared with tree-sitter's parse of four open projects (assertj, mockito, junit5-samples,
   spring-petclinic): 18,988 of 18,988 tests and no other method; before it 17,616. Made-up code here. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load, M } = require("./helpers");

const { Lens } = load();
const LensSpec = require(M("spec.js"));
const PROFILES = ["qa-java", "qa-api", "qa-mobile"];
const wrap = (code) => `class CartTest {\n${code}\n}\n`;
const blocks = (code, p = "qa-java") => Object.keys(Lens.blocksByTest(wrap(code), Lens.profile(p).test_fn_pattern));
const covers = (code, file = "src/test/CartTest.java") => LensSpec.tests(wrap(code), "java", file);
const both = (code, names, file) => {
  for (const p of PROFILES) assert.deepEqual(blocks(code, p), names, `${p}: ${code}`);
  assert.deepEqual(
    covers(code, file).map((t) => t.name),
    names,
    `coverage: ${code}`,
  );
};

test("a test with other annotations, in any order and over several lines", () => {
  const BODY = "{\n    assertEquals(3, total());\n  }";
  for (const head of [
    "  @Test\n  void total() ",
    "  @Test\n  public void total() ",
    '  @Test\n  @DisplayName("the total (with tax)")\n  void total() ',
    '  @DisplayName("the total")\n  @Test\n  void total() ',
    '  @Test @Tag("cart")\n  @Timeout(value = 5, unit = TimeUnit.SECONDS)\n  void total() throws Exception ',
    "  @Test void total() ",
    "  @org.junit.jupiter.api.Test\n  void total() ",
    "  @Test(expected = IllegalStateException.class)\n  public void total() ",
    '  @Test\n  // a note\n  /* and @Override void another() */\n  @Disabled("BUG-1")\n  void total() ',
    '  @ParameterizedTest(name = "{0} items")\n  @CsvSource({\n    "1, 3",\n    "\'a)\', 4"\n  })\n  void total(int n, @ConvertWith(Money.class) Money sum) ',
    '  @ParameterizedTest\n  @CsvSource(textBlock = """\n    1, "3"\n    2, )\n    """)\n  void total(int n) ',
    "  @RepeatedTest(3)\n  void total() ",
    "  @Test\n  @Retry(@On(status = (500)))\n  void total() ",
    "  @TestFactory\n  Stream<DynamicTest> total() ",
    "  @TestFactory\n  Map<String, List<DynamicNode>> total() ",
    "  @Test\n  protected final <T extends Cart> void total() ",
  ])
    both(head + BODY, ["total"]);
  both(`  @Test\n  void a() ${BODY}\n\n  @Test\n  @DisplayName("b")\n  void b() ${BODY}`, ["a", "b"]);
});

test("Kotlin: fun, modifiers, a name in backticks", () => {
  const F = "src/test/CartTest.kt";
  both("  @Test\n  fun total() {\n    assertEquals(3, total())\n  }", ["total"], F);
  both('  @Test\n  @DisplayName("x")\n  internal suspend fun `the total is 3`() = runTest {\n    assertEquals(3, total())\n  }', ["the total is 3"], F);
});

test("no test: a method with another annotation, a class, an annotation's declaration", () => {
  for (const code of [
    "  @BeforeEach\n  void open() {\n    cart = new Cart();\n  }",
    "  @TestInstance(Lifecycle.PER_CLASS)\n  void open() {\n  }",
    "  @Test\n  class Nested {\n    int n;\n  }",
    "  @Test\n  private String field;",
    "  @Test\n  class Nested(val n: Int) {\n  }",
    "  void total() {\n  }",
  ])
    both(code, []);
});

test("a check in such a test belongs to it: weakened, and no longer in the test before", () => {
  const cfg = Lens.profile("qa-java");
  const code = (line) =>
    wrap(`  @Test\n  void name() {\n    assertEquals("a", name());\n  }\n\n  @Test\n  @DisplayName("total")\n  void total() {\n    ${line}\n  }`);
  const d = Lens.compareAsserts(code("assertEquals(3, total());"), code("assertNotNull(total());"), cfg, "src/test/CartTest.java");
  assert.deepEqual([d.old, d.new, d.weakened.map((w) => w.test)], [2, 2, ["total"]]);
});

test("coverage: an ID in @DisplayName or @Tag, above @Test or below it; not in a parameterized test's data", () => {
  const spec = LensSpec.parse("SHOP-01. The total.\nSHOP-02. The name.\nSHOP-03. The price.\n");
  const left = (code) => LensSpec.coverage(spec, [{ seq: 1, kind: "write", file: "src/test/CartTest.java", new_content: wrap(code) }], "java").uncovered;
  const one = (above, name) => `${above}\n  void ${name}() {\n    assertEquals(3, total());\n  }\n`;
  assert.deepEqual(left(one('  @Test\n  @DisplayName("SHOP-01 the total")', "total")), ["SHOP-02", "SHOP-03"]);
  assert.deepEqual(left(one('  @Tag("SHOP-01")\n  @Test', "total")), ["SHOP-02", "SHOP-03"]);
  // above the second test: its own, not the first one's
  const two = covers(one("  @Test", "total") + "\n" + one('  @DisplayName("SHOP-02 the name")\n  @Test', "name"));
  assert.deepEqual(
    two.map((t) => /SHOP-02/.test(t.header)),
    [false, true],
  );
  assert.deepEqual(left(one('  @ParameterizedTest\n  @CsvSource({"SHOP-03, 3"})', "total")), ["SHOP-01", "SHOP-02", "SHOP-03"]);
});

test("a long file with no method after its annotations, or with a bracket left open, takes no time", () => {
  const cfg = Lens.profile("qa-java");
  for (const [what, code] of Object.entries({
    "annotations alone": "  @Test\n  @Aaa\n  @Bbb(1)\n  @Ccc\n".repeat(4000),
    "fields with many annotations":
      '        @Aaa("x")\n        @Bbb\n        @Ccc\n        @Ddd\n        @Eee\n        @Fff\n        @Ggg\n        @Hhh\n        private String f;\n'.repeat(
        1000,
      ),
    comments: ("@Test\n" + "/* x */ // y\n".repeat(200)).repeat(40),
    "an open bracket": '@Test(\na ( b "c '.repeat(10000),
  })) {
    const t = Date.now();
    Lens.blocksByTest(code, cfg.test_fn_pattern);
    LensSpec.tests(code, "java", "A.java");
    assert.ok(Date.now() - t < 3000, `${what}: ${Date.now() - t} ms`); // some ms; minutes with a part read in many ways
  }
});
