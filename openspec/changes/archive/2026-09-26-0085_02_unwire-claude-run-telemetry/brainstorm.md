# Brainstorm — 0085_02_unwire-claude-run-telemetry

## Problem

Epic 0085 removes ptp's telemetry capability.  Before the telemetry skills can be deleted, the Claude-side pipeline must stop citing them.

That pipeline is one closed loop.  `ptp-run-at-model` brackets every main run with telemetry writes.  `ptp-full-apply` resolves `telemetry.mode` and launches the workflow with a `telemetry` arg.  The workflow mints run ids and hands them to the `ptp-apply` and `ptp-review` agents.

## Decision

Delete the Claude-side wiring outright, in one slice, with no compatibility shim.

- `ptp-run-at-model`: drop the auto-start preamble, the command bracket open and close, the ledger open and close, the *Telemetry: bracketing the main run* section, and the three telemetry hard rules.  The never-write-a-setting rule loses its `/ptp:telemetry setup` exception and so has no exception.

- `references/scout-prestep.md`: drop the Telemetry section and re-anchor the pre-step slot to "after step 4, before step 5".

- `ptp-full-apply`: drop the `telemetry` input row, collapse the two launch forms to one, and delete the *launcher owns the gate* section.

- `workflows/ptp-full-apply.js`: drop the `telemetry` arg, `nowIso`, `mintRunId`, `telemetryNote`, every timing branch and the `timings` field.  Reword the fix-count comment so it no longer says "telemetry".

- Agents: drop the optional telemetry run id input.

- Specs: edit the `run-at-model` and `full-apply-review-target` requirements that name telemetry.

## Alternatives weighed

- **Keep `telemetry` as an ignored workflow arg.**  Rejected.  The workflow already ignores unknown args, so an old resume launch that still passes `telemetry: true` behaves the same with no code for it.

- **Wait and do this inside the deletion slice.**  Rejected.  The skill, workflow and agents change together, and splitting them from the deletions keeps each review small.

## Assumptions

- `telemetry.mode` is off by default and in this repo, so every live path stays GREEN.  The off path is already the behavior after this change.

- `ptp-telemetry` still exists after this slice.  Its write-point prose goes stale and inert until `0085_05` deletes it.

- Other specs that mention the workflow's `telemetry` arg or the agent's run-id protocol (`fast-mode`, `review-severity`) are out of this slice's scope.  The later spec and docs slices own them.

- An old run journal resumed with `telemetry: true` in `args` is harmless.  The script no longer reads that property.
