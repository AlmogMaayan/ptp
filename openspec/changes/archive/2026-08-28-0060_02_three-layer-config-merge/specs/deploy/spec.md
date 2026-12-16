## MODIFIED Requirements

### Requirement: Configuration with safe defaults

The system SHALL read an optional `deploy` config block from the ptp configuration merged by
the layered configuration contract owned by `ptp-workspace`, restating neither its layer list nor its
precedence, with keys
`mergeMethod` (default `"squash"`), `maxFixRounds` (default `3`), `workflow` (default `null`),
and `inputs` (default `{}`). A layer whose file is missing, whose key is absent, or whose value is
invalid SHALL leave the previously resolved value for that key unchanged, each key's default applying
only when no layer supplies a valid value — the command SHALL NEVER fail to start over a config typo.

#### Scenario: Missing or malformed config

- **WHEN** the `deploy` block, a key, or a config layer is missing or contains an unknown value
- **THEN** the command keeps whatever an earlier layer validly resolved for each affected key,
  applies the documented default only where no layer supplied a valid value, and starts normally
