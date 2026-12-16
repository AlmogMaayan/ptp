## ADDED Requirements

### Requirement: Restored Superpowers writing arms redirect output to ptp targets and run autonomously

When `tdd-plugin` resolves to `superpowers`, each restored `superpowers:<x>` writing arm SHALL carry an override instruction that redirects the skill's output to the ptp workspace-relative target and suppresses Superpowers' auto-commit step and its human approval gate.

The writing arms are the brainstorm-producing arms, the plan `writing-plans` arm, and the
`systematic-debugging` arm under `/ptp:analyze`. The redirect target is anchored to the workspace root
carried **verbatim** via `ptp-run-at-model` part (g), instead of Superpowers' `docs/superpowers/...` (or a
repo-relative `docs/plans/`) default; the suppression applies because ptp never auto-commits and reviews
afterward. The per-command targets SHALL be
`<workspace root>/openspec/changes/<change-id>/brainstorm.md` (brainstorm family and plan brainstorming),
`<workspace root>/openspec/brainstorms/YYYY-MM-DD-<topic>-brainstorm.md` (brainstorm-only), and
consumption into `<workspace root>/openspec/changes/<change-id>/tasks.md` (plan writing-plans); the
`systematic-debugging` arm SHALL keep the `ptp-analyze`-governed change-folder analysis doc and name no
`docs/superpowers/...` output. The review-family arms carry no such override — their
no-commit/no-approval-gate posture is discharged by the skill-set directive every main-run prompt already
carries. This is a mechanism requirement; the holistic selected-environment policy that states it is
owned by `superpowers-migration`'s two-environment rewrite.

#### Scenario: A restored brainstorm arm writes to the ptp change folder without committing

- **WHEN** `tdd-plugin=superpowers` and a restored `superpowers:brainstorming` arm runs under `/ptp:brainstorm` or `/ptp:plan`
- **THEN** the brainstorm output is written to `<workspace root>/openspec/changes/<change-id>/brainstorm.md` (root from `ptp-run-at-model` part (g)), not `docs/superpowers/specs/...`, and no `git commit` and no approval-gate stop occurs

#### Scenario: The plan writing-plans arm feeds tasks.md, not docs/plans

- **WHEN** `tdd-plugin=superpowers` and the restored `superpowers:writing-plans` arm runs under `/ptp:plan`
- **THEN** its step-by-step output is consumed into `<workspace root>/openspec/changes/<change-id>/tasks.md` and no `docs/superpowers/plans/...` file is written

#### Scenario: The default environment is unaffected

- **WHEN** `tdd-plugin` is unset or `ptp`
- **THEN** the `ptp-<x>` replacement arm runs unchanged and no output-redirection override text applies
