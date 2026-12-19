## Why

ptp still tells its spawns how hard to think through prompt text, but the Agent tool and the Workflow `agent()` call now both take an `effort` value.

The repo also has no CI, and nothing checks that the two manifests and the README changelog agree on the release version.

## What Changes

- The `ptp-run-at-model` Claude spawn and its scout spawn pass the resolved effort as the Agent tool's `effort` parameter.  The prompt keeps one short line, `Work at **<effort>** effort.`, and loses the deliberation sentence.
- `workflows/ptp-full-apply.js` passes `effort` at its apply, review and escalated review `agent()` calls.  `effortDirective()` returns only the effort line.  An unknown apply effort becomes `high`.
- The effort-to-sentence table stays in `skills/ptp-run-at-model/SKILL.md` for in-run use only, because the inline review fix spawns nothing.
- Skill and command text that says effort is never an Agent parameter is reworded.  The `main=codex` direction does not change.
- New `scripts/check-version-consistency.js`, with a `--self-test`, fails when `plugin.json` and `marketplace.json` disagree or the README changelog has no row for that version.  `scripts/ptp-test.js` runs both as steps.
- New `.github/workflows/ptp-test.yml` runs `node scripts/ptp-test.js` on pull requests to `master` and pushes to `master`.  It only reports.  Making it required is a branch-protection setting outside the repo.
- Five shouted lines in `commands/` are calmed with the same meaning.
- Version 0.49.0 becomes 0.50.0, with one README changelog row.

## Capabilities

### New Capabilities

- `release-checks`: the version consistency step and the report-only CI workflow.

### Modified Capabilities

- `run-at-model`: effort is the Agent tool's `effort` parameter, and the prompt-directive requirement is removed.
- `fast-mode`: the fast-mode note changes neither the `model` nor the `effort` passed to `agent()`.
- `full-apply-review-target`: each `agent()` call carries its effort natively.

## Impact

- Edited: `skills/ptp-run-at-model/SKILL.md`, `skills/ptp-run-at-model/references/scout-prestep.md`, `workflows/ptp-full-apply.js`, `skills/ptp-parallel-fanout/SKILL.md`, `skills/ptp-full-apply/SKILL.md`, `skills/ptp-full/SKILL.md`, `commands/plan-multiple.md`, `scripts/ptp-test.js`, five `commands/*.md` files, `README.md`, both manifests.
- `prompt-budgets` already fails on master in two backlog commands, so CI reports red until that is fixed separately.

## Build state

GREEN
