## ADDED Requirements

### Requirement: The main-run prompt names its model and effort

`ptp-run-at-model` SHALL name the dispatched model and effort in every main-run prompt, so the run can copy them into its stage record.

A Claude main run's prompt SHALL carry ``You are running at model `<model>`.`` beside the effort line.  A Codex main run's prompt SHALL carry ``You are running at Codex model `<model>`, reasoning effort `<effort>`.`` with the values resolved for that call, and `codex-default` for one ptp left unset.

#### Scenario: A Claude main run is told its model

- **WHEN** the main agent is `claude` and the target is `sonnet.medium`
- **THEN** the prompt names model `sonnet` and carries `Work at **medium** effort.`, matching the `model` and `effort` parameters of the spawn

#### Scenario: A Codex main run is told its Codex values

- **WHEN** the main agent is `codex`, the caller's target is `opus.high`, and the call resolves to `gpt-6-astra` with effort `high`
- **THEN** the work prompt names `gpt-6-astra` and `high`, and does not name `opus`
