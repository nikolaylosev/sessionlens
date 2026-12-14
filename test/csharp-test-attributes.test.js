"use strict";
/* Which methods are tests in C# (0.8.7): Lens.CS_TEST for the checks' blocks, spec.js for the coverage. Until then the
   method had to be public and return void or Task, and the attribute to begin its list. Compared with tree-sitter's
   parse of four open projects (Polly, fluentassertions, samples.xunit, nunit-csharp-samples): 8,237 of 8,237 tests,
   8,154 before; 93 more are tests as well, in files it could not parse and with facts of the project's own. Made-up
   code here. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load, M } = require("./helpers");

const { Lens } = load();
const LensSpec = require(M("spec.js"));
const wrap = (code) => `public class CartTests\n{\n${code}\n}\n`;
const FILE = "tests/CartTests.cs";
const both = (code, names) => {
  for (const p of ["qa-c#", "qa-api", "qa-mobile"])
    assert.deepEqual(Object.keys(Lens.blocksByTest(wrap(code), Lens.profile(p).test_fn_pattern)), names, `${p}: ${code}`);
  assert.deepEqual(
    LensSpec.tests(wrap(code), "csharp", FILE).map((t) => t.name),
    names,
    `coverage: ${code}`,
  );
};

test("a test of xUnit, NUnit and MSTest with other attributes and modifiers", () => {
  const BODY = "\n    {\n        Assert.Equal(3, Total());\n    }";
  for (const head of [
    "    [Fact]\n    public void Total()",
    "    [Fact]\n    public static void Total()",
    "    [Fact]\n    internal async Task Total()",
    "    [Fact]\n    public async ValueTask Total()",
    "    [Fact] public void Total()",
    '    [Fact, Trait("kind", "fast")]\n    public void Total()',
    '    [Trait("kind", "a, b]"), Fact]\n    public void Total()',
    '    [Fact(DisplayName = @"C:\\")]\n    public void Total()',
    "    [Xunit.FactAttribute]\n    public void Total()",
    "    [method: Fact]\n    public void Total()",
    "    [WindowsOnlyFact]\n    public void Total()",
    "    [Theory]\n    [InlineData(typeof(List<int>), new[] { 1, 2 })] // an edge\n    #if NET8_0\n    [InlineData(3)]\n    #endif\n    public void Total<T>(T n, (int a, int b) pair)",
    "    [Theory]\n    [MemberData(nameof(Rows))]\n    public void Total(int n)",
    '    [TestCase("a", 1)]\n    [TestCase("b", 2)]\n    public void Total(string a, int b)',
    "    [TestCaseSource(nameof(Rows))]\n    public void Total(int n)",
    "    [TestCase(2, ExpectedResult = 4)]\n    public int Total(int n)",
    '    [Description("the total")]\n    [TestMethod]\n    public void Total()',
    "    [DataTestMethod]\n    [DataRow(1)]\n    public void Total(int n)",
  ])
    both(head + BODY, ["Total"]);
  both(`    [Fact]\n    public void A()${BODY}\n\n    [Fact, Slow]\n    public static void B()${BODY}`, ["A", "B"]);
});

test("no test: a setup, a class, a property, an indexer, an array", () => {
  for (const code of [
    "    [SetUp]\n    public void Open()\n    {\n    }",
    "    [TestFixture]\n    public class Inner\n    {\n    }",
    "    [TestInitialize]\n    public void Open()\n    {\n    }",
    "    [Fact]\n    public class Inner(int n)\n    {\n    }",
    '    [Trait("Fact", "Test")]\n    public void Open()\n    {\n    }',
    "    private int[] Test = new[] { Fact, Theory };\n    public void Open()\n    {\n    }",
  ])
    both(code, []);
});

test("a check in such a test belongs to it", () => {
  const code = (line) =>
    wrap(
      `    [Fact]\n    public void Name()\n    {\n        Assert.Equal("a", name);\n    }\n\n    [Fact, Slow]\n    public static void Total()\n    {\n        ${line}\n    }`,
    );
  const d = Lens.compareAsserts(code("Assert.Equal(3, total);"), code("Assert.NotNull(total);"), Lens.profile("qa-c#"), FILE);
  assert.deepEqual([d.old, d.new, d.weakened.map((w) => w.test)], [2, 2, ["Total"]]);
});

test("coverage: an ID in an attribute's text, above or below; not in a row of data", () => {
  const spec = LensSpec.parse("SHOP-01. The total.\nSHOP-02. The name.\nSHOP-03. The price.\n");
  const left = (code) => LensSpec.coverage(spec, [{ seq: 1, kind: "write", file: FILE, new_content: wrap(code) }], "csharp").uncovered;
  const one = (above, name) => `${above}\n    public void ${name}()\n    {\n        Assert.True(ok);\n    }\n`;
  assert.deepEqual(left(one('    [Fact(DisplayName = "SHOP-01 the total")]', "Total")), ["SHOP-02", "SHOP-03"]);
  assert.deepEqual(left(one('    [Fact]\n    [Trait("Requirement", "SHOP-01")]', "Total")), ["SHOP-02", "SHOP-03"]);
  assert.deepEqual(left(one('    [Theory]\n    [InlineData("SHOP-03", 3)]', "Total")), ["SHOP-01", "SHOP-02", "SHOP-03"]);
  assert.deepEqual(left(one('    [TestCase("SHOP-03", 3)]', "Total")), ["SHOP-01", "SHOP-02", "SHOP-03"]);
  const two = LensSpec.tests(wrap(one("    [Fact]", "Total") + "\n" + one('    [Description("SHOP-02")]\n    [Test]', "Name")), "csharp", FILE);
  assert.deepEqual(
    two.map((t) => /SHOP-02/.test(t.header)),
    [false, true],
  );
});

test("a long file with attributes and no method after them, or with a bracket left open, takes no time", () => {
  for (const [what, code] of Object.entries({
    "attributes alone": "    [Fact]\n    [Aaa]\n    [Bbb(1)]\n    [Ccc]\n".repeat(4000),
    "a table of data": '    [TestCase("a", 1)]\n'.repeat(3000),
    "long lists": "[Aaa, Bbb, Ccc, Ddd, Eee, Fff, Ggg, Hhh, Iii(1), Jjj]\n".repeat(3000),
    comments: ("[Fact]\n" + "/* x */ // y\n".repeat(200)).repeat(40),
    "an open bracket": '[Fact(\na ( b "c [ '.repeat(10000),
    arrays: "var x = new[] { a[1], b[2], c[d[3]] };\n".repeat(4000),
  })) {
    const t = Date.now();
    Lens.blocksByTest(code, Lens.profile("qa-c#").test_fn_pattern);
    LensSpec.tests(code, "csharp", "A.cs");
    assert.ok(Date.now() - t < 5000, `${what}: ${Date.now() - t} ms`);
  }
  const long = (row) => "    [Theory]\n" + `    ${row}\n`.repeat(400) + "    public void Total(int n)\n    {\n        Assert.True(ok);\n    }";
  both(long("[InlineData(1)]"), ["Total"]);
  // a test with a long table and no other attribute is one, by its last rows
  both('    [TestCase("a", 1)]\n'.repeat(400) + "    public void Total(string a, int b)\n    {\n        Assert.True(ok);\n    }", ["Total"]);
});
