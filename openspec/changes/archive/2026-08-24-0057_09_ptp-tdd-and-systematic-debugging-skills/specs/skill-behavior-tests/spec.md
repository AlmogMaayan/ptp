# skill-behavior-tests Specification Delta

## ADDED Requirements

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
