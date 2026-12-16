# TLDR — 0015_01_brainstorm-full-command

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md / design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Add `/ptp:brainstorm-full` command and `ptp-brainstorm-full` skill that run
`/ptp:brainstorm` then `/ptp:review-brainstorm-full` automatically in sequence, eliminating the
manual re-invocation between them.

## What changes

- New `commands/brainstorm-full.md` — thin entry point for the combined brainstorm + review flow
- New `skills/ptp-brainstorm-full/SKILL.md` — two-phase orchestration (brainstorm → brainstorm-gate → dual-reviewer review loop)
- Updated `openspec/specs/review-brainstorm/spec.md` — new requirements for the command and skill
- Updated `README.md` — `/ptp:brainstorm-full` added to command reference table

## Surface area

**Files**
- `commands/brainstorm-full.md` — added — thin entry point for `/ptp:brainstorm-full`
- `skills/ptp-brainstorm-full/SKILL.md` — added — orchestration skill (Phase A brainstorm + gate + Phase B review)
- `openspec/specs/review-brainstorm/spec.md` — modified — two new requirement sections (command + skill) appended
- `README.md` — modified — `/ptp:brainstorm-full` added to command reference table

**Classes / components**
- None

**Methods / functions**
- None

**Models / data**
- None
