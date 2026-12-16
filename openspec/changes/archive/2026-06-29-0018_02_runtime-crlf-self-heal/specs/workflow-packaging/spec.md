# workflow-packaging Specification

## ADDED Requirements

### Requirement: Cached workflow scripts are CRLF-self-healed before named-workflow invocation

The ptp plugin SHALL repair an already-installed plugin cache whose workflow scripts contain CRLF, so
that previously-broken installs recover without a re-checkout or re-install. Before any named ptp
workflow is invoked via `Workflow({ name: ... })`, ptp SHALL run a self-heal step that, for each file
matching `~/.claude/plugins/cache/ptp/*/workflows/*.js`, strips carriage-return (`\r`) characters in
place **only when** the file contains a carriage return (`\r`) — which on the broken installs is the
CRLF (`\r\n`) line endings, but the detect-and-strip acts on any `\r`. The step SHALL be idempotent (a
file already free of `\r`
SHALL NOT be rewritten) and SHALL be a safe no-op when the cache directory is absent. The strip logic
SHALL be documented in a single shared skill (`ptp-workflow-cache-heal`) and referenced — not
duplicated — at the invocation sites. The heal SHALL be a plain shell step in the agent context, not a
`Workflow()` call, so that it never nests a workflow or launches `ptp-branch-prep`.

#### Scenario: Branch guard heals the cache before invoking ptp-branch-prep

- **WHEN** a write-capable ptp command runs the `ptp-branch-guard` preamble
- **THEN** the self-heal step runs as the guard's first action, unconditionally (regardless of whether
  HEAD is `master` or a feature branch), stripping `\r` from all matching cached workflow scripts
  **before** any `Workflow({ name: 'ptp-branch-prep' })` invocation

#### Scenario: Full-run launch heals the cache before invoking ptp-full-run

- **WHEN** `/ptp:full-run` (or `/ptp:full`) is about to launch `Workflow({ name: 'ptp-full-run' })`
- **THEN** the self-heal step is referenced and run before the launch, so a cache broken on a prior
  install is repaired even on the resume / direct-launch path

#### Scenario: Heal is idempotent and safe when nothing to fix

- **WHEN** the self-heal step runs against a cache whose workflow scripts are already LF-only, or
  against a machine where the cache directory does not exist
- **THEN** no file is rewritten and the step completes without error

#### Scenario: Heal repairs a CRLF cache

- **WHEN** the self-heal step runs against a cached `workflows/*.js` that contains CRLF line endings
- **THEN** afterward the file contains no `\r` characters, so it no longer fails Claude Code's
  named-workflow `script` validator on the control-character (`\r`) check (the sole defect on these
  otherwise-valid shipped scripts)
