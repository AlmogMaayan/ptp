# review-loop Specification (delta)

This delta adds a `brainstorm` kind to the shared `ptp-review-loop` protocol. It is purely additive — the existing `code` and `artifact` kinds and the iteration-cap requirement are unchanged.

## ADDED Requirements

### Requirement: Review-loop supports a brainstorm kind

The `ptp-review-loop` skill SHALL accept `kind = brainstorm` in addition to `code` and `artifact`,
driving the same review→confirm→fix→verify iteration protocol over a change's `brainstorm.md`. For
`kind = brainstorm` the skill SHALL: (1) require `openspec/changes/<change-id>/` to exist as a caller
precondition, while treating the existence of `brainstorm.md` itself as a Phase-1 Critical finding
handled inside the review pass rather than an abort; (2) dispatch the review pass to
`reviewer = superpowers` (the `ptp-review-brainstorm` rubric applied inline over the located
`brainstorm.md`) or `reviewer = codex` (the `codex-review-plan.md` closed-book protocol retargeted to
`brainstorm.md`, piped to `codex exec -s read-only` over stdin, Codex running no commands); (3) fix
confirmed findings by minimal targeted edits to `brainstorm.md` and SHALL NOT regenerate the
brainstorm via `/ptp:brainstorm`; (4) run NO `openspec validate` as verification — verification is
N/A because a brainstorm precedes any proposal or spec delta — and report `verify = N/A (brainstorm
precedes any spec)` in the per-iteration summary; and (5) compute the stable finding key using the artifact-style key with
`artifact_filename = "brainstorm.md"`. The `brainstorm` kind SHALL reach the same `DONE` and
`ITERATION CAP REACHED` terminal states as the other kinds, and its `DONE` terminal report SHALL
recommend `/ptp:plan <change-id>` as the next command. The existing `code` and `artifact` kinds SHALL
be unchanged by this addition.

#### Scenario: Brainstorm kind dispatches to the brainstorm reviewers

- **WHEN** the loop runs with `kind = brainstorm` and `reviewer = superpowers`
- **THEN** its review pass applies the existing `ptp-review-brainstorm` rubric inline over the located `brainstorm.md`; and with `reviewer = codex` it runs the `codex-review-plan.md` closed-book protocol retargeted to `brainstorm.md`, piping the self-contained prompt to `codex exec -s read-only` over stdin with Codex running no commands

#### Scenario: Brainstorm kind fixes brainstorm.md without regenerating

- **WHEN** the loop confirms a finding for `kind = brainstorm`
- **THEN** it applies minimal targeted edits to `brainstorm.md` (corrections only — add a missing option, expand a thin tradeoff, document an assumption) and does NOT regenerate the brainstorm via `/ptp:brainstorm`

#### Scenario: Brainstorm kind verification is N/A

- **WHEN** the loop runs the verify step for `kind = brainstorm`
- **THEN** it runs NO `openspec validate` (a brainstorm precedes any proposal or spec delta, so there is nothing to validate) and records `verify = N/A (brainstorm precedes any spec)` in the per-iteration summary

#### Scenario: Brainstorm kind uses an artifact-style stable key on brainstorm.md

- **WHEN** the loop computes a stable finding key for `kind = brainstorm`
- **THEN** it uses the artifact-style key with `artifact_filename = "brainstorm.md"`, the nearest enclosing section heading, and the truncated summary — so findings deduplicate across iterations as section headings renumber

#### Scenario: Missing brainstorm is an unfixable Critical, not an abort precondition

- **WHEN** the loop runs with `kind = brainstorm` and no `brainstorm.md` exists for the change
- **THEN** the missing brainstorm is recorded as a Phase-1 Critical finding inside the review pass (not a caller abort precondition); the loop cannot fix it and terminates at the iteration-cap backstop with the open Critical finding, rather than looping indefinitely

#### Scenario: Brainstorm kind DONE recommends plan

- **WHEN** the loop reaches `DONE` for `kind = brainstorm`
- **THEN** its terminal report recommends `/ptp:plan <change-id>` as the next command

#### Scenario: Existing kinds are unaffected

- **WHEN** the loop runs with `kind = code` or `kind = artifact`
- **THEN** its dispatch, fix-pass, verification (`tests/lint/typecheck` for code; `npx -y openspec validate <change-id> --strict` for artifact), and stable-key behavior are unchanged by the addition of the `brainstorm` kind
