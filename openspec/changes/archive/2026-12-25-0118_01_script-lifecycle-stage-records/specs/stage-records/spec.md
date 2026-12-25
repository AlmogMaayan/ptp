## ADDED Requirements

### Requirement: One script writes stage records

`node scripts/ptp-stage-record.js write` SHALL write any of the eight stage records into the change folder it is given, active or archived.

Every step that writes a lifecycle record SHALL run it, and its instructions SHALL forbid the agent to write a script of its own for a record.  A review record SHALL be written by this script or by the same atomic steps.

Who writes a record, when, and with which values SHALL stay as the other requirements of this capability say.

#### Scenario: Each lifecycle writer calls the script

- **WHEN** `/ptp:apply`, the `ptp-apply` agent, `/ptp:archive`, `/ptp:archive-force`, the opus re-cut pass, or a run that writes a brainstorm or a plan saves its record
- **THEN** it runs the script with the folder, the kind and its fields, and writes neither the file nor a script by hand

#### Scenario: An archive record goes into the archived folder

- **WHEN** an archive succeeded and the script runs with the archived folder and kind `archive`
- **THEN** `<archived folder>/stages/archive.json` exists, and the script created `stages/` when it was missing

#### Scenario: The script creates no change folder

- **WHEN** the script is given a folder that does not exist
- **THEN** it fails and creates nothing

### Requirement: The script checks a record before it writes

The script SHALL take the record's fields as one JSON object on stdin, and SHALL add `kind` and `timestamp` itself.

It SHALL refuse the whole record when `terminalState` is missing or outside the kind's vocabulary, when a field does not belong to the kind, or when a value breaks that field's shape.  It SHALL refuse `kind`, `timestamp` and `fingerprint` as passed fields.

It SHALL add no fingerprint to a `code` record, and its output SHALL say when the record holds none.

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

- **WHEN** the script writes a valid `code` record without `--update`
- **THEN** the file holds no `fingerprint`, and the output says that none was added

### Requirement: An update changes only the passed fields

With `--update`, the script SHALL change only the passed fields of the existing record and SHALL renew `timestamp`.  Every other field SHALL stay as it was.  The passed fields SHALL go through the same check, and `terminalState` MAY be left out.

It SHALL do so only when the existing record is a JSON object that names this kind and holds a known `terminalState`.  Otherwise it SHALL fail and write nothing.

#### Scenario: One field changes

- **WHEN** a day-old `stages/plan.json` is `converged` and the script runs with `--update` and `{"terminalState": "cap-reached"}`
- **THEN** only `terminalState` and `timestamp` differ from before

#### Scenario: There is nothing to update

- **WHEN** the script runs with `--update` and the record is absent, is not valid JSON, names another kind, or holds an unknown state
- **THEN** it exits non-zero, and any file that was there stays byte for byte the same

### Requirement: A failed script run changes nothing

When the script cannot write a record, it SHALL exit non-zero with a one-line reason, remove its temporary file and leave an existing record as it was.

The caller SHALL report the reason, unless its return allows no extra line.  Its terminal state SHALL NOT change.

#### Scenario: A failed replace keeps the old record

- **WHEN** the rename over an existing `stages/apply.json` fails
- **THEN** the old file is unchanged, `stages/` holds no temporary file, and the script exits non-zero with one line

#### Scenario: An apply survives a failed record

- **WHEN** an apply finished as `completed` and the script fails
- **THEN** the apply still returns `completed`, and its report names the script's reason

### Requirement: The suite tests the record script

The script SHALL accept `--self-test`, which uses only a temporary folder.  It SHALL cover each kind, a partial update, a refused field, and a failed write that keeps the old file.

`scripts/ptp-test.js` SHALL run it as the step `stage-record-self-test`.

#### Scenario: The suite lists the step

- **WHEN** `node scripts/ptp-test.js --list` runs
- **THEN** its output includes `stage-record-self-test`
