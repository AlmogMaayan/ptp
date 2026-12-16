# skill-behavior-tests Specification

## ADDED Requirements

### Requirement: The shared harness executes declarative command-case fixtures

The shared harness at `scripts/ptp-skill-behavior-tests.js` SHALL gain a third fixture shape,
discovered at `tests/cli/*.json`, that executes a command and grades its result. The harness SHALL
remain the repository's single fixture runner and SHALL be extended by adding this pass, not by
creating a second script.

Each fixture SHALL declare a repository-relative `script` and a non-empty `cases` array. Each case
SHALL declare a unique `id`, a `tree` mapping repository-relative paths to either the literal `"dir"`
or a string of file content, a `cwd` relative to the materialized tree, an `argv` array, and an
`expect` object carrying `exitCode` and, optionally, any of a `stdout` object, a `stderrCode` string,
a `stderrContains` string, and a `stdoutEmpty` boolean. A `stdout` object SHALL be satisfied when
every key it names is present in the parsed stdout with an equal value; keys the fixture does not name
SHALL be ignored, so a case pins what it cares about. A `stderrContains` string SHALL be satisfied
when stderr contains it as a substring, and `stdoutEmpty` set to true SHALL be satisfied when stdout
is empty once trimmed. An `expect` naming only `exitCode` SHALL be a complete expectation, so a case
MAY pin a command that writes plain text and no JSON at all.

The harness SHALL materialize each case's tree under a fresh temporary directory outside the
repository, SHALL reject any `tree` key that is absolute or contains a `..` segment, SHALL run
`node <script>` with the case's `cwd` and `argv`, and SHALL remove the temporary directory afterwards
whether the case passed or failed. The literal token `<root>` appearing in an expected value SHALL be
replaced with the materialized tree's path before comparison, so a fixture is machine-independent.

The harness SHALL remain content-agnostic for this shape as it is for the others: the script path, the
tree, the arguments, and the expectations SHALL all come from the fixture, and no name, path, or rule
belonging to any particular script SHALL appear in the harness.

The harness SHALL print one line per failing case naming the fixture, the case `id`, and what differed,
SHALL print a pass line per clean fixture, and SHALL exit non-zero when any case fails.

#### Scenario: A case whose expectations hold passes

- **WHEN** the harness runs a `tests/cli/*.json` case whose command exits with the expected code and
  whose stdout carries every key the case names with the expected value
- **THEN** the case contributes no failure and the fixture reports a pass line

#### Scenario: A differing exit code or error code names the case

- **WHEN** a case's command exits with a code other than the expected one, or writes a `code` other
  than the expected `stderrCode`
- **THEN** the harness prints a failure line naming the fixture and that case's `id`, and exits
  non-zero

#### Scenario: A case pins a plain-text failure without parsing any JSON

- **WHEN** a case expects `exitCode` 2 with `stdoutEmpty` true and a `stderrContains` string, and the
  command exits 2 writing that text to stderr and nothing to stdout
- **THEN** the case passes, and no JSON is parsed from either stream

#### Scenario: A traversing tree entry is refused

- **WHEN** a case declares a `tree` key that is absolute or contains a `..` segment
- **THEN** the harness records a failure for that case and materializes nothing outside its temporary
  directory

### Requirement: An empty command-case discovery set fails rather than passing silently

When the harness finds no fixture under `tests/cli/`, it SHALL record a failure reporting that no
command-case fixtures were found and SHALL exit non-zero, exactly as the pressure-fixture shape already
does. A run that executed no command case SHALL NOT be reported as a pass, so that a mistyped path or
an accidentally deleted fixture cannot present as green.

#### Scenario: The command-case directory is empty

- **WHEN** the harness runs with no `tests/cli/*.json` file present
- **THEN** it reports that no command-case fixtures were found and exits non-zero
