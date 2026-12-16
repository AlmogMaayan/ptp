## ADDED Requirements

### Requirement: review.autoRecutOnBudgetExceeded configuration key

The system SHALL provide a boolean configuration key `review.autoRecutOnBudgetExceeded`, defaulting
to `false`, editable through `/ptp:config`'s registry using the same layered write contract as every
other parameter (target selection, safe merge-write, preservation of sibling keys under the shared
`review` parent). The editor SHALL write only a JSON boolean (`true` or `false`), never a string, and
SHALL STOP without overwriting when the `review` parent key is present but is not a JSON object.

#### Scenario: Writing true

- **WHEN** the user selects `on (true)` for "Auto re-cut on plan-review budget halt"
- **THEN** the target file's `review.autoRecutOnBudgetExceeded` key is set to the JSON boolean `true`,
  and every other key in the file (including sibling `review.*` keys) is preserved unchanged

#### Scenario: Malformed review parent refuses the write

- **WHEN** the target file's `review` key is present but is not a JSON object (e.g. `"review": "x"`)
- **THEN** the command STOPs, reports the malformed parent, and does not overwrite the file
