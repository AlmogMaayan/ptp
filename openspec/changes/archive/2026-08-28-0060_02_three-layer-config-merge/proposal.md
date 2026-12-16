# Add the workspace config layer to the layered config reader

## Why

`0060_01_workspace-root-resolver` gives one repo several workspace roots, but every ptp reader still
resolves configuration from exactly two files, so a workspace cannot carry a setting of its own. The
two-file enumeration is copied into 12 skills, 7 commands, 8 spec files, the README layer table, and
three executable readers, so adding a layer without a single owner means 30+ independent edits now and
again the next time the list moves.

## What Changes

- **`skills/ptp-workspace/SKILL.md` becomes the sole owner** of the layered config contract: the
  ordered layer list (global `~/.claude/ptp/config.json`, repo root `<repo>/.claude/ptp/config.json`,
  workspace root `<workspace>/.claude/ptp/config.json`), the duplicate-path dedupe, the per-key merge,
  the provenance labels `default` / `global` / `project` / `workspace`, and the forgiving posture.
- **`scripts/ptp-resolve-workspace.js`** gains the executable half — an ordered, deduplicated layer
  list and a per-key resolver taking a caller-supplied normalizing validator — plus `--self-test`
  cases, following `scripts/check-prompt-budgets.js`'s existing self-test convention.
- **`scripts/ptp-otel-sink.js`, `scripts/ptp-telemetry-analyze.js`, and `scripts/ptp-token-baseline.js`**
  stop building their own two-entry layer array and consume the shared one, so the shipped code and the
  contract cannot drift.
- **Every restatement is deleted and replaced by a citation** — 12 skills, 7 commands, and the
  README section's merge-rule prose. The README keeps its layer table as a non-normative discovery
  aid and gains its third row, which `ptp-workspace` permits explicitly. `skills/ptp-telemetry/references/1-config-resolution.md` gains the third layer and
  restates that `telemetry.root` stays repo-relative, validated exactly as its §1.1 does today.
- **Spec deltas**: new `workspace` requirements for the contract; the layered-resolution requirements
  in `agent-roles`, `codex-mode`, `config`, `deploy`, `parallel-fanout`, `review-loop`,
  `review-severity`, and `telemetry` swap their two-file enumeration for a citation.
- **Pre-existing capability drift is restated as found, not fixed**: `config` states that
  `review.minSeverity` comparison is case-**sensitive** while `review-loop` and `review-severity`
  state it is case-insensitive and canonicalized; and `config` still carries `0040_01`'s superseded
  *resolve-only in this change* paragraph that `review-loop` and `review-severity` contradict. Both
  predate this slice and are unrelated to the layer list, so both are carried over verbatim; fixing
  either is a separate drift change.
- **Out of scope**: the `/ptp:config` write target (slice 03), openspec path anchoring (04), branch
  naming (05), backlog board scoping (06). Slice 03 also owns `skills/ptp-config/SKILL.md:565-566`'s
  "Do not read the other config layer" — an editor collision-check rule naming no layer and no
  precedence — so this slice leaves it untouched and edits only `:202-203`'s reader cross-reference.
  Conversely `skills/ptp-github-projects-gh/SKILL.md`'s two layer walks are **this** slice's sweep, as
  `0060_06`'s own proposal states; `0060_06` cites them and adds only its per-key granularity.

## Success criteria

- With workspace root equal to the git root — every repo today — the resolved value and its reported
  provenance layer are byte-identical to the current two-layer result.
- `skills/ptp-config/SKILL.md` stays STRICT while every reader stays FORGIVING; neither is aligned to
  the other.

## Context

Part of splitting `Introduce a ptp workspace-root concept so one git repo can hold several products,
each with its own openspec folder, config, and backlog board` into slices
`0060_01_workspace-root-resolver`, `0060_02_three-layer-config-merge`,
`0060_03_config-command-workspace-target`, `0060_04_workspace-scoped-openspec-paths`,
`0060_05_workspace-branch-segment`, `0060_06_workspace-scoped-backlog-board`. This slice depends on
`0060_01_workspace-root-resolver`.
