## ADDED Requirements

### Requirement: The reviewer loop input names the review dispatch, not the main phase

The `ptp-review-loop` skill's `reviewer` input SHALL name the **review dispatch that runs the pass** —
`ptp` naming the in-session PTP/Claude review dispatch and `codex` naming the read-only `codex exec`
review dispatch. It SHALL NOT be defined as "the main phase" or any main-vs-reviewer phase label,
because the value carried for the main phase differs by `roles.main` direction.

A `-full` orchestrator, and the inlining `agents/ptp-review.md`, SHALL derive the value from the
resolved `{ main, reviewer }` pair per `ptp-agent-roles`, passing the dispatch of the agent playing
that phase's role: the agent playing `main` for Phase 1 and the agent playing `reviewer` for Phase 2.
Step (b) SHALL key the review-pass dispatch on `(kind, reviewer)`.

This requirement governs the loop **input** only and SHALL leave the marker `reviewers` field, the
review-convergence marker, convergence, and the review tally unchanged. It SHALL introduce no loop
behavior change: the `roles.main=claude` direction SHALL remain byte-identical.

#### Scenario: The reviewer input selects the dispatch, not a phase

- **WHEN** a `-full` orchestrator runs its two phases with `roles.main=codex`
- **THEN** Phase 1 (the main phase) is invoked with `reviewer = codex` (the `codex exec` dispatch) and
  Phase 2 with `reviewer = ptp` (the in-session dispatch), the value naming the dispatch that runs the
  pass rather than the main-vs-reviewer phase

#### Scenario: The default direction is unchanged

- **WHEN** a `-full` orchestrator runs its two phases with `roles.main=claude` (the default)
- **THEN** Phase 1 is invoked with `reviewer = ptp` and Phase 2 with `reviewer = codex`, and the loop's
  dispatch, convergence, marker, and tally behavior are byte-identical to before this change
