## MODIFIED Requirements

### Requirement: Non-convergence halts the whole run

The convergence decision SHALL be mechanical, never a judgment call, and the **gate it reads depends on the resolved `phase`**. Under **`phase:full`** (the default) the epic runs `/ptp:full`:

- **converged** — **every** slice of the epic's `/ptp:full` landed in `ptp-full-apply`'s `processed`
  bucket;
- **not converged** — anything else: any slice in `applied (review pending)`, any slice in
  `never-started`, a plan-convergence STOP that never entered the apply phase, or an empty, absent, or
  mixed report.

Under **`phase:plan`** the epic runs the **`/ptp:full-plan` flow (Phase A only, owned by `ptp-full`)** inline in place of `/ptp:full`: converged means every slice reached `/ptp:full-plan`'s plan-and-dual-review convergence gate; not converged is any slice whose plan-review did not converge, a slice whose `NEEDS SPLIT` Phase A's automatic re-cut left standing because its lineage stopped, or an empty, absent, or mixed plan report. `NEEDS SPLIT` SHALL introduce **no** new loop-terminal state and **no** new bucket.

The slice-to-epic collapse SHALL be **all-or-nothing**. A non-converged epic SHALL **halt the whole run**:
no further epic is taken, no ready set is recomputed, and the terminal report is emitted. Applying the next
epic on top of unreviewed code, or planning the next on top of a non-converged plan, is the hazard this gate exists to prevent.

Where the epic converged, WRITE 2's converged branch SHALL land the status defined for the resolved phase by *A converged epic lands on `in-review` and the runner writes `done` nowhere* — `in-review` under `phase:full`, `planned` under `phase:plan`. This requirement's `blocked` clauses govern the non-converged branch in **both** phases.

**The epic SHALL be marked `blocked` exactly when WRITE 2's write group completes.** Where that group ends
in a verdict that is neither `complete` nor `unresolved-commit`, the entry is left `in-progress` and the
invocation classifies as **`store-write halt`**
instead — the halt itself, the convergence decision, and the all-or-nothing collapse being unchanged. Where
that group ends **`unresolved-commit`**, the invocation likewise classifies as `store-write halt` but the
entry's status SHALL be reported as **unknown**: the `blocked` commit may or may not have landed, and no
artifact SHALL assert either. No
artifact SHALL state unconditionally that a non-converged epic is marked `blocked`.

#### Scenario: A partially-reviewed epic halts the run

- **WHEN** an epic's `/ptp:full` leaves one slice in `applied (review pending)` while the rest are
  `processed` and WRITE 2's group completes
- **THEN** the epic is marked `blocked`, its change ids are still recorded, the run halts, and no later
  epic is started

#### Scenario: A non-converged plan halts the run under phase:plan

- **WHEN** under `phase:plan` a slice's plan-review does not converge, or a slice's `NEEDS SPLIT` is left standing after its re-cut lineage stops, and WRITE 2's group completes
- **THEN** the epic is marked `blocked`, the run halts, and no new loop-terminal state or bucket is introduced

#### Scenario: A non-converged epic whose settle fails is not marked blocked

- **WHEN** an epic does not converge and WRITE 2's write group ends in a verdict that is neither `complete`
  nor `unresolved-commit`
- **THEN** the entry is still `in-progress`, the terminal state is `store-write halt`, and the report names
  the non-convergence WRITE 2 was recording

#### Scenario: A non-converged epic whose settle is unresolved asserts no status

- **WHEN** an epic does not converge and WRITE 2's write group ends `unresolved-commit`
- **THEN** the terminal state is `store-write halt`, the report names the non-convergence WRITE 2 was
  recording, and the entry's status is reported as unknown with both possibilities named and neither
  asserted
