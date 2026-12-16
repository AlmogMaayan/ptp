# TLDR — 0057_08_ptp-brainstorming-and-writing-plans-skills

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Add two PTP-owned planning skills — `ptp-brainstorming` and `ptp-writing-plans`
— plus their pressure tests, replacing the external planning skills' contracts on paper while
rewiring no caller yet.

## What changes

- New `skills/ptp-brainstorming/SKILL.md`: autonomous by default, clarifies only consequential
  ambiguity when interactive, inspects real files, compares only material alternatives, and writes
  exactly one decision capsule — no second copy, no commit, no appended history.
- New `skills/ptp-writing-plans/SKILL.md`: 5–15 dependency-ordered checkboxes that name files,
  outcomes, and an automated `verify:` — no pasted code, no 2–5-minute microsteps, no commit tasks,
  no repeated rationale.
- New `pressure-tests.md` beside each skill: five fixtures each, covering planning ambiguity,
  artificial alternatives, ceremony, appended history, plan verbosity, microsteps, duplicated
  rationale, unverifiable tasks, and ordering.
- Two new spec capabilities, `ptp-brainstorming` and `ptp-writing-plans`, both ADDED.
- Nothing is wired: no command, agent, workflow, README, or manifest mentions either skill until
  `0057_11`.

## Surface area

- **Files** —
  `skills/ptp-brainstorming/SKILL.md` — added — the brainstorming contract;
  `skills/ptp-brainstorming/pressure-tests.md` — added — its five fixtures;
  `skills/ptp-writing-plans/SKILL.md` — added — the plan-authoring contract;
  `skills/ptp-writing-plans/pressure-tests.md` — added — its five fixtures.
- **Classes / components** — None.
- **Methods / functions** — None.
- **Models / data** — None.
