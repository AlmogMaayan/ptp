---
description: Promote every backlog (parked) entry to ready in one invocation, without touching any other entry
argument-hint: "[model:<model>.<effort>]"
---

## Arguments

Parse and strip the per-invocation `model:<model>.<effort>` token; an invalid or duplicated candidate is a STOP in the outer session — before the branch guard and before any main run. The command takes no positional argument and does not STOP for a missing one.

Run the `ptp-branch-guard` preamble, then start exactly one `ptp-run-at-model` main run at the resolved target, defaulting to `sonnet.medium`. The main run's prompt states that the main run's own branch-guard check is a no-op and that it must not launch `ptp-branch-prep`. The main run starts no further main run.

## Owner

Invoke the `ptp-backlog` skill (`skills/ptp-backlog/SKILL.md`).

Its `references/multi-entry-commands.md` owns the main run's enumeration, per-entry promotion, fail-stop and hard rules.

## Report

Report each entry's outcome as that reference states. Report the change id where the command resolved one, the resulting state, any failures, and the next command to run.

If the user invoked this command and you are the outer session, the `ptp-learn` size line ends your report.
