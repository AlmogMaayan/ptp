# backlog — spec delta for `0046_03_in-review-stage-transitions`

## ADDED Requirements

### Requirement: The transition table brackets convergence with an `in-review` stage

The status transition table SHALL carry two rows covering the `in-review` stage that
`0046_01_status-enum-and-default-columns` introduced without a performer:

| From → To | Trigger | Performer |
|---|---|---|
| `in-progress` → `in-review` | the epic's `/ptp:full` converged — every slice in `ptp-full-apply`'s `processed` bucket — written **before** any archive or deploy, of which the runner performs neither | `/ptp:backlog-run` |
| `in-review` → `done` | every change-epic prefix recorded in `changeEpics` settled by this same `/ptp:backlog-continue` invocation's own review-full → archive sequence | `/ptp:backlog-continue` |

These two rows SHALL **replace** the table's single `in-progress` → `done` row. That row SHALL NOT
survive in the table, and no writer SHALL perform it. Consequently `/ptp:backlog-run` SHALL write
`done` **nowhere**, and the runner-only rows the table assigns to it SHALL be exactly
`ready` → `in-progress`, `in-progress` → `in-review`, and `in-progress` → `blocked`.

The table SHALL state, once, why the split exists: `in-review` is the resting state of a **converged
but not yet archived** epic, `/ptp:backlog-run` performing no archive and no deploy, so the epic's
change folders are still under `openspec/changes/` and its code still uncommitted when the runner
finishes with it. The split SHALL be justified as preserving the invariant that **`/ptp:backlog-run`
never writes `done` for work it did not archive**, and as collapsing `done` to the single meaning
**archived**.

Rows SHALL be cited by their **from → to pair**, never by number, this change being applied over a
table whose numbering `0046_01` has already changed.

No surviving sentence of the owning contract SHALL define `done` as the runner's convergence outcome or
name `done` as a value the runner writes or clears on. Where the contract previously defined `done` as
*every slice landed in `processed`*, that definition SHALL attach to **`in-review`**, `done` requiring
in addition the archive that only `/ptp:backlog-continue` performs. The rule that **recovery never
yields `done`** SHALL be unchanged in force and SHALL extend to `in-review`: a recovered entry can prove
neither the convergence nor the archive, so it has a path to neither value.

The guard governing `blocked` → `done` SHALL be **widened** to govern `in-review` → `done` as well
rather than duplicated. Its predicate SHALL become: the entry's `status` is `blocked` **or**
`in-review` and its `changeEpics` is non-empty, **and** the write happens in the same
`/ptp:backlog-continue` invocation whose bare flow has just settled every prefix in `changeEpics` —
each run through `/ptp:review-full` to its convergence gate and then `/ptp:archive` successfully, or
found already absent from `openspec/changes/`. **One** write shape SHALL serve both sources, unchanged:
set `status: done`, clear `runBaseline` as a payload write, retain `changeEpics` exactly as-is, send no
`updatedAt`, in one write group whose commit is `done`. The guard SHALL state what distinguishes the
two sources — from `blocked` the proof supplies the convergence the run never had; from `in-review` it
supplies the archive the runner is forbidden to perform — and SHALL keep its rule that the row is
**never available as a standalone disposition**, `/ptp:backlog-edit` having no review-full/archive
machinery and therefore being unable to satisfy it from **either** source.

If any prefix fails to settle, **no** transition SHALL occur and the entry SHALL remain in its
**existing** status — `blocked` or `in-review` — with `changeEpics` unchanged.

#### Scenario: A converged epic lands on `in-review`, not `done`

- **WHEN** `/ptp:backlog-run`'s `/ptp:full` converges for an epic it took
- **THEN** the runner commits `status: in-review`, and no writer has written `done` for that epic

#### Scenario: The settling command reaches `done` from `in-review`

- **WHEN** `/ptp:backlog-continue`'s bare flow drives `/ptp:review-full` to convergence and
  `/ptp:archive` successfully for every prefix in an `in-review` entry's `changeEpics`
- **THEN** the same invocation writes `status: done` in one write group, clearing `runBaseline` as a
  payload write and retaining `changeEpics`

#### Scenario: A prefix that fails to settle leaves the source status intact

- **WHEN** one of an `in-review` entry's prefixes fails its re-verification
- **THEN** no transition occurs, the entry remains `in-review`, and its `changeEpics` is unchanged

### Requirement: `in-review` has exactly two outgoing transitions and no `blocked` edge

`in-review` SHALL have exactly **two** outgoing edges in the transition table: `in-review` → `done`
under the widened guard, and `in-review` → `cancelled` through the existing unconditional
any → `cancelled` row. The cancellation SHALL be **ungated** — that row's gated sources are named
exhaustively as `blocked` and a **stale** `in-progress`, and an `in-review` entry is neither, its
`runBaseline` being null — and `changeEpics` SHALL survive it.

`in-review` → `blocked` SHALL be **absent from the table and refused**. The contract SHALL state the
reason rather than leave it to be inferred: `blocked` means specifically that a `/ptp:full` did **not**
converge and the run halted, it is the input the recovery machinery keys on, and an `in-review` entry
has a converged `/ptp:full` and a **null** `runBaseline` — no run to reconcile and no halt to record.
Admitting the edge would give `blocked` a second meaning, which is the defect this change removes from
`done`.

`in-review` → `ready`, `in-review` → `backlog`, and `in-review` → `in-progress` SHALL likewise be
absent from the table and refused.

Every such refusal SHALL name the two available remedies, so it is never a lockout: for a problem found
in the converged work, `/ptp:backlog-continue` with issue text — the fix-pass flow, which writes **no**
status and leaves the entry `in-review`; and for a deliberate re-run, `in-review` → `cancelled`
followed by the existing unconditional `cancelled` → `ready` revival, two explicit user acts over rows
that already exist, the cancellation itself serving as the acknowledgement.

#### Scenario: Cancelling an `in-review` entry is ungated

- **WHEN** a user instructs `/ptp:backlog-edit` to cancel an `in-review` entry
- **THEN** the transition is permitted with no acknowledgement and no reconciliation, and the entry's
  `changeEpics` is retained

#### Scenario: Pushing an `in-review` entry back to `blocked` is refused with remedies named

- **WHEN** a user instructs `/ptp:backlog-edit` to set an `in-review` entry's status to `blocked`
- **THEN** the command refuses as a transition absent from the table, and names both the issue-text
  `/ptp:backlog-continue` flow and the cancel-then-revive path

### Requirement: `/ptp:backlog-edit` refuses every `in-review` row except cancellation and never repairs to `in-review`

`/ptp:backlog-edit` SHALL perform exactly **one** `in-review` transition — `in-review` → `cancelled`,
the existing unconditional any → `cancelled` row, ungated as stated above — and SHALL refuse every
other `in-review` transition it is asked for, as follows.

`/ptp:backlog-edit` SHALL refuse `in-review` → `done`, naming it as a row owned exclusively by
`/ptp:backlog-continue` — worded exactly as its existing refusal of `blocked` → `done` is, and for the
identical reason: it has no review-full/archive machinery of its own and can never satisfy the guard's
same-invocation condition. It SHALL refuse `in-progress` → `in-review` as a runner-only row, naming
`/ptp:backlog-run` as its performer. It SHALL refuse `in-review` → `blocked`, `in-review` → `ready`,
`in-review` → `backlog`, and `in-review` → `in-progress` as transitions absent from the table.

The rule repairing a `status` that is **unset or out of enum** SHALL exclude `in-review` from its
permitted destinations, alongside `in-progress` and `done`: `in-review` is a runner-owned outcome, so a
corrupted `status` SHALL NOT become a back door into it. A repair requesting `in-review` SHALL be
refused naming that rule.

`/ptp:backlog-edit` SHALL continue to restate **no** part of the transition table, the availability
table, or the disposition outcomes; every rule above is cited from the owning skill.

#### Scenario: The edit command refuses `in-review → done`

- **WHEN** a user instructs `/ptp:backlog-edit <id>` to set an `in-review` entry's status to `done`
- **THEN** the command refuses, naming the row and `/ptp:backlog-continue` as its only performer

#### Scenario: A corrupt status cannot be repaired to `in-review`

- **WHEN** an entry whose `Status` is unset is instructed to be repaired to `in-review`
- **THEN** the command refuses, naming the rule that limits repair destinations and excludes
  runner-owned outcomes

### Requirement: `/ptp:backlog` renders `in-review` as a healthy stage and recommends the settling command

`/ptp:backlog` SHALL render an `in-review` entry's status in the entries table like any other status,
through the resolved status-option table, and SHALL raise **no** Attention flag for it. The view SHALL
state that decision explicitly rather than leave it implicit: `in-review` is a **healthy** resting
state, not a defect and not un-reconciled residue, and the Attention section carries defects and
residue only.

The view's Recommendation SHALL point at `/ptp:backlog-continue` when any entry is `blocked` with a
non-empty `changeEpics` **or** any entry is `in-review` with a non-empty `changeEpics`, naming the
`blocked` case **first** so the recommendation mirrors `/ptp:backlog-continue`'s own selection
precedence. The `changeEpics` qualifier SHALL apply to **both** limbs, so the view never recommends a
command that would refuse: an `in-review` entry with an empty `changeEpics` is not a candidate, and the
view SHALL NOT recommend the settling command for it.

`in-review` SHALL NOT enter the ready set, and the view's ready-set rule SHALL be unchanged by this
requirement.

#### Scenario: An `in-review` entry raises no attention flag

- **WHEN** the view renders a backlog containing one `in-review` entry with a recorded change and no
  defects
- **THEN** the entry appears in the entries table with its status rendered, the Attention section names
  it not at all, and the Recommendation points at `/ptp:backlog-continue`

#### Scenario: A blocked entry outranks an in-review entry in the recommendation

- **WHEN** the view renders a backlog holding one `blocked` entry with a recorded change and three
  `in-review` entries, each with a recorded change
- **THEN** the Recommendation names `/ptp:backlog-continue` with the `blocked` entry named first

## MODIFIED Requirements

### Requirement: The backlog status transition table is enforced on every edit

`/ptp:backlog-edit` SHALL permit only the user-performed rows of the status transition table:
`in-progress` → `blocked` | `ready` via the recovery gate, `blocked` → `ready`, any → `cancelled`,
`cancelled` → `ready`, `backlog` → `ready`, and `ready` → `backlog`.

`cancelled` → `ready` SHALL be **unconditional**. The revival refusal that previously gated it was keyed
on entries listing the target in `dependsOn`, and both of its bypasses were edge operations; with no
dependency graph no entry can depend on a cancelled one, so there is no ordering inversion to refuse.
This SHALL be stated rather than left to be inferred from the mere absence of a refusal requirement.
Revival SHALL land on `ready` rather than on `backlog`, preserving the pre-split behavior in which a
revived entry re-enters the run queue; deferring it afterwards is one further edit through the
`ready` → `backlog` row.

The `backlog` → `ready` and `ready` → `backlog` rows SHALL be **unconditional and carry no guard**.
Neither endpoint implies a run attempt: **no writer of this contract produces a `backlog` or `ready`
entry holding a non-null `runBaseline`** — the runner writes the baseline only in the same write as
`in-progress`, and every settling edit clears it **before** the settling status commit — so there is
nothing to reconcile and no prior attempt to acknowledge.

That state SHALL NOT be asserted to be impossible. A **hand edit on the board** can produce it, as it can
produce any shape the board's fields admit. This version SHALL add **no** guard, gate, or trigger for it:
the gate's trigger set SHALL remain exactly the two the recovery contract already enumerates —
`in-progress` with a status-changing instruction, or a non-null `runBaseline` under an
unset-or-out-of-enum-status repair — and the `backlog` → `ready` and `ready` → `backlog` rows SHALL
leave such an entry's `runBaseline` untouched. This is the treatment the pre-split rows into the
runnable state already gave the same hand-edited shape, so the split SHALL introduce no new exposure,
and this SHALL be stated rather than left to inference.

It SHALL refuse every runner-only row — `ready` → `in-progress`, `in-progress` → `in-review`, and
`in-progress` → `blocked` other than as a recovery disposition — naming the row and its performer.

It SHALL refuse every transition absent from the table. **`backlog` → `in-progress` SHALL be named first
among those refusals**, because a backlog runner takes only `ready` entries and that separation is the
whole purpose of the split. The refusal list SHALL also include `backlog` → `done`, `ready` → `done`,
`done` → `ready`, `done` → `backlog`, `done` → `in-progress`, `cancelled` → `done`, `cancelled` →
`blocked`, `cancelled` → `backlog`, and `blocked` → `backlog`.

**`in-review` SHALL be written by exactly one row and left by exactly two.** `in-progress` →
`in-review` is a runner-only row performed by `/ptp:backlog-run`; `in-review` → `done` is a guarded row
performed by `/ptp:backlog-continue`; and `in-review` → `cancelled` is the existing unconditional
any → `cancelled` row, ungated from this source. `/ptp:backlog-edit` SHALL perform only the
cancellation, and SHALL refuse every other transition into or out of `in-review`. This supersedes the
inherited clause under which no row wrote `in-review` and no performer was named for it.

The table contains the two guarded rows `blocked` → `done` and `in-review` → `done`, performed only by
`/ptp:backlog-continue` and only as the direct, same-invocation result of that command's own bare-flow
`/ptp:review-full` → `/ptp:archive` sequence converging for every change-epic prefix recorded in the
entry's `changeEpics`. Those rows grant `/ptp:backlog-edit` **no new capability**: `/ptp:backlog-edit`
SHALL continue to refuse `blocked` → `done` and `in-review` → `done` unconditionally in every case,
naming each as a row owned by `/ptp:backlog-continue` rather than as a transition absent from the
table.

The table SHALL hold **eleven** rows: the single row from `in-progress` straight to `done` is replaced
by `in-progress` → `in-review` and `in-review` → `done`, and the `#` column stays sequential across
that insertion, so every row after it moves by one. No row SHALL be renumbered or reordered by hand,
and the table SHALL NOT be renumbered into pipeline order. Because a row number in prose is unreliable
across that insertion, **every citation of a row SHALL name its from → to pair rather than its
number**, in this capability, in the backlog skills, and in the backlog commands alike.

`done` → `cancelled` SHALL be permitted and unconditional: the table's "any → `cancelled`" row names
`blocked` and stale `in-progress` as its only gated sources.

A requested status write that would leave the status unchanged SHALL be refused as a no-op rather than
reported as success.

#### Scenario: A runner-only transition is refused

- **WHEN** an edit requests `ready` → `in-progress` or `in-progress` → `in-review`
- **THEN** the command refuses, naming the transition table row and stating that `/ptp:backlog-run`
  performs it

#### Scenario: A backlog entry cannot be started

- **WHEN** an edit requests `backlog` → `in-progress`
- **THEN** the command refuses, because no such row exists and a backlog runner takes only `ready`
  entries

#### Scenario: Promoting and deferring are both permitted and unguarded

- **WHEN** an edit requests `backlog` → `ready`, or `ready` → `backlog`, on an entry with a null
  `runBaseline`
- **THEN** the transition is permitted with no acknowledgement, no disposition, and no gate

#### Scenario: A hand-edited baseline on a ready entry does not gate a deferral

- **WHEN** a hand edit leaves a `ready` entry holding a non-null `runBaseline` and an edit requests
  `ready` → `backlog`
- **THEN** the transition is permitted with no gate and no disposition, and `runBaseline` is left exactly
  as it was, this being the same treatment the pre-split rows gave the same hand-edited shape

#### Scenario: Reviving a cancelled entry is never refused and lands on ready

- **WHEN** an edit requests `cancelled` → `ready` on an entry while other entries are `in-progress` or
  `done`
- **THEN** the transition is permitted with no refusal, no bypass, and no acknowledgement, and the entry
  lands in `ready` rather than in `backlog`

#### Scenario: A transition into in-review is refused

- **WHEN** an edit requests `in-progress` → `in-review`
- **THEN** the command refuses as for a runner-only row, naming `/ptp:backlog-run` as its performer

#### Scenario: Rows are cited by their from → to pair

- **WHEN** any artifact cites a row of the transition table after this change
- **THEN** it names the row's from → to pair — `ready` → `in-progress`, the recovery row, or
  `blocked` → `done` — rather than a number the insertion of the two `in-review` rows has moved

#### Scenario: Transition legality is checked before the recovery gate

- **WHEN** an edit asks to mark a **stale** `in-progress` entry `done`
- **THEN** the refusal names the illegal transition and the never-`done` rule, and does **not** instead
  print the availability table, because no disposition could satisfy the request

#### Scenario: A transition absent from the table is refused

- **WHEN** an edit requests `done` → `ready`
- **THEN** the command refuses, because no such row exists

#### Scenario: `/ptp:backlog-edit` still refuses `blocked → done` after the guarded rows land

- **WHEN** a user instructs `/ptp:backlog-edit <id>` to set a `blocked` entry's status to `done`, even
  after `/ptp:backlog-continue` exists
- **THEN** the command refuses, naming the transition as the `blocked` → `done` row, owned exclusively
  by `/ptp:backlog-continue`
