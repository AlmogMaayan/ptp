# workflow-packaging Specification

## Purpose
TBD - created by archiving change 0018_01_gitattributes-eol-lf. Update Purpose after archive.

## Requirements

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

### Requirement: Bundled helper scripts share the workflow scripts' line-ending protections

`scripts/*.js` SHALL be brought under both protections that currently cover `workflows/*.js`, as a
deliberate extension rather than an incidental one, because `scripts/` is a new packaging surface that
this repository did not previously have.

The tracked root `.gitattributes` SHALL pin `scripts/*.js` to `text eol=lf`, so a consumer checkout with
`core.autocrlf=true` or a non-LF `core.eol` cannot inject carriage returns into a shipped script. The
existing `workflows/*.js` pin and the repository-wide default SHALL remain unchanged.

The `ptp-workflow-cache-heal` self-heal SHALL extend its glob to cover cached `scripts/*.js` alongside
cached `workflows/*.js`, stripping carriage returns in place and only when a file contains them. It
SHALL remain idempotent, SHALL remain a safe no-op when the cache directory is absent, SHALL remain a
plain shell step rather than a `Workflow()` call, and its logic SHALL continue to live in exactly one
skill and be referenced rather than duplicated.

The rationale SHALL be documented: a helper script is not subject to the named-workflow validator, but
it is subject to the same carriage-return injection, and a shebang or command line terminated by a
stray `\r` fails in a way that is hard to diagnose.

#### Scenario: A shipped helper script checks out with LF on every platform

- **WHEN** `git check-attr eol` is run against each tracked `scripts/*.js` file, for example
  `scripts/ptp-compact-lint.js`
- **THEN** each reports `eol: lf`, and `git check-attr eol -- workflows/ptp-full-apply.js` still reports
  `eol: lf`

#### Scenario: The cache self-heal covers helper scripts

- **WHEN** a cached `scripts/*.js` file containing carriage returns is present and the self-heal runs
- **THEN** the carriage returns are stripped in place, a file already free of them is not rewritten, and
  an absent cache directory is a no-op

#### Scenario: The self-heal logic is still single-sourced

- **WHEN** the self-heal logic is searched for across skills and commands
- **THEN** it is defined only in `ptp-workflow-cache-heal` and referenced elsewhere, with the extended
  glob stated once

### Requirement: The vendored OpenSpec skill copies are generated from one source

The ptp plugin SHALL maintain exactly one editable copy of each OpenSpec skill, under
`skills/openspec-*/`. The vendored copies under `.claude/skills/openspec-*/` and
`.codex/skills/openspec-*/` SHALL be generated from that source and SHALL NOT be hand-edited. Those
two roots are gitignored working-tree artifacts rather than committed files, so a freshly cloned tree
legitimately has no copies at all until the generator has been run once.

The repository SHALL contain a dependency-free Node generator at `scripts/sync-openspec-skills.js`
that resolves the repository root from its own location (so it behaves identically from any working
directory) and that:

- treats every directory under `skills/` whose name begins with `openspec-` as a source skill and
  copies its contents recursively into both target roots;
- normalizes line endings to LF for both the written content and the comparison, so a working tree in
  which the source is CRLF and the copies are LF does not register as a difference;
- writes only into the two target roots and never modifies the source;
- prunes a file that exists in a target but not in its source, so a removed source file cannot linger
  as a stale distributed skill;
- prunes an entire `openspec-*` directory that exists in a target root with no counterpart under
  `skills/`, so a skill deleted or renamed at the source cannot survive in the targets — the per-skill
  pass alone would never visit such a directory;
- supports a `--check` mode that writes nothing, reports each difference as drift, missing, or extra,
  and exits non-zero when any difference is found;
- exits `0` on success or a clean check, `1` on drift found in `--check`, and `2` on a usage or I/O
  error;
- emits a per-file line and a one-line summary in both modes.

Because `scripts/*.js` is already pinned to `text eol=lf` by the repository's `.gitattributes`, the
generator itself SHALL be delivered with LF line endings on every platform under the existing bundled-
helper-script protection.

#### Scenario: A generated tree passes the drift check

- **WHEN** `node scripts/sync-openspec-skills.js --check` runs on a tree whose vendored copies have
  been generated and match their sources, on a checkout where the source files carry CRLF line endings
  and the copies carry LF
- **THEN** it reports every file as up to date, writes nothing, and exits 0

#### Scenario: A fresh clone reports the copies missing until they are generated

- **WHEN** `node scripts/sync-openspec-skills.js --check` runs on a freshly cloned tree, in which the
  gitignored `.claude/skills/` and `.codex/skills/` roots do not yet exist
- **THEN** it reports every expected copy as missing and exits non-zero rather than erroring, and a
  single write run creates both roots so that a re-run of `--check` exits 0

#### Scenario: A hand-edited copy is detected and repaired

- **WHEN** a line is added by hand to `.codex/skills/openspec-explore/SKILL.md` and
  `node scripts/sync-openspec-skills.js --check` runs
- **THEN** the check names that file as drifted and exits non-zero; **WHEN**
  `node scripts/sync-openspec-skills.js` is then run, that copy is rewritten from
  `skills/openspec-explore/SKILL.md`, the source file is unchanged, and a re-run of `--check` exits 0

#### Scenario: A removed source file is pruned from the copies

- **WHEN** a file that exists under a target skill directory has no counterpart under its source skill
  directory
- **THEN** `--check` reports it as extra and exits non-zero, and a write run deletes it from the
  target

#### Scenario: A target skill directory with no source is pruned whole

- **WHEN** a target root contains an `openspec-*` directory that has no counterpart under `skills/`
- **THEN** `--check` reports its contents as extra and exits non-zero, and a write run removes the
  directory itself rather than leaving an empty shell behind
