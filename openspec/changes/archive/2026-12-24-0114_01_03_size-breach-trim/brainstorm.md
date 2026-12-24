## Decision

When step (h) finds a document over its size rules, the loop trims it once before the extra full review (`skills/ptp-review-loop/SKILL.md:663-666`).

A trim that works leads to the extra review.  A trim that does not work is undone, and the run halts.

The rules go into `skills/ptp-review-loop/references/size-repair.md`.  `SKILL.md` gets only short links, because its body is near the 10,000-word cap (`scripts/check-prompt-budgets.js`).

## Alternatives

- Keep the trimmed text when it is still over the limit — rejected: the split would then start from text that no reviewer checked.
- Trim again until the text fits — rejected: each cut can lose a required fact, and the run would have no fixed end.
- Let the fix check judge the trim — rejected: it reads only the edits (`skills/ptp-review-loop/references/final-pass-fix-check.md:20`).
- Restore from git — rejected: change folders are often uncommitted, so git may hold no copy (`skills/ptp-review-loop/references/final-pass-fix-check.md:11`).

## Assumptions

- `0114_01_01_open-findings-outcome` adds the outcome field `openFindings`, and `0114_01_02_growth-breach-extra-review` adds the extra review and creates `size-repair.md`.  Both are planned at the same time, so their exact text was not read here.
- `brainstorm.md` has no keyed limit (`skills/ptp-artifact-contract/SKILL.md`, section 1), so only the growth rule can make it breach.
- `trimmedDocuments` lists only what this run trimmed.  Joining the lists of two phases belongs to `0114_02_full-review-trim-handoff`.
- The trim needs no second `openspec validate`, because every artifact review pass starts with one (`skills/ptp-review-loop/SKILL.md:488-489`).
