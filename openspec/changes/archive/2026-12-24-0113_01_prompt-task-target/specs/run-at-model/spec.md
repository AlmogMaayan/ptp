## ADDED Requirements

### Requirement: A scored run takes its built-in target from the task

The outer session SHALL score each run that *Scored target* in `family-default-target.md` lists, with the *Planning-stage rubric*.

The score SHALL replace only the built-in `opus.high`.  A valid `model:` token or `models.<family>` entry SHALL win, and nothing SHALL then be scored.

Scoring SHALL start no agent and write no file.  Under `main=codex` nothing SHALL be scored.  `/ptp:learn`, the `/ptp:prompt-write*` commands and every review run SHALL stay unscored.

#### Scenario: A request with no pin is scored

- **WHEN** `/ptp:prompt` runs with no token and no `models.prompt` entry, and the request scores `sonnet.high`
- **THEN** its one main run is spawned at `sonnet.high`, and no other agent runs

#### Scenario: An entry stops the scoring

- **WHEN** `models.prompt` is `opus.high` and `/ptp:prompt-fix` runs with no token
- **THEN** its main run is spawned at `opus.high`, and nothing is scored

### Requirement: Commands with a scored run print each dispatched target

Right before each main run it starts, a command with a scored run SHALL print one line with the model, the effort and their source.  *Scored target* in `family-default-target.md` SHALL state this rule once, and other files SHALL cite it.

The source SHALL be the `model:` token, the config key, the score with its reason, or the built-in target.

Under `main=codex` the line SHALL carry the values sent to Codex.  A value ptp leaves unset SHALL print as `codex-default`, with the source `unset`.

#### Scenario: A scored target names its reason

- **WHEN** a restatement run is scored `opus.high` because its reach is high
- **THEN** the line before the run reads `target: opus.high (scored: reach high)`

#### Scenario: A Codex run prints the Codex values

- **WHEN** `main=codex`, `codex.prompt` is `gpt-6--medium` and `/ptp:prompt` runs
- **THEN** the line reads `target: gpt-6--medium (codex.prompt)`

#### Scenario: An unset Codex value has a label

- **WHEN** ptp sends no model flag and effort `high` for a Codex main run that prints its target
- **THEN** the model in the line is `codex-default`

## MODIFIED Requirements

### Requirement: Stage targets follow cheapest-model-that-suffices without downgrading judgment

`ptp-run-at-model` SHALL state, in one place, the rule for choosing a stage target: name the cheapest
model that suffices for the **work**, not for the command's importance. A step SHALL qualify as mechanical only when
it is fully specified, leaves no design judgment, and has a single verifiable correct outcome.

The rule SHALL include a prohibition: a step that carries judgment — planning, decomposition, review,
or any step whose output another step trusts without re-checking — SHALL NOT be downgraded to a
cheaper model. A target scored for its own task SHALL NOT count as a downgrade. Applying the rule SHALL NOT require any existing site to change; concluding that no
existing spawn site qualifies for a downgrade SHALL be a valid outcome.

#### Scenario: A mechanical step may be named at the cheapest model

- **WHEN** a step is fully specified, leaves no design judgment, and has a single verifiable correct
  outcome
- **THEN** it may be targeted at the cheapest model that performs it correctly, following the
  `ptp-branch-prep`-at-`haiku` precedent

#### Scenario: A judgment-carrying step is never downgraded

- **WHEN** a planning, decomposition, or review step is considered for a cheaper target
- **THEN** the rule forbids the downgrade, because downstream steps trust that output without
  re-deriving it

#### Scenario: An audit that changes nothing is a valid result

- **WHEN** the existing spawn sites are audited against the rule and none meets the mechanical test
- **THEN** no site is changed and the nil result is recorded, rather than a downgrade being made in
  order to produce a visible change

#### Scenario: A scored target is not a downgrade

- **WHEN** the *Planning-stage rubric* gives `sonnet.medium` for a restatement run
- **THEN** the run uses `sonnet.medium`, and the rule does not forbid it

### Requirement: Family commands resolve their default target from the family config entry

The five Claude command families, with the membership that `skills/ptp-config/SKILL.md` owns, SHALL resolve their default target through one rule.  The rule SHALL be stated once, in `skills/ptp-run-at-model/references/family-default-target.md`.  Every consuming site SHALL cite it and SHALL NOT restate it.  The review step inside `/ptp:full-apply` SHALL follow *A valid models.apply-review entry sets every story's review target* instead.

The outer session SHALL resolve the target once, before any spawn, in this order:

1. A valid `model:` token, only for a command that parses one today.
2. The `models.<family>` entry, resolved per the `ptp-workspace` layered configuration contract.  A layer's value SHALL be accepted only when it is a string matching the `model:` token's `<model>.<effort>` grammar exactly.  Any other value SHALL reject that layer for that key only.
3. The built-in target: the scored target for a scored run, per *A scored run takes its built-in target from the task*, else `opus.high`.

Resolving the entry SHALL never throw and SHALL never stop the command.

The `model:` and `codex-model:` token grammars, validation, and wiring SHALL NOT change.  An invalid `model:` token SHALL still refuse.

Under `main=codex` the entry SHALL have no effect.

A fan-out member that runs a family command's steps SHALL be spawned at that family's resolved target.

A target set through the entry is the user's choice, like a `model:` token.  It SHALL NOT count as a downgrade under *Stage targets follow cheapest-model-that-suffices without downgrading judgment*, which SHALL keep governing the built-in targets.

For these family commands, any other requirement that names `opus.high` as the command's default or wrapped target SHALL mean the family default target resolved here.  `opus.high` SHALL remain the built-in last layer of every run that is not scored.

For a `models.<family>` key, the `/ptp:config` editor SHALL cite `family-default-target.md` as the rule that reads it.

`/ptp:plan`, `/ptp:plan-multiple`, `/ptp:review-fix`, the `codex-review*` commands, and the `backlog-*` commands SHALL keep their current targets.  The fix-work carve-out's fix-target evaluation and its `opus.high` fallback SHALL NOT change.

#### Scenario: No entry and no token keeps opus.high

- **WHEN** `/ptp:review-full` runs and no layer sets `models.apply-review`
- **THEN** its main run is spawned at `opus.high`

#### Scenario: A valid entry sets the default

- **WHEN** the project layer sets `models.brainstorm` to `sonnet.high` and `/ptp:brainstorm-only` runs
- **THEN** its main run is spawned at `sonnet.high`

#### Scenario: A token still beats the entry

- **WHEN** `models.analyze` is `sonnet.medium` and `/ptp:analyze` is invoked with `model:fable.high`
- **THEN** its main run is spawned at `fable.high`

#### Scenario: An invalid layer leaves the earlier value

- **WHEN** the user layer sets `models.prompt` to `opus.xhigh` and the workspace layer sets it to `opus`
- **THEN** `/ptp:prompt` runs at `opus.xhigh` and does not stop

#### Scenario: A fan-out member uses its family target

- **WHEN** `models.plan-review` is `sonnet.high` and `/ptp:full` fans out Phase A `review-plan-full` members
- **THEN** each member is spawned at `sonnet.high`

#### Scenario: The config editor describes a models entry as read

- **WHEN** the user selects `models.plan-review` in `/ptp:config`
- **THEN** the editor cites `family-default-target.md` and does not say that no command reads the key

#### Scenario: A non-family command ignores the entries

- **WHEN** `models.plan-review` is `haiku.low` and `/ptp:plan` runs
- **THEN** `/ptp:plan` still runs at `opus.high`

### Requirement: The prompt commands honor the caller-side model: override token

`/ptp:prompt`, `/ptp:prompt-fix`, and `/ptp:prompt-write` SHALL each accept the optional
`model:<model>.<effort>` override token defined by the existing "ptp-run-at-model accepts an optional
caller-side model: override token" requirement, recognized anywhere in that command's argument text.
When present and valid, the resolved target for that invocation SHALL be the override literal instead
of the command's own default; when absent, the main run SHALL run at that default.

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
`/ptp:brainstorm`, `/ptp:brainstorm-full`, and `/ptp:analyze`; and the
Spawn-site audit table SHALL name them, in its `opus.high` row or its scored-run row.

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

#### Scenario: The audit table separates scored runs

- **WHEN** a reader looks up `/ptp:prompt` and `/ptp:prompt-write` in the Spawn-site audit table
- **THEN** `/ptp:prompt` is in the scored-run row, and `/ptp:prompt-write` is in the `opus.high` row
