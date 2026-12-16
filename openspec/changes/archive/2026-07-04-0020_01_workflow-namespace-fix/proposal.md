# Proposal — Fix Workflow namespace mismatch (0020_01)

## Why

ptp skills and commands that launch a named workflow fail with `Workflow "ptp-full-run" not found`
because the harness registers plugin workflows under the namespaced key `ptp:ptp-full-run` /
`ptp:ptp-branch-prep`, while every call site uses the unqualified short name.

## What Changes

- Update every `Workflow({ name: 'ptp-full-run' })` invocation to `Workflow({ name: 'ptp:ptp-full-run' })`.
- Update the `Workflow({ name: 'ptp-branch-prep' })` invocation in the branch guard to `Workflow({ name: 'ptp:ptp-branch-prep' })`.
- Update inline-prose references to the named form across affected skills/commands to the `ptp:`-prefixed form for consistency.
- Leave `meta.name` declarations in `workflows/*.js` and the `workflows/ptp-full-run.js` filename references unchanged.

## Context

The Claude Code harness registers plugin-owned workflow scripts under a namespaced registry key
`<plugin>:<meta.name>`. The ptp plugin ships `workflows/ptp-full-run.js` (`meta.name = 'ptp-full-run'`)
and `workflows/ptp-branch-prep.js` (`meta.name = 'ptp-branch-prep'`), so they are registered as
`ptp:ptp-full-run` and `ptp:ptp-branch-prep` (confirmed by the "Available:" list in the runtime error —
see `openspec/changes/0020_01_workflow-namespace-fix/analysis.md`).

Every call site, however, invokes the workflow by its **unqualified** short name. The invocation sites
are `skills/ptp-branch-guard/SKILL.md`, `skills/ptp-full-run/SKILL.md` (two), `skills/ptp-full/SKILL.md`,
`commands/full-run.md`, and `commands/full.md`; `skills/ptp-workflow-cache-heal/SKILL.md` references the
names in prose only. When the harness does not auto-resolve the unqualified name within the plugin's own
context, the lookup fails — producing the intermittent "Workflow not found" error.

## Goals

- Every named-workflow invocation in ptp skills and commands resolves successfully against the harness
  registry key (`ptp:ptp-full-run`, `ptp:ptp-branch-prep`).
- A grep over `skills/` and `commands/` finds zero unqualified `Workflow({ name: 'ptp-full-run' })` /
  `Workflow({ name: 'ptp-branch-prep' })` invocations.
- `meta.name` in the workflow `.js` files is unchanged (no double-prefixing).

## Non-goals

- Does NOT change `meta.name` in any `workflows/*.js` file.
- Does NOT add a runtime name-resolution fallback shim.
- Does NOT rename the workflow script files or alter their behavior.
- Does NOT touch the `deep-research` / `code-review` workflows in the Available list (out of scope).

## Alternatives considered

1. **Change `meta.name` to `ptp:ptp-full-run` in the `.js` files.** Rejected — the harness builds the
   key as `<plugin>:<meta.name>`, yielding `ptp:ptp:ptp-full-run`, a worse breakage. Low effort but
   wrong direction; irreversible improvement value.
2. **Runtime try-both fallback (qualified then unqualified).** Rejected — there is no wrapping seam
   inside a single `Workflow()` harness call from a markdown protocol file; high effort, high blast
   radius for a one-line-per-site mechanical fix.
3. **Fix `ptp-full-run` only, defer `ptp-branch-prep`.** Rejected — the branch guard runs in nearly
   every write-capable ptp command; partial shipping leaves a live failure with no compensating value.

Chosen: update call sites to the `ptp:`-prefixed name — lowest blast radius, fully reversible, fixes
the root cause directly.

## Design

Pure call-site substitution in markdown protocol files:

- `'ptp-full-run'` → `'ptp:ptp-full-run'` wherever it appears as a `Workflow({ name: ... })` argument
  or an inline-prose reference to that named invocation.
- `'ptp-branch-prep'` → `'ptp:ptp-branch-prep'` likewise (single invocation, in `ptp-branch-guard`).
- Left untouched: `meta.name = 'ptp-full-run'` declarations, the `workflows/ptp-full-run.js` /
  `workflows/ptp-branch-prep.js` filename references, and any text that discusses the bug itself.

See `design.md` for the per-file edit map.

## Risks & edge cases

- **Over-broad replacement** could corrupt `meta.name` declarations or filename references. Mitigated by
  scoping edits to `skills/` and `commands/` markdown only (the `.js` files are out of scope) and by the
  grep verification task.
- **Missed occurrence** (e.g. a second prose mention in `full-run.md`). Mitigated by the grep
  verification task that must return zero unqualified invocations across `skills/` and `commands/`.
- **Double-prefixing** if someone later also edits `meta.name`. Explicitly called out as a non-goal.

## Impact

- Affected spec capability: `workflow-packaging` (adds a requirement that named-workflow invocations use
  the plugin-qualified name). See `specs/workflow-packaging/spec.md` delta.
- Backwards compatibility: N/A — fixes a broken invocation; no consumer contract change.
- Telemetry / migration: none. Docs: the affected files are themselves the docs/protocol.

## Success criteria

- `grep -rE "Workflow\(\{\s*name:\s*'ptp-(full-run|branch-prep)'" skills commands` returns no matches.
- All affected files reference the `ptp:`-prefixed name at every invocation site.
- `npx -y openspec validate 0020_01_workflow-namespace-fix --strict` passes.

## Source

- `E:\git\AlmogMaayan\ptp\openspec\changes\0020_01_workflow-namespace-fix\brainstorm.md`
- `E:\git\AlmogMaayan\ptp\openspec\changes\0020_01_workflow-namespace-fix\analysis.md`
