The spec deltas own the rules; this file names placement, literals and interfaces.

## Decisions

- **Word budget.** `skills/ptp-run-at-model/SKILL.md` gains exactly one bullet. It is indented like part (h) and sits after (h)'s second variant, before "The spawn is **foreground**" (`:285-287`):
  `- (i) **(optional)** a scout map, carried in both branches: `references/scout-prestep.md`.`
  At 11 words it takes the body from 9968 to 9979 of 10000 (`scripts/check-prompt-budgets.js:31`). Parts (a) to (h), the `main=codex` section and the audit table stay byte-identical.
- **`references/scout-prestep.md`** opens with a `> Loaded from skills/ptp-run-at-model/SKILL.md when:` line, like `references/codex-model-token.md`. It has four sections:
  1. `## Part (i) — the scout map hand-down`. It gives the emitted block's header `Scout map — INDEX, NOT EVIDENCE` and its rules verbatim. The spec delta owns what those rules say. The block goes inline in `$WORK_PROMPT` under `main=codex`, and applies under either `tdd-plugin` value.
  2. `## Brainstorm scout pre-step`. Outer session only, after the step-4 command-bracket open and before the main-run ledger open. The steps:
     - resolve `models.brainstorm-scout`;
     - run a foreground spawn of `subagent_type: ptp:ptp-brainstorm-scout` with the effort directive;
     - write the map to an OS temp file outside the workspace;
     - run `node scripts/ptp-scout-map-check.js <file>`, named relative to the ptp checkout as `/ptp:plan` names its linter;
     - on failure, emit the single line `scout map omitted: <reason>`.

     A multi-run caller may hand one checked map to several runs. 0084_05 inserts its cache pointer before the spawn.
  3. `## Spawn-site audit verdict`. `sonnet.medium` is admissible, because the main run re-verifies the map (`SKILL.md:116-119`). The scout is a new site, not a downgrade, and the nil result for existing sites stands.
  4. `## Telemetry`. The §3.3 row, with label `scout:<id>` and the phase taken from the command. It reuses step 4's single `telemetry.mode` resolution.
- **Agent** `agents/ptp-brainstorm-scout.md`:
  - frontmatter: `name: ptp-brainstorm-scout`, a description of 10-25 words, and `tools: Read, Glob, Grep`;
  - body: at most 1500 words, with `## Inputs`, `## Task` and `## Return`;
  - Task restates the bounded-search and index-only rules, naming `ptp-brainstorming` as owner;
  - each map line has the form `- <kind>: <what> — <path>:<line>`, where `<kind>` is one of `entry`, `owner`, `state`, `caller`, `consumer`, `alt-path`, `permission` or `similar`.
- **`scripts/ptp-scout-map-check.js <map-file>`**:
  - plain Node with zero dependencies;
  - prints `{ ok, lines, words, problems }`;
  - problem codes: `empty`, `too-many-lines`, `too-many-words`, `uncited-line`, `conclusion` and `sentinel-not-alone`;
  - citation regex: `[\w./\\:-]+:\d+`, and citations are stripped before the conclusion-word scan;
  - exit 2 prints a one-line stderr.
- **Harness `file` field.** In `evaluateFixture` (`scripts/ptp-skill-behavior-tests.js:168`), `file` must match `^references/[^/\\]+\.md$` and resolve inside the skill directory. Its text replaces the `SKILL.md` body for that one assertion.
- **Config** (`skills/ptp-config/SKILL.md`):
  - a registry entry after `models.apply-review` (`:272`), with label "Claude model for the brainstorm scout";
  - the entry count in words, and the menu renumbered after item 29;
  - the `models` parent-shape bullet (`:468`) and the string-kind bullet (`:708`) widened to every `models.*` entry;
  - a selection statement naming the pre-step as the reader.

  Count and numbering follow the registry as it stands at apply time, because 0084_04 adds a key too.
- **README** config row: ``| `models.brainstorm-scout` | model token | `sonnet.medium` | Claude model for the brainstorm scout agent (rule: `skills/ptp-run-at-model/references/scout-prestep.md`). |``
- **Telemetry** (`skills/ptp-telemetry/references/3-the-ledger-record.md`):
  - §3.3 gains ``| The outer-session brainstorm scout spawn (`ptp-run-at-model` pre-step) | `subagent` | `claude` |``;
  - §3.4 gains the brainstorm scout rows `map check passed` → `completed` and `check failed / spawn error / no result` → `refused`.

## Interfaces

**`tests/cli/scout-map-check.json`** runs with `"script": "scripts/ptp-scout-map-check.js"` and `argv: ["map.md"]`:

| Case | Exit | Expect |
|---|---|---|
| `valid-map` (3 cited lines) | 0 | `ok: true` |
| `sentinel-only` | 0 | `ok: true` |
| `crlf-and-blank-lines` | 0 | `lines: 2` |
| `conclusion-word-inside-path` (`src/should-x.js:3`) | 0 | `ok: true` |
| `windows-path` (`C:\a\b.js:7`) | 0 | `ok: true` |
| `sixty-one-lines` | 1 | `problems: ["too-many-lines"]` |
| `over-word-ceiling` | 1 | `problems: ["too-many-words"]` |
| `uncited-line` | 1 | `problems: ["uncited-line"]` |
| `conclusion-line` | 1 | `problems: ["conclusion"]` |
| `sentinel-with-others` | 1 | `problems: ["sentinel-not-alone"]` |
| `empty-file` | 1 | `problems: ["empty"]` |
| `missing-file` | 2 | `stdoutEmpty: true` |

**`skills/ptp-run-at-model/behavior-tests.md`**:
- On `SKILL.md`: it requires the pointer, plus an `ordered` assertion that runs (h), then (i), then `The spawn is \*\*foreground\*\*`.
- With `"file": "references/scout-prestep.md"`: it requires `Scout map — INDEX, NOT EVIDENCE`, `never cite a map line`, `re-scan`, `ptp-scout-map-check`, `models\.brainstorm-scout`, `sonnet\.medium`, `byte-identical`, `\$WORK_PROMPT` and `outer session`, and forbids `codex\.brainstorm-scout`.
- Three four-label pressure sections:
  - the capsule cites a map line;
  - a map gap is read as "no impact";
  - an over-cap map is handed down.

**Release.** If `plugin.json` reads `0.19.0`, set both manifests to `0.20.0` and add a `| **0.20.0** |` row above 0.19.0. Otherwise add a "(0084_03)" sentence to the current row.
