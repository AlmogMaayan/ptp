## MODIFIED Requirements

### Requirement: Selector resolution and epic allocation scan the resolved workspace

The §3 resolution algorithm's folder listing and the §4 local scan SHALL be anchored to the
resolved workspace root: resolution SHALL list folder names under
`<resolved workspace root>/openspec/changes/`, and the local scan SHALL scan both that directory and
`<resolved workspace root>/openspec/changes/archive/` with each leading `YYYY-MM-DD-` prefix stripped.
The workspace root SHALL be resolved **once** per command invocation and reused, never re-derived per
resolved change.

The local scan SHALL also scan `<resolved workspace root>/openspec/epics_00/` with each leading `YYYY-MM-DD-` prefix stripped.  A missing `epics_00/` directory adds nothing.  An epic container folder SHALL count toward the epic numbers in use wherever it sits.

Epic counters SHALL be **per-workspace**.  Under `epic-id-generator: github`, with a git remote seeded per §4, one workspace's allocated number SHALL be unique across its branches, worktrees and clones.  Under `self`, the number SHALL come from the local scan alone, so two branches, worktrees or clones of one workspace MAY allocate the same number.  Two workspaces in one repository MAY still allocate the same number.  The branch-naming consequence of that is owned by `ptp-branch-guard` and SHALL NOT be addressed here.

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
- **THEN** its local scan covers the resolved workspace's `openspec/changes/` and `openspec/changes/archive/`, and
  an epic number used or claimed only in a different workspace does not prevent its allocation here

#### Scenario: Epic allocation counts an archived epic container

- **WHEN** the highest epic in use appears only as `openspec/epics_00/2026-09-25-0091_00_x`, and no remote claim is higher
- **THEN** the next allocated epic is `0092`

#### Scenario: A failed resolution names the workspace it searched

- **WHEN** a bare id matches no folder in the resolved workspace
- **THEN** the STOP message states both the id and the resolved workspace root that was scanned

### Requirement: Epic allocation claims its number on the git remote

Every §4 producer SHALL allocate a fresh epic by running `node scripts/ptp-allocate-epic.js --workspace <resolved workspace root>`, under either `epic-id-generator` value.  The script resolves the key itself.  Its read, claim, remote and seed behavior is owned by the `epic-allocation` capability.

§4 SHALL own the validity of the top-level `epic-id-generator` key: values `self` and `github`, matched exactly, default `self`.  Under `self` the script SHALL allocate from the local scan and SHALL touch no git remote.  Under `github` it SHALL claim the number on the git remote.

On exit 0 the producer SHALL take stdout's one `NNNN` line as `epic_str`.  A stderr notice on exit 0 means the no-remote local-scan fallback, which only `github` can produce, and the producer's report SHALL carry it.  On exit 1 (a STOP) or exit 2 (a usage error) the producer SHALL relay stderr verbatim and SHALL write nothing.

Under `github`, the claim push SHALL be the one push ptp makes outside `ptp-deploy`.  It SHALL write a commit over the empty tree to a non-branch ref and SHALL move no branch.  `skills/ptp-deploy/SKILL.md` SHALL name it beside its own exception, and `/ptp:backlog-run`'s never-push statements SHALL except it, each only under `github`.

A path that allocates no epic SHALL claim nothing: a §4b re-cut, a §4c container input, and a preserved full story id.

§4 SHALL document a one-time `--seed` run from the clone that holds the workspace's `openspec/` history, as a `github`-only step that the script refuses under `self`.

#### Scenario: A second clone gets a fresh number

- **WHEN** `epic-id-generator` is `github`, clone A allocates `0093`, and clone B of the same workspace, whose local scan stops at `0092`, allocates next
- **THEN** clone B gets `0094`

#### Scenario: A remote failure stops before any write

- **WHEN** `epic-id-generator` is `github` and the script exits 1 because the remote refuses the push
- **THEN** the producer relays the script's stderr verbatim and creates no folder

#### Scenario: No remote falls back to the local scan

- **WHEN** `epic-id-generator` is `github`, the repository has no git remote, and the script exits 0 with a stderr notice
- **THEN** the producer uses the printed number, and its report carries the script's stderr notice

#### Scenario: A re-cut pushes nothing

- **WHEN** `/ptp:plan-multiple` re-cuts a `NEEDS SPLIT` change per §4b
- **THEN** no allocation runs and no claim is pushed

#### Scenario: The default allocates locally and pushes nothing

- **WHEN** no configuration layer sets a valid `epic-id-generator` and a producer allocates a fresh epic
- **THEN** the producer runs the same script command, takes the local scan's next number, and no claim is pushed
