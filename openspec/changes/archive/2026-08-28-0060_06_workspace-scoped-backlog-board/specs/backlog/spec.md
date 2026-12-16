## MODIFIED Requirements

### Requirement: A single canonical skill owns the backlog board contract

The system SHALL provide a single canonical skill (`ptp-backlog`) that owns the epic backlog's store
identity, entry model, read protocol, **identity rule**, validation vocabulary, and ready-set
definition — the same single-source-of-truth pattern as `ptp-branch-guard` (branch safety),
`ptp-codex-mode` (the reviewer gate), `ptp-agent-roles` (role resolution), and `ptp-parallel-fanout`
(fan-out safety). Commands SHALL reference this skill rather than restating any part of the contract. No
artifact SHALL describe that skill as owning an **id-allocation** rule, none existing.

The backlog SHALL be stored on **one GitHub Projects v2 board per workspace root**, resolved through the
configuration and capability preflight that the GitHub Projects transport contract owns. Because that
configuration resolves at the workspace root, a second workspace in the same repository SHALL be able to
carry its own board **without any repository-level edit**, and a repository whose workspace root **is**
the repository root SHALL resolve the same single board it resolves today. There SHALL be no local backlog file, no second store,
and no fallback store of any kind. No ptp command SHALL read, create, modify, or delete
`openspec/backlog.json`.

A backlog file left on disk by an earlier ptp SHALL be treated as legacy data: it SHALL NOT be read,
parsed, validated, migrated, moved, or deleted, and ptp SHALL NOT add, modify, or remove any ignore or
attribute rule covering it.

No part of the backlog contract SHALL rely on version control, or on any other external mechanism, as a
recovery mechanism for a lost or overwritten backlog write — the board is not assumed to be backed up by
anything.

#### Scenario: A command needs the entry model or the validation rules

- **WHEN** a ptp command needs the backlog's store identity, field set, read protocol, identity rule,
  validation problem codes, or ready-set definition
- **THEN** it references the `ptp-backlog` skill for them, rather than restating any of them

#### Scenario: A second workspace gets its own board with no repository-level edit

- **WHEN** a repository holds two workspace roots and only the second one's workspace config names a
  board
- **THEN** the second workspace resolves that board, the first resolves whatever the outer layers give
  it, and no configuration outside that second workspace had to change

#### Scenario: A legacy backlog file is left untouched

- **WHEN** a repository contains an `openspec/backlog.json` written by an earlier ptp and any backlog
  command runs
- **THEN** the file is neither read nor parsed nor migrated nor deleted, and no backlog operation depends
  on it in any way

## ADDED Requirements

### Requirement: The change-prefix set, the `runBaseline` snapshot, and the reconciliation diff share one resolved workspace root

The 4-digit change-prefix set SHALL keep its single definition, and that definition SHALL be computed
under the **resolved workspace root** of the invocation performing the computation, so that the
`runBaseline` snapshot and the reconciliation diff are taken over the identical set **at the identical
root**. A diff whose two sides were scanned at different workspace roots SHALL NOT be described as
meaningful.

`runBaseline` SHALL NOT gain a workspace field, no entry field SHALL be added, and the store's version
marker SHALL remain `1`. The cross-invocation case — a baseline snapshotted under one workspace root and
reconciled under another — SHALL therefore be met by **disclosure rather than prevention**: every
reconciliation and every settling edit SHALL name the workspace root it scanned the current set at, so a
diff taken against a baseline from elsewhere is visible in the report rather than silent. No artifact
SHALL assert that such a mismatch occurred, the store carrying nothing with which to establish it.

#### Scenario: Reconciliation names the root it scanned

- **WHEN** a stale `in-progress` entry is reconciled before a settling edit
- **THEN** the report names the workspace root the current prefix set was computed at, alongside the
  recovered prefixes

#### Scenario: No schema field is added for the workspace

- **WHEN** the entry model and the version marker are inspected after this change
- **THEN** no workspace field exists on any entry, the recognized field set is unchanged, and the
  supported version is still `1`
