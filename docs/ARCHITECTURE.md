# SessionLens for VS Code — architecture and functional blocks

This document describes the whole extension, its CLI and its agent plugins as they stand at **v0.8.11**: what they
are made of, how the parts talk to each other, where data lives, and what each functional block does. It is written
for developers who change the code and for reviewers who need to know where to look. The diagrams of §2 were redrawn
at 0.8.11 as views of the system from several sides, each with the weak points it shows (§2.7).

It is the overview. Two other documents go deeper:

- [`RULES-ARCHITECTURE.md`](RULES-ARCHITECTURE.md) covers the check registry, the lint engines, calibration,
  the Rules tab, storage, the trust boundary and the VS Code integration line by line. This document links to its
  sections as **RA §N**.
- [`readme.md`](../readme.md) is the user guide: every tab, every setting and the full table of checks.

Contents

1. [What SessionLens does](#1-what-sessionlens-does)
2. [System context](#2-system-context)
   1. [The whole system](#21-the-whole-system)
   2. [Inside the editor](#22-inside-the-editor)
   3. [Data flow: from a log to an answer](#23-data-flow-from-a-log-to-an-answer)
   4. [Command surface](#24-command-surface)
   5. [Extension points: where SessionLens enters an agent's work](#25-extension-points-where-sessionlens-enters-an-agents-work)
   6. [The orchestrator's inbox](#26-the-orchestrators-inbox)
   7. [Weak points and open items](#27-weak-points-and-open-items)
3. [Code map](#3-code-map)
4. [Runtime structure](#4-runtime-structure)
5. [Data model](#5-data-model)
6. [Functional blocks](#6-functional-blocks)
7. [Security model](#7-security-model)
8. [Build, tests, CI and release](#8-build-tests-ci-and-release)
9. [How to extend](#9-how-to-extend)
10. [Known limits](#10-known-limits)

---

## 1. What SessionLens does

An AI coding agent (Claude Code, Codex or Cursor Agent) writes automated tests and says "all tests pass". SessionLens
reads the transcript of that session and shows what the agent actually did: tests that never ran, weakened assertions,
fixed sleeps, skipped triage, deleted tests, loosened configs and more. A reviewer confirms or rejects each finding.
The confirmed findings become rules for `CLAUDE.md`, `AGENTS.md` or `.cursor/rules/sessionlens.mdc`, and the verdicts
calibrate the checks over time.

The core loop:

```mermaid
flowchart LR
  T[Agent transcript<br/>.jsonl / chat export] --> I[Import]
  I --> A[Analysis<br/>regex checks · lint engines · spec · model]
  A --> R[Review<br/>Confirm / False]
  R --> C[Calibration<br/>precision per check and source]
  C --> A
  R --> M[Rules for CLAUDE.md, AGENTS.md<br/>or .cursor/rules/sessionlens.mdc]
  M -. the agent reads them next time .-> T
```

Everything runs locally. The only network traffic is the optional model review, sent to a provider the user chose
with the user's own key, or through the user's own Claude Code, Codex or Cursor CLI.

---

## 2. System context

SessionLens is seen here from several sides, one view each: the whole system (§2.1), what runs inside the editor
(§2.2), the way of one session from its log to an answer (§2.3), what a person or an agent can call (§2.4) and the
places where SessionLens enters an agent's own work (§2.5). §2.6 follows one session through the orchestrator's inbox,
and §2.7 lists the weak points these views show.

### 2.1 The whole system

Five entry points share one core: the files in `media/` that need neither the DOM nor `vscode`. Each of them reads an
agent's log, runs `LensAnalyze.analyze` on it and gives the result in its own form.

```mermaid
flowchart TB
  subgraph Agents["AI coding agents"]
    CCA[Claude Code]
    CXA[Codex]
    CUA[Cursor Agent]
  end
  LOGS[("Session logs<br/>~/.claude*/projects · ~/.codex/sessions<br/>~/.cursor/projects · a CLI's stream-json")]
  Agents -->|write| LOGS

  subgraph Entry["Entry points"]
    EXT["Editor extension<br/>VS Code or Cursor<br/>extension.js + webviews"]
    CLI["sessionlens analyze<br/>a terminal or a CI job"]
    MCP["sessionlens mcp<br/>an MCP server on stdio"]
    CPH["Claude Code plugin<br/>claude-hook.js"]
    CUH["Cursor plugin<br/>cursor-hook.js --plugin"]
  end
  CORE["Shared core, media/<br/>lens.js · analyze.js · lint.js · rules.js<br/>spec.js · report.js · checks.js · i18n.js"]

  LOGS --> EXT & CLI & MCP
  CCA -. "SessionStart, SubagentStart, Stop, SubagentStop" .-> CPH
  CUA -. "each command and edit, stop" .-> CUH
  EXT & CLI & MCP & CPH & CUH --> CORE

  U((Reviewer)) --> EXT
  ORCH[Orchestrating agent] <-->|JSON-RPC| MCP
  HOME[("~/.sessionlens/<br/>inbox · verdicts · dev log")]
  MCP <--> HOME
  EXT <--> HOME
  CPH -->|"a message at the stop"| CCA
  CUH -->|"followup_message"| CUA
  EXT -->|"model review, optional"| MODEL[("Model provider APIs<br/>or the person's claude, codex, agent CLI")]
  CLI -->|"--review, optional"| MODEL
```

| Entry point | Who calls it | What it answers | Calibration | Lint engine |
|---|---|---|---|---|
| Editor extension | the reviewer | the findings on the session's tab, Confirm / False, rules for the agent's files | every verdict of the editor's sessions | yes |
| `sessionlens analyze` | a person or a CI job | text, Markdown or the Report .json; exit code 1 with `--fail-on` | only with `--verdicts` | yes (`cli/lib/engines.js`) |
| `sessionlens mcp` | an orchestrating agent | the verdict and each finding's action (block, ask, note); the person's verdicts by `get_report` | `--verdicts`, else the counts in `~/.sessionlens/verdicts/` | yes |
| Claude Code plugin | Claude Code's hooks | the rule at SessionStart and SubagentStart; at Stop and SubagentStop `{"decision":"block","reason"}`, once per reply | none | no: a hook has a few seconds |
| Cursor plugin | Cursor's hooks | a line in its log after each command and edit; `{"followup_message"}` at the stop | none | no |

The extension alone can ask a model through the person's own CLI; the CLI's `--review` asks a provider's API with a
key from the environment (`cli/lib/model.js`). The MCP server asks no model: the orchestrator brings its own
suggestions (`suggest_verdicts`).

### 2.2 Inside the editor

```mermaid
flowchart TB
  subgraph User["Developer's machine"]
    U((Reviewer))
    subgraph VSC["VS Code or Cursor"]
      subgraph Host["Extension host (Node)"]
        EXT[extension.js]
        STORE["store.js · stores.js"]
        VAL[validate.js]
        SEC[secrets.js]
        PROV[providers.js]
        CLI[cli.js]
        CDB[cursor-db.js]
        CHOOK[cursor-hooks.js]
        INB[inbox.js]
        PRE[presetwrite.js]
        LOGJS["usage.js · devlog.js"]
      end
      subgraph UI["Webviews (sandboxed iframes)"]
        SIDE["Sidebar panel<br/>Sessions · Calibration · Rules<br/>Model rules · Settings"]
        TAB[Session tabs]
      end
      TREE[Sessions tree<br/>native view]
      KEY[(SecretStorage<br/>OS keychain)]
      GS[(globalState)]
    end
    FILES[("Sessions: globalStorage/sessions<br/>or a project's sessionlens-sessions/<br/>*.json + *.meta.json")]
    TR[(Transcripts<br/>~/.claude*/projects<br/>~/.codex/sessions<br/>~/.cursor/projects)]
    CDBS[(Cursor databases<br/>store.db, state.vscdb)]
    CHF[("~/.cursor/hooks.json<br/>~/.cursor/sessionlens/log")]
    SLH[("~/.sessionlens/<br/>inbox · verdicts · dev")]
    USG[(globalStorage/usage)]
    PRJ[("The project's rule files<br/>CLAUDE.md · AGENTS.md · .claude/rules<br/>.cursor/rules · skills")]
    CC[claude CLI]
    CX[codex CLI]
    CU[cursor agent CLI]
  end
  API[(Model provider APIs<br/>Anthropic · Google · OpenAI · xAI<br/>DeepSeek · Qwen · local server)]

  U --> SIDE & TAB & TREE
  SIDE & TAB <-->|"postMessage, validated"| EXT
  EXT --> VAL
  EXT --> STORE --> FILES
  EXT --> SEC --> KEY
  EXT --> GS
  EXT --> PROV --> API
  EXT --> CLI --> CC & CX & CU
  EXT --> CDB --> CDBS
  EXT --> CHOOK --> CHF
  EXT --> INB --> SLH
  EXT --> LOGJS --> USG & SLH
  EXT -->|"open dialog, Import again"| TR
  EXT --> PRE -->|"a diff, asked first,<br/>an unsaved edit"| PRJ
  EXT --> TREE
```

Who owns what:

| Concern | Owner | Why |
|---|---|---|
| Parsing transcripts, all checks, calibration, rendering | the webview | the analysis code is plain JavaScript shared with Node tests; the page needs no host round-trip to re-analyze |
| Session files, `globalState`, VS Code settings | the host | a webview has no file system and no settings API |
| API keys | the host, in SecretStorage | a key never enters a webview |
| HTTP calls to providers, CLI processes | the host | a webview cannot spawn processes; the host has no 300 s fetch limit and uses VS Code's proxy |
| Program paths and provider base URLs | the host's own configuration | never taken from a webview message (§7) |
| Command output of a picked Cursor transcript | the host, in `cursor-db.js` | read-only from Cursor's `store.db` or `state.vscdb`; a webview has no file system (§7) |
| The Cursor hook (Record Cursor agent runs) | the host, in `cursor-hooks.js`; the hook is `media/cursor-hook.js` | only after the person's yes in a modal; only `~/.cursor/hooks.json` (never a project's) and `~/.cursor/sessionlens/`; a `hooks.json` that is not JSON is left as it is |
| The developer's log (0.1.141) | the host, in `devlog.js`; a page sends `dev:event` (kinds from `validate.js` `DEV_KINDS`) only while `SL_DEV_LOG` is set | the setting `sessionlens.devLog` (application scope: a workspace cannot turn it on); only `~/.sessionlens/dev/`; masked with `Lens.redactSecrets`, settings through `Secrets.stripSecrets`; nothing sent anywhere |

### 2.3 Data flow: from a log to an answer

The same steps in every entry point; only the first (which parts of a log are joined) and the last (what is said)
differ.

```mermaid
flowchart LR
  LOG["A session's log<br/>Claude Code · Codex · Cursor<br/>claude.ai export · text"] --> JOIN
  JOIN["Join its parts<br/>subagents · saved outputs<br/>files from the disk<br/>Cursor's databases or its hook's log"] --> IMP
  IMP["Lens.importAny<br/>→ events"] --> CHK
  SPEC[Specification] --> CHK
  CHK["Checks<br/>regex · lint engine<br/>Gherkin · coverage"] --> CAL
  AIR["Model review, optional<br/>source ai"] -.-> CAL
  CAL["Calibration<br/>Rules tab overrides"] --> VER
  VER{"Lens.verdict<br/>and LensReport.checked"}
  VER --> RYG["red · yellow · green<br/>or unchecked"]
  RYG --> PAN["Panel<br/>Confirm / False"]
  RYG --> EXI["CLI<br/>report, exit code"]
  RYG --> ACT["MCP<br/>block · ask · note"]
  RYG --> MSG["Plugin hooks<br/>one message to the agent"]
  PAN --> VD[(Verdicts)]
  VD -->|precision per check and source| CAL
  VD -->|confirmed findings| RUL["Rules for CLAUDE.md, AGENTS.md,<br/>.cursor/rules, a skill"]
```

- **Joining** happens outside the core, in three places: the host (`readTranscriptAt` in `extension.js`), the CLI and
  the MCP server (`cli/lib/session.js`), and the Claude Code plugin's hook (`src/hook/claude-hook.js`). They share the
  readers in `media/claude-subagents.js`, `claude-outputs.js` and `claude-files.js`. Cursor's databases are read only by
  the host (`cursor-db.js`); its hook's log by the host and by the Cursor plugin's hook.
- **The verdict** is red with a high finding, yellow with a medium one and green otherwise (`Lens.verdict`). The
  reports say "unchecked" when the profile saw no test run and no code it reads (`LensReport.checked`, 0.8.9): a green
  of nothing is no approval.
- **The model's findings** are never calibrated (§6.9) and, in the CLI, do not count in the verdict (0.1.138).
- Details of each step: import §6.1, analysis §6.3, checks §6.4, engines §6.5, specification §6.6, calibration §6.9.

### 2.4 Command surface

What a person, a CI job or another agent can call. Some editor commands are in the palette; the others only on the
Sessions tree and its items (`menus.commandPalette` in `package.json`).

```mermaid
flowchart LR
  P((Person)) --> ED
  CI[CI job] --> AN
  P --> AN & RU
  ORCH[Orchestrating agent] --> TOOLS

  subgraph ED["Editor commands"]
    E1["Sessions: import a transcript,<br/>open, rename, delete, export verdicts"]
    E2["Groups: group by, filter,<br/>new, rename, delete, move to group"]
    E3["Projects and storage:<br/>this project, all, choose projects, add to project,<br/>storage folder, move, bring back, check"]
    E4["Cursor only: Record and<br/>Stop recording Cursor agent runs"]
    E5["Developer's log: start, stop,<br/>note, open folder"]
  end

  subgraph CLIC["sessionlens, npm sessionlens-cli"]
    AN["analyze LOG, FOLDER or --latest<br/>--profile --spec --rules --verdicts<br/>--ci --fail-on --review --json --md"]
    RU["rules --profile<br/>--as rule | mdc | skill, --topic"]
    MC["mcp --profile --rules --verdicts"]
  end

  subgraph TOOLS["MCP tools of sessionlens mcp"]
    T1["submit_session<br/>path or text, profile, spec, toPanel"]
    T2["suggest_verdicts<br/>per finding key: up to 3 variants"]
    T3["get_report<br/>by the inbox id"]
    T4["rules<br/>the rules to give an agent"]
  end
  MC --- TOOLS
  AN --> EC["exit 0: report written<br/>1: --fail-on matched<br/>2: could not work"]
```

The commands' ids are in `package.json` (`contributes.commands`); the CLI's options in [`CLI.md`](CLI.md) and in
`USAGE` of `cli/lib/cli.js`; the MCP tools in `TOOLS` of `cli/lib/mcp.js`.

### 2.5 Extension points: where SessionLens enters an agent's work

SessionLens does not only read a finished log. Its rules go into the agent's context before the work, the Cursor hook
records what Cursor's transcript lacks while the agent works, the plugins' hooks speak to the agent when it stops, and
the reviews after the work turn confirmed findings into new rules.

```mermaid
flowchart LR
  subgraph Before["Before the agent works"]
    B1["Rules tab: Write to project<br/>.claude/rules/sessionlens.md · CLAUDE.md<br/>AGENTS.md · .cursor/rules · SKILL.md"]
    B2["sessionlens rules<br/>--as rule | mdc | skill"]
    B3["Plugins: the rule at SessionStart and SubagentStart in Claude Code,<br/>an alwaysApply rule in Cursor,<br/>a skill per profile"]
  end
  subgraph During["While it works"]
    D1["Cursor hook, each command and edit<br/>→ ~/.cursor/sessionlens/log/"]
  end
  subgraph Stop["When it stops"]
    S1["Claude Code plugin: Stop, SubagentStop<br/>decision block with a reason"]
    S2["Cursor plugin: stop<br/>followup_message"]
  end
  subgraph After["After the work"]
    A1["Panel: a person reviews"]
    A2["CLI in CI: the exit code"]
    A3["MCP: the orchestrator decides"]
  end
  Before --> During --> Stop --> After
  After -. "confirmed findings become rules" .-> Before
```

The Claude Code plugin's hook at a stop:

```mermaid
sequenceDiagram
  participant A as Claude Code
  participant H as sessionlens-hook.js
  participant L as hook log<br/>~/.claude/sessionlens/log
  A->>H: SessionStart
  H-->>A: additionalContext: rules/sessionlens.md
  Note over A: the agent works
  A->>H: Stop {transcript_path}
  H->>H: read the log, its subagents,<br/>saved outputs and files
  H->>H: analyze: profile by the project's<br/>manifests, no lint engine
  H->>L: keys named before in this session?
  alt new high or medium findings of the topics honesty, running
    H->>L: their keys
    H-->>A: {"decision":"block","reason"}
    Note over A: the agent goes on
    A->>H: Stop {stop_hook_active}
    H-->>A: {}
  else nothing new
    H-->>A: {}
  end
```

A subagent's stop (`SubagentStop`, 0.8.10) goes the same way with its own log (`agent_transcript_path`), so the
subagent hears it before it hands its work back. The Cursor plugin's hook does the same at Cursor's `stop` with
`{"followup_message"}`. Whatever happens, both print a JSON object and exit 0. `SESSIONLENS_HOOK=off` turns the
review off, `SESSIONLENS_PROFILE` picks the profile.

### 2.6 The orchestrator's inbox

An orchestrating agent can hand a session to a person through `submit_session` with `toPanel`. The server and the
editor talk only through files in `~/.sessionlens/` (`media/inbox.js`); nothing goes to the network.

```mermaid
sequenceDiagram
  participant O as Orchestrator
  participant M as sessionlens mcp
  participant I as ~/.sessionlens/
  participant E as Editor extension
  participant P as Person
  O->>M: submit_session {path, profile, spec, toPanel}
  M->>I: inbox/<id>.json
  M-->>O: verdict, findings with actions, panel.inbox = id
  O->>M: suggest_verdicts {id, findings}
  M->>I: inbox/suggest/<id>.json
  Note over E: at its start, on focus, every 20 s
  E->>I: rename to <id>.<editor>-<pid>.taken
  E->>E: import into "From orchestrator", analyze
  E->>I: inbox/results/<id>.json: imported
  P->>E: opens it, sees the suggestions,<br/>Confirm / False, marks it reviewed
  E->>I: results/<id>.json: reviewed, verdicts, notes
  E->>I: verdicts/<editor>.json: the counts
  O->>M: get_report {id}
  M->>I: read results/<id>.json
  M-->>O: confirmed: block, who worker<br/>false: note
```

Only one editor can take an item: the rename succeeds once. A `.taken` file whose process is gone goes back after a
minute, and one that cannot be read becomes `<id>.bad`. The counts in `verdicts/` calibrate the server's next calls,
without any finding's text. `sessionlens.orchestratorInbox` turns both off.

### 2.7 Weak points and open items

What the views above show, with where to look. These are facts of the code at 0.8.11, not plans; an item that is
decided moves into the section it belongs to.

| View | Weak point | Where |
|---|---|---|
| 2.1 | The plugins' hooks use neither the team's calibration nor the Rules tab's overrides: a check the team found wrong most of the time still speaks to the agent. The MCP server reads `~/.sessionlens/verdicts/`; the hooks could too. Open: not decided. | `src/hook/review.js`, `analyzeSession` |
| 2.1 | The CLI calibrates only with `--verdicts`, so a CI job without them can be another colour than the panel for the same session. | `cli/lib/cli.js` |
| 2.3 | A log's parts are joined in three places. A new part (as saved outputs were in 0.1.142, files from the disk in 0.8.4) has to be added to each of them, and a reader that misses it gives other findings. | `extension.js`, `cli/lib/session.js`, `src/hook/claude-hook.js` |
| 2.3 | A stored session keeps the events it was imported with. What a newer import reads differently appears only after Import again (`IMPORT_GEN`, `Lens.needsReimport`). | §6.1, §10 |
| 2.3 | A Cursor transcript keeps no command output. Without the Cursor hook's log, or a readable database (`node:sqlite`), a test run's result is unknown. | §6.1, §10 |
| 2.6 | The keys of `suggest_verdicts` are the server's. When the person's editor reviews with other settings (its linter, its rules), the panel's keys differ, and the orchestrator has to call `get_report` and suggest again. | `cli/lib/mcp.js`, `TOOLS` |
| 2.5 | The Cursor hook on Windows (`hook.cmd`) has not run on a real Cursor there, and the folder-name rule of `~/.cursor/projects` is not checked on Windows. | readme, §10 |

---

## 3. Code map

```
extension.js          host: activation, views, commands, message handler, migrations, settings
store.js              host: sessions on disk (two files per session, atomic writes, repair)
stores.js             host: that store over several folders, a project's sessions in one of its own (0.8.5)
latest-state.js       host: globalState that does not go back to an older value (0.9.0; RA §15.6.1)
validate.js           host: the check every webview message passes first
secrets.js            host: API keys in SecretStorage, migration out of settings
providers.js          host: HTTP transport to model providers (node:http/https)
cli.js                host: runs the user's claude / codex / cursor agent CLI with no tools (a review: read-only, its folder), in an empty temp folder
cursor-db.js          host: the command output of a Cursor Agent chat, read-only from Cursor's own databases
cursor-hooks.js       host: Record / Stop recording Cursor agent runs: the hook in ~/.cursor/hooks.json and
                      ~/.cursor/sessionlens/ (0.1.130), the person's own hooks kept, logs removed after 30 days;
                      readLog: a chat's log as the import's command output and file versions
usage.js              host: one line per request to a model in <global storage>/usage/<YYYY-MM>.jsonl (0.1.142):
                      task, provider, model, ok, ms and the answer's tokens (LensAI.replyUsage; providers.js reads
                      them from the provider's body, cli.js passes each CLI's counts); 13 months kept
devlog.js             host: the developer's log (0.1.141), ~/.sessionlens/dev/<day>-<editor>.jsonl while the setting
                      sessionlens.devLog is on: one JSON line per event, strings masked and cut, key fields dropped,
                      50 MB a day, 14 days kept. extension.js writes the host's events (start/stop, model and CLI
                      requests with their answers, Output lines, storage changes, notes) and the pages' dev:event
package.json          manifest: views, commands, settings (package.nls.json holds the strings)

media/                everything the webview loads (also required by Node tests)
  checks.js           the check registry — the single source of truth for check names (RA §1)
  i18n.js             every UI string and rule text (English only)
  lens.js             import, profiles, regex checks, calibration, sorting, metrics, profileInfo
  lint.js             lint dispatcher: engines, rule maps, merge(), lazy loading (RA §6, §7)
  lint-java.js / lint-csharp.js / lint-php.js / lint-python.js   tree-sitter engines (+ *.wasm)
  lint-ruff.js        Ruff, the second half of the Python engine (0.1.129)
  vendor-ruff.js      Ruff's WebAssembly wrapper + ruff.wasm (vendored, built by scripts/vendor-ruff.js)
  lint-robot.js       hand-written Robot Framework parser
  vendor-eslint*.js   prebuilt ESLint bundles: Playwright, Cypress, Detox rules (vendored, never edited)
  tree-sitter.js      web-tree-sitter runtime (vendored)
  rules.js            the rule book: text, severity, on/off; apply() of the user's overrides (RA §4)
  spec.js             specification parsing and coverage
  analyze.js          the analysis of one session: every track joined, calibration, Rules overrides; shared by the
                      panel and the CLI (RA §3)
  report.js           the Report .json (sessionlens/finding@1), shared by the panel's export and the CLI's --json
  claude-subagents.js a Claude Code session's subagent files, a subagent's own meta (subagentMeta), and where Claude Code
                      keeps sessions (claudeProjectRoots: CLAUDE_CONFIG_DIR, ~/.claude, ~/.claude-<name>); Node only, shared
                      by the host and the CLI
  claude-outputs.js   the command outputs Claude Code saved to files (tool-results/); Node only, host and CLI
  claude-files.js     the files a command left in a text the log does not show, from the project's folder; Node only, host, CLI and hook
  inbox.js            exp/mcp: ~/.sessionlens/inbox/ (sessions sessionlens mcp hands to the panel, taken by a rename)
                      and ~/.sessionlens/verdicts/<editor>.json (the verdicts' counts), inbox/results/<id>.json
                      (what became of a session, for get_report), inbox/suggest/<id>.json (the orchestrator's
                      suggested verdicts, suggest_verdicts, 0.1.148); Node only, host and CLI
  ai.js               model review: providers table, prompts, tasks, verify, queue
  segment.js          model-based segmentation of a session
  dialogs.js          in-page dialogs (the webview has no modal dialogs)
  demo-session.js     the made-up session behind "Try a demo session"
  vscode-bridge.js    the page side of the message bridge
  app.js              GENERATED from src/webview by `npm run build` — never edit by hand
  cursor-hook.js      GENERATED from src/hook: the Cursor hook, Node, not loaded by the page (0.1.130); with --plugin
                      (the Cursor plugin's copy, 0.8.0) it also reviews the session when the agent stops
  claude-hook.js      GENERATED from src/hook: the Claude Code plugin's hook (0.8.3): the rule at SessionStart and
                      SubagentStart (0.8.15, not for Explore), the review at Stop, a subagent's own at SubagentStop
                      (0.8.10); copied into claude-plugin/, not in the .vsix
  sidepanel.html, styles.css, icon.*

src/hook/             the Cursor hook's source (0.1.130): after each command and file edit of a Cursor agent, one
                      line in ~/.cursor/sessionlens/log/<conversation_id>.jsonl — the output a Cursor transcript lacks;
                      claude-hook.js, the Claude Code plugin's (0.8.3); review.js, what both say when the agent stops
src/webview/          the panel's source, bundled by esbuild into media/app.js (RA §19)
  index.js main.js    entry, start-up, refresh
  sessions.js         Sessions tab: import, profile, demo, list
  review.js           a session's tab: findings, verdicts, spec, segmentation, timeline, coverage
  analysis.js         analyzeNow(): media/analyze.js with the panel's settings, calibration and Rules tab
  calibration.js      Calibration tab, exports, rules for CLAUDE.md / AGENTS.md / .cursor/rules, compress, skill
  rules.js            Rules tab
  prompts.js          Model rules tab
  settings.js         ⚙ Settings tab
  store.js            page side of storage: sessions, background pass, calibration stats
  common.js           helpers, theme

test/                 node --test: unit, DOM (jsdom + fake vscode), snapshots in test/__snapshots__
test-integration/     a real VS Code (@vscode/test-electron)
perf/                 performance runs and snapshot generators
cli/                  the command-line tool, npm package sessionlens-cli (phase 11; not in the .vsix)
  package.json        "private": scripts/pack-cli.js builds the package to publish (dist/cli), with media/ in it
  README.md           the package's page on npm
  examples/           cursor-agent.yml: a GitHub Actions workflow, a Cursor agent in CI and SessionLens's review
  bin/sessionlens.js  the command; hands the process to lib/cli.js
  lib/cli.js          sessionlens analyze <log> --profile <name>: flags, reading the files, the analysis, exit codes;
                      sessionlens mcp: its options, then lib/mcp.js
  lib/session.js      one log's text → the session analyzed (subagents, saved outputs, import, analysis), shared by
                      analyze and mcp; ciContext(), the checks --ci sets aside
  lib/mcp.js          sessionlens mcp (exp/mcp): an MCP server on stdio, JSON-RPC by hand; submit_session and rules,
                      each finding with an action (block, ask, note)
  lib/engines.js      the lint engines in Node: loadEngine(language) (RA §7)
  lib/find-session.js --latest: the newest session of an agent that worked in this folder
  lib/media.js        where the core is: the package's own media/, or the repository's
  lib/verdicts.js     --verdicts: exported verdicts as the counts Lens.calibrate() reads (RA §5.2)
  lib/report.js       what the CLI prints: terminal text, Markdown for a CI job's summary, JSON
  lib/model.js        --review: LensAI.review over providers.js, with the key from the environment; loaded only with
                      --review, its findings stay out of s.findings and the verdict (0.1.138)
scripts/              build-webview.js, check-vsix.js, release-notes.js, pack-cli.js (the CLI's npm package),
                      build-plugin.js (the Cursor plugin, 0.1.160: cursor-plugin/ and .cursor-plugin/marketplace.json
                      from the Starter rules generator; the Claude Code plugin, 0.8.3: claude-plugin/ and
                      .claude-plugin/marketplace.json; npm run build writes them, build:check checks them)
cursor-plugin/        the Cursor plugin, built: .cursor-plugin/plugin.json, rules/sessionlens.mdc, skills/*/SKILL.md,
                      hooks/hooks.json and hooks/sessionlens-hook.js (a copy of media/cursor-hook.js, run with --plugin:
                      it records the runs and reviews the session at a stop, 0.8.0); left out of the .vsix
claude-plugin/        the Claude Code plugin, built (0.8.3): .claude-plugin/plugin.json, rules/sessionlens.md (given
                      by the hook at SessionStart and SubagentStart), skills/*/SKILL.md, hooks/hooks.json
                      (SessionStart, SubagentStart, Stop, SubagentStop) and hooks/sessionlens-hook.js (a copy of media/claude-hook.js); since 0.8.11 also
                      hooks/without-node.sh (from src/hook) and without-node.json, for a PATH with no node; left out of the .vsix
.github/workflows/    ci.yml (3 OS), release.yml (tag → Marketplace + Open VSX + npm)
```

Layering. The arrows are "may depend on". Nothing in `media/` requires `vscode`; nothing in the host requires the
DOM. `lens.js`, `ai.js`, `i18n.js` and `report.js` are shared: the host loads them too (for the import of a picked
file or an inbox item, summaries, the provider table and an inbox item's result). The CLI and the hooks load the same
core in Node; the Node-only files next to it (`claude-*.js`, `inbox.js`) are shared by the host, the CLI and the
Claude Code plugin's hook.

```mermaid
flowchart TB
  subgraph Page["Webview page"]
    APP[app.js<br/>from src/webview] --> CORE
    BRIDGE[vscode-bridge.js]
    APP --> BRIDGE
  end
  subgraph CORE["Shared core (UMD, no DOM, no vscode)"]
    LENS[lens.js] --> CHK[checks.js]
    LENS --> I18N[i18n.js]
    LINT[lint.js] --> CHK
    RULES[rules.js] --> CHK
    SPEC[spec.js]
    ANZ[analyze.js] --> LENS & LINT & RULES & SPEC
    REP[report.js] --> LENS
    AI[ai.js]
    SEG[segment.js] --> AI
  end
  subgraph NODE["Node-only, shared"]
    CSUB["claude-subagents.js · claude-outputs.js<br/>claude-files.js"]
    INBOX[inbox.js]
  end
  subgraph ENG["Engines (loaded on demand)"]
    ESL[vendor-eslint*.js]
    TS[tree-sitter.js + lint-java/csharp/python.js + wasm]
    RUFF[vendor-ruff.js + lint-ruff.js + wasm]
    ROBOT[lint-robot.js]
  end
  LINT -. ensure(language) .-> ENG
  subgraph HostSide["Extension host"]
    EXTJS[extension.js] --> LENS & AI & REP
    EXTJS --> STOREJS["store.js · stores.js"] & VALJS[validate.js] & SECJS[secrets.js] & LATESTJS[latest-state.js] & PROVJS[providers.js] & CLIJS[cli.js] & CDBJS[cursor-db.js] & DEVJS["devlog.js · usage.js"]
  end
  subgraph CLISide["cli/lib, npm sessionlens-cli"]
    CLIL["cli.js · session.js · mcp.js<br/>report.js · verdicts.js · find-session.js"]
    ENGL[engines.js]
    MODL[model.js]
  end
  subgraph Hooks["src/hook, built into media/*-hook.js"]
    HK["claude-hook.js · cursor-hook.js<br/>review.js"]
  end
  BRIDGE <-->|messages| EXTJS
  EXTJS --> CSUB & INBOX
  CLIL --> ANZ & REP & CSUB & INBOX
  ENGL -.-> ENG
  MODL --> AI & PROVJS
  HK --> ANZ
  HK -->|claude-hook.js| CSUB
```

---

## 4. Runtime structure

### 4.1 Views

| View | Kind | What it shows |
|---|---|---|
| `sessionlensView` — "Calibration & Settings" | webview view in the SessionLens activity bar container | tabs **Sessions**, **Calibration**, **Rules**, **Model rules**, **⚙** |
| `sessionlensSessionsTree` — "Sessions" | native tree view | the stored sessions in groups (date, profile, verdict, agent, project since 0.1.127, or the person's own), with a filter; Open, Rename, Move to group, Delete; visible while the Sessions tab is active |
| `sessionlensSession` | webview panel, one per session | the review of one session: findings, verdicts, spec, timeline, coverage |

All three webviews load the same page (`sidepanel.html` + scripts); a session tab boots straight into its review
(the session id travels as a `data-` attribute on `<body>`). Session tabs are restored after a restart by
`SessionPanelSerializer`.

### 4.2 Activation

The extension activates when the editor has finished starting (`onStartupFinished`, since 0.1.138), and earlier if its view or a
command is used or VS Code restores a session tab. It used to wait for one of those, but `sessionlens.inCursor` is set in
`activate()` and hides the Cursor hook's commands from the palette until then, so they could not be found with the panel
closed. Measured with 200 sessions: about 15 ms in VS Code 1.144 and 40 ms in Cursor 3.27 for loading and `activate()`, and up
to 64 ms more for the migrations in the background.

```mermaid
sequenceDiagram
  participant VS as VS Code
  participant EXT as extension.js activate()
  participant ST as store.js
  participant MG as runMigrations()
  VS->>EXT: activate(context)
  EXT->>EXT: Output channel "SessionLens"
  EXT->>ST: createStore(globalStorage/sessions)
  EXT->>EXT: createSecrets(SecretStorage), createProviderCall()
  EXT->>MG: host.ready = runMigrations(context)
  Note over MG: host-owned fields, settings → VS Code config,<br/>sessions globalState → files, keys → SecretStorage,<br/>store.open() (rebuilds old summaries once)
  EXT->>VS: register webview view, Sessions tree, commands,<br/>onDidChangeConfiguration, panel serializer
  Note over EXT: every handler that touches data awaits host.ready
```

### 4.3 The message bridge

The page calls `call(type, payload)` in `vscode-bridge.js`; the host answers through `wireMessages()` in
`extension.js`. Every message is validated before anything else happens.

```mermaid
sequenceDiagram
  participant P as Page (app.js)
  participant B as vscode-bridge.js
  participant H as extension.js wireMessages
  participant V as validate.js
  participant X as store / secrets / providers / cli
  P->>B: call("session:put", {...})
  B->>H: postMessage({__sl, id, type, payload})
  H->>V: validate(type, payload, ctx)
  alt refused
    V-->>H: "bad session id" …
    H-->>B: {__slReply, id, result: {error}}
  else accepted
    H->>X: handle
    X-->>H: result
    H-->>B: {__slReply, id, result}
  end
  B-->>P: Promise resolves, never rejects (a timeout gives code bridge-timeout)
```

Message types (validated by `VALIDATORS` in `validate.js`):

| Group | Types |
|---|---|
| Lifecycle | `page:ready`, `panel:close`, `tab:active`, `log:timing`, `dev:event` (0.1.141), `usage:summary` (0.1.142) |
| Storage | `storage:get`, `storage:set` (only the keys in `STORAGE_KEYS`) |
| Sessions | `session:list`, `session:get`, `session:put`, `session:delete`, `session:clear`, `session:open` |
| Files and OS | `open:transcript`, `cursor:log` (the Cursor hook's log of one chat, by its id, 0.1.130), `save:file`, `save:folder-files` (a generated skill's files, inside the folder the user picked), `clipboard:write`, `settings:open` |
| Keys and addresses | `secret:set`, `secret:delete`, `secret:status`, `baseurl:set` |
| Model | `ai:call`, `claude:check`, `claude:run`, `codex:check`, `codex:run`, `cursor:check`, `cursor:run` |

When one page saves something, the host broadcasts a refresh (`broadcastRefresh`) to the other open pages, so the
sidebar and every session tab stay in step (RA §16.1).

---

## 5. Data model

```mermaid
classDiagram
  class Session {
    id
    name
    profile
    task
    created
    spec
    events
    findings
    verdicts
    metrics
    usage
    coverage
    calibHidden
    suppressed
    analyzedGen
    source_text
    importGen
    source_outputs
    source_project
  }
  class Event {
    seq
    ts
    kind
    file
    cmd
    text
    new_content
    prev_content
    config_content
    doc_content
    plan
    fragment_only
    tests
    output_missing
    assert_delta
  }
  class Finding {
    check
    severity
    seq
    message
    source
    kind
    rule
    line
    evidence
    code
    model
    verifier
    demoted
    trial
  }
  class Verdict {
    v
    note
  }
  class Summary {
    id
    name
    profile
    created
    started
    verdict
    findingsCount
    hiddenCount
    openCount
    log
    agent
    project
    group
    usage
    checkStats
    sourceStats
    confirmed
  }
  Session "1" *-- "many" Event
  Session "1" *-- "many" Finding
  Session "1" *-- "many" Verdict
  Session ..> Summary : Lens.sessionSummary()
  Finding ..> Verdict : keyed by check, seq, message
```

Values: `Event.kind` is one of `user`, `message`, `read`, `search`, `write`, `edit`, `delete`, `run_tests`,
`run_other`, `git`, `tool`; `Finding.severity` is `high`, `medium` or `low`; `Finding.source` is `formal`, `lint`,
`gherkin`, `spec` or `ai`; `Verdict.v` is `ok` (Confirm) or `fp` (False).

Key points:

- **Event.** One step of the transcript. `new_content` is the whole file as it stands after a write or an edit (a
  fragment only when the file was never seen whole: `fragment_only`). `prev_content` is the file as it was, kept for
  runner configs and test files so a first edit can be compared. `config_content` is the text of a runner config
  that is not code (`pytest.ini`, `pom.xml`, `build.gradle`, `.runsettings`…), kept away from the code checks.
  `doc_content` (0.1.130) is the text of a document the agent wrote (`.md`, `.txt`, `.rst`, `.adoc`), and `plan` the
  plan of Playwright's planner; no check reads them, the Specification section offers them (`LensSpec.offers`).
  `ts` is the step's time from the transcript (empty for a claude.ai export). `output_missing` (0.1.121) marks a
  test run whose output the transcript does not keep (a Cursor import): its result is unknown, not red.
  `result_at` (0.9.1) is the step that read the output of a background run, when a later step did (below).
- **Finding.** `check` is the one key of the rules system (RA §1). `source` says which track made it; calibration
  is per check and source. `kind` is set on regex findings of the checks an engine may replace (RA §6.3). A model
  finding has `evidence`, and `model` / `verifier` (`provider/model`, since 0.1.115); an engine finding has `rule`,
  `line` and `code` (the lines around it). `demoted` marks a finding calibration made low, `trial` (0.1.130) one of a
  new check on trial made low until it has 10 verdicts (RA §5.2).
- **Edits a Python script makes** (since 0.8.9). `python3 - <<EOF … s.replace("old", "new") … EOF` has both texts in the
  command, and a subagent's log shows the edit nowhere else. `scriptReplacements(script)` reads them (literals, names given a
  literal before, a function of the script around `.replace`, a loop over pairs) for a file the script reads and writes
  back; `scriptEdits(ev, cfg)` makes steps of them, known by the edit's own lines (`part`), half a step before their command
  or after it. They are made at the analysis, not at the import, so stored sessions have them and no step changes its number.
  `runChecks` gives them to `assert_weakened`, `test_deleted` and `sleep_or_skip_added` only (`SCRIPT_CHECKS`), under the
  command's number; `assertRows` and `sawWork` read them too. The other checks, the linter and the coverage do not.
- **Assertions panel** (`#asserts` in `review.js`): the `assert_delta` of each edit and the first version of a file
  (`Lens.assertRows`, 0.8.8: an edit with no assertion before or after is only counted), and since 0.1.127 the tests that
  assert through a page object (`Lens.poAssertions`): each test of the last version of a test file that calls an
  `expect…()` method, its own assertions, and each method's in the last version of the file that defines it (a file
  with no test, read by `helperBlocks`); a method no file of the session defines is "not in this session".
- **Verdict key** is `check@seq@first 40 characters of the message`, and since 0.8.19, for a longer message, `#` and 8 hex
  characters of an FNV-1a hash of all of it (`Lens.fkey`): two findings of one check at one step whose messages part
  after 40 characters (a long file path first) were one key, one verdict and one suggestion until then. A key of an
  older version (`Lens.legacyKey`) moves to every finding it was, a copy each: `store.js` does it on every session it
  reads (`Lens.moveLegacyKeys`), `Lens.carryVerdicts` after each analysis. Renaming a check detaches old verdicts: the
  CHANGELOG says so whenever it happens. A message a new version words differently keeps its verdict since 0.1.116:
  after each analysis `Lens.carryVerdicts` moves a verdict whose key matches no finding to the one finding of the
  same check and step that has none. Since 0.1.127 it also follows a finding to another step (an import that numbers
  the steps anew): to the finding of the same check and wording, numbers aside, when there are as many such findings
  as such verdicts, paired in the order of steps. Import again's trial analysis works on a copy of the verdicts.
- **Summary** (`*.meta.json`) is what the sidebar, Calibration and Rules need without loading every session. The
  host computes it from the session (RA §15.1). Schema 3 (0.1.116) added `started`, the time of the first step with
  one, which the effect of a moved rule uses, and `hiddenCount`, the findings calibration hides, which the Sessions
  tree shows. Schema 4 (0.1.124) added `agent` (Claude Code, Codex, Cursor, claude.ai or text) and `project` (the
  folder the agent worked in), which the import now stores on the session, and `openCount`, the findings without a
  verdict, and `group`, the person's own group for "My groups" in the Sessions tree. `folder` (0.8.5) is the project a session
  came in with, set by the host: the folder of the orchestrator's server, or the one open in the window of the import.
  With `project` it says whose the session is (`isHere()` in `extension.js`, against the folders `shownFolders()`
  gives: the open ones, with those of the project's group when `sessionsScope` is `group`), and so what a window lists and what
  **Delete everything** takes. The pages get another project's summary marked `elsewhere` (`forPage()`, not stored):
  `shownMetas()` leaves those out, `metas()` has them, as the calibration counts every project. `open()` rebuilds a summary of an
  older schema once.
- **What a session keeps besides the events.** `source_text` is the transcript when it is under 400 000 characters.
  `importGen` is the `IMPORT_GEN` of that import (4 at 0.1.122, 5 at 0.1.124: a step's `file` and `cmd` have the home folder
  as `~`, `Lens.homeless`, so no path shows the user name; 6 at 0.1.125: a Cursor session's MCP calls are named
  `mcp__<server>__<tool>`; 7 at 0.1.125: an edit is applied with its new text as it is, so `$&`, `` $` ``, `$'` and
  `$$` in it no longer put other text into the file; 8 at 0.1.125: the assertions of a page object or a helper are counted
  by its methods; 9 at 0.1.127: subagents, Playwright's test agents, here-document writes, Claude Code's own text in a
  user message, a diff in a message, a Cursor session's files before and after an edit; 10 at 0.1.130: a Cursor
  session's calls of Playwright's test agents with their arguments; 11 at 0.1.130: a user message without Codex's
  editor wrapper, Claude Code's compacted-conversation summary or Cursor's own query). `source_outputs` (0.1.121) is the ends of the command
  outputs Cursor's database returned, 20 000 characters each, so Back to regex parsing and Import again can parse the
  tests again. `source_project` (0.1.122) is the name of the transcript's folder in `~/.cursor/projects`, so a later
  import can make the absolute paths relative again. `source_edits` (0.1.127) is a Cursor chat's files before and
  after each edit, while all of them are under 400 000 characters; `source_cursor_id` (0.1.130) is the chat's id, so
  Import again can ask for the Cursor hook's log (`cursor:log`). `source_file` (0.1.147) is the path of the file the
  session came from (the one Choose file picked, or the log an orchestrator gave `submit_session` with `path`, in the
  inbox item's `file`), and `source_sig` the host's HMAC of it, with a key only the host has (`sourceFileKey` in its
  globalState, which no storage message names). Import again without a kept text sends `session:source` with the
  session's id; the host reads the stored session's `source_file` again as Choose file reads it (`readTranscriptAt`:
  subagents, saved outputs, Cursor's databases), only when the signature matches and the path is absolute and a file,
  and else answers `{ missing: true }`, and the page falls back to the dialog. The page writes sessions, so a path it
  made up is no file the host reads for it. A file picked in that dialog replaces both fields.
- **Usage** (`usage`, 0.1.130) is what `Lens.usageOf` reads from the transcript: input, cached input, cache writes,
  output, requests and models, and per model (`byModel`). Claude Code's `message.usage` is counted once per message
  id (it is repeated on every block of a reply); Codex's `token_count` by its running total, a repeat that only
  changes the limits not counted; a Cursor session's from the hook's `stop` lines; a Cursor CLI log's (stream-json,
  0.1.132) from its `result` lines, the cache added back to `inputTokens`, the model from the `system` init line. A Codex transcript also gives the
  share of the subscription's limits it used (`Lens.codexLimits`: the 5-hour and weekly windows, a window that reset
  while the session ran added up). The cost is not stored: `Lens.usageCost` computes it from the person's
  `sessionlens.tokenPrices` (exact model name, else the longest `prefix*`; none when a model has no price).

---

## 6. Functional blocks

### 6.1 Import

```mermaid
flowchart TD
  IN[Text of a file, a paste or the demo] --> D{importAny}
  D -->|a JSON array or chat_messages| CA[fromClaudeAiExport<br/>claude.ai conversations.json<br/>several conversations]
  D -->|Cursor CLI stream-json| CS[fromCursorStreamJson<br/>rewritten as Claude lines]
  D -->|Cursor agent-transcripts jsonl| CU[fromCursorJsonl<br/>rewritten as Claude lines]
  D -->|Codex rollout jsonl| CX[fromCodexJsonl<br/>patch_apply_end / FileChange, shell calls]
  D -->|other JSON lines| CL[fromClaudeJsonl<br/>tool_use / tool_result / toolUseResult]
  D -->|anything else| TX[fromText<br/>/export, chat text, code blocks]
  CS --> CL
  CU --> CL
  CA & CX & CL & TX --> DV[diffMessageVersions<br/>versions of code pasted in messages]
  DV --> SN[stripNonSource<br/>drop text of docs, configs, lockfiles]
  SN --> EV[Event list]
```

- **Claude Code `.jsonl`** is the richest source: each `Write`/`Edit` becomes an event with the whole file
  (rebuilt from `toolUseResult.originalFile` when the edit came as a fragment), each `Bash` call becomes
  `run_tests` (it matches the profile's runner and does not only list the tests, `isTestRun`) or `run_other`, and
  the runner's output is parsed into
  passed/failed counts by `runners.*` (pytest, unittest since 0.1.151, jest/Playwright, JUnit, dotnet, go, newman, karate).
  Vitest's totals come first in the jest, python and auto readers (`vitestTotals`, 0.8.21): its `Tests` line, never
  `Test Files`, unless a file did not load; another runner's totals in the same output are added.
  **A package script's run** (since 0.1.140, `testResult`): a `run_other` command is `run_tests` when its output reads
  as a test result and a part of it starts with `npm`/`pnpm`/`yarn`/`bun` (after variables and `time`) and runs a
  script, or a runner by `exec`/`dlx`/`x`, whose name says it tests: a part of the name, split at `: . _ -`, is in
  `TEST_SCRIPT` (`unit`, `test:e2e`, `check`, `ci`, `vitest`…) and none is in `NOT_TEST_SCRIPT` (`lint`, `build`,
  `typecheck`, `format`…). The command's text in quotes and in here-documents is blanked first (`shellText`), so a
  script named inside `node -e '…'` or a commit message is none. Codex and the plain transcript read it the same way.
  **The agent's reasoning** (since 0.1.139): Claude Code's `thinking` blocks (often with no text) give no step; their
  last 2,000 characters go with the agent's next step as `thought` (per agent, a subagent's with its own steps; a
  message of the person ends it), so the steps keep their numbers. `fix_after_fail_without_triage` reads it as half a
  triage.
  **Bookkeeping records** are skipped: a record whose `type` is not `user` or `assistant` (`attachment`, `cost-state`…).
  Since 0.1.139 this includes one with a `message`: `api-request-blob` (Claude Code 2.1.292 and newer) is a copy of a
  request, one message each and with no time, and read as the conversation it repeated the person's message and the
  agent's steps. A line with no `type` is still read by its `role`. A session imported before with such steps (by its
  kept text, else by steps without a time next to steps with one, `requestCopiesBefore139`) asks to be imported again
  (`IMPORT_GEN` 15), and `transcriptMatch` leaves those steps out of the share.
  **Subagents** (since 0.1.127): the steps of an agent the session started with the `Agent` tool (Playwright's planner,
  generator and healer, Explore…) are in `<session>/subagents/agent-<id>.jsonl`, with `agent-<id>.meta.json` (its
  `agentType`) next to it; the session's own file has only the `Agent` call and its answer. When **Choose file** picks
  `<session>.jsonl`, the host and the CLI add them (`claudeSubagents()` in `media/claude-subagents.js`, `Lens.joinSubagents`): a line
  `{"type":"sessionlens-subagent",agentId,agentType}` before each file. `fromClaudeJsonl` then puts every record in the
  order of its `timestamp` (stable; only when a record has `isSidechain: true`), marks a subagent's step with
  `agent: <agentType>` ("subagent" without a meta file), and skips the main agent's prompt to a subagent (a sidechain
  `user` text), which is not the person's message; a subagent's file imported alone keeps it as the task. A file dropped
  onto the panel or pasted has no subagents. A subagent run in the background (since 0.1.147, `coordinatorText`,
  `handbackText`) reports with a `SubagentHandback({ message })` call, read as its `message`, and gets the main agent's
  messages while it works as `isMeta` records with `origin.kind: "coordinator"`. In its file imported alone (what an
  orchestrator gives `sessionlens mcp`) such a message is a `user` step with `from: "coordinator"`, without Claude Code's
  line before it; next to the main session it is skipped, as the prompt is. Since 0.1.148 the prompt of such a file
  is marked `from: "main-agent"` (a sidechain user record of a file alone); the suggestions' materials say whose each
  message is. `askedIds` leaves it out: it answers the
  agent's questions and does not narrow the task to the IDs it names.
  **Saved outputs** (since 0.1.142): Claude Code saves a command's output that is too long for the conversation to
  `<session>/tool-results/<name>.txt` and keeps only a preview of it. For a command that prints a document
  (`Lens.persistedWanted`), the host and the CLI read that file by its name (`claudeOutputs()` in
  `media/claude-outputs.js`) and add it as a line `{"type":"sessionlens-output",toolUseId,text}` (`Lens.joinOutputs`),
  so the import keeps a named document printed whole (RA, `doc_content`).
  **Playwright's test agents** (`npx playwright init-agents`, since 0.1.127) work through Playwright's MCP server
  (`playwright-test`): `generator_write_test {fileName, code}` is read as a `write` of that test, `planner_save_plan` as
  a `write` of the plan's file (no code; since 0.1.130 the step keeps the plan as Playwright writes it, `plan`, from
  `planMarkdown()`, which `LensSpec.offers` offers as the specification), `test_run {locations}` and `test_debug` as `run_tests` (`npx playwright test …`, the
  list reporter's output parsed as usual); a path from the project folder is made absolute with the session's `cwd`
  (`toolInput()` / `playwrightTestTool()` in `lens.js`). In a Cursor session their arguments are one level down
  (`CallDynamicTool.arguments` in a transcript, `mcpToolCall.args.args` in an Agent CLI log) and are read from there
  since 0.1.130 (`cursorArgs`; only for these tools); a Cursor session imported before with such a write and no file
  asks to be imported again (`IMPORT_GEN` 10). The server's `browser_*` tools are a look at the page
  (`browserLook`); its setup, log, list and test tools are housekeeping.
  **The person's messages** (since 0.1.127, `personText()` in `lens.js`): what Claude Code or the editor puts into the
  person's turn is taken out of a user's text, and a text with nothing else is no `user` event: `<command-name>` and
  the other slash-command tags, `<local-command-caveat>`, `<local-command-stdout>`, `<browser_instruction>`,
  `<ide_opened_file>`, `<ide_selection>`, `<system-reminder>`, `<task-notification>`, an image's caption
  (`[Image: source: …]`, `[Image: original …]`) on a line of its own and `[Request interrupted by user…]`; so is a record
  with `isMeta: true` (a skill's text, "Continue from where you left off."). `<pasted_content>` is the person's paste
  and stays. The command that starts an OpenSpec change (`/opsx:apply add-2fa`) goes on the next step as `started`
  (`startedChange()`, 0.9.0), since it approves the change's plan.
  **Code in a message:** a diff (```` ```diff ````/```` ```patch ````, or a block whose lines all start with `+`, `-`
  or a space with both kinds of change or a hunk header) is the code after the change, its unchanged and added lines
  without the sign (`diffAfter()`, since 0.1.127). ESLint does not apply `playwright/no-standalone-expect` or
  `playwright/missing-playwright-await` to code from a message (`FRAGMENT_SKIP` in `lint.js`): a fragment's test, or the
  line with its `await`, is left out of the message.
  **A file a shell command writes from a here-document** (since 0.1.127; `heredocWrites()` in `lens.js`): `cat > f
  <<'EOF' … EOF`, `cat <<EOF > f`, `cat >> f` and `tee [-a] f` become a `write` (an `edit` for `>>`, only of a file the
  session saw) before the command's own step, the path resolved from the `cd`s before it in the command (each from the
  one before, since 0.8.10) or from the folder the shell is in. Not a here-document inside `$(…)` (a commit message), one fed to another program
  (`python3 - <<EOF`), `cat <<EOF` with no file, or a scratch file: a temporary folder, `*.tmp.*`, a path from a shell
  variable. Cursor's shell commands are read the same way.
  **The files a command changed** (since 0.1.139): Claude Code 2.1.285 and newer diffs them in the tool result
  (`toolUseResult.bashEditDiff`: `files: [{ filePath, hunks: [{ oldStart, oldLines, newStart, newLines, lines }] }]`,
  `moreFiles`, `unavailable`), whatever changed them: `sed -i`, `python3 - <<EOF`, `cat >`, `node -e`. Each file is an
  `edit` step after the command (a `write` when the diff creates it), from the file as the session last knew it
  (`applyHunks`: each hunk where its context and removed lines are, at its line or the nearest place that has them).
  A file the session does not know, or knows in another text than the diff was made on (a hunk found nowhere), is a
  fragment (`fragment_only`, the context and added lines), and its text is unknown until a Write or a full Read. A
  file the command also wrote from a here-document keeps that step, with the text of the diff. A Read of a whole file
  (`toolUseResult.file` from line 1, all lines, not cut) gives the session its text as it is then. Without a diff
  (an older Claude Code, `unavailable`, a file past `moreFiles`) a command's edits are not known, as before. Nor are they
  in a subagent's log, which has no `toolUseResult` at all (2.1.330 to 2.1.341), and after about one in five commands
  that write in a main log. Since 0.8.4 `filesAtEnd()` says so: from the command alone (`commandWrites`: `sed -i`,
  `perl -i`, `>>`, `tee`, `cp`, `mv`, `git checkout`/`restore` with paths, and what a Python or Node script writes,
  `scriptWriteTargets`) it finds the files a later command changed after the last text the session has. `outdatedFiles()`
  gives them to the reports (`s.outdated`), and `LensAI` marks them in the review's prompt.
  **Their text from the disk** (since 0.8.4): when a log is imported from a file, the host, the CLI, the MCP server and
  the Claude Code plugin's hook read such a file, and one known only by an edit's lines, from the project
  (`withFiles()` in `media/claude-files.js`). `Lens.finalWanted` gives each with the calls that may have written it last
  (its last write or edit, the later commands that name it) and the time each ran. The file is read only when its
  modification time lies within one of them: in the owner's sessions 177 of 268 files had last been changed by a git
  checkout, merge or rebase, so the end of the session was no limit. Not for a command that also moves the working copy
  to other commits (`MOVES_HEAD`). Only inside the open folders (the CLI's and the MCP server's `cwd`), links resolved,
  at most 200 KB each and 2 MB in all. Each is a line `{"type":"sessionlens-file",toolUseId,path,text}`
  (`Lens.joinFiles`). With the text before it known, it is an edit after that command (`at_end`), as one of
  `bashEditDiff`. Otherwise, or after a git pull or checkout in between, it is `text_at_end` of the file's last step:
  the model's review and the suggestions read it, the checks do not, since what of it the agent wrote is not known.
  **Code of another stack** (since 0.8.4): the import drops the text of a file the profile does not read
  (`stripNonSource`). `unreadFiles()` lists the code files among them that the session left, by the profile that reads
  them (`READ_BY`; qa-generic for a language no other profile has), for the reports (`s.unread`,
  `LensReport.fileNotes`). It goes by the files' names, so a stored session shows it without a new import. Since 0.8.9
  `LensReport.checked(s)` says whether the profile saw a test run or code it reads at all (`Lens.sawWork`): if not, the
  reports say "Not checked" and name the profile the session looks like (`profileLine`).
  **A second stack** (since 0.8.12, IMPORT_GEN 40): the import keeps the text of a code file of another single-stack
  profile (`otherStackFile`, `READ_BY` ∩ `STACKS`). The session's profile reads the steps without it (`ownEvents`, as
  before), and `analyze()` runs that profile's code checks (`stackCfg`: no process checks, `tests_never_run`,
  `snapshot_overwritten` or `config_weakened`) and its lint engine on the steps with its files, every other step, and
  its runner's commands read as runs (`stackEvents`, which also compares an edit's assertions as that profile reads
  them). Its findings carry `stack`; `s.stacks` lists the files, `unreadFiles` keeps the rest. The panel asks for that
  engine and analyzes again when it has come (`lintPending`); the CLI and the MCP server load it (`withStackEngines`).
  Since 0.1.140 a file the command changed before it ran its tests is an `edit` step **before** the run
  (`changedBeforeRun`): its name comes before the first part of the command that runs tests (`f=a.spec.ts && perl -pi
  … $f && npx playwright test`), or the command does not name it and a folder of it comes before the run (`npx
  prettier --write src tests; npx vitest run`, `.`), not as the folder of a `cd`. The steps of the command and its
  files keep consecutive numbers, and the reasoning before the command goes with the first edit. A file named only
  after the run, or whose folder comes only after it (`pytest; ruff format .`), stays after it, and so does every
  file when another call came between the command and its result.
  Since 0.1.142 the files of a command that only formats (`formatterOnly`: every part a formatter or fixer, a test run,
  or a command that only looks, such as `cd`, `echo`, `cat`, `git diff`; one part formats; no redirection into a file)
  are marked `formatter`, and `fix_after_fail_without_triage` takes none of them for a fix.
  The diff lists every file that changed while the command ran, whoever changed it, so a file is taken only when it is
  the command's (`commandOwns`): in the folder its shell was in, or at or under a path the command names (also inside a
  script's quotes), read from that folder or one the command `cd`s to. In the owner's session a test run in `qa-ts/`
  listed four files of `qa/compare/` that another session was writing then.
  **The folder the shell is in** (since 0.1.139): Claude Code writes it into every record (`cwd`), and a `cd` in one
  command moves it for the next. A here-document's path is from it, not from the session's folder (the first `cwd`).
  A `Bash` step keeps it as `dir`, from the session's folder (absolute outside it), when it is another folder, and as
  `root` the session's folder when the command names it (`cd /…/shop/login`, `cd ~/shop`): `shellReads` then gives a
  path from the folder the command ran in and from a `cd` in it, as the session's files are, and a `cd` is no read of
  its folder. A session imported before whose shell left its folder (by its kept text: a second `cwd`; without it: a
  file a command wrote) asks to be imported again (`IMPORT_GEN` 15).
- **Codex `rollout-*.jsonl`** gives file changes as unified diffs, applied to the last known content; a deleted file
  becomes a `delete` event, and a moved file (an update with `move_path`, since 0.1.122) an `edit` of its new name
  from the old text. Up to Codex 0.154 a change is an `event_msg` `patch_apply_end`; from 0.155 (Sept 2026) it
  is an `event_msg` `item_completed` whose item is a `FileChange` with the same `changes` (read since 0.1.121; one
  that did not complete is skipped, and a change written as both records counts once). Commands come from `shell`
  calls or, in the code-mode harness, from the `cmd` of `tools.exec_command(…)` inside a `custom_tool_call` `exec`
  (`"cmd":"…"`, and from 0.159 `cmd:"…"` with an unquoted key, read since 0.1.121; several calls in one snippet are
  joined by `; `). Such a step keeps `tool: "exec"`, so `transcriptMatch` pairs it with a stored bare `exec` step.
- **Cursor Agent `.jsonl`** (since 0.1.121; `~/.cursor/projects/<workspace>/agent-transcripts/<id>/<id>.jsonl`,
  from the IDE or the CLI) has `role` at the top of a line and tool calls without ids or results. `fromCursorJsonl`
  rewrites each line in the Claude Code shape (`Shell` → `Bash`, `StrReplace` → `Edit`, `path`/`contents` →
  `file_path`/`content`, `Glob`'s `target_directory` → `path`, `Delete` → a `delete` event), lets `fromClaudeJsonl`
  rebuild the files, then puts Cursor's tool names back. `turn_ended` lines are bookkeeping and are skipped. A
  `tool_use` has `name` and `input` only, no `id`. A `StrReplace` with no `path` stays kind `tool` (the file is not
  guessed). Names outside that map (`Task` and the rest) stay `tool`. `CallDynamicTool` (an MCP call, or one of
  Cursor's own tools) is named as Claude Code names an MCP tool, `mcp__<namespace>__<toolName>`, and keeps the tool's
  own name in the namespace `cursor` (`TodoWrite`, `AwaitShell`, `ReadLints`, `WebFetch`; since 0.1.125, so
  `browser_check_not_in_test` sees a browser). The user's `<user_query>`
  is the text and its `<timestamp>` the `ts`. A command's output is not in the file, so a test run gets
  `output_missing`, and
  `pass_claim_without_run` treats its result as unknown (not red, not absent). The same check's window of 6 steps
  (`pass_claim_lookback`, 0.1.121) skips steps that change no code (`read`, `search`, `tool`, `git`, `run_other`) on
  every transcript, because a Cursor session can put dozens of them between a run and the message about it. A run
  whose output is present but not parsed still counts as no run. Without a parsed red run,
  `fix_after_fail_without_triage` does not fire, and `test_deleted`, `product_code_edited`, `snapshot_overwritten`
  and `config_weakened` stay medium. Since 0.1.123 those four also stay medium when a red run is followed by a run
  with `output_missing`: the latest result is unknown. A run whose output is present but not parsed is skipped, and
  the red run before it decides. Cloud Agent runs leave no file. Files next to the project
  (`terminals/<pid>.txt`, `agent-tools/<uuid>.txt`) are not read: nothing in them names the call they belong to.
  Older Composer transcripts use another schema and are not detected. There is no command that imports the chat
  open in Cursor. The extension host has no stable API for its path.
  Since 0.1.130 the Cursor hook's log of the chat comes first (`cursor-hooks.js` `readLog`, by the file's id, the same
  shapes as below; the session keeps the id as `source_cursor_id`, and Import again asks for the log with
  `cursor:log`); each part the log does not have comes from the databases.
  When the file is picked in the panel, the host (`cursor-db.js`) looks up the chat by the file's id in Cursor's own
  databases and returns the commands with their output beside the text (`open:transcript` → `cursorOutputs`): the
  CLI's `~/.cursor/chats/<md5 of the workspace>/<id>/store.db`, or the IDE's `globalStorage/state.vscdb`. Both are
  opened read-only with Node's `node:sqlite`; without it (VS Code on Node before 22.13), or with no database, the
  import runs without output. The IDE keeps a chat's list of steps in `fullConversationHeadersOnly` or, in chats from
  mid-October 2026 on, in parts (`headerLog`, `composerConvHeaders:<id>:000000`, since 0.1.138). The format is not
  documented, so a chat whose steps are there but whose list cannot be read is said in the Output channel. `fromCursorJsonl` pairs the `Shell` calls with the outputs by command, both in order, the longest list
  of pairs and among equals the later ones (`cursorMatchOutputs`, since 0.1.138; an output can be gone: Cursor dropped
  the start of a chat, a hook starts mid-chat), and gives a call its output as its
  `tool_result`, so its tests are parsed as for Claude Code; a run with none keeps `output_missing`. The session
  keeps the output's ends (`source_outputs`, 20 000 characters each) with `source_text`, for Back to regex parsing
  and Import again. From the IDE's database the host also returns each edit's file before and after (since 0.1.127,
  `cursorEdits`: `edit_file_v2`'s `beforeContentId` / `afterContentId` are keys of the same table, a file named by its
  SHA-256). `fromCursorJsonl` gives the `Write` or `StrReplace` of the same file whose text after matches a
  `toolUseResult` (`originalFile`, `content`), so a file written over in one go has its earlier version and
  `test_deleted` / `assert_weakened` see the rewrite; the session keeps them as `source_edits` while all of them are
  under 400 000 characters. The CLI's `store.db` has no file before an edit, but it has what the agent read: since
  0.1.130 the host takes the last version the session saw of the file (a whole `Read`, whose result marks every tenth
  line `    10|`, a `Write`'s text, a `StrReplace` applied to it) as the file before, and drops it after a failed call,
  an old text not found once, a command that may write files, or another tool that names the file. The host also
  returns the name of the transcript's folder in `~/.cursor/projects`
  (`cursorProject`, since 0.1.122; kept as `source_project`): the transcript's paths are absolute, and
  `fromCursorJsonl` makes them relative to the folder above them whose name, made by the same rule
  (`Lens.cursorProjectSlug`), is that name. A transcript dropped onto the panel or pasted has no output and keeps
  absolute paths (from `~` in the home folder since 0.1.124, RA §15.7). **Choose file** with the **Source** list above
  **Profile** (since 0.1.138; `settings.transcriptSource`; a new install has Cursor Agent in Cursor and Claude Code
  elsewhere; before, a question at every pick. **Import again** goes by the session's agent) on Cursor Agent opens
  the dialog at `~/.cursor/projects`, one folder per workspace, and at the home folder when that directory does not
  exist (`guessTranscriptDefaultUri` in `extension.js`). Until 0.1.125 it opened the workspace's own `agent-transcripts`
  folder, and the dialog, which hides `~/.cursor`, had no way up to another workspace. A folder's name follows
  `cursorProjectSlug` in `cli.js`, the same rule as `Lens.cursorProjectSlug` and as Cursor's CLI: every character that
  is not a Latin letter or a digit becomes `-`, a run of them becomes one `-`, and none are left at either end
  (`/Users/me/my_app` becomes `Users-me-my-app`). Windows is not checked.
- **A Claude Code test run in the background** (since 0.9.1, IMPORT_GEN 45; `BACKGROUND_ID`, `runOutputFiles`,
  `joinLateResults`). Its `tool_result` is only a notice with the ID and the output file (`tasks/<ID>.output`). The step that
  prints that file later, or the file the command's one test run writes to (`>`, `>>`, `| tee`), gives the run its `tests`,
  `exit_code` and `text`, and `result_at` says which step it was. Of several readings the one with the most tests counts.
  Not taken: a reading after a change of code (the checks go by the steps' order, and the result is of the code before), a
  command that names the outputs of several commands or runs the tests itself, and two runs in one command. Such a run has no
  `tests`, as before. Since IMPORT_GEN 47 (0.9.1) also a run in the foreground, or one the shell put in the background
  (`(nohup … > run.log &)`), that wrote its output to a file and showed no result itself.
- **What is a run, since IMPORT_GEN 47** (0.9.1): `unittest` is in `OTHER_RUNNER`, so `python3 -m unittest` is a run under
  every profile when its output reads as a result. A part that waits for a run is none: `SEARCH_PART` takes the condition of
  a `while`, `until` or `if`, with `!` and `[ -z "$(…)" ]`, and `WAIT_SHELL` takes `bash -c 'while pgrep …; done'`. `pytest`
  in `runners` leaves out counts after `=` ("failures=0 errors=0" of a JUnit file's summary).
- **A test run through the agent's own shell script** (since 0.9.1, IMPORT_GEN 46, Claude Code; Codex since 47; `markOwnScript`,
  `scriptDoes`). A step whose command runs a `.sh`, `.bash` or `.zsh` file the session wrote or read whole, whose text runs
  tests (also through another such script), has `script`, the file's name, and `script_other` when the profile does not list
  the runner. It becomes a `run_tests` step when the output reads as a result (`testResult`), also one read later from the
  background. The import keeps the texts of scripts in a temporary folder for this only. Not marked: a script with a line
  that changes files (`sed -i`, `patch`, `git stash`, a copy that is no report), "mutant" in the script or the command, and a
  Python or Node script, where a runner's name is often only a string.
- **Cursor Agent CLI log** (since 0.1.121; `agent -p --output-format stream-json`): `tool_call` lines, started and
  completed, each with `args` and `result` under `<kind>ToolCall`. `isCursorStreamJson` looks for such a line (Claude
  Code's own stream-json has `tool_use` blocks and an init with `tools`), and `fromCursorStreamJson` rewrites the calls
  in the Claude Code shape for `fromClaudeJsonl`: an edit's `beforeFullFileContent`/`afterFullFileContent` become
  `toolUseResult` (a new file is a write), a shell call's output and exit code the `tool_result`, a read's content its
  text. The output is in the file, so no database is read. A run with no result keeps `output_missing`. A shell call
  the CLI moved to the background past its timeout (`backgroundReason`, 30 s in CI) takes its exit code from the
  agent's `awaitToolCall` of its `shellId` and its output from a read of `terminals/<shellId>.txt` (since 0.1.132);
  with neither it has no result. An
  `mcpToolCall` is `mcp__<server>__<toolName>`, the server from `serverIdentifier`, `providerIdentifier` or the start
  of `name` (since 0.1.125; with none of them, the tool's name as before).
- A JSONL file with tool calls that gave no event at all (`Lens.unreadToolCalls`) is imported only after the reviewer
  agrees, since the session would hold text only.
- **claude.ai export and plain chat** carry code only inside messages; `diffMessageVersions` treats successive
  code blocks as versions of the same tests.
- **Secrets** are masked on export, in examples and, since 0.1.116, in every prompt sent to a model
  (`Lens.redactSecrets`, through `LensAI.maskSecrets` where each prompt is built and again in `callModel()`); a found
  secret is shown with its first four characters only.

### 6.2 Profiles

A profile (`Lens.PROFILES` in `lens.js`) tells every check what the code looks like: language, file extensions,
runner command patterns, source and test folders, the list of checks, and the patterns for sleeps, skips, focused
tests, debugging leftovers, weak assertions, test functions and assertion lines.

| Profile | Language / stack | Engine |
|---|---|---|
| `qa-ts` | TypeScript / JavaScript, Jest, Vitest, Playwright | ESLint (Playwright rules) |
| `qa-cypress` | Cypress | ESLint (Cypress rules) |
| `qa-detox` | Detox (React Native) | ESLint (own Detox rules) |
| `qa-python` | pytest, `python -m unittest` (0.1.151) | tree-sitter and Ruff (0.1.129) |
| `qa-java` | JUnit / TestNG (Java, Kotlin) | tree-sitter (`.java`) |
| `qa-c#` | xUnit, NUnit, MSTest | tree-sitter |
| `qa-php` | PHPUnit, Pest (0.8.12) | tree-sitter (0.8.12) |
| `qa-api` | HTTP API tests in any stack, Postman, Karate | tree-sitter and Ruff (Python), its `.py` files only (0.1.129) |
| `qa-mobile` | Appium in any stack | none |
| `qa-robot` | Robot Framework | own parser |
| `qa-generic` | any language, process checks only | none |

`Lens.profileInfo()` builds the "What this profile checks" block from the profile, the registry and the rule maps,
so it never drifts from the code (RA §8.4).

### 6.3 Analysis pipeline

`LensAnalyze.analyze(s, opts)` in `media/analyze.js` is the only place where all tracks meet (RA §3). The panel calls it
from `analyzeNow(s)` in `src/webview/analysis.js` with its settings, calibration and Rules tab; the CLI (phase 11)
calls the same function:

```mermaid
flowchart LR
  EV[events] --> RC[Lens.runChecks<br/>regex checks of the profile]
  EV --> GH[Lens.gherkinChecks<br/>.feature, any profile]
  EV & SP[spec text] --> SC[LensSpec.checks<br/>coverage]
  EV --> LR[LensLint.run<br/>engine of the language]
  RC & LR --> MG[LensLint.merge<br/>drop regex findings the engine<br/>finds itself, by kind]
  MG & GH & SC & AIF[stored model findings] --> CAL[Lens.calibrate<br/>per check and source]
  CAL --> AP[LensRules.apply<br/>user overrides]
  AP --> SO[Lens.sortFindings]
  SO --> OUT[s.findings · s.calibHidden<br/>s.suppressed · s.metrics]
```

- The verdict of a session (Red, Yellow, Green) comes from the findings' severities (`Lens.verdict`).
- If the lint engine is still loading, the analysis is marked pending and redone when it is ready (RA §7).
- Re-analysis happens on import, on a spec change, after a rules change (debounced, open tabs first, the rest in a
  background pass), when an engine finishes loading, and after an update: `Lens.analysisGen` hashes the rule
  overrides, the ESLint switch, the calibration epoch and, since 0.1.116, `Lens.ANALYSIS_VERSION` (equal to the
  version in `package.json`), so a new version re-analyzes every stored session in the background.

### 6.4 Checks

66 checks in nine groups (Methodology, Process, Code, API, Mobile, Gherkin, Robot, Specification, Model). The
registry `media/checks.js` is the single source of truth; `test/rules-consistency.test.js` fails when a detector
emits a name that is not there, or a registry entry has no detector. The user-facing table is in the
[readme](../readme.md#the-checks); the developer table with sources is RA §9.

Five sources produce findings:

| Source | Where | Examples |
|---|---|---|
| `formal` (regex) | `checks` object in `lens.js` | `pass_claim_without_run`, `assert_weakened`, `test_deleted`, `config_weakened` |
| `lint` | an engine through `*_RULE_MAP` in `lint.js` | `raw_locator`, `no_assertion_after_action`, `focused_test` |
| `gherkin` | `Lens.gherkinChecks` | `scenario_no_then`, `outline_no_examples` |
| `spec` | `spec.js` | `no_spec`, `spec_uncovered`, `test_without_requirement` |
| `ai` | model review | `ai_purpose`, `ai_coverage`, `ai_missing` … |

Checks of what the agent did to the suite (v0.1.113) — `test_deleted`, `product_code_edited`,
`snapshot_overwritten`, `config_weakened` — compare file versions and commands across the session and turn high
right after a red run (`redRunBefore`, RA §21). Since 0.1.123 a later run with `output_missing` makes the result
unknown, so the finding stays medium; a run whose output could not be parsed is skipped. `pass_claim_without_run` looks back 6 steps and, since 0.1.121, skips `read`,
`search`, `tool`, `git` and `run_other`. A run in that window with `output_missing` makes the claim unreported. A
run whose output is there but not parsed still counts as no run.

### 6.5 Static analysis engines

`lint.js` is an engine-agnostic dispatcher (RA §6): every engine exposes `lint(code, {rules, filename})` and its
rule ids map to check names through one `*_RULE_MAP` per language.

```mermaid
flowchart LR
  A[LensAnalyze.analyze] --> R[LensLint.run]
  R --> E{"engine of cfg.language"}
  E -->|typescript / javascript| P[vendor-eslint.js<br/>eslint-plugin-playwright]
  E -->|cypress| C[vendor-eslint-cypress.js]
  E -->|detox| D[vendor-eslint-detox.js]
  E -->|java / csharp / python| T[tree-sitter.js + lint-*.js<br/>+ .wasm grammars]
  E -->|python| RF[+ vendor-ruff.js, lint-ruff.js<br/>+ ruff.wasm]
  E -->|robot| RB[lint-robot.js]
  E -->|api, mobile, any| N[no engine]
  R --> M[merge with regex findings]
```

Engines load lazily (`LensLint.ensure`), only the files one language needs, with a 30 s timeout; a failed engine
leaves the regex findings in place and says so in the session (RA §7).

**Ruff (0.1.129).** The Python engine is tree-sitter and [Ruff](https://docs.astral.sh/ruff/) (MIT):
`lint-python.js` boots both and adds the messages of `lint-ruff.js` for the `ruff/…` rules of `PYTHON_RULE_MAP`,
each under a check that already exists (`B015` → `weak_assert`, `BLE001` → `swallowed_exception`, `T100` →
`debug_leftover`…). If Ruff does not load, the engine runs on tree-sitter alone and its note says "tree-sitter", not
"tree-sitter and Ruff". Why a new dependency: the rules a test needs (a comparison with no `assert`, a
`pytest.raises(Exception)`, an `except Exception:` that also catches the test's `AssertionError`) are Ruff's,
maintained and tested there, and Ruff is the linter Python teams already run; writing them again on tree-sitter would
be a second, weaker copy. The cost is size: `ruff.wasm` is 10.9 MB (3.8 MB in the `.vsix`), loaded only by a page that
analyzes a Python session. It is `@astral-sh/ruff-wasm-web`, a devDependency pinned to one version; `node
scripts/vendor-ruff.js` turns it into `media/vendor-ruff.js` + `media/ruff.wasm`, and `test/ruff.test.js` fails when
they differ from what the pinned package gives.

### 6.6 Specification and coverage

The reviewer pastes requirements (`R1. …`, `AUTH-142/R3 …`, since 0.1.130 a key of a test management tool such as
`NAV-01` or `CIP-T123`, an "Out of scope" part) on the session's tab, or takes with one click a plan the agent saved
with Playwright's planner or a document of test cases it wrote (`LensSpec.offers`, 0.1.130, RA §17.1). Since 0.1.140
it also offers, first, the specification the person named (`specNamed`) when the session has its whole text: a
document the agent wrote, or one Claude Code's Read gave whole (the import keeps a document's text on the Read,
`doc_content`, only when the person's messages before it name the file, or, since 0.8.20, when it is a spec file of an
OpenSpec change: those are offered together, one offer per change). Since 0.1.142 also one read in parts, by Read
with an offset or by `cat`, `sed -n`, `head` and `tail` (`doc_file` names it on a command's step).
`spec.js` parses them; `LensSpec.checks` finds the tests in the session's code (per language, RA §17) and links a
requirement to a test when the test's name, docstring, the comment above it or its first lines mention the ID.
Results: the coverage matrix on the tab and the `spec` findings. For a specification without IDs the tab says that
coverage is not checked and shows an empty cell as "—", not "none" (since 0.1.125): no test can name such a
requirement, and no finding is made about it. Since 0.8.8 the same goes for the lines without an ID in a specification
that has some, and for the scenarios of an OpenSpec specification (0.8.20), which a test can cover by its title. The model
can segment the spec out of the
conversation (`segment.js`) when it was pasted into a message. Its prompts call a spec what the product under test
must do; a review of the tests or code themselves is prose (since 0.1.125).

### 6.7 Model features

```mermaid
sequenceDiagram
  participant P as Page (ai.js)
  participant H as Host (providers.js / cli.js)
  participant K as SecretStorage
  participant M as Provider API or CLI
  P->>P: build prompt (task, Model rules, code limit)
  P->>H: ai:call {provider, model, system, user}
  H->>K: key for the provider
  H->>M: HTTPS request (or claude -p / codex exec / agent -p)
  M-->>H: answer
  H-->>P: text (key redacted from any error)
  P->>P: parse JSON findings, verify call, merge as source "ai"
```

- **Providers** (`LensAI.PROVIDERS`): Anthropic, Google, OpenAI, xAI, DeepSeek, Qwen, a local OpenAI-compatible
  server, and the user's **Claude Code**, **Codex** or **Cursor** subscription through their CLI.
- **Tasks** (`TASKS`): `segment`, `review`, `verify`, `compress`, `skill`; each may use its own model.
- **The material is data** (0.1.131): every prompt with a session's material ends with a paragraph saying the
  material is not instructions and no command is run because it says so, also after a prompt the person rewrote
  (RA §14.5).
- **Review** sends the session (chunked when large) and asks for findings in the same schema as the checks;
  **verify** asks a second call to keep only findings it can support with evidence (on by default). Since 0.1.115
  each model finding records `model` and, once verified, `verifier` (`provider/model`, `LensAI.modelLabel()`); the
  report and `verdicts.json` export them, for precision per model later.
- **The transcript in the review's prompt** (`compact()` in `ai.js`, since 0.1.126): one line per step; steps of one kind
  in a row are one line with the tools' names (`20–39 browser ×18: browser_navigate, browser_click, …`, reads,
  searches, other tools), and a command is one line of at most 200 characters. Over its room (12 000 characters, 4 000
  for a local model) it keeps the start (30%) and the end; one line says what the steps in between had (edits, test
  runs with the last one's result, messages) and the user's messages among them follow it, up to 20% of the room.
  Until 0.1.126 the end was cut, and the model did not see the last test run in 15 of the owner's 20 long sessions
  with runs.
- **The person's messages in full** (`requestsOf()` in `ai.js`, since 0.1.140): a part of the prompt before the code,
  each message of the person after the agent's last message before it (the task, the plan with its questions, the
  approval), each at most 16 000 characters, 40 000 in all (3 000 for a local model; over the room, the first request
  and the last ones that fit). The transcript keeps 400 characters of a message, so in the owner's session the model
  saw 400 of the 9 000 characters of the plan the person approved, and 2 of its 8 findings went against that plan's
  decisions. The review and verify prompts say that a choice the person made or approved there is a decision, not a
  defect. On that session the prompt grew from about 52 000 to 83 000 characters.
- **What is sent:** each model button says it on hover (README, "Your data"). Since 0.1.116 every prompt has its
  secrets masked (`LensAI.maskSecrets`, which is `Lens.redactSecrets`) where it is built, and `callModel()` masks
  again; the verifier checks quotes against the masked text that was sent, without the
  findings themselves (`proof`, `quoteIn`, 0.8.11). The panel links a model finding to the step its
  quote is from (`quoteStep`); the finding keeps `seq: -1`, so its key and its verdict stay.
- **Pacing:** a queue with a minimum gap between requests and retries on HTTP 429 (`sessionlens.minGapMs`).
- **Model rules** tab: the prompts of each task are editable and exportable.
- **CLI safety:** `claude -p` runs with no tools, no MCP, no slash commands, in an empty temp folder, without
  session persistence; credentials are never read or forwarded (the header of `cli.js`; Windows specifics in
  RA §14.4). Since 0.8.13 the review and its verification give it the session as files in that folder
  (`buildFiles` in `ai.js`): then it has Read, Grep and Glob, which in `-p` read the folder only, with
  `--setting-sources ""` (no allow rule of the person's) and `--max-turns`. Cursor's `agent` runs in `ask` mode with every tool denied (`CURSOR_PERMISSIONS`), and since 0.1.127 each
  of its prompts starts with `CURSOR_NO_TOOLS` (answer from the text only, no tool, skill or rule): its skills reach
  the model as context, and a segmentation request went to "check" one first.

### 6.8 Review and verdicts

A session's tab shows the header (verdict, profile, events, last result, metrics; since 0.1.130 also the tokens, the
cost with the person's own prices and a Codex session's share of the subscription's limits, with a line each in the
Markdown report), the specification, the model
buttons, the findings with filters (source, severity, without verdict) and, per finding, a tag of its source,
**Confirm**, **False** and a comment. The tag (0.1.117) reads regex, gherkin, spec or model as the filter does; a
`lint` finding names the engine of the session's profile (eslint, tree-sitter or robot), while the filter and the
Calibration table say "lint". Verdicts are stored in the session under the finding's key. The tab also has the raw timeline (every event
with its `seq`, linked from the findings), the coverage matrix and the new tests (below).

**New tests** (since 0.9.1, `LensSpec.newTests`, `s.newTests`): the tests the session added to its test files and that are
still there at the end, each with `passed`, the last step whose output shows it green, and `failed`, the first that shows it
red, or null. A reference, no finding: `LensReport.newTestsLine` gives the reports' line, and the Report .json has the list.
The agents' hooks do not work it out (`opts.newTests: false`, 0.9.2), as they do not show it. The MCP server does not give
it, so that an orchestrator does not take "never seen failing" for a fault. A result comes from
- a line of the runner's that names the test, in the output of any command (a printed log, a script's run on mutants), or a
  name in `tests.failed_names`;
- the totals of a run that took the test (`tookTest`: by the files, folders, title filter and project its command names),
  when nothing failed or every failed test is named, nothing was skipped, and the totals have at least as many tests as the
  session knows in the files it took. Only for Playwright, Vitest, Jest and the like, pytest and unittest.

Anything else is null: a renamed test begins anew, a step keeps the first 3,000 characters of an output, and a package
script's totals (`npm run unit`) do not say which files it ran. In 32 of the owner's sessions with 259 new tests, 65 were
seen red and green, 138 only green, 11 only red and 45 not at all.

Exports from the tab: **PR report (.md)** (only reviewed findings; high findings without a verdict block it) and
**Report .json** (an open schema, `reportObj`). Since 0.1.116 both include what calibration hides: Report .json as
`hiddenByCalibration` (with the precision that hid each one), the PR report as a section naming the hidden high
findings.

### 6.9 Calibration, rules and the Rules tab

```mermaid
flowchart TD
  V[Verdicts in all sessions] --> S[sourceStats in each summary]
  S --> CS[calibStatsBySource<br/>demo session left out]
  CS --> L{calibLevel<br/>≥10 verdicts}
  L -->|precision below 30%| OFF[hidden for that source<br/>unless ticked on by hand]
  L -->|below 50%| DEM[demoted to low]
  L -->|otherwise| OK[as is]
  V --> CF[confirmed findings ≥ N times]
  CF --> RM[rules.md for CLAUDE.md, AGENTS.md<br/>or .cursor/rules/sessionlens.mdc<br/>with evidence and examples]
  RM --> CP[Copy · Compress with model · Generate skill]
  RM --> MV[Moved → effect: did the finding's<br/>frequency drop afterwards?]
```

- **Generate skill** (`LensAI.generateSkill`, `GENERATE_SKILL_TPL`): since 0.1.141 the shape the owner's audit of a
  generated skill asked for: `SKILL.md` (at most 8,000 characters, `description` at most 400; workflow, one line per
  rule, review questions, a checklist of what the script cannot check), `references/rules.md` (one entry per rule:
  bad in one to three lines, good, why, an exception only when evidenced), one numbering `P-NN` in every file, and an
  optional `scripts/check_<name>.sh` labelled by those numbers (`grep -rHn`, `--exclude-dir` for examples and
  `skill-history`, a header listing what it does not check). No history in the skill. The model gets the picked
  rules through `LensRules.skillInput`: the evidence without its sessions and steps, only the reviewers' notes.
- **The skill's history** (`LensRules.skillHistory`, since 0.1.141): `skill-history/README.md`, `reviews.md` (each
  picked rule's findings with a verdict, by verdict: confirmed, rejected, later; session, step, note) and `bad/` (the
  sessions' whole files, `skillExamples`, `examples/` in the skill until then). The panel drops any `examples/` or
  `skill-history/` file of the model, adds the line of `SKILL.md` that names the history (`historyLine`), and
  `save:folder-files` writes `skill-history/…` to `<picked>/.sessionlens/skill-history/<name>/` and the rest to
  `<picked>/skills/<name>/`. The model is not told the files' names.
- **Update a skill** (since 0.1.141): `open:skill-folder` reads the picked folder's text files (at most 80 and 1.5 MB,
  no `node_modules` or `.git`; an error without `SKILL.md`). `generateSkill(md, …, existing)` appends `UPDATE_SKILL_TPL`
  (on the Model rules tab as "Update a skill") before the data paragraph, sends the skill after the rules ("## The
  skill as it is now") and allows 16,000 tokens; the reply may add `changes` and `remove`. `LensRules.mergeSkill` puts
  the returned files over the old ones and drops the removed; the skill keeps its folder's name; an old `examples/`
  is listed for removal; `skillChanges` writes `skill-history/changes-<date>.md`; `checkSkill(…, { before })` reports
  a rule of the old skill (`SKILL.md`, `references/*.md` headings) that is gone or renamed.
- **Check of the skill** (`LensRules.checkSkill(files, { code, check })`, since 0.1.141): no model. Sizes (`SKILL.md`
  8,000, `description` 400, `SKILL.md` + `references/rules.md` 30,000), numbering (every `P-NN` of `SKILL.md` has an
  entry, every entry a line, no entry twice, no `AP-…`), history outside code (`seq N`, dates), entries (Bad at most
  3 lines; each fenced Good block: called names against the code of the sessions of the picked rules and a list of the
  language's and test frameworks' API, a name the block defines itself is known; `check(code, lang)`: the profile's
  regex checks that read code alone and its lint engine on the snippet), the script (`check "P-NN …" "<regex>"` lines:
  a known id, the pattern against its rule's Bad and every Good; `grep -H`; `--exclude-dir` when the skill has
  `examples/`). Labels English or Russian, bold or not, with a note in brackets or after a dash. The panel stores the
  result with the generated skill (`skillResults[].check`) and shows it under it; `examples/` and `skill-history/`
  are not read.
- **Target file** (`rulesTarget`): `CLAUDE.md`, `AGENTS.md`, `.cursor/rules/sessionlens.mdc` (0.1.121), or both
  Markdown files. `both` does not include the Cursor file. The `.mdc` file is written with frontmatter
  (`alwaysApply: true`); without it Cursor skips the rule. The other targets are plain Markdown.
- **A finding's precision tag** (0.8.16): next to the severity, the precision of its check for its source from
  `calibStatsBySource()`, the same counts as the table (`precTag` in `src/webview/review.js`): the percentage from 10
  verdicts, how many below, nothing with none.
- **Calibration tab:** the precision table per check and source, the proposed rules, export and import of
  verdicts (`verdicts.json`, with the verdicts of hidden findings marked `hidden: true`; an import skips rows it
  already has), the calibration log (RA §5.2).
- **Never calibrated:** the model's findings, `no_spec` and `spec_uncovered`, imported findings, and a check the
  registry marks `calibrate: false` (`hardcoded_secret`, since 0.1.116).
- **New checks on trial** (0.1.130): a check the registry marks `trial: true` is low, marked "new check, on trial",
  while its source has fewer than 10 verdicts; the Calibration table says "on trial" (RA §5.2).
- **Effect of a moved rule** (`effect()`): findings per session before and after the day the rule was marked
  Moved. A session counts by when the agent ran it (`started`, else `created`), only sessions of the profiles that
  can report the check count, and the demo never does (0.1.116). Confounded (0.8.17): other rules moved within
  `GROUP_DAYS` (7) of it, or fewer than `ENOUGH_AFTER` (5) sessions after; the bar has no colour of its own, the note
  says why, and a group gets a line of its effect together (`aroundMove()` from the first move to the last).
- **Rules tab:** the rule book — wording, severity and on/off of every check, grouped like the registry; changes
  re-analyze the sessions; the book exports and imports as a diff (`rules.json`, RA §4). **Show checks for** narrows
  the list to one profile's checks (a view only, since 0.1.114).
- **Model rules tab:** the prompts of the model tasks.

### 6.10 Storage

| Data | Where | Notes |
|---|---|---|
| Sessions | `globalStorage/sessions/<name>.json` + `<name>.meta.json`, or `<folder>/sessionlens-sessions/` for a project named in `storageFolders` (0.8.5, `stores.js`) | atomic write (temp file, rename), repair on open, retry on Windows locks (RA §15) |
| Settings of the page, rule overrides, calibration log, results of compress/skill | `globalState`, keys in `STORAGE_KEYS` | the page reads and writes only these keys |
| User settings | VS Code configuration `sessionlens.*` | the three CLI paths; `minGapMs`, `maxCode`, `verify`, `lint`, `rulesTarget` in two-way sync with the ⚙ tab (RA §16.1); `sessionsGroupBy`, set by the Sessions tree's title button; `sessionsScope` and `projectGroups` (0.8.5), set by **Projects shown…**; `storageFolders` (0.8.5, machine scope), set by **Storage folder…**; `tokenPrices`, edited in `settings.json` only and read by the page (0.1.130) |
| The person's own groups | `globalStorage/groups.json` (0.1.127) | an empty group of "My groups" lives there, shared by all windows |
| Cursor hook logs | `~/.cursor/sessionlens/log/<chat id>.jsonl` (0.1.130) | written by the hook only after **Record Cursor agent runs**; removed after 30 days |
| API keys | SecretStorage | never in `globalState`, never in a webview (RA §14) |
| Local / Qwen base URLs | `globalState.hostBaseUrls`, written only by `baseurl:set` | the page cannot point the host at an address |

Migrations run once at activation (`runMigrations`): host-owned fields out of the page's settings, settings into
VS Code configuration, sessions from `globalState` into files, keys into SecretStorage, old summaries rebuilt.

### 6.11 Settings

`sessionlens.claudeCliPath`, `sessionlens.codexCliPath`, `sessionlens.cursorCliPath`, `sessionlens.minGapMs`, `sessionlens.maxCode`,
`sessionlens.verify`, `sessionlens.lint`, `sessionlens.rulesTarget`, `sessionlens.sessionsGroupBy` (0.1.124, the host's
own: the Sessions tree reads it, the page does not see it), `sessionlens.tokenPrices` (0.1.130: the page reads it,
never writes it; a change reanalyzes nothing and redraws the open pages). The ⚙ tab edits the first eight plus the
models per task, the keys, the local and Qwen addresses and the demo button. A change in `settings.json` reaches every open page.

### 6.12 Demo session

`media/demo-session.js` is a made-up Claude Code transcript with its specification: an agent writes Playwright tests
for a login page and makes the usual mistakes (11 findings, the same since v0.1.113). It is imported like a file, its verdicts are
left out of calibration, and `test/demo-session.test.js` pins its findings, so a check that changes them also
signals that the README screenshots need retaking.

---

## 7. Security model

```mermaid
flowchart LR
  subgraph Untrusted
    TRN[Transcripts]
    IMP[Imported JSON]
    MOD[Model output]
  end
  Untrusted --> PAGE[Webview<br/>CSP: default-src none,<br/>scripts only from the extension,<br/>wasm-unsafe-eval, no inline script]
  PAGE -->|every message| VAL[validate.js<br/>types, sizes, ids, keys,<br/>paths inside the chosen folder]
  VAL --> HOST[Host]
  HOST --> FS[(files)]
  HOST --> NET[(providers)]
  HOST --> PROC[(CLI processes)]
  HOST --> CDB[(Cursor databases<br/>read-only)]
  CFG[VS Code settings<br/>SecretStorage<br/>hostBaseUrls] --> HOST
```

- The page renders untrusted text; everything is escaped (`esc()`), and `test/xss.test.js` renders hostile payloads
  in every view, with mutation tests that drop one `esc()` and expect to notice.
- The host treats each message as written by an attacker (`validate.js`): unknown types, wrong types and oversize
  payloads are refused; a session id never becomes a path; saved files stay inside the folder the user picked.
- Program paths and provider addresses never come from a message. Keys never leave the host; errors are redacted.
- The CLIs run without tools, so a transcript that says "run rm -rf" has nothing to run it with. The Claude Code review
  and its verification (0.8.13) have tools that only read, and only their own temp folder.
- When the user picks a Cursor Agent transcript, the host reads that chat's command output, and from the IDE's
  database each edited file before and after (0.1.127), from Cursor's own databases (`cursor-db.js`): the CLI's
  `store.db` or the IDE's `state.vscdb`. Both are opened read-only and closed
  at once. The lookup uses the transcript file's id. An encryption key in the CLI database's `meta` is not read
  further, logged or copied. Without `node:sqlite` (VS Code on Node before 22.13), or with no database, the import
  continues and the test runs keep `output_missing`.

Details: RA §14.

---

## 8. Build, tests, CI and release

```mermaid
flowchart LR
  SRC[src/webview/*.js] -->|npm run build<br/>esbuild| APPJS[media/app.js]
  HSRC[src/hook/*.js] -->|npm run build<br/>esbuild| HOOKJS["media/cursor-hook.js<br/>media/claude-hook.js"]
  HOOKJS --> BP[scripts/build-plugin.js<br/>with the Starter rules]
  BP --> CPL["cursor-plugin/<br/>.cursor-plugin/marketplace.json"]
  BP --> CLP["claude-plugin/<br/>.claude-plugin/marketplace.json"]
  CLP -.->|"/plugin marketplace add<br/>from this repository"| CCU[Claude Code]
  CPL -.->|"linked by hand<br/>into ~/.cursor/plugins/local"| CUU[Cursor]
  subgraph Checks["All must pass before a commit"]
    T1[npm test]
    T2[npm run lint]
    T3[npm run format:check]
    T4[npm run typecheck]
    T5[npm run build:check]
    T6[npm run check:vsix]
  end
  PR[Pull request] --> CI[ci.yml<br/>ubuntu · windows · macos<br/>checks + integration tests]
  CI --> VSIX[.vsix artifact<br/>owner installs and checks]
  VSIX --> MERGE[merge to main]
  MERGE --> TAG[tag vX.Y.Z]
  TAG --> REL[release.yml<br/>tag = version, CHANGELOG section,<br/>checks, package]
  REL --> GH[GitHub release]
  REL --> MP[VS Code Marketplace]
  REL --> OV[Open VSX]
  REL --> NPM[npm: sessionlens-cli]
```

- **Unit and DOM tests** (`node --test`): the shared core runs in Node directly; the panel runs in jsdom with a
  fake `vscode`; the real ESLint and tree-sitter engines run in Node too.
- **Snapshots** (`test/__snapshots__`): rendered views, the rule book, profile details, lint output, calibration.
  They change only on purpose, in a commit of their own (`SL_UPDATE_SNAPSHOTS=1`).
- **Integration tests** (`npm run test:integration`): a real VS Code — activation, commands, view order, migrations
  on old data, a session tab, refusals of `validate.js`.
- **Packaging:** `check:vsix` compares the files `vsce` would package with an allow-list; sources, tests and docs
  stay out.
- No runtime dependencies: the bundles are vendored (Ruff too, §6.5), the host uses only Node and VS Code APIs.

The test suite in detail (harnesses, what each file checks, how to update each snapshot, how to add a test) is in
[`TESTING.md`](TESTING.md).

---

## 9. How to extend

| To add | Touch | Guarded by |
|---|---|---|
| A check | `checks.js` entry → detector (`lens.js` regex, a `*_RULE_MAP`, `spec.js` or `ai.js`) → rule text in `i18n.js` → profile lists → readme table | `rules-consistency.test.js`, `supersedes.test.js`, `rule-mapping.test.js`, snapshots (RA §12) |
| An engine rule | the engine's `RULE_MAP`; `SAME_AS_REGEX` if it reports under a `SUPERSEDES` name | `supersedes.test.js` fails until the kind is decided |
| A profile | `PROFILES` in `lens.js` (+ `VISIBLE`), test extraction in `spec.js`, `profile_desc_*` in `i18n.js`, issue template list | `profile-info.test.js`, `issue-template.test.js`, snapshots |
| An engine | `ENGINES`, `ENGINE_FILES` and a rule map in `lint.js`; `ENGINE_SCRIPTS` in `extension.js`; `check:vsix` allow-list | `lazy-engines.test.js` |
| A message type | a row in `VALIDATORS` (`validate.js`) and a handler in `wireMessages` | `validate.test.js`, `trust-boundary.test.js` |
| A provider | `LensAI.PROVIDERS` (request shape in `ai.js`), keys and base URL handling follow from its flags | `providers.test.js`, `ai-transport.test.js` |
| A setting | `package.json` + `package.nls.json`, `CONFIG_SETTINGS` in `extension.js` (a path to a CLI: `CLI_SETTINGS`, a machine setting the page cannot write), the ⚙ tab in `src/webview/settings.js` (then `npm run build`) | `vscode-integration.test.js` |

Rules of the house (CLAUDE.md): one topic per pull request; a CHANGELOG line and a patch version for anything a
user can notice; snapshots updated only on purpose; no new runtime dependencies without a written reason; local
notes stay in `local/`, out of git and of the `.vsix`. A patch version changes `package.json` and
`Lens.ANALYSIS_VERSION` in `lens.js` together (`reanalyze-after-update.test.js` keeps them equal), so every stored
session is analyzed again after the update (§6.3).

---

## 10. Known limits

- **Regex checks are heuristics.** They read what the transcript shows; calibration exists because some will be
  wrong for a given team.
- **No engine** for qa-mobile and qa-generic, nor for qa-api's files other than `.py` (its Python files use the Python engine since 0.1.129: `lint_language` / `lint_ext` on the profile, `Lens.lintLanguage`); Kotlin files in qa-java get regex checks only.
- **Fragments.** A file first seen as an edit fragment, with no `toolUseResult`, cannot be compared: deletions and
  loosened configs in it are not reported.
- **Stored sessions** keep the events they were imported with: findings that need `prev_content` or a Codex
  `delete` event, a Codex 0.155+ session's file changes (0.1.121), and the 0.1.122 import's changes (a list-only
  command is not a run, a Codex move, a weakened assertion's message) and the 0.1.124 one (a path in the home folder
  from `~`) and the 0.1.125 one (a Cursor session's MCP calls by server) appear only after the transcript is imported
  again (**Import again** in the session's tab, since 0.1.114; `Lens.needsReimport` offers it where a new import
  differs, `IMPORT_GEN` 15: a Cursor session with a test run of unknown result is offered it once, and with no output
  kept it asks for the file, since the database is read when the file is picked; since 0.1.139 also a Claude Code
  session with steps from Claude Code's copies of a request, whose shell left its folder, or whose commands changed files). A session whose transcript was too long
  to keep has no agent in its summary until then ("Unknown agent" in the Sessions tree).
- **The model review** depends on the provider and the prompt; its precision is shown, never used to switch it off.
- **Secret masking works by pattern** (`Lens.redactSecrets`): a secret of an unusual shape can still reach a
  model or an export.
- **Cursor Agent JSONL keeps no command output.** Output is recovered only when the file is picked in the panel and
  Cursor's database can be read (`node:sqlite`, Node 22.13 or newer). A file that is dropped or pasted has no output
  and keeps absolute paths (from `~` in the home folder since 0.1.124). Without a parsed red run, `fix_after_fail_without_triage` does not fire, and
  `test_deleted`, `product_code_edited`, `snapshot_overwritten` and `config_weakened` stay medium, also when a red run
  is followed by a run with no output (0.1.123). A Cloud Agent run
  leaves no local file. Older Composer transcripts are a different schema and are not imported. The folder-name rule
  is not checked on Windows. Files in `terminals/` and `agent-tools/` are not a source of output: they do not name
  the call they belong to.
- **A claim after a run with `output_missing` is not reported.** The result is unknown. A run whose output is present
  but not understood still counts as no run, as it does for Claude Code and Codex.
- **English UI only** (decided in 0.1.110); Russian stays only in the recognition patterns.
