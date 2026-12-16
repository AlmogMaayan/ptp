# brainstorm — 0076_01_codex-command-tier-config

## Problem

Under `roles.main=codex`, every command dispatches the Codex main run at one flat model/effort pair, `codex.model` + `codex.reasoningEffort`.  Under `roles.main=claude`, `ptp-run-at-model` splits commands into two tiers: a mechanical family that resolves `sonnet.medium` and a judgment family that resolves `opus.high`.  Codex has no such tier axis, so a cheap archive and an expensive plan run at the same Codex model and effort.  This slice is the foundation for tier parity: it defines the tier config keys.  It wires no consumer.

## Decision

Add two nested tier objects under the existing `codex` parent, resolved by `ptp-codex-mode` (the owner of all `codex.*` resolution):

- `codex.mechanical.model` (free-form string) and `codex.mechanical.reasoningEffort` (`minimal|low|medium|high`) — the `sonnet.medium` command family.
- `codex.judgment.model` (free-form string) and `codex.judgment.reasoningEffort` (`minimal|low|medium|high`) — the `opus.high` command family.

Each of the four keys resolves independently with the same forgiving-reader posture the flat pair already uses: missing file, missing key, unparseable JSON, wrong type, or out-of-set value leaves the prior layer's value, ultimately unset; never throw, never STOP.  The keys are resolve-only in this slice.  No consumer reads them yet; `ptp-run-at-model`'s `main=codex` dispatch consumes them in slice `0076_02`.

The flat `codex.model` / `codex.reasoningEffort` pair stays defined and unchanged, because the read-only reviewer flag-append rule still consumes it and that rule is scope-fenced out of this epic.

## Alternatives weighed

- Flat per-tier keys (`codex.mechanicalModel`, `codex.judgmentReasoningEffort`, ...).  Rejected: nested objects match the existing `codex` parent shape and keep each tier's model+effort as one unit, so `0076_02` reads a tier as a pair.
- A single tier map keyed by tier name, like `backlog.statusOptions`.  Rejected: the tier set is a fixed closed pair, so a map adds machinery without buying extension.
- Rename/reuse the flat pair as the tier source and drop `codex.model`.  Rejected: the reviewer consumes the flat pair and is out of scope, so dropping it would break the reviewer.

## Assumptions

- Codex model values are free-form strings with no CLI-enforced enum (verified against `codex-cli 0.154.0`); the reasoning-effort vocabulary is exactly `minimal|low|medium|high`.
- The mechanical-vs-judgment command classification carries over unchanged from `ptp-run-at-model`'s existing Claude table; only the assigned values differ.
- `/ptp:config` editor-registry support for the four new keys is out of scope for this slice; they are hand-editable now and forgivingly resolved, matching the resolvable-but-not-editor-listed precedent of `tdd` and `deploy.*`.
