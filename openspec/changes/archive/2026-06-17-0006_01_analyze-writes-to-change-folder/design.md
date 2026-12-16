# Design — analyze writes to change folder

This is a documentation-only change across three Markdown definition files in the ptp plugin repo.
No code or tests are involved. The substance is keeping the command, its skill, and the shared
change-selector mutually consistent while redirecting the analysis-doc output.

## Component interactions

```
/ptp:analyze (commands/analyze.md)
    │  delegates methodology to
    ▼
ptp-analyze skill (skills/ptp-analyze/SKILL.md)
    │  on "Write the analysis doc": resolve-or-allocate a change id
    ▼
ptp-change-selector skill (skills/ptp-change-selector/SKILL.md §4)
    │  epic-allocation algorithm (scan active + archived → next epic)
    ▼
openspec/changes/<change-id>/YYYY-MM-DD-<subject>-analysis.md
```

- The **command** is a thin wrapper. It restates only the hard rules; the methodology lives in the
  skill. Its hard rules MUST mirror the skill's, or a reader following the command alone would get a
  contradictory contract.
- The **skill** owns the resolve-or-allocate logic and the target path.
- The **change-selector** is the single source of truth for epic allocation and for the producer list.
  Adding `/ptp:analyze` there sanctions the allocation rather than letting the skill allocate "off the
  books."

## Data flow / derivation order

1. Skill finishes the read-only investigation (unchanged).
2. **Resolve the change id** (new, must run before path computation):
   - List folders under `openspec/changes/` excluding `archive`.
   - If an active change's scope overlaps the subject (judgment call), select its folder.
   - Else allocate a fresh epic via `ptp-change-selector` §4 and create `XXXX_01_<subject-slug>/`.
3. **Compute the target path** embedding the resolved `<change-id>`:
   `openspec/changes/<change-id>/YYYY-MM-DD-<subject>-analysis.md`.
4. Apply the existing numeric-suffix collision rule within that folder.
5. Write exactly one file (the analysis doc). Stop and recommend (unchanged).

The ordering matters: the path contains `<change-id>`, so resolution/allocation must precede path
computation. Relevance is judged first (cheaper, avoids needless epic allocation); allocation is the
fallback.

## Non-obvious wiring

- **Relevance is deliberately a judgment call, not an algorithm.** The skill has just investigated the
  subject and is well-placed to judge overlap. Introducing a brittle keyword matcher would add risk
  without value. The safe default (allocate fresh when ambiguous) prevents silent mis-filing.
- **"Minimal change folder" = analysis doc only.** Allocation does NOT trigger proposal/design/tasks
  generation — that remains `/ptp:plan`'s job. The narrowed hard rule encodes this: the only artifact
  analyze may place under `openspec/changes/` is the analysis doc.
- **No `openspec validate`.** A doc-only folder is intentionally not a validatable change; the skill
  keeps its existing "no validate" stance so it does not emit spurious validation warnings.
- **Epic 0006 example.** At authoring time the next free epic is 0006 (archive runs through 0005, no
  active changes). The skill must not hardcode a number — it references `ptp-change-selector` §4, which
  recomputes the next epic at runtime.

## Tradeoffs

- Making `/ptp:analyze` a producer slightly widens its identity (it can now allocate an epic). This is
  accepted because the alternative — a sidecar `openspec/analysis/` folder — is exactly what the
  request removes. The producer power is tightly scoped (doc-only, allocate-only-when-no-relevant-change)
  and documented in the single-source-of-truth selector skill so the widening is explicit, not implicit.
