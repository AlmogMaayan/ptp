## MODIFIED Requirements

### Requirement: The script checks a record before it writes

The script SHALL take the record's fields as one JSON object on stdin, and SHALL add `kind` and `timestamp` itself.

It SHALL refuse the whole record when `terminalState` is missing or outside the kind's vocabulary, when a field does not belong to the kind, or when a value breaks that field's shape.  It SHALL refuse `kind`, `timestamp` and `fingerprint` as passed fields.

It SHALL add the `fingerprint` of a `code` record itself, as the `review-loop` capability defines, and its output SHALL say when the record holds none.

#### Scenario: A valid record is written

- **WHEN** the script gets `{"terminalState": "completed", "dispatch": {"model": "opus", "effort": "high"}}` for kind `plan-run`
- **THEN** `stages/plan-run.json` holds those fields, `"kind": "plan-run"` and the current UTC time, and the script exits 0

#### Scenario: A field of another kind is refused

- **WHEN** the script gets a `tests` list for kind `archive`, a `reviewTally` for kind `apply`, or a `dispatch` for kind `opus-recut`
- **THEN** it exits non-zero, names the field, and writes nothing

#### Scenario: A state of another kind is refused

- **WHEN** the script gets `"terminalState": "completed"` for kind `archive`
- **THEN** it exits non-zero and writes nothing

#### Scenario: A code record has no fingerprint

- **WHEN** the script writes a valid `code` record without `--update` and cannot compute its fingerprint
- **THEN** the file holds no `fingerprint`, and the output says that none was added
