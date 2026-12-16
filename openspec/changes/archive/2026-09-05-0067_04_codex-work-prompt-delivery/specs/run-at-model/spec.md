## ADDED Requirements

### Requirement: Each caller documents its Codex work-prompt delivery

Every `ptp-run-at-model` caller wrapping Skill-tool or slash-command work SHALL document, at the caller (the command file, or the owning skill when the command is a thin front door), which PTP-owned files must reach the `main=codex` main run and by which delivery mode, so a Codex main run need not infer its own closure.

The documented note SHALL name the PTP-owned files the work delivers and SHALL state that they, plus
the **transitive closure** (each replacement `SKILL.md` and every PTP-owned file it references for a
rule it does not restate, `skills/ptp-skill-contract/SKILL.md` included), reach the Codex main run by
one of the two `ptp-skill-contract` § *Agent neutrality* modes — verbatim inline carriage, or a
verified plugin-root path read — never a paraphrase, taking that section's non-silent terminal state
when neither mode can deliver the closure. For `/ptp:plan` the note SHALL additionally name the
`/ptp:effort` rubric (`commands/effort.md`) that plan step 5 applies.

The note SHALL be a **reference**: it SHALL cite `ptp-run-at-model`'s *The `main=codex` direction*
self-contained-`$WORK_PROMPT` requirement and `ptp-skill-contract` § *Agent neutrality*, and SHALL
restate neither the two delivery modes nor the closure rule those owners hold. This documentation
SHALL change no mechanism, spawn, or config resolution, and the `main=claude` direction SHALL remain
byte-identical (its subagent still receives the same Skill-tool instruction).

#### Scenario: A caller names its Codex closure and delivery mode

- **WHEN** `commands/plan.md` documents running steps 2–6 through `ptp-run-at-model`
- **THEN** it states that under `main=codex` the PTP-owned files it invokes — `ptp-brainstorming`,
  `ptp-writing-plans`, and the `/ptp:effort` rubric plan step 5 applies — plus their transitive
  closure reach the Codex main run by verbatim inline carriage or a verified plugin-root path read,
  citing `ptp-skill-contract` § *Agent neutrality* and `ptp-run-at-model`'s `main=codex` direction

#### Scenario: A thin front door documents delivery in its owning skill

- **WHEN** `/ptp:analyze` and `/ptp:prd` are thin front doors with no `ptp-run-at-model` reference
- **THEN** the Codex work-prompt delivery note lives in the owning skill (`skills/ptp-analyze/SKILL.md`,
  `skills/ptp-prd/SKILL.md`) that actually invokes `ptp-run-at-model`, not in the command file

#### Scenario: main=claude documentation is unchanged

- **WHEN** a caller adds its Codex work-prompt delivery note
- **THEN** the note is scoped to the `main=codex` direction, the `main=claude` subagent still receives
  the same Skill-tool instruction, and no spawn, mechanism, or config resolution changes
