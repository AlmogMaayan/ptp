# ptp-prompt-write Specification

## ADDED Requirements

### Requirement: `/ptp:prompt-write` persists the accumulated understanding to `prompt.md`

ptp SHALL provide a command `/ptp:prompt-write` that takes the accumulated understanding held in the
conversation by `/ptp:prompt` / `/ptp:prompt-fix` (epic `0068` story `01`) and writes it to a
`prompt.md` file. Its contract SHALL be owned by a new skill at `skills/ptp-prompt-write/SKILL.md`;
`commands/prompt-write.md` SHALL be a thin front door. If no understanding has been accumulated in
the current conversation, it SHALL STOP and say so rather than writing an empty or fabricated file.

#### Scenario: No prior /ptp:prompt conversation

- **WHEN** `/ptp:prompt-write` is invoked with no prior `/ptp:prompt` / `/ptp:prompt-fix` turn in the
  same conversation
- **THEN** the command STOPs, writes no file, and reports that nothing has been accumulated yet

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

`/ptp:prompt-write` SHALL allocate a fresh single-story epic `XXXX_01_<desc>` per the
`ptp-change-selector` skill's epic allocation algorithm (§4), create that change folder, and write
`prompt.md` there, when it is given no argument or an argument that resolves to no existing active
change.

#### Scenario: A fresh epic is allocated when none is given

- **WHEN** `/ptp:prompt-write` is invoked with no argument and the conversation holds an accumulated
  understanding
- **THEN** a new `openspec/changes/<XXXX_01_desc>/` folder is created and `prompt.md` is written into
  it, and the report names that new change id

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
