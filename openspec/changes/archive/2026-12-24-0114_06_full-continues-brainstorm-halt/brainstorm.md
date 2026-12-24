## Decision

The brainstorm-convergence gate lets the two size halts through to Phase A and keeps every other STOP (`skills/ptp-full/SKILL.md:80`).

Phase A then runs as after a converged brainstorm, and also hands `/ptp:plan-multiple` the brainstorm's open findings.  A size halt says the work is too big, and splitting work is what `/ptp:plan-multiple` does.

## Alternatives

- Let `review.autoRecutOnBudgetExceeded` control this path — rejected: that key covers splitting an already planned slice (`skills/ptp-full/SKILL.md:177-179`), while a brainstorm has no plan yet, and Phase A splits it anyway.
- Continue on iteration caps too — rejected: a cap says the review did not finish, not that the work is too big.
- Run Phase 0 again after a size halt — rejected: another review round is what just failed.

## Assumptions

- `/ptp:plan-multiple` picks its mode from the id as it does after a converged brainstorm — the epic's scope asks for the same id, and the mode table names only planner and plan-review halts (`commands/plan-multiple.md`, *Three modes*).
- An outcome that carries no findings list does not stop the run — every slice still gets a full plan review, and the gate before Phase B is unchanged (`skills/ptp-full/SKILL.md:253`).
- The findings live only in the session — the marker format does not change in this epic, so a later re-run that skips Phase 0 starts without them.
- `/ptp:backlog-run` and `/ptp:prompt-write-and-full` get the new behavior with no edit — both run `ptp-full` and keep its gates (`skills/ptp-prompt-write-and-full/SKILL.md:56`).
