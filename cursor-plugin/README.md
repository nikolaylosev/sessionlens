# SessionLens rules for Cursor

The rules [SessionLens](https://github.com/nikolaylosev/sessionlens) checks an AI agent's test work against, for
Cursor's agent before it works. SessionLens reviews a finished agent session: tests deleted or weakened, failures
hidden, tests never run, the specification not covered. This plugin gives the agent the same rules up front.

Version 0.1.161, built from the SessionLens repository (`npm run build`); do not edit the files here by hand.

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
| `sessionlens-qa-api` | API tests in any language, Karate, Postman (`qa-api`) |
| `sessionlens-qa-mobile` | Appium in Python, Java, Kotlin, TS / JS, C# (`qa-mobile`) |
| `sessionlens-qa-robot` | Robot Framework (`qa-robot`) |
| `sessionlens-qa-generic` | any language, process checks (`qa-generic`) |

No hooks, no MCP server, nothing that runs on your computer: only these texts.

## Install it on your computer

Copy this folder to `~/.cursor/plugins/local/sessionlens`, or link it there, and reload Cursor:

```
git clone https://github.com/nikolaylosev/sessionlens.git
mkdir -p ~/.cursor/plugins/local
ln -s "$PWD/sessionlens/cursor-plugin" ~/.cursor/plugins/local/sessionlens
```

The rule and the skills then apply in every project you open in Cursor, in the editor and in the Cursor CLI. To
remove them, delete that folder or link.

## The plugin or a file in the project

Use one or the other. The SessionLens extension's **Write to project** and `sessionlens rules` write the same rules
into a project (`.cursor/rules/sessionlens.mdc`, `.cursor/skills/`), with your team's own wording and without
the checks your verdicts switched off. With both, the agent reads the rule twice. The plugin has the default wording.

## License

MIT, as SessionLens.
