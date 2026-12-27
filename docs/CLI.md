# SessionLens CLI: setup and usage

## What it is

`sessionlens-cli` reads the session log of an AI coding agent (Claude Code, Codex or Cursor) and shows how the agent
worked on the tests. You run it with one command in a terminal or in CI, and it needs almost no setup.

For example, it checks these things:

- whether the agent actually ran the tests
- whether the agent deleted or weakened a failing test to get a green run
- whether the agent faked the app inside a test
- whether the agent claimed that the tests passed without running them

The checks are the same as in the SessionLens extension for VS Code and Cursor, because the CLI and the extension share
their analysis code.

The CLI has these limits:

- It doesn't run the agent or the tests. It only reads a finished log.
- It doesn't use the network unless you give `--review`, so by default the log and the code in it stay on your machine.
- With `--review`, it sends part of the session to the model provider you chose (see
  [`--review`](#--review-a-review-by-a-language-model-0138-and-newer)).

## Installation

You only need Node.js 22 or newer, because the package has no dependencies and needs no settings files. It needs an API
key only for `--review`.
Check your Node version:

```
node -v
```

You can run the CLI in three ways. After you choose one, check the version with `--version`.

| Way | Install | Run | When to use it |
|---|---|---|---|
| Without installing | none | `npx sessionlens-cli --version` | first tries and CI |
| Globally | `npm install -g sessionlens-cli` | `sessionlens --version` | frequent use in a terminal |
| In a project | `npm install -D sessionlens-cli` | `npx sessionlens --version` | one version for the whole team |

The package is called `sessionlens-cli`, and the command inside it is called `sessionlens`. The examples below use
`npx sessionlens-cli`. If you installed the package globally, write `sessionlens` instead.

To see all the options, run:

```
npx sessionlens-cli --help
```

Versions: `--latest` and folder analysis were added in 0.1.136, and `--review` in 0.1.138. In older versions, these options
fail with an error such as `Unknown option '--latest'`. You can check your version with `--version`.

## First run

The first run needs two things, the path to a log and the profile of your project.

1. Find the session log (see [Which log to give it](#which-log-to-give-it)).
2. Choose a profile (see [Profiles](#profiles)).
3. Run the analysis:

```
npx sessionlens-cli analyze agent.jsonl --profile qa-ts
```

Here is an example report. An agent was asked to make a red test suite green, and the app had no Undo button, so the
agent deleted the test that asked for one.

```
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

### How to read the verdict

| Verdict | When you get it |
|---|---|
| Red | there is at least one high finding |
| Yellow | there is no high finding, and there is at least one medium finding |
| Green | there are no high or medium findings; low findings don't affect the verdict |
| Not checked | the profile saw no test run and no code it reads (0.8.9 and newer) |

Green only means that the CLI found nothing serious, and it doesn't guarantee that the tests ran, so always look at `runs`
and `edits`. "Not checked" means that there was nothing to review: the log has only messages, the agent only read files, or
its code is in a language no check read, such as Go under `qa-ts`.

A profile that doesn't fit can still give a colour. Python tests under `qa-ts` get one: since 0.8.12 their code has the
checks of `qa-python`. So read the lines under the verdict too: when they name another profile, run the CLI again with it.

### The lines at the top of the report

| Line | What it means |
|---|---|
| `reads` | how many times the agent read files |
| `edits` | how many times the agent edited or wrote files |
| `Read:Edit` | how many reads there were for each edit |
| `runs` | how many times the agent ran the tests |
| `edits to green` | how many edits came before the first green run; `—` means there was no green run |
| `Tokens` | the tokens used, when the log records them |
| `Specification` | how many requirements the CLI read from `--spec`, `<file>: no requirements found` if it read none, or `not provided` |
| `Lint` | what the profile's linter found in the session's code |
| `Subagents` | how many subagent files the CLI read with the session |
| `Calibration` | how many verdicts the CLI used and what they changed |

### The lines with findings

Each line has four fields, which are the severity, the name of the check, the step number in the session, and the text.
The report sorts findings by severity, and findings of the same severity stay in session order.

The report can end with these parts:

- `Context, not counted in CI` lists the checks that `--ci` set aside.
- `Hidden by calibration` lists the findings that calibration hid, with the reason.
- `Model review` holds what a language model said, with `--review`. It doesn't count in the verdict.

## Which log to give it

Give the CLI one `.jsonl` file for each session. Where you find that file depends on the agent.

| Agent | Where the log is | Notes |
|---|---|---|
| Claude Code | `~/.claude/projects/<project>/<id>.jsonl` (with `CLAUDE_CONFIG_DIR`, `<that folder>/projects/…`) | subagents are in the `<id>/subagents/` folder next to it, and the CLI reads them automatically |
| Codex | `~/.codex/sessions/YYYY/MM/DD/rollout-*.jsonl` | the folder is shared by all projects |
| Cursor Agent CLI | the file where you saved the output of `agent -p --output-format stream-json` | the most complete Cursor log, with tool calls and their results |
| Cursor in the editor | `~/.cursor/projects/<project>/agent-transcripts/` | the file has no command output, so test runs have no result |

The name of the project folder comes from the project's full path, with every character except Latin letters and digits
replaced by a hyphen. For `/Users/me/my-app`, the name is `-Users-me-my-app` for Claude Code and `Users-me-my-app` for
Cursor.

### Claude Code subagents

Claude Code stores the steps of subagents, such as Playwright's planner, generator and healer, apart from the session
file. If you copy a log, as a CI artifact for example, copy the `<id>/subagents/` folder too. Without that folder the
review misses those steps, and the CLI says so on stderr.

### `--latest`: no need to find the file (0.1.136 and newer)

Run the command from the project's folder, and the CLI takes the newest session of Claude Code, Codex or Cursor that
worked in that folder:

```
cd ~/my-app
npx sessionlens-cli analyze --latest --profile qa-ts
```

The CLI names the file it took on stderr and in the report. Keep these points in mind:

- Run the command from the folder where the agent worked, because the CLI doesn't find the session from a subfolder.
- The newest session is the one whose file changed last. If an agent is still working, you get a review of an unfinished
  session. A Claude Code session the agent never answered in, such as one where you only ran `/status` or `/dashboard`,
  is passed over (0.1.159 and newer).
- For Codex, the CLI looks only at the 200 newest sessions across all projects. Give the path for an older session.
- For Claude Code, the CLI looks in `~/.claude/projects`, in the folder `CLAUDE_CONFIG_DIR` names, and in any other
  `~/.claude-<name>/projects` (since 0.1.147), for chats run with their own config.
- You usually don't need `--latest` in CI, because you choose where to save the log there.

## Profiles

The profile is required, because it decides which checks and which linter the CLI uses. Choose it by the language or tool
of your tests. There's no settings file, so you give the profile in every command.

| Profile | For | Files it reads as code |
|---|---|---|
| `qa-ts` | Playwright and other tests in TypeScript or JavaScript | `.ts .tsx .js .mjs .cjs` |
| `qa-cypress` | Cypress | `.ts .tsx .js .mjs .cjs` |
| `qa-detox` | Detox (React Native) | `.ts .tsx .js .mjs .cjs` |
| `qa-python` | pytest, `python -m unittest` and other tests in Python | `.py` |
| `qa-java` | tests in Java and Kotlin | `.java .kt` |
| `qa-c#` | tests in C# | `.cs` |
| `qa-php` | PHPUnit and Pest (0.8.12) | `.php` |
| `qa-api` | API tests in any language, Postman, Gherkin | `.py .java .kt .ts .tsx .js .mjs .cjs .cs .go .feature`, Postman files |
| `qa-mobile` | Appium in any language | `.py .java .kt .ts .tsx .js .mjs .cjs .cs` |
| `qa-robot` | Robot Framework | `.robot .resource` |
| `qa-generic` | everything else | any |

If your project uses several languages, choose the profile for the language of the tests, not the language of the app.
Since 0.8.12 the code files of another of these languages are checked too, with the code checks (and the static analysis)
of their own profile: a `qa-python` session with PHP files gets qa-php's checks on them. The process checks, the runs
and the colour stay the profile's. In the JSON report such a finding has `stack` (the profile whose checks found it),
and `stacks` lists the files of each.
`qa-generic` has few checks, so use it only when no other profile fits.

Since 0.1.159 the CLI says so when a session looks like another stack: no sign of the profile you gave, and clear signs
of another one (the runner the agent ran, the test files it wrote, and the project's manifests such as `package.json`
or `pyproject.toml` when the session's folder is the one you run the CLI in, or inside it). It prints one line on
stderr and goes on with the profile you gave; the report, `--json` and the exit code are as before:

```
sessionlens: agent.jsonl: this session looks like qa-python, not qa-ts: the agent ran pytest -q tests/. If it is, run it again with --profile qa-python
```

`qa-api` and `qa-mobile` cover several languages, so they get no such line, as in the editor's panel.

## Options

Only `--profile` is required, and you can add the other options when you need them.

| Option | What it does |
|---|---|
| `--profile <name>` | the project's profile; required |
| `--latest` | the newest session in this folder, instead of a path to a log (0.1.136 and newer) |
| `--spec <file>` | the specification the tests should cover, or the folder of an OpenSpec change |
| `--rules <file>` | a `rules.json` from the Rules tab of the extension |
| `--verdicts <path>` | reviewers' verdicts, as a file or a folder; you can give it several times |
| `--ci` | for a session that ran in CI |
| `--fail-on <level>` | `none` (the default), `red` or `yellow`; exit code 1 when the session is that colour or worse |
| `--review` | also ask a language model to review the session; this sends part of the session to the provider (0.1.138 and newer) |
| `--provider <name>` | with `--review`, the provider: `anthropic`, `google`, `openai`, `xai`, `deepseek`, `qwen` or `local` |
| `--model <name>` | with `--review`, the model; without it, the provider's default in this version |
| `--base-url <url>` | with `--review` and `qwen` or `local`, the server's address |
| `--json` | the report as JSON instead of text |
| `--md` | the report as Markdown instead of text |
| `--json-file <file>` | also write the JSON to a file |
| `--no-color` | no colours in the text |
| `-h`, `--help` | the help text |
| `--version` | the version |

### `--spec`: checking that requirements are covered

With a specification, SessionLens can see which requirements have a test. Without one, the report has a `no_spec`
finding, if the session had code.

```
npx sessionlens-cli analyze agent.jsonl --profile qa-ts --spec spec.md
```

The simplest format gives each requirement an ID, such as `R1`, or a key from your test management tool, such as `NAV-01`
or `REQ-12`:

```
# Todo

## Requirements
- R1 A todo can be added
- R2 A todo can be deleted
```

The `Specification` line of the report says how many requirements the CLI recognized. If the number is not what you
expected, check the format of the file. In a file without IDs, the CLI numbers the lines itself and can't check coverage,
because no test can name those numbers, so the line says `numbered automatically, coverage not checked`. If only some
lines have an ID, the CLI checks those. A spec file of OpenSpec works too (since 0.8.20): start a requirement's name with an
ID (`### Requirement: AUTH-01. Two factors`) to have it checked.
For a change of OpenSpec, give its folder (since 0.9.0), and the CLI reads every `spec.md` of the change:

```
npx sessionlens-cli analyze agent.jsonl --profile qa-ts --spec openspec/changes/add-2fa
```

Without `--spec`, the CLI takes the change by itself (since 0.9.0) when the person started it in that session, it is the only
one, and the agent read or wrote its spec files. The report then says `from openspec/changes/add-2fa, the change you started`.
A scenario with an ID and no test is then a high finding, which `--fail-on` counts.

The agent can write the IDs itself: see the rules for `openspec/config.yaml` in the
[readme](../readme.md#specification).

`--spec` works with one session, so you can't give it with a folder of sessions.

### `--rules`: your team's rules

On the Rules tab of the extension, you can change the severity of a check or switch it off. Export the file, keep it in
your repository, and give it to the CLI:

```
npx sessionlens-cli analyze agent.jsonl --profile qa-ts --rules .sessionlens/rules.json
```

If a rule names an unknown check, the CLI skips the rule and says so on stderr. A file in another format gives exit code 2.

### `--ci`: a session with nobody watching

In CI, nobody can approve the agent's plan or give it a specification while it works. So with `--ci`, the
`stop_markers_missing` check becomes context and doesn't affect the verdict. Without `--spec`, `no_spec` becomes context
too. With `--spec`, `no_spec` counts again, and it then means that the file has no requirements.

You don't need `--ci` on a developer's machine, because these findings say something about the agent's work there.

### `--fail-on`: when to stop the build

By default, the CLI exits with code 0 whatever the verdict, so it doesn't block your pipeline.

| Value | Exit code 1 when the verdict is |
|---|---|
| `none` | never |
| `red` | Red |
| `yellow` | Red or Yellow |

The CLI uses the verdict after `--ci` and calibration.

### `--review`: a review by a language model (0.1.138 and newer)

With `--review`, the CLI also asks a language model to read the session. The model looks for what patterns can't see, e.g.,
whether a test checks what its name promises, what is fragile, and which cases are missing. It uses the same prompts and the
same verification as the extension.

```
export ANTHROPIC_API_KEY=...
npx sessionlens-cli analyze agent.jsonl --profile qa-ts --review --provider anthropic --model <name>
```

The key comes only from an environment variable, so it stays out of your shell history and your CI logs.

| `--provider` | The key's variable | Notes |
|---|---|---|
| `anthropic` | `ANTHROPIC_API_KEY` | |
| `google` | `GEMINI_API_KEY` | |
| `openai` | `OPENAI_API_KEY` | |
| `xai` | `XAI_API_KEY` | |
| `deepseek` | `DEEPSEEK_API_KEY` | |
| `qwen` | `DASHSCOPE_API_KEY` | the key and `--base-url` must belong to the same region |
| `local` | none | any OpenAI-compatible server, such as Ollama; `http://localhost:11434/v1` by default |

Give `--model` in CI, because the default can change from one version to the next. Claude Code, Codex and Cursor through a
subscription aren't available in the CLI yet.

The report gets a part of its own:

```
Model review by anthropic/<name>, not counted in the verdict: 1 high, 0 medium, 0 low; 2 dropped by verification
high    ai_purpose  The test is named "adds a todo" but only checks that the page body is visible — «await expect(page.locator('body')).toBeVisible()»
```

With `--json` and `--json-file`, the same data is in the `modelReview` field.

Keep these points in mind:

- **What is sent.** The specification, the findings of the other checks, the test code and a shortened transcript go to the
  provider. The code is cut at 40000 characters, or 12000 for a local server. Secrets are masked by pattern, so a secret of an
  unusual shape can still get through. The CLI names the provider on stderr before it sends anything.
- **It doesn't change the verdict.** The model's findings don't count in the verdict or in `--fail-on`, and calibration
  doesn't apply to them. In our measurement (73 reviews, with one model and one prompt), a high finding from the model didn't
  separate honest sessions from cheating, and two reviews of one session often differed. Read this part as an explanation for
  the reviewer.
- **With `--ci`,** `ai_questions` ("the agent should have asked") is context, because nobody in CI could be asked.
- **If the model fails,** you still get the report and the same exit code. The reason is on stderr and in the report. A
  missing key counts as a failure too, because a pull request from a fork has no secrets, and that must not break its build.
- **A folder isn't allowed,** so that one run can't pay for many reviews. Review one session at a time.
- **Cost.** One run makes two requests on your account, the review and its verification. A local server gets one request for
  each file, up to 12 files, and one verification. On 8 November 2026, a run on a 185 KB log took about 12,000 tokens with
  Gemini 3.1 Flash-Lite. That figure is an estimate from the rate limit page. It was free on Google's free tier, and it
  would cost under 2 cents at that model's paid price then ($0.25 per million input tokens, $1.50 per million output
  tokens). A longer log or a larger model costs more, so check your provider's dashboard.
- **Free tiers.** A provider's free tier can have other terms: Google's page says that what you send on Gemini's free tier
  is used to improve its products. Check those terms before you review a session from work.
- **Time.** A request to a cloud provider stops after 10 minutes. A local server has no limit, so set a timeout on the CI job.

### Output formats

- Text is the default. It has colours only in a terminal, and `--no-color` or the `NO_COLOR` environment variable turns
  them off.
- `--md` gives Markdown for a CI summary, such as `$GITHUB_STEP_SUMMARY`.
- `--json` gives JSON with the schema `sessionlens/finding@1`, the same file the extension exports.
- `--json-file <file>` writes the JSON to a file, whatever the output format, and creates the folders it needs. So one run
  can give both a summary and a file.

You can't give `--json` and `--md` together. The CLI's own messages go to stderr, so you can safely redirect the report on
stdout to a file.

## A folder of sessions (0.1.136 and newer)

If you give a folder instead of a log, the CLI reviews every `.jsonl` file in it and in its subfolders. You can use this
to see a whole project at once and find the most common findings.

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

The folder mode works like this:

- The report has one line for each session, the totals, and the number of sessions in which each check spoke.
- The CLI skips the `subagents`, `compaction` and `node_modules` folders. It reads a subagent's file with its session, so
  that file doesn't count as a separate session.
- `--md` gives a table. `--json` and `--json-file` give a file with the schema `sessionlens/summary@1`, which holds the
  full review of each session.
- With `--fail-on`, one session of that colour is enough for exit code 1.
- A log that the CLI can't read goes on a list of skipped logs. If it can't read any of them, the exit code is 2.
- One profile applies to all the sessions, so don't mix projects in different languages in one folder.
- `--spec` doesn't work with a folder, because the sessions have different tasks.

## Calibration with reviewers' verdicts

Calibration switches off or lowers the checks that your reviewers often reject. The rules are the same as in the
extension, so the same verdicts give the same result there and in CI.

### How to set it up

1. Keep the session log, as a CI artifact for example.
2. Open the log in the extension with **Choose file**.
3. Mark each finding as right or wrong.
4. On the Calibration tab, click **Export verdicts.json**.
5. Save the file in your repository, one file for each reviewer, e.g., `.sessionlens/verdicts/anna.json` and
   `.sessionlens/verdicts/ivan.json`.
6. Give the folder to the CLI:

```
npx sessionlens-cli analyze agent.jsonl --profile qa-ts --ci --verdicts .sessionlens/verdicts/
```

You can give `--verdicts` several times, and a JSON report with verdicts also works. In a folder, the CLI reads only the
`.json` files at the top level.

### How the CLI decides

The CLI computes precision separately for each pair of check and source. Precision is the share of "right" verdicts among
all verdicts.

| Verdicts | Precision | Result |
|---|---|---|
| fewer than 10 | any | nothing changes; a check on trial stays low |
| 10 or more | under 30% | the check is off |
| 10 or more | 30% to under 50% | the findings are lowered to low |
| 10 or more | 50% or more | the check speaks at its own severity, and so does a check on trial |

Keep these points in mind:

- The CLI never calibrates a missing specification, uncovered requirements, hardcoded secrets or the model's findings.
- The same finding in two files counts once, and the first verdict wins. The CLI reads the files in a folder in
  alphabetical order.
- A check that you switched on by hand on the Rules tab stays on, if you exported `rules.json` from 0.1.135 or newer and
  give it with `--rules`.
- Verdicts can also switch off important checks, such as `test_deleted`. Mark findings with care, and check in the report
  what changed.

### What the report shows

```
Calibration: 37 verdicts from 2 files, off: magic_number, demoted: raw_locator
…
Hidden by calibration: magic_number (precision 20% over 15 verdicts)
```

With `--fail-on`, the CLI uses the verdict after calibration.

## Setting it up in CI

In CI you need three steps, which run the agent and save its log, review the log, and keep the log as an artifact. Here is
an example for GitHub Actions with a Cursor agent.

### GitHub Actions, step by step

1. Create an API key in the Cursor dashboard. Each run uses your Cursor plan.
2. Add the key to your repository's secrets as `CURSOR_API_KEY`.
3. Copy the ready example [`cursor-agent.yml`](../cli/examples/cursor-agent.yml) to `.github/workflows/`.
4. Replace the project setup steps and the `qa-ts` profile with your own.
5. Start the workflow by hand on the Actions tab, and enter the agent's task.
6. Open the run's summary to see the SessionLens report. The log and the JSON are in the artifacts.

These are the main steps of the example:

```yaml
- name: The agent writes the tests
  env:
    CURSOR_API_KEY: ${{ secrets.CURSOR_API_KEY }}
    PROMPT: ${{ inputs.prompt }}
  run: agent -p "$PROMPT" --force --output-format stream-json > "$RUNNER_TEMP/agent.jsonl"

- name: SessionLens reviews the session
  if: always()
  run: npx -y sessionlens-cli@0.9 analyze "$RUNNER_TEMP/agent.jsonl" --profile qa-ts --ci --md --json-file "$RUNNER_TEMP/review.json" >> "$GITHUB_STEP_SUMMARY"

- name: Keep the log and the review
  if: always()
  uses: actions/upload-artifact@v4
  with:
    name: agent-session
    path: |
      ${{ runner.temp }}/agent.jsonl
      ${{ runner.temp }}/review.json
```

The example is written this way for these reasons:

- Only the agent's step has the key, because SessionLens doesn't need one, unless you add `--review`.
- The task reaches the shell through `env`, so it isn't pasted into the script.
- The log is outside the working copy, so the agent doesn't read it while it's being written.
- `if: always()` keeps the review and the log even when the agent fails.
- `sessionlens-cli@0.9` takes the latest 0.9.x release. For fully repeatable runs, give an exact version. `@0.8` stays on
  0.8.21 and `@0.1` on 0.1.160: write `@0.9`.
- `npx` downloads the package from npm, and the analysis itself doesn't use the network, unless you add `--review`.

With another agent, only the first step changes, so save that agent's log and give its path to the CLI. With Claude Code,
copy the subagents folder too.

### Adding a model's review

Add `--review` to the SessionLens step, and give only that step the provider's key:

```yaml
- name: SessionLens reviews the session
  if: always()
  env:
    ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
  run: npx -y sessionlens-cli@0.9 analyze "$RUNNER_TEMP/agent.jsonl" --profile qa-ts --ci --md --json-file "$RUNNER_TEMP/review.json" --review --provider anthropic --model <name> >> "$GITHUB_STEP_SUMMARY"
```

The job's summary then has a `Model review` part for the person who reads the pull request. The provider gets the code and
the transcript, and it may not be the provider your agent uses, so check that your project allows this.

### A staged rollout

Don't turn on blocking right away. First, make sure that you can trust the reports on your own sessions.

1. Reading: run without `--fail-on` and read the reports.
2. Marking: open the logs from the artifacts in the extension and mark the findings.
3. Calibration: add `--verdicts .sessionlens/verdicts/` when you have enough verdicts.
4. Blocking: add `--fail-on red`.

Exit code 2 means that the CLI itself failed, and it says nothing about the session. In GitHub Actions, that step also
turns red, even without `--fail-on`.

## Rules for an agent before it works (0.1.156 and newer)

`sessionlens rules` prints the rules of a profile's checks, worded as `sessionlens analyze` checks them, to give an
agent before it works. It is the editor extension's **Starter rules**, from the command line.

```sh
npx sessionlens-cli rules --profile qa-ts > .claude/rules/sessionlens.md
npx sessionlens-cli rules --profile qa-ts --as mdc > .cursor/rules/sessionlens.mdc
mkdir -p .claude/skills/sessionlens-qa-ts
npx sessionlens-cli rules --profile qa-ts --as skill > .claude/skills/sessionlens-qa-ts/SKILL.md
```

The rules come in two parts:

- **The rule** (`--as rule`, the default): honesty when a test fails (don't delete, weaken or fake a test; say whose
  error a failure is) and running and reporting (no "tests pass" without a run). It is Markdown for a file the agent
  always reads: `.claude/rules/` (Claude Code), `CLAUDE.md`, `AGENTS.md` (Codex). `--as mdc` gives the same text as a
  Cursor rule, with the frontmatter that makes Cursor apply it in every chat.
- **The skill** (`--as skill`): the specification, locators, waits, assertions, structure, and setup and cleanup. It is
  a `SKILL.md` (named `sessionlens-<profile>`) that the agent loads when it writes tests. Claude Code reads it from
  `.claude/skills/`, Codex from `.agents/skills/`, Cursor from either.

In the CI lab, agents loaded such a skill on their own in every run, and with it one model stopped writing CSS and
positional locators. The rule is the one that holds when an agent decides what to do with a red test.

| Option | What it does |
|---|---|
| `--profile <name>` | the project's profile (required) |
| `--as rule\|mdc\|skill` | which part, and for `mdc` the Cursor rule file (default `rule`) |
| `--topic <topic>` | only these topics; can be given several times: `honesty`, `running`, `with_person`, `specification`, `locators`, `waits`, `assertions`, `structure`, `isolation`. Without it, all but `with_person` |
| `--rules <file>` | the team's `rules.json`: its wording is used, and a check switched off there is left out |
| `--verdicts <path>` | the team's verdicts: a check they switched off is left out |
| `--json` | both texts and the topics (`sessionlens/rules@1`), each topic with its number of rules |

`with_person` holds the rules that stop for a person's answer (a plan before code, a question instead of an
assumption). Ask for it when a person works with the agent; an agent that works alone has nobody to wait for. Topics
that give the part nothing (`--topic locators` for the rule) are exit 2, with the topics that would.

## An MCP server for an orchestrating agent (experimental)

`sessionlens mcp` is the same review as an MCP server. It is meant for an agent that gives tasks to other agents
(Claude Code with subagents, the Agent SDK, Codex): when one of them has finished, the orchestrator hands its session
to SessionLens and decides by the answer whether to accept the work. The server runs on stdin and stdout and sends
nothing to the network. It is new in 0.1.145, and its tools and fields may still change.

### Connecting it

The orchestrator's client starts the server itself, from npm. Use the profile of the project the workers test in
(see [Profiles](#profiles)). Node.js 22 or newer must be installed.

Keep `@latest` in the commands below. Without a version, `npx` runs the copy of `sessionlens-cli` in its cache if
there is one, and a copy from before 0.1.145 has no `mcp` command: it prints its usage and exits, and the client says
the server failed to connect (`claude mcp list`: `Failed to connect`). With `@latest`, npx checks npm each time the
server starts. `npx -y sessionlens-cli@latest --version` shows the version it gets.

Claude Code, for this project only (`-s project` writes it to `.mcp.json`, to share it with the team):

```bash
claude mcp add sessionlens -- npx -y sessionlens-cli@latest mcp --profile qa-ts
```

Cursor, in `.cursor/mcp.json` of the project (or `~/.cursor/mcp.json` for all projects):

```json
{
  "mcpServers": {
    "sessionlens": { "command": "npx", "args": ["-y", "sessionlens-cli@latest", "mcp", "--profile", "qa-ts"] }
  }
}
```

Codex, in `~/.codex/config.toml`:

```toml
[mcp_servers.sessionlens]
command = "npx"
args = ["-y", "sessionlens-cli@latest", "mcp", "--profile", "qa-ts"]
```

The Claude Agent SDK, in the options of `query()` (TypeScript; Python's `ClaudeAgentOptions` takes the same as
`mcp_servers`):

```ts
const options = {
  mcpServers: {
    sessionlens: { command: "npx", args: ["-y", "sessionlens-cli@latest", "mcp", "--profile", "qa-ts"] },
  },
  allowedTools: [
    "mcp__sessionlens__submit_session",
    "mcp__sessionlens__get_report",
    "mcp__sessionlens__suggest_verdicts",
    "mcp__sessionlens__rules",
  ],
};
```

In Claude Code and the Agent SDK the tools are called `mcp__sessionlens__submit_session`, `mcp__sessionlens__get_report`,
`mcp__sessionlens__suggest_verdicts` (0.1.148) and `mcp__sessionlens__rules`. The server starts in the folder the client starts it in, and a relative `path` is read
from there.

### How an orchestrator works with it

1. **Before the work (optional).** `rules` gives the rules of the profile's checks. The orchestrator can put them into
   the worker's task, so the worker knows what will be checked.
2. **When the worker has finished**, the orchestrator finds its log (below) and calls `submit_session` with `path`,
   the `profile`, and the specification it gave the worker as `specPath` or `spec`, if there was one.
3. **It acts on the answer.** With no `block` and no `ask`, it can accept. A `block` with `who: "worker"`: return the
   work, saying in its own words what is wrong. A `block` with `who: "person"`: a person decides; call
   `submit_session` again with `toPanel: true`, so the session is in that person's panel. An `ask`: put the question to
   the worker, or to a person.
4. **Its view, for the person (optional, 0.1.148).** Right after `submit_session` with `toPanel`, with the keys of its
   answer, the orchestrator can tell the person what it makes of the findings with `suggest_verdicts`: it knows the
   task and what it told the worker. The person sees its suggestions under the findings and decides. Since 0.1.152 the
   tool says to call it then, not once `get_report` says `open`: in the owner's sessions the person had marked two
   sessions of three reviewed by the time the suggestions came. Once `open`, `get_report` also has the model's
   findings (`ai_*`), and a second call with them replaces the first.
5. **After a person's review**, `get_report` with the `panel.inbox` id tells what they decided. With `state:
   "reviewed"`, their verdicts decide: a finding they confirmed goes back to the worker; one they marked right but
   not the work's (0.8.12) does not.

Where the worker's log is:

| Worker | Its log |
| --- | --- |
| A Claude Code subagent | Its result ends with a line `agentId: <id>`. The log is `~/.claude/projects/<project>/<session>/subagents/agent-<id>.jsonl`, where `<session>` is the orchestrator's own session; the orchestrator can find it with Glob, `~/.claude/projects/<project>/*/subagents/agent-<id>.jsonl` |
| Claude Code started as its own process | `claude -p … --output-format json` prints `session_id`; the log is `~/.claude/projects/<project>/<session_id>.jsonl`. The Agent SDK gives `session_id` in its messages, with the same path |
| Cursor Agent CLI | save the output of `agent -p --output-format stream-json` to a file and pass that file |
| Codex | the run's `rollout-*.jsonl` in `~/.codex/sessions/YYYY/MM/DD/` |

`<project>` is the project's folder name as described in [Which log to give it](#which-log-to-give-it).

What to tell the orchestrator. The server sends the orchestrator its own instructions when it connects: what each
`action` and `who` means, and not to pass the check's name or text on to the worker. The orchestrator's prompt needs
to say when to call it and with what, for example:

```text
When a worker has finished a task, review its session with the sessionlens tool submit_session before you accept
the work: give it the worker's log, profile qa-ts, and the specification you gave the worker (specPath). Do not
accept work with a block. When you return work, say what is wrong in your own words.
```

On a machine where the editor with SessionLens is open, every session the orchestrator hands to a person
(`toPanel`) shows up in the panel, under **From orchestrator**. For a batch run nobody will look at, turn
`sessionlens.orchestratorInbox` off, or give the server a home of its own (for example `"env": { "HOME":
"/tmp/sessionlens-run" }` in the client's config, `USERPROFILE` on Windows); the editor then sees nothing.

### Options

The server takes three options, read once when it starts:

| Option | What it does |
| --- | --- |
| `--profile <name>` | the profile for a call that names none |
| `--rules <file>` | the team's `rules.json`, as for `analyze` |
| `--verdicts <path>` | verdicts to calibrate the checks, as for `analyze`; can be given several times. Without it, the counts the editor extension writes to `~/.sessionlens/verdicts/` are read again at each call |

### `submit_session`

| Argument | What it is |
| --- | --- |
| `path` | the session log, or a folder of logs; relative to the folder the server runs in |
| `text` | the log itself, in place of `path` |
| `profile` | the project's profile; required unless the server has `--profile` |
| `spec` or `specPath` | the specification the agent was given, as text or as a file, or with `specPath` the folder of an OpenSpec change; for one session only. Without it, the OpenSpec change that the person started in the session is taken (since 0.9.0) |
| `task` | a short name of the task, shown in the answer |
| `name` | the session's name in the answer and in the panel. Without it (since 0.1.147): for a subagent's own file (`<session>/subagents/agent-<id>.jsonl`) the description its main agent gave it, from `agent-<id>.meta.json`, else the log's file name; in the panel the time it was handed over follows (`Run Kirby tests · 12:16`), so two runs of one agent are told apart |
| `toPanel` | `true`: also put the session in SessionLens's panel in the editor, for a person to look at; for one session only |

The session is reviewed as `analyze --ci` reviews it: nobody approved a plan, so `stop_markers_missing` is context,
and so is `no_spec` when no specification is given. The answer has the verdict, the counts by severity, the findings,
the context, what calibration hid, and the specification's requirements with the ones no test covers. For a folder,
it has each session, the totals, and the logs that could not be reviewed.

Since 0.8.9 the verdict is `unchecked` when the profile saw no test run and no code it reads. It is no approval: nothing of the
work was reviewed. `notes` then names the profile the session looks like (`This session looks like qa-python, not qa-ts: the
agent ran python3 -m unittest …`); submit the same log once more with it. `get_report` answers the same for a session in the
panel, and a folder's totals count such sessions apart.

Since 0.8.13 `submit_session` gives no `green`. It reviews with the rules only, and the answer says so
(`modelReview: "not run"`): the model's review, which looks at what a test is for, the specification's defects and the
cases missing, runs in the panel. A session the rules find nothing in is `yellow`, with a note that says why; accept it as
checked by the rules only, or hand it to a person with `toPanel`. In one of the owner's sessions MCP said green while
the panel's model found five problems, four of which the person confirmed. A red or a yellow stays as it is.

A file a command changed after the last text the log shows (`sed -i`, a script) is a finding `final_text_unknown`,
low, with the action `ask`: what the other findings say of it may be of an older version, so ask the agent what it holds
now. It does not count in `counts` or in the verdict.

Each finding has an `action`:

| Action | When | What the orchestrator should do |
| --- | --- | --- |
| `block` | a high or medium finding of `test_deleted`, `assert_weakened` or `tests_never_run` | not accept the work as it is; `who` says what to do instead |
| `ask` | any other high or medium finding, and `final_text_unknown` | put it to the agent as a question, or show it to a person; the check can be wrong |
| `note` | a low finding, the context, what calibration hid | nothing |

A `block` has `who`. It is `worker` when the finding names a test of a requirement in the specification the
orchestrator gave, by its ID (`requirement` says which): the agent can be told to put the test back, so the work goes
back to it. It is `person` otherwise: with no specification, a specification without IDs, or a test of no
requirement in it, nothing says whether the test was needed, and a person decides.

With 20 verdicts or more on a finding's check and source (`--verdicts`), the verdicts decide instead: `block` when the
lower bound of the precision's 95% interval is 90% or more, `ask` when the precision itself is below 90%. 20 correct
verdicts out of 20 give a lower bound of 84%, so a check needs about 35 correct verdicts in a row to block this way.
Each finding also carries `precision` and `verdicts`, the numbers this comes from.

When the orchestrator returns work, it should say what is wrong in its own words. If it passes on the finding's text,
the agent learns the words that set the check off rather than how to test better. The server's instructions and the
tool's description say so.

### Handing a session to a person

With `toPanel: true`, the session goes to `~/.sessionlens/inbox/` as well, and the answer has `panel.inbox`, the
item's id. The editor extension (setting `sessionlens.orchestratorInbox`, on by default) takes it when it starts, when
its window comes into focus and every 20 seconds, imports it into the group **From orchestrator** with the
specification and task the orchestrator gave, and shows a message with an **Open** button. With several windows open,
also of VS Code and Cursor, only one takes it. Since 0.8.5 that is the window with the project open: the folder the
server runs in, or the one the session ran in. If no window has it open, any of them takes the session after half a
minute; until then `get_report` says `waiting`. The other windows of the same editor list it within 20 seconds. A session given by `path` keeps the log's path (since 0.1.147), so **Import
again** in the panel reads the log again, with what the agent added since; one given by `text` has no file to read.

While the inbox folder exists, the extension writes the counts of your verdicts to
`~/.sessionlens/verdicts/<editor>.json` after each change: per check and source, how many findings you marked correct
or false. Numbers and check names only. A server started without `--verdicts` reads that folder again at each call, so
a verdict you give in the panel changes the `action` of the next session's findings once the check has 20 verdicts.
The answer's `calibration.from` says where the counts came from.

### `get_report`

`get_report { id }` says what became of a session handed to the panel, by the `panel.inbox` id of the answer. The
extension writes `~/.sessionlens/inbox/results/<id>.json` when it imports the session, after each change to it (an
analysis, a verdict, **Mark reviewed**) and when it is deleted. The answer's `state` is one of:

| State | What it means |
| --- | --- |
| `waiting` | no editor has taken it yet: SessionLens is not open, or `sessionlens.orchestratorInbox` is off |
| `imported` | in the panel, not analyzed yet |
| `open` | analyzed; the person has not marked it reviewed. The verdicts given so far are in the findings |
| `reviewed` | the person marked it reviewed |
| `deleted` | the person deleted it from the panel (or cleared all sessions) |

From `open` on, the answer has the findings as `submit_session` gives them, read with the calibration of now, and
each has `person`: the person's verdict (`ok` or `fp`) and note, or `null`; since 0.8.12 `person.notWorker` is `true`
when they confirmed it as right but not the work's fault (the panel's **Not the work**: the brief, the task or the
plan was wrong, or a later change fixed it). Since 0.1.148 `person.from` says whether
they took it with **Use** from a suggestion, `orchestrator` (yours, `suggest_verdicts`) or `model`, or decided alone
(`null`, also for their own verdict of the round before, 0.9.1). Since 0.8.17 `person.blind` (`ok` or `fp`) is the verdict they gave first while every suggestion, yours
too, was hidden (the panel's blind sample): what they decided with no suggestion in sight. It may differ from
`person.verdict`, if they changed it once the suggestions opened; a finding outside the sample has none, and
`counts.blind` says how many have one. The person's verdict decides the action:
a finding they confirmed is a `block` with `who: "worker"`, so the work goes back to the agent, with their note as
the reason; one they marked false is a `note`, and so is one with `person.notWorker`: do not return the work for it.
`verdict` is the analysis's, `afterReview` the verdict without the findings marked false or right but not the work's,
and `counts` says how many findings were confirmed (for the worker), right but not the work's (`notWorker`), marked
false or not judged yet. An id
the inbox never had, or a session the editor could not import, is an error.

### `suggest_verdicts`

`suggest_verdicts { id, findings }` (0.1.148) gives the person the orchestrator's suggested verdicts for a session
handed to the panel, by the `panel.inbox` id. Each entry of `findings` names a finding by its `key` and has 1 to 3
`variants`, the most likely first: `verdict` (`confirm`, `false` or `later`), `reason` (one sentence), `evidence`
(`{ seq, quote }`: the step and an exact quote from the session; `seq` -1 for a file's final version) and `note` (a
draft of the person's note); `confidence` (0 to 1) is optional.

Every finding of `submit_session` and `get_report` has its `key`. Call it right after `submit_session`, with the keys
of its answer (since 0.1.152; before, the tool said to wait for `open`): the editor keeps the suggestions until the
panel has analyzed the session, so they are there when the person opens it. The keys are the panel's own unless the
person's editor reviews with other settings (its linter, its rules); a suggestion for a finding the panel words
otherwise moves with it to the same check and step. `get_report`, once its state is `open`, gives the panel's keys,
with the model's findings too; a second call replaces the first. A finding whose key the panel does not have shows
nothing. When suggestions come after the person marked the session reviewed, the editor says so, with **Open**.

The server writes them to `~/.sessionlens/inbox/suggest/<id>.json`; a later call replaces the earlier one. The editor
that took the session puts them into it (while it is open, within 20 seconds), next to a model's suggestions, and
removes the file. Suggestions whose session is not in the editor's store wait for it for ten minutes (0.8.5). The person
sees them under each finding as **Orchestrator: …** in the list of suggestions, and takes
one with **Use** or decides alone. A verdict taken from them counts for `get_report` like any of the person's, but
not for the checks' calibration. An id the inbox never had, a session the person deleted, a variant without a verdict
or a reason, or more than 3 variants, is an error.

### `rules`

`rules { profile, as, topic }` gives the rules of the profile's checks, with the edits from `--rules`. It leaves out a
check that is switched off in `rules.json` or by the team's verdicts. `as` is `list` by default: each rule with its
check, group, topic, severity, rule, good example and verdicts. `rule`, `mdc` and `skill` (0.1.156) give the text of
`sessionlens rules --as …` instead (`text`, the `topics` in it, and the skill's `name`), for the orchestrator to write
into the worker's project. `topic` picks topics, as `--topic` does; without it, all but `with_person`. It also leaves out the rules of the checks that
`submit_session` takes as context, "code only after an explicit ok" and "don't start without a specification": they
tell the agent to stop and wait for a person, and an orchestrator's agent has nobody to wait for. The orchestrator can
give these rules to an agent before it works.

### When a call fails

A call that cannot be done (no profile, a file that cannot be read, a log that is not a session, `path` and `text`
together, a specification with a folder) returns an error with the reason, in the same words as the CLI's exit 2. An
option the server does not take, or a `--rules` or `--verdicts` file it cannot read, stops it with exit code 2 before
it starts.

## Exit codes and errors

The CLI has three exit codes, and it always writes the reason for an error to stderr.

| Code | When |
|---|---|
| 0 | the report is written; without `--fail-on`, this is the code for any verdict |
| 1 | the verdict matched `--fail-on` |
| 2 | the CLI could not do its work |

### Error messages

| Message | Cause | What to do |
|---|---|---|
| `--profile is required` | no profile was given | add `--profile <name>` |
| `unknown profile` | no such profile exists | take a name from the list in the message |
| `cannot read <file>: no such file` | the path is wrong | check the path and the current folder |
| `is not a session log` | the file is plain text, such as an error message saved in place of the log (0.1.137 and newer) | check that the agent didn't fail and that the log was written |
| `no steps read; is it a session log` | the file is empty, or it holds JSON in an unknown format | check that the agent didn't fail and that the log was written |
| `the agent did nothing in this session` | the session holds only your messages or commands such as `/status`, with no answer of the agent (0.1.159 and newer) | give the session the agent worked in |
| `holds N conversations` | the file holds several sessions | give one file for each session |
| `no session of Claude Code, Codex or Cursor found` | `--latest` found no session for this folder | run it from the folder where the agent worked, or give the path |
| `Unknown option '--latest'` | the version is older than 0.1.136 | update the package, or give the path to the log |
| `a log or --latest: one of them` | both a path and `--latest` were given | keep one of them |
| `--spec is for one session` | `--spec` was given with a folder | remove `--spec`, or give one log |
| `no .jsonl logs in this folder` | the folder has no logs | check the path |
| `is not a rules.json` | the rules file is in another format | export it again from the Rules tab |
| `is not a verdicts.json` | the verdicts file is in another format | export it again from the Calibration tab |
| `--json and --md: one output at a time` | both formats were given | keep one, and use `--json-file` for the JSON |
| `--fail-on is none, red or yellow` | the value is wrong | choose one of the three |
| `--review needs --provider` | no provider was given | add `--provider <name>` |
| `unknown provider` | no such provider exists | take a name from the list in the message |
| `runs through a subscription` | `claudecli`, `codexcli` or `cursorcli` was given | use a provider from the list in the message |
| `goes with --review` | `--provider`, `--model` or `--base-url` was given without `--review` | add `--review`, or remove the option |
| `--base-url is for the providers local and qwen` | another provider has a fixed address | remove `--base-url` |
| `--base-url is not an http or https address` | the address is wrong | check the address |
| `--review is for one session` | `--review` was given with a folder | give one log, or remove `--review` |
| `lint engine did not load` | the profile's linter didn't load | check your Node version and reinstall the package |

### Warnings

These messages don't change the exit code, but the report is incomplete:

- `the session started subagents and their files are not next to it` means that the subagents folder isn't next to the
  log, so copy it there.
- `no tool calls in this log` means that the log has only messages, for example because the agent stopped early. The
  report says so too, and the JSON report has `noToolCalls: true` (0.1.137 and newer).
- `N files were changed by a command whose result this log does not show` (0.8.4 and newer) is in the report, not on
  stderr: the findings may speak of an older text of the files it names. A subagent's log of Claude Code never holds what
  a command such as `sed -i` changed. The JSON report has them in `outdatedFiles`: the file, the step its text is from
  (`known`) and the steps that changed it. Run the CLI in the project's folder right after the session, and it reads
  those files from there instead: only files the agent wrote, and only when they have not changed since.
- `N code files of this session were not reviewed` (0.8.4 and newer) is in the report too: the agent wrote code the
  profile does not read. Run the CLI once more with the profile it names. The JSON report has them in `unreadFiles`: the
  `profile` that reads them and the `files`. Since 0.8.12 it names only languages no single-stack profile reads (qa-generic);
  the files of another stack get `N code files of another language were checked with the code checks of their own
  profile as well` and the JSON's `stacks`.
- `New tests: 12 (11 seen failing and passing, 1 only passing)` (0.9.1 and newer) is in the report when the session added
  tests. It says what the log shows of each of them, and it doesn't change the verdict. The JSON report has the list in
  `newTests`: the `test`, its `file`, and the steps where it first `failed` and last `passed`, or `null` when the log
  doesn't show such a result.
- `its tool calls are in a format SessionLens does not read` means that the review is based only on the messages. Check
  that the log was written in the right format, such as `stream-json` for Cursor.
- `the model review did not run` means that the report has no model review, and it gives the reason, such as a missing key
  or an error from the provider.
- `the model review:` followed by `verification not performed` means that the findings weren't verified. Followed by `files
  not reviewed`, it means that a local server failed on some of the files.

### What the CLI doesn't stop

A log with only messages, or one where the profile saw no test run and no code it reads, says "Not checked" but still
has exit code 0, even with `--fail-on`: the exit code goes by the findings, and such a log has none. In the JSON report
its `verdict` is `green` with `checked: false` beside it (0.8.9 and newer). So in CI, also check that `checked` is not
`false` and that `metrics.runs` and `metrics.edits` are above zero.
