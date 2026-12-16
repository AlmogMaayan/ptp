# run-at-model — spec delta (0071_01)

## ADDED Requirements

### Requirement: The prompt commands honor the caller-side model: override token

`/ptp:prompt`, `/ptp:prompt-fix`, and `/ptp:prompt-write` SHALL each accept the optional
`model:<model>.<effort>` override token defined by the existing "ptp-run-at-model accepts an optional
caller-side model: override token" requirement, recognized anywhere in that command's argument text.
When present and valid, the resolved target for that invocation SHALL be the override literal instead
of the command's `opus.high` default; when absent, the main run SHALL run at `opus.high`.

The token SHALL be parsed and stripped in the **outer session** of the owning skill's dispatch —
`skills/ptp-prompt-draft/SKILL.md` for `/ptp:prompt` and `/ptp:prompt-fix`,
`skills/ptp-prompt-write/SKILL.md` for `/ptp:prompt-write` — per `ptp-run-at-model`'s
"Strip-before-use ordering". For `/ptp:prompt-write` this SHALL run **before** its branch guard and
its `ptp-change-selector` resolution, so an invalid or duplicate token STOPs before any branch is cut,
any change folder is allocated, or any main run is spawned; for the read-only `/ptp:prompt` and
`/ptp:prompt-fix` it is simply the first outer-session step. Each main run SHALL receive the
token-stripped argument text.

The owning skills SHALL **reference** the `ptp-run-at-model` "Optional caller-side `model:` override
token" section for grammar, validation, and refusal and SHALL NOT restate it; the three command files
MAY advertise the token non-normatively (a frontmatter `argument-hint` and a one-line `## Arguments`
pointer) without restating grammar or dispatch policy.

The `ptp-run-at-model` override-token section SHALL enumerate the three commands (and their skills
`skills/ptp-prompt-draft`, `skills/ptp-prompt-write`) among the supporting callers, alongside
`/ptp:brainstorm`, `/ptp:prd`, `/ptp:brainstorm-full`, `/ptp:prd-full`, and `/ptp:analyze`; and the
Spawn-site audit table's `opus.high` row SHALL name the three commands and both skills.

#### Scenario: A prompt command honors a valid model: override, and runs at opus.high without one

- **WHEN** `/ptp:prompt model:fable.high "<request>"` is invoked, and separately `/ptp:prompt-write`
  is invoked with no token
- **THEN** the first main run executes at `fable.high` against the token-stripped request, and the
  second at `opus.high`

#### Scenario: An invalid model: token STOPs before any spawn or branch cut

- **WHEN** `/ptp:prompt-write model:gpt5.high 0042_01_x` (unknown model), or an argument with two
  `model:` candidates
- **THEN** the command STOPs in the outer session reporting the offending candidate(s) and the valid
  enums — without cutting a branch, allocating a folder, or spawning the main run — never falling back
  to `opus.high`
