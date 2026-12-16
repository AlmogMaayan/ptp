# Brainstorm — 0057_08 PTP brainstorming and writing-plans skills

## Decision

Add two PTP-owned planning skills, `skills/ptp-brainstorming/SKILL.md` and
`skills/ptp-writing-plans/SKILL.md`, each a short behavioral contract written to the shared PTP
skill contract from `0057_07` (fewer than 500 body words, trigger-only description, agent-neutral), each
shipping a companion `pressure-tests.md`. `ptp-brainstorming` inspects the real repository before
deciding, clarifies only consequential ambiguity in interactive mode, assumes-and-records in
autonomous mode (the mode every PTP pipeline uses), compares only material alternatives, and
persists exactly one decision capsule at the caller-named path. `ptp-writing-plans` emits concise
dependency-ordered checkboxes that name files and outcomes and carry an automated `verify:`.
Both skills take the artifact shape from the calling command and supply a default only when the
caller names none, so they cannot compete with the compact-artifact contract of `0057_02`/`0057_03`.
Nothing is rewired: no `commands/`, `agents/`, `workflows/`, or README file references either skill
until `0057_11`. Evidence: `openspec/analysis/ptp-token-reduction.md` (replacement table rows and the
word-budget/agent-neutrality paragraphs), `commands/plan.md` (today's inline autonomous-mode override
prose that the replacements absorb), and the Superpowers originals at
`~/.claude/plugins/cache/claude-plugins-official/superpowers/6.3.0/skills/{brainstorming,writing-plans}/SKILL.md`.

## Alternatives

- **One combined `ptp-planning` skill** — rejected: the two capabilities are invoked at different
  pipeline steps by different callers and are replaced independently in `0057_11`; merging them
  doubles what each caller loads and defeats the word budget.
- **Fork the Superpowers files and delete sections** — rejected: the analysis forbids forking the
  external plugin, and the originals are structured around interactive approval gates,
  `docs/superpowers/` artifacts, mandatory commits, and TDD microsteps — every one of which is a
  banned behavior here, so almost nothing survives the edit.
- **Ship an executable behavioral test harness for the skills** — rejected as out of slice: the
  repository has no test runner, and grading an agent's adherence needs an agent. Pressure tests
  ship as fixtures whose *structure* is checked automatically and whose *behavior* is graded by the
  existing review loops.

## Assumptions

- `0057_07` makes `skills/ptp-skill-contract/SKILL.md` the sole owner of four shared authoring
  rules — the artifact-contract pointer, the finding format, the agent-neutrality rule and its two
  delivery modes, and the per-skill budget — and requires each replacement skill to *reference* that
  file rather than restate any of them. Both skills here therefore carry a pointer and no neutrality
  prose. Basis: `openspec/changes/0057_07_.../specs/skill-contract/spec.md`. The budget there is
  soft (normally under 500 words, exceedable with a stated reason); neither of these files claims
  that exception, and the ≤25-word description bound is the program analysis's ≈10–25-word target,
  not a `0057_07` number.
- Skill directories may carry companion files beside `SKILL.md`; the harness loads only `SKILL.md`.
  Basis: the Superpowers skill directories in the plugin cache do exactly this.
- New skills are auto-discovered from `skills/`; `.claude-plugin/plugin.json` enumerates no skills,
  so no manifest edit is needed.
- Descriptions must be narrowly scoped to PTP planning, not broad "use before any creative work"
  triggers, so the unwired skills cannot auto-hijack general requests before `0057_11`.
