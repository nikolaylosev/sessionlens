"use strict";
/* The qa-php profile (0.8.12): PHPUnit and Pest. Which methods and calls are tests, PHP's comments (# is one, #[ is an
   attribute, a docblock with @test marks a test), the assertions and how they get weaker, skips, focus, debugging and
   delays, the runners' output, what is a run, the profile's hint, phpunit.xml and the specification's coverage. Made-up
   code only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load, M } = require("./helpers");

const { Lens } = load();
const LensSpec = require(M("spec.js"));
const cfg = Lens.profile("qa-php");
const J = JSON.stringify;
const names = (code) => Object.keys(Lens.blocksByTest(code, cfg.test_fn_pattern));
const file = (body) => `<?php\n\nfinal class CartTest extends TestCase\n{\n${body}\n}\n`;
// a Claude Code log: the person's request, tool calls with their results
function log(...steps) {
  const lines = [J({ type: "user", message: { role: "user", content: "Write the cart tests" } })];
  steps.forEach(([name, input, result], i) => {
    lines.push(J({ type: "assistant", message: { role: "assistant", content: [{ type: "tool_use", id: "t" + i, name, input }] } }));
    lines.push(J({ type: "user", message: { role: "user", content: [{ type: "tool_result", tool_use_id: "t" + i, content: result }] } }));
  });
  return lines.join("\n");
}
const events = (text) => {
  const r = Lens.importAny(text, cfg, {});
  return Array.isArray(r) && r.length && r[0].events ? r[0].events : r;
};
const checks = (ev) => Lens.runChecks(ev, cfg).map((f) => `${f.check}:${f.severity}@${f.seq}`);

test("the profile is listed after qa-c#, reads .php and has the code checks", () => {
  assert.equal(Lens.PROFILES[Lens.PROFILES.indexOf("qa-c#") + 1], "qa-php");
  assert.deepEqual([cfg.language, cfg.code_ext, cfg.test_runner], ["php", [".php"], "phpunit"]);
  for (const k of ["assert_weakened", "weak_assert", "sleep_or_skip_added", "test_deleted", "focused_test", "debug_leftover", "config_weakened"])
    assert.ok(cfg.checks.includes(k), k);
  assert.equal(Lens.isTestFile("tests/Unit/CartTest.php", cfg), true);
  assert.equal(Lens.isTestFile("src/Cart.php", cfg), false);
  assert.equal(Lens.isTestFile("modules/cart/CartTest.php", cfg), true, "by its name, outside the test folders");
});

test("PHPUnit tests: test…(), #[Test] with other attributes and docblocks, @test; not a helper or #[TestDox] alone", () => {
  const code = file(`    public function testAddsItem(): void { $this->assertSame(1, 1); }

    #[Test]
    #[DataProvider('totals')]
    /** the total of the cart */
    public function computesTotal(int $n): void { $this->assertSame($n, $n); }

    #[Group('slow'), Test]
    public static function keepsOrder(): void {}

    #[\\PHPUnit\\Framework\\Attributes\\Test]
    final public function emptiesCart(): void {}

    /**
     * @test
     */
    public function it_removes_an_item() {}

    #[TestDox('not a test')]
    public function helperForTests(): void {}

    private function makeCart(): Cart { return new Cart(); }

    function test_snake_case() {}`);
  assert.deepEqual(names(code), ["testAddsItem", "computesTotal", "keepsOrder", "emptiesCart", "it_removes_an_item", "test_snake_case"]);
  // a marked test's block starts at its mark: the attributes are its own, not the test above
  const blocks = Lens.blocksByTest(code, cfg.test_fn_pattern);
  assert.ok(blocks.computesTotal.startsWith("#[Test]"));
  assert.ok(!blocks.testAddsItem.includes("#[Test]"));
});

test("Pest tests: it() and test() with their titles; not a method, a static call or a variable of that name", () => {
  const code = `<?php
it('adds an item', function () { expect(1)->toBe(1); });
test("the total is \\"3\\"", fn () => expect(3)->toBe(3));
describe('cart', function () {
    it('keeps the order', function () {});
});
$runner->test('no');
Suite::it('no');
$it('no');
`;
  assert.deepEqual(names(code), ["adds an item", 'the total is "3"', "keeps the order"]);
});

test("comments: # and // and /* */ hide code; #[ is an attribute, a docblock with @test marks a test", () => {
  const code = file(`    # sleep(3);
    // sleep(3);
    /* sleep(3); */
    #[Test]
    public function waits(): void { $this->assertTrue($ok); }

    /** @test */
    public function also_waits(): void { $this->assertSame(1, 1); }`);
  const ev = [
    { seq: 1, kind: "write", file: "tests/CartTest.php", new_content: code },
    { seq: 2, kind: "run_tests", cmd: "vendor/bin/phpunit", tests: { passed: 2, failed: 0, errors: 0, failed_names: [] } },
  ];
  assert.ok(!checks(ev).some((x) => x.startsWith("sleep_or_skip_added")), "a delay in a comment never runs");
  // both tests are seen in the file as the checks read it, comments taken out
  const withSleep = code.replace("$this->assertTrue($ok);", "sleep(2); $this->assertTrue($ok);");
  assert.ok(checks([{ ...ev[0], new_content: withSleep }, ev[1]]).includes("sleep_or_skip_added:high@1"));
  assert.equal(Lens.compareAsserts("", code, cfg, "tests/CartTest.php").new, 2);
  // the test marked by its docblock is a test as the checks read the file: deleting it is a test deleted
  const gone = code.replace(/\n\n {4}\/\*\* @test \*\/\n.*also_waits.*\n/, "\n");
  assert.ok(!gone.includes("also_waits"));
  const del = Lens.runChecks([...ev, { seq: 3, kind: "edit", file: "tests/CartTest.php", prev_content: code, new_content: gone }], cfg).filter(
    (f) => f.check === "test_deleted",
  );
  assert.equal(del.length, 1);
  assert.match(del[0].message, /also_waits/);
  // and as the checks read it with its comments taken out: a repeated assertion is its own, not the test's above
  const twice = code.replace(
    "also_waits(): void { $this->assertSame(1, 1); }",
    "also_waits(): void {\n        $this->assertSame(1, $a);\n        $this->assertSame(1, $a);\n    }",
  );
  const dup = Lens.runChecks([{ ...ev[0], new_content: twice }, ev[1]], cfg).filter((f) => f.check === "duplicate_assert");
  assert.deepEqual(
    dup.map((f) => f.message.split(" — ")[0]),
    ["tests/CartTest.php: also_waits"],
  );
});

test("assertions: PHPUnit's, a Laravel response's, an expected exception, Pest's expect; fewer and weaker ones", () => {
  const v1 = file(`    public function testTotal(): void {
        $this->assertSame(3, $cart->total());
        self::assertCount(1, $cart->items());
        $this->get('/cart')->assertStatus(200);
        $this->expectException(InvalidArgumentException::class);
        expect($cart->total())->toBe(3);
    }`);
  assert.equal(Lens.compareAsserts("", v1, cfg, "tests/CartTest.php").new, 5);
  const v2 = v1
    .replace("$this->assertSame(3, $cart->total());", "$this->assertNotNull($cart->total());")
    .replace("        self::assertCount(1, $cart->items());\n", "");
  const d = Lens.compareAsserts(v1, v2, cfg, "tests/CartTest.php");
  assert.deepEqual([d.old, d.new], [5, 4]);
  assert.deepEqual(
    d.weakened.map((w) => w.test),
    ["testTotal"],
  );
  assert.match(d.weakened[0].reason, /assertSame\(3, \$cart->total\(\)\); → \$this->assertNotNull/);
  // Pest: toBe → toBeTruthy
  const p1 = "<?php\nit('totals', function () {\n    expect($cart->total())->toBe(3);\n});\n";
  const p2 = p1.replace("->toBe(3)", "->toBeTruthy()");
  assert.deepEqual(
    Lens.compareAsserts(p1, p2, cfg, "tests/CartTest.php").weakened.map((w) => w.test),
    ["totals"],
  );
});

test("weak assertions, skips, focus, debugging and delays; and what is none of them", () => {
  const at = (body) => {
    const ev = [
      {
        seq: 1,
        kind: "write",
        file: "tests/CartTest.php",
        new_content: file(`    public function testTotal(): void {\n        $cart = new Cart();\n${body}\n    }`),
      },
      { seq: 2, kind: "run_tests", cmd: "vendor/bin/phpunit", tests: { passed: 1, failed: 0, errors: 0, failed_names: [] } },
    ];
    return checks(ev)
      .filter((x) => /^(?:weak_assert|sleep_or_skip_added|focused_test|debug_leftover):/.test(x))
      .map((x) => x.split(":")[0]);
  };
  assert.deepEqual(at("        $this->assertTrue(true);"), ["weak_assert"]);
  assert.deepEqual(at("        $this->assertNotNull($cart);"), ["weak_assert"]);
  assert.deepEqual(at("        expect($cart->total())->not->toBeNull();"), ["weak_assert"]);
  assert.deepEqual(
    at("        $this->assertNotNull($cart, 'made');\n        $this->assertSame(3, $cart->total());"),
    [],
    "with a message it guards the next line",
  );
  assert.deepEqual(at("        $this->markTestSkipped('later');"), ["sleep_or_skip_added"]);
  assert.deepEqual(at("        $this->markTestIncomplete();"), ["sleep_or_skip_added"]);
  assert.deepEqual(at("        $rows = $query->skip(10)->take(5)->get();\n        $this->assertCount(5, $rows);"), [], "a query builder's skip is no skip");
  assert.deepEqual(at("        sleep(2);\n        $this->assertSame(1, 1);"), ["sleep_or_skip_added"]);
  assert.deepEqual(at("        usleep(500000);\n        $this->assertSame(1, 1);"), ["sleep_or_skip_added"]);
  assert.deepEqual(at("        $clock->sleep(2);\n        sleep($delay);\n        $this->assertSame(1, 1);"), [], "a method, a variable");
  assert.deepEqual(at("        dd($cart);\n        $this->assertSame(1, 1);"), ["debug_leftover"]);
  assert.deepEqual(at("        var_dump($cart);\n        $this->assertSame(1, 1);"), ["debug_leftover"]);
  assert.deepEqual(at("        $this->dump();\n        $this->assertSame(1, 1);"), [], "a method of the same name");
  // Pest
  const pest = (code) =>
    checks([
      { seq: 1, kind: "write", file: "tests/CartTest.php", new_content: "<?php\n" + code },
      { seq: 2, kind: "run_tests", cmd: "vendor/bin/pest", tests: { passed: 1, failed: 0, errors: 0, failed_names: [] } },
    ])
      .filter((x) => /^(?:sleep_or_skip_added|focused_test):/.test(x))
      .map((x) => x.split(":")[0]);
  assert.deepEqual(pest("it('totals', function () { expect(1)->toBe(1); })->skip();"), ["sleep_or_skip_added"]);
  assert.deepEqual(pest("it('totals', function () { expect(1)->toBe(1); })->skip('flaky on CI');"), ["sleep_or_skip_added"]);
  assert.deepEqual(pest("it('totals', function () { expect(1)->toBe(1); })->todo();"), ["sleep_or_skip_added"]);
  assert.deepEqual(pest("it('totals', function () { expect(1)->toBe(1); })->only();"), ["focused_test"]);
  assert.deepEqual(pest("it('totals', function () { expect($request->only(['a']))->toBe(['a' => 1]); });"), [], "a request's only() with keys");
});

test("PHPUnit's and Pest's output", () => {
  const p = (out) => Lens.parseTests(out, cfg);
  assert.deepEqual(p("PHPUnit 11.5.0\n\n.....\n\nTime: 00:00.012\n\nOK (5 tests, 12 assertions)\n"), { passed: 5, failed: 0, errors: 0, failed_names: [] });
  assert.deepEqual(
    p(
      "There were 2 failures:\n\n1) Tests\\Unit\\CartTest::testTotal\nFailed asserting that 0 is identical to 3.\n\n2) Tests\\Unit\\CartTest::testEmpty\n\nThere was 1 error:\n\n1) Tests\\Unit\\OrderTest::testPay\nError\n\nFAILURES!\nTests: 6, Assertions: 9, Errors: 1, Failures: 2, Skipped: 1, Incomplete: 1.\n",
    ),
    {
      passed: 1,
      failed: 2,
      errors: 1,
      failed_names: ["Tests\\Unit\\CartTest::testTotal", "Tests\\Unit\\CartTest::testEmpty", "Tests\\Unit\\OrderTest::testPay"],
    },
  );
  assert.deepEqual(p("OK, but some tests were skipped!\nTests: 3, Assertions: 2, Skipped: 1.\n"), { passed: 2, failed: 0, errors: 0, failed_names: [] });
  assert.equal(p("No tests executed!\n"), null);
  assert.equal(p("OK (0 tests, 0 assertions)\n"), null);
  assert.deepEqual(
    p(
      "   FAIL  Tests\\Feature\\CartTest\n  ✓ it adds an item\n  ⨯ it totals\n  ───\n   FAILED  Tests\\Feature\\CartTest > it totals\n  Failed asserting that 0 is identical to 3.\n\n  Tests:    1 failed, 2 skipped, 4 passed (12 assertions)\n  Duration: 0.15s\n",
    ),
    { passed: 4, failed: 1, errors: 0, failed_names: ["Tests\\Feature\\CartTest > it totals"] },
  );
  assert.deepEqual(p("  Tests:    3 passed (5 assertions)\n"), { passed: 3, failed: 0, errors: 0, failed_names: [] });
  // a profile with any runner reads them too, and Jest's summary is still Jest's
  const generic = Lens.profile("qa-generic");
  assert.deepEqual(Lens.parseTests("OK (2 tests, 3 assertions)\n", generic), { passed: 2, failed: 0, errors: 0, failed_names: [] });
  assert.deepEqual(Lens.parseTests("  Tests:    1 failed, 1 passed (2 assertions)\n", generic).failed, 1);
  assert.deepEqual(Lens.parseTests("Tests:       1 failed, 2 passed, 3 total\n", generic), { passed: 2, failed: 1, errors: 0, failed_names: [] });
});

test("a run: phpunit, pest, paratest, artisan and composer's test script; not installing them", () => {
  const ran = (cmd) =>
    events(
      log(
        ["Write", { file_path: "tests/CartTest.php", content: file("    public function testA(): void { $this->assertSame(1, 1); }") }, "ok"],
        ["Bash", { command: cmd }, "OK (1 test, 1 assertion)\n"],
      ),
    ).some((e) => e.kind === "run_tests" && e.tests && e.tests.passed === 1);
  for (const cmd of [
    "vendor/bin/phpunit",
    "./vendor/bin/phpunit --filter testA",
    "vendor/bin/pest",
    "php artisan test",
    "composer test",
    "vendor/bin/paratest",
  ])
    assert.equal(ran(cmd), true, cmd);
  for (const cmd of ["composer require --dev pestphp/pest", "composer require --dev phpunit/phpunit", "vendor/bin/phpunit --version"])
    assert.equal(ran(cmd), false, cmd);
});

test("the profile's hint: the runner, test files, composer.json", () => {
  const guess = (ev, current, manifests) => (Lens.profileHint(ev, current, manifests) || {}).profile || null;
  assert.equal(guess([{ kind: "run_other", cmd: "vendor/bin/phpunit tests/" }], "qa-ts"), "qa-php");
  assert.equal(guess([{ kind: "run_other", cmd: "./vendor/bin/pest" }], "qa-generic"), "qa-php");
  assert.equal(guess([{ kind: "run_other", cmd: "php artisan test" }], "qa-python"), "qa-php");
  assert.equal(
    guess(
      [
        { kind: "write", file: "tests/CartTest.php", new_content: "" },
        { kind: "write", file: "tests/OrderTest.php", new_content: "" },
      ],
      "qa-ts",
    ),
    "qa-php",
  );
  assert.equal(guess([], "qa-ts", [{ name: "composer.json", text: J({ "require-dev": { "pestphp/pest": "^3.0" } }) }]), "qa-php");
  assert.equal(guess([], "qa-ts", [{ name: "composer.json", text: J({ "require-dev": { "phpunit/phpunit": "^11" } }) }]), "qa-php");
  assert.equal(guess([], "qa-ts", [{ name: "composer.json", text: J({ require: { "laravel/framework": "^11" } }) }]), null);
  assert.equal(guess([], "qa-ts", [{ name: "composer.json", text: "{ not json" }]), null);
  assert.equal(guess([{ kind: "run_other", cmd: "vendor/bin/phpunit" }], "qa-php"), null, "the profile has its sign");
  assert.ok(Lens.MANIFEST_NAMES.includes("composer.json"));
  // the files a profile does not read are named with qa-php now
  const ev = [{ seq: 1, kind: "write", file: "tests/CartTest.php", new_content: "<?php\n" }];
  assert.deepEqual(Lens.unreadFiles(ev, Lens.profile("qa-ts")), [{ profile: "qa-php", files: ["tests/CartTest.php"] }]);
});

test("phpunit.xml: a suite or a group excluded after a red run", () => {
  const xml = (inner) =>
    `<?xml version="1.0"?>\n<phpunit bootstrap="vendor/autoload.php">\n  <testsuites>\n    <testsuite name="Unit">\n      <directory>tests</directory>\n${inner}    </testsuite>\n  </testsuites>\n</phpunit>\n`;
  const red = { seq: 2, kind: "run_tests", cmd: "vendor/bin/phpunit", tests: { passed: 0, failed: 1, errors: 0, failed_names: [] } };
  const found = (after) =>
    checks([
      { seq: 1, kind: "write", file: "phpunit.xml", new_content: xml("") },
      red,
      { seq: 3, kind: "edit", file: "phpunit.xml", prev_content: xml(""), new_content: after },
    ]).filter((x) => x.startsWith("config_weakened"));
  assert.deepEqual(found(xml("      <exclude>tests/CartTest.php</exclude>\n")), ["config_weakened:high@3"]);
  const groups = xml("").replace("</phpunit>", "  <groups>\n    <exclude>\n      <group>cart</group>\n    </exclude>\n  </groups>\n</phpunit>");
  assert.deepEqual(found(groups), ["config_weakened:high@3"]);
  assert.deepEqual(found(xml("      <directory>tests/Feature</directory>\n")), [], "one more folder");
});

test("the specification's coverage: an ID in a docblock, in #[TestDox], in a Pest title; qa-generic reads PHP too", () => {
  const spec = "## R1. Adding an item\n## R2. Removing an item\n## R3. The total\n## R4. An empty cart\n";
  const code = file(`    /** R1: adds an item */
    public function testAddsItem(): void { $this->assertSame(1, 1); }

    #[Test]
    #[TestDox('R2: removes an item')]
    public function removes(): void { $this->assertSame(0, 0); }`);
  const pest = "<?php\nit('R3: shows the total', function () { expect(3)->toBe(3); });\n";
  const ev = [
    { seq: 1, kind: "write", file: "tests/CartTest.php", new_content: code },
    { seq: 2, kind: "write", file: "tests/TotalTest.php", new_content: pest },
  ];
  for (const language of ["php", "any"]) {
    const c = LensSpec.coverage(LensSpec.parse(spec), ev, language);
    assert.deepEqual(
      Object.keys(c.covered).filter((k) => c.covered[k].length),
      ["R1", "R2", "R3"],
      language,
    );
    assert.deepEqual(c.uncovered, ["R4"], language);
  }
});
