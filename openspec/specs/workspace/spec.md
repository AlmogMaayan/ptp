# workspace Specification

## Purpose
TBD - created by archiving change 0060_01_workspace-root-resolver. Update Purpose after archive.

## Requirements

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

This capability SHALL NOT re-anchor any `openspec/` path used by an existing command, SHALL NOT
introduce a configuration merge, SHALL NOT change any branch name, and SHALL NOT change the backlog
board; those belong to later slices of this epic.

#### Scenario: The change touches only its own new surfaces

- **WHEN** the change's file list is inspected after it is applied, disregarding its own
  `openspec/changes/0060_01_workspace-root-resolver/` planning artifacts
- **THEN** it adds `skills/ptp-workspace/`, `scripts/ptp-resolve-workspace.js`, and `tests/cli/`,
  modifies only `scripts/ptp-skill-behavior-tests.js`, and modifies no file under `commands/`,
  `agents/`, or `workflows/`

#### Scenario: Telemetry stays repo-anchored

- **WHEN** the workspace capability is inspected after telemetry's removal
- **THEN** it names no telemetry store, no `telemetry.root` rule, and no repository-anchored exception

### Requirement: The layered configuration contract has exactly one owner

The `ptp-workspace` skill (`skills/ptp-workspace/SKILL.md`) SHALL be the **sole normative statement**
of ptp's layered configuration contract: the ordered layer list, the duplicate-path rule, the per-key
merge, the provenance labels, and the forgiving reader posture.

These `workspace` requirements are the **specification of** that owner rather than another surface
bound by the rule below; the shipped normative statement stays the skill, which is why the owner is a
skill and not a document under `openspec/`.

Every **other** surface that resolves layered configuration — skill, command, spec requirement, README
section, or script — SHALL **cite** that owner and SHALL NOT restate the layer list or its precedence.
Two carve-outs SHALL apply, each conditioned on the surface stating no precedence, override, or merge
rule of its own. First, a surface MAY name a single layer it acts on for its own reason (a
home-directory cross-reference), and a surface that **writes** configuration MAY enumerate the layer
files it offers as **write targets** — naming which files are written is not restating how they are
merged. This first carve-out SHALL NOT be available to a surface that **resolves** configuration, which
is what keeps it from swallowing the rule. Second, the `README.md` Configuration section MAY render the
layer paths as a **non-normative discovery table**, so a user can find where configuration lives,
provided it cites this owner for the merge; reproducing the owner's own list for discovery is not a
second statement of the contract.

This owner SHALL define **no key's validity rule**. Each parameter's kind, domain, default, and
validity stay with the skill that already owns that parameter, so this contract adds no second
authority over any configuration key.

#### Scenario: A reader cites the owner instead of enumerating layers

- **WHEN** a skill, command, or spec requirement describes how it resolves a configuration key
- **THEN** it names `ptp-workspace` as the contract and states neither the file paths of the layers
  nor their precedence order

#### Scenario: The README renders the layer paths as a discovery table

- **WHEN** the `README.md` Configuration section lists the three layer paths so a user can find them
- **THEN** the table is conformant, because the section states no precedence, override, or merge rule
  of its own and cites `ptp-workspace` for the merge

#### Scenario: The interactive config editor enumerates its write targets

- **WHEN** `skills/ptp-config/SKILL.md` and the `config` capability list the global, repository-root, and
  workspace-root files as the targets the editor writes into
- **THEN** the enumeration is conformant, because that surface writes rather than resolves and states no
  precedence, override, or merge rule of its own

#### Scenario: The owner states no per-key validity rule

- **WHEN** `skills/ptp-workspace/SKILL.md` is read for a parameter's domain, default, or validity
- **THEN** it states none, and points to the skill that owns that parameter

### Requirement: Configuration resolves from three ordered layers deduplicated by resolved path

Resolution SHALL consider three candidate layers in this order: the global config
`~/.claude/ptp/config.json`, the repository-root config `<repo>/.claude/ptp/config.json`, and the
workspace-root config `<workspace>/.claude/ptp/config.json`, where `<workspace>` is the workspace root
resolved by `ptp-workspace`. A later layer SHALL override an earlier one **key by key**.

Each candidate SHALL be reduced to an absolute, normalized path without symbolic-link resolution, and
a candidate whose reduced path equals an earlier candidate's SHALL be **dropped**, keeping the
**earliest** occurrence and its position in the order. Comparison SHALL be exact on POSIX platforms
and case-insensitive on Windows. A dropped candidate SHALL NOT be read a second time and SHALL NOT
change the precedence or the reported provenance of the occurrence that was kept.

A candidate whose root cannot be determined SHALL be **absent** rather than an error: where no
workspace root resolves, the list SHALL be the global and repository-root layers alone; where the
command is not inside a git repository, the repository-root candidate SHALL fall back to the current
working directory, as the interactive editor already does. The contract SHALL apply **no containment
test** between the workspace root and the repository root.

The provenance of a resolved value SHALL be reported with exactly one of the labels `default`,
`global`, `project`, or `workspace`, where `project` names the repository-root layer and keeps the
meaning it has today.

#### Scenario: Workspace root equals the git root

- **WHEN** the resolved workspace root is the same directory as the repository root
- **THEN** the repository-root file is read exactly once, at the second position, every key resolves to
  the value it resolves to under the two-layer reader, and its provenance is reported as `project`

#### Scenario: A workspace layer overrides the repository layer for one key

- **WHEN** the repository-root layer sets a key and a distinct workspace-root layer sets the same key
  to a valid value
- **THEN** the workspace value wins for that key only, every other key keeps its repository-root or
  global value, and the provenance of the overridden key is reported as `workspace`

#### Scenario: No workspace root resolves

- **WHEN** `ptp-workspace` resolves no workspace root
- **THEN** resolution proceeds over the global and repository-root layers alone and no error, warning,
  or STOP is produced

### Requirement: The three-layer merge is per-key and forgiving and never throws

Resolution SHALL be forgiving across all three layers, preserving four properties:

- **Per-key independence.** An invalid value for one key in a layer SHALL NOT discard that layer's
  valid values for other keys, and SHALL NOT reset an earlier layer's valid value for the same key.
- **A default applies last.** A key's default SHALL apply only when **no** layer supplied a valid
  value.
- **Trimming applies to the resolved value.** A key whose rule trims SHALL resolve to the trimmed
  form, not merely be validated in trimmed form.
- **Resolution never throws and never STOPs.** A configuration typo SHALL NOT fail an unrelated
  command.

A layer that is missing, unreadable, unparseable as JSON, whose parsed root is not an object, or whose
required parent block is not an object SHALL be **skipped**, leaving whatever an earlier layer validly
resolved. A later layer's invalid value SHALL NEVER clear an earlier layer's valid value.

The per-key resolver SHALL accept a caller-supplied **normalizer** that returns the value to resolve
or a rejection, rather than a boolean predicate, so that validation and normalization are one step. A
normalizer that raises SHALL be treated as a rejection for that layer and that key, because the
never-throw prohibition outranks a caller's defect.

#### Scenario: An invalid workspace value does not clear a valid global value

- **WHEN** the global layer sets a key to a valid value and the workspace layer sets the same key to
  an out-of-domain value
- **THEN** the global value stays in force, no default is substituted, and nothing throws or STOPs

#### Scenario: A malformed workspace layer leaves the other layers intact

- **WHEN** the workspace-root config file is unparseable JSON
- **THEN** that layer is skipped entirely, every key resolves from the global and repository layers,
  and no error is raised

### Requirement: The executable layer builder is shared by every script that reads configuration

`scripts/ptp-resolve-workspace.js` SHALL publish the executable half of this contract: a function
returning the ordered, deduplicated layer list with each entry's provenance label, and a per-key
resolver applying a caller-supplied normalizer over that list. It SHALL depend on no third-party
package and SHALL honour the existing `PTP_HOME_DIR` override when locating the global layer, so the
current verification harness keeps resolving configuration without touching the real user config.

The script SHALL carry `--self-test` cases, following the convention
`scripts/check-prompt-budgets.js` already establishes, covering at least: workspace root equal to the
repository root; a distinct workspace root overriding one key; an unparseable layer; a rejecting
normalizer; and a throwing normalizer.

Every ptp script that resolves layered configuration SHALL obtain its layer list from this builder
rather than constructing its own array of paths.

#### Scenario: Self-test proves the equal-root case is unchanged

- **WHEN** `node scripts/ptp-resolve-workspace.js --self-test` runs
- **THEN** it exits zero and its cases include one asserting that a workspace root equal to the
  repository root yields exactly two layers and the same resolved values as the two-layer reader

#### Scenario: A script reader builds no layer list of its own

- **WHEN** a ptp script resolves a configuration key
- **THEN** it calls the shared builder and contains no literal array of configuration file paths

### Requirement: A ptp step resolves its workspace root once, at its entry

`skills/ptp-workspace/SKILL.md` SHALL state that a ptp step resolves its workspace root **once, at the
start of the invocation**, and reuses that one value for every openspec path it resolves, every CLI
invocation it issues, every script argument it passes, and every run it spawns. The resolution itself
is the `workspace` capability's existing contract and its derived
`scripts/ptp-resolve-workspace.js`; this requirement SHALL cite that contract and SHALL NOT restate the
search, the override validation, or the slug.

Where a command accepts a `--workspace <path>` token, the value stripped from its argument string SHALL
be supplied to that contract as its **override**, so the token selects the workspace rather than merely
being discarded. Where no token is present, the contract's own search SHALL decide the root.

A **failed** resolution SHALL STOP the step, naming the failure code the resolver reported, and SHALL
NOT fall back to the process working directory or to the repository root. Resolution failure is a
defined outcome, not an absent root: a step that silently continued against the working directory would
reintroduce exactly the ambiguity this capability removes.

#### Scenario: One resolution serves the whole invocation

- **WHEN** a ptp step issues several openspec CLI calls, script invocations, and spawned runs
- **THEN** every one of them uses the root resolved at the start of that invocation, and no surface
  performs a second resolution

#### Scenario: The stripped token is the resolution override

- **WHEN** a command is invoked with `--workspace <path>`
- **THEN** the stripped path is supplied to the workspace-resolution contract as its override, and the
  root the step uses is the one that contract returns for it

#### Scenario: A failed resolution stops the step

- **WHEN** workspace resolution fails
- **THEN** the step STOPs naming the reported failure code, and resolves no openspec path against the
  process working directory

### Requirement: Every openspec path in ptp text is workspace-relative

`skills/ptp-workspace/SKILL.md` SHALL state that every `openspec/…` literal appearing in ptp
commands, skills, agents, workflows, and scripts is relative to the **resolved workspace root**, not to the
repository root and not to whatever directory a step happens to run in. This single statement SHALL be
the anchoring rule for all such literals, so that adding the workspace concept requires no rewrite of
the bare relative paths already spelled throughout ptp text.

The rule SHALL name no exception, and SHALL state that an exception requires amending this
capability rather than being introduced by analogy.

#### Scenario: A bare openspec literal resolves under the workspace root

- **WHEN** a ptp step reads a bare literal such as `openspec/changes/<change-id>/` from ptp text and
  the resolved workspace root is a subdirectory of the repository
- **THEN** the path it resolves is `<resolved workspace root>/openspec/changes/<change-id>/`, and no
  per-file rewrite of that literal was required to make it so

#### Scenario: The exception list is closed

- **WHEN** any `openspec/…` surface is claimed to be repository-root anchored
- **THEN** the claim is not admitted by analogy, and admitting it requires amending this capability

### Requirement: The openspec CLI is invoked with cwd at the resolved workspace root

`skills/ptp-workspace/SKILL.md` SHALL state that every ptp step invoking the openspec CLI runs it with
the working directory set to the resolved workspace root, and that the directory change and the CLI
invocation occur in the **same shell invocation**.

The rule SHALL record the two facts that make it necessary: the CLI is strictly cwd-local, erroring
with `No OpenSpec changes directory found` rather than searching upward; and the agent harness resets
the shell working directory between calls, so a directory change made in one call does not persist to
the next.

The rule SHALL NOT extend the directory change to invocations of ptp's own scripts, which are spelled
as paths relative to the ptp checkout and SHALL instead receive the resolved root as an argument.

#### Scenario: The CLI call carries its own directory change

- **WHEN** a ptp step runs `openspec validate` or `openspec list` for a workspace
- **THEN** the directory change to the resolved workspace root and the CLI invocation are issued in one
  shell invocation, and neither relies on a directory change made by an earlier call

#### Scenario: A ptp script is not run through a directory change

- **WHEN** a ptp step runs a script spelled as a path relative to the ptp checkout
- **THEN** it is invoked without changing the working directory, and the resolved workspace root is
  supplied as an argument instead

#### Scenario: A ptp script starts the CLI itself

- **WHEN** a ptp script runs the openspec CLI as part of its own work
- **THEN** it sets the working directory of the CLI's child process to the root it received as an argument, which satisfies this rule with no directory change in the calling shell, and `skills/ptp-workspace/SKILL.md` says so

### Requirement: The resolved workspace root propagates explicitly to every spawned run

`skills/ptp-workspace/SKILL.md` SHALL state that a spawned agent, subagent, or workflow **never
resolves a workspace root of its own**: the parent passes its already-resolved root, and the child
uses it verbatim.

The propagation SHALL be carried at each spawn surface: `skills/ptp-run-at-model/SKILL.md` SHALL
include the resolved root among the values its main-run prompt carries;
`skills/ptp-parallel-fanout/SKILL.md` SHALL state that every fan-out member receives the caller's one
resolved root; `agents/ptp-apply.md` and `agents/ptp-review.md` SHALL list the workspace root among
the inputs taken verbatim and never re-derived; and `workflows/ptp-full-apply.js` SHALL anchor the
change-folder path it names in each agent prompt to the root supplied to it **and** SHALL name that
root on its own prompt line. The prompt line is required in addition to the anchored path: those two
agents run the openspec CLI themselves, so recovering the root by stripping `openspec/changes/<id>/`
off an artifact path would be exactly the re-derivation this requirement bans.

The workflow's own **inbound** edge SHALL be carried too. `skills/ptp-full-apply/SKILL.md` and
`skills/ptp-full/SKILL.md` are the two surfaces that build the `Workflow({ name: 'ptp:ptp-full-apply',
args })` object, and each SHALL carry the caller's resolved workspace root in that object beside
`stories`, under a single agreed key. Without this the workflow has no root to pass on and would
interpolate an absent value, leaving the invariant unsatisfiable at the very surface it names.

#### Scenario: The workflow is given the root it passes on

- **WHEN** a launching skill starts the `ptp-full-apply` workflow
- **THEN** the caller's resolved workspace root is present in the workflow's arguments, and each agent
  prompt the workflow builds names that root on its own line as well as inside the change-folder path

#### Scenario: A child does not re-derive the root

- **WHEN** a ptp step spawns an agent or launches a workflow
- **THEN** the resolved workspace root is passed in the prompt or arguments, and the child uses that
  value rather than performing its own resolution

#### Scenario: Fan-out members share one root

- **WHEN** a caller fans several members out concurrently
- **THEN** every member receives the same resolved workspace root from the caller, so no two members
  can resolve different roots

### Requirement: Branch names carry a workspace segment outside the root workspace

Every branch ptp cuts SHALL be named `ptp/<workspace-slug>/<leaf>` when the resolved workspace is not
the git-root workspace and `ptp/<leaf>` when it is, where `<leaf>` is the single segment the cutting
step derives: one of `ptp-branch-guard`'s naming cases (`<change-id>`, `epic-XXXX`, or a ≤5-kebab-word
summary), or `deploy-fix-<id>` for the deploy-failure fix branch `ptp-deploy` cuts. The
`ptp-workspace` skill SHALL own this shape; `ptp-branch-guard` and `ptp-deploy` SHALL own only their
own leaf and SHALL reference the shape rather than restate it. The leaf SHALL be a single lowercase
path segment containing no `/`, so a branch name carries three segments in a nested workspace and two
at the root, and never more.

The workspace segment SHALL be the slug the `workspace` capability derives for the resolved
workspace, inserted whenever that slug is non-empty and **omitted** whenever it is empty. That
capability makes the slug empty **exactly** at the git-root workspace and guarantees a non-empty
single `[a-z0-9-]` segment everywhere else, so omission is exactly the root case and needs no
fallback: a repository whose only `openspec/` sits at the git root keeps cutting the same two-segment
names it cuts today, byte for byte, with nothing to migrate. If the resolved workspace is **not** the
root workspace and its slug is empty, or a resolved slug contains a `/`, the guard SHALL STOP and
write nothing rather than cut a differently-shaped branch — that combination violates the resolver's
own contract and is not a shape to guess at. Every other requirement naming this shape SHALL NOT
restate its derivation.

The workspace SHALL already be resolved when the guard runs: the invocation resolves its workspace
root **once** and the guard SHALL consume that resolution rather than deriving its own, so the guard
preamble SHALL be ordered after it in every command that runs both.

Because the segment distinguishes workspaces whose slugs differ, the prep workflow SHALL keep
switching to an already-existing derived branch rather than failing; the residual case of two
workspaces whose slugs are equal is owned by the workspace-binding requirement below.

#### Scenario: Branch name for a known change id

- **WHEN** the guard fires for change `0275_01_checkout-retry` in the workspace slugged `storefront`
- **THEN** it derives `ptp/storefront/0275_01_checkout-retry` and passes it to `ptp-branch-prep`

#### Scenario: Two workspaces allocating the same change id do not collide

- **WHEN** workspaces slugged `storefront` and `warehouse` in one repo each allocate `0275_01_x`
- **THEN** they derive `ptp/storefront/0275_01_x` and `ptp/warehouse/0275_01_x`, and the
  switch-to-an-existing-branch behaviour can never land one workspace's work on the other's branch

#### Scenario: A repo whose openspec sits at the git root keeps today's branch names

- **WHEN** the guard fires for change `0275_01_checkout-retry` in a repository whose only `openspec/`
  sits at the git root
- **THEN** the derived slug is empty, no workspace segment is inserted, and the branch is
  `ptp/0275_01_checkout-retry` — identical to the name that repository cut before this change

#### Scenario: A missing or malformed segment outside the root stops rather than cutting a branch

- **WHEN** the resolved workspace is not the git-root workspace and its slug is empty, or a resolved
  slug contains a `/`
- **THEN** the guard STOPs, writes no file, and launches no prep workflow

### Requirement: Dirty-tree branch naming matches change folders relative to the workspace root

`ptp-branch-guard`'s naming case 4 SHALL evaluate the `openspec/changes/<change-id>/` prefix match
of sub-rules 4a and 4b against paths expressed **relative to the resolved workspace root**, when it
derives a leaf from the dirty tree. The existing normalisation SHALL run first
and SHALL be unchanged: paths are read from `git status --porcelain --untracked-files=all` run at the
repo top level (`git rev-parse --show-toplevel`), a rename entry contributes its destination, and
paths git wrapped in `"…"` are unquoted. Each resulting repo-relative path SHALL then be re-expressed
relative to the resolved workspace root, and any path outside that workspace SHALL be discarded
before the prefix match, so changes in another workspace never contribute a change id or an epic
number to the leaf. At the git-root workspace that re-expression is the identity and no path is ever
outside it, so the match is exactly today's.

#### Scenario: 4a matches inside a nested workspace

- **WHEN** the only changed paths are under `apps/storefront/openspec/changes/0275_01_x/` and the
  resolved workspace root is `apps/storefront`
- **THEN** 4a fires on the workspace-relative prefix `openspec/changes/0275_01_x/` and the branch is
  `ptp/storefront/0275_01_x`

#### Scenario: Another workspace's changes are excluded

- **WHEN** the dirty tree touches `apps/storefront/openspec/changes/0275_01_x/` and
  `apps/warehouse/openspec/changes/0311_01_y/`, and the resolved workspace is `apps/storefront`
- **THEN** only the `apps/storefront` path is considered, 4a fires on it, and `0311_01_y` never
  reaches the branch name

### Requirement: Branch prep refuses a git ref directory/file conflict before touching the tree

`ptp-branch-prep` SHALL refuse a git ref directory/file conflict in **either** direction before it
stashes or checks out anything. Git stores every branch as a file under `refs/heads/`, so a ref and a
ref *directory* cannot share a path: an existing branch `ptp/<slug>` blocks creation of
`ptp/<slug>/<leaf>`, and an existing branch `ptp/<slug>/<leaf>` blocks creation of `ptp/<slug>`. Both
directions are reachable, because the root workspace still cuts two-segment names: a root-workspace
leaf that happens to equal a nested workspace's slug — a change id, an `epic-XXXX`, or a kebab summary
— collides with that workspace's branch directory, and a root-cut or pre-change `ptp/<leaf>` collides
with a workspace whose slug equals that leaf.

Before its stash step and before the base checkout — ahead of any action that touches the working tree
or HEAD — `ptp-branch-prep` SHALL test both directions: every proper prefix of the target ref with
`git show-ref --verify --quiet refs/heads/<prefix>`, and the existence of any ref beneath the target
with `git for-each-ref --count=1 refs/heads/<branch>/`. On a hit in either direction it SHALL return
`{ branch, onBranch: false, created: false, stashed: false, error }` whose `error` names the
conflicting ref and the remedy (rename the conflicting branch with `git branch -m`, or delete it once
merged), and it SHALL have stashed nothing, switched nothing, and created nothing. The guard's
existing "proceed only if `onBranch === true`" rule SHALL turn that return into a STOP that writes no
file.

#### Scenario: Legacy branch occupies the slug ref

- **WHEN** the target branch is `ptp/storefront/0275_01_x` and a branch named `ptp/storefront`
  already exists
- **THEN** the prep returns `onBranch: false` with an `error` naming `refs/heads/ptp/storefront` and
  the rename-or-delete remedy, having left the working tree and HEAD untouched, and the caller STOPs

#### Scenario: A root-workspace leaf collides with a workspace's branch directory

- **WHEN** the root workspace's target branch is `ptp/storefront`, its leaf equal to a nested
  workspace's slug, and `ptp/storefront/0275_01_x` already exists
- **THEN** the prep returns `onBranch: false` with an `error` naming the refs beneath
  `refs/heads/ptp/storefront` and the rename-or-delete remedy, having left the working tree and HEAD
  untouched, and the caller STOPs

#### Scenario: No conflict proceeds normally

- **WHEN** no proper prefix of the target ref exists as a branch and no ref exists beneath it
- **THEN** the prep runs its unchanged stash → checkout base → pull → cut/switch → pop sequence

### Requirement: The recorded workspace keeps two equal slugs from sharing one branch

`ptp-branch-prep` SHALL record the workspace a branch was cut for and SHALL refuse to switch an
invocation onto an existing branch cut for a different workspace. The `workspace` capability makes the
workspace **path** the identity, does not guarantee that distinct paths yield distinct slugs, and
assigns collision detection to whichever capability keys on the slug; this capability keys on it for
branch names and therefore **owns** that concern. Two roots that slug alike (`apps/foo` and `apps_foo`
both slugging `apps-foo`) derive one branch name, and the kept switch-to-an-existing-branch behaviour
would otherwise land the second workspace's work on the first's branch — the very failure this
capability exists to prevent.

The guard SHALL pass the resolved workspace root to `ptp-branch-prep`, expressed relative to the git
root with `/` separators and as the literal `.` for the git-root workspace, so the passed value is
never empty. On **creating** a branch — and only then — the prep SHALL record that value as
`branch.<branch>.ptpWorkspace` in the repository's git config; the leaves this shape permits contain
no `.`, so the branch name is unambiguously the git-config subsection. Before **switching** to an
already-existing branch it SHALL read that key, in the same read-only preflight as the ref-conflict
test above and likewise before the stash: an **absent** value SHALL be treated as unknown and the
switch SHALL proceed unchanged, and the prep SHALL NOT backfill one, because a branch it did not cut
carries no evidence of which workspace owns it; a value **equal** to this invocation's SHALL proceed;
a value that **differs** SHALL make the prep return
`{ branch, onBranch: false, created: false, stashed: false, error }` naming both workspace roots and
the remedy, having stashed nothing, switched nothing, and created nothing.

#### Scenario: Two workspaces whose slugs collide do not share a branch

- **WHEN** workspaces `apps/foo` and `apps_foo` both slug to `apps-foo`, `apps/foo` has already cut
  `ptp/apps-foo/0275_01_x`, and a step in `apps_foo` derives that same name
- **THEN** the prep reads the recorded workspace `apps/foo`, returns `onBranch: false` with an `error`
  naming both roots, having stashed and switched nothing, and the guard STOPs

#### Scenario: The same workspace switches back onto its own branch

- **WHEN** a step in `apps/foo` derives `ptp/apps-foo/0275_01_x`, which that same workspace cut earlier
- **THEN** the recorded workspace equals this invocation's and the prep switches to the branch exactly
  as it does today

#### Scenario: A branch with no recorded workspace still switches

- **WHEN** the derived branch already exists but carries no `branch.<branch>.ptpWorkspace` value,
  having been cut before this change or created by hand
- **THEN** the prep treats the binding as unknown, switches to it unchanged, and refuses nothing

### Requirement: One parsing rule reads both branch shapes, and neither is migrated

Every ptp consumer that *parses* a branch name SHALL read the change id from the branch's **final**
path segment, so `ptp/<leaf>` and `ptp/<workspace-slug>/<leaf>` resolve identically for every leaf —
`<change-id>`, `epic-XXXX`, a ≤5-kebab-word summary, and `deploy-fix-<id>` alike. A two-segment name
is both the root workspace's **current** shape and the shape every branch cut before this change
carries, and no consumer SHALL distinguish the two or require a rename.

Branches cut before this change SHALL NOT be renamed, deleted, or re-cut automatically, and a session
already on such a branch SHALL be respected by the guard's already-on-a-feature-branch no-op, whatever
the branch's shape.

#### Scenario: One rule reads every shape

- **WHEN** a consumer parses `ptp/0275_01_x`, `ptp/storefront/0275_01_x`, `ptp/epic-0275`,
  `ptp/storefront/epic-0275`, `ptp/checkout-retry-fixes`, `ptp/storefront/checkout-retry-fixes`,
  `ptp/deploy-fix-0275_01_x`, or `ptp/storefront/deploy-fix-0275_01_x`
- **THEN** it takes the final segment in every case, yielding the same leaf for the two- and the
  three-segment member of each pair

#### Scenario: Guard no-ops on a branch cut before this change

- **WHEN** a write-capable ptp step runs while HEAD is `ptp/0275_01_x`
- **THEN** the guard is a no-op, nothing is renamed or re-cut, and the step proceeds on that branch
