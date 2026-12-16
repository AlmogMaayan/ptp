## ADDED Requirements

### Requirement: review.autoRecutOnBudgetExceeded resolution from layered config

The system SHALL provide a single resolution site, in `skills/ptp-full/SKILL.md`'s *Precondition*
section, for `review.autoRecutOnBudgetExceeded`, resolved once up front alongside `codex.mode` over
the layered configuration contract owned by `ptp-workspace`. A layer whose file is missing, whose key
is absent, whose JSON is unparseable, or whose value is not a JSON boolean SHALL leave the previously
resolved value unchanged; the default `false` SHALL apply only when no layer supplies a valid boolean.
Resolution SHALL NOT fail or stop the command over a configuration typo. This single site SHALL cover
both `/ptp:full` and `/ptp:full-plan`, `/ptp:full-plan` being a command `ptp-full` owns.

#### Scenario: Missing or malformed config defaults to false

- **WHEN** no configuration layer supplies a valid `review.autoRecutOnBudgetExceeded` — every layer is
  missing, has the key absent, has unparseable JSON, or has a non-boolean value
- **THEN** the resolved value is `false` and the command proceeds without stopping

#### Scenario: A valid layer value is honored

- **WHEN** a configuration layer validly sets `review.autoRecutOnBudgetExceeded` to `true`
- **THEN** the resolved value is `true` for both `/ptp:full` and `/ptp:full-plan`
