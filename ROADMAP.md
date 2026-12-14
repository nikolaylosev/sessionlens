# SessionLens roadmap

This is how we see SessionLens developing, as of version 0.8 (December 2026). There are no dates, and the order
can change with feedback. To suggest something, please
[open an issue](https://github.com/nikolaylosev/sessionlens/issues). What each version changed is in the
[changelog](CHANGELOG.md).

## Today

SessionLens reviews the transcript of a Claude Code, Codex or Cursor Agent session and shows what the agent actually
did, e.g. tests that never ran, assertions weakened after a failure, or deleted tests. You give a verdict on each
finding, calibration quiets the checks that are often wrong on your sessions, and confirmed findings become rules for
`CLAUDE.md`, `AGENTS.md` or Cursor's `.cursor/rules/sessionlens.mdc`. Everything runs locally unless you add a
language model, and it is all still experimental.

There are four ways to use it:

- **In the editor:** the extension for VS Code, Cursor and VSCodium, with the Sessions list, the review of a session,
  and the Calibration, Rules and Settings tabs.
- **On the command line and in CI:** the npm package `sessionlens-cli`, with text, Markdown or JSON reports, an
  optional exit code to fail a build, and an optional review by a language model (`--review`).
- **From an orchestrating agent:** the MCP server `sessionlens mcp`. An agent that gives tasks to other agents has their
  sessions checked, hands them to you in the panel, and gets your verdicts back.
- **Inside the agent's own session:** plugins for Claude Code and Cursor, with the rules and a hook that tells the agent
  what it got wrong before it finishes.

You do not need findings of your own to start with rules: **Starter rules** on the Calibration tab and
`sessionlens rules` give the rules of a profile from the same rule book the checks use, so a rule and its check never
drift apart.

SessionLens looks at the agent's session, while pull request review tools look at the final diff. We plan new checks
around process mistakes that only the session shows.

## Now

- Fewer false findings. The latest fixes come from verdicts given on real sessions; a
  [false finding report](https://github.com/nikolaylosev/sessionlens/issues/new?template=false-finding.yml) helps too.
- No false calm either. Since 0.8.9 a session the profile could not read says "Not checked" instead of green, and tests
  changed by a Python script are compared as other edits are.
- Try the plugins and the MCP server in daily work, and ship fixes as patch releases.

## Later

- More of the command line tool: SARIF output, a standalone HTML report, an optional chat notification, and ready
  examples for agents other than Cursor's.
- The Cursor plugin in Cursor's marketplace. Today you link its folder by hand.
- Cursor on Windows and Linux (tested on macOS only so far), and Cloud Agent runs once they leave a file on your
  machine.
- Precision per model on the Calibration tab, and calibration thresholds per source, once there are enough verdicts.
- New profiles for iOS (Swift, XCTest) and Flutter (Dart).
- A JetBrains plugin built on the same analysis code.

## Under consideration

- A verdict key that survives rewording of a finding.
- Calibration shared by a team, with the reviewer and date of each verdict, once several reviewers give verdicts.

## Not planned

- Translating the interface. It stays in English, because verdicts are tied to the text of a finding.
- Reviewing diffs or pull requests in general.
