# 0079_03_backlog-continue-phase-apply

## Why

Slice `0079_01` added the `planned` status and its two outgoing settle rows — `planned → in-review`
and `planned → blocked` — naming `/ptp:backlog-continue` their performer, but no shipped path leaves
`planned`. Sibling `0079_02` makes `/ptp:backlog-run phase:plan` land epics on `planned`; this slice
makes `/ptp:backlog-continue` settle them, completing the split lifecycle
`ready` → `planned` → `in-review` → `done`.

## What Changes

- **A new `phase:apply` mode selector** joins `/ptp:backlog-continue`, reusing `ptp-run-at-model`'s
  `fast:` grammar **by reference**. Body enum is exactly `{apply}`; an out-of-enum body refuses like
  `count:0`; the token persists nothing and is recognized rather than caught by the token-only refusal.
- **Invocation classification widens to three modes** — bare, issue-text, apply-mode — leaving the
  bare/issue-text classification unchanged when no `phase:` token is present.
- **`phase:apply` accepts accompanying issue text**, carried **verbatim as a pass-through brief** to
  every applied slice's apply work; it does not scope, filter, or reorder which slices run. Bare
  `phase:apply` is the pure-resume case; residue that is solely token-shaped refuses by the existing
  token-only rule.
- **Apply mode's candidate class is `planned`** (non-empty `changeEpics`), partitioned from the
  bare/issue-text flows' `blocked`/`in-review`. Selection takes the head of `ptp-backlog`'s canonical
  order with no multiplicity refusal, as the `in-review` path resolves; zero candidates refuse.
- **Apply mode drives `/ptp:full-apply` once per prefix** in `changeEpics` (array order), over each
  prefix's folders in ascending story order under the bound workspace root.
  `/ptp:full-apply` owns per-slice apply, review-full, and
  `codex.mode`; the command invokes `/ptp:review-full` nowhere directly and stays unwrapped, so the
  Workflow is level 1.
- **All-or-nothing convergence** (every slice of every prefix in `ptp-full-apply`'s `processed`
  bucket) writes `planned → in-review` in one write group; a halt writes `planned → blocked` with a
  terminal-state `notes` line. Partial/`unresolved-commit` handling reuses the existing partial-resume
  contract with `planned` as the source status.
- **A later bare `/ptp:backlog-continue` still takes `in-review → done`** — unchanged.

## Build state

GREEN

## Impact

- **Skills:** `skills/ptp-backlog-continue/SKILL.md`. **Commands:** `commands/backlog-continue.md`.
- **Specs:** `backlog-continue`.
- **Docs/manifests:** `README.md`; `.claude-plugin/plugin.json` and
  `.claude-plugin/marketplace.json` version bump.
- **Depends on** `0079_01_backlog-planned-status` (the `planned` status and its
  `planned → in-review` / `planned → blocked` rows). **Functionally independent** of sibling
  `0079_02_backlog-run-phase-token`, and the two share the epic's one version `0.16.1`, set idempotently
  (task 6.1).

## Context

Part of splitting `0079_01_backlog-run-phase-plan-token` (add a per-invocation `phase:{phase}` token to `/ptp:backlog-run` and a matching `phase:apply` mode to `/ptp:backlog-continue`) into slices `0079_01_backlog-planned-status`, `0079_02_backlog-run-phase-token`, `0079_03_backlog-continue-phase-apply`.
