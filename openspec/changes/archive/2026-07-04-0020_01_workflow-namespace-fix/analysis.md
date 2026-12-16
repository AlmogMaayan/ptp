# Analysis — Workflow name resolution fails: "ptp-full-run" not found

> Date: 2026-06-30 — read-only diagnostic, not a change.

## Subject

Intermittent error when invoking ptp skills that call `Workflow({ name: 'ptp-full-run' })` or `Workflow({ name: 'ptp-branch-prep' })`:

```
Workflow(dynamic workflow: ptp-full-run)
Error: Workflow "ptp-full-run" not found. Available: deep-research, code-review, ptp:ptp-branch-prep, ptp:ptp-full-run
```

User asks: is there anything to fix in ptp skills and commands?

## Summary / TL;DR

The Claude Code harness registers plugin-owned workflow scripts under a namespaced key (`ptp:ptp-full-run`, `ptp:ptp-branch-prep`), but every ptp skill and command calls `Workflow({ name: 'ptp-full-run' })` without the `ptp:` namespace prefix. The lookup fails when the harness requires the fully-qualified name. All six call sites across skills and commands need updating to use the `ptp:` prefix.

## What was observed

When a ptp skill that launches a named workflow runs, the Workflow tool lookup for `ptp-full-run` fails with:
```
Workflow "ptp-full-run" not found. Available: deep-research, code-review, ptp:ptp-branch-prep, ptp:ptp-full-run
```

The "Available" list confirms the workflows ARE present in the registry — but under the namespaced keys `ptp:ptp-full-run` and `ptp:ptp-branch-prep`, not `ptp-full-run` and `ptp-branch-prep`.

The "sometimes" qualifier in the report suggests the harness may have changed name resolution behavior across Claude Code versions (previously resolving unqualified names within the plugin context; now requiring the full `ptp:` prefix), or the resolution behavior is context-dependent.

## Investigation

**Classification:** Bug / failure.

**Hypothesis 1 (confirmed): Namespace mismatch between `meta.name` and the registry key.**

The workflow scripts declare short names:
- `workflows/ptp-full-run.js:1` → `meta.name = 'ptp-full-run'`
- `workflows/ptp-branch-prep.js:1` → `meta.name = 'ptp-branch-prep'`
- Cached copy at `~/.claude/plugins/cache/ptp/ptp/0.1.28/workflows/ptp-full-run.js:1` confirms same.

The Claude Code harness registers plugin workflows under `<plugin-name>:<meta.name>` — i.e., `ptp:ptp-full-run` and `ptp:ptp-branch-prep` — as confirmed by the "Available" list in the error message.

**Call sites (all use the unqualified name):**

| File | Line pattern | Name used |
|------|-------------|-----------|
| `skills/ptp-branch-guard/SKILL.md` | `Workflow({ name: 'ptp-branch-prep', args: ... })` | `ptp-branch-prep` |
| `skills/ptp-full-run/SKILL.md` | `Workflow({ name: 'ptp-full-run', args: { stories } })` | `ptp-full-run` |
| `skills/ptp-full-run/SKILL.md` | `Workflow({ name: 'ptp-full-run', resumeFromRunId: ..., args })` | `ptp-full-run` |
| `skills/ptp-full/SKILL.md` | `Workflow({ name: 'ptp-full-run', args: { stories } })` | `ptp-full-run` |
| `commands/full-run.md` | `Workflow({ name: 'ptp-full-run', args: { stories } })` | `ptp-full-run` |
| `commands/full.md` | `Workflow({ name: 'ptp-full-run', args: { stories } })` | `ptp-full-run` |

`skills/ptp-workflow-cache-heal/SKILL.md` also references these names in prose documentation (lines ~66–70) but does not call `Workflow()` itself — prose-only, but should be updated to stay consistent.

**Hypothesis 2 (unconfirmed): `meta.name` with `ptp:` prefix would double-namespace.**

If changing `meta.name` in the JS files to `ptp:ptp-full-run`, the harness would register them as `ptp:ptp:ptp-full-run` — making things worse. The correct fix is at the **call sites**, not the workflow `meta.name`. The `meta.name` in the JS should remain the short form (`ptp-full-run`); only the Workflow call sites need the `ptp:` prefix.

**Out of scope:** This investigation did not examine whether `deep-research` and `code-review` in the Available list are also plugin workflows or builtins — their naming pattern was not relevant to the fix.

## Findings / Root cause

**Root cause (High confidence):** The Claude Code harness namespaces plugin workflows as `<plugin>:<meta.name>`. The `ptp` plugin's workflows are thus `ptp:ptp-full-run` and `ptp:ptp-branch-prep`. Every ptp skill and command that calls `Workflow({ name: '...' })` uses the unqualified short name. When the harness does not (or no longer) auto-resolves unqualified names within a plugin's own context, the lookup fails.

The intermittency ("sometimes") is most likely explained by a Claude Code harness version change — older versions may have tried both qualified and unqualified lookups; newer versions require the explicit `ptp:` prefix.

## Confidence & open questions

**Confidence: High** for the mismatch itself and the required fix direction.

Open questions:
1. Does the harness ever auto-resolve unqualified names (i.e., try both `ptp-full-run` and `ptp:ptp-full-run`)? If so, what changed? The error message strongly suggests it does not attempt fallback resolution, but this was not verified against Claude Code source or release notes.
2. Does `meta.name` in the workflow script need to include the namespace prefix for other purposes (e.g., the `resumeFromRunId` lookup)? Likely no — the registered key is what matters for lookups, and the harness controls the key construction.

## Implications / options

All ptp Workflow call sites that use `name: 'ptp-full-run'` or `name: 'ptp-branch-prep'` must be updated to the fully-qualified form. Two options:

**Option A — Update call sites (recommended):** Change every `Workflow({ name: 'ptp-full-run' })` to `Workflow({ name: 'ptp:ptp-full-run' })` and `Workflow({ name: 'ptp-branch-prep' })` to `Workflow({ name: 'ptp:ptp-branch-prep' })`. Six code-bearing call sites + one prose-only file. The `meta.name` in JS files stays as `ptp-full-run` (the harness adds the prefix; changing it would cause double-prefix).

**Option B — Update `meta.name` in JS (wrong direction):** Changing `meta.name` in workflow scripts to `ptp:ptp-full-run` would result in the harness registering them as `ptp:ptp:ptp-full-run` — a worse breakage. Do not pursue this.

**Scope of Option A:**
- `skills/ptp-branch-guard/SKILL.md` — 1 call (`ptp-branch-prep`)
- `skills/ptp-full-run/SKILL.md` — 2 calls (`ptp-full-run`)
- `skills/ptp-full/SKILL.md` — 1 call (`ptp-full-run`)
- `commands/full-run.md` — 1 call (`ptp-full-run`)
- `commands/full.md` — 1 call (`ptp-full-run`)
- `skills/ptp-workflow-cache-heal/SKILL.md` — prose references only (update for consistency)

## Recommended next step

`/ptp:plan 0020_01_workflow-namespace-fix` — plan a targeted fix that updates all six Workflow call sites (plus prose in `ptp-workflow-cache-heal`) to use the `ptp:`-prefixed names. This is a small, mechanical, high-confidence fix with no design ambiguity.
