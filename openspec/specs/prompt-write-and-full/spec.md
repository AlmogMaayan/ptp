# prompt-write-and-full Specification

## Purpose
TBD - created by archiving change 0104_01_add-prompt-write-and-full. Update Purpose after archive.

## Requirements

### Requirement: Write the prompt, then run the full flow without stopping

`/ptp:prompt-write-and-full` SHALL run the `ptp-prompt-write` flow unchanged and then, with no confirmation stop, the `ptp-full` flow on the change id that flow resolved or allocated. Its owner, `skills/ptp-prompt-write-and-full/SKILL.md`, SHALL own only the outer preconditions, the handoff gate and the combined report, and SHALL cite both flows without restating them. It SHALL run in the outer session and SHALL NOT be wrapped in a `ptp-run-at-model` main run.

#### Scenario: No argument starts a fresh epic and continues

- **WHEN** a held `/ptp:prompt` understanding exists and the command runs with no argument
- **THEN** the prompt-write flow allocates a container `XXXX_00_<desc>` and writes its `prompt.md`
- **AND** the `ptp-full` flow starts on that container id without asking the user anything

#### Scenario: A target holding only prompt.md continues

- **WHEN** the argument resolves to one existing change whose folder and epic container hold neither `brainstorm.md` nor `proposal.md`
- **THEN** `prompt.md` is written there and the `ptp-full` flow runs on that id

### Requirement: Refuse a target whose brainstorm the full flow would skip

Before any write, the command SHALL refuse when its argument resolves to exactly one existing change whose folder, or whose epic container, holds `brainstorm.md` or `proposal.md`. The refusal SHALL name that file and SHALL suggest running with no argument for a fresh epic.

#### Scenario: A planned story is refused

- **WHEN** the argument names a story whose folder holds `proposal.md`
- **THEN** the command refuses, writes no `prompt.md`, cuts no branch and spawns nothing

#### Scenario: A brainstormed container is refused

- **WHEN** the argument names a story whose folder has no `brainstorm.md` but whose epic container does
- **THEN** the command refuses before any write and names the container's `brainstorm.md`

### Requirement: Split the tokens between the two halves

The command SHALL parse and strip `parallel:`, `fast:` and `scout:` before any write, by the rules `commands/full.md` uses, and SHALL hand their resolved values only to the `ptp-full` flow. It SHALL leave a `model:` token in the text handed to the prompt-write flow, which parses it. It SHALL resolve `--workspace` once and reuse that root in both halves.

#### Scenario: Planning tokens reach only the full half

- **WHEN** the command runs with `parallel:on fast:on model:sonnet.medium`
- **THEN** the prompt-write main run targets `sonnet.medium` and requests no fast mode
- **AND** the `ptp-full` flow receives `parallel` = `on` and `fast` = `true`

#### Scenario: An invalid planning token refuses before any write

- **WHEN** the argument carries `scout:maybe`
- **THEN** the command refuses before the prompt-write flow starts and writes nothing

### Requirement: Refuse a required but missing Codex before any write

When `codex.mode` resolves to `required` and `codex --version` fails, the command SHALL refuse before the prompt-write flow starts.

#### Scenario: Codex required and absent

- **WHEN** `codex.mode` is `required` and the `codex` CLI is not on PATH
- **THEN** the command refuses with no `prompt.md` written

### Requirement: Gate the full half on a written prompt

The `ptp-full` flow SHALL start only when the prompt-write main run returned `completed` and `prompt.md` exists at the resolved or allocated id. Otherwise the report SHALL say the full flow was not reached and why.

#### Scenario: Nothing held

- **WHEN** no `/ptp:prompt` understanding is held in the conversation
- **THEN** the prompt-write flow STOPs, the `ptp-full` flow does not start, and the report says full was not reached

### Requirement: Leave the underlying commands unchanged

`/ptp:prompt-write` SHALL still never start a downstream command, and the `ptp-prompt-write` and `ptp-full` skills SHALL NOT be edited by this change.

#### Scenario: Plain prompt-write still stops after writing

- **WHEN** a user runs `/ptp:prompt-write`
- **THEN** it writes `prompt.md`, reports a suggested next command and starts no other command

### Requirement: Report both halves once

The report SHALL give the prompt-write id and state, then the `ptp-full` terminal report verbatim, then the `ptp-learn` size line once. When `ptp-full` stops, the next steps SHALL be only those `ptp-full`'s relayed report recommends, in its order.

#### Scenario: Full stops at the brainstorm gate

- **WHEN** `prompt.md` was written and `ptp-full` stopped before its plan phase
- **THEN** the report shows the written id, relays the `ptp-full` stop with its next-step recommendation, and adds no next command of its own
