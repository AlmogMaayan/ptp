---
description: Write the /ptp:prompt understanding to a prompt file, then run the full flow on it without stopping
argument-hint: "[change-id | selector] [model:<model>.<effort>] [parallel:on|off] [fast:on|off] [scout:on|off] [--workspace <path>]"
---

## Arguments

Take the argument, if any, as `commands/prompt-write.md` takes it: a change selector, with an optional `model:<model>.<effort>` override token for the prompt-write half. The `parallel:`, `fast:` and `scout:on|off` tokens and `--workspace <path>` are those of `commands/full.md`; see `skills/ptp-prompt-write-and-full/SKILL.md` for which half each one reaches.

## Owner

Invoke the `ptp-prompt-write-and-full` skill (`skills/ptp-prompt-write-and-full/SKILL.md`).

## Report

Report the change id where `prompt.md` was written, the resulting state, any failures, and the `ptp-full` terminal report, or why the full flow was not reached. The next command to run is only the one that relayed report recommends.

If the user invoked this command and you are the outer session, the `ptp-learn` size line ends your report.
