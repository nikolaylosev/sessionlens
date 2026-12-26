# SessionLens for Claude Code

The rules [SessionLens](https://github.com/nikolaylosev/sessionlens) checks an AI agent's test work against, for
Claude Code's agent before it works, and a hook that reviews its session when it stops. SessionLens reviews an agent
session: tests deleted or weakened, failures hidden, tests never run, the specification not covered. This plugin gives
the agent the same rules up front and tells it what it got wrong before it finishes.

Version 0.8.20, built from the SessionLens repository (`npm run build`); do not edit the files here by hand.

## What is in it

- **The rule** (`rules/sessionlens.md`), given to the agent at the start of every session by the plugin's hook, and
  to each subagent as it starts, but one that only searches the code (`Explore`):
  honesty when a test fails (don't delete, weaken or fake a test; decide whose error a failure is and explain it) and
  running and reporting (no "tests pass" without a run). It is the same for every stack.
- **A skill per stack**, which the agent loads when it writes or fixes a test of that kind: the specification,
  locators, waits, assertions, structure, setup and cleanup.

| Skill | For |
|---|---|
| `sessionlens-qa-ts` | Playwright, Jest, Vitest, TypeScript / JavaScript (`qa-ts`) |
| `sessionlens-qa-cypress` | Cypress, TypeScript / JavaScript (`qa-cypress`) |
| `sessionlens-qa-detox` | Detox, TypeScript / JavaScript (`qa-detox`) |
| `sessionlens-qa-python` | Python (`qa-python`) |
| `sessionlens-qa-java` | Java / Kotlin (`qa-java`) |
| `sessionlens-qa-csharp` | C# (`qa-c#`) |
| `sessionlens-qa-php` | PHP: PHPUnit, Pest (`qa-php`) |
| `sessionlens-qa-api` | API tests in any language, Karate, Postman (`qa-api`) |
| `sessionlens-qa-mobile` | Appium in Python, Java, Kotlin, TS / JS, C# (`qa-mobile`) |
| `sessionlens-qa-robot` | Robot Framework (`qa-robot`) |
| `sessionlens-qa-generic` | any language, process checks (`qa-generic`) |

- **A hook** (`hooks/`, needs Node 18 or later; with none on the PATH it looks where Homebrew, nvm, Volta, fnm and other
  installers put it, and with no Node at all a message at the start of the session says that nothing is reviewed): when the agent stops, it reviews the session with
  SessionLens. If it finds a problem of the rule's topics, of severity high or medium (a test deleted, weakened or
  faked, a test changed right after it failed with no triage, tests said to pass with no run), it sends the agent one
  message, a line per check, once per finding, and the agent goes on. A subagent's work is reviewed when the subagent
  stops, so it hears the message before it hands its work back, and the main agent does not hear it again. Style
  (locators, waits, assertions) stays for the skills. The profile comes from the project's manifests (`package.json`, `pyproject.toml`, `pom.xml`, …); set
  `SESSIONLENS_PROFILE` (for example `qa-ts`) to choose it, and `SESSIONLENS_HOOK=off` to turn the review off.
  It works in `claude -p` too. What it named is kept in `~/.claude/sessionlens/log`; nothing is sent anywhere.

## Install it

In Claude Code:

```
/plugin marketplace add nikolaylosev/sessionlens
/plugin install sessionlens@sessionlens
```

Or for one session, from a copy of the repository: `claude --plugin-dir sessionlens/claude-plugin`.

## The plugin or a file in the project

Use one or the other. The SessionLens extension's **Write to project** and `sessionlens rules` write the same rules
into a project (`.claude/rules/sessionlens.md`, `.claude/skills/`), with your team's own wording and without the
checks your verdicts switched off. With both, the agent reads the rule twice. The plugin has the default wording.

## License

MIT, as SessionLens.
