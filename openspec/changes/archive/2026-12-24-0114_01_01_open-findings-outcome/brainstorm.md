## Decision

The shared review loop returns a new field, `openFindings`, at the end of every plan and brainstorm review.

Today a size halt returns no list of open items as data, and the fixes made just before it are never checked (`skills/ptp-review-loop/references/final-pass-fix-check.md:7`).

The same change makes the tally complete at a size halt.  `capped` is counted there too, and `reviewTally` is returned there too (`skills/ptp-review-loop/references/review-cycle-tally.md`, sections "Dispositions" and "Return contract").

Every size breach still halts the loop directly.

## Alternatives

- Let each caller read the open findings from the printed report — rejected: a `-full` phase returns data and does not print its tally, so the list could be lost.
- Save the list in the stage marker — rejected: the epic keeps the marker format (`openspec/changes/0114_00_auto-fix-size-halt-reviews/brainstorm.md`).
- Count the unchecked fixes as `capped` — rejected: the edits were made, and nothing showed that they failed.

## Assumptions

- The fields cover the kinds `artifact` and `brainstorm` only, because only these can halt on size (`skills/ptp-review-loop/references/bounded-review.md`, section "The size measurement and the halt").
- The size halt report prints the same list that the loop returns, so the two never disagree.
- Below-threshold findings stay in their own report section, because nobody confirmed them (`skills/ptp-review-loop/SKILL.md:557-559`).
- The `-full` commands start to use the field in `0114_02_full-review-trim-handoff`.
