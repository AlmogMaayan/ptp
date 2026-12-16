## ADDED Requirements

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

The rule SHALL name exactly one exception, `openspec/telemetry`, and SHALL state that a further
exception requires amending this capability rather than being introduced by analogy.

#### Scenario: A bare openspec literal resolves under the workspace root

- **WHEN** a ptp step reads a bare literal such as `openspec/changes/<change-id>/` from ptp text and
  the resolved workspace root is a subdirectory of the repository
- **THEN** the path it resolves is `<resolved workspace root>/openspec/changes/<change-id>/`, and no
  per-file rewrite of that literal was required to make it so

#### Scenario: The exception list is closed

- **WHEN** a surface other than `openspec/telemetry` is claimed to be repository-root anchored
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

### Requirement: Telemetry remains anchored to the repository root

The telemetry store SHALL remain anchored to the repository root, resolved through
`scripts/ptp-otel-sink.js`'s existing `--repo <repo root>` argument and its `openspec/telemetry`
default root. The workspace anchoring rule SHALL NOT apply to it, and this slice SHALL change no
telemetry path, argument, or default.

#### Scenario: The telemetry root is unchanged by workspace anchoring

- **WHEN** telemetry is written in a repository that holds several workspaces
- **THEN** the store resolves under the repository root exactly as before, and no workspace segment is
  introduced into its path
