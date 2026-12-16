## ADDED Requirements

### Requirement: The linter accepts `--workspace` as an alias of its root argument

`scripts/ptp-compact-lint.js` SHALL accept `--workspace <path>` and `--workspace=<path>` as an alias
of its existing `--repo` argument, writing the same internal root that `--repo` writes and taking part
in the same `<root>/openspec/changes/<change-id>` resolution. The alias SHALL extend, and SHALL NOT
alter, the existing `--repo` behavior or its working-directory default: every existing invocation SHALL
continue to behave exactly as before.

When both `--repo` and `--workspace` appear in one invocation, the **last occurrence SHALL win** — the
parser's existing behavior for a repeated flag — and SHALL NOT be a usage error. `--path <change-dir>`
SHALL continue to name a change directory directly and SHALL remain unaffected by either root
argument. The script's usage line SHALL name `--workspace`.

The alias SHALL exist because `--repo` already names the **repository** root in
`scripts/ptp-otel-sink.js`, and one flag name carrying two meanings across ptp scripts is the defect
being avoided. Renaming `--repo` here is explicitly SHALL NOT.

#### Scenario: The alias resolves the same change directory

- **WHEN** the linter is run with `--workspace <root> --change <id>`
- **THEN** it resolves `<root>/openspec/changes/<id>` exactly as `--repo <root> --change <id>` does, and
  produces the same report

#### Scenario: The existing flag is unchanged

- **WHEN** the linter is run with `--repo <root> --change <id>`, or with neither root argument
- **THEN** its behavior is identical to its behavior before this change, including the
  working-directory default

#### Scenario: The last root argument wins

- **WHEN** the linter is run with both `--repo a` and `--workspace b`, in that order
- **THEN** it resolves against `b`, exits with no usage error, and the reverse order resolves against
  `a`

### Requirement: PTP callers pass the resolved workspace root to the linter explicitly

Every ptp surface that invokes the compactness linter SHALL pass the resolved workspace root as
`--workspace <root>` rather than relying on the process working directory. This binds the three
existing callers: `commands/plan.md`, `commands/review-plan.md`, and `commands/codex-review-plan.md`.

The invocation SHALL NOT be wrapped in a working-directory change, because the script is named by a
path relative to the ptp checkout and a directory change would make that path unresolvable. The
script's own `<root>/openspec/changes/<change-id>` join SHALL NOT be changed; only the callers change.

The linter SHALL remain reporting-only under this change: passing the root SHALL alter no finding, no
exit code, and no output format.

#### Scenario: A caller supplies the root instead of relying on cwd

- **WHEN** `/ptp:plan`, `/ptp:review-plan`, or `/ptp:codex-review-plan` runs the compactness lint
- **THEN** the invocation carries `--workspace <resolved workspace root>` and is issued without a
  working-directory change

#### Scenario: Reporting behavior is unchanged

- **WHEN** the linter runs against a change directory reached through the supplied root
- **THEN** its findings, notes, exit code, and output format are exactly what they were when the same
  directory was reached through the working-directory default

## REMOVED Requirements

### Requirement: The linter is not wired into any command or workflow

**Reason**: A transitional introduction constraint whose deferral has been discharged. It binds only
"when it is introduced" and defers integration to "a later slice"; that slice shipped, and
`commands/plan.md:121`, `commands/review-plan.md:65`, and `commands/codex-review-plan.md:67` all invoke
the linter today, so the requirement and its *No caller exists* scenario are already false against the
repository. The ADDED caller requirement above names those same three callers, which would otherwise
leave one capability asserting both that no caller exists and that three do. Its **title** states the
no-caller property, so it cannot be repaired by editing its body.

**Migration**: Nothing is lost. The obligation it deferred — integrating the linter into planning and
plan review — is complete, and the standing obligation on those callers is carried by *PTP callers pass
the resolved workspace root to the linter explicitly* above.
