# release-checks Specification

## Purpose
TBD - created by archiving change 0109_01_ptp-best-practices-alignment. Update Purpose after archive.

## Requirements

### Requirement: The suite checks that the release version is consistent

`scripts/check-version-consistency.js` SHALL exit 1 when the `version` in `.claude-plugin/plugin.json` differs from the `version` of the `ptp` entry in `.claude-plugin/marketplace.json`.

It SHALL also exit 1 when `README.md` has no `| **<version>** |` row after its `## Changelog` heading, when the `ptp` entry is missing, or when either manifest is not valid JSON.  It SHALL exit 0 otherwise.

It SHALL have a `--self-test` mode with the agreeing case and one fixture per failure rule.

`scripts/ptp-test.js` SHALL run the check and its self-test as the steps `version-consistency` and `version-consistency-self-test`.

#### Scenario: Agreeing versions pass

- **WHEN** both manifests carry `0.50.0` and the README changelog has a `| **0.50.0** |` row
- **THEN** the check prints no problem and exits 0

#### Scenario: A manifest mismatch fails

- **WHEN** `plugin.json` carries `0.50.0` and the `ptp` marketplace entry carries `0.49.0`
- **THEN** the check names both versions and exits 1

#### Scenario: A missing changelog row fails

- **WHEN** both manifests carry `0.50.0` and the README changelog has no row for it
- **THEN** the check names the missing row and exits 1

#### Scenario: The suite lists the new steps

- **WHEN** `node scripts/ptp-test.js --list` runs
- **THEN** it lists `version-consistency` and `version-consistency-self-test`

### Requirement: CI runs the suite and only reports

`.github/workflows/ptp-test.yml` SHALL run `node scripts/ptp-test.js` on `ubuntu-latest` with the Node LTS release, on pull requests that target `master` and on pushes to `master`.

The workflow SHALL only run the suite and report its result.  No repo file SHALL claim that it blocks merges, because a required check is a branch-protection setting outside the repo.

No suite step SHALL depend on files in the user's home folder.

#### Scenario: A pull request runs the suite

- **WHEN** a pull request that targets `master` is opened or updated
- **THEN** the workflow runs `node scripts/ptp-test.js` and reports pass or fail

#### Scenario: The workflow makes no merge-blocking claim

- **WHEN** `.github/workflows/ptp-test.yml` is read
- **THEN** it says the run only reports, and it does not say that it blocks merges

#### Scenario: An empty home folder gives the same results

- **WHEN** the suite runs with `HOME` and `USERPROFILE` set to an empty folder
- **THEN** every step prints the same `PASS`, `FAIL` or `SKIP` result as a normal run
