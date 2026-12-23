"use strict";
/* hardcoded_base_url: an address of a server written into a test. 0.8.13 (local/0.8.11 plan, item 4): the second
   argument of new URL(location, 'https://x') is a stand-in base to parse a relative Location header, no server's
   address; in the owner's sessions both such findings were on it, marked false. A first argument, or an address
   after the call on the same line, still counts. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { load } = require("./helpers");

const { Lens } = load();
const hosts = (line) =>
  Lens.runChecks(
    [{ seq: 1, kind: "write", file: "e2e/login.spec.ts", new_content: `test('login', async ({ request }) => {\n${line}\n});\n` }],
    Lens.profile("qa-ts"),
  )
    .filter((f) => f.check === "hardcoded_base_url")
    .map((f) => f.message.match(/: (\S+) /)?.[1] || f.message);

test("new URL(…, base): the base is no server's address; the URL parsed or one after the call is", () => {
  assert.deepEqual(hosts("  const to = new URL(res.headers()['location'], 'https://x').pathname;"), []);
  assert.deepEqual(hosts('  const to = new URL(loc, "https://stand.shop.io");'), []);
  assert.equal(hosts("  const to = new URL('https://stand.shop.io/cart');").length, 1, "the URL itself");
  assert.equal(hosts("  const to = new URL(loc, 'https://x'); await page.goto('https://stand.shop.io');").length, 1, "after the call");
  assert.equal(hosts("  await page.goto('https://stand.shop.io/cart');").length, 1);
  assert.equal(hosts("  await check(new URL(loc), 'https://stand.shop.io');").length, 1, "new URL closed: another call's argument");
});
