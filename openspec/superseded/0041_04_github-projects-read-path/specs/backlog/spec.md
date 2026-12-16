## MODIFIED Requirements

### Requirement: `/ptp:backlog` renders a read-only view of the backlog

The system SHALL provide a `/ptp:backlog` command that renders the backlog and computes nothing
beyond what the `ptp-backlog` skill defines.

The command SHALL be strictly read-only: it SHALL NOT create any file — **including
`openspec/backlog.json` itself** — SHALL NOT modify or delete any file, SHALL run no git command,
SHALL run no `openspec validate`, and SHALL run no branch guard, in the same exemption
`/ptp:status` and `/ptp:version` hold. It SHALL NOT be wrapped in a `ptp-run-at-model` main run. Under a
store that is not a file the same posture SHALL hold against that store: the command SHALL create nothing
on it and SHALL modify nothing on it.

The command SHALL accept **no argument and no change selector**. An argument SHALL be reported as
unsupported in a single diagnostic line preceding the header; the backlog view rendered below that
line SHALL be identical to the no-argument rendering — the argument SHALL NOT filter, reorder, or
otherwise alter it — and nothing SHALL be written.

When the backlog document carries no **fatal** validation problem, its output SHALL contain these
sections: a **header** (the **resolved store's identity**, the `version`, and the entry
count — or, when the store holds no backlog yet, a statement that no backlog exists yet naming
`/ptp:backlog-add` as the way entries are added); an **entries** table in canonical ascending-numeric-id
order carrying each entry's id, title, status, `dependsOn`, the unsatisfied subset of `dependsOn` with each
blocker's status, its `changeEpics` links counted by `attribution`, and a flags cell; a **ready set**
section (§ the suppression requirement
below); an **attention** section; a **validation** section listing one row per problem or an explicit
statement that no problems were found; and a **recommendation** line naming the next ptp command.

**The store's identity is backend-dependent, and is the only header value *this* requirement makes
backend-dependent.** For the `local-files` backend it SHALL be the backlog file's path, exactly as before.
For a backend whose store is not a file it SHALL be that backend's own identifier of the store, as that
backend's capability defines. The header SHALL NOT name `openspec/backlog.json` when the resolved store is
not that file. This clause SHALL NOT be read as closing the header: another capability MAY specify an
additional header line of its own (a transport-status line, for instance), and such a line SHALL be governed
by that capability rather than by this requirement.

When a **fatal** validation problem is present, the view SHALL instead render the header, the
validation section naming that problem, and the recommendation line **only** — no entries table, no
ready set, and no attention section — because a fatal problem means nothing further can be computed.
In that header the **store's identity** SHALL always be shown, and any value that is uncomputable under the
problem (the `version` and/or the entry count — an unparseable store has neither) SHALL be rendered as
`unavailable` rather than guessed. It SHALL still write nothing.

The attention section SHALL surface every entry holding a `folder-diff-unconfirmed` `changeEpics` id
and every entry holding an undispositioned `attributionWarnings` prefix, and SHALL distinguish all
three `attribution` values, so a provisional or human-vouched link is never presented as an
authoritative one.

#### Scenario: The view runs against a repository with no backlog file

- **WHEN** `/ptp:backlog` runs under the `local-files` backend and `openspec/backlog.json` does not exist
- **THEN** it reports that no backlog exists yet and names how entries are added, and it creates no
  file — the repository still contains no `openspec/backlog.json` afterwards

#### Scenario: The header names the resolved store and not the default one

- **WHEN** `/ptp:backlog` runs under a backend whose store is not a file
- **THEN** the header shows that backend's identifier of the store as the store identity, does not name
  `openspec/backlog.json`, and shows it in the fatal rendering too

#### Scenario: The view surfaces provisional change-epic links

- **WHEN** an entry holds a `changeEpics` element whose `attribution` is `folder-diff-unconfirmed`
- **THEN** the attention section names that entry and that link as provisional, distinctly from links
  attributed `terminal-report` or `user-confirmed-reconciliation`

#### Scenario: The view rejects an argument without changing its output

- **WHEN** `/ptp:backlog BK-0003` is invoked
- **THEN** the argument is reported as unsupported, the full backlog view is rendered unchanged, and
  nothing is written
