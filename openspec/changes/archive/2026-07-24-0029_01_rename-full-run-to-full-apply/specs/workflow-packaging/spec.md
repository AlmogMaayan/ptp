# workflow-packaging — spec delta (0029_01)

Renames the `full-run` workflow to `full-apply` throughout this capability's references. Only the
renamed identifiers change; the LF/self-heal/qualified-name behavior is otherwise unchanged. The
sibling workflow `ptp-branch-prep` is untouched.

## MODIFIED Requirements

### Requirement: Workflow scripts are delivered with LF line endings on all platforms

The ptp plugin SHALL ensure its executable workflow scripts under `workflows/*.js` are checked out
with LF (`\n`) line endings on every platform, independent of a consumer's `git config core.autocrlf`
or `core.eol` setting. The repository SHALL contain a tracked `.gitattributes` at its root with a rule
that pins `workflows/*.js` to `text eol=lf`, so that Windows consumers using the default
`core.autocrlf=true` do not receive CRLF-converted workflow scripts. This prevents Claude Code's
named-workflow permission validator from rejecting the workflow `script` for containing `\r` control
characters.

#### Scenario: Windows checkout with core.autocrlf=true yields LF workflow scripts

- **WHEN** a consumer with `git config core.autocrlf=true` clones or checks out the ptp repository
  (including a Claude Code plugin install)
- **THEN** the working-tree files `workflows/ptp-branch-prep.js` and `workflows/ptp-full-apply.js` are
  written with LF line endings (no CRLF), because `.gitattributes` pins `workflows/*.js` to
  `text eol=lf`

#### Scenario: Workflow .gitattributes rule resolves to eol=lf

- **WHEN** `git check-attr eol -- workflows/ptp-branch-prep.js` is run in a clone of the repository
- **THEN** it reports `eol: lf`

#### Scenario: Tracked workflow scripts are LF in the index

- **WHEN** `git ls-files --eol workflows/ptp-branch-prep.js workflows/ptp-full-apply.js` is run
- **THEN** each file reports an index end-of-line of `i/lf`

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

#### Scenario: Full-apply launch heals the cache before invoking ptp-full-apply

- **WHEN** `/ptp:full-apply` (or `/ptp:full`) is about to launch `Workflow({ name: 'ptp-full-apply' })`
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

### Requirement: Named-workflow invocations use the plugin-qualified name

The ptp plugin SHALL invoke its named workflows using the fully-qualified, plugin-namespaced name
`ptp:<meta.name>` — i.e. `ptp:ptp-full-apply` and `ptp:ptp-branch-prep` — at every call site in its
skills and commands, because the Claude Code harness registers plugin-owned workflows under the
registry key `<plugin>:<meta.name>` and does not reliably resolve the unqualified short name within the
plugin's own context. The `meta.name` field in each `workflows/*.js` script SHALL remain the
unqualified short form (`ptp-full-apply`, `ptp-branch-prep`); the `ptp:` prefix SHALL appear only in the
caller-supplied `name:` argument, never in `meta.name`, so that the harness does not double-prefix the
registry key.

#### Scenario: Full-apply launch uses the qualified workflow name

- **WHEN** `/ptp:full-apply` (or `/ptp:full`, or the `ptp-full-apply` skill resume path) launches the
  apply→review workflow
- **THEN** it invokes `Workflow({ name: 'ptp:ptp-full-apply', ... })` (the `ptp:`-prefixed name), which
  matches the harness registry key, rather than the unqualified `Workflow({ name: 'ptp-full-apply' })`

#### Scenario: Branch guard uses the qualified workflow name

- **WHEN** the `ptp-branch-guard` preamble determines HEAD is `master` and launches the git-prep
  workflow
- **THEN** it invokes `Workflow({ name: 'ptp:ptp-branch-prep', ... })` (the `ptp:`-prefixed name), which
  matches the harness registry key

#### Scenario: No unqualified named-workflow invocation remains

- **WHEN** `grep -rE "Workflow\(\{\s*name:\s*'ptp-(full-apply|branch-prep)'" skills commands` is run at the
  repository root
- **THEN** it returns no matches, because every named-workflow invocation in the plugin's skills and
  commands uses the `ptp:`-prefixed form

#### Scenario: Workflow meta.name stays unqualified

- **WHEN** `workflows/ptp-full-apply.js` and `workflows/ptp-branch-prep.js` are inspected
- **THEN** each `meta.name` remains the unqualified short form (`ptp-full-apply`, `ptp-branch-prep`), so
  the harness-constructed registry key is `ptp:ptp-full-apply` / `ptp:ptp-branch-prep` and not a
  double-prefixed `ptp:ptp:...`
