## MODIFIED Requirements

### Requirement: One script writes stage records

`node scripts/ptp-stage-record.js write` SHALL write any of the eight stage records into the change folder it is given, active or archived.

Every step that writes a stage record SHALL run it, and its instructions SHALL forbid the agent to write a script of its own for a record.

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
