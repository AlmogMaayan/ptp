## ADDED Requirements

### Requirement: A render-affecting checkbox names its browser-engine test

When a `tasks.md` checkbox is render-affecting (per the trigger `ptp-test-driven-development` defines), its executable-behavior testability shape SHALL name a browser-engine test file and case — not a jsdom or happy-dom test file — consistent with the existing "names the specific test file and test case" testability-shape requirement, and SHALL reflect that test's RED→GREEN pair.

An automated browser test SHALL be a permitted executor for a render-affecting checkbox; this
requirement narrows which test file the executable-behavior shape may name and SHALL NOT be read as
extending the manual-task ban to automated browser checks.

#### Scenario: A render-affecting checkbox names a browser-engine test

- **WHEN** a `tasks.md` checkbox is render-affecting
- **THEN** its `verify:` clause names a browser-engine test file and case, and a jsdom/happy-dom test
  file does not satisfy this shape for that checkbox

#### Scenario: An automated browser test is not a banned manual step

- **WHEN** a render-affecting checkbox's `verify:` clause names an automated browser test the
  implementing agent runs and reads itself
- **THEN** this is not treated as a banned manual-verification shape
