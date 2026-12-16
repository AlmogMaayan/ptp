# backlog-github-projects — the board write surface (0047_04)

## ADDED Requirements

### Requirement: The board's write surface is one project field, and the surviving surface is stated plainly

The plugin SHALL state, in the write contract and in the README, the **surviving write surface** on the
consolidated GitHub Projects MCP transport: the board is fully **readable**, and the only **writable**
carrier is the `Status` custom field. It SHALL be stated as a plain capability statement, not as a caveat
buried in a refusal.

The statement SHALL name the consequences a user acts on: **entries are added by hand on the board**;
`/ptp:backlog-add` and `/ptp:backlog-run` refuse; `/ptp:backlog-edit` performs status transitions only; and
`/ptp:backlog-continue` settles an epic to `done` in its common case.

The README SHALL **cite** the write path's affordance table rather than reproducing it, so the capability
is stated in exactly one place and the documentation cannot drift from the contract.

The floor of **exactly one required custom field** SHALL be unchanged, no new board custom field SHALL be
required, and **no board-setup migration** SHALL be imposed by this change. A board that worked before SHALL
keep working for the operations that survive.

#### Scenario: The README states the write surface

- **WHEN** the README's backlog documentation is read
- **THEN** it states that reads are available and writes are the `Status` field only, names the two
  commands that refuse and the two that partly survive, and cites the write path's affordance table rather
  than copying it

#### Scenario: No new board setup is required

- **WHEN** a user's existing board is used after this change
- **THEN** no new custom field is required, no column is renamed, no item is rewritten, and every read
  behaves exactly as before

### Requirement: A hand-added card is the primary creation path and remains repairable

With item creation unperformable, the rule that **every board item is a backlog entry** SHALL be stated as
the **primary** creation path rather than a tolerated one, and the artifacts SHALL state what a user must
do after adding a card: set its `Status` on the board, or repair it through `/ptp:backlog-edit`.

The artifacts SHALL state the consequence of leaving it unset: an unset `Status` is a structural
`malformed-entry`, so every entry still renders and **the ready set is withheld for the whole backlog**
until it is repaired.

The repair SHALL remain reachable through ptp: `/ptp:backlog-edit`'s repair of an unset or out-of-enum
`status` on an entry whose `runBaseline` is null dispatches the `Status` carrier alone and is therefore
performable.

#### Scenario: A hand-added card is adopted as an entry

- **WHEN** a user adds a card to the board by hand and sets no `Status`
- **THEN** `/ptp:backlog` renders it as an entry carrying a structural `malformed-entry` on `status`, the
  ready set is withheld, and the view names `/ptp:backlog-edit` as the repair

#### Scenario: The repair loop closes

- **WHEN** `/ptp:backlog-edit` repairs that card's unset `status` to `backlog` and its `runBaseline` is null
- **THEN** the repair dispatches the `Status` carrier alone, completes, and the ready set is no longer
  withheld on that ground
