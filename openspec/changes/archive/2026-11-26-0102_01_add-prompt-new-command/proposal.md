# 0102_01_add-prompt-new-command

## Why

A user who wants to drop a `/ptp:prompt` request and start an unrelated one has no command for it.

Nothing says a second `/ptp:prompt` voids the earlier understanding, so `/ptp:prompt-fix` and both write commands can still carry the old request.

## What Changes

- New ordinary command `commands/prompt-new.md`, `/ptp:prompt-new "<free text>" [model:<model>.<effort>]`.  It holds only `## Arguments`, `## Owner` and `## Report`, and its `## Report` ends with the size-line sentence.

- New skill `skills/ptp-prompt-new/SKILL.md`, which declares `Owns command: /ptp:prompt-new`.  It strips the `model:` token, prints one fixed line saying the earlier understanding is discarded, and runs `/ptp:prompt` steps 2 to 4 on the text.  Empty text forgets only.

- `skills/ptp-prompt-draft/SKILL.md` defines the **held understanding**: the prompt turns from the latest `/ptp:prompt-new` turn that printed its discard line, or all of them when there is none.  The `/ptp:prompt-fix` merge and fallback cite it, and the fallback fires whenever nothing is held.

- `skills/ptp-prompt-write/SKILL.md` and `skills/ptp-prompt-write-to-backlog/SKILL.md` cite the held understanding in their STOP, epic `<desc>` and main-run payload.  The `prompt.md` `Source` line stops naming source commands.

- Registration: the router row, the `prompt` family rows, the `model:` and `codex-model:` caller lists, the `opus.high` audit row, and the `ptp-learn` read-back and size-line rules.

- `README.md`: the Prompt table, both switch rows, the read-back paragraph, the quick-reference card and a changelog row.  Both manifests move from `0.38.0` to the next minor version.

## Capabilities

### New Capabilities

- `ptp-prompt-new`: the command, its reset turn, its empty case and its `model:` rule.

### Modified Capabilities

- `ptp-prompt-draft`: the held understanding, and `/ptp:prompt-fix` merges into it.

- `ptp-prompt-write`: it persists only the held understanding.

- `config`: the `prompt` family gains `/ptp:prompt-new`.

- `learnings-read-back`: `/ptp:prompt-new` joins the callers when it starts a main run.

- `learnings-size-line`: the size line follows `/ptp:prompt-new`'s question.

- `plugin-docs`: the README entries and the release bump.

## Impact

- The new command writes no file, records no lesson and joins no branch-guard list.

- A second plain `/ptp:prompt` stays unspecified.  `/ptp:prompt-write-to-backlog` stays missing from the `model:` caller list.

- `scripts/check-prompt-budgets.js` keeps its 8 existing violations and gains none.

## Build state

GREEN
