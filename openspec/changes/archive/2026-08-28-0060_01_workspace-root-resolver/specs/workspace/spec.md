# workspace Specification

## ADDED Requirements

### Requirement: One shipped skill owns the workspace-root contract

PTP SHALL carry the workspace-root contract as a single document at `skills/ptp-workspace/SKILL.md`,
tracked in git and shipped with the plugin. That document SHALL be the sole normative statement of what
a workspace root is, how it is resolved, how an explicit override is validated, and how the workspace
slug is derived. Every command, skill, agent, or workflow needing any of those rules SHALL reference
this skill rather than restate them.

`scripts/ptp-resolve-workspace.js` SHALL be a **derived** surface: it SHALL introduce no workspace rule
the skill does not state, SHALL cite the skill as the owner, and SHALL be edited in the same change as
the owner. Where the script disagrees with the skill, the skill SHALL win.

The contract SHALL NOT be placed under `openspec/`, because that directory is gitignored in this
repository and therefore is neither committed, reviewed, nor shipped to a repository that installs the
plugin.

#### Scenario: The owner is tracked and shipped

- **WHEN** `git ls-files skills/ptp-workspace/SKILL.md` is run at the repository root
- **THEN** the file is listed, and no normative statement of the workspace contract exists under
  `openspec/specs/` outside this capability's requirement record

#### Scenario: The script adds no rule of its own

- **WHEN** `scripts/ptp-resolve-workspace.js` is compared against the skill
- **THEN** every workspace rule it implements is stated by the skill, and the script names the skill as
  the authority

### Requirement: The workspace root is the nearest enclosing directory holding openspec, bounded by the git root

Resolution SHALL start at the working directory and walk upward, directory by directory, and SHALL
return the first directory that contains an `openspec/` directory. The walk SHALL examine the git
repository root and SHALL stop there: no ancestor above the git root SHALL be examined.

The git repository root SHALL be the nearest directory at or above the working directory containing a
`.git` entry, that entry counting whether it is a directory or a file. Resolution SHALL NOT invoke git.

When no directory at or below the git root contains `openspec/`, resolution SHALL fail with the code
`no-workspace`. When no `.git` entry is found at or above the working directory, resolution SHALL fail
with the code `no-git-root` rather than continuing to the filesystem root.

#### Scenario: A nested product directory resolves to itself

- **WHEN** resolution runs from `<repo>/products/foo/src`, where `<repo>/products/foo/openspec/` and
  `<repo>/openspec/` both exist and `<repo>/.git` exists
- **THEN** the workspace root is `<repo>/products/foo`, the nearer `openspec/` winning over the one at
  the git root

#### Scenario: A directory above the git root is never examined

- **WHEN** resolution runs inside a git repository whose tree contains no `openspec/` at all, while the
  repository's parent directory does contain one
- **THEN** resolution fails with `no-workspace` and does not return the parent's directory

#### Scenario: Outside a repository resolution fails rather than walking to the filesystem root

- **WHEN** resolution runs from a directory with no `.git` entry at or above it
- **THEN** resolution fails with `no-git-root`

### Requirement: A repository whose openspec sits at the git root resolves to the git root

Resolution SHALL return the git root as the workspace root when the git root itself contains
`openspec/` and no nearer ancestor of the working directory does, and the derived slug SHALL be empty.

This SHALL make an existing single-product repository resolve identically to its behavior before this
capability existed, whatever subdirectory the working directory sits in.

#### Scenario: A single-product repository is unchanged

- **WHEN** resolution runs from any subdirectory of a repository whose only `openspec/` is at the git
  root
- **THEN** the workspace root is the git root and the slug is the empty string

### Requirement: An explicit workspace argument overrides the walk and is validated

The resolver SHALL accept `--workspace <path>`. When it is supplied, the upward walk SHALL NOT run and
the supplied path SHALL be used instead, resolved against the working directory when it is relative.

The supplied path SHALL be validated, in this order, each failure carrying its own code: it SHALL exist
(`workspace-missing`); it SHALL be a directory (`workspace-not-a-directory`); it SHALL contain an
`openspec/` directory (`workspace-no-openspec`); and it SHALL be at or below the git repository root
(`workspace-outside-git-root`). The git root used for the last check SHALL be the one discovered from
the working directory, not from the supplied path, so an override naming a different repository is
rejected.

#### Scenario: A valid override wins over the walk

- **WHEN** resolution runs from `<repo>/products/foo` with `--workspace <repo>/products/bar`, both
  holding `openspec/`
- **THEN** the workspace root is `<repo>/products/bar`

#### Scenario: A non-existent or non-directory override is rejected before any later check

- **WHEN** `--workspace` names a path that does not exist, or names an existing path that is not a
  directory
- **THEN** resolution fails with `workspace-missing` in the first case and
  `workspace-not-a-directory` in the second, and neither the `openspec/` check nor the git-root
  containment check runs

#### Scenario: An override outside the repository is rejected

- **WHEN** `--workspace` names an existing directory containing `openspec/` that lies outside the git
  root discovered from the working directory
- **THEN** resolution fails with `workspace-outside-git-root`

#### Scenario: An override without openspec is rejected

- **WHEN** `--workspace` names an existing directory that contains no `openspec/` directory
- **THEN** resolution fails with `workspace-no-openspec`

### Requirement: The workspace slug is derived from the path, which remains the identity

The slug SHALL be the workspace root's path relative to the git root, lowercased, with every run of
characters outside `[a-z0-9]` collapsed to a single `-` and leading and trailing `-` removed. Path
separators SHALL therefore become `-`, so a workspace at `products/foo` SHALL carry the slug
`products-foo`.

The slug SHALL be empty **exactly** when the workspace root is the git root, and non-empty for every
other workspace, so a consumer MAY read emptiness as "this is the root workspace" and omit whatever
segment it would otherwise add.

Because the collapse-and-trim yields the empty string for any relative path carrying no `[a-z0-9]`
character at all — a directory named `_`, or one written in a non-Latin script — the derivation above
does not by itself preserve that property. When it would yield the empty string for a workspace root
that is **not** the git root, the slug SHALL instead be `ws-` followed by the first eight lowercase
hexadecimal characters of the SHA-256 of the `/`-separated relative path. The substituted slug is
non-empty, is a single segment, and contains only `[a-z0-9-]`, so emptiness stays a reliable "this is
the root workspace" test for every consumer.

The workspace root **path** SHALL be the workspace's identity; the slug SHALL be a derived label. This
capability SHALL NOT detect slug collisions between distinct workspaces, and a later capability that
keys on the slug SHALL own that concern.

#### Scenario: A nested workspace carries a path-derived slug

- **WHEN** the workspace root is `<repo>/products/foo`
- **THEN** the slug is `products-foo`

#### Scenario: The root workspace carries the empty slug

- **WHEN** the workspace root equals the git root
- **THEN** the slug is the empty string and no other workspace produces an empty slug

#### Scenario: A workspace whose path collapses to nothing still carries a non-empty slug

- **WHEN** the workspace root is `<repo>/_`, whose path relative to the git root carries no
  `[a-z0-9]` character
- **THEN** the slug is `ws-` followed by eight lowercase hexadecimal characters rather than the empty
  string, and `isRoot` is false

### Requirement: The resolver emits one machine-readable result or one named failure

On success `scripts/ptp-resolve-workspace.js` SHALL write to stdout exactly one JSON object and exit
`0`. The object SHALL carry at least `workspaceRoot`, `gitRoot`, `relative`, `slug`, `isRoot`, and
`source`. `workspaceRoot` and `gitRoot` SHALL be absolute paths with `/` as the separator; `relative`
SHALL be the workspace root's path relative to the git root, `/`-separated and empty at the root;
`isRoot` SHALL be `true` exactly when the workspace root equals the git root — the same condition
the empty slug encodes, decided from the paths rather than from the slug; and `source` SHALL be
`override` when `--workspace` was supplied and `walk` otherwise.

On failure it SHALL write nothing to stdout, SHALL write to stderr one JSON object carrying a `code`
from the closed set `no-git-root`, `no-workspace`, `workspace-missing`, `workspace-not-a-directory`,
`workspace-no-openspec`, `workspace-outside-git-root`, together with a human-readable `message`, and
SHALL exit `1`.

The accepted command line SHALL be exactly zero or one `--workspace <path>` pair and nothing else. A
`--workspace` with no path after it, a second `--workspace`, and any other argument SHALL each be a
usage error: stdout empty, a human-readable usage message on stderr, and exit `2` — never one of the
six resolution codes and never exit `1`.

#### Scenario: A successful resolution is parseable from stdout alone

- **WHEN** resolution succeeds
- **THEN** stdout parses as a single JSON object carrying the six named fields, and the process exits 0

#### Scenario: A failure leaves stdout empty

- **WHEN** resolution fails for any of the six named reasons
- **THEN** stdout is empty, stderr parses as a JSON object whose `code` is that reason, and the process
  exits 1

#### Scenario: A malformed command line is a usage error rather than a resolution failure

- **WHEN** the resolver is invoked with `--workspace` and no path after it, with `--workspace` given
  twice, or with any argument other than one `--workspace <path>` pair
- **THEN** stdout is empty, a usage message is written to stderr, and the process exits 2 rather than 1

### Requirement: Defining workspace resolution changes no existing behavior

Introducing this capability SHALL change no existing ptp behavior. No file under `commands/`,
`agents/`, or `workflows/` SHALL be modified, and no pre-existing file under `skills/` SHALL be
modified other than by this change's own additions. No existing capability's specification SHALL be
amended except `skill-behavior-tests`, which gains the pass that executes this resolver's cases.

Telemetry SHALL remain repository-anchored: `telemetry.root` stays repo-relative and a repository keeps
exactly one telemetry store, whatever workspace a run resolves. This capability SHALL NOT re-anchor any
`openspec/` path used by an existing command, SHALL NOT introduce a configuration merge, SHALL NOT
change any branch name, and SHALL NOT change the backlog board; those belong to later slices of this
epic.

#### Scenario: The change touches only its own new surfaces

- **WHEN** the change's file list is inspected after it is applied, disregarding its own
  `openspec/changes/0060_01_workspace-root-resolver/` planning artifacts
- **THEN** it adds `skills/ptp-workspace/`, `scripts/ptp-resolve-workspace.js`, and `tests/cli/`,
  modifies only `scripts/ptp-skill-behavior-tests.js`, and modifies no file under `commands/`,
  `agents/`, or `workflows/`

#### Scenario: Telemetry stays repo-anchored

- **WHEN** the telemetry surfaces are inspected after this change
- **THEN** `telemetry.root` is still repo-relative, one store per repository, and no telemetry file was
  edited
