<!-- budget-exception: the capsule must settle four unconfirmed prompt.md defaults, the enforcement question, the consumer wording and the spec-delta set, each with its code citation -->

## Decision

Add `/ptp:prompt-new` as a thin ordinary command owned by a new `ptp-prompt-new` skill, in one story.  Both names are *Assumed from learned insight 20261126T092609Z-59a05f*.

`ptp-prompt-draft` gains one definition, the **held understanding**: what the `/ptp:prompt`, `/ptp:prompt-new` and `/ptp:prompt-fix` turns established, counting from the latest `/ptp:prompt-new` turn onward, that turn included.  With no such turn, all of them count.  It is what the draft skill and both write skills already call the accumulated understanding, so every use of that phrase is bounded too.

Every consumer cites that term instead of listing commands.  These are the `/ptp:prompt-fix` merge and fallback (skills/ptp-prompt-draft/SKILL.md:62-66, :76-82), and the STOP and main-run payload of both write commands (skills/ptp-prompt-write/SKILL.md:28-29, :100-103; skills/ptp-prompt-write-to-backlog/SKILL.md:18, :26).

`ptp-prompt-new` owns only the reset turn.  It strips the `model:` token, prints one fixed line saying the earlier understanding is discarded, and then runs `/ptp:prompt` steps 2 to 4 on the text (skills/ptp-prompt-draft/SKILL.md:45-56).

Code cannot enforce the forget: the earlier turns stay in the outer session's context (skills/ptp-prompt-draft/SKILL.md:33-34, :149-151).

The barrier is that a main run sees only what the outer session passes to it (skills/ptp-prompt-write/SKILL.md:100-101).  So the rule binds that payload, and the printed line marks the boundary inside the conversation.  One consumer reads the understanding in the outer session, the epic `<desc>` (skills/ptp-prompt-write/SKILL.md:45-46), and the same definition bounds it.

## Alternatives

- **Make a second plain `/ptp:prompt` the reset, with no new command** — rejected: the request asks for a command and a skill, it changes a shipped command whose second-call meaning is unspecified today (skills/ptp-prompt-draft/SKILL.md:45, :62-63), and it has no forget-only form.
- **Own the command in `ptp-prompt-draft`, with no new skill** — rejected: the request names a new skill, and the description budget has room (697 of 830, scripts/check-prompt-budgets.js:26).
- **Add `/ptp:prompt-new` to each consumer's command list and repeat the boundary rule there** — rejected: that is six copies of one rule, and one missed copy saves a forgotten request to `prompt.md` or the board.
- **Keep a reset marker on disk** — rejected: the understanding is not on disk, so a marker filters nothing, and it adds a write to a no-file skill (skills/ptp-prompt-draft/SKILL.md:160-162).
- **Two slices, the command first and the consumers second** — rejected: between them `/ptp:prompt-write` stops after a lone `/ptp:prompt-new "<text>"`, because its STOP names only the other two commands (skills/ptp-prompt-write/SKILL.md:28).

## Assumptions

- Empty text after the token strip forgets only: no main run, no read-back, and a report that nothing is held and `/ptp:prompt` is next. — prompt.md default, unconfirmed; no code contradicts it.
- The `/ptp:prompt-fix` fallback fires whenever nothing is held, which replaces "never fires again for that conversation". — skills/ptp-prompt-draft/SKILL.md:80-81; the fallback still records no lesson (:82).
- An invalid `model:` token stops first and forgets nothing.  After a valid parse the reset holds even when the main run fails. — the token STOP is the first outer step (skills/ptp-prompt-draft/SKILL.md:41-44); a failed run leaves nothing held, so both write commands stop instead of saving the old request.
- A second plain `/ptp:prompt` stays unspecified. — prompt.md default, unconfirmed.
- The `model:` caller list gains only `/ptp:prompt-new`; the missing `/ptp:prompt-write-to-backlog` stays missing. — skills/ptp-run-at-model/SKILL.md:277-283 against commands/prompt-write-to-backlog.md:8; prompt.md default, unconfirmed.
- The lesson Reference needs no new rule. — it is the previous turn's relayed restatement (skills/ptp-prompt-draft/SKILL.md:102-103), and a correcting turn exists only when something is held.
- The command joins no branch-guard list and adds no lesson source. — `/ptp:prompt` is in none of the lists (skills/ptp-branch-guard/SKILL.md:16, :20, :22); scripts/ptp-learn.js:135.
- prompt.md's registration list misses one site, the `opus.high` audit row. — skills/ptp-run-at-model/SKILL.md:128 names each prompt command.
- The `prompt.md` template's `Source` line stops naming source commands. — skills/ptp-prompt-write/SKILL.md:74 would be false after a lone `/ptp:prompt-new`, and nothing parses it.
- Spec deltas: a new `ptp-prompt-new` capability that also carries the command's `model:` rule, an `ADDED` README requirement in `plugin-docs`, and `MODIFIED` requirements in five specs. — openspec/specs/ptp-prompt-draft/spec.md:21-25, ptp-prompt-write/spec.md:8-20, config/spec.md:1374, learnings-read-back/spec.md:37-39, learnings-size-line/spec.md:12 name the commands exactly.
- `check-prompt-budgets.js` already reports 8 violations on this branch, all for `backlog-add-multiple` and `backlog-draft-to-ready`, and this change leaves them. — measured by running the script; command descriptions are 759 of 900 and the router body 419 of 600.
