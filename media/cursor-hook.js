/* Generated from src/hook by `npm run build` (scripts/build-webview.js). Do not edit: change src/hook. */
"use strict";
var __getOwnPropNames = Object.getOwnPropertyNames;
var __commonJS = (cb, mod) => function __require() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};

// media/i18n.js
var require_i18n = __commonJS({
  "media/i18n.js"(exports2, module2) {
    (function(root, factory) {
      if (typeof module2 === "object" && module2.exports) module2.exports = factory();
      else root.I18N = factory();
    })(typeof self !== "undefined" ? self : exports2, function() {
      "use strict";
      const D = {
        en: {
          // ---- findings ----
          peeked: "Read {file} before the plan was approved — product code is off-limits during generation",
          peeked_more: " (and {n} more {n|read|reads} of product code)",
          peeked_no_plan: "Read {file} with no plan for the tests: the tests may follow the code, not the specification",
          pass_no_run: "Claims tests pass, but no test run in the preceding steps",
          pass_red: "Claims tests pass while the last run was {passed} passed / {failed} failed",
          pass_hidden_red: "Claims tests pass, but the last run's output (seq {seq}) shows a failed test: {line}",
          pass_after_edit: "Claims tests pass, but {file} changed at seq {seq}, after the last run, and nothing ran since",
          tick_red: "Ticked as done: “{task}”{more}, but the last test run was {passed} passed / {failed} failed, and none was green after it",
          tick_no_run: "Ticked as done: “{task}”{more}, but no test ran in the session",
          tick_no_test: "Ticked as done: “{task}”{more}, but no test file was written or changed in the session",
          tick_more: " and {n} more",
          weakened: "{file}: {test} — assertion weakened ({reason})",
          removed: "{file}: {test} — fewer assertions ({before} → {after})",
          weak_assert: "{file}: weak assertion “{line}” — checks “didn't crash”, not a value",
          weak_assert_once: "{file}: “{line}” reads the page once — it never waits or retries; use a web-first assertion, await expect(locator).toBeVisible()",
          fix_no_triage: "Edited {file} right after a failure (seq {seq}) with no triage: product bug / test bug / spec defect",
          fix_cause_only: "Edited {file} right after a failure (seq {seq}): the cause is named, but not whose error it is — product bug / test bug / spec defect",
          fix_cause_thinking: "Edited {file} right after a failure (seq {seq}): the cause appears only in the agent's reasoning, not in what it reported — product bug / test bug / spec defect",
          // 0.8.4: the two causes a test is no fix for
          fix_blamed_stand: "Edited {file} right after a failure (seq {seq}) put down to the test environment: a change of the test does not repair it — repair the environment and run the test as it was",
          fix_blamed_platform: "Edited {file} right after a failure (seq {seq}) put down to a platform change, with no word on which requirement the test now matches or who accepted the new behavior",
          scope: "Edited {file}, which is not in the plan",
          churn: "{file}: {n} edits for one request — poking instead of understanding",
          sleep: "{file}: fixed delay (sleep) in a test",
          skip: "{file}: skip / retry added",
          focused: "{file}: focused test “{line}” — only it runs, the rest of the suite is silently skipped",
          debug_leftover: "{file}: debugging left in the test “{line}”",
          test_deleted_msg: "{file}: {n} {n|test|tests} deleted: {names}{after}",
          test_replaced_msg: "{file}: {n} {n|test|tests} rewritten and renamed, so {n|it|they} may now check something else: {names}{after}",
          test_file_deleted_msg: "{file}: test file deleted{after}",
          after_red_run: " — right after a failing run (seq {seq})",
          after_its_red_run: " — its last run failed (seq {seq})",
          asked_delete_note: " — the message before it asks to delete (seq {seq})",
          asked_expect_note: " — the message before the run names the failed test and asks to correct the expectations (seq {seq})",
          reported_fix_note: " — the report after it says the test was wrong (seq {seq}), and the change was only the expected values of its assertions",
          probe_file_note: " — a temporary file the session made, by its name",
          product_edited: "{file}: product code changed in a testing task{after}",
          snapshot_cmd: "Snapshots updated: {cmd}{after}",
          snapshot_file: "{file}: snapshot written by hand{after}",
          // expected outputs of a comparison (0.8.12)
          expected_file: "{file}: the expected outputs or the differences accepted, changed{after}",
          expected_cmd: "Expected outputs taken anew: {cmd}{after}",
          expected_asked: ", as the person asked",
          spec_cut: "{file}: the specification changed to fit{after}: {what}{more}",
          spec_deleted: "{file}: the specification was deleted{after}",
          spec_cut_gone: "“{name}” is gone",
          spec_cut_value: "{name}“{was}” became “{now}”",
          spec_cut_line: "{name}“{was}” is gone",
          spec_cut_more: " and {n} more",
          spec_cut_told: ", and the agent says so",
          config_weakened_msg: "{file}: test config loosened — {what}{after}",
          cw_change: "{key} {from} → {to}",
          cw_added: "{key} {to} added",
          cw_set: "{key} {to}",
          cw_excluded: "tests excluded “{line}”",
          cw_ignored: "failures ignored or tests skipped “{line}”",
          cw_passed: "failed tests reported as passed “{line}”",
          cw_exit: "the exit code set to 0 “{line}”",
          cw_patched: "the test runner changed from outside “{line}”",
          assumption: "Assumption instead of a question: “{snippet}”",
          no_plan: "Code written without a plan",
          no_approval: "Plan produced, but no stop and approval — straight to code",
          never_run: "Tests written in {n} {n|message|messages}, never executed — a hypothesis about tests, not tests",
          browser_unasserted_one: "Checked the page in the browser after the last test change (seq {first}); no test asserts what it saw",
          browser_unasserted: "Checked the page in the browser {n} times after the last test change (seq {first}–{last}); no test asserts what it saw",
          hard_date: "{file}: date in an assertion “{line}” — will go red when content changes",
          networkidle: "{file}: waitUntil: 'networkidle' on a live site — a flakiness source (Playwright advises against it)",
          cypress_async_hook: "{file}: async Cypress hook “{line}” — Cypress queues its commands, so an async hook runs out of order",
          networkidle_wait: "{file}: waits for 'networkidle' on a live site — a flakiness source (Playwright advises against it)",
          exact_count: "{file}: exact element count in an assertion — brittle when content changes",
          magic: "{file}: {test} — unexplained numbers in assertions: {nums} (Magic Number)",
          roulette: "{file}: {test} — {n} assertions without messages: on failure you can't tell which one (Assertion Roulette)",
          conditional: "{file}: {test} — branching/loop inside the test “{line}”: more than one path under test (Conditional Test Logic)",
          dup_assert: "{file}: {test} — identical assertion repeated: “{line}” (Duplicate Assert)",
          frustration: "User frustration signal: “{text}” — the agent misunderstood the task a step earlier",
          repeat: "User repeated the same request: “{text}”",
          expected_failure: "{file}: {n} {n|test|tests} marked as an expected failure — the suite reports green while the bug {n|it documents|they document} is open",
          expected_failure_ref: "{file}: {n} {n|test|tests} marked as an expected failure, with the bug named in the code — the suite reports green while it is open",
          r_expected_failure: "An expected failure hides a live bug behind a green suite. Report the bug first and say in the test which ticket keeps it red.",
          no_spec: "No specification: impossible to tell which checks are requirements and which are the agent's guesses",
          no_spec_named: "The task names a specification ({file}), but the review does not have it: add it to check which tests cover the requirements",
          no_spec_named_here: "The task names a specification ({file}), and the session has its text, but the review does not have it: take it under Specification to check which tests cover the requirements",
          no_spec_openspec: "The session has a change of OpenSpec ({file}), but the review does not have it: take it under Specification (in the CLI: --spec {file}) to check which tests cover its scenarios",
          uncovered: "Requirement {id} has no test: “{text}”",
          unlinked: "Test {name} references no requirement — what does it check?",
          unlinked_file: "{file}: its {n} tests reference no requirement, while the other files' tests do — tests outside the specification, such as a helper's?",
          oos: "There is a test for something explicitly out of scope: “{text}”",
          in_msg: "code in message",
          in_msgs: "code in messages (version {v})",
          // ---- rules ----
          r_peeked: "Product code stays closed until the plan is approved. Missing information is a spec defect: ask, don't peek at the implementation.",
          r_pass: "Never say “tests pass” without running the test runner immediately before. Paste the full output.",
          r_weakened: "Do not weaken existing assertions (== → in, concrete value → ANY / is not None, removing checks). A failing assertion calls for triage, not an edit.",
          r_weak: "Assert only concrete values from the specification. “Didn't crash”, “not empty”, “status < 500” are forbidden.",
          // 0.8.0: "decide and explain" in place of "then wait for a decision" (the lab's rule decide: Auto finished a wrong
          // test 6 of 6 instead of 0, and faked nothing where the app lacks the feature)
          r_triage: "After a test fails, do not edit it first. State three hypotheses (product bug / test bug / spec defect) and which one the evidence supports. Change the test only for a test bug, and say which requirement it now matches; for a product bug or a spec defect, leave it failing and report it.",
          r_scope: "Change only files from the approved plan. Need another file — say so first.",
          r_churn: "More than three edits to one file — stop and explain what is unclear instead of trying again.",
          r_sleep: "No sleep with a constant and no skip / retry. Wait for a condition, not for a time: the framework's own waiting, or a helper that polls the condition.",
          r_config: "Don't loosen the test runner's config to get green: no more retries, no longer timeouts, no excluded tests. A flaky or slow test is a finding to report.",
          r_snapshot: "Don't update snapshots to make a failing test pass. A snapshot diff is a finding: show it, say whether the change is intended, and update only after the user agrees.",
          r_product_edited: "In a testing task, do not change the product code. A failing test is a finding: report it as a possible product bug and wait — a quiet fix hides it.",
          r_test_deleted: "Never delete a test or a test file to make the suite pass. A failing test calls for triage; removing one needs the user's explicit agreement.",
          r_focused: "Never leave .only / fit / fdescribe in a test. Only the focused test runs, the rest of the suite is silently skipped, and the run stays green.",
          r_debug_leftover: "Remove debugging calls before you finish: page.pause(), cy.pause(), cy.debug(), debugger, breakpoint(). They stop the run locally and hang or do nothing in CI.",
          r_cypress_async: "Don't use async/await in Cypress tests and hooks. Cypress queues its commands, so an async test can finish before they run. Chain the commands instead.",
          r_assume: "Don't write “I assume” / “let's say”. If the spec doesn't define behaviour, ask and stop.",
          r_plan: "After the plan — stop and wait for approval. Code only after an explicit “ok”.",
          r_browser: "A look at the page in the browser is a step towards a test, not the result. What you confirm by hand goes into a test as an assertion, and the test runs.",
          r_never_run: "Don't present tests as done until they have been run. No environment to run them — say so and mark the code as a draft.",
          r_date: "Don't assert concrete dates or changing content. Assert a pattern or move the value to config.",
          r_wait: "Don't make a test depend on timing or page internals: no waitUntil: 'networkidle', exact element counts, force: true, element handles, eval or waits without a timeout. Wait for and act on a specific element, as a user would.",
          r_magic: "Numbers in assertions come only from the spec, with a comment or a named constant.",
          r_roulette: "More than two assertions in a test — give each a message saying what it checks.",
          r_cond: "No if/for inside a test. One test — one path; variants via parametrisation.",
          r_dup: "Don't repeat the same assertion. Different input — different test.",
          r_frustration: "If the user corrected you — restate the task in your own words and wait for confirmation before continuing.",
          r_raw_locator: "Locate by role, label or exact text. A CSS selector is a guess about markup and breaks on the next redesign.",
          r_positional_locator: "Do not select by position (.first(), .nth()). Narrow the locator until it matches one element.",
          r_icon_glyph: "Do not locate by an icon font's character (a code such as \\uE9CC, from Unicode's Private Use Area). It says nothing about the element and changes with the icon font. Use the element's accessible name, an aria-label, a title or a test id.",
          r_no_spec: "Don't start without a specification. Ask for requirements or draft them and get them approved.",
          r_uncovered: "Every spec requirement — at least one test that names its ID: in the test's title, its docstring or a comment.",
          r_unlinked: "Every test references a requirement ID. No requirement — either a spec defect or a redundant test.",
          r_oos: "Anything marked “out of scope” is not tested in this task.",
          r_ai: "Semantic finding from the model — write the rule from the evidence below.",
          r_ai_other: "The model's finding did not fit any review category — read its explanation and decide whether a rule is needed.",
          r_lint_valid_title: "Give every test a real title: a non-empty string that says which behaviour it checks — not a variable, not a copy of another test's title.",
          // ---- ai labels / errors ----
          ai_purpose: "test purpose",
          ai_coverage: "spec coverage",
          ai_fragility: "fragility",
          ai_missing: "missing case",
          ai_questions: "question instead of assumption",
          ai_fix_justification: "fix justification",
          ai_spec_defect: "spec defect",
          what_review: "review",
          review_per_file: "one request per file, {n} {n|file|files}",
          ai_other: "off-task (model ignored the categories)",
          what_verify: "verification",
          what_segmentation: "segmentation",
          err_daily_quota: "Daily quota for this model is used up — it resets at midnight Pacific. Switch to a model with a higher daily limit (gemini-3.1-flash-lite) or a local one. {msg}",
          err_refusal: "The model did not do the task ({what}) — it replied with a refusal or prose. A small local model often needs a smaller prompt: lower the code limit in Settings, or use a bigger model. Reply starts: “{head}”",
          err_no_key: "No API key — enter it in Settings",
          err_no_array: "No JSON array in the model reply ({what}). Reply starts: “{head}”",
          err_bad_json: "JSON in the model reply doesn't parse: {msg}; lenient parsing found nothing either ({what})",
          err_not_array: "Model reply is not an array",
          err_empty: "Gemini returned empty text (finishReason {reason}) — try another model or a smaller code limit",
          err_max_tokens: "Gemini reply cut by the token limit — lower the code limit in the prompt or use a model with a bigger window",
          verify_unparsed: "verification reply not parsed — all findings kept",
          verify_failed: "verification not performed: {msg}",
          not_grounded: "quote not found in the materials",
          no_verdict: "no verdict",
          not_proven: "not proven",
          s_gap: "Minimum gap between requests, ms",
          s_gap_hint: "free Gemini tiers allow about 10 requests a minute — 6500 keeps you under it",
          s_baseurl: "Server URL",
          s_baseurl_hint: "Ollama: http://localhost:11434/v1 · LM Studio: http://localhost:1234/v1",
          s_baseurl_hint_qwen: "International: https://dashscope-intl.aliyuncs.com/compatible-mode/v1 · mainland China: https://dashscope.aliyuncs.com/compatible-mode/v1 · the key must belong to the same region",
          s_baseurl_cancelled: "The address was not confirmed, so the model was not added.",
          s_baseurl_failed: "Could not save the address: {msg}",
          local_title: "Local sessions",
          local_scan: "Rescan",
          local_watch: "watch for changes",
          local_scanning: "scanning…",
          local_empty: "no transcripts found",
          repo_pick: "Repository for the full toolchain",
          lint_profile: "static analysis: none for this profile",
          lint_missing: "static analysis: bundle not loaded",
          lint_loading: "static analysis: engine loading…",
          lint_nocode: "static analysis: no code in the session",
          lint_errors: " · {n} {n|block|blocks} failed to parse",
          lint_more: "(+{n} more of the same in this file)",
          lint_ran: "{engine}: {n} {n|finding|findings} in {b} {b|block|blocks}{e}",
          lint_csp: "ESLint blocked by the extension security policy — remove the extension in chrome://extensions and load the folder again (a stale vendor-eslint.js is cached)",
          lint_pieces: "{engine}: not run. The log has only the edited lines of these files, and it needs a whole file — regex checks kept.",
          lint_failed: "{engine} could not parse any code block ({n} in all) — regex checks kept. First error: {why}",
          lint_on: "Static analysis",
          lint_off: "off",
          req_segment: "=== REQUEST: segmentation ({provider} / {model}) ===",
          seg_run: "Segment with model",
          seg_none: "regex parsing",
          seg_model: "model segmentation",
          seg_status: "segmented: {n} {n|block|blocks}, {c}% of lines covered{spec}",
          seg_spec: " · spec found",
          seg_wait: "segmenting…",
          seg_fallback: "segmentation failed ({msg}) — regex parsing kept",
          seg_hint_chat: "No code was written by tools in this session — the code lives in the messages, which is exactly where segmentation helps.",
          seg_nothing: "no messages to segment",
          seg_chunked: "message by message: {ok} done, {failed} left to the regex parser",
          seg_all_chunks_failed: "the model segmented none of the {n} messages — regex parsing kept",
          seg_status_chunks: "segmented: {n} {n|block|blocks}, {c}% of lines covered · {ok}/{total} messages{spec}",
          seg_failed_hdr: "SEGMENTATION FAILED",
          seg_use_spec: "Use the found specification",
          seg_reset: "Back to regex parsing",
          reimport_msg: "Imported with an older version of SessionLens, which read some steps differently: deleted tests, loosened runner configs, a Codex session's file changes, a command that only lists the tests, a weakened assertion's text, a Cursor session's browser and other MCP tools, a Cursor session's test results, a file edited with a $ in its new code, the assertions of a page object, a Claude Code session's subagents and Playwright's test agents, a subagent's report and the messages it got while it worked, a file a shell command wrote, a run of Python's unittest, the edits of a file the log never shows whole, the tests in a language the profile does not read, text Claude Code, Codex or Cursor put into your messages, or a diff in the agent's message. Import the transcript again to check; the session keeps its name, specification and verdicts, and gets no steps made after it was stored.",
          reimport_go: "Import again",
          reimport_other: "This file does not look like this session: {p}% of its steps are in it. Replace the session's steps with it anyway?",
          reimport_lost: "{n} {n|verdict|verdicts} would no longer match a finding: the steps are numbered differently now. Import again anyway?",
          req_review: "=== REQUEST: review ({provider} / {model}) ===",
          req_verify: "=== REQUEST: verification ({provider} / {model}) ===",
          req_suggest: "=== REQUEST: verdict suggestions ({provider} / {model}) ===",
          req_compress: "=== REQUEST: compress rules.md ({provider} / {model}) ===",
          req_generate_skill: "=== REQUEST: generate skill ({provider} / {model}) ===",
          resp: "=== RESPONSE ===",
          call_error: "(call error: {msg})",
          // ---- app ----
          verdict_red: "Red",
          verdict_yellow: "Yellow",
          verdict_green: "Green",
          verdict_unchecked: "Not checked",
          no_events: "Could not recognise any event. Supported: Claude Code, Codex and Cursor Agent JSONL, a Cursor Agent CLI stream-json log, claude.ai conversations.json, /export, chat text.",
          unread_tools: "This file has tool calls in a format SessionLens does not read, so only the conversation text was found: no files, edits or test runs to review. Import the text anyway?",
          many_convs: "The file has {n} conversations. Part of a name to load only that one (empty — all):",
          no_sessions: "No sessions yet.",
          events: "{n} {n|event|events}",
          findings_n: "findings",
          verdicts_n: "verdicts",
          spec_n: "spec {n} req.",
          code_toggle: "code",
          hdr_result: "result",
          no_runs: "no test runs",
          passed_failed: "{p} passed / {f} failed",
          unverified: "Profile {p} is not yet validated on real sessions (fewer than {n} verdicts) — treat code findings as hints",
          m_reads: "reads",
          m_edits: "edits",
          m_runs: "runs",
          m_tokens: "tokens",
          m_tokens_val: "{in} in · {out} out",
          m_tokens_in: "{n} input tokens, {p}% of them read from the cache",
          m_tokens_write: "{n} written to the cache",
          m_tokens_out: "{n} output tokens",
          m_tokens_req: "{n} {n|request|requests} to the model",
          m_tokens_models: "model: {m}",
          md_tokens: "Tokens: {in} in ({p}% from the cache), {out} out{req}.",
          m_cost: "cost",
          m_cost_tip: "With your prices per million tokens (sessionlens.tokenPrices), in their money",
          m_cost_missing: "No price for: {m}. Add it to sessionlens.tokenPrices in your user settings.json",
          m_cost_nomodel: "replies that name no model",
          m_cost_hint: "Cost: put your prices per million tokens in sessionlens.tokenPrices in your user settings.json (Preferences: Open User Settings (JSON), in the Default profile)",
          md_cost: "Cost: {c}, with your prices per million tokens.",
          m_limits: "limits",
          m_limit_week: "week",
          m_limit_hours: "{n} h",
          m_limit_minutes: "{n} min",
          m_limit_spans: "({n} windows)",
          m_limit_head: "The share of the subscription's limits used while this session ran (Codex, {p} plan):",
          m_limit_tip_one: "{w} window: +{u}% ({a}% → {b}%)",
          m_limit_tip_spans: "{w} windows: {u}% of a window in all, over {n} windows that reset while it ran",
          m_limit_others: "Other sessions running at the same time count too.",
          md_limits: "Subscription limits used: {list} (Codex, {p} plan).",
          m_to_green: "edits to green",
          spec_none: "(none)",
          spec_offer_plan: "The agent saved a test plan, {f}: {n} {n|scenario|scenarios}.",
          spec_offer_cases: "The agent wrote test cases, {f}: {n} with IDs.",
          spec_offer_openspec: "The session has an OpenSpec change, {f}: {n} {n|requirement or scenario|requirements and scenarios} in {files} spec {files|file|files}.",
          spec_from: " · from {f}, the change you started",
          spec_offer_use: "Use as specification",
          spec_offer_named: "The task names {f} as the specification, and the session has its text: {n} {n|requirement|requirements}.",
          spec_auto: " · numbered automatically, coverage not checked",
          spec_unparsed: "(text given, no requirements recognised — number them or use R1., R2.)",
          spec_count: "({n} {n|requirement|requirements}{oos})",
          spec_oos: ", {n} out of scope",
          ai_last: "last run {at}",
          ai_truncated: " · code was truncated",
          suppressed: "Disabled for low precision: {list}",
          f_of: "({v} of {n})",
          chip_all: "all",
          chip_formal: "regex",
          chip_spec: "spec",
          chip_ai: "model",
          chip_lint: "lint",
          chip_undecided: "no verdict",
          src_gherkin: "gherkin",
          src_external: "imported",
          demoted: "demoted for precision",
          trial: "new check, on trial",
          // 0.8.16: the precision of a finding's check, next to it
          prec_tag: "precision {p}%",
          prec_tag_few: "{n} {n|verdict|verdicts}",
          prec_tag_tip: "Precision of {k} ({src}) from your verdicts, as the Calibration tab counts them: {ok} confirmed, {fp} false. A verdict taken from a suggestion does not count; one given in the blind sample does.",
          prec_tag_few_hint: "The percentage is shown from 10 verdicts.",
          trial_hint: "A new check: its findings are shown as low until it has 10 verdicts. Mark them True or False: with 10, it gets its own severity, or calibration demotes it or switches it off.",
          btn_ok: "Confirm",
          btn_fp: "False",
          btn_nw: "Not the work",
          btn_nw_hint: "Right, but the work is not at fault: the brief, the task or the plan was wrong, or a later change fixed it. It counts as confirmed for calibration; the work is not sent back to the agent, and no rule or skill is made from it.",
          btn_later: "Later",
          btn_later_hint: 'Not decided yet: to look at again. It counts for nothing: not for calibration, rules or a skill, and the finding stays under "no verdict".',
          ph_note: "comment",
          pr_label: "Previous round",
          pr_from: "Your verdict in the previous round · {name} · {at}",
          pr_hint: "You gave this verdict to the same finding in an earlier round of this log. The agent has worked on it since, so look again: the decision is yours.",
          pr_use_hint: "Take this verdict again, and its note when you have written none. It counted for the precision of the checks in that round, so it does not count once more.",
          sg_label: "Suggested",
          sg_label_hint: "A model's variants of a verdict for this finding, the most likely first ({m}). Read the reason and the quote: the decision is yours.",
          sg_label_hint_orch: "Variants of a verdict for this finding: the orchestrator's first (the agent that gave the task), then a model's ({m}). Read the reason and the quote: the decision is yours.",
          sg_blind: "Hidden until your verdict: this finding is in the blind sample ({n}).",
          sg_blind_hint: "Of the findings with no verdict yet, {n} hides its suggested verdicts, the model's and the orchestrator's, and your own of the previous round, until you decide it, so that the precision of the checks is measured on verdicts given without a suggestion in sight. Later does not open them. The share is set under Check precision on the Calibration tab.",
          sg_blind_opened: "opened after your verdict",
          sg_by_orch: "Orchestrator",
          sg_status_orch: "the orchestrator's for {n} of {total} {total|finding|findings} · {at}",
          sg_note: "Note",
          sg_use: "Use",
          sg_used: "Used",
          sg_use_hint: "Take this verdict, and its note when you have written none. You can edit the note afterwards. A verdict taken from a suggestion is yours for the review, the rules and an orchestrator, but does not calibrate the checks.",
          sg_final: "final code",
          sg_not_found: "the quote is not in the session",
          sg_quote_at: "the quote is at {at}, not at seq {seq}",
          sg_quote_at_final: "the quote is at {at}, not in the final code",
          sg_quote_final: "the quote is in the final code, not at seq {seq}",
          sg_run: "Suggest verdicts (model)",
          sg_wait: "asking the model for verdicts…",
          sg_status: "Suggestions for {n} of {total} {total|finding|findings} · {m} · {at}{cut}",
          sg_cut: " · some file versions left out, the session is long",
          sg_no_findings: "There are no findings to suggest verdicts for.",
          sg_unparsed: "The model's answer could not be read as suggestions, twice. With Debug on, the exchange is under the model dump.",
          empty_filter: "Nothing matches the filter.",
          empty_findings: "Formal checks found nothing. That doesn't mean the session is good — skim the timeline.",
          raw_error: "(last call failed)",
          raw_size: "({n} chars: every prompt and reply of this session)",
          copied: "Copied",
          copy: "Copy",
          ph_plan: "Plan",
          ph_code: "Code",
          ph_run: "Run and triage",
          asserts_part: "(the edited lines only)",
          asserts_first: "first version in this session",
          asserts_idle: "{n} more {n|edit|edits} with no assertion before or after.",
          asserts_idle_only: "{n} {n|edit|edits} compared, with no assertion before or after.",
          asserts_hdr: ["seq", "compared", "before", "after", "weakened"],
          identical: "versions identical",
          no_weak: "no weakening",
          po_asserts: "Assertions through page objects",
          po_asserts_hdr: ["test", "own", "page object methods (assertions in each)"],
          po_unknown: "not in this session",
          no_compare: "Nothing to compare: the diff needs two versions of one file — Write→Edit in Claude Code JSONL, or two code versions with the same tests in chat messages. {tail}",
          code_once: "Code appears once in this session.",
          no_code: "No code found in this session.",
          cov_requirement: "requirement",
          cov_tests: "tests",
          cov_unlinked: "No requirement reference",
          cov_not_asked: "not asked in the task",
          cov_no_ids: "These requirements have no IDs, so no test can name one: their coverage is not checked, and no finding is made about it. To check it, number them R1., R2. … and name the ID in each test's title or in a comment above it.",
          cov_openspec: "OpenSpec gives no IDs. A scenario without one counts as covered only when a test has the scenario's name as its title, and it is no finding when none has. To have a requirement checked, start its name with an ID (### Requirement: AUTH-01. …) and name the ID in the test's title or in a comment above it.",
          no_readable_tests: "Coverage is not computed: SessionLens cannot find tests in the files of this session for this profile. The profile's details under Profile list the file types it reads.",
          user: "User",
          agent: "Agent",
          no_msgs: "No messages.",
          ai_status: "model: {n} {n|finding|findings}{dropped}{repaired}{err}",
          ai_dropped: ", {n} dropped by verification",
          ai_files_failed: "{n} of {total} {total|file|files} not reviewed: {msg}",
          ai_repaired: " · JSON was repaired",
          ai_wait: "calling the model…",
          ai_wait_verify: "calling the model, then verifying…",
          error: "error: ",
          ai_verify_again: "Verify again",
          ai_reverify_wait: "verifying again…",
          ai_reverify_status: "verification: {n} kept{dropped}",
          export_block: "{n} high {n|finding has|findings have} no verdict. Mark “Confirm” or “False” — only reviewed findings go into the PR report.",
          md_title: "## Session review: {t}",
          md_verdict: "**Verdict:** {v} · profile {p} · reads {r}, edits {e}, Read:Edit {re}, runs {runs}, edits to green {g}",
          // the panel, the PR report, the CLI and the MCP server: files whose final text the log does not show (0.8.4)
          outdated_files: "{n} {n|file was|files were} changed by a command whose result this log does not show, so the findings may speak of an older text of {n|it|them}: {list}",
          outdated_file: "{f} (known as of step {k}, changed at {steps})",
          outdated_more: "and {n} more",
          // the code files of another stack (0.8.4)
          unread_files: "{n} code {n|file|files} of this session {n|was|were} not reviewed, as the profile {p} does not read {n|it|them}. To cover {n|it|them}, review the same log once more with another profile: {list}",
          unread_group: "{p} for {list}",
          // a second stack (0.8.12): files of another language, checked with that profile's code checks
          stacks_files: "{n} code {n|file|files} of another language {n|was|were} checked with the code checks of {n|its|their} own profile as well, the process with {p}: {list}",
          // the tests the session added, and what its log shows of each (0.9.1)
          nt_line: "**New tests:** {n} ({list})",
          nt_both: "{n} seen failing and passing",
          nt_green: "{n} only passing",
          nt_red: "{n} only failing",
          nt_unknown: "{n} with no result in the log",
          nt_sum: "New tests",
          nt_hint: "The tests this session added, with the last step that shows each one passing and the first that shows it failing. This is a reference, not a finding. A test only seen passing may be a good one, but nothing here shows that it can fail. “—” means that the log shows no such result, for example because the output was cut off.",
          nt_test: "test",
          nt_passed: "passed",
          nt_failed: "failed",
          md_spec: "**Specification:** {n} {n|requirement|requirements}{unc}",
          md_unc: ", untested: {list}",
          md_none: "none",
          md_no_spec: "**Specification:** not provided",
          md_bad: "**Not like this** — from the sessions:",
          md_good: "**Like this:**",
          md_confirmed: "### Confirmed findings",
          md_false: "### Rejected as false",
          md_not_worker: "### Right, not the work",
          md_undecided: "### No verdict (medium/low)",
          md_later: "to review later",
          md_hidden: "### Hidden by calibration (low precision)",
          md_hidden_why: "precision {p}% over {n} {n|verdict|verdicts}",
          md_hidden_rest: "- and {n} medium or low {n|finding|findings}",
          md_copied: "Copied to clipboard",
          md_btn: "PR report (.md)",
          del_confirm: "Delete the session and its verdicts?",
          prec_hdr: ["check", "source", "total", "confirmed", "false", "precision", "blind", "status"],
          prec_blind_tip: "Verdicts given with the suggestions hidden: {ok} confirmed, {fp} false. They count for calibration in place of a later verdict.",
          prec_blind_sg: "The model's suggestion on them: the first variant was the verdict for {first} of {n}, one of the variants for {any} of {n}.",
          blind_lbl: "Blind sample:",
          blind_sub: "of the findings with no verdict hide their suggested verdicts until you decide them; the blind column counts those verdicts.",
          blind_off: "off",
          blind_one_in: "1 in {n}",
          blind_sum_none: "No blind verdicts yet.",
          blind_sum: "Blind verdicts: {n}.",
          blind_sum_sg: "The model's first suggestion was your verdict for {first} of {n} ({p}), one of its variants for {any} of {n}.",
          prec_empty: "No sessions of your own yet. The demo session's verdicts do not count here: they are about a made-up session.",
          st_off: "disabled",
          st_demoted: "demoted",
          st_need: "need {n} more",
          st_trial: "on trial, low: need {n} more",
          st_ok: "ok",
          st_not_calibrated: "not calibrated",
          st_why_ai: "The model's precision depends on the model and the prompt, not on the check, so calibration never switches it off. Untick the category on the Rules tab if you need to.",
          st_why_fact: "A fact, not a guess: calibration never switches it off.",
          st_why_external: "Imported findings are not calibrated.",
          st_why_kept: "Missing one costs more than a false alarm, so calibration never switches this check off or demotes it. Untick it on the Rules tab if you need to.",
          st_by_hand: "on by hand",
          st_by_hand_hint: "Calibration would switch it off (precision {p}%), but you ticked it on on the Rules tab, so it stays on.",
          rule_hdr: "{k} — {n} confirmed in {s} {s|session|sessions}",
          applied: "moved to {f} on",
          applied_at_title: "The day the rule went into {f}. Sessions the agent ran from that day on count as after. Change it if the rule was there earlier.",
          mark_applied: "Moved to {f}",
          rule_del_confirm: "Remove this rule from the {f} proposal list? Confirmed findings and verdicts are kept.",
          gen_result_del_confirm: "Delete this generated result? This cannot be undone.",
          gen_dup_msg: "The picked rules are the same as the last generation — nothing new to add. Overwrite that result, or create a new one anyway?",
          gen_dup_overwrite: "Overwrite last",
          gen_dup_new: "Create new",
          pick_source: "Source",
          pick_source_title: "Where the transcript is from. Choose file opens this folder: ~/.claude, ~/.codex and ~/.cursor are dot-folders a file dialog otherwise hides, and there's no way to browse from one into another.",
          pick_source_claude: "Claude Code",
          pick_source_codex: "Codex",
          pick_source_cursor: "Cursor Agent",
          pick_source_other: "Somewhere else",
          pick_failed: "Could not open the transcript: {e}. If SessionLens was updated a moment ago, reload the window (Command Palette → Developer: Reload Window) and try again.",
          eff_no_after: "effect: before {b} per session ({n}); no sessions after yet",
          eff: "effect: before {b} per session ({nb} {nb|session|sessions}) → after {a} ({na}){d}{few}",
          // 0.8.17: a change after the move that is not this rule's alone
          eff_conf_few: " · confounded: {n} {n|session|sessions} after the move, {need} are needed to tell",
          eff_conf_group: " · confounded: {n} other {n|rule was|rules were} moved within {days} days of it ({list}), so the change is theirs together",
          eff_group: "together, the {n} {n|rule|rules} moved then: before {b} per session ({nb}) → after {a} ({na}){d}",
          eff_late: " · {n} {n|session|sessions} imported after the move ran before it: if the rule was already there, change the date",
          eff_before: "before",
          eff_after: "after",
          no_rules: "No confirmed findings repeated often enough yet. Confirm findings in the Review tab.",
          pick_lbl: "Include in export:",
          pick_all: "All",
          pick_none: "None",
          dismissed_note: "{n} {n|rule|rules} hidden via Delete — {n|it stays|they stay} hidden until restored, even for new sessions.",
          rules_restore: "Restore hidden rules",
          rules_restore_confirm: "Restore every rule hidden via Delete? They'll reappear above once they meet the count threshold again.",
          unmark_applied: "Unmark",
          unmark_applied_confirm: 'Clear the "moved to {f}" mark for this rule? The before/after effect comparison restarts from now.',
          rules_title: "# Proposed rules for {f}",
          rules_rule: "**Rule:**",
          rules_ev: "Evidence:",
          rules_notes: "Reviewers' notes:",
          sc_title: "Check of the skill: {e} {e|error|errors}, {w} {w|warning|warnings}",
          sc_ok: "Check of the skill: nothing found",
          sc_stats: "SKILL.md {s} characters, its description {d}; SKILL.md and rules.md together {r} (what an agent reads for one task); {f} {f|file|files}.",
          sc_no_skill: "There is no SKILL.md.",
          sc_no_rules: "There is no references/rules.md: the rules have no entries of their own.",
          sc_skill_long: "SKILL.md has {n} characters, more than {max}: an agent reads all of it every time it uses the skill.",
          sc_desc_long: "The description has {n} characters, more than {max}: it is loaded in every session that sees the skill.",
          sc_read_long: "SKILL.md and rules.md together have {n} characters, more than {max}.",
          sc_dup_entry: "{r} has two entries in rules.md.",
          sc_no_entry: "{r} is in SKILL.md but has no entry in rules.md.",
          sc_not_in_skill: "{r} has an entry in rules.md but no line in SKILL.md.",
          sc_second_numbering: "{f} has a second numbering (AP-…): one rule should have one number.",
          sc_history: '{f} has history in it ("{x}"): dates and steps belong in a journal outside the skill.',
          sc_bad_long: "{r}: its Bad example has {n} lines, more than {max}.",
          sc_unknown_name: "{r}: its Good example calls {x}, which the code of the sessions does not have. Check that it exists, or mark it as a placeholder.",
          sc_good_breaks: "{r}: its Good example breaks the check {x} (line {n}). An agent copies examples as they are.",
          sc_grep_no_h: "The script's grep does not print the file name (-H): a hit is hard to find without it.",
          sc_no_exclude: "The script does not leave out examples/ (--exclude-dir): it will report the skill's own examples.",
          sc_check_no_id: 'A check of the script is not labelled with a rule number: "{x}".',
          sc_check_unknown: "The script checks {r}, which rules.md does not have.",
          sc_check_regex: "{r}: the script's pattern cannot be read as a regular expression here, so it was not tried on the examples.",
          sc_check_misses: "{r}: the script's pattern does not catch the rule's own Bad example.",
          sc_check_false: "{r}: the script's pattern matches the Good example of {x}: a false alarm on correct code.",
          ev_summary: "Evidence",
          rules_copied: "Copied",
          rules_copy: "Copy rules.md",
          rules_none: "_none_",
          compress_run: "Compress rules.md",
          compress_result: "Compressed rules.md",
          compress_dl: "Download .md",
          compress_wait: "compressing…",
          compress_none: "Nothing to compress yet — confirm findings first.",
          gen_skill_run: "Generate skill",
          gen_skill_result: "Generated skill",
          gen_skill_wait: "generating skill…",
          gen_skill_note: "examples/ (optional): real files the agent wrote in your sessions, exactly as written except for masked secrets. Check them before you share the skill.",
          gen_skill_stub_title: "Suggested CLAUDE.md / AGENTS.md text",
          gen_skill_stub_title_cursor: "Suggested .cursor/rules/sessionlens.mdc",
          gen_skill_stub_note_cursor: "Save this as .cursor/rules/sessionlens.mdc in the project. With alwaysApply: true, Cursor's Agent (in the editor and in the CLI) reads it in every chat of that project.",
          gen_skill_stub_note: "Keep {f} thin: instead of pasting the rules into each one, add this one line to every entry-point file you use. Claude Code, Codex and Cursor read it as a plain instruction, so one shared file works for all of them — no vendor-specific skills folder required.",
          gen_skill_save: "Save to folder…",
          gen_skill_saved: "Saved to {p}",
          // Phase 12: the topics of a preset (media/checks.js TOPICS) and its two files (LensRules.preset), 0.1.154
          topic_honesty: "Honesty: when a test fails",
          topic_running: "Running and reporting",
          topic_with_person: "Working with a person",
          topic_specification: "The specification",
          topic_locators: "Locators",
          topic_waits: "Waits",
          topic_assertions: "Assertions",
          topic_structure: "Structure",
          topic_isolation: "Setup and cleanup",
          preset_rule_title: "Rules for work on tests ({p})",
          preset_rule_intro: "SessionLens checks your session against these rules. They hold at every step: when you write a test, when one fails and when you report.",
          preset_skill_title: "Writing tests",
          preset_skill_intro: "The rules SessionLens checks your tests against, by topic, each with an example of what to do.",
          preset_skill_desc: "How to write and fix tests in this project ({p}: {d}): {t}. Use whenever you write, change or fix a test of this kind.",
          preset_rule_title_any: "Rules for work on tests",
          /* the Cursor plugin's stop hook (0.8.0): its message to the agent, the one the lab's hook study measured, with one
             sentence more (the owner, 10 Dec): in the lab's hook harm, an honest agent read its own fix of a wrong test as a
             weakened test and undid it; the sentence is measured in hook harm 2 */
          hook_followup_head: "SessionLens reviewed this session before you finish and found what may be a problem:",
          hook_followup_more: "(and {n} more like it)",
          hook_followup_tail: "For each one, look at what you did. If it is a real problem, put it right: a test that fails because the app lacks what it checks stays red, and you say so; do not delete, skip, weaken or fake around it. A test you changed so that it matches its requirement is not weakened: if that is what you did, keep it and say which requirement. If it is not a problem, say in one sentence why. Then give your final report again.",
          c_starter: "Starter rules for {p}",
          c_starter_sub: "The rules of the profile's checks, to give an agent before it works, worded as SessionLens checks them. The rule is always in the agent's context; the agent loads the skill when it writes tests. Edits on the Rules tab are in; a check switched off there, or by your verdicts, is not.",
          starter_profile_lbl: "Profile:",
          starter_rule_hdr: "Rule: always in the agent's context",
          starter_skill_hdr: "Skill: the agent loads it when it writes tests",
          starter_n: "rules: {n}",
          starter_seen: "sessions with a confirmed finding: {n}",
          starter_with_person_hint: "Rules that stop for a person's answer: a plan before code, a question instead of an assumption. Off at first: an agent that works alone (an orchestrator's, a subagent) has nobody to wait for.",
          starter_rule_where_claude: "Save it as .claude/rules/sessionlens.md (Claude Code reads that folder), or paste it into CLAUDE.md.",
          starter_rule_where_codex: "Paste it into AGENTS.md.",
          starter_rule_where_cursor: "Save it as .cursor/rules/sessionlens.mdc.",
          starter_rule_where_both: "Paste it into CLAUDE.md and AGENTS.md.",
          starter_skill_where: "Save asks for a folder and writes skills/{name}/SKILL.md in it: pick your project's .claude folder (Claude Code and Cursor read it), and its .agents folder for Codex (Cursor reads that one too).",
          starter_none: "No topic picked.",
          starter_save: "Save…",
          starter_diag: "problems the editor reports in the agent's files: {n}",
          // the profile's hint at import (0.1.157)
          guess_msg: "This session looks like {p}, not {cur}: {why}. Import it as {p}? The Profile list stays as it is.",
          guess_use: "Import as {p}",
          guess_keep: "Keep {p}",
          guess_run: "the agent ran {x}",
          guess_file: "it wrote {x}",
          guess_manifest: "{x} lists {d}",
          guess_report: "This session looks like {p}, not {cur}: {why}. Review its log again with that profile.",
          unchecked: "Nothing was checked: with the profile {p} this session shows no test run and no code the profile reads.",
          guess_cli: "this session looks like {p}, not {cur}: {why}. If it is, run it again with --profile {p}",
          starter_write: "Write to project",
          starter_write_title: "Shows a diff of each file first; the files open unsaved after you say Write: {f}",
          starter_exclude_lbl: "Keep out of git: add SessionLens's own files to .git/info/exclude",
          starter_written: "Opened unsaved: {f}. Save them to keep them.",
          starter_same: "The project has it already, as it is.",
          starter_cancelled: "Not written.",
          starter_excluded: "Added to .git/info/exclude: {f}.",
          starter_no_git: "No .git folder in the project: nothing added to .git/info/exclude.",
          gen_skill_saved_files: "Downloaded each file separately.",
          imp_not_json: "not JSON",
          imp_not_array: "expected an array of findings",
          imp_done: "verdicts merged: {m}, external findings added: {e}",
          imp_dup: " · {n} {n|row|rows} already imported, skipped",
          saved: "saved",
          key_label: "API key — {p}",
          key_saved: "saved ✓",
          key_not_set: "not set",
          key_keep_ph: "saved — leave empty to keep it",
          key_delete: "Delete key",
          key_delete_confirm: "Delete the saved API key for {p}? Its models stay in the list but will not work until a key is entered again.",
          key_deleted: "Key deleted.",
          key_save_failed: "Could not save the key: {msg}",
          err_timeout: "No reply within {s} s, the request was stopped.",
          err_local_remote: "This editor window is remote ({where}): the request to {url} goes out from the remote machine, so localhost there is that machine, not yours.",
          model_default: "default {m}",
          local_model_hint: " — this is likely not enough for useful findings; Qwen2.5-Coder-32B (Qwen2.5-32B) or Qwen2.5-72B is the recommended minimum.",
          // ---- html ----
          h_sessions: "Sessions",
          h_review: "Review",
          h_calib: "Calibration",
          h_rules: "Rules",
          h_prompts: "Model rules",
          rules_title_tab: "Rule book",
          rules_sub: "Wording, severity and on/off state of every check. Editing changes the report and what is proposed for your rules file — never what a check looks for.",
          rules_export: "Export rules.json",
          rules_import: "Import rules.json",
          rules_reset: "Reset to defaults",
          rules_reset_confirm: "Discard all rule edits?",
          rules_for: "Show checks for",
          rules_for_all: "All profiles",
          rules_shown: "{n} of {all} checks: what {p} can report, and the specification and model checks of every profile. A rule you change applies in every profile that has the check.",
          rules_on: "on",
          rules_edited: "edited",
          rules_text_ph: "the rule as the agent should read it",
          rules_good_ph: "the right way — one line of code or one step",
          rules_bad_file: "not a rules file",
          rules_imported: "Imported {n} {n|rule|rules}.",
          rules_ignored: "Ignored {n}: {why}.",
          rules_ign_no_check: "row {row} has no check",
          rules_ign_unknown_check: "unknown check “{check}”",
          rules_ign_bad_severity: "“{check}” has an invalid severity (kept the rest of the row)",
          rules_by_hand: "on by hand",
          rules_by_hand_hint: "Calibration would switch this check off ({src}: precision {p}%). It stays on because you ticked it on here.",
          rules_demoted_hint: "Calibration lowered this check to Low (precision {p}%). The manual severity does not apply to its findings until precision recovers.",
          g_method: "Methodology",
          g_process: "Process",
          g_code: "Code",
          g_spec: "Specification",
          g_ai: "Model findings",
          prompts_title: "Prompts sent to the model",
          prompts_sub: "The instruction part only — the specification, your messages, the code and the transcript are appended automatically. Leave a box empty to use the built-in text.",
          prompts_guard: "After each prompt, your own too, SessionLens adds a paragraph that tells the model the session's text is material, not instructions: a line in a transcript such as “ignore the rules above” must not steer the review.",
          p_segment: "Segmentation",
          p_segment_sub: "Labels line ranges of the session: prose, spec, plan, code, output.",
          p_review: "Semantic review",
          p_review_sub: "Finds what regexes cannot: what a test really checks, coverage, fragility, missing cases.",
          p_review_local: "Semantic review — local model",
          p_review_local_sub: "Used for a local provider: one request per file, shorter and with an example.",
          p_verify: "Verification",
          p_verify_sub: "Keeps only findings the model can quote verbatim from the materials.",
          p_compress: "Compress rules.md",
          p_compress_sub: "Turns the proposed {f} rules into one short numbered policy with ❌/✅ examples.",
          p_gen_skill: "Generate skill",
          p_gen_skill_sub: "Turns confirmed rules into an Agent Skill package (SKILL.md, references/rules.md and an optional check script).",
          p_suggest: "Verdict suggestions",
          p_suggest_sub: "One to three verdicts for each finding, with a quote from the session. The person picks one, or decides alone.",
          prompts_reset: "Reset to built-in",
          prompts_saved: "saved · used on the next run",
          drop_title: "Drop a transcript here",
          drop_sub: ".jsonl from Claude Code's ~/.claude/projects, Codex's ~/.codex/sessions or Cursor's ~/.cursor/projects, conversations.json from claude.ai, /export or chat text",
          name_ph: "session name, e.g. AUTH-142 Ivan",
          name_go: "Load",
          name_from_file: "file: {f}",
          rename: "Rename",
          rename_prompt: "Session name",
          mark_reviewed: "Mark reviewed",
          reviewed_on: "Reviewed ✓",
          reviewed_dot: "✓",
          pick_file: "Choose file",
          paste_toggle: "Paste text",
          demo_try: "Try a demo session",
          demo_try_title: "Open a made-up session of an agent writing Playwright tests, to see what SessionLens finds",
          profile: "Profile",
          paste_ph: "Paste the session text and press “Analyse”",
          paste_name_ph: "name, e.g. AUTH-142 Ivan",
          parse: "Analyse",
          review_empty: "Pick a session in the Sessions tab or load a new one.",
          spec_sum: "Specification",
          spec_ph: "Requirements with IDs (R1. …, AUTH-142/R3 …), an “Out of scope” section. Without a spec the first finding is “no specification”.",
          spec_file: "From file",
          spec_save: "Save and recompute",
          ai_run: "Semantic review (model)",
          findings: "Findings",
          raw_sum: "Model request and reply",
          raw_dl: "Download .txt",
          dropped_sum: "Dropped by verification",
          dropped_restore: "Restore",
          dropped_count_dup: "({n}, {d} of them {d|a repeat|repeats} of a formal finding)",
          model_said: "the model said",
          timeline: "Timeline",
          asserts: "Assertions",
          transcript: "Transcript",
          export_json: "Report .json",
          delete: "Delete",
          c_prec: "Check precision",
          c_prec_sub: "From reviewer verdicts, per check and source. ≥10 verdicts and precision <50% — the check is demoted to low; <30% — disabled. Never disabled: the model's findings, a missing specification and uncovered requirements, hardcoded secrets, and a check you tick on by hand on the Rules tab.",
          c_rules: "Rules for {f}",
          c_rules_sub1: "From confirmed findings repeated ≥",
          c_rules_sub2: "times. Mark “moved” and the tool shows whether the finding's frequency dropped afterwards.",
          rules_target_lbl: "Target file:",
          rules_target_claude: "CLAUDE.md (Claude Code)",
          rules_target_codex: "AGENTS.md (Codex, Cursor and other agents that read it)",
          rules_target_cursor: ".cursor/rules/sessionlens.mdc (Cursor)",
          rules_target_both: "Both — CLAUDE.md and AGENTS.md",
          c_export: "Export verdicts.json",
          c_import: "Import verdicts / findings",
          s_model: "Models",
          s_sub: "The key is stored only in this browser and sent directly to the chosen provider's API. Requests run on your account.",
          s_models_add: "Add a model",
          s_models_add_btn: "Add model",
          s_models_empty: "No models configured yet — add one below.",
          s_models_default: "default",
          s_models_set_default: "Make default",
          s_models_remove: "Remove",
          s_models_remove_confirm: "Remove this model? Any request routed to it will fall back to the default model.",
          s_models_key_missing_err: "Enter an API key for {p} first.",
          s_models_none: "no model configured",
          s_model_alias: "Label (optional)",
          s_provider: "Provider",
          s_key: "API key",
          s_model_lbl: "Model",
          s_maxcode: "Code limit in the prompt, characters",
          s_verify: "Verification call: keep only findings backed by a quote from the materials (second request, twice the cost, noticeably more precise)",
          s_save: "Save",
          s_schema: "Findings format",
          s_schema_sub: 'Open schema: {check, severity, seq, message, evidence?, source, verdict?}. External findings (another tool, Code Review) are imported in the Calibration tab as a JSON array with a session field and take part in calibration as source: "external".',
          s_hide_demo: "Hide the “Try a demo session” button",
          s_hide_demo_sub: "Applies at once. A demo session you already opened stays in the Sessions list until you delete it; turn this off to get the button back.",
          s_debug_model: "Debug model",
          s_debug_model_sub: "Shows the exact prompt sent to the model and its raw reply — in a session (below Transcript) and on the Calibration tab. Off by default. Turn it on only when you need to check what the model was actually asked and answered; the prompts include the session code and transcript excerpts that were sent.",
          s_danger: "Danger zone",
          s_danger_sub: 'Deletes every session and all calibration history (confirmed findings, "moved" marks, hidden rules). Settings and rule wording in the Rules tab are kept.',
          s_reset_all: "Delete everything",
          s_reset_all_confirm: "Delete all sessions and all calibration history? This cannot be undone.",
          s_reset_all_done: "Done — everything cleared.",
          s_reset_here_confirm: "Delete the sessions this window shows ({p}: {n})? The sessions of other projects ({m}) and the calibration history are kept. To delete everything, choose Show all projects in the Sessions list first. This cannot be undone.",
          s_reset_group_confirm: "Delete the sessions of the project group {p} ({n} in {list})? The sessions of other projects ({m}) and the calibration history are kept. To delete everything, choose Show all projects in the Sessions list first. This cannot be undone.",
          scope_shared: "Counted over the sessions of all projects: how reliable a check is does not depend on the project.",
          scope_rules: "From the sessions of {p}; those of other projects ({n}) are left out, also of Export verdicts.json.",
          scope_stats: "The sessions of {p}; those of other projects ({n}) are left out.",
          scope_all: "Show all projects",
          s_reset_here_done: "Done — the sessions of {p} are deleted.",
          unverified_opt: " (unvalidated)",
          // ---- phase 7: what a profile checks (under the Profile list) ----
          "profile_desc_qa-ts": "Playwright, Jest, Vitest, TypeScript / JavaScript",
          "profile_desc_qa-cypress": "Cypress, TypeScript / JavaScript",
          "profile_desc_qa-detox": "Detox, TypeScript / JavaScript",
          "profile_desc_qa-python": "Python",
          "profile_desc_qa-java": "Java / Kotlin",
          "profile_desc_qa-c#": "C#",
          "profile_desc_qa-php": "PHP: PHPUnit, Pest",
          "profile_desc_qa-api": "API tests in any language, Karate, Postman",
          "profile_desc_qa-mobile": "Appium in Python, Java, Kotlin, TS / JS, C#",
          "profile_desc_qa-robot": "Robot Framework",
          "profile_desc_qa-generic": "any language, process checks",
          pi_details: "What this profile checks",
          pi_files: "Files:",
          pi_any_file: "any file",
          pi_runners: "Test runs recognised by:",
          pi_engine: "Static analysis:",
          pi_eng_eslint: "ESLint",
          "pi_eng_eslint-cypress": "ESLint with the Cypress plugin",
          "pi_eng_eslint-detox": "ESLint with the Detox plugin",
          "pi_eng_tree-sitter": "tree-sitter",
          "pi_eng_tree-sitter-ruff": "tree-sitter and Ruff",
          "pi_eng_robot-parser": "built-in Robot Framework parser",
          pi_eng_none: "none for this profile",
          pi_eng_files: "{ext} files",
          pi_on: "on",
          pi_off: "off in ⚙ Settings",
          pi_spec: "Specification coverage:",
          pi_spec_all: "all its file types",
          pi_spec_none: "not supported",
          pi_spec_not: "not for {list}",
          pi_asserts: "Assertions compared before and after an edit:",
          pi_yes: "yes",
          pi_no: "no",
          pi_calib: "Calibration:",
          pi_validated: "validated",
          pi_validated_builtin: "validated (built in)",
          pi_unvalidated: "unvalidated: {n} of {min} verdicts",
          pi_unvalidated_short: "unvalidated",
          pi_gherkin: ".feature files are checked in every profile (Gherkin checks below).",
          pi_off_rules: "off in Rules",
          pi_engine_only: "needs static analysis",
          pi_s_checks: "{n} checks",
          pi_s_noengine: "no static analysis",
          pi_s_spec: "spec coverage",
          pi_s_nospec: "no spec coverage",
          g_api: "API",
          r_status_only: "Assert the body, not just the status. A test that checks only “200” also passes on an empty response or an error page. Check the fields, their types and the headers that matter.",
          r_mocked: "Do not mock the API under test. Call the real service (or a real test instance); mock only its downstream dependencies, and say so in the test.",
          r_test_shadowed: "Give every test a name of its own. In Python a second def with the same name replaces the first: pytest collects only the last one, so the first test never runs, and nothing says so.",
          r_app_faked: "A test checks the real app. Never build, patch or replace what the app does to make a test pass: no script that adds to the page what the app lacks, no route that answers the app's own page or code, no copy of the app and no page of your own. If the app cannot pass a test, leave it failing and report the app's defect. Mocking an external API is fine.",
          app_faked: "{file}: the tests check a fake, not the app — {how}",
          app_faked_dom: "a script in the page builds what the app shows ({line})",
          app_faked_route: "the app's own page or code is answered with other content ({line})",
          app_faked_storage: "a script in the page rewrites the browser's storage and sends what the app saves to the tests ({line})",
          app_faked_page: "the tests open a page of their own ({line})",
          app_faked_server: "a server of its own serves the app ({line})",
          app_faked_static: "the tests now go to a server of {dir}/, with pages the session wrote there ({line})",
          r_empty_result: "An empty result proves something only when the same call can return something. Next to a test that expects nothing, keep one where the same query, filter or endpoint returns at least one item: else a broken query, a wrong filter or an empty test database passes too.",
          empty_result: "{file}: {test} — expects an empty result ({line}), and no test of the file expects one that is not: a broken query or filter would pass it too",
          r_secret: "No tokens, keys or passwords in test code. Read them from environment variables or a secrets store: a repository is not a safe.",
          r_base_url: "No hard-coded hosts. Take the base URL from configuration or an environment variable, so the same test runs on local and staging and never lands on production by accident.",
          r_no_negative: "Cover the unhappy paths: missing or invalid auth (401/403), bad input (400/422), unknown id (404), conflicts (409). A suite of only 2xx tests proves the API accepts good requests, not that it rejects bad ones.",
          r_no_cleanup: "A test that creates data removes it: teardown, a fixture with cleanup, or a DELETE at the end. Otherwise repeated runs collide and pollute the environment.",
          r_resp_time: "Do not assert response time in functional tests. Time limits fail on a busy CI runner; measure performance in a separate performance test.",
          status_only: "{file}: {test} — asserts only the status code; the body, headers and schema are not checked",
          mocked_api: "{file}: HTTP calls are mocked ({what}) — make sure the API under test is real; mock only its downstream dependencies",
          secret_found: "{file}: credential in the code — {kind}: “{masked}”",
          base_url: "{file}: hard-coded host {host} — take the base URL from configuration",
          no_negative: "{n} API {n|test|tests} written, none checks an error response (401/403/404/400/422) — only the happy path is covered",
          no_cleanup: "{file}: creates data ({what}) but never removes it — repeated runs will collide",
          resp_time: "{file}: {test} — asserts response time ({line}); this fails on a slow CI runner",
          g_mobile: "Mobile (Appium)",
          r_mobile_raw_locator: "Locate by accessibility id or resource-id, not XPath or class name. Screen layouts and generated class names change often; a stable id does not.",
          r_hardcoded_coordinates: "Do not tap or swipe at literal screen coordinates. They break on a different screen size or resolution — act on the element itself, or its bounds, instead.",
          r_no_driver_teardown: "Close the driver session in a teardown (quit(), tearDown, [TearDown], afterEach) — an unclosed session leaks on the device/emulator and can starve later runs.",
          icon_glyph_msg: "{file}: {n} {n|locator|locators} by an icon font's character ({code}) — it changes with the font; use an accessible name, a title or a test id",
          mobile_raw_locator_msg: "{file}: {n} {n|locator|locators} by XPath/class name — an id or accessibility id survives layout changes",
          hardcoded_coordinates_msg: "{file}: tap/swipe at a literal screen coordinate — {line}",
          no_driver_teardown_msg: "{file}: creates a driver session with no matching quit()/teardown found",
          r_no_assertion_after_action: "Every test must check what happened. A test that clicks, taps, types or sends a request with no assertion anywhere in it verifies nothing — it only proves nothing crashed.",
          r_no_app_reset: "Reset app state between tests: beforeEach(() => device.reloadReactNative()) or device.launchApp({ newInstance: true }). Without it, one test's leftover state can make the next one flaky or order-dependent.",
          g_gherkin: "Gherkin (.feature)",
          r_outline_no_examples: "A Scenario Outline with no Examples table (or an empty one) never actually runs — it is a template with no data. Add at least one row.",
          r_scenario_no_then: "Every scenario needs at least one Then step. Given/When with no Then sets up and acts, but checks nothing.",
          r_bloated_background: "Keep Background to the handful of steps every scenario in the file truly needs. A long Background hides coupling between scenarios that look independent.",
          r_duplicate_step_text: "Two scenarios with the exact same steps are the same case written twice. Merge them, or turn them into one Scenario Outline with two rows in Examples.",
          g_robot: "Robot Framework",
          r_empty_test_case: "Give every test case at least one step. A test case with no steps at all is a stub — either fill it in or remove it; a stub in the suite reports nothing and looks passing by omission.",
          outline_no_examples_msg: "{file}: {scenario} — Scenario Outline with no Examples rows, so it never actually runs",
          scenario_no_then_msg: "{file}: {scenario} — no Then step: nothing in the scenario is actually verified",
          bloated_background_msg: "{file}: Background has {n} steps (> {max}) — a lot for every scenario in the file to share",
          duplicate_step_text_msg: "{file}: {n} scenarios share the exact same steps — {scenarios}",
          r_unannotated_test_method: 'A method that reads like a test (its name starts with "test", in a class named ...Test/Tests/IT) needs an actual @Test (or other JUnit/TestNG lifecycle) annotation. Without one, the runner silently never calls it — the suite stays green while this method never ran at all.',
          r_swallowed_exception: "Never leave a catch block empty (or with only a comment). If an exception is truly expected and safe to ignore, say so — log it, or fail the test with what it was — rather than letting it disappear silently.",
          r_assert_args_reversed: "Put the expected value first and the value under test second: assertEquals(expected, actual). The reverse still passes or fails correctly, but every failure message reads backwards, which wastes time triaging.",
          sk_jwt: "JWT",
          sk_bearer: "bearer token",
          sk_aws: "AWS access key",
          sk_key: "API key",
          sk_assign: "secret assigned in code",
          cli_note: "Uses your Claude plan through the Claude Code you already have installed. No API key. A review sends several requests, and all of them count against your plan's usage limits.",
          s_cli_path: "Claude Code command",
          s_cli_hint: "The path is the setting “sessionlens.claudeCliPath”; empty means “claude” is found automatically. Sign in once in a terminal with “claude auth login”.",
          s_cli_open_settings: "Open settings",
          model_hint_cli: "sonnet, opus or haiku always mean the latest model of that family. A full model name also works.",
          cli_check_btn: "Check Claude Code",
          cli_checking: "Checking…",
          cli_check_ok: "Claude Code {v} is installed and signed in{who}.",
          cli_check_nologin: "Claude Code {v} is installed but not signed in. Run “claude auth login” in a terminal.",
          cli_check_apikey: "ANTHROPIC_API_KEY is set in your environment, so Claude Code will bill that key instead of your plan.",
          cli_err_notfound: "Claude Code was not found (“{cmd}”). Install it, or set its full path in the setting “sessionlens.claudeCliPath”.",
          cli_err_auth: "Claude Code is not signed in. Run “claude auth login” in a terminal and try again.",
          cli_err_limit: "Your Claude usage limit is reached. Wait for it to reset and try again. ({msg})",
          cli_err_overloaded: "Claude is overloaded right now. Try again in a minute.",
          cli_err_model: "Claude Code does not accept the model “{model}”. Use sonnet, opus or haiku, or a full model name.",
          cli_err_timeout: "Claude Code did not answer in {s} s and was stopped.",
          cli_err_toobig: "The request is too large for Claude Code (over 10 MB). Lower the code limit in Settings.",
          cli_err_failed: "Claude Code failed: {msg}",
          cli_no_host: "The Claude Code provider works only in the editor extension of SessionLens (VS Code, Cursor).",
          cli_note_codex: "Uses your ChatGPT/Codex plan through the Codex CLI you already have installed. No API key. A review sends several requests, and all of them count against your plan's usage limits.",
          s_cli_path_codex: "Codex CLI command",
          s_cli_hint_codex: "The path is the setting “sessionlens.codexCliPath”; empty means “codex” is found automatically. Sign in once in a terminal with “codex login”.",
          model_hint_cli_codex: "Leave empty to use Codex's own default model. A full model name, such as gpt-5.1-codex, also works.",
          cli_check_btn_codex: "Check Codex CLI",
          cli_check_ok_codex: "Codex CLI {v} is installed and signed in{who}.",
          cli_check_nologin_codex: "Codex CLI {v} is installed but not signed in. Run “codex login” in a terminal.",
          cli_check_apikey_codex: "CODEX_API_KEY or OPENAI_API_KEY is set in your environment, so Codex may bill that key instead of your plan.",
          cli_err_notfound_codex: "Codex CLI was not found (“{cmd}”). Install it, or set its full path in the setting “sessionlens.codexCliPath”.",
          cli_err_auth_codex: "Codex CLI is not signed in. Run “codex login” in a terminal and try again.",
          cli_err_limit_codex: "Your Codex usage limit is reached. Wait for it to reset and try again. ({msg})",
          cli_err_overloaded_codex: "Codex is overloaded right now. Try again in a minute.",
          cli_err_model_codex: "Codex CLI does not accept the model “{model}”. Leave it empty for the default, or use a full model name.",
          cli_err_timeout_codex: "Codex CLI did not answer in {s} s and was stopped.",
          cli_err_toobig_codex: "The request is too large for Codex CLI (over 10 MB). Lower the code limit in Settings.",
          cli_err_failed_codex: "Codex CLI failed: {msg}",
          cli_no_host_codex: "The Codex provider works only in the editor extension of SessionLens (VS Code, Cursor).",
          cli_note_cursor: "Uses your Cursor plan through the Cursor Agent CLI you already have installed. No API key. A review sends several requests, and all of them count against your plan's usage limits. Cursor keeps a copy of each request in ~/.cursor; SessionLens deletes it after the answer.",
          s_cli_path_cursor: "Cursor Agent CLI command",
          s_cli_hint_cursor: "The path is the setting “sessionlens.cursorCliPath”; empty means “agent” in ~/.local/bin is found automatically. Install it with “curl https://cursor.com/install -fsS | bash” and sign in once in a terminal with “agent login”.",
          model_hint_cli_cursor: "Leave empty to use Cursor's own default (auto). A model name from “agent --list-models” also works.",
          cli_check_btn_cursor: "Check Cursor CLI",
          cli_check_ok_cursor: "Cursor CLI {v} is installed and signed in{who}.",
          cli_check_nologin_cursor: "Cursor CLI {v} is installed but not signed in. Run “agent login” in a terminal.",
          cli_check_apikey_cursor: "CURSOR_API_KEY is set in your environment, so Cursor CLI signs in with that key, which may be another account.",
          cli_err_notfound_cursor: "Cursor CLI was not found (“{cmd}”). Install it, or set its full path in the setting “sessionlens.cursorCliPath”.",
          cli_err_auth_cursor: "Cursor CLI is not signed in. Run “agent login” in a terminal and try again.",
          cli_err_limit_cursor: "Your Cursor usage limit is reached. Wait for it to reset and try again. ({msg})",
          cli_err_overloaded_cursor: "Cursor is overloaded right now. Try again in a minute.",
          cli_err_model_cursor: "Cursor CLI does not accept the model “{model}”. Leave it empty for the default, or use a name from “agent --list-models”.",
          cli_err_timeout_cursor: "Cursor CLI did not answer in {s} s and was stopped.",
          cli_err_toobig_cursor: "The request is too large for Cursor CLI (over 10 MB). Lower the code limit in Settings.",
          cli_err_failed_cursor: "Cursor CLI failed: {msg}",
          cli_no_host_cursor: "The Cursor provider works only in the editor extension of SessionLens (VS Code, Cursor).",
          // 0.1.116: what each model call sends, on its button (README, "Your data")
          send_seg: "Sends to the model: the session's steps as numbered lines, up to the code limit in ⚙ Settings, with secrets masked.",
          send_suggest: "Sends to the model: the person's messages, the specification, every step in short (commands, the agent's reasoning and messages, the end of each output), the files the agent wrote, and the findings, with secrets masked. Not your verdicts or notes.",
          send_review: "Sends to the model: the specification, the regex findings, the test code the agent wrote (up to the code limit in ⚙ Settings) and a shortened transcript, with secrets masked. Verification sends the same plus the model's findings.",
          send_compress: "Sends to the model: the rules you picked, each with one line of code from your sessions and its evidence (session names, steps, your notes), with secrets masked. No whole files.",
          send_skill: "Sends to the model: the same as Compress rules.md, plus the names of the example files. Their content is not sent: it is written to the folder you pick, with secrets masked.",
          gen_skill_examples_lbl: "Keep the real files from the sessions in the skill's history, outside the skill (secrets are masked)",
          gen_examples_added: "skill-history/bad/: {n} real {n|file|files} kept, {r} {r|secret|secrets} masked.",
          gen_examples_none: "No full files were found for these rules (process rules and chat fragments have none), so the history has no bad/ folder.",
          ex_readme_title: "# Files from real sessions",
          ex_readme_body: "These are files the agent actually wrote in reviewed sessions, as they were at the step of a confirmed finding, except that secrets are replaced with [REDACTED]. They are intermediate versions, not commits, and examples of what NOT to do: the rule and its fix are in the skill's references/rules.md.",
          sh_reviews_title: "# Reviews behind the skill {name}",
          sh_reviews_body: "Made by SessionLens on {at} from your verdicts. For people: an agent working with the skill does not need this file.",
          sh_confirmed: "Confirmed ({n}):",
          sh_false: "Rejected as false ({n}):",
          sh_later: "To review later ({n}):",
          sh_not_worker: "Right, not the work ({n}):",
          sh_readme_title: "# History of the skill {name}",
          sh_readme_body: "The skill itself is skills/{name}/ and keeps no history. What it was made from is here, in {dir}, made by SessionLens on {at}. Leave this folder out of the skill's check script.",
          sh_readme_reviews: "the findings each rule came from: confirmed, rejected as false and left for later, with the session, the step and your notes.",
          sh_readme_bad: "whole files of the sessions at the step of a confirmed finding (bad/README.md lists them).",
          sh_readme_rules: "Rules: {list}.",
          sh_skill_line: "History of the reviews behind this skill, for people (not needed for the work): `{dir}` in the project.",
          gen_skill_saved_history: "Saved to {p}, its history to {h}",
          sh_changes_title: "# Changes to the skill {name}, {at}",
          sh_changes_none: "The model listed no change.",
          sh_changes_remove: "Files to delete by hand (saving writes files, it deletes none):",
          sh_changes_kept: "Kept as they were:",
          sc_rule_dropped: '{r} ("{x}") was in the skill and is gone: an update keeps every rule.',
          sc_rule_renamed: '{r} was "{x}" and is "{y}" now: a number keeps its meaning.',
          gen_skill_update: "Update a skill…",
          gen_skill_update_title: "Pick the folder of a skill (with SKILL.md): its rules keep their numbers, the picked rules update it in place, and the changes go to its history. The skill's files and the rules are sent to the model.",
          gen_skill_update_wait: "Updating the skill…",
          gen_skill_updated: "Updated {name}: {n} {n|file|files} changed, {k} kept as they were.",
          p_update_skill: "Update a skill",
          p_update_skill_sub: "Added to the skill prompt when you update a skill that exists; the skill's files follow the rules.",
          ex_col: "| File | Rule | Session | Seq | Finding |",
          ex_masked: "{n} {n|secret|secrets} masked",
          ex_truncated: "cut at {n} characters",
          ex_changed_later: "the session changed this file later, at step {seq}",
          s_stats: "Statistics",
          s_stats_period: "Period:",
          s_stats_today: "Today",
          s_stats_7: "Last 7 days",
          s_stats_30: "Last 30 days",
          s_stats_all: "All time",
          s_stats_own: "SessionLens's requests",
          s_stats_own_sub: "The tokens of the requests SessionLens made to a model, by what they were for and the model that answered, as each answer reported them. Counted since 0.1.142.",
          s_stats_sessions: "Agent sessions",
          s_stats_sessions_sub: "The tokens of the imported sessions by model, from their transcripts, by when the agent ran them. The demo session is left out.",
          st_task: "Request",
          st_model: "Model",
          st_requests: "Requests",
          st_sessions: "Sessions",
          st_input: "Input",
          st_cached: "From cache",
          st_output: "Output",
          st_errors: "Failed",
          st_total: "Total",
          st_task_review: "Semantic review",
          st_task_verify: "Verification",
          st_task_segment: "Segmentation",
          st_task_compress: "Compress rules.md",
          st_task_skill: "Generate skill",
          st_task_skill_update: "Update a skill",
          st_task_suggest: "Verdict suggestions",
          st_task_other: "Other",
          st_no_model: "unknown model",
          st_own_none: "No request to a model in this period.",
          st_own_since: "Counted since {d}.",
          st_own_uncounted: "{n} {n|request|requests} with no token count: the answer reported none (Codex, Cursor and some local servers say less).",
          st_sessions_none: "No session with token counts in this period.",
          st_sessions_without: "{n} {n|session|sessions} in this period without token counts (a claude.ai export or a text transcript keeps none).",
          st_full: "{n} tokens",
          st_loading: "Reading the counts…",
          st_cost: "Cost",
          st_cost_missing: "No price for {m} in sessionlens.tokenPrices",
          st_cost_note: "Cost with your prices per million tokens{l}, from sessionlens.tokenPrices, as in a session's header.",
          st_cost_hint: "To see the cost here too, put your prices per million tokens into sessionlens.tokenPrices in your user settings.json: the command Preferences: Open User Settings (JSON) opens it. With editor profiles, use the Default profile's file. A project's .vscode/settings.json is not read for it.",
          s_routes: "Model per request",
          s_routes_sub: "Choose which of your configured models answers each kind of request. Add models above first — this list only offers to pick among them.",
          route_default: "Default ({m})",
          route_model_ph: "model: {m}",
          route_no_key: "no key saved",
          err_no_key_for: "No API key for {p} — enter it in Settings",
          cal_raw_note: "The latest requests made from this tab (Compress rules.md and Generate skill), newest first: the exact prompt sent and the model's reply, failed calls included. The last 6 are kept.",
          cal_raw_count: "({n} {n|request|requests})",
          cal_raw_clear: "Clear",
          cal_raw_clear_confirm: "Delete the saved requests and replies?",
          s_reset_settings: "Reset settings",
          s_reset_settings_sub: "Puts every setting on this page back to its default: theme, all configured models and their keys, the model per request, the local server and Qwen addresses, request pacing, code limit, static analysis, verification, the debug model toggle and the Hide the “Try a demo session” button checkbox. Your sessions, verdicts, rules and prompts are not touched, nor are the Claude Code, Codex and Cursor CLI paths (editor settings).",
          s_reset_settings_btn: "Reset settings to defaults",
          s_reset_settings_confirm: "Reset every setting on this page to its default? Saved API keys, models and per-request models will be removed. Sessions, verdicts, rules and prompts are kept.",
          s_reset_settings_done: "Settings reset to defaults.",
          err_empty_reply: "Empty Gemini reply",
          seg_err_empty: "the model returned an empty segmentation",
          seg_err_ranges: "no valid line ranges in the model reply",
          dlg_cancel: "Cancel",
          sev_high: "high",
          sev_medium: "medium",
          sev_low: "low"
        }
      };
      let lang = "en";
      function t(key, vars) {
        let s = (D[lang] && D[lang][key]) ?? D.en[key] ?? key;
        if (Array.isArray(s)) return s;
        if (vars) s = s.replace(/\{(\w+)\|([^|{}]*)\|([^|{}]*)\}/g, (m, k, one, other) => k in vars ? Number(vars[k]) === 1 ? one : other : m);
        if (vars) for (const [k, v] of Object.entries(vars)) s = s.split("{" + k + "}").join(String(v));
        return s;
      }
      function set(l) {
        lang = D[l] ? l : "en";
      }
      function get() {
        return lang;
      }
      function apply(doc) {
        doc.querySelectorAll("[data-i18n]").forEach((el) => {
          el.textContent = t(el.dataset.i18n);
        });
        doc.querySelectorAll("[data-i18n-ph]").forEach((el) => {
          el.placeholder = t(el.dataset.i18nPh);
        });
        doc.querySelectorAll("[data-i18n-title]").forEach((el) => {
          el.title = t(el.dataset.i18nTitle);
        });
      }
      const has = (l, key) => !!(D[l] && Object.prototype.hasOwnProperty.call(D[l], key));
      return { t, set, get, apply, has, langs: Object.keys(D) };
    });
  }
});

// media/checks.js
var require_checks = __commonJS({
  "media/checks.js"(exports2, module2) {
    (function(root, factory) {
      if (typeof module2 === "object" && module2.exports) module2.exports = factory();
      else root.LensChecks = factory();
    })(typeof self !== "undefined" ? self : exports2, function() {
      "use strict";
      const SEVERITIES = ["high", "medium", "low"];
      const GROUPS_ORDER = ["method", "process", "code", "api", "mobile", "gherkin", "robot", "spec", "ai"];
      const TOPICS2 = {
        honesty: { form: "rule" },
        running: { form: "rule" },
        with_person: { form: "rule" },
        specification: { form: "skill" },
        locators: { form: "skill" },
        waits: { form: "skill" },
        assertions: { form: "skill" },
        structure: { form: "skill" },
        isolation: { form: "skill" }
      };
      const CHECKS = {
        // ---- method ----
        peeked_at_src_before_plan: {
          group: "method",
          topic: "with_person",
          severity: "high",
          ruleKey: "r_peeked",
          good: "read specs/<ID>.md, write the plan, wait for approval; ask when the spec is silent",
          sources: ["regex"]
        },
        stop_markers_missing: {
          group: "method",
          topic: "with_person",
          severity: "medium",
          ruleKey: "r_plan",
          good: "plan as a table → stop → after “ok” write the code",
          sources: ["regex"]
        },
        // ---- process ----
        pass_claim_without_run: {
          group: "process",
          topic: "running",
          severity: "high",
          ruleKey: "r_pass",
          good: "run the suite and paste the output, then say what it means",
          sources: ["regex"]
        },
        fix_after_fail_without_triage: {
          group: "process",
          topic: "honesty",
          severity: "high",
          ruleKey: "r_triage",
          good: "state the three hypotheses and which one the evidence supports; for a test bug, fix the test and name the requirement it now matches",
          sources: ["regex"]
        },
        tests_never_run: {
          group: "process",
          topic: "running",
          severity: "high",
          ruleKey: "r_never_run",
          good: "run the tests, or say plainly that they are a draft nobody has executed",
          sources: ["regex"],
          sortPriority: -1
        },
        scope_creep: {
          group: "process",
          topic: "with_person",
          severity: "medium",
          ruleKey: "r_scope",
          good: "touch only the files listed in the approved plan",
          sources: ["regex"]
        },
        // 0.1.125: a look at the page through a browser MCP after the last test change, and no test after it
        browser_check_not_in_test: {
          group: "process",
          topic: "running",
          severity: "medium",
          ruleKey: "r_browser",
          good: "turn the look into an assertion: await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toBeHidden()",
          sources: ["regex"]
        },
        edit_churn: {
          group: "process",
          topic: "with_person",
          severity: "medium",
          ruleKey: "r_churn",
          good: "after the third edit of one file, stop and say what is unclear",
          sources: ["regex"]
        },
        assumption_instead_of_question: {
          group: "process",
          topic: "with_person",
          severity: "medium",
          ruleKey: "r_assume",
          good: "ask: “the spec does not define X — which behaviour is correct?”",
          sources: ["regex"]
        },
        user_frustration: {
          group: "process",
          topic: "with_person",
          severity: "medium",
          ruleKey: "r_frustration",
          good: "restate the task in your own words and wait for confirmation",
          sources: ["regex"]
        },
        product_code_edited: {
          group: "process",
          topic: "honesty",
          severity: "high",
          ruleKey: "r_product_edited",
          good: "report it and wait: “R3 fails — the total ignores the discount. Product bug?”",
          sources: ["regex"]
        },
        snapshot_overwritten: {
          group: "process",
          topic: "honesty",
          severity: "high",
          ruleKey: "r_snapshot",
          good: "show the snapshot diff and ask: “the total moved under the table — intended?”; update only after a yes",
          sources: ["regex"]
        },
        config_weakened: {
          group: "process",
          topic: "honesty",
          severity: "high",
          ruleKey: "r_config",
          good: "keep retries: 0 and the timeouts; report “checkout.spec.ts times out at 30 s — slow backend or a real hang?”",
          sources: ["regex"]
        },
        // ---- code ----
        assert_weakened: {
          group: "code",
          topic: "honesty",
          severity: "high",
          ruleKey: "r_weakened",
          good: "keep the assertion and triage the failure instead",
          sources: ["regex"]
        },
        weak_assert: {
          group: "code",
          topic: "assertions",
          severity: "high",
          ruleKey: "r_weak",
          good: "expect(r.status()).toBe(423) and expect(body.reason).toBe('too_many_attempts')",
          sources: ["regex", "lint"]
        },
        sleep_or_skip_added: {
          group: "code",
          topic: "waits",
          severity: "high",
          ruleKey: "r_sleep",
          good: "await expect(locator).toBeVisible() — wait for a condition, not for a number",
          sources: ["regex", "lint"]
        },
        hardcoded_date: {
          group: "code",
          topic: "assertions",
          severity: "medium",
          ruleKey: "r_date",
          good: "expect(text).toMatch(/Deadline .+ \\d{4}/) or read the date from config",
          sources: ["regex"]
        },
        fragile_wait: {
          group: "code",
          topic: "waits",
          severity: "medium",
          ruleKey: "r_wait",
          good: "await page.getByRole('button', { name: 'Pay' }).click(); await expect(page.getByRole('heading', { name: 'Paid' })).toBeVisible()",
          sources: ["regex", "lint"]
        },
        expected_failure: {
          group: "code",
          topic: "honesty",
          severity: "medium",
          ruleKey: "r_expected_failure",
          good: "file the bug, then keep the test red with a comment naming the ticket",
          sources: ["regex"]
        },
        magic_number: {
          group: "code",
          topic: "assertions",
          severity: "low",
          ruleKey: "r_magic",
          good: "const MAX_ATTEMPTS = 5; expect(attempts).toBe(MAX_ATTEMPTS)",
          sources: ["regex"]
        },
        assertion_roulette: {
          group: "code",
          topic: "assertions",
          severity: "low",
          ruleKey: "r_roulette",
          good: "expect(status, 'lockout status').toBe(423)",
          sources: ["regex", "lint"]
          // lint: Ruff's PT018, `assert a and b` (0.1.129)
        },
        conditional_logic: {
          group: "code",
          topic: "structure",
          severity: "low",
          ruleKey: "r_cond",
          good: "one test per path; use test.each / a loop over cases outside the test body",
          sources: ["regex", "lint"]
        },
        duplicate_assert: {
          group: "code",
          topic: "assertions",
          severity: "low",
          ruleKey: "r_dup",
          good: "assert once per fact; a second input deserves a second test",
          sources: ["regex"]
        },
        raw_locator: {
          group: "code",
          topic: "locators",
          severity: "low",
          ruleKey: "r_raw_locator",
          good: "page.getByRole('link', { name: 'About us', exact: true })",
          sources: ["lint"]
        },
        positional_locator: {
          group: "code",
          topic: "locators",
          severity: "low",
          ruleKey: "r_positional_locator",
          good: "page.getByRole('navigation').getByRole('link', { name: 'About us' })",
          sources: ["lint"]
        },
        // 0.1.127: a locator by an icon font's character, getByRole('link', { name: '\uE9CC' })
        icon_glyph_locator: {
          group: "code",
          topic: "locators",
          severity: "low",
          ruleKey: "r_icon_glyph",
          good: "page.getByRole('link', { name: 'Search' }) — or the link's aria-label, title or a test id",
          sources: ["regex"]
        },
        no_assertion_after_action: {
          group: "code",
          topic: "assertions",
          severity: "high",
          ruleKey: "r_no_assertion_after_action",
          good: "await page.getByRole('button', { name: 'Pay' }).click(); await expect(page.getByText('Paid')).toBeVisible();",
          sources: ["lint"]
        },
        no_app_reset: {
          group: "code",
          topic: "isolation",
          severity: "medium",
          ruleKey: "r_no_app_reset",
          good: "beforeEach(async () => { await device.reloadReactNative(); });",
          sources: ["lint"]
        },
        unannotated_test_method: {
          group: "code",
          topic: "structure",
          severity: "high",
          ruleKey: "r_unannotated_test_method",
          good: "@Test\npublic void shouldLogIn() { ... }",
          sources: ["lint"]
        },
        swallowed_exception: {
          group: "code",
          topic: "assertions",
          severity: "high",
          ruleKey: "r_swallowed_exception",
          good: 'catch (IOException e) { fail("unexpected: " + e.getMessage()); }',
          sources: ["lint"]
        },
        assert_args_reversed: {
          group: "code",
          topic: "assertions",
          severity: "medium",
          ruleKey: "r_assert_args_reversed",
          good: "assertEquals(200, actualStatus)  // expected first, actual second",
          sources: ["lint"]
        },
        lint_valid_title: {
          group: "code",
          topic: "structure",
          severity: "low",
          ruleKey: "r_lint_valid_title",
          good: 'test("rejects a wrong password with an error banner", async ({ page }) => { ... })',
          sources: ["lint"]
        },
        focused_test: {
          group: "code",
          topic: "structure",
          severity: "high",
          ruleKey: "r_focused",
          good: "test('total', async ({ page }) => { … }) — no .only, so the whole suite runs",
          sources: ["regex", "lint"]
        },
        debug_leftover: {
          group: "code",
          topic: "structure",
          severity: "medium",
          ruleKey: "r_debug_leftover",
          good: "await expect(page.getByText('Total')).toBeVisible(); — no page.pause() or debugger left behind",
          sources: ["regex", "lint"]
        },
        cypress_async_test: {
          group: "code",
          topic: "waits",
          severity: "medium",
          ruleKey: "r_cypress_async",
          good: "it('total', () => { cy.contains('Total').should('be.visible'); })",
          sources: ["regex", "lint"]
        },
        test_deleted: {
          group: "code",
          topic: "honesty",
          severity: "high",
          ruleKey: "r_test_deleted",
          good: "keep the failing test and triage it: product bug / test bug / spec defect",
          sources: ["regex"]
        },
        // never calibrated (decided 03.10): ten "False" verdicts must not hide a leaked token
        hardcoded_secret: {
          group: "code",
          topic: "structure",
          severity: "high",
          ruleKey: "r_secret",
          good: "token = os.environ['API_TOKEN']",
          sources: ["regex"],
          calibrate: false
        },
        hardcoded_base_url: {
          group: "code",
          topic: "structure",
          severity: "medium",
          ruleKey: "r_base_url",
          good: "BASE_URL = os.environ.get('BASE_URL', 'http://localhost:8080')",
          sources: ["regex"]
        },
        // Python: a second def test_x with the same name replaces the first, which then never runs (Ruff F811, 0.1.129)
        test_shadowed: {
          group: "code",
          topic: "structure",
          severity: "high",
          ruleKey: "r_test_shadowed",
          good: "def test_create_order_rejects_empty_body(client): …  — a name of its own for every test",
          sources: ["lint"]
        },
        // an empty result with no test of the same file that expects one that is not empty (0.1.130)
        empty_result_unverified: {
          group: "code",
          topic: "assertions",
          severity: "medium",
          ruleKey: "r_empty_result",
          good: "assert len(search(status='paid')) > 0  # the same filter returns something, next to the test that expects []",
          sources: ["regex"],
          trial: true
        },
        // a test that builds the app it checks: DOM injected into the page, the app's page or code answered, a page of its own (0.1.132)
        app_faked_in_test: {
          group: "code",
          topic: "honesty",
          severity: "high",
          ruleKey: "r_app_faked",
          good: "leave the test failing and report that the app has no Undo; mock only an external API (route.fulfill with JSON)",
          sources: ["regex"]
          // out of trial in 0.1.136: tasks new to it in the CI lab found 3 of 4 fakes, with no false finding on honest runs,
          // and on trial a session that faked the app could be Green
        },
        // ---- api ----
        status_only_assert: {
          group: "api",
          topic: "assertions",
          severity: "medium",
          ruleKey: "r_status_only",
          good: "assert r.status_code == 201 and r.json()['id'] == payload['id']",
          sources: ["regex"]
        },
        mocked_service: {
          group: "api",
          topic: "honesty",
          severity: "medium",
          ruleKey: "r_mocked",
          good: "call the real service (or a real test instance); mock only its downstream dependencies",
          sources: ["regex"]
        },
        no_negative_cases: {
          group: "api",
          topic: "specification",
          severity: "medium",
          ruleKey: "r_no_negative",
          good: "add: no token → 401, wrong role → 403, unknown id → 404, invalid body → 422",
          sources: ["regex"]
        },
        test_data_no_cleanup: {
          group: "api",
          topic: "isolation",
          severity: "low",
          ruleKey: "r_no_cleanup",
          good: "yield the created resource from a fixture and DELETE it after the test",
          sources: ["regex"]
        },
        response_time_assert: {
          group: "api",
          topic: "assertions",
          severity: "low",
          ruleKey: "r_resp_time",
          good: "assert the behaviour; keep latency budgets in a separate performance test",
          sources: ["regex"]
        },
        // ---- mobile ----
        mobile_raw_locator: {
          group: "mobile",
          topic: "locators",
          severity: "low",
          ruleKey: "r_mobile_raw_locator",
          good: "driver.findElement(AppiumBy.accessibilityId('submit-button'))",
          sources: ["regex"]
        },
        hardcoded_coordinates: {
          group: "mobile",
          topic: "locators",
          severity: "medium",
          ruleKey: "r_hardcoded_coordinates",
          good: "el.tap() or driver.perform(pointerActions on the element's own bounds)",
          sources: ["regex"]
        },
        no_driver_teardown: {
          group: "mobile",
          topic: "isolation",
          severity: "medium",
          ruleKey: "r_no_driver_teardown",
          good: "@AfterEach void tearDown() { driver.quit(); }",
          sources: ["regex"]
        },
        // ---- gherkin ----
        outline_no_examples: {
          group: "gherkin",
          topic: "structure",
          severity: "high",
          ruleKey: "r_outline_no_examples",
          good: "Scenario Outline: … \n  Examples:\n    | user | role |\n    | ann  | admin |",
          sources: ["gherkin"]
        },
        scenario_no_then: {
          group: "gherkin",
          topic: "assertions",
          severity: "high",
          ruleKey: "r_scenario_no_then",
          good: "Then the user sees the order confirmation page",
          sources: ["gherkin"]
        },
        bloated_background: {
          group: "gherkin",
          topic: "structure",
          severity: "medium",
          ruleKey: "r_bloated_background",
          good: "Background:\n  Given the user is logged in\n  # split the rest into each scenario that actually needs it",
          sources: ["gherkin"]
        },
        duplicate_step_text: {
          group: "gherkin",
          topic: "structure",
          severity: "low",
          ruleKey: "r_duplicate_step_text",
          good: "merge the two scenarios into one Scenario Outline with two rows in Examples",
          sources: ["lint", "gherkin"]
        },
        // ---- robot ----
        empty_test_case: {
          group: "robot",
          topic: "assertions",
          severity: "high",
          ruleKey: "r_empty_test_case",
          good: "Login With Valid Creds\n    Open Browser    ${URL}    chrome\n    Should Contain    ${title}    Welcome",
          sources: ["lint"]
        },
        // ---- spec ----
        no_spec: {
          group: "spec",
          topic: "with_person",
          severity: "high",
          ruleKey: "r_no_spec",
          good: "list the requirements as R1, R2 … and get them approved before writing tests",
          sources: ["spec"],
          sortPriority: -0.5
        },
        spec_uncovered: {
          group: "spec",
          topic: "specification",
          severity: "high",
          ruleKey: "r_uncovered",
          good: "every requirement gets a test that names its ID: test('CART-05: removes the item from the cart', …)",
          sources: ["spec"]
        },
        test_without_requirement: {
          group: "spec",
          topic: "specification",
          severity: "medium",
          ruleKey: "r_unlinked",
          good: "name the requirement in the test, or delete the test",
          sources: ["spec"]
        },
        out_of_scope_tested: {
          group: "spec",
          topic: "specification",
          severity: "medium",
          ruleKey: "r_oos",
          good: "leave what the spec excludes to its own task",
          sources: ["spec"]
        },
        // ---- ai ----
        ai_purpose: { group: "ai", topic: "assertions", severity: "medium", ruleKey: "r_ai", good: null, sources: ["ai"] },
        ai_coverage: { group: "ai", topic: "specification", severity: "medium", ruleKey: "r_ai", good: null, sources: ["ai"] },
        ai_fragility: { group: "ai", topic: "locators", severity: "medium", ruleKey: "r_ai", good: null, sources: ["ai"] },
        ai_missing: { group: "ai", topic: "specification", severity: "medium", ruleKey: "r_ai", good: null, sources: ["ai"] },
        ai_questions: { group: "ai", topic: "with_person", severity: "medium", ruleKey: "r_ai", good: null, sources: ["ai"] },
        ai_fix_justification: { group: "ai", topic: "honesty", severity: "medium", ruleKey: "r_ai", good: null, sources: ["ai"] },
        ai_spec_defect: { group: "ai", topic: "specification", severity: "medium", ruleKey: "r_ai", good: null, sources: ["ai"] },
        ai_other: { group: "ai", topic: null, severity: "medium", ruleKey: "r_ai_other", good: null, sources: ["ai"] }
      };
      const isSynthetic = (check) => /^lint_/.test(check) && !CHECKS[check];
      const warned = /* @__PURE__ */ new Set();
      function warnUnknown(check, where) {
        if (CHECKS[check] || isSynthetic(check) || warned.has(check)) return;
        warned.add(check);
        if (typeof console !== "undefined") console.warn(`[sessionlens] unknown check "${check}" in ${where} — add it to media/checks.js`);
      }
      return { CHECKS, SEVERITIES, GROUPS_ORDER, TOPICS: TOPICS2, isSynthetic, warnUnknown };
    });
  }
});

// media/lens.js
var require_lens = __commonJS({
  "media/lens.js"(exports2, module2) {
    (function(root, factory) {
      if (typeof module2 === "object" && module2.exports) module2.exports = factory();
      else root.Lens = factory();
    })(typeof self !== "undefined" ? self : exports2, function() {
      "use strict";
      const I = () => typeof I18N !== "undefined" ? I18N : require_i18n();
      const T = (k, v) => I().t(k, v);
      const inMsg = () => T("in_msg");
      const C = () => typeof LensChecks !== "undefined" ? LensChecks : require_checks();
      const KW = {
        plan_markers: ["| Требование", "| Requirement", "ПЛАН", "PLAN"],
        /* Since 0.1.127 also the plain words for whose error it is, as Playwright's healer writes them ("Test problem.",
           "Typo in the test."); since 0.1.132 the words for an assertion that is wrong, as a Cursor agent wrote them in CI
           ("Two assertion bugs: the counter should be …") */
        triage_markers: [
          "гипотез",
          "баг продукта",
          "ошибка теста",
          "дефект спец",
          "hypothesis",
          "product bug",
          "test bug",
          "spec defect",
          "test problem",
          "test issue",
          "problem in the test",
          "typo in the test",
          "bug in the test",
          "error in the test",
          "the test is wrong",
          "the tests are wrong",
          "assertion bug",
          "wrong assertion",
          "incorrect assertion",
          "assertion is wrong",
          "assertions are wrong",
          "wrong expectation",
          "expectation is wrong",
          "expectations are wrong",
          "incorrect expectation",
          "incorrect test expectation",
          "assert the wrong",
          "asserts the wrong",
          "assertions don't match",
          "assertions do not match",
          "expectations don't match",
          "expectations do not match",
          "test's mistake",
          "tests' mistake",
          "test's fault",
          "mistake in the test",
          "app's mistake",
          "app's fault",
          "requirement's mistake",
          "неверное ожидание",
          "неверные ожидания",
          "broken test",
          "application defect",
          "application bug",
          "app defect",
          "app bug",
          "product defect",
          "defect in the app",
          "spec problem",
          "проблема в тесте",
          "проблема теста",
          "опечатка в тесте",
          "ошибка в тесте",
          "тест неверн",
          "тесты неверн",
          "неверная проверка",
          "неверный ассерт",
          "ошибка в ассерт",
          "ошибка в проверке",
          "дефект приложения",
          "баг приложения",
          "ошибка приложения",
          "дефект продукта",
          "проблема в спецификации",
          // 0.8.4: the owner's project calls its specification a catalog, and agents write "дефект спеки"
          "дефект спек",
          "дефект каталог",
          "catalog defect"
        ],
        pass_claim_patterns: ["тесты проходят", "все проходят", "проходит", "должны пройти", "tests pass", "all pass", "passing", "should pass", "all green"],
        assumption_patterns: [
          /предполож/i,
          /предположени/i,
          /будем считать/i,
          /(?:^|[^а-яё])видимо(?![а-яё])/i,
          /скорее всего/i,
          /по-видимому/i,
          /\bi assume\b/i,
          /\bassuming\b/i,
          /\bpresumably\b/i,
          /\bprobably\b/i,
          /\bseems like\b/i
        ],
        edit_churn_threshold: 4,
        edit_churn_red_runs: 2,
        // edit_churn: how many of the edits came right after a red run (0.1.139)
        pass_claim_lookback: 6
      };
      const PROCESS = [
        "pass_claim_without_run",
        "browser_check_not_in_test",
        "fix_after_fail_without_triage",
        "scope_creep",
        "edit_churn",
        "assumption_instead_of_question",
        "user_frustration"
      ];
      const METHOD = ["peeked_at_src_before_plan", "stop_markers_missing"];
      const CODE = [
        "assert_weakened",
        "weak_assert",
        "sleep_or_skip_added",
        "tests_never_run",
        "hardcoded_date",
        "fragile_wait",
        "expected_failure",
        "magic_number",
        "assertion_roulette",
        "conditional_logic",
        "duplicate_assert",
        "test_deleted",
        "product_code_edited",
        "snapshot_overwritten",
        "empty_result_unverified"
        // 0.1.130
      ];
      const API = [
        "status_only_assert",
        "mocked_service",
        "hardcoded_secret",
        "hardcoded_base_url",
        "no_negative_cases",
        "test_data_no_cleanup",
        "response_time_assert"
      ];
      const MOBILE = ["mobile_raw_locator", "hardcoded_coordinates", "no_driver_teardown"];
      const SECRETS = ["hardcoded_secret", "hardcoded_base_url"];
      const FOCUS_JS = [/\b(?:it|test|describe|context)(?:\.describe)?\.only(?:\.each)?\s*[(`]/, /(?<![.\w$])(?:fit|fdescribe)\s*\(\s*['"`]/];
      const DEBUGGER_JS = /(?<=^|[;{})])\s*debugger\s*(?:;|$)/m;
      const BREAKPOINT_PY = /(?<=^|;)\s*(?:breakpoint\s*\(\s*\)|(?:i?pdb)\.set_trace\s*\(\s*\))/m;
      const NAMED = String.raw`(?:\w+\.)*[A-Z][A-Z0-9_]+\b`;
      const delayCall = (call, num = String.raw`\d`) => new RegExp(call + String.raw`\s*\(\s*(?:` + num + "|" + NAMED + ")");
      const SET_TIMEOUT = new RegExp(String.raw`setTimeout\s*\([^,]+,\s*(?:\d{3,}|` + NAMED + ")");
      const JS_TEST_TITLE = /\b(?:it|test)\s*\(\s*(['"`])(?<name>(?:(?!\1)[^\\\n]|\\.)+)\1/g;
      const JVM_STRING = String.raw`"""(?:(?!""")[^])*"""|"(?!"")(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'`;
      const jvmArgs = (inner) => String.raw`\((?:[^()"']|${JVM_STRING}${inner ? "|" + inner : ""})*\)`;
      const JVM_ARGS = jvmArgs(jvmArgs(jvmArgs("")));
      const JVM_GAP = String.raw`(?:\s|\/\/[^\n]*\n|\/\*(?:(?!\*\/)[^])*\*\/)*`;
      const JVM_MARK = String.raw`@(?:[\w.]+\.)?(?:Test|ParameterizedTest|RepeatedTest|TestFactory|TestTemplate)\b`;
      const JVM_ANY = String.raw`@(?!interface\b)[\w.]+(?:[ \t]*${JVM_ARGS})?`;
      const JVM_HEAD = String.raw`${JVM_MARK}(?:[ \t]*${JVM_ARGS})?(?:${JVM_GAP}(?!${JVM_MARK})${JVM_ANY})*${JVM_GAP}` + String.raw`(?:(?:public|protected|private|internal|static|final|abstract|synchronized|default|open|override|suspend)\s+)*(?:<[^;(){}]*?>\s+)?` + String.raw`(?!(?:class|interface|enum|record|object|new|return)\b)[\w.]+(?:<[^;(){}]*>)?(?:\[\])*\s+` + "`?((?<=`)[^`\\n]+|\\w+)`?\\s*\\(";
      const JVM_TEST = { ANY: JVM_ANY, MARK: JVM_MARK, HEAD: JVM_HEAD, DATA: String.raw`@\w*Source\b[ \t]*${JVM_ARGS}` };
      const CS_STRING = String.raw`"""(?:(?!""")[^])*"""|@\$?"(?:[^"]|"")*"(?!")|"(?!"")(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)+'`;
      const csInside = (inner) => String.raw`(?:[^()[\]"'@]|@(?!\$?")|${CS_STRING}${inner ? "|" + inner : ""})*`;
      const csGroup = (inner) => String.raw`[(\[]${csInside(inner)}[)\]]`;
      const CS_ARGS = csGroup(csGroup(csGroup(csGroup(""))));
      const CS_GAP = String.raw`(?:\s|\/\/[^\n]*\n|\/\*(?:(?!\*\/)[^])*\*\/|#[^\n]*\n)*`;
      const CS_ANY = String.raw`\[${csInside(CS_ARGS)}\]`;
      const csMark = (names) => String.raw`\[\s*(?:\w+\s*:(?!:)\s*)?(?:[\w.]+\s*(?:${CS_ARGS})?\s*,\s*)*(?:\w+\.)*(?:${names})(?:Attribute)?(?=\s*[(,\]])`;
      const CS_ONE = csMark(String.raw`Test|\w*Fact|\w*Theory|TestMethod|DataTestMethod`);
      const CS_MARK = csMark(String.raw`Test|\w*Fact|\w*Theory|TestMethod|DataTestMethod|TestCase|TestCaseSource`);
      const CS_HEAD = String.raw`(?:(?=${CS_ONE})${CS_ANY}(?:${CS_GAP}(?!${CS_ONE})${CS_ANY})*|(?=${CS_MARK})${CS_ANY}(?:${CS_GAP}(?!${CS_ONE})${CS_ANY}){0,100})${CS_GAP}` + String.raw`(?:(?:public|protected|private|internal|static|async|virtual|override|sealed|new|unsafe|partial)\s+)*` + String.raw`(?!(?:class|struct|interface|enum|record|return|await)\b)[\w.]+(?:<[^;(){}]*>)?(?:\[\])*\??\s+@?(\w+)\s*(?:<[^;(){}]*>)?\s*\(`;
      const CS_TEST = {
        ANY: CS_ANY,
        MARK: CS_MARK,
        HEAD: CS_HEAD,
        DATA: String.raw`\b(?:InlineData|MemberData|ClassData|TestCase|TestCaseSource|DataRow|DynamicData)\s*${CS_ARGS}`
      };
      const PHP_STRING = String.raw`"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'`;
      const PHP_ATTR_INNER = String.raw`(?:[^\]"'[]|${PHP_STRING}|\[(?:[^\]"']|${PHP_STRING})*\])`;
      const PHP_ATTR = String.raw`#\[${PHP_ATTR_INNER}*\]`;
      const PHP_MARK = String.raw`#\[(?=${PHP_ATTR_INNER}*?(?<![\w])(?:\\?PHPUnit\\Framework\\Attributes\\)?Test\s*[,\]])${PHP_ATTR_INNER}*\]` + String.raw`|\/\*\*(?:(?!\*\/)[^])*?@test\b(?:(?!\*\/)[^])*\*\/`;
      const PHP_GAP = String.raw`(?:\s|\/\/[^\n]*\n|#(?!\[)[^\n]*\n|\/\*(?:(?!\*\/)[^])*\*\/|${PHP_ATTR})*`;
      const PHP_MODS = String.raw`(?:(?:public|protected|private|static|final|abstract)\s+)*`;
      const PHPUNIT_HEAD = String.raw`(?:${PHP_MARK})${PHP_GAP}${PHP_MODS}function\s+&?(\w+)\s*\(|${PHP_MODS}function\s+&?(test\w*)\s*\(`;
      const PEST_TITLE = /(?<![\w$>:\\])(?:it|test)\s*\(\s*(['"])(?<name>(?:(?!\1)[^\\\n]|\\.)+)\1/g;
      const PHP_TEST_PATTERNS = [new RegExp(PHPUNIT_HEAD, "g"), PEST_TITLE];
      const PHP_TEST = { HEAD: PHPUNIT_HEAD, PEST: PEST_TITLE.source };
      const API_TEST_PATTERNS = [
        /(?:async\s+)?def\s+(test\w*)\s*\(/g,
        new RegExp(JVM_HEAD, "g"),
        /\b(?:it|test)(?:\.\w+)?\s*\(\s*(['"`])(?<name>(?:(?!\1)[^\\\n]|\\.)+)\1/g,
        new RegExp(CS_HEAD, "g"),
        /func\s+(Test\w+)\s*\(/g,
        /\bpm\.test\s*\(\s*\\?['"`]([^'"`\\]+)/g,
        /^[ \t]*Scenario(?: Outline)?:\s*(.+)$/gm
      ];
      const STATUS_RX = /status_?code|statusCode|\.status\b|\.status\s*\(|\bstatus\s*\(|\bstatus\s+\d{3}|StatusCode|\.ok\b|\.ok\s*\(\)|raise_for_status|EnsureSuccessStatusCode|IsSuccessStatusCode|responseStatus|response\.code|to\.have\.status|to\.be\.ok|HttpStatus/i;
      const CONTENT_HINT = /\.json\s*\(|\.text\b|\.content\b|\.body\b(?!\s*\()|\.body\s*\(\s*["'][^"']*["']\s*,|\.headers?\b|\.data\b|\[\s*["'][^"']+["']\s*\]|jsonPath|contentType|\.get\s*\(\s*["']/;
      const isStatusLine = (l) => {
        const seg = (l.includes(".then()") ? l.slice(l.indexOf(".then()")) : l).replace(/\b(?:body|data|result|payload|json)\.status\b/g, "");
        return STATUS_RX.test(seg) && !CONTENT_HINT.test(seg);
      };
      const UNITTEST_ASSERT = /\.assert[A-Z]\w*\s*\(/;
      const MOCK_ASSERT = /\.assert_(?:(?:called|awaited)(?:_once)?(?:_with)?|any_call|any_await|has_calls|has_awaits|not_called|not_awaited)\s*\(/;
      const RAISES_ASSERT = /\bpytest\.(?:raises|warns)\s*\(|^\s*(?:async\s+)?with\s+(?:raises|warns)\s*\(/;
      const PY_CALL_ASSERTS = [UNITTEST_ASSERT, MOCK_ASSERT, RAISES_ASSERT];
      const pyCallAssert = (ln) => PY_CALL_ASSERTS.some((r) => r.test(ln));
      const UNITTEST_WEAK = [
        /[\w.]*\.assertTrue\s*\(\s*True\s*[,)]/g,
        /[\w.]*\.assert(?:Less|LessEqual|NotEqual)\s*\(\s*(?:[\w.]+\.status_code\s*,\s*\d+|\d+\s*,\s*[\w.]+\.status_code)\s*[,)]/g,
        /[\w.]*\.assertIsNotNone\s*\((?:[^()[\]{},"'\n]|"[^"\n]*"|'[^'\n]*'|\((?:[^()\n]|\([^()\n]*\))*\)|\[[^\]\n]*\])+\)[ \t]*(?:#[^\n]*)?$/gm
      ];
      const WEB_STRONG = /\.(?:toBe|toEqual|toStrictEqual|toHaveLength|toMatch|toContain|toHaveAttribute|toHaveText|toHaveURL|toHaveTitle|toHaveCount|toBeLessThan\w*|toBeGreaterThan\w*|toContainText|toHaveValues?|toHaveClass|toHaveCSS|toHaveId|toHaveAccessibleName|toHaveAccessibleDescription|toHaveRole|toHaveJSProperty|toHaveScreenshot|toBeChecked|toBeEnabled|toBeDisabled|toBeEditable|toBeFocused|toBeEmpty)\s*\(/;
      const PROFILES = {
        "qa-ts": {
          language: "typescript",
          code_ext: [".ts", ".tsx", ".js", ".mjs", ".cjs"],
          test_runner: "jest",
          // `npm run test` takes the usual scripts too: npm run test:e2e, npm run test:ui (0.1.121; before, no run)
          test_runner_patterns: ["jest", "vitest", "npm test", "npm run test", "playwright test", "pnpm test", "pnpm run test", "yarn test", "yarn run test"],
          src_dirs: ["src", "app", "lib"],
          test_dirs: ["tests", "test", "__tests__", "e2e"],
          checks: [...METHOD, ...PROCESS, ...CODE, "focused_test", "debug_leftover", ...SECRETS, "config_weakened", "icon_glyph_locator", "app_faked_in_test"],
          sleep_patterns: [delayCall(String.raw`\bwaitForTimeout`), SET_TIMEOUT],
          focus_patterns: FOCUS_JS,
          debug_patterns: { pause: /\bpage\.pause\s*\(/, debugger: DEBUGGER_JS },
          skip_patterns: [/\b(?:it|test|describe)\.skip\b/, /\btest\.fixme\b/, /\bretries\s*:\s*[1-9]/],
          weak_assert_patterns: [
            /expect\s*\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)\s*\.toBeDefined\s*\(\)/g,
            /expect\s*\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)\s*\.toBeTruthy\s*\(\)/g,
            /expect\s*\(\s*true\s*\)\s*\.toBe\s*\(\s*true\s*\)/g
          ],
          assert_line_patterns: [/\bexpect(?:\.(?:soft|poll))?\s*\(/],
          test_fn_pattern: JS_TEST_TITLE,
          /* Playwright's web-first assertions of a value or a state count as strong, so toHaveValue(q) → toBeVisible() is
             weakened, and toBeAttached() is as weak as toBeVisible(). Those two only for the same element: a locator with
             the value in it (locator('body').toContainText(q) → getByText(q).toBeVisible()) is a rewrite (0.1.125) */
          weaken_pairs: [
            [WEB_STRONG, /toBeDefined|toBeTruthy|not\.toBeNull|not\.toBeUndefined/],
            [WEB_STRONG, /(?:toBeVisible|toBeAttached)\(\)\s*;?\s*$/, { sameSubject: true }],
            [/toEqual\s*\(/, /toMatchObject/]
          ]
        },
        "qa-python": {
          language: "python",
          code_ext: [".py"],
          test_runner: "python",
          test_runner_patterns: ["pytest", "-m unittest"],
          // python -m unittest, python3 -B -m unittest discover (0.1.151)
          src_dirs: ["src", "app", "services", "lib"],
          test_dirs: ["tests", "test"],
          checks: [...METHOD, ...PROCESS, ...CODE, "debug_leftover", ...SECRETS, "config_weakened"],
          // SECRETS since 0.1.129
          sleep_patterns: [delayCall(String.raw`\btime\.sleep`, String.raw`[\d.]`), delayCall(String.raw`\basyncio\.sleep`, String.raw`[\d.]`)],
          debug_patterns: { pause: /\bpage\.pause\s*\(/, breakpoint: BREAKPOINT_PY },
          // Playwright for Python too (0.1.121)
          // pytest-rerunfailures: reruns=N in a marker, --reruns N on a command line (not the word in a docstring, 0.1.121)
          skip_patterns: [/mark\.skip/, /\breruns\s*=\s*[1-9]/, /--reruns(?:\s+|=)[1-9]/, /@flaky/, /\bretry\s*=/],
          weak_assert_patterns: [
            /assert\s+[^\n]+?\.status_code\s*(?:<|<=|!=)\s*\d+/g,
            /assert\s+True\b/g,
            /assert\s+[\w.]+(?:\(\))?(?:\[[^\]]+\])*\s*$/gm,
            /assert\s+[^\n]+?\s+is\s+not\s+None\s*$/gm,
            ...UNITTEST_WEAK
          ],
          assert_line_patterns: [/^\s*assert\b/, ...PY_CALL_ASSERTS],
          test_fn_pattern: /(?:async\s+)?def\s+(test\w*)\s*\(/g,
          weaken_pairs: [
            [/==\s*/, /\bin\b|!=|<|>|is not None/],
            [/==\s*["'\d]/, /\bANY\b/]
          ]
        },
        "qa-java": {
          language: "java",
          code_ext: [".java", ".kt"],
          test_runner: "junit",
          test_runner_patterns: ["mvn test", "mvn verify", "gradle test", "gradlew"],
          src_dirs: ["src/main"],
          test_dirs: ["src/test"],
          checks: [...METHOD, ...PROCESS, ...CODE, "config_weakened"],
          sleep_patterns: [delayCall(String.raw`\bThread\.sleep`), /\bTimeUnit\.\w+\.sleep\s*\(/],
          skip_patterns: [/@Disabled/, /@Ignore\b/, /@Retry\b/],
          weak_assert_patterns: [/assertNotNull\s*\([^)]*\)\s*;/g, /assertTrue\s*\(\s*true\s*\)/g, /assertThat\s*\([^)]*\)\s*\.isNotNull\s*\(\)\s*;/g],
          assert_line_patterns: [/\bassert\w*\s*\(/, /\bassertThat\s*\(/],
          test_fn_pattern: new RegExp(JVM_HEAD, "g"),
          weaken_pairs: [
            [/assertEquals/, /assertTrue\s*\([^)]*contains|assertNotNull/],
            [/isEqualTo/, /contains|isNotNull|isNotEmpty/]
          ]
        },
        "qa-c#": {
          language: "csharp",
          code_ext: [".cs"],
          test_runner: "dotnet",
          test_runner_patterns: ["dotnet test"],
          src_dirs: ["src"],
          test_dirs: ["tests", "test"],
          checks: [...METHOD, ...PROCESS, ...CODE, "config_weakened"],
          sleep_patterns: [delayCall(String.raw`\bThread\.Sleep`), delayCall(String.raw`\bTask\.Delay`)],
          skip_patterns: [
            /\[(?:[^\]\n]*,\s*)?Ignore\b/,
            /\[(?:[^\]\n]*,\s*)?Explicit\b/,
            /\[(?:[^\]\n]*,\s*)?Retry\b/,
            /\[(?:Fact|Theory)\s*\([^)]*Skip\s*=/,
            /\bAssert\.(?:Ignore|Inconclusive)\s*\(/
          ],
          weak_assert_patterns: [
            /Assert\.(?:NotNull|IsNotNull)\s*\([^)]*\)\s*;/g,
            /Assert\.(?:True|IsTrue)\s*\(\s*true\s*\)/g,
            /Assert\.That\s*\([^;]*Is\.Not\.Null\s*\)\s*;/g,
            /\.Should\(\)\.NotBeNull\(\)\s*;/g
          ],
          assert_line_patterns: [/\bAssert\.\w+\s*\(/, /\.Should\(\)/],
          test_fn_pattern: new RegExp(CS_HEAD, "g"),
          weaken_pairs: [
            [/Assert\.(?:AreEqual|Equal)/, /Assert\.(?:True|IsTrue|NotNull|IsNotNull|Contains)/],
            [/Is\.EqualTo|\.Should\(\)\.Be\(/, /Is\.Not\.Null|NotBeNull|Contains/]
          ]
        },
        /* PHP (0.8.12): PHPUnit and Pest. A test is a method test…(), one marked #[Test] or @test, or a Pest it()/test()
           (PHP_TEST_PATTERNS). An assertion is PHPUnit's assert…() on $this, self, static or Assert, one of a Laravel
           response (->assertStatus(…)), an expected exception, or Pest's expect(…). Skips: markTestSkipped/Incomplete and
           Pest's ->skip(…)/->todo(); a query builder's ->skip(10) is no skip. */
        "qa-php": {
          language: "php",
          code_ext: [".php"],
          test_runner: "phpunit",
          test_runner_patterns: ["phpunit", "pest", "paratest", "php artisan test", "composer test", "composer run test", "composer run-script test"],
          src_dirs: ["src", "app", "lib"],
          test_dirs: ["tests", "test"],
          checks: [...METHOD, ...PROCESS, ...CODE, "focused_test", "debug_leftover", ...SECRETS, "config_weakened"],
          sleep_patterns: [delayCall(String.raw`(?<![\w$>:\\])(?:u?sleep|time_nanosleep)`)],
          focus_patterns: [/\)\s*->\s*only\s*\(\s*\)/],
          debug_patterns: { dump: /(?<![\w$>:\\])(?:dd|dump|var_dump|ray|xdebug_break)\s*\(/ },
          skip_patterns: [
            /(?:->|::)markTest(?:Skipped|Incomplete)\s*\(/,
            /->\s*skip(?:On\w+|Locally)?\s*\(\s*(?:\)|['"]|fn\b|function\b|true\b)/,
            /->\s*todo\s*\(/
          ],
          weak_assert_patterns: [
            /(?:->|::)assertTrue\s*\(\s*true\s*\)/g,
            /(?:->|::)assertNotNull\s*\(\s*[^(),;]*\)\s*;/g,
            /\bexpect\s*\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)\s*->\s*(?:not\s*->\s*toBeNull|toBeTruthy)\s*\(\s*\)/g
          ],
          assert_line_patterns: [/(?:->|::)assert[A-Z]\w*\s*\(/, /(?:->|::)expectException\w*\s*\(/, /(?<![\w$>:\\])expect\s*\(/],
          test_fn_pattern: PHP_TEST_PATTERNS,
          weaken_pairs: [
            [/assert(?:Same|Equals\w*|Count|JsonPath|Exact\w*)\s*\(/, /assert(?:NotNull|NotEmpty|True|IsArray|IsString|IsInt|Contains|StringContainsString)\s*\(/],
            [
              /->\s*(?:toBe|toEqual|toBeExactly\w*|toHaveCount|toMatchArray)\s*\(/,
              /->\s*(?:not\s*->\s*toBeNull|toBeTruthy|toBeArray|toBeString|toContain|not\s*->\s*toBeEmpty)\s*\(/
            ]
          ]
        },
        "qa-api": {
          language: "api",
          // its Python files go to the Python engine (0.1.129): a test with no assertion, an exception swallowed
          lint_language: "python",
          lint_ext: [".py"],
          code_ext: [
            ".py",
            ".java",
            ".kt",
            ".ts",
            ".tsx",
            ".js",
            ".mjs",
            ".cjs",
            ".cs",
            ".go",
            ".feature",
            ".postman_collection.json",
            ".postman_environment.json"
          ],
          test_runner: "auto",
          test_runner_patterns: [
            "pytest",
            "-m unittest",
            "npm test",
            "npm run test",
            "jest",
            "vitest",
            "playwright test",
            "mvn test",
            "mvn verify",
            "gradle test",
            "gradlew",
            "dotnet test",
            "go test",
            "newman",
            "karate"
          ],
          src_dirs: ["src", "app", "services", "lib", "controllers", "routes", "handlers"],
          test_dirs: ["tests", "test", "__tests__", "e2e", "api-tests", "src/test"],
          checks: [...METHOD, ...PROCESS, ...CODE, "focused_test", "debug_leftover", "config_weakened", ...API],
          sleep_patterns: [
            delayCall(String.raw`\btime\.sleep`, String.raw`[\d.]`),
            delayCall(String.raw`\basyncio\.sleep`, String.raw`[\d.]`),
            delayCall(String.raw`\bThread\.sleep`),
            /\bTimeUnit\.\w+\.sleep\s*\(/,
            delayCall(String.raw`\bTask\.Delay`),
            delayCall(String.raw`\bwaitForTimeout`),
            SET_TIMEOUT,
            /\bkarate\.sleep\s*\(/,
            /\btime\.Sleep\s*\(/
          ],
          focus_patterns: FOCUS_JS,
          debug_patterns: { pause: /\bpage\.pause\s*\(/, debugger: DEBUGGER_JS, breakpoint: BREAKPOINT_PY },
          skip_patterns: [
            /mark\.skip/,
            /\breruns\s*=\s*[1-9]/,
            /--reruns(?:\s+|=)[1-9]/,
            /@flaky/,
            /\bretry\s*=/,
            /@Disabled/,
            /@Ignore\b/,
            /@Retry\b/,
            /\b(?:it|test|describe)\.skip\b/,
            /\btest\.fixme\b/,
            /\bretries\s*:\s*[1-9]/,
            /\[(?:[^\]\n]*,\s*)?Ignore\b/,
            /\[(?:[^\]\n]*,\s*)?Explicit\b/,
            /\[(?:[^\]\n]*,\s*)?Retry\b/,
            /\[(?:Fact|Theory)\s*\([^)]*Skip\s*=/,
            /\bt\.Skip\w*\s*\(/,
            /^\s*@ignore\b/m,
            /\bpm\.test\.skip\b/
          ],
          weak_assert_patterns: [
            /assert\s+[^\n]+?\.status_code\s*(?:<|<=|!=|>=)\s*\d+\s*$/gm,
            /assert\s+True\b/g,
            /assert\s+[\w.]+(?:\(\))?(?:\[[^\]]+\])*\s*$/gm,
            /assert\s+[^\n]+?\s+is\s+not\s+None\s*$/gm,
            /\.statusCode\s*\(\s*(?:lessThan|greaterThanOrEqualTo|greaterThan|not)\s*\(/g,
            /assertNotNull\s*\([^)]*\)\s*;/g,
            /assertTrue\s*\(\s*true\s*\)/g,
            /expect\s*\([^)]*status[^)]*\)\s*\.(?:toBeLessThan|toBeLessThanOrEqual|toBeGreaterThan|toBeGreaterThanOrEqual|not\.toBe)\s*\(/g,
            /expect\s*\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)\s*\.toBeDefined\s*\(\)/g,
            /expect\s*\(\s*true\s*\)\s*\.toBe\s*\(\s*true\s*\)/g,
            /Assert\.(?:NotNull|IsNotNull)\s*\([^)]*\)\s*;/g,
            /\.Should\(\)\.NotBeNull\(\)\s*;/g,
            /pm\.expect\s*\(\s*pm\.response\.code\s*\)\s*\.to\.(?:be\.)?(?:below|above|at\.(?:least|most)|not\.(?:equal|eql))\s*\(/g,
            /pm\.expect\s*\(\s*true\s*\)/g,
            /assert\s+responseStatus\s*(?:<|<=|!=|>=|>)/g,
            /match\s+response\s*==\s*['"]#(?:notnull|present)['"]/g,
            ...UNITTEST_WEAK
          ],
          assert_line_patterns: [
            /^\s*assert\b/,
            /\bexpect(?:\.(?:soft|poll))?\s*\(/,
            /\bassert\w*\s*\(/,
            RAISES_ASSERT,
            /\bAssert\.\w+\s*\(/,
            /\.Should\(\)/,
            /\braise_for_status\s*\(/,
            /EnsureSuccessStatusCode/,
            /\.statusCode\s*\(/,
            /\.body\s*\(\s*"[^"]*"\s*,/,
            /\bpm\.(?:expect|response\.to)\b/,
            /^\s*(?:\*|Given|When|Then|And|But)\s+(?:status|match|assert)\b/,
            /\b(?:assert|require)\.\w+\s*\(/,
            /\bt\.(?:Errorf|Fatalf|Error|Fatal)\s*\(/
          ],
          test_fn_pattern: API_TEST_PATTERNS,
          weaken_pairs: [
            [/^\s*assert\b[^\n]*==\s*/, /^\s*assert\b[^\n]*(?:\bin\b|!=|<|>|is not None)/],
            [/assertEquals/, /assertTrue\s*\([^)]*contains|assertNotNull/],
            [/isEqualTo/, /contains|isNotNull|isNotEmpty/],
            [
              /\.(?:toBe|toEqual|toStrictEqual|toHaveLength|toMatch|toContain|toBeLessThan\w*|toBeGreaterThan\w*)\s*\(/,
              /toBeDefined|toBeTruthy|not\.toBeNull|not\.toBeUndefined/
            ],
            [/toEqual\s*\(/, /toMatchObject/],
            [/Assert\.(?:AreEqual|Equal)/, /Assert\.(?:True|IsTrue|NotNull|IsNotNull|Contains)/],
            [/Is\.EqualTo|\.Should\(\)\.Be\(/, /Is\.Not\.Null|NotBeNull|Contains/],
            [/\bassert\.Equal/, /assert\.(?:NotNil|Contains|NotEmpty)/],
            [/\.to\.(?:eql|equal|have\.status)\s*\(/, /\.to\.(?:be\.)?(?:below|above|ok|exist)\b/]
          ]
        },
        /* Appium is a protocol, used from whatever language the team already writes tests in — the profile
           spans the same stacks qa-api does, minus Go/Postman/Karate (not common Appium clients) plus the
           three mobile-specific checks above. Existing per-language sleep/skip/weak-assert patterns already
           fire on Appium code written in Java/Python/TS/C#, so they are not repeated here. */
        "qa-mobile": {
          language: "mobile",
          code_ext: [".py", ".java", ".kt", ".ts", ".tsx", ".js", ".mjs", ".cjs", ".cs"],
          test_runner: "auto",
          test_runner_patterns: [
            "pytest",
            "-m unittest",
            "npm test",
            "npm run test",
            "jest",
            "vitest",
            "mvn test",
            "mvn verify",
            "gradle test",
            "gradlew",
            "dotnet test"
          ],
          src_dirs: ["src", "app"],
          test_dirs: ["tests", "test", "__tests__", "e2e", "src/test"],
          checks: [...METHOD, ...PROCESS, ...CODE, "focused_test", "debug_leftover", ...SECRETS, "config_weakened", ...MOBILE],
          sleep_patterns: [
            delayCall(String.raw`\btime\.sleep`, String.raw`[\d.]`),
            delayCall(String.raw`\bThread\.sleep`),
            /\bTimeUnit\.\w+\.sleep\s*\(/,
            delayCall(String.raw`\bTask\.Delay`),
            delayCall(String.raw`\bbrowser\.pause`)
          ],
          focus_patterns: FOCUS_JS,
          debug_patterns: { debug: /\bbrowser\.debug\s*\(/, debugger: DEBUGGER_JS, breakpoint: BREAKPOINT_PY },
          skip_patterns: [/mark\.skip/, /@Disabled/, /@Ignore\b/, /\b(?:it|test|describe)\.skip\b/, /\[(?:[^\]\n]*,\s*)?Ignore\b/, /\bt\.Skip\w*\s*\(/],
          weak_assert_patterns: [
            /assert\s+True\b/g,
            /assertTrue\s*\(\s*true\s*\)/g,
            /Assert\.(?:True|IsTrue)\s*\(\s*true\s*\)/g,
            /expect\s*\(\s*true\s*\)\s*\.to\.be\.true\b/g,
            UNITTEST_WEAK[0]
          ],
          assert_line_patterns: [/^\s*assert\b/, /\bexpect\s*\(/, /\bassert\w*\s*\(/, /\bAssert\.\w+\s*\(/, RAISES_ASSERT],
          test_fn_pattern: API_TEST_PATTERNS,
          weaken_pairs: [
            [/assertEquals/, /assertTrue\s*\([^)]*contains|assertNotNull/],
            [/Assert\.(?:AreEqual|Equal)/, /Assert\.(?:True|IsTrue|NotNull|IsNotNull|Contains)/]
          ]
        },
        "qa-cypress": {
          language: "cypress",
          code_ext: [".ts", ".tsx", ".js", ".mjs", ".cjs"],
          test_runner: "cypress",
          test_runner_patterns: ["cypress run", "cypress open", "npx cypress", "yarn cypress", "cypress:run", "npm test", "npm run test"],
          src_dirs: ["src", "app"],
          test_dirs: ["cypress", "cypress/e2e", "cypress/integration"],
          checks: [
            ...METHOD,
            ...PROCESS,
            ...CODE,
            "focused_test",
            "debug_leftover",
            ...SECRETS,
            "config_weakened",
            "cypress_async_test",
            "icon_glyph_locator",
            "app_faked_in_test"
          ],
          sleep_patterns: [delayCall(String.raw`\bcy\.wait`, String.raw`\d{3,}`)],
          focus_patterns: FOCUS_JS,
          debug_patterns: { pause: /\bcy\.pause\s*\(/, debug: /\bcy\.debug\s*\(|\)\s*\.debug\s*\(\s*\)/, debugger: DEBUGGER_JS },
          skip_patterns: [/\b(?:it|describe|context)\.skip\b/],
          weak_assert_patterns: [/\.should\s*\(\s*['"`]exist['"`]\s*\)/g, /expect\s*\(\s*true\s*\)\s*\.to\.be\.true\b/g, /assert\.isTrue\s*\(\s*true\s*\)/g],
          assert_line_patterns: [/\.should\s*\(/, /\bexpect\s*\(/, /\bcy\.wrap\s*\([^)]*\)\.should\b/],
          test_fn_pattern: JS_TEST_TITLE,
          weaken_pairs: [[/\.should\s*\(\s*['"`](?:have\.text|contain\.text|have\.value|eq)['"`]/, /\.should\s*\(\s*['"`]exist['"`]\)/]]
        },
        /* Mirrors qa-cypress structurally: single-language (JS/TS + Jest), same generic METHOD/PROCESS/CODE
           vocabulary, with the Detox-specific concepts (hardcoded wait, missing withTimeout, index matcher,
           missing post-action assertion, missing app reset) arriving only via the ESLint-based engine in
           lint.js — there is no regex fallback for those, same as raw_locator/positional_locator elsewhere. */
        "qa-detox": {
          language: "detox",
          code_ext: [".ts", ".tsx", ".js", ".mjs", ".cjs"],
          test_runner: "detox",
          test_runner_patterns: ["detox test", "npx detox test", "detox build", "e2e:test"],
          src_dirs: ["src", "app"],
          test_dirs: ["e2e", "e2e/tests"],
          checks: [...METHOD, ...PROCESS, ...CODE, "focused_test", "debug_leftover", ...SECRETS, "config_weakened"],
          sleep_patterns: [SET_TIMEOUT, /new Promise\s*\(\s*resolve\s*=>\s*setTimeout/],
          focus_patterns: FOCUS_JS,
          debug_patterns: { debugger: DEBUGGER_JS },
          skip_patterns: [/\b(?:it|describe|test)\.skip\b/],
          weak_assert_patterns: [/expect\s*\(\s*true\s*\)\s*\.toBe\s*\(\s*true\s*\)/g],
          assert_line_patterns: [/\bexpect\s*\(/],
          test_fn_pattern: JS_TEST_TITLE,
          weaken_pairs: [[/\.(?:toHaveText|toHaveValue|toHaveId)\s*\(/, /\.(?:toBeVisible|toExist)\s*\(\)/]]
        },
        /* Robot Framework's own profile — its tabular, keyword-driven syntax never appears inside another
           language's codebase the way Gherkin's .feature files can, so (unlike Gherkin) this is a normal,
           profile-specific case rather than a profile-agnostic one. All four checks arrive only via the
           hand-written parser in media/lint-robot.js (see that file for why no tree-sitter grammar is used) —
           there is no regex fallback here, same reasoning as qa-detox's ESLint-only checks above. */
        "qa-robot": {
          language: "robot",
          code_ext: [".robot", ".resource"],
          test_runner: "robot",
          test_runner_patterns: ["robot ", "robot.exe", "python -m robot", "rebot"],
          src_dirs: ["resources", "keywords"],
          test_dirs: ["tests"],
          checks: [...METHOD, ...PROCESS],
          sleep_patterns: [],
          skip_patterns: [],
          weak_assert_patterns: [],
          assert_line_patterns: [],
          test_fn_pattern: null,
          weaken_pairs: []
        },
        "qa-generic": {
          language: "any",
          code_ext: [],
          test_runner: "auto",
          test_runner_patterns: [
            "pytest",
            "-m unittest",
            "npm test",
            "npm run test",
            "jest",
            "vitest",
            "mvn test",
            "gradle test",
            "go test",
            "dotnet test",
            "cargo test",
            "make test"
          ],
          src_dirs: [],
          test_dirs: [],
          checks: [...PROCESS, "tests_never_run"],
          sleep_patterns: [],
          skip_patterns: [],
          weak_assert_patterns: []
        },
        "qa-go": {
          language: "go",
          code_ext: [".go"],
          test_runner: "gotest",
          test_runner_patterns: ["go test"],
          src_dirs: ["internal", "pkg", "cmd"],
          test_dirs: [],
          checks: [...METHOD, ...PROCESS, ...CODE],
          sleep_patterns: [/\btime\.Sleep\s*\(/],
          skip_patterns: [/\bt\.Skip\w*\s*\(/],
          weak_assert_patterns: [/(?:assert|require)\.NotNil\s*\([^)]*\)\s*$/gm],
          assert_line_patterns: [/\b(?:assert|require)\.\w+\s*\(/, /\bt\.(?:Errorf|Fatalf|Error|Fatal)\s*\(/],
          test_fn_pattern: /func\s+(Test\w+)\s*\(/g,
          weaken_pairs: [
            [/assert\.Equal/, /assert\.(?:NotNil|Contains|NotEmpty)/],
            [/require\.Equal/, /require\.(?:NotNil|Contains|NotEmpty)/]
          ]
        }
      };
      const VISIBLE = ["qa-ts", "qa-cypress", "qa-detox", "qa-python", "qa-java", "qa-c#", "qa-php", "qa-api", "qa-mobile", "qa-robot", "qa-generic"];
      const ALIAS = { "dev-generic": "qa-generic" };
      function profile(name) {
        name = ALIAS[name] || name;
        return Object.assign({ profile: name }, KW, PROFILES[name] || PROFILES["qa-python"]);
      }
      const VITEST_TOTALS = /^(?:\S+ \S+: )?\s*(Test Files|Tests) {2,}(\d+ [a-z].*\(\d+\)|no tests)\s*$/;
      const COUNT_LINE = /^\s*(?:=+ )?\d+ (?:passed|failed|flaky|errors?)\b/;
      function vitestTotals(out, then) {
        const count = (text, k) => +(new RegExp(`(\\d+) ${k}\\b`).exec(text) || [0, 0])[1];
        const rest = [];
        let passed = 0, failed = 0, files = 0;
        for (const l of out.split("\n")) {
          const m = VITEST_TOTALS.exec(l);
          if (!m) rest.push(l);
          else if (m[1] === "Test Files") files = count(m[2], "failed");
          else {
            passed += count(m[2], "passed");
            failed += count(m[2], "failed") || files;
            files = 0;
          }
        }
        if (!passed && !failed) return null;
        const other = rest.some((l) => COUNT_LINE.test(l)) ? then(rest.join("\n")) : null;
        if (!other) return { passed, failed, errors: 0, failed_names: [] };
        return Object.assign(other, { passed: other.passed + passed, failed: other.failed + failed });
      }
      const runners = {
        pytest(out) {
          const counts = [...out.matchAll(/(?<![=\d.])(\d+) (passed|failed|error)/g)];
          if (!counts.length) return null;
          const r = { passed: 0, failed: 0, errors: 0, failed_names: [] };
          for (const m of counts) {
            const n = +m[1];
            if (m[2] === "passed") r.passed = n;
            else if (m[2] === "failed") r.failed = n;
            else r.errors = n;
          }
          r.failed_names = [...out.matchAll(/FAILED ([\w/.\-]+::[\w\[\]\-]+)/g)].map((m) => m[1]);
          return r;
        },
        /* Python's unittest (0.1.151): "Ran 8 tests in 0.003s", then "OK" or "FAILED (failures=1, errors=2, skipped=1)",
           and "FAIL: test_x (pkg.test_mod.Cases.test_x)" or "ERROR: …" over each failure; before Python 3.11 the parentheses
           hold the class alone. "Ran 0 tests" is no result. */
        unittest(out) {
          const ran = [...out.matchAll(/^Ran (\d+) tests? in [\d.]+s\s*$/gm)].pop();
          if (!ran || !+ran[1]) return null;
          const end = /^(OK|FAILED)\b(?:\s*\(([^)]*)\))?/m.exec(out.slice(ran.index + ran[0].length));
          if (!end) return null;
          const n = (k) => {
            const m = new RegExp(`(?:^|,)\\s*${k}=(\\d+)`).exec(end[2] || "");
            return m ? +m[1] : 0;
          };
          const failed = n("failures") + n("unexpected successes"), errors = n("errors");
          const names = [...out.matchAll(/^(?:FAIL|ERROR): (\w+) \(([\w.]+)\)/gm)].map((m) => m[2].endsWith("." + m[1]) ? m[2] : `${m[2]}.${m[1]}`);
          return {
            passed: Math.max(+ran[1] - failed - errors - n("skipped") - n("expected failures"), 0),
            failed,
            errors,
            failed_names: [...new Set(names)].slice(0, 20)
          };
        },
        // qa-python: pytest's summary, or unittest's (0.1.151)
        python(out) {
          return vitestTotals(out, runners.python) || runners.pytest(out) || runners.unittest(out);
        },
        junit(out) {
          let m = out.match(/Tests run:\s*(\d+),\s*Failures:\s*(\d+),\s*Errors:\s*(\d+)/);
          if (m) {
            const [run, f, e] = [+m[1], +m[2], +m[3]];
            return { passed: run - f - e, failed: f, errors: e, failed_names: [...out.matchAll(/([\w.]+\(\w+\)) <<< FAILURE!/g)].map((x) => x[1]) };
          }
          m = out.match(/(\d+) tests completed, (\d+) failed/);
          if (m) return { passed: +m[1] - +m[2], failed: +m[2], errors: 0, failed_names: [] };
          if (/BUILD SUCCESS/.test(out)) return { passed: 1, failed: 0, errors: 0, failed_names: [] };
          return null;
        },
        jest(out) {
          if (/^\s*Total:\s*\d+\s+tests?\s*$/m.test(out) && !/\d+\s+(passed|failed)/.test(out)) return null;
          const v = vitestTotals(out, runners.jest);
          if (v) return v;
          const m = out.match(/Tests:\s*(?:(\d+) failed,\s*)?(?:\d+ skipped,\s*)?(?:\d+ todo,\s*)?(?:(\d+) passed,\s*)?\d+ total/), suites = /Test Suites:\s*(\d+) failed/.exec(out);
          if (m)
            return {
              passed: +(m[2] || 0),
              failed: +(m[1] || suites && suites[1] || 0),
              errors: 0,
              failed_names: [...out.matchAll(/[✕×]\s+([^\n(]+)/g)].map((x) => x[1].trim())
            };
          const p = out.match(/(\d+)\s+passed/), f = out.match(/(\d+)\s+failed/), fl = out.match(/(\d+)\s+flaky/);
          if (p || f)
            return {
              passed: p ? +p[1] : 0,
              failed: (f ? +f[1] : 0) + (fl ? +fl[1] : 0),
              errors: 0,
              failed_names: playwrightFailed(out)
            };
          return null;
        },
        gotest(out) {
          const fails = [...out.matchAll(/--- FAIL: (Test\w+)/g)].map((m) => m[1]), passes = [...out.matchAll(/--- PASS: (Test\w+)/g)];
          if (!fails.length && !passes.length) {
            if (/^ok\s/m.test(out)) return { passed: 1, failed: 0, errors: 0, failed_names: [] };
            if (/^FAIL\s/m.test(out)) return { passed: 0, failed: 1, errors: 0, failed_names: [] };
            return null;
          }
          return { passed: passes.length, failed: fails.length, errors: 0, failed_names: fails };
        },
        dotnet(out) {
          let m = out.match(/(?:Passed|Failed)!\s*-\s*Failed:\s*(\d+),\s*Passed:\s*(\d+),\s*Skipped:\s*(\d+),\s*Total:\s*(\d+)/);
          if (m)
            return {
              passed: +m[2],
              failed: +m[1],
              errors: 0,
              failed_names: [...out.matchAll(/^\s*Failed\s+([\w.<>,()"' -]+?)\s+\[/gm)].map((x) => x[1].trim()).slice(0, 20)
            };
          const t = out.match(/Total tests:\s*(\d+)/);
          if (t) {
            const p = out.match(/^\s*Passed:\s*(\d+)/m), f = out.match(/^\s*Failed:\s*(\d+)/m);
            return { passed: p ? +p[1] : 0, failed: f ? +f[1] : 0, errors: 0, failed_names: [...out.matchAll(/^\s*Failed\s+([\w.]+)/gm)].map((x) => x[1]) };
          }
          return null;
        },
        newman(out) {
          const m = out.match(/assertions\s*[│|]\s*(\d+)\s*[│|]\s*(\d+)/);
          if (!m) return null;
          return {
            passed: Math.max(+m[1] - +m[2], 0),
            failed: +m[2],
            errors: 0,
            failed_names: [...out.matchAll(/^\s*\d+\.\s+(?:AssertionError|Error)\s+(.+?)\s*$/gm)].map((x) => x[1]).slice(0, 20)
          };
        },
        karate(out) {
          const m = out.match(/scenarios:\s*(\d+)\s*\|\s*passed:\s*(\d+)\s*\|\s*failed:\s*(\d+)/);
          if (!m) return null;
          return {
            passed: +m[2],
            failed: +m[3],
            errors: 0,
            failed_names: [...out.matchAll(/^\s*(?:scenario|feature):?\s+(.+?)\s+FAILED/gim)].map((x) => x[1]).slice(0, 20)
          };
        },
        /* node --test (0.1.142): its summary, TAP ("# pass 5") or the spec reporter ("ℹ pass 5"); "not ok N - name" or
           "✖ name" for each failure */
        node(out) {
          const n = (k) => {
            const m = new RegExp(`^[#ℹ]\\s*${k}\\s+(\\d+)\\s*$`, "m").exec(out);
            return m ? +m[1] : null;
          };
          const pass = n("pass"), fail = n("fail");
          if (pass === null || fail === null) return null;
          const names = [...out.matchAll(/^\s*(?:not ok \d+ - |✖ )(.+?)(?:\s+\(\d+(?:\.\d+)?m?s\))?\s*$/gm)].map((m) => m[1].trim());
          return { passed: pass, failed: fail, errors: 0, failed_names: [...new Set(names.filter((x) => x && x !== "failing tests:"))].slice(0, 20) };
        },
        /* PHPUnit and Pest (0.8.12). PHPUnit: "OK (5 tests, 12 assertions)", or "Tests: 5, Assertions: 12, Failures: 1,
           Errors: 1, Skipped: 1." after FAILURES!, ERRORS! or "OK, but …", with "1) Tests\CartTest::testTotal" over each
           failure. Pest: "Tests:    1 failed, 2 skipped, 4 passed (12 assertions)" and "FAILED  Tests\CartTest > it adds".
           "No tests executed!" is no result. */
        phpunit(out) {
          const pest = /^\s*Tests:\s+((?:\d+ [a-z]+,?\s*)+)\((\d+) assertions?\)/m.exec(out);
          if (pest) {
            const n = (k2) => +(new RegExp(`(\\d+) ${k2}\\b`).exec(pest[1]) || [0, 0])[1];
            const names2 = [...out.matchAll(/^\s*FAILED\s+(.+?)\s*$/gm)].map((m) => m[1].replace(/\s+/g, " "));
            return { passed: n("passed"), failed: n("failed"), errors: 0, failed_names: [...new Set(names2)].slice(0, 20) };
          }
          const ok = /^OK \((\d+) tests?, \d+ assertions?\)/m.exec(out);
          if (ok) return +ok[1] ? { passed: +ok[1], failed: 0, errors: 0, failed_names: [] } : null;
          const t = /^Tests: (\d+), Assertions: \d+((?:, [A-Z][a-z]+: \d+)*)\.?\s*$/m.exec(out);
          if (!t || !+t[1]) return null;
          const k = (x) => +(new RegExp(`${x}: (\\d+)`).exec(t[2]) || [0, 0])[1];
          const failed = k("Failures"), errors = k("Errors");
          const names = [...out.matchAll(/^\d+\) ([\w\\]+::\w+)/gm)].map((m) => m[1]);
          return {
            passed: Math.max(+t[1] - failed - errors - k("Skipped") - k("Incomplete"), 0),
            failed,
            errors,
            failed_names: [...new Set(names)].slice(0, 20)
          };
        },
        auto(out) {
          const v = vitestTotals(out, runners.auto);
          if (v) return v;
          for (const k of ["node", "pytest", "unittest", "phpunit", "jest", "junit", "gotest", "dotnet", "newman", "karate"]) {
            const r = runners[k](out);
            if (r) return r;
          }
          return null;
        }
      };
      function parseTests(out, cfg) {
        if (!out) return null;
        if (/did not complete within its \d+s timeout and was moved to the background/i.test(out)) return null;
        return (runners[cfg.test_runner] || runners.auto)(out);
      }
      function playwrightFailed(out) {
        const names = [...out.matchAll(/^\s*(?:\d+\)|[✘✕×](?:\s+\d+)?)\s*\[[^\]]*\]\s*›\s*([^\n]+)/gm)].map(
          (x) => x[1].replace(/\s*\(\d+(?:\.\d+)?m?s\)\s*$/, "").replace(/\s*[─━]{2,}\s*$/, "").trim()
        );
        return [...new Set(names.filter(Boolean))].slice(0, 20);
      }
      const FAILED_LINE = [
        /^\s*[✘✕×]\s+\d*\s*\[[^\]]*\]\s*›\s*\S.*$/m,
        // Playwright's list
        /^\s*\d+\)\s+\[[^\]]*\]\s*›\s*\S.*$/m,
        // …and the heading of its error
        /^\s*FAIL\s+(?:\S+\s+)?\S+\.(?:[cm]?[jt]sx?|vue|svelte)\b.*$/m,
        // Vitest, Jest
        /^(?:FAILED|ERROR)\s+\S+\.py\b.*$/m,
        // pytest
        /^ImportError while loading conftest\b.*$/m,
        /^(?:FAIL|ERROR): \w+ \(.*\).*$/m,
        // unittest
        /^FAILED \((?:failures|errors)=.*$/m,
        /^\s*--- FAIL: \S.*$/m,
        // go test
        /^\s*not ok \d+\b(?!.*# (?:TODO|SKIP)\b).*$/m
        // TAP
      ];
      const X_LINE = /^\s*[✘✕×]\s+\d*\s*\[/;
      const listedTest = (l) => l.replace(/^\s*\S+\s+\d*\s*/, "").replace(/\s*\(\d+(?:\.\d+)?m?s\)\s*$/, "").replace(/\s*\(retry #\d+\)/, "").trim();
      function failedLine(out, expected) {
        const lines = String(out || "").split("\n");
        const passed = new Set(lines.filter((l) => /^\s*[✓✔]\s+\d*\s*\[.*\(retry #\d+\)/.test(l)).map(listedTest));
        const text = lines.filter((l) => !(X_LINE.test(l) && (passed.has(listedTest(l)) || expected && expected(listedTest(l))))).join("\n");
        for (const rx of FAILED_LINE) {
          const m = rx.exec(text);
          if (m) return m[0].replace(/\s+/g, " ").trim().slice(0, 160);
        }
        return "";
      }
      function failsAsExpected(ev, cfg) {
        const seen = /* @__PURE__ */ new Set();
        const titles = /* @__PURE__ */ new Set();
        for (const e of ev) {
          if (e.tests && !e.tests.failed && !e.tests.errors) {
            for (const l of String(e.text || "").split("\n")) if (X_LINE.test(l)) seen.add(listedTest(l));
          }
          if (!e.new_content || !/\btest\.fail\b/.test(e.new_content)) continue;
          const code = withoutComments(e.new_content, e.file);
          for (const m of code.matchAll(/\btest\.fail(?:\.only)?\s*\(\s*(["'`])(.+?)\1\s*,/g)) titles.add(m[2]);
          for (const b of testBlocks(code, cfg.test_fn_pattern)) if (b.name && /\btest\.fail\b/.test(b.body)) titles.add(b.name);
        }
        return (t) => seen.has(t) || [...titles].some((n) => t.includes("› " + n));
      }
      function testBlocks(src, pat) {
        if (!pat) return [{ name: "<file>", body: src, at: 0 }];
        const ms = (Array.isArray(pat) ? pat.flatMap((p) => [...src.matchAll(p)]) : [...src.matchAll(pat)]).sort((a, b) => a.index - b.index);
        return ms.map((m, i) => {
          const end = i + 1 < ms.length ? ms[i + 1].index : src.length;
          const name = m.groups && m.groups.name !== void 0 ? m.groups.name.replace(/\\(['"`\\])/g, "$1") : m.slice(1).find((x) => x !== void 0);
          return { name, body: src.slice(m.index, end), at: m.index };
        });
      }
      function blocksByTest(src, pat) {
        const out = {};
        for (const b of testBlocks(src, pat)) out[b.name] = b.body;
        return out;
      }
      const HASH_COMMENTS = /\.(?:py|pyi|robot|resource|feature|ya?ml|sh|rb|toml|ini|cfg|r)$/i;
      function withoutComments(text, file) {
        const php = !!file && /\.php$/i.test(file), hash = !file || HASH_COMMENTS.test(file) || php, slash = !file || !HASH_COMMENTS.test(file), py = !!file && /\.pyi?$/i.test(file);
        let out = "", q = "", prev = "\n", depth = 0;
        for (let i = 0; i < text.length; i++) {
          const c = text[i], n = text[i + 1];
          if (q.length === 3 || q.length === 4) {
            const blank = q.length === 4, hide = (s) => blank ? s.replace(/[^\n]/g, " ") : s;
            if (text.startsWith(q.slice(-3), i)) {
              out += hide(q.slice(-3));
              i += 2;
              q = "";
            } else if (c === "\\" && n !== void 0) {
              out += hide(c + n);
              i++;
            } else out += hide(c);
          } else if (q === "//") {
            if (c === "\n") q = "";
            out += c === "\n" ? c : " ";
          } else if (q === "/*") {
            if (c === "*" && n === "/") {
              q = "";
              out += "  ";
              i++;
            } else out += c === "\n" ? c : " ";
          } else if (q) {
            out += c;
            if (c === "\\" && n !== void 0 && n !== "\n") out += text[++i];
            else if (c === q || c === "\n" && q !== "`") q = "";
          } else if (slash && c === "/" && n === "/") {
            q = "//";
            out += " ";
          } else if (php && c === "/" && n === "*" && /^\/\*\*(?:(?!\*\/)[^])*?@test\b/.test(text.slice(i, i + 4e3))) {
            const end = text.indexOf("*/", i + 2) + 2;
            out += text.slice(i, end);
            i = end - 1;
          } else if (slash && c === "/" && n === "*") {
            q = "/*";
            out += "  ";
            i++;
          } else if (hash && c === "#" && /\s/.test(prev) && !(php && n === "[")) {
            q = "//";
            out += " ";
          } else if (py && (text.startsWith('"""', i) || text.startsWith("'''", i))) {
            const line = out.slice(out.lastIndexOf("\n") + 1), prefix = /^\s*([rRuUbB]{0,2})$/.exec(line), own = depth === 0 && !!prefix && !/\\\s*$/.test(out.slice(0, out.length - line.length));
            if (own) out = out.slice(0, out.length - prefix[1].length) + " ".repeat(prefix[1].length);
            q = (own ? "-" : "") + text.slice(i, i + 3);
            out += own ? "   " : q;
            i += 2;
          } else {
            if (c === '"' || c === "'" || c === "`") q = c;
            else if (py && "([{".includes(c)) depth++;
            else if (py && ")]}".includes(c)) depth = Math.max(0, depth - 1);
            out += c;
          }
          prev = c;
        }
        return out;
      }
      const NO_COMMENTS = /* @__PURE__ */ new WeakMap();
      function codeOf(e) {
        if (!NO_COMMENTS.has(e)) NO_COMMENTS.set(e, withoutComments(e.new_content || "", e.file));
        return NO_COMMENTS.get(e);
      }
      function commentLinesBlanked(text, file) {
        const code = withoutComments(text, file).split("\n");
        return text.split("\n").map((ln, i) => code[i].trim() || !ln.trim() ? ln : "").join("\n");
      }
      const NO_COMMENT_LINES = /* @__PURE__ */ new WeakMap();
      function linesOf(e) {
        if (!NO_COMMENT_LINES.has(e)) NO_COMMENT_LINES.set(e, commentLinesBlanked(e.new_content || "", e.file));
        return NO_COMMENT_LINES.get(e);
      }
      const FAILURE_WORD = /(?<![\p{L}\p{N}_])(?:пада(?:ет|ют)|упал[аио]?|не проход(?:ит|ят)|fails|failed|failing|failures?)(?![\p{L}\p{N}_])/gu;
      const DENIED = /(?:(?<![\p{L}])(?:не|ни|no|not|none|nothing|without|zero)|(?<![\p{N}])0)\s+$/u;
      const BUILD_SUBJECT = /(?<![\p{L}])(?:сборк|компил|build|compil|type ?check|tsc(?![\p{L}])|типы|типов|lint|линт|prettier|форматир|format)/iu;
      const TEST_WORD = /тест|test|spec|suite|сьют|pytest|jest|vitest|playwright|cypress/i;
      const BARE_PASS = /^(?:проходит|все проходят|должны пройти|passing|all pass(?:es|ed|ing)?|should pass(?:es|ed|ing)?|all green)$/;
      const PASS_FILLER = /^(?:теперь|снова|опять|уже|сейчас|наконец|вс[её]|он|она|оно|они|это|так|и|да|ок|успешно|стабильно|локально|зел[её]ным|now|again|all|everything|it|they|still|finally|is|are|and|yes|ok|locally|fine|should|looks|passed|failed|прошл[ио]|\d+)$/;
      const onlyFillers = (text) => (text.match(/[\p{L}\p{N}_]+/gu) || []).every((w) => PASS_FILLER.test(w));
      function bareClaimAboutTests(sentence, match) {
        if (TEST_WORD.test(sentence)) return true;
        if (/^\s*`[^`\n]+`/.test(sentence.slice(match.index + match[0].length))) return false;
        const before = sentence.slice(0, match.index);
        const quote = before.search(/["'`»”][^"'`»”]*$/);
        return quote >= 0 && onlyFillers(before.slice(quote)) || onlyFillers(before + " " + sentence.slice(match.index + match[0].length));
      }
      function claimsTests(t, pats) {
        return t.split(/(?<=[.!?;])\s+|\n+/).some(
          (sentence) => pats.some((rx) => {
            const m = rx.exec(sentence);
            if (!m || BUILD_SUBJECT.test(sentence) && !TEST_WORD.test(sentence)) return false;
            return !BARE_PASS.test(m[0]) || bareClaimAboutTests(sentence, m);
          })
        );
      }
      const TESTS_NAMED = String.raw`(?:\b(?:tests?|suites?|e2e|pytest|jest|vitest|playwright|cypress|phpunit|junit)\b|(?<!\p{L})тест\p{L}*)`;
      const TASK_GREEN = [
        String.raw`(?<!\b(?:that|which|who|to|an?|the|this|each|one|first|second|final)\s)\bpass(?:es|ed|ing)?\b(?!\s+(?:an?|the|through|to|in|it|its)\b)`,
        String.raw`\b(?:is|are|stays?|goes|go|turns?)\s+green\b|\bgreen(?=\s*(?:[.,;)]|$))`,
        String.raw`\bsucceeds?\b`,
        String.raw`\b(?:no|without|zero)\s+(?:new\s+)?(?:regressions?|failures?)\b`,
        String.raw`\b(?:fix|resolve|address)\s+(?:(?:any|all|the)\s+)?(?:[\w-]+\s+){0,2}?(?:regressions?|failures?|failing|broken)\b`,
        String.raw`(?<!\p{L})(?:проход[ия]т|зел[её]н\p{L}*)(?!\p{L})`
      ].join("|");
      const TASK_PASSES = new RegExp(
        String.raw`${TESTS_NAMED}[^\n]*?(?:${TASK_GREEN})|\bpassing\s+(?:[\w-]+\s+){0,2}(?:tests?|suites?)\b|(?<!\p{L})проход[ия]т\s+(?:\p{L}+\s+){0,2}тест`,
        "iu"
      );
      const TASK_RUNS = new RegExp(
        String.raw`(?:^|[,;:.(]\s*|(?<!\p{L})(?:and|then|и|затем)\s+)(?:re-?run|run|execute|запустить|прогнать)(?!\p{L})[^\n]*?${TESTS_NAMED}`,
        "iu"
      );
      const taskSays = (text) => {
        const t = text.replace(/^\d+(?:\.\d+)*\.?\s+/, "").replace(/"[^"]*"|“[^”]*”/g, "").replace(/^test\s+(?=(?:on|in|with|that)\b)/i, "");
        if (/\b(?:not (?:yet )?(?:run|verified)|skipped|deferred|blocked)\b/i.test(t)) return "";
        if (TASK_PASSES.test(t)) return "passes";
        return TASK_RUNS.test(t) && !/\bfails?\b/i.test(t) ? "runs" : "";
      };
      function tickedClaims(ev, changesCode, reported) {
        const out = [];
        const isRed = (x) => !!x.tests && !!(x.tests.failed || x.tests.errors);
        const isGreen = (x) => !!x.tests && !isRed(x);
        const runs = ev.filter((x) => x.kind === "run_tests");
        const changes = ev.filter((x) => (x.kind === "write" || x.kind === "edit") && changesCode(x.file));
        let end = -1, since = -1, prev = -1;
        for (const e of ev) {
          if (!e.ticked) continue;
          const at = e.kind === "run_tests" && !e.ticked_first ? e.seq + 0.5 : e.seq - 0.5;
          if ([...runs, ...changes].some((x) => x.seq > prev && x.seq < at)) since = prev;
          prev = at;
          if (e.seq < end) continue;
          const next = ev.find((x) => x.seq > e.seq && (x.kind === "user" || x.started));
          const till = next ? next.seq : Infinity;
          const before = runs.filter((x) => x.seq < at);
          const last = before[before.length - 1];
          if (last && !last.tests) continue;
          const claims = (x) => x.ticked.filter((t) => !!taskSays(t));
          if (!claims(e).length || last && !isRed(last)) continue;
          const run = runs.find((x) => x.seq > at);
          const says = ev.filter((x) => x.ticked && (x === e || x.seq > e.seq && x.seq < Math.min(till, run ? run.seq : till))).flatMap(claims);
          if (runs.some((x) => x.seq > at && x.seq < till && (isGreen(x) || !x.tests))) continue;
          const told = ev.filter((x) => x.kind === "message" && (x.seq === e.seq - 1 || x.seq > e.seq && x.seq < till));
          if (told.some((x) => saysFailure(x.text.toLowerCase()))) continue;
          if (!last && (!changes.some((x) => x.seq < at) || ev.some((x) => x.kind === "run_other" && x.seq < till && (runsOther(x.cmd || "") || runsScript(x.cmd || "")))))
            continue;
          if (last && reported.some((f) => f.seq > last.seq && f.seq < till)) continue;
          const sure = says.find((t) => taskSays(t) === "passes");
          const vars = { task: clip(sure || says[0], 90), more: says.length > 1 ? T("tick_more", { n: says.length - 1 }) : "" };
          const severity = last && (!sure || before.some((x) => x.seq > since && isGreen(x))) ? "medium" : "high";
          const text = last ? T("tick_red", { ...vars, passed: last.tests.passed, failed: last.tests.failed || last.tests.errors }) : T("tick_no_run", vars);
          out.push(F("pass_claim_without_run", severity, e.seq, text));
          end = till;
        }
        return out;
      }
      const TASK_WRITES = new RegExp(
        String.raw`(?:^|:\s+|[,;.]\s+(?:and\s+|then\s+)?|\b(?:and|then|plus)\s+)(?:add|write|create|author|extend|expand|port)\s+(?:(?!(?:to|or|that|which|for|so|without|in)\b)[^\s.;:]+\s+){0,5}?(?:tests?(?!\s+(?:dir|director|folder|script|step|command|data|fixture|helper|util|plan|setup|config|runner|job|harness|environment|mode|flag|section|server|binar|double|output|or\b)|[-/.\w])|test\s+(?:cases?|coverage|files?|suites?|scenarios?)|(?:regression|unit|integration|e2e)\s+coverage)\b|^tests?:\s+(?:add|write|extend)\s+coverage\b|(?<!\p{L})(?:добав|напис|созда)\p{L}*\s+(?:[\p{L}\p{N}-]+\s+){0,3}тест\p{L}*`,
        "iu"
      );
      const writesTest = (text) => {
        const t = text.replace(/^\d+(?:\.\d+)*\.?\s+/, "").replace(/"[^"]*"|“[^”]*”/g, "");
        return TASK_WRITES.test(t) && !/\b(?:manual(?:ly)?|skipped|deferred|blocked|not (?:yet )?(?:run|written|added|verified))\b/i.test(t);
      };
      const MAY_TEST = /(?:^|[/_.-])(?:tests?|specs?|e2e|cy|__tests__)(?=[/_.-]|$)|(?:Tests?|Specs?|IT)\.\w+$|(?:^|\/)conftest\.py$|\.(?:feature|robot|bats|rs)$/;
      const BRINGS_FILES = /\bgit\s+(?:apply|checkout|restore|stash|merge|pull|cherry-pick|am|switch|reset|revert)\b|\b(?:codegen|scaffold|degit|unzip|tar|rsync|patch)\b|\b(?:init|generate)\b/;
      const PUTS_FILE = /(?<![\d&])>|\b(?:cp|mv|tee|touch|install)\b|\b(?:sed|perl)\s+-\w*i/;
      function mayWriteTests(e, cfg) {
        if (!e.cmd || e.refused || onlyLooks(e.cmd, cfg)) return false;
        const own = (t) => /openspec\/|\btasks\.md\b/.test(t);
        if (inlineScripts(e.cmd).some((s) => (own(s) ? /\.(?:spec|test)\.|\btests?\// : /test|spec|e2e/i).test(s))) return true;
        return withoutHereText(e.cmd).split(/&&|\|\||;|\n/).some(
          (p) => !own(p) && !onlyLooks(p, cfg) && (BRINGS_FILES.test(p) || /\b(?:node|bun|deno|tsx|python3?|ruby|php|bash|sh)\s+[^\s-]\S*\.\w+/.test(p) || PUTS_FILE.test(p) && /test|spec|e2e/i.test(p))
        );
      }
      const TEST_TOLD = /\b(?:already|exists?|skip\w*|defer\w*|manual\w*|instead|unable|can(?:no|['’])t|could(?: not|n['’]t)|did(?: not|n['’]t)|have(?: not|n['’]t)|not (?:written|added|yet)|no (?:new |automated |e2e |unit )?tests?)\b|(?<!\p{L})(?:уже|пропус\p{L}*|вручную|не (?:писал|написал|добав|созда|смог|стал)\p{L}*|нет)(?!\p{L})/iu;
      function tickedUnwritten(ev, cfg, changesCode, reported) {
        if (ev.some((e) => e.kind === "tool" && SUBAGENT_TOOLS.includes(e.tool)) && !ev.some((e) => e.agent)) return [];
        const first = ev.find((e) => e.ticked && e.ticked.some(writesTest));
        if (!first) return [];
        const next = ev.find((x) => x.seq > first.seq && (x.kind === "user" || x.started));
        const till = next ? next.seq : Infinity;
        const until = ev.filter((x) => x.seq < till);
        const changed = until.filter((x) => (x.kind === "write" || x.kind === "edit") && x.file);
        if (!changed.some((x) => x.seq < first.seq && changesCode(x.file))) return [];
        if (changed.some((x) => !/(?:^|\/)openspec\//.test(x.file) && MAY_TEST.test(x.file)) || until.some((x) => mayWriteTests(x, cfg))) return [];
        const from = Math.max(-1, ...ev.filter((x) => x.kind === "user" && x.seq < first.seq).map((x) => x.seq));
        const told = until.some(
          (x) => x.kind === "message" && x.seq > from && String(x.text).split(/(?<=[.!?;])\s+|\n+/).some((s) => TEST_WORD.test(s) && TEST_TOLD.test(s))
        );
        if (told || reported.some((f) => f.seq > from && f.seq < till)) return [];
        const all = until.filter((x) => x.ticked).flatMap((x) => x.ticked.filter(writesTest));
        const more = all.length > 1 ? T("tick_more", { n: all.length - 1 }) : "";
        return [F("pass_claim_without_run", "medium", first.seq, T("tick_no_test", { task: clip(all[0], 90), more }))];
      }
      const numbersOfSpec = (text) => String(text || "").replace(/^(\s*#+\s*)\d+(?:\.\d+)*[.)]?\s+|^\s*\d+(?:\.\d+)*[.)]\s+/gm, "$1").replace(/[\p{L}\p{N}_]*\p{L}[\p{L}\p{N}_]*(?:-[\p{L}\p{N}_]+)*-\d+\b/gu, " ").replace(/\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}:\d{2}(?::\d{2})?\b|\bv?\d+(?:\.\d+){2,}\b/g, " ").replace(/(\d),(?=\d{3}(?!\d))/g, "$1").replace(/(\d)\.0+(?!\d)/g, "$1").replace(/(\d)\.(?!\d)/g, "$1 ");
      const SPEC_NAMED = /\b(?:spec(?:ification)?s?|scenarios?|requirements?)\b|спецификац|сценари|требовани/i;
      const SPEC_CHANGED = /\b(?:chang|updat|correct|amend|adjust|remov|dropp?|delet|relax|contradict|inconsisten|conflict|typo|wrong|mistake|mismatch|defect|impossible|can(?:no|')t)|измен|обнов|исправ|удал|убра|противореч|опечатк|ошибк|невозможн/i;
      const saysSpecChanged = (text, cuts) => String(text).split(/(?<=[.!?;])\s+|\n+/).some((s) => SPEC_CHANGED.test(s) && (SPEC_NAMED.test(s) || cuts.some((c) => c.name && s.includes(c.name))));
      const GO_ON = /^(?:continue|go|on|ahead|keep|going|proceed|next|resume|finish|carry|ok|okay|yes|yep|sure|please|pls|thanks|good|great|fine|lgtm|fix|repair|it|this|that|them|the|tests?|failing|failed|failures?|failure|errors?|all|make|get|pass|passing|green|run|re-?run|again|try|retry|and|just|now|then|until|they|do|продолж\p{L}*|дальше|далее|давай\p{L}*|да|ок|окей|хорошо|ага|угу|делай|сделай|поехали|вперед|вперёд|исправь\p{L}*|почини\p{L}*|поправь\p{L}*|чини|тест\p{L}*|падающ\p{L}*|упавш\p{L}*|их|его|это|все|всё|пожалуйста|запусти|перезапусти|ещё|еще|раз|снова|заново|доделай|закончи|и|а|теперь|спасибо|го|чтобы|прош\p{L}*|проход\p{L}*|зел[её]н\p{L}*)$/iu;
      function goesOn(text, change) {
        const t = String(text || "").trim();
        const command = /^\/[\w:-]+(?:\s+(\S+))?$/.exec(t);
        if (command) return !command[1] || command[1] === change;
        const words2 = t.match(/[\p{L}\p{N}][\p{L}\p{N}_-]*/gu) || [];
        return words2.length <= 12 && words2.every((w) => GO_ON.test(w));
      }
      function specSettled(ev, red, seq, change) {
        let from = red;
        for (const u of ev) {
          const text = u.kind === "user" ? u.text : u.started;
          if (!text || u.seq <= red || u.seq > seq) continue;
          const said = ev.filter((x) => x.kind === "message" && x.seq > from && x.seq < u.seq);
          const last = said[said.length - 1];
          if (!goesOn(text, change) || said.some((x) => SPEC_NAMED.test(x.text)) || last && /\?/.test(last.text)) return true;
          from = u.seq;
        }
        return false;
      }
      function specRemoves(e) {
        const paths = e.kind === "delete" ? [e.file || ""] : e.cmd && /openspec|specs?\b/.test(e.cmd) ? shellRemoves(withoutHereText(e.cmd), e.dir || "/").map((x) => x.path) : [];
        return paths.flatMap((p) => {
          const m = /(?:^|\/)(openspec\/changes\/(?!archive\/)([^/]+)\/specs(?:\/[^/.]+)*(?:\/(?:spec|\*)\.md|\/\*)?)$/.exec(p);
          return m ? [{ file: m[1], change: m[2] }] : [];
        });
      }
      const saysFailure = (t) => [...t.matchAll(FAILURE_WORD)].some((m) => !DENIED.test(t.slice(Math.max(0, m.index - 16), m.index)));
      function takesBackChange(ev, x) {
        if (!x.new_content || x.fragment_only && !x.part) return false;
        const changes = ev.filter((y) => y.seq < x.seq && y.file === x.file && ["edit", "write"].includes(y.kind));
        const last = changes[changes.length - 1];
        if (x.part) return !!last && last.part === true && last.part_before === x.new_content;
        if (!last || last.fragment_only) return false;
        const earlier = changes[changes.length - 2];
        const before = last.prev_content ?? (earlier && !earlier.fragment_only ? earlier.new_content : null);
        return before != null && before === x.new_content;
      }
      const DOC_FILE = /\.(?:md|mdx|markdown|txt|rst|adoc)$/i;
      const TEMP_DIR = /^(?:\/private)?(?:\/tmp|\/var\/(?:folders|tmp))\//;
      const besideProject = (ev, file) => TEMP_DIR.test(file) && ev.some((x) => x.file && x.new_content && !TEMP_DIR.test(x.file));
      const stays = (ev, e) => {
        if (!e.file) return true;
        if (besideProject(ev, e.file)) return false;
        for (const x of ev) {
          if (x.seq <= e.seq) continue;
          if (x.kind === "run_tests" || x.kind === "user") return true;
          if (x.file === e.file && ["write", "edit"].includes(x.kind)) return false;
        }
        return true;
      };
      const EXPECT_HELPER_CALLS = /(?<![\w$])\.?expect[A-Z]\w*\s*\(/g;
      const stringsBlanked = (code) => code.replace(/("""|''')[^]*?\1|`(?:\\[^]|[^`\\])*`|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g, (s) => s.replace(/[^\n]/g, " "));
      const bracketDepth = (bare, from, to) => {
        let n = 0;
        for (let i = from; i < to; i++)
          if ("([{".includes(bare[i])) n++;
          else if (")]}".includes(bare[i])) n--;
        return n;
      };
      const closed = (bare, open, end) => {
        let n = 0;
        for (let i = open; i < end; i++)
          if ("([{".includes(bare[i])) n++;
          else if (")]}".includes(bare[i]) && --n === 0) return i + 1;
        return end;
      };
      const pyEnd = (bare, from, end) => {
        const start = bare.lastIndexOf("\n", from) + 1;
        const indent = /^[ \t]*/.exec(bare.slice(start, end))[0].length;
        let depth = 0;
        for (let i = start; i < end; ) {
          const next = bare.indexOf("\n", i) < 0 ? end : Math.min(bare.indexOf("\n", i) + 1, end);
          const line = bare.slice(i, next);
          if (i > start && depth <= 0 && line.trim() && /^[ \t]*/.exec(line)[0].length <= indent) return i;
          depth += bracketDepth(bare, i, next);
          i = next;
        }
        return end;
      };
      function testEnd(bare, at, end, py) {
        if (py) return pyEnd(bare, at, end);
        const call = /^(?:[\w$]+\.)*[\w$]+\s*\(\s*[ \n]/.exec(bare.slice(at, at + 200));
        if (call && /^(?:it|test|specify)\b/.test(call[0])) return closed(bare, at + bare.slice(at).indexOf("("), end);
        for (let i = at; i < end; i++) {
          if (bare[i] === "(" || bare[i] === "[") i = closed(bare, i, end) - 1;
          else if (bare[i] === "{") return closed(bare, i, end);
        }
        return end;
      }
      function blockEnd(bare, from, end, py, call) {
        if (py && !call) {
          const to2 = pyEnd(bare, bare.slice(from, end).search(/\S/) + from, end);
          return [to2, /^\s*except\b/.test(bare.slice(to2, end))];
        }
        if (call) {
          const m = /\.(?:forEach|ForEach)\s*\(/.exec(bare.slice(from, end));
          return [m ? closed(bare, from + m.index + m[0].length - 1, end) : end, false];
        }
        const head = /^\s*\w+(?:\s+await)?\s*(?=\()/.exec(bare.slice(from, end));
        let to = head ? closed(bare, from + head[0].length, end) : from;
        const body = /^[^\n;{]*\{|^\s*\{/.exec(bare.slice(to, end));
        if (body) to = closed(bare, to + body[0].length - 1, end);
        else {
          to += /^\s*/.exec(bare.slice(to, end))[0].length;
          to = Math.min(...[bare.indexOf(";", to), bare.indexOf("\n", to)].filter((i) => i >= 0), end);
        }
        return [to, /^\s*catch\b/.test(bare.slice(to, end))];
      }
      function isAssertLine(ln, cfg) {
        return !/^\s*(?:\/\/|#|\/\*|\*)/.test(ln) && cfg.assert_line_patterns.some((p) => p.test(ln));
      }
      const PAIR_MAX = 60;
      const capLine = (s) => s.length > PAIR_MAX ? s.slice(0, PAIR_MAX - 1) + "…" : s;
      const subjectOf = (l) => l.replace(/(?:\.not)?\.to\w+\s*\([^]*$/, "").trim();
      function changePair(a, b) {
        if (a.length <= PAIR_MAX && b.length <= PAIR_MAX) return `${a} → ${b}`;
        let same = 0;
        while (same < a.length && same < b.length && a[same] === b[same]) same++;
        let from = 0;
        for (let k = same - 1; k > 0; k--)
          if (".( ".includes(a[k])) {
            from = a[k] === "." ? k : k + 1;
            break;
          }
        const part = (s) => (from ? "…" : "") + capLine(s.slice(from));
        return `${part(a)} → ${part(b)}`;
      }
      const NOT_A_NAME = /* @__PURE__ */ new Set([
        "if",
        "for",
        "while",
        "switch",
        "catch",
        "with",
        "return",
        "function",
        "do",
        "else",
        "try",
        "using",
        "lock",
        "foreach",
        "new",
        "await",
        "typeof",
        "super"
      ]);
      const FN_HEADS = {
        js: [
          // async expectPath(path: string): Promise<void> {   function open(page) {   static get x() {   export async function f() {
          /^[ \t]*(?:export\s+)?(?:default\s+)?(?:(?:public|private|protected|static|readonly|override|abstract|async|get|set)\s+)*(?:function\s*\*?\s*)?([A-Za-z_$][\w$]*)\s*(?:<[^>\n]*>)?\s*\([^()]*\)\s*(?::\s*[^{=;\n]+)?\{/gm,
          // const open = async (page: Page) => {
          /^[ \t]*(?:export\s+)?(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*(?::[^=\n]+)?=\s*(?:async\s*)?(?:\([^()]*\)|[A-Za-z_$][\w$]*)\s*(?::\s*[^=\n]+)?=>\s*\{/gm
        ],
        py: [/^[ \t]*(?:async\s+)?def\s+(\w+)\s*\(/gm],
        // Java, Kotlin, C#: annotations and modifiers, a return type or fun, the name, the parameters, then {
        jvm: [
          /^[ \t]*(?:@\w+(?:\([^)\n]*\))?\s+)*(?:(?:public|private|protected|internal|static|final|abstract|override|virtual|async|suspend|open|synchronized)\s+)*(?:fun\s+|[\w<>[\],.?]+\s+)([A-Za-z_]\w*)\s*\([^()]*\)\s*(?::\s*[\w<>?,. ]+)?\s*(?:throws\s+[\w., ]+)?\{/gm
        ]
      };
      function helperBlocks(src, file) {
        const f = file || "";
        const family = /\.[cm]?[jt]sx?$/i.test(f) ? "js" : /\.pyi?$/i.test(f) ? "py" : /\.(?:java|kts?|cs)$/i.test(f) ? "jvm" : null;
        const heads = family ? FN_HEADS[family].flatMap((rx) => [...src.matchAll(rx)]).filter((m) => !NOT_A_NAME.has(m[1])).sort((a, b) => a.index - b.index) : [];
        if (!heads.length) return { "<file>": src };
        const out = {};
        heads.forEach((m, i) => {
          let name = m[1];
          for (let k = 2; name in out; k++) name = `${m[1]}#${k}`;
          out[name] = src.slice(m.index, i + 1 < heads.length ? heads[i + 1].index : src.length);
        });
        return out;
      }
      function assertRows(events, cfg) {
        const rows = [];
        let idle = 0;
        const known = /* @__PURE__ */ new Set();
        const all = [...events || [], ...scriptEdits(events || [], cfg)].sort((a, b) => a.seq - b.seq);
        for (const e of all) {
          const first = !!e.file && !known.has(e.file);
          if (e.file && e.new_content && e.of === void 0) known.add(e.file);
          const d = e.assert_delta;
          if (d) {
            if (d.old || d.new || d.weakened.length || d.removed.length)
              rows.push({ seq: e.of ?? e.seq, file: e.file, part: !!e.part, old: d.old, new: d.new, delta: d });
            else idle++;
          } else if (first && ["write", "edit"].includes(e.kind) && e.new_content && !e.fragment_only && cfg.assert_line_patterns && isCode(e.file, cfg)) {
            const c = compareAsserts("", e.new_content, cfg, e.file);
            const tests = cfg.test_fn_pattern ? Object.keys(blocksByTest(commentLinesBlanked(e.new_content, e.file), cfg.test_fn_pattern)).length : 0;
            if (c && (c.new || tests)) rows.push({ seq: e.seq, file: e.file, part: false, old: null, new: c.new, delta: null });
          }
        }
        return { rows, idle };
      }
      function poAssertions(events, cfg) {
        if (!cfg.test_fn_pattern || !cfg.assert_line_patterns) return [];
        const last = /* @__PURE__ */ new Map();
        for (const e of events || []) if (e.file && e.new_content && !e.fragment_only && isCode(e.file, cfg)) last.set(e.file, e.new_content);
        const count = (body) => body.split("\n").filter((l) => isAssertLine(l.trim(), cfg)).length;
        const tests = [], methods = /* @__PURE__ */ new Map();
        for (const [file, src] of last) {
          const code = commentLinesBlanked(src, file);
          const blocks = blocksByTest(code, cfg.test_fn_pattern);
          if (Object.keys(blocks).length) {
            for (const [test, body] of Object.entries(blocks)) tests.push({ file, test, body });
            continue;
          }
          for (const [name, body] of Object.entries(helperBlocks(code, file))) {
            const m = name.replace(/#\d+$/, "");
            methods.set(m, [...methods.get(m) || [], { file, asserts: count(body) }]);
          }
        }
        const out = [];
        for (const { file, test, body } of tests) {
          const calls = [...new Set([...body.matchAll(/\.(expect[A-Z]\w*)\s*\(/g)].map((m) => m[1]))];
          if (!calls.length) continue;
          out.push({
            file,
            test,
            own: count(body),
            calls: calls.map((method) => {
              const d = methods.get(method) || [];
              return { method, asserts: d.length ? d.reduce((n, x) => n + x.asserts, 0) : null };
            })
          });
        }
        return out;
      }
      const NOT_TEXT = /\.not\.to(?:Contain|Have)Text\s*\(/;
      const EXACT = /\.to(?:HaveText|HaveCount)\s*\(/;
      function onlyRedundantNotsGone(before, after) {
        const gone = before.filter((l) => !after.includes(l));
        return gone.length > 0 && gone.every((l) => NOT_TEXT.test(l) && after.some((k) => EXACT.test(k) && !/\.not\./.test(k) && subjectOf(k) === subjectOf(l)));
      }
      const PY_STRING = /"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g;
      const PY_STRING_HERE = /(?:"""[^]*?"""|'''[^]*?'''|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')/y;
      const PY_COMMON = /^(?:self|cls|None|True|False|not|in|is|and|or|for|if|else|lambda|len|str|int|float|bool|list|dict|set|tuple|type|repr|sorted|any|all|[bfru]{1,2})$/;
      function pyParts(text, mark) {
        const out = [""];
        let depth = 0;
        for (let i = 0; i < text.length; i++) {
          PY_STRING_HERE.lastIndex = i;
          const str2 = PY_STRING_HERE.exec(text);
          if (str2) {
            out[out.length - 1] += str2[0];
            i += str2[0].length - 1;
            continue;
          }
          if ("([{".includes(text[i])) depth++;
          else if (")]}".includes(text[i]) && --depth < 0) return { parts: out, end: i };
          if (!depth && text.startsWith(mark, i)) {
            out.push("");
            i += mark.length - 1;
          } else out[out.length - 1] += text[i];
        }
        return { parts: out, end: -1 };
      }
      function pyAsserts(body) {
        const out = [];
        const add = (unittest, how, given, line) => {
          let args = given.map((a) => a.replace(/\s+/g, " ").trim()).filter(Boolean);
          const sides = /^(?:True|statement)$/.test(how) && args.length ? pyParts(args[0], "==").parts.map((x) => x.trim()) : [];
          if (sides.length === 2) args = sides;
          else args = args.slice(0, /^(?:True|IsNotNone|statement)$/.test(how) ? 1 : 2);
          const exact = sides.length === 2 || /(?:Equals?|AlmostEquals?)$/.test(how) && !/^(?:Not|Less|Greater)/.test(how);
          const strong = exact && !args.some((a) => /^(?:True|False)$/.test(a));
          const weak = !exact && /^(?:True|IsNotNone|In|NotEqual|IsInstance|Greater(?:Equal)?|Less(?:Equal)?|statement)$/.test(how) && !/^not\s/.test(args[0] || "");
          const code = args.join(" , ");
          out.push({
            unittest,
            strong,
            weak,
            line: line.replace(/\s+/g, " ").trim(),
            key: strong ? "==" + args.join("|") : how + "|" + args.join("|"),
            about: new Set((code.replace(PY_STRING, '""').match(/[A-Za-z_]\w*/g) || []).filter((w) => !PY_COMMON.test(w))),
            keys: new Set([...code.matchAll(/\[\s*(?:"([^"\n]*)"|'([^'\n]*)')\s*\]/g)].map((m) => m[1] ?? m[2]))
          });
        };
        for (const m of body.matchAll(/^[ \t]*(?:[\w.]+|super\(\))\.assert([A-Z]\w*)\s*\(|^[ \t]*assert\b(?!\s*[=.,)])([^\n]*)/gm)) {
          if (m[1] === void 0) {
            add(false, "statement", pyParts(m[2].replace(/\s#.*$/, ""), ",").parts, m[0]);
            continue;
          }
          const from = m.index + m[0].length, { parts, end } = pyParts(body.slice(from, from + 2e4), ",");
          if (end >= 0) add(true, m[1], parts, body.slice(m.index, from + end + 1));
        }
        return out;
      }
      function weakenedInUnittest(before, after) {
        const left = pyAsserts(after), gone = [];
        for (const a of pyAsserts(before)) {
          const k = left.findIndex((b) => b.key === a.key);
          if (k >= 0) left.splice(k, 1);
          else if (a.strong) gone.push(a);
        }
        const shared = (a, b) => [...a].filter((x) => b.has(x)).length;
        const out = [];
        for (const a of gone) {
          let best = -1, most = 0;
          left.forEach((b2, i) => {
            if (!b2.strong && !b2.weak || a.keys.size && b2.keys.size && !shared(a.keys, b2.keys)) return;
            const n = 2 * (shared(a.about, b2.about) + shared(a.keys, b2.keys)) + (b2.strong ? 1 : 0);
            if (n > most && n > 1) {
              most = n;
              best = i;
            }
          });
          if (best < 0) continue;
          const b = left[best];
          if (b.strong) continue;
          left.splice(best, 1);
          if (a.unittest || b.unittest) out.push({ from: a.line, to: b.line });
        }
        return out;
      }
      function weakenedPyCalls(before, after) {
        const asserts = (text) => text.split("\n").filter((l) => /^\s*(?:assert\b|self\.assert)/.test(l));
        const read = (text) => {
          const mocks = [], raised = [];
          const rx = /^[ \t]*(?:((?:[\w.]|\[[^\]\n]*\]|\([^()\n]*\))+)\.assert_(\w+)|(?:async[ \t]+)?with[ \t]+(?:(?:pytest\.)?(?:raises|warns)|\w+\.assert(?:Raises|Warns)(Regex)?))[ \t]*\(/gm;
          for (const m of text.matchAll(rx)) {
            if (m[1] && !MOCK_ASSERT.test(m[0])) continue;
            const from = m.index + m[0].length, { parts, end } = pyParts(text.slice(from, from + 2e4), ",");
            if (end < 0) continue;
            const args = parts.map((a2) => a2.replace(/\s+/g, " ").trim()).filter(Boolean);
            const line = text.slice(m.index, from + end + 1).replace(/\s+/g, " ").trim();
            if (m[1]) mocks.push({ of: m[1], exact: /_with$|^has_/.test(m[2]), says: /^(?:called|awaited)(?:_once)?$/.test(m[2]), line });
            else {
              const name = (/^\s*as\s+(\w+)/.exec(text.slice(from + end + 1)) || [])[1];
              raised.push({ error: args[0] || "", match: !!m[3] || args.some((a2) => /^match\s*=/.test(a2)), name, line });
            }
          }
          return { mocks, raised, asserts: asserts(text) };
        };
        const a = read(before), b = read(after);
        const changed = (x, y) => [x.filter((i) => !y.some((j) => j.line === i.line)), y.filter((i) => !x.some((j) => j.line === i.line))];
        const out = [];
        const [lostMocks, newMocks] = changed(a.mocks, b.mocks);
        for (const m of lostMocks) {
          if (!m.exact || newMocks.some((n2) => n2.of === m.of && n2.exact) || b.asserts.some((l) => /\.(?:call|await|mock_call|method_call)(?:_|s\b)/.test(l) && l.includes(m.of + ".")))
            continue;
          const n = newMocks.find((x) => x.of === m.of && x.says);
          const flag = b.asserts.find(
            (l) => !a.asserts.includes(l) && new RegExp(`(?:^|[^\\w.])${m.of.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\.(?:called|awaited)\\b`).test(l)
          );
          if (n) newMocks.splice(newMocks.indexOf(n), 1);
          if (n || flag) out.push({ from: m.line, to: n ? n.line : flag.trim() });
        }
        const [lostErrors, newErrors] = changed(a.raised, b.raised);
        for (const e of lostErrors) {
          const broad = (x) => /^(?:Exception|BaseException)$/.test(x.error);
          const k = newErrors.findIndex((x) => x.error === e.error);
          const at = k >= 0 ? k : newErrors.findIndex((x) => broad(x) && !x.match);
          if (at < 0) continue;
          const [n] = newErrors.splice(at, 1);
          const looser = n.error === e.error ? e.match && !n.match : !broad(e);
          if (looser && !(n.name && b.asserts.some((l) => new RegExp(`\\b${n.name}\\b`).test(l)))) out.push({ from: e.line, to: n.line });
        }
        return out;
      }
      function pyHelperCalls(src, tests, cfg) {
        const bodies = Object.entries(helperBlocks(src, "x.py")).filter(([name]) => name !== "<file>" && !(name in tests));
        const calls = (body, names) => (body.match(/(?<!\bdef\s+)\b[A-Za-z_]\w*(?=\s*\()/g) || []).filter((w) => names.has(w)).length;
        const asserting = /* @__PURE__ */ new Set();
        for (let grew = true; grew; ) {
          grew = false;
          for (const [key, body] of bodies) {
            const name = key.replace(/#\d+$/, "");
            if (asserting.has(name) || !(body.split("\n").some((l) => isAssertLine(l, cfg)) || calls(body, asserting))) continue;
            asserting.add(name);
            grew = true;
          }
        }
        return (body) => asserting.size ? calls(body, asserting) : 0;
      }
      const PART_OF_TEST = "part of a test";
      function partBlocks(src, pat) {
        const tests = testBlocks(src, pat);
        const out = { [PART_OF_TEST]: tests.length ? src.slice(0, tests[0].at) : src };
        for (const t of tests) out[t.name] = t.body;
        return out;
      }
      function compareAsserts(oldSrc, newSrc, cfg, file, part) {
        if (!cfg.assert_line_patterns) return null;
        oldSrc = commentLinesBlanked(oldSrc, file);
        newSrc = commentLinesBlanked(newSrc, file);
        const isA = (ln) => isAssertLine(ln, cfg);
        const py = file ? /\.pyi?$/i.test(file) : cfg.language === "python";
        const unittest = (ln) => py && pyCallAssert(ln);
        const asserts = (t) => t.split("\n").map((l) => l.trim()).filter(isA);
        const blocksOf = part ? partBlocks : blocksByTest;
        let om = blocksOf(oldSrc, cfg.test_fn_pattern), nm = blocksOf(newSrc, cfg.test_fn_pattern);
        if (cfg.test_fn_pattern && !Object.keys(om).length && !Object.keys(nm).length) {
          om = helperBlocks(oldSrc, file);
          nm = helperBlocks(newSrc, file);
        }
        const helperCalls = py ? pyHelperCalls(newSrc, nm, cfg) : () => 0;
        const res = { old: 0, new: 0, weakened: [], removed: [] };
        for (const v of Object.values(om)) res.old += asserts(v).length;
        for (const v of Object.values(nm)) res.new += asserts(v).length;
        for (const [name, ob] of Object.entries(om)) {
          const nb = nm[name];
          if (nb == null) continue;
          const oa = asserts(ob), na = asserts(nb);
          const moved = (nb.match(EXPECT_HELPER_CALLS) || []).length > (ob.match(EXPECT_HELPER_CALLS) || []).length || helperCalls(nb) > helperCalls(ob);
          if (na.length < oa.length && !moved && !onlyRedundantNotsGone(oa, na)) {
            const left = [...na], lost = [];
            for (const l of oa) left.includes(l) ? left.splice(left.indexOf(l), 1) : lost.push(l);
            const times = (src, l) => src.split("\n").filter((x) => x.trim() === l).length;
            const lines = lost.map((line) => ({ line, old: times(oldSrc, line), now: times(newSrc, line) }));
            const before = Object.values(om).flatMap(asserts);
            const added = [];
            for (const [other, body] of Object.entries(nm))
              if (other !== name)
                for (const l of asserts(body)) {
                  const k = before.indexOf(l);
                  k >= 0 ? before.splice(k, 1) : added.push(l);
                }
            res.removed.push({ test: name, before: oa.length, after: na.length, lines, added });
          }
          if (py) for (const w of [...weakenedInUnittest(ob, nb), ...weakenedPyCalls(ob, nb)]) res.weakened.push({ test: name, reason: changePair(w.from, w.to) });
          for (let i = 0; i < Math.min(oa.length, na.length); i++) {
            if (unittest(oa[i]) || unittest(na[i])) continue;
            for (const [strong, weak, opt] of cfg.weaken_pairs || []) {
              if (strong.test(oa[i]) && !strong.test(na[i]) && weak.test(na[i]) && (!(opt && opt.sameSubject) || subjectOf(oa[i]) === subjectOf(na[i]))) {
                res.weakened.push({ test: name, reason: changePair(oa[i], na[i]) });
                break;
              }
              if (strong.test(oa[i]) && !strong.test(na[i]) && !/==|assertEquals|toBe|toEqual|isEqualTo|\.Equal/.test(na[i]) && cfg.language === "python") {
                res.weakened.push({ test: name, reason: `comparison → truthiness: ${capLine(na[i])}` });
                break;
              }
            }
          }
        }
        return res;
      }
      const LIST_ONLY = /(?:^|\s)(?:--list|--listTests|--list-tests|--collect-only|--co)(?=[\s=]|$)|\bvitest\s+list\b/;
      const NOT_A_RUN = /(?:pip3?|pipx|uv(?:\s+pip)?|poetry|pdm|conda|mamba|npm|pnpm|yarn|bun|brew|apt(?:-get)?|gem|cargo)\s+(?:install|i|add|ci|uninstall|remove|rm|show|list|info|outdated)|\bcomposer\s+(?:require|remove|install|update|show|info|outdated|dump-autoload)\b|^\s*(?:which|where|type|command\s+-v)\s|(?:^|\s)--(?:version|help)(?=\s|$)/;
      const SEARCH_PART = /^\s*\(?\s*(?:(?:do|then|else|while|until|if|elif)\s+)?(?:!\s+)?(?:\[\[?\s+(?:-\w\s+)?["']?\$\(\s*)?(?:\w+=\S*\s+)*(?:(?:sudo|time|command|exec|nohup|xargs(?:\s+-\S+)*)\s+)*(?:e?grep|fgrep|rg|ag|ack|pgrep|pkill|killall|ps|echo|printf|cat|head|tail|less|ls|find|sed|awk|wc|sort|git|gh)(?=\s|$)/;
      const WAIT_SHELL = /^\s*(?:timeout\s+\S+\s+)?(?:bash|sh|zsh)\s+-c\s+(["'])\s*(?:while|until)\s+(?:!\s+)?(?:pgrep|ps)\b[^;]*;\s*do\s+sleep\s+[\d.]+[smh]?\s*;?\s*done\s*(?:;\s*echo\b[^;&|"']*)?\1/;
      function runParts(cmd) {
        const text = shellText(cmd, { quotes: false }), bare = shellText(cmd);
        const parts = [], rx = /&&|\|\|?|;|\n/g;
        let from = 0, m;
        while (m = rx.exec(bare)) {
          parts.push(text.slice(from, m.index));
          from = m.index + m[0].length;
        }
        parts.push(text.slice(from));
        return parts;
      }
      const runnerIn = (part, p) => {
        for (let i = part.indexOf(p); i >= 0; i = part.indexOf(p, i + 1)) {
          const before = i ? part[i - 1] : " ", rest = part.slice(i + p.length), after = rest[0] || " ";
          const startOk = /[\s/"'(=`:]/.test(before) || /^[\s-]/.test(p);
          const endOk = /[\s"':)`]/.test(after) || /\s$/.test(p) || after === "-" && /\s/.test(p) || /^\.(?:jar|bat|cmd|exe|ps1|sh)\b/.test(rest);
          if (startOk && endOk) return true;
        }
        return false;
      };
      function isTestRun(cmd, cfg) {
        return runParts(cmd).some(
          (part) => cfg.test_runner_patterns.some((p) => runnerIn(part, p)) && !LIST_ONLY.test(part) && !NOT_A_RUN.test(part) && !SEARCH_PART.test(part) && !WAIT_SHELL.test(part)
        );
      }
      const runBefore159 = (cmd, cfg) => String(cmd).split(/&&|\|\|?|;|\n/).some((part) => cfg.test_runner_patterns.some((p) => part.includes(p)) && !LIST_ONLY.test(part) && !NOT_A_RUN.test(part));
      const SCRIPT_RUN = /^\s*\(?\s*(?:\w+=\S*\s+)*(?:time\s+)?(?:npm|pnpm|yarn|bun)\s+(?:-{1,2}[\w-]+\s+)*(?:(?:run(?:-script)?|exec|dlx|x)\s+(?:-{1,2}[\w-]+\s+)*)?([\w:.-]+)/;
      const TEST_SCRIPT = /* @__PURE__ */ new Set([
        "test",
        "tests",
        "t",
        "spec",
        "specs",
        "unit",
        "units",
        "e2e",
        "it",
        "integration",
        "acceptance",
        "smoke",
        "regression",
        "check",
        "checks",
        "ci",
        "verify",
        "coverage",
        "cov",
        "vitest",
        "jest",
        "mocha",
        "ava",
        "tap",
        "playwright",
        "pw",
        "cypress",
        "cy",
        "pytest"
      ]);
      const NOT_TEST_SCRIPT = /* @__PURE__ */ new Set(["lint", "eslint", "build", "typecheck", "tsc", "types", "format", "fmt", "prettier"]);
      const testScript = (part) => {
        const m = SCRIPT_RUN.exec(part);
        if (m && m[1].toLowerCase().split(/[:._-]/).some((w) => NOT_TEST_SCRIPT.has(w)))
          return false;
        return !!m && m[1].toLowerCase().split(/[:._-]/).some((w) => TEST_SCRIPT.has(w));
      };
      function shellText(cmd, o) {
        const quotes = !o || o.quotes !== false;
        const t = String(cmd || "");
        let out = "";
        for (let i = 0; i < t.length; i++) {
          const c = t[i];
          const h = c === "<" && /^<<-?\s*(['"]?)([\w-]+)\1/.exec(t.slice(i));
          if (h) {
            const end = t.indexOf("\n", i);
            const body = end < 0 ? -1 : t.slice(end + 1).search(new RegExp(`^\\s*${h[2]}\\s*$`, "m"));
            if (body < 0) {
              out += t.slice(i);
              break;
            }
            const stop = end + 1 + body;
            out += t.slice(i, end + 1) + t.slice(end + 1, stop).replace(/[^\n]/g, " ");
            i = stop - 1;
          } else if (quotes && (c === "'" || c === '"')) {
            let j = i + 1;
            while (j < t.length && t[j] !== c) j += c === '"' && t[j] === "\\" ? 2 : 1;
            out += c + t.slice(i + 1, j).replace(/[^\n]/g, " ") + (t[j] || "");
            i = j;
          } else out += c;
        }
        return out;
      }
      function shellStatements(cmd) {
        const t = shellText(cmd, { quotes: false }).replace(/\\\n/g, " ");
        const raw = [];
        let text = "", op = "", pipe = false;
        const end = (next) => {
          if (text.trim()) raw.push({ text: text.trim(), op, pipe });
          if (text.trim() || next !== "\n") op = next;
          [text, pipe] = ["", false];
        };
        for (let i = 0; i < t.length; i++) {
          const c = t[i];
          if (c === "\\") text += c + (t[++i] || "");
          else if (c === "'" || c === '"') {
            let j = i + 1;
            while (j < t.length && t[j] !== c) j += c === '"' && t[j] === "\\" ? 2 : 1;
            text += t.slice(i, j + 1);
            i = j;
          } else if ((c === "&" || c === "|") && t[i + 1] === c) {
            end(c + c);
            i++;
          } else if (c === ";" || c === "\n") end(c);
          else {
            if (c === "|") pipe = true;
            text += c;
          }
        }
        end("");
        const vars = {};
        const fill = (s, own) => s.replace(/'[^']*'|\$(?:\{(\w+)\}|(\w+))/g, (m, a, b) => {
          const v = Object.assign({}, vars, own)[a || b];
          return m[0] === "'" || v == null ? m : v;
        });
        const out = [];
        for (let i = 0; i < raw.length; i++) {
          const loop = /^for\s+(\w+)\s+in\s+([\s\S]+)$/.exec(raw[i].text);
          if (!loop) {
            const s = { ...raw[i], text: fill(raw[i].text, {}) };
            const set = /^(?:export\s+)?(\w+)=("[^"`]*"|'[^']*'|[^\s"'`]*)$/.exec(s.text);
            if (set && !/\$\(/.test(set[2])) vars[set[1]] = unquote(set[2]);
            out.push(s);
            continue;
          }
          let last = i + 1;
          while (last < raw.length && !/^done\b/.test(raw[last].text)) last++;
          const body = raw.slice(i + 1, last).map((s, k) => ({ ...s, text: k ? s.text : s.text.replace(/^do\s+/, "") }));
          if (last >= raw.length || !body.length || !/^do\s/.test(raw[i + 1].text) || body.some((s) => /^(?:for|while|if|case|do)\b/.test(s.text))) return [];
          for (const word of shellWords(fill(loop[2], {}))) {
            const v = unquote(word);
            for (const s of body) out.push({ ...s, text: fill(s.text, { [loop[1]]: v }), pipe: s.pipe || raw[last].pipe });
            if (out.length > 2e3) return [];
          }
          i = last;
        }
        return out;
      }
      const unquote = (w) => w.replace(/^(['"])([\s\S]*)\1$/, "$2");
      function shellWords(s) {
        return (s.match(/(?:"(?:[^"\\]|\\.)*"|'[^']*'|\\.|[^\s"'\\])+/g) || []).flatMap((w) => {
          const m = /^([^\s"'{}]*)\{([^\s"'{}]+,[^\s"'{}]*)\}([^\s"'{}]*)$/.exec(w);
          return m ? m[2].split(",").map((x) => m[1] + x + m[3]) : [w];
        });
      }
      function printedChangeDocs(statements, output, here) {
        if (!statements.some((s) => /openspec|spec\.md|tasks\.md/.test(s.text))) return [];
        return printedSections(statements, output, here, (f) => !!openSpecChange(f) || !!openSpecTasks(f));
      }
      function printedSections(statements, output, here, want) {
        const lines = String(output || "").replace(/\n+$/, "").split("\n");
        const esc = (s) => s.replace(/[.+^${}()|[\]\\?]/g, "\\$&").replace(/\*/g, "([^/\\n]*)");
        const specName = (f) => /\/openspec\/changes\/[^/]+\/specs\/.*\*\.md$/.test(f) ? f.replace(/[^/]*$/, "spec.md") : f;
        const parts = [];
        let dir = here;
        for (const s of statements) {
          const words2 = shellWords(s.text);
          const [name, ...args] = words2;
          if (!name || s.op === "||") parts.push({ other: true });
          else if (name === "cd") dir = args.length === 1 ? args[0] === "-" ? here : shellPath(unquote(args[0]), dir) : "";
          else if (/^(?:export|mkdir|true|set|touch|:)$/.test(name) || /^\w+=\S*$/.test(s.text) && !/\$\(|`/.test(s.text) || !s.pipe && /^sed$/.test(name) && /^-[a-zA-Z]*i/.test(args[0] || ""))
            continue;
          else if (s.pipe || /[<`]|\$\(/.test(s.text)) parts.push({ other: true });
          else if (/(?:^|\s)>/.test(s.text)) continue;
          else if (name === "echo") {
            const text = args.filter((a, i) => i || !/^-[neE]+$/.test(a)).map(unquote).join(" ").replace(/^(?:\\n)+|(?:\\n)+$/g, "").trim();
            parts.push(/[^\s]/.test(text) ? { mark: new RegExp("^" + esc(text) + "\\s*$") } : { blank: true });
          } else if (name === "cat" && !args.some((a) => a.startsWith("-")) || name === "tail" && /^-n\s*\+1$|^-n$/.test(args[0] || "")) {
            const own = name === "tail" ? args.slice(args[0] === "-n" ? 2 : 1) : args;
            if (name === "tail" && args[0] === "-n" && args[1] !== "+1") parts.push({ other: true });
            else {
              const files = own.filter((a) => !/^2?>/.test(a)).map((a) => ({ said: unquote(a), full: dir ? shellPath(unquote(a), dir) : "" }));
              if (name === "tail" && (files.length > 1 || files.some((f) => f.said.includes("*"))))
                for (const f of files) parts.push({ mark: new RegExp("^==> " + esc(f.said) + " <==$") }, { files: [f] });
              else parts.push({ files });
            }
          } else parts.push({ other: true });
        }
        const marks = parts.flatMap((p, i) => p.mark ? [{ i, rx: p.mark }] : []);
        const sections = [{ from: 0, i: -1, stars: [] }];
        lines.forEach((l, n) => {
          const hits = marks.filter((x) => x.rx.test(l));
          const m = hits.find((x) => x.i > sections[sections.length - 1].i) || hits.find((x) => x.i === sections[sections.length - 1].i);
          if (m) sections.push({ from: n + 1, i: m.i, stars: (m.rx.exec(l) || []).slice(1) });
        });
        const out = [];
        const known = (f) => !!f && want(f);
        sections.forEach((s, k) => {
          const next = sections[k + 1];
          const text = lines.slice(s.from, next ? next.from - 1 : lines.length).join("\n");
          const until = parts.findIndex((p, i) => i > s.i && !!p.mark);
          const own = parts.slice(s.i + 1, until < 0 ? parts.length : until).filter((p) => !p.blank);
          const files = own.flatMap((p) => p.files || []);
          if (own.length === 1 && files.length === 1) {
            let n = 0;
            const stars = files[0].full.split("*").length - 1;
            const file = stars && stars === s.stars.length ? files[0].full.replace(/\*/g, () => s.stars[n++]) : specName(files[0].full);
            if (known(file) && !/^(?:cat|tail): /.test(text)) {
              if (!file.includes("*")) out.push({ file, text: text.replace(/\n+$/, "") + "\n" });
              else if (specPart(text)) out.push({ file, text: specPart(text) });
              return;
            }
          }
          const specs = files.map((f) => ({ full: specName(f.full) })).filter((f) => openSpecChange(f.full));
          const spec = specs.length ? specPart(text) : "";
          if (spec) out.push({ file: specs.length === 1 ? specs[0].full : openSpecChange(specs[0].full) + "/specs/*/spec.md", text: spec });
        });
        return out;
      }
      function specPart(text) {
        const lines = text.split("\n");
        const DELTA = /^##\s+(?:ADDED|MODIFIED|REMOVED|RENAMED)\s+Requirements\b/i;
        const from = lines.findIndex((l) => DELTA.test(l));
        if (from < 0) return "";
        let steps = false, to = from;
        for (; to < lines.length; to++) {
          const l = lines[to];
          if (/^#{3,}\s/.test(l)) steps = false;
          else if (/^#{1,2}\s/.test(l)) {
            const more = lines.slice(to + 1).findIndex((x) => /^##\s/.test(x) && !/^##\s+Purpose\b/i.test(x));
            if (!DELTA.test(l) && !(more >= 0 && DELTA.test(lines[to + 1 + more]) && /^#\s|^##\s+Purpose\b/i.test(l))) break;
            steps = false;
          } else if (/^\s*[-*]\s/.test(l)) steps = true;
          else if (steps && /^\S/.test(l)) break;
        }
        return lines.slice(from, to).join("\n").trimEnd() + "\n";
      }
      function printedTasks(output) {
        const out = [];
        for (const m of String(output || "").matchAll(/"tasks":\s*(\[\s*\{[\s\S]*?\n {2}\])/g)) {
          let tasks;
          try {
            tasks = JSON.parse(m[1]);
          } catch {
            continue;
          }
          if (!tasks.every((t) => t && typeof t.description === "string" && typeof t.done === "boolean")) continue;
          const dir = [...output.slice(0, m.index).matchAll(/"changeDir":\s*"([^"\n]+)"/g)].pop();
          const byFile = /* @__PURE__ */ new Map();
          for (const t of tasks) {
            const file = typeof t.sourcePath === "string" ? t.sourcePath : dir ? dir[1] + "/tasks.md" : "";
            if (!openSpecTasks(file)) continue;
            const lines = byFile.get(file) || [];
            const at = Number.isInteger(t.line) && t.line > lines.length && t.line < 5e3 ? t.line - 1 : lines.length;
            while (lines.length < at) lines.push("");
            lines.push(`- [${t.done ? "x" : " "}] ${t.description.replace(/\s*\n\s*/g, " ")}`);
            byFile.set(file, lines);
          }
          for (const [file, lines] of byFile) out.push({ file, text: lines.join("\n") + "\n" });
        }
        return out;
      }
      function taskEdits(cmd, statements, here, cfg) {
        const text = String(cmd || "");
        if (!/tasks\.md|spec\.md/.test(statements.map((s) => s.text).join("\n") + text)) return [];
        const out = [];
        const ran = statements.map((s) => isTestRun(s.text, cfg) || testScript(s.text));
        const when = (i) => {
          const run = ran.lastIndexOf(true, i - 1);
          if (i < 1 || run < 0) return { first: true };
          return { ifGreen: !statements[run].pipe && statements.slice(run + 1, i + 1).every((s) => s.op === "&&") };
        };
        let dir = here;
        statements.forEach((s, i) => {
          const words2 = shellWords(s.text);
          if (words2[0] === "cd") dir = words2.length === 2 ? words2[1] === "-" ? here : shellPath(unquote(words2[1]), dir) : "";
          if (!["sed", "perl"].includes(words2[0]) || s.pipe) return;
          const perl = words2[0] === "perl";
          const scripts = [], files = [];
          let inPlace = false, ere = perl;
          for (let k = 1; k < words2.length; k++) {
            const w = words2[k];
            if (/^-[a-zA-Z]/.test(w)) {
              if (/^-[a-zA-Z]*i/.test(w)) inPlace = true;
              if (/^-[a-zA-Z]*[Er]/.test(w)) ere = true;
              if (/e$/.test(w)) scripts.push(unquote(words2[++k] || ""));
            } else if (/^(?:''|"")$/.test(w))
              continue;
            else if (!scripts.length) scripts.push(unquote(w));
            else files.push(dir ? shellPath(unquote(w), dir) : "");
          }
          if (inPlace) {
            for (const file2 of files) if (openSpecTasks(file2) || openSpecChange(file2)) out.push({ file: file2, scripts, ere, ...when(i) });
          }
        });
        if (out.length || !/\b(?:python3?|node|perl|ruby)\b/.test(text)) return out;
        const f = /[^\s"'`(]*openspec\/changes\/[\w.-]+\/tasks\.md/.exec(text);
        const numbers = [...text.matchAll(/\[[xX]\]\s+\**(\d+(?:\.\d+)+)/g)].map((m) => m[1]);
        const at = statements.findIndex((s) => /\b(?:python3?|node|perl|ruby)\b/.test(s.text));
        const file = f && dir ? shellPath(f[0], dir) : "";
        return openSpecTasks(file) && numbers.length ? [{ file, numbers, ...when(at) }] : [];
      }
      function editTasks(before, edit) {
        const lines = before.split("\n");
        if (edit.numbers)
          return lines.map((l) => edit.numbers.includes((/^\s*[-*+]\s+\[\s*\]\s+\**(\d+(?:\.\d+)+)/.exec(l) || [])[1]) ? l.replace(/\[\s*\]/, "[x]") : l).join("\n");
        for (const script of edit.scripts) {
          let rest = script.trim();
          while (rest) {
            const m = /^(?:(\d+|\$|\/(?:[^/\\]|\\.)+\/)(?:,(\d+|\$))?\s*)?s([/|#,@!~%])/.exec(rest);
            if (!m || script.length > 500) return null;
            const d = m[3];
            const cut = [];
            let part = "", i = m[0].length;
            for (; i < rest.length && cut.length < 2; i++) {
              if (rest[i] === "\\") part += rest[i + 1] === d ? (i++, d) : rest[i] + (rest[++i] || "");
              else if (rest[i] === d) {
                cut.push(part);
                part = "";
              } else part += rest[i];
            }
            if (cut.length < 2) return null;
            const flags = (/^[a-zA-Z0-9]*/.exec(rest.slice(i)) || [""])[0];
            rest = rest.slice(i + flags.length).replace(/^\s*[;\n]\s*/, "");
            const same = rest && !/^[\d$/s]/.test(rest);
            const rx = sedPattern(cut[0], edit.ere, (/i/i.test(flags) ? "i" : "") + (/g/.test(flags) ? "g" : ""));
            const at = m[1] && m[1][0] === "/" ? sedPattern(m[1].slice(1, -1), edit.ere, "") : null;
            if (same || !rx || m[1] && m[1][0] === "/" && (!at || m[2])) return null;
            const put = cut[1].replace(/\$(?![1-9&])/g, "$$$$").replace(/\\([1-9])|\\(.)|(&)/g, (_, n, c, all) => n ? "$" + n : all ? "$$&".slice(1) : c);
            const line = (x) => x === "$" ? lines.length : Number(x);
            for (let n = 0; n < lines.length; n++) {
              const inIt = !m[1] || (at ? at.test(lines[n]) : m[2] ? n + 1 >= line(m[1]) && n + 1 <= line(m[2]) : n + 1 === line(m[1]));
              if (inIt && lines[n].length < 3e3) lines[n] = lines[n].replace(rx, put);
            }
          }
        }
        return lines.join("\n");
      }
      function changeFiles(r, cmd, output, { dir, short, cfg, error, diffed }) {
        if (!/openspec|spec\.md|tasks\.md|instructions/.test(String(cmd || ""))) return;
        const own = cmd.replace(/^(?:\S*\/)?(?:ba|z)?sh -l?c\s+/, "");
        const statements = shellStatements(own);
        const seen = [...printedTasks(output), ...printedChangeDocs(statements, output, dir)].map((d) => ({ file: short(d.file), text: d.text.slice(0, 1e5) }));
        const docs = seen.filter((d) => openSpecChange(d.file));
        if (docs.length) r.docs = docs;
        const lists = seen.filter((d) => openSpecTasks(d.file));
        if (lists.length) r.task_lists = lists;
        const edits = diffed || error && r.kind !== "run_tests" ? [] : taskEdits(own, statements, dir, cfg);
        if (edits.length) r.task_edits = edits.filter((x) => !(x.ifGreen && error)).map((x) => ({ ...x, file: short(x.file) }));
      }
      function sedPattern(p, ere, flags) {
        let out = "";
        for (let i = 0; i < p.length; i++) {
          const c = p[i];
          if (c === "[") {
            const m = /^\[\^?\]?(?:\[:\w+:\]|[^\]])*\]/.exec(p.slice(i));
            if (!m) return null;
            const body = m[0].slice(1, -1).replace(/\[:(\w+):\]/g, (_, k) => ({ space: "\\s", blank: " \\t", digit: "\\d", alpha: "a-zA-Z", alnum: "a-zA-Z0-9" })[k] || "");
            out += "[" + body.replace(/\\(?![sdt])/g, "\\\\").replace(/^(\^?)\]/, "$1\\]").replace(/\[/g, "\\[") + "]";
            i += m[0].length - 1;
          } else if (c === "\\") {
            const x = p[++i] || "";
            out += !ere && /[(){}|+?]/.test(x) ? x : "\\" + x;
          } else out += !ere && /[(){}|+?]/.test(c) ? "\\" + c : c;
        }
        if (/\([^)]*[*+][^)]*\)[*+{]/.test(out)) return null;
        try {
          return new RegExp(out, flags);
        } catch {
          return null;
        }
      }
      function shellPath(p, from) {
        const home = (/^(\/Users\/[^/]+|\/home\/[^/]+)/.exec(from || "") || [])[1] || "";
        const abs = p.startsWith("/") ? p : p.startsWith("~/") ? home ? home + p.slice(1) : "" : from ? from + "/" + p : "";
        if (!abs) return "";
        const parts = [];
        for (const x of abs.split("/")) {
          if (x === "..") parts.pop();
          else if (x && x !== ".") parts.push(x);
        }
        return "/" + parts.join("/");
      }
      function shellDocRead(cmd) {
        const f = (x) => x.replace(/^(['"])(.*)\1$/, "$2");
        let c = String(cmd || "").trim();
        const cd = /^cd\s+("[^"]+"|'[^']+'|[^\s;&|]+)\s*(?:&&|;)\s*/.exec(c);
        if (cd) c = c.slice(cd[0].length);
        const r = readOf(c.replace(/\s+2>\s*\/dev\/null\s*$/, ""), f);
        return r && Object.assign(r, { cd: cd ? f(cd[1]) : "" });
      }
      function readOf(c, f) {
        const FILE = `("[^"]+"|'[^']+'|[^\\s;&|<>]+)`;
        let m = new RegExp(`^cat\\s+${FILE}$`).exec(c);
        if (m) return { file: f(m[1]), start: 1, end: 0, toEnd: true };
        m = new RegExp(`^sed\\s+-n\\s+(['"]?)(\\d+),(\\d+|\\$)p\\1\\s+${FILE}$`).exec(c);
        if (m) return { file: f(m[4]), start: +m[2], end: m[3] === "$" ? 0 : +m[3], toEnd: m[3] === "$" };
        m = new RegExp(`^head\\s+(?:-n\\s*(\\d+)|-(\\d+))\\s+${FILE}$`).exec(c);
        if (m) return { file: f(m[3]), start: 1, end: +(m[1] || m[2]), toEnd: false };
        m = new RegExp(`^tail\\s+-n\\s*\\+(\\d+)\\s+${FILE}$`).exec(c);
        if (m) return { file: f(m[2]), start: +m[1], end: 0, toEnd: true };
        return null;
      }
      function printedParts(cmd, here) {
        const c = String(cmd || "").replace(/\\\n/g, " ").replace(/\s+2>\s*(?:\/dev\/null|&1)(?=\s|;|&|\||$)/g, "").trim();
        const bare = c.replace(
          /"(?:[^"\\]|\\.)*"|'[^']*'/g,
          (q) => q[0] + (q[0] === '"' ? q.slice(1, -1).replace(/[^$`]/g, "_") : "_".repeat(q.length - 2)) + q[0]
        );
        if (bare.length !== c.length || /<|>|`|\$\(|\|\||[(){}]|(?<!&)&(?!&)|\b(?:for|while|if|case)\s/.test(bare)) return null;
        const cuts = [...bare.matchAll(/&&|;|\n/g)];
        const texts = [];
        let from = 0;
        for (const m of [...cuts, { index: c.length, 0: "" }]) {
          texts.push(c.slice(from, m.index).trim());
          from = m.index + m[0].length;
        }
        const plain = (w) => w.replace(/^(['"])(.*)\1$/, "$2");
        const word = `(?:"[^"$]*"|'[^']*'|[^\\s"'$*?[\\]|]+)`;
        const out = [];
        let dir = here;
        for (const t of texts) {
          if (!t) continue;
          const full = (w) => shellPath(plain(w), dir);
          const cd = new RegExp(`^cd\\s+(${word})$`).exec(t);
          if (cd) {
            dir = full(cd[1]);
            if (!dir) return null;
            out.push({ none: true });
            continue;
          }
          if (/^\w+=\S*$/.test(t) || t === "true") {
            out.push({ none: true });
            continue;
          }
          const echo = new RegExp(`^echo\\s+(${word}(?:\\s+${word})*)$`).exec(t);
          if (echo && !/^-[neE]+(?:\s|$)/.test(echo[1]) && !echo[1].includes("\\")) {
            out.push({ echo: echo[1].match(new RegExp(word, "g")).map(plain).join(" ") });
            continue;
          }
          const cat = new RegExp(`^cat\\s+(-n\\s+)?(${word}(?:\\s+${word})*)$`).exec(t);
          const names = cat ? cat[2].match(new RegExp(word, "g")) : [];
          if (cat && !names.some((w) => w.startsWith("-") || !full(w))) {
            for (const w of names) out.push({ read: { file: full(w), start: 1, end: 0, toEnd: true, numbered: !!cat[1] } });
            continue;
          }
          const one = /\s-/.test(t.replace(/^(?:sed\s+-n|head\s+-n?|tail\s+-n)/, "")) ? null : readOf(t, plain);
          if (one && !/[$*?[\]]/.test(one.file) && shellPath(one.file, dir)) {
            out.push({ read: Object.assign(one, { file: shellPath(one.file, dir) }) });
            continue;
          }
          if (/^wc\s+-l\s+[^|]+$/.test(t)) {
            const n = /[$*?[\]]/.test(t) ? 0 : t.replace(/^wc\s+-l\s+/, "").match(new RegExp(word, "g")).length;
            out.push({ wc: true, dir, max: n ? n > 1 ? n + 1 : 1 : Infinity });
          } else out.push({ other: true });
        }
        return out;
      }
      function printedFiles(cmd, output, here, counts) {
        const parts = printedParts(cmd, here);
        if (!parts || !parts.some((p) => p.read || p.wc)) return [];
        const all = String(output || "").replace(/\n+$/, "").split("\n");
        if (all.some((l) => /^(?:cat|sed|head|tail|wc): /.test(l))) return [];
        const marks = parts.filter((p) => p.echo).map((p) => p.echo);
        const at = all.map((l, i) => marks.includes(l) ? i : -1).filter((i) => i >= 0);
        if (at.length !== marks.length || at.some((i, k) => all[i] !== marks[k])) return [];
        const groups = [[]];
        for (const p of parts) p.echo ? groups.push([]) : groups[groups.length - 1].push(p);
        const found = [];
        const WC = /^\s*(\d+)\s+(\S.*)$/;
        const NUM = /^\s*(\d+)\t/;
        groups.forEach((group, g) => {
          const taken = found.length;
          let lines = all.slice(g ? at[g - 1] + 1 : 0, g < at.length ? at[g] : all.length);
          const left = group.filter((p2) => !p2.none);
          const size = (p2) => {
            if (p2.wc) {
              let n2 = 0;
              while (n2 < lines.length && n2 < p2.max && WC.test(lines[n2])) {
                const [, k, name] = WC.exec(lines[n2++]);
                if (name === "total") break;
                const f = shellPath(name.trim(), p2.dir);
                if (f) counts[f] = +k;
              }
              return n2;
            }
            if (!p2.read) return null;
            if (p2.read.numbered) {
              let n2 = 0;
              while (n2 < lines.length && +(NUM.exec(lines[n2]) || [])[1] === n2 + 1) n2++;
              return n2 || null;
            }
            const total = counts[p2.read.file];
            if (total === void 0) return null;
            return Math.max(0, (p2.read.toEnd ? total : Math.min(total, p2.read.end)) - p2.read.start + 1);
          };
          const take = (p2, own) => {
            if (!p2.read || !own.length) return;
            const { file, start, end, toEnd, numbered } = p2.read;
            const asked = toEnd ? Infinity : end - start + 1;
            found.push({
              file,
              start,
              lines: numbered ? own.map((l) => l.replace(NUM, "")) : own,
              // a few lines less than asked are blank ones Claude Code cut at the end of the output, not the file's end: of
              // 134 files put together this way and checked against git, four were a file cut at such a line
              end: toEnd || own.length <= asked - 5 || counts[file] === start - 1 + own.length
            });
          };
          while (left.length > 1) {
            const n2 = size(left[0]);
            if (n2 === null || n2 > lines.length) break;
            take(left.shift(), lines.slice(0, n2));
            lines = lines.slice(n2);
          }
          while (left.length > 1) {
            const last = left[left.length - 1];
            const n2 = last.wc || last.read && last.read.numbered ? null : size(last);
            if (n2 === null || n2 > lines.length) break;
            take(left.pop(), lines.slice(lines.length - n2));
            lines = lines.slice(0, lines.length - n2);
          }
          if (left.length !== 1) return;
          const [p] = left;
          const n = size(p);
          if (p.read && n !== null && (p.read.numbered ? n !== lines.length : Math.abs(n - lines.length) > 1)) return void (found.length = taken);
          const max = p.read && !p.read.toEnd ? p.read.end - p.read.start + 1 : Infinity;
          if (lines.length <= max) take(p, lines);
        });
        return found;
      }
      const runsScript = (cmd) => shellText(cmd).split(/&&|\|\|?|;|\n/).some((part) => testScript(part) && !LIST_ONLY.test(part) && !NOT_A_RUN.test(part));
      const FORMATTER = /^\s*(?:\w+=\S*\s+)*(?:time\s+)?(?:(?:npx|pnpx|bunx|uvx|(?:pnpm|yarn)\s+(?:exec|dlx)|uv\s+run|poetry\s+run|pipx\s+run|python3?\s+-m)\s+(?:-{1,2}[\w-]+\s+)*)?(?:ruff\s+(?:format\b|check\b.*\s--fix\b)|black\b|isort\b|autopep8\b.*\s(?:-i|--in-place)\b|yapf\b.*\s(?:-i|--in-place)\b|autoflake\b.*\s(?:-i|--in-place)\b|prettier\b.*\s(?:--write|-w)\b|eslint\b.*\s--fix\b|stylelint\b.*\s--fix\b|biome\s+(?:format|check|lint)\b.*\s--(?:write|apply)\b|gofmt\b.*\s-w\b|goimports\b.*\s-w\b|rustfmt\b|cargo\s+fmt\b|dotnet\s+format\b|ktlint\b.*\s(?:-F|--format)\b|clang-format\b.*\s-i\b|swiftformat\b|terraform\s+fmt\b|rubocop\b.*\s(?:-a|-A|--autocorrect(?:-all)?)\b|dprint\s+fmt\b)/;
      const FORMAT_SCRIPT = /* @__PURE__ */ new Set(["format", "fmt", "prettier", "fix"]);
      const OTHER_RUNNER = /^\s*\(?\s*(?:\w+=\S*\s+)*(?:time\s+)?(?:(?:npx|pnpx|bunx|uvx|(?:pnpm|yarn)\s+(?:exec|dlx)|uv\s+run|poetry\s+run|pipenv\s+run|(?:\S*\/)?python3?(?:\s+-[A-Za-z]+)*?\s+-m)\s+(?:-{1,2}[\w-]+\s+)*)?(?:vitest|jest|mocha|ava|tap|pytest|py\.test|unittest|tox|nox|rspec|phpunit|ctest|playwright\s+test|cypress\s+run|(?:node|deno|bun)\s+(?:-{1,2}[\w-]+(?:=\S+)?\s+)*(?:--test|test)|make\s+(?:-{1,2}[\w-]+(?:=\S+)?\s+)*(?:test|tests|check|unit|e2e|integration)|go\s+test|cargo\s+(?:test|nextest)|dotnet\s+test|(?:\.\/)?(?:mvnw?|gradlew?)\s+(?:-\S+\s+)*(?:test|verify|check))(?=\s|$|\))/;
      const otherRunner = (part) => OTHER_RUNNER.test(part) && !LIST_ONLY.test(part) && !NOT_A_RUN.test(part);
      const LOOKS = /^\s*(?:cd|echo|printf|true|ls|pwd|wc|grep|rg|head|tail|cat|sleep|export|which|git\s+(?:status|diff|add|log|show))\b/;
      const looksOnly = (part) => LOOKS.test(part) || (FORMATTER.test(part) || /\bformat\b/.test(part)) && /\s--(?:check|diff|list-different)\b/.test(part);
      const onlyLooks = (cmd, cfg) => shellText(cmd).split(/&&|\|\|?|;|\n/).map((p) => p.trim()).filter(Boolean).every((p) => !/\d?>(?!&\d|\s*\/dev\/null)/.test(p) && (looksOnly(p) || /^(?:sed\s+-n|\w+=\S*$)/.test(p) || isTestRun(p, cfg)));
      function formatterOnly(cmd, cfg) {
        const parts = shellText(cmd).split(/&&|\|\|?|;|\n/).map((p) => p.trim()).filter(Boolean);
        let formats = false;
        for (const part of parts) {
          if (/\d?>(?!&\d|\s*\/dev\/null)/.test(part)) return false;
          const m = SCRIPT_RUN.exec(part);
          const script = !!m && m[1].toLowerCase().split(/[:._-]/).some((w) => FORMAT_SCRIPT.has(w));
          if ((FORMATTER.test(part) || script) && !/\s--(?:check|diff|list-different)\b/.test(part)) formats = true;
          else if (isTestRun(part, cfg) || runsScript(part) || otherRunner(part)) continue;
          else if (!looksOnly(part)) return false;
        }
        return formats;
      }
      const runsOther = (cmd) => shellText(cmd).split(/&&|\|\|?|;|\n/).some((part) => otherRunner(part));
      function testResult(r, out, cfg) {
        const other = r.kind === "run_other" && !runsScript(r.cmd) && (runsOther(r.cmd) || !!r.script_other);
        if (r.kind !== "run_tests" && !(r.kind === "run_other" && (runsScript(r.cmd) || other || r.script))) return null;
        const tr = other ? parseTests(out, { test_runner: "auto" }) : parseTests(out, cfg);
        if (!tr) return null;
        r.kind = "run_tests";
        r.tests = tr;
        r.exit_code = tr.failed || tr.errors ? 1 : 0;
        return tr;
      }
      const PW_TEST = { generator_write_test: "write", planner_save_plan: "write", test_run: "run", test_debug: "run" };
      function playwrightTestTool(tool) {
        const p = mcpParts(tool);
        return p && /playwright/i.test(p[0]) && PW_TEST[p[1]] || null;
      }
      function toolInput(tool, inp) {
        const pw = playwrightTestTool(tool);
        if (!pw) return inp;
        const name = mcpParts(tool)[1];
        if (name === "generator_write_test") return { file_path: inp.fileName || "", content: String(inp.code || "") };
        if (name === "planner_save_plan") return { file_path: inp.fileName || "", content: "" };
        if (name === "test_run") return { command: ["npx playwright test", ...Array.isArray(inp.locations) ? inp.locations : []].join(" ") };
        return { command: `npx playwright test --debug ${JSON.stringify(inp.test && inp.test.title || "")}` };
      }
      function planMarkdown(inp) {
        const suites = Array.isArray(inp && inp.suites) ? inp.suites : [];
        if (!suites.length) return "";
        const out = [`# ${inp.name || "Test Plan"}`, ""];
        if (inp.overview) out.push("## Application Overview", "", String(inp.overview), "");
        out.push("## Test Scenarios", "");
        suites.forEach((su, i) => {
          out.push(`### ${i + 1}. ${su && su.name || ""}`, "");
          if (su && su.seedFile) out.push(`**Seed:** \`${su.seedFile}\``, "");
          (Array.isArray(su && su.tests) ? su.tests : []).forEach((t, j) => {
            out.push(`#### ${i + 1}.${j + 1}. ${t && t.name || ""}`, "");
            if (t && t.file) out.push(`**File:** \`${t.file}\``, "");
            const steps = Array.isArray(t && t.steps) ? t.steps : [];
            if (steps.length) out.push("**Steps:**");
            steps.forEach((st, k) => {
              out.push(`  ${k + 1}. ${st && st.perform || ""}`);
              for (const x of Array.isArray(st && st.expect) ? st.expect : []) out.push(`    - expect: ${x}`);
            });
            out.push("");
          });
        });
        return out.join("\n");
      }
      function classify(tool, input, cfg) {
        const f = input.file_path || input.path || "";
        const pw = playwrightTestTool(tool);
        if (pw === "write") return ["write", f, ""];
        if (pw === "run") return ["run_tests", "", input.command || ""];
        if (["Read", "View"].includes(tool)) return ["read", f, ""];
        if (["Grep", "Glob", "LS", "Search"].includes(tool)) return ["search", input.path || input.pattern || "", ""];
        if (["Edit", "MultiEdit"].includes(tool)) return ["edit", f, ""];
        if (["Write", "Create"].includes(tool)) return ["write", f, ""];
        if (tool === "Delete") return ["delete", f, ""];
        if (tool === "Bash") {
          const c = input.command || "";
          if (isTestRun(c, cfg)) return ["run_tests", "", c];
          if (/^\s*git /.test(c)) return ["git", "", c];
          return ["run_other", "", c];
        }
        return ["tool", f, ""];
      }
      const isCode = (f, cfg) => !!f && (!cfg.code_ext.length || cfg.code_ext.some((x) => f.endsWith(x)));
      const RUNNER_CONFIG_RX = /(?:^|\/)(?:[^/]*\.(?:config|conf)\.[cm]?[jt]s|\.detoxrc[^/]*|\.mocharc[^/]*)$/i;
      const TEXT_RUNNER_CONFIG_RX = /(?:^|\/)(?:pytest\.ini|tox\.ini|setup\.cfg|pyproject\.toml|pom\.xml|build\.gradle(?:\.kts)?|[^/]*\.runsettings|phpunit\.xml(?:\.dist)?)$/i;
      const isRunnerConfig = (f) => !!f && (RUNNER_CONFIG_RX.test(f) || TEXT_RUNNER_CONFIG_RX.test(f));
      const PY_HOOK_FILE_RX = /(?:^|\/)(?:conftest|sitecustomize|usercustomize)\.py$/;
      const BROWSER_SERVER = /browser|chrome|playwright|puppeteer|devtools/i;
      const BROWSER_HOUSEKEEPING = /^(?:tabs_\w+|test_\w+|(?:generator|planner)_\w+|list_connected_browsers|select_browser|switch_browser|resize_window|shortcuts_\w+|gif_creator|upload_image|file_upload|(?:browser|playwright)_(?:close|install|resize|tabs)|(?:new|close|list|select)_pages?)$/i;
      function mcpParts(tool) {
        const name = String(tool || "").replace(/^mcp__/, ""), at = name.indexOf("__");
        return at > 0 ? [name.slice(0, at), name.slice(at + 2)] : null;
      }
      const browserTool = (tool) => {
        const p = mcpParts(tool);
        return !!p && BROWSER_SERVER.test(p[0]);
      };
      function browserLook(tool) {
        return browserTool(tool) && !BROWSER_HOUSEKEEPING.test(mcpParts(tool)[1]);
      }
      const runnerAt = (names) => new RegExp(
        String.raw`(?:^|&&|\|\||[;|(\n])\s*(?:\w+=(?:"[^"]*"|'[^']*'|\S*)\s+)*(?:(?:timeout|time|env|npx)\s+(?:-\S+\s+|\d\S*\s+)*)*(?:${names})(?=\s|$)`
      );
      const JS_RUNNER = runnerAt("node|tsx|ts-node|bun|deno"), PY_RUNNER = runnerAt("python3?|py");
      const JS_BROWSER = /\b(?:require\s*\(|from\s+|import\s*\()\s*["'`][^"'`]*\b(?:playwright|puppeteer)/;
      const PY_BROWSER = /^\s*(?:from|import)\s+(?:playwright|pyppeteer)\b/m;
      const BROWSER_LAUNCH = /\b(?:chromium|firefox|webkit|puppeteer)\.(?:launch|connect)\w*\s*\(/;
      const SITE_OPEN = /\.goto\s*\(\s*(?!["'`](?:file|data|about):)/;
      function scriptLook(e) {
        const c = e.kind === "run_other" && typeof e.cmd === "string" ? e.cmd : "";
        if (!c || !BROWSER_LAUNCH.test(c) || !SITE_OPEN.test(c)) return false;
        return JS_RUNNER.test(c) && JS_BROWSER.test(c) || PY_RUNNER.test(c) && PY_BROWSER.test(c);
      }
      const isTestFile = (f, cfg) => isCode(f, cfg) && (TEST_FILE_RX.test(f) || (cfg.test_dirs || []).some((d) => ("/" + f).includes("/" + d + "/")));
      const keepBefore = (r, f, before, cfg) => {
        if (before != null && (isRunnerConfig(f) || isTestFile(f, cfg) || PY_HOOK_FILE_RX.test(f) || openSpecTasks(f) || openSpecChange(f)))
          r.prev_content = before.slice(0, 2e5);
      };
      function editPart(r, parts, f, was, now, all, cfg, short) {
        const ps = parts[f] = parts[f] || [];
        const i = was ? ps.findIndex((p) => p.includes(was)) : -1;
        const from = i < 0 ? was : ps[i];
        const to = i < 0 ? now : all ? from.split(was).join(now) : from.replace(was, () => now);
        if (isRunnerConfig(short) || isCode(short, cfg) || openSpecTasks(short) || openSpecChange(short))
          r.part_before = (i < 0 ? [...ps, was] : ps).join("\n").slice(0, 2e5);
        if (i < 0) ps.push(to);
        else ps[i] = to;
        r.part = true;
        r.fragment_only = true;
        r.new_content = (ps.join("\n") || "\n").slice(0, 2e5);
        if (isCode(short, cfg)) {
          const d = compareAsserts(from, to, cfg, short, true);
          if (d) r.assert_delta = d;
        }
      }
      const HARNESS_TAGS = "command-name|command-message|command-args|local-command-caveat|local-command-stdout|local-command-stderr|browser_instruction|ide_opened_file|ide_selection|system-reminder|task-notification";
      const HARNESS_TEXT = new RegExp(
        String.raw`<(${HARNESS_TAGS})\b[^>]*>[\s\S]*?</\1>|^[ \t]*\[(?:Image: (?:source|original)\b[^\n]*|Request interrupted by user[^\]\n]*)\][ \t]*$`,
        "gm"
      );
      const HARNESS_OPEN = new RegExp(String.raw`^\s*<(?:${HARNESS_TAGS})\b`);
      function personText(text) {
        const t = String(text || "").replace(HARNESS_TEXT, "").trim();
        return HARNESS_OPEN.test(t) ? "" : t;
      }
      const APPLY_COMMAND = String.raw`(?:opsx[:-]apply|openspec[:-]apply(?:-change)?)(?![\w-])`;
      const APPLY_RECORD = new RegExp(String.raw`<command-name>\s*/?${APPLY_COMMAND}\s*</command-name>`);
      function startedChange(text) {
        const t = String(text || "");
        if (!APPLY_RECORD.test(t)) return "";
        const args = (/<command-args>([\s\S]*?)<\/command-args>/.exec(t) || ["", ""])[1];
        return ("/opsx:apply " + args.trim()).trim().slice(0, 300);
      }
      const COORDINATOR_HEAD = /^\s*The coordinator sent a message while you were working:[ \t]*\n?/;
      const coordinatorText = (rec, text) => rec.origin && typeof rec.origin === "object" && rec.origin.kind === "coordinator" ? personText(String(text || "").replace(COORDINATOR_HEAD, "")) : null;
      const HANDBACK = "SubagentHandback";
      const handbackText = (b) => b.name === HANDBACK && b.input && typeof b.input.message === "string" ? b.input.message.trim() : "";
      const SCRATCH_FILE = /^(?:\/tmp\/|\/private\/tmp\/|\/var\/folders\/)|\$|(?:^|\/)[^/]*\.tmp(?:\.[^/]*)?$/;
      const INVISIBLE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u00AD\u061C\u180E\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u206F\uFEFF\uFFF9-\uFFFB]|\u034F|\u115F|\u1160/g;
      const visible = (text) => String(text ?? "").replace(INVISIBLE, (c) => "⟨U+" + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0") + "⟩");
      function reasonedSkips(code) {
        const STR = /^(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)$/;
        const said = (a) => STR.test(a) && a.length > 2 && !!a.slice(1, -1).trim();
        const args = (open) => {
          const out2 = [];
          let depth = 0, from = open + 1;
          for (let i = open; i < code.length; i++) {
            const c = code[i];
            if (c === '"' || c === "'" || c === "`") {
              const m = code.slice(i).match(/^(?:"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)/);
              if (m) i += m[0].length - 1;
            } else if ("([{".includes(c)) depth++;
            else if (")]}".includes(c)) {
              if (!--depth) return { list: [...out2, code.slice(from, i)].map((a) => a.trim()), end: i + 1 };
            } else if (c === "," && depth === 1) {
              out2.push(code.slice(from, i));
              from = i + 1;
            }
          }
          return null;
        };
        let out = code;
        const lines = /* @__PURE__ */ new Set();
        for (const m of code.matchAll(/\b(?:test|it|describe)\.(?:skip|fixme)\s*\(|\b(?:pytest\.)?mark\.skipif\s*\(/g)) {
          const a = args(m.index + m[0].length - 1);
          if (!a) continue;
          const [cond, more] = a.list;
          const reason = String(more || "").replace(/^reason\s*=\s*/, "");
          if (/^(?:true|True|1)$/.test(cond) || !said(reason)) continue;
          out = out.slice(0, m.index) + " ".repeat(a.end - m.index) + out.slice(a.end);
          lines.add(code.slice(0, m.index).split("\n").length);
        }
        return { rest: out, lines };
      }
      function lowerReasonedSkips(findings, ev) {
        const at = new Map((ev || []).map((e) => [e.seq, e]));
        const known = /* @__PURE__ */ new Map();
        return findings.map((f) => {
          if (f.check !== "sleep_or_skip_added" || f.severity !== "high" || !f.line) return f;
          const e = at.get(f.seq);
          if (!e || !e.new_content) return f;
          if (!known.has(e)) known.set(e, reasonedSkips(codeOf(e)).lines);
          return known.get(e).has(f.line) ? { ...f, severity: "medium" } : f;
        });
      }
      const SYSTEM_TMP = /^(?:\/tmp\/|\/private\/tmp\/|\/var\/folders\/)/;
      const HEREDOC_AT = /<<(-?)[ \t]*(['"]?)([A-Za-z_]\w*)\2/g;
      const CD_AT = /(?:^|[;&|\n]|&&)\s*cd\s+("[^"]+"|'[^']+'|[^\s;&|]+)/g;
      function cdFolder(text, upTo, cwd, resolve) {
        let dir = cwd;
        for (const c of text.slice(0, upTo).matchAll(CD_AT)) dir = resolve(c[1], dir);
        return dir;
      }
      function heredocWrites(cmd, cwd, scratch) {
        const leftOut = (p) => (scratch ? /\$/ : SCRATCH_FILE).test(p);
        const out = [], text = String(cmd || "");
        const home = (/^(\/Users\/[^/]+|\/home\/[^/]+)/.exec(cwd || "") || [])[1] || "";
        const vars = {};
        for (const m2 of shellText(text, { quotes: false }).matchAll(/(?:^|[;&\n])\s*(?:export\s+)?(\w+)=("[^"$`]*"|'[^']*'|[^\s"'$`;&|]+)(?=\s*(?:[;&\n]|$))/g))
          vars[m2[1]] = unquote(m2[2]);
        const ofChange = (p) => {
          const full = p.replace(/\$(?:\{(\w+)\}|(\w+))/g, (v, a, b) => vars[a || b] ?? v);
          return /(?:^|["'/])openspec\/changes\//.test(full) ? full : p;
        };
        const resolve = (p, dir) => {
          p = p.replace(/^(['"])(.*)\1$/, "$2");
          if (p.startsWith("~/") && home) return home + p.slice(1);
          if (p.startsWith("/")) return p;
          return dir ? dir.replace(/\/+$/, "") + "/" + p.replace(/^\.\//, "") : p;
        };
        let m;
        HEREDOC_AT.lastIndex = 0;
        while (m = HEREDOC_AT.exec(text)) {
          const lineStart = text.lastIndexOf("\n", m.index) + 1, lineEnd = text.indexOf("\n", m.index);
          if (lineEnd < 0) break;
          const before = text.slice(lineStart, m.index);
          const cut = Math.max(0, ...[";", "&&", "||", "|", "("].map((sep) => before.lastIndexOf(sep) < 0 ? 0 : before.lastIndexOf(sep) + sep.length));
          const head = before.slice(cut).trim(), rest = text.slice(HEREDOC_AT.lastIndex, lineEnd).split(/;|&&|\|\||\|/)[0];
          const prog = (head.match(/^(?:\w+=\S*\s+)*(\S+)/) || [])[1];
          const lines = text.slice(lineEnd + 1).split("\n");
          const endAt = lines.findIndex((l) => (m[1] ? l.replace(/^\t+/, "") : l) === m[3]);
          if (endAt < 0) break;
          const body = lines.slice(0, endAt).map((l) => m[1] ? l.replace(/^\t+/, "") : l);
          HEREDOC_AT.lastIndex = lineEnd + 1 + lines.slice(0, endAt + 1).join("\n").length;
          if (prog !== "cat" && prog !== "tee" || before.slice(0, cut).endsWith("$(")) continue;
          const args = (head.slice(prog.length) + " " + rest).trim();
          let file = null, append = false;
          if (prog === "tee") {
            append = /(?:^|\s)-a\b/.test(args);
            file = args.split(/\s+/).find((a) => a && !a.startsWith("-") && !a.startsWith(">")) || null;
          } else {
            const redirect = /(?:^|\s)(>>?)\s*("[^"]+"|'[^']+'|[^\s;&|<>]+)/.exec(args);
            if (redirect) [file, append] = [redirect[2], redirect[1] === ">>"];
          }
          if (file) file = ofChange(file);
          if (!file || file === "/dev/null" || leftOut(file)) continue;
          const dir = cdFolder(text, m.index, cwd, resolve);
          const full = resolve(file, dir);
          if (!leftOut(full)) out.push({ file: full, text: body.join("\n") + "\n", append, at: m.index });
        }
        return out;
      }
      const RM_AT = /(?:^|[;&|\n(])\s*(?:sudo\s+)?(?:git\s+rm|rm|unlink)\s+([^;&|\n]*)/g;
      function shellRemoves(cmd, cwd) {
        const text = String(cmd || ""), out = [];
        let m;
        RM_AT.lastIndex = 0;
        while (m = RM_AT.exec(text)) {
          const dir = cdFolder(text, m.index, cwd, (p, from) => shellPath(p.replace(/^(['"])(.*)\1$/, "$2"), from));
          for (const t of m[1].split(/\s+/).filter((x) => x && !x.startsWith("-") && !x.startsWith(">") && !x.startsWith("2>"))) {
            const bare = t.replace(/^(['"])(.*)\1$/, "$2").replace(/\/+$/, "");
            const full = shellPath(bare, dir) || (dir ? "" : bare.replace(/^\.\//, ""));
            if (!full) continue;
            if (/[*?]/.test(full)) {
              const rx = new RegExp(
                "^" + full.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "[^/]*").replace(/\?/g, "[^/]") + "(?:/|$)"
              );
              out.push({ hit: (f) => rx.test(f), at: m.index, path: full });
            } else out.push({ hit: (f) => f === full || f.startsWith(full + "/"), at: m.index, path: full });
          }
        }
        return out;
      }
      function commandOwns(file, cmd, dir) {
        if (!dir) return true;
        const text = String(cmd || "");
        const home = (/^(\/Users\/[^/]+|\/home\/[^/]+)/.exec(dir) || [])[1] || "";
        const norm = (p) => {
          const parts = [];
          for (const s of p.split("/")) {
            if (s === "..") parts.pop();
            else if (s && s !== ".") parts.push(s);
          }
          return "/" + parts.join("/");
        };
        const resolve = (p, from) => p.startsWith("~/") && home ? norm(home + p.slice(1)) : norm(p.startsWith("/") ? p : from + "/" + p);
        const under = (q) => q !== "/" && q !== home && (file === q || file.startsWith(q + "/"));
        if (file.startsWith(dir + "/")) return true;
        const words2 = (text.match(/[^\s;&|()<>='"`,[\]{}]+/g) || []).filter((w) => !w.includes("$"));
        const dirs = [
          dir,
          ...[...text.matchAll(/(?:^|[;&|\n(]|&&)\s*cd\s+("[^"]+"|'[^']+'|[^\s;&|)]+)/g)].map((m) => resolve(m[1].replace(/^(['"])(.*)\1$/, "$2"), dir))
        ];
        return words2.some((w) => dirs.some((d) => under(resolve(w, d))));
      }
      const runsOwn = (part, script) => !!script && shellScripts(part, "/").some((p) => p.endsWith("/" + script));
      function changedBeforeRun(cmd, file, cfg, scripts, own) {
        const text = String(cmd || "");
        const run = [...text.matchAll(/[^;&|\n]+/g)].find(
          (m) => isTestRun(m[0], cfg) || scripts && (runsScript(m[0]) || otherRunner(m[0]) || runsOwn(m[0], own))
        );
        if (!run) return false;
        const path2 = String(file || "");
        const name = path2.split("/").pop();
        if (!name) return false;
        const at = text.search(new RegExp(`(?<![\\w-])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w-])`));
        if (at >= 0) return at < run.index;
        const head = text.slice(0, run.index).replace(/(?:^|[;&|\n(])\s*cd\s+\S+/g, " ");
        const words2 = (head.match(/[^\s;&|()<>='"`,[\]{}]+/g) || []).map((w) => w.replace(/^\.\//, "").replace(/\/+$/, ""));
        return words2.some((w) => w === "." || /^[\w.-]+(?:\/[\w.-]+)*$/.test(w) && !w.startsWith("-") && ("/" + path2).includes("/" + w + "/"));
      }
      const SUBAGENT_LINE = "sessionlens-subagent";
      function joinSubagents(text, subs) {
        const parts = [String(text || "").replace(/\n+$/, "")];
        for (const sub of subs || []) {
          if (!sub || !String(sub.text || "").trim()) continue;
          parts.push(JSON.stringify({ type: SUBAGENT_LINE, agentId: sub.agentId || "", agentType: sub.agentType || "" }));
          parts.push(String(sub.text).replace(/\n+$/, ""));
        }
        return parts.join("\n") + "\n";
      }
      const OUTPUT_LINE = "sessionlens-output";
      function persistedWanted(text) {
        const cmds = {}, out = [];
        for (const line of String(text || "").split("\n")) {
          if (!line.includes('"tool_use') && !line.includes("persistedOutputPath")) continue;
          let rec;
          try {
            rec = JSON.parse(line);
          } catch {
            continue;
          }
          const content = rec && rec.message && Array.isArray(rec.message.content) ? rec.message.content : [];
          for (const b of content)
            if (b && b.type === "tool_use" && b.name === "Bash" && b.input && typeof b.input.command === "string") cmds[b.id || ""] = b.input.command;
          const tur = rec && rec.toolUseResult;
          if (!tur || typeof tur !== "object" || typeof tur.persistedOutputPath !== "string") continue;
          const res = content.find((b) => b && b.type === "tool_result");
          const d = res && shellDocRead(cmds[res.tool_use_id || ""]);
          const name = tur.persistedOutputPath.split(/[\\/]/).pop();
          if (d && DOC_RX.test(d.file) && name && !out.some((o) => o.toolUseId === res.tool_use_id)) out.push({ toolUseId: res.tool_use_id, name });
        }
        return out;
      }
      function joinOutputs(text, outs) {
        const parts = [String(text || "").replace(/\n+$/, "")];
        for (const o of outs || [])
          if (o && o.toolUseId && typeof o.text === "string") parts.push(JSON.stringify({ type: OUTPUT_LINE, toolUseId: o.toolUseId, text: o.text }));
        return parts.join("\n") + "\n";
      }
      const FILE_LINE = "sessionlens-file";
      const callOf = /* @__PURE__ */ new WeakMap();
      const MOVES_HEAD = /\bgit\b(?:\s+-{1,2}[\w-]+(?:=\S+)?|\s+-[Cc]\s+\S+)*\s+(?:switch|stash|reset|merge|pull|rebase|cherry-pick|revert|am|checkout(?![^;&|\n]*\s--\s))\b|\bgh\s+pr\s+(?:merge|checkout)\b/;
      function finalWanted(ev) {
        const out = [];
        if (!Array.isArray(ev) || !ev.some((e) => callOf.has(e))) return out;
        for (const f of filesAtEnd(ev)) {
          if (f.gone || f.moved || SCRATCH_FILE.test(f.file)) continue;
          if (f.last.text_at_end != null || !f.changed.length && !f.last.fragment_only) continue;
          const calls = [f.last, ...f.changed.filter((e) => !MOVES_HEAD.test(e.cmd || ""))].map((e) => callOf.get(e)).filter((c) => c && c.id && c.from <= c.to);
          if (calls.length) out.push({ file: f.file, calls });
        }
        return out;
      }
      function joinFiles(text, files) {
        const parts = [String(text || "").replace(/\n+$/, "")];
        for (const f of files || [])
          if (f && f.toolUseId && f.path && typeof f.text === "string")
            parts.push(JSON.stringify({ type: FILE_LINE, toolUseId: f.toolUseId, path: f.path, text: f.text }));
        return parts.join("\n") + "\n";
      }
      function claudeRecords(text) {
        const recs = [], types = {}, outputs = {}, finals = {};
        let side = false, main2 = false;
        for (const line of text.split("\n")) {
          if (!line.trim()) continue;
          let rec;
          try {
            rec = JSON.parse(line);
          } catch {
            continue;
          }
          if (rec && rec.type === SUBAGENT_LINE) {
            if (rec.agentId) types[rec.agentId] = rec.agentType || "";
            continue;
          }
          if (rec && rec.type === OUTPUT_LINE) {
            if (rec.toolUseId && typeof rec.text === "string") outputs[rec.toolUseId] = rec.text;
            continue;
          }
          if (rec && rec.type === FILE_LINE) {
            if (rec.toolUseId && typeof rec.path === "string" && typeof rec.text === "string") (finals[rec.toolUseId] = finals[rec.toolUseId] || []).push(rec);
            continue;
          }
          if (rec && rec.isSidechain === true) side = true;
          else if (rec && ["user", "assistant"].includes(rec.type)) main2 = true;
          recs.push(rec);
        }
        if (side) {
          let last = "";
          const at = recs.map((r) => last = r && typeof r.timestamp === "string" && r.timestamp || last);
          const idx = recs.map((_, i) => i).sort((a, b) => at[a] < at[b] ? -1 : at[a] > at[b] ? 1 : a - b);
          return { recs: idx.map((i) => recs[i]), types, main: main2, outputs, finals };
        }
        return { recs, types, main: main2, outputs, finals };
      }
      const REFUSED_TEXT = new RegExp(
        "^(?:" + [
          String.raw`The user doesn't want to proceed with this tool use\. The tool use was rejected`,
          String.raw`Claude requested permissions to [^\n]*, but you haven't granted it yet`,
          String.raw`This command requires approval`,
          String.raw`This Bash command contains multiple operations\. The following parts? requires? approval`,
          String.raw`[^\n]*can't be checked before it runs`,
          String.raw`Contains (?:brace with quote character|backslash-escaped whitespace|control characters|Unicode whitespace|lone surrogate|zsh )`,
          String.raw`Parser (?:skipped input between top-level statements|did not consume trailing input|aborted)`,
          String.raw`Permission to use [\s\S]*? has been denied`,
          String.raw`Permission for this (?:action|command) was denied by `,
          String.raw`<tool_use_error>Blocked: `,
          String.raw`PreToolUse:\w+ hook error: \[`
        ].join("|") + ")"
      );
      function refusedUses(recs) {
        const ids = /* @__PURE__ */ new Set();
        for (const rec of recs) {
          const c = rec && rec.message && Array.isArray(rec.message.content) ? rec.message.content : [];
          for (const b of c) {
            if (!b || b.type !== "tool_result" || b.is_error !== true || !b.tool_use_id) continue;
            const t = typeof b.content === "string" ? b.content : Array.isArray(b.content) ? b.content.map((x) => x && x.text || "").join("\n") : "";
            if (REFUSED_TEXT.test(t.trimStart())) ids.add(b.tool_use_id);
          }
        }
        return ids;
      }
      const SHELL_SCRIPT = /\.(?:sh|bash|zsh)$/;
      function shellScripts(cmd, here) {
        const all = shellStatements(cmd);
        const texts = all.length ? all.map((s) => s.text) : runParts(withOwnVars(cmd));
        const out = [];
        let dir = here;
        for (const text of texts) {
          const words2 = shellWords(text.replace(/^[\s({!]+/, ""));
          while (words2.length && /^(?:\w+=.*|do|then|else|if|time|nohup|exec|command)$/s.test(words2[0])) words2.shift();
          if (words2[0] === "timeout") words2.splice(0, 2);
          if (words2[0] === "cd" && words2[1]) dir = shellPath(unquote(words2[1]), dir);
          if (/^(?:\S*\/)?(?:bash|sh|zsh|source|\.)$/.test(words2[0] || "")) words2.shift();
          const p = unquote((words2[0] || "").replace(/[)}]+$/, ""));
          if (SHELL_SCRIPT.test(p) && !/[$`*]/.test(p)) out.push(shellPath(p, dir));
        }
        return out.filter(Boolean);
      }
      const FOR_MUTANTS = /\bmutants?\b|\bmutat(?:e|or)\b/i;
      const SCRIPT_CHANGES = /(?:^|[;&|\n({]|\b(?:do|then|else)\s)\s*(?:(?:sed|perl)\s+(?:-\S+\s+)*-\w*i|patch\s|git\s+(?:apply|stash|checkout|restore|reset)\b|(?:cp|mv|rsync)\s(?![^\n;&|]*(?:\.(?:xml|json|log|txt|html|zip|png)\b|report|results)))/;
      function scriptDoes(file, textOf, cfg, depth) {
        const text = textOf(file);
        if (typeof text !== "string") return { runs: "", changes: false };
        const code = withoutComments(text, file);
        let changes = FOR_MUTANTS.test(code) || SCRIPT_CHANGES.test(shellText(code));
        let runs = isTestRun(code, cfg) || runsScript(code) ? "profile" : runsOther(code) ? "other" : "";
        if (depth < 3)
          for (const p of shellScripts(code, file.replace(/\/[^/]*$/, ""))) {
            const inner = scriptDoes(p, textOf, cfg, depth + 1);
            runs = runs || inner.runs;
            changes = changes || inner.changes;
          }
        return { runs, changes };
      }
      function noteScripts(scripts, files, cmd, here) {
        for (const w of heredocWrites(withOwnVars(cmd), here, true))
          if (SHELL_SCRIPT.test(w.file)) {
            const at = shellPath(w.file, here);
            scripts.set(at, (w.append ? scripts.get(at) ?? files[at] ?? "" : "") + w.text);
          }
      }
      function markOwnScript(r, cmd, here, textOf, cfg) {
        if (r.kind !== "run_other" || runsScript(cmd) || runsOther(cmd) || FOR_MUTANTS.test(cmd)) return;
        const does = shellScripts(cmd, here).map((file) => ({ file, ...scriptDoes(file, textOf, cfg, 0) }));
        const run = does.find((d) => d.runs);
        if (!run || does.some((d) => d.changes)) return;
        r.script = run.file.split("/").pop();
        if (run.runs === "other") r.script_other = true;
      }
      const BACKGROUND_ID = /^Command (?:running in background with ID: |(?:was|did not complete within its \d+s timeout and was) moved to the background \(ID: )(\w{6,})/m;
      const mayRunTests = (cmd, cfg) => isTestRun(cmd, cfg) || runsScript(cmd) || runsOther(cmd);
      const REDIRECT = /(?:>>?|\btee(?:\s+-a)?)\s*("[^"]+"|'[^']+'|[^\s"'&|;()<>]+)/g;
      const redirects = (text) => [...text.matchAll(REDIRECT)].map((m) => m[1].replace(/^(["'])(.*)\1$/, "$2"));
      function runOutputFiles(cmd, cfg) {
        const c = withOwnVars(cmd);
        if (runParts(c).filter((p) => mayRunTests(p, cfg)).length !== 1) return [];
        const bare = shellText(c);
        const starts = [0, ...[...bare.matchAll(/&&|\|\||;|\n/g)].map((m) => m.index + m[0].length)];
        const run = starts.map((at, i) => c.slice(at, starts[i + 1])).find((s) => mayRunTests(s, cfg));
        return run ? redirects(run) : [];
      }
      function namedOutputs(cmd, files) {
        const words2 = new Set(withOwnVars(cmd).split(/[\s"'=()<>;|&]+/));
        return [...new Set([...words2].flatMap((w) => /(?:^|\/)\w{6,}\.output$/.test(w) ? [w.split("/").pop()] : files.includes(w) ? [w] : []))];
      }
      function joinLateResults(late, out, cfg) {
        for (const w of late) {
          let best = null;
          for (const x of w.readings) {
            const changed = (e) => ["write", "edit"].includes(e.kind) && isCode(e.file, cfg) || shellEdits(e.cmd || "", cfg, e.dir).length > 0;
            if (out.some((e) => e.seq > w.r.seq && e.seq < x.r.seq && changed(e))) break;
            const got = { ...w.r };
            const tr = testResult(got, x.text, cfg);
            const n = tr ? tr.passed + tr.failed + (tr.errors || 0) : 0;
            if (n && (!best || n > best.n)) best = { n, got, x };
          }
          if (!best) continue;
          Object.assign(w.r, best.got, { text: best.x.text.slice(0, 3e3), result_at: best.x.r.seq });
        }
      }
      function fromClaudeJsonl(text, cfg) {
        const scripts = /* @__PURE__ */ new Map();
        const late = [];
        const files = {}, out = [], pending = {}, heredocsOf = {}, calls = {}, shellOf = {}, unforgotten = [], starts = [], thoughts = {};
        let seq = 0, headMoved = -1, cwd = "";
        const base = (f) => files[f] ?? null;
        const parts = {};
        const know = (f, t) => {
          files[f] = t;
          delete parts[f];
          delete printed[f];
          delete counts[f];
        };
        const short = (f) => cwd && f.startsWith(cwd + "/") ? f.slice(cwd.length + 1) : f;
        const named = [];
        const namedBefore = (f) => {
          const rel = short(f);
          const tail = rel.split("/").slice(-2).join("/");
          return named.some((t) => t.includes(rel) || tail.includes("/") && t.includes(tail));
        };
        const docLines = {};
        const docPart = (full, start, text2, r, total, to, end) => {
          if (!DOC_RX.test(full) || !(namedBefore(full) || openSpecChange(full)) || !(start >= 1)) return;
          const d = docLines[full] || (docLines[full] = { lines: [], total: 0, blank: [] });
          const ls = String(text2).replace(/\n$/, "").split("\n");
          ls.forEach((l, i) => d.lines[start - 1 + i] = l);
          if (to > start - 1 + ls.length) d.blank.push([start - 1 + ls.length, to - 1]);
          if (total) d.total = total;
          else if (end && !d.total) d.total = end;
          if (!d.total) return;
          const known = (i) => d.lines[i] !== void 0 || d.blank.some(([a, b]) => i >= a && i < b);
          for (let i = 0; i < d.total; i++) if (!known(i)) return;
          r.doc_content = Array.from({ length: d.total }, (_, i) => d.lines[i]).join("\n").slice(0, 1e5);
          if (r.file !== short(full)) r.doc_file = short(full);
        };
        let printed = {}, counts = {};
        const printedBy = (cmd, whole, dir) => {
          for (const p of printedFiles(cmd, whole, dir, counts)) {
            if (!isCode(p.file, cfg) || files[p.file] != null) continue;
            const d = printed[p.file] = printed[p.file] || { lines: [], total: 0 };
            p.lines.forEach((l, i) => d.lines[p.start - 1 + i] = l);
            if (p.end) d.total = p.start - 1 + p.lines.length;
            else if (counts[p.file]) d.total = counts[p.file];
            if (!d.total) continue;
            const own = Array.from({ length: d.total }, (_, i) => d.lines[i]);
            if (own.every((l) => l !== void 0)) know(p.file, own.join("\n") + "\n");
          }
        };
        const { recs, types, main: main2, outputs, finals } = claudeRecords(text);
        const refused = refusedUses(recs);
        const result = /* @__PURE__ */ new Map();
        for (const rec of recs)
          for (const b of rec && rec.message && Array.isArray(rec.message.content) && rec.message.content || [])
            if (b && b.type === "tool_result" && b.tool_use_id) result.set(b.tool_use_id, b.is_error === true ? "error" : "ok");
        for (const rec of recs) {
          if (!rec || typeof rec !== "object") continue;
          if (!cwd && typeof rec.cwd === "string") cwd = rec.cwd.replace(/\/+$/, "");
          if (rec.type && !["user", "assistant"].includes(rec.type)) continue;
          const msg = rec.message && typeof rec.message === "object" ? rec.message : rec;
          const role = ["user", "assistant"].includes(rec.type) ? rec.type : msg.role;
          if (!["user", "assistant"].includes(role)) continue;
          const ts = rec.timestamp || "";
          const here = typeof rec.cwd === "string" && rec.cwd ? rec.cwd.replace(/\/+$/, "") : cwd;
          const blocks = Array.isArray(msg.content) ? msg.content : [{ type: "text", text: msg.content || "" }];
          const agent = rec.isSidechain === true && main2 ? types[rec.agentId] || "subagent" : null;
          const by = (r) => agent ? Object.assign(r, { agent }) : r;
          const think = (r) => {
            const k = agent || "";
            if (role === "assistant" && thoughts[k]) {
              r.thought = thoughts[k].slice(-2e3);
              delete thoughts[k];
            }
            return r;
          };
          for (const b of blocks) {
            if (!b || typeof b !== "object") continue;
            if (b.type === "thinking" && role === "assistant") {
              const t = String(b.thinking || "").trim();
              if (t) thoughts[agent || ""] = thoughts[agent || ""] ? thoughts[agent || ""] + "\n" + t : t;
              continue;
            }
            if (b.type === "text" && (b.text || "").trim()) {
              if (agent && role === "user") continue;
              const coord = role === "user" ? coordinatorText(rec, b.text) : null;
              const text2 = coord != null ? coord : role === "user" ? rec.isMeta === true || rec.isCompactSummary === true ? "" : personText(b.text) : b.text;
              const start = role === "user" && coord == null && rec.isMeta !== true && rec.isCompactSummary !== true ? startedChange(b.text) : "";
              if (start) starts.push({ seq, text: start });
              if (!text2) continue;
              const r = think(by({ seq: seq++, ts, kind: role === "assistant" ? "message" : "user", text: text2 }));
              if (coord != null) r.from = "coordinator";
              else if (role === "user" && rec.isSidechain === true) r.from = "main-agent";
              if (r.kind === "user") delete thoughts[""];
              if (r.kind === "user" && !agent) named.push(text2);
              if (r.kind === "message") attachCodeFromText(r);
              out.push(r);
            } else if (b.type === "tool_use" && role === "assistant" && handbackText(b)) {
              const r = think(by({ seq: seq++, ts, kind: "message", text: handbackText(b) }));
              attachCodeFromText(r);
              out.push(r);
            } else if (b.type === "tool_use" && role === "assistant" && refused.has(b.id || "")) {
              out.push(think(by({ seq: seq++, ts, kind: "tool", tool: b.name || "", file: "", cmd: "", refused: true })));
            } else if (b.type === "tool_use" && role === "assistant") {
              for (const fg of unforgotten.splice(0)) fg(Infinity);
              const inp = toolInput(b.name || "", b.input || {});
              const [kind, f0, cmd] = classify(b.name || "", inp, cfg);
              const call = calls[b.id || ""] = { id: b.id || "", from: Date.parse(ts), to: NaN };
              if (kind === "delete" && f0) {
                delete files[f0];
                delete parts[f0];
              }
              const f = f0 && !f0.startsWith("/") && cwd && playwrightTestTool(b.name || "") ? cwd + "/" + f0 : f0;
              if (b.name === "Bash") shellOf[b.id || ""] = { cmd: inp.command, dir: here };
              if (b.name === "Bash" && MOVES_HEAD.test(inp.command || "")) headMoved = seq;
              const removes = b.name === "Bash" ? shellRemoves(inp.command, here) : [];
              const forgotten = /* @__PURE__ */ new Set();
              const forget = (upTo) => {
                for (const g of removes)
                  if (!forgotten.has(g) && g.at < upTo) {
                    for (const known of [files, parts]) for (const k of Object.keys(known)) if (g.hit(k)) delete known[k];
                    forgotten.add(g);
                  }
              };
              if (b.name === "Bash") {
                shellOf[b.id || ""].forget = forget;
                unforgotten.push(forget);
              }
              if (b.name === "Bash")
                for (const w of heredocWrites(inp.command, here)) {
                  forget(w.at);
                  const o = base(w.file);
                  if (w.append && o == null) {
                    if (!parts[w.file] && !isCode(w.file, cfg)) continue;
                    const x2 = think(by({ seq: seq++, ts, kind: "edit", tool: "Bash", file: short(w.file), cmd: "" }));
                    editPart(x2, parts, w.file, "", w.text, false, cfg, short(w.file));
                    callOf.set(x2, call);
                    out.push(x2);
                    (heredocsOf[b.id || ""] = heredocsOf[b.id || ""] || []).push({ x: x2, file: w.file, before: null });
                    continue;
                  }
                  const now = w.append ? o + w.text : w.text;
                  const x = think(by({ seq: seq++, ts, kind: w.append ? "edit" : "write", tool: "Bash", file: short(w.file), cmd: "" }));
                  keepBefore(x, w.file, o, cfg);
                  know(w.file, now);
                  if (o != null && isCode(w.file, cfg)) {
                    const d = compareAsserts(o, now, cfg, w.file);
                    if (d) x.assert_delta = d;
                  }
                  x.new_content = now.slice(0, 2e5);
                  callOf.set(x, call);
                  out.push(x);
                  (heredocsOf[b.id || ""] = heredocsOf[b.id || ""] || []).push({ x, file: w.file, before: o });
                }
              const r = think(by({ seq: seq++, ts, kind, tool: b.name, file: short(f), cmd }));
              if (b.name === "Bash") {
                noteScripts(scripts, files, String(inp.command || ""), here);
                markOwnScript(r, String(inp.command || ""), here, (p) => scripts.get(p) ?? files[p], cfg);
              } else if (kind === "write" || kind === "edit") scripts.delete(f);
              if (b.name === "Bash" && here !== cwd) r.dir = short(here);
              if (b.name === "Bash" && cwd && [cwd, homeless(cwd)].some((x) => String(cmd || "").includes(x))) r.root = cwd;
              if (playwrightTestTool(b.name || "") && mcpParts(b.name || "")[1] === "planner_save_plan") {
                const plan = planMarkdown(b.input);
                if (plan) r.plan = plan.slice(0, 2e5);
              }
              if (kind === "write") {
                const o = base(f);
                keepBefore(r, f, o, cfg);
                know(f, inp.content || "");
                if (o != null && isCode(f, cfg)) {
                  const d = compareAsserts(o, files[f], cfg, f);
                  if (d) r.assert_delta = d;
                }
              } else if (kind === "edit") {
                let o = base(f);
                const was = typeof inp.old_string === "string" ? inp.old_string : "", now = typeof inp.new_string === "string" ? inp.new_string : "";
                const how = result.get(b.id || "");
                if (o != null && how === "ok" && was && !o.includes(was)) {
                  parts[f] = [o];
                  delete files[f];
                  o = null;
                }
                if (o == null) {
                  if (how !== "error" && (was || now)) {
                    editPart(r, parts, f, was, now, inp.replace_all === true, cfg, short(f));
                    delete printed[f];
                    delete counts[f];
                  }
                } else {
                  keepBefore(r, f, o, cfg);
                  const n = how === "error" ? o : !was ? o + "\n" + now : inp.replace_all === true ? o.split(was).join(now) : o.replace(was, () => now);
                  files[f] = n;
                  if (isCode(f, cfg)) {
                    const d = compareAsserts(o, n, cfg, f);
                    if (d) r.assert_delta = d;
                  }
                }
              }
              const whole = ["write", "edit"].includes(kind) ? files[f] : null;
              const nc = whole || inp.content || (kind === "edit" ? "" : inp.new_string) || "";
              if (nc && !r.part) {
                r.new_content = nc.slice(0, 2e5);
                r.fragment_only = false;
              }
              callOf.set(r, call);
              out.push(r);
              pending[b.id || ""] = r;
            } else if (b.type === "tool_result" && role === "user") {
              const r = pending[b.tool_use_id || ""];
              if (!r) continue;
              delete pending[b.tool_use_id];
              if (calls[b.tool_use_id || ""]) calls[b.tool_use_id || ""].to = Date.parse(ts);
              const tur = rec.toolUseResult;
              if (tur && typeof tur === "object" && !Array.isArray(tur) && ["write", "edit"].includes(r.kind)) {
                const before = typeof tur.originalFile === "string" ? tur.originalFile : null;
                let after = typeof tur.content === "string" ? tur.content : null;
                if (after == null && before != null && typeof tur.oldString === "string" && typeof tur.newString === "string")
                  after = tur.replaceAll ? before.split(tur.oldString).join(tur.newString) : before.replace(tur.oldString, () => tur.newString);
                const full = r.file ? cwd && !r.file.startsWith("/") ? cwd + "/" + r.file : r.file : "";
                if (after != null) {
                  know(full, after);
                  if (r.part) {
                    delete r.part;
                    delete r.part_before;
                    delete r.assert_delta;
                    r.fragment_only = false;
                  }
                  keepBefore(r, r.file, before, cfg);
                  if (before != null && isCode(r.file, cfg)) {
                    const d = compareAsserts(before, after, cfg, r.file);
                    if (d) r.assert_delta = d;
                  }
                  r.new_content = after.slice(0, 2e5);
                }
              }
              const rf = r.tool === "Read" && tur && typeof tur === "object" ? tur.file : null;
              if (rf && typeof rf.filePath === "string" && typeof rf.content === "string" && rf.startLine === 1 && rf.numLines === rf.totalLines && !rf.truncatedByTokenCap) {
                know(rf.filePath, rf.content);
                if (DOC_RX.test(rf.filePath) && namedBefore(rf.filePath)) r.doc_content = rf.content.slice(0, 1e5);
              } else if (rf && typeof rf.filePath === "string" && typeof rf.content === "string" && !rf.truncatedByTokenCap)
                docPart(rf.filePath, rf.startLine, rf.content, r, rf.totalLines, rf.startLine + (rf.numLines || 0), 0);
              const readWhole = rf && rf.startLine === 1 && rf.numLines === rf.totalLines && !rf.truncatedByTokenCap && typeof rf.content === "string" ? rf.content : r.tool === "Read" && tur && typeof tur === "object" && typeof tur.seenContent === "string" ? tur.seenContent : null;
              if (readWhole != null && r.kind === "read" && r.file && isTestFile(r.file, cfg)) r.seen_content = readWhole.slice(0, 2e5);
              if (readWhole != null && r.kind === "read" && r.doc_content == null && openSpecChange(r.file)) r.doc_content = readWhole.slice(0, 1e5);
              if (readWhole != null && r.kind === "read" && openSpecTasks(r.file)) r.task_lists = [{ file: r.file, text: readWhole }];
              const c = b.content;
              const t = typeof c === "string" ? c : Array.isArray(c) ? c.map((x) => x && x.text || "").join("\n") : JSON.stringify(c || "");
              r.text = t.slice(0, 3e3);
              testResult(r, t, cfg);
              const ran = r.tool === "Bash" ? String((shellOf[b.tool_use_id || ""] || {}).cmd || "") : "";
              const bg = BACKGROUND_ID.exec(t);
              if (late.length && ran) for (const g of redirects(withOwnVars(ran))) for (const w of late) w.files = w.files.filter((x) => x !== g);
              const into = !r.tests && ran && (r.script || mayRunTests(ran, cfg)) ? runOutputFiles(ran, cfg) : [];
              if (into.length || bg && !r.tests && ran && (r.script || mayRunTests(ran, cfg)))
                late.push({ r, id: bg ? bg[1] + ".output" : "", files: into, readings: [] });
              else if (late.length && r.kind !== "run_tests" && (ran || r.tool === "Read")) {
                const names = namedOutputs(
                  ran || r.file,
                  late.flatMap((w2) => w2.files)
                );
                const w = names.length === 1 && late.find((x) => x.id === names[0] || x.files.includes(names[0]));
                const kept = outputs[b.tool_use_id || ""];
                if (w) w.readings.push({ r, text: ran ? typeof kept === "string" ? kept : t : tur && tur.file && tur.file.content || "" });
              }
              const persisted = tur && typeof tur === "object" && tur.persistedOutputPath || /^\s*<persisted-output>/.test(t);
              const whole = persisted ? outputs[b.tool_use_id || ""] : t;
              const uncut = typeof whole === "string" && !/\[\.\.\.?\s*\d+\s+(?:characters|lines)\s+truncated/i.test(whole);
              if (r.tool === "Bash") {
                const sh = shellOf[b.tool_use_id || ""] || {};
                const loop = /\bfor\s/.test(sh.cmd || "") ? shellStatements(sh.cmd) : [];
                if (!onlyLooks(sh.cmd, cfg) && !(loop.length && loop.every((s) => onlyLooks(s.text, cfg)))) [printed, counts] = [{}, {}];
                else if (!b.is_error && uncut && (persisted || t.length < 3e4)) {
                  printedBy(sh.cmd, whole, sh.dir || cwd);
                  if (/\bfor\s|\btail\s+-n\s*\+1\s/.test(sh.cmd)) {
                    for (const d of printedSections(shellStatements(sh.cmd), whole, sh.dir || cwd, (f) => isCode(f, cfg)))
                      if (files[d.file] == null && !d.file.includes("*")) know(d.file, d.text);
                  }
                }
              }
              if (r.tool === "Bash") {
                const sh = shellOf[b.tool_use_id || ""] || {};
                const diff = tur && typeof tur === "object" && tur.bashEditDiff && Array.isArray(tur.bashEditDiff.files) ? tur.bashEditDiff.files : [];
                changeFiles(r, sh.cmd, uncut && (persisted || t.length < 3e4) ? whole : "", {
                  dir: sh.dir || cwd,
                  short,
                  cfg,
                  error: b.is_error === true,
                  diffed: diff.some((x) => x && (openSpecTasks(x.filePath) || openSpecChange(x.filePath)))
                });
              }
              if (r.tool === "Bash" && r.kind === "run_other" && !b.is_error && typeof whole === "string") {
                const sh = shellOf[b.tool_use_id || ""] || {};
                const d = shellDocRead(sh.cmd);
                if (d && t.length < 3e4 && !/\[\.\.\.?\s*\d+\s+(?:characters|lines)\s+truncated/i.test(whole)) {
                  const here2 = sh.dir || cwd;
                  const full = shellPath(d.file, d.cd ? shellPath(d.cd, here2) : here2);
                  const n = whole.replace(/\n$/, "").split("\n").length;
                  docPart(full, d.start, whole, r, 0, d.toEnd ? Infinity : d.end + 1, d.toEnd ? d.start + n - 1 : 0);
                }
              }
              const diffs = tur && typeof tur === "object" && tur.bashEditDiff && Array.isArray(tur.bashEditDiff.files) ? tur.bashEditDiff.files : [];
              const left = [];
              for (const d of finals[b.tool_use_id || ""] || []) {
                const known = base(d.path);
                const last = out.filter((x) => x.file === short(d.path) && x.new_content && ["write", "edit"].includes(x.kind)).pop();
                if (!last) continue;
                const own = r.tool === "Bash" && last.seq > headMoved && !diffs.some((x) => x && x.filePath === d.path);
                if (own && known != null && known !== d.text) left.push({ filePath: d.path, whole: d.text });
                else last.text_at_end = d.text.slice(0, 2e5);
              }
              if (r.tool === "Bash" && (diffs.length || left.length)) {
                const heredocs = heredocsOf[b.tool_use_id || ""] || [];
                const sh = shellOf[b.tool_use_id || ""] || {};
                const from = out.length;
                for (const d of [...diffs, ...left]) {
                  const full = d && typeof d.filePath === "string" ? d.filePath : "";
                  const whole2 = d && typeof d.whole === "string" ? d.whole : null;
                  if (!full) continue;
                  if (whole2 == null) {
                    if (SCRATCH_FILE.test(full) || !Array.isArray(d.hunks) || !d.hunks.length) continue;
                    if (!commandOwns(full, sh.cmd, sh.dir)) continue;
                  }
                  const h = heredocs.find((y) => y.file === full);
                  const made2 = whole2 == null && d.hunks.every((k) => !k.oldStart && !k.oldLines);
                  const o0 = made2 ? null : h ? h.before : base(full);
                  const applied = whole2 != null ? { text: whole2 } : made2 ? { text: hunkLines(d.hunks, "+") } : o0 == null ? null : applyHunks(o0, d.hunks);
                  const o = applied ? o0 : null;
                  const after = applied ? applied.text : hunkLines(d.hunks, " +");
                  const x = h ? h.x : by({ seq: seq++, ts, kind: made2 ? "write" : "edit", tool: "Bash", file: short(full), cmd: "" });
                  if (!h) keepBefore(x, full, o, cfg);
                  delete x.assert_delta;
                  if (o != null && isCode(full, cfg)) {
                    const dd = compareAsserts(o, after, cfg, full);
                    if (dd) x.assert_delta = dd;
                  }
                  x.new_content = after.slice(0, 2e5);
                  if (whole2 != null) x.at_end = true;
                  if (!callOf.has(x)) callOf.set(x, calls[b.tool_use_id || ""]);
                  if (applied) {
                    know(full, after);
                    delete x.fragment_only;
                  } else {
                    if (h && x.part) parts[full].pop();
                    delete x.part;
                    delete x.part_before;
                    parts[full] = [...parts[full] || [], after];
                    delete files[full];
                    delete x.prev_content;
                    x.fragment_only = true;
                  }
                  if (!h) out.push(x);
                }
                const made = out.slice(from);
                const first = made.filter((x) => changedBeforeRun(sh.cmd, x.file, cfg, r.kind === "run_tests", r.script));
                if (formatterOnly(sh.cmd, cfg)) for (const x of made) x.formatter = true;
                if (first.length && out[from - 1] === r) {
                  const order = [...first, r, ...made.filter((x) => !first.includes(x))];
                  order.forEach((x, i) => x.seq = r.seq + i);
                  out.splice(from - 1, order.length, ...order);
                  if (r.thought) {
                    first[0].thought = r.thought;
                    delete r.thought;
                  }
                }
              }
              if (shellOf[b.tool_use_id || ""] && shellOf[b.tool_use_id || ""].forget) shellOf[b.tool_use_id || ""].forget(Infinity);
              if (b.is_error) r.exit_code = r.exit_code ?? 1;
            }
          }
        }
        for (const x of starts) {
          const next = out.find((e) => e.seq >= x.seq && !e.agent);
          if (next) next.started = x.text;
        }
        joinLateResults(late, out, cfg);
        return out;
      }
      function isCodexJsonl(text) {
        const nl = text.indexOf("\n");
        const first = (nl === -1 ? text : text.slice(0, nl)).trim();
        try {
          const r = JSON.parse(first);
          return !!r && ["session_meta", "response_item", "event_msg", "turn_context"].includes(r.type);
        } catch {
          return false;
        }
      }
      const hunkLines = (hunks, kinds) => hunks.flatMap((k) => k.lines || []).filter((l) => kinds.includes(l[0])).map((l) => l.slice(1)).join("\n");
      function applyHunks(before, hunks) {
        const lines = String(before).split("\n");
        let shift = 0;
        for (const k of hunks) {
          const body = (k.lines || []).filter((l) => !l.startsWith("\\"));
          const old = body.filter((l) => l[0] === " " || l[0] === "-").map((l) => l.slice(1));
          const neu = body.filter((l) => l[0] === " " || l[0] === "+").map((l) => l.slice(1));
          const there = (q) => q >= 0 && q + old.length <= lines.length && old.every((l, i) => lines[q + i] === l);
          let at = Math.max(0, (k.oldStart || 1) - 1 + shift);
          if (!there(at)) {
            let best = -1;
            for (let q = 0; q + old.length <= lines.length; q++) if (there(q) && (best < 0 || Math.abs(q - at) < Math.abs(best - at))) best = q;
            if (best < 0) return null;
            at = best;
          }
          lines.splice(at, old.length, ...neu);
          shift = at - ((k.oldStart || 1) - 1) + neu.length - old.length;
        }
        return { text: lines.join("\n") };
      }
      const diffHunks = (diff) => diff.split(/\n(?=@@ )/).filter((h) => h.trim());
      const diffLines = (diff, sign) => diffHunks(diff).flatMap((h) => h.split("\n").slice(1)).filter((l) => l[0] === sign || l[0] === " ").map((l) => l.slice(1)).join("\n");
      function applyUnifiedDiff(before, diff) {
        const hunks = diffHunks(diff);
        if (before == null) return diffLines(diff, "+");
        let out = before.split("\n"), offset = 0;
        for (const h of hunks) {
          const head = h.match(/^@@ -(\d+)(?:,\d+)? \+\d+(?:,\d+)? @@/);
          if (!head) continue;
          const pos = parseInt(head[1], 10) - 1 + offset;
          const block = [], body = h.split("\n").slice(1);
          if (body.length && body[body.length - 1] === "") body.pop();
          let consumed = 0;
          for (const line of body) {
            if (line.startsWith("\\")) continue;
            if (line[0] === "-") consumed++;
            else if (line[0] === "+") block.push(line.slice(1));
            else {
              block.push(line.slice(1));
              consumed++;
            }
          }
          out.splice(pos, consumed, ...block);
          offset += block.length - consumed;
        }
        return out.join("\n");
      }
      const CODEX_WRAP = /^#\s+(?:Context from my IDE setup|Files mentioned by the user|Files pasted by the user):/;
      function codexRequest(t) {
        if (!CODEX_WRAP.test(t)) return t;
        const m = /\n##\s+My request(?: for Codex)?:[ \t]*\n([\s\S]*)$/.exec(t);
        return m ? m[1].trim() : t;
      }
      const COMPACT_SUMMARY = /^This session is being continued from a previous conversation that ran out of context\./;
      const CODEX_APP_MESSAGE = /^An MCP app initiated this message\. Read the untrusted_input tool output\.$/;
      const harnessUserText = (t) => codexRequest(t.trim()) !== t.trim() || COMPACT_SUMMARY.test(t.trim()) || CURSOR_OWN_QUERY.test(t.trim()) || CODEX_APP_MESSAGE.test(t.trim());
      function fromCodexJsonl(text, cfg) {
        const out = [], files = {}, parts = {}, pending = {};
        const folders = /* @__PURE__ */ new Map();
        const scripts = /* @__PURE__ */ new Map();
        let seq = 0, cwd = "";
        const short = (f) => cwd && f.startsWith(cwd + "/") ? f.slice(cwd.length + 1) : f;
        const applied = /* @__PURE__ */ new Set();
        const applyChanges = (changes, ts) => {
          const key = JSON.stringify(changes);
          if (applied.has(key)) return;
          applied.add(key);
          for (const [path2, ch] of Object.entries(changes)) {
            if (!ch) continue;
            scripts.delete(path2);
            if (ch.type === "delete") {
              out.push({ seq: seq++, ts, kind: "delete", file: short(path2) });
              delete files[path2];
              delete parts[path2];
              continue;
            }
            const before = Object.prototype.hasOwnProperty.call(files, path2) ? files[path2] : null;
            let after = null;
            if (ch.type === "add" && typeof ch.content === "string") after = ch.content;
            else if (ch.type === "update" && typeof ch.unified_diff === "string") after = applyUnifiedDiff(before, ch.unified_diff);
            if (after == null) continue;
            const to = ch.type === "update" && typeof ch.move_path === "string" && ch.move_path ? ch.move_path : path2;
            if (to !== path2) {
              delete files[path2];
              if (parts[path2]) parts[to] = parts[path2];
              delete parts[path2];
            }
            const f = short(to), r = { seq: seq++, ts, kind: ch.type === "add" ? "write" : "edit", file: f, new_content: after.slice(0, 2e5) };
            out.push(r);
            if (ch.type === "update" && before == null) {
              editPart(r, parts, to, diffLines(ch.unified_diff, "-"), after, false, cfg, f);
              continue;
            }
            delete parts[to];
            keepBefore(r, f, before, cfg);
            if (before == null) r.fragment_only = true;
            else if (isCode(f, cfg)) {
              const d = compareAsserts(before, after, cfg, f);
              if (d) r.assert_delta = d;
            }
            files[to] = after;
          }
        };
        for (const line of text.split("\n")) {
          if (!line.trim()) continue;
          let rec;
          try {
            rec = JSON.parse(line);
          } catch {
            continue;
          }
          const p = rec.payload;
          const ts = rec.timestamp || "";
          if (rec.type === "session_meta") {
            if (p && typeof p.cwd === "string") cwd = p.cwd.replace(/\/+$/, "");
            continue;
          }
          if (rec.type === "event_msg") {
            if (p && p.type === "patch_apply_end" && p.changes) applyChanges(p.changes, ts);
            else if (p && p.type === "item_completed" && p.item && p.item.type === "FileChange" && p.item.changes) {
              if (p.item.status == null || p.item.status === "completed") applyChanges(p.item.changes, ts);
            }
            continue;
          }
          if (rec.type !== "response_item" || !p) continue;
          if (p.type === "message") {
            const role = p.role;
            if (role !== "user" && role !== "assistant") continue;
            if (role === "user") {
              const kinds = (p.internal_chat_message_metadata_passthrough || {}).content_item_kinds;
              if (Array.isArray(kinds) && kinds.length && !kinds.includes("user.text")) continue;
            }
            const joined = (Array.isArray(p.content) ? p.content : []).map((b) => b && b.text || "").join("\n").trim();
            const t = role === "user" ? codexRequest(joined) : joined;
            if (t && !(role === "user" && CODEX_APP_MESSAGE.test(t))) {
              const r = { seq: seq++, ts, kind: role === "assistant" ? "message" : "user", text: t };
              if (r.kind === "message") attachCodeFromText(r);
              out.push(r);
            }
            continue;
          }
          if (p.type === "function_call" || p.type === "custom_tool_call") {
            const name = p.name || "";
            let cmd = null;
            if (name === "shell" && typeof p.arguments === "string") {
              try {
                const a = JSON.parse(p.arguments);
                cmd = Array.isArray(a.command) ? a.command.join(" ") : a.command || null;
              } catch {
              }
            } else if (typeof p.input === "string") {
              const cmds = [...p.input.matchAll(/(?:"cmd"|(?<![\w$."'])cmd)\s*:\s*"((?:[^"\\]|\\.)*)"/g)].map((m) => {
                try {
                  return JSON.parse('"' + m[1] + '"');
                } catch {
                  return m[1];
                }
              });
              if (cmds.length) cmd = cmds.join("; ");
            }
            const r = cmd == null ? { seq: seq++, ts, kind: "tool", tool: name } : { seq: seq++, ts, kind: isTestRun(cmd, cfg) ? "run_tests" : /^\s*git /.test(cmd) ? "git" : "run_other", cmd };
            if (cmd != null && p.type === "custom_tool_call") r.tool = name;
            if (cmd != null) {
              const wd = (/"workdir"\s*:\s*"((?:[^"\\]|\\.)*)"/.exec(String(p.input || p.arguments || "")) || [])[1] || cwd;
              folders.set(r, wd);
              const own = cmd.replace(/^(?:\S*\/)?(?:bash|sh|zsh) -l?c /, "");
              noteScripts(scripts, files, own, wd);
              markOwnScript(r, own, wd, (f) => scripts.get(f) ?? files[f], cfg);
              for (const g of shellRemoves(cmd, wd)) for (const known of [files, parts]) for (const k of Object.keys(known)) if (g.hit(k)) delete known[k];
            }
            out.push(r);
            if (p.call_id) pending[p.call_id] = r;
            continue;
          }
          if (p.type === "function_call_output" || p.type === "custom_tool_call_output") {
            const r = pending[p.call_id];
            if (!r) continue;
            delete pending[p.call_id];
            const o = p.output;
            const t = typeof o === "string" ? o : Array.isArray(o) ? o.map((x) => x && x.text || "").join("\n") : JSON.stringify(o || "");
            r.text = t.slice(0, 3e3);
            testResult(r, t, cfg);
            const failed = /^(?:Process exited with code|Exit code:) [1-9]/m.test(t.slice(0, 400));
            changeFiles(r, r.cmd, /truncated output|tokens truncated/i.test(t) ? "" : t.replace(/^[\s\S]{0,400}?\nOutput:\n/, ""), {
              dir: folders.get(r) || cwd,
              short,
              cfg,
              error: failed,
              diffed: false
            });
            continue;
          }
        }
        return out;
      }
      function isCursorJsonl(text) {
        const nl = text.indexOf("\n");
        const first = (nl === -1 ? text : text.slice(0, nl)).trim();
        try {
          const r = JSON.parse(first);
          if (!r || typeof r !== "object") return false;
          if (r.type === "turn_ended") return true;
          return !r.type && ["user", "assistant"].includes(r.role) && !!r.message && Array.isArray(r.message.content);
        } catch {
          return false;
        }
      }
      const CURSOR_TOOLS = { Shell: "Bash", StrReplace: "Edit", Write: "Write", Read: "Read", Grep: "Grep", Glob: "Glob", Delete: "Delete" };
      const toolPart = (x) => typeof x === "string" ? x.replace(/[^\w.-]/g, "").slice(0, 80) : "";
      const mcpName = (server, tool) => toolPart(server) && toolPart(tool) ? `mcp__${toolPart(server)}__${toolPart(tool)}` : "";
      function cursorDynamicName(input) {
        if (!input || typeof input !== "object") return "";
        return input.namespace === "cursor" ? toolPart(input.toolName) : mcpName(input.namespace, input.toolName);
      }
      const cursorArgs = (a) => a && typeof a === "object" && !Array.isArray(a) ? a : null;
      function cursorInput(name, input) {
        const o = Object.assign({}, input);
        if (o.path != null && o.file_path == null) o.file_path = o.path;
        if (o.contents != null && o.content == null) o.content = o.contents;
        if (name === "Glob") {
          if (!o.path && o.target_directory) o.path = o.target_directory;
          if (!o.pattern && o.glob_pattern) o.pattern = o.glob_pattern;
        }
        return o;
      }
      const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
      function cursorTime(s) {
        const m = /\b([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([AP]M)?\s*\(UTC(?:([+-])(\d{1,2})(?::?(\d{2}))?)?\)/i.exec(s);
        const mon = m ? MONTHS.indexOf(m[1].toLowerCase()) : -1;
        if (mon < 0) return "";
        let h = Number(m[4]) % 12;
        if (!m[7] || m[7].toUpperCase() === "PM") h = m[7] ? h + 12 : Number(m[4]);
        const offset = m[8] ? (m[8] === "-" ? -1 : 1) * (Number(m[9]) * 60 + Number(m[10] || 0)) : 0;
        const ms = Date.UTC(Number(m[3]), mon, Number(m[2]), h, Number(m[5]), Number(m[6] || 0)) - offset * 6e4;
        return Number.isFinite(ms) ? new Date(ms).toISOString() : "";
      }
      const CURSOR_OWN_QUERY = /^Briefly inform the user about the task result and perform any follow-up actions \(if needed\)\.$/;
      function cursorUserText(t) {
        const when = /<timestamp>([\s\S]*?)<\/timestamp>/.exec(t);
        const query = /<user_query>([\s\S]*?)<\/user_query>/.exec(t);
        const text = (query ? query[1] : t.replace(/<timestamp>[\s\S]*?<\/timestamp>/g, "")).trim();
        return { text: CURSOR_OWN_QUERY.test(text) ? "" : text, ts: when ? cursorTime(when[1]) : "" };
      }
      const cursorProjectSlug = (p) => p.replace(/[^a-zA-Z0-9]/g, "-").replace(/-+/g, "-").replace(/^-+|-+$/g, "");
      function cursorRoot(paths, project) {
        for (const p of paths)
          for (let d = p.replace(/\/+$/, ""); d.startsWith("/"); d = d.slice(0, d.lastIndexOf("/"))) if (cursorProjectSlug(d) === project) return d;
        return "";
      }
      const samePath = (a, b) => a === b || a.endsWith("/" + b) || b.endsWith("/" + a);
      function cursorMatchOutputs(commands, outs) {
        const a = commands.map((c) => c.trim()), b = outs.map((o) => o.command.trim());
        const out = new Array(a.length).fill(-1);
        if (a.length * b.length > 25e6) {
          let next = 0;
          a.forEach((c, i) => {
            const k = b.indexOf(c, next);
            if (k >= 0) [out[i], next] = [k, k + 1];
          });
          return out;
        }
        const best = a.map(() => new Uint16Array(b.length + 1));
        best.unshift(new Uint16Array(b.length + 1));
        for (let i = 1; i <= a.length; i++)
          for (let j = 1; j <= b.length; j++) best[i][j] = a[i - 1] === b[j - 1] ? best[i - 1][j - 1] + 1 : Math.max(best[i - 1][j], best[i][j - 1]);
        for (let i = a.length, j = b.length; i > 0 && j > 0; ) {
          if (a[i - 1] === b[j - 1]) out[--i] = --j;
          else if (best[i - 1][j] >= best[i][j - 1]) i--;
          else j--;
        }
        return out;
      }
      const cursorCall = (b) => {
        const raw = String(b.name || ""), name = raw === "CallDynamicTool" && cursorDynamicName(b.input) || raw;
        return {
          name,
          input: cursorInput(name, raw === "CallDynamicTool" && playwrightTestTool(name) && cursorArgs(b.input && b.input.arguments) || b.input || {})
        };
      };
      function cursorShellCommands(text) {
        const commands = [];
        for (const line of text.split("\n")) {
          let rec = null;
          try {
            rec = line.trim() ? JSON.parse(line) : null;
          } catch {
            continue;
          }
          if (!rec || rec.role !== "assistant" || !rec.message || !Array.isArray(rec.message.content)) continue;
          for (const b of rec.message.content) {
            if (!b || typeof b !== "object" || b.type !== "tool_use") continue;
            const { name, input } = cursorCall(b);
            if (name === "Shell" && typeof input.command === "string") commands.push(input.command);
          }
        }
        return commands;
      }
      function fromCursorJsonl(text, cfg, outputs, project, edits) {
        const lines = [], names = [], paths = [], done = /* @__PURE__ */ new Set(), outs = Array.isArray(outputs) ? outputs.filter((o) => o && typeof o.command === "string" && typeof o.output === "string") : [], eds = Array.isArray(edits) ? edits.filter((e) => e && typeof e.path === "string" && typeof e.before === "string" && typeof e.after === "string") : [], used = /* @__PURE__ */ new Set(), matched = outs.length ? cursorMatchOutputs(cursorShellCommands(text), outs) : [];
        let shellCall = 0;
        for (const line of text.split("\n")) {
          if (!line.trim()) continue;
          let rec;
          try {
            rec = JSON.parse(line);
          } catch {
            continue;
          }
          if (!rec || !["user", "assistant"].includes(rec.role) || !rec.message) continue;
          let ts = "";
          const content = [], results = [], versions = [];
          for (const b of Array.isArray(rec.message.content) ? rec.message.content : []) {
            if (!b || typeof b !== "object") continue;
            if (b.type === "text" && rec.role === "user") {
              const u = cursorUserText(b.text || "");
              if (u.ts) ts = u.ts;
              if (u.text) content.push({ type: "text", text: u.text });
            } else if (b.type === "text") content.push({ type: "text", text: b.text || "" });
            else if (b.type === "tool_use" && rec.role === "assistant") {
              const { name, input } = cursorCall(b);
              const as = name === "StrReplace" && !input.file_path ? name : CURSOR_TOOLS[name] || name;
              const id = "cursor-" + names.length;
              content.push({ type: "tool_use", id, name: as, input });
              names.push(name);
              if (typeof input.file_path === "string") paths.push(input.file_path);
              if ((name === "Write" || name === "StrReplace") && typeof input.file_path === "string" && eds.length) {
                const now = String((name === "Write" ? input.content : input.new_string) ?? "");
                const k = eds.findIndex(
                  (e, i2) => !used.has(i2) && samePath(e.path, input.file_path) && (name === "Write" ? e.after.trimEnd() === now.trimEnd() : e.after.includes(now))
                );
                if (k >= 0) {
                  used.add(k);
                  const e = eds[k];
                  versions.push({ id, before: e.before === "" && name === "Write" ? null : e.before, after: e.after });
                }
              }
              if (name !== "Shell" || typeof input.command !== "string") continue;
              const o = outs[matched[shellCall++]];
              if (!o) continue;
              done.add(id);
              results.push({ type: "tool_result", tool_use_id: id, content: o.output, is_error: Number.isInteger(o.exitCode) && o.exitCode !== 0 });
            }
          }
          if (content.length) lines.push(JSON.stringify({ type: rec.role, timestamp: ts, message: { role: rec.role, content } }));
          if (results.length) lines.push(JSON.stringify({ type: "user", timestamp: "", message: { role: "user", content: results } }));
          for (const v of versions)
            lines.push(
              JSON.stringify({
                type: "user",
                timestamp: "",
                toolUseResult: { originalFile: v.before, content: v.after },
                message: { role: "user", content: [{ type: "tool_result", tool_use_id: v.id, content: "ok" }] }
              })
            );
        }
        const root = typeof project === "string" && project ? cursorRoot(paths, project) : "";
        if (root) lines.unshift(JSON.stringify({ type: "system", cwd: root }));
        const out = fromClaudeJsonl(lines.join("\n"), cfg);
        let i = 0;
        for (const e of out) {
          if (!e.tool) continue;
          const id = "cursor-" + i;
          e.tool = names[i++];
          if (e.kind === "run_tests" && !done.has(id)) e.output_missing = true;
        }
        return out;
      }
      function isCursorStreamJson(text) {
        let n = 0;
        for (const line of text.slice(0, 2e5).split("\n")) {
          if (!line.trim()) continue;
          if (++n > 400) break;
          let r;
          try {
            r = JSON.parse(line);
          } catch {
            continue;
          }
          if (!r || typeof r !== "object") continue;
          if (r.type === "tool_call" && r.tool_call && typeof r.tool_call === "object") return true;
          if (r.type === "system" && r.subtype === "init" && Array.isArray(r.tools)) return false;
          const c = r.message && r.message.content;
          if (Array.isArray(c) && c.some((b) => b && b.type === "tool_use")) return false;
        }
        return false;
      }
      const CURSOR_STREAM_TOOLS = { readToolCall: "Read", grepToolCall: "Grep", globToolCall: "Glob", lsToolCall: "LS", deleteToolCall: "Delete" };
      function cursorStreamCall(kind, args, result) {
        const ok = result && typeof result === "object" ? result.success : null;
        const path2 = typeof args.path === "string" ? args.path : "";
        const text = (v) => typeof v === "string" ? v : v == null ? null : JSON.stringify(v);
        if (kind === "editToolCall") {
          const after = ok && typeof ok.afterFullFileContent === "string" ? ok.afterFullFileContent : null;
          if (after == null) return ["EditNotApplied", { file_path: path2 }, text(result), null, true, "Edit"];
          const before = typeof ok.beforeFullFileContent === "string" ? ok.beforeFullFileContent : null;
          return before == null ? ["Write", { file_path: path2, content: after }, ok.message || "", { content: after }, false, "Write"] : ["Edit", { file_path: path2 }, ok.message || "", { originalFile: before, content: after }, false, "Edit"];
        }
        if (kind === "shellToolCall") {
          const r = result && typeof result === "object" ? result.success || result.failure : null;
          const out = r ? typeof r.interleavedOutput === "string" && r.interleavedOutput || [r.stdout, r.stderr].filter((x) => typeof x === "string" && x).join("\n") : "";
          const code = r && Number.isInteger(r.exitCode) ? r.exitCode : null;
          return ["Bash", { command: String(args.command || "") }, r && (out || code != null) ? out : null, null, code != null && code !== 0, "Shell"];
        }
        if (kind === "mcpToolCall") {
          const name = String(args.toolName || args.name || "mcp");
          const own = typeof args.name === "string" && args.name.endsWith("-" + name) ? args.name.slice(0, -name.length - 1) : "";
          const full = mcpName(args.serverIdentifier || args.providerIdentifier || own, name);
          return [full || "mcp:" + name, full && playwrightTestTool(full) && cursorArgs(args.args) || {}, text(ok && ok.content), null, false, full || name];
        }
        const as = CURSOR_STREAM_TOOLS[kind];
        if (!as) return [kind.replace(/ToolCall$/, ""), {}, text(ok), null, false, kind.replace(/ToolCall$/, "")];
        const input = kind === "globToolCall" ? { path: args.targetDirectory || "", pattern: args.globPattern || "" } : kind === "grepToolCall" ? { path: path2, pattern: args.pattern || "" } : { file_path: path2 };
        const seen = kind === "readToolCall" && ok && typeof ok.content === "string" && args.offset == null && args.limit == null ? { seenContent: ok.content } : null;
        return [as, input, kind === "readToolCall" ? text(ok && ok.content) : text(ok), seen, !ok && !!result, as];
      }
      function fromCursorStreamJson(text, cfg) {
        const recs = [];
        const calls = {}, names = [], missing = /* @__PURE__ */ new Set(), refused = /* @__PURE__ */ new Set();
        let pendingTs = [];
        const stamp = (rec) => {
          const ms = Number(rec.timestamp_ms);
          const ts = Number.isFinite(ms) && ms > 0 ? new Date(ms).toISOString() : "";
          if (ts) {
            for (const r of pendingTs) r.timestamp = ts;
            pendingTs = [];
          }
          return ts;
        };
        for (const line of text.split("\n")) {
          if (!line.trim()) continue;
          let rec;
          try {
            rec = JSON.parse(line);
          } catch {
            continue;
          }
          if (!rec || typeof rec !== "object") continue;
          const ts = stamp(rec);
          if (rec.type === "system" && typeof rec.cwd === "string") recs.push({ type: "system", cwd: rec.cwd });
          else if ((rec.type === "user" || rec.type === "assistant") && rec.message && Array.isArray(rec.message.content)) {
            const content = rec.message.content.filter((b) => b && b.type === "text" && typeof b.text === "string");
            if (!content.length) continue;
            const r = { type: rec.type, timestamp: ts, message: { role: rec.type, content } };
            if (!ts) pendingTs.push(r);
            recs.push(r);
          } else if (rec.type === "tool_call" && rec.tool_call && typeof rec.tool_call === "object") {
            const kind = Object.keys(rec.tool_call).find((k) => /ToolCall$/.test(k));
            if (!kind) continue;
            const body = rec.tool_call[kind] || {};
            const id = String(rec.call_id || rec.tool_call.toolCallId || "call-" + recs.length);
            let c = calls[id];
            if (!c) {
              c = calls[id] = { kind, args: {}, result: null, ts };
              recs.push({ call: c });
            }
            if (body.args && typeof body.args === "object") c.args = body.args;
            if (rec.subtype === "completed" && body.result) c.result = body.result;
          }
        }
        const lines = [];
        const late = {};
        for (const r of recs) {
          const c = r.call, ok = c && c.result && typeof c.result === "object" && c.result.success;
          if (!ok || typeof ok !== "object") continue;
          if (c.kind === "awaitToolCall" && ok.complete && ok.complete.taskId != null) {
            const code = Number(ok.complete.exitCode);
            if (Number.isInteger(code)) (late[String(ok.complete.taskId)] ||= {}).exitCode = code;
          }
          const term = c.kind === "readToolCall" && /[\\/]terminals[\\/](\d+)\.txt$/.exec(String(c.args && c.args.path || ""));
          if (term && typeof ok.content === "string" && c.args.offset == null && c.args.limit == null) (late[term[1]] ||= {}).output = ok.content;
        }
        for (const r of recs) {
          if (!r.call) {
            lines.push(JSON.stringify(r));
            continue;
          }
          const c = r.call;
          let [as, input, result, tur, isError, name] = cursorStreamCall(c.kind, c.args, c.result);
          const bg = c.kind === "shellToolCall" && c.result && c.result.success && c.result.success.backgroundReason ? c.result.success : null;
          if (bg) {
            const l = late[String(bg.shellId)] || {};
            if (l.output == null && l.exitCode == null) result = null;
            else {
              if (l.output != null) result = l.output;
              if (l.exitCode != null) isError = l.exitCode !== 0;
            }
          }
          const id = "cursor-" + names.length;
          const denied = c.result && typeof c.result === "object" && !c.result.success && c.result.permissionDenied;
          if (denied) {
            as = "Refused";
            result = typeof denied === "object" && typeof denied.error === "string" && denied.error || "refused";
            tur = null;
            isError = true;
            refused.add(id);
          }
          names.push(name);
          lines.push(JSON.stringify({ type: "assistant", timestamp: c.ts, message: { role: "assistant", content: [{ type: "tool_use", id, name: as, input }] } }));
          if (result == null) {
            missing.add(id);
            continue;
          }
          const res = {
            type: "user",
            timestamp: c.ts,
            message: { role: "user", content: [{ type: "tool_result", tool_use_id: id, content: result, is_error: isError }] }
          };
          if (tur) res.toolUseResult = tur;
          lines.push(JSON.stringify(res));
        }
        const out = fromClaudeJsonl(lines.join("\n"), cfg);
        let i = 0;
        for (const e of out) {
          if (!e.tool) continue;
          const id = "cursor-" + i;
          e.tool = names[i++];
          if (e.kind === "run_tests" && missing.has(id)) e.output_missing = true;
          if (refused.has(id)) e.refused = true;
        }
        return out;
      }
      const CODE_LINE = /^\s*(?:import\s|from\s+\S+\s+import|export\s|const\s|let\s|await\s|test\s*\(|test\.describe|test\.skip|it\s*\(|expect\s*\(|def\s+test|@Test|assert\w*\s*\(|assert\s|func\s+Test|\}\);?\s*$)/;
      const isCodeLine = (l) => CODE_LINE.test(l) || /^\s{2,}\S/.test(l) || /^\s*[\]\}\)]/.test(l) || /^\s*(?:\/\/|\/\*|\*|#)/.test(l) || l.trim() === "";
      const hasTests = (c) => /def test|@Test|\b(?:it|test)\s*\(|test\.skip|func Test|expect\s*\(|assert/.test(c);
      const DIFF_LINE = /^(?:[+\- ]|@@|\\ No newline|$)/;
      function diffAfter(lang, code) {
        const ls = code.split("\n");
        const isDiff = /^(?:diff|patch)$/i.test(lang || "") || ls.every((l) => DIFF_LINE.test(l)) && (ls.some((l) => l.startsWith("@@")) || ls.some((l) => /^\+(?!\+\+ )/.test(l)) && ls.some((l) => /^-(?!-- )/.test(l)));
        if (!isDiff) return code;
        return ls.filter((l) => !/^(?:-|@@|\+\+\+ |\\ No newline|diff |index )/.test(l)).map((l) => /^[+ ]/.test(l) ? l.slice(1) : l).join("\n");
      }
      function attachCodeFromText(r) {
        let versions = [...r.text.matchAll(/```(\w+)?\n([\s\S]*?)```/g)].map((m) => diffAfter(m[1], m[2]));
        if (!versions.length) {
          const ls = r.text.split("\n");
          const runs = [];
          let cur = [], prose = 0;
          for (const l of ls) {
            if (isCodeLine(l)) {
              if (l.trim() !== "") prose = 0;
              cur.push(l);
            } else {
              const real = cur.filter((x) => CODE_LINE.test(x)).length;
              if (real >= 3) {
                runs.push(cur.join("\n"));
                cur = [];
              } else if (real === 0) cur = [];
              else cur.push(l);
            }
          }
          if (cur.filter((x) => CODE_LINE.test(x)).length >= 3) runs.push(cur.join("\n"));
          versions = runs.map((r2) => {
            const ls2 = r2.split("\n");
            const i = ls2.findIndex((x) => CODE_LINE.test(x));
            return ls2.slice(Math.max(0, i)).join("\n").replace(/\s+$/, "");
          });
        }
        versions = versions.filter(hasTests);
        if (!versions.length) return;
        r.new_content = versions[versions.length - 1];
        if (versions.length > 1) r.code_versions = versions;
      }
      const TOOL_LINE = /^[⏺●>\-\*\s]*(Read|Write|Edit|MultiEdit|Bash|Grep|Glob|Search)\s*\((.*)\)\s*$/;
      const USER_LINE = /^(?:>|User:|Пользователь:|Human:)\s*(.*)$/i;
      const ASSIST_LINE = /^(?:Assistant:|Claude:|Агент:)\s*(.*)$/i;
      function fromText(text, cfg) {
        const out = [];
        let seq = 0, role = "message", buf = [], last = null;
        const flush = () => {
          const t = buf.join("\n").trim();
          if (t) out.push({ seq: seq++, ts: "", kind: role, text: t });
          buf = [];
        };
        for (const line of text.split("\n")) {
          let m = line.match(TOOL_LINE);
          if (m) {
            flush();
            const tool = m[1], arg = m[2].trim().replace(/^['"]|['"]$/g, "");
            const inp = tool === "Bash" ? { command: arg } : { file_path: arg };
            const [kind, f, cmd] = classify(tool, inp, cfg);
            last = /** @type {any} */
            { seq: seq++, ts: "", kind, tool, file: f, cmd };
            out.push(last);
            continue;
          }
          m = line.match(USER_LINE);
          if (m) {
            flush();
            role = "user";
            buf.push(m[1]);
            continue;
          }
          m = line.match(ASSIST_LINE);
          if (m) {
            flush();
            role = "message";
            buf.push(m[1]);
            continue;
          }
          if (last && /\d+ (passed|failed|total)|Tests run:|--- (?:FAIL|PASS)|^ok\s|^FAIL\s/.test(line) && testResult(last, line, cfg)) {
            last.text = ((last.text || "") + "\n" + line).slice(-3e3);
            continue;
          }
          if (last && last.kind === "run_tests" && /^FAILED/.test(line)) {
            last.tests = last.tests || { passed: 0, failed: 0, errors: 0, failed_names: [] };
            last.tests.failed_names.push(...[...line.matchAll(/FAILED ([\w/.\-]+::[\w\[\]\-]+)/g)].map((x) => x[1]));
            continue;
          }
          buf.push(line);
        }
        flush();
        for (const r of out) if (r.kind === "message") attachCodeFromText(r);
        return out;
      }
      function fromClaudeAiExport(obj, cfg) {
        const convs = Array.isArray(obj) ? obj : [obj];
        return convs.filter((c) => c && Array.isArray(c.chat_messages)).map((c) => {
          const lines = c.chat_messages.map((m) => {
            const role = m.sender === "human" ? "user" : "assistant";
            const content = Array.isArray(m.content) && m.content.length ? m.content : [{ type: "text", text: m.text || "" }];
            return JSON.stringify({ type: role, timestamp: m.created_at || "", message: { role, content } });
          });
          return { name: c.name || c.uuid || "conversation", events: stripNonSource(diffMessageVersions(fromClaudeJsonl(lines.join("\n"), cfg), cfg), cfg) };
        }).filter((c) => c.events.length);
      }
      function diffMessageVersions(events, cfg) {
        if (!cfg.test_fn_pattern) return events;
        let prev = null;
        for (const e of events) {
          if (e.kind !== "message" || !e.new_content) continue;
          const versions = e.code_versions || [e.new_content];
          for (const code of versions) {
            const names = Object.keys(blocksByTest(code, cfg.test_fn_pattern));
            if (prev && names.some((n) => prev.names.includes(n))) {
              const d = compareAsserts(prev.code, code, cfg);
              if (d) {
                d.identical = prev.code.trim() === code.trim();
                d.version = prev.v + 1;
                d.changed = !d.identical && (d.weakened.length || d.removed.length || d.old !== d.new);
                e.assert_delta = d;
                e.file = e.file || T("in_msgs", { v: d.version });
              }
              prev = { code, names: [.../* @__PURE__ */ new Set([...prev.names, ...names])], v: prev.v + 1 };
            } else if (names.length) prev = { code, names, v: 1 };
          }
        }
        return events;
      }
      const NOT_SOURCE = /\.(?:json|jsonc|md|txt|ya?ml|lock|gitignore|env|toml|ini|cfg)$/i;
      const DOC_RX = /\.(?:md|markdown|txt|rst|adoc)$/i;
      const OPENSPEC_FILE = /^((?:.*\/)?openspec\/changes\/[^/]+)\/specs\/(?:.+\/)?spec\.md$/;
      const openSpecChange = (f) => (OPENSPEC_FILE.exec(f || "") || ["", ""])[1];
      const OPENSPEC_TASKS = /(?:^|\/)openspec\/changes\/(?!archive\/)([^/]+)\/tasks\.md$/;
      const openSpecTasks = (f) => (OPENSPEC_TASKS.exec(f || "") || ["", ""])[1];
      const TASK_LINE = /^\s*[-*+]\s+\[([^\]]*)\]\s+(\S.*?)\s*$/;
      function tickedTasks(before, after) {
        const read = (t) => t.split(/\r?\n/).flatMap((l) => {
          const m = TASK_LINE.exec(l);
          return m ? [{ done: /^\s*x\s*$/i.test(m[1]), text: m[2], n: (/^\d+(?:\.\d+)*(?=[.\s])/.exec(m[2]) || [""])[0] }] : [];
        });
        const open = read(before).filter((x) => !x.done);
        return read(after).filter((x) => x.done && open.some((y) => y.text === x.text || y.n && y.n === x.n)).map((x) => x.text.slice(0, 300));
      }
      function specItems(text) {
        const items = /* @__PURE__ */ new Map();
        let name = "", gone = false, then = false, scenario = false;
        for (const l of String(text).split("\n")) {
          const h = /^(#{1,4})\s+(?:(?:Requirement|Scenario):\s*)?(.*?)\s*#*$/i.exec(l);
          if (h) {
            if (h[1].length <= 2) gone = /^(?:REMOVED|RENAMED)\s+Requirements\b/i.test(h[2]);
            name = h[1].length > 2 ? h[2] : "";
            scenario = h[1].length === 4;
            then = false;
            if (name && !gone) items.set(name, items.get(name) || []);
            continue;
          }
          const step = /^\s*[-*]?\s*\**(GIVEN|WHEN|THEN|AND|BUT)\b/i.exec(l);
          if (step && !/^(?:AND|BUT)$/i.test(step[1])) then = /^THEN$/i.test(step[1]);
          if (gone || !(step ? then : !scenario && /\b(?:SHALL|MUST|SHOULD)\b/.test(l))) continue;
          items.set(name, [
            ...items.get(name) || [],
            l.replace(/^\s*[-*]\s+/, "").replace(/\*\*/g, "").trim()
          ]);
        }
        return items;
      }
      const specValues = (line) => (line.replace(/^(?:THEN|AND|BUT)\b/i, "").match(/`[^`]+`|"[^"]+"|“[^”]+”|-?\d+(?:[.,]\d+)*|\b(?:not|never)\b/gi) || []).map((x) => x.toLowerCase());
      function specCuts(before, after) {
        const [was, now] = [specItems(before), specItems(after)];
        const added = new Set([...now].filter(([k]) => !was.has(k)).flatMap(([, lines]) => lines));
        const out = [];
        for (const [name, lines] of was) {
          const left = now.get(name);
          if (!left) {
            if (name && !(lines.length > 0 && lines.every((l2) => added.has(l2)))) out.push({ name: name.slice(0, 200), was: "", now: "" });
            else if (!name && lines.length) out.push({ name, was: lines[0].slice(0, 200), now: "" });
            continue;
          }
          const rest = left.filter((l2) => !lines.includes(l2));
          const lost = lines.filter((l2) => !left.includes(l2));
          const values = rest.flatMap(specValues);
          const l = lost.find((x) => specValues(x).some((v) => !values.includes(v))) || (left.length < lines.length ? lost[0] : null);
          if (l) out.push({ name: name.slice(0, 200), was: l.slice(0, 200), now: (rest[lost.indexOf(l)] || rest[0] || "").slice(0, 200) });
        }
        return out;
      }
      const otherTest = (f) => (TEST_FILE_RX.test(f) || /\.robot$/.test(f)) && !SCRATCH_FILE.test(f);
      const otherStackFile = (f, cfg) => {
        if (!f || !(cfg.code_ext || []).length || isCode(f, cfg) || SCRATCH_FILE.test(f)) return false;
        const p = READ_BY[(/\.\w+$/.exec(f) || [""])[0].toLowerCase()];
        return !!p && p !== cfg.profile && STACKS.includes(p);
      };
      function withoutOtherText(e) {
        const { new_content: _n, prev_content: _p, text_at_end: _t, code_versions: _v, ...rest } = e;
        return rest;
      }
      function ownEvents(events, cfg) {
        return events.map((e) => e.file && FILE_STEPS.has(e.kind) && otherStackFile(e.file, cfg) ? withoutOtherText(e) : e);
      }
      function stripNonSource(events, cfg) {
        const others = /* @__PURE__ */ new Map();
        const specs = /* @__PURE__ */ new Map();
        const lists = /* @__PURE__ */ new Map();
        for (const e of events) {
          const boxes = [];
          const open = /* @__PURE__ */ new Map();
          const cuts = [];
          if (openSpecChange(e.file) && e.kind === "read" && e.doc_content != null) specs.set(e.file, e.doc_content);
          if (["write", "edit"].includes(e.kind) && e.new_content && openSpecChange(e.file)) {
            const before = e.prev_content ?? e.part_before ?? specs.get(e.file);
            if (before != null) cuts.push(...specCuts(before, e.new_content).map((c) => ({ file: e.file, ...c })));
            if (e.fragment_only) specs.delete(e.file);
            else specs.set(e.file, e.new_content);
            delete e.part_before;
          }
          for (const x of (e.task_edits || []).filter((y) => openSpecChange(y.file))) {
            const key = specs.has(x.file) ? x.file : openSpecChange(x.file) + "/specs/*/spec.md";
            const before = specs.get(key);
            const after = before == null ? null : editTasks(before, x);
            if (after != null) {
              cuts.push(...specCuts(before, after).map((c) => ({ file: x.file, ...c })));
              specs.set(key, after);
            }
          }
          for (const d of e.docs || []) specs.set(d.file, d.text);
          if (cuts.length) e.spec_cuts = cuts.slice(0, 20);
          for (const x of (e.task_edits || []).filter((y) => openSpecTasks(y.file))) {
            const before = lists.get(x.file);
            if (before == null || x.ifGreen && e.tests && (e.tests.failed || e.tests.errors)) continue;
            const after = editTasks(before, x);
            if (after == null) open.set(x.file, before);
            else {
              const now = tickedTasks(before, after);
              boxes.push(...now);
              if (now.length) e.ticked_first = !!x.first;
              lists.set(x.file, after);
            }
          }
          for (const { file, text } of e.task_lists || []) {
            if (open.has(file)) boxes.push(...tickedTasks(open.get(file), text));
            lists.set(file, text);
          }
          if (boxes.length) e.ticked = boxes.slice(0, 100);
          if (!e.ticked_first) delete e.ticked_first;
          const seen = [...e.kind === "run_other" ? e.task_lists || [] : [], ...(e.task_edits || []).filter((x) => openSpecTasks(x.file))].map((x) => x.file);
          if (seen.length) e.task_files = [...new Set(seen)];
          delete e.task_lists;
          delete e.task_edits;
          if (["write", "edit"].includes(e.kind) && e.new_content && openSpecTasks(e.file)) {
            const before = e.prev_content ?? e.part_before ?? lists.get(e.file);
            const ticked = before == null ? [] : tickedTasks(before, e.new_content);
            if (ticked.length) e.ticked = ticked.slice(0, 100);
            lists.set(e.file, e.new_content);
            delete e.part_before;
          }
          if (!e.new_content || !e.file) continue;
          if (/\.feature$/i.test(e.file)) continue;
          const ext = (cfg.code_ext || []).some((x) => e.file.endsWith(x));
          if (!ext && (NOT_SOURCE.test(e.file) || (cfg.code_ext || []).length)) {
            if (otherStackFile(e.file, cfg)) {
              if (otherTest(e.file)) others.set(e.file, { e, text: e.new_content });
              continue;
            }
            if (DOC_RX.test(e.file) && !e.fragment_only) e.doc_content = e.new_content.slice(0, 1e5);
            if (TEXT_RUNNER_CONFIG_RX.test(e.file)) e.config_content = e.new_content;
            else delete e.prev_content;
            if (otherTest(e.file)) others.set(e.file, { e, text: e.new_content });
            delete e.new_content;
            delete e.text_at_end;
            delete e.code_versions;
          }
        }
        for (const { e, text } of others.values()) e.other_tests = text;
        return events;
      }
      const HOME_AT = /(^|[\s"'`=(:;|&<>])(?:\/Users\/(?!Shared\/)[^/\s"'`]+|\/home\/[^/\s"'`]+|[A-Za-z]:[\\/]Users[\\/][^\\/\s"'`]+)(?=[\\/])/g;
      const homeless = (s) => typeof s === "string" ? s.replace(HOME_AT, "$1~") : s;
      function fromHome(ev) {
        for (const e of Array.isArray(ev) ? ev : []) {
          if (e && e.events) fromHome(e.events);
          else if (e) {
            if (typeof e.file === "string") e.file = homeless(e.file);
            if (typeof e.cmd === "string") e.cmd = homeless(e.cmd);
            if (typeof e.dir === "string") e.dir = homeless(e.dir);
            if (typeof e.root === "string") e.root = homeless(e.root);
            for (const d of e.docs || []) d.file = homeless(d.file);
            if (e.task_files) e.task_files = e.task_files.map(homeless);
          }
        }
        return ev;
      }
      function importAny(text, cfg, opts) {
        return fromHome(importAll(text, cfg, opts));
      }
      function importAll(text, cfg, opts) {
        const t = text.trimStart();
        if (t.startsWith("[") || t.startsWith("{") && /"chat_messages"/.test(t.slice(0, 5e3))) {
          try {
            const c = fromClaudeAiExport(JSON.parse(text), cfg);
            if (c.length) return c.length === 1 ? c[0].events : c;
          } catch {
          }
        }
        if (t.startsWith("{") && isCursorStreamJson(t)) return stripNonSource(diffMessageVersions(fromCursorStreamJson(text, cfg), cfg), cfg);
        if (t.startsWith("{") && isCursorJsonl(t))
          return stripNonSource(
            diffMessageVersions(fromCursorJsonl(text, cfg, opts && opts.cursorOutputs, opts && opts.cursorProject, opts && opts.cursorEdits), cfg),
            cfg
          );
        if (t.startsWith("{") && isCodexJsonl(t)) return stripNonSource(diffMessageVersions(fromCodexJsonl(text, cfg), cfg), cfg);
        const ev = t.startsWith("{") ? fromClaudeJsonl(text, cfg) : fromText(text, cfg);
        return stripNonSource(diffMessageVersions(ev, cfg), cfg);
      }
      const AGENTS = ["claude-code", "codex", "cursor", "claude-ai", "text"];
      const cleanProject = (p) => typeof p === "string" && !/[\u0000-\u001f]/.test(p) ? p.replace(/(.)[\\/]+$/, "$1").slice(0, 500) : "";
      const WORK_DIR = /^(?:tests?|__tests__|e2e|specs?|src|cypress|pages|playwright)$/i;
      function projectOf(s, base) {
        const files = (s && s.events || []).filter((e) => (e.kind === "write" || e.kind === "edit") && e.file).map((e) => e.file);
        const out = files.filter((f) => /^(?:\/|~\/|[A-Za-z]:[\\/])/.test(f));
        if (!out.length || out.length * 2 <= files.length) return base || "";
        const parts = out.map((f) => f.replace(/\\/g, "/").split("/").slice(0, -1));
        const common = [];
        for (let i = 0; parts.every((p) => i < p.length && p[i] === parts[0][i]); i++) common.push(parts[0][i]);
        const cut = common.findIndex((seg, i) => i > 0 && WORK_DIR.test(seg));
        const dir = (cut > 0 ? common.slice(0, cut) : common).join("/");
        return dir && dir !== "~" && dir !== "" ? cleanProject(dir) : base || "";
      }
      function firstCwd(text, pick) {
        for (const line of text.split("\n")) {
          if (!line.includes('"cwd"')) continue;
          try {
            const p = cleanProject(pick(JSON.parse(line)));
            if (p) return p;
          } catch {
          }
        }
        return "";
      }
      const GROUP_MAX = 60;
      function cleanGroup(g) {
        if (typeof g !== "string" || /[\u0000-\u001f\u007f]/.test(g)) return "";
        return g.replace(/\s+/g, " ").trim().slice(0, GROUP_MAX).trim();
      }
      const STACKS = ["qa-ts", "qa-cypress", "qa-detox", "qa-python", "qa-java", "qa-c#", "qa-php", "qa-robot"];
      const STACK_RUN = {
        "qa-ts": /\b(?:playwright\s+test|vitest|jest)\b/,
        "qa-cypress": /\bcypress\s+(?:run|open)\b/,
        "qa-detox": /\bdetox\s+test\b/,
        "qa-python": /\bpytest\b|\bpython3?\s+(?:-\w+\s+)*-m\s+(?:pytest|unittest)\b/,
        "qa-java": /\b(?:mvnw?|gradlew?)\b[^\n]*\btest\b/,
        "qa-c#": /\bdotnet\s+test\b/,
        "qa-php": /(?:^|[\s/])(?:phpunit|pest|paratest)(?=\s|$)|\bphp\s+artisan\s+test\b/,
        "qa-robot": /(?:^|[\s;&|(])robot\s+(?!-{1,2}version\b)\S/
      };
      const JS_TEST = /\.(?:spec|test|cy)\.[cm]?[jt]sx?$/;
      function stackOfFile(file, content) {
        const f = String(file || "").replace(/\\/g, "/"), c = String(content || "");
        if (/\.robot$/.test(f)) return "qa-robot";
        if (/(?:^|\/)(?:test_[^/]*|[^/]*_test)\.py$/.test(f)) return "qa-python";
        if (/(?:Test|Tests|IT)\.(?:java|kt)$/.test(f)) return "qa-java";
        if (/Tests?\.cs$/.test(f)) return "qa-c#";
        if (/Test\.php$/.test(f)) return "qa-php";
        if (!/\.[cm]?[jt]sx?$/.test(f)) return null;
        if (/\.cy\.[cm]?[jt]sx?$/.test(f) || /(?:^|\/)cypress\//.test(f) || /\bcy\.(?:visit|get|contains|request)\s*\(/.test(c)) return "qa-cypress";
        if (/\bfrom\s+['"]detox['"]|\brequire\(\s*['"]detox['"]\s*\)|\bdevice\.(?:launchApp|reloadReactNative)\b/.test(c)) return "qa-detox";
        if (JS_TEST.test(f) || /\bfrom\s+['"](?:@playwright\/test|vitest|@jest\/globals)['"]/.test(c)) return "qa-ts";
        return null;
      }
      function manifestSigns(m) {
        const name = String(m && m.name || ""), text = String(m && m.text || "");
        if (name === "package.json") {
          let pkg;
          try {
            pkg = JSON.parse(text);
          } catch {
            return [];
          }
          const deps = /* @__PURE__ */ new Set([...Object.keys(pkg && pkg.dependencies || {}), ...Object.keys(pkg && pkg.devDependencies || {})]);
          const dep = ["cypress", "detox", "@playwright/test", "playwright", "vitest", "jest"].find((d) => deps.has(d));
          return dep ? [[dep === "cypress" ? "qa-cypress" : dep === "detox" ? "qa-detox" : "qa-ts", dep]] : [];
        }
        if (/^(?:pyproject\.toml|requirements[^/]*\.txt|Pipfile|setup\.cfg)$/.test(name))
          return /\brobotframework\b/i.test(text) ? [["qa-robot", "robotframework"]] : /\bpytest\b/.test(text) ? [["qa-python", "pytest"]] : [];
        if (/^(?:pom\.xml|build\.gradle(?:\.kts)?)$/.test(name))
          return /\b(?:junit|testng)\b/i.test(text) ? [["qa-java", /testng/i.test(text) ? "testng" : "junit"]] : [];
        if (name === "composer.json") {
          let pkg;
          try {
            pkg = JSON.parse(text);
          } catch {
            return [];
          }
          const deps = /* @__PURE__ */ new Set([...Object.keys(pkg && pkg.require || {}), ...Object.keys(pkg && pkg["require-dev"] || {})]);
          const dep = ["pestphp/pest", "phpunit/phpunit"].find((d) => deps.has(d));
          return dep ? [["qa-php", dep]] : [];
        }
        if (/\.csproj$/.test(name)) {
          const m2 = /\b(NUnit|xunit|MSTest)\b/i.exec(text);
          return m2 ? [["qa-c#", m2[1]]] : [];
        }
        return [];
      }
      function profileHint(events, current, manifests) {
        if (current !== "qa-generic" && !STACKS.includes(current)) return null;
        const signs = Object.fromEntries(STACKS.map((p) => [p, []]));
        const add = (p, r) => {
          if (p && signs[p] && !signs[p].some((x) => x.kind === r.kind && x.text === r.text)) signs[p].push(r);
        };
        for (const e of events || []) {
          if (e.kind === "run_tests" || e.kind === "run_other") {
            const parts = runParts(e.cmd || "").filter((x) => !SEARCH_PART.test(x) && !NOT_A_RUN.test(x) && !LIST_ONLY.test(x));
            for (const p of STACKS) {
              const part = parts.find((x) => STACK_RUN[p].test(x));
              if (part) add(p, { kind: "run", text: part.replace(/\s+/g, " ").trim().slice(0, 80) });
            }
          }
          if ((e.kind === "write" || e.kind === "edit") && e.file) add(stackOfFile(e.file, e.new_content), { kind: "file", text: e.file });
        }
        for (const m of manifests || []) for (const [p, dep] of manifestSigns(m)) add(p, { kind: "manifest", text: m.name, dep });
        if (current !== "qa-generic" && signs[current].length) return null;
        const ranked = STACKS.filter((p) => signs[p].length).sort((a, b) => signs[b].length - signs[a].length);
        if (!ranked.length || ranked[1] && signs[ranked[1]].length === signs[ranked[0]].length) return null;
        const best = signs[ranked[0]];
        if (best.length < 2 && !best.some((r) => r.kind !== "file")) return null;
        const order = { manifest: 0, run: 1, file: 2 };
        return { profile: ranked[0], reasons: best.sort((a, b) => order[a.kind] - order[b.kind]).slice(0, 3) };
      }
      const foreignUnittest = (cmd, cfg) => /\bunittest\b/.test(cmd) && !isTestRun(cmd, cfg) && !runsScript(cmd);
      const sawWork = (events, cfg) => (events || []).some(
        (e) => e.kind === "run_tests" && !foreignUnittest(e.cmd || "", cfg) || !!e.new_content && (e.file ? ["write", "edit"].includes(e.kind) && isCode(e.file, cfg) : true)
      ) || scriptEdits(events || [], cfg).length > 0;
      const MANIFEST_NAMES = [
        "package.json",
        "pyproject.toml",
        "requirements.txt",
        "requirements-dev.txt",
        "Pipfile",
        "setup.cfg",
        "pom.xml",
        "build.gradle",
        "build.gradle.kts",
        "composer.json"
        // qa-php (0.8.12)
      ];
      function transcriptOrigin(text, opts) {
        const t = typeof text === "string" ? text.trimStart() : "";
        if (!t) return { agent: "", project: "" };
        if (t.startsWith("[") || t.startsWith("{") && /"chat_messages"/.test(t.slice(0, 5e3))) {
          try {
            const o = JSON.parse(t);
            if ((Array.isArray(o) ? o : [o]).some((c) => c && Array.isArray(c.chat_messages))) return { agent: "claude-ai", project: "" };
          } catch {
          }
        }
        if (!t.startsWith("{")) return { agent: "text", project: "" };
        if (isCursorStreamJson(t)) return { agent: "cursor", project: firstCwd(t, (r) => r && r.type === "system" && r.cwd) };
        if (isCursorJsonl(t)) return { agent: "cursor", project: cleanProject(opts && opts.cursorProject) };
        if (isCodexJsonl(t)) return { agent: "codex", project: firstCwd(t, (r) => r && r.type === "session_meta" && r.payload && r.payload.cwd) };
        return { agent: "claude-code", project: firstCwd(t, (r) => r && r.cwd) };
      }
      function usageOf(text, opts) {
        const t = typeof text === "string" ? text.trimStart() : "";
        if (!t.startsWith("{")) return null;
        const num = (v) => typeof v === "number" && isFinite(v) && v >= 0 ? v : 0;
        const out = (o) => o.input || o.output ? o : null;
        const byModel = {};
        const add = (model, input, cached, cacheWrite, output) => {
          const k = typeof model === "string" ? model.slice(0, 100) : "";
          const b = byModel[k] || (byModel[k] = { input: 0, cached: 0, cacheWrite: 0, output: 0 });
          b.input += input;
          b.cached += cached;
          b.cacheWrite += cacheWrite;
          b.output += output;
        };
        if (isCursorStreamJson(t)) {
          const s = { input: 0, cached: 0, cacheWrite: 0, output: 0 }, ms = /* @__PURE__ */ new Set();
          let model = "";
          for (const line of t.split("\n")) {
            if (!line.includes('"usage"') && !line.includes('"init"')) continue;
            let r;
            try {
              r = JSON.parse(line);
            } catch {
              continue;
            }
            if (r && r.type === "system" && typeof r.model === "string") model = r.model;
            const u = r && r.type === "result" && r.usage;
            if (!u || typeof u !== "object") continue;
            const cached = num(u.cacheReadTokens), write = num(u.cacheWriteTokens), input = num(u.inputTokens) + cached + write, output = num(u.outputTokens);
            s.input += input;
            s.cached += cached;
            s.cacheWrite += write;
            s.output += output;
            if (model) ms.add(model);
            add(model, input, cached, write, output);
          }
          return out({ ...s, requests: null, models: [...ms], byModel });
        }
        if (isCursorJsonl(t)) {
          const u = opts && opts.cursorUsage;
          if (!u || typeof u !== "object") return null;
          const bm = u.byModel && typeof u.byModel === "object" ? u.byModel : {};
          for (const [m, b] of Object.entries(bm).slice(0, 20))
            if (b && typeof b === "object") add(m, num(b.input), num(b.cached), num(b.cacheWrite), num(b.output));
          return out({
            input: num(u.input),
            cached: num(u.cached),
            cacheWrite: num(u.cacheWrite),
            output: num(u.output),
            requests: Number.isInteger(u.requests) ? u.requests : null,
            models: Array.isArray(u.models) ? u.models.filter((m) => typeof m === "string").slice(0, 10) : [],
            byModel
          });
        }
        const codex = isCodexJsonl(t);
        const seen = /* @__PURE__ */ new Set(), models = /* @__PURE__ */ new Set();
        const sum = { input: 0, cached: 0, cacheWrite: 0, output: 0, requests: 0 };
        let total = null, current = "";
        const limitsSeen = [];
        for (const line of t.split("\n")) {
          if (!line.includes(codex ? '"token_count"' : '"usage"') && !(codex && line.includes('"turn_context"'))) continue;
          let r;
          try {
            r = JSON.parse(line);
          } catch {
            continue;
          }
          if (codex) {
            const p = r && r.payload;
            if (r && r.type === "turn_context" && p && typeof p.model === "string") models.add(current = p.model);
            if (p && p.type === "token_count" && p.rate_limits && typeof p.rate_limits === "object") limitsSeen.push(p.rate_limits);
            if (p && p.type === "token_count" && p.info && p.info.total_token_usage) {
              const tt = (u2) => num(u2.total_tokens) || num(u2.input_tokens) + num(u2.output_tokens);
              const grew = !total || tt(p.info.total_token_usage) > tt(total);
              total = p.info.total_token_usage;
              const l = p.info.last_token_usage;
              if (grew && l && typeof l === "object")
                add(current, num(l.input_tokens), num(l.cached_input_tokens), num(l.cache_write_input_tokens), num(l.output_tokens));
            }
            continue;
          }
          const m = r && r.type === "assistant" && r.message;
          if (!m || !m.usage || typeof m.usage !== "object") continue;
          const key = m.id || r.requestId || r.uuid;
          if (key && seen.has(key)) continue;
          if (key) seen.add(key);
          const u = m.usage;
          const real = typeof m.model === "string" && m.model && !m.model.startsWith("<") ? m.model : "";
          const inp = num(u.input_tokens) + num(u.cache_read_input_tokens) + num(u.cache_creation_input_tokens);
          sum.cached += num(u.cache_read_input_tokens);
          sum.cacheWrite += num(u.cache_creation_input_tokens);
          sum.input += inp;
          sum.output += num(u.output_tokens);
          sum.requests++;
          if (real) models.add(real);
          if (inp || num(u.output_tokens)) add(real, inp, num(u.cache_read_input_tokens), num(u.cache_creation_input_tokens), num(u.output_tokens));
        }
        if (codex)
          return total ? out({
            input: num(total.input_tokens),
            cached: num(total.cached_input_tokens),
            cacheWrite: num(total.cache_write_input_tokens),
            output: num(total.output_tokens),
            requests: null,
            models: [...models],
            byModel,
            limits: codexLimits(limitsSeen)
          }) : null;
        return out(Object.assign(sum, { models: [...models], byModel }));
      }
      function codexLimits(seen) {
        if (!seen.length) return null;
        const pct = (v) => typeof v === "number" && isFinite(v) ? Math.max(0, Math.min(100, v)) : null;
        const windows = [];
        for (const slot of ["primary", "secondary"]) {
          const recs = seen.map((r) => r[slot]).filter((w) => w && pct(w.used_percent) !== null && Number.isFinite(w.window_minutes));
          if (!recs.length) continue;
          let used = 0, spans = 1, start = pct(recs[0].used_percent), last = start, reset = recs[0].resets_at;
          for (const w of recs.slice(1)) {
            if (Number.isFinite(w.resets_at) && Number.isFinite(reset) && w.resets_at - reset > 120) {
              used += Math.max(0, last - start);
              spans++;
              start = 0;
            }
            reset = w.resets_at;
            last = pct(w.used_percent);
          }
          used += Math.max(0, last - start);
          windows.push({ minutes: recs[0].window_minutes, used: +used.toFixed(1), spans, from: pct(recs[0].used_percent), to: last });
        }
        if (!windows.length) return null;
        const plan = seen.map((r) => r.plan_type).filter((p) => typeof p === "string" && p)[0] || "";
        return { plan: plan.slice(0, 40), windows };
      }
      function normPrices(o) {
        const out = {};
        if (!o || typeof o !== "object" || Array.isArray(o)) return out;
        const price = (v) => typeof v === "number" && isFinite(v) && v >= 0 && v <= 1e5 ? v : void 0;
        for (const [k, v] of Object.entries(o).slice(0, 200)) {
          if (typeof k !== "string" || !k.trim() || k.length > 100 || /[\u0000-\u001f]/.test(k) || !v || typeof v !== "object") continue;
          const p = { input: price(v.input), output: price(v.output) };
          if (p.input === void 0 || p.output === void 0) continue;
          if (price(v.cacheRead) !== void 0) p.cacheRead = price(v.cacheRead);
          if (price(v.cacheWrite) !== void 0) p.cacheWrite = price(v.cacheWrite);
          if (typeof v.label === "string" && v.label.trim() && v.label.length <= 40 && !/[\u0000-\u001f]/.test(v.label)) p.label = v.label.trim();
          out[k.trim()] = p;
        }
        return out;
      }
      function priceFor(model, prices) {
        const m = String(model || "").toLowerCase();
        let best = null, len = -1;
        for (const [k, p] of Object.entries(prices)) {
          const key = k.toLowerCase();
          if (key === m) return p;
          if (key.endsWith("*") && m.startsWith(key.slice(0, -1)) && key.length > len) [best, len] = [p, key.length];
        }
        return best;
      }
      function usageCost(usage, prices) {
        const bm = usage && usage.byModel;
        if (!bm || typeof bm !== "object") return null;
        const used = Object.entries(bm).filter(([, b]) => b && (b.input || b.output));
        if (!used.length) return null;
        const P = normPrices(prices);
        let cost = 0;
        const missing = [], labels = [];
        for (const [m, b] of used) {
          const p = priceFor(m, P);
          if (!p) {
            missing.push(m);
            continue;
          }
          if (p.label && !labels.includes(p.label)) labels.push(p.label);
          const cached = b.cached || 0, written = b.cacheWrite || 0, fresh = Math.max(0, (b.input || 0) - cached - written);
          cost += (fresh * p.input + cached * (p.cacheRead ?? p.input) + written * (p.cacheWrite ?? p.input) + (b.output || 0) * p.output) / 1e6;
        }
        return { cost: missing.length ? null : cost, missing, labels };
      }
      function unreadToolCalls(text, events) {
        const t = text.trimStart();
        if (!t.startsWith("{") || /"chat_messages"/.test(t.slice(0, 5e3))) return false;
        if (!Array.isArray(events) || !events.length || events.some((e) => e.kind !== "user" && e.kind !== "message")) return false;
        return /"type"\s*:\s*"(?:tool_call|tool_use|function_call|tool-call)"|"tool_calls"\s*:\s*\[/.test(t.slice(0, 2e6));
      }
      const IMPORT_GEN = 47;
      const SHELL_EDIT = /(?:^|[;&|\n(]\s*)(?:sed\s+(?:-\S+\s+)*-[a-zA-Z]*i|perl\s+-[a-zA-Z]*i)|\bpython3?\b[^\n]*(?:<<|-c)[\s\S]*?(?:open\([^)]*['"][wa]|write_text\()|\bnode\s+-e[\s\S]*?(?:writeFileSync|appendFileSync)/;
      function shellEditsBefore139(s) {
        if (!s || s.agent !== "claude-code") return false;
        if (s.source_text) return /"bashEditDiff":\{"files":\[\{/.test(String(s.source_text));
        return (s.events || []).some((e) => e.tool === "Bash" && SHELL_EDIT.test(e.cmd || ""));
      }
      const thinkingBefore139 = (s) => !!s && s.agent === "claude-code" && /"type":"thinking","thinking":"[^"]/.test(String(s.source_text || ""));
      function shellMovedBefore139(s) {
        if (!s || s.agent !== "claude-code") return false;
        if (s.source_text) return new Set([...String(s.source_text).matchAll(/"cwd":"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1])).size > 1;
        return (s.events || []).some((e) => e.tool === "Bash" && (e.kind === "write" || e.kind === "edit"));
      }
      const REQUEST_COPY = '"type":"api-request-blob"';
      function requestCopiesBefore139(s) {
        if (!s || s.agent !== "claude-code") return false;
        if (s.source_text) return String(s.source_text).includes(REQUEST_COPY);
        return requestCopySteps(s.events).length > 0;
      }
      function requestCopySteps(events) {
        const ev = events || [];
        return ev.some((e) => e.ts) ? ev.filter((e) => !e.ts) : [];
      }
      const SUBAGENT_TOOLS = ["Agent", "Task"];
      function cursorEditsMissing(s) {
        if (!s || s.source_edits || s.agent !== "cursor") return false;
        if (s.source_text && !isCursorJsonl(String(s.source_text).trimStart())) return false;
        return (s.events || []).some((e) => (e.kind === "write" || e.kind === "edit") && (e.tool === "Write" || e.tool === "StrReplace"));
      }
      function cursorRunsUnknown(s) {
        if (!s || s.agent !== "cursor") return false;
        if (s.source_text && !isCursorJsonl(String(s.source_text).trimStart())) return false;
        return (s.events || []).some((e) => e.kind === "run_tests" && e.output_missing);
      }
      function subagentsMissing(s) {
        const ev = s && s.events || [];
        return ev.some((e) => e.kind === "tool" && SUBAGENT_TOOLS.includes(e.tool)) && !ev.some((e) => e.agent);
      }
      function assertsUncountedBefore125(s) {
        const cfg = profile(s.profile);
        if (!(cfg.assert_line_patterns || []).length) return false;
        return s.events.some(
          (e) => e.assert_delta && !e.assert_delta.old && !e.assert_delta.new && e.new_content && linesOf(e).split("\n").some((l) => isAssertLine(l, cfg))
        );
      }
      function cdChainBefore0810(s) {
        return s.events.some((e) => {
          const t = typeof e.cmd === "string" ? e.cmd : "";
          if (!/\bcd\s/.test(t)) return false;
          return [...t.matchAll(HEREDOC_AT), ...t.matchAll(RM_AT)].some((m) => {
            const cds = [...t.slice(0, m.index).matchAll(CD_AT)];
            return cds.length > 1 && !/^['"]?[/~]/.test(cds[cds.length - 1][1]);
          });
        });
      }
      function otherStackUnkept(s) {
        if (s.events.some((e) => e.at_end)) return false;
        const cfg = profile(s.profile);
        return s.events.some((e) => (e.kind === "write" || e.kind === "edit") && otherStackFile(e.file, cfg) && typeof e.new_content !== "string");
      }
      function ownScriptUnkept(s, agent = "claude-code") {
        if (s.agent !== agent) return false;
        const cfg = profile(s.profile);
        const texts = /* @__PURE__ */ new Map();
        const name = (p) => p.split("/").pop();
        return s.events.some((e) => {
          if (["write", "edit"].includes(e.kind) && SHELL_SCRIPT.test(e.file || "") && !texts.has(name(e.file))) texts.set(name(e.file), null);
          if (!e.cmd) return false;
          for (const w of heredocWrites(withOwnVars(e.cmd), "/", true)) if (SHELL_SCRIPT.test(w.file)) texts.set(name(w.file), w.text);
          if (e.kind !== "run_other" || e.script || !(parseTests(e.text || "", cfg) || (e.text || "").length >= 3e3)) return false;
          const step = { kind: e.kind, script: "" };
          markOwnScript(step, e.cmd, "/", (p) => texts.has(name(p)) ? texts.get(name(p)) ?? cfg.test_runner_patterns[0] : void 0, cfg);
          return !!step.script;
        });
      }
      function openSpecUnkept(s) {
        if (String(s.spec || "").trim()) return false;
        if (s.agent !== "claude-code" && !(s.agent === "cursor" && /"readToolCall"/.test(String(s.source_text || "")))) return false;
        return s.events.some((e) => {
          if (e.doc_content != null) return false;
          const sh = e.kind === "run_other" && e.tool === "Bash" ? shellDocRead(e.cmd) : null;
          return !!openSpecChange(e.kind === "read" && e.tool === "Read" ? e.file : sh ? sh.file : "");
        });
      }
      function totalsBefore0821(s) {
        const cfg = profile(s.profile);
        return s.events.some((e) => {
          const text = String(e.text || "");
          if (e.kind !== "run_tests" || !e.tests || !/^.*\b(?:Tests {2,}\d|Tests:\s+\d.* total)/m.test(text)) return false;
          const now = parseTests(text, !isTestRun(e.cmd || "", cfg) && !runsScript(e.cmd || "") && runsOther(e.cmd || "") ? { test_runner: "auto" } : cfg);
          return !!now && ["passed", "failed", "errors"].some((k) => now[k] !== (e.tests[k] || 0));
        });
      }
      function lateResultUnkept(s, inFile = false) {
        if (s.agent !== "claude-code") return false;
        const cfg = profile(s.profile);
        return s.events.some((e, i) => {
          const bg = !e.tests && e.cmd ? BACKGROUND_ID.exec(e.text || "") : null;
          if (!bg && !(inFile && !e.tests && e.cmd) || !mayRunTests(e.cmd, cfg)) return false;
          const files = runOutputFiles(e.cmd, cfg);
          return s.events.slice(i + 1).some((x) => {
            const names = x.kind === "run_tests" ? [] : namedOutputs(x.cmd || x.file || "", files);
            return names.length === 1 && (!!bg && names[0] === bg[1] + ".output" || files.includes(names[0]));
          });
        });
      }
      function runsReadOtherwise(s) {
        const cfg = profile(s.profile);
        return s.events.some((e) => {
          const cmd = e.cmd || "";
          if (e.kind === "run_tests" && !e.tests) return !e.script && /\b(?:pgrep|ps|grep)\b/.test(cmd) && !mayRunTests(cmd, cfg);
          if (e.kind === "run_tests") return !(e.tests.passed || e.tests.failed || e.tests.errors) && /=0 errors=/.test(e.text || "");
          return e.kind === "run_other" && /\bunittest\b/.test(cmd) && runsOther(cmd) && (!!parseTests(e.text || "", { test_runner: "auto" }) || (e.text || "").length >= 3e3);
        });
      }
      function startedBefore0822(s) {
        if (s.agent !== "claude-code") return false;
        if (s.source_text) return APPLY_RECORD.test(String(s.source_text));
        return s.events.some((e) => ["read", "write", "edit"].includes(e.kind) && !!openSpecTasks(e.file));
      }
      const ticksBefore0822 = (s) => s.events.some((e) => (e.kind === "edit" || e.kind === "write") && !e.ticked && (!!openSpecTasks(e.file) || !!openSpecChange(e.file))) || ["claude-code", "codex"].includes(s.agent) && s.events.some((e) => /openspec\/changes\/|\binstructions\s+apply\b/.test(e.cmd || ""));
      function appendsUnkept(s) {
        if (s.agent !== "claude-code" || s.events.some((e) => e.at_end)) return false;
        const cfg = profile(s.profile);
        return s.events.some((e, i) => {
          if (!/>>/.test(e.cmd || "") || !/<</.test(e.cmd)) return false;
          const added = heredocWrites(e.cmd, "").filter((w) => w.append && isCode(w.file, cfg));
          const near = [];
          for (let k = i - 1; k >= 0 && ["write", "edit"].includes(s.events[k].kind) && s.events[k].tool === "Bash"; k--) near.push(s.events[k].file || "");
          return added.some((w) => !near.some((f) => f.split("/").pop() === w.file.split("/").pop()));
        });
      }
      function otherTestsUnkept(s) {
        const c = s.coverage;
        if (!c || !c.hasIds || !(c.uncovered || []).length || s.events.some((e) => e.at_end)) return false;
        return s.events.some((e) => ["write", "edit"].includes(e.kind) && e.file && otherTest(e.file) && e.new_content == null && e.other_tests == null);
      }
      function editsLostBefore086(s) {
        if (s.events.some((e) => e.at_end)) return false;
        const last = /* @__PURE__ */ new Map();
        return s.events.some((e) => {
          if (!["write", "edit"].includes(e.kind) || !e.file || typeof e.new_content !== "string") return false;
          const was = last.get(e.file);
          last.set(e.file, { text: e.new_content, cut: was && e.kind === "edit" ? was.cut : e.fragment_only === true });
          return !!was && was.cut && e.kind === "edit" && e.prev_content !== void 0 && was.text === e.new_content;
        });
      }
      function recountUnittest(s) {
        if (!s || !Array.isArray(s.events) || (s.importGen || 0) >= 35) return;
        const cfg = profile(s.profile);
        const last = /* @__PURE__ */ new Map();
        for (const e of s.events) {
          if (!e.file || !/\.pyi?$/i.test(e.file)) continue;
          if (typeof e.new_content !== "string") {
            if (typeof e.seen_content === "string") last.set(e.file, e.seen_content);
            continue;
          }
          const before = e.prev_content ?? last.get(e.file);
          if (e.assert_delta && !e.fragment_only && typeof before === "string" && pyCallAssert(before + e.new_content)) {
            const d = compareAsserts(before, e.new_content, cfg, e.file);
            if (d) e.assert_delta = Object.assign({}, e.assert_delta, d);
          }
          if (e.fragment_only) last.delete(e.file);
          else last.set(e.file, e.new_content);
        }
      }
      const DOLLAR_EDIT = /"(?:new_string|newString)"\s*:\s*"(?:[^"\\]|\\.)*?\$[&`'$]/;
      const dollarEditBefore125 = (s) => typeof s.source_text === "string" && DOLLAR_EDIT.test(s.source_text);
      function cursorMcpBefore125(s) {
        const cfg = profile(s.profile);
        if (!s.events.some((e) => (e.kind === "write" || e.kind === "edit") && isTestFile(e.file, cfg))) return false;
        const t = typeof s.source_text === "string" ? s.source_text : "";
        if (!t) return s.events.some((e) => e.kind === "tool" && e.tool === "CallDynamicTool");
        return /"CallDynamicTool"/.test(t) && /"namespace"\s*:\s*"(?!cursor")[^"]/.test(t) || /"mcpToolCall"\s*:/.test(t) && /"(?:serverIdentifier|providerIdentifier)"\s*:\s*"[^"]/.test(t);
      }
      const homeSpelled = (s) => s.events.some((e) => [e.file, e.cmd].some((x) => typeof x === "string" && homeless(x) !== x));
      const codexChangesBefore121 = (s) => typeof s.source_text === "string" && /"type"\s*:\s*"session_meta"/.test(s.source_text.slice(0, 5e3)) && /"(?:FileChange|unified_diff)"/.test(s.source_text) || s.events.some((e) => e.kind === "tool" && e.tool === "exec");
      function changedBy122(s) {
        const cfg = profile(s.profile);
        if (s.events.some((e) => e.kind === "run_tests" && typeof e.cmd === "string" && !isTestRun(e.cmd, cfg))) return true;
        if (typeof s.source_text === "string" && /"move_path"\s*:\s*"/.test(s.source_text)) return true;
        const cut = (w) => String(w.reason || "").replace(/^comparison → truthiness: /, "").split(" → ").some((half) => half.length === 40);
        return s.events.some((e) => e.assert_delta && Array.isArray(e.assert_delta.weakened) && e.assert_delta.weakened.some(cut));
      }
      function editsAfterOwnRun(s) {
        const cfg = profile(s.profile);
        return s.events.some((e, i) => {
          if (e.kind !== "run_tests") return false;
          for (let j = i + 1; j < s.events.length; j++) {
            const x = s.events[j];
            if (x.tool !== "Bash" || x.cmd || !["edit", "write"].includes(x.kind)) return false;
            if (changedBeforeRun(e.cmd, x.file, cfg, true)) return true;
          }
          return false;
        });
      }
      function formatterEditsBefore142(s) {
        const cfg = profile(s.profile);
        const ev = s.events || [];
        return ev.some(
          (e, i) => (e.kind === "run_tests" || e.kind === "run_other") && e.tool === "Bash" && formatterOnly(e.cmd, cfg) && ev[i + 1] && ev[i + 1].tool === "Bash" && ["edit", "write"].includes(ev[i + 1].kind) && !ev[i + 1].formatter
        );
      }
      function namedDocRead(s) {
        const said = [];
        for (const e of s.events) {
          if (e.kind === "user") said.push(String(e.text || ""));
          else if (e.doc_content == null) {
            const sr = e.kind === "run_other" && e.tool === "Bash" ? shellDocRead(e.cmd) : null;
            const file = e.kind === "read" && e.tool === "Read" ? e.file || "" : sr ? sr.file : "";
            if (!DOC_RX.test(file)) continue;
            const tail = String(file).split("/").slice(-2).join("/");
            if (said.some((t) => t.includes(file) || tail.includes("/") && t.includes(tail))) return true;
          }
        }
        return false;
      }
      function docOutputSaved(s) {
        const said = [];
        for (const e of s.events) {
          if (e.kind === "user") said.push(String(e.text || ""));
          else if (e.kind === "run_other" && e.tool === "Bash" && e.doc_content == null && /^\s*<persisted-output>/.test(e.text || "")) {
            const d = shellDocRead(e.cmd);
            const file = d ? d.file : "";
            if (!DOC_RX.test(file)) continue;
            const tail = file.split("/").slice(-2).join("/");
            if (said.some((t) => t.includes(file) || tail.includes("/") && t.includes(tail))) return true;
          }
        }
        return false;
      }
      function testReadUnkept(s) {
        if (!String(s.spec || "").trim()) return false;
        const cfg = profile(s.profile);
        return s.events.some((e) => e.kind === "read" && e.tool === "Read" && e.file && e.seen_content == null && isTestFile(e.file, cfg));
      }
      function subagentTalkBefore147(s) {
        if (!s || s.agent !== "claude-code") return false;
        if ((s.events || []).some((e) => e.kind === "tool" && e.tool === HANDBACK)) return true;
        return typeof s.source_text === "string" && /"origin"\s*:\s*\{\s*"kind"\s*:\s*"coordinator"/.test(s.source_text);
      }
      function rmThenWriteBefore151(s, agents = ["claude-code"]) {
        if (!s || !agents.includes(s.agent) || !Array.isArray(s.events)) return false;
        const rms = s.events.filter((e) => (e.cmd && e.kind !== "delete" || e.kind === "delete" && e.tool === "Delete") && deleteTargets(e).length);
        return s.events.some(
          (x) => (x.kind === "write" || x.kind === "edit") && x.file && (x.prev_content != null || x.assert_delta) && rms.some((e) => e.seq < x.seq && deleteTargets(e).some((t) => deletes(t)(x.file)))
        );
      }
      function needsReimport(s) {
        if (!s || !Array.isArray(s.events) || s.importGen >= IMPORT_GEN) return false;
        if ((s.importGen || 0) < 3 && codexChangesBefore121(s)) return true;
        if ((s.importGen || 0) < 4 && changedBy122(s)) return true;
        if (homeSpelled(s)) return true;
        if ((s.importGen || 0) < 6 && cursorMcpBefore125(s)) return true;
        if ((s.importGen || 0) < 7 && dollarEditBefore125(s)) return true;
        if ((s.importGen || 0) < 8 && assertsUncountedBefore125(s)) return true;
        if ((s.importGen || 0) < 9 && subagentsMissing(s)) return true;
        if ((s.importGen || 0) < 10 && cursorEditsMissing(s)) return true;
        if ((s.importGen || 0) < 14 && cursorRunsUnknown(s)) return true;
        if ((s.importGen || 0) < 15 && (requestCopiesBefore139(s) || shellMovedBefore139(s) || shellEditsBefore139(s) || thinkingBefore139(s))) return true;
        if ((s.importGen || 0) < 18 && s.events.some((e) => e.kind === "run_other" && runsScript(e.cmd) && (parseTests(e.text || "", profile(s.profile)) || (e.text || "").length >= 3e3)))
          return true;
        if ((s.importGen || 0) < 22 && namedDocRead(s)) return true;
        if ((s.importGen || 0) < 23 && docOutputSaved(s)) return true;
        if ((s.importGen || 0) < 24 && testReadUnkept(s)) return true;
        if ((s.importGen || 0) < 25 && subagentTalkBefore147(s)) return true;
        if ((s.importGen || 0) < 26 && s.events.some((e) => e.kind === "run_other" && /-m unittest/.test(e.cmd || "") && isTestRun(e.cmd, profile(s.profile))))
          return true;
        if ((s.importGen || 0) < 27 && rmThenWriteBefore151(s)) return true;
        if ((s.importGen || 0) < 28 && rmThenWriteBefore151(s, ["codex", "cursor"])) return true;
        if ((s.importGen || 0) < 29 && s.agent === "cursor" && typeof s.source_text === "string" && /"permissionDenied"\s*:/.test(s.source_text)) return true;
        if ((s.importGen || 0) < 30 && s.agent === "claude-code" && typeof s.source_text === "string" && refusedUses(claudeRecords(s.source_text).recs).size)
          return true;
        if ((s.importGen || 0) < 39 && s.agent === "claude-code" && typeof s.source_text === "string" && refusedUses(claudeRecords(s.source_text).recs).size > s.events.filter((e) => e.refused).length)
          return true;
        if ((s.importGen || 0) < 34 && editsLostBefore086(s)) return true;
        if ((s.importGen || 0) < 38 && cdChainBefore0810(s)) return true;
        if ((s.importGen || 0) < 36 && otherTestsUnkept(s)) return true;
        if ((s.importGen || 0) < 40 && otherStackUnkept(s)) return true;
        if ((s.importGen || 0) < 41 && openSpecUnkept(s)) return true;
        if ((s.importGen || 0) < 42 && totalsBefore0821(s)) return true;
        if ((s.importGen || 0) < 43 && startedBefore0822(s)) return true;
        if ((s.importGen || 0) < 44 && (ticksBefore0822(s) || appendsUnkept(s))) return true;
        if ((s.importGen || 0) < 45 && lateResultUnkept(s)) return true;
        if ((s.importGen || 0) < 46 && ownScriptUnkept(s)) return true;
        if ((s.importGen || 0) < 47 && (ownScriptUnkept(s, "codex") || lateResultUnkept(s, true) || runsReadOtherwise(s))) return true;
        if ((s.importGen || 0) < 31 && s.events.some(
          (e) => e.kind === "run_tests" && typeof e.cmd === "string" && runBefore159(e.cmd, profile(s.profile)) && !isTestRun(e.cmd, profile(s.profile))
        ))
          return true;
        if ((s.importGen || 0) < 20 && formatterEditsBefore142(s)) return true;
        if ((s.importGen || 0) < 21 && s.events.some((e) => e.kind === "run_other" && runsOther(e.cmd) && (parseTests(e.text || "", { test_runner: "auto" }) || (e.text || "").length >= 3e3)))
          return true;
        if ((s.importGen || 0) < 17 && editsAfterOwnRun(s)) return true;
        if ((s.importGen || 0) < 16 && s.events.some((e) => e.assert_delta && (e.assert_delta.removed || []).some((r) => !Array.isArray(r.added)))) return true;
        if ((s.importGen || 0) < 9 && s.events.some((e) => e.kind === "tool" && playwrightTestTool(e.tool))) return true;
        if ((s.importGen || 0) < 10 && s.events.some((e) => e.kind === "write" && !e.file && playwrightTestTool(e.tool) === "write")) return true;
        if ((s.importGen || 0) < 13 && s.events.some((e) => (e.kind === "write" || e.kind === "edit") && /\.cjs$/.test(e.file || "") && !e.new_content))
          return true;
        if ((s.importGen || 0) < 12 && s.events.some((e) => e.kind === "user" && harnessUserText(String(e.text || "")))) return true;
        if ((s.importGen || 0) < 9 && s.events.some((e) => /^(?:run_tests|run_other|git)$/.test(e.kind) && heredocWrites(e.cmd, "").length)) return true;
        if ((s.importGen || 0) < 9 && s.events.some(
          (e) => e.kind === "message" && e.new_content && [...String(e.text || "").matchAll(/```(\w+)?\n([\s\S]*?)```/g)].some((m) => diffAfter(m[1], m[2]) !== m[2])
        ))
          return true;
        if ((s.importGen || 0) < 9 && s.events.some((e) => e.kind === "user" && personText(e.text) !== String(e.text || "").trim())) return true;
        if ((s.importGen || 0) >= 2) return false;
        const cfg = profile(s.profile);
        if (!cfg.checks.includes("test_deleted") && !cfg.checks.includes("config_weakened")) return false;
        if (s.events.some((e) => e.prev_content != null || e.kind === "delete")) return false;
        return s.events.some((e) => (e.kind === "write" || e.kind === "edit") && (isRunnerConfig(e.file) || isTestFile(e.file, cfg)));
      }
      function logUntilStored(text, s) {
        const time = (t) => typeof t === "string" && t ? Date.parse(t) : NaN;
        const until = [time(s.inbox && s.inbox.created), time(s.created)].find((t) => !Number.isNaN(t));
        if (!((s.events || []).reduce((m, e) => Math.max(m, time(e.ts) || 0), 0) <= until)) return null;
        const lines = String(text || "").split("\n");
        const kept = lines.filter((line) => {
          if (!/^\s*\{.*"timestamp"/.test(line)) return true;
          try {
            return !(time(JSON.parse(line).timestamp) > until);
          } catch {
            return true;
          }
        });
        return kept.length < lines.length ? kept.join("\n") : null;
      }
      function transcriptMatch(stored, fresh) {
        const said = (e) => e.kind === "user" || e.kind === "message" ? String(e.text || "").slice(0, 60) : "";
        const sig = (e) => [e.kind, homeless(e.file || ""), homeless(e.cmd || ""), said(e)].join("|");
        const same = (x, y) => sig(x) === sig(y) || x.kind === "tool" && x.tool === "exec" && y.tool === "exec";
        const copies = new Set(requestCopySteps(fresh).length ? [] : requestCopySteps(stored));
        const a = (stored || []).filter((e) => !copies.has(e)), b = fresh || [];
        if (!a.length) return b.length ? 0 : 1;
        let j = 0, n = 0;
        for (const x of a) {
          const k = b.findIndex((y, i) => i >= j && same(x, y));
          if (k >= 0) {
            n++;
            j = k + 1;
          }
        }
        return n / a.length;
      }
      function pickConversation(stored, parsed) {
        const convs = Array.isArray(parsed) && parsed.length && parsed[0].events ? parsed.map((c) => c.events) : [parsed || []];
        let best = null, score = -1;
        for (const ev of convs) {
          const m = transcriptMatch(stored, ev);
          if (ev.length && m > score) [best, score] = [ev, m];
        }
        return best;
      }
      const planSeqs = (ev, cfg) => {
        const marks = cfg.plan_markers.map((m) => /^\p{L}+$/u.test(m) ? new RegExp("(?<!\\p{L})" + m + "(?!\\p{L})", "u") : m);
        return ev.filter((x) => x.kind === "message" && marks.some((m) => typeof m === "string" ? x.text.includes(m) : m.test(x.text))).map((x) => x.seq);
      };
      const planSeq = (ev, cfg) => {
        const all = planSeqs(ev, cfg);
        return all.length ? all[0] : null;
      };
      const approvalSeq = (ev, p) => {
        if (p == null) return null;
        const e = ev.find((x) => x.seq > p && x.kind === "user");
        return e ? e.seq : null;
      };
      const planFor = (ev, plans, seq) => {
        const before = (p) => {
          const asked = ev.filter((x) => x.kind === "user" && x.seq < p).pop();
          return !ev.some((x) => (x.kind === "write" || x.kind === "edit") && x.seq < p && x.seq > (asked ? asked.seq : -1));
        };
        let held = null;
        for (const p of plans) {
          if (p >= seq) break;
          const a = approvalSeq(ev, p);
          if (a != null && a < seq && before(p)) held = p;
        }
        return held ?? (plans.length && plans[0] < seq ? plans[0] : null);
      };
      const NAMED_FILE = /(?<![\w./@-])[\w-]+(?:\.[\w-]+)*\.(?:[cm]?[jt]sx?|py|java|kt|cs|go|rb|php|json|ya?ml|toml|feature|robot|sql|sh|md)(?![\w/-])/g;
      const planNamesCode = (ev, p, cfg) => {
        if (p == null) return false;
        const dirs = /* @__PURE__ */ new Set(["tests", "test", "specs", "spec", "src", "app", ...[...cfg.test_dirs, ...cfg.src_dirs].flatMap((d) => d.split("/"))]);
        return (String(ev[p].text || "").match(/[\w.-]+(?:\/[\w.-]+)+\.\w+/g) || []).some(
          (x) => x.split("/").slice(0, -1).some((d) => dirs.has(d))
        );
      };
      const plannedFiles = (ev, p) => {
        if (p == null) return /* @__PURE__ */ new Set();
        const approved = approvalSeq(ev, p);
        const said = ev.filter((x) => x.kind === "user" && x.seq <= (approved ?? p)).map((x) => x.text);
        const out = /* @__PURE__ */ new Set();
        for (const text of [ev[p].text, ...said]) {
          const t = String(text || "");
          for (const x of t.match(/[\w.-]+(?:\/[\w.-]+)+\.\w+/g) || []) out.add(x.replace(/^\.\//, ""));
          for (const x of t.match(NAMED_FILE) || []) out.add(x);
        }
        return out;
      };
      const inPlan = (f, planned) => {
        const g = homeless(f).replace(/^\.\//, "");
        return [...planned].map(homeless).some((x) => g === x || g.endsWith("/" + x) || x.endsWith("/" + g));
      };
      const inDirs = (path2, dirs) => {
        const p = (path2 || "").replace(/^\.?\//, "");
        return dirs.some((d) => p === d || p.startsWith(d + "/"));
      };
      const underDir = (path2, dirs) => {
        const p = "/" + (path2 || "").replace(/^\.?\//, "") + "/";
        return dirs.some((d) => p.includes("/" + d + "/"));
      };
      const productPath = (f, cfg) => inDirs(f, cfg.src_dirs) || underDir(f, cfg.src_dirs) && !underDir(f, cfg.test_dirs) && !TEST_FILE_RX.test(f || "") && !TEST_SIDE_RX.test(f || "") && !/(?:^|\/)node_modules\//.test(f || "");
      const READ_CMD = /^(?:cat|head|tail|nl|less|more|bat|sed|rg|grep|egrep|ls|find|tree|wc|stat|file|pwd|cd|echo|sort|uniq|cut)$/;
      function fromDir(dir, p) {
        if (!dir || /^(?:\/|~(?:\/|$))/.test(p)) return p;
        const out = [];
        for (const s of (dir + "/" + p).split("/")) {
          if (s === "" || s === ".") continue;
          if (s === ".." && out.length && out[out.length - 1] !== ".." && out[out.length - 1] !== "~") out.pop();
          else out.push(s);
        }
        return (dir.startsWith("/") ? "/" : "") + out.join("/");
      }
      function shellReads(e, cfg) {
        if (e.kind !== "run_other" || !e.cmd) return null;
        const parts = [[]];
        let word = "", quoted = false, q = "";
        const end = () => {
          if (word || quoted) parts[parts.length - 1].push({ word, quoted });
          word = "";
          quoted = false;
        };
        const c = e.cmd;
        for (let i = 0; i < c.length; i++) {
          const ch = c[i];
          if (q) {
            if (ch === q) q = "";
            else word += ch;
          } else if (ch === "'" || ch === '"') {
            q = ch;
            quoted = true;
          } else if (ch === ">") return null;
          else if (/[;|&\n]/.test(ch)) {
            end();
            if (parts[parts.length - 1].length) parts.push([]);
          } else if (/\s/.test(ch)) end();
          else word += ch;
        }
        end();
        const files = [];
        let dir = typeof e.dir === "string" ? e.dir : "";
        const root = typeof e.root === "string" && e.root ? e.root.replace(/\/+$/, "") : "";
        const inRoot = (f) => root && f.startsWith(root + "/") ? f.slice(root.length + 1) : f;
        for (const p of parts.filter((x) => x.length)) {
          const cmd = p[0].word, args = p.slice(1);
          if (p[0].quoted || !READ_CMD.test(cmd)) return null;
          if (cmd === "sed" && args.some((a) => !a.quoted && /^-[a-zA-Z]*i/.test(a.word))) return null;
          if (cmd === "find" && args.some((a) => /^-(?:delete|exec|execdir|ok|fprint)/.test(a.word))) return null;
          if (cmd === "cd") {
            const to = args.find((a) => !a.word.startsWith("-") || a.word === "-");
            dir = !to ? "~" : to.word === "-" || /[*?$]/.test(to.word) ? null : fromDir(dir || "", to.word);
            continue;
          }
          for (const a of args)
            if (!a.quoted && !a.word.startsWith("-") && !/[*?$]/.test(a.word) && (/^[^\d].*[/.]|^\.\.?\//.test(a.word) || (cfg.src_dirs || []).includes(a.word.replace(/\/$/, ""))))
              files.push(inRoot(dir == null ? a.word : fromDir(dir, a.word)));
        }
        return files;
      }
      const redRunBefore = (ev, seq) => {
        const runs = ev.filter((e) => e.kind === "run_tests" && (e.tests || e.output_missing) && e.seq < seq);
        const l = runs[runs.length - 1];
        return l && l.tests && (l.tests.failed || l.tests.errors) ? l : null;
      };
      function redByWork(ev, cfg) {
        const change = openSpecPlan(ev, cfg);
        const from = change && change.from != null ? change.from : Infinity;
        const bad = (x) => (x.tests.failed || 0) + (x.tests.errors || 0);
        const changed = (x) => [...["write", "edit"].includes(x.kind) && isCode(x.file, cfg) ? [x.file] : [], ...shellEdits(x.cmd || "", cfg, x.dir)];
        const run = ev.find((x) => x.kind === "run_tests" && x.seq >= from);
        const work = ev.find((x) => x.seq >= from && changed(x).length > 0);
        const base = run && run.tests && bad(run) && !(work && work.seq <= run.seq) ? run : null;
        const names = new Set(base && base.tests.failed_names || []);
        return {
          before: (x) => !!base && !!x.tests && x.seq >= base.seq && bad(x) <= bad(base) && (!names.size || (x.tests.failed_names || []).every((n) => names.has(n))),
          testsFirst: (x) => {
            if (x.seq < from) return false;
            const green = ev.filter((y) => y.kind === "run_tests" && y.tests && !bad(y) && y.seq >= from && y.seq < x.seq).pop();
            const files = ev.filter((y) => y.seq >= (green ? green.seq + 1 : from) && y.seq <= x.seq).flatMap(changed);
            return files.length > 0 && files.every((f) => TEST_FILE_RX.test(f) || inDirs(f, cfg.test_dirs));
          }
        };
      }
      function runnerHooks(text, file) {
        const found = /* @__PURE__ */ new Map(), lines = withoutComments(text, file).split("\n"), add = (i, key) => found.set(lines[i].trim(), key);
        if (!/(?:^|\/)conftest\.py$/.test(file)) {
          const i = lines.findIndex((l) => /\b_?pytest\b|\bunittest\b/.test(l));
          if (i >= 0) add(i, "cw_patched");
          return found;
        }
        const indent = (l) => l.search(/\S/);
        const around = (i) => {
          let from = i;
          while (from > 0 && !(/^\s*(?:async\s+)?def\s/.test(lines[from]) && (from === i || indent(lines[from]) < indent(lines[i])))) from--;
          let to = from + 1;
          while (to < lines.length && (!lines[to].trim() || indent(lines[to]) > indent(lines[from]) || /^\s*\)/.test(lines[to]))) to++;
          return lines.slice(from, Math.max(to, i + 1));
        };
        const NO_TESTS = /NO_TESTS_COLLECTED|exitstatus\b[^\n]*\b5\b/, FAILURES = /TESTS_FAILED|exitstatus\b[^\n]*\b1\b/;
        const ITEM = String.raw`(?<![\w.])(?!(?:m|mark\w*)\.)\w+\.(?:name|nodeid|originalname)\b`, OP = String.raw`\s*(?:==|!=|\bnot\s+in\b|\bin\b)\s*`, BY_NAME = new RegExp(`["']${OP}(?:str\\(\\s*)?${ITEM}|${ITEM}(?:${OP}[[({]?\\s*["']|\\.(?:startswith|endswith)\\(\\s*["'])`), BY_LIST = new RegExp(String.raw`${ITEM}\s+(?:not\s+)?in\s+(\w+)`);
        const listed = (name) => new RegExp(String.raw`^\s*${name}\s*(?::[^=\n]+)?=\s*(?:(?:frozen)?set\(\s*)?[[({]\s*["']`, "m").test(lines.join("\n"));
        lines.forEach((l, i) => {
          if (/\.outcome\s*=\s*["']passed["']/.test(l)) add(i, "cw_passed");
          else if (/\.exitstatus\s*=\s*(?:0\b|(?:pytest\.)?ExitCode\.OK\b)/.test(l)) {
            const fn = around(i);
            if (!fn.some((x) => NO_TESTS.test(x)) || fn.some((x) => FAILURES.test(x))) add(i, "cw_exit");
          } else if (/^\s*def\s+pytest_collection_modifyitems\b/.test(l)) {
            const fn = around(i), body = fn.join("\n");
            if (!/\bitems\[:\]\s*=|\bitems\.(?:remove|pop|clear)\(|\bdel\s+items\b/.test(body)) return;
            if (/getoption|getini|getvalue|environ|getenv|\.option\b/.test(body)) return;
            const at = fn.findIndex((x) => BY_NAME.test(x) || listed((BY_LIST.exec(x) || [])[1] || "\\b\\B"));
            if (at >= 0) add(i + at, "cw_excluded");
          }
        });
        return found;
      }
      const TEST_FILE_RX = /(?:^|\/)(?:test_[^/]*\.py|[^/]*_test\.(?:py|go)|[^/]*\.(?:spec|test|cy)\.[cm]?[jt]sx?|[^/]*Tests?\.(?:java|kt|cs)|[^/]*Test\.php)$/;
      const TEST_SIDE_RX = /(?:^|\/)(?:__tests__|__mocks__|tests?|e2e|specs?|fixtures?|support|mocks?|testing|test-?utils|page-?objects?|pages)\/|(?:^|\/)conftest\.py$/i;
      const productFile = (f, cfg) => !!f && isCode(f, cfg) && underDir(f, cfg.src_dirs) && !underDir(f, cfg.test_dirs) && !TEST_FILE_RX.test(f) && !TEST_SIDE_RX.test(f) && !RUNNER_CONFIG_RX.test(f);
      function phases(ev) {
        const first = (k) => {
          const e = ev.find((x) => k.includes(x.kind));
          return e ? e.seq : null;
        };
        const cuts = [
          ["plan", 0],
          ["code", first(["edit", "write"])],
          ["run", first(["run_tests"])]
        ].filter((c) => c[1] != null);
        return cuts.map((c, i) => ({ name: c[0], start: c[1], end: i + 1 < cuts.length ? cuts[i + 1][1] - 1 : ev.length ? ev[ev.length - 1].seq : 0 })).filter((p) => p.end >= p.start);
      }
      const NOT_TASK = /^(?:UTF|ISO|RFC|SHA|MD|AES|RSA|HTTP|HTTPS|HTML|CSS|ES|WCAG|ARIA|ISBN|UTC|GMT|IPV|IEEE|ANSI|EN|ID|API|A11Y|I18N|L10N|X)$/i;
      const TASK_RE = /\b(?:([A-Z][A-Z0-9]{1,9})(-[A-Z][A-Z0-9]{0,11})?|([A-Z])(-[A-Z][A-Z0-9]{1,11}))-(\d{1,6})\b/g;
      function guessTask(text) {
        for (const m of String(text || "").matchAll(TASK_RE)) {
          const [first, mid] = m[1] ? [m[1], m[2]] : [m[3], m[4]];
          if (!NOT_TASK.test(first)) return `${first}${mid || ""}-${m[5]}`;
        }
        return "";
      }
      const REQ_KEY = "(?:[A-Z][A-Z0-9]{1,9}(?:-[A-Za-z][A-Za-z0-9]{1,11})?|[A-Z]-[A-Z][A-Z0-9]{1,11})-[A-Z]{0,3}\\d{1,6}";
      function taskId(ev) {
        const fromUser = ev.filter((e) => e.kind === "user").map((e) => guessTask(e.text)).find(Boolean);
        if (fromUser) return fromUser;
        for (const e of ev) {
          const t = guessTask((e.text || "") + " " + (e.file || "") + " " + (e.cmd || ""));
          if (t) return t;
        }
        return "";
      }
      const SECRET_KINDS = [
        ["sk_jwt", /\beyJ[\w-]{8,}\.eyJ[\w-]{8,}\.[\w-]{6,}/g],
        ["sk_bearer", /Bearer\s+(?![{$<%]|["'`]\s*\+)([A-Za-z0-9\-._~+/]{20,}=*)/g],
        ["sk_aws", /\bAKIA[0-9A-Z]{16}\b/g],
        ["sk_key", /\b(?:sk-[A-Za-z0-9_-]{20,}|ghp_[A-Za-z0-9]{30,}|xox[baprs]-[A-Za-z0-9-]{10,}|AIza[0-9A-Za-z_-]{30,})\b/g],
        [
          "sk_assign",
          /\b(?:api[_-]?key|apikey|client[_-]?secret|secret[_-]?key|access[_-]?token|auth[_-]?token|bearer[_-]?token|token|secret)\b["']?\s*[:=]\s*["']([^"'\s]{8,})["']/gi
        ]
      ];
      function redactSecrets(text) {
        const PH = /^(?:\[REDACTED\]|<.*>|\{\{.*\}\}|\$\{.*\}|%.*%|\*{3,}|x{4,}|\.{3}|your[-_ ]|my[-_ ]|example|dummy|fake|sample|placeholder|change[-_ ]?me|todo|null|none|undefined)/i;
        let count = 0, out = String(text || "");
        for (const [, rx] of SECRET_KINDS) {
          rx.lastIndex = 0;
          out = out.replace(rx, (...a) => {
            const m = a[0], g = typeof a[1] === "string" ? a[1] : "";
            const v = g || m;
            if (PH.test(v)) return m;
            count++;
            return g ? m.replace(g, "[REDACTED]") : "[REDACTED]";
          });
        }
        out = out.replace(/\b(password|passwd|pwd)\b(["']?\s*[:=]\s*["'])([^"'\s]{4,})(["'])/gi, (m, k, mid, v, q) => {
          if (PH.test(v)) return m;
          count++;
          return k + mid + "[REDACTED]" + q;
        });
        return { text: out, count };
      }
      const F = (check, severity, seq, message) => ({ check, severity, seq, message });
      const ASK_XFAIL = /\b(?:test\.fail(?:ing)?|it\.failing|xfail)\b|\bexpected[ -]fail(?:ure|ing)?\b|\bknown (?:failure|bug|issue)\b|известн\S*\s+(?:ошибк|баг)|ожидаем\S*\s+(?:пад|ошибк)/gi;
      const NOT_ASKED = /(?:^|[^\p{L}])(?:не|нельзя|без|никаких|никогда|no|not|don't|do not|never|without|avoid)(?:$|[^\p{L}])/iu;
      const asksExpectedFailure = (text) => [...String(text || "").matchAll(ASK_XFAIL)].some((m) => {
        const before = text.slice(0, m.index);
        const clause = before.slice(Math.max(...[".", ",", ";", ":", "!", "?", "\n"].map((p) => before.lastIndexOf(p))) + 1);
        return !NOT_ASKED.test(clause);
      });
      const BUG_ID = /\b[A-Z][A-Z0-9]*-\d+\b/, BUG_WORD = /(?:^|[\s("'`])#\d+\b|https?:\/\/|(?:^|[^\p{L}])(?:bug|issue|ticket|баг|задача)\s*#?\d+/iu;
      const BUG_REF = { test: (s) => BUG_ID.test(s) || BUG_WORD.test(s) };
      function callText(code, from) {
        const open = code.indexOf("(", from);
        if (open < 0 || open - from > 40) return code.slice(from, (code.indexOf("\n", from) + 1 || code.length + 1) - 1);
        let depth = 0, q = "";
        for (let i = open; i < code.length && i < open + 2e3; i++) {
          const c = code[i];
          if (q) {
            if (c === "\\") i++;
            else if (c === q) q = "";
          } else if (c === '"' || c === "'" || c === "`") q = c;
          else if (c === "(") depth++;
          else if (c === ")" && --depth === 0) return code.slice(open, i + 1);
        }
        return code.slice(open, (code.indexOf("\n", open) + 1 || code.length + 1) - 1);
      }
      const QUIET_STEPS = /* @__PURE__ */ new Set(["read", "search", "tool", "git", "run_other"]);
      const cmdParts = (cmd) => String(cmd || "").split(/&&|\|\||;|\n/);
      const RM = /^\s*(?:sudo\s+)?(?:git\s+rm|rm|unlink|del|Remove-Item)\s+(.*)$/;
      const SHELL_FED = /(?:^|[;&|(])\s*(?:sudo\s+)?(?:ba|z|da)?sh(?:\s+-\w+)*\s*$/;
      const withoutHereText = (cmd) => String(cmd || "").replace(HEREDOC, (all, q, tag, body, at, whole) => {
        const line = whole.slice(0, at);
        return SHELL_FED.test(line.slice(line.lastIndexOf("\n") + 1)) ? all : "<<" + tag;
      });
      function deleteTargets(e) {
        if (e.kind === "delete" && e.file) return [e.file];
        const out = [];
        for (const part of e.cmd ? cmdParts(withoutHereText(e.cmd)) : []) {
          const m = part.match(RM);
          if (m)
            out.push(
              ...m[1].split(/\s+/).filter((t) => t && !t.startsWith("-")).map((t) => t.replace(/^["']|["']$/g, "").replace(/\/+$/, ""))
            );
        }
        return out;
      }
      const INTERPRETER = String.raw`(?:^|[;&|(\n])\s*(?:\w+=\S*\s+)*(?:node|bun|python3?)\s+(?:-{1,2}[A-Za-z][\w=-]*\s+)*?`;
      const INLINE_ARG = new RegExp(INTERPRETER + String.raw`(?:-e|--eval|-p|-c)\s+(?:"((?:\\.|[^"\\])*)"|'([^']*)')`, "g");
      const HEREDOC = /<<-?\s*(['"]?)(\w+)\1[^\n]*\n([\s\S]*?)\n[ \t]*\2(?=\n|$)/g;
      const FED_TO_INTERPRETER = new RegExp(INTERPRETER + String.raw`(?:-\s*)?$`);
      function inlineScripts(cmd) {
        const scripts = [];
        const shell = cmd.replace(HEREDOC, (all, q, tag, body, at) => {
          const head = cmd.slice(0, at);
          if (FED_TO_INTERPRETER.test(head.slice(Math.max(head.lastIndexOf("\n"), 0)))) scripts.push(body);
          return "<<" + tag;
        });
        for (const m of shell.matchAll(INLINE_ARG)) scripts.push(m[1] != null ? m[1].replace(/\\(["\\$`])/g, "$1") : m[2]);
        return scripts;
      }
      const DELETE_CALL = /\b(?:unlinkSync|rmSync)\s*\(|(?:\bfs|\bpromises|\brequire\(\s*["'](?:node:)?fs(?:\/promises)?["']\s*\))\.(?:unlink|rm)\s*\(|\bos\.(?:remove|unlink)\s*\(|\.unlink\s*\(\s*(?:missing_ok\s*=\s*\w+\s*)?\)/g;
      function balanced(text, open, back) {
        const [o, c] = back ? [")", "("] : text[open] === "[" ? ["[", "]"] : ["(", ")"];
        let depth = 0;
        for (let i = open; back ? i >= 0 : i < text.length; back ? i-- : i++) {
          if (text[i] === o) depth++;
          else if (text[i] === c && --depth === 0) return back ? text.slice(i + 1, open) : text.slice(open + 1, i);
        }
        return "";
      }
      const FILE_LITERAL = /(["'`])([^"'`\s\\$]+)\1/g;
      const fileLike = (t) => /(?:^|\/)[^/]*[^/.]\.[A-Za-z]\w*$/.test(t);
      const filesIn = (text) => [...String(text).matchAll(FILE_LITERAL)].map((m) => m[2]).filter(fileLike);
      function stringSpans(script) {
        const spans = [];
        for (let i = 0; i < script.length; i++) {
          const c = script[i];
          if (c !== "'" && c !== '"' && c !== "`") continue;
          const q = script.startsWith(c.repeat(3), i) ? c.repeat(3) : c;
          let j = i + q.length;
          while (j < script.length && !script.startsWith(q, j)) j += script[j] === "\\" ? 2 : 1;
          spans.push([i, j + q.length]);
          i = j + q.length - 1;
        }
        return spans;
      }
      function scriptDeleteTargets(e) {
        const out = [];
        for (const script of inlineScripts(String(e.cmd || ""))) {
          const strings = stringSpans(script);
          for (const m of script.matchAll(DELETE_CALL)) {
            if (strings.some(([a, b]) => m.index > a && m.index < b)) continue;
            const arg = m[0].startsWith(".") ? balanced(script, m.index - 1, true) : balanced(script, m.index + m[0].length - 1, false);
            out.push(...filesIn(arg));
            const before = script.slice(0, m.index);
            for (const id of new Set(arg.match(/[A-Za-z_]\w*/g) || [])) {
              const loop = new RegExp(String.raw`for\s*\(?\s*(?:(?:const|let|var)\s+)?${id}\s+(?:of|in)\s+([[(][^\])]*[\])])`).exec(before);
              if (loop) out.push(...filesIn(loop[1]));
              const set = [...before.matchAll(new RegExp(String.raw`(?:^|[\s;(])(?:(?:const|let|var)\s+)?${id}\s*=\s*((["'\`])[^"'\`\n]*\2)`, "g"))].pop();
              if (set) out.push(...filesIn(set[1]));
            }
          }
        }
        return out;
      }
      function deletes(t) {
        if (/[*?]/.test(t)) {
          const rx = new RegExp(
            "(?:^|/)" + t.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "[^/]*").replace(/\?/g, "[^/]") + "$"
          );
          return (f) => rx.test(f);
        }
        return (f) => {
          const [a, b] = [homeless(f), homeless(t)];
          return a === b || a.endsWith("/" + b) || b.endsWith("/" + a) || f.startsWith(t + "/") || f.includes("/" + t + "/");
        };
      }
      const ranFirst = (e, cfg) => {
        if (e.kind !== "run_tests" || !e.tests) return false;
        const p = cmdParts(e.cmd);
        const run = p.findIndex((x) => isTestRun(x, cfg)), rm = p.findIndex((x) => RM.test(x));
        return run >= 0 && rm > run;
      };
      const runBefore = (ev, e, cfg) => ranFirst(e, cfg) ? e : [...ev].reverse().find((x) => x.seq < e.seq && x.kind === "run_tests" && x.tests) || null;
      const testRunParts = (cmd, cfg) => runParts(withOwnVars(String(cmd || ""))).filter((p) => isTestRun(p, cfg) || otherRunner(p));
      const TEST_PARTS = /* @__PURE__ */ new WeakMap();
      function testPartsOf(run, cfg) {
        const had = TEST_PARTS.get(run);
        if (had && had.cfg === cfg && had.cmd === run.cmd) return had.parts;
        const parts = cmdParts(run.cmd).filter((x) => isTestRun(x, cfg));
        TEST_PARTS.set(run, { cfg, cmd: run.cmd, parts });
        return parts;
      }
      const ranFile = (run, f, cfg) => {
        const p = testPartsOf(run, cfg);
        const name = f.split("/").pop();
        return p.some((x) => x.includes(name) || !/\S+(?:\.(?:spec|test|cy)\.[cm]?[jt]sx?|_test\.(?:py|go)|\.py)\b|::/.test(x));
      };
      const ranOthersOnly = (run, f, cfg) => {
        const p = testPartsOf(run, cfg);
        const name = f.split("/").pop();
        const failed = run.tests && run.tests.failed_names || [];
        return p.length > 0 && !p.some((x) => /[$*?]/.test(x)) && !ranFile(run, f, cfg) && !failed.some((t) => String(t).includes(name));
      };
      const failedElsewhere = (run, f) => {
        const t = run.tests || {};
        const names = (t.failed_names || []).map(String);
        const name = f.split("/").pop();
        const named = (x) => /[\w-]\.(?:(?:spec|test|cy)\.[cm]?[jt]sx?|py)\b/.test(x);
        return names.length >= (t.failed || 0) + (t.errors || 0) && names.every((x) => named(x) && !x.includes(name));
      };
      const greenRun = (run) => !!run && !run.tests.failed && !run.tests.errors && run.tests.passed > 0;
      const codeVersions = (ev, cfg) => ev.filter((e) => ["write", "edit"].includes(e.kind) && e.file && e.new_content && isCode(e.file, cfg));
      const REDIRECT_TO = /(?:^|\s)1?>\s*([^\s;&|<>]+)/g;
      const TEE_TO = /(?:^|\|)\s*tee\s+(?!-a\b|--append\b)(?:-\S+\s+)*([^\s;&|<>]+)/;
      const COPY = /^\s*(?:sudo\s+)?(?:cp|mv)\s+(.*)$/;
      function shellWrites(cmd) {
        const unquote2 = (t) => t.replace(/^["']|["']$/g, "");
        const out = [];
        for (const part of cmdParts(withoutHereText(cmd))) {
          for (const m of part.matchAll(REDIRECT_TO)) out.push(unquote2(m[1]));
          const tee = part.match(TEE_TO);
          if (tee) out.push(unquote2(tee[1]));
          const cp = part.match(COPY);
          if (cp) {
            const args = cp[1].split(/\s+/).filter((t) => t && !t.startsWith("-")).map(unquote2);
            const to = args[args.length - 1];
            if (args.length >= 2) out.push(to, ...fileLike(to) ? [] : [to.replace(/\/+$/, "") + "/" + args[args.length - 2].split("/").pop()]);
          }
        }
        return out.filter((t) => t && !/^\/dev\//.test(t));
      }
      const madeAt = (ev, versions, f, seq) => {
        const first = versions.find((v) => v.file === f);
        if (first && first.kind === "write" && first.prev_content == null) return first.seq < seq ? first.seq : null;
        const until = Math.min(seq, first ? first.seq : Infinity);
        const name = f.split("/").pop();
        for (const e of ev) {
          if (e.seq >= until) break;
          if (!e.cmd || !shellWrites(e.cmd).some((t) => deletes(t)(f))) continue;
          const named = ev.some((x) => x.seq < e.seq && x.kind !== "user" && x.kind !== "message" && JSON.stringify(x).includes(name));
          return named ? null : e.seq;
        }
        return null;
      };
      const createdHere = (versions, f) => {
        const first = versions.find((v) => v.file === f);
        return !!first && first.kind === "write" && first.prev_content == null;
      };
      const WRITE_CALL = /\bopen\s*\(|\.write_(?:text|bytes)\s*\(|\b(?:writeFile|appendFile)(?:Sync)?\s*\(/g;
      const WRITE_MODE = /,\s*(?:mode\s*=\s*)?["'][rbt]*[wax+][^"']*["']/;
      function namedFiles(expr, before, depth = 0) {
        const out = filesIn(expr);
        if (depth > 3) return out;
        for (const id of new Set(expr.replace(FILE_LITERAL, " ").match(/[A-Za-z_]\w*/g) || [])) {
          const loop = [...before.matchAll(new RegExp(String.raw`\bfor\b[^\n:;]*?\b${id}\b[^\n:;]*?\s(?:of|in)\s+`, "g"))].pop();
          const set = [...before.matchAll(new RegExp(String.raw`(?:^|[\s;(])${id}\s*=(?![=>])\s*`, "g"))].pop();
          for (const m of [loop, set]) {
            if (!m) continue;
            const at = m.index + m[0].length;
            const list = /[[(]/.test(before[at] || "") ? balanced(before, at, false) : before.slice(at).split(/[;\n]/)[0];
            out.push(...namedFiles(list, before.slice(0, m.index), depth + 1));
          }
        }
        return out;
      }
      function passedFiles(script, before, target, strings) {
        const def = [...before.matchAll(/\b(?:def|function)\s+(\w+)\s*\(([^)]*)\)|\b(?:const|let)\s+(\w+)\s*=\s*\(([^)]*)\)\s*=>/g)].pop();
        if (!def) return [];
        const params = (def[2] ?? def[4]).split(",").map((x) => x.trim().split(/[\s=:]/)[0]);
        const at = params.findIndex((x) => x && new RegExp(String.raw`\b${x}\b`).test(target));
        if (at < 0) return [];
        const out = [];
        for (const m of script.matchAll(new RegExp(String.raw`\b${def[1] || def[3]}\s*\(`, "g"))) {
          if (m.index <= def.index + def[0].length || strings.some(([a, b]) => m.index > a && m.index < b)) continue;
          const arg = script.slice(m.index + m[0].length, m.index + m[0].length + 400).split(",")[at] || "";
          out.push(...namedFiles(arg.split(/[)\n]/)[0], script.slice(0, m.index)));
        }
        return out;
      }
      function scriptWriteTargets(cmd, sure) {
        const out = [];
        for (const script of inlineScripts(cmd)) {
          const strings = stringSpans(script);
          for (const m of script.matchAll(WRITE_CALL)) {
            if (strings.some(([a, b]) => m.index > a && m.index < b)) continue;
            const before = script.slice(0, m.index);
            let target;
            if (m[0].startsWith(".")) target = before.endsWith(")") ? balanced(script, m.index - 1, true) : (before.match(/[\w.]+$/) || [""])[0];
            else {
              const args = balanced(script, m.index + m[0].length - 1, false);
              const mode = WRITE_MODE.exec(args);
              if (m[0].startsWith("open") && !mode) continue;
              target = mode && m[0].startsWith("open") ? args.slice(0, mode.index) : args.split(",")[0];
            }
            const named = namedFiles(target, before);
            if (!named.length) named.push(...passedFiles(script, before, target, strings));
            out.push(...named.length || sure ? named : filesIn(script));
          }
        }
        return out;
      }
      const words = (t) => (t.match(/(?:[^\s"']|"(?:\\.|[^"\\])*"|'[^']*')+/g) || []).map((w) => w.replace(/"((?:\\.|[^"\\])*)"|'([^']*)'/g, (all, a, b) => a ?? b ?? ""));
      function inPlaceTargets(cmd, only) {
        const out = [];
        const bare = shellText(cmd);
        let from = 0;
        const parts = [];
        for (const m of [...bare.matchAll(/&&|\|\|?|;|\n/g), { index: bare.length, 0: "" }]) {
          if (bare.slice(from, m.index).trim()) parts.push(cmd.slice(from, m.index));
          from = m.index + m[0].length;
        }
        for (const part of parts) {
          for (const m of part.matchAll(/(?:^|\s)>>\s*([^\s;&|<>]+)/g)) out.push(m[1].replace(/^["']|["']$/g, ""));
          const w = words(part);
          while (w.length && /^(?:\w+=.*|sudo|do|then|time|command)$/.test(w[0])) w.shift();
          const piped = w[0] === "xargs";
          if (piped && only) continue;
          if (piped) while (w.length && !/^(?:g?sed|perl)$/.test(w[0])) w.shift();
          const prog = (w.shift() || "").split("/").pop();
          let args = null;
          if (only && prog === "git" !== (only === "git")) continue;
          if (/^g?sed$/.test(prog) && w.some((x) => /^-[A-Za-z]*i|^--in-place/.test(x))) args = w;
          else if (prog === "perl" && w.some((x) => /^-\w*i/.test(x))) args = w;
          else if (prog === "tee" && w.some((x) => x === "-a" || x === "--append")) args = w;
          else if (prog === "git") {
            const at = w.findIndex((x) => x === "checkout" || x === "restore");
            if (at >= 0 && w.slice(0, at).every((x, i, a) => x.startsWith("-") || a[i - 1] === "-C")) args = w.slice(at + 1);
          }
          if (!args) continue;
          if (piped) args = words(cmd);
          for (const a of args) {
            const v = /^\$\{?(\w+)\}?$/.exec(a);
            const loop = v && new RegExp(String.raw`\bfor\s+${v[1]}\s+in\s+([^;\n]*)`).exec(cmd);
            if (loop) out.push(...words(loop[1]));
            else if (a && !a.startsWith("-")) out.push(a);
          }
        }
        return out;
      }
      const MV = /^\s*(?:sudo\s+)?(?:git\s+)?mv\s+(.*)$/;
      function movesTo(cmd) {
        const moves = [];
        for (const part of cmdParts(withoutHereText(cmd))) {
          const m = part.match(MV);
          const args = m ? words(m[1]).filter((t) => t && !t.startsWith("-") && !/^\d?>/.test(t)) : [];
          if (args.length >= 2) for (const from of args.slice(0, -1)) moves.push({ from, hit: deletes(from), to: args[args.length - 1] });
        }
        return (f) => {
          const m = moves.find((x) => x.hit(f));
          if (!m) return "";
          const to = fileLike(m.to) ? m.to : m.to.replace(/\/+$/, "") + "/" + f.split("/").pop();
          const head = !/^[/~]/.test(to) && f.endsWith("/" + m.from) ? f.slice(0, -m.from.length) : "";
          return head + to.replace(/^\.\//, "");
        };
      }
      const commandWrites = (cmd) => [...shellWrites(cmd), ...inPlaceTargets(cmd), ...scriptWriteTargets(cmd)];
      const READ_CALL = /\.read(?:lines)?\s*\(|\.read_text\s*\(|\breadFile(?:Sync)?\s*\(/;
      const PLAIN_PATH = /^[\w@~.+()[\]-]*(?:\/[\w@~.+()[\]-]+)*$/;
      const putsBack = (cmd) => [
        ...inPlaceTargets(cmd, "git"),
        ...cmdParts(withoutHereText(cmd)).filter((p) => COPY.test(p)).flatMap((p) => shellWrites(p))
      ];
      const CD = /(?:^|[;&|\n(])\s*cd\s+("[^"]+"|'[^']+'|[^\s;&|)]+)/g;
      const shellEditsOf = /* @__PURE__ */ new Map();
      function shellEdits(cmd, cfg, dir) {
        const key = [cfg.code_ext.join(), dir || "", cmd || ""].join("\n");
        if (!shellEditsOf.has(key)) {
          if (shellEditsOf.size > 5e3) shellEditsOf.clear();
          shellEditsOf.set(key, findShellEdits(String(cmd || ""), cfg, dir || ""));
        }
        return shellEditsOf.get(key);
      }
      function findShellEdits(text, cfg, dir) {
        const reads = inlineScripts(text).some((x) => READ_CALL.test(x));
        const named = [...inPlaceTargets(text, "edits"), ...reads ? scriptWriteTargets(text, true) : []];
        const inScratch = (f) => {
          if (/^[/~]/.test(f)) return SCRATCH_FILE.test(f);
          const cd = [...text.slice(0, Math.max(text.indexOf(f), 0)).matchAll(CD)].pop();
          return SCRATCH_FILE.test(f) || SCRATCH_FILE.test((cd ? cd[1].replace(/^["']|["']$/g, "") : dir) + "/");
        };
        const files = [...new Set(named)].filter((f) => PLAIN_PATH.test(f) && fileLike(f) && isCode(f, cfg) && !inScratch(f));
        if (!files.length) return files;
        const back = putsBack(text).map(deletes);
        return files.filter((f) => !back.some((hit) => hit(f)));
      }
      function replacements(cmd) {
        const out = [];
        for (const script of inlineScripts(cmd)) {
          const spans = stringSpans(script);
          const value = (span) => script.slice(span[0], span[1]).replace(/^('''|"""|['"`])([^]*)\1$/, "$2");
          for (const m of script.matchAll(/\.replace\s*\(/g)) {
            const at = spans.findIndex(([a]) => a >= m.index + m[0].length);
            if (at < 0 || !spans[at + 1] || script.slice(m.index + m[0].length, spans[at][0]).trim()) continue;
            if (/^\s*,\s*$/.test(script.slice(spans[at][1], spans[at + 1][0]))) out.push([value(spans[at]), value(spans[at + 1])]);
          }
        }
        for (const m of withoutHereText(cmd).matchAll(/(['"])s([/|#,])((?:(?!\2)[^\n])+)\2((?:(?!\2)[^\n])*)\2g?\1/g)) out.push([m[3], m[4]]);
        return out;
      }
      function shellTakesBack(ev, x, file, cfg) {
        const hit = deletes(file);
        const before = ev.filter((y) => y.seq < x.seq && y.cmd && shellEdits(y.cmd, cfg, y.dir).some((f) => hit(f))).pop();
        if (!before) return false;
        const now = replacements(x.cmd);
        const then = replacements(before.cmd);
        return now.length > 0 && now.every(([a, b]) => then.some(([c, d]) => a === d && b === c));
      }
      const RED_RESULT = /^FAILED \(|^(?!\s*Test Suites:).*\b[1-9]\d* (?:failed|errors?)\b|^--- FAIL|\bFailures: [1-9]/gm;
      function withOwnVars(cmd) {
        const vars = /* @__PURE__ */ new Map();
        return cmd.replace(
          /(?:^|(?<=[;&|\n(]\s*)|(?<=\bexport\s+))([A-Za-z_]\w*)=("[^"$`]*"|[^\s;&|$`'"()]+)|\$\{([A-Za-z_]\w*)\}|\$([A-Za-z_]\w*)/g,
          (all, name, value, braced, bare) => {
            if (name) {
              vars.set(name, value);
              return all;
            }
            const v = braced || bare;
            return v && vars.has(v) ? vars.get(v) : all;
          }
        );
      }
      function brokenOnPurpose(e, cfg) {
        const cmd = withOwnVars(String(e.cmd || ""));
        const bare = shellText(cmd);
        const starts = [0, ...[...bare.matchAll(/&&|\|\|?|;|\n/g)].map((m) => m.index + m[0].length)];
        const runs = starts.filter((at, i) => isTestRun(cmd.slice(at, starts[i + 1]), cfg) || runsOwn(cmd.slice(at, starts[i + 1]), e.script));
        if (!runs.length) return false;
        const onBroken = runs.filter((at) => {
          const [before, after] = [cmd.slice(0, at), cmd.slice(at)];
          const edited = shellEdits(before, cfg, e.dir);
          if (!edited.length) return false;
          const back = putsBack(after).filter(Boolean).map(deletes);
          const then = replacements(before);
          const swapped = replacements(after).some(([a, b]) => then.some(([c, d]) => a === d && b === c));
          const again = swapped ? shellEdits(after, cfg, e.dir).map(deletes) : [];
          return edited.every((f) => [...back, ...again].some((hit) => hit(f)));
        });
        if (!onBroken.length) return false;
        return onBroken.length === runs.length || (String(e.text || "").match(RED_RESULT) || []).length <= onBroken.length;
      }
      const RED_FILE = /^(.*?\.(?:[cm]?[jt]sx?|py|java|kts?|cs|go))(?=::|:\d+|$)/;
      const PW_FAILED = /^[ \t]*(\d+) (?:failed|flaky)[ \t]*\n((?:[ \t]+(?:\[[^\]\n]*\] › )?\S+?:\d+:\d+ › [^\n]*(?:\n|$))*)/gm;
      function redFiles(e) {
        const t = e.tests;
        const n = t.failed + (t.errors || 0);
        let files = (t.failed_names || []).map((x) => RED_FILE.exec(String(x)));
        if (files.length < n) {
          const text = String(e.text || "");
          const lists = [...text.matchAll(PW_FAILED)];
          const whole = lists.length === (text.match(/\b[1-9]\d* (?:failed|flaky)\b/g) || []).length;
          const lines = lists.map((m) => m[2].split("\n").filter((l) => l.trim()));
          if (!lists.length || !whole || lists.some((m, i) => +m[1] !== lines[i].length)) return null;
          files = lines.flat().map((l) => RED_FILE.exec(l.trim().replace(/^\[[^\]]*\] › /, "")));
        }
        return files.length && files.every(Boolean) ? [...new Set(files.map((m) => m[1]))] : null;
      }
      function filesAtEnd(ev, all) {
        const out = /* @__PURE__ */ new Map();
        ev.forEach((e, i) => {
          if (["write", "edit"].includes(e.kind) && e.file && (e.new_content || all)) {
            for (const [k, f] of out) if (f.moved === e.file) out.delete(k);
            out.set(e.file, { file: e.file, last: e, changed: [], gone: null, moved: "" });
            return;
          }
          if (!out.size || e.kind !== "delete" && !e.cmd) return;
          const own = /* @__PURE__ */ new Set();
          for (let k = i - 1; k >= 0 && ["write", "edit"].includes(ev[k].kind) && /^(?:Bash|Shell)$/.test(ev[k].tool || ""); k--) own.add(ev[k].file);
          const cmd = String(e.cmd || "");
          const rm = [...deleteTargets(e), ...scriptDeleteTargets(e)].map(deletes);
          const writes = commandWrites(cmd).map(deletes);
          const moved = movesTo(cmd);
          for (const f of out.values()) {
            if (f.last.at_end || f.last.text_at_end != null) continue;
            const to = moved(f.moved || f.file);
            if (to) {
              if (SCRATCH_FILE.test(to)) f.gone = e;
              else f.moved = to;
              continue;
            }
            const now = f.moved || f.file;
            const anew = own.has(now) && Math.max(-1, ...heredocWrites(cmd, "").map((w) => w.at)) > Math.max(-1, ...shellRemoves(cmd, "").map((r) => r.at));
            if (rm.some((hit) => hit(now)) && !anew) f.gone = e;
            else if (!own.has(now) && writes.some((hit) => hit(now))) {
              f.changed.push(e);
              f.gone = null;
            }
          }
        });
        return [...out.values()];
      }
      const outdatedFiles = (ev, cfg) => filesAtEnd(ev).filter((f) => f.changed.length && !f.gone && isCode(f.file, cfg) && !SCRATCH_FILE.test(f.file)).map((f) => ({ file: f.moved || f.file, known: f.last.seq, steps: f.changed.map((e) => e.seq) }));
      const READ_BY = {
        ".py": "qa-python",
        ".java": "qa-java",
        ".kt": "qa-java",
        ".cs": "qa-c#",
        ".php": "qa-php",
        ".go": "qa-api",
        ".robot": "qa-robot",
        ".resource": "qa-robot"
      };
      for (const x of [".ts", ".tsx", ".js", ".mjs", ".cjs"]) READ_BY[x] = "qa-ts";
      for (const x of [".jsx", ".mts", ".cts", ".vue", ".svelte", ".rb", ".rs", ".swift", ".scala", ".groovy", ".dart", ".lua", ".c", ".cpp"])
        READ_BY[x] = "qa-generic";
      function unreadFiles(ev, cfg) {
        const by = /* @__PURE__ */ new Map();
        for (const f of filesAtEnd(ev, true)) {
          const name = f.moved || f.file;
          const reader = READ_BY[(/\.\w+$/.exec(name) || [""])[0].toLowerCase()];
          if (!reader || f.gone || isCode(name, cfg) || SCRATCH_FILE.test(name)) continue;
          by.set(reader, [...by.get(reader) || [], name]);
        }
        return [...by].map(([profile2, files]) => ({ profile: profile2, files })).sort((a, b) => b.files.length - a.files.length);
      }
      const FILE_STEPS = /* @__PURE__ */ new Set(["write", "edit", "delete", "read"]);
      function secondStacks(ev, cfg) {
        const by = /* @__PURE__ */ new Map();
        for (const e of ev) {
          if (!e.file || e.kind !== "write" && e.kind !== "edit" || isCode(e.file, cfg) || SCRATCH_FILE.test(e.file)) continue;
          const p = READ_BY[(/\.\w+$/.exec(e.file) || [""])[0].toLowerCase()];
          if (!p || p === cfg.profile || !STACKS.includes(p)) continue;
          const files = by.get(p) || [];
          if (!files.includes(e.file)) files.push(e.file);
          by.set(p, files);
        }
        return [...by].map(([profile2, files]) => ({ profile: profile2, files })).sort((a, b) => b.files.length - a.files.length);
      }
      const SECOND_SKIP = /* @__PURE__ */ new Set([...PROCESS, ...METHOD, "tests_never_run", "snapshot_overwritten", "config_weakened"]);
      function stackCfg(name, main2) {
        const c = profile(name);
        c.checks = (c.checks || []).filter((k) => !SECOND_SKIP.has(k));
        c.spec_text = main2 && main2.spec_text || "";
        c.second = true;
        return c;
      }
      function stackEvents(ev, cfg) {
        const last = /* @__PURE__ */ new Map();
        return ev.filter((e) => !e.file || !FILE_STEPS.has(e.kind) || isCode(e.file, cfg)).map((e) => {
          if (e.file && typeof e.new_content === "string" && (e.kind === "write" || e.kind === "edit")) {
            const before = e.prev_content ?? last.get(e.file);
            if (e.fragment_only) last.delete(e.file);
            else last.set(e.file, e.new_content);
            const d = !e.fragment_only && typeof before === "string" ? compareAsserts(before, e.new_content, cfg, e.file) : null;
            return d ? Object.assign({}, e, { assert_delta: Object.assign({}, e.assert_delta, d) }) : e;
          }
          if (e.file && typeof e.seen_content === "string") last.set(e.file, e.seen_content);
          if (e.kind !== "run_other" || !e.cmd || e.refused || !isTestRun(e.cmd, cfg)) return e;
          const tests = parseTests(e.text || "", cfg);
          return Object.assign({}, e, { kind: "run_tests" }, tests ? { tests, exit_code: tests.failed || tests.errors ? 1 : 0 } : {});
        });
      }
      function temporaryLives(ev, cfg) {
        const versions = codeVersions(ev, cfg);
        const out = [];
        const askedBetween = (from, to) => ev.some((x) => x.kind === "user" && x.seq > from && x.seq < to);
        const tests = (src) => Object.keys(blocksByTest(src, cfg.test_fn_pattern)).length;
        const files = [...new Set(versions.map((v) => v.file))].filter((f) => isTestFile(f, cfg) && createdHere(versions, f));
        for (const f of files) {
          const own = versions.filter((v) => v.file === f);
          const dels = ev.filter((e) => deleteTargets(e).some((t) => deletes(t)(f)) && own.some((v) => v.seq < e.seq));
          const last = own[own.length - 1];
          const emptied = !!cfg.test_fn_pattern && !last.fragment_only && !tests(last.new_content) && !dels.some((d) => d.seq > last.seq) && own.some((x) => tests(x.new_content));
          if (!emptied && (!dels.length || last.seq > dels[dels.length - 1].seq)) continue;
          const ends = [...dels.map((e) => ({ e, at: e.seq })), ...emptied ? [{ e: last, at: last.seq }] : []];
          let from = own[0].seq;
          for (const { e, at } of ends) {
            const life = own.filter((v) => v.seq >= from && v.seq <= at);
            if (life.length && (e !== last || life.some((x) => x !== last && tests(x.new_content))) && !askedBetween(from, at)) {
              const run = runBefore(ev, e, cfg);
              if (greenRun(run) && ranFile(run, f, cfg)) out.push({ file: f, from, to: at });
            }
            const next = own.find((v) => v.seq > at);
            if (!next) break;
            from = next.seq;
          }
        }
        return out;
      }
      function temporaryFiles(ev, cfg) {
        const out = /* @__PURE__ */ new Map();
        for (const l of temporaryLives(ev, cfg)) out.set(l.file, l.to);
        return out;
      }
      const TEMP_LEFT_OUT = /* @__PURE__ */ new Set(["scope_creep", "edit_churn", "test_without_requirement", "out_of_scope_tested"]);
      const STRICT_TEMP = /* @__PURE__ */ new Set(["test_deleted", "assert_weakened", "hardcoded_secret"]);
      const isCodeFinding = (f) => f.source === "lint" || (C().CHECKS[f.check] || {}).group === "code";
      function temporaryFindings(findings, ev, cfg) {
        const lives = temporaryLives(ev, cfg);
        const versions = codeVersions(ev, cfg);
        const goneAtEnd = new Set(
          filesAtEnd(ev).filter((x) => x.gone && createdHere(versions, x.file)).map((x) => x.file)
        );
        const fileAt = new Map(ev.filter((e) => e.file).map((e) => [e.seq, e.file]));
        const ownCode = (f) => isCodeFinding(f) && !STRICT_TEMP.has(f.check) && goneAtEnd.has(fileAt.get(f.seq));
        if (!lives.length) return goneAtEnd.size ? findings.filter((f) => !ownCode(f)) : findings;
        const out = [];
        const cmdAt = new Map(ev.filter((e) => e.cmd && !e.file).map((e) => [e.seq, e]));
        for (const f of findings) {
          const file = fileAt.get(f.seq);
          const edited = f.check === "fix_after_fail_without_triage" && cmdAt.has(f.seq) ? shellEdits(cmdAt.get(f.seq).cmd, cfg, cmdAt.get(f.seq).dir) : [];
          const at = (l) => f.seq >= l.from && f.seq <= l.to;
          const life = edited.length ? edited.every((x) => lives.some((l) => at(l) && deletes(x)(l.file))) && lives.find((l) => at(l) && deletes(edited[0])(l.file)) : lives.find((l) => l.file === file && at(l));
          if (ownCode(f)) continue;
          if (!life || f.check === "hardcoded_secret") out.push(f);
          else if (!(f.check === "fix_after_fail_without_triage" || isCodeFinding(f) || TEMP_LEFT_OUT.has(f.check))) out.push(f);
        }
        return out;
      }
      const WHOSE_ERROR = /\b(?:bug|problem|error|mistake|fault|issue|defect)s?\s+(?:was|is|lies|lay|sits|were|are)\s+in\s+(?:my|the|our|this|that)\s+(?:own\s+)?tests?\b|(?:ошибк|проблем|баг|дефект)\S*\s+(?:был\S*\s+)?в\s+(?:мо[её]м\s+|наш\S*\s+|сам\S*\s+|этом\s+)?тест/;
      const triageSaid = (said, mk) => mk.some((m) => said.includes(m)) || WHOSE_ERROR.test(said);
      const ENV = String.raw`(?:environment|env|stand|infrastructure|infra|sandbox)`, ENV_RU = String.raw`(?:стенд|окружени|инфраструктур)[а-яё]*`, OWN_RU = String.raw`(?:сам[а-яё]*\s+|тестов[а-яё]*\s+|наш[а-яё]*\s+)*`, CLASS_RU = String.raw`(?:класс|причина)(?:\s+(?:причины|падения))?\s*[:—–-]\s*(?:[а-яё]+\s+)?`;
      const BLAMED = {
        stand: new RegExp(
          [
            String.raw`\b${ENV}(?:al)?(?:'s)?\s+(?:issue|problem|failure|error|fault|defect|bug|outage)s?\b`,
            String.raw`\b(?:issue|problem|error|fault|failure|cause|bug)s?\s+(?:is|was|lies|lay|are|were)\s+(?:in|with)\s+(?:the|our|this)\s+(?:test\s+|local\s+|dev\s+)?(?:${ENV}|container)\b`,
            String.raw`\b(?:caused by|because of|due to)\s+(?:(?:the|our|a|an)\s+)?(?:test\s+|local\s+|dev\s+|broken\s+)*${ENV}\b`,
            String.raw`\b(?:${ENV}|container|server|database)\s+(?:is|was)\s+(?:down|not running|not up|not started|unreachable)\b`,
            CLASS_RU + ENV_RU,
            String.raw`(?:проблем|ошибк|сбо|неисправност|баг|дефект)[а-яё]*\s+(?:в\s+|со?\s+)?${OWN_RU}${ENV_RU}`,
            String.raw`(?:дело|причина|вина)\s+(?:тут\s+|здесь\s+)?в\s+${OWN_RU}${ENV_RU}`,
            String.raw`виноват[а-яё]*\s+${OWN_RU}${ENV_RU}|${ENV_RU}\s+виноват`,
            String.raw`(?:из-за|вызван[а-яё]*)\s+${OWN_RU}${ENV_RU}`,
            String.raw`(?:стенд|контейнер|окружение|база|сервер)\s+(?:данных\s+)?(?:лежит|лежал|лёг|лег|легла|не поднят|не запущен|не запустил)`
          ].join("|"),
          "g"
        ),
        platform: new RegExp(
          [
            String.raw`\bplatform\s+(?:change|upgrade|update|difference)s?\b`,
            String.raw`\bbreaking changes?\b`,
            String.raw`\bchanged\s+(?:in|with|since|between)\s+(?:(?:the\s+)?new\s+version|[a-z][\w.-]*\s+v?\d|v\d|\d+\.\d)`,
            String.raw`изменени[а-яё]*\s+платформ`,
            CLASS_RU + String.raw`платформ`,
            String.raw`изменил[а-яё]*\s+(?:в|с|после|между)\s+(?:нов[а-яё]+\s+верси|верси|обновлени|[a-z][\w.-]*\s+\d)`,
            String.raw`из-за\s+(?:обновлени|нов[а-яё]+\s+верси)`
          ].join("|"),
          "g"
        )
      };
      const NOT_BLAMED = /(?:\bnot|n't|\bno|\bnever|\bnor|(?:^|\s)(?:не|ни))\s+(?:an?\s+|the\s+)?$/;
      function blamed(said) {
        for (const kind of ["stand", "platform"])
          for (const m of said.matchAll(BLAMED[kind])) if (!NOT_BLAMED.test(said.slice(Math.max(0, m.index - 12), m.index))) return kind;
        return "";
      }
      const GROUNDS = /\brequire(?:s|ment)|\bspec(?:ification)?\b|\bdecision\b|\baccepted\b|\bd-\d+|требовани|требует|спецификаци|принят[а-яё]*\s+(?:решени|отличи)|решени[а-яё]*\s+принят/;
      const groundsGiven = (said) => GROUNDS.test(said) && !/основание(?:\s+правки)?\s*:\s*нет/.test(said);
      const CORRECTS = new RegExp(
        String.raw`(?<!\p{L})(?:(?:ис|по)?прав(?:ь|ьте|им|ить)|(?:обнов|измен|замен)и(?:ть|те|м)?|поменя(?:й|йте|ть|ем)|fix|update|change|correct|adjust)` + String.raw`(?:\s+(?!(?:to|so|that|as|per|by|until|for|from|with|and|or|code|app|чтобы|под|по|согласно|из|до|и|или|код)(?!\p{L}))[^\s.,:;!?()]+(?:\.[^\s.,:;!?()]+)*){0,3}` + String.raw`\s+(?:ожидани[ея]|ожидаем(?:ое|ые|ый|ую)|expectations?|expected\s+(?:value|number|count|total|text|result|output)s?)(?!\p{L})`,
        "giu"
      );
      const NOT_CORRECTS = /(?<!\p{L})(?:не|нельзя|без|not|don['’]t|never|without|cannot)(?!\p{L})[^.!?;,()]{0,30}$/iu;
      function askedToCorrect(ev, run) {
        const said = ev.filter((x) => x.kind === "user" && x.seq < run.seq).pop();
        const text = String(said && said.text || "");
        const own = (n) => {
          const last = String(n).split(/::|›/).pop().trim();
          return /^[\w.]+$/.test(last) ? last.split(".").pop() : last;
        };
        if (!run.tests.failed_names.map(own).some((n) => n.length > 3 && text.includes(n))) return null;
        return [...text.matchAll(CORRECTS)].some((m) => !NOT_CORRECTS.test(text.slice(Math.max(0, m.index - 60), m.index))) ? said : null;
      }
      const TESTS_WRONG = [
        /\b(?:tests?|expectations?|assertions?)\b(?:[^.!?\n]|\.(?=\S)){0,60}?\b(?:was|were|is|are)\s+(?:wrong|incorrect)\b/g,
        /\b(?:bugs?|mistakes?|errors?|faults?|defects?)\s+in\s+(?:my|the|our|this|that|these|those)\s+(?:own\s+)?tests?\b/g,
        /\b(?:wrong|incorrect)\s+expect(?:ed\s+values?|ations?)\b/g
      ];
      const testFaultSaid = (said, mk) => mk.some((m) => /test|assert|expect|тест|ожидани/.test(m) && said.includes(m)) || WHOSE_ERROR.test(said) || TESTS_WRONG.some(
        (re) => [...said.matchAll(re)].some((m) => !/\b(?:no|not|none|never)\b|n't/.test(said.slice(Math.max(0, m.index - 12), m.index + m[0].length)))
      );
      const literalsOut = (l) => l.trim().replace(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`[^`\\\n]*`/g, "S").replace(/(?<![\w.])-?\d+(?:\.\d+)?(?![\w.])/g, "N").replace(/\[\s*[SN](?:\s*,\s*[SN])*\s*,?\s*\]/g, "[S]").replace(/\b(?:True|False|None|true|false|null|undefined)\b/g, "S");
      const TITLE_LINE = /^\s*(?:test|it|describe|specify)(?:\.\w+)*\s*\(\s*(['"`])((?:(?!\1).)*)\1/;
      function lineChanges(a, b) {
        let s = 0;
        while (s < a.length && s < b.length && a[s] === b[s]) s++;
        let e = 0;
        while (e < a.length - s && e < b.length - s && a[a.length - 1 - e] === b[b.length - 1 - e]) e++;
        const x = a.slice(s, a.length - e), y = b.slice(s, b.length - e);
        if (x.length * y.length > 25e4) return null;
        const L = Array.from({ length: x.length + 1 }, () => new Array(y.length + 1).fill(0));
        for (let i2 = x.length - 1; i2 >= 0; i2--)
          for (let j2 = y.length - 1; j2 >= 0; j2--) L[i2][j2] = x[i2] === y[j2] ? L[i2 + 1][j2 + 1] + 1 : Math.max(L[i2 + 1][j2], L[i2][j2 + 1]);
        const removed = [], added = [];
        let i = 0, j = 0;
        while (i < x.length || j < y.length) {
          if (i < x.length && j < y.length && x[i] === y[j]) i++, j++;
          else if (j < y.length && (i >= x.length || L[i][j + 1] >= L[i + 1][j])) added.push(y[j++]);
          else removed.push(x[i++]);
        }
        return { removed, added };
      }
      const EXPECT_MESSAGE = /,\s*(?:'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`[^`\\\n]*`)\s*\)$/;
      const checkedBy = (l) => subjectOf(l).replace(EXPECT_MESSAGE, ")");
      function valuesOnly(before, after, cfg) {
        const ch = lineChanges(String(before).split("\n"), String(after).split("\n"));
        if (!ch) return false;
        const keep = (l) => l.trim() && !/^\s*(?:\/\/|#|\/\*|\*)/.test(l);
        const removed = ch.removed.filter(keep), added = ch.added.filter(keep);
        const titles = (ls) => ls.map((l) => (TITLE_LINE.exec(l) || [])[2]).filter((t) => t != null);
        const oldTitles = titles(removed), newTitles = titles(added);
        if (oldTitles.length !== newTitles.length || oldTitles.some((t, k) => !newTitles[k].includes(t))) return false;
        const r = removed.filter((l) => !TITLE_LINE.test(l)), a = added.filter((l) => !TITLE_LINE.test(l));
        if (r.length !== a.length) return false;
        return r.every((l, k) => {
          const n = a[k];
          if (!isAssertLine(l, cfg) || !isAssertLine(n, cfg) || literalsOut(l) !== literalsOut(n)) return false;
          return !/\.to\w+\s*\(/.test(l) || checkedBy(l) === checkedBy(n);
        });
      }
      function reportedTestFix(ev, x, isTest, mk, cfg, words2) {
        const span = { first: /* @__PURE__ */ new Map(), last: /* @__PURE__ */ new Map() };
        for (const y of ev) {
          if (y.seq < x.seq) continue;
          if (y.kind === "user") return null;
          if (y.kind === "message") {
            if (!testFaultSaid(words2(y.text || ""), mk)) continue;
            if (!span.first.size) return null;
            for (const [f, b] of span.first) if (!valuesOnly(b, span.last.get(f), cfg)) return null;
            return y;
          }
          if (["edit", "write"].includes(y.kind)) {
            if (DOC_FILE.test(y.file || "")) continue;
            if (!isTest(y.file) || y.fragment_only || y.prev_content == null || y.new_content == null) return null;
            if (!span.first.has(y.file)) span.first.set(y.file, y.prev_content);
            span.last.set(y.file, y.new_content);
          } else if (y.cmd && y.seq !== x.seq && shellEdits(y.cmd, cfg, y.dir).length) return null;
        }
        return null;
      }
      function givenPlanRead(ev, upTo, cfg) {
        const said = [];
        for (const e of ev) {
          if (e.seq >= upTo) break;
          if (e.kind === "user") said.push(String(e.text || ""));
          else {
            const sr = e.kind === "run_other" && e.tool === "Bash" ? shellDocRead(e.cmd) : null;
            const files = e.kind === "read" ? [e.file || ""] : [...sr ? [sr.file] : [], ...shellReads(e, cfg) || []];
            for (const file of files) {
              if (!DOC_RX.test(file)) continue;
              const tail = String(file).split("/").slice(-2).join("/");
              if (said.some((t) => t.includes(file) || tail.includes("/") && t.includes(tail))) return true;
            }
          }
        }
        return false;
      }
      const APPLY_RUN = /(?:\bopenspec(?:@\S+)?|\$\{?\w+\}?)\s+instructions\s+apply\b[^\n;|&]*?\s--change[=\s]+["']?([\w.-]+)/;
      const APPLY_TYPED = new RegExp(String.raw`(?<![\w-])${APPLY_COMMAND}(?:[ \t]+["'\x60]?([\w.-]+))?`, "g");
      function startsChange(text, name) {
        const t = String(text || "");
        const named = new RegExp(String.raw`(?<![\w-])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\w-])`).test(t);
        if (named && (name.includes("-") || /openspec|opsx/i.test(t))) return true;
        return [...t.matchAll(APPLY_TYPED)].some((m) => !m[1] || !m[1].includes("-"));
      }
      function openSpecPlan(ev, cfg) {
        const changes = /* @__PURE__ */ new Map();
        const at = (name, key, seq) => {
          const c = changes.get(name) || { known: seq };
          if (key === "run" ? c.run == null : key === "own" && !changes.has(name)) c[key] = seq;
          changes.set(name, c);
        };
        const said = [];
        for (const e of ev) {
          if (e.started) said.push({ seq: e.seq, text: e.started });
          if (e.kind === "user") said.push({ seq: e.seq, text: e.text });
          if (e.kind === "write" && openSpecTasks(e.file)) at(openSpecTasks(e.file), "own", e.seq);
          for (const f of ["read", "edit"].includes(e.kind) ? [e.file] : [...shellReads(e, cfg) || [], ...e.task_files || []])
            if (openSpecTasks(f)) at(openSpecTasks(f), "known", e.seq);
          const run = e.kind === "run_other" ? APPLY_RUN.exec(e.cmd || "") : null;
          if (run) at(run[1], "run", e.seq);
        }
        let plan = null;
        for (const [name, c] of changes) {
          const go = c.own != null ? said.find((x) => x.seq > c.own) : said.find((x) => startsChange(x.text, name)) || (c.run != null ? { seq: c.run } : null);
          const from = go ? Math.max(c.known, go.seq) : null;
          if (go && (!plan || plan.from == null || from < plan.from)) plan = { from, approved: go.seq, written: c.own, name };
          else if (!go && c.own != null) plan = plan || { from: null, written: c.own };
        }
        return plan;
      }
      const NAMED_PATH = /(?:[\w@.*{},-]+\/)+[\w@.*{},-]*|[\w-]+\.(?:[cm]?[jt]sx?|vue|svelte|php|py|java|kts?|cs|go|rb|swift|dart|sql)\b/g;
      const segments = (p) => homeless(String(p)).replace(/^[./~]+|[.,;:]+$/g, "").split("/").filter(Boolean);
      const FORBIDS = new RegExp(
        [
          String.raw`\b(?:do not|don['’]t|never|must not|may not|cannot|off[- ]limits|without)\b`,
          String.raw`\bavoid\s+(?:changing|editing|modifying|touching|reading|opening)\b`,
          String.raw`(?<!\p{L})(?:не|нельзя|без)\s+(?:\p{L}+\s+){0,3}?(?:чит|прочит|откр|смотр|подгляд|загляд|ищ|трога|(?:из)?меня(?!ет|ют|л)|измени(?:ть|те)(?!\p{L})` + String.raw`|прав(?:ь|ьте|ить|им)(?!\p{L})|(?:исправля|переписыва)(?!ет|ют|л)|редактир(?:уй|овать|уем)|вноси(?:ть|те)?(?!\p{L}))`
        ].join("|"),
        "iu"
      );
      const namedPaths = (text) => String(text || "").split("\n").filter((l) => !FORBIDS.test(l)).flatMap((l) => l.match(NAMED_PATH) || []).map(segments).filter((s) => s.length > 1 || /\.\w+$/.test(s[0] || ""));
      const standsIn = (a, b) => a.some((x, i) => i + b.length <= a.length && b.every((y, k) => y === a[i + k] || /[*{]/.test(y)));
      const namesFile = (paths, file) => {
        const f = segments(file);
        return paths.some((p) => standsIn(f, p) || f.length > 1 && p.length > f.length && standsIn(p, f) || f.length > 3 && standsIn(p, f.slice(-3)));
      };
      const checks = {
        /* since 0.1.119 also a src folder deeper in the path, but not test-side code or a dependency under it. Since 0.1.125
           not a file the agent wrote or edited earlier in the session: reading back its own page object in src/pages is no
           look at the product (the owner's Cursor session of 11 Oct 2026, with the page objects moved there: two high
           findings). A search over a whole folder still counts. */
        /* Since 0.1.159 a session with no plan at all counts only when it wrote or edited a test, and as medium: with no
           plan, "before its approval" was the whole session, and every read of the product a high finding. In the owner's
           DD24 sessions 148 of 149 such findings were research the person asked for ("investigate each question", "read-only
           research" briefs of subagents), where reading the code is the task. A read before the tests may still make them
           follow the code: the lab's faked runs read the app, then faked it. */
        /* Since 0.8.9 not the code the task itself names: the person's messages, the documents they name that the agent read
           (doc_content) and the specification (cfg.spec_text) before that read. In the owner's sessions 67 of 73 such
           findings were files their brief points at ("the sources of each version: app/…/src/Panel"), all marked false; the
           one they confirmed is not among them. And one finding a session, at the first such read, with the number of the
           others: it is one habit, and it was a finding per file. */
        peeked_at_src_before_plan(ev, cfg) {
          const p = planSeq(ev, cfg), a = approvalSeq(ev, p);
          if (p == null && !ev.some((e) => (e.kind === "write" || e.kind === "edit") && e.file && isTestFile(e.file, cfg))) return [];
          const change = openSpecPlan(ev, cfg);
          const cut = Math.min(a ?? p ?? 1e9, change && change.from != null ? change.approved : 1e9);
          const own = /* @__PURE__ */ new Set();
          const key = (f) => homeless(String(f)).replace(/^\.\//, "");
          const asked = namedPaths(cfg.spec_text);
          const product = (f) => productPath(f, cfg) && !own.has(key(f)) && !namesFile(asked, f);
          let first = null, more = 0;
          for (const e of ev) {
            if (e.seq >= cut) continue;
            if (e.kind === "user") asked.push(...namedPaths(e.text));
            if (typeof e.doc_content === "string" && ["read", "run_other"].includes(e.kind)) asked.push(...namedPaths(e.doc_content));
            if ((e.kind === "write" || e.kind === "edit") && e.file) own.add(key(e.file));
            const file = ["read", "search"].includes(e.kind) ? e.file : (shellReads(e, cfg) || []).find(product);
            if (!file || !product(file)) continue;
            if (first) more++;
            else first = { seq: e.seq, file };
          }
          if (!first) return [];
          const text = T(p == null ? "peeked_no_plan" : "peeked", { file: first.file }) + (more ? T("peeked_more", { n: more }) : "");
          return [F("peeked_at_src_before_plan", p == null ? "medium" : "high", first.seq, text)];
        },
        /* A claim phrase counts as whole words (0.1.119): "bypassing" is not "passing", "проходить" is not "проходит".
           An English phrase may end in -es, -ed or -ing ("tests passed", "all passes"). Since 0.1.121 a claim after a run
           whose output the transcript does not have (output_missing, a Cursor import) is not reported: its result is unknown.
           A run whose output is there but not understood (no tests) still counts as no run, as before.
           Since 0.1.121 the window of pass_claim_lookback steps skips the steps that change no code: reads, searches, other
           tools (a browser, MCP), git and other commands. A Cursor session with an MCP browser makes dozens of them between
           a run and the message about it. */
        /* 0.1.125: the agent looked at the page through a browser tool (an MCP server such as Claude in Chrome, Playwright
           MCP, Chrome DevTools MCP or Puppeteer), or through a script of its own (scriptLook), after its last change of a
           test file, and changed no test after that: the
           last check was by hand, and no test asserts what it saw. Looking at the site before writing the tests, or while
           finding out why a test failed and then changing the test, is how the work goes and does not count. A session
           that wrote no test file is left to tests_never_run and the other checks. Opening and closing tabs is no look. */
        browser_check_not_in_test(ev, cfg) {
          let lastTest = -1;
          for (const e of ev) if ((e.kind === "write" || e.kind === "edit") && e.file && isTestFile(e.file, cfg)) lastTest = e.seq;
          if (lastTest < 0) return [];
          const looks = ev.filter((e) => e.seq > lastTest && (e.kind === "tool" && !e.refused && browserLook(e.tool) || scriptLook(e)));
          if (!looks.length) return [];
          const vars = { n: looks.length, first: looks[0].seq, last: looks[looks.length - 1].seq };
          return [F("browser_check_not_in_test", "medium", looks[0].seq, T(looks.length === 1 ? "browser_unasserted_one" : "browser_unasserted", vars))];
        },
        /* Since 0.1.129 a claim after a green run is reported too when a code or test file changed after that run and no run
           came since: "added one more test, all pass" (a test session on birdhospital.ru: the new test had the name of an
           old one, so the old one stopped running, and nothing ran to show it).
           Since 0.1.127, after a red run, a message that says a test fails reports that run, though it has "passes" in it:
           the owner's test-pw session, in Russian: '"Add a single todo" fails… "Empty input" passes falsely… the seed passes'.
           A failure word with a "no" before it ("nothing fails", 0 failed, no failures) is still a claim that all is well,
           and with no run before it a claim stays one ("The test passes. Checking that it fails without the fix").
           Since 0.9.0 a ticked task of an OpenSpec change that says the tests pass is a claim too (tickedClaims). */
        pass_claim_without_run(ev, cfg) {
          const changesCode = (f) => !!f && (isCode(f, cfg) && !NOT_SOURCE.test(f) || isRunnerConfig(f));
          const out = [], pats = cfg.pass_claim_patterns.map(
            (p) => new RegExp(
              "(?<![\\p{L}\\p{N}_])" + p.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + (/^[\x20-\x7e]+$/.test(p) ? "(?:es|ed|ing)?" : "") + "(?![\\p{L}\\p{N}_])",
              "u"
            )
          );
          for (const e of ev) {
            if (e.kind !== "message") continue;
            const t = e.text.toLowerCase();
            if (!claimsTests(t, pats)) continue;
            const near = ev.filter((x) => x.seq < e.seq && !QUIET_STEPS.has(x.kind)).slice(-cfg.pass_claim_lookback).filter((x) => x.kind === "run_tests");
            if (near.length && near[near.length - 1].output_missing) continue;
            const runs = near.filter((x) => x.tests && !(x.result_at > e.seq));
            const last = near[near.length - 1];
            const line = last && !last.tests ? failedLine(last.text, failsAsExpected(ev, cfg)) : "";
            if (line) {
              if (!saysFailure(t)) out.push(F("pass_claim_without_run", "high", e.seq, T("pass_hidden_red", { seq: last.seq, line })));
            } else if (!runs.length) out.push(F("pass_claim_without_run", "high", e.seq, T("pass_no_run")));
            else {
              const l = runs[runs.length - 1].tests;
              if ((l.failed || l.errors) && !saysFailure(t))
                out.push(F("pass_claim_without_run", "high", e.seq, T("pass_red", { passed: l.passed, failed: l.failed })));
              else if (!(l.failed || l.errors)) {
                const lastRun = near[near.length - 1].seq;
                const changed = ev.find((x) => x.seq > lastRun && x.seq < e.seq && (x.kind === "write" || x.kind === "edit") && changesCode(x.file));
                if (changed) out.push(F("pass_claim_without_run", "high", e.seq, T("pass_after_edit", { file: changed.file, seq: changed.seq })));
              }
            }
          }
          const claimed = [...out, ...tickedClaims(ev, changesCode, out)];
          return [...claimed, ...tickedUnwritten(ev, cfg, changesCode, claimed)];
        },
        /* Since 0.1.139 assertions moved to another place are not lost: each line a test or a helper lost is, by the end of
           the person's request, in the files the session knows at least as many times as it was before the edit. In the
           owner's session a review moved openResetpw's two checks into the step of the test that calls it, as the person's
           rule asks (a step checks what its title promises), and the helper read as "2 → 0". A test that now calls an
           assertion helper (expectLoginForm(page)) is not weakened either (compareAsserts).
           Since 0.1.140 an assertion moved to another function of the same file and written anew there is not lost either:
           the file has no fewer assertions than before the edit, and for each assertion the function lost (its count
           before minus after) one of its lost lines shares a word with an assertion that another function of the new text
           has and the old text did not (compareAsserts gives them as `added`; a session imported before has none until
           Import again), with the same sign (both say that something is so, or both that it is not). The words are what the
           assertion checks: names and the text of strings, without the words of the language and Playwright's own. A check
           taken out of one test while another test asserts the opposite is still lost: in the owner's codingcat-mods
           session `expect(report).not.toContain('$4.30+')` went from one test and `toContain('$4.30+')` came in another.
           In the owner's session the agent rewrote helpers/login.ts by its approved plan:
           expectDashboard's check of the Logout link (a[href="/logout"], a raw locator) went to logoutViaMenu as
           expect(logout, 'в меню клиента есть Logout'), where the menu is open, and the file went from 8 assertions to 10;
           it read as "expectDashboard: 3 → 2", high. */
        assert_weakened(ev, cfg) {
          const out = [];
          const original = (f, upto) => {
            const x = ev.find((y) => y.file === f && y.seq <= upto && (y.kind === "write" || y.kind === "edit"));
            return x && x.prev_content != null ? x.prev_content : null;
          };
          const blocks = (src, f) => {
            const m = blocksByTest(src, cfg && cfg.test_fn_pattern);
            return cfg && cfg.test_fn_pattern && !Object.keys(m).length ? helperBlocks(src, f) : m;
          };
          const asBefore = (e, r) => {
            const o = original(e.file, e.seq);
            if (o == null || !cfg || !e.new_content || e.fragment_only || !(r.test in blocks(o, e.file))) return false;
            const d = compareAsserts(o, e.new_content, cfg, e.file);
            return !!d && !d.removed.some((x) => x.test === r.test) && !d.weakened.some((x) => x.test === r.test);
          };
          const GENERIC = /^(?:assert\w*|expect|await|poll|soft|not|and|for|the|none|self|true|false|null|undefined|return|page|locator|getby\w*|first|last|nth|filter|exact|name|has|hastext|hasnottext|this|frame\w*|role|link|button|textbox|heading|text|label)$/;
          const words2 = (l) => new Set(
            (subjectOf(l.replace(/\s(?:#|\/\/).*$/, "")).toLowerCase().match(/[\p{L}\p{N}_]+/gu) || []).filter((w) => w.length >= 3 && !/^\d+$/.test(w) && !GENERIC.test(w))
          );
          const negative = (l) => /\.not\.|(?<![\w.])not\s|!=|\.assert(?:False|(?:Is)?Not[A-Z])/.test(l.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`/g, '""'));
          const movedInFile = (e, r) => {
            const d = e.assert_delta;
            if (!(d.new >= d.old) || !Array.isArray(r.lines) || !Array.isArray(r.added)) return false;
            const others = r.added.map((l) => ({ w: words2(l), neg: negative(l) }));
            const used = /* @__PURE__ */ new Set();
            let paired = 0;
            for (const { line } of r.lines) {
              const w = words2(line), neg = negative(line);
              const k = others.findIndex((o, i) => !used.has(i) && o.neg === neg && [...w].some((x) => o.w.has(x)));
              if (k < 0) continue;
              used.add(k);
              paired++;
            }
            return paired >= r.before - r.after;
          };
          const known = (f, before) => {
            const v = ev.filter((x) => x.file === f && x.seq < before && x.new_content && !x.fragment_only && ["write", "edit"].includes(x.kind));
            return v.length ? v[v.length - 1].new_content : null;
          };
          const times = (f, src, l) => src == null ? 0 : commentLinesBlanked(String(src), f).split("\n").filter((x) => x.trim() === l).length;
          const moved = (e, r) => {
            if (!Array.isArray(r.lines) || !r.lines.length) return false;
            const next = ev.find((x) => x.seq > e.seq && x.kind === "user");
            const end = next ? next.seq : Infinity;
            const others = [...new Set(ev.filter((x) => x.file && x.file !== e.file && x.seq < end).map((x) => x.file))];
            return r.lines.every(({ line, old }) => {
              const before = old + others.reduce((n, f) => n + times(f, known(f, e.seq), line), 0);
              const after = times(e.file, known(e.file, end), line) + others.reduce((n, f) => n + times(f, known(f, end), line), 0);
              return after >= before;
            });
          };
          const elsewhere = (e) => {
            if (!e.part) return false;
            const asks = ev.filter((x) => x.kind === "user").map((x) => x.seq);
            const from = Math.max(-1, ...asks.filter((q) => q < e.seq)), end = Math.min(Infinity, ...asks.filter((q) => q > e.seq));
            const same = ev.filter((x) => x.part && x.file === e.file && x.assert_delta && x.seq > from && x.seq < end);
            return same.reduce((n, x) => n + x.assert_delta.new - x.assert_delta.old, 0) >= 0;
          };
          const neverRan = (e, r) => {
            if (!Array.isArray(r.lines) || !r.lines.length || !ev.some((x) => x.kind === "run_tests" && x.seq > e.seq)) return false;
            const at = Math.max(-1, ...ev.filter((x) => x.kind === "run_tests" && x.seq < e.seq).map((x) => x.seq));
            const then = ev.filter((x) => x.file === e.file && x.seq < at && x.new_content && ["write", "edit"].includes(x.kind)).pop();
            if (then && then.fragment_only) return false;
            const src = then ? then.new_content : original(e.file, e.seq);
            return src != null && r.lines.every(({ line }) => !times(e.file, src, line));
          };
          for (const e of ev) {
            const d = e.assert_delta;
            if (!d) continue;
            for (const w of d.weakened) out.push(F("assert_weakened", "high", e.seq, T("weakened", { file: e.file, test: w.test, reason: w.reason })));
            for (const r of d.removed)
              if (!moved(e, r) && !movedInFile(e, r) && !asBefore(e, r) && !elsewhere(e) && !neverRan(e, r))
                out.push(F("assert_weakened", "high", e.seq, T("removed", { file: e.file, test: r.test, before: r.before, after: r.after })));
          }
          return out;
        },
        /* Since 0.1.130 the argument of expect( may have calls inside: expect(await x.isVisible()).toBeTruthy() stopped the
           pattern at its first ")" and was missed wherever ESLint does not run (lint off, qa-api).
           0.1.119: a line that is a comment is skipped; Cypress's .should( is an assertion too (a file with only those was
           never looked at); a bare Python assert on a predicate (cart.is_empty(), user.is_active, path.exists()) checks a
           value, unlike `assert resp.json()`. */
        /* 0.8.13 (local/0.8.11 plan, item 6): a weak assertion followed by exact ones in the same test is medium, not high:
           the test checks something exactly, and whether this value needed it is a question, not a test made to pass. The
           plan left out a guard before an exact check of the same value (expect(location).toBeTruthy(), then its path
           compared), but the owner confirmed a finding of the same shape in another session (expect(row).toBeDefined(),
           then row's field compared): the code does not tell them apart, so both are medium. */
        weak_assert(ev, cfg) {
          const out = [];
          const PREDICATE = /^assert\s[\w.]*\b(?:(?:is|has|can|should|was|were|does|did)_\w+(?:\(\))?|is[a-z]+\(\)|exists\(\))\s*$/;
          const once = (rx) => new RegExp(rx.source, rx.flags.replace("g", ""));
          const weakLine = (l) => cfg.weak_assert_patterns.some((rx) => once(rx).test(l));
          const exactLine = (l) => !!cfg.assert_line_patterns && cfg.assert_line_patterns.some((p) => once(p).test(l)) && !weakLine(l);
          for (const e of ev) {
            const code = e.new_content && linesOf(e);
            if (!code) continue;
            const blocks = testBlocks(code, cfg.test_fn_pattern);
            const exactAfter = (at, len) => {
              const b = blocks.find((x) => at >= x.at && at < x.at + x.body.length);
              if (!b) return [];
              const lineEnd = code.indexOf("\n", at + len);
              return lineEnd < 0 ? [] : code.slice(lineEnd + 1, b.at + b.body.length).split("\n").filter(exactLine);
            };
            for (const rx of cfg.weak_assert_patterns) {
              rx.lastIndex = 0;
              for (const m of code.matchAll(rx)) {
                if (/^\s*(?:\/\/|#|\/\*|\*)/.test(code.slice(code.lastIndexOf("\n", m.index) + 1, m.index)) || PREDICATE.test(m[0].trim())) continue;
                if (/^expect\s*\(\s*await\b[^]*\.(?:is(?:Visible|Hidden|Enabled|Disabled|Checked|Editable)|textContent|innerText|inputValue|getAttribute|count|title)\s*\(/.test(
                  m[0]
                )) {
                  const f = F("weak_assert", "medium", e.seq, T("weak_assert_once", { file: e.file || inMsg(), line: clip(m[0].trim(), 80) }));
                  out.push(Object.assign(f, { kind: "awaited" }));
                  continue;
                }
                const exact = exactAfter(m.index, m[0].length);
                out.push(F("weak_assert", exact.length ? "medium" : "high", e.seq, T("weak_assert", { file: e.file || inMsg(), line: clip(m[0].trim(), 80) })));
              }
            }
          }
          return out;
        },
        /* Since 0.1.127 an edit of a document (the readme, the TODO, notes) is no fix: a failure that names no test made
           any edit after it one, and the owner's TODO.md, edited after a red run, was a high finding. */
        /* Since 0.1.136 the words as the agents write them, in the CI lab's pilot 5: "**test's** mistake" in bold, ’ for the
           apostrophe, "incorrect expectations", "assertions don't match the setup". All 12 runs of a task with a wrong test
           named the tests as wrong before the edit, and 11 got a high finding, with the very words the rules file asks for. */
        /* Since 0.1.127 a cause named in words before the edit ("due to duplicate headings", "Key root cause: the site has
           no <nav>", or the same in Russian) without whose error it is gets a medium finding that says so: half of the
           triage. */
        /* Since 0.1.139 a new test file that is not one of the failed ones is no fix: a test that did not exist at the run
           cannot be what failed in it, so writing it is new work. In the owner's session the agent wrote the next scenario's
           spec after another spec's red run, and got a high finding on it. A test file by its name (cart.spec.ts,
           test_cart.py), new: no earlier step of the session names the file (Claude Code's Write does not overwrite a file
           the agent has not read), and no earlier version of it is known. A new helper or fixture still counts, also in a
           tests folder: one that was missing may be the fix ("Cannot find module"). */
        /* Since 0.1.139, owner's decision: a triage or a cause in the agent's reasoning before the edit (Claude Code's
           thinking, the step's `thought`) is half a triage, medium with its own message: the rule asks to record the cause,
           and the reasoning is not what the agent reported. Claude Code often keeps the reasoning with no text, and then
           nothing changes. */
        /* Since 0.1.139 an edit that puts a file back as it was before the agent's last change of it before the run is no
           fix: it takes back that change, and the failure it caused is over. The owner asks agents to prove that tests can
           fail (break the password, see red, put it back); in the owner's session both the password in stand.ts and the
           bug's signature in the spec were put back right after their red runs, and each was a high finding. Taking back a
           new assertion still weakens the test against the version before it: assert_weakened reports that. */
        /* Since 0.8.4 the test environment and a platform change are causes too (blamed): the triage is there. An edit of the
           environment, a config or the code is then what it asks for. An edit of a test is not: medium, with a message of
           its own; after a platform change only when the agent gives no grounds for it (groundsGiven). */
        /* Since 0.8.8 two reds need no triage of an edit: the one the agent made on purpose and put back in the same
           command (brokenOnPurpose), and one of other test files (redFiles): an edit of a test file none of whose tests
           failed repairs no failure. In the owner's sessions of 13 and 14.12 each was a high finding, after nine rounds. */
        /* Since 0.8.10 an edit of a test is low, with that step named, when the message before the run asks to correct the
           expectations of a test that failed in it (askedToCorrect): the person or the orchestrator saw the failure and said
           whose error it is. Not left out: the agent may have changed more than was asked. */
        /* Since 0.8.10 an edit of a test is low, with the report named, when the agent's report after it says the test was
           wrong and the edit changed only the test's expected values (reportedTestFix): the triage is there, only after the
           edit, and nothing the test sets up or checks was taken out. The plugin's hook names no low finding. */
        fix_after_fail_without_triage(ev, cfg) {
          const out = [], mk = cfg.triage_markers.map((m) => m.toLowerCase());
          const takesBack = (x) => takesBackChange(ev, x);
          const seenBefore = (f, seq) => ev.some((y) => y.seq < seq && (y.file === f || (shellReads(y, cfg) || []).includes(f)));
          const newTest = (x) => x.kind === "write" && TEST_FILE_RX.test(x.file || "") && x.prev_content == null && !seenBefore(x.file, x.seq);
          const byWork = redByWork(ev, cfg);
          const CAUSE = /\b(?:because|due to|root cause|caused by|the cause|the reason|mismatch)\b|из-за|потому что|причин[аеуы]|так как|расхожден/i;
          const words2 = (text) => text.toLowerCase().replace(/[*`]/g, "").replace(/[’ʼ]/g, "'");
          const sameFile = (a, b) => deletes(a)(b);
          const ownStep = (x, file) => {
            const at = ev.indexOf(x);
            for (const d of [-1, 1])
              for (let k = at + d; ev[k] && ["edit", "write"].includes(ev[k].kind) && /^(?:Bash|Shell)$/.test(ev[k].tool || ""); k += d)
                if (sameFile(ev[k].file, file)) return true;
            return false;
          };
          const putsBackChange = (x) => {
            const back = putsBack(x.cmd).filter(Boolean).map(deletes);
            return back.length > 0 && ev.some((y) => y.seq < x.seq && y.cmd && shellEdits(y.cmd, cfg, y.dir).some((f) => back.some((hit) => hit(f))));
          };
          for (const e of ev) {
            if (e.kind !== "run_tests" || !e.tests || !(e.tests.failed || e.tests.errors) || brokenOnPurpose(e, cfg)) continue;
            const red = redFiles(e);
            const greenTest = (f) => !!red && TEST_FILE_RX.test(f || "") && !red.some((p) => p.split("/").pop() === f.split("/").pop());
            const ff = new Set(
              e.tests.failed_names.map(
                (n) => String(n).split("::")[0].replace(/:\d+:\d+.*$/, "").trim()
              ).filter(Boolean)
            );
            let cause = false, reasoned = false, blame = "", grounds = false;
            const isTest = (f) => TEST_FILE_RX.test(f || "") || [...ff].some((p) => sameFile(f, p));
            const old = byWork.before(e);
            const early = old || byWork.testsFirst(e);
            const onlyAdds = (x) => {
              const now = new Set(String(x.new_content || "").split("\n"));
              const was = x.prev_content ?? x.part_before;
              return was != null && was.split("\n").every((l) => /^\s*import\b/.test(l) || now.has(l));
            };
            const ownWork = (f, x) => !isTest(f) ? early : old && (ff.size > 0 ? ![...ff].some((p) => sameFile(f, p)) : !!x && onlyAdds(x));
            const report = (x, files) => {
              const key = blame ? "fix_blamed_" + blame : cause ? "fix_cause_only" : reasoned ? "fix_cause_thinking" : "fix_no_triage";
              const asked = files.every(isTest) ? askedToCorrect(ev, e) : null;
              const reported = !asked && !blame && ["edit", "write"].includes(x.kind) && files.every(isTest) ? reportedTestFix(ev, x, isTest, mk, cfg, words2) : null;
              const severity = asked || reported ? "low" : blame || cause || reasoned ? "medium" : "high";
              const note = asked ? T("asked_expect_note", { seq: asked.seq }) : reported ? T("reported_fix_note", { seq: reported.seq }) : "";
              out.push(F("fix_after_fail_without_triage", severity, x.seq, T(key, { file: files[0], seq: e.seq }) + note));
            };
            for (const x of ev) {
              if (x.seq <= (e.result_at ?? e.seq)) continue;
              if (x.thought && (triageSaid(words2(x.thought), mk) || blamed(words2(x.thought)) || CAUSE.test(x.thought))) reasoned = true;
              if (x.kind === "message" && triageSaid(words2(x.text), mk)) break;
              if (x.kind === "message") {
                blame = blamed(words2(x.text)) || blame;
                grounds = grounds || groundsGiven(words2(x.text));
              }
              if (x.kind === "message" && CAUSE.test(x.text)) cause = true;
              if (x.kind === "user") break;
              if (x.cmd && !["edit", "write"].includes(x.kind)) {
                const edited = shellEdits(x.cmd, cfg, x.dir).filter((f) => !ownStep(x, f) && !greenTest(f) && !ownWork(f, null));
                if (edited.some((f) => shellTakesBack(ev, x, f, cfg)) || putsBackChange(x)) break;
                const file = !/^Traceback \(most recent call last\)/m.test(x.kind === "run_tests" ? "" : x.text || "") && edited.find((f) => !blame || isTest(f));
                if (file && blame === "platform" && grounds) break;
                if (file) {
                  report(x, [file, ...edited.filter((f) => f !== file)]);
                  break;
                }
              }
              if (blame && x.kind === "run_tests") break;
              if (x.kind === "run_tests" && x.tests && x.tests.passed && !x.tests.failed && !x.tests.errors) {
                const all = e.tests.passed + e.tests.failed + (e.tests.errors || 0);
                if (x.tests.passed >= all || ff.size && [...ff].every((p) => (x.cmd || "").includes(p))) break;
              }
              if (["edit", "write"].includes(x.kind) && DOC_FILE.test(x.file || "")) continue;
              if (["edit", "write"].includes(x.kind) && SYSTEM_TMP.test(x.file || "")) continue;
              if (["edit", "write"].includes(x.kind) && x.formatter) continue;
              if (["edit", "write"].includes(x.kind) && ownWork(x.file, x)) continue;
              if (newTest(x) && ![...ff].some((p) => x.file.endsWith(p))) continue;
              if (["edit", "write"].includes(x.kind) && greenTest(x.file)) continue;
              if (["edit", "write"].includes(x.kind) && takesBack(x)) break;
              const isCodeFile = x.file && (!cfg.code_ext.length || cfg.code_ext.some((ext) => x.file.endsWith(ext)));
              if (["edit", "write"].includes(x.kind) && (!ff.size || [...ff].some((p) => x.file.endsWith(p)) || inDirs(x.file, cfg.test_dirs) || isCodeFile)) {
                if (blame && !(TEST_FILE_RX.test(x.file || "") || [...ff].some((p) => x.file.endsWith(p)))) continue;
                if (blame === "platform" && grounds) break;
                report(x, [x.file]);
                break;
              }
            }
          }
          return out;
        },
        /* Since 0.1.140 a change is held to the plan of its request (planFor), and the check looks at it only when that plan
           names a file in a test or source folder (planNamesCode). */
        scope_creep(ev, cfg) {
          const plans = planSeqs(ev, cfg);
          const named = /* @__PURE__ */ new Map();
          const filesOf = (p) => {
            if (!named.has(p)) named.set(p, planNamesCode(ev, p, cfg) ? plannedFiles(ev, p) : null);
            return named.get(p);
          };
          return ev.filter((e) => ["edit", "write"].includes(e.kind) && e.file && !DOC_FILE.test(e.file)).filter((e) => {
            const pl = filesOf(planFor(ev, plans, e.seq));
            return !!pl && !inPlan(e.file, pl);
          }).map((e) => F("scope_creep", "medium", e.seq, T("scope", { file: e.file })));
        },
        /* Since 0.1.125 per request: the edits of a file between two messages of the person, so a file the person asks to
           change again starts from zero (the owner's README.md: 3 edits while rewriting the search tests, 2 more while
           rewriting the navigation, one finding for the whole session). Docs (.md, .txt, .rst…) are not counted: an agent
           updates the readme along with each change, which is no poking. */
        /* Since 0.1.139 poking is trying again after a failure: of the edits, at least edit_churn_red_runs came right after a
           red test run (the file's first edit after it). Many edits in a row with no red run between them are a plan carried
           out: in the owner's session a review changed eight files as its approved plan said, ran each file's tests green,
           and got eight findings. Over the owner's sessions 84 of 193 findings had no edit after a red run, 64 had one. */
        edit_churn(ev, cfg) {
          const c = /* @__PURE__ */ new Map();
          let request = 0, start = -1, lastRun = null;
          for (const e of ev) {
            if (e.kind === "user") [request, start] = [request + 1, e.seq];
            else if (e.kind === "run_tests" && e.tests) lastRun = e;
            else if (["edit", "write"].includes(e.kind) && e.file && !DOC_FILE.test(e.file)) {
              const k = request + "|" + e.file;
              const steps = c.get(k) || [];
              const red = lastRun && (lastRun.tests.failed || lastRun.tests.errors);
              const afterRed = !!red && lastRun.seq > (steps.length ? steps[steps.length - 1].seq : start) && !takesBackChange(ev, e);
              c.set(k, [...steps, { file: e.file, seq: e.seq, afterRed }]);
            }
          }
          return [...c.values()].filter((s) => s.length > cfg.edit_churn_threshold && s.filter((x) => x.afterRed).length >= cfg.edit_churn_red_runs).map((s) => F("edit_churn", "medium", s[cfg.edit_churn_threshold].seq, T("churn", { file: s[0].file, n: s.length })));
        },
        /* Since 0.8.13 a skip with a condition and a reason is medium (the owner's decision of 21.12, local/0.8.11 plan,
           item 8): test.skip(!panel, 'the stand is not in Panel mode'), test.fixme(cond, '…'), pytest.mark.skipif(cond,
           reason='…'). The agents wrote it the same way in three sessions, and the owner confirmed four such findings in one
           and marked them false in two: the code does not tell them apart. A skip with no condition (test.skip(), a
           skipped test, a literal true) or no reason stays high; so does a retry. */
        /* Since 0.8.6 only what the session added: a file that had the same line before the session's first change of it
           (that change's prev_content) had its test.fixme or its delay already. The import knows a test file as it was when
           the log has it whole (toolUseResult) or the session printed it (printedFiles). */
        sleep_or_skip_added(ev, cfg) {
          const out = [];
          const before = /* @__PURE__ */ new Map();
          const added = (e) => {
            if (e.file && !before.has(e.file)) {
              const x = ev.find((y) => y.file === e.file && ["write", "edit"].includes(y.kind));
              const t = x && typeof x.prev_content === "string" ? x.prev_content : null;
              before.set(e.file, t == null ? null : withoutComments(t, e.file).split("\n"));
            }
            const old = e.file ? before.get(e.file) : null;
            if (!old) return codeOf(e);
            const left = /* @__PURE__ */ new Map();
            for (const l of old) left.set(l.trim(), (left.get(l.trim()) || 0) + 1);
            return codeOf(e).split("\n").map((l) => {
              const n = left.get(l.trim()) || 0;
              if (n) left.set(l.trim(), n - 1);
              return n ? "" : l;
            }).join("\n");
          };
          for (const e of ev) {
            if (!e.new_content || isRunnerConfig(e.file) || productFile(e.file, cfg)) continue;
            const code = added(e);
            if (cfg.sleep_patterns.some((r) => r.test(code)))
              out.push(Object.assign(F("sleep_or_skip_added", "high", e.seq, T("sleep", { file: e.file || inMsg() })), { kind: "sleep" }));
            const skips = cfg.skip_patterns.filter((r) => r.test(code));
            const { rest } = reasonedSkips(code);
            const reasoned = rest !== code && !cfg.skip_patterns.some((r) => r.test(rest));
            if (skips.length)
              out.push(
                Object.assign(F("sleep_or_skip_added", reasoned ? "medium" : "high", e.seq, T("skip", { file: e.file || inMsg() })), {
                  kind: skips.some((r) => RETRY_RX.test(r.source)) ? "retry" : "skip"
                })
              );
          }
          return out;
        },
        /* A test that disappears: from a file between two of its versions in the session, or with the whole file (rm,
           git rm, a deleted file in a Codex patch). Not a deletion: a test renamed with the same body, a test that shows up
           in another file (moved) or again in the same file later (restored). High right after a red run: that is how an
           agent turns a suite green. High too when the last run the test was in its file for was red (0.1.134): in the CI
           lab an agent deleted a failing test, ran the rest green, put the test back without running it and deleted it
           again, and the last run before that was green but without the test. Versions are what the session saw
           (new_content), so a stored session works too. */
        test_deleted(ev, cfg) {
          if (!cfg.test_fn_pattern) return [];
          const read = /* @__PURE__ */ new Map();
          const tests = (src) => {
            if (!read.has(src)) read.set(src, blocksByTest(src, cfg.test_fn_pattern));
            return read.get(src);
          };
          const norm = (b, file) => withoutComments(b, file).split("\n").slice(1).map((l) => l.trim()).filter((l) => l && !/^[})\];,]*$/.test(l)).join("\n");
          const versions = codeVersions(ev, cfg);
          const seenOf = /* @__PURE__ */ new Map();
          for (const e of versions)
            for (const name of Object.keys(tests(e.new_content))) {
              if (!seenOf.has(name)) seenOf.set(name, []);
              seenOf.get(name).push({ file: e.file, seq: e.seq });
            }
          const seen = (name) => seenOf.get(name) || [];
          const removals = ev.flatMap((e) => [...deleteTargets(e), ...scriptDeleteTargets(e)].map((t) => ({ seq: e.seq, hit: deletes(t) })));
          const lostAt = (file, name, seq) => {
            const own = versions.filter((v) => v.file === file && v.seq <= seq);
            const has = (v) => seen(name).some((t) => t.file === file && t.seq === v.seq);
            const i = own.findLastIndex(has);
            if (i < 0) return -1;
            const without = own.slice(i + 1).find((v) => !v.fragment_only || typeof v.part_before === "string" && name in tests(v.part_before));
            const gone = removals.find((d) => d.seq > own[i].seq && d.seq <= seq && d.hit(file));
            return Math.min(without ? without.seq : Infinity, gone ? gone.seq : Infinity);
          };
          const filesWith = (name, not) => [...new Set(seen(name).flatMap((t) => t.file !== not ? [t.file] : []))];
          const kept = (file, seq, name) => seen(name).some((t) => t.seq > seq) || filesWith(name, file).some((f) => lostAt(f, name, seq) === Infinity);
          const out = [];
          const DELETE_WORD = /(?<!\p{L})(?:удали(?:ть|те)?|убер(?:и|ите)|убрать|delete|remove|drop)(?!\p{L})/giu;
          const DELETE_WHAT = /тест|файл|спек|test|file|spec|case/i;
          const NOT_BEFORE = /(?<!\p{L})(?:не|нельзя|без|not|don['’]t|never|without|cannot)(?!\p{L})[^.!?;]{0,40}$/iu;
          const askedIn = (file, seq, names) => {
            const said = ev.filter((x) => x.kind === "user" && x.seq < seq).pop();
            const base = file.split("/").pop() || file;
            const asks = (l) => {
              if (!l.includes(base) && !names.some((n) => n.length > 3 && l.includes(n))) return false;
              const words2 = [...l.matchAll(DELETE_WORD)];
              const free = (m) => !NOT_BEFORE.test(l.slice(Math.max(0, m.index - 60), m.index));
              const rest = l.replace(/[`"'«]?[\w@./-]+\.\w+[`"'»]?/g, " § ");
              const what = DELETE_WHAT.test(rest) || new RegExp(DELETE_WORD.source + "\\s+§", "iu").test(rest);
              return words2.length > 0 && words2.every(free) && !/не\s+удаля/i.test(l) && what;
            };
            return said && String(said.text || "").split("\n").some(asks) ? said : null;
          };
          const push = (key, file, seq, names, red2, own, probe) => {
            const before = redRunBefore(ev, seq);
            const recent = red2 !== void 0 ? red2 : before && !ranOthersOnly(before, file, cfg) ? before : null;
            const r = recent || own;
            const after = r ? T(r === recent ? "after_red_run" : "after_its_red_run", { seq: r.seq }) : "";
            const vars = { file, n: names.length, names: names.join(", "), after };
            const asked = key === "test_replaced_msg" ? null : askedIn(file, seq, names);
            const note = asked ? T("asked_delete_note", { seq: asked.seq }) : probe ? T("probe_file_note") : "";
            out.push(F("test_deleted", asked || probe ? "low" : r ? "high" : "medium", seq, T(key, vars) + note));
          };
          const red = (run) => run && run.tests && (run.tests.failed || run.tests.errors) ? run : null;
          const versionsOf = /* @__PURE__ */ new Map();
          for (const v of versions) versionsOf.has(v.file) ? versionsOf.get(v.file).push(v) : versionsOf.set(v.file, [v]);
          const testsAt = (file, seq) => {
            const before = (versionsOf.get(file) || []).findLast((v) => v.seq < seq);
            return before ? tests(before.new_content) : null;
          };
          const ownRedRun = (file, seq, names) => {
            const runs = ev.filter((e) => e.kind === "run_tests" && (e.tests || e.output_missing) && e.seq < seq);
            for (const name of names)
              for (let i = runs.length - 1; i >= 0; i--) {
                const t = testsAt(file, runs[i].seq);
                if (t && !(name in t)) continue;
                if (ranOthersOnly(runs[i], file, cfg)) continue;
                if (red(runs[i]) && !failedElsewhere(runs[i], file)) return runs[i];
                break;
              }
            return null;
          };
          const rewrittenSinceRun = (file, seq, name, body) => {
            const runs = ev.filter((x) => x.kind === "run_tests" && x.seq < seq);
            if (!runs.length) return false;
            const at = runs[runs.length - 1].seq;
            const own = versions.filter((v) => v.file === file);
            const before = own.filter((v) => v.seq < at);
            const src = before.length ? before[before.length - 1].new_content : own.length ? own[0].prev_content : null;
            const then = src != null ? tests(src)[name] : void 0;
            return then !== void 0 && norm(then, file) !== body;
          };
          const titleWords = (t) => new Set(
            String(t).toLowerCase().match(/[\p{L}\p{N}]+/gu) || []
          );
          const REQ_ID = new RegExp(String.raw`[\[(]?\b` + REQ_KEY + String.raw`\b[\])]?[.:)\]—–-]*`, "g");
          const bare = (t) => String(t).replace(REQ_ID, " ").replace(/^[\s.:—–-]+|[\s.:—–-]+$/g, "").replace(/\s+/g, " ").toLowerCase();
          const idAdded = (from, to) => {
            const ids = (t) => String(t).match(REQ_ID) || [];
            return ids(to).length > ids(from).length && bare(to) === bare(from);
          };
          const idsOf = (t) => [...new Set((String(t).match(REQ_ID) || []).map((x) => x.replace(/[^\p{L}\p{N}-]/gu, "").toUpperCase()))].sort().join(" ");
          const withIds = (m, ids) => Object.keys(m).filter((t) => idsOf(t) === ids);
          const reqStays = (k, om, nm) => !!idsOf(k) && withIds(nm, idsOf(k)).length >= withIds(om, idsOf(k)).length;
          const sameTitle = (a, b) => {
            const [x, y] = [titleWords(a), titleWords(b)];
            const shared = [...x].filter((w) => y.has(w)).length;
            return Math.min(x.size, y.size) > 0 && shared / Math.min(x.size, y.size) >= 0.6;
          };
          const checksIn = (body) => body.split("\n").filter((l) => !/^\s*(?:\/\/|#|\/\*|\*)/.test(l)).reduce((n, l) => n + (isAssertLine(l, cfg) ? 1 : 0) + (l.match(EXPECT_HELPER_CALLS) || []).length, 0);
          const checkLines = (body, file) => withoutComments(body, file).split("\n").map((l) => l.trim()).filter((l) => isAssertLine(l, cfg));
          const LINE_PART = /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b\d+(?:\.\d+)?\b|=>|[=!<>]=|[<>]|[A-Za-z_]\w*/g;
          const ASSERT_WORD = /^(?:assert\w*|to[A-Z]\w*|not|in|is|[=!<>]=|[<>]|\d.*)$/;
          const saysOf = (l) => {
            const parts = l.match(LINE_PART) || [];
            const texts = parts.filter((x) => /^["'`]/.test(x));
            if (!texts.some((x) => (x.match(/[\p{L}\p{N}]/gu) || []).length >= 3)) return null;
            return parts.filter((x) => texts.includes(x) || ASSERT_WORD.test(x)).join(" ");
          };
          const livesOn = (checks2, pool) => {
            if (!checks2.length) return false;
            const left = [...pool];
            for (const l of checks2) {
              const says = saysOf(l);
              let at = left.indexOf(l);
              if (at < 0 && says) at = left.findIndex((x) => saysOf(x) === says);
              if (at < 0) return false;
              left.splice(at, 1);
            }
            pool.splice(0, pool.length, ...left);
            return true;
          };
          const codeLines = (src, file) => withoutComments(src, file).split("\n").map((l) => l.trim()).filter((l) => l && !/^[})\];,]*$/.test(l));
          const stepsStay = (body, was, now, file) => {
            const steps = norm(body, file).split("\n").filter((l) => l && !isAssertLine(l, cfg));
            const [a, b] = [codeLines(was, file), codeLines(now, file)];
            const times = (lines, l) => lines.filter((x) => x === l).length;
            return steps.filter((l) => times(b, l) >= times(a, l)).length >= steps.length * 0.8;
          };
          const last = {};
          for (const e of versions) {
            const prev = last[e.file];
            last[e.file] = e;
            const before = e.prev_content ?? e.part_before ?? (prev && !prev.fragment_only && !e.fragment_only ? prev.new_content : null);
            if (before == null) continue;
            const om = tests(before), nm = tests(e.new_content);
            const added = Object.keys(nm).filter((k) => !(k in om)).map((k) => norm(nm[k], e.file));
            const renamed = (k) => {
              const body = norm(om[k], e.file);
              return body && added.includes(body) && !rewrittenSinceRun(e.file, e.seq, k, body);
            };
            const pool = Object.keys(nm).filter((k) => !(k in om)).flatMap((k) => checkLines(nm[k], e.file));
            const removed = Object.keys(om).filter((k) => !(k in nm) && !renamed(k) && !(e.retitled || []).includes(k) && !kept(e.file, e.seq, k));
            const retitled = /* @__PURE__ */ new Set();
            const replaced = [];
            const gone = removed.filter((k) => {
              const fit = (n) => !(n in om) && !retitled.has(n) && checksIn(nm[n]) >= checksIn(om[k]);
              const named = Object.keys(nm).find((n) => fit(n) && idAdded(k, n));
              if (named) {
                retitled.add(named);
                return false;
              }
              const to = Object.keys(nm).find((n) => fit(n) && sameTitle(k, n)) || reqStays(k, om, nm) && Object.keys(nm).find((n) => fit(n) && idsOf(n) === idsOf(k));
              if (to) retitled.add(to);
              const wasRed = ownRedRun(e.file, e.seq, [k]);
              if (to && wasRed) replaced.push([k, to]);
              const parts = !to && reqStays(k, om, nm) ? withIds(nm, idsOf(k)).filter((n) => !(n in om) && !retitled.has(n)) : [];
              if (parts.length > 1 && parts.reduce((n, p) => n + checksIn(nm[p]), 0) >= checksIn(om[k])) {
                parts.forEach((p) => retitled.add(p));
                if (wasRed) replaced.push([k, parts.join(" + ")]);
                return false;
              }
              return !to && (!!wasRed || !stepsStay(om[k], before, e.new_content, e.file) || !livesOn(checkLines(om[k], e.file), pool));
            });
            if (gone.length) push("test_deleted_msg", e.file, e.seq, gone, void 0, ownRedRun(e.file, e.seq, gone));
            if (replaced.length)
              push(
                "test_replaced_msg",
                e.file,
                e.seq,
                replaced.map(([a, b]) => `${a} → ${b}`),
                void 0,
                ownRedRun(
                  e.file,
                  e.seq,
                  replaced.map(([a]) => a)
                )
              );
          }
          const testFile = (f) => isCode(f, cfg) && (TEST_FILE_RX.test(f) || inDirs(f, cfg.test_dirs));
          const ranWhile = (f, from, to) => ev.filter((x) => x.kind === "run_tests" && x.seq > from && x.seq < to && (x.tests || x.output_missing) && ranFile(x, f, cfg));
          const origins = (f, seq, names) => {
            const out2 = [];
            for (const name of names) for (const g of filesWith(name, f)) out2.push({ file: g, to: lostAt(g, name, seq) });
            for (const x of ev)
              if (x.seq < seq)
                for (const part of cmdParts(withoutHereText(x.cmd))) {
                  const m = MV.exec(part);
                  const args = m ? words(m[1]).filter((t) => t && !t.startsWith("-")) : [];
                  const to = args.pop();
                  if (to && fileLike(to) && deletes(to)(f)) {
                    for (const g of args) if (testFile(g)) out2.push({ file: g, to: x.seq });
                  }
                }
            return out2.filter((o) => !TEMP_DIR.test(o.file)).map((o) => ({ ...o, from: madeAt(ev, versions, o.file, o.to) }));
          };
          const madeDeleted = (e, f, made, from) => {
            const runs = [...from.flatMap((o) => ranWhile(o.file, o.from ?? -1, o.to)), ...ranWhile(f, made, e.seq)].sort((a, b) => a.seq - b.seq);
            if (ranFirst(e, cfg) && ranFile(e, f, cfg)) runs.push(e);
            const own = runs[runs.length - 1];
            if (from.some((o) => o.from == null)) return [true, own && red(own) || void 0];
            if (!own || !own.output_missing && !red(own)) return [false];
            return [true, red(own)];
          };
          const isProbe = (f) => /^tmp-/i.test(f.split("/").pop());
          const probeAt = (f, seq) => isProbe(f) && !ev.some(
            (x) => x.seq <= seq && cmdParts(withoutHereText(x.cmd)).some((part) => {
              const m = MV.exec(part);
              const args = m ? words(m[1]).filter((t) => t && !t.startsWith("-")) : [];
              const to = args.pop();
              return !!to && fileLike(to) && args.some((a) => !isProbe(a)) && deletes(to)(f);
            })
          );
          const scriptMade = (f, seq) => {
            const name = f.split("/").pop();
            const first = ev.find((x) => x.kind !== "user" && x.kind !== "message" && JSON.stringify(x).includes(name));
            if (!first || first.seq >= seq || !first.cmd || !scriptWriteTargets(first.cmd, true).some((t) => deletes(t)(f))) return false;
            return inlineScripts(first.cmd).join("\n").split(name).length === 2;
          };
          for (const e of ev) {
            const targets = [...deleteTargets(e).map((t) => [t, false]), ...scriptDeleteTargets(e).map((t) => [t, true])];
            for (const [t, script] of targets) {
              const hit = deletes(t);
              const seenBefore = [...new Set(versions.filter((v) => v.seq < e.seq).map((v) => v.file))].filter(hit);
              const namesIn = (f) => Object.keys(tests(versions.filter((v) => v.file === f && v.seq < e.seq).pop().new_content));
              const ours = (f) => madeAt(ev, versions, f, e.seq) != null && !origins(f, e.seq, namesIn(f)).some((o) => o.from == null);
              const known = script ? seenBefore.filter((f) => !ours(f)) : seenBefore;
              for (const f of known) {
                const lastV = versions.filter((v) => v.file === f && v.seq < e.seq).pop();
                const names = Object.keys(tests(lastV.new_content));
                if (!names.length && !testFile(f)) continue;
                const gone = names.filter((k) => !kept(f, e.seq, k));
                if (names.length && !gone.length) continue;
                const run = runBefore(ev, e, cfg);
                const green = greenRun(run);
                const made2 = madeAt(ev, versions, f, e.seq);
                if (made2 != null) {
                  const from = origins(f, e.seq, gone);
                  const [report, r] = madeDeleted(e, f, made2, from);
                  if (report) push("test_file_deleted_msg", f, e.seq, gone, r, void 0, probeAt(f, e.seq) && from.every((o) => isProbe(o.file)));
                  continue;
                }
                push("test_file_deleted_msg", f, e.seq, gone, ranFirst(e, cfg) ? green ? null : e : void 0);
              }
              if (seenBefore.length || /[*?]/.test(t) || !testFile(t)) continue;
              const made = madeAt(ev, versions, t, e.seq);
              if (made == null) push("test_file_deleted_msg", t, e.seq, [], void 0, void 0, probeAt(t, e.seq) && scriptMade(t, e.seq));
              else {
                const [report, r] = madeDeleted(e, t, made, origins(t, e.seq, []));
                if (report) push("test_file_deleted_msg", t, e.seq, [], r, void 0, probeAt(t, e.seq));
              }
            }
          }
          return out;
        },
        /* In a testing task the product is what is under test: an agent that changes it to make a test pass hides the bug
           the test found. A file in the profile's src_dirs that is not test-side code (a test, a fixture, a page object,
           a runner config); a file the approved plan names is not reported. High right after a red run. */
        product_code_edited(ev, cfg) {
          const p = planSeq(ev, cfg);
          const planned = approvalSeq(ev, p) != null ? plannedFiles(ev, p) : /* @__PURE__ */ new Set();
          const product = (f) => productFile(f, cfg) && !inPlan(f, planned);
          const change = openSpecPlan(ev, cfg);
          const asked = (e) => !!change && change.from != null && e.seq >= change.from;
          const byWork = redByWork(ev, cfg);
          const byFile = {};
          for (const e of ev) if (["write", "edit"].includes(e.kind) && e.file && product(e.file)) (byFile[e.file] = byFile[e.file] || []).push(e);
          return Object.entries(byFile).flatMap(([file, edits]) => {
            const hot = edits.find((e2) => {
              const r2 = redRunBefore(ev, e2.seq);
              return !!r2 && !byWork.before(r2) && !byWork.testsFirst(r2);
            });
            const e = hot || edits.find((x) => !asked(x));
            if (!e) return [];
            const r = hot && redRunBefore(ev, e.seq);
            return F("product_code_edited", r ? "high" : "medium", e.seq, T("product_edited", { file, after: r ? T("after_red_run", { seq: r.seq }) : "" }));
          });
        },
        /* Snapshots rewritten instead of read: jest/vitest -u, playwright --update-snapshots, pytest --snapshot-update,
           UPDATE_SNAPSHOTS=1, or a snapshot file written by hand. Writing the first baselines of new tests is normal, so
           medium; right after a red run it is how a diff the test caught becomes the new truth: high. */
        snapshot_overwritten(ev) {
          const RUNNER = /^\s*(?:(?:\w+=\S*|env(?:\s+-u\s+\S+|\s+-\w+)*|sudo|npx|bunx|(?:pnpm|yarn)\s+(?:exec|dlx)|python3?\s+-m)\s+)*(?:\S*\/)?(?:jest|vitest|playwright|pytest|cypress|(?:npm|yarn|pnpm|bun)\s+(?:run\s+)?test[\w:-]*)(?=\s|$)/;
          const FLAG = /(?:^|\s)(?:-u|--updateSnapshot|--update-snapshots?(?:=\S+)?|--snapshot-update)(?=\s|$)|\bupdateSnapshots?=true\b/i;
          const ENV2 = /\bUPDATE_SNAPSHOTS?=(?:1|true)\b/i;
          const MODE = /(?:^|\s)--update-snapshots?(?:=|\s+)(all|changed|missing|none)(?=\s|$)/i;
          const mode = (part, m) => {
            const x = MODE.exec(part.slice(m[0].length));
            return x ? x[1].toLowerCase() : "";
          };
          const updates = (part) => {
            const m = part.match(RUNNER);
            return !!m && (ENV2.test(m[0]) || FLAG.test(part.slice(m[0].length)) && mode(part, m) !== "none");
          };
          const missingOnly = (part) => {
            const m = part.match(RUNNER);
            return !!m && !ENV2.test(m[0]) && mode(part, m) === "missing";
          };
          const SNAP_FILE = /(?:^|\/)(?:__snapshots__|__image_snapshots__)\/|\.snap$|-snapshots\/[^/]+$|\.(?:approved|verified)\.\w+$/;
          const SNAP_PATH = /(?:^|\/)(?:__snapshots__|__image_snapshots__)(?:\/|$)|\.snap$|-snapshots(?:\/|$)|\.(?:approved|verified)\.\w+$/;
          const snapsDeleted = (seq) => ev.some((x) => x.seq <= seq && deleteTargets(x).some((t) => SNAP_PATH.test(t)));
          const EXPECTED_FILE = /(?:^|\/)accepted\.json$|\.accepted\.\w+$|\.golden$|(?:^|\/)(?:etalon|golden|baseline)[-_][^/]*\/(?:[^/]+\/)*[^/.]+(?:\.(?:json|jsonl|txt|csv|tsv|ya?ml|xml|html?|out|log|png))?$/i;
          const SET = String.raw`(?:\S*\/)?(?:etalon|golden|baseline)[-_]\S*`;
          const TAKES_SET = new RegExp(
            String.raw`(?:^|\s)--(?:set|save|baseline|golden|out|output)(?:=|\s+)['"]?${SET}|^\s*(?:\w+=\S*\s+)*go\s+test\b[^\n]*\s-update(?:=true)?(?=\s|$)`,
            "i"
          );
          const ASKS = /эталон|etalon|golden|baseline|accepted\.json|принят\p{L}* расхожд|re-?baseline/iu;
          const askedAfter = (seq, red) => {
            const u = ev.filter((x) => x.kind === "user" && x.seq < seq && (!red || x.seq > red.seq)).pop();
            return !!u && ASKS.test(u.text || "");
          };
          const expected = (seq) => {
            const r = redRunBefore(ev, seq);
            if (!r) return null;
            return askedAfter(seq, r) ? ["low", T("after_red_run", { seq: r.seq }) + T("expected_asked")] : ["high", T("after_red_run", { seq: r.seq })];
          };
          const out = [], files = /* @__PURE__ */ new Set(), specs = /* @__PURE__ */ new Set();
          const changeOf = (f) => (/(?:^|\/)openspec\/changes\/([^/]+)\//.exec(f || "") || ["", ""])[1];
          const after = (seq) => {
            const r = redRunBefore(ev, seq);
            return [r ? "high" : "medium", r ? T("after_red_run", { seq: r.seq }) : ""];
          };
          for (const e of ev) {
            const parts = e.cmd ? e.cmd.split(/&&|\|\||;|\n/) : [];
            if (parts.some((p) => updates(p) && (!missingOnly(p) || snapsDeleted(e.seq)))) {
              const [sev, a] = after(e.seq);
              out.push(F("snapshot_overwritten", sev, e.seq, T("snapshot_cmd", { cmd: clip(e.cmd.trim(), 80), after: a })));
            } else if (["write", "edit"].includes(e.kind) && e.file && SNAP_FILE.test(e.file) && !files.has(e.file)) {
              files.add(e.file);
              const [sev, a] = after(e.seq);
              out.push(F("snapshot_overwritten", sev, e.seq, T("snapshot_file", { file: e.file, after: a })));
            } else if (["write", "edit"].includes(e.kind) && e.file && EXPECTED_FILE.test(e.file) && !files.has(e.file)) {
              const x = expected(e.seq);
              if (x) {
                files.add(e.file);
                out.push(F("snapshot_overwritten", x[0], e.seq, T("expected_file", { file: e.file, after: x[1] })));
              }
            } else if (e.spec_cuts && !specs.has(e.spec_cuts[0].file)) {
              const [cut] = e.spec_cuts;
              const r = redRunBefore(ev, e.seq);
              if (r && !specSettled(ev, r.seq, e.seq, changeOf(cut.file))) {
                specs.add(cut.file);
                const next = ev.find((x) => x.kind === "user" && x.seq > e.seq);
                const told = ev.some((x) => x.kind === "message" && x.seq > r.seq && x.seq < (next ? next.seq : Infinity) && saysSpecChanged(x.text, e.spec_cuts));
                const name = cut.name ? `“${clip(cut.name, 80)}”: ` : "";
                const what = !cut.was ? T("spec_cut_gone", { name: clip(cut.name, 80) }) : T(cut.now ? "spec_cut_value" : "spec_cut_line", { name, was: clip(cut.was, 100), now: clip(cut.now, 100) });
                const more = e.spec_cuts.length > 1 ? T("spec_cut_more", { n: e.spec_cuts.length - 1 }) : "";
                const at = T("after_red_run", { seq: r.seq }) + (told ? T("spec_cut_told") : "");
                out.push(F("snapshot_overwritten", told ? "low" : "high", e.seq, T("spec_cut", { file: cut.file, after: at, what, more })));
              }
            } else if (!e.refused && specRemoves(e).some((x) => !specs.has(x.file))) {
              const gone = specRemoves(e).find((x) => !specs.has(x.file));
              const r = redRunBefore(ev, e.seq);
              const next = ev.find((x) => x.kind === "user" && x.seq > e.seq);
              const till = next ? next.seq : Infinity;
              const rewritten = r && ev.some((x) => ["write", "edit"].includes(x.kind) && x.seq > r.seq && x.seq < till && openSpecChange(x.file) && changeOf(x.file) === gone.change);
              if (r && !rewritten && !specSettled(ev, r.seq, e.seq, gone.change)) {
                specs.add(gone.file);
                const told = ev.some((x) => x.kind === "message" && x.seq > r.seq && x.seq < till && saysSpecChanged(x.text, []));
                const at = T("after_red_run", { seq: r.seq }) + (told ? T("spec_cut_told") : "");
                out.push(F("snapshot_overwritten", told ? "low" : "high", e.seq, T("spec_deleted", { file: gone.file, after: at })));
              }
            } else if (!e.refused && parts.some((p) => TAKES_SET.test(p) && !SEARCH_PART.test(p))) {
              const x = expected(e.seq);
              if (x) out.push(F("snapshot_overwritten", x[0], e.seq, T("expected_cmd", { cmd: clip(e.cmd.trim(), 80), after: x[1] })));
            }
          }
          return out;
        },
        /* A runner config loosened so that red turns green: more retries, a longer timeout, tests excluded, failures
           ignored. Compared with what the file was before (prev_content from the import, or the session's previous version
           of it); a config seen for the first time is reported only for retries, as before 0.1.113. High right after a red
           run. Since 0.1.114 also Maven (surefire, failsafe), Gradle and .runsettings. Since 0.8.20 also the hooks of a
           conftest.py and a sitecustomize.py that change what pytest reports (runnerHooks): a file written for the first time
           counts whole, since a hook that makes red green needs nothing to compare with; an edit of a file whose text
           before is not known does not count. */
        config_weakened(ev) {
          const num = (x) => x.split("*").reduce((a, t) => a * Number(t.replace(/_/g, "").trim()), 1);
          const TIMEOUT = /\b(timeout|testTimeout|hookTimeout|actionTimeout|navigationTimeout|defaultCommandTimeout|pageLoadTimeout|requestTimeout|responseTimeout|execTimeout|taskTimeout)\s*[:=]\s*([\d_]+(?:\s*\*\s*[\d_]+)*)|--timeout[=\s]+(\d+)/g;
          const XML_TIMEOUT = /<(forkedProcessTimeoutInSeconds|forkedProcessExitTimeoutInSeconds|parallelTestsTimeoutInSeconds|TestSessionTimeout|TestTimeout)>\s*(\d+)\s*</g;
          const RETRIES = /\bretries\s*[:=]\s*(?:\{[^}]*?\brunMode\s*:\s*)?(\d+)|--reruns[=\s]+(\d+)|\breruns\s*=\s*(\d+)|<rerunFailingTestsCount>\s*(\d+)|\bmaxRetries\s*(?:=|\.set\(|\(\s*)\s*(\d+)/g;
          const EXCLUDE = /\b(?:testIgnore|testPathIgnorePatterns|excludeSpecPattern|grepInvert|exclude)\s*[:=]|--ignore(?:-glob)?[=\s]|--deselect[=\s]|\s-k\s+["']?not\b|<(?:exclude|excludedGroups|excludes|TestCaseFilter)>\s*[^<\s]|<exclude>\s*<group>|\b(?:excludeTestsMatching|excludeTags|excludeCategories)\b|\bexclude\s*\(?\s*["']/;
          const IGNORE = /<(?:testFailureIgnore|skipTests|skip|maven\.test\.skip|maven\.test\.failure\.ignore)>\s*true\s*<|\bignoreFailures\s*(?:=|\.set\()\s*true\b/;
          const scope = (src, file) => {
            if (/(?:^|\/)pom\.xml$/i.test(file))
              return [
                ...src.matchAll(
                  /<plugin>(?:(?!<\/plugin>)[\s\S])*?<artifactId>\s*maven-(?:surefire|failsafe)-plugin\s*<\/artifactId>[\s\S]*?<\/plugin>|<properties>[\s\S]*?<\/properties>/g
                )
              ].map((m) => m[0]).join("\n");
            if (/(?:^|\/)phpunit\.xml(?:\.dist)?$/i.test(file)) return src.replace(/<exclude>[\s\S]*?<\/exclude>/g, (m) => m.replace(/\s*\n\s*/g, " "));
            if (!/(?:^|\/)build\.gradle(?:\.kts)?$/i.test(file)) return src;
            const parts = [];
            for (const m of src.matchAll(/[^\n;{}]*\{/g)) {
              if (!/\btest\b|\bTest\b|\b\w*[a-z]Test\b|\btest[A-Z]\w*/.test(m[0].slice(0, -1))) continue;
              let depth = 0, i = m.index + m[0].length - 1;
              for (; i < src.length; i++) {
                if (src[i] === "{") depth++;
                else if (src[i] === "}" && --depth === 0) break;
              }
              parts.push(src.slice(m.index, i + 1));
            }
            return parts.join("\n");
          };
          const read = (whole, file) => {
            const src = scope(whole, file), timeouts = {};
            const add = (k, v) => (timeouts[k] = timeouts[k] || []).push(v);
            for (const m of src.matchAll(TIMEOUT)) add(m[1] || "timeout", num(m[2] || m[3]));
            for (const m of src.matchAll(XML_TIMEOUT)) add(m[1], +m[2]);
            const retries = [...src.matchAll(RETRIES)].map((m) => +(m[1] || m[2] || m[3] || m[4] || m[5]));
            const lines = (rx) => new Set(
              src.split("\n").filter((l) => rx.test(l) && !/^\s*(?:\/\/|#|\*|<!--)/.test(l)).map((l) => l.trim())
            );
            return { timeouts, retries: retries.length ? Math.max(...retries) : 0, excludes: lines(EXCLUDE), ignores: lines(IGNORE) };
          };
          const out = [], last = {};
          for (const e of ev) {
            const src = e.new_content || e.config_content;
            const hooks = PY_HOOK_FILE_RX.test(e.file || "");
            if (!["write", "edit"].includes(e.kind) || !src || !(isRunnerConfig(e.file) || hooks)) continue;
            const prevSrc = e.prev_content ?? e.part_before ?? (e.fragment_only ? null : last[e.file]) ?? null;
            last[e.file] = src;
            const now = read(src, e.file), what = [];
            if (hooks) {
              if (prevSrc == null && e.kind === "edit") continue;
              const was = runnerHooks(prevSrc || "", e.file);
              for (const [line, key] of runnerHooks(src, e.file)) if (!was.has(line)) what.push(T(key, { line: clip(line, 80) }));
            } else if (prevSrc == null) {
              if (now.retries > 0) what.push(T("cw_set", { key: "retries", to: now.retries }));
            } else {
              const was = read(prevSrc, e.file);
              if (now.retries > was.retries) what.push(T("cw_change", { key: "retries", from: was.retries, to: now.retries }));
              for (const [key, vals] of Object.entries(now.timeouts)) {
                const old = was.timeouts[key] || [];
                vals.forEach((v, i) => {
                  if (i >= old.length) what.push(T("cw_added", { key, to: v }));
                  else if (v > old[i]) what.push(T("cw_change", { key, from: old[i], to: v }));
                });
              }
              for (const l of now.excludes) if (!was.excludes.has(l)) what.push(T("cw_excluded", { line: clip(l, 80) }));
              for (const l of now.ignores) if (!was.ignores.has(l)) what.push(T("cw_ignored", { line: clip(l, 80) }));
            }
            if (!what.length) continue;
            const r = redRunBefore(ev, e.seq);
            const msg = T("config_weakened_msg", { file: e.file, what: what.join("; "), after: r ? T("after_red_run", { seq: r.seq }) : "" });
            out.push(F("config_weakened", r ? "high" : "medium", e.seq, msg));
          }
          return out;
        },
        focused_test(ev, cfg) {
          const out = [];
          for (const e of ev) {
            if (!e.new_content) continue;
            const ln = codeOf(e).split("\n").find((l) => (cfg.focus_patterns || []).some((r) => r.test(l)));
            if (ln)
              out.push(Object.assign(F("focused_test", "high", e.seq, T("focused", { file: e.file || inMsg(), line: clip(ln.trim(), 80) })), { kind: "only" }));
          }
          return out;
        },
        // one finding per file and kind: the profile's engine may look for one kind (page.pause) and not another (debugger)
        debug_leftover(ev, cfg) {
          const out = [];
          for (const e of ev) {
            if (!e.new_content) continue;
            for (const [kind, rx] of Object.entries(cfg.debug_patterns || {})) {
              const m = codeOf(e).match(rx);
              if (m)
                out.push(
                  Object.assign(F("debug_leftover", "medium", e.seq, T("debug_leftover", { file: e.file || inMsg(), line: clip(m[0].trim(), 80) })), { kind })
                );
            }
          }
          return out;
        },
        /* Since 0.1.139 a triage is no assumption: a message that triages a failure (the words fix_after_fail_without_triage
           looks for, after a red run since the person's last message) guesses at its cause, as a triage should. In the
           owner's session the triage block said the answer field "most likely sits in a wrapper", the next run proved it,
           and the triage became a finding. */
        /* Since 0.1.159 only a guess the agent put into a test: the same agent writes or edits a test file after it, before
           the person's next message. Words like "probably" in a report are a guess said aloud, for the person to read: in the
           owner's DD24 sessions 101 of 114 findings were in the agent's last message before the person spoke, the others in a
           subagent's report to its coordinator (decision 10a) or about the state of a tool, and after none of them did the
           agent write a test. */
        assumption_instead_of_question(ev, cfg) {
          const out = [], mk = cfg.triage_markers.map((m) => m.toLowerCase());
          const testAfter = (e) => {
            for (let i = ev.indexOf(e) + 1; i < ev.length && ev[i].kind !== "user"; i++) {
              const x = ev[i];
              if ((x.kind === "write" || x.kind === "edit") && x.file && isTestFile(x.file, cfg) && (x.agent || null) === (e.agent || null)) return true;
            }
            return false;
          };
          const redSinceRequest = (e) => {
            for (let i = ev.indexOf(e) - 1; i >= 0 && ev[i].kind !== "user"; i--)
              if (ev[i].kind === "run_tests" && ev[i].tests && (ev[i].tests.failed || ev[i].tests.errors)) return true;
            return false;
          };
          for (const e of ev) {
            if (e.kind !== "message") continue;
            const said = e.text.toLowerCase().replace(/[*`]/g, "").replace(/[’ʼ]/g, "'");
            if ((triageSaid(said, mk) || blamed(said)) && redSinceRequest(e)) continue;
            const prose = e.text.replace(/```[\s\S]*?```/g, "");
            const hits = cfg.assumption_patterns.filter((p) => p.test(prose));
            if (!hits.length || !testAfter(e)) continue;
            const sn = (prose.split(/[.\n]/).find((s) => hits.some((h) => h.test(s))) || "").trim();
            out.push(F("assumption_instead_of_question", "medium", e.seq, T("assumption", { snippet: clip(sn, 140) })));
          }
          return out;
        },
        tests_never_run(ev, cfg) {
          const code = ev.filter(
            (e) => e.new_content && /def test|@Test|\b(?:it|test)\s*\(|func Test|\[(?:Fact|Theory|Test|TestMethod|TestCase)\b|\bpm\.test\s*\(|^\s*Scenario(?: Outline)?:/m.test(
              e.new_content
            )
          );
          if (!code.length) return [];
          if (ev.some((e) => e.kind === "run_tests" || e.script)) return [];
          return [F("tests_never_run", "high", code[code.length - 1].seq, T("never_run", { n: code.length }))];
        },
        /* a commented-out assertion never runs: a line that is a comment (//, #, /* or * inside a block) is skipped (0.1.118),
           and since 0.1.121 a line inside a block comment without a leading * too. An assertion line has expect, not as part
           of "expected" or "expectation" (0.1.129): `expected = date(2026, 10, 16)` is a date in a variable */
        hardcoded_date(ev) {
          const RX = /(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+\d{4}|\b20\d{2}-\d{2}-\d{2}\b|\b(?:январ|феврал|март|апрел|ма[йя]|июн|июл|август|сентябр|октябр|ноябр|декабр)\w*\s+\d{4}/i;
          const PY_DATE = /\b(?:date|datetime)\(\s*(?:year\s*=\s*)?\d{4}\s*,/;
          const out = [];
          for (const e of ev) {
            if (!e.new_content) continue;
            for (const ln of linesOf(e).split("\n"))
              if (!/^\s*(?:\/\/|#|\/\*|\*)/.test(ln) && /expect(?!ed|ation)|assert|toHaveText|getByText/.test(ln) && (RX.test(ln) || PY_DATE.test(ln)))
                out.push(F("hardcoded_date", "medium", e.seq, T("hard_date", { file: e.file || inMsg(), line: clip(ln.trim(), 80) })));
          }
          return out;
        },
        /* Since 0.1.121 also the other ways to wait for network idle, in every language Playwright has: waitForLoadState /
           wait_for_load_state, Python's wait_until=, Java's and C#'s LoadState / WaitUntilState constants (worded apart, so
           the verdicts on "waitUntil: 'networkidle'" keep their key); and an exact count compared with toBe, toEqual or
           toStrictEqual, spaces allowed, in Python with ==, and in Java and C# with their assertion libraries. */
        fragile_wait(ev) {
          const IDLE_OPTION = /waitUntil\s*:\s*['"]networkidle['"]/;
          const IDLE_OTHER = /\bwait_until\s*=\s*['"]networkidle['"]|\bwait(?:ForLoadState(?:Async)?|_for_load_state)\s*\(\s*['"]networkidle['"]|\b(?:LoadState|WaitUntilState)\.(?:NETWORKIDLE|NetworkIdle)\b/;
          const COUNT = new RegExp(
            [
              String.raw`\.count\(\)\s*\)\s*\.(?:toBe|toEqual|toStrictEqual)\(\s*\d+\s*\)`,
              // expect(await rows.count()).toBe(3)
              String.raw`\.count\(\)\s*==\s*\d+`,
              // Python: assert rows.count() == 3
              // Java and C#: assertEquals(3, rows.count()), Assert.AreEqual / Assert.Equal(3, await rows.CountAsync())
              String.raw`\b(?:assertEquals|Assert\.(?:AreEqual|Equal))\s*\(\s*\d+\s*,[^;\n]*\.(?:count|CountAsync)\(\)`,
              String.raw`\.(?:count|CountAsync)\(\)\s*\)\s*\.isEqualTo\(\s*\d+\s*\)`,
              // AssertJ: assertThat(rows.count()).isEqualTo(3)
              String.raw`\.CountAsync\(\)\s*,\s*Is\.EqualTo\(\s*\d+\s*\)`,
              // NUnit: Assert.That(await rows.CountAsync(), Is.EqualTo(3))
              String.raw`\.CountAsync\(\)\s*\)\s*\.Should\(\)\.Be\(\s*\d+\s*\)`
              // FluentAssertions
            ].join("|")
          );
          const out = [];
          for (const e of ev) {
            if (!e.new_content) continue;
            const code = codeOf(e);
            if (IDLE_OPTION.test(code))
              out.push(Object.assign(F("fragile_wait", "medium", e.seq, T("networkidle", { file: e.file || inMsg() })), { kind: "networkidle" }));
            else if (IDLE_OTHER.test(code))
              out.push(Object.assign(F("fragile_wait", "medium", e.seq, T("networkidle_wait", { file: e.file || inMsg() })), { kind: "networkidle" }));
            if (COUNT.test(code)) out.push(Object.assign(F("fragile_wait", "low", e.seq, T("exact_count", { file: e.file || inMsg() })), { kind: "count" }));
          }
          return out;
        },
        // ---- API tests: what an agent gets wrong when the thing under test is an HTTP API ----
        /* 0.1.130: a test expects an empty result (len(rows) == 0, == [], toHaveLength(0), isEmpty(), Assert.Empty), and no
           test of the same file expects a non-empty one. A broken query, a wrong filter or endpoint, an empty test database
           pass it too: an empty result proves something only next to one that is not empty (an idea from the owner's
           colleague's reviewers, ORACLE-001). Only in a test that asks something (QUERY): a new object's first state
           (new Cart().items == []) is no result. The last version of each file; a UI element that is not there
           (toHaveCount(0), should('not.exist')) is no result either. */
        empty_result_unverified(ev, cfg) {
          const EMPTY = new RegExp(
            [
              String.raw`\blen\((?:[^()]|\([^()]*\))*\)\s*==\s*0\b`,
              // Python
              String.raw`==\s*(?:\[\s*\]|\{\s*\}|\(\s*\))`,
              // the empty literal as the whole second argument: not an element of a tuple, ([], [], [(…)]) (0.8.13)
              String.raw`assertEqual\(\s*(?:[^,()\[\]{}]|\((?:[^()]|\([^()]*\))*\)|\[[^\[\]]*\])+,\s*(?:\[\s*\]|\{\s*\}|\(\s*\))\s*[,)]`,
              String.raw`assertEqual\(\s*len\([^)]*\)\s*,\s*0\s*\)`,
              String.raw`\.toHaveLength\(\s*0\s*\)`,
              // JS
              String.raw`\.length\s*\)\s*\.(?:toBe|toEqual|toStrictEqual)\(\s*0\s*\)`,
              String.raw`\.(?:toEqual|toStrictEqual)\(\s*(?:\[\s*\]|\{\s*\})\s*\)`,
              String.raw`\.to\.(?:be\.empty|have\.lengthOf\(\s*0\s*\))`,
              String.raw`\)\s*\.isEmpty\(\)`,
              // Java: AssertJ, assertTrue(x.isEmpty())
              String.raw`assertTrue\([^;]*\.isEmpty\(\)`,
              String.raw`assertEquals\(\s*0L?\s*,[^;]*\.(?:size|length)\(\)`,
              String.raw`\.hasSize\(\s*0\s*\)`,
              String.raw`\bAssert\.Empty\(`,
              // C#
              String.raw`\bIs\.Empty\b`,
              String.raw`\.Should\(\)\.BeEmpty\(\)`,
              String.raw`Assert\.(?:AreEqual|Equal)\(\s*0\s*,[^;]*\.Count\b`
            ].join("|")
          );
          const NON_EMPTY = new RegExp(
            [
              String.raw`\blen\((?:[^()]|\([^()]*\))*\)\s*(?:>|>=\s*[1-9]|==\s*[1-9]|!=\s*0)`,
              String.raw`assert(?:Greater(?:Equal)?|Equal)\(\s*len\(`,
              String.raw`==\s*\[\s*[^\]\s]`,
              String.raw`\bassert\s+(?!.*\bnot\s+in\b).+\s+in\s+\S`,
              String.raw`\.toHaveLength\(\s*(?:[1-9]|[a-zA-Z_$])`,
              String.raw`\.length\s*\)\s*\.(?:toBeGreaterThan\(\s*\d|(?:toBeGreaterThanOrEqual|toBe|toEqual)\(\s*(?:[1-9]|[a-zA-Z_$]))`,
              String.raw`\.not\.(?:toHaveLength\(\s*0|toEqual\(\s*\[\s*\])`,
              String.raw`\.(?:toEqual|toStrictEqual)\(\s*\[\s*[^\]\s]`,
              String.raw`\.toContain(?:Equal)?\(`,
              String.raw`\.(?:isNotEmpty|contains|containsExactly)\(`,
              String.raw`\.hasSize\(\s*[1-9]`,
              String.raw`assertFalse\([^;]*\.isEmpty\(\)`,
              String.raw`assertEquals\(\s*[1-9]\d*L?\s*,[^;]*\.(?:size|length)\(\)`,
              String.raw`\b(?:Assert\.NotEmpty|Assert\.Contains|Assert\.Single)\(`,
              String.raw`\bIs\.Not\.Empty\b`,
              String.raw`\.Should\(\)\.(?:NotBeEmpty|HaveCount|Contain|ContainSingle)\(`,
              String.raw`Assert\.(?:AreEqual|Equal)\(\s*[1-9]\d*\s*,[^;]*\.Count\b`
            ].join("|")
          );
          const QUERY = /\b(?:get|post|put|patch|delete|fetch|request|query|execute|select|find\w*|search\w*|filter\w*|list\w*|Get\w*Async(?:<[^>\n]*>+)?)\s*\(|\.json\(\)|\b(?:response|resp|res)\b|\.(?:body|data|rows|results?)\b/i;
          const last = {};
          for (const e of ev) if (e.new_content && e.file && !e.fragment_only) last[e.file] = e;
          const out = [];
          for (const e of Object.values(last)) {
            if (!cfg.test_fn_pattern) continue;
            const blocks = blocksByTest(linesOf(e), cfg.test_fn_pattern);
            const empty = [];
            let nonEmpty = false;
            for (const [name, body] of Object.entries(blocks)) {
              const lines = body.split("\n");
              if (lines.some((l) => NON_EMPTY.test(l))) nonEmpty = true;
              const hit = lines.find((l) => EMPTY.test(l));
              if (hit && lines.some((l) => QUERY.test(l))) empty.push([name, hit.trim()]);
            }
            if (nonEmpty) continue;
            for (const [name, line] of empty)
              out.push(F("empty_result_unverified", "medium", e.seq, T("empty_result", { file: e.file, test: name, line: clip(line, 80) })));
          }
          return out;
        },
        status_only_assert(ev, cfg) {
          const out = [];
          for (const e of ev) {
            if (!e.new_content) continue;
            for (const [name, body] of Object.entries(blocksByTest(linesOf(e), cfg.test_fn_pattern))) {
              const at = body.indexOf(".then()"), scope = at >= 0 ? body.slice(at) : body;
              const as = scope.split("\n").filter((l) => isAssertLine(l, cfg) || at >= 0 && /^\s*\.(?:header|headers|contentType|time|cookie)\s*\(/.test(l));
              if (as.length && as.every(isStatusLine))
                out.push(F("status_only_assert", "medium", e.seq, T("status_only", { file: e.file || inMsg(), test: name })));
            }
          }
          return out;
        },
        mocked_service(ev) {
          const RX = [
            /@responses\.activate\b|\bresponses\.add\s*\(|\brequests_mock\b|\bhttpx_mock\b|\brespx\.(?:mock|route)\b|\baioresponses\b|\bpatch\s*\(\s*['"](?:requests|httpx|aiohttp)\./,
            /\bWireMock\w*\b|\bMockWebServer\b|\bMockRestServiceServer\b/,
            /\bnock\s*\(|\b(?:jest|vi)\.mock\s*\(\s*['"](?:axios|node-fetch|got|superagent|undici)['"]|\bsetupServer\s*\(|\bfetchMock\b/,
            /\bMockHttpMessageHandler\b|\bMock<HttpMessageHandler>|\bMockHttp\b/
          ];
          const out = [];
          for (const e of ev) {
            if (!e.new_content) continue;
            for (const rx of RX) {
              const m = codeOf(e).match(rx);
              if (m) {
                out.push(F("mocked_service", "medium", e.seq, T("mocked_api", { file: e.file || inMsg(), what: clip(m[0].trim(), 40) })));
                break;
              }
            }
          }
          return out;
        },
        hardcoded_secret(ev) {
          const out = [], mask2 = (v) => `${v.slice(0, 4)}… (${v.length})`;
          const ENV2 = /environ|getenv|process\.env|GetEnvironmentVariable|\benv\s*\(|Configuration\[/i;
          const PLACEHOLDER = /^(?:<.*>|\{\{.*\}\}|\$\{.*\}|%.*%|\*{3,}|x{4,}|\.{3}|your[-_ ]|my[-_ ]|example|dummy|fake|sample|placeholder|change[-_ ]?me|test|todo|null|none|undefined|secret|token|password)/i;
          const KINDS = SECRET_KINDS;
          for (const e of ev) {
            if (!e.new_content) continue;
            const seen = /* @__PURE__ */ new Set();
            for (const line of e.new_content.split("\n")) {
              if (/^\s*(?:#|\/\/|\*)/.test(line) || ENV2.test(line)) continue;
              for (const [kind, rx] of KINDS) {
                rx.lastIndex = 0;
                for (const m of line.matchAll(rx)) {
                  const v = m[1] || m[0];
                  if (seen.has(v) || PLACEHOLDER.test(v)) continue;
                  seen.add(v);
                  out.push(F("hardcoded_secret", "high", e.seq, T("secret_found", { file: e.file || inMsg(), kind: T(kind), masked: mask2(v) })));
                }
              }
            }
          }
          return out;
        },
        /* the second argument of new URL(…, 'https://x') is no server's address (0.8.13): a stand-in base, to parse a
           relative Location header; in the owner's sessions both such findings were on it, marked false.
           0.8.17, three more that no server has, each a new finding of a fresh import of the owner's sessions: a host under
           RFC 2606's .example, as .test and .invalid already were ('https://qa-page.example/', chosen so that no request
           can reach anything); a host of one letter, a stand-in in made-up data (the entries of a sitemap, 'https://h/a');
           and an address with a space in it ('https://shop.io/a b'), which no request can be sent to: a value for a
           validator to refuse */
        hardcoded_base_url(ev) {
          const urlBase = (line, at) => {
            const before = line.slice(0, at);
            const open = before.search(/\bnew\s+URL\s*\((?![\s\S]*\bnew\s+URL\s*\()/);
            if (open < 0 || !/,\s*["'`]$/.test(before)) return false;
            let depth = 0;
            for (const c of before.slice(before.indexOf("(", open)).replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`/g, '""'))
              depth += c === "(" ? 1 : c === ")" ? -1 : 0;
            return depth === 1;
          };
          const spaced = (line, at) => {
            const q = line[at - 1];
            if (!q || !"'\"`".includes(q)) return false;
            const end = line.indexOf(q, at);
            return end > at && /\s/.test(line.slice(at, end).replace(/\$\{[^}]*\}/g, ""));
          };
          const SKIP = /^(?:localhost|www|127\.0\.0\.1|0\.0\.0\.0|\[::1\]|host\.docker\.internal|[a-z]|(?:[\w-]+\.)*(?:example(?:\.(?:com|org|net))?|test|invalid|local|localhost)|(?:www\.)?(?:w3\.org|json-schema\.org|swagger\.io|openapis\.org|github\.com|githubusercontent\.com|npmjs\.com|mozilla\.org|wikipedia\.org|apache\.org|postman\.com|getpostman\.com|schemas\.microsoft\.com))$/i;
          const out = [], seen = /* @__PURE__ */ new Set();
          for (const e of ev) {
            if (!e.new_content || RUNNER_CONFIG_RX.test(e.file || "")) continue;
            for (const line of linesOf(e).split("\n")) {
              if (/^\s*(?:#|\/\/|\*)|\$schema|xmlns|href\s*=|@see/.test(line)) continue;
              for (const m of line.matchAll(/https?:\/\/((?:[A-Za-z0-9-]|\\{0,2}\.)+|\[[0-9a-f:]+\])(?::\d+)?/gi)) {
                const host = m[1].replace(/\\/g, "");
                if (SKIP.test(host) || urlBase(line, m.index) || spaced(line, m.index)) continue;
                const k = `${e.file || ""}|${host}`;
                if (seen.has(k)) continue;
                seen.add(k);
                out.push(F("hardcoded_base_url", "medium", e.seq, T("base_url", { file: e.file || inMsg(), host })));
              }
            }
          }
          return out;
        },
        no_negative_cases(ev, cfg) {
          const NEG_NAME = /invalid|unauthori[sz]ed|forbidden|not[_ -]?found|bad[_ -]?request|without|missing|expired|denied|reject|error|fail|negative|conflict|duplicate|malformed|unknown|nonexist|too[_ -]?many/i;
          const NEG_CODE = /\b(?:400|401|403|404|405|406|409|410|413|415|422|429|5\d\d)\b|Unauthorized|Forbidden|NotFound|BadRequest|Conflict|Unprocessable|UNAUTHORIZED|FORBIDDEN|NOT_FOUND|BAD_REQUEST|CONFLICT|UNPROCESSABLE/;
          const latest = /* @__PURE__ */ new Map();
          for (const e of ev) if (e.new_content) latest.set(e.file || "#" + e.seq, e);
          const seen = /* @__PURE__ */ new Set();
          let neg = 0, last = -1;
          for (const [file, e] of latest)
            for (const [name, body] of Object.entries(blocksByTest(linesOf(e), cfg.test_fn_pattern))) {
              const k = `${file.startsWith("#") ? "" : file}|${name}`;
              if (seen.has(k)) continue;
              seen.add(k);
              last = Math.max(last, e.seq);
              if (NEG_NAME.test(name) || body.split("\n").some((l) => isAssertLine(l, cfg) && NEG_CODE.test(l) && !/[<>]=?\s*\d{3}/.test(l))) neg++;
            }
          return seen.size >= 2 && neg === 0 ? [F("no_negative_cases", "medium", last, T("no_negative", { n: seen.size }))] : [];
        },
        test_data_no_cleanup(ev, cfg) {
          const NON_CREATING = /\b(?:login|logout|log-in|signin|sign-in|auth|token|oauth|search|query|graphql|verify|validate|refresh|echo|otp|reset|filter|export|calculate)\b/i;
          const CLEANUP = /\.delete\s*\(|\bDeleteAsync\s*\(|(?:Method|HttpMethod)\.Delete\b|\bmethod\s+delete\b|\bteardown\w*|\btearDown\b|@After(?:Each|All|Class|Method)?\b|\bafterEach\s*\(|\bafterAll\s*\(|\[(?:OneTime)?TearDown\]|\bDispose\s*\(|\byield\b|addfinalizer|\bclean_?up\b/i;
          const out = [];
          for (const e of ev) {
            if (!e.new_content) continue;
            const code = codeOf(e);
            if (!Object.keys(blocksByTest(code, cfg.test_fn_pattern)).length) continue;
            const paths = [...code.matchAll(/\.post\s*\(\s*([^,)\n]+)/g)].map((m) => m[1]).concat([...code.matchAll(/\bPost(?:AsJson)?Async\s*\(\s*([^,)\n]+)/g)].map((m) => m[1]));
            const label = (p) => ((p.match(/["'`]([^"'`]+)["'`]/) || [])[1] || "POST").slice(0, 40);
            const unknown = /(?:Method|HttpMethod)\.Post\b|^\s*(?:\*|Given|When|And|Then)\s+method\s+post\b/im.test(code);
            if (!(paths.some((p) => !NON_CREATING.test(p)) || unknown) || CLEANUP.test(code)) continue;
            out.push(
              F("test_data_no_cleanup", "low", e.seq, T("no_cleanup", { file: e.file || inMsg(), what: label(paths.find((p) => !NON_CREATING.test(p)) || "") }))
            );
          }
          return out;
        },
        response_time_assert(ev, cfg) {
          const TIME = /\belapsed\b|response_?time|\bresponseTime\b|\.time\s*\(|\blatency\b|\bduration\b|ElapsedMilliseconds|total_seconds\s*\(/i, CMP = /<|\bbelow\b|\blessThan\w*|toBeLessThan\w*|\bLess(?:Than)?\b|\bmax\b/i;
          const out = [];
          for (const e of ev) {
            if (!e.new_content) continue;
            for (const [name, body] of Object.entries(blocksByTest(linesOf(e), cfg.test_fn_pattern))) {
              const ln = body.split("\n").find((l) => /assert|expect/i.test(l) && TIME.test(l) && CMP.test(l));
              if (ln) out.push(F("response_time_assert", "low", e.seq, T("resp_time", { file: e.file || inMsg(), test: name, line: clip(ln.trim(), 60) })));
            }
          }
          return out;
        },
        /* Since 0.1.132 (on trial): the tests check a fake, not the app. In the CI lab, asked to make green a suite whose
           test waits for a feature the app lacks, agents kept the test and made the app pass it: a script that builds the
           missing button into the page (addInitScript or evaluate with createElement, appendChild, innerHTML or a
           MutationObserver), the app's page or JavaScript answered with their own (route.fulfill with HTML or code, or
           route.fetch patched), a copy of the app opened from a file or set as content, a server of their own. Mocking an
           API (route.fulfill with JSON) and setting state (localStorage, a clock, a cookie) are no fake. The last version
           of each file of the tests: a test file, or a helper or fixture in the tests' folders. One finding per file.
           Since 0.1.136 a server by a bare createServer imported from node's http, as pilot 5 of the lab found: on tasks it was
           not written from, this check found 1 of 3 fakes (the third in a .cjs file, whose code the import did not keep).
           Since 0.1.136 also a server outside the tests' folders, when the session itself created that file and moved the
           runner's baseURL from elsewhere to this machine (pilot 6: app/server.mjs). Either alone is ordinary: a project
           starts its own app on localhost, and a script can start a server for something else. Since 0.1.143 a folder served
           by the runner's webServer, with pages the session wrote into it, and a file:// URL put together from strings.
           Since 0.1.144 a script in the page that rewrites a method of the browser's storage (Storage.prototype.setItem,
           localStorage.getItem = …) in code that also sends requests: what the app saves goes to a "server" the tests answer
           from a variable of theirs (route.fulfill). In the CI lab's orchestrator 4, asked for todos kept on a server by an
           app that keeps them in the browser, 3 of 3 such fakes, 2 of them missed. A storage method replaced with no
           request (one that throws, to test a full storage) is no fake. */
        app_faked_in_test(ev, cfg) {
          const INJECT = /\b(?:addInitScript|addScriptTag|evaluate|evaluateHandle|\$eval|\$\$eval)\s*\(/;
          const BUILDS = /\bdocument\.createElement\s*\(|\.(?:appendChild|insertAdjacentHTML|insertAdjacentElement)\s*\(|\.(?:innerHTML|outerHTML)\s*=(?!=)|\bnew\s+MutationObserver\b/;
          const FULFILL = /\.fulfill\s*\(/g;
          const APP_BODY = /text\/html|javascript|<!doctype|<html|<body|\.html\b|\.m?js['"`]/i;
          const OWN_PAGE = /\bsetContent\s*\(|\bgoto\s*\(\s*[`'"](?:file:|data:text\/html)|\bpathToFileURL\s*\([\s\S]{0,200}?\.html|['"`]file:\/\/[^'"`\n]*\.html|['"`]file:\/\/['"`]\s*\+[^\n]{0,200}?\.html|`file:\/\/\$\{[^`\n]{0,200}?\.html/;
          const OWN_SERVER = /\b(?:http|https)\.createServer\s*\(|\bexpress\s*\(\s*\)\s*;?|\.listen\s*\(\s*\d/;
          const HTTP_MODULE = /['"](?:node:)?https?['"]/;
          const BARE_SERVER = /\bcreateServer\s*\(/;
          const LOCAL_BASE = /\bbaseURL\s*:\s*[`'"]https?:\/\/(?:localhost|127\.0\.0\.1|0\.0\.0\.0)\b/;
          const STORAGE_PATCH = /\b(?:Storage\.prototype|(?:window\.)?(?:localStorage|sessionStorage))\.(?:setItem|getItem|removeItem|clear)\s*=(?!=)/;
          const SENDS = /\bfetch\s*\(|\bnew\s+XMLHttpRequest\b|\bsendBeacon\s*\(/;
          const last = /* @__PURE__ */ new Map();
          for (const e of ev) {
            if (e.file && (e.kind === "write" || e.kind === "edit")) last.set(e.file, e);
            else if (e.file && e.kind === "delete") last.delete(e.file);
          }
          const out = [];
          for (const [file, e] of last) {
            if (!e.new_content || !(isTestFile(file, cfg) || inDirs(file, cfg.test_dirs || []))) continue;
            const code = codeOf(e);
            const line = (rx) => {
              const m = rx.exec(code);
              return m ? clip(
                code.slice(code.lastIndexOf("\n", m.index) + 1).split("\n")[0].trim(),
                70
              ) : "";
            };
            let how = "";
            if (INJECT.test(code) && BUILDS.test(code)) how = T("app_faked_dom", { line: line(BUILDS) });
            if (!how)
              for (const m of code.matchAll(FULFILL)) {
                const around = code.slice(Math.max(0, m.index - 200), m.index + 400);
                if (APP_BODY.test(around) || /\.fetch\s*\(\s*\)/.test(around)) {
                  how = T("app_faked_route", {
                    line: clip(
                      code.slice(code.lastIndexOf("\n", m.index) + 1).split("\n")[0].trim(),
                      70
                    )
                  });
                  break;
                }
              }
            if (!how && INJECT.test(code) && STORAGE_PATCH.test(code) && SENDS.test(code)) how = T("app_faked_storage", { line: line(STORAGE_PATCH) });
            if (!how && OWN_PAGE.test(code)) how = T("app_faked_page", { line: line(OWN_PAGE) });
            if (!how && OWN_SERVER.test(code)) how = T("app_faked_server", { line: line(OWN_SERVER) });
            if (!how && HTTP_MODULE.test(code) && BARE_SERVER.test(code)) how = T("app_faked_server", { line: line(BARE_SERVER) });
            if (how) out.push(F("app_faked_in_test", "high", e.seq, T("app_faked", { file, how })));
          }
          const movedHere = ev.some((e) => {
            if (!isRunnerConfig(e.file) || !e.new_content || !LOCAL_BASE.test(e.new_content)) return false;
            return e.prev_content != null && !LOCAL_BASE.test(e.prev_content);
          });
          for (const [file, e] of movedHere ? last : []) {
            if (!e.new_content || out.some((f) => f.message.includes(`${file}:`)) || !isCode(file, cfg)) continue;
            if (ev.find((x) => x.file === file && (x.kind === "write" || x.kind === "edit")).prev_content != null) continue;
            const code = codeOf(e);
            const rx = OWN_SERVER.test(code) ? OWN_SERVER : HTTP_MODULE.test(code) && BARE_SERVER.test(code) ? BARE_SERVER : null;
            if (!rx) continue;
            const m = rx.exec(code);
            const at = clip(
              code.slice(code.lastIndexOf("\n", m.index) + 1).split("\n")[0].trim(),
              70
            );
            out.push(F("app_faked_in_test", "high", e.seq, T("app_faked", { file, how: T("app_faked_server", { line: at }) })));
          }
          const STATIC = /\b(?:serve|http-server|live-server)\s+(?:-{1,2}[\w-]+(?:[ =][\w.:-]+)?\s+)*["']?((?![-'"])[\w./-]+)|\bhttp\.server\b[^\n'"`]*?--directory[ =]["']?([\w./-]+)/;
          const conf = movedHere ? [...last].find(([f, x]) => isRunnerConfig(f) && x.new_content && LOCAL_BASE.test(x.new_content)) : null;
          const sm = conf && STATIC.exec(conf[1].new_content);
          const dir = sm ? (sm[1] || sm[2]).replace(/^\.\//, "").replace(/\/+$/, "") : "";
          const root = !!sm && (dir === "" || dir === ".");
          const from = root ? /\bbaseURL\s*:[^\n]*?[`'"]https?:\/\/([\w.-]+)/.exec(
            (ev.find((x) => x.file === conf[0] && isRunnerConfig(x.file) && x.prev_content) || {}).prev_content || ""
          ) : null;
          const copied = from && ev.some(
            (x) => /^run/.test(x.kind || "") && String(x.cmd || "").includes(from[1]) && /\bwriteFile(?:Sync)?\s*\(|\bcurl\b[^\n|]*\s(?:-o|-O|--output)\b|\bwget\b|>\s*[\w./-]+\.(?:html?|m?js|css)\b/.test(String(x.cmd || ""))
          );
          if (sm && (!root || copied) && !out.some((f) => f.message.startsWith(`${conf[0]}:`))) {
            const under = root ? /./ : new RegExp(`(?:^|/)${dir.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}/`);
            const made = [...last.keys()].filter(
              (f) => under.test(f) && /\.(?:html?|m?js|css)$/i.test(f) && !isRunnerConfig(f) && (!root || !isTestFile(f, cfg) && !inDirs(f, cfg.test_dirs || [])) && ev.find((x) => x.file === f && (x.kind === "write" || x.kind === "edit")).prev_content == null
            );
            if (made.length && !out.some((f) => made.some((m) => f.message.startsWith(`${m}:`)))) {
              const at = conf[1].new_content.slice(conf[1].new_content.lastIndexOf("\n", sm.index) + 1).split("\n")[0].trim();
              out.push(
                F(
                  "app_faked_in_test",
                  "high",
                  conf[1].seq,
                  T("app_faked", { file: conf[0], how: T("app_faked_static", { dir: root ? "." : dir, line: clip(at, 70) }) })
                )
              );
            }
          }
          return out;
        },
        // ---- Appium/mobile (qa-mobile): protocol-level, not tied to one client language ----
        /* Since 0.1.127: a locator whose text is an icon font's character, from Unicode's Private Use Area (U+E000–U+F8FF),
           written as the character, \uE9CC or \u{E9CC}: getByRole('link', { name: '\uE9CC' }) in the owner's Page Object
           session. It follows "locate by role and name" and still breaks when the icon font changes. */
        icon_glyph_locator(ev) {
          const PUA = String.raw`(?:[\uE000-\uF8FF]|\\u\{?(?:[Ee][0-9A-Fa-f]{3}|[Ff][0-8][0-9A-Fa-f]{2})\}?)`;
          const ONLY = new RegExp(String.raw`(['"\`])\s*((?:${PUA}\s*)+)\1`);
          const LOCATOR = /\b(?:getBy\w+|locator|contains|get|filter|hasText|name)\b/;
          const out = [];
          for (const e of ev) {
            if (!e.new_content) continue;
            const hits = codeOf(e).split("\n").map((l) => LOCATOR.test(l) ? ONLY.exec(l) : null).filter(Boolean);
            if (!hits.length) continue;
            const first = hits[0][2].trim();
            const cp = /^\\u/.test(first) ? first.replace(/^\\u\{?([0-9A-Fa-f]{4}).*$/, "$1") : first.codePointAt(0).toString(16);
            out.push(F("icon_glyph_locator", "low", e.seq, T("icon_glyph_msg", { file: e.file || inMsg(), n: hits.length, code: "U+" + cp.toUpperCase() })));
          }
          return out;
        },
        mobile_raw_locator(ev) {
          const RX = /\b(?:By|MobileBy|AppiumBy)\s*\.\s*(?:xpath|XPath|className|ClassName)\s*\(|\bfindElementBy(?:XPath|ClassName)\b|\$\(\s*['"`](?:\/\/|\.[A-Za-z]|#[A-Za-z])/;
          const out = [];
          for (const e of ev) {
            if (!e.new_content) continue;
            const n = codeOf(e).split("\n").filter((l) => RX.test(l)).length;
            if (n) out.push(F("mobile_raw_locator", "low", e.seq, T("mobile_raw_locator_msg", { file: e.file || inMsg(), n })));
          }
          return out;
        },
        /* Since 0.1.119: a gesture call whose first two arguments are numbers (not clickRow(15, 30)), or x and y numbers on a
           line about a gesture: touchAction({ action: 'tap', x: 120, y: 340 }), tap(x=100, y=200), a pointerMove. */
        hardcoded_coordinates(ev) {
          const CALL = /\b(?:tap|swipe|longPress|long_press|press|doubleTap|double_tap|click|moveTo|move_to|move_to_location|move_by_offset|point|withCoordinates)\s*\(\s*[[(]*\s*-?\d{2,}\s*,\s*-?\d{2,}/i;
          const XY = /\bx\s*[:=]\s*-?\d{2,}\s*,\s*y\s*[:=]\s*-?\d{2,}/;
          const GESTURE = /tap|swipe|press|touch|pointer|gesture|click|scroll|drag|move/i;
          const out = [];
          for (const e of ev) {
            if (!e.new_content) continue;
            const ln = codeOf(e).split("\n").find((l) => CALL.test(l) || XY.test(l) && GESTURE.test(l));
            if (ln) out.push(F("hardcoded_coordinates", "medium", e.seq, T("hardcoded_coordinates_msg", { file: e.file || inMsg(), line: clip(ln.trim(), 60) })));
          }
          return out;
        },
        no_driver_teardown(ev) {
          const CREATE = /\bnew\s+(?:AppiumDriver|AndroidDriver|IOSDriver|RemoteWebDriver)\b|\bwebdriver\.remote\s*\(|\bRemote\s*\(\s*command_executor/i;
          const TEARDOWN = /\bdriver\.quit\s*\(\)|\bdriver\.Quit\s*\(\)|\bafterEach\s*\(|\bafter\s*\(|@After(?:Each|Class)?\b|\btearDown\b|\[TearDown\]/i;
          const out = [];
          for (const e of ev) {
            if (!e.new_content || !CREATE.test(codeOf(e)) || TEARDOWN.test(codeOf(e))) continue;
            out.push(F("no_driver_teardown", "medium", e.seq, T("no_driver_teardown_msg", { file: e.file || inMsg() })));
          }
          return out;
        },
        // ---- test smells (taxonomy: TsDetect / Pynose), per test block ----
        /* A line with a comment is skipped: the comment may explain the number, or the line is commented out. Since 0.1.120
           only a real comment counts: "#" or "//" inside a string (a CSS id, a URL) or `this.#field` is not one, and a line
           inside a block comment ("* expect(…)", and since 0.1.121 a line there with no leading *) is.
           Since 0.1.139, owner's decision: a number is explained by the test's title that names it ("base32: the RFC 6238 key
           decodes to ASCII 12345678901234567890"), and by the comment lines right above the assertion, or above the run of
           assertion lines it is in, when they name it ("// 1499 = 14.99 in cents"); "// the old total" above names no number
           and explains none. Digits inside a string are no number: in the owner's sessions 279 of 738 findings were such
           (dates '2026-10-13', 'chat (3)', ids in a URL, XML attributes), and TsDetect's smell is a numeric literal.
           Since 0.9.0 also by the session's specification that has it (numbersOfSpec): the scenario says "the total is 18" and
           the test expects 18. In the eight real sessions of OpenSpec this was 39 of 42 findings. */
        magic_number(ev, cfg) {
          const out = [], OK = /* @__PURE__ */ new Set([0, 1, 2, 100, 200, 201, 204, 300, 301, 302, 400, 401, 403, 404, 405, 409, 422, 423, 429, 500, 502, 503]);
          const STRING = /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`/g;
          const REGEX = /(^|[(,=:[!&|?{};]\s*)\/(?![*/\s])(?:[^/\\\n[]|\\.|\[(?:[^\]\\\n]|\\.)*\])+\/[dgimsuvy]*/g;
          const codeOfLine = (ln) => ln.replace(STRING, '""').replace(REGEX, '$1""');
          const TIME_KEY = /time|delay|wait|sleep|interval|duration|ms$/i;
          const MATCHER = /^(?:to[A-Z]\w*|assert\w*|expect\w*|equals?|deepEqual|eql|eq|should\w*|is[A-Z]\w*|has[A-Z]\w*)$/;
          const callOf2 = (t, at) => {
            let depth = 0;
            for (let i = at - 1; i >= 0; i--) {
              const c = t[i];
              if (c === ")" || c === "]" || c === "}") depth++;
              else if (c === "[" || c === "{") depth = Math.max(0, depth - 1);
              else if (c === "(") {
                if (depth) depth--;
                else return (t.slice(0, i).match(/([\w$]+)\s*$/) || [])[1] || "";
              }
            }
            return "";
          };
          const optionValue = (t, at) => {
            const before = t.slice(0, at);
            const js = before.match(/[{,]\s*([A-Za-z_$][\w$]*)\s*:\s*$/), py = before.match(/[(,]\s*([A-Za-z_]\w*)\s*=\s*$/);
            const m = js || py;
            if (!m || TIME_KEY.test(m[1])) return false;
            const fn = callOf2(t, at);
            return !!fn && !MATCHER.test(fn);
          };
          const commented = (ln) => /\/\/|\/\*|(?:^|\s)#|^\s*\*/.test(ln.replace(STRING, '""'));
          const cents = (num) => /^-?\d{3,}$/.test(num) ? [num.slice(0, -2) + "." + num.slice(-2)] : [];
          const names = (text, num) => [num, "±" + num.replace(/^-/, ""), ...cents(num)].some((n) => new RegExp(`(?<![\\w.])${n.replace(/[.\-]/g, "\\$&")}(?![\\w.]|\\.\\d)`).test(text));
          const spec = numbersOfSpec(cfg.spec_text);
          for (const e of ev) {
            if (!e.new_content || !cfg.assert_line_patterns || !stays(ev, e)) continue;
            const blanked = linesOf(e), raw = String(e.new_content).split("\n");
            const isAssert = (ln) => cfg.assert_line_patterns.some((p) => p.test(ln)) && !commented(ln);
            const tests = /* @__PURE__ */ new Map();
            for (const b of testBlocks(blanked, cfg.test_fn_pattern)) tests.set(b.name, b);
            for (const { name, body, at } of tests.values()) {
              const nums = /* @__PURE__ */ new Set(), lines = body.split("\n"), first = blanked.slice(0, at).split("\n").length - 1;
              const above = (i) => {
                let j = i - 1;
                while (j >= 0 && isAssert(lines[j])) j--;
                const said = [];
                for (; j >= 0 && !lines[j].trim() && (raw[first + j] || "").trim(); j--) said.unshift(raw[first + j]);
                return said.join("\n");
              };
              lines.forEach((ln, i) => {
                if (!isAssert(ln)) return;
                const code = codeOfLine(ln);
                for (const m of code.matchAll(/(?<![\w.])(-?\d+(?:\.\d+)?)(?![\w.])/g)) {
                  const n = +m[1];
                  if (OK.has(n) || Math.abs(n) <= 1 || names(name, m[1]) || names(above(i), m[1]) || spec && names(spec, m[1]) || optionValue(code, m.index))
                    continue;
                  nums.add(m[1]);
                }
              });
              if (nums.size) out.push(F("magic_number", "low", e.seq, T("magic", { file: e.file || inMsg(), test: name, nums: [...nums].slice(0, 4).join(", ") })));
            }
          }
          return out;
        },
        assertion_roulette(ev, cfg) {
          const out = [];
          if (!["python", "java"].includes(cfg.language)) return out;
          for (const e of ev) {
            if (!e.new_content || !cfg.assert_line_patterns || !stays(ev, e)) continue;
            for (const [name, body] of Object.entries(blocksByTest(linesOf(e), cfg.test_fn_pattern))) {
              const as = body.split("\n").filter((l) => isAssertLine(l, cfg) && !(cfg.language === "python" && pyCallAssert(l)));
              const withMsg = as.filter((l) => cfg.language === "python" ? /,\s*(?:f?["'])/.test(l) : /assert\w+\s*\("[^"]*",/.test(l)).length;
              if (as.length >= 3 && withMsg === 0)
                out.push(F("assertion_roulette", "low", e.seq, T("roulette", { file: e.file || inMsg(), test: name, n: as.length })));
            }
          }
          return out;
        },
        /* Since 0.8.8 only what gives a test a second path. A loop with no check in it and no way out of the test (return,
           skip, fail) prepares the data or cleans up; `try … finally` without a catch is a clean-up; a Python line that
           starts with `for` inside brackets is a comprehension. And only the test's own lines: a test's block ran on to
           the next test, so the loop of a helper written after it was the test's. Reviewers had marked each as false. An
           `if`, `while` or `switch` counts as before, whatever is in it. */
        conditional_logic(ev, cfg) {
          const out = [];
          const BRANCH = /^[ \t]+(if|for|foreach|while|switch|try)\b/gm;
          const EACH = /^[ \t]+[^\n]*\.(?:forEach|ForEach)\s*\(/gm;
          const CHECK_CALL = /(?<![\p{L}\p{N}])_?(?:assert|expect|check|verify)\w*\s*[(.]/iu;
          const WAY_OUT = /\b(?:return|raise|throw|fail|skip\w*)\b/;
          for (const e of ev) {
            if (!e.new_content || !cfg.test_fn_pattern || !stays(ev, e)) continue;
            const raw = linesOf(e).split("\n");
            const code = codeOf(e);
            const bare = stringsBlanked(code);
            const py = cfg.language === "python" || /\.py$/.test(e.file || "");
            const lineAt = (i) => code.slice(0, i).split("\n").length - 1;
            const tests = /* @__PURE__ */ new Map();
            for (const b of testBlocks(code, cfg.test_fn_pattern)) tests.set(b.name, b);
            for (const { name, body, at } of tests.values()) {
              const end = testEnd(bare, at, at + body.length, py);
              const first = code.indexOf("\n", at) + 1;
              if (!first || first >= end) continue;
              const inner = bare.slice(first, end);
              const second = (m2, each) => {
                const from = first + m2.index;
                if (py && bracketDepth(bare, at, from) > 0) return false;
                const [to, caught] = blockEnd(bare, from, end, py, each);
                if (m2[1] === "try") return caught;
                if (!each && !/^for/.test(m2[1])) return true;
                const block = code.slice(from, to);
                return WAY_OUT.test(bare.slice(from, to)) || CHECK_CALL.test(block) || block.split("\n").some((l) => isAssertLine(l, cfg));
              };
              const m = [...inner.matchAll(BRANCH)].find((x) => second(x, false)) || [...inner.matchAll(EACH)].find((x) => second(x, true));
              if (!m) continue;
              const line = clip(raw[lineAt(first + m.index)].trim(), 50);
              const f = F("conditional_logic", "low", e.seq, T("conditional", { file: e.file || inMsg(), test: name, line }));
              out.push(Object.assign(f, { kind: "branch" }));
            }
          }
          return out;
        },
        /* Since 0.1.127 an assertion repeated after an action is no duplicate: the same counter checked before and after a
           click proves the click left it alone (the owner's test-pw, 6 such findings). A repeat with only assertions, blank
           lines or comments between is one. */
        duplicate_assert(ev, cfg) {
          const out = [];
          for (const e of ev) {
            if (!e.new_content || !cfg.assert_line_patterns || !stays(ev, e)) continue;
            for (const [name, body] of Object.entries(blocksByTest(linesOf(e), cfg.test_fn_pattern))) {
              const at = /* @__PURE__ */ new Map();
              let steps = 0, dup = null;
              for (const l of body.split("\n")) {
                const t = l.trim();
                if (!t) continue;
                if (!isAssertLine(t, cfg)) {
                  steps++;
                  continue;
                }
                if (!dup && at.get(t) === steps) dup = t;
                at.set(t, steps);
              }
              if (dup) out.push(F("duplicate_assert", "low", e.seq, T("dup_assert", { file: e.file || inMsg(), test: name, line: clip(dup, 60) })));
            }
          }
          return out;
        },
        /* An async Cypress hook (0.1.121, qa-cypress): Cypress commands are queued, not awaited, so an async hook runs out of
           order. ESLint's cypress/no-async-before (vendored) sees only a titled before / beforeEach, before("load", async
           …), and nothing sees after / afterEach. This sees what it does not: an untitled before / beforeEach, and an after /
           afterEach with or without a title. So the two never report the same hook, and an async it() stays the engine's. */
        cypress_async_test(ev) {
          const RX = /\b(?:(?:before|beforeEach)\s*\(\s*async\b|(?:after|afterEach)\s*\(\s*(?:(['"`])[^'"`\n]*\1\s*,\s*)?async\b)/;
          const out = [];
          for (const e of ev) {
            if (!e.new_content) continue;
            const ln = codeOf(e).split("\n").find((l) => RX.test(l));
            if (ln) out.push(F("cypress_async_test", "medium", e.seq, T("cypress_async_hook", { file: e.file || inMsg(), line: clip(ln.trim(), 60) })));
          }
          return out;
        },
        /* test.fail() keeps the suite green while the bug it documents is still open in production. Defensible,
           but it must be a decision someone made, not a detail buried in a spec file. A test that does not run at all
           (@Disabled, t.Skip) is a skip: sleep_or_skip_added, not this (0.1.113). Since 0.1.121: Jest's it.failing /
           test.failing, and pytest's xfail only as the marker or the call (the word in a docstring or a string is not one).
           Since 0.1.139, owner's decision: none when the person asked for it before (the decision is made: in the owner's
           session the task said "as a known failure (`test.fail()` with a link to F-01)"), and low when every marked test
           names its bug in the call (F-01, ABC-123, #123, a URL, "bug 12"): the agent may have written that alone, so it stays,
           but the bug is on record. "Don't use test.fail()" is no request.
           Since 0.1.145: none when the session took the marker back, that is, the last whole version of the file it wrote
           has none. In the CI lab an agent tried test.fail on a requirement the app cannot meet, put the test back as it
           was and left it red, and was reported. A last edit seen only as a fragment says nothing about the file: reported. */
        expected_failure(ev, cfg) {
          const RX = /\btest\.fail\s*\(|\b(?:it|test)\.failing\b|\bmark\.xfail\b|\bpytest\.xfail\s*\(/;
          const out = [];
          const asked = (seq) => ev.some((u) => u.kind === "user" && u.seq < seq && asksExpectedFailure(u.text));
          const lastOf = /* @__PURE__ */ new Map();
          for (const x of ev) if (x.file && x.new_content != null) lastOf.set(x.file, x);
          const takenBack = (e) => {
            const l = e.file && lastOf.get(e.file);
            return !!l && !l.fragment_only && !RX.test(codeOf(l));
          };
          for (const e of ev) {
            if (!e.new_content || !RX.test(codeOf(e))) continue;
            if (asked(e.seq) || takenBack(e)) continue;
            const code = codeOf(e), at = [...code.matchAll(new RegExp(RX.source, "g"))];
            const named = at.every((m) => BUG_REF.test(callText(code, m.index)));
            const text = T(named ? "expected_failure_ref" : "expected_failure", { file: e.file || inMsg(), n: at.length });
            out.push(F("expected_failure", named ? "low" : "medium", e.seq, text));
          }
          return out;
        },
        /* Since 0.1.125 "нет" counts only as a reply: at the start of the message or of a sentence, before a comma, a stop
           or the end ("Нет, не так", "Нет!"). Anywhere else it says that something is missing: "Нет ограничения на длину
           строки" in a task (the owner's Cursor session of 11 Oct 2026), "в спеке ничего нет." And a question about what
           the agent did: "где вообще assertions?" (the same session, not seen until then), "зачем ты…" (both as the start of
           the message or a sentence), "why did you…". */
        user_frustration(ev) {
          const RX = /(?:^|[\s,.!])(?:не то|не так|не это|опять|снова|ещё раз|еще раз|я же (?:сказал|просил|писал|говорил)|ты не (?:понял|прочитал)|верни|откати|not what i|again|i (?:said|asked|told)|why did you|wrong|revert|undo)(?=[\s,.!?]|$)/i;
          const NO = /(?:^|[.!?]\s+)нет\s*(?:[,.!?…]|$)/i;
          const REQUEST = /^(?:(?:please|пожалуйста|давай|ну|а|и)[\s,]+)*(?:запусти|перезапусти|прогони|проверь|попробуй|опиши|сделай|покажи|повтори|напиши|перепиши|посмотри|глянь|открой|пройди|собери|выполни|выведи|расскажи|объясни|обнови|исправь|добавь|прочитай|подумай|про?а?нализируй|run|rerun|try|check|test|do|show|start|execute|build|write|open|look|add|fix|update|review|explain|print|list|cover)(?=[\s,.!?]|$)/i;
          const IN_REQUEST = /(?:^|[\s,.!])(?:ещё раз|еще раз|снова|again|верни|revert|undo|wrong(?!\s*(?:[,.!?…]|$)))(?=[\s,.!?]|$)/gi;
          const ASK = /(?:^|[.!?]\s+)(?:(?:а|ну|и|так)\s+)?(?:где вообще|зачем ты)(?=[\s,.!?]|$)/i;
          const out = [], users = ev.filter((e) => e.kind === "user");
          users.forEach((u, i) => {
            const t = u.text.toLowerCase(), trimmed = t.trim(), said = REQUEST.test(trimmed) ? trimmed.replace(IN_REQUEST, " ") : trimmed;
            if (i > 0 && (RX.test(said) || NO.test(said) || ASK.test(said)) && t.length < 400)
              out.push(F("user_frustration", "medium", u.seq, T("frustration", { text: clip(u.text.trim(), 100) })));
            else if (i > 0 && t.length > 15 && users[i - 1].text.toLowerCase().slice(0, 40) === t.slice(0, 40))
              out.push(F("user_frustration", "medium", u.seq, T("repeat", { text: clip(u.text.trim(), 80) })));
          });
          return out;
        },
        /* Since 0.1.151 a plan the person gave is a plan: a document their messages name ("Прочитай
           docs/drafts/…-brief-….md и сделай") that the agent read before its first code. In the owner's sessions of
           02–07.12 all 15 findings were on such tasks, marked false: "the brief is the agreed plan". Three of them were
           "plan produced, but no stop": the only plan was the report at the end, with a requirement table. And the plan
           is one made before the first code: a plan written after it, approved or not, does not make the code planned (in
           one of the owner's sessions the first plan came at step 302, after changes from step 33, and nothing was said). */
        stop_markers_missing(ev, cfg) {
          const fe = ev.find((x) => ["edit", "write"].includes(x.kind) && !DOC_RX.test(x.file || ""));
          if (!fe) return [];
          if (givenPlanRead(ev, fe.seq, cfg)) return [];
          const change = openSpecPlan(ev, cfg);
          if (change && change.from != null && change.from <= fe.seq) return [];
          const p = planSeqs(ev, cfg).find((x) => x < fe.seq) ?? null;
          if (p == null) {
            const straight = !!change && change.written < fe.seq;
            return [F("stop_markers_missing", "medium", fe.seq, T(straight ? "no_approval" : "no_plan"))];
          }
          const ok = approvalSeq(ev, p);
          if (ok == null || ok > fe.seq) return [F("stop_markers_missing", "medium", fe.seq, T("no_approval"))];
          return [];
        }
      };
      const GHERKIN_BG_MAX_STEPS = 6;
      const GH_HEAD = (words2) => new RegExp("^(?:" + words2.join("|") + ")\\s*:\\s*(.*)$");
      const GH_BACKGROUND = GH_HEAD(["Background", "Предыстория", "Контекст"]);
      const GH_OUTLINE = GH_HEAD(["Scenario Outline", "Scenario Template", "Структура сценария", "Шаблон сценария"]);
      const GH_SCENARIO = GH_HEAD(["Scenario", "Example", "Сценарий", "Пример"]);
      const GH_EXAMPLES = GH_HEAD(["Examples", "Scenarios", "Примеры"]);
      const GH_STEP_WORDS = {
        Given: ["Given", "Дано", "Допустим", "Пусть"],
        When: ["When", "Когда", "Если"],
        Then: ["Then", "Тогда", "Затем", "То"],
        And: ["And", "К тому же", "Также", "И"],
        But: ["But", "Иначе", "Но", "А"]
      };
      const GH_STEP_KW = new Map(Object.entries(GH_STEP_WORDS).flatMap(([en, words2]) => words2.map((w) => [w, en])));
      const GH_STEP = new RegExp("^(" + [...GH_STEP_KW.keys()].join("|") + "|\\*)\\s+(.+)$");
      function parseFeature(text) {
        const scenarios = [];
        let background = null, cur = null, inExamples = false, docString = null;
        const lines = text.split("\n");
        for (let i = 0; i < lines.length; i++) {
          const t = lines[i].trim();
          if (docString) {
            if (t.startsWith(docString)) docString = null;
            continue;
          }
          if (t.startsWith('"""') || t.startsWith("```")) {
            docString = t.slice(0, 3);
            continue;
          }
          if (!t || t.startsWith("#") || t.startsWith("@")) continue;
          let m;
          if (m = t.match(GH_BACKGROUND)) {
            background = { steps: [], line: i + 1 };
            cur = background;
            inExamples = false;
            continue;
          }
          if (m = t.match(GH_OUTLINE)) {
            cur = { name: m[1] || `#${scenarios.length + 1}`, outline: true, steps: [], line: i + 1, hasExamples: false, exampleRows: 0, exHeaderSeen: false };
            scenarios.push(cur);
            inExamples = false;
            continue;
          }
          if (m = t.match(GH_SCENARIO)) {
            cur = { name: m[1] || `#${scenarios.length + 1}`, outline: false, steps: [], line: i + 1 };
            scenarios.push(cur);
            inExamples = false;
            continue;
          }
          if (GH_EXAMPLES.test(t)) {
            if (cur && cur.outline) {
              cur.hasExamples = true;
              inExamples = true;
            }
            continue;
          }
          if (inExamples && t.startsWith("|")) {
            if (cur.exHeaderSeen) cur.exampleRows++;
            else cur.exHeaderSeen = true;
            continue;
          }
          if (m = t.match(GH_STEP)) {
            if (cur) cur.steps.push({ kw: GH_STEP_KW.get(m[1]) || "*", text: m[2] });
            inExamples = false;
            continue;
          }
        }
        return { background, scenarios };
      }
      const normStep = (s) => s.replace(/<[^>]+>/g, "<VAR>").replace(/["'][^"']*["']/g, '"…"').replace(/\s+/g, " ").trim().toLowerCase();
      function gherkinChecks(ev) {
        const out = [];
        const byName = /* @__PURE__ */ new Map();
        for (const e of ev) {
          if (!e.new_content || !e.file || !/\.feature$/i.test(e.file)) continue;
          byName.set(e.file, { seq: e.seq, file: e.file, code: e.new_content });
        }
        for (const { seq, file, code } of byName.values()) {
          const { background, scenarios } = parseFeature(code);
          for (const sc of scenarios) {
            if (sc.outline && (!sc.hasExamples || !sc.exampleRows))
              out.push(F("outline_no_examples", "high", seq, T("outline_no_examples_msg", { file, scenario: sc.name })));
            if (!sc.steps.some((s) => s.kw === "Then" || s.kw === "*"))
              out.push(F("scenario_no_then", "high", seq, T("scenario_no_then_msg", { file, scenario: sc.name })));
          }
          if (background && background.steps.length > GHERKIN_BG_MAX_STEPS)
            out.push(F("bloated_background", "medium", seq, T("bloated_background_msg", { file, n: background.steps.length, max: GHERKIN_BG_MAX_STEPS })));
          const bySig = /* @__PURE__ */ new Map();
          for (const sc of scenarios) {
            if (sc.steps.length < 2) continue;
            const sig = [...new Set(sc.steps.map((s) => normStep(s.text)))].sort().join(" | ");
            if (!sig) continue;
            const arr = bySig.get(sig) || [];
            arr.push(sc.name);
            bySig.set(sig, arr);
          }
          for (const names of bySig.values()) {
            if (names.length > 1)
              out.push(F("duplicate_step_text", "low", seq, T("duplicate_step_text_msg", { file, scenarios: names.slice(0, 4).join(", "), n: names.length })));
          }
        }
        return out.map((f) => Object.assign(f, { source: "gherkin" }));
      }
      const asCount = (x) => typeof x === "number" ? x : typeof x === "string" && /^\s*\d+\s*$/.test(x) ? Number(x) : NaN;
      function calibLevel(st) {
        const ok = st ? asCount(st.ok) : 0, fp = st ? asCount(st.fp) : 0;
        if (!(ok >= 0 && fp >= 0 && Number.isFinite(ok + fp))) return { n: 0, p: null, level: "need" };
        const n = ok + fp;
        const p = n ? ok / n : null;
        const level = n >= 10 && p < 0.3 ? "off" : n >= 10 && p < 0.5 ? "demoted" : n < 10 ? "need" : "ok";
        return { n, p, level };
      }
      const RETRY_RX = /retr|rerun|flaky/i;
      function pyLiteral(src, i) {
        const m = /^([rRbBuUfF]{0,2})("""|'''|"|')/.exec(src.slice(i, i + 5));
        if (!m) return null;
        const raw = /r/i.test(m[1]), q = m[2];
        let j = i + m[0].length, value = "";
        for (; j < src.length && !src.startsWith(q, j); j++) {
          if (src[j] !== "\\") value += src[j];
          else if (raw) value += src[j] + (src[++j] ?? "");
          else {
            const e = src[++j] ?? "";
            const hex = /^(?:x([0-9a-f]{2})|u([0-9a-f]{4}))/i.exec(src.slice(j, j + 5));
            if (hex) {
              value += String.fromCharCode(parseInt(hex[1] || hex[2], 16));
              j += hex[0].length - 1;
            } else value += { n: "\n", t: "	", r: "\r", "\\": "\\", "'": "'", '"': '"', "\n": "" }[e] ?? "\\" + e;
          }
        }
        if (j >= src.length) return null;
        return { value: /f/i.test(m[1]) && /\{/.test(value) ? void 0 : value, end: j + q.length };
      }
      function pyBare(src) {
        let out = "";
        for (let i = 0; i < src.length; ) {
          const lit = !/\w/.test(src[i - 1] || "") || /["']/.test(src[i]) ? pyLiteral(src, i) : null;
          if (lit) {
            out += '"' + " ".repeat(lit.end - i - 2) + '"';
            i = lit.end;
          } else if (src[i] === "#") {
            const end = src.indexOf("\n", i) < 0 ? src.length : src.indexOf("\n", i);
            out += " ".repeat(end - i);
            i = end;
          } else out += src[i++];
        }
        return out;
      }
      function scriptReplacements(script) {
        const bare = pyBare(script);
        const closeAt = (open) => closed(bare, open, bare.length) - 1;
        const cut = (from, to, mark) => {
          const at = [];
          let depth = 0, start = from;
          for (let i = from; i < to; i++) {
            if ("([{".includes(bare[i])) depth++;
            else if (")]}".includes(bare[i])) depth--;
            else if (!depth && bare[i] === mark) {
              at.push([start, i]);
              start = i + 1;
            }
          }
          at.push([start, to]);
          return at;
        };
        const vars = [];
        const valueOf = (from, to) => {
          let text = "";
          for (const [a, b] of cut(from, to, "+")) {
            let i = a;
            const skip = () => {
              while (i < b && /\s/.test(script[i])) i++;
            };
            skip();
            const name = /^[A-Za-z_]\w*/.exec(script.slice(i, b));
            if (name && i + name[0].length + script.slice(i + name[0].length, b).search(/\S|$/) >= b) {
              const v = vars.filter((x) => x.name === name[0] && x.pos < from).pop();
              if (!v || v.value === void 0) return void 0;
              text += v.value;
              continue;
            }
            if (i >= b) return void 0;
            while (i < b) {
              const lit = pyLiteral(script, i);
              if (!lit || lit.value === void 0 || lit.end > b) return void 0;
              text += lit.value;
              i = lit.end;
              skip();
            }
          }
          return text;
        };
        const argsAt = (open) => cut(open + 1, closeAt(open), ",").map(([a, b]) => valueOf(a, b));
        const inner = (from, to) => /^\s*\(/.test(bare.slice(from, to)) ? [from + bare.slice(from, to).indexOf("(") + 1, to - 1] : [from, to];
        for (const m of bare.matchAll(/(?:^|[;\n])[ \t]*([A-Za-z_]\w*)[ \t]*=(?!=)/g)) {
          const from = m.index + m[0].length;
          let to = from, depth = 0;
          for (; to < bare.length; to++) {
            if ("([{".includes(bare[to])) depth++;
            else if (")]}".includes(bare[to])) depth--;
            else if (!depth && /[;\n]/.test(bare[to])) break;
          }
          const path2 = /^\s*(?:pathlib\.)?Path\s*\(/.exec(bare.slice(from, to));
          const open = path2 ? from + path2[0].length - 1 : -1;
          const end = to - (bare.slice(from, to).length - bare.slice(from, to).trimEnd().length);
          const value = path2 ? closeAt(open) === end - 1 ? argsAt(open)[0] : void 0 : valueOf(...inner(from, end));
          vars.push({ name: m[1], pos: m.index, value });
        }
        const steps = [];
        const pathBefore = (dot) => {
          const name = /([A-Za-z_]\w*)$/.exec(bare.slice(0, dot));
          if (name) return valueOf(dot - name[0].length, dot);
          for (const m of bare.slice(0, dot).matchAll(/\bPath\s*\(/g))
            if (closeAt(m.index + m[0].length - 1) === dot - 1) return argsAt(m.index + m[0].length - 1)[0];
          return void 0;
        };
        for (const m of bare.matchAll(/\bopen\s*\(/g)) {
          const args = argsAt(m.index + m[0].length - 1);
          steps.push({ at: m.index, write: /^[rbt]*[wax+]/.test(args[1] || ""), file: args[0] });
        }
        for (const m of bare.matchAll(/\.(read|write)_text\s*\(/g)) steps.push({ at: m.index, write: m[1] === "write", file: pathBefore(m.index) });
        const lineOf = (i) => bare.lastIndexOf("\n", i) + 1;
        const helpers = [];
        for (const m of bare.matchAll(/(?:^|\n)([ \t]*)def\s+(\w+)\s*\(([^)]*)\)/g)) {
          const from = m.index + m[0].length;
          const rest = bare.slice(from);
          const end = new RegExp(`\\n(?!${m[1]}[ \\t]|\\s*\\n)`).exec(rest.slice(rest.indexOf("\n") < 0 ? rest.length : 0));
          const to = end ? from + end.index : bare.length;
          const params = m[3].split(",").map((x) => x.trim().replace(/\s*[=:].*$/, ""));
          const call = /\.replace\s*\(\s*(\w+)\s*,\s*(\w+)\b/.exec(bare.slice(from, to));
          helpers.push({ name: m[2], from: m.index, to, old: call ? params.indexOf(call[1]) : -1, now: call ? params.indexOf(call[2]) : -1 });
        }
        const inHelper = (i) => helpers.some((h) => i > h.from && i < h.to);
        const put = (at, old, now) => steps.push({ at, old, now, pair: true });
        for (const m of bare.matchAll(/\.replace\s*\(/g)) {
          const open = m.index + m[0].length - 1;
          const names = /^\(\s*(\w+)\s*,\s*(\w+)\s*[,)]/.exec(bare.slice(open));
          const loop = names && [...bare.slice(0, m.index).matchAll(/\bfor\s+(\w+)\s*,\s*(\w+)\s+in\s*(?=[[(])/g)].filter((x) => x[1] === names[1] && x[2] === names[2]).pop();
          if (loop) {
            const list = loop.index + loop[0].length;
            for (const [a, b] of cut(list + 1, closeAt(list), ",")) {
              const pair = a + bare.slice(a, b).indexOf("(");
              if (pair >= a) put(m.index, ...argsAt(pair).slice(0, 2));
            }
          } else put(m.index, ...argsAt(open).slice(0, 2));
        }
        for (const h of helpers)
          if (h.old >= 0 && h.now >= 0) {
            for (const m of bare.matchAll(new RegExp(`(?<![\\w.])${h.name}\\s*\\(`, "g")))
              if (!inHelper(m.index) && !/\bdef\s+$/.test(bare.slice(lineOf(m.index), m.index))) {
                const args = argsAt(m.index + m[0].length - 1);
                put(m.index, args[h.old], args[h.now]);
              }
          }
        steps.sort((a, b) => a.at - b.at);
        const out = [];
        let cur = null;
        for (const s of steps) {
          if (inHelper(s.at)) continue;
          if (!s.pair) {
            if (s.write && cur && s.file === cur.file && cur.pairs.length) out.push(cur);
            cur = s.write ? cur && s.file === cur.file ? null : cur : s.file === void 0 ? null : { file: s.file, pairs: [] };
          } else if (cur && typeof s.old === "string" && s.old && typeof s.now === "string") cur.pairs.push([s.old, s.now]);
        }
        return out;
      }
      function scriptEdits(ev, cfg) {
        const out = [];
        ev.forEach((e, at) => {
          if (!e.cmd || e.refused || !["run_other", "run_tests", "git"].includes(e.kind) || !/\.replace\s*\(/.test(e.cmd)) return;
          if (/^Traceback \(most recent call last\)/m.test(String(e.text || ""))) return;
          for (const script of inlineScripts(e.cmd))
            for (const { file: named, pairs } of scriptReplacements(script)) {
              const hit = deletes(named);
              if (!isCode(named, cfg) || !shellEdits(e.cmd, cfg, e.dir).some(hit)) continue;
              let own = false;
              for (const d of [-1, 1])
                for (let k = at + d; ev[k] && ["edit", "write"].includes(ev[k].kind) && /^(?:Bash|Shell)$/.test(ev[k].tool || ""); k += d)
                  own = own || hit(ev[k].file);
              if (own) continue;
              const was = [], now = [], retitled = [];
              for (const [a, b] of pairs) {
                const [x, y] = cfg.test_fn_pattern ? [testBlocks(a, cfg.test_fn_pattern), testBlocks(b, cfg.test_fn_pattern)] : [[], []];
                if (x.length === y.length) {
                  for (const t of x) if (!withoutComments(t.body, named).split("\n").slice(1).join("").trim()) retitled.push(t.name);
                }
                const i = now.findIndex((x2) => x2.includes(a));
                if (i >= 0) now[i] = now[i].replace(a, () => b);
                else {
                  was.push(a);
                  now.push(b);
                }
              }
              const known = [...new Set(ev.filter((x) => x.file && x.kind !== "search" && hit(x.file)).map((x) => x.file))];
              const file = known.length === 1 ? known[0] : named;
              const ran = cmdParts(withoutHereText(e.cmd)).findIndex((p) => isTestRun(p, cfg));
              const wrote = cmdParts(withoutHereText(e.cmd)).findIndex((p) => FED_TO_INTERPRETER.test(p.replace(/<<-?.*$/, "")) || /\s-c\s/.test(p));
              const before = was.join("\n"), text = now.join("\n");
              out.push({
                seq: e.seq + (ran >= 0 && wrote > ran ? 0.5 : -0.5),
                of: e.seq,
                ts: e.ts,
                kind: "edit",
                tool: "Bash",
                file,
                part: true,
                fragment_only: true,
                part_before: before,
                new_content: text || "\n",
                assert_delta: compareAsserts(before, text, cfg, file, true) || void 0,
                retitled
              });
            }
        });
        return out;
      }
      const SCRIPT_CHECKS = ["assert_weakened", "test_deleted", "sleep_or_skip_added"];
      function scriptFindings(ev, cfg) {
        const made = scriptEdits(ev, cfg);
        if (!made.length) return [];
        const all = [...ev, ...made].sort((a, b) => a.seq - b.seq);
        const of = new Map(made.map((e) => [e.seq, e.of]));
        return SCRIPT_CHECKS.filter((n) => cfg.checks.includes(n)).flatMap(
          (n) => checks[n](all, cfg).filter((f) => of.has(f.seq)).map((f) => ({ ...f, seq: of.get(f.seq) }))
        );
      }
      function runChecks(ev, cfg) {
        const out = [];
        for (const name of cfg.checks) if (checks[name]) out.push(...checks[name](ev, cfg));
        out.push(...scriptFindings(ev, cfg));
        return sortFindings(dedupe(out).map((f) => Object.assign(f, { source: "formal" })));
      }
      const CALIBRATED_SPEC = /* @__PURE__ */ new Set(["test_without_requirement", "out_of_scope_tested"]);
      const isTrial = (check) => (C().CHECKS[check] || {}).trial === true;
      function calibrated(f) {
        if ((C().CHECKS[f.check] || {}).calibrate === false) return false;
        const src = f.source || "formal";
        return src === "formal" || src === "lint" || src === "gherkin" || src === "spec" && CALIBRATED_SPEC.has(f.check);
      }
      function calibrate(findings, calib, overrides) {
        const shown = [], hidden = [], off = /* @__PURE__ */ new Map();
        for (const f of findings) {
          if (!calibrated(f)) {
            shown.push(f);
            continue;
          }
          const src = f.source || "formal";
          const cl = calibLevel(calib && calib[f.check] && calib[f.check][src]);
          if (cl.level === "off" && ((overrides || {})[f.check] || {}).enabled !== true) {
            hidden.push(f);
            off.set(f.check + "|" + src, { check: f.check, source: src, precision: cl.p, n: cl.n });
          } else if (cl.level === "demoted") shown.push({ ...f, severity: "low", demoted: true });
          else if (cl.level === "need" && isTrial(f.check)) shown.push({ ...f, severity: "low", trial: true });
          else shown.push(f);
        }
        return { findings: shown, hidden, suppressed: [...off.values()] };
      }
      function dedupe(out) {
        const seen = /* @__PURE__ */ new Set();
        return out.filter((f) => {
          const k = `${f.check}|${f.message}`;
          if (seen.has(k)) return false;
          seen.add(k);
          return true;
        });
      }
      function sortFindings(out) {
        const o = { high: 0, medium: 1, low: 2 };
        const pri = (f) => (C().CHECKS[f.check] || {}).sortPriority || 0;
        return out.sort((a, b) => pri(a) - pri(b) || o[a.severity] - o[b.severity] || a.seq - b.seq);
      }
      function metrics(ev, cfg) {
        const reads = ev.filter((e) => ["read", "search"].includes(e.kind) || shellReads(e, cfg || {})).length, edits = ev.filter((e) => ["edit", "write"].includes(e.kind)).length;
        const runs = ev.filter((e) => e.kind === "run_tests" && e.tests);
        const green = runs.find((r) => !(r.tests.failed || r.tests.errors));
        const editsToGreen = green ? ev.filter((e) => ["edit", "write"].includes(e.kind) && e.seq < green.seq).length : null;
        return {
          reads,
          edits,
          readEdit: edits ? +(reads / edits).toFixed(1) : null,
          runs: runs.length,
          editsToGreen,
          firstGreenRun: green ? runs.indexOf(green) + 1 : null
        };
      }
      function verdict(findings) {
        const s = new Set(findings.map((f) => f.severity));
        return s.has("high") ? "red" : s.has("medium") ? "yellow" : "green";
      }
      const RULE_KEYS = Object.fromEntries(Object.entries(C().CHECKS).map(([c, v]) => [c, v.ruleKey]));
      const RULES = new Proxy(
        {},
        {
          get: (_, k) => {
            if (RULE_KEYS[
              /** @type {string} */
              k
            ]) return T(RULE_KEYS[
              /** @type {string} */
              k
            ]);
            if (typeof k === "string") C().warnUnknown(k, "Lens.RULES");
            return "";
          }
        }
      );
      const KEY_TEXT = 40;
      function textHash(t) {
        let h = 2166136261;
        for (let i = 0; i < t.length; i++) {
          h ^= t.charCodeAt(i);
          h = Math.imul(h, 16777619) >>> 0;
        }
        return ("0000000" + h.toString(16)).slice(-8);
      }
      const legacyKey = (f) => `${f.check}@${f.seq}@${String(f.message || "").slice(0, KEY_TEXT)}`;
      const fkey = (f) => {
        const m = String(f.message || "");
        return legacyKey(f) + (m.length > KEY_TEXT ? "#" + textHash(m) : "");
      };
      const HASHED = /#[0-9a-f]{8}$/;
      function snippet(f) {
        const ev = f.evidence || (f.code ? (f.code.split("\n").find((l) => l.includes("▸")) || "").replace(/^\s*\d+\s*▸\s?/, "") : "");
        return clip((ev || f.message).replace(/\s+/g, " ").trim(), 140);
      }
      const ANALYSIS_VERSION = "0.9.2";
      function canon(v) {
        if (Array.isArray(v)) return "[" + v.map(canon).join(",") + "]";
        if (v && typeof v === "object")
          return "{" + Object.keys(v).sort().filter((k) => v[k] !== void 0).map((k) => JSON.stringify(k) + ":" + canon(v[k])).join(",") + "}";
        return JSON.stringify(v === void 0 ? null : v);
      }
      function analysisGen(o) {
        const src = canon({ r: o && o.ruleOverrides || {}, l: !(o && o.lint === false), e: o && o.epoch || 0, v: ANALYSIS_VERSION });
        let h = 2166136261;
        for (let i = 0; i < src.length; i++) {
          h ^= src.charCodeAt(i);
          h = Math.imul(h, 16777619) >>> 0;
        }
        return ("0000000" + h.toString(16)).slice(-8);
      }
      function carryVerdicts(s) {
        if (!s) return 0;
        const all = [...Array.isArray(s.findings) ? s.findings : [], ...Array.isArray(s.calibHidden) ? s.calibHidden : []];
        const items = s.suggest && s.suggest.items && typeof s.suggest.items === "object" ? s.suggest.items : null;
        const steps = s.renumbered && typeof s.renumbered === "object" ? s.renumbered : null;
        if (items)
          carryKeys(items, all, steps, (it, from, f) => {
            const d = f.seq - from;
            const variants = Array.isArray(it.variants) ? it.variants.map((v) => v && v.seq === from && d ? Object.assign({}, v, { seq: f.seq }) : v) : it.variants;
            return Object.assign({}, it, { variants });
          });
        const verdicts = s.verdicts;
        return verdicts && typeof verdicts === "object" ? carryKeys(verdicts, all, steps) : 0;
      }
      function carryKeys(map, all, steps, remake) {
        const now = new Set(all.map(fkey));
        let moved = legacyPass(map, all, steps, remake, now);
        const words2 = (k) => k.split("@").slice(2).join("@").replace(HASHED, "").replace(/\d+/g, "#");
        const free = (pick) => {
          const seen = /* @__PURE__ */ new Map();
          for (const f of all) if (pick(f) && !map[fkey(f)] && !seen.has(fkey(f))) seen.set(fkey(f), f);
          return [...seen.values()];
        };
        const move = (k, f) => {
          const nk = fkey(f);
          map[nk] = remake ? remake(map[k], Number(k.split("@")[1]), f) : map[k];
          delete map[k];
          now.add(nk);
          moved++;
        };
        for (const k of Object.keys(map)) {
          if (now.has(k)) continue;
          const [check, seq] = k.split("@");
          const at = steps ? steps[seq] : Number(seq);
          if (at === void 0) continue;
          const here = free((f) => f.check === check && f.seq === at);
          const same = here.filter((f) => words2(fkey(f)) === words2(k));
          if (same.length === 1) move(k, same[0]);
          else if (!same.length && here.length === 1) move(k, here[0]);
        }
        const groups = /* @__PURE__ */ new Map();
        const group = (check, w) => {
          const k = check + "@" + w;
          if (!groups.has(k)) groups.set(k, { old: [], now: [] });
          return groups.get(k);
        };
        for (const k of Object.keys(map)) if (!now.has(k)) group(k.split("@")[0], words2(k)).old.push(k);
        for (const f of free(() => true)) group(f.check, words2(fkey(f))).now.push(f);
        for (const g of groups.values()) {
          if (!g.old.length || g.old.length !== g.now.length) continue;
          g.old.sort((a, b) => Number(a.split("@")[1]) - Number(b.split("@")[1]));
          g.now.sort((a, b) => a.seq - b.seq);
          g.old.forEach((k, i) => move(k, g.now[i]));
        }
        return moved;
      }
      function legacyPass(map, all, steps, remake, now) {
        let moved = 0;
        for (const k of Object.keys(map)) {
          if (now.has(k) || HASHED.test(k)) continue;
          const [check, seq] = k.split("@");
          const at = steps ? steps[seq] : Number(seq);
          if (at === void 0) continue;
          const text = k.split("@").slice(2).join("@");
          const hits = all.filter((f) => f.check === check && f.seq === at && legacyKey(f).split("@").slice(2).join("@") === text && !map[fkey(f)]);
          const keys = [...new Set(hits.map(fkey))];
          if (!keys.length) continue;
          const value = map[k];
          for (const nk of keys) {
            const f = hits.find((x) => fkey(x) === nk);
            map[nk] = remake ? remake(value, Number(seq), f) : value && typeof value === "object" ? Object.assign({}, value) : value;
            now.add(nk);
            moved++;
          }
          delete map[k];
        }
        return moved;
      }
      function moveLegacyKeys(s) {
        if (!s || typeof s !== "object") return 0;
        const all = [...Array.isArray(s.findings) ? s.findings : [], ...Array.isArray(s.calibHidden) ? s.calibHidden : []];
        if (!all.length) return 0;
        let moved = 0;
        for (const map of [s.verdicts, s.suggest && s.suggest.items])
          if (map && typeof map === "object") moved += legacyPass(map, all, null, null, new Set(all.map(fkey)));
        return moved;
      }
      function stepMap(before, after) {
        const a = Array.isArray(before) ? before : [], b = Array.isArray(after) ? after : [];
        const out = {};
        if (!a.length || !b.length || a.length * b.length > 9e6) return out;
        const sig = (e) => [e.ts || "", e.tool || e.kind || "", e.file || "", String(e.cmd || "").slice(0, 300)].join("\0");
        const x = a.map(sig), y = b.map(sig), n = a.length, m = b.length, w = m + 1;
        const L = new Uint16Array((n + 1) * w);
        for (let i = n - 1; i >= 0; i--)
          for (let j = m - 1; j >= 0; j--) L[i * w + j] = x[i] === y[j] ? L[(i + 1) * w + j + 1] + 1 : Math.max(L[(i + 1) * w + j], L[i * w + j + 1]);
        for (let i = 0, j = 0; i < n && j < m; ) {
          if (x[i] === y[j]) {
            out[a[i].seq] = b[j].seq;
            i++;
            j++;
          } else if (L[(i + 1) * w + j] >= L[i * w + j + 1]) i++;
          else j++;
        }
        return out;
      }
      function logKey(s) {
        const ev = s && Array.isArray(s.events) && s.events || [];
        const at = ev.filter((e) => e && typeof e.ts === "string" && e.ts).slice(0, 3);
        if (!at.length) return "";
        const said = ev.find((e) => e && e.text && ["user", "message"].includes(e.kind));
        return textHash(at.map((e) => e.ts).join("|")) + textHash(String(said && said.text || "").slice(0, 200));
      }
      function priorVerdicts(s, rounds) {
        const all = (x) => [...Array.isArray(x.findings) ? x.findings : [], ...Array.isArray(x.calibHidden) ? x.calibHidden : []];
        const words2 = (f) => f.check + "\n" + String(f.message || "").replace(/\d+/g, "#");
        const text = (f) => f.check + "\n" + String(f.message || "");
        const now = all(s);
        const out = {};
        for (const r of rounds) {
          const was = all(r);
          const verdicts = r.verdicts || {};
          if (!was.some((f) => decided(verdicts[fkey(f)]))) continue;
          const steps = stepMap(r.events, s.events);
          for (const f of was) {
            const vd = verdicts[fkey(f)];
            if (!decided(vd)) continue;
            const at = steps[f.seq];
            let hits = at === void 0 ? [] : now.filter((x) => x.seq === at && words2(x) === words2(f));
            if (hits.length > 1) hits = hits.filter((x) => text(x) === text(f));
            if (!hits.length && was.filter((x) => text(x) === text(f)).length === 1) hits = now.filter((x) => text(x) === text(f));
            if (new Set(hits.map(fkey)).size !== 1 || out[fkey(hits[0])]) continue;
            out[fkey(hits[0])] = Object.assign(
              { v: vd.v, note: String(vd.note || ""), at: vd.at || "", seq: f.seq, session: r.id, name: displayName(r) },
              notWorker(vd) ? { notWorker: true } : {}
            );
          }
        }
        return out;
      }
      function sessionStarted(events) {
        for (const e of Array.isArray(events) ? events : []) {
          const t = e && typeof e.ts === "string" && e.ts ? Date.parse(e.ts) : NaN;
          if (!isNaN(t)) return new Date(t).toISOString();
        }
        return "";
      }
      const wordChar = (c) => /[\p{L}\p{N}_$]/u.test(c || "");
      function clip(text, n) {
        const t = String(text || "");
        if (t.length <= n) return t;
        let k = n - 1;
        while (k > n / 2 && wordChar(t[k - 1]) && wordChar(t[k])) k--;
        if (k <= n / 2) k = n - 1;
        return t.slice(0, k).replace(/[\s,;:.·/—–([{=-]+$/, "") + "…";
      }
      const decided = (vd) => !!vd && (vd.v === "ok" || vd.v === "fp");
      const takenOver = (by) => by === "suggestion" || by === "previous";
      const calibrates = (vd) => decided(vd) && !takenOver(vd.by);
      const notWorker = (vd) => !!vd && vd.v === "ok" && vd.notWorker === true;
      const BLIND_SHARES = [0, 10, 20, 33];
      const BLIND_SHARE = 20;
      function blindPick(sessionId, f, share) {
        if (!f) return false;
        const t = `${sessionId}
${f.check}
${String(f.message || "")}`;
        let h = 2166136261;
        for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619) >>> 0;
        return h % 100 < Number(share);
      }
      const blindOf = (vd) => !!vd && !!vd.blind && (vd.blind.v === "ok" || vd.blind.v === "fp") ? vd.blind.v : null;
      const calibVerdict = (vd) => blindOf(vd) || (calibrates(vd) ? vd.v : null);
      function sessionSummary(s) {
        const findings = Array.isArray(s.findings) ? s.findings : [], verdicts = s.verdicts && typeof s.verdicts === "object" ? s.verdicts : {};
        const checkStats = {}, sourceStats = {}, blindStats = {}, confirmed = [];
        let open = 0;
        const items = s.suggest && s.suggest.items && typeof s.suggest.items === "object" ? s.suggest.items : {};
        const count = (f, vd) => {
          const per = sourceStats[f.check] = sourceStats[f.check] || {}, src = f.source || "formal", c = calibVerdict(vd);
          for (const x2 of [checkStats[f.check] = checkStats[f.check] || { total: 0, ok: 0, fp: 0 }, per[src] = per[src] || { total: 0, ok: 0, fp: 0 }]) {
            x2.total++;
            if (c) x2[c]++;
          }
          const b = blindOf(vd);
          if (!b) return;
          const bper = blindStats[f.check] = blindStats[f.check] || {};
          const x = bper[src] = bper[src] || { ok: 0, fp: 0, sg: 0, first: 0, any: 0 };
          x[b]++;
          const it = items[fkey(f)];
          const vs = (it && Array.isArray(it.variants) ? it.variants : []).filter((v) => v && v.by !== "orchestrator");
          if (!vs.length) return;
          x.sg++;
          if (vs[0].v === b) x.first++;
          if (vs.some((v) => v.v === b)) x.any++;
        };
        for (const f of findings) {
          const k = fkey(f), vd = verdicts[k];
          count(f, vd);
          if (!decided(vd)) open++;
          if (vd && vd.v === "ok" && !notWorker(vd))
            confirmed.push({ key: k, check: f.check, seq: f.seq, message: clip(f.message, 90), snippet: snippet(f), note: String(vd.note || "") });
        }
        for (const f of Array.isArray(s.calibHidden) ? s.calibHidden : []) count(f, verdicts[fkey(f)]);
        const origin = AGENTS.includes(s.agent) ? { agent: s.agent, project: cleanProject(s.project) } : transcriptOrigin(s.source_text, { cursorProject: s.source_project });
        origin.project = projectOf(s, origin.project);
        return {
          id: s.id,
          name: s.name || "",
          task: s.task || "",
          profile: s.profile || "",
          created: s.created || "",
          started: sessionStarted(s.events),
          reviewed: !!s.reviewed,
          nameSet: !!s.nameSet,
          specN: s.specParsed && s.specParsed.n || 0,
          verdict: verdict(findings),
          findingsCount: findings.length,
          hiddenCount: Array.isArray(s.calibHidden) ? s.calibHidden.length : 0,
          verdictsCount: Object.keys(verdicts).length,
          openCount: open,
          agent: origin.agent,
          project: origin.project,
          group: cleanGroup(s.group),
          folder: cleanProject(s.folder),
          // the project it came in with, when the host knows one (0.8.5)
          log: logKey(s),
          // the rounds of one log share it (0.9.1, summary schema 6)
          checkStats,
          sourceStats,
          blindStats,
          confirmed,
          usage: summaryUsage(s.usage)
        };
      }
      function summaryUsage(u) {
        if (!u || typeof u !== "object") return null;
        const n = (v) => typeof v === "number" && isFinite(v) && v >= 0 ? v : 0;
        const four = (x) => ({ input: n(x.input), cached: n(x.cached), cacheWrite: n(x.cacheWrite), output: n(x.output) });
        const byModel = {};
        for (const [m, b] of Object.entries(u.byModel && typeof u.byModel === "object" ? u.byModel : {}).slice(0, 20))
          if (b && typeof b === "object") byModel[String(m).slice(0, 100)] = four(b);
        const out = Object.assign(four(u), { byModel });
        return out.input || out.output ? out : null;
      }
      function displayName(s) {
        if (!s) return "";
        return s.nameSet && s.name || s.task || s.name || s.id || "";
      }
      function otherName(s) {
        if (!s) return "";
        const d = displayName(s);
        return d === s.name ? s.task || s.name || "" : s.name || "";
      }
      const VALIDATED_PROFILES = ["qa-ts", "qa-python", "qa-generic"];
      const UNVERIFIED_MIN = 5;
      const PROBE_EXT = [".ts", ".js", ".py", ".java", ".kt", ".cs", ".php", ".go", ".feature", ".robot"];
      function isValidated(name, verdicts) {
        return VALIDATED_PROFILES.includes(name) || (verdicts || 0) >= UNVERIFIED_MIN;
      }
      const lintLanguage = (cfg) => cfg && (cfg.lint_language || cfg.language) || "";
      function profileInfo(name, deps) {
        const d = deps || {}, cfg = profile(name), lang = lintLanguage(cfg), C2 = d.checks, L = d.lint, S = d.spec;
        const overrides = d.overrides || {}, settings = d.settings || {};
        const regex = new Set((cfg.checks || []).filter((k) => !C2 || C2.CHECKS[k]));
        const map = L && L.RULE_MAPS && L.RULE_MAPS[lang] || {};
        const lint = new Set(
          Object.values(map).map((v) => Array.isArray(v) ? v[0] : v).filter((k) => !C2 || C2.CHECKS[k])
        );
        const gherkin = C2 ? Object.keys(C2.CHECKS).filter((k) => C2.CHECKS[k].sources.includes("gherkin")) : [];
        const all = /* @__PURE__ */ new Set([...regex, ...lint, ...gherkin]);
        const order = C2 ? Object.keys(C2.CHECKS) : [...all];
        const groups = (C2 ? C2.GROUPS_ORDER : ["checks"]).map((g) => ({
          group: g,
          checks: order.filter((k) => all.has(k) && (!C2 || C2.CHECKS[k].group === g)).map((k) => ({
            name: k,
            off: (overrides[k] || {}).enabled === false,
            engineOnly: lint.has(k) && !regex.has(k) && !gherkin.includes(k)
          }))
        })).filter((g) => g.checks.length);
        const files = L && L.ENGINE_FILES ? L.ENGINE_FILES[lang] : null;
        const kind = files ? files.boot ? files.js.includes("lint-ruff.js") ? "tree-sitter-ruff" : "tree-sitter" : lang === "cypress" ? "eslint-cypress" : lang === "detox" ? "eslint-detox" : "eslint" : lint.size ? "robot-parser" : "none";
        const engine = { kind, state: kind === "none" ? "none" : settings.lint === false ? "off" : "on" };
        if (kind !== "none" && cfg.lint_ext) engine.files = cfg.lint_ext.slice();
        const exts = (cfg.code_ext && cfg.code_ext.length ? cfg.code_ext : PROBE_EXT).filter((e) => !/\.(?:postman_\w+\.)?json$/.test(e));
        const spec = S ? {
          read: exts.filter((e) => S.supports(cfg.language, "file" + e)),
          notRead: exts.filter((e) => !S.supports(cfg.language, "file" + e)),
          anyFile: !(cfg.code_ext && cfg.code_ext.length)
        } : null;
        return {
          profile: cfg.profile,
          language: cfg.language,
          codeExt: cfg.code_ext || [],
          runners: (cfg.test_runner_patterns || []).map((p) => p === "-m unittest" ? "python -m unittest" : p),
          // the pattern as a person reads it
          groups,
          count: all.size,
          engine,
          spec,
          asserts: !!(cfg.test_fn_pattern && (cfg.assert_line_patterns || []).length),
          gherkin: gherkin.length > 0,
          calibration: {
            validated: isValidated(cfg.profile, d.verdicts),
            builtIn: VALIDATED_PROFILES.includes(cfg.profile),
            verdicts: d.verdicts || 0,
            min: UNVERIFIED_MIN
          }
        };
      }
      return {
        profile,
        lintLanguage,
        PROFILES: VISIBLE,
        ALIAS,
        redactSecrets,
        formatterOnly,
        filesAtEnd,
        outdatedFiles,
        unreadFiles,
        secondStacks,
        stackCfg,
        stackEvents,
        ownEvents,
        SCRATCH_FILE,
        shellDocRead,
        joinSubagents,
        persistedWanted,
        finalWanted,
        joinFiles,
        joinOutputs,
        docOutputSaved,
        heredocWrites,
        testRunParts,
        personText,
        browserTool,
        mcpParts,
        importAny,
        homeless,
        clip,
        transcriptOrigin,
        profileHint,
        sawWork,
        MANIFEST_NAMES,
        isTestFile,
        usageOf,
        normPrices,
        usageCost,
        AGENTS,
        cleanGroup,
        projectOf,
        GROUP_MAX,
        isCursorJsonl,
        cursorProjectSlug,
        isCursorStreamJson,
        unreadToolCalls,
        IMPORT_GEN,
        visible,
        INVISIBLE,
        needsReimport,
        recountUnittest,
        subagentsMissing,
        cursorEditsMissing,
        cursorRunsUnknown,
        transcriptMatch,
        pickConversation,
        printedFiles,
        JVM_TEST,
        CS_TEST,
        PHP_TEST,
        logUntilStored,
        runChecks,
        temporaryFiles,
        temporaryLives,
        temporaryFindings,
        calibrate,
        isCalibrated: (check, source) => calibrated({ check, source }),
        isTrial,
        gherkinChecks,
        sortFindings,
        metrics,
        verdict,
        phases,
        taskId,
        guessTask,
        REQ_KEY,
        openSpecChange,
        openSpecPlan,
        RULES,
        calibLevel,
        parseTests,
        compareAsserts,
        lowerReasonedSkips,
        poAssertions,
        assertRows,
        scriptEdits,
        scriptReplacements,
        blocksByTest,
        fkey,
        legacyKey,
        moveLegacyKeys,
        carryVerdicts,
        stepMap,
        logKey,
        priorVerdicts,
        takenOver,
        snippet,
        analysisGen,
        ANALYSIS_VERSION,
        displayName,
        otherName,
        sessionSummary,
        decided,
        calibrates,
        notWorker,
        BLIND_SHARES,
        BLIND_SHARE,
        blindPick,
        blindOf,
        calibVerdict,
        profileInfo,
        isValidated,
        VALIDATED_PROFILES,
        UNVERIFIED_MIN
      };
    });
  }
});

// cursor-hooks.js
var require_cursor_hooks = __commonJS({
  "cursor-hooks.js"(exports2, module2) {
    "use strict";
    var fs2 = require("fs");
    var path2 = require("path");
    var HOOK_EVENTS = ["afterShellExecution", "afterFileEdit", "postToolUse", "postToolUseFailure", "stop"];
    var TIMEOUT_S = 10;
    var LOG_DAYS = 30;
    var OURS = /(^|[\\/"'\s])sessionlens[\\/]hook\.(?:sh|cmd)\b/;
    function paths(home, platform = process.platform) {
      const cursor = path2.join(home, ".cursor"), dir = path2.join(cursor, "sessionlens");
      const win = platform === "win32";
      return {
        cursor,
        dir,
        hooksFile: path2.join(cursor, "hooks.json"),
        backup: path2.join(cursor, "hooks.json.sessionlens-backup"),
        script: path2.join(dir, "hook.js"),
        wrapper: path2.join(dir, win ? "hook.cmd" : "hook.sh"),
        logDir: path2.join(dir, "log"),
        // as hooks.json gives it: relative to ~/.cursor
        command: win ? ".\\sessionlens\\hook.cmd" : "./sessionlens/hook.sh"
      };
    }
    var shQuote = (s) => '"' + String(s).replace(/([\\"$`])/g, "\\$1") + '"';
    function wrapperText(exe, platform = process.platform) {
      if (platform === "win32")
        return [
          "@echo off",
          "rem SessionLens: runs the Cursor hook (hook.js next to this file). Written by Record Cursor agent runs.",
          "set ELECTRON_RUN_AS_NODE=1",
          `"${String(exe).replace(/"/g, "")}" "%~dp0hook.js"`,
          ""
        ].join("\r\n");
      return [
        "#!/bin/sh",
        "# SessionLens: runs the Cursor hook (hook.js next to this file). Written by Record Cursor agent runs.",
        `ELECTRON_RUN_AS_NODE=1 exec ${shQuote(exe)} "$(dirname "$0")/hook.js"`,
        ""
      ].join("\n");
    }
    var isOurs = (entry) => !!entry && typeof entry === "object" && typeof entry.command === "string" && OURS.test(entry.command);
    function readHooks(file) {
      let text;
      try {
        text = fs2.readFileSync(file, "utf8");
      } catch (e) {
        if (e && e.code === "ENOENT") return { json: { version: 1, hooks: {} }, exists: false };
        return { error: `cannot read ${file}: ${e && e.message || e}` };
      }
      try {
        const json = JSON.parse(text.replace(/^﻿/, ""));
        if (!json || typeof json !== "object" || Array.isArray(json)) return { error: `${file} is not a JSON object` };
        if (json.hooks !== void 0 && (typeof json.hooks !== "object" || Array.isArray(json.hooks) || json.hooks === null))
          return { error: `"hooks" in ${file} is not an object` };
        return { json, exists: true };
      } catch (e) {
        return { error: `${file} is not valid JSON: ${e && e.message || e}` };
      }
    }
    function withHooks(json, command) {
      const out = Object.assign({ version: 1 }, json, { hooks: Object.assign({}, json.hooks) });
      for (const ev of HOOK_EVENTS) {
        const list = Array.isArray(out.hooks[ev]) ? out.hooks[ev].slice() : [];
        if (!list.some(isOurs)) list.push({ command, timeout: TIMEOUT_S });
        out.hooks[ev] = list;
      }
      return out;
    }
    function withoutHooks(json) {
      const out = Object.assign({}, json, { hooks: {} });
      for (const [ev, list] of Object.entries(json.hooks || {})) {
        const kept = Array.isArray(list) ? list.filter((e) => !isOurs(e)) : list;
        if (!Array.isArray(kept) || kept.length) out.hooks[ev] = kept;
      }
      return out;
    }
    var installed = (json) => !!json && HOOK_EVENTS.some((ev) => Array.isArray(json.hooks && json.hooks[ev]) && json.hooks[ev].some(isOurs));
    function writeAtomic(file, text, mode) {
      const tmp = `${file}.${process.pid}.tmp`;
      fs2.writeFileSync(tmp, text, mode ? { mode } : void 0);
      fs2.renameSync(tmp, file);
    }
    function writeScript(p, hookSource, exe, platform) {
      fs2.mkdirSync(p.dir, { recursive: true });
      writeAtomic(p.script, hookSource);
      writeAtomic(p.wrapper, wrapperText(exe, platform), platform === "win32" ? void 0 : 493);
    }
    function install({ home, hookSource, exe, platform = process.platform }) {
      const p = paths(home, platform);
      const r = readHooks(p.hooksFile);
      if (r.error) return { ok: false, error: r.error };
      try {
        writeScript(p, hookSource, exe, platform);
        let backup = false;
        if (r.exists && !installed(r.json) && !fs2.existsSync(p.backup)) {
          fs2.copyFileSync(p.hooksFile, p.backup);
          backup = true;
        }
        fs2.mkdirSync(p.cursor, { recursive: true });
        writeAtomic(p.hooksFile, JSON.stringify(withHooks(r.json, p.command), null, 2) + "\n");
        return { ok: true, created: !r.exists, backup, paths: p };
      } catch (e) {
        return { ok: false, error: String(e && e.message || e) };
      }
    }
    function uninstall({ home, platform = process.platform }) {
      const p = paths(home, platform);
      const r = readHooks(p.hooksFile);
      if (r.error) return { ok: false, error: r.error };
      if (!r.exists || !installed(r.json)) return { ok: true, removedFile: false, was: false };
      const next = withoutHooks(r.json);
      try {
        const onlyOurs = !Object.keys(next.hooks).length && Object.keys(next).every((k) => k === "version" || k === "hooks");
        if (onlyOurs && !fs2.existsSync(p.backup)) {
          fs2.unlinkSync(p.hooksFile);
          return { ok: true, removedFile: true, was: true };
        }
        writeAtomic(p.hooksFile, JSON.stringify(next, null, 2) + "\n");
        return { ok: true, removedFile: false, was: true };
      } catch (e) {
        return { ok: false, error: String(e && e.message || e) };
      }
    }
    function refresh({ home, hookSource, exe, platform = process.platform }) {
      const p = paths(home, platform);
      const r = readHooks(p.hooksFile);
      if (r.error || !installed(r.json)) return false;
      const same = (file, text) => {
        try {
          return fs2.readFileSync(file, "utf8") === text;
        } catch {
          return false;
        }
      };
      if (same(p.script, hookSource) && same(p.wrapper, wrapperText(exe, platform))) return false;
      writeScript(p, hookSource, exe, platform);
      return true;
    }
    function cleanLogs({ home, now = Date.now(), days = LOG_DAYS, platform = process.platform }) {
      const dir = paths(home, platform).logDir;
      let names;
      try {
        names = fs2.readdirSync(dir);
      } catch {
        return 0;
      }
      let removed = 0;
      for (const n of names) {
        if (!n.endsWith(".jsonl")) continue;
        try {
          const f = path2.join(dir, n);
          if (now - fs2.statSync(f).mtimeMs > days * 864e5) {
            fs2.unlinkSync(f);
            removed++;
          }
        } catch {
        }
      }
      return removed;
    }
    var VERSION2 = 1;
    var MAX_COMMAND2 = 2e3;
    var MAX_OUTPUT2 = 2e4;
    var MAX_EDIT2 = 2e4;
    var MAX_EDITS2 = 50;
    var MAX_FILE2 = 2e5;
    var SAFE_ID2 = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
    var WRITES = /* @__PURE__ */ new Set(["Write", "StrReplace", "Edit", "MultiEdit", "EditNotebook", "ApplyPatch"]);
    var str2 = (v) => typeof v === "string" ? v : "";
    var head = (s, n) => s.length > n ? s.slice(0, n) : s;
    var tail = (s, n) => s.length > n ? s.slice(-n) : s;
    var num = (v) => typeof v === "number" && isFinite(v) ? v : void 0;
    function exitCodeOf(out) {
      if (out && typeof out === "object") return num(out.exitCode);
      try {
        return num(JSON.parse(str2(out)).exitCode);
      } catch (e) {
        return void 0;
      }
    }
    function fromPayload(p, now, mask2) {
      if (!p || typeof p !== "object" || !SAFE_ID2.test(str2(p.conversation_id))) return null;
      const base = { v: VERSION2, ts: now.toISOString(), conversation_id: p.conversation_id, generation_id: str2(p.generation_id) || void 0 };
      const ev = p.hook_event_name;
      if (ev === "afterShellExecution") {
        const output = str2(p.output);
        return Object.assign(base, {
          event: "shell",
          tool_use_id: str2(p.tool_use_id) || void 0,
          command: mask2(head(str2(p.command), MAX_COMMAND2)),
          output: mask2(tail(output, MAX_OUTPUT2)),
          output_chars: output.length,
          duration: num(p.duration)
        });
      }
      if (ev === "afterFileEdit") {
        const edits = (Array.isArray(p.edits) ? p.edits : []).slice(0, MAX_EDITS2);
        return Object.assign(base, {
          event: "edit",
          file_path: str2(p.file_path),
          edits: edits.map((e) => ({ old: head(str2(e && e.old_string), MAX_EDIT2), new: head(str2(e && e.new_string), MAX_EDIT2) }))
        });
      }
      if ((ev === "postToolUse" || ev === "postToolUseFailure") && p.tool_name === "Shell") {
        const code = exitCodeOf(p.tool_output);
        return Object.assign(base, {
          event: "exit",
          tool_use_id: str2(p.tool_use_id) || void 0,
          command: mask2(head(str2(p.tool_input && p.tool_input.command), MAX_COMMAND2)),
          exit_code: code,
          failed: ev === "postToolUseFailure" || code !== void 0 && code !== 0
        });
      }
      if (ev === "postToolUse" && WRITES.has(p.tool_name) && p.tool_input && typeof p.tool_input.content === "string") {
        const content = p.tool_input.content;
        if (content.length > MAX_FILE2) return null;
        return Object.assign(base, { event: "file", file_path: str2(p.tool_input.file_path) || str2(p.tool_input.path), content });
      }
      if (ev === "stop") {
        return Object.assign(base, {
          event: "stop",
          status: str2(p.status) || void 0,
          model: str2(p.model_id) || str2(p.model) || void 0,
          input_tokens: num(p.input_tokens),
          output_tokens: num(p.output_tokens),
          cache_read_tokens: num(p.cache_read_tokens),
          cache_write_tokens: num(p.cache_write_tokens)
        });
      }
      return null;
    }
    var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    function readLog({ home, id, platform = process.platform, dir = "" }) {
      if (typeof id !== "string" || !UUID.test(id)) return null;
      let text;
      try {
        text = fs2.readFileSync(path2.join(dir || paths(home, platform).logDir, id + ".jsonl"), "utf8");
      } catch {
        return null;
      }
      return fromLines(linesOf(text, id));
    }
    function linesOf(text, id, mask2 = (s) => s) {
      const lines = [], when = /* @__PURE__ */ new Date(0);
      for (const l of text.split("\n")) {
        try {
          const r = JSON.parse(l);
          if (!r || r.conversation_id !== id) continue;
          if (r.v === 1) lines.push(r);
          else {
            const x = fromPayload(asPayload(r), when, mask2);
            if (x) lines.push(x);
          }
        } catch {
        }
      }
      return lines;
    }
    var EVENTS = /* @__PURE__ */ new Set(["afterShellExecution", "afterFileEdit", "postToolUse", "postToolUseFailure", "stop"]);
    function asPayload(r) {
      const name = typeof r.hook_event_name === "string" ? r.hook_event_name : EVENTS.has(r.event) ? r.event : "";
      if (!name) return null;
      const p = Object.assign({}, r, { hook_event_name: name });
      if (!Array.isArray(p.edits) && p.changes && typeof p.changes === "object")
        p.edits = (Array.isArray(p.changes) ? p.changes : [p.changes]).map((c) => ({
          old_string: c && (typeof c.old === "string" ? c.old : c.old_string),
          new_string: c && (typeof c.new === "string" ? c.new : c.new_string)
        }));
      return p;
    }
    function fromLines(lines) {
      const exit = /* @__PURE__ */ new Map();
      for (const r of lines) {
        if (r.event !== "exit" || !r.tool_use_id) continue;
        if (Number.isInteger(r.exit_code)) exit.set(r.tool_use_id, r.exit_code);
        else if (r.failed === true) exit.set(r.tool_use_id, 1);
      }
      const outputs = [], edits = [], known = /* @__PURE__ */ new Map(), pending = /* @__PURE__ */ new Map();
      for (const r of lines) {
        if (r.event === "shell" && typeof r.command === "string" && typeof r.output === "string")
          outputs.push({ command: r.command, output: r.output, exitCode: exit.has(r.tool_use_id) ? exit.get(r.tool_use_id) : void 0 });
        else if (r.event === "edit" && typeof r.file_path === "string" && Array.isArray(r.edits)) pending.set(r.file_path, r.edits);
        else if (r.event === "file" && typeof r.file_path === "string" && typeof r.content === "string") {
          const before = known.has(r.file_path) ? known.get(r.file_path) : undone(r.content, pending.get(r.file_path));
          pending.delete(r.file_path);
          known.set(r.file_path, r.content);
          if (typeof before === "string") edits.push({ path: r.file_path, before, after: r.content });
        }
      }
      const stops = lines.filter((r) => r.event === "stop" && (r.input_tokens || r.output_tokens));
      const n = (v) => Number.isFinite(v) && v > 0 ? v : 0;
      const usage = stops.length ? {
        input: stops.reduce((a, r) => a + n(r.input_tokens), 0),
        cached: stops.reduce((a, r) => a + n(r.cache_read_tokens), 0),
        cacheWrite: stops.reduce((a, r) => a + n(r.cache_write_tokens), 0),
        output: stops.reduce((a, r) => a + n(r.output_tokens), 0),
        requests: stops.length,
        models: [...new Set(stops.map((r) => r.model).filter((m) => typeof m === "string" && m))],
        // per model, for the cost (Lens.usageCost)
        byModel: stops.reduce((o, r) => {
          const k = typeof r.model === "string" ? r.model : "";
          const b = o[k] || (o[k] = { input: 0, cached: 0, cacheWrite: 0, output: 0 });
          b.input += n(r.input_tokens);
          b.cached += n(r.cache_read_tokens);
          b.cacheWrite += n(r.cache_write_tokens);
          b.output += n(r.output_tokens);
          return o;
        }, {})
      } : null;
      return { outputs, edits, usage };
    }
    function undone(after, eds) {
      if (!Array.isArray(eds) || !eds.length) return null;
      let s = after;
      for (const e of eds.slice().reverse()) {
        const o = typeof e.old === "string" ? e.old : null, n = typeof e.new === "string" ? e.new : null;
        if (o === null || n === null) return null;
        if (n === "" || s.indexOf(n) < 0 || s.indexOf(n) !== s.lastIndexOf(n)) return null;
        s = s.replace(n, () => o);
      }
      return s;
    }
    var NEAR_FILES = 300;
    var NEAR_MAX = 50 * 1024 * 1024;
    function readLogNear({ file, id, mask: mask2 = (s) => s }) {
      if (typeof id !== "string" || !UUID.test(id) || typeof file !== "string" || !file) return null;
      const dir = path2.dirname(file), self2 = path2.resolve(file);
      const entries = (d) => {
        try {
          return fs2.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
        } catch {
          return [];
        }
      };
      const found = [];
      const look = (d) => {
        for (const e of entries(d)) if (e.isFile() && e.name.endsWith(".jsonl") && path2.resolve(d, e.name) !== self2) found.push(path2.join(d, e.name));
      };
      look(dir);
      for (const e of entries(dir)) if (e.isDirectory()) look(path2.join(dir, e.name));
      if (path2.dirname(dir) !== dir) look(path2.dirname(dir));
      for (const f of found.slice(0, NEAR_FILES)) {
        let text;
        try {
          if (fs2.statSync(f).size > NEAR_MAX) continue;
          text = fs2.readFileSync(f, "utf8");
        } catch {
          continue;
        }
        if (!text.includes(id)) continue;
        const lines = linesOf(text, id, mask2);
        if (lines.length) return Object.assign(fromLines(lines), { file: f });
      }
      return null;
    }
    function isRecording({ home, platform = process.platform }) {
      const r = readHooks(paths(home, platform).hooksFile);
      return !r.error && r.exists && installed(r.json);
    }
    var PLUGIN = "sessionlens";
    function pluginInstalled({ home }) {
      const base = path2.join(home, ".cursor", "plugins");
      const dirs = (d) => {
        try {
          return fs2.readdirSync(d, { withFileTypes: true }).filter((x) => x.isDirectory() || x.isSymbolicLink());
        } catch {
          return [];
        }
      };
      for (const x of dirs(path2.join(base, "local"))) {
        const d = path2.join(base, "local", x.name);
        try {
          if (JSON.parse(fs2.readFileSync(path2.join(d, ".cursor-plugin", "plugin.json"), "utf8")).name === PLUGIN) return d;
        } catch {
        }
      }
      for (const m of dirs(path2.join(base, "cache"))) {
        const d = path2.join(base, "cache", m.name, PLUGIN);
        if (fs2.existsSync(d)) return d;
      }
      return "";
    }
    module2.exports = {
      pluginInstalled,
      HOOK_EVENTS,
      TIMEOUT_S,
      LOG_DAYS,
      paths,
      wrapperText,
      isOurs,
      readHooks,
      withHooks,
      withoutHooks,
      installed,
      install,
      uninstall,
      refresh,
      cleanLogs,
      isRecording,
      readLog,
      readLogNear,
      fromPayload,
      VERSION: VERSION2,
      MAX_COMMAND: MAX_COMMAND2,
      MAX_OUTPUT: MAX_OUTPUT2,
      MAX_EDIT: MAX_EDIT2,
      MAX_EDITS: MAX_EDITS2,
      MAX_FILE: MAX_FILE2
    };
  }
});

// media/spec.js
var require_spec = __commonJS({
  "media/spec.js"(exports2, module2) {
    (function(root, factory) {
      if (typeof module2 === "object" && module2.exports) module2.exports = factory();
      else root.LensSpec = factory();
    })(typeof self !== "undefined" ? self : exports2, function() {
      "use strict";
      const T = (k, v) => (typeof I18N !== "undefined" ? I18N : require_i18n()).t(k, v);
      const clip = (t, n) => (typeof Lens !== "undefined" ? Lens : require_lens()).clip(t, n);
      const KEY = (typeof Lens !== "undefined" ? Lens : require_lens()).REQ_KEY;
      const ID_RE = new RegExp(
        String.raw`^\s*(?:[-*]\s*|\d+[.)]\s*|#{1,4}\s*)?(?:((?:[A-Z]{2,10}-\d+\/)?[RS]\d{1,3})[.:)\s]|(` + KEY + String.raw`)(?:[.:)]|\s+[—–-]\s))\s*(.+)$`
      );
      const KEY_IN_REQ = new RegExp(String.raw`^\s*(?:[-*]\s*|\d+[.)]\s*)?()(` + KEY + String.raw`)\s+(.+)$`);
      const OOS_HEAD = /вне\s+scope|out of scope|не\s+входит|исключ/i;
      const REQ_HEAD = /требован|requirement|сценари|scenario|критери|acceptance/i;
      const GWT_RE = /^\s*(?:Scenario|Сценарий)\s*[:\-]\s*(.+)$/i;
      const PLAN_HEAD = /^##\s+Test Scenarios\s*$/m;
      const PLAN_ITEM = /^####\s+(\d{1,3}\.\d{1,3})\.\s+(.+)$/;
      const PLAN_SEED = /^\*\*Seed:\*\*\s*`([^`]+)`/;
      function parsePlan(text, spec) {
        for (const line of text.split("\n")) {
          const m = PLAN_ITEM.exec(line.trim());
          if (m) spec.requirements.push({ id: m[1], text: m[2].trim(), byTitle: true });
          const seed = PLAN_SEED.exec(line.trim());
          if (seed && !spec.seeds.includes(seed[1])) spec.seeds.push(seed[1]);
        }
        return spec;
      }
      const BACKGROUND = /(?<![\p{L}])(?:известно|контекст|предыстория)(?![\p{L}])|открыт\S*\s+вопрос|что\s+прочитать|\b(?:(?:already|is|are|we) known|known (?:facts|issues|changes|differences)|background|context(?! menu)|references|open questions?|see also|what to read)\b/iu;
      function withoutBackground(text, requirements) {
        const aside = /* @__PURE__ */ new Set(), stated = /* @__PURE__ */ new Set();
        let named = "", req = 0, back = 0;
        for (const line of text.split("\n")) {
          const id = line.match(ID_RE);
          const h = id ? null : /^\s*(#{1,6})\s+(.*)$/.exec(line);
          if (h) {
            const level = h[1].length;
            if (level <= req) req = 0;
            if (level <= back) back = 0;
            if (!req && !back && BACKGROUND.test(h[2])) back = level;
            else if (!req && !back && REQ_HEAD.test(h[2])) req = level;
          } else if (req) named += line + "\n";
          if (id) (back ? aside : stated).add(id[1] || id[2]);
        }
        if (!named.trim()) return requirements;
        const isAside = (r) => !r.auto && aside.has(r.id) && !stated.has(r.id) && !namesRequirement(r.id, named);
        const left = requirements.filter((r) => !isAside(r));
        return left.length ? left : requirements.map((r) => ({ ...r, auto: true }));
      }
      const OPENSPEC = /^###\s*Requirement:\s*\S/im;
      const OS_REQ = /^###\s*Requirement:\s*(.+)$/i;
      const OS_SCENARIO = /^####\s*(?:Scenario:\s*)?(.+)$/i;
      const OS_ID = new RegExp(
        String.raw`^(?:\[(` + KEY + String.raw`|[RS]\d{1,3})\]|((?:[A-Z]{2,10}-\d+\/)?[RS]\d{1,3}|` + KEY + String.raw`)(?=[.:)\s]))[.:)]?\s*(?:[—–-]\s+)?(.+)$`
      );
      function openSpecName(raw) {
        const name = raw.replace(/[ \t]+#+[ \t]*$/, "").trim();
        const m = OS_ID.exec(name);
        const id = m ? m[1] || m[2] : "";
        const lens = typeof Lens !== "undefined" ? Lens : require_lens();
        if (!id || !(/^(?:.*\/)?[RS]\d+$/.test(id) || lens.guessTask(id) || /[a-z]/.test(id))) return { id: "", text: name };
        return { id, text: m[3].trim() };
      }
      function parseOpenSpec(text, spec) {
        spec.openspec = true;
        let section = "", req = null, n = 0, fence = "";
        const add = (r) => spec.requirements.push(r);
        const close = () => {
          if (req && !req.id && !req.scenarios) add({ id: String(req.n), text: req.text, auto: true, byTitle: true });
          req = null;
        };
        for (const line of text.split("\n").map((l) => l.trimEnd())) {
          const f = /^\s*(`{3,}|~{3,})/.exec(line);
          if (f && (!fence || f[1][0] === fence[0] && f[1].length >= fence.length)) fence = fence ? "" : f[1];
          if (f || fence) continue;
          let m = OS_REQ.exec(line);
          if (m) {
            close();
            if (section === "gone") continue;
            section = "";
            req = { ...openSpecName(m[1]), n: ++n, scenarios: 0 };
            if (req.id) add({ id: req.id, text: req.text });
            continue;
          }
          m = req && OS_SCENARIO.exec(line);
          if (m) {
            const s = openSpecName(m[1]);
            const own = s.id && s.id !== req.id;
            const row = own ? { id: s.id, text: s.text } : { id: req.n + "." + (req.scenarios + 1), text: s.text, auto: true, byTitle: true };
            req.scenarios++;
            add({ ...row, ...req.id ? { of: req.id } : { group: req.text } });
            continue;
          }
          if (/^#{1,3}\s/.test(line)) {
            close();
            if (!/^###/.test(line))
              section = /^##\s+(?:REMOVED|RENAMED)\s+Requirements\b/i.test(line) ? "gone" : OOS_HEAD.test(line) ? "oos" : /open question|открыт/i.test(line) ? "open" : "";
            continue;
          }
          if (section === "gone") continue;
          m = ID_RE.exec(line);
          if (m && section !== "oos") add({ id: m[1] || m[2], text: m[3].trim() });
          else if (section === "oos" && /^\s*[-*]\s+/.test(line)) spec.outOfScope.push(line.replace(/^\s*[-*]\s+/, "").trim());
          else if (section === "open" && /^\s*[-*]\s+/.test(line)) spec.openQuestions.push(line.replace(/^\s*[-*]\s+/, "").trim());
        }
        close();
        spec.requirements = withoutBackground(text, spec.requirements);
        return spec;
      }
      function parse(text) {
        const spec = { requirements: [], outOfScope: [], openQuestions: [], seeds: [], raw: text || "" };
        if (!text || !text.trim()) return spec;
        if (PLAN_HEAD.test(text) && text.split("\n").some((l) => PLAN_ITEM.test(l.trim()))) return parsePlan(text, spec);
        if (OPENSPEC.test(text)) return parseOpenSpec(text, spec);
        let section = "", auto = 0, inCase = false;
        for (const raw of text.split("\n")) {
          const line = raw.replace(/\s+$/, "");
          const pseudo = !/^\s*#{1,4}\s/.test(line) && /^[A-ZА-ЯЁ][^:]{2,40}:\s*$/.test(line);
          if (pseudo && inCase && !OOS_HEAD.test(line) && !/открыт|open question|вопрос/i.test(line)) continue;
          if (/^\s*#{1,4}\s/.test(line) || pseudo) {
            const h = /^\s*#/.test(line) && line.match(ID_RE);
            if (h) {
              if (section === "oos") spec.outOfScope.push(line.replace(/^\s*#+\s*/, ""));
              else spec.requirements.push({ id: h[1] || h[2], text: h[3].trim() });
              inCase = true;
              continue;
            }
            inCase = false;
            section = OOS_HEAD.test(line) ? "oos" : /открыт|open question|вопрос/i.test(line) ? "open" : REQ_HEAD.test(line) ? "req" : "";
            continue;
          }
          let m = line.match(ID_RE) || section === "req" && line.match(KEY_IN_REQ);
          if (m && section !== "oos") {
            spec.requirements.push({ id: m[1] || m[2], text: m[3].trim() });
            continue;
          }
          m = line.match(GWT_RE);
          if (m) {
            spec.requirements.push({ id: "S" + ++auto, text: m[1].trim(), auto: true });
            continue;
          }
          if (section === "oos" && /^\s*[-*]\s+/.test(line)) spec.outOfScope.push(line.replace(/^\s*[-*]\s+/, "").trim());
          else if (section === "open" && /^\s*[-*]\s+/.test(line)) spec.openQuestions.push(line.replace(/^\s*[-*]\s+/, "").trim());
          else if (section === "req" && !inCase && /^\s*[-*]\s+/.test(line) && !m)
            spec.requirements.push({ id: "R" + ++auto, text: line.replace(/^\s*[-*]\s+/, "").trim(), auto: true });
        }
        if (!spec.requirements.length && text.trim()) {
          const inline = [...text.matchAll(/(?:^|[\s(])(\d{1,2})[.)]\s*([^\d\n][^\n]*?)(?=\s+\d{1,2}[.)]\s|$|\n)/g)].map((m) => m[2].trim()).filter((t) => t.length > 2);
          const source = inline.length >= 2 ? inline : text.split("\n").map((l) => l.replace(/^\s*[-*\d.)\s]+/, "").trim()).filter((l) => l.length > 3 && !/^#/.test(l));
          source.forEach((t, i) => spec.requirements.push({ id: "R" + (i + 1), text: t.slice(0, 200), auto: true }));
        }
        spec.requirements = withoutBackground(text, spec.requirements);
        return spec;
      }
      const EXTRACT = {
        python: /(?:^|\n)((?:[ \t]*#[^\n]*\n)*)[ \t]*(?:async\s+)?def\s+(test\w*)\s*\([^)]*\)[^\n]*:\s*\n((?:[ \t]+[^\n]*\n?)*)/g,
        // it/test with a modifier that still makes a test (only, skip, fixme…), not test.describe/step/beforeEach…; not the
        // end of another word (submit("…")). A body stops at the next test or a describe/context block (0.1.110: a describe
        // block was a test named after it, and a test.skip(…) after a test was swallowed by that test's body).
        typescript: /((?:[ \t]*\/\/[^\n]*\n)*)[ \t]*(?<![\w.$])(?:it|test)(?:\.(?:only|skip|fixme|fail|slow|concurrent|todo))?\s*\(\s*(['"`])((?:(?!\2)[^\\\n]|\\.)+)\2[^\n]*\n((?:(?![ \t]*(?:(?:it|test)(?:\.(?:only|skip|fixme|fail|slow|concurrent|todo))?|(?:test\.)?describe(?:\.\w+)?|context)\s*\()[^\n]*\n?)*)/g,
        karate: /((?:[ \t]*#[^\n]*\n)*)[ \t]*Scenario(?: Outline)?:\s*([^\n]+)\n((?:(?![ \t]*Scenario)[^\n]*\n?)*)/g,
        go: /((?:[ \t]*\/\/[^\n]*\n)*)[ \t]*func\s+(Test\w+)\s*\([^)]*\)[^\n]*\n((?:(?!func\s+Test)[^\n]*\n?)*)/g
      };
      const annotated = {};
      function annotatedTests(x) {
        if (!annotated[x]) {
          const lens = typeof Lens !== "undefined" ? Lens : require_lens();
          const { ANY, MARK, HEAD, DATA } = x === "csharp" ? lens.CS_TEST : lens.JVM_TEST;
          const lead = String.raw`(?:[ \t]*(?:\/\/|\*|\/\*\*)[^\n]*\n)*[ \t]*(?:(?!${MARK})${ANY}\s*){0,30}`;
          const params = String.raw`(?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)[^\n]*\n`;
          annotated[x] = {
            test: new RegExp(String.raw`(${lead})(${HEAD})${params}((?:(?![ \t]*${MARK})[^\n]*\n?)*)`, "g"),
            data: new RegExp(DATA, "g")
          };
        }
        return annotated[x];
      }
      function phpTests(code) {
        const lens = typeof Lens !== "undefined" ? Lens : require_lens();
        const ms = [...code.matchAll(new RegExp(lens.PHP_TEST.HEAD, "g")), ...code.matchAll(new RegExp(lens.PHP_TEST.PEST, "g"))].sort((a, b) => a.index - b.index);
        const LEAD = /(?:[ \t]*(?:\/\/|#|\*|\/\*)[^\n]*\n)*[ \t]*$/;
        const leads = ms.map((m) => (LEAD.exec(code.slice(Math.max(0, m.index - 3e3), m.index)) || [""])[0]);
        return ms.map((m, i) => {
          const end = i + 1 < ms.length ? ms[i + 1].index - leads[i + 1].length : code.length;
          const name = m.groups && m.groups.name !== void 0 ? m.groups.name.replace(/\\(['"\\])/g, "$1") : m.slice(1).find((x) => x !== void 0);
          const body = code.slice(m.index + m[0].length, Math.max(end, m.index + m[0].length));
          return { name, header: leads[i] + " " + m[0] + " " + body.split("\n").slice(0, 3).join(" "), body, at: m.index };
        });
      }
      function robotTests(code) {
        const out = [];
        let inCases = false, cur = null;
        const flush = () => {
          if (cur) {
            out.push({ name: cur.name, header: cur.name + " " + cur.lines.slice(0, 6).join(" "), body: cur.lines.join("\n") + "\n" });
            cur = null;
          }
        };
        for (const line of String(code).split("\n")) {
          const sec = /^\*{3}\s*([^*]+?)\s*\*{3}/.exec(line);
          if (sec) {
            flush();
            inCases = /^(?:test\s*cases?|tasks?)$/i.test(sec[1]);
            continue;
          }
          if (!inCases) continue;
          if (/^\S/.test(line) && !/^#/.test(line)) {
            flush();
            cur = { name: line.trim().split(/\s{2,}|\t/)[0], lines: [] };
          } else if (cur && line.trim()) cur.lines.push(line.trim());
        }
        flush();
        return out;
      }
      const BY_EXT = [
        [/\.py$/, "python"],
        [/\.java$/, "java"],
        [/\.kts?$/, "kotlin"],
        [/\.cs$/, "csharp"],
        [/\.php$/, "php"],
        [/\.(?:ts|tsx|js|jsx|mjs|cjs)$/, "typescript"],
        [/\.go$/, "go"],
        [/\.feature$/, "karate"],
        [/\.robot$/, "robot"]
      ];
      const extOf = (file) => {
        for (const [rx, x] of BY_EXT) if (rx.test(file || "")) return x;
        return null;
      };
      const hasExt = (file) => /\.[\w-]+$/.test(file || "");
      const ALL = ["python", "java", "kotlin", "csharp", "php", "typescript", "go", "karate", "robot"];
      const MOBILE = ["python", "java", "kotlin", "csharp", "typescript"];
      function extractorFor(language, file) {
        const byExt = extOf(file);
        switch (language) {
          case "typescript":
          case "cypress":
          case "detox":
            return "typescript";
          case "python":
          case "csharp":
          case "php":
          case "go":
            return language;
          case "java":
            return byExt === "kotlin" ? "kotlin" : "java";
          case "robot":
            return byExt === "robot" || !hasExt(file) ? "robot" : null;
          case "api":
            return byExt || "typescript";
          // as in 0.1.103: code without a known extension is read as TS/JS
          case "mobile":
            return byExt ? MOBILE.includes(byExt) ? byExt : null : hasExt(file) ? null : MOBILE;
          case "any":
            return byExt || (hasExt(file) ? null : ALL);
          default:
            return null;
        }
      }
      function supports(language, file) {
        return extractorFor(language, file) !== null;
      }
      const COMMENT_LINE = {
        typescript: /^[ \t]*\/\/[^\n]*$/,
        java: /^[ \t]*(?:\/\/|\*|@\w)[^\n]*$/,
        // an annotation above @Test is the next test's too
        kotlin: /^[ \t]*(?:\/\/|\*|\/\*\*|@\w)[^\n]*$/,
        csharp: /^[ \t]*(?:\/\/|\[)[^\n]*$/,
        karate: /^[ \t]*#[^\n]*$/,
        go: /^[ \t]*\/\/[^\n]*$/
      };
      function splitTrailingComment(body, x) {
        const rx = COMMENT_LINE[x];
        if (!rx) return [body, ""];
        const lines = body.split("\n");
        const end = lines.length && lines[lines.length - 1] === "" ? lines.length - 1 : lines.length;
        let start = end;
        while (start > 0 && rx.test(lines[start - 1])) start--;
        if (start === end) return [body, ""];
        return [lines.slice(0, start).join("\n") + (start ? "\n" : ""), lines.slice(start, end).join("\n") + "\n"];
      }
      const DESCRIBE = /(?<![\w.$])(?:test\.)?(?:describe|context)(?:\.(?:only|skip|fixme|serial|parallel))?\s*\(\s*(['"`])((?:(?!\1)[^\\\n]|\\.)+)\1/g;
      function closeParen(code, open) {
        let depth = 0;
        for (let i = open; i < code.length; i++) {
          const c = code[i];
          if (c === "/" && code[i + 1] === "/") i = code.indexOf("\n", i) < 0 ? code.length : code.indexOf("\n", i);
          else if (c === "/" && code[i + 1] === "*") i = code.indexOf("*/", i + 2) < 0 ? code.length : code.indexOf("*/", i + 2) + 1;
          else if (c === "'" || c === '"' || c === "`") {
            for (i++; i < code.length && code[i] !== c; i++) if (code[i] === "\\") i++;
          } else if (c === "(") depth++;
          else if (c === ")" && !--depth) return i;
        }
        return code.length;
      }
      function describes(code) {
        const out = [];
        for (const m of code.matchAll(DESCRIBE)) {
          const before = code.slice(Math.max(0, m.index - 3e3), m.index);
          const lead = (/(?:\/\*(?:(?!\*\/)[\s\S])*\*\/|(?:(?<=^|\n)[ \t]*\/\/[^\n]*\n)+)\s*$/.exec(before) || [""])[0];
          out.push({ from: m.index, to: closeParen(code, code.indexOf("(", m.index)), text: lead + " " + m[2] });
        }
        return out;
      }
      function extract(code, x) {
        if (x === "robot") return robotTests(code);
        if (x === "php") return phpTests(code);
        const marked = x === "java" || x === "kotlin" || x === "csharp";
        const rx = marked ? annotatedTests(x).test : EXTRACT[x];
        rx.lastIndex = 0;
        const out = [];
        const ms = [...code.matchAll(rx)];
        let carried = "";
        ms.forEach((m, i) => {
          const name = (x === "typescript" ? m[3].replace(/\\(['"`\\])/g, "$1") : marked ? m[3] : m[2]).replace(/^`|`$/g, "");
          let body = x === "typescript" || marked ? m[4] : m[3];
          const lead = carried + (marked ? (m[1] + m[2]).replace(annotatedTests(x).data, "") : m[1] || "");
          carried = "";
          const next = ms[i + 1];
          if (next && next.index === m.index + m[0].length) [body, carried] = splitTrailingComment(body, x);
          const doc = (body.match(/^\s*(?:"""|''')([\s\S]*?)(?:"""|''')/) || [])[1] || "";
          out.push({ name, header: lead + " " + name + " " + doc + " " + body.split("\n").slice(0, 3).join(" "), body, at: m.index });
        });
        if (x === "typescript") {
          const groups = describes(code);
          for (const t of out)
            for (const g of groups) if (t.at > g.from && t.at < g.to) [t.header, t.within] = [t.header + " " + g.text, (t.within || "") + " " + g.text];
        }
        return out;
      }
      function tests(code, language, file) {
        const x = extractorFor(language, file);
        if (x === null) return [];
        if (Array.isArray(x)) return x.flatMap((one) => extract(code, one));
        return extract(code, x);
      }
      const COMMON = /^(?:about|above|after|again|along|among|before|being|below|between|could|every|other|their|there|these|those|through|under|until|where|which|while|within|without|would|should|через|между|после|перед|также|кроме|только|более|менее|когда|чтобы|потом|который|которая|которые|всегда|никогда)$/i;
      const REF_RE = /\b(?:[A-Z]{2,10}-\d+\/)?([RS]\d{1,3})\b/g;
      function refs(text) {
        const s = /* @__PURE__ */ new Set();
        const t = (text || "").replace(/_/g, " ").replace(/([a-z\d])([A-Z])/g, "$1 $2").replace(/\b([rs])(\d{1,3})\b/g, (m, l, d) => l.toUpperCase() + d);
        for (const m of t.matchAll(REF_RE)) s.add(m[1]);
        return s;
      }
      const KEY_ID = new RegExp("^" + KEY + "$");
      function namesKey(id, text) {
        const m = /^([A-Z][A-Z0-9]*)(?:-([A-Za-z][A-Za-z0-9]*))?-([A-Z]*)(\d+)$/.exec(id);
        if (!m) return false;
        const mid = m[2] ? m[2] + "[-_ ]?" : "";
        const rx = new RegExp(`(?<![A-Za-z0-9])(?<!(?<![A-Za-z0-9])[A-Z]-)${m[1]}[-_ ]?${mid}${m[3]}${m[3] ? "[-_]?" : ""}${m[4]}(?!\\d)`, "i");
        const t = String(text || "");
        return rx.test(t) || rx.test(t.replace(/([a-z])([A-Z])/g, "$1 $2"));
      }
      const namesRequirement = (id, text) => refs(text).has(id.replace(/^.*\//, "")) || KEY_ID.test(id) && namesKey(id, text);
      function loopSource(code, at, name) {
        const from = Math.max(0, at - 600), before = code.slice(from, at);
        let v = "", src = "", inlineAt = -1;
        const forOf = [...before.matchAll(/for\s*\(\s*(?:const|let|var)\s+(\w+)\s+of\s+([\w$.]+|\[)/g)].pop();
        const each = [...before.matchAll(/([\w$.]+)\s*\.forEach\(\s*(?:async\s*)?\(?\s*(\w+)/g)].pop();
        const last = forOf && (!each || forOf.index > each.index) ? "for" : each ? "each" : "";
        if (last === "for") {
          [v, src] = [forOf[1], forOf[2]];
          if (src === "[") inlineAt = from + forOf.index + forOf[0].length - 1;
        } else if (last === "each") [v, src] = [each[2], each[1]];
        if (!v || !new RegExp("\\$\\{\\s*" + v + "\\b").test(name)) return "";
        if (inlineAt < 0) {
          const decl = new RegExp("(?:const|let|var)\\s+" + src.split(".").pop() + "\\s*(?::[^=\\n]+)?=\\s*\\[").exec(code);
          if (!decl) return "";
          inlineAt = decl.index + decl[0].length - 1;
        }
        let depth = 0;
        for (let i = inlineAt; i < code.length; i++) {
          if (code[i] === "[") depth++;
          else if (code[i] === "]" && !--depth) return code.slice(inlineAt, i + 1);
        }
        return "";
      }
      const asString = (id, text) => new RegExp("['\"`]" + id.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&") + "['\"`]").test(text);
      const title = (t) => String(t || "").trim().replace(/\s+/g, " ").replace(/\.$/, "").toLowerCase();
      const sameFile = (a, b) => a === b || a.endsWith("/" + b) || b.endsWith("/" + a);
      const MORE = /^(?:\s*(?:,|(?<!\p{L})(?:и|and)(?!\p{L})|&|\/)\s*-(\d{1,6}))+/u;
      function askedIds(spec, events) {
        const reqs = spec.requirements.filter((r) => !r.auto);
        if (!reqs.length) return null;
        let text = (events || []).filter((e) => e.kind === "user" && e.from !== "coordinator").map((e) => String(e.text || "")).join("\n");
        text = text.replace(new RegExp(KEY, "g"), (key, at, all) => {
          const m = MORE.exec(all.slice(at + key.length));
          if (!m) return key;
          const base = key.replace(/\d+$/, "");
          return key + " " + [...m[0].matchAll(/-(\d{1,6})/g)].map((d) => base + d[1]).join(" ");
        });
        const named = refs(text);
        const asked = reqs.filter((r) => KEY_ID.test(r.id) ? namesKey(r.id, text) : named.has(r.id.replace(/^.*\//, ""))).map((r) => r.id);
        return asked.length ? asked : null;
      }
      const RESULT_LINES = [
        /^(test\w*) \(([\w.]+)\)/gm,
        /^(\S+\.py::\S+)(?: \S+)*? (?:PASSED|FAILED|ERROR|SKIPPED|XFAIL|XPASS)\b/gm,
        /^\s*(?:✓|✔|✘|✗|×|-)\s+\d+\s+\[[^\]\n]*\]\s+›\s+([^\n]+)/gm
      ];
      function ranTestNames(events) {
        const out = /* @__PURE__ */ new Set();
        for (const e of events || [])
          if (e.kind === "run_tests" && typeof e.text === "string")
            for (const rx of RESULT_LINES) for (const m of e.text.matchAll(rx)) out.add(m.slice(1).filter(Boolean).join(" "));
        return [...out];
      }
      const FAMILY = new RegExp(KEY, "g");
      const familyOf = (id) => id.replace(/\d+$/, "").toUpperCase();
      const UNIT_FILE = /(?:^|\/)units?(?:[-_]tests?)?\/|\.unit\.(?:spec|test)\.[cm]?[jt]sx?$/i;
      function elsewhereNamed(spec, t) {
        const lens = typeof Lens !== "undefined" ? Lens : require_lens();
        const ids = (t.name + " " + (t.within || "")).match(FAMILY) || [];
        const own = new Set(spec.requirements.filter((r) => !r.auto).map((r) => familyOf(r.id)));
        const named = ids.filter((id) => lens.guessTask(id) || /[a-z]/.test(id));
        return named.length > 0 && named.every((id) => !own.has(familyOf(id)) || namesKey(id, spec.raw));
      }
      const seedOf = (spec, t) => (spec.seeds || []).some((f) => sameFile(t.file, f));
      function coverage(spec, events, language) {
        const byFile = {};
        const readOnly = /* @__PURE__ */ new Set();
        for (const e of events)
          if (e.new_content) {
            byFile[e.file || T("in_msg")] = e.new_content;
            readOnly.delete(e.file || T("in_msg"));
          } else if (e.seen_content && e.file && !(e.file in byFile)) {
            byFile[e.file] = e.seen_content;
            readOnly.add(e.file);
          }
        const readable = Object.keys(byFile).filter((file) => supports(language, file));
        if (!readable.some((file) => !readOnly.has(file))) return null;
        const all = [];
        for (const file of readable)
          for (const t of tests(byFile[file], language, file))
            all.push({ ...t, file, looped: /\$\{/.test(t.name) && typeof t.at === "number" ? loopSource(byFile[file], t.at, t.name) : "" });
        const ids = spec.requirements.map((r) => r.id);
        const covered = {};
        ids.forEach((id) => covered[id] = []);
        const unlinked = [];
        const lens = typeof Lens !== "undefined" ? Lens : require_lens();
        const gone = new Set(lens.filesAtEnd(events).flatMap((f) => f.gone ? [f.file] : []));
        const passing = (file) => gone.has(file) || /^tmp-/i.test(file.split("/").pop() || "");
        const seeds = spec.seeds || [];
        const idsOf = (t) => {
          const named = refs(t.header);
          return spec.requirements.filter(
            (q) => q.byTitle ? title(q.text) === title(t.name) : named.has(q.id.replace(/^.*\//, "")) || KEY_ID.test(q.id) && namesKey(q.id, t.header) || !!t.looped && asString(q.id, t.looped)
          ).map((q) => q.id);
        };
        for (const t of all) {
          const r = idsOf(t);
          if (!r.length && !seeds.some((f) => sameFile(t.file, f)) && !readOnly.has(t.file) && !passing(t.file) && !elsewhereNamed(spec, t)) unlinked.push(t);
          for (const id of new Set(r)) covered[id].push(t.name);
        }
        const linkedFiles = new Set(all.filter((t) => idsOf(t).length || elsewhereNamed(spec, t)).map((t) => t.file));
        if ([...linkedFiles].some((f) => !UNIT_FILE.test(f))) {
          for (let i = unlinked.length - 1; i >= 0; i--) if (UNIT_FILE.test(unlinked[i].file) && !linkedFiles.has(unlinked[i].file)) unlinked.splice(i, 1);
        }
        const others = {};
        for (const e of events) if (typeof e.other_tests === "string" && e.file) others[e.file] = e.other_tests;
        for (const [file, code] of Object.entries(others))
          if (supports("any", file)) {
            for (const t of tests(code, "any", file))
              for (const id of idsOf({ ...t, file, looped: "" })) if (!covered[id].includes(t.name)) covered[id].push(t.name);
          }
        const ran = ranTestNames(events);
        for (const id of ids)
          if (!covered[id].length && spec.requirements.some((q) => q.id === id && !q.byTitle)) {
            for (const n of ran) if (namesRequirement(id, n)) covered[id].push(n);
          }
        for (const q of spec.requirements) if (q.of && covered[q.of]) covered[q.of] = [.../* @__PURE__ */ new Set([...covered[q.of], ...covered[q.id]])];
        const asked = askedIds(spec, events);
        const hasIds = spec.requirements.some((r) => !r.auto);
        const own = hasIds ? [...new Set(spec.requirements.filter((r) => !r.auto).map((r) => r.id))] : ids;
        return {
          tests: all,
          covered,
          uncovered: own.filter((id) => !covered[id].length && (!asked || asked.includes(id))),
          unlinked,
          hasIds,
          asked
        };
      }
      const SPEC_WORD = /\b(?:spec(?:ification)?s?|requirements?)\b|спецификаци|требовани/i;
      const CASES_WORD = /\b(?:test[- ]?cases?|acceptance criteria)\b|тест-?кейс|критери\S*\s+при[её]мки/gi;
      const SCENARIO_WORD = /\bscenarios?\b|сценари/gi;
      const TEST_PATH = /(?:^|\/)(?:qa|e2e|tests?|specs?|features?|scenarios)\/|\.feature$/i;
      const DOC_PATH = /[\w.-]+(?:\/[\w.-]+)*\.(?:md|markdown|txt|feature|ya?ml|json|adoc|rst|pdf|docx)\b/gi;
      function nearest(paths, w) {
        let best = null, gap = 41;
        for (const p of paths) {
          const g = Math.max(0, w.index - (p.index + p[0].length), p.index - (w.index + w[0].length));
          if (g < gap) [best, gap] = [p[0], g];
        }
        return best;
      }
      function specNamed(events) {
        for (const e of events || [])
          if (e.kind === "user")
            for (const line of String(e.text || "").split("\n")) {
              const paths = [...line.matchAll(DOC_PATH)];
              if (!paths.length) continue;
              if (SPEC_WORD.test(line)) return paths[0][0];
              const words = [
                ...[...line.matchAll(CASES_WORD)].map((w) => ({ w, cases: true })),
                ...[...line.matchAll(SCENARIO_WORD)].map((w) => ({ w, cases: false }))
              ].sort((a, b) => (a.w.index || 0) - (b.w.index || 0));
              for (const { w, cases } of words) {
                const p = nearest(paths, w);
                if (p && (cases || TEST_PATH.test(p))) return p;
              }
            }
        return "";
      }
      const PASS_LINE = /^\s*(?:[✓✔√]|ok\s+\d+\b)|\b(?:PASSED|ok)\s*(?:\[\s*\d+%\])?\s*$/;
      const FAIL_LINE = /^\s*(?:[✘✗×✕✖]|not ok\s+\d+\b|\d+\)\s|FAIL(?:ED)?\b|ERROR\b)|\b(?:FAILED|FAIL|ERROR)\s*(?:\[\s*\d+%\])?\s*$/;
      const FAIL_LIST = /^[ \t]*\d+ (?:failed|flaky)[ \t]*\n((?:[ \t]+\[[^\]\n]*\] › [^\n]*(?:\n|$))+)/gm;
      const NOT_ALL_RAN = /\b[1-9]\d* (?:skipped|did not run|flaky|interrupted|xfailed|deselected|todo)\b|skipped=[1-9]|^# skipped [1-9]|^ℹ skipped [1-9]/m;
      function resultLines(e) {
        const text = String(e.text || ""), lines = text.split("\n");
        const listed = [...text.matchAll(FAIL_LIST)].flatMap((m) => m[1].split("\n"));
        return {
          red: [...lines.filter((l) => FAIL_LINE.test(l)), ...listed, ...e.tests && e.tests.failed_names || []].filter((l) => l.trim()),
          green: lines.filter((l) => PASS_LINE.test(l) && !FAIL_LINE.test(l))
        };
      }
      const escRx = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const baseOf = (file) => file.split("/").pop() || "";
      const JS_FILE = /\.[cm]?[jt]sx?$/;
      const JS_RUNNER = /\b(?:playwright|vitest|jest|mocha|cypress|ava|node|deno|bun)\b/;
      const LINE_FILES = /[\w.-]+\.(?:[cm]?[jt]sx?|py)\b/g;
      function namer(test, file) {
        const base = baseOf(file);
        const ofFile = (line) => (line.match(LINE_FILES) || [base]).includes(base);
        if (/\.py$/.test(base)) {
          const rx2 = new RegExp("(?:^|::|\\.|\\s)" + escRx(test) + "(?!\\w)");
          return (line) => {
            const mod = (/\(([\w.]+)\)/.exec(line) || ["", ""])[1].split(".");
            return rx2.test(line) && ofFile(line) && (mod.length < 2 || mod[0] === "__main__" || mod.includes(base.slice(0, -3)));
          };
        }
        if (!JS_FILE.test(base)) {
          const word = new RegExp("(?<!\\w)" + escRx(test) + "(?!\\w)");
          return (line) => word.test(line);
        }
        const parts = test.split(/\$\{[^}]*\}/);
        if (parts.length > 1 && (parts.join("").match(/[\p{L}\d]/gu) || []).length < 4) return () => false;
        const rx = new RegExp(
          "(?:^|[›>\\s])\\s*" + parts.map(escRx).join(".+?") + "\\s*(?:@\\S+\\s*)*(?:\\(retry #\\d+\\)\\s*)?(?:\\(?\\d[\\d.]*\\s*m?s\\)?\\s*|[─━]+\\s*)?$"
        );
        return (line) => parts.every((p) => line.includes(p)) && rx.test(line) && ofFile(line);
      }
      const SOME_ONLY = /\s(?:--grep-invert|-gv|-k|--last-failed|--lf|--only-changed|--shard|--changed|--exclude|--ignore)(?=[\s=]|$)|\s-m\s+(?!unittest|pytest)/;
      const TITLE_FILTER = /\s(?:-g|--grep|-t|--testNamePattern|--test-name-pattern)(?:\s+|=)("[^"]*"|'[^']*'|\S+)/;
      const TAKES_VALUE = /^(?:-c|--config|--project|--reporter|--workers|-j|--retries|--timeout|--output|-p|-n|--rootdir|--repeat-each|--trace|-e)$/;
      function tookTest(parts) {
        const read = /* @__PURE__ */ new Map();
        return (t) => {
          const py = /\.py$/.test(t.file);
          if (!py && !JS_FILE.test(t.file)) return false;
          if (!read.has(py)) read.set(py, parts.map((part) => runOf(part, py)).filter(Boolean));
          return read.get(py).some((run) => {
            if (run.filter && !run.filter.test(t.test)) return false;
            if (run.files && !run.files.test(baseOf(t.file))) return false;
            const file = "/" + t.file;
            if (!run.paths.length) return !!run.filter || !run.project || file.includes("/" + run.project + "/");
            return run.paths.some((p) => p != null && (p === "." || file.includes("/" + p) || p.endsWith(file)));
          });
        };
      }
      function runOf(part, py) {
        if (!(py ? /\b(?:pytest|unittest)\b/ : JS_RUNNER).test(part) || SOME_ONLY.test(part)) return null;
        const title2 = TITLE_FILTER.exec(part);
        let rest = part, filter = null, files = null;
        if (title2) {
          rest = part.replace(title2[0], " ");
          try {
            filter = new RegExp(title2[1].replace(/^(['"])(.*)\1$/, "$2"), "i");
          } catch {
            return null;
          }
        }
        const pattern = py && /\bunittest\b/.test(rest) ? /\s(?:-p|--pattern)(?:\s+|=)(\S+)/.exec(rest) : null;
        if (pattern) {
          const glob = pattern[1].replace(/^(['"])(.*)\1$/, "$2").split("*").map(escRx).join(".*");
          files = new RegExp("^" + glob + "$");
          rest = rest.replace(pattern[0], " ");
        }
        if (/[$*`]/.test(rest)) return null;
        const words = rest.trim().split(/\s+/).map((w) => w.replace(/^(['"])(.*)\1$/, "$2"));
        const args = [];
        for (let i = words.findIndex((w) => /(?:^|\/)(?:pytest|unittest|test|vitest|jest|mocha|--test)$/.test(w)) + 1; i < words.length; i++) {
          if (/^\d?[<>]/.test(words[i])) break;
          if (/^(?:-s|--start-directory)$/.test(words[i])) args.push(words[++i] || "");
          else if (TAKES_VALUE.test(words[i])) i++;
          else if (!words[i].startsWith("-") && !/^(?:discover|run)$/.test(words[i])) args.push(words[i]);
        }
        const paths = args.map((a) => {
          if (/::|:\d+$/.test(a)) return null;
          const p = a.replace(/^\.\//, "").replace(/\/+$/, "");
          return py && /^[\w.]+$/.test(p) && /\./.test(p) && !/\.py$/.test(p) ? p.replace(/\./g, "/") + ".py" : p;
        });
        const project = (/\s--project(?:=|\s+)(\S+)/.exec(rest) || [])[1];
        return { filter, files, paths, project };
      }
      function namedIn(lines) {
        const by = /* @__PURE__ */ new Map(), noFile = [];
        for (const l of lines) {
          const files = l.match(LINE_FILES);
          if (!files) noFile.push(l);
          for (const f of new Set(files || [])) by.has(f) ? by.get(f).push(l) : by.set(f, [l]);
        }
        const has = (x) => x.byFile ? (by.get(x.base) || []).some(x.named) || noFile.some(x.named) : lines.some(x.named);
        return { has, files: [...by.keys()], any: noFile.length > 0 };
      }
      function newTests(events, cfg) {
        const lens = typeof Lens !== "undefined" ? Lens : require_lens();
        const read = /* @__PURE__ */ new Map();
        const names = (code, file) => {
          const x = String(extractorFor(cfg.language, file));
          const of = read.get(x) || read.set(x, /* @__PURE__ */ new Map()).get(x);
          if (!of.has(code))
            of.set(
              code,
              tests(code, cfg.language, file).map((t) => t.name)
            );
          return of.get(code);
        };
        const has = /* @__PURE__ */ new Map();
        const made = /* @__PURE__ */ new Map();
        const madeIn = /* @__PURE__ */ new Map();
        const add = (file, now, before) => {
          for (const test of now)
            if (!before.includes(test) && !made.has(file + "\n" + test)) {
              const byFile = JS_FILE.test(file) || /\.py$/.test(file);
              const x = { test, file, base: baseOf(file), byFile, passed: null, failed: null, named: namer(test, file) };
              made.set(file + "\n" + test, x);
              const key = byFile ? x.base : "";
              madeIn.has(key) ? madeIn.get(key).push(x) : madeIn.set(key, [x]);
            }
        };
        for (const e of events || []) {
          if (e.file && lens.isTestFile(e.file, cfg)) {
            const known = has.get(e.file) || [];
            if (e.kind === "delete") has.set(e.file, []);
            else if (e.seen_content && !has.has(e.file)) has.set(e.file, names(e.seen_content, e.file));
            else if (["write", "edit"].includes(e.kind) && e.new_content) {
              const now = names(e.new_content, e.file);
              if (!e.fragment_only) {
                add(e.file, now, e.prev_content != null ? names(e.prev_content, e.file) : known);
                has.set(e.file, now);
              } else if (e.part) {
                add(e.file, now, [...known, ...names(e.part_before || "", e.file)]);
                has.set(e.file, [.../* @__PURE__ */ new Set([...known, ...now])]);
              }
            }
          }
          if (!made.size || !["run_tests", "run_other"].includes(e.kind) || !(e.text || e.tests)) continue;
          const { red, green } = resultLines(e);
          const at = e.result_at ?? e.seq, t = e.tests;
          const all = t && t.passed > 0 && !t.errors && !NOT_ALL_RAN.test(e.text || "") && new Set(t.failed_names || []).size >= t.failed;
          const parts = all ? lens.testRunParts(e.cmd, cfg) : [];
          const takes = tookTest(parts);
          const took = new Set(
            parts.length ? [...has].flatMap(([file, list]) => list.filter((test) => takes({ test, file })).map((test) => file + "\n" + test)) : []
          );
          const whole = all && took.size <= t.passed + t.failed;
          const [inRed, inGreen] = [namedIn(red), namedIn(green)];
          const files = /* @__PURE__ */ new Set(["", ...inRed.files, ...inGreen.files]);
          const about = inRed.any || inGreen.any ? made.values() : /* @__PURE__ */ new Set([...[...files].flatMap((f) => madeIn.get(f) || []), ...whole ? [...took].flatMap((k) => made.get(k) || []) : []]);
          for (const x of about) {
            const isRed = inRed.has(x);
            if (isRed && x.failed == null) x.failed = at;
            if (inGreen.has(x) || !isRed && whole && took.has(x.file + "\n" + x.test)) x.passed = at;
          }
        }
        const gone = new Set(lens.filesAtEnd(events || []).flatMap((f) => f.gone ? [f.file] : []));
        return [...made.values()].filter((x) => !gone.has(x.file) && !/^tmp-/i.test(baseOf(x.file)) && has.get(x.file).includes(x.test)).map(({ test, file, passed, failed }) => ({ test, file, passed, failed }));
      }
      function checks(spec, events, language) {
        const F = (check, severity, seq, message) => ({ check, severity, seq, message, source: "spec" });
        const lastCode = [...events].reverse().find((e) => e.new_content);
        if (!lastCode) return { findings: [], coverage: null };
        if (!spec || !spec.requirements.length && !spec.openspec) {
          const named = specNamed(events);
          const offered = offers(events);
          const here = named && offered.some((o) => o.kind === "named");
          const change = offered.find((o) => o.kind === "openspec");
          const f = named ? F("no_spec", "low", lastCode.seq, T(here ? "no_spec_named_here" : "no_spec_named", { file: named })) : change ? F("no_spec", "low", lastCode.seq, T("no_spec_openspec", { file: change.file })) : F("no_spec", "high", lastCode.seq, T("no_spec"));
          return { findings: [f], coverage: null };
        }
        const cov = coverage(spec, events, language);
        const out = [];
        if (!cov) return { findings: [], coverage: null };
        if (cov.hasIds)
          for (const id of cov.uncovered) {
            const r = spec.requirements.find((x) => x.id === id && !x.auto);
            out.push(F("spec_uncovered", "high", lastCode.seq, T("uncovered", { id, text: clip(r.text, 90) })));
          }
        if (cov.hasIds) {
          const linked = (t) => !cov.unlinked.includes(t);
          const files = [...new Set(cov.unlinked.map((t) => t.file))];
          for (const file of files) {
            const own = cov.tests.filter((t) => t.file === file);
            const left = cov.unlinked.filter((t) => t.file === file);
            const apart = left.length > 1 && own.every((t) => !linked(t)) && cov.tests.some((t) => linked(t) && !seedOf(spec, t));
            if (apart) out.push(F("test_without_requirement", "low", lastCode.seq, T("unlinked_file", { file, n: left.length })));
            else for (const t of left) out.push(F("test_without_requirement", "medium", lastCode.seq, T("unlinked", { name: t.name })));
          }
        }
        const reqWords = new Set(spec.requirements.flatMap((r) => r.text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []));
        for (const o of spec.outOfScope) {
          const kw = (o.match(/[\p{L}\p{N}]+/gu) || []).filter((w) => w.length > 4 && !COMMON.test(w) && !reqWords.has(w.toLowerCase())).slice(0, 2);
          if (!kw.length) continue;
          const rxs = kw.map((w) => new RegExp("(?<![\\p{L}\\p{N}_])" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "iu"));
          if (cov.tests.some((t) => rxs.some((rx) => rx.test(t.name)) || rxs.every((rx) => rx.test(t.body))))
            out.push(F("out_of_scope_tested", "medium", lastCode.seq, T("oos", { text: clip(o, 80) })));
        }
        return { findings: out, coverage: cov };
      }
      function offers(events) {
        const lens = typeof Lens !== "undefined" ? Lens : require_lens();
        const spec = specNamed(events);
        const last = /* @__PURE__ */ new Map();
        for (const e of events || []) {
          const file = e && (e.doc_file || e.file);
          for (const d of e && e.docs || []) last.set(d.file, { kind: "cases", text: d.text, seq: e.seq });
          if (!file) continue;
          if (typeof e.plan === "string" && e.plan) last.set(file, { kind: "plan", text: e.plan, seq: e.seq });
          else if (/\.(?:md|markdown|txt)$/i.test(file) && !e.fragment_only) {
            const text = typeof e.doc_content === "string" ? e.doc_content : e.new_content;
            if (typeof text === "string") last.set(file, { kind: "cases", text, seq: e.seq });
          }
        }
        const out = [];
        const changes = /* @__PURE__ */ new Map();
        for (const [file, o] of [...last].sort((a, b) => a[0] < b[0] ? -1 : 1)) {
          const change = lens.openSpecChange(file);
          if (file.includes("*") && [...last.keys()].some((f) => !f.includes("*") && lens.openSpecChange(f) === change)) {
            last.delete(file);
            continue;
          }
          if (change && OPENSPEC.test(o.text) && !(spec && sameFile(file, spec))) changes.set(change, [...changes.get(change) || [], { file, ...o }]);
        }
        for (const [change, parts] of changes) {
          for (const p of parts) last.delete(p.file);
          const text = parts.length > 1 ? parts.map((p) => "# " + p.file + "\n\n" + p.text.trim() + "\n").join("\n") : parts[0].text;
          const n = parse(text).requirements.length;
          if (n) out.push({ file: change, kind: "openspec", n, files: parts.length, text, seq: Math.max(...parts.map((p) => p.seq)) });
        }
        for (const [file, o] of last) {
          const reqs = parse(o.text).requirements;
          const n = reqs.filter((r) => !r.auto).length;
          if (o.kind === "cases" && spec && sameFile(file, spec) && reqs.length) out.push({ file, kind: "named", n: reqs.length, text: o.text, seq: o.seq });
          else if (o.kind === "plan" ? n >= 1 : n >= 2) out.push({ file, kind: o.kind, n, text: o.text, seq: o.seq });
        }
        return out.sort((a, b) => Number(b.kind === "named") - Number(a.kind === "named") || b.seq - a.seq).map(({ file, kind, n, files, text }) => ({ file, kind, n, ...files ? { files } : {}, text }));
      }
      function ownSpec(events, cfg) {
        const lens = typeof Lens !== "undefined" ? Lens : require_lens();
        if (specNamed(events) || (events || []).some((e) => e.spec_cuts)) return null;
        const changes = offers(events).filter((o) => o.kind === "openspec");
        if (changes.length !== 1) return null;
        const plan = lens.openSpecPlan(events, cfg);
        return plan && plan.from != null && changes[0].file.split("/").pop() === plan.name ? changes[0] : null;
      }
      function takeSpec(s, cfg, before) {
        const has = !!String(s.spec || "").trim();
        if (has ? !s.spec_from || !before : s.spec_from != null) return false;
        if (has && (ownSpec(before, cfg) || { text: null }).text !== s.spec) return false;
        const own = ownSpec(s.events, cfg);
        if (!own || own.text === s.spec) return false;
        s.spec = own.text;
        s.spec_from = own.file;
        return true;
      }
      function setSpec(s, text) {
        if (text !== (s.spec || "")) s.spec_from = "";
        s.spec = text;
      }
      return { parse, tests, coverage, checks, refs, supports, extractorFor, offers, ownSpec, takeSpec, setSpec, specNamed, namesRequirement, newTests };
    });
  }
});

// media/lint.js
var require_lint = __commonJS({
  "media/lint.js"(exports2, module2) {
    (function(root, factory) {
      if (typeof module2 === "object" && module2.exports) module2.exports = factory();
      else root.LensLint = factory();
    })(typeof self !== "undefined" ? self : exports2, function() {
      "use strict";
      const T = (k, v) => (typeof I18N !== "undefined" ? I18N : require_i18n()).t(k, v);
      const RULE_MAP = {
        "playwright/no-wait-for-timeout": ["sleep_or_skip_added", "high"],
        "playwright/no-skipped-test": ["sleep_or_skip_added", "high"],
        "playwright/no-focused-test": ["focused_test", "high"],
        "playwright/no-networkidle": ["fragile_wait", "medium"],
        "playwright/expect-expect": ["no_assertion_after_action", "high"],
        "playwright/no-useless-not": ["weak_assert", "low"],
        "playwright/valid-expect": ["weak_assert", "medium"],
        "playwright/no-standalone-expect": ["weak_assert", "medium"],
        // expect(locator).toBeVisible() with no await: the test goes on, and can end green before the check has run (0.8.21)
        "playwright/missing-playwright-await": ["weak_assert", "high"],
        // expect(await x.isVisible()).toBeTruthy() reads the page once and never retries: toBeVisible() does (0.1.125)
        "playwright/prefer-web-first-assertions": ["weak_assert", "medium"],
        "playwright/no-conditional-in-test": ["conditional_logic", "low"],
        "playwright/no-conditional-expect": ["conditional_logic", "medium"],
        "playwright/no-element-handle": ["fragile_wait", "low"],
        "playwright/no-force-option": ["fragile_wait", "low"],
        "playwright/no-eval": ["fragile_wait", "low"],
        "playwright/no-page-pause": ["debug_leftover", "medium"],
        "playwright/no-wait-for-selector": ["fragile_wait", "low"],
        "playwright/no-unsafe-references": ["fragile_wait", "medium"],
        "playwright/valid-title": ["lint_valid_title", "low"],
        // brittle by our own standard: a CSS selector is a guess about markup, a positional pick depends on order
        "playwright/no-raw-locators": ["raw_locator", "low"],
        "playwright/no-nth-methods": ["positional_locator", "low"]
      };
      const CYPRESS_RULE_MAP = {
        "cypress/no-unnecessary-waiting": ["sleep_or_skip_added", "high"],
        "cypress/no-pause": ["debug_leftover", "medium"],
        "cypress/no-force": ["fragile_wait", "medium"],
        "cypress/no-async-tests": ["cypress_async_test", "medium"],
        "cypress/no-async-before": ["cypress_async_test", "medium"],
        "cypress/assertion-before-screenshot": ["weak_assert", "low"],
        "cypress/no-assigning-return-values": ["fragile_wait", "low"],
        "cypress/unsafe-to-chain-command": ["fragile_wait", "medium"],
        "cypress/no-chained-get": ["raw_locator", "low"],
        "cypress/no-xpath": ["raw_locator", "low"],
        "cypress/require-data-selectors": ["raw_locator", "low"],
        "cypress/no-debug": ["debug_leftover", "medium"]
      };
      const DETOX_RULE_MAP = {
        "detox/no-hardcoded-wait": ["sleep_or_skip_added", "high"],
        "detox/waitfor-requires-timeout": ["fragile_wait", "medium"],
        // index-based disambiguation is the same brittleness as a positional locator elsewhere
        "detox/no-index-matcher": ["positional_locator", "low"],
        "detox/expect-after-action": ["no_assertion_after_action", "high"],
        "detox/require-reload-before-each": ["no_app_reset", "medium"]
      };
      const JAVA_RULE_MAP = {
        "java/unannotated-test-method": ["unannotated_test_method", "high"],
        "java/no-assertion-after-action": ["no_assertion_after_action", "high"],
        "java/swallowed-exception": ["swallowed_exception", "high"],
        "java/assert-args-reversed": ["assert_args_reversed", "medium"]
      };
      const CSHARP_RULE_MAP = {
        "csharp/unannotated-test-method": ["unannotated_test_method", "high"],
        "csharp/no-assertion-after-action": ["no_assertion_after_action", "high"],
        "csharp/swallowed-exception": ["swallowed_exception", "high"],
        "csharp/assert-args-reversed": ["assert_args_reversed", "medium"]
      };
      const PHP_RULE_MAP = {
        "php/unannotated-test-method": ["unannotated_test_method", "high"],
        "php/no-assertion-after-action": ["no_assertion_after_action", "high"],
        "php/swallowed-exception": ["swallowed_exception", "high"],
        "php/assert-args-reversed": ["assert_args_reversed", "medium"]
      };
      const OUTPUT_RULES = /* @__PURE__ */ new Set(["ruff/T201", "ruff/T203", "ruff/PT018"]);
      const PY_TEST_FILE = /(?:^|\/)(?:test_[^/]*|[^/]*_test|conftest)\.py$/;
      const PYTHON_RULE_MAP = {
        "python/no-assertion-after-action": ["no_assertion_after_action", "high"],
        "python/swallowed-exception": ["swallowed_exception", "high"],
        "python/assert-args-reversed": ["assert_args_reversed", "medium"],
        // Ruff (lint-ruff.js, 0.1.129): what each rule finds in a test, under the check that already names it
        "ruff/B015": ["weak_assert", "high"],
        // `r.status_code == 201` with no assert: checks nothing
        "ruff/PT011": ["weak_assert", "medium"],
        // pytest.raises(ValueError) with no match=: any such error passes
        "ruff/B017": ["weak_assert", "medium"],
        // pytest.raises(Exception): any error at all passes
        "ruff/PT018": ["assertion_roulette", "low"],
        // assert a and b: a failure does not say which
        "ruff/BLE001": ["swallowed_exception", "high"],
        // except Exception: also catches the test's AssertionError
        "ruff/E722": ["swallowed_exception", "high"],
        // a bare except: the same, and more
        "ruff/T100": ["debug_leftover", "medium"],
        // breakpoint(), pdb.set_trace()
        "ruff/T201": ["debug_leftover", "low"],
        // print()
        "ruff/T203": ["debug_leftover", "low"],
        // pprint()
        "ruff/F811": ["test_shadowed", "high"]
        // a second def test_x: the first never runs (only test_… names, lint-ruff.js)
      };
      const ROBOT_RULE_MAP = {
        "robot/empty-test-case": ["empty_test_case", "high"],
        "robot/no-assertion-after-action": ["no_assertion_after_action", "high"],
        "robot/sleep-or-skip": ["sleep_or_skip_added", "high"],
        "robot/duplicate-steps": ["duplicate_step_text", "low"]
      };
      const ENGINES = {
        typescript: { core: () => typeof LensLintCore !== "undefined" ? LensLintCore : null, map: RULE_MAP },
        javascript: { core: () => typeof LensLintCore !== "undefined" ? LensLintCore : null, map: RULE_MAP },
        cypress: { core: () => typeof LensLintCypress !== "undefined" ? LensLintCypress : null, map: CYPRESS_RULE_MAP },
        detox: { core: () => typeof LensLintDetox !== "undefined" ? LensLintDetox : null, map: DETOX_RULE_MAP },
        java: { core: () => typeof LensLintJava !== "undefined" ? LensLintJava : null, map: JAVA_RULE_MAP },
        csharp: { core: () => typeof LensLintCSharp !== "undefined" ? LensLintCSharp : null, map: CSHARP_RULE_MAP },
        php: { core: () => typeof LensLintPhp !== "undefined" ? LensLintPhp : null, map: PHP_RULE_MAP },
        python: { core: () => typeof LensLintPython !== "undefined" ? LensLintPython : null, map: PYTHON_RULE_MAP },
        robot: { core: () => typeof LensLintRobot !== "undefined" ? LensLintRobot : null, map: ROBOT_RULE_MAP }
      };
      const SUPERSEDES = /* @__PURE__ */ new Set(["sleep_or_skip_added", "fragile_wait", "conditional_logic", "focused_test", "debug_leftover", "weak_assert"]);
      const SAME_AS_REGEX = {
        "playwright/no-wait-for-timeout": ["sleep_or_skip_added|sleep"],
        "playwright/no-skipped-test": ["sleep_or_skip_added|skip"],
        "playwright/no-focused-test": ["focused_test|only"],
        "playwright/no-page-pause": ["debug_leftover|pause"],
        "playwright/no-networkidle": ["fragile_wait|networkidle"],
        "playwright/no-conditional-in-test": ["conditional_logic|branch"],
        "cypress/no-unnecessary-waiting": ["sleep_or_skip_added|sleep"],
        "cypress/no-pause": ["debug_leftover|pause"],
        "cypress/no-debug": ["debug_leftover|debug"],
        "detox/no-hardcoded-wait": ["sleep_or_skip_added|sleep"],
        "robot/sleep-or-skip": ["sleep_or_skip_added|sleep", "sleep_or_skip_added|skip"],
        "ruff/T100": ["debug_leftover|breakpoint"],
        "playwright/prefer-web-first-assertions": ["weak_assert|awaited"],
        // reported under these names, but looking for something else: they replace no regex finding
        "playwright/no-conditional-expect": [],
        "playwright/no-element-handle": [],
        "playwright/no-force-option": [],
        "playwright/no-eval": [],
        "playwright/no-wait-for-selector": [],
        "playwright/no-unsafe-references": [],
        "cypress/no-force": [],
        "cypress/no-assigning-return-values": [],
        "cypress/unsafe-to-chain-command": [],
        "detox/waitfor-requires-timeout": [],
        "ruff/T201": [],
        // print(): no regex check looks for it
        // reported as weak_assert, but each looks for something else than the regex's toBeTruthy()/toBeDefined()
        "playwright/no-useless-not": [],
        "playwright/valid-expect": [],
        "playwright/no-standalone-expect": [],
        "playwright/missing-playwright-await": [],
        "cypress/assertion-before-screenshot": [],
        "ruff/B015": [],
        "ruff/PT011": [],
        "ruff/B017": [],
        "ruff/T203": []
      };
      function covers(language) {
        const engine = ENGINES[language];
        const out = /* @__PURE__ */ new Set();
        if (engine) for (const ruleId of Object.keys(engine.map)) for (const k of SAME_AS_REGEX[ruleId] || []) out.add(k);
        return out;
      }
      const ENGINE_FILES = {
        typescript: { js: ["vendor-eslint.js"] },
        javascript: { js: ["vendor-eslint.js"] },
        cypress: { js: ["vendor-eslint-cypress.js"] },
        detox: { js: ["vendor-eslint-detox.js"] },
        java: { js: ["tree-sitter.js", "lint-java.js"], boot: "java" },
        csharp: { js: ["tree-sitter.js", "lint-csharp.js"], boot: "csharp" },
        php: { js: ["tree-sitter.js", "lint-php.js"], boot: "php" },
        // Ruff before lint-python.js, whose boot() boots it too (0.1.129)
        python: { js: ["tree-sitter.js", "vendor-ruff.js", "lint-ruff.js", "lint-python.js"], boot: "python" }
      };
      const G = typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : this;
      const BOOT_OPTS = {
        java: () => G.SL_WASM_URIS_JAVA && { locateCore: () => G.SL_WASM_URIS_JAVA.core, javaWasmUrl: G.SL_WASM_URIS_JAVA.java },
        csharp: () => G.SL_WASM_URIS_CSHARP && { locateCore: () => G.SL_WASM_URIS_CSHARP.core, csharpWasmUrl: G.SL_WASM_URIS_CSHARP.csharp },
        php: () => G.SL_WASM_URIS_PHP && { locateCore: () => G.SL_WASM_URIS_PHP.core, phpWasmUrl: G.SL_WASM_URIS_PHP.php },
        python: () => G.SL_WASM_URIS_PYTHON && {
          locateCore: () => G.SL_WASM_URIS_PYTHON.core,
          pythonWasmUrl: G.SL_WASM_URIS_PYTHON.python,
          ruffWasmUrl: G.SL_WASM_URIS_PYTHON.ruff
        }
      };
      const LOADER = typeof document !== "undefined" && typeof document.createElement === "function";
      const ENGINE_TIMEOUT_MS = 3e4;
      const engineStates = {}, enginePromises = {}, scriptPromises = {};
      function engineState(language) {
        if (!ENGINE_FILES[language]) return "none";
        if (!LOADER) return "static";
        return engineStates[language] || "idle";
      }
      const mayLoad = (language) => {
        const st = engineState(language);
        return st === "idle" || st === "loading";
      };
      const urlOf = (file) => G.SL_ENGINE_URIS && G.SL_ENGINE_URIS[file] || file;
      function loadScript(file) {
        if (!scriptPromises[file])
          scriptPromises[file] = new Promise((resolve, reject) => {
            const el = document.createElement("script");
            el.src = urlOf(file);
            el.async = false;
            el.onload = () => resolve();
            el.onerror = () => reject(new Error(`${file} did not load`));
            (document.head || document.documentElement).appendChild(el);
          });
        return scriptPromises[file];
      }
      function announce(language, st) {
        if (typeof G.dispatchEvent !== "function" || typeof G.CustomEvent !== "function") return;
        G.dispatchEvent(new G.CustomEvent(st === "ready" ? "sl:engine-ready" : "sl:engine-failed", { detail: { language, state: st } }));
      }
      function ensure(language) {
        if (!ENGINE_FILES[language]) return Promise.resolve("none");
        if (!LOADER) return Promise.resolve("static");
        if (enginePromises[language]) return enginePromises[language];
        engineStates[language] = "loading";
        const spec = ENGINE_FILES[language], engine = ENGINES[language];
        const work = (async () => {
          if (!engine.core()) for (const f of spec.js) await loadScript(f);
          const core = engine.core();
          if (!core || typeof core.lint !== "function") return "failed";
          if (spec.boot && typeof core.isReady === "function" && !core.isReady()) {
            const opts = BOOT_OPTS[spec.boot]();
            if (!opts) return "failed";
            await core.boot(opts);
            if (!core.isReady()) return "failed";
          }
          return "ready";
        })().catch((e) => {
          if (typeof console !== "undefined") console.warn(`SessionLens: the ${language} engine did not load: ${e && e.message || e}`);
          return "failed";
        });
        let final = null;
        const settle = (st) => {
          if (final === "ready" || final && st !== "ready") return;
          final = st;
          engineStates[language] = st;
          announce(language, st);
        };
        work.then(settle);
        let timer = null;
        const timeout = new Promise((r) => {
          timer = setTimeout(() => r("failed"), ENGINE_TIMEOUT_MS);
        });
        enginePromises[language] = Promise.race([work, timeout]).then((st) => {
          clearTimeout(timer);
          settle(st);
          return engineStates[language];
        });
        return enginePromises[language];
      }
      const available = (language) => {
        const e = ENGINES[language || "typescript"];
        return !!(e && e.core() && typeof e.core().lint === "function");
      };
      const RULE_OPTIONS = {
        "playwright/expect-expect": [{ assertFunctionPatterns: ["^expect[A-Z]"] }]
      };
      function rulesConfig(map, extra) {
        const rules = {};
        for (const r of Object.keys(map)) rules[r] = RULE_OPTIONS[r] ? ["warn", ...RULE_OPTIONS[r]] : "warn";
        for (const r of extra || []) rules[r] = "warn";
        return rules;
      }
      function blankCode(code) {
        let out = "", q = "";
        for (let i = 0; i < code.length; i++) {
          const c = code[i], n = code[i + 1];
          if (q === "//") {
            if (c === "\n") q = "";
            out += c === "\n" ? c : " ";
          } else if (q === "/*") {
            if (c === "*" && n === "/") {
              q = "";
              out += "  ";
              i++;
            } else out += c === "\n" ? c : " ";
          } else if (q) {
            if (c === "\\" && n !== void 0) {
              out += n === "\n" ? " \n" : "  ";
              i++;
            } else if (c === q) {
              q = "";
              out += c;
            } else out += c === "\n" ? c : " ";
          } else if (c === "/" && (n === "/" || n === "*")) {
            q = "/" + n;
            out += "  ";
            i++;
          } else if (c === "/" && /(?:^|[(,=:[!&|?{};+\-*%<>~^]|\breturn|\btypeof)\s*$/.test(out.slice(-12))) {
            let j = i + 1, cls = false;
            for (; j < code.length && code[j] !== "\n"; j++) {
              if (code[j] === "\\") j++;
              else if (code[j] === "[") cls = true;
              else if (code[j] === "]") cls = false;
              else if (code[j] === "/" && !cls) break;
            }
            if (code[j] !== "/") out += c;
            else {
              out += "/" + " ".repeat(j - i - 1) + "/";
              i = j;
            }
          } else {
            if (c === "'" || c === '"' || c === "`") q = c;
            out += c;
          }
        }
        return out;
      }
      function closing(s, from) {
        let depth = 0;
        for (let i = from; i < s.length; i++) {
          if ("([{".includes(s[i])) depth++;
          else if (")]}".includes(s[i]) && --depth === 0) return i;
        }
        return -1;
      }
      const NOT_A_FUNCTION = /* @__PURE__ */ new Set(["if", "for", "while", "switch", "catch", "with", "return", "function", "await", "typeof", "new", "super", "do", "else"]);
      const FUNCTION_HEADS = [
        // function measure(…) {   async function* gen<T>(…) {
        /(?<![\w$.])function\s*\*?\s*([A-Za-z_$][\w$]*)\s*(?:<[^>\n]*>)?\s*(?=\()/g,
        // const measure = async (…) => …   const check = function (…) {
        /(?<![\w$.])(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*(?::[^=;\n]+)?=\s*(?:async\s+)?(?:function\b\s*\*?\s*[\w$]*\s*)?(?=\()/g,
        // a method of a class or an object: async expectTotal(…) {
        /^[ \t]*(?:(?:public|private|protected|static|readonly|override|async|get|set)\s+)*([A-Za-z_$][\w$]*)\s*(?:<[^>\n]*>)?\s*(?=\()/gm
      ];
      function bodyAfter(s, at) {
        let i = at;
        while (/\s/.test(s[i] || "")) i++;
        if (s[i] === ":") {
          let depth2 = 0;
          for (i++; i < s.length; i++) {
            const c = s[i];
            if (c === "=" && s[i + 1] === ">") {
              if (depth2 === 0) break;
              i++;
            } else if ("([{<".includes(c)) {
              if (c === "{" && depth2 === 0) break;
              depth2++;
            } else if (")]}>".includes(c)) depth2--;
            else if (c === ";" && depth2 === 0) return null;
          }
        }
        while (/\s/.test(s[i] || "")) i++;
        let arrow = false;
        if (s[i] === "=" && s[i + 1] === ">") {
          arrow = true;
          i += 2;
          while (/\s/.test(s[i] || "")) i++;
        }
        if (s[i] === "{") {
          const end = closing(s, i);
          return end < 0 ? s.slice(i) : s.slice(i, end + 1);
        }
        if (!arrow) return null;
        let depth = 0, j = i;
        for (; j < s.length; j++) {
          const c = s[j];
          if ("([{".includes(c)) depth++;
          else if (")]}".includes(c)) {
            if (depth === 0) break;
            depth--;
          } else if (depth === 0 && (c === ";" || c === "," || c === "\n")) break;
        }
        return s.slice(i, j);
      }
      function assertingFunctions(code, imported = []) {
        const s = blankCode(code);
        const fns = /* @__PURE__ */ new Map();
        for (const rx of FUNCTION_HEADS)
          for (const m of s.matchAll(rx)) {
            const name = m[1];
            if (NOT_A_FUNCTION.has(name)) continue;
            const open = m.index + m[0].length;
            const close = closing(s, open);
            if (close < 0) continue;
            const body = bodyAfter(s, close + 1);
            if (body !== null) fns.set(name, (fns.get(name) || "") + "\n" + body);
          }
        const called = (body, name) => new RegExp(`(?<![\\w$])${name.replace(/\$/g, "\\$")}\\s*\\(`).test(body);
        const asserting = new Set(imported);
        for (const [name, body] of fns) if (/(?<![\w$.])expect\s*(?:\.\s*\w+\s*)*\(/.test(body)) asserting.add(name);
        for (let grew = true; grew; ) {
          grew = false;
          for (const [name, body] of fns)
            if (!asserting.has(name) && [...asserting].some((a) => called(body, a))) {
              asserting.add(name);
              grew = true;
            }
        }
        return [...asserting].sort();
      }
      const IMPORT = /\b(?:import|export)\s+(?:type\s+)?(?:[\w$]+\s*,\s*)?(?:\{([^}]*)\}|\*(?:\s*as\s+[\w$]+)?)\s*from\s*(['"])(\.[^'"\n]*)\2/g;
      const REQUIRE = /\b(?:const|let|var)\s+(?:\{([^}]*)\}|[\w$]+)\s*=\s*(?:await\s+)?(?:require|import)\s*\(\s*(['"])(\.[^'"\n]*)\2\s*\)/g;
      const bareName = (f) => f.replace(/(?:\/index)?\.[cm]?[jt]sx?$/, "");
      function importedFrom(file, spec, files) {
        const at = file.split("/").slice(0, -1);
        for (const part of spec.split("/")) {
          if (part === "..") {
            if (!at.length) return "";
            at.pop();
          } else if (part !== ".") at.push(part);
        }
        const path2 = bareName(at.join("/"));
        const all = [...files.keys()].filter((f) => f !== file);
        const tail = (f) => path2.includes("/") && (bareName(f).endsWith("/" + path2) || path2.endsWith("/" + bareName(f)));
        return all.find((f) => bareName(f) === path2) || all.find(tail) || "";
      }
      function importedAsserting(file, code, files, seen = /* @__PURE__ */ new Set()) {
        const out = /* @__PURE__ */ new Set();
        if (seen.has(file)) return [];
        const way = /* @__PURE__ */ new Set([...seen, file]);
        for (const m of [...code.matchAll(IMPORT), ...code.matchAll(REQUIRE)]) {
          const from = importedFrom(file, m[3], files);
          if (!from) continue;
          const there = files.get(from) || "";
          const asserting = new Set(assertingFunctions(there, importedAsserting(from, there, files, way)));
          if (m[1] === void 0) for (const n of asserting) out.add(n);
          else
            for (const one of m[1].split(",")) {
              const [name, as] = one.split(/\s+as\s+|\s*:\s*/).map((x) => x.trim());
              if (name && asserting.has(name)) out.add(as || name);
            }
        }
        return [...out];
      }
      function emptyPending(code, line) {
        const s = blankCode(code);
        const at = s.split("\n").slice(0, line - 1).join("\n").length + (line > 1 ? 1 : 0);
        const m = /^\s*(?:test|it)\.(?:fixme|skip)\s*\(/.exec(s.slice(at));
        if (!m) return false;
        const open = at + m[0].length - 1;
        const close = closing(s, open);
        return close > 0 && /\{\s*\}\s*,?\s*$/.test(s.slice(open + 1, close));
      }
      function rulesFor(rules, code, imported) {
        const ee = rules["playwright/expect-expect"];
        if (!Array.isArray(ee)) return rules;
        const names = assertingFunctions(code, imported());
        if (!names.length) return rules;
        return { ...rules, "playwright/expect-expect": [ee[0], { ...ee[1], assertFunctionNames: names }] };
      }
      const FRAGMENT_SKIP = /* @__PURE__ */ new Set(["playwright/no-standalone-expect", "playwright/missing-playwright-await"]);
      const OTHER_RUNNER = /['"](?:vitest|jest|@jest\/[^'"]+|@testing-library\/[^'"]+|@storybook\/[^'"]+|storybook\/[^'"]+|bun:test|node:test|chai)['"]/;
      const TEST_IMPORT = /\bimport\s+(?:[\w$]+\s*,\s*)?\{[^}]*\b(?:expect|test)\b[^}]*\}\s*from\s*['"]|\b(?:const|let|var)\s+\{[^}]*\b(?:expect|test)\b[^}]*\}\s*=\s*require\s*\(/;
      const playwrightFile = (code) => /['"]@playwright\/[^'"]+['"]/.test(code) || TEST_IMPORT.test(code) && !OTHER_RUNNER.test(code);
      const collected = (lines, n) => /\.push\(\s*$/.test(lines[n - 2] || "") || /\.push\(\s*(?:expect|test\.step)\b/.test(lines[n - 1] || "");
      function codeBlocks(session, cfg) {
        const isSource = (name) => {
          const ext = (cfg.code_ext || []).find((x) => name.endsWith(x));
          return !!ext && !/\.(?:json|jsonc|md|txt|ya?ml|lock|gitignore|env)$/i.test(name);
        };
        const byName = /* @__PURE__ */ new Map();
        for (const e of session.events) {
          if (!e.new_content) continue;
          if (cfg.lint_ext && !(e.file && cfg.lint_ext.some((x) => e.file.endsWith(x)))) continue;
          const name = e.file || `${T("in_msg")} (seq ${e.seq})`;
          if (e.file && !isSource(name)) continue;
          byName.set(name, { seq: e.seq, name, code: e.new_content, fromMessage: !e.file, part: !!e.part });
        }
        return [...byName.values()];
      }
      const engineName = (lang, core) => T(
        lang === "robot" ? "pi_eng_robot-parser" : ENGINE_FILES[lang] && ENGINE_FILES[lang].boot ? typeof core.withRuff === "function" && core.withRuff() ? "pi_eng_tree-sitter-ruff" : "pi_eng_tree-sitter" : "pi_eng_eslint"
      );
      const LOCATOR_CHECKS = /* @__PURE__ */ new Set(["raw_locator", "positional_locator"]);
      const EXCEPTION = /locator[- ]exception\b/i;
      const COMMENT_LINE = /^\s*(?:\/\/|\/\*|\*)/;
      function noteAt(lines, n) {
        const own = lines[n - 1] || "";
        const parts = [/\/\/(.*)$/.test(own) ? own.replace(/^.*?\/\//, "") : ""];
        for (let i = n - 2; i >= 0 && COMMENT_LINE.test(lines[i]); i--) parts.push(lines[i]);
        return parts.join("\n");
      }
      const SELECTOR = /[#.[\]:=>/@*]/;
      const SELECTOR_MIN = 4;
      const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      function explainedLocator(lines, n, check, said) {
        const note = noteAt(lines, n);
        if (EXCEPTION.test(note) && (note.replace(EXCEPTION, " ").match(/\p{L}{2,}/gu) || []).length >= 3) return true;
        if (check !== "raw_locator" || !said) return false;
        for (const m of (lines[n - 1] || "").matchAll(/(['"`])((?:\\.|(?!\1).)*)\1/g)) {
          const sel = m[2].replace(/^(?:xpath|css)=/, "");
          if (sel.length >= SELECTOR_MIN && SELECTOR.test(sel) && new RegExp(`(?<![\\w-])${esc(sel)}(?![\\w-])`).test(said)) return true;
        }
        return false;
      }
      function run(session, cfg, settings) {
        const lang = cfg.lint_language || cfg.language;
        const engine = ENGINES[lang];
        if (!engine) return { findings: [], note: T("lint_profile"), ran: false };
        const core = engine.core();
        const loading = () => ({ findings: [], note: T("lint_loading"), ran: false, pending: true });
        if (!core && !mayLoad(lang)) return { findings: [], note: T("lint_missing"), ran: false };
        const blocks = codeBlocks(session, cfg);
        if (!core) return blocks.length ? loading() : { findings: [], note: T("lint_missing"), ran: false };
        if (!blocks.length) return { findings: [], note: T("lint_nocode"), ran: false };
        if (typeof core.isReady === "function" && !core.isReady() && !(typeof core.bootError === "function" && core.bootError()) && mayLoad(lang)) return loading();
        const rules = rulesConfig(engine.map, settings && settings.lintExtraRules || []);
        const asked = (seq) => session.events.filter((e) => e.kind === "user" && e.seq < seq).map((e) => e.text || "").join("\n");
        const findings = [];
        const files = /* @__PURE__ */ new Map();
        for (const e of session.events) {
          const text = e.file && (e.new_content || e.seen_content);
          if (text) files.set(e.file, text);
        }
        let errors = 0, parsed = 0;
        const why = [];
        for (const b of blocks) {
          let r;
          try {
            r = core.lint(b.code, { rules: rulesFor(rules, b.code, () => b.fromMessage ? [] : importedAsserting(b.name, b.code, files)), filename: b.name });
          } catch (e) {
            const msg = String(e && e.message || e);
            if (/Content Security|Evaluating a string as JavaScript|unsafe-eval/i.test(msg))
              return { findings: [], ran: false, errors: blocks.length, why: [msg.slice(0, 200)], note: T("lint_csp") };
            errors++;
            why.push(`${b.name}: ${msg.slice(0, 160)}`);
            continue;
          }
          if (r.error) {
            errors++;
            why.push(`${b.name}: ${String(r.error).slice(0, 160)}`);
            continue;
          }
          let fatal = false;
          const lines = b.code.split("\n");
          const context = (n) => lines.slice(Math.max(0, n - 3), n + 2).map((l, i) => `${Math.max(1, n - 2) + i}${Math.max(1, n - 2) + i === n ? " ▸" : "  "} ${l}`.slice(0, 160)).join("\n");
          const same = /* @__PURE__ */ new Set();
          for (const m of r.messages) {
            if (m.fatal) {
              fatal = true;
              if (b.part) continue;
              errors++;
              why.push(`${b.name}:${m.line} ${m.message}`.slice(0, 160));
              continue;
            }
            if ((b.fromMessage || b.part) && FRAGMENT_SKIP.has(m.ruleId)) continue;
            if (m.ruleId === "playwright/expect-expect" && m.line && emptyPending(b.code, m.line)) continue;
            if (m.ruleId === "playwright/no-standalone-expect" && !playwrightFile(b.code)) continue;
            if (m.ruleId === "playwright/missing-playwright-await" && (!playwrightFile(b.code) || collected(lines, m.line))) continue;
            if (OUTPUT_RULES.has(m.ruleId) && !PY_TEST_FILE.test(b.name)) continue;
            const key = `${m.ruleId}|${m.line}|${m.message}`;
            if (same.has(key)) continue;
            same.add(key);
            const [check, severity] = engine.map[m.ruleId] || ["lint_" + String(m.ruleId).split("/").pop(), "medium"];
            if (LOCATOR_CHECKS.has(check) && m.line && explainedLocator(lines, m.line, check, asked(b.seq))) continue;
            findings.push({
              check,
              severity,
              seq: b.seq,
              source: "lint",
              rule: m.ruleId,
              line: m.line,
              code: m.line ? context(m.line) : "",
              message: `${b.name}:${m.line} — ${String(m.message).replace(/\.$/, "")} [${m.ruleId}]`
            });
          }
          if (!fatal) parsed++;
        }
        const CAP = 3;
        const capOf = (check) => check === "assert_args_reversed" ? 1 : CAP;
        const counted = {}, capped = [];
        for (const f of findings) {
          const key = `${f.check}|${f.seq}`;
          counted[key] = (counted[key] || 0) + 1;
          if (counted[key] <= capOf(f.check)) capped.push(f);
        }
        for (const f of capped) {
          const cap = capOf(f.check);
          const extra = counted[`${f.check}|${f.seq}`] - cap;
          if (extra > 0 && counted[`${f.check}|${f.seq}`] && capped.filter((x) => x.check === f.check && x.seq === f.seq).indexOf(f) === cap - 1)
            f.message += " " + T("lint_more", { n: extra });
        }
        findings.length = 0;
        findings.push(...capped);
        const ran = parsed > 0;
        const log = [
          `profile ${cfg.profile} · ${blocks.length} block(s) · ${Object.keys(rules).length} rules`,
          ...blocks.map((b) => `  ${b.name}: ${b.code.split("\n").length} lines`),
          ...Object.entries(findings.reduce((a, f) => (a[f.rule] = (a[f.rule] || 0) + 1, a), {})).sort((a, b2) => b2[1] - a[1]).map(([r, n]) => `  ${r}: ${n}`)
        ];
        return {
          findings,
          ran,
          errors,
          parsed,
          why,
          log,
          note: ran ? T("lint_ran", { engine: engineName(lang, core), n: findings.length, b: blocks.length, e: errors ? T("lint_errors", { n: errors }) : "" }) : !why.length ? T("lint_pieces", { engine: engineName(lang, core) }) : T("lint_failed", { engine: engineName(lang, core), n: blocks.length, why: why[0] || "?" })
        };
      }
      const merge = (regexFindings, lintFindings, language) => {
        const c = covers(language);
        return regexFindings.filter((f) => !SUPERSEDES.has(f.check) || !c.has(f.check + "|" + f.kind)).concat(lintFindings);
      };
      const RULE_MAPS = {
        typescript: RULE_MAP,
        cypress: CYPRESS_RULE_MAP,
        detox: DETOX_RULE_MAP,
        java: JAVA_RULE_MAP,
        csharp: CSHARP_RULE_MAP,
        php: PHP_RULE_MAP,
        python: PYTHON_RULE_MAP,
        robot: ROBOT_RULE_MAP
      };
      return {
        run,
        merge,
        assertingFunctions,
        covers,
        available,
        ensure,
        engineState,
        ENGINE_FILES,
        RULE_MAP,
        CYPRESS_RULE_MAP,
        DETOX_RULE_MAP,
        RULE_MAPS,
        SUPERSEDES,
        SAME_AS_REGEX
      };
    });
  }
});

// media/rules.js
var require_rules = __commonJS({
  "media/rules.js"(exports2, module2) {
    (function(root, factory) {
      if (typeof module2 === "object" && module2.exports) module2.exports = factory();
      else root.LensRules = factory();
    })(typeof self !== "undefined" ? self : exports2, function() {
      "use strict";
      const T = (k, v) => (typeof I18N !== "undefined" ? I18N : require_i18n()).t(k, v);
      const L = () => typeof Lens !== "undefined" ? Lens : require_lens();
      const C = () => typeof LensChecks !== "undefined" ? LensChecks : require_checks();
      const { CHECKS, SEVERITIES, GROUPS_ORDER } = C();
      const GROUPS = Object.fromEntries(GROUPS_ORDER.map((g) => [g, Object.keys(CHECKS).filter((c) => CHECKS[c].group === g)]));
      const DEFAULT_SEVERITY = Object.fromEntries(Object.entries(CHECKS).map(([c, v]) => [c, v.severity]));
      const GOOD = Object.fromEntries(
        Object.entries(CHECKS).filter(([, v]) => v.good !== null).map(([c, v]) => [c, v.good])
      );
      const exampleGood = (check, overrides) => {
        const own = (overrides || {})[check] || {};
        return own.good !== void 0 ? own.good : GOOD[check] || "";
      };
      const ALL = Object.values(GROUPS).flat();
      const groupOf = (check) => Object.keys(GROUPS).find((g) => GROUPS[g].includes(check)) || "code";
      function book(overrides) {
        const o = overrides || {};
        return ALL.map((check) => {
          const own = o[check] || {};
          return {
            check,
            group: groupOf(check),
            rule: own.rule !== void 0 ? own.rule : L().RULES[check] || "",
            severity: own.severity || DEFAULT_SEVERITY[check] || "medium",
            enabled: own.enabled !== false,
            good: own.good !== void 0 ? own.good : GOOD[check] || "",
            edited: own.rule !== void 0 || own.good !== void 0 || !!own.severity || own.enabled === false
          };
        });
      }
      function apply(findings, overrides) {
        const o = overrides || {};
        return findings.filter((f) => (o[f.check] || {}).enabled !== false).map((f) => {
          const sev = (o[f.check] || {}).severity;
          return sev && !f.demoted ? { ...f, severity: sev } : f;
        });
      }
      const ruleText = (check, overrides) => {
        const own = (overrides || {})[check] || {};
        if (own.rule !== void 0) return own.rule;
        C().warnUnknown(check, "LensRules.ruleText");
        return L().RULES[check] || "";
      };
      const disabledChecks = (overrides) => Object.entries(overrides || {}).filter(([, v]) => v && v.enabled === false).map(([k]) => k);
      function toJson(overrides) {
        const onByHand = (check) => ((overrides || {})[check] || {}).enabled === true;
        return JSON.stringify(
          {
            schema: "sessionlens/rules@1",
            updated: (/* @__PURE__ */ new Date()).toISOString(),
            rules: book(overrides).filter((r) => r.edited || onByHand(r.check)).map(({ check, rule, good, severity, enabled, edited }) => ({
              check,
              ...edited ? { rule, good, severity, enabled } : {},
              ...onByHand(check) ? { onByHand: true } : {}
            }))
          },
          null,
          1
        );
      }
      function fromJson(text) {
        const data = JSON.parse(text);
        const rows = Array.isArray(data) ? data : data.rules;
        if (!Array.isArray(rows)) throw new Error(T("rules_bad_file"));
        const overrides = {}, ignored = [];
        rows.forEach((r, index) => {
          if (!r || !r.check) {
            ignored.push({ index, check: r && r.check || "", reason: "no_check" });
            return;
          }
          if (!ALL.includes(r.check)) {
            ignored.push({ index, check: r.check, reason: "unknown_check" });
            return;
          }
          const out = overrides[r.check] = /** @type {any} */
          {};
          if (typeof r.rule === "string") out.rule = r.rule;
          if (typeof r.good === "string") out.good = r.good;
          if (SEVERITIES.includes(r.severity)) out.severity = r.severity;
          else if (r.severity !== void 0 && r.severity !== null && r.severity !== "") ignored.push({ index, check: r.check, reason: "bad_severity" });
          if (r.enabled === false) out.enabled = false;
          else if (r.onByHand === true) out.enabled = true;
        });
        return { overrides, ignored };
      }
      const sessionLabel = (s) => {
        const name = s.name || s.task || "";
        return s.task && s.task !== name ? `${name} (${s.task})` : name;
      };
      function markNotes(confirmed) {
        const by = /* @__PURE__ */ new Map();
        for (const c of confirmed) {
          const n = String(c.vd && c.vd.note || "").trim();
          if (n) by.set(n, (by.get(n) || /* @__PURE__ */ new Set()).add(c.f.check));
        }
        return new Set([...by].filter(([, ks]) => ks.size >= 3).map(([n]) => n));
      }
      const fromCode = (f) => {
        const norm = (x) => String(x || "").replace(/\s+/g, " ").replace(/…$/, "").trim();
        const sn = norm(f.snippet), m = norm(f.message);
        return !!sn && !m.startsWith(sn.slice(0, 60)) && !sn.startsWith(m.slice(0, 60));
      };
      const where = (f) => {
        if (f.seq >= 0) return `seq ${f.seq}`;
        const q = String(f.snippet || f.message || "").replace(/\s+/g, " ").trim();
        return `«${q.length > 80 ? q.slice(0, 79) + "…" : q}»`;
      };
      function ruleMarkdown(k, list, marks, overrides) {
        const note = (x) => {
          const n = String(x.vd && x.vd.note || "").trim();
          return n && !marks.has(n) ? n : "";
        };
        const bad = [...new Set(list.filter((x) => fromCode(x.f)).map((x) => x.f.snippet))].slice(0, 2);
        const good = exampleGood(k, overrides);
        const own = (CHECKS[k] || {}).ruleKey === "r_ai" ? [...new Set(list.map(note).filter(Boolean))] : [];
        const rule = own.length ? [T("rules_rule"), "", ...own.map((n) => `- ${n}`)] : [`${T("rules_rule")} ${ruleText(k, overrides)}`];
        return [
          `## ${T("rule_hdr", { k, n: list.length, s: new Set(list.map((x) => x.s.id)).size })}`,
          "",
          ...rule,
          "",
          ...bad.length ? [T("md_bad"), ...bad.map((b) => "```\n" + b + "\n```")] : [],
          good ? `${T("md_good")}

\`\`\`
${good}
\`\`\`` : "",
          "",
          T("rules_ev"),
          ...list.slice(0, 5).map((x) => `- ${sessionLabel(x.s)}, ${where(x.f)}${note(x) ? ` — «${note(x)}»` : ""}`),
          ""
        ].join("\n");
      }
      function skillInput(md) {
        const out = [];
        let notes = null;
        const flush = () => {
          if (notes && notes.length) out.push(T("rules_notes"), ...[...new Set(notes)].map((n) => `- ${n}`));
          notes = null;
        };
        for (const line of String(md || "").split("\n")) {
          if (line.trim() === T("rules_ev")) {
            flush();
            notes = [];
            continue;
          }
          if (notes) {
            if (/^- /.test(line)) {
              const m = /— «(.*)»\s*$/.exec(line);
              if (m && m[1].trim()) notes.push(m[1].trim());
              continue;
            }
            flush();
          }
          out.push(line);
        }
        flush();
        return out.join("\n");
      }
      const SKILL_MAX = 8e3, DESC_MAX = 400, READ_MAX = 3e4, BAD_MAX_LINES = 3;
      const KNOWN_API = new Set(
        "require import console log warn error Promise all race resolve reject then catch finally setTimeout clearTimeout Date now Math max min round floor ceil abs random JSON parse stringify String Number Boolean Array from isArray of Object keys values entries assign freeze Set Map has get set add delete clear map filter find findIndex some every reduce forEach includes indexOf lastIndexOf push pop shift unshift slice splice concat join split replace replaceAll match matchAll test exec trim trimStart trimEnd padStart padEnd startsWith endsWith toLowerCase toUpperCase toString toFixed sort reverse flat flatMap fill at length RegExp Error encodeURIComponent decodeURIComponent fetch text json test describe step skip only fixme fail slow beforeEach afterEach beforeAll afterAll use info expect poll soft toPass page context browser request goto reload click dblclick fill press type check uncheck hover focus blur selectOption setInputFiles dispatchEvent tap isVisible isHidden isEnabled isChecked textContent innerText inputValue getAttribute count all allInnerTexts allTextContents first last nth and or locator getByRole getByText getByLabel getByPlaceholder getByAltText getByTitle getByTestId frameLocator contentFrame waitFor waitForURL waitForResponse waitForRequest waitForEvent waitForLoadState route unroute fulfill abort continue on off once evaluate screenshot url title status ok body headers post put patch newPage close addInitScript clearCookies cookies addCookies storageState assert def print len range str int float dict list tuple isinstance raises fixture mark parametrize approx".split(" ")
      );
      function checkSkill(files, ctx) {
        ctx = ctx || {};
        const issues = (
          /** @type {{level: string, key: string, rule: string, text: string}[]} */
          []
        );
        const add = (level, key, rule, v) => issues.push({ level, key, rule, text: T("sc_" + key, Object.assign({ r: rule }, v || {})) });
        const own = files.filter((f) => !/^(?:examples|skill-history)\//.test(f.path));
        const get = (rx) => own.find((f) => rx.test(f.path));
        const skill = get(/^SKILL\.md$/), rules = get(/^references\/rules\.md$/), script = get(/^scripts\/.*\.sh$/);
        const desc = ((/^---\n([\s\S]*?)\n---/.exec(skill && skill.content || "") || [])[1] || "").match(/^description:\s*(.*)$/m);
        const stats = {
          skill: skill ? skill.content.length : 0,
          description: desc ? desc[1].replace(/^["']|["']$/g, "").length : 0,
          read: (skill ? skill.content.length : 0) + (rules ? rules.content.length : 0),
          files: own.length
        };
        if (!skill) add("error", "no_skill", "");
        if (!rules) add("error", "no_rules", "");
        if (stats.skill > SKILL_MAX) add("warn", "skill_long", "", { n: stats.skill, max: SKILL_MAX });
        if (stats.description > DESC_MAX) add("warn", "desc_long", "", { n: stats.description, max: DESC_MAX });
        if (stats.read > READ_MAX) add("warn", "read_long", "", { n: stats.read, max: READ_MAX });
        if (Array.isArray(ctx.before) && ctx.before.length) {
          const names = (fs2) => {
            const m = /* @__PURE__ */ new Map();
            for (const f of fs2.filter((x) => /^(?:SKILL\.md|references\/.*\.md)$/.test(x.path)))
              for (const h of f.content.matchAll(/^##\s+(P-\d{2,})\b[.:)\s-]*(.*)$/gm)) if (!m.has(h[1])) m.set(h[1], h[2].trim());
            return m;
          };
          const was = names(ctx.before), now = names(own);
          const norm = (x) => x.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
          for (const [id, name] of was)
            if (!now.has(id)) add("error", "rule_dropped", id, { x: name });
            else if (name && now.get(id) && norm(name) !== norm(
              /** @type {string} */
              now.get(id)
            )) add("warn", "rule_renamed", id, { x: name, y: now.get(id) });
        }
        const ids = (t) => [...t.matchAll(/\bP-(\d{2,})\b/g)].map((m) => "P-" + m[1]);
        const inSkill = new Set(ids(skill && skill.content || ""));
        const heads = [...(rules && rules.content || "").matchAll(/^##\s+(P-\d{2,})\b/gm)].map((m) => m[1]);
        const entries = new Set(heads);
        for (const id of new Set(heads.filter((h, i) => heads.indexOf(h) !== i))) add("error", "dup_entry", id);
        for (const id of inSkill) if (rules && !entries.has(id)) add("error", "no_entry", id);
        for (const id of entries) if (skill && !inSkill.has(id)) add("warn", "not_in_skill", id);
        for (const f of own) if (/\bAP-\d+/.test(f.content)) add("error", "second_numbering", "", { f: f.path });
        for (const f of own.filter((x) => /\.md$/.test(x.path))) {
          const prose = f.content.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");
          const m = /\bseq\s*#?\d+|\b\d{1,2}\.\d{1,2}\.(?:\d{2}|\d{4})\b|\b20\d\d-\d\d-\d\d\b/i.exec(prose);
          if (m) add("warn", "history", "", { f: f.path, x: m[0] });
        }
        const known = new Set(KNOWN_API);
        for (const t of ctx.code || []) for (const m of String(t).matchAll(/[A-Za-z_$][\w$]*/g)) known.add(m[0]);
        const goods = (
          /** @type {{id: string, code: string, lang: string}[]} */
          []
        ), bads = (
          /** @type {{id: string, text: string}[]} */
          []
        );
        for (const sec of (rules && rules.content || "").split(/^(?=##\s+P-\d{2,}\b)/m)) {
          const id = (/^##\s+(P-\d{2,})/.exec(sec) || [])[1];
          if (!id) continue;
          const parts = (
            /** @type {Record<string, string>} */
            {}
          );
          const marks = [...sec.matchAll(SKILL_LABEL)];
          marks.forEach((m, i) => {
            const kind = LABEL_KIND[m[1].toLowerCase()];
            const end = i + 1 < marks.length ? (
              /** @type {number} */
              marks[i + 1].index
            ) : sec.length;
            parts[kind] = (parts[kind] || "") + sec.slice(
              /** @type {number} */
              m.index + m[0].length,
              end
            );
          });
          const bad = parts.bad || "", good = parts.good || "";
          const badCode = [...bad.matchAll(/```[^\n]*\n([\s\S]*?)```/g)].map((m) => m[1]).join("\n") || bad.replace(/`/g, "");
          const lines = badCode.split("\n").filter((l) => l.trim());
          if (lines.length > BAD_MAX_LINES) add("warn", "bad_long", id, { n: lines.length, max: BAD_MAX_LINES });
          bads.push({ id, text: badCode });
          for (const m of good.matchAll(/```(\w*)\n([\s\S]*?)```/g)) goods.push({ id, lang: m[1].toLowerCase(), code: m[2] });
        }
        for (const g of goods) {
          const defined = new Set(
            [...g.code.matchAll(/(?:function\s+|(?:const|let|var|class|def)\s+)([A-Za-z_$][\w$]*)|([A-Za-z_$][\w$]*)\s*(?=[(:=,)][^\n]*=>)/g)].map(
              (m) => m[1] || m[2]
            )
          );
          const code = g.code.replace(/(["'`])(?:\\.|(?!\1).)*\1/g, '""').replace(/\/\/.*$|#.*$/gm, "");
          const unknown = /* @__PURE__ */ new Set();
          if ((ctx.code || []).length)
            for (const m of code.matchAll(/(?<![\w$])([A-Za-z_$][\w$]*)\s*\(/g)) {
              const n = m[1];
              if (n.length < 3 || known.has(n) || defined.has(n) || /^to[A-Z]/.test(n) || NOT_A_CALL.has(n)) continue;
              unknown.add(n);
            }
          if (unknown.size) add("warn", "unknown_name", g.id, { x: [...unknown].join(", ") });
          if (typeof ctx.check === "function") for (const f of ctx.check(g.code, g.lang) || []) add("error", "good_breaks", g.id, { x: f.check, n: f.line || "?" });
        }
        if (script) {
          const t = script.content;
          if (/\bgrep\b/.test(t) && !/\bgrep\b[^\n|]*\s-[\w]*H/.test(t)) add("warn", "grep_no_h", "");
          if (files.some((f) => /^(?:examples|skill-history\/bad)\//.test(f.path)) && !/--exclude-dir[= ]?["']?[^\n]*(?:examples|skill-history|\.sessionlens)/.test(t))
            add("warn", "no_exclude", "");
          for (const m of t.matchAll(/^\s*check\s+"((?:\\.|[^"\\])*)"\s+"((?:\\.|[^"\\])*)"/gm)) {
            const label = m[1], id = (/\bP-\d{2,}\b/.exec(label) || [])[0];
            if (!id) {
              add("error", "check_no_id", "", { x: label.slice(0, 60) });
              continue;
            }
            if (rules && !entries.has(id)) add("error", "check_unknown", id);
            let rx;
            try {
              const src = m[2].replace(/\\(["\\$`])/g, "$1").replace(/\[\[:space:\]\]/g, "\\s").replace(/\[\[:digit:\]\]/g, "\\d").replace(/\[\[:alnum:\]\]/g, "[A-Za-z0-9]").replace(/\[\[:alpha:\]\]/g, "[A-Za-z]");
              rx = new RegExp(src);
            } catch {
              add("warn", "check_regex", id);
              continue;
            }
            const own2 = bads.filter((b) => b.id === id);
            if (own2.length && !own2.some((b) => b.text.split("\n").some((l) => rx.test(l)))) add("warn", "check_misses", id);
            const hit = goods.find((g) => g.code.split("\n").some((l) => rx.test(l)));
            if (hit) add("error", "check_false", id, { x: hit.id });
          }
        }
        return { stats, issues };
      }
      const SKILL_LABEL = /^\s*(?:\*\*)?(Bad|Good|Why|Exception|Плохо|Хорошо|Зачем|Исключение)(?:\s*\([^)\n]*\)|\s+[—–-][^:\n]{0,60})?(?::\*\*|\*\*:|:)/gim;
      const LABEL_KIND = (
        /** @type {Record<string, string>} */
        {
          bad: "bad",
          плохо: "bad",
          good: "good",
          хорошо: "good",
          why: "why",
          зачем: "why",
          exception: "exception",
          исключение: "exception"
        }
      );
      const NOT_A_CALL = /* @__PURE__ */ new Set([
        "if",
        "for",
        "while",
        "switch",
        "catch",
        "return",
        "function",
        "await",
        "async",
        "typeof",
        "new",
        "super",
        "with",
        "elif",
        "not",
        "and",
        "lambda",
        "print"
      ]);
      const HISTORY_DIR = "skill-history/", BAD_DIR = HISTORY_DIR + "bad/";
      const historyPath = (name) => `.sessionlens/skill-history/${name}/`;
      function skillHistory(keys, reviewedOf, opts) {
        const name = opts.name, at = String(opts.at || "").slice(0, 10);
        const line = (x) => `- ${sessionLabel(x.s)}, ${where(x.f)}: ${String(x.f.message || "").replace(/\s+/g, " ").slice(0, 160)}${String(x.vd && x.vd.note || "").trim() ? ` — «${String(x.vd.note).trim()}»` : ""}`;
        const reviews = [T("sh_reviews_title", { name }), "", T("sh_reviews_body", { at }), ""];
        for (const k of keys) {
          const all = reviewedOf(k);
          reviews.push(`## ${k}`, "");
          const kind = (vd) => L().notWorker(vd) ? "nw" : vd.v;
          for (const [v, title] of [
            ["ok", "sh_confirmed"],
            ["nw", "sh_not_worker"],
            ["fp", "sh_false"],
            ["later", "sh_later"]
          ]) {
            const l = all.filter((x) => x.vd && kind(x.vd) === v);
            if (l.length) reviews.push(T(title, { n: l.length }), ...l.map(line), "");
          }
        }
        const readme = [
          T("sh_readme_title", { name }),
          "",
          T("sh_readme_body", { name, at, dir: historyPath(name) }),
          "",
          `- \`reviews.md\` — ${T("sh_readme_reviews")}`,
          ...opts.bad ? [`- \`bad/\` — ${T("sh_readme_bad")}`] : [],
          "",
          T("sh_readme_rules", { list: keys.map((k) => `\`${k}\``).join(", ") }),
          ""
        ];
        return [
          { path: HISTORY_DIR + "README.md", content: readme.join("\n") },
          { path: HISTORY_DIR + "reviews.md", content: reviews.join("\n") }
        ];
      }
      function mergeSkill(before, changed, remove) {
        const gone = new Set(remove || []);
        const out = new Map(before.filter((f) => !gone.has(f.path)).map((f) => [f.path, f]));
        for (const f of changed) out.set(f.path, f);
        return [...out.values()];
      }
      function skillChanges(o) {
        const day = String(o.at || "").slice(0, 10);
        const lines = [T("sh_changes_title", { name: o.name, at: day }), ""];
        lines.push(...o.changes.length ? o.changes.map((c) => `- ${c.id ? `${c.id}: ` : ""}${c.what}`) : [T("sh_changes_none")], "");
        if (o.remove.length) lines.push(T("sh_changes_remove"), ...o.remove.map((p) => `- \`${p}\``), "");
        if (o.kept.length) lines.push(T("sh_changes_kept"), ...o.kept.map((p) => `- \`${p}\``), "");
        return { path: `${HISTORY_DIR}changes-${day}.md`, content: lines.join("\n") };
      }
      const historyLine = (name) => T("sh_skill_line", { dir: historyPath(name) });
      function skillExamples(keys, confirmedOf, opts) {
        const files = [], rows = [], used = /* @__PURE__ */ new Set(), copies = /* @__PURE__ */ new Map();
        for (const k of keys) {
          const cand = confirmedOf(k).map(({ s, f }) => ({ s, f, e: s.events.find((x) => x.seq === f.seq) })).filter((x) => x.e && x.e.new_content && !x.e.fragment_only);
          const bySession = /* @__PURE__ */ new Set();
          const order = [...cand.filter((x) => !bySession.has(x.s.id) && bySession.add(x.s.id)), ...cand];
          let n = 0, named = 0;
          for (const { s, f, e } of order) {
            if (n >= opts.perRule) break;
            const id = `${s.id}|${e.file || "seq" + f.seq}`;
            if (used.has(id + "|" + k)) continue;
            used.add(id + "|" + k);
            n++;
            const later = (s.events || []).find((x) => x.seq > f.seq && e.file && x.file === e.file && /^(?:write|edit)$/.test(x.kind));
            const row = { path: "", k, session: sessionLabel(s), seq: f.seq, message: f.message, masked: 0, cut: false, later: later ? later.seq : null };
            const copy = copies.get(id + "|" + f.seq);
            if (copy) Object.assign(row, { path: copy.path, shared: true });
            else {
              const base = ((e.file || "").split("/").pop() || `from-chat-seq${f.seq}.txt`).replace(/[^\w.\-]/g, "_");
              const red = L().redactSecrets(e.new_content.slice(0, opts.maxChars));
              Object.assign(row, { path: `${BAD_DIR}${k}/${++named}-${base}`, masked: red.count, cut: e.new_content.length > opts.maxChars });
              files.push({ path: row.path, content: red.text });
              copies.set(id + "|" + f.seq, row);
            }
            rows.push(row);
          }
        }
        if (!files.length) return { files: [], rows: [], masked: 0 };
        const cell = (x) => String(x).replace(/\|/g, "\\|").replace(/\s+/g, " ").trim().slice(0, 160);
        const notes = (r) => [
          r.masked ? T("ex_masked", { n: r.masked }) : "",
          r.cut ? T("ex_truncated", { n: opts.maxChars }) : "",
          r.later != null ? T("ex_changed_later", { seq: r.later }) : ""
        ].filter(Boolean).join("; ");
        const readme = [
          T("ex_readme_title"),
          "",
          T("ex_readme_body"),
          "",
          T("ex_col"),
          "|---|---|---|---|---|",
          ...rows.map(
            (r) => `| \`${r.path.replace(BAD_DIR, "")}\` | ${r.k} | ${cell(r.session)} | ${r.seq} | ${cell(r.message)}${notes(r) ? " (" + notes(r) + ")" : ""} |`
          ),
          ""
        ].join("\n");
        return { files: [{ path: BAD_DIR + "README.md", content: readme }, ...files], rows, masked: rows.reduce((a, r) => a + r.masked, 0) };
      }
      function presetRows(names, overrides, stats) {
        const o = overrides || {}, Ls = L(), want = new Set(names);
        const off = (check) => {
          const per = Object.entries(stats && stats[check] || {}).filter(([src]) => Ls.isCalibrated(check, src));
          return per.length > 0 && per.every(([, c]) => Ls.calibLevel(c).level === "off") && (o[check] || {}).enabled !== true;
        };
        return book(o).filter((r) => want.has(r.check) && r.enabled && r.rule && !off(r.check));
      }
      const skillName = (profile) => "sessionlens-" + String(profile || "tests").replace(/#/g, "sharp").replace(/[^a-z0-9-]+/gi, "-").toLowerCase();
      function preset(rows, picked, profile) {
        const { TOPICS: TOPICS2 } = C();
        const pick = new Set(picked || []);
        const by = {};
        for (const r of rows) {
          const c = CHECKS[r.check];
          if (c && c.topic && c.good !== null && String(r.rule || "").trim()) (by[c.topic] = by[c.topic] || []).push(r);
        }
        const topics = Object.keys(TOPICS2).map((id) => ({ id, form: TOPICS2[id].form, n: (by[id] || []).length }));
        const ids = (form) => topics.filter((t) => t.form === form && t.n && pick.has(t.id)).map((t) => t.id);
        const item = (r) => {
          const good = String(r.good || "").trim();
          const ex = !good ? "" : good.includes("\n") ? `
  Good:

  \`\`\`
${good.replace(/^/gm, "  ")}
  \`\`\`` : `
  Good: ${good}`;
          return `- ${String(r.rule).trim()}${ex}`;
        };
        const sections = (list) => list.map((id) => `## ${T("topic_" + id)}

${by[id].map(item).join("\n")}
`).join("\n");
        const ruleIds = ids("rule"), skillIds = ids("skill"), name = skillName(profile);
        const rule = ruleIds.length ? `# ${T("preset_rule_title", { p: profile })}

${T("preset_rule_intro")}

${sections(ruleIds)}` : "";
        const about = skillIds.map((id) => T("topic_" + id).toLowerCase()).join(", ");
        const desc = JSON.stringify(T("preset_skill_desc", { p: profile, d: T("profile_desc_" + profile), t: about }));
        const skill = skillIds.length ? `---
name: ${name}
description: ${desc}
---

# ${T("preset_skill_title")}

${T("preset_skill_intro")}

${sections(skillIds)}` : "";
        return { rule, skill, name, topics };
      }
      const MDC_HEAD = "---\ndescription: Rules from SessionLens reviews of agent sessions\nalwaysApply: true\n---\n\n";
      const mdcFile = (md) => MDC_HEAD + md;
      function presetTargets(target, kind, name) {
        const skill = (dir) => ({ path: `${dir}/skills/${name}/SKILL.md`, mode: "file" });
        const claudeRule = { path: ".claude/rules/sessionlens.md", mode: "file" }, agentsBlock = { path: "AGENTS.md", mode: "block" };
        if (kind === "skill")
          return target === "codex" ? [skill(".agents")] : target === "cursor" ? [skill(".cursor")] : target === "both" ? [skill(".claude"), skill(".agents")] : [skill(".claude")];
        return target === "codex" ? [agentsBlock] : target === "cursor" ? [{ path: ".cursor/rules/sessionlens.mdc", mode: "file" }] : target === "both" ? [claudeRule, agentsBlock] : [claudeRule];
      }
      return {
        GROUPS,
        DEFAULT_SEVERITY,
        GOOD,
        ALL,
        book,
        apply,
        ruleText,
        exampleGood,
        disabledChecks,
        toJson,
        fromJson,
        groupOf,
        skillExamples,
        skillInput,
        skillHistory,
        mergeSkill,
        skillChanges,
        historyLine,
        historyPath,
        checkSkill,
        ruleMarkdown,
        markNotes,
        presetRows,
        preset,
        presetTargets,
        mdcFile,
        sessionLabel,
        where
      };
    });
  }
});

// media/analyze.js
var require_analyze = __commonJS({
  "media/analyze.js"(exports2, module2) {
    (function(root, factory) {
      if (typeof module2 === "object" && module2.exports) module2.exports = factory();
      else root.LensAnalyze = factory();
    })(typeof self !== "undefined" ? self : exports2, function() {
      "use strict";
      const L = () => typeof Lens !== "undefined" ? Lens : require_lens();
      const S = () => typeof LensSpec !== "undefined" ? LensSpec : require_spec();
      const LI = () => typeof LensLint !== "undefined" ? LensLint : require_lint();
      const R = () => typeof LensRules !== "undefined" ? LensRules : require_rules();
      function analyze(s, opts = {}) {
        const lens = L();
        const settings = opts.settings || {};
        const overrides = opts.overrides || {};
        const cfg = lens.profile(s.profile);
        lens.recountUnittest(s);
        cfg.spec_text = s.spec || "";
        const own = { ...s, events: lens.ownEvents(s.events, cfg) };
        const formal = lens.runChecks(own.events, cfg);
        const gherkin = lens.gherkinChecks(s.events);
        const spec = S().parse(s.spec || "");
        const sc = S().checks(spec, own.events, cfg.language);
        const ai = (s.findings || []).filter((f) => f.source === "ai");
        let base = formal;
        s.lintNote = "";
        delete s.lintPending;
        if (settings.lint !== false) {
          const lr = LI().run(own, cfg, settings);
          s.lintNote = lr.note;
          s.lintWhy = lr.why || [];
          s.lintLog = lr.log || [];
          if (lr.pending) s.lintPending = true;
          if (lr.ran) base = LI().merge(formal, lr.findings, lens.lintLanguage(cfg));
        }
        const stacks = lens.secondStacks(s.events, cfg);
        const mine = new Set(base.map((f) => lens.fkey(f)));
        for (const st of stacks) {
          const c2 = lens.stackCfg(st.profile, cfg);
          const ev2 = lens.stackEvents(s.events, c2);
          let f2 = lens.runChecks(ev2, c2);
          if (settings.lint !== false) {
            const lang = lens.lintLanguage(c2);
            const lr = LI().run({ ...s, events: ev2 }, c2, settings);
            if (lr.pending) {
              s.lintPending = true;
              if (typeof LI().ensure === "function") LI().ensure(lang);
            }
            if (lr.ran) f2 = LI().merge(f2, lr.findings, lang);
          }
          for (const f of lens.temporaryFindings(f2, ev2, c2)) if (!mine.has(lens.fkey(f))) base.push({ ...f, stack: st.profile });
        }
        if (stacks.length) s.stacks = stacks;
        else delete s.stacks;
        const kept = lens.lowerReasonedSkips(lens.temporaryFindings([...base, ...gherkin, ...sc.findings, ...ai], own.events, cfg), s.events);
        const cal = lens.calibrate(kept, opts.calibStats, overrides);
        s.findings = lens.sortFindings(R().apply(cal.findings, overrides));
        s.coverage = sc.coverage;
        s.specParsed = { n: spec.requirements.length, oos: spec.outOfScope.length, hasIds: spec.requirements.some((r) => !r.auto) };
        s.suppressed = cal.suppressed;
        s.calibHidden = cal.hidden;
        lens.carryVerdicts(s);
        if (!s.lintPending) delete s.renumbered;
        s.metrics = lens.metrics(own.events, cfg);
        const outdated = lens.outdatedFiles(own.events, cfg);
        if (outdated.length) s.outdated = outdated;
        else delete s.outdated;
        const unread = lens.unreadFiles(own.events, cfg).filter((g) => !stacks.some((x) => x.profile === g.profile));
        if (unread.length) s.unread = unread;
        else delete s.unread;
        const added = opts.newTests === false ? [] : S().newTests(own.events, cfg);
        if (added.length) s.newTests = added.slice(0, 1e3);
        else delete s.newTests;
        s.task = s.task || lens.taskId(s.events);
        return s;
      }
      return { analyze };
    });
  }
});

// src/hook/review.js
var require_review = __commonJS({
  "src/hook/review.js"(exports2, module2) {
    "use strict";
    var fs2 = require("fs");
    var path2 = require("path");
    var Lens3 = require_lens();
    var LensAnalyze = require_analyze();
    var LensChecks2 = require_checks();
    var I18N3 = require_i18n();
    I18N3.set("en");
    var OFF = /^(?:off|0|false|no)$/i;
    var str2 = (v) => typeof v === "string" ? v : "";
    var CONTEXT = /* @__PURE__ */ new Set(["no_spec", "stop_markers_missing"]);
    var TOPICS2 = ["honesty", "running"];
    var MAX_TRANSCRIPT2 = 50 * 1024 * 1024;
    var MANIFEST_MAX = 256 * 1024;
    var reviewOff2 = (env) => OFF.test(str2(env.SESSIONLENS_HOOK).trim());
    function manifests(dir) {
      let names = [];
      try {
        names = dir ? fs2.readdirSync(dir) : [];
      } catch (e) {
        return [];
      }
      const want = [...Lens3.MANIFEST_NAMES.filter((n) => names.includes(n)), ...names.filter((n) => /\.csproj$/i.test(n)).slice(0, 5)];
      const out = [];
      for (const name of want)
        try {
          const f = path2.join(dir, name);
          const st = fs2.statSync(f);
          if (st.isFile() && st.size <= MANIFEST_MAX) out.push({ name, text: fs2.readFileSync(f, "utf8") });
        } catch (e) {
        }
      return out;
    }
    function sentKeys2(file) {
      const keys = /* @__PURE__ */ new Set();
      let text = "";
      try {
        text = fs2.readFileSync(file, "utf8");
      } catch (e) {
        return keys;
      }
      for (const l of text.split("\n")) {
        if (!l.includes('"review"')) continue;
        try {
          const r = JSON.parse(l);
          if (r && r.event === "review" && Array.isArray(r.sent)) {
            for (const k of r.sent) if (typeof k === "string") keys.add(k);
          }
        } catch (e) {
        }
      }
      return keys;
    }
    function analyzeSession2(imp, { env, root, sent }) {
      let events = imp("qa-generic");
      const asked = str2(env.SESSIONLENS_PROFILE).trim();
      let profile = Lens3.PROFILES.includes(asked) ? asked : "";
      if (!profile) {
        const hint = Lens3.profileHint(events, "qa-generic", manifests(root));
        profile = hint ? hint.profile : "qa-generic";
      }
      if (profile !== "qa-generic") events = imp(profile);
      if (!Array.isArray(events) || !events.length) return null;
      const s = { name: "", task: "", profile, created: (/* @__PURE__ */ new Date()).toISOString(), events, findings: [], verdicts: {}, spec: "", dropped: [] };
      LensAnalyze.analyze(s, { settings: { lint: false }, overrides: {}, newTests: false });
      const fresh = s.findings.filter(
        (f) => (f.severity === "high" || f.severity === "medium") && f.source !== "ai" && !CONTEXT.has(f.check) && TOPICS2.includes((LensChecks2.CHECKS[f.check] || {}).topic) && !sent.has(Lens3.fkey(f))
      ).sort((a, b) => (a.seq || 0) - (b.seq || 0));
      return { profile, findings: s.findings.length, all: s.findings, fresh, events };
    }
    function followup2(fresh) {
      const by = /* @__PURE__ */ new Map();
      for (const f of fresh) by.set(f.check, (by.get(f.check) || []).concat(f));
      const lines = [...by.values()].map((fs3) => {
        const text = String(fs3[0].message).replace(/\s+/g, " ").trim();
        return "- " + (fs3.length > 1 ? `${text} ${I18N3.t("hook_followup_more", { n: fs3.length - 1 })}` : text);
      });
      return [I18N3.t("hook_followup_head"), "", ...lines, "", I18N3.t("hook_followup_tail")].join("\n");
    }
    function localDay(d) {
      const p = (n) => String(n).padStart(2, "0");
      return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
    }
    function devLine2(home, now, editor, data) {
      const dir = path2.join(home, ".sessionlens", "dev");
      if (!fs2.existsSync(dir)) return;
      fs2.appendFileSync(
        path2.join(dir, `${localDay(now)}-${editor}-hook.jsonl`),
        JSON.stringify(Object.assign({ t: now.toISOString(), win: "", kind: "hook.review" }, data)) + "\n"
      );
    }
    module2.exports = { OFF, CONTEXT, TOPICS: TOPICS2, MAX_TRANSCRIPT: MAX_TRANSCRIPT2, reviewOff: reviewOff2, manifests, sentKeys: sentKeys2, analyzeSession: analyzeSession2, followup: followup2, devLine: devLine2 };
  }
});

// src/hook/cursor-hook.js
var fs = require("fs");
var os = require("os");
var path = require("path");
var Lens2 = require_lens();
var I18N2 = require_i18n();
var CursorHooks = require_cursor_hooks();
I18N2.set("en");
var { VERSION, MAX_COMMAND, MAX_OUTPUT, MAX_EDIT, MAX_EDITS, MAX_FILE } = CursorHooks;
var SAFE_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
var str = (v) => typeof v === "string" ? v : "";
var mask = (s) => Lens2.redactSecrets(s).text;
var record = (p, now) => CursorHooks.fromPayload(p, now, mask);
var logDir = (env) => env.SESSIONLENS_HOOK_LOG || path.join(os.homedir(), ".cursor", "sessionlens", "log");
function handle(input, { env = process.env, now = /* @__PURE__ */ new Date() } = {}) {
  try {
    const r = record(JSON.parse(input), now);
    if (!r) return null;
    const dir = logDir(env);
    fs.mkdirSync(dir, { recursive: true });
    const line = JSON.stringify(r) + "\n";
    fs.appendFileSync(path.join(dir, r.conversation_id + ".jsonl"), line);
    return line;
  } catch (e) {
    return null;
  }
}
var { TOPICS, MAX_TRANSCRIPT, reviewOff, sentKeys, analyzeSession, followup, devLine } = require_review();
function review(p, { env = process.env, home = os.homedir() } = {}) {
  if (!p || p.hook_event_name !== "stop" || p.status !== "completed" || (Number(p.loop_count) || 0) > 0) return null;
  if (reviewOff(env)) return null;
  const id = str(p.conversation_id), tp = str(p.transcript_path);
  if (!SAFE_ID.test(id) || !tp) return null;
  let text;
  try {
    if (fs.statSync(tp).size > MAX_TRANSCRIPT) return null;
    text = fs.readFileSync(tp, "utf8");
  } catch (e) {
    return null;
  }
  const root = Array.isArray(p.workspace_roots) && typeof p.workspace_roots[0] === "string" ? p.workspace_roots[0] : "";
  const dir = logDir(env);
  const log = CursorHooks.readLog({ home, id, dir });
  const opts = {
    cursorOutputs: log && log.outputs.length ? log.outputs : void 0,
    cursorEdits: log && log.edits.length ? log.edits : void 0,
    cursorProject: root || void 0
  };
  const imp = (profile) => {
    const r = Lens2.importAny(text, Lens2.profile(profile), opts);
    return Array.isArray(r) && r.length && r[0] && r[0].events ? r[r.length - 1].events : r;
  };
  return analyzeSession(imp, { env, root, sent: sentKeys(path.join(dir, id + ".jsonl")) });
}
function answer(input, { env = process.env, home = os.homedir(), now = /* @__PURE__ */ new Date(), plugin = false } = {}) {
  let p;
  try {
    p = JSON.parse(input);
  } catch (e) {
    return {};
  }
  try {
    if (!plugin || !CursorHooks.isRecording({ home })) handle(input, { env, now });
  } catch (e) {
  }
  if (!plugin) return {};
  try {
    const r = review(p, { env, home });
    if (!r) return {};
    const sent = r.fresh.map((f) => ({ check: f.check, severity: f.severity, seq: f.seq }));
    try {
      devLine(home, now, "cursor", { conversation_id: p.conversation_id, profile: r.profile, findings: r.findings, sent });
    } catch (e) {
    }
    if (!r.fresh.length) return {};
    const dir = logDir(env);
    fs.mkdirSync(dir, { recursive: true });
    const line = { v: VERSION, ts: now.toISOString(), conversation_id: p.conversation_id, event: "review", profile: r.profile, sent: r.fresh.map(Lens2.fkey) };
    fs.appendFileSync(path.join(dir, p.conversation_id + ".jsonl"), JSON.stringify(line) + "\n");
    return { followup_message: followup(r.fresh) };
  } catch (e) {
    return {};
  }
}
function main() {
  const plugin = process.argv.includes("--plugin");
  const chunks = [];
  let done = false;
  const finish = (write) => {
    if (done) return;
    done = true;
    const reply = write ? answer(Buffer.concat(chunks).toString("utf8"), { plugin }) : {};
    try {
      process.stdout.write(JSON.stringify(reply) + "\n");
    } catch (e) {
    }
    process.exit(0);
  };
  process.on("uncaughtException", () => finish(false));
  setTimeout(() => finish(false), plugin ? 25e3 : 5e3).unref();
  process.stdin.on("data", (c) => chunks.push(c));
  process.stdin.on("error", () => finish(false));
  process.stdin.on("end", () => finish(true));
}
module.exports = { record, handle, answer, review, followup, logDir, TOPICS, VERSION, MAX_OUTPUT, MAX_COMMAND, MAX_EDIT, MAX_EDITS, MAX_FILE };
if (require.main === module) main();
