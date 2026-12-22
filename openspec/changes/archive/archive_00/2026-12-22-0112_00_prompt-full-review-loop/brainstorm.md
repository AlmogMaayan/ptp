## Decision

Add `/ptp:prompt-full` and `/ptp:prompt-fix-full`.

Each runs the `/ptp:prompt` or `/ptp:prompt-fix` flow of `skills/ptp-prompt-draft/SKILL.md` through its main run, holding the relay, lesson append and ask.  Both reviewers then review and fix the restatement, and the held steps run once on the fixed text, the ask naming `/ptp:prompt-fix-full`.

Nothing new reaches disk.  The reviewed restatement becomes the held understanding, so that definition (`skills/ptp-prompt-draft/SKILL.md:39-46`) gains the two commands.

The review reuses `skills/ptp-review-loop/SKILL.md` through a new `kind=prompt`.  Its subject is text the caller passes in and the loop returns fixed, so it needs no change folder (`:61-63`) and writes no marker (`:725-726`).  Phase 1 is the main agent; Phase 2 the reviewer agent, Codex by default on the `prompt` family (`skills/ptp-codex-mode/SKILL.md:148-149` gains the kind) and gated by `codex.mode`, as in `skills/ptp-review-brainstorm-full/SKILL.md:39-121`.

One new skill, `ptp-prompt-full`, owns both commands and the review rubric, which checks the restatement against the request (on a fix turn, the correction plus the earlier held understanding) and the code.  The outer session makes two `ptp-run-at-model` calls, the restatement and, only when it returns one, the review, as `skills/ptp-brainstorm-full/SKILL.md:205-206` does.

The lists naming the prompt commands change: `skills/ptp/SKILL.md:55-60`, `skills/ptp-config/SKILL.md:741`, `skills/ptp-run-at-model/SKILL.md:128`, `:277-283` and `:362`, its `references/family-default-target.md:15` and `references/codex-model-token.md:12`, `skills/ptp-codex-mode/SKILL.md:23-28`, `skills/ptp-branch-guard/SKILL.md:22`, `skills/ptp-learn/SKILL.md:76` and `:87`, and `README.md`.

## Alternatives

- Write `prompt.md` first, then review the file — rejected: every draft turn would allocate an epic and run the branch guard (`skills/ptp-prompt-write/SKILL.md:45-56`).
- A private loop inside the new skill, with `ptp-review-loop` untouched — rejected: it copies what the loop already owns, and the copies drift.
- A Codex-only loop — rejected: `-full` means the dual-reviewer loop (`skills/ptp-review-loop/SKILL.md:28-33`), and Codex-only loops are named `codex-*-loop` (`:22-25`).

## Assumptions

- "The prompt" is the held understanding, not `prompt.md` — the names mirror `prompt` and `prompt-fix`, which write no file (`commands/prompt.md:17-18`).
- "Skills" is read as one owning skill — `ptp-prompt-draft` owns both base commands (`skills/ptp-prompt-draft/SKILL.md:6-7`), and the pair differ only in their first phase.
- `/ptp:prompt-fix-full` records its lesson with source `prompt-fix` (`skills/ptp-prompt-draft/SKILL.md:94-123`, `scripts/ptp-learn.js:135`).
- `codex.mode` `required` without `codex` on PATH refuses before any run (`skills/ptp-brainstorm-full/SKILL.md:46-47`).
- A capped or failed review relays the latest returned restatement with its terminal state and tally, and that text is held.
- The `kind=prompt` rules stay short or live in a `references/` file — the loop body is 9440 of 10000 words (`scripts/check-prompt-budgets.js:31`).
- Release 0.53.0, minor like earlier new commands (`README.md:413`, `:415`).
