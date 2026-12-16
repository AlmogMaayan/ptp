# workspace-init Specification

## ADDED Requirements

### Requirement: `/ptp:workspace-init` declares the current directory a ptp workspace

ptp SHALL provide a command `/ptp:workspace-init` that takes **no arguments**, is **non-interactive**,
and acts on the invocation's current directory alone. Its contract SHALL be owned by a new skill at
`skills/ptp-workspace-init/SKILL.md`; `commands/workspace-init.md` SHALL be a thin front door that
invokes that skill and reports, and `skills/ptp/SKILL.md`'s command table SHALL name that skill as its
owner.

On a run reaching the action, the command SHALL run `npx -y openspec init --tools none .` with the
working directory at the current directory, producing `openspec/changes/archive/` and
`openspec/specs/`. It SHALL then seed `<cwd>/.claude/ptp/config.json` with exactly `{}` plus a
trailing newline, and SHALL do so **only when that file is absent**; an existing file SHALL be left
byte-identical and the report SHALL say so.

The command SHALL run its work through `ptp-run-at-model` at **`haiku.low`**. The new skill SHALL
state every creation rule and SHALL restate no rule the `workspace` capability owns.

#### Scenario: A fresh directory becomes a workspace

- **WHEN** `/ptp:workspace-init` runs in a directory inside a git repository that holds no `openspec`
  entry and no `.claude/ptp/config.json`
- **THEN** the run is `completed`, `openspec/changes/archive/` and `openspec/specs/` exist beneath that
  directory, and `<cwd>/.claude/ptp/config.json` contains `{}`

#### Scenario: An existing config file is not rewritten

- **WHEN** the directory already carries `.claude/ptp/config.json` carrying resolved keys
- **THEN** that file is left byte-identical, no seed is written over it, and the report states that the
  existing file was kept

### Requirement: The preflight gates run in a fixed order and each refusal writes nothing

The command SHALL evaluate its preflight in this fixed order, so one input yields one outcome:

1. **Any** supplied argument → **`refused`**, naming the argument. The command takes no arguments and
   acts on the current directory, so a supplied token always means the user asked for something the
   command does not do; proceeding against the current directory as though nothing had been typed
   would act on a directory the user did not name. `--workspace <path>` SHALL be named in the refusal
   as the specific case it is: a reserved selector prefix meaning "resolve to this already-existing
   workspace", the exact negation of this command's precondition, so it too is refused rather than
   silently stripped.
2. An `openspec` entry at the current directory that exists and is **not a directory** → **`refused`**;
   the command deletes nothing.
3. An `openspec` **directory** at the current directory → **`refused`**. This is the same predicate
   resolution tests, so the two can never disagree: an empty `openspec/` counts, and one missing
   `changes/` counts. The refusal SHALL name the idempotent repair
   `npx -y openspec init --tools none .` so the user is not stranded.
4. The workspace resolution reporting `no-git-root` → **`refused`**, because `ptp-workspace` makes that
   a STOP for every later step and a git-free workspace would be born unusable.

A resolution reporting `no-workspace` SHALL let the run proceed. A **successful** entry resolution can
only name an ancestor, gate 3 having already excluded the current directory, and SHALL let the run
proceed under the ancestor warning below.

Every refusal SHALL create no directory, write no file, and cut no branch.

#### Scenario: An existing openspec directory refuses and names the repair

- **WHEN** the current directory already contains an `openspec` directory, empty or partial
- **THEN** the run is `refused`, nothing is created or written, and the refusal names
  `npx -y openspec init --tools none .` as the idempotent repair

#### Scenario: The reserved token is refused rather than stripped

- **WHEN** the invocation carries `--workspace <path>`
- **THEN** the run is `refused` naming that token, and the command does not strip it and proceed
  against the current directory

#### Scenario: Any other stray argument is refused too

- **WHEN** the invocation carries any argument that is not `--workspace` — a bare path, for instance
- **THEN** the run is `refused` naming that argument, and the command does not ignore it and create a
  workspace in the current directory instead

#### Scenario: Outside a git repository the run refuses

- **WHEN** the workspace resolution reports `no-git-root`
- **THEN** the run is `refused` and no `openspec` tree is created, even though the OpenSpec CLI itself
  needs no git repository

### Requirement: The two resolutions are partitioned by a command-scoped exemption

`skills/ptp-workspace/SKILL.md` SHALL carry one boundary paragraph, in the voice it already uses for
`ptp-branch-guard`, that names `ptp-workspace-init` as the **creating** surface and binds creation to
the predicate that skill's own resolution section states — an `openspec` **directory** at the path.
That paragraph SHALL state one exemption, **scoped to `/ptp:workspace-init`**, covering all three of
this command's departures from that skill's rules: it continues on a `no-workspace` resolution
instead of STOPping; it resolves a **second** time after creation despite the one-resolution-at-entry
rule; and that second resolution runs **inside the spawned `ptp-run-at-model` main run**, despite the
rule that a spawned run never resolves a root of its own. The third departure is forced rather than
chosen: that rule works by having the parent hand its already-resolved root to the child, and no
parent can hand down a root that does not exist until the child creates it. The exemption SHALL NOT
be phrased as a general licence available by analogy.

The **entry** resolution SHALL decide the preflight only, and is therefore not a root any path or CLI
call is anchored to. The **post-creation** resolution SHALL govern every path and every field the
report prints, and SHALL double as the completion check, so no reported value is hand-derived.

#### Scenario: The resolution contract keeps its exemptions

- **WHEN** a reader looks for the rule permitting this command to resolve twice
- **THEN** it is found in `skills/ptp-workspace/SKILL.md`, scoped to this one command, and
  `skills/ptp-workspace-init/SKILL.md` states no resolution rule of its own

#### Scenario: The spawned run resolves the root it just created

- **WHEN** the creation succeeds inside the spawned `ptp-run-at-model` main run
- **THEN** that spawned run performs the post-creation resolution itself rather than receiving a root
  from its parent, and the boundary paragraph's exemption is what permits it

#### Scenario: The report is taken from the post-creation resolution

- **WHEN** the run completes
- **THEN** the reported slug, `isRoot`, and branch shape come from the post-creation resolver run
  rather than from a slug derived by hand

### Requirement: Two warnings live inside a completed run and one case needs a human

A resolution naming an **ancestor** workspace SHALL produce a **warning inside a `completed` run**,
never a confirmation prompt and never a refusal: the command is non-interactive, nesting is what the
resolution contract exists to support, and deleting the new `openspec/` restores the prior resolution
exactly. The warning SHALL name the ancestor's absolute path and SHALL state that runs from the
current directory, and from any descendant carrying no nearer `openspec/`, now resolve here rather
than there — nearest-wins, so a descendant with its own `openspec/` is unaffected.

A **config seed that cannot be written** SHALL likewise be a warning inside a `completed` run, naming
the path and `/ptp:config`, and SHALL NOT be a terminal state: the workspace is created and resolves,
and an unwritten seed is inert because the layered read treats an absent layer and an empty one alike.

Exactly **one** case SHALL be `needs-human-action`, discovered mid-run: the OpenSpec CLI exiting
non-zero, or not producing both directories. It SHALL carry the exact follow-up command
`npx -y openspec init --tools none .` run from the current directory.

The report SHALL print the slug, `isRoot`, and the branch shape unconditionally. Where the workspace
config path coincides with the project one — the git-root workspace — the report SHALL name
**Project** as the `/ptp:config` target rather than **Workspace**, because `/ptp:config` offers its
Workspace entry only where those paths differ.

#### Scenario: A nested workspace completes with a warning

- **WHEN** the entry resolution names an ancestor workspace and the creation then succeeds
- **THEN** the run is `completed`, and its report warns naming the ancestor's absolute path and the
  shift in what the current directory and its nearer-`openspec`-free descendants now resolve to

#### Scenario: An unwritable seed still completes

- **WHEN** the `openspec` tree is created but `<cwd>/.claude/ptp/config.json` cannot be written
- **THEN** the run is `completed` with a second warning naming that path and `/ptp:config`, and the
  state is neither `refused` nor `needs-human-action`

#### Scenario: A failed CLI run asks for a human

- **WHEN** `npx -y openspec init --tools none .` exits non-zero, or leaves either directory absent
- **THEN** the run is `needs-human-action`, carrying that same command, run from the current
  directory, as the exact follow-up

### Requirement: The guard exemption and the second `haiku` site are registered where each is owned

`/ptp:workspace-init` SHALL be **exempt** from the `ptp-branch-guard` preamble, and
`skills/ptp-branch-guard/SKILL.md` SHALL carry the entry recording that exemption as its single
source of truth, written into that skill's *which steps run the guard* section in the prose form that
section already uses for every other exemption — the file carries no table, so no row is added to
one. The recorded reason SHALL be that nothing this command writes is a tracked ptp artifact, and
that the guard's branch-cutting path takes the invocation's already-resolved workspace root as a
required argument — which on `no-workspace` does not exist, and on an ancestor resolve would bind the
branch to the ancestor workspace rather than to the one being created.

Guard exemption SHALL NOT be read as a reason to skip `ptp-run-at-model`: the wrap is what pins the
model and produces the three-state relay. Because this command is the second `haiku` site,
`skills/ptp-run-at-model/SKILL.md`'s spawn-site audit row asserting `ptp-branch-prep` is *the only*
`haiku` site SHALL be rewritten to name both sites; that row is a closed enumeration, and this change
falsifies it.

`README.md` SHALL list the command in its command catalog and in its quick-reference card.

#### Scenario: The exemption is recorded once, where guard membership is owned

- **WHEN** a reader asks whether `/ptp:workspace-init` runs the branch guard
- **THEN** `skills/ptp-branch-guard/SKILL.md` answers it with an entry naming the command and its
  reason, and no other file states a competing answer

#### Scenario: The audit row names both haiku sites

- **WHEN** the spawn-site audit is read after this change
- **THEN** its `haiku` row names `ptp-branch-prep` and `ptp-workspace-init`, and no longer claims a
  single `haiku` site
