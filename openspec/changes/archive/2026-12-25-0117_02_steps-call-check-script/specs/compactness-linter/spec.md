## MODIFIED Requirements

### Requirement: PTP callers pass the resolved workspace root to the linter explicitly

Every ptp surface that invokes the compactness linter SHALL pass the resolved workspace root as
`--workspace <root>` rather than relying on the process working directory. This binds `commands/plan.md`,
`commands/review-plan.md`, `commands/codex-review-plan.md` and `ptp-review-loop`, which SHALL run it only through `scripts/ptp-check.js`.

The invocation SHALL NOT be wrapped in a working-directory change, because the script is named by a
path relative to the ptp checkout and a directory change would make that path unresolvable. The
linter's own `<root>/openspec/changes/<change-id>` join SHALL NOT change.

The linter SHALL remain reporting-only: passing the root SHALL alter no finding, no
exit code, and no output format.

#### Scenario: A caller supplies the root instead of relying on cwd

- **WHEN** `/ptp:plan`, `/ptp:review-plan`, or `/ptp:codex-review-plan` runs the compactness lint
- **THEN** the invocation carries `--workspace <resolved workspace root>` and is issued without a
  working-directory change

#### Scenario: Reporting behavior is unchanged

- **WHEN** the linter runs against a change directory reached through the supplied root
- **THEN** its findings, notes, exit code, and output format are exactly what they were when the same
  directory was reached through the working-directory default

#### Scenario: One call replaces two

- **WHEN** one of these surfaces needs the validation result and the lint report of a change
- **THEN** it runs `node scripts/ptp-check.js --workspace <resolved workspace root> --change <change-id>` once, and does not run `scripts/ptp-compact-lint.js` itself
