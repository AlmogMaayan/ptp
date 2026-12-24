## REMOVED Requirements

### Requirement: review.autoRecutOnBudgetExceeded resolution from layered config

**Reason**: The default is now `true`, and one of this requirement's scenarios is named after the old default.
**Migration**: Replaced by *review.autoRecutOnBudgetExceeded resolves to true unless a layer sets it*.  Set the key to `false` to keep the stop.

## ADDED Requirements

### Requirement: review.autoRecutOnBudgetExceeded resolves to true unless a layer sets it

`skills/ptp-full/SKILL.md`'s *Precondition* section SHALL resolve `review.autoRecutOnBudgetExceeded` once, up front, over the layered configuration contract owned by `ptp-workspace`.  This one site SHALL cover `/ptp:full` and `/ptp:full-plan`.

A layer without a valid JSON boolean for the key SHALL leave the previously resolved value unchanged.  The default `true` SHALL apply only when no layer supplies one.  Resolution SHALL NOT stop the command.

#### Scenario: Missing or malformed config defaults to true

- **WHEN** every configuration layer is missing, lacks the key, has unparseable JSON, or has a non-boolean value
- **THEN** the resolved value is `true` and the command proceeds without stopping

#### Scenario: An explicit false is honored

- **WHEN** a configuration layer validly sets the key to `false` and no more specific layer validly sets it
- **THEN** the resolved value is `false` for both `/ptp:full` and `/ptp:full-plan`, and a slice's plan-review budget halt stops the run

#### Scenario: A malformed layer does not hide a valid one

- **WHEN** the global layer sets the key to `false` and the project layer sets it to the string `"true"`
- **THEN** the resolved value is `false`
