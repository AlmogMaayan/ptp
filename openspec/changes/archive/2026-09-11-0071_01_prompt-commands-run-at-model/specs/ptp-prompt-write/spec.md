# ptp-prompt-write — spec delta (0071_01)

## ADDED Requirements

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
