# epic-allocation Specification

## Purpose
TBD - created by archiving change 0092_01_epic-allocate-script. Update Purpose after archive.

## Requirements

### Requirement: The allocator reads the workspace's own claims and the local scan

The repository SHALL carry a zero-dependency Node script, `scripts/ptp-allocate-epic.js`, run as `node scripts/ptp-allocate-epic.js --workspace <root> [--seed]`.  It SHALL take `<root>` verbatim and STOP when `<root>` holds no `openspec/` directory.

Under `github`, the script SHALL derive the workspace slug with `deriveSlug`, which `scripts/ptp-resolve-workspace.js` SHALL export.  The claim namespace SHALL be `refs/ptp/epics/` for the root workspace and `refs/ptp/<slug>/epics/` otherwise.

Under `github`, it SHALL read the remote's refs with `git ls-remote` and count only refs that match `^<namespace>\d{4}$` exactly.  It SHALL take the maximum of that number and the local scan of `ptp-change-selector` §4.  That scan covers `openspec/changes/` as is, and `openspec/changes/archive/` and `openspec/epics_00/` with leading `YYYY-MM-DD-` prefixes stripped.

On success it SHALL exit 0 and print exactly one line, the 4-digit epic number, with an empty stderr except for the no-remote notice below.  A STOP SHALL exit 1 with an empty stdout and a message on stderr.  A usage error SHALL exit 2.

#### Scenario: Remote claims outrank a lower local scan

- **WHEN** the remote holds `refs/ptp/epics/0007` and the local scan's highest epic is `0005`
- **THEN** the script claims and prints `0008`

#### Scenario: Another namespace and near-miss refs are ignored

- **WHEN** a root workspace's remote holds `refs/ptp/products-foo/epics/0090` and `refs/ptp/epics/12345`
- **THEN** neither ref counts toward the root workspace's maximum

#### Scenario: A nested workspace claims under its slug

- **WHEN** the workspace is `products/foo` inside the git root
- **THEN** the claim ref is `refs/ptp/products-foo/epics/<NNNN>`, and the slug equals the one `scripts/ptp-resolve-workspace.js` reports

### Requirement: A claim is a fresh empty-tree commit pushed under an absent-ref lease

Under `github`, the script SHALL reserve `max + 1` by pushing a new `git commit-tree` commit over the empty tree with `--force-with-lease=<ref>:` and `--porcelain`.  The commit message SHALL carry the current branch name and a random nonce.

Only a porcelain `*` (new reference) result for `<ref>` SHALL count as a win.  Any other result, except an unreachable push (next requirement), SHALL trigger a fresh `ls-remote`.  If `<ref>` is now listed, a normal run SHALL retry from a fresh read, five attempts in total, then STOP, and a `--seed` run SHALL treat the claim as done.  If `<ref>` is not listed, the script SHALL STOP, naming the remote URL.

#### Scenario: A lost race moves to the next number

- **WHEN** another claimant takes `<ref>` between the read and the push
- **THEN** the push is rejected, the script sees `<ref>` taken, and it claims the next free number

#### Scenario: Concurrent claimants get distinct numbers

- **WHEN** four claimants run at once against one remote
- **THEN** each prints a different number and each number has a claim ref

#### Scenario: A refusal that takes no ref stops

- **WHEN** the remote's hook refuses the push and `<ref>` stays absent
- **THEN** the script STOPs without retrying and names the remote URL

#### Scenario: An up-to-date result is not a win

- **WHEN** the porcelain line for `<ref>` carries the `=` flag
- **THEN** the script does not report a claim

### Requirement: Every git call is non-interactive and names an unreachable remote

Every git call the script makes SHALL set `GIT_TERMINAL_PROMPT=0` and `GCM_INTERACTIVE=never`.  A network call that exits 128 or times out SHALL STOP.  The message SHALL name the remote URL and suggest an SSH host alias whose key has write access.

#### Scenario: A missing credential stops with the URL

- **WHEN** the remote cannot be reached without a prompt and git exits 128
- **THEN** the script STOPs, naming the remote URL and an SSH host alias

### Requirement: The allocator picks one remote or falls back to the local scan

Under `github`, the script SHALL use `origin` when it exists, else the repository's only remote.  Several remotes without `origin` SHALL STOP.  With no remote, the script SHALL print the local `max + 1`, push nothing, and write one fixed notice line to stderr naming the local-scan fallback.

#### Scenario: No remote falls back

- **WHEN** the key resolves to `github`, the repository has no remote, and the local scan's highest epic is `0005`
- **THEN** the script exits 0, prints `0006`, creates no ref, and stderr holds exactly the fallback notice line

#### Scenario: Ambiguous remotes stop

- **WHEN** the repository has remotes `a` and `b` and no `origin`
- **THEN** the script STOPs

### Requirement: Seed mode claims the local maximum itself

Under `github`, with `--seed`, the script SHALL claim the local maximum itself, with no `+1`, when it is above zero and above the remote maximum.  Otherwise it SHALL claim nothing.  It SHALL print the namespace's highest claim after the run.  `--seed` with no remote SHALL STOP.

#### Scenario: Seeding an empty remote

- **WHEN** the remote holds no claim and the local scan's highest epic is `0091`
- **THEN** `--seed` claims and prints `0091`, and a later normal run prints `0092`

#### Scenario: Seeding below the remote claims nothing

- **WHEN** the remote holds `0095` and the local maximum is `0091`
- **THEN** `--seed` creates no ref and prints `0095`

### Requirement: The allocator's self-test runs in the dogfooding suite

The script SHALL carry a `--self-test` that uses only temporary local bare repositories under isolated git configuration.  It SHALL cover every scenario of this capability.  `scripts/ptp-test.js` SHALL run it as the `allocate-epic-self-test` step and name that step in its usage, `--list` and header text.

It SHALL point `PTP_HOME_DIR` at an empty home for its whole run, except inside a case that sets the global layer.  Each fixture workspace SHALL set `epic-id-generator` to `github`, except where a case tests the key itself.

#### Scenario: The suite runs the self-test

- **WHEN** `node scripts/ptp-test.js --list` runs
- **THEN** it prints `allocate-epic-self-test` between `roles-resolver-self-test` and `apply-role-tests`

### Requirement: The allocator resolves the epic-id-generator key before any git call

The script SHALL resolve the top-level key `epic-id-generator` over the layered configuration of `ptp-workspace`, anchored to `<root>`, after the `openspec/` check and before any git call.

The values SHALL be `self` and `github`, matched exactly.  An invalid value SHALL skip that layer only, never STOP, and write nothing to stderr.  With no valid layer the value SHALL be `self`.

Under `self`, the script SHALL spawn no git process.  It SHALL print the local scan's maximum plus one as a 4-digit number, with an empty stderr.  A number above 9999 SHALL STOP.

Under `self`, `--seed` SHALL STOP with the stderr line `ptp-allocate-epic: --seed needs epic-id-generator set to github, and it resolves to self (<layer>)`.  `<layer>` is `default`, `global`, `project` or `workspace`.

#### Scenario: The default is self

- **WHEN** no layer sets the key, the remote holds claim `0007`, and the local highest epic is `0005`
- **THEN** the script prints `0006` with an empty stderr and spawns no git process

#### Scenario: Self needs no git repository

- **WHEN** `<root>` is outside any git repository and its highest local epic is `0003`
- **THEN** under `self` the script prints `0004`

#### Scenario: An invalid value keeps an earlier valid layer

- **WHEN** the project layer sets `github` and the workspace layer sets `GitHub`
- **THEN** `github` from the project layer applies and the script claims on the remote

#### Scenario: A later valid layer wins

- **WHEN** the global layer sets `github` and the project layer sets `self`
- **THEN** the key resolves to `self`, and a nested workspace layer setting `github` resolves it to `github`

#### Scenario: Seeding under self stops

- **WHEN** no layer sets the key and the script runs with `--seed`
- **THEN** it exits 1 and stderr holds the seed line naming `(default)`, with no git process spawned
