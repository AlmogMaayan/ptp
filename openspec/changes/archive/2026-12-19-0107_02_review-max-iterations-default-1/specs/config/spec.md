## REMOVED Requirements

### Requirement: review.maxIterations value selection is positive-integer-validated

**Reason**: The unset default changes from `5` to `1`.  One scenario title names the old default, and a delta cannot rename a scenario.

**Migration**: Replaced by *review.maxIterations value selection is positive-integer-validated over the built-in default* below.  Validation and the write shape are unchanged.

## ADDED Requirements

### Requirement: review.maxIterations value selection is positive-integer-validated over the built-in default

The `/ptp:config` command SHALL treat `review.maxIterations` as an integer-kind parameter. When the
user selects it, the command SHALL prompt for an integer value and SHALL accept only a positive
integer (`>= 1`). On any input that is not a positive integer — a non-numeric value, a non-integer
such as `5.5`, a string such as `"5"`, or a non-positive integer such as `0` or `-1` — the command
SHALL reject the input and re-prompt rather than writing it. The command SHALL NOT write a value
that fails this validation. The integer value written SHALL be a JSON number (not a string). The
default presented when the key is unset SHALL be `1`.

This validity rule is the SAME rule the slice-01 review-loop resolver uses to decide whether a
configured `review.maxIterations` is honored (positive integer `>= 1`), so the editor never writes a
value the resolver would silently reject. The relationship is complementary: the editor is STRICT
(interactive — it rejects and re-prompts on an invalid value), whereas the resolver is FORGIVING
(non-interactive — it ignores the invalid layer and continues layered resolution rather than
stopping, defaulting to `1` only when no layer supplies a valid value).

#### Scenario: Only a positive integer is accepted and written

- **WHEN** the user reaches `review.maxIterations` value selection and enters a positive integer
  such as `8`
- **THEN** the value `8` is written to the file as a JSON number at `["review","maxIterations"]`

#### Scenario: Non-positive-integer input is rejected and re-prompted

- **WHEN** the user enters a value that is not a positive integer (for example `0`, `-1`, `5.5`,
  `"5"`, or a non-numeric string)
- **THEN** the command rejects the input, re-prompts for a valid positive integer, and does NOT
  write the invalid value to the file

#### Scenario: Unset value shows the built-in default

- **WHEN** the target file does not set `review.maxIterations`
- **THEN** the command reports the current value as unset with a default of `1` before asking for
  the new value
