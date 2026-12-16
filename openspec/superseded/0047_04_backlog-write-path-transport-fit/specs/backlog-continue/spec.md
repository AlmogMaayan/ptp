# backlog-continue — the resume write's affordance check (0047_04)

## ADDED Requirements

### Requirement: The resume write survives exactly when its payload is vacuous

The resume write SHALL remain performable when the target entry's `runBaseline` is **null**: its clear is
then `skipped-identical`, its `changeEpics` retention plans **no row**, and the `Status` carrier is
therefore the **only** dispatched carrier.

The artifacts SHALL record that this is the case the command's own sources produce — an entry reached
through `in-progress` → `blocked` or `in-progress` → `in-review` carries a null `runBaseline` — so the
common path is unaffected by the write path's affordance constraints.

The resume write SHALL be **refused** when the target's `runBaseline` is **non-null**, a shape only a hand
edit produces: the clear is then a real row on the item body, which has no affordance. The refusal SHALL
name the carrier, the `runBaseline` clear riding it, and the missing affordance, and SHALL NOT offer a
partial write that commits `done` without the clear.

The ground SHALL be a **condition within the command's existing single refusal contract**, and **no second
refusal contract** SHALL be added.

Guard 3's write shape, its same-invocation proof, and the two rows it governs SHALL be **unchanged**.

#### Scenario: The common case still settles the epic

- **WHEN** `/ptp:backlog-continue` is invoked bare against a `blocked` or `in-review` entry whose
  `runBaseline` is null, and its review-full and archive sequence settles every recorded prefix
- **THEN** the resume write dispatches the `Status` carrier alone and commits `done`

#### Scenario: A hand-edited baseline refuses rather than committing a partial settle

- **WHEN** the target entry's `runBaseline` is non-null
- **THEN** the command refuses, naming the item body and the `runBaseline` clear riding it, and `done` is
  not committed without the clear

### Requirement: The resume write's affordance check runs at target selection and again at the snapshot

`/ptp:backlog-continue` SHALL evaluate the affordance check at **target selection**, against the resolved
target's `runBaseline` as read there, and SHALL refuse there when the write would be undispatchable.

The artifacts SHALL name the cost this ordering avoids: driving `/ptp:review-full` to convergence and
`/ptp:archive` across every recorded prefix for a settling write that then cannot be dispatched.

The same check SHALL be re-evaluated on the **pre-dispatch snapshot**, and **both points SHALL emit the
same refusal text**, so a user never sees two differently-worded versions of one condition. The artifacts
SHALL record the duplication as deliberate and SHALL name its residual — a hand edit landing between
selection and the snapshot — as falling under the existing attestation that no human is concurrently
editing the board.

#### Scenario: No review-and-archive sequence is driven for an undispatchable write

- **WHEN** target selection resolves an entry whose `runBaseline` is non-null
- **THEN** the command refuses at selection, before any `/ptp:review-full` or `/ptp:archive` is invoked

#### Scenario: The two refusal points read identically

- **WHEN** the refusal fires at target selection in one invocation and at the pre-dispatch snapshot in
  another
- **THEN** the two refusals carry the same text, naming the same carrier, field, and missing affordance

### Requirement: The issue-text fix-pass flow performs no board write and is unaffected

The issue-text flow SHALL be recorded as **unaffected** by the write path's affordance constraints: it
performs no status transition and no board write of any kind, so no affordance check applies to it and it
SHALL NOT be refused on this ground.

#### Scenario: A fix pass still runs when the resume write would refuse

- **WHEN** `/ptp:backlog-continue "the retry loop still drops the last event"` targets an entry whose
  `runBaseline` is non-null
- **THEN** the fix pass runs as before, writes no status, and is not refused on the affordance ground
