## ADDED Requirements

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

### Requirement: telemetry.root stays repository-relative under the third layer

`telemetry.root` MAY be supplied by any of the three layers, but the resolved value SHALL be
interpreted **relative to the repository root** and validated exactly as it is today — a non-empty,
repository-relative path resolving strictly below the repository root, rejecting any absolute form,
any value containing a `..` segment, and any value resolving to the repository root itself. It SHALL
NOT become workspace-relative.

Both recorded reasons SHALL survive unchanged: a typo must never cause a write outside the
repository, and a root-resolving value would point the store at the repository root where the store's
own create-if-absent git-policy files could collide with the repository's own.

#### Scenario: A workspace layer sets telemetry.root

- **WHEN** the workspace-root layer sets `telemetry.root` to a valid repository-relative path
- **THEN** the store is placed at that path beneath the **repository** root, not beneath the workspace
  root

#### Scenario: A workspace layer sets an escaping telemetry.root

- **WHEN** the workspace-root layer sets `telemetry.root` to an absolute path or to a value containing
  `..`
- **THEN** that layer is ignored for that key, whatever an earlier layer validly resolved stays in
  force, and nothing throws or STOPs
