# Design — Workflow namespace fix (0020_01)

Mechanical call-site substitution. No architecture change; this file is the per-file edit map and the
rule for what to leave untouched.

## Rule

- **Change:** every occurrence of `Workflow({ name: 'ptp-full-run' ... })` →
  `Workflow({ name: 'ptp:ptp-full-run' ... })`, and `Workflow({ name: 'ptp-branch-prep' ... })` →
  `Workflow({ name: 'ptp:ptp-branch-prep' ... })`. This applies to both actual invocation code blocks
  and inline-prose references that quote the named invocation (e.g. "launched by the named form
  `Workflow({ name: 'ptp-full-run' })`").
- **Do NOT change:** `meta.name` declarations (which legitimately stay `ptp-full-run` /
  `ptp-branch-prep` — the harness adds the `ptp:` prefix), the `workflows/ptp-full-run.js` /
  `workflows/ptp-branch-prep.js` filename references, and any prose that discusses the bug itself.

## Edit map

| File | Occurrence(s) | Kind |
|------|---------------|------|
| `skills/ptp-branch-guard/SKILL.md` | `Workflow({ name: 'ptp-branch-prep', args: { branch, description } })` | invocation |
| `skills/ptp-full-run/SKILL.md` | `Workflow({ name: 'ptp-full-run', args: { stories } })` and `Workflow({ name: 'ptp-full-run', resumeFromRunId: '<id>', args })` | invocation ×2 (plus any inline prose ref) |
| `skills/ptp-full/SKILL.md` | `Workflow({ name: 'ptp-full-run', args: { stories } })` | invocation |
| `commands/full-run.md` | `Workflow({ name: 'ptp-full-run', args: { stories } })` (code block) + inline prose references | invocation + prose |
| `commands/full.md` | `Workflow({ name: 'ptp-full-run', args: { stories } })` (code block only — the other `ptp-full-run` mentions here are skill/flow-name references, NOT the named-invocation form, and stay unchanged) | invocation |
| `skills/ptp-workflow-cache-heal/SKILL.md` | prose references to `Workflow({ name: 'ptp-full-run' })` (no actual call) | prose-only |

> The apply step MUST grep `skills/` and `commands/` after editing to confirm no unqualified invocation
> remains, since some files carry more than one occurrence of the named-invocation form (notably
> `commands/full-run.md` and `skills/ptp-full-run/SKILL.md` reference the named form in both prose and a
> code block; `commands/full.md`, by contrast, carries it only in its code block).

## Why call sites, not `meta.name`

The harness registry key is `<plugin>:<meta.name>`. `meta.name` is already `ptp-full-run`, so the
registered key is `ptp:ptp-full-run`. Prefixing `meta.name` too would yield `ptp:ptp:ptp-full-run`. The
only correct fix surface is the caller-supplied `name:` argument.

## Verification

No runtime harness exists for these markdown protocol files; verification is static:
1. Grep proves zero unqualified invocations remain.
2. `openspec validate --strict` proves the change artifacts are well-formed.
