## Decision
Extend `## The rubric` and `## Classification` of `skills/ptp-review-brainstorm/SKILL.md` (`:91-132`) in place. The sufficiency checks stay. Four decision-quality checks follow them: A missed impact, B unnecessary complexity, C flow correctness, D wrong-approach counterexample. Each joins the exhaustive blocking list with a severity. A concrete-finding rule requires problem, evidence, why it matters, and the minimal correction or question. A preference between equivalent designs is dropped, not reported as Low: at the default `review.minSeverity=low` every reported severity is in the loop's handling scope (`skills/ptp-review-loop/SKILL.md:91-104`), so a reported preference would be "fixed" and churn. The stale rubric copy at `skills/ptp-review-loop/SKILL.md:476` becomes a pointer. Verdict, Role resolution, Report and Hard rules stay byte-identical.

Guards are `behavior-tests.md` fixtures, which the harness discovers per skill folder (`scripts/ptp-skill-behavior-tests.js:1268-1283`): a new one beside `ptp-review-brainstorm` (four scenarios), new ones beside `ptp-brainstorm-full` and `ptp-review-brainstorm-full` (orchestration unchanged), and two assertions added to the existing `skills/ptp-review-loop/behavior-tests.md` so the stale copy cannot come back.

## Alternatives
- `tests/pressure/brainstorm-skills.json`, as the epic names it — rejected. The pressure pass fails any skill containing "codex" (`scripts/ptp-skill-behavior-tests.js:587`) and any skill at 500+ words without a budget exception (`:575-579`). `scripts/ptp-single-pass-role-tests.js:70-72` requires `codex exec -s read-only` in this same file (present at `SKILL.md:33,45`). Both gates cannot pass without a harness change.
- Widen the `:476` parenthetical — rejected: a second rubric copy drifts, which is the defect being fixed, and `:476` already says "Do NOT re-author the rubric here".
- `git diff` checks for "unchanged" files — rejected: sibling slices share this branch uncommitted, so a diff against `HEAD` gives false failures, and it guards nothing after apply.

## Assumptions
- Codex reviewers need no change: the `codex`/`brainstorm` dispatch inlines "the brainstorm rubric as the audit instructions" (`skills/ptp-review-loop/SKILL.md:477`). That reviewer is closed-book (payload is `brainstorm.md` plus excerpts, `:478`), so an A-D finding it cannot evidence is phrased as a question at Medium, never High.
- A-D Highs yield WARN like any High (`SKILL.md:157-159`). A Medium D finding never changes the verdict but is in the loop's scope at `minSeverity=low`, as the epic intends.
- The spec requirement "Shared ptp-review-brainstorm methodology skill" is modified in full.
- 0084_04_02 may create `skills/ptp-brainstorm-full/behavior-tests.md` first; then merge into its one JSON fence. Its scout line lands inside or before Phase A, so the phase-order assertion still holds.
- Version: if `plugin.json` reads 0.19.0 at apply, bump both manifests to 0.20.0 with a new README row; otherwise add a "(0084_02)" sentence to the sibling's row.
