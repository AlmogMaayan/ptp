---
description: Add several epics to the backlog board from one free-text request, without touching any other entry
argument-hint: "<free-text request describing several epics> [model:<model>.<effort>]"
---

## Arguments

Parse and strip the per-invocation `model:<model>.<effort>` token, then take the remainder as the free-text request describing several epics. An empty remainder is a STOP in the outer session — before the branch guard and before any main run — report that a free-text request is required and never invent an epic to fill it.

Run the `ptp-branch-guard` preamble, then start exactly one `ptp-run-at-model` main run at the resolved target, defaulting to `opus.high`. The main run's prompt states that the main run's own branch-guard check is a no-op and that it must not launch `ptp-branch-prep`. The main run starts no further main run.

## Owner

Invoke the `ptp-backlog` skill (`skills/ptp-backlog/SKILL.md`).

Its `references/multi-entry-commands.md` owns the main run's segmentation, per-entry write, fail-stop and hard rules.

## Report

Report each settled entry as that reference states. Report the change id where the command resolved one, the resulting state, any failures, and the next command to run.

If the user invoked this command and you are the outer session, the `ptp-learn` size line ends your report.
