## Decision

Every writer of `stages/brainstorm.json`, `stages/plan.json` and `stages/code.json` calls `scripts/ptp-stage-record.js write`.  The prose the script replaces is deleted.

The rules stay in one place: section "Review-convergence marker" of `skills/ptp-review-loop/SKILL.md`.  It shows the call, says which fields the writer decides, and says what a failed run means.  Each other writer names its own call and links to that section.  The writers are three dual-reviewer orchestrators, `/ptp:review-fix`, the `ptp-review` agent and the failed-recheck step.

`references/code-marker-fingerprint.md` is deleted.  Its rules already stand in the `review-loop` spec (`openspec/specs/review-loop/spec.md:1001`), and the script follows them.

## Alternatives

- Keep the temp-file steps as a fallback for a failed script run — rejected: two write paths drift apart, and a missing marker is already a safe state.
- Name the call only in the review loop skill — rejected: `agents/ptp-review.md` and `/ptp:review-fix` do not run the loop, and each writer needs its own kind and fields.
- Keep the fingerprint file as a short pointer — rejected: no run computes the value by hand any more.
- Let the failed recheck always write a whole record — rejected: it would lose the fields of the full review that `narrow-recheck.md` keeps today.

## Assumptions

- `0118_01` and `0118_02` ship first with the interface the epic names.  The first task checks this and stops when it differs.
- The script accepts `dispatch` under the key `fix`, because `/ptp:review-fix` writes it so today (`skills/ptp-run-at-model/references/dispatch-record.md`).
- Tally text stays as it is, even where it says "atomic write", because `0118_04` owns it and the statement stays true.
- No current phrase check pins text this change deletes.  So this change only adds checks, and keeps the `dispatch-record.md` links that `scripts/ptp-apply-role-tests.js:236-255` needs.
- `/ptp:backlog-continue` reads no code marker (`skills/ptp-backlog-continue/SKILL.md:695`), so the claim at `skills/ptp-full-apply/SKILL.md:92` is wrong.
- The specs `full-plan` and `full-apply-review-target` need no edit.  `full-plan` asks for an atomic marker write (`openspec/specs/full-plan/spec.md:886`), and the script does that.
