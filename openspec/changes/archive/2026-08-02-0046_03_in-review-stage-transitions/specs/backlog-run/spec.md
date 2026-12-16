# backlog-run — spec delta for `0046_03_in-review-stage-transitions`

## ADDED Requirements

### Requirement: A converged epic lands on `in-review` and the runner writes `done` nowhere

WRITE 2's **converged** branch SHALL commit `status: in-review` and clear `runBaseline`, superseding
the branch that previously committed `done`. WRITE 2's **non-converged** branch SHALL be unchanged:
`status: blocked`, the terminal-state line appended to `notes`, `runBaseline` cleared, and the run
halted. In both branches the `runBaseline` clear SHALL remain a payload write dispatched **before** the
`status` commit, and every other rule of the write protocol — the two-write split, the merge semantics
of WRITE 1, the append-never-replace rule for `notes`, and the conditional wording of the
lingering-baseline invariant — SHALL be untouched.

The runner's transition scope SHALL therefore be exactly `ready` → `in-progress` (WRITE 0),
`in-progress` → `in-review` (WRITE 2, converged), and `in-progress` → `blocked` (WRITE 2, not
converged). The runner SHALL write `done` **nowhere at all**; `done` is reachable only through the
transition table's guarded rows whose performer is `/ptp:backlog-continue`.

The never-yields-`done` check SHALL be restated in its stronger form and SHALL remain a **check**, not
a new rule: this runner writes `done` nowhere, so no write of its — partial or complete — can reach it.
The narrower prior form (a partial write can never reach `done` because `status` is the single last
dispatch of its group) SHALL be recorded as **subsumed**, and the mechanism it named SHALL be stated to
govern `in-review` instead: `in-review` is WRITE 2's **commit**, so it is either fully committed or
never written, and a partial write can no more produce it than it could produce `done`.

The runner SHALL continue to cite the transition table rather than restate it, and SHALL introduce no
transition rule of its own.

#### Scenario: Convergence commits `in-review`

- **WHEN** an epic's `/ptp:full` lands every slice in `ptp-full-apply`'s `processed` bucket
- **THEN** WRITE 2's group clears `runBaseline` as a payload write and commits `status: in-review`, and
  the run continues to the next iteration

#### Scenario: Non-convergence is unchanged

- **WHEN** an epic's `/ptp:full` leaves a slice in `applied (review pending)`
- **THEN** WRITE 2's group appends the terminal-state line to `notes`, clears `runBaseline`, commits
  `status: blocked`, and halts the whole run

#### Scenario: A partial WRITE 2 cannot produce `in-review`

- **WHEN** WRITE 2's body write lands but its `status` commit does not
- **THEN** the entry is still `in-progress`, `in-review` having been the group's single last dispatch,
  and no `done` value is reachable by this runner on any path

### Requirement: The terminal report names `in-review` as the resting state of every processed epic

The four backlog-level buckets SHALL be unchanged in name, meaning, and count. The `processed` bucket's
**entry status** SHALL be `in-review` rather than `done`. The `halted`, `take-failed`, and
`never-started` rows SHALL be unchanged.

The report SHALL state, alongside the bucket table, that **`processed` means the runner finished with
the epic, not that the epic is finished** — its entry is `in-review`: converged, **unarchived**, and
**uncommitted** — and that `/ptp:backlog-continue` is what settles it to `done`.

Entries already `in-review` before the invocation began SHALL sit **outside** the four buckets,
alongside those already `done`, `cancelled`, or `blocked`: the invocation neither processed them nor
could have reached them, `in-review` not being in the ready set.

The required report fields SHALL remain **nine** in number, with no field added and none removed. The
restatement that nothing was committed and nothing was archived SHALL additionally state that every
epic in `processed` is therefore `in-review` rather than `done`, awaiting `/ptp:backlog-continue`. The
next-step pointers SHALL gain `/ptp:backlog-continue` as the way to settle an `in-review` epic,
alongside the existing pointers to `/ptp:backlog`, `/ptp:backlog-edit <id>`, and a re-run of
`/ptp:backlog-run`.

#### Scenario: A fully successful run reports every epic as `in-review`

- **WHEN** a three-round run converges all three epics
- **THEN** all three appear in `processed` with entry status `in-review`, the report restates that
  nothing was committed or archived, and it points at `/ptp:backlog-continue` as the settling command

#### Scenario: A pre-existing `in-review` entry is outside the buckets

- **WHEN** a run begins with one entry already `in-review` from an earlier invocation
- **THEN** that entry appears in none of the four buckets, and the report does not classify it as
  `never-started`
