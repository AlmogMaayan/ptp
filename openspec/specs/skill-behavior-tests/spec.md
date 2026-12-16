# skill-behavior-tests Specification

## Purpose
TBD - created by archiving change 0057_09_ptp-tdd-and-systematic-debugging-skills. Update Purpose after archive.

## Requirements

### Requirement: Skills governed by this fixture contract ship a colocated behavior-test fixture

Each PTP-owned skill governed by this capability SHALL ship a `behavior-tests.md` fixture in its own
skill directory, alongside `SKILL.md`. The skills so governed are `ptp-test-driven-development` and
`ptp-systematic-debugging`. A later PTP-owned skill MAY come under this contract by adding such a fixture,
and is then bound by every rule below; this capability SHALL NOT oblige a skill whose gate is
specified separately to adopt this fixture shape.

The fixture SHALL carry exactly one fenced JSON block, positioned before any pressure-test section,
declaring `skill` — which SHALL equal the containing directory name — and an `assertions` array. A
fixture carrying no JSON fence, or more than one, SHALL be invalid. Each assertion SHALL carry `id`, `kind`, `why`,
and its pattern payload. `kind` SHALL be exactly one of `requires`, `forbids`, or `ordered`;
`requires` and `forbids` SHALL carry a `pattern` string, and `ordered` SHALL carry a `patterns` array
of at least two strings.

Patterns SHALL be evaluated as case-insensitive regular expressions against the sibling `SKILL.md`
body — the file content with its leading YAML frontmatter removed and line endings normalized.
`ordered` SHALL pass only when every pattern matches and their first-match offsets strictly increase.

After the fence the fixture SHALL carry at least one pressure-test section, each headed
`## Pressure test: <name>` and each containing the labels `**Situation**`, `**Pressure**`,
`**Required behavior**`, and `**Failure signature**` before the next second-level heading.

#### Scenario: Fixture declares a skill name that does not match its directory

- **WHEN** the fixture's `skill` value differs from the name of the directory containing it
- **THEN** the fixture is invalid and the run fails

#### Scenario: Pressure-test section missing a label

- **WHEN** a pressure-test section omits any of the four required labels
- **THEN** the fixture is invalid and the run fails

### Requirement: A shared content-agnostic runner executes every discovered fixture

PTP SHALL provide one shared fixture runner, executable as
`node scripts/ptp-skill-behavior-tests.js [skills-root]`, with no third-party dependencies.

The runner SHALL default `skills-root` to the repository's `skills/` directory and SHALL accept an
override so it can be exercised against a temporary fixture tree without modifying `skills/`.

The runner SHALL discover every immediate subdirectory of the root containing `behavior-tests.md`,
evaluate that fixture's assertions and pressure-test structure, print one line per failure naming the
skill, the assertion id, and its `why`, and exit non-zero when any failure was recorded.

The runner SHALL be content-agnostic: it SHALL encode no knowledge of any particular skill, so that a
new PTP-owned skill is covered by adding a fixture and nothing else.

The runner SHALL fail a fixture whose JSON fence is absent, duplicated, or unparseable, whose declared
skill has no sibling `SKILL.md`, whose assertion carries a missing or duplicate `id`, an unknown
`kind`, a missing payload, or a missing `why`, or which carries no pressure-test section.

#### Scenario: All fixtures satisfied

- **WHEN** the runner is executed against a skills root whose every fixture's assertions and
  structure hold
- **THEN** it prints a pass line per fixture and exits 0

#### Scenario: A pinned clause is removed from a skill

- **WHEN** a clause pinned by a `requires` assertion is deleted from the corresponding `SKILL.md`
- **THEN** the runner exits non-zero and names that assertion's id and `why`

### Requirement: An empty discovery set fails rather than passing silently

The runner SHALL exit non-zero, reporting that no behavior-test fixtures were found under the root,
when its discovery finds no fixture at all.

A run that asserted nothing SHALL NOT be reported as a pass, so that a broken discovery path, a
mistyped root, or an accidentally deleted fixture cannot present as green.

#### Scenario: Runner pointed at a directory with no fixtures

- **WHEN** the runner is executed against a root containing no `behavior-tests.md`
- **THEN** it reports that no fixtures were found and exits non-zero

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

### Requirement: A behavior-test assertion may target a reference file of its own skill

A `behavior-tests.md` assertion SHALL accept an optional `file` naming `references/<name>.md` inside
the fixture's own skill directory; the harness SHALL evaluate that assertion against that file's text.
For such an assertion this SHALL take precedence over the `SKILL.md`-body rule of *Skills governed by
this fixture contract ship a colocated behavior-test fixture*. A `file` value outside that shape,
resolving outside the skill directory, or naming a missing file SHALL fail that assertion.

#### Scenario: A reference rule is pinned

- **WHEN** an assertion carries `"file": "references/scout-prestep.md"` and its pattern occurs only in that file
- **THEN** the assertion passes

#### Scenario: An escaping path fails

- **WHEN** an assertion carries `"file": "../other/SKILL.md"`
- **THEN** the harness reports a failure for that assertion id and exits non-zero
