## MODIFIED Requirements

### Requirement: `/ptp:full` runs a brainstorm phase before the plan phase

Under `/ptp:full`, `ptp-full` SHALL run a Phase 0 before Phase A.  Phase 0 SHALL run the `ptp-brainstorm-full` flow once for the whole change, never once per slice.

`ptp-full`'s outer session SHALL supply that flow's inputs.  The `request` SHALL be the stripped free text, or empty for an id.  The change id SHALL be the given id, or a fresh container id allocated per `ptp-change-selector`.  `codex.mode` SHALL be the one up-front resolution.  `target` and `review-target` SHALL be resolved as for `/ptp:brainstorm-full`, and `/ptp:full` SHALL NOT parse a `model:` token.

A fresh container id SHALL be allocated before the branch guard runs.  When Phase 0 ran, Phase A SHALL hand `ptp:plan-multiple` Phase 0's change id instead of the free text.

`/ptp:full-plan` SHALL NOT run Phase 0.  Phase A step 0 SHALL stay unchanged.

#### Scenario: A fresh request is brainstormed into a container and then planned from it

- **WHEN** `/ptp:full "add export"` runs and the next epic is `0091`
- **THEN** Phase 0 brainstorms into `0091_00_<desc>/brainstorm.md` and review-converges it
- **AND** `ptp:plan-multiple` receives `0091_00_<desc>`, not the request text

#### Scenario: The configured brainstorm model is honored

- **WHEN** `models.brainstorm` resolves to `sonnet.high`
- **THEN** both Phase 0 runs use `sonnet.high`

#### Scenario: full-plan runs no brainstorm phase

- **WHEN** `/ptp:full-plan "add export"` runs
- **THEN** no Phase 0 runs and Phase A behaves as before this change

#### Scenario: An unset entry scores only the brainstorm run

- **WHEN** no valid `models.brainstorm` entry is set and the request scores `sonnet.high`
- **THEN** Phase 0 brainstorms at `sonnet.high` and reviews at `opus.high`
