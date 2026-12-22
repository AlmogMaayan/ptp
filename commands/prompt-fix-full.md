---
description: Correct the held prompt understanding, then review and fix the new restatement with both reviewers before showing it
argument-hint: "<correction or clarification> [model:<model>.<effort>]"
---

## Arguments

Take the entire argument as free-text. It MAY also carry an optional `model:<model>.<effort>`
override token; see `skills/ptp-prompt-full/SKILL.md` for how it is parsed and honored.

## Owner

Invoke the `ptp-prompt-full` skill (`skills/ptp-prompt-full/SKILL.md`).

## Report

When the turn has a restatement, relay only its latest text and ask the user to confirm or keep
correcting; write no file unless `learning-mode` is not `off`. There is no change id. Report the resulting state (`refused`,
`failed`, the combined review state, or `REVIEW FAILED`), any failures and open findings, the review
tally, and the next command to run (another `/ptp:prompt-fix-full` to correct further, or proceed once
confirmed).

If the user invoked this command and you are the outer session, the `ptp-learn` size line ends your report.
