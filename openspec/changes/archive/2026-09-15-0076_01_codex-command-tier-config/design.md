# Design — Codex per-command-tier config keys

## Decisions

**Key shape.** The keys nest under the existing `codex` parent, one object per tier:

```json
{ "codex": {
    "mechanical": { "model": "<string>", "reasoningEffort": "minimal|low|medium|high" },
    "judgment":   { "model": "<string>", "reasoningEffort": "minimal|low|medium|high" }
} }
```

**Relationship to the flat pair.** `codex.model` and `codex.reasoningEffort` stay defined and unchanged.  The read-only reviewer flag-append rule still consumes them, and that rule is fenced out of this epic.  The tier keys are the new source only for the `main=codex` command-dispatch direction, which a later slice re-points.

**Resolve-only.** No ptp code reads the tier keys yet.  `0076_02_run-at-model-codex-tier-consume` is named as the first consumer, mirroring how `review.minSeverity` shipped resolve-only.

**Tier semantics.** `mechanical` serves the `sonnet.medium` command family (archive, archive-force, master, deploy); `judgment` serves the `opus.high` family (analyze, brainstorm, plan, plan-multiple, prd, review).  The classification carries over unchanged from `ptp-run-at-model`'s Claude table.  The command→tier lookup and its dispatch wiring belong to `0076_02`; this slice states only what each tier is for, because the key's meaning requires it.

**Non-goal.** The `/ptp:config` editor registry is not extended, so the keys are hand-editable now, matching the resolvable-but-not-editor-listed precedent of `tdd` and `deploy.*`.

## Alternatives

- **Flat compound keys** (`codex.mechanicalModel`, `codex.judgmentReasoningEffort`).  Rejected: nested objects match the existing `codex` parent shape and keep each tier's model+effort as one unit, so `0076_02` reads a tier as a pair.
- **A single tier map** keyed by tier name, like `backlog.statusOptions`.  Rejected: the tier set is a fixed closed pair, so a map adds machinery without buying extension.
- **Rename/reuse the flat pair** as the tier source and drop `codex.model`.  Rejected: the reviewer consumes the flat pair and is out of scope, so dropping it would break the reviewer.

## Invariants

Each of the four keys resolves independently over the layers `ptp-workspace` owns, with the same forgiving-reader posture the flat pair uses:

- `*.model` is valid only as a non-empty string; any missing file, missing key, unparseable JSON, wrong type, or empty string leaves the prior layer's value, ultimately **unset**.
- `*.reasoningEffort` is valid only when exactly one of `minimal|low|medium|high`; any out-of-set value leaves the prior value, ultimately **unset**.
- A later layer's invalid value never clears an earlier layer's valid value.  Resolution never throws and never STOPs over a config typo.
- A tier's model and effort resolve independently, and the two tiers resolve independently of each other and of the flat pair.
