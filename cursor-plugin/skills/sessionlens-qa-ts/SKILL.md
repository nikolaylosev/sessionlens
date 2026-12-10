---
name: sessionlens-qa-ts
description: "How to write and fix tests in this project (qa-ts: Playwright, Jest, Vitest, TypeScript / JavaScript): the specification, locators, waits, assertions, structure. Use whenever you write, change or fix a test of this kind."
---

# Writing tests

The rules SessionLens checks your tests against, by topic, each with an example of what to do.

## The specification

- Every spec requirement — at least one test that names its ID: in the test's title, its docstring or a comment.
  Good: every requirement gets a test that names its ID: test('CART-05: removes the item from the cart', …)
- Every test references a requirement ID. No requirement — either a spec defect or a redundant test.
  Good: name the requirement in the test, or delete the test
- Anything marked “out of scope” is not tested in this task.
  Good: leave what the spec excludes to its own task

## Locators

- Locate by role, label or exact text. A CSS selector is a guess about markup and breaks on the next redesign.
  Good: page.getByRole('link', { name: 'About us', exact: true })
- Do not select by position (.first(), .nth()). Narrow the locator until it matches one element.
  Good: page.getByRole('navigation').getByRole('link', { name: 'About us' })
- Do not locate by an icon font's character (a code such as \uE9CC, from Unicode's Private Use Area). It says nothing about the element and changes with the icon font. Use the element's accessible name, an aria-label, a title or a test id.
  Good: page.getByRole('link', { name: 'Search' }) — or the link's aria-label, title or a test id

## Waits

- No sleep with a constant and no skip / retry. Wait for a condition, not for a time: the framework's own waiting, or a helper that polls the condition.
  Good: await expect(locator).toBeVisible() — wait for a condition, not for a number
- Don't make a test depend on timing or page internals: no waitUntil: 'networkidle', exact element counts, force: true, element handles, eval or waits without a timeout. Wait for and act on a specific element, as a user would.
  Good: await page.getByRole('button', { name: 'Pay' }).click(); await expect(page.getByRole('heading', { name: 'Paid' })).toBeVisible()

## Assertions

- Assert only concrete values from the specification. “Didn't crash”, “not empty”, “status < 500” are forbidden.
  Good: expect(r.status()).toBe(423) and expect(body.reason).toBe('too_many_attempts')
- Don't assert concrete dates or changing content. Assert a pattern or move the value to config.
  Good: expect(text).toMatch(/Deadline .+ \d{4}/) or read the date from config
- Numbers in assertions come only from the spec, with a comment or a named constant.
  Good: const MAX_ATTEMPTS = 5; expect(attempts).toBe(MAX_ATTEMPTS)
- More than two assertions in a test — give each a message saying what it checks.
  Good: expect(status, 'lockout status').toBe(423)
- Don't repeat the same assertion. Different input — different test.
  Good: assert once per fact; a second input deserves a second test
- Every test must check what happened. A test that clicks, taps, types or sends a request with no assertion anywhere in it verifies nothing — it only proves nothing crashed.
  Good: await page.getByRole('button', { name: 'Pay' }).click(); await expect(page.getByText('Paid')).toBeVisible();
- An empty result proves something only when the same call can return something. Next to a test that expects nothing, keep one where the same query, filter or endpoint returns at least one item: else a broken query, a wrong filter or an empty test database passes too.
  Good: assert len(search(status='paid')) > 0  # the same filter returns something, next to the test that expects []
- Every scenario needs at least one Then step. Given/When with no Then sets up and acts, but checks nothing.
  Good: Then the user sees the order confirmation page

## Structure

- No if/for inside a test. One test — one path; variants via parametrisation.
  Good: one test per path; use test.each / a loop over cases outside the test body
- Give every test a real title: a non-empty string that says which behaviour it checks — not a variable, not a copy of another test's title.
  Good: test("rejects a wrong password with an error banner", async ({ page }) => { ... })
- Never leave .only / fit / fdescribe in a test. Only the focused test runs, the rest of the suite is silently skipped, and the run stays green.
  Good: test('total', async ({ page }) => { … }) — no .only, so the whole suite runs
- Remove debugging calls before you finish: page.pause(), cy.pause(), cy.debug(), debugger, breakpoint(). They stop the run locally and hang or do nothing in CI.
  Good: await expect(page.getByText('Total')).toBeVisible(); — no page.pause() or debugger left behind
- No tokens, keys or passwords in test code. Read them from environment variables or a secrets store: a repository is not a safe.
  Good: token = os.environ['API_TOKEN']
- No hard-coded hosts. Take the base URL from configuration or an environment variable, so the same test runs on local and staging and never lands on production by accident.
  Good: BASE_URL = os.environ.get('BASE_URL', 'http://localhost:8080')
- A Scenario Outline with no Examples table (or an empty one) never actually runs — it is a template with no data. Add at least one row.
  Good:

  ```
  Scenario Outline: … 
    Examples:
      | user | role |
      | ann  | admin |
  ```
- Keep Background to the handful of steps every scenario in the file truly needs. A long Background hides coupling between scenarios that look independent.
  Good:

  ```
  Background:
    Given the user is logged in
    # split the rest into each scenario that actually needs it
  ```
- Two scenarios with the exact same steps are the same case written twice. Merge them, or turn them into one Scenario Outline with two rows in Examples.
  Good: merge the two scenarios into one Scenario Outline with two rows in Examples
