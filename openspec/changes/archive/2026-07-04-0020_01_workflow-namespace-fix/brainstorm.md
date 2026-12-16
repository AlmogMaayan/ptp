# Brainstorm — Workflow namespace fix (0020_01)

> Autonomous-mode brainstorm (no user present). Source diagnostic: `openspec/changes/0020_01_workflow-namespace-fix/analysis.md`.

## Problem

Invoking a ptp skill/command that launches a named workflow intermittently fails:

```
Workflow "ptp-full-run" not found. Available: deep-research, code-review, ptp:ptp-branch-prep, ptp:ptp-full-run
```

The Claude Code harness registers plugin-owned workflows under the namespaced key
`<plugin>:<meta.name>` — so the ptp plugin's two workflows are registered as `ptp:ptp-full-run` and
`ptp:ptp-branch-prep`. Every ptp call site invokes `Workflow({ name: 'ptp-full-run' })` /
`Workflow({ name: 'ptp-branch-prep' })` with the **unqualified** short name. When the harness does not
auto-resolve the unqualified name within the plugin's own context, the lookup fails.

## Decompose decision

**Single coherent, independently-shippable unit — DO NOT SPLIT.** Every call site is broken the same
way and fixed the same way (one mechanical string substitution per occurrence). There is no axis along
which to split into independently-valuable slices; partial shipping leaves the workflow-not-found bug
live. The prose-only doc update (`ptp-workflow-cache-heal`) must land atomically with the code-bearing
edits so the documentation never describes a state that no longer exists.

## Chosen approach

**Update the call sites to the fully-qualified `ptp:`-prefixed name.** Leave `meta.name` in the
workflow `.js` files as the short form.

## Alternatives considered

1. **Change `meta.name` in the workflow `.js` files to `ptp:ptp-full-run` (rejected).** The harness
   constructs the registry key as `<plugin>:<meta.name>`, so this would register the workflows as
   `ptp:ptp:ptp-full-run` — a strictly worse breakage. Wrong direction.
2. **Add a runtime fallback that tries both qualified and unqualified names (rejected).** The
   `Workflow()` call is a single harness primitive with no place to wrap a try-both shim from inside a
   skill/command markdown file; over-engineered for a one-line-per-site fix.
3. **Update only the `ptp-full-run` sites, defer `ptp-branch-prep` (rejected).** Leaves the branch
   guard — run by nearly every write-capable ptp command — still broken. No value in partial shipping.

## Assumptions

- A1: The harness key construction is `<plugin>:<meta.name>` exactly as the error's "Available" list
  shows (`ptp:ptp-full-run`, `ptp:ptp-branch-prep`). Confirmed by the error message.
- A2: `meta.name` in the `.js` files stays `ptp-full-run` / `ptp-branch-prep`; only call sites change.
- A3: No runtime test harness exists for these markdown protocol files; verification is by grep
  (zero unqualified call sites remain) plus `openspec validate`.
- A4: Inline-prose references to the named form (e.g. "launched by `Workflow({ name: 'ptp-full-run' })`")
  are updated to the qualified form for consistency, while `meta.name = 'ptp-full-run'` declarations and
  the `workflows/ptp-full-run.js` filename are left unchanged.

## Success criteria

- Every `Workflow({ name: ... })` invocation/reference in skills and commands uses the `ptp:`-prefixed
  name.
- No unqualified `Workflow({ name: 'ptp-full-run' })` / `Workflow({ name: 'ptp-branch-prep' })`
  invocation remains (grep-provable, excluding `.js` `meta.name` declarations and filename references).
- `openspec validate 0020_01_workflow-namespace-fix --strict` passes.
