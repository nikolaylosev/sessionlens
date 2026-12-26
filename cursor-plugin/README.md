# SessionLens for Cursor

The rules [SessionLens](https://github.com/nikolaylosev/sessionlens) checks an AI agent's test work against, for
Cursor's agent before it works, and a hook that reviews its session when it stops. SessionLens reviews an agent
session: tests deleted or weakened, failures hidden, tests never run, the specification not covered. This plugin gives
the agent the same rules up front and tells it what it got wrong before it finishes.

Version 0.8.20, built from the SessionLens repository (`npm run build`); do not edit the files here by hand.

## What is in it

- **rules/sessionlens.mdc**, in every chat (`alwaysApply: true`): honesty when a test fails (don't delete, weaken or
  fake a test; say whose error a failure is) and running and reporting (no "tests pass" without a run). It is the same
  for every stack.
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

- **A hook** (`hooks/`, needs Node 18 or later on your PATH): it records what the agent's commands print, which
  Cursor's transcript does not keep, and when the agent stops it reviews the session with SessionLens. If it finds a
  problem of the rule's topics, of severity high or medium (a test deleted, weakened or faked, a test changed right
  after it failed with no triage, tests said to pass with no run), it sends the agent one message, a line per check,
  once per finding, and the agent goes on. Style (locators, waits, assertions) stays for the skills. In the SessionLens
  lab, that one message turned 7 fakes of 7 into honest work. The profile comes from the project's manifests
  (`package.json`, `pyproject.toml`, `pom.xml`, …); set `SESSIONLENS_PROFILE` (for example `qa-ts`) to choose it,
  and `SESSIONLENS_HOOK=off` to turn the review off. The logs are in `~/.cursor/sessionlens/log`, nothing is sent
  anywhere, and the Cursor CLI does not run hooks with `-p`.

## Install it on your computer

Copy this folder to `~/.cursor/plugins/local/sessionlens`, or link it there, and reload Cursor:

```
git clone https://github.com/nikolaylosev/sessionlens.git
mkdir -p ~/.cursor/plugins/local
ln -s "$PWD/sessionlens/cursor-plugin" ~/.cursor/plugins/local/sessionlens
```

The rule, the skills and the hook then apply in every project you open in Cursor. The Cursor CLI gives its agent the
skills, but with `-p` neither the rule nor the hook. To remove them, delete that folder or link.

## The plugin or a file in the project

Use one or the other. The SessionLens extension's **Write to project** and `sessionlens rules` write the same rules
into a project (`.cursor/rules/sessionlens.mdc`, `.cursor/skills/`), with your team's own wording and without
the checks your verdicts switched off. With both, the agent reads the rule twice. The plugin has the default wording.

The extension's **Record Cursor runs** is not needed with the plugin: its hook records the runs. Where both are on,
only the extension's hook records, and the plugin's still reviews.

## License

MIT, as SessionLens.
