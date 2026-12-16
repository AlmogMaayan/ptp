## MODIFIED Requirements

### Requirement: full-plan fans out per-slice plan review under the parallel contract

`/ptp:full-plan` step 2 and `skills/ptp-full/SKILL.md` Phase A SHALL adopt the `ptp-parallel-fanout`
contract for their per-slice `review-plan-full` runs. Before fanning out they SHALL establish the
contract's four safety conditions and SHALL state where each is established. The conditions are named
below solely to record that establishment; their normative definition remains the
`ptp-parallel-fanout` skill's, and these commands SHALL name-and-cite rather than reproduce the
contract's rules:

1. **Disjoint writes** — each `review-plan-full` edits only its own slice's `proposal.md`,
   `design.md`, `tasks.md`, and spec deltas, and writes its convergence marker under that slice's own
   `openspec/changes/<id>/stages/` directory; there is no shared review store, and no other shared
   path is written.
2. **No git state change in members** — the `ptp-branch-guard` preamble ran once in the outer
   session, after the guaranteed-abort preconditions, and `review-plan-full` never branches, stashes,
   commits, or archives.
3. **Order-independent aggregation** — results are sorted by ascending change id before the
   convergence gate and before the report.
4. **Join-then-gate** — on the parallel path the gate is applied only after every member has
   returned.

Each fan-out member SHALL be exactly **one `ptp-run-at-model` main run** started by the outer session,
at the `opus.high` target, in whichever direction `ptp-agent-roles` resolves, and SHALL start no
further main run. The mechanics of that invariant are `0034_01`'s `run-at-model` amendment; these
commands SHALL cite it and SHALL NOT restate the per-direction mechanism.

When the effective parallel decision is `on` **and** all four conditions hold, the per-slice
`review-plan-full` runs SHALL execute concurrently at the `opus.high` target, capped by
`parallel.maxConcurrency` and batched per the contract — the contract's permission to fan out is
exercised, not merely available, so the feature is observable rather than optional. When the decision
is `off`, or when any condition is not established, the runs SHALL execute serially in ascending
story order exactly as before this change. These commands SHALL cite the `ptp-parallel-fanout` skill
for the conditions, cap, batching, aggregation, and gate rules rather than restating them.

#### Scenario: A member is one main run in either role direction

- **WHEN** the fan-out starts a member for a slice with `roles.main` resolved to `claude`, and again
  with `roles.main` resolved to `codex`
- **THEN** the member is exactly one `ptp-run-at-model` main run in each case, per `0034_01`'s
  direction rule, and in neither direction does the member start a further main run
