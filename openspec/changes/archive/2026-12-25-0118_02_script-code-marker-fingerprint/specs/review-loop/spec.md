## ADDED Requirements

### Requirement: The stage-record script computes the code fingerprint

Without `--update`, `scripts/ptp-stage-record.js write --kind code` SHALL compute the `fingerprint` for the passed change folder itself, right before it writes the record.  The result SHALL be the one that "The code review-convergence marker carries a content fingerprint" defines.

The script SHALL refuse a fingerprint from its caller and then write nothing.  With `--update` it SHALL keep the recorded fingerprint, or its absence, unchanged.

#### Scenario: A code record is written

- **WHEN** the script writes a code record without `--update`, in a repository where every input can be computed
- **THEN** the record holds a version 2 `fingerprint`, equal to the one the commands of that requirement give for the same files

#### Scenario: Nothing changed between two writes

- **WHEN** the script writes the code record of an active change twice, in a repository that tracks `openspec/`, and nothing but that record changed in between
- **THEN** both records hold the same `value`

#### Scenario: The workspace sits below the repository root

- **WHEN** the passed folder is `products/a/openspec/changes/<change-id>` and git does not ignore it
- **THEN** no path under its `stages/` folder is in the footprint

#### Scenario: The caller passes a fingerprint

- **WHEN** the fields on stdin hold a `fingerprint`
- **THEN** the script exits non-zero with a one-line reason and leaves any old record as it was

#### Scenario: An update after an edit

- **WHEN** a reviewed file changed after the record was written, and the script then runs with `--update`
- **THEN** the record still holds the fingerprint of the first write

### Requirement: The number of changed paths does not limit the fingerprint

The script SHALL compute the fingerprint for a path set that is longer than the command-line limit of the operating system.

For the scoped tracked diff it MAY use other path arguments than one `:(literal)` argument per recorded path.  This is the only exception to the invocation rules of "The code review-convergence marker carries a content fingerprint".  The bytes it hashes SHALL be those of the invocation defined there.

#### Scenario: More paths than one command line can hold

- **WHEN** the changed tracked paths together are longer than 32,767 characters
- **THEN** the record holds a fingerprint that lists every one of them

#### Scenario: A configured file order

- **WHEN** the git setting `diff.orderFile` changes the order of files in a diff
- **THEN** the tracked digest is that of one call in the configured order

### Requirement: The script leaves out a fingerprint it cannot compute

When any fingerprint input cannot be computed, the script SHALL write the code record without the `fingerprint` field, print one line that says so with the reason, and exit `0`.

#### Scenario: No git

- **WHEN** git is not on the path, or the passed folder is in no git repository
- **THEN** the record is written without `fingerprint`, one line gives the reason, and the exit code is `0`

#### Scenario: A path that JSON cannot hold

- **WHEN** a changed path holds an LF byte or is not valid UTF-8
- **THEN** the record is written without `fingerprint`, and the reason still fits on one line

#### Scenario: The path list changes during the run

- **WHEN** the list of changed tracked paths after the scoped diff differs from the recorded one
- **THEN** the record is written without `fingerprint`, and one line gives the reason
