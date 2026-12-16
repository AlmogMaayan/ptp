# ptp-prompt-write Specification

## Purpose
TBD - created by archiving change 0068_02_prompt-write-command. Update Purpose after archive.

## Requirements

### Requirement: `/ptp:prompt-write` persists the accumulated understanding to `prompt.md`

ptp SHALL provide a command `/ptp:prompt-write` that takes the held understanding of `ptp-prompt-draft`'s *The held understanding starts at the latest `/ptp:prompt-new` turn* and writes it to a
`prompt.md` file. Its contract SHALL be owned by a new skill at `skills/ptp-prompt-write/SKILL.md`;
`commands/prompt-write.md` SHALL be a thin front door. If no understanding is held in
the current conversation, it SHALL STOP and say so rather than writing an empty or fabricated file.

#### Scenario: No prior /ptp:prompt conversation

- **WHEN** `/ptp:prompt-write` is invoked with no prior `/ptp:prompt`, `/ptp:prompt-new` or `/ptp:prompt-fix`
  turn in the same conversation
- **THEN** the command STOPs, writes no file, and reports that nothing has been accumulated yet

#### Scenario: A lone empty reset holds nothing

- **WHEN** `/ptp:prompt "A"` and then an empty `/ptp:prompt-new` ran, and `/ptp:prompt-write` is invoked
- **THEN** the command STOPs, writes no file, and reports that nothing is held

### Requirement: An existing change-id argument targets that change's folder

`/ptp:prompt-write` SHALL write `openspec/changes/<change-id>/prompt.md` into an existing change's
folder when its argument resolves, through the `ptp-change-selector` skill's grammar, to exactly one
existing active change. When the argument resolves to more than one change, it SHALL STOP and ask
for a bare id or `epic:XXXX story:NN` instead of writing into an ambiguous target.

#### Scenario: Writing into an existing change folder

- **WHEN** `/ptp:prompt-write 0042_01_existing-change` is invoked and that change folder exists and
  the conversation holds an accumulated understanding
- **THEN** `openspec/changes/0042_01_existing-change/prompt.md` is created or replaced with the
  current understanding, and no other file under that folder is touched

#### Scenario: An ambiguous selector is rejected

- **WHEN** `/ptp:prompt-write epic:0042` resolves to more than one active change
- **THEN** the command STOPs, writes no file, and asks for a bare id or `epic:XXXX story:NN`

### Requirement: No change-id argument allocates a fresh change

`/ptp:prompt-write` SHALL allocate a fresh epic per the `ptp-change-selector` skill's epic allocation
algorithm (§4), create its epic container `XXXX_00_<desc>`, and write `prompt.md` there, when it is
given no argument or an argument that resolves to no existing change. It SHALL create no story
folder. An argument naming an existing epic container SHALL write into that container instead. Its
report SHALL recommend `/ptp:plan <container-id>` as a next command.

#### Scenario: A fresh epic is allocated when none is given

- **WHEN** `/ptp:prompt-write` is invoked with no argument and the conversation holds an accumulated
  understanding
- **THEN** a new `openspec/changes/<XXXX_00_desc>/` folder is created and `prompt.md` is written into
  it, no `XXXX_01_*` folder is created, and the report names that container id

### Requirement: The command never auto-invokes a downstream producer

`/ptp:prompt-write` SHALL only write `prompt.md` and report the resolved or newly allocated change id
plus a suggested next command. It SHALL NOT invoke `/ptp:plan`, `/ptp:brainstorm`,
`/ptp:plan-multiple`, or `/ptp:full` itself.

#### Scenario: The report suggests but does not run the next step

- **WHEN** `/ptp:prompt-write` completes successfully
- **THEN** the report names the change id and suggests a next command (e.g. `/ptp:full <change-id>`)
  without that command having been invoked

### Requirement: Writing `prompt.md` is a write-capable step under `ptp-branch-guard`

`/ptp:prompt-write` creates or updates a tracked file under `openspec/changes/`, so it SHALL run the
`ptp-branch-guard` preamble before writing: a no-op on a feature branch, and a feature branch cut from
`master`/`main` otherwise, with the leaf being the resolved or newly allocated change id.

#### Scenario: Running on the base branch cuts a feature branch first

- **WHEN** `/ptp:prompt-write` is invoked while `HEAD` is `master` or `main`
- **THEN** a feature branch is cut (or switched to) before `prompt.md` is written, per
  `ptp-branch-guard`

### Requirement: `/ptp:prompt-write` runs its persistence through ptp-run-at-model

`/ptp:prompt-write` SHALL write `prompt.md` into the resolved or freshly allocated change folder
through the `ptp-run-at-model` skill in one foreground main run at a **resolved target** (`opus.high`
by default, or a valid caller-side `model:` override), rather than inline at the session's model.

Because the command is write-capable, the following SHALL run in the **outer session before the main
work starts**, in order: the `model:` parse-and-strip; the "no accumulated understanding → STOP" and
the ambiguous-selector STOP (abort-guaranteeing preconditions run outer per `ptp-run-at-model`); the
`ptp-change-selector` resolution to one existing change, or the fresh single-story epic allocation;
and the `ptp-branch-guard` preamble, whose branch leaf is that resolved or allocated id. Only then
SHALL the main run execute the `prompt.md` write, and its own branch-guard check SHALL be a no-op.

That dispatch SHALL be carried as an imperative `## Run at model` section of
`skills/ptp-prompt-write/SKILL.md`, not by `commands/prompt-write.md`, which stays a thin front door
carrying only `## Arguments`, `## Owner`, and `## Report` (a non-normative `argument-hint` or
`## Arguments` pointer is permitted). The outer session SHALL relay the terminal result per *Result
relay*. The no-empty-file STOP, the ambiguous-target STOP, the fresh-epic allocation, the branch-guard
obligation, the write-only-`prompt.md` rule, and the never-auto-invoke rule SHALL be unchanged in
substance — only the executing context and resolved target move.

#### Scenario: STOP preconditions, allocation, and branch guard stay in the outer session

- **WHEN** `/ptp:prompt-write` is invoked with no prior `/ptp:prompt` conversation, or a selector
  resolving to more than one change
- **THEN** the outer session STOPs before allocating a folder, cutting a branch, or spawning the main
  run; and on the success path the resolution-or-allocation and the branch guard both run in the outer
  session before the main run starts

#### Scenario: The dispatch is wired in the owning skill, not the command file

- **WHEN** a reader looks for the instruction that invokes `ptp-run-at-model` for `/ptp:prompt-write`
- **THEN** it is an imperative section of `skills/ptp-prompt-write/SKILL.md`, and
  `commands/prompt-write.md` still carries only `## Arguments`, `## Owner`, and `## Report`

### Requirement: A container's report also suggests `/ptp:full`

When `/ptp:prompt-write` writes into an epic container, its report SHALL suggest `/ptp:full <container-id>` beside `/ptp:plan <container-id>`.  It SHALL still invoke neither.

#### Scenario: A fresh container suggests both next commands

- **WHEN** `/ptp:prompt-write` allocates `0091_00_add-export` and writes `prompt.md` there
- **THEN** the report suggests `/ptp:full 0091_00_add-export` and `/ptp:plan 0091_00_add-export`, and runs neither
