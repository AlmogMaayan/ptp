## ADDED Requirements

### Requirement: `--workspace <path>` is stripped before selector classification

The `--workspace` token SHALL be removed from a command's argument string **before** the §2
classification rules run, so it can never be classified as a bare id. Both spellings
`--workspace <path>` and `--workspace=<path>` SHALL be accepted, and a path containing spaces MAY be
quoted.

`--workspace` SHALL join `epic:` and `story:` as a **reserved prefix**: a bare id SHALL NOT start with
it. Stripping SHALL occur before the closed typo-normalization list, and that list SHALL NOT be
extended — a misspelling such as `--workspac` SHALL fall through to bare-id handling and its normal
`no change <id>` STOP.

The stripped value SHALL NOT be discarded: it SHALL be supplied as the override of the
workspace-resolution contract, per the `workspace` capability's requirement that a step resolves its
root once at its entry. Stripping removes the token from the **selector's** input only.

This addition SHALL introduce no new selector form: after stripping, the remaining argument SHALL be
classified and resolved exactly as it is today, and a command invoked with no `--workspace` token SHALL
behave identically to its pre-change behavior.

#### Scenario: The token is stripped, then the remainder is classified

- **WHEN** a command receives `--workspace apps/web epic:0008 story:02`
- **THEN** `--workspace apps/web` is removed first, `epic:0008 story:02` is classified as the
  epic-and-story form, and the workspace token is never treated as a bare id

#### Scenario: The equals spelling is accepted

- **WHEN** a command receives `--workspace=apps/web 0008_02_my-change`
- **THEN** the token is stripped in the same way and `0008_02_my-change` resolves as a bare id

#### Scenario: A misspelled token is not normalized

- **WHEN** a command receives `--workspac apps/web`
- **THEN** the closed typo-normalization list does not correct it, the argument falls through to
  bare-id handling, and resolution STOPs with `no change <id>`

#### Scenario: Omitting the token changes nothing

- **WHEN** a command receives an argument carrying no `--workspace` token
- **THEN** classification and resolution are byte-identical to their pre-change behavior

### Requirement: Selector resolution and epic allocation scan the resolved workspace

The §3 resolution algorithm's folder listing and the §4 epic-allocation scan SHALL be anchored to the
resolved workspace root: resolution SHALL list folder names under
`<resolved workspace root>/openspec/changes/`, and allocation SHALL scan both that directory and
`<resolved workspace root>/openspec/changes/archive/` with each leading `YYYY-MM-DD-` prefix stripped.
The workspace root SHALL be resolved **once** per command invocation and reused, never re-derived per
resolved change.

Because each workspace is scanned independently, epic counters SHALL be **per-workspace**: two
workspaces in one repository may allocate the same epic number, and this is intended. The
branch-naming consequence of that is owned by `ptp-branch-guard` and SHALL NOT be addressed here.

A resolution STOP SHALL name the resolved workspace root: the `no change <id>` STOP and the
`no active changes` STOP SHALL each state which root was scanned, so that a selector aimed at the wrong
workspace is distinguishable from a genuinely missing change.

#### Scenario: Resolution lists only the resolved workspace's changes

- **WHEN** a selector is resolved in a repository holding two workspaces, each with its own
  `openspec/changes/`
- **THEN** only the resolved workspace's folder listing is scanned, and a change existing solely in the
  other workspace does not resolve

#### Scenario: Epic allocation scans one workspace's active and archived folders

- **WHEN** a producer allocates a fresh epic
- **THEN** it scans the resolved workspace's `openspec/changes/` and `openspec/changes/archive/`, and
  an epic number already used in a different workspace does not prevent its allocation here

#### Scenario: A failed resolution names the workspace it searched

- **WHEN** a bare id matches no folder in the resolved workspace
- **THEN** the STOP message states both the id and the resolved workspace root that was scanned
