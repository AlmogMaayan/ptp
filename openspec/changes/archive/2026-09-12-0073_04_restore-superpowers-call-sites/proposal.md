# restore superpowers call sites

## Why

Epic 0073 lets ptp run its brainstorm/plan/apply/review/analyze discipline on the external Superpowers
plugin again, selected by config. The directive that carries the choice (`0073_03`) has no consumer
until the 36 `superpowers:*` invocations that commit `205cfe4` removed are restored as directive-gated
branches in their 18 caller files.

## What Changes

- Restore all 36 `superpowers:<x>` invocations across the 18 callers `205cfe4` removed —
  `agents/ptp-apply.md`, `agents/ptp-review.md`, 13 `commands/*.md`, and 3 caller skills
  (`ptp-analyze`, `ptp-brainstorm-full`, `ptp-review-loop`) — each as a **branch**: `superpowers:<x>`
  when the spawn-prompt skill-set directive names `tdd-plugin=superpowers`, the existing `ptp-<x>`
  under `tdd-plugin=ptp` or an absent directive. Grounded per file in `git diff 205cfe4^ 205cfe4`.
- Each restored line carries the literal `tdd-plugin=superpowers` marker beside its token, so the site
  is self-documenting and greppable.
- The seven `ptp-*` replacement skills are **not** edited; their behavior-test guard keeps passing.
- Makes `0073_03` GREEN — it is the first consumer of the directive `0073_03` emits.

## Capabilities

- **Modified Capabilities**: `superpowers-migration`: the "No active runtime surface invokes a
  Superpowers skill" requirement is narrowed to admit the restored, directive-gated branch lines under
  `tdd-plugin=superpowers`; the default (`ptp`) environment is unchanged. The broader two-environment
  policy rewrite (the other requirements in the original request §7) is `0073_07`'s.

## Impact

- Prose-only edits to 18 caller `.md` files; no executable code changes. The restored **writing**
  `superpowers` arms point at Superpowers' own default output paths / commit / gate behavior until
  `0073_05` redirects them; the **review-family** arms produce no committed output and their
  no-commit/no-gate posture is already discharged by the carried `0073_03` directive (so `0073_05`
  adds no override for them) — coherent and shippable as-is.

## Context

Part of splitting the TDD-plugin-superpowers-switch request into epic 0073's slices
`0073_01_tdd-plugin-config-key`, `0073_02_superpowers-presence-hard-stop`,
`0073_03_skill-set-directive-emission`, `0073_04_restore-superpowers-call-sites`,
`0073_05_superpowers-output-redirection-autonomy`, `0073_06_codex-main-superpowers-support`,
`0073_07_spec-policy-rewrite-and-version`. This slice depends on `0073_01_tdd-plugin-config-key` and
`0073_03_skill-set-directive-emission`.

## Build state

GREEN
