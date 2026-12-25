---
description: Loop Codex code review and inline fixes until findings clear or the iteration cap is reached
argument-hint: "<change-selector> — id, epic:XXXX, story:NN, or epic:XXXX story:NN"
---

## Arguments

Take `$ARGUMENTS` as a change selector. Resolve the change selector through the `ptp-change-selector` skill. Run the loop with kind `code` and reviewer `codex`, whose review pass runs the `commands/codex-review.md` protocol inline.

## Owner

Invoke the `ptp-review-loop` skill (`skills/ptp-review-loop/SKILL.md`).

The rules of this kind are in `skills/ptp-review-loop/references/code-kind.md`.

Its per-iteration confirmation drives `ptp-receiving-code-review` (or `superpowers:receiving-code-review` when the skill-set directive names `tdd-plugin=superpowers`).

## Report

Report the change id where the command resolved one, the resulting state, any failures, and the next command to run.

If the user invoked this command and you are the outer session, the `ptp-learn` size line ends your report.
