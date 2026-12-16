# 0085_02_unwire-claude-run-telemetry

## Why

Epic 0085 removes ptp's telemetry capability.  The Claude-side run pipeline (`ptp-run-at-model`, `ptp-full-apply`, its workflow and the apply and review agents) still cites `ptp-telemetry`, so those citations must go before the telemetry skills can be deleted.

## Context

Part of splitting `0085_00_remove-telemetry` into slices `0085_01_token-baseline-drop-telemetry`, `0085_02_unwire-claude-run-telemetry`, `0085_03_unwire-codex-and-fanout-telemetry`, `0085_04_remove-telemetry-config-and-workspace-exception`, `0085_05_delete-telemetry-commands-skills-scripts`, `0085_06_docs-and-version-0-21-0`. This slice depends on: none.

## What Changes

- `skills/ptp-run-at-model/SKILL.md`: remove the telemetry auto-start preamble, the command bracket open and close, the ledger open and close, the *Telemetry: bracketing the main run* section, and the telemetry hard rules.  The never-write-a-Claude-Code-setting rule loses its `/ptp:telemetry setup` exception.

- `skills/ptp-run-at-model/references/scout-prestep.md`: remove the Telemetry section and the bracket and ledger anchors of the pre-step slot.

- `skills/ptp-full-apply/SKILL.md`: remove the `telemetry` input row, the second launch form and the *Telemetry: the launcher owns the gate and the append* section.

- `workflows/ptp-full-apply.js`: remove the `telemetry` arg, `nowIso`, `mintRunId`, `telemetryNote`, every timing branch and the `timings` record field.  Reword the fix-count schema comment.

- `agents/ptp-apply.md`, `agents/ptp-review.md`: remove the optional telemetry run id input.

- No version bump.  `0085_06` owns it.

## Capabilities

- `run-at-model`: the setting-write exception and the auto-start preamble requirement are removed.  The Superpowers check no longer names `telemetry.mode`.

- `full-apply-review-target`: the escalation timing requirement is removed.  Four requirements drop their `telemetry` arg, gating and `timings` wording.

## Impact

- `telemetry.mode` is off by default and in this repo, so every live prompt and relay is unchanged.

- An old resume launch that still passes `telemetry: true` is ignored.

- `ptp-telemetry`'s write-point prose goes stale and inert until `0085_05` deletes it.

## Build state

GREEN
