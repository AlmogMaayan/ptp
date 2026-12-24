## ADDED Requirements

### Requirement: Status notes show the recorded model and effort

When a stage record that `/ptp:status` renders resolves to a terminal state and carries a usable `dispatch`, the notes that show that record SHALL add `ran at <model>/<effort>`.  For a review record they SHALL name each entry as `<key>=<model>/<effort>`.

An absent or unusable `dispatch` SHALL add nothing and SHALL NOT be an error.  An unusable entry SHALL be dropped on its own.  The note SHALL NOT change any status cell or the recommendation.

#### Scenario: A review row names both reviewers' values

- **WHEN** `stages/plan.json` is well-formed and its `dispatch` holds `ptp` at `opus` / `high` and `codex` at `gpt-6-astra` / `high`
- **THEN** the plan review row's notes carry `ran at ptp=opus/high, codex=gpt-6-astra/high`

#### Scenario: The apply and archive rows name their run

- **WHEN** `stages/apply.json` or `stages/archive.json` resolves and carries `"dispatch": {"model": "sonnet", "effort": "medium"}`
- **THEN** that record's note carries `ran at sonnet/medium`, and the apply cells still come from the checkbox tally

#### Scenario: An old record renders as before

- **WHEN** a record has no `dispatch`
- **THEN** its row renders exactly as it did without this field, with no placeholder
