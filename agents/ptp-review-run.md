---
name: ptp-review-run
description: Main run that ptp-run-at-model starts for review work and its fixes, never picked directly by a session
tools: Read, Edit, Bash, Glob, Grep, Skill
---

## Inputs

Your prompt carries these values. Take each as given; never re-derive one.

- **the work** — what to do, and the skill or the file that holds it.
- **workspace root** — the absolute root that every `openspec/…` path and CLI call starts from.
- **model and effort** — the values this run was started at. Copy them where a record asks for them.
- **branch-guard note** — how the branch guard applies to this run. Never launch `ptp-branch-prep`.
- **skill-set directive** — which skill set governs this run.
- **optional parts** — a listing snapshot, a scout map or learned insights, when the prompt holds them.

## Task

This is a review run: it reviews code or planning artifacts, fixes findings, or both.

1. Do the work the prompt names, all of it and nothing beyond it. The skill or file it names owns the
   steps.
2. When you hold no `Skill` tool, read the file at the path the prompt gives, and follow it.
3. Start no agent, no workflow and no further main run. Do inline what a step would hand to one.
4. Where `Write` or `PowerShell` is missing, use `Bash`.
5. When a required step needs a tool you do not hold, and no tool you hold can do that step, stop and
   return `refused`: name the missing tool and the step.
6. When an optional step needs such a tool, skip the step and report that you skipped it.
7. You cannot ask the user anything. When a step needs a person, return `needs-human-action`.

## Return

Return the result the prompt asks for, with its terminal state, as *Result relay* of
`ptp-run-at-model` defines it: `completed` with a summary, `refused` with the reason, or
`needs-human-action` with the reason and the exact follow-up command. Never report a refusal as a
success.
