<!-- materialized from prompt.md by /ptp:full -->
# Prompt

## Understanding

Remove ptp's telemetry capability from the plugin in one change, on its own branch, without committing. The request was: "remove all telemetry related skills and commands". It is read as the whole capability, not only the 16 skill and command files, because those cannot be deleted cleanly alone: other skills, an agent pair and a workflow cite the telemetry skill by name, and `/ptp:config` would still offer keys whose consumer is gone.

Scope of the removal:

- **Commands (8):** `commands/telemetry.md` (the `/ptp:telemetry` router) and `telemetry-analyze.md`, `telemetry-export.md`, `telemetry-report.md`, `telemetry-setup.md`, `telemetry-start.md`, `telemetry-status.md`, `telemetry-stop.md`.
- **Skills (8):** `skills/ptp-telemetry/` (its SKILL.md plus 22 reference files) and `skills/ptp-telemetry-analyze/`, `-export/`, `-report/`, `-setup/`, `-start/`, `-status/`, `-stop/`. Together with the commands that is about 51,800 words.
- **Scripts (2):** `scripts/ptp-otel-sink.js` (the OTLP receiver) and `scripts/ptp-telemetry-analyze.js`. No test fixture references them.
- **Registrations:** the 8 telemetry rows in the `skills/ptp/SKILL.md` router table; README places (Node prerequisite line, config example, the four `telemetry.*` config rows, the Telemetry section, the skills list, the command map); the guard-exempt list in `skills/ptp-branch-guard/SKILL.md`; `skills/ptp-change-selector/SKILL.md` mentions of `telemetry report` as a selector consumer.
- **Telemetry wiring in non-telemetry files:** `skills/ptp-run-at-model/SKILL.md` (auto-start preamble, command bracket, ledger open/close, the "Telemetry: bracketing the main run" section, related hard rules) and `references/scout-prestep.md`; `skills/ptp-full-apply/SKILL.md` and `workflows/ptp-full-apply.js` (the telemetry arg and every telemetry branch); `agents/ptp-apply.md` and `agents/ptp-review.md` (the optional telemetry run id input); `skills/ptp-codex-mode/SKILL.md` (the `-c otel.*` relaxation); `skills/ptp-parallel-fanout/SKILL.md` (the shared-store concurrency exception); `skills/ptp-config/SKILL.md` (the four `telemetry.*` registry entries, menu items, validation paragraphs); `skills/ptp-workspace/SKILL.md` and its behavior-tests (the `openspec/telemetry` repo-root exception); and smaller mentions in `ptp-workflow-cache-heal`, `ptp-backlog-continue`, `ptp-review-loop` and its `review-cycle-tally` reference, `ptp-github-projects-gh`, `ptp-full`, `commands/plan-multiple.md`, `commands/brainstorm-decompose.md`, `skills/ptp-brainstorming/pressure-tests.md` (scenarios that cite telemetry files, re-targeted to another concrete file) and a comment in `scripts/ptp-compact-lint.js`.
- **Config:** the `telemetry.*` keys leave the config registry; the `telemetry` block leaves the repo's own `.claude/ptp/config.json`; the `scripts/ptp-resolve-workspace.js` self-tests that use `telemetry.*` keys only as example fixtures are re-keyed to a surviving key.
- **Specs (local, `openspec/` is gitignored):** `openspec/specs/telemetry/` is deleted by hand (the archive CLI cannot retire a spec through an empty REMOVED delta), and telemetry requirements are edited out of the other specs that mention them (about 19, including config, run-at-model, full-apply-review-target, parallel-fanout, codex-mode, workspace, plugin-docs, review-cycle-tally, prompt-compaction, change-selector, fast-mode, compactness-linter).
- **Versioning:** bump `.claude-plugin/plugin.json` and `marketplace.json` from 0.20.0 to 0.21.0 (removal of a public command surface, minor bump as 0.19.0 did for the `/ptp:prd*` removal) and add a README changelog row, per the repo CLAUDE.md.

Behavior for every non-telemetry path stays byte-identical, since `telemetry.mode` is already off by default and in this repo's own config. The only user-visible changes are the disappearance of the `/ptp:telemetry*` commands and the `telemetry.*` config entries.

## Assumptions

- Scope is wide removal (the whole capability and its wiring), because narrow removal of only the 16 files would leave dangling cross-references that the compact linter and behavior tests flag, and would keep most of the dead prose.
- The token-baseline tool stays but loses its telemetry half: `scripts/ptp-token-baseline.js` keeps its word-corpus side and its telemetry aggregation and `telemetry.root` resolution are removed or reduced to the already-specified `pending` status. Frozen `baselines/*.json` records are untouched. Side effect to note: after removal ptp has no in-repo measurement of tokens or run time, only word counts, so future skill-size decisions lose their measurement source.
- The on-disk `openspec/telemetry/` store (including the gitignored credential file) and any `.claude/settings.local.json` env block written by a past `telemetry setup` are left alone, as untracked user data.
- The Codex telemetry consent wiring (repository-scoped `codex exec -c otel.*` in `ptp-codex-mode`) is removed with the rest, since it only activates under `telemetry.mode=on`.
- The telemetry spec is deleted outright, as epic 0083 did for the three `prd` specs, rather than left with a REMOVED note.
- The intended branch is its own epic branch cut from master after epic 0084 lands. The current branch, `0084_00_brainstorm-decision-quality`, holds uncommitted 0084 work, including telemetry additions in `skills/ptp-telemetry/references/3-the-ledger-record.md` and `scout-prestep.md`. This prompt was written while on that branch because the branch guard is a no-op on any feature branch; the removal itself should not be layered onto 0084.
- Nothing is committed without an explicit request.

## Source

Captured via /ptp:prompt-write from a /ptp:prompt conversation on 2026-09-26.
