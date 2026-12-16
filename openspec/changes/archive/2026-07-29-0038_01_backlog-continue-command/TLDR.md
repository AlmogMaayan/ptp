# TLDR — 0038_01_backlog-continue-command

Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.

**In one sentence:** Adds `/ptp:backlog-continue` so a backlog epic halted on manual-only
verification tasks can be finished (bare invocation) or fixed and re-halted (with issue text),
without re-running the whole `/ptp:full` cycle or leaving it permanently `blocked`.

## What changes

- New command `/ptp:backlog-continue [issue text]` and new skill `ptp-backlog-continue`.
- One new row in `ptp-backlog`'s status transition table: `blocked → done`, performable only by this
  command, only as the direct result of it having just run review-full + archive to completion in the
  same invocation.
- Bare invocation: check off remaining tasks, re-verify, review, archive, mark the backlog entry
  `done`.
- Issue-text invocation: fix-pass agent against the same change, re-verify, leave the entry `blocked`
  for another manual check.

## Surface area

- **Files**: `commands/backlog-continue.md` — added — the new command entry point. `skills/ptp-backlog-continue/SKILL.md` — added — owns target selection, both flows, and the report contract. `skills/ptp-backlog/SKILL.md` — modified — adds transition-table row 8 and narrows the refusal-list wording. `README.md` — modified — one new command-table row.
- **Classes / components**: None (this repo has no code classes for ptp's own commands/skills — they are prose contracts).
- **Methods / functions**: None.
- **Models / data**: `openspec/backlog.json` entries — no schema field changes; only the legal `status` transition set widens by one guarded row (`blocked → done`).
