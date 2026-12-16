# backlog — delta for 0045_02_configurable-status-options

The write-side half. `ptp-backlog-write` today names *the `Status` custom field* as `status`'s carrier
and never says **which option value** goes into it — the mapping was implicit in a fixed table, and the
read contract deferred the missing-option case to *"the write path's problem"*, a problem the write path
never defined. Once the table is configurable that case is genuinely reachable, so this delta adds the
rule as **one new requirement**.

It deliberately does **not** MODIFY *Backlog writes are dispatched in a deterministic ordered sequence
with `status` last*, which `0045_01_node-id-entry-identity` already MODIFIES. Restating that
requirement's body a second time would make the two deltas fragilely order-dependent, and the
option-selection rule is a genuinely new obligation rather than an amendment to the sequence.

## ADDED Requirements

### Requirement: The status commit selects a board option from the resolved table and refuses when none exists

When an operation commits a `status` value, it SHALL write the board `Status` option whose **normalized
name** — trimmed and compared case-insensitively, the same normalization the read applies — is the
**first** name in the **resolved status-option table**'s row for that status **that the board's `Status`
field actually offers**. The selection SHALL be deterministic: it SHALL NOT depend on board option order,
option position, option color, or any preference of ptp's own beyond the order of names in the resolved
row, which is the user's own ordering.

Under the default table this SHALL select the option a board set up per the documented board setup
actually carries: the `pending` row being `pending` then `Todo`, a board offering `Todo` and not
`pending` SHALL be written `Todo`. A rule that always wrote a row's first name regardless of what the
board offers SHALL NOT be adopted.

**Where the resolved row does not identify exactly one board `Status` option — because the field offers
NONE of the row's names, or because it offers MORE THAN ONE option whose normalized name matches the
selected name — the operation SHALL be REFUSED on the pre-dispatch snapshot, BEFORE the existence
stage.** Nothing SHALL be dispatched and the operation's verdict SHALL be `refused`. The refusal SHALL
name: the entry, the target status, the resolved row's accepted names, the board's actual `Status`
option names, and both repairs — configuring `backlog.statusOptions`, or fixing the options on the board.
It SHALL restate that ptp creates no `Status` option.

The ambiguous branch SHALL NOT be resolved by picking one of the matching options, whether by board
option order, position, color, or declaration order — that is the very board-order dependence the
selection rule above forbids, and it mirrors the `never resolved by picking one` doctrine already applied
to a normalized-name collision on a required carrier. The ambiguity SHALL be a **write** concern only:
an item carries exactly one option and every matching option normalizes into the same row, so the read's
`status` SHALL remain unambiguous and SHALL NOT raise a problem on this ground.

The refusal SHALL be a **state-derived** check evaluated on the snapshot, which the writer contract
already permits to refuse; it SHALL NOT introduce a new stage, a new verdict, or a new ordering concept.

**The pre-existence placement SHALL be justified rather than left as a detail.** On a creating operation
a refusal taken at the commit stage would leave an item already created with no `Status`, which is an
entry carrying a `malformed-entry` on `status` that withholds the ready set for the whole backlog — and
the orphan repair for it is *set the item's `Status` to `pending`*, which is the very write that has no
option to select. A commit-time refusal would therefore manufacture an **unrepairable** orphan out of a
configuration typo. Refusing first SHALL leave **no item** on the board.

This rule SHALL NOT be reported as the existing **no-op** refusal, which covers the different case of a
`status` write that changes nothing on a board that does carry the option. It SHALL NOT alter the
status-commit invariant, which governs what must have landed before a commit is dispatched rather than
whether a commit is dispatchable at all.

#### Scenario: The first offered name in the row is written

- **WHEN** the resolved `pending` row is `pending`, `Todo` and the board's `Status` field offers `Todo`
  but not `pending`
- **THEN** the commit writes the `Todo` option

#### Scenario: The row's ordering is the user's

- **WHEN** the resolved `in-progress` row is `Doing`, `WIP` and the board offers both options
- **THEN** the commit writes `Doing`, the first name in the row

#### Scenario: A creation whose status has no board option creates nothing

- **WHEN** `/ptp:backlog-add` would commit `pending`, and the board's `Status` field offers no option
  matching any name in the resolved `pending` row
- **THEN** the operation is refused on the snapshot before the existence stage, no item is created, no
  write is dispatched, the verdict is `refused`, and the refusal names the target status, the row's
  accepted names, the board's actual options, and both repairs

#### Scenario: An edit whose status has no board option refuses without writing payload

- **WHEN** an edit would commit `cancelled`, and the board offers no option matching any name in the
  resolved `cancelled` row
- **THEN** the operation is refused before any dispatch, no payload row is written, and the entry is
  left exactly as the snapshot found it

#### Scenario: Two board options matching the same name refuse rather than pick one

- **WHEN** the resolved `done` row is `done`, `Done` and the board's `Status` field offers two distinct
  options named `Done` and `done`
- **THEN** the commit is refused on the snapshot before the existence stage, naming both matching
  options, and no option is chosen by board order, position, or color — while a read of an item carrying
  either option still yields `status` `done` with no problem raised

#### Scenario: The refusal is not reported as a no-op

- **WHEN** the refusal fires because the board carries no matching option
- **THEN** it is reported as a refusal naming the missing option, and not as the no-op refusal reserved
  for a status write that would change nothing
