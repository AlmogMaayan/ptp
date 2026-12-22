---
description: Restate a free-text request, then review and fix that restatement with both reviewers before showing it
argument-hint: "<free-text request> [model:<model>.<effort>]"
---

## Arguments

Take the entire argument as free-text. It MAY also carry an optional `model:<model>.<effort>`
override token; see `skills/ptp-prompt-full/SKILL.md` for how it is parsed and honored.

## Owner

Invoke the `ptp-prompt-full` skill (`skills/ptp-prompt-full/SKILL.md`).

## Report

When the turn has a restatement, relay only its latest text and ask the user to confirm or correct it
(via `/ptp:prompt-fix-full`); write no file. There is no change id, since nothing is persisted. Report the
resulting state (`refused`, `failed`, the combined review state, or `REVIEW FAILED`), any failures and
open findings, the review tally, and the next command to run (`/ptp:prompt-fix-full` to correct, or
proceed straight to `/ptp:brainstorm`/`/ptp:plan` once confirmed).

If the user invoked this command and you are the outer session, the `ptp-learn` size line ends your report.
