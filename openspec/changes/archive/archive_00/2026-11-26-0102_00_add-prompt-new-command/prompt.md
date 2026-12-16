# Prompt

## Understanding

### Original request

The user's request, word for word:

> add new command and skill "ptp:prompt-new" which forget the latest prompt and start new one with no relation to the last one if exists.

The name was briefly changed to `prompt-clear`.  The user then withdrew that change as their own mistake.

The name is `prompt-new`.

### What it will do

Add a command `/ptp:prompt-new "<free text>" [model:<model>.<effort>]` in `commands/prompt-new.md`.

Add a new owning skill, `ptp-prompt-new`, in `skills/ptp-prompt-new/SKILL.md`.

The command forgets what was understood from earlier `/ptp:prompt` and `/ptp:prompt-fix` turns.  It then restates the new text as a first request.

- The model run receives nothing from the earlier request.
- If nothing is held yet, it behaves like `/ptp:prompt` and doesn't refuse.

The name is free.  Nothing in the repo mentioned it at the time of the restatement.

The skill path matches what the checker expects (`scripts/check-prompt-budgets.js:439`).

### How forgetting works

The understanding lives only in the conversation, never on disk (`skills/ptp-prompt-draft/SKILL.md:33-34`, `:149-151`).

There is nothing to delete.  So only turns from the latest `/ptp:prompt-new` onward count.

- `/ptp:prompt-fix` then merges into the new understanding (`skills/ptp-prompt-draft/SKILL.md:62-66`).
- If `/ptp:prompt-new` ran with no text, the next `/ptp:prompt-fix` treats its own text as a first request and records no lesson (`skills/ptp-prompt-draft/SKILL.md:76-82`).  The line "the fallback never fires again for that conversation" (`skills/ptp-prompt-draft/SKILL.md:80-81`) needs this exception.
- The lesson reference is the previous turn's restatement (`skills/ptp-prompt-draft/SKILL.md:102-103`).  So it is never one from before the reset.
- `/ptp:prompt-write` and `/ptp:prompt-write-to-backlog` save only the new understanding (`skills/ptp-prompt-write/SKILL.md:28-29`, `:74`, `:101-103`; `skills/ptp-prompt-write-to-backlog/SKILL.md:18`, `:26`).  With nothing held they stop, as today.

### Why not just run `/ptp:prompt` again

`/ptp:prompt` reads only the new text (`skills/ptp-prompt-draft/SKILL.md:45`).

But no text was found saying this voids the earlier understanding for the consumers listed above.

### Places to register it

- Router row in `skills/ptp/SKILL.md`, between `prompt-fix` (`:53`) and `prompt-write-to-backlog` (`:54`).
- `prompt` family lists: `skills/ptp-config/SKILL.md:720` and `skills/ptp-run-at-model/references/family-default-target.md:15`.
- `model:` and `codex-model:` caller lists: `skills/ptp-run-at-model/SKILL.md:277-283`, `:361-362`, and `references/codex-model-token.md:12-13`.
- Learned-insight read-back and size-line rules: `skills/ptp-learn/SKILL.md:76`, `:87`.
- `README.md`:
  - Prompt table, after `/ptp:prompt-fix` (`:219`).
  - Token rows (`:146-147`).
  - Read-back paragraph (`:204`).
  - Quick-reference card (`:345`).
  - New changelog row above `:391`.
- Version `0.38.0` to `0.39.0` in `.claude-plugin/plugin.json:4` and `.claude-plugin/marketplace.json:11`.

### Checks the command file must pass

- Four rules from `scripts/check-prompt-budgets.js:29`, `:40`, `:496`, `:512-515`:
  - Exactly the `## Arguments`, `## Owner` and `## Report` sections.
  - At most 300 words.
  - One `Invoke the … skill` line.
  - A report naming change id, state, failures and next command.
- The size-line sentence inside `## Report` (`scripts/check-learnings-size-line.js:29-30`).
- Each description is 10 to 25 words (`scripts/check-prompt-budgets.js:25-26`).
- Budgets have room: skill descriptions 697/830, command descriptions 759/900, router body 419/600.  These were measured on an earlier turn and not re-measured on the last one.
- No script names the prompt commands individually.  `LESSON_SOURCES` stays `["prompt-fix","learn"]` (`scripts/ptp-learn.js:135`).

## Assumptions

### Key assumptions

- "The latest prompt" means the whole held understanding: the original request plus every fix.
- The new skill is thin.  It owns the forget rule and relies on `ptp-prompt-draft` for restating, model dispatch and read-back.
- It writes no file, records no lesson and runs no branch guard.  No guard-list edit is needed (`skills/ptp-branch-guard/SKILL.md:20`, `:22`).
- Nothing on disk is undone.  Saved `prompt.md` files, backlog entries and lessons all stay.
- Learned insights are read back only when there is a model run.
- `check-prompt-budgets.js` already fails on master with 8 violations, all for `backlog-add-multiple` and `backlog-draft-to-ready`.  This change leaves them alone.

### Unconfirmed defaults

These four questions were open and the user did not answer them.  Each default below was taken without confirmation.

- **Empty argument (unconfirmed).**  Default: forget only, start no model run, report that nothing is held and suggest `/ptp:prompt`.  The alternative is to refuse.
- **When the forget takes effect (unconfirmed).**  Default: an invalid `model:` token refuses first and forgets nothing.  Once the arguments parse, the forget holds even if the model run fails.  No alternative was recorded.
- **A plain second `/ptp:prompt` (unconfirmed).**  Default: left unspecified, as today.  Only `/ptp:prompt-new` guarantees the reset.  No alternative was recorded.
- **Existing gap in the caller list (unconfirmed).**  `/ptp:prompt-write-to-backlog` parses `model:` (`commands/prompt-write-to-backlog.md:8`) but is not in the caller list.  Default: add only `/ptp:prompt-new` and leave that gap as it is.  The other choice, fixing the gap in this change, was not taken.

## Source

Captured via /ptp:prompt-write from a /ptp:prompt / /ptp:prompt-fix conversation on 2026-11-26.
