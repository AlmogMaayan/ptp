# backlog-run — the runner refuses when its write points are unperformable (0047_04)

## ADDED Requirements

### Requirement: `/ptp:backlog-run` refuses up front when WRITE 0 is unperformable

`/ptp:backlog-run` SHALL refuse the **whole run** when the write path's affordance table records no
affordance for a carrier WRITE 0 would dispatch. On the consolidated GitHub Projects MCP transport this is
the case: WRITE 0 sets `runBaseline`, which rides the item body, and the body has no affordance.

The refusal SHALL be a **condition within the command's existing single refusal contract**, and **no second
refusal contract** SHALL be added.

It SHALL be evaluated as an **aborting precondition**, alongside and immediately after the capability
preflight, and SHALL therefore precede **the branch guard** and precede **any `/ptp:full` invocation**. The
artifacts SHALL name the outcome this ordering prevents: applying a whole epic's code that the backlog can
never record, leaving no durable link between the branch and the entry.

The refusal SHALL additionally record that **all three** write points are unperformable — WRITE 1 being
body-only, and WRITE 2 requiring the `runBaseline` clear and, on the halt path, the appended `notes` line —
so the refusal is **total** rather than evaluated per epic.

#### Scenario: No epic is taken and no branch is cut

- **WHEN** `/ptp:backlog-run` is invoked and the affordance table records no affordance for the item body
- **THEN** the command refuses at its preconditions, no branch is cut, no `/ptp:full` is invoked, no epic
  is taken, and nothing is written to the board

#### Scenario: The refusal names all three write points

- **WHEN** `/ptp:backlog-run` refuses on this ground
- **THEN** the refusal names WRITE 0's `runBaseline`, WRITE 1's `changeEpics`/`attributionWarnings`, and
  WRITE 2's clear and halt-path `notes` line as riding the carrier with no affordance

### Requirement: The affordance refusal is a pre-loop refusal and not a loop-terminal state

The affordance refusal SHALL NOT be classified as a loop-terminal state and SHALL NOT be reported as
`store-write halt`. It is a **pre-loop refusal**: no epic is taken, no bucket is populated, and no write
group is dispatched.

The runner's **five loop-terminal states and their ladder SHALL be unchanged**, and the artifacts SHALL say
so explicitly so the new refusal is not mistaken for the ladder's top rung.

The four terminal-report buckets SHALL be unchanged and SHALL NOT be emitted for a refused invocation,
which produces the refusal alone.

#### Scenario: The ladder is untouched

- **WHEN** the runner's terminal-state ladder is inspected after this change
- **THEN** it still lists exactly its existing states in their existing order, and the affordance refusal
  appears as a precondition refusal outside the ladder

### Requirement: The runner's refusal is what keeps the unperformable recovery surface uncreatable

The artifacts SHALL record the self-consistency consequence: because the runner refuses **before taking any
epic**, **no ptp writer can produce a live `runBaseline`**, so the stale-`in-progress` state whose
settlement is unperformable is reachable only from **pre-existing** or **hand-edited** board state.

The statement SHALL be made in the conditional register the stale-entry wording already uses, and SHALL NOT
assert that any particular entry was produced by a crash.

#### Scenario: No new stale entry can be manufactured

- **WHEN** `/ptp:backlog-run` refuses on the affordance ground
- **THEN** no entry is moved to `in-progress` and no `runBaseline` is written, so the invocation creates no
  state ptp would then be unable to settle
