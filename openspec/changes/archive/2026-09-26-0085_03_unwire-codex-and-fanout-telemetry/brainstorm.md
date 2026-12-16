# Brainstorm — 0085_03 unwire Codex and fan-out telemetry

## Problem

Two contracts carry a relaxation that exists only for telemetry.

`ptp-codex-mode` lets `codex exec` append `-c otel.*` arguments when `telemetry.mode` is `on` and a consent record exists.  It also has a section that brackets each read-only Codex window with ledger rows.

`ptp-parallel-fanout` gives condition 1 one closed exception for writes into the shared `ptp-telemetry` store.  Three callers repeat that exception: `commands/plan-multiple.md`, `commands/brainstorm-decompose.md` and `skills/ptp-full/SKILL.md`.

Telemetry is off by default and in this repo, so none of this text changes behaviour today.  It only keeps citing a skill that 0085_05 deletes.

## Decision

Delete the telemetry text outright and leave the remaining rule as the whole rule.

- The `codex exec` line is always `codex exec -s read-only -m <model> -c model_reasoning_effort=<effort> -`.  No other `-c` argument is allowed.

- Condition 1 has no exception.  Any write outside a member's own subtree fails it.

- The small `ptp-telemetry` / `telemetry.mode` mentions in `ptp-parallel-fanout`'s config and batching text go too, since this slice owns that file.

- The spec deltas cover `codex-mode` and `parallel-fanout`.  They also cover the three caller specs that restate the exception (`plan-multiple`, `full-plan`, `brainstorm-decompose`).  Otherwise those specs would keep an exception the skill no longer has.

## Alternatives

- **Keep a neutral "closed exception" slot with no store in it.**  Rejected.  An empty exception is dead text, and the contract already says adding a store needs an amendment.

- **Leave the specs to 0085_05.**  Rejected.  The specs describe the files this slice edits, so they should change with them.

## Assumptions

- The "Orthogonality note" in `ptp-codex-mode` stays.  Its opening "This rule" is reworded to name the canonical read-only invocation rule, because the paragraph above it is deleted.

- The `openspec/specs/` edits land through deltas at archive time.  No spec here is emptied, so the archive CLI's empty-spec bug does not apply.

- `ptp-run-at-model`'s write-capable Codex site has no `otel` text (grep finds none), so nothing there dangles.

- No version bump.  0085_06 owns it.
