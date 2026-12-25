## Decision

Split what is left of `skills/ptp-review-loop/SKILL.md` by review kind.  `SKILL.md` keeps the shared steps.  Three new files, `references/code-kind.md`, `references/artifact-kind.md` and `references/brainstorm-kind.md`, take the text only one kind uses, in the shape of `references/prompt-kind.md`.

A run reviews one kind but loads the text of all four.  Step (b) holds eight review passes in about 700 words (`SKILL.md:489-501`), and a run uses one or two of them.

Every kind file also holds its finding key, so `references/stable-finding-key.md` goes away.

The split may reword and drop repeats, because each prompt exception stands in both `SKILL.md` and `prompt-kind.md` (`SKILL.md:200`, `:612`, `:642`, `:662`).  It changes no behavior.

## Alternatives

- Move the blocks word for word — rejected: the kinds are mixed inside shared steps, so single bullets must move, and the repeats would stay.
- One skill per kind — rejected: it copies the shared steps four times.
- One reference per step — rejected: a run would open many files and still load the other kinds.
- Leave it, because the scripts already cut it — rejected: those cuts do not touch the kind text.

## Assumptions

- The two lower slices are applied first.  This plan names text by section, not by line, because they shorten the file.
- `skills/ptp/SKILL.md:85` and `:88` and `scripts/check-prompt-budgets.js` need the headings "Review severity behavior" and "Terminal states", so both stay.
- Size measurement stays in `SKILL.md`, because two kinds share it.
- A citation by skill name stays valid, because the section index leads to the kind file (`commands/review-plan.md:29`).
- The four loop commands cannot change their owner line, because `scripts/check-prompt-budgets.js` matches it exactly.  They name the kind file in a second sentence.
- `skills/ptp-prompt-full/SKILL.md:21` already names `SKILL.md` with `prompt-kind.md`, so it needs a check and no edit.
- The specs `manual-task-rubric` and `review-loop` name the artifact bullets of `SKILL.md`, so both follow the text.
