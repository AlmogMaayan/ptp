## ADDED Requirements

### Requirement: The per-slice review-convergence gate is exhaustive and reads the final review

`workflows/ptp-full-apply.js` SHALL gate every story **that reached the review phase** on its review
having converged. A story whose apply did not reach `stageReached === 'completed'` never reaches this
gate at all — the existing apply gate halts the run before a review agent is spawned for it — so the
two gates are sequential and neither is a fallback for the other. For every story that does reach it,
the review gate SHALL treat
`"BOTH_PHASES_DONE"` as the **only** value that passes that gate. The gate SHALL be expressed as an
allowlist of that single value rather than as a denylist of known-bad values, so that any terminal
state added to `REVIEW_SCHEMA` in future — and any value arriving from a resumed or hand-built run —
is non-green **by construction** rather than by having been enumerated.

The value the gate reads SHALL be the story's **final** review result: the escalated run's result for
a story that escalated, and the sole run's result otherwise. A superseded pre-escalation result SHALL
be retained in the story record for reporting only and SHALL NOT be read by the gate, so a green first
run can never be resurrected past an escalated run that did not converge.

A review result that is **absent, null, or otherwise unavailable** SHALL fail the gate. Absence SHALL
NOT be read as success, as a skip, or as a reason to continue.

Failing the gate SHALL record the story in the workflow's `halted` field with a reason naming the
terminal state observed, and SHALL **stop the story loop** — no later story's apply agent SHALL be
spawned. This is what prevents a later slice from being applied on top of code whose review did not
converge, and it is why the epic-level collapse in `backlog-run` can be all-or-nothing without
performing a second convergence check of its own.

The `FIX_TARGET_ESCALATION` halt SHALL continue to be evaluated **before** this gate, so that value
never reaches the gate as a terminal state. That ordering is deliberate and load-bearing — it is what
keeps the gate's single-value comparison exhaustive — and SHALL NOT be folded into the convergence
gate as a second allowed or disallowed value.

`/ptp:full` Phase B SHALL reach this gate through the `ptp:ptp-full-apply` workflow launch and SHALL
NOT provide any alternative apply path, any second convergence gate of its own, or any bypass that
could mark a slice applied-and-accepted without this gate having passed. A slice whose apply did not
reach `stageReached === 'completed'` SHALL likewise halt the run under the existing apply gate; this
requirement adds no new apply-stage rule, naming that gate only to fix its position ahead of this one.

This requirement records verified existing behavior as a regression lock. It SHALL NOT be read as
introducing a new gate, a new terminal state, a new field, or any change to
`workflows/ptp-full-apply.js`, `skills/ptp-full/SKILL.md`, or the workflow's
`{ results, halted, total }` return shape.

#### Scenario: Only BOTH_PHASES_DONE passes the gate

- **WHEN** a story's final review returns `terminalState: "PHASE1_CAP"` or `"PHASE2_CAP"`
- **THEN** the story is recorded in `halted` with a reason naming that terminal state, and the story
  loop stops without spawning the next story's apply agent

#### Scenario: An unrecognized terminal state is non-green by construction

- **WHEN** a story's final review returns a `terminalState` the gate has never been updated to
  recognize
- **THEN** it fails the gate, because the gate admits exactly `"BOTH_PHASES_DONE"` and tests no
  denylist — the run halts rather than proceeding on an unrecognized verdict

#### Scenario: The escalated run's result is the one the gate reads

- **WHEN** a story's first review returns `FIX_TARGET_ESCALATION`, the workflow re-spawns the review
  once at the target model, and that escalated run returns `PHASE2_CAP`
- **THEN** the gate reads the escalated run's `PHASE2_CAP` and halts, and the retained
  pre-escalation result is used only for reporting and does not make the story green

#### Scenario: An absent review result halts rather than passing

- **WHEN** a story's review agent returns no result at all — a null payload, or a result rejected
  before it reached the gate
- **THEN** the gate treats the story as not converged and halts the run, absence never being read as
  success or as a skip

#### Scenario: A halted story stops every later story

- **WHEN** the second of four stories fails the convergence gate
- **THEN** the third and fourth stories' apply agents are never spawned, so no code is applied on top
  of a slice whose review did not converge

#### Scenario: Phase B reaches the gate with no bypass

- **WHEN** `/ptp:full` enters Phase B after full plan convergence
- **THEN** it runs the cache-heal step and launches the `ptp:ptp-full-apply` workflow with the captured
  slice ids, and every slice's acceptance passes through that workflow's convergence gate — Phase B
  defines no second gate, no alternative apply path, and no bypass

#### Scenario: The escalation halt is evaluated before the convergence gate

- **WHEN** a story produces an escalation that cannot be honored
- **THEN** that halt is recorded before the convergence gate is evaluated, so `FIX_TARGET_ESCALATION`
  never reaches the gate as a terminal state and the gate's single-value comparison remains exhaustive
