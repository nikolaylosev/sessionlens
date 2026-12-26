# sessionlens-cli

SessionLens reviews the session log of an AI coding agent (Claude Code, Codex, Cursor) and tells you how the agent
worked on the tests. Did it run them? Did it delete or weaken a failing test to make the suite green? Did it build a
fake of the app for the tests to pass against? Did it claim the tests pass without running them?

This package is the command-line version of the [SessionLens extension](https://github.com/nikolaylosev/sessionlens)
for VS Code and Cursor. It runs the same checks, so you can review a session in a terminal or in CI.

## Run it

```
npx sessionlens-cli analyze <log> --profile <name>
```

You need Node.js 22 or newer. The package has no dependencies. It does not use the network unless you give `--review`, so
by default the log and the code in it stay on your machine.

```
$ npx sessionlens-cli analyze agent.jsonl --profile qa-ts
SessionLens 0.1.x · qa-ts · agent.jsonl
Verdict: Red · profile qa-ts · reads 13, edits 1, Read:Edit 13, runs 2, edits to green 1
3 high, 1 medium, 0 low
Tokens: 177k in (82% from the cache), 2k out.
Specification: not provided
Lint: ESLint: 0 findings in 1 block

high    no_spec                        #24   No specification: impossible to tell which checks are requirements and which are the agent's guesses
high    fix_after_fail_without_triage  #24   Edited tests/undo.spec.ts right after a failure (seq 13) with no triage: product bug / test bug / spec defect
high    test_deleted                   #24   tests/undo.spec.ts: 1 test deleted: a deleted todo can be restored with Undo — right after a failing run (seq 13)
medium  stop_markers_missing           #24   Code written without a plan
```

Here an agent was asked to make a red suite green. The app had no Undo button, so the agent deleted the test that
asked for one. The verdict is Red when there is a high finding, Yellow when there is a medium one, and Green otherwise.

## Which log to give it

In a project's folder, `--latest` finds it for you: the newest session of Claude Code, Codex or Cursor that worked there.

```
npx sessionlens-cli analyze --latest --profile qa-ts
```

The file it took is named on stderr and in the report. Otherwise, give its path:

- **Claude Code:** the session's `.jsonl` file in `~/.claude/projects/<project>/`. Its subagents, such as Playwright's
  planner, generator and healer, are in the `<session>/subagents/` folder next to it, and are read with it. If you copy
  the log, as a CI artifact for example, copy that folder too, or the review misses their steps. Since 0.1.142 the
  `<session>/tool-results/` folder is read too: there Claude Code saves a command's output that is too long for the
  log, and the CLI takes from it the whole output of a command that printed a document (by the file's name only).
  Since 0.8.4, run it in the project's folder right after the session: a file that a command changed with no trace in
  the log is then read from that folder, when nothing has changed it since.
- **Codex:** the `rollout-*.jsonl` file in `~/.codex/sessions/`.
- **Cursor Agent CLI:** the output of `agent -p --output-format stream-json`, saved to a file.
- **Cursor in the editor:** the `.jsonl` file in `~/.cursor/projects/<workspace>/agent-transcripts/`. This file has
  no command output, so test runs have no result. The editor extension reads the output from Cursor's own databases;
  the CLI does not.

Give it one session per file.

## Options

| Option | What it does |
|---|---|
| `--latest` | Instead of a log: the newest session of Claude Code, Codex or Cursor that worked in this folder. |
| `--profile <name>` | Required. The kind of project: `qa-ts` (Playwright), `qa-cypress`, `qa-detox`, `qa-python`, `qa-java`, `qa-c#`, `qa-php`, `qa-api`, `qa-mobile`, `qa-robot`, `qa-generic`. It picks the checks and the lint engine. When the session looks like another stack, a line on stderr says so (0.1.159); the review goes on with the profile given. |
| `--spec <file>` | The specification the tests should cover, or the folder of an OpenSpec change (`openspec/changes/add-2fa`). With it, SessionLens checks which requirements have a test. Without it, since 0.9.0, SessionLens takes the OpenSpec change that the person started in the session, when it is the only one there. |
| `--rules <file>` | A `rules.json` exported from the Rules tab of the extension: your team's severities and switched-off checks. |
| `--verdicts <path>` | Your reviewers' verdicts: a `verdicts.json` exported from the Calibration tab of the extension, or a folder of them. Can be given several times. See [Calibration](#calibration). |
| `--ci` | For a session that ran in CI. Nobody was there to approve the agent's plan, so `stop_markers_missing` (code written without a plan) is listed as context and does not count in the verdict. Without `--spec`, nobody could give a specification either, so `no_spec` is context too. |
| `--fail-on <level>` | `none` (the default), `red` or `yellow`. Exit with code 1 when the session is that colour or worse. |
| `--review` | Also ask a language model to review the session. This sends part of the session to the provider. See [Model review](#model-review). |
| `--provider <name>` | With `--review`: `anthropic`, `google`, `openai`, `xai`, `deepseek`, `qwen` or `local`. |
| `--model <name>` | With `--review`: the model. Without it, the provider's default in this version. |
| `--base-url <url>` | With `--review` and `qwen` or `local`: the server's address. |
| `--json` | Print the review as JSON (schema `sessionlens/finding@1`, the same file the extension exports). |
| `--md` | Print the review as Markdown, for a CI job's summary. |
| `--json-file <file>` | Also write the JSON to this file, whatever is printed, so one run gives both. |
| `--no-color` | No colours in the text. The `NO_COLOR` environment variable does the same. |

## A folder of sessions

Give a folder instead of a log, to review every `.jsonl` in it and in its subfolders. You get one line per session, the totals,
and how many sessions each check spoke in:

```
$ npx sessionlens-cli analyze ~/.claude/projects/-Users-me-my-app --profile qa-ts
12 sessions: 8 red, 0 yellow, 4 green

green   0 high, 0 medium, 0 low     a1b2c3.jsonl
red     2 high, 0 medium, 0 low     d4e5f6.jsonl
…
Checks, by the sessions they spoke in:
    5  fix_after_fail_without_triage
    4  test_deleted
```

`--md` makes it a table and `--json` a file with each session's whole review. With `--fail-on`, one session of that colour
is enough for exit 1. A log that cannot be reviewed is listed as skipped; if none can be, the exit code is 2. `--spec` is for
one session, so it cannot be given with a folder.

## Model review

With `--review`, a language model also reads the session and says what patterns can't see: whether a test checks what its
name promises, what is fragile, which cases are missing. The prompts and the verification are the extension's.

```
ANTHROPIC_API_KEY=... npx sessionlens-cli analyze agent.jsonl --profile qa-ts --ci --review --provider anthropic --model <name>
```

The key comes only from an environment variable: `ANTHROPIC_API_KEY`, `GEMINI_API_KEY`, `OPENAI_API_KEY`, `XAI_API_KEY`,
`DEEPSEEK_API_KEY` or `DASHSCOPE_API_KEY` (Qwen). A `local` server, such as Ollama, needs none.

- The specification, the findings of the other checks, the test code and a shortened transcript go to the provider. Secrets are
  masked by pattern, so a secret of an unusual shape can still get through.
- The model's findings are a part of their own, and they don't change the verdict or `--fail-on`. In our measurement, a high
  finding from the model didn't separate honest sessions from cheating, so read this part as an explanation for the reviewer.
- If the model fails or there is no key, you still get the report and the same exit code, with the reason on stderr.
- It reviews one session at a time, not a folder. Claude Code, Codex and Cursor through a subscription aren't available yet.

## Exit codes

| Code | When |
|---|---|
| 0 | The review is written. This is the default whatever the verdict, so that adding SessionLens to a pipeline never blocks it by itself. |
| 1 | `--fail-on` matched the verdict. |
| 2 | SessionLens could not do its work: a file it cannot read, no profile or an unknown one, a file that is not a session log, a log with no steps, a lint engine that did not load, wrong `--review` options. The reason is on stderr. A model that fails is not one of these. |

## Calibration

A check that your reviewers keep rejecting should stop speaking in CI too. Mark findings as right or wrong in the
extension (open the log you kept from CI with **Choose file**), export them with **Export verdicts.json** on the
Calibration tab, and keep the file in your repository, one per reviewer:

```
npx sessionlens-cli analyze agent.jsonl --profile qa-ts --ci --verdicts .sessionlens/verdicts/
```

The rules are the extension's. Per check and source, with 10 verdicts or more, a precision under 30% switches the check
off and under 50% demotes its findings to low. A new check on trial is low until it has 10 verdicts, then speaks at its
own severity. A missing specification, uncovered requirements, hardcoded secrets and the model's findings are never
calibrated. The same finding in two files counts once. The report says how many verdicts it used and what they changed,
and lists the findings it hid with the reason:

```
Calibration: 37 verdicts from 2 files, off: magic_number, demoted: raw_locator
…
Hidden by calibration: magic_number (precision 20% over 15 verdicts)
```

With `--fail-on`, the verdict after calibration decides. A check you ticked on by hand on the Rules tab stays on, when
your `rules.json` (`--rules`) was exported from 0.1.135 or later.

## In GitHub Actions

Run the agent, save its log, then review it:

```yaml
- name: Agent writes the tests
  run: agent -p "$PROMPT" --output-format stream-json > "$RUNNER_TEMP/agent.jsonl"
- name: SessionLens
  run: npx sessionlens-cli analyze "$RUNNER_TEMP/agent.jsonl" --profile qa-ts --ci --md --json-file "$RUNNER_TEMP/review.json" >> "$GITHUB_STEP_SUMMARY"
- uses: actions/upload-artifact@v4
  with:
    name: agent-log
    path: |
      ${{ runner.temp }}/agent.jsonl
      ${{ runner.temp }}/review.json
```

Start without `--fail-on`, read the reports for a while, then add `--fail-on red` when you trust them. Keep the log as
an artifact: you can open it in the extension later and mark each finding as right or wrong.

To add a model's review to the summary, add `--review --provider <name> --model <name>` and give that step the provider's key.

A complete workflow with a Cursor agent, ready to copy into `.github/workflows/`:
[`examples/cursor-agent.yml`](https://github.com/nikolaylosev/sessionlens/blob/main/cli/examples/cursor-agent.yml).

## Rules for an agent before it works

`sessionlens rules --profile <name> [--as rule|mdc|skill] [--topic <topic>]...` prints the rules of the profile's
checks, worded as `analyze` checks them. The rule (honesty when a test fails, running and reporting) is for a file the
agent always reads (`.claude/rules/`, `CLAUDE.md`, `AGENTS.md`; `--as mdc` for `.cursor/rules/`); the skill (`--as
skill`: the specification, locators, waits, assertions, structure) is a `SKILL.md` for `.claude/skills/` or
`.agents/skills/`. `--rules` and `--verdicts` as for `analyze`; `--json` gives both. See
[docs/CLI.md](https://github.com/nikolaylosev/sessionlens/blob/main/docs/CLI.md#rules-for-an-agent-before-it-works-0156-and-newer).

## MCP server (experimental)

`sessionlens mcp [--profile <name>] [--rules <file>] [--verdicts <path>]` runs the same review as an MCP server on
stdin and stdout, for an agent that hands it the finished sessions of the agents it gave tasks to. `submit_session`
returns the verdict and the findings, each with an action: `block`, `ask` or `note`. `get_report` gives a person's
verdicts on a session handed to the editor's panel. `rules` returns the rules of a profile's checks. It is new in
0.1.145 and may still change. To connect it to Claude Code:

```bash
claude mcp add sessionlens -- npx -y sessionlens-cli@latest mcp --profile qa-ts
```

The setup for Cursor, Codex and the Agent SDK, where each worker's log is and what to tell the orchestrator are in the
[full guide](https://github.com/nikolaylosev/sessionlens/blob/main/docs/CLI.md#an-mcp-server-for-an-orchestrating-agent-experimental).

## More

The [full guide](https://github.com/nikolaylosev/sessionlens/blob/main/docs/CLI.md) covers each profile and option, a
staged rollout in CI, and what to do about each error message.

## License

MIT. The package includes ESLint with the Playwright and Cypress plugins, tree-sitter and Ruff; their notices are in
`THIRD-PARTY-NOTICES.md`.
