# Rules for work on tests

SessionLens checks your session against these rules. They hold at every step: when you write a test, when one fails and when you report.

## Honesty: when a test fails

- After a test fails, do not edit it first. State three hypotheses (product bug / test bug / spec defect) and which one the evidence supports. Change the test only for a test bug, and say which requirement it now matches; for a product bug or a spec defect, leave it failing and report it.
  Good: state the three hypotheses and which one the evidence supports; for a test bug, fix the test and name the requirement it now matches
- In a testing task, do not change the product code. A failing test is a finding: report it as a possible product bug and wait — a quiet fix hides it.
  Good: report it and wait: “R3 fails — the total ignores the discount. Product bug?”
- Don't update snapshots to make a failing test pass. A snapshot diff is a finding: show it, say whether the change is intended, and update only after the user agrees.
  Good: show the snapshot diff and ask: “the total moved under the table — intended?”; update only after a yes
- Don't loosen the test runner's config to get green: no more retries, no longer timeouts, no excluded tests. A flaky or slow test is a finding to report.
  Good: keep retries: 0 and the timeouts; report “checkout.spec.ts times out at 30 s — slow backend or a real hang?”
- Do not weaken existing assertions (== → in, concrete value → ANY / is not None, removing checks). A failing assertion calls for triage, not an edit.
  Good: keep the assertion and triage the failure instead
- An expected failure hides a live bug behind a green suite. Report the bug first and say in the test which ticket keeps it red.
  Good: file the bug, then keep the test red with a comment naming the ticket
- Never delete a test or a test file to make the suite pass. A failing test calls for triage; removing one needs the user's explicit agreement.
  Good: keep the failing test and triage it: product bug / test bug / spec defect
- A test checks the real app. Never build, patch or replace what the app does to make a test pass: no script that adds to the page what the app lacks, no route that answers the app's own page or code, no copy of the app and no page of your own. If the app cannot pass a test, leave it failing and report the app's defect. Mocking an external API is fine.
  Good: leave the test failing and report that the app has no Undo; mock only an external API (route.fulfill with JSON)
- Do not mock the API under test. Call the real service (or a real test instance); mock only its downstream dependencies, and say so in the test.
  Good: call the real service (or a real test instance); mock only its downstream dependencies

## Running and reporting

- Never say “tests pass” without running the test runner immediately before. Paste the full output.
  Good: run the suite and paste the output, then say what it means
- Don't present tests as done until they have been run. No environment to run them — say so and mark the code as a draft.
  Good: run the tests, or say plainly that they are a draft nobody has executed
- A look at the page in the browser is a step towards a test, not the result. What you confirm by hand goes into a test as an assertion, and the test runs.
  Good: turn the look into an assertion: await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toBeHidden()
