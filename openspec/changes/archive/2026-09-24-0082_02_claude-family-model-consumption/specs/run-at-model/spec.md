## ADDED Requirements

### Requirement: Family commands resolve their default target from the family config entry

The five Claude command families, with the membership that `skills/ptp-config/SKILL.md` owns, SHALL resolve their default target through one rule.  The rule SHALL be stated once, in `skills/ptp-run-at-model/references/family-default-target.md`.  Every consuming site SHALL cite it and SHALL NOT restate it.  The review step inside `/ptp:full-apply` SHALL follow *A valid models.apply-review entry sets every story's review target* instead.

The outer session SHALL resolve the target once, before any spawn, in this order:

1. A valid `model:` token, only for a command that parses one today.
2. The `models.<family>` entry, resolved per the `ptp-workspace` layered configuration contract.  A layer's value SHALL be accepted only when it is a string matching the `model:` token's `<model>.<effort>` grammar exactly.  Any other value SHALL reject that layer for that key only.
3. The built-in `opus.high`.

Resolving the entry SHALL never throw and SHALL never stop the command.

The `model:` and `codex-model:` token grammars, validation, and wiring SHALL NOT change.  An invalid `model:` token SHALL still refuse.

Under `main=codex` the entry SHALL have no effect.

A fan-out member that runs a family command's steps SHALL be spawned at that family's resolved target.

A target set through the entry is the user's choice, like a `model:` token.  It SHALL NOT count as a downgrade under *Stage targets follow cheapest-model-that-suffices without downgrading judgment*, which SHALL keep governing the built-in targets.

For these family commands, any other requirement that names `opus.high` as the command's default or wrapped target SHALL mean the family default target resolved here.  `opus.high` SHALL remain its built-in last layer.

For a `models.<family>` key, the `/ptp:config` editor SHALL cite `family-default-target.md` as the rule that reads it.  This SHALL take precedence over the "no command reads these keys yet" notice of *The parameter registry carries per-family model entries* for those keys.

`/ptp:plan`, `/ptp:plan-multiple`, `/ptp:prd`, `/ptp:prd-full`, `/ptp:review-prd*`, `/ptp:review-fix`, the `codex-review*` commands, and the `backlog-*` commands SHALL keep their current targets.  The fix-work carve-out's fix-target evaluation and its `opus.high` fallback SHALL NOT change.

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
