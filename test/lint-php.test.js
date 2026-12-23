"use strict";
/* The qa-php engine (0.8.12, media/lint-php.js on tree-sitter-php): the same four checks as Java and C#, as PHPUnit
   and Pest write tests. A method PHPUnit never runs; a test that asserts nothing (also through the class's own
   asserting methods, a mock's expectation, Laravel's response assertions, Pest's expect() and ->throws()); an empty
   catch; assertEquals/assertSame with the literal second. The grammar is the pinned one, and the CLI loads the
   engine. Real engines, made-up code. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { load, M, root } = require("./helpers");
const { loadEngines } = require("../perf/snapshot-lint");

const { Lens } = load();
const LensLint = require(M("lint.js"));
const cfg = Lens.profile("qa-php");

// the engine's own messages for one check (run() keeps three a check and file, one for assert_args_reversed)
async function found(code, check) {
  await loadEngines();
  const rules = Object.keys(LensLint.RULE_MAPS.php).filter((r) => LensLint.RULE_MAPS.php[r][0] === check);
  const r = globalThis.LensLintPhp.lint(code, { rules: Object.fromEntries(rules.map((x) => [x, "error"])) });
  assert.equal(r.error, undefined);
  return r.messages.map((m) => m.message);
}
const cls = (body, name = "CartTest") => `<?php\nfinal class ${name} extends TestCase\n{\n${body}\n}\n`;
const names = (msgs) => msgs.map((m) => m.split("(")[0]);

test("unannotated_test_method: what reads like a test and never runs, not what runs or is no test", async () => {
  const code = cls(`    private function testPrivate(): void { $this->assertTrue(true); }
    protected function testProtected(): void { $this->assertTrue(true); }
    public function TestCapital(): void { $this->assertTrue(true); }
    public function it_adds_an_item(): void { $this->assertTrue(true); }
    public function should_total(): void { $this->assertTrue(true); }
    #[Test]
    private function markedButPrivate(): void { $this->assertTrue(true); }

    public function testRuns(): void { $this->assertTrue(true); }
    #[Test]
    public function it_runs_marked(): void { $this->assertTrue(true); }
    /** @test */
    public function it_runs_docblock(): void { $this->assertTrue(true); }
    #[\\PHPUnit\\Framework\\Attributes\\Test]
    public function it_runs_full_name(): void { $this->assertTrue(true); }
    #[DataProvider('should_cases')]
    public function testTotals(int $n): void { $this->assertSame($n, $n); }
    public static function should_cases(): array { return [[1]]; }
    private function makeCart(): Cart { return new Cart(); }
    protected function setUp(): void {}`);
  const msgs = await found(code, "unannotated_test_method");
  assert.deepEqual(names(msgs), ["testPrivate", "testProtected", "TestCapital", "it_adds_an_item", "should_total", "markedButPrivate"]);
  assert.match(msgs[0], /is private: PHPUnit runs only public test methods/);
  assert.match(msgs[2], /has no #\[Test\] or @test and its name does not start with "test"/);
  // not a test class, or an abstract base
  assert.deepEqual(await found(cls("    public function it_adds(): void {}", "CartHelper"), "unannotated_test_method"), []);
  assert.deepEqual(
    await found("<?php\nabstract class BaseTest extends TestCase\n{\n    public function it_adds(): void {}\n}\n", "unannotated_test_method"),
    [],
  );
});

test("no_assertion_after_action: a test that calls code and asserts nothing; what counts as asserting", async () => {
  const code = cls(`    public function testNothing(): void { $this->cart->add(1); }
    public function testAsserts(): void { $this->cart->add(1); $this->assertSame(1, $this->cart->count()); }
    public function testStatic(): void { $c = Cart::make(); self::assertCount(0, $c->items()); }
    public function testHelper(): void { $this->cart->add(1); $this->seeTotal(1); }
    public function testMock(): void { $m = $this->createMock(Pay::class); $m->expects($this->once())->method('pay'); }
    public function testMockery(): void { $m = Mockery::mock(Pay::class); $m->shouldReceive('pay')->once(); }
    public function testThrows(): void { $this->expectException(InvalidArgumentException::class); $this->cart->add(-1); }
    public function testLaravel(): void { $this->get('/cart')->assertOk(); }
    public function testSkipped(): void { $this->markTestSkipped('later'); }
    public function testEmpty(): void {}
    public function testCollection(): void { $items = collect([1])->toArray(); }
    private function seeTotal(int $n): void { $this->checkTotal($n); }
    private function checkTotal(int $n): void { $this->assertSame($n, $this->cart->total()); }`);
  const msgs = await found(code, "no_assertion_after_action");
  assert.deepEqual(names(msgs), ["testNothing", "testCollection"]);
  assert.match(msgs[0], /calls other code but asserts nothing/);
});

test("no_assertion_after_action in Pest: a closure that only acts; expect(), ->throws() and assert…() assert", async () => {
  const code = `<?php
it('only acts', function () { $cart = new Cart(); $cart->add(1); });
it('expects', function () { expect((new Cart())->count())->toBe(0); });
test('arrow', fn () => expect(1)->toBe(1));
it('throws', function () { (new Cart())->add(-1); })->throws(InvalidArgumentException::class);
it('asserts', function () { $this->get('/')->assertOk(); });
it('is empty', function () {});
`;
  const msgs = await found(code, "no_assertion_after_action");
  assert.deepEqual(msgs, ["it('only acts') calls other code but asserts nothing (expect(), assert…(), ->throws()) — nothing is verified"]);
});

test("swallowed_exception: an empty catch, or one with a comment only", async () => {
  const code = cls(`    public function testPay(): void {
        try { $this->pay(); } catch (PayException $e) {}
        try { $this->pay(); } catch (PayException $e) { /* fine */ }
        try { $this->pay(); } catch (PayException $e) { $this->fail($e->getMessage()); }
        $this->assertTrue(true);
    }`);
  assert.equal((await found(code, "swallowed_exception")).length, 2);
});

test("assert_args_reversed: the literal second, with a message too; not the literal first or two values", async () => {
  const code = cls(`    public function testOrder(): void {
        $this->assertEquals($cart->count(), 1);
        self::assertSame($cart->name(), 'cart');
        $this->assertNotEquals($total, -1, 'not the error value');
        $this->assertSame(1, $cart->count());
        $this->assertEquals($a, $b);
        $this->assertSame($label, "Total: $sum");
        $this->assertTrue($cart->isEmpty());
    }`);
  const msgs = await found(code, "assert_args_reversed");
  assert.deepEqual(names(msgs), ["assertEquals", "assertSame", "assertNotEquals"]);
  assert.match(msgs[0], /^assertEquals\(\$cart->count\(\), 1\) — the expected value goes first/);
});

test("run(): the engine's findings under their checks, in a .php file only", async () => {
  await loadEngines();
  const code = cls("    public function testPay(): void {\n        try { $this->pay(); } catch (E $e) {}\n        $this->assertEquals($total, 3);\n    }");
  const run = (file) => LensLint.run({ events: [{ seq: 1, kind: "write", file, new_content: code }] }, cfg, {});
  const r = run("tests/PayTest.php");
  assert.equal(r.ran, true);
  assert.deepEqual(
    r.findings.map((f) => [f.check, f.severity, f.source, f.rule, f.line]),
    [
      ["swallowed_exception", "high", "lint", "php/swallowed-exception", 5],
      ["assert_args_reversed", "medium", "lint", "php/assert-args-reversed", 6],
    ],
  );
  assert.equal(r.note, "tree-sitter: 2 findings in 1 block");
  assert.deepEqual(run("tests/pay.json").findings, [], "no source file");
});

test("the grammar is the pinned one, and the CLI loads the engine from its own media", async () => {
  // before boot() it says so, and finds nothing
  const fresh = path.join(root, "media", "lint-php.js");
  delete require.cache[require.resolve(fresh)];
  const unbooted = require(fresh);
  delete require.cache[require.resolve(fresh)];
  assert.deepEqual(unbooted.lint("<?php\n", { rules: { "php/swallowed-exception": "error" } }), { messages: [], error: "tree-sitter-php: still loading" });
  assert.deepEqual(unbooted.RULES.php, Object.keys(LensLint.RULE_MAPS.php));
  const V = require(path.join(root, "scripts", "vendor-tree-sitter-php.js"));
  assert.equal(V.sha256(fs.readFileSync(V.OUT)), V.SHA256);
  assert.equal(LensLint.engineState("php"), "static");
  assert.deepEqual(LensLint.ENGINE_FILES.php, { js: ["tree-sitter.js", "lint-php.js"], boot: "php" });
  const { loadEngine } = require(path.join(root, "cli", "lib", "engines.js"));
  assert.deepEqual(await loadEngine("php", { dir: path.join(root, "media") }), { state: "ready" });
  assert.equal(Lens.profileInfo("qa-php", { lint: LensLint }).engine.kind, "tree-sitter");
});
