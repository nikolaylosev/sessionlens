---
name: sessionlens-qa-robot
description: "How to write and fix tests in this project (qa-robot: Robot Framework): the specification, waits, assertions, structure. Use whenever you write, change or fix a test of this kind."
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

## Waits

- No sleep with a constant and no skip / retry. Wait for a condition, not for a time: the framework's own waiting, or a helper that polls the condition.
  Good: await expect(locator).toBeVisible() — wait for a condition, not for a number

## Assertions

- Every test must check what happened. A test that clicks, taps, types or sends a request with no assertion anywhere in it verifies nothing — it only proves nothing crashed.
  Good: await page.getByRole('button', { name: 'Pay' }).click(); await expect(page.getByText('Paid')).toBeVisible();
- Every scenario needs at least one Then step. Given/When with no Then sets up and acts, but checks nothing.
  Good: Then the user sees the order confirmation page
- Give every test case at least one step. A test case with no steps at all is a stub — either fill it in or remove it; a stub in the suite reports nothing and looks passing by omission.
  Good:

  ```
  Login With Valid Creds
      Open Browser    ${URL}    chrome
      Should Contain    ${title}    Welcome
  ```

## Structure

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
