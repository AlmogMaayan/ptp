## MODIFIED Requirements

### Requirement: PTP-owned skills are agent-neutral with two admissible delivery modes

The contract SHALL state that the seven replacement skills are agent-neutral: the same PTP-owned text
binds a Claude role and a Codex role.

A Claude role SHALL invoke the skill through the **Skill tool**. Because a replacement skill references
this contract rather than restating it, the Skill tool loading that skill alone would leave a Claude role
with the same dangling reference the Codex closure rule below prevents. Each replacement skill SHALL
therefore direct the Claude role to load `ptp-skill-contract` — and any other PTP-owned file it
references for a rule it does not restate — through the Skill tool as well, so both roles are bound by
the identical closure.

A Codex role, which has no Skill tool and does not inherit the outer command/skill context, SHALL
receive the same PTP-owned contract through exactly one of two modes:

1. **Verbatim inline carriage** — the caller inlines the skill's own text into the Codex prompt
   unaltered. This mode SHALL always be **admissible** — no sandbox setting forbids it — and SHALL be the
   mode used for a closed-book read-only Codex reviewer, which executes no commands by design. Being
   admissible is not the same as succeeding: a caller that cannot itself obtain the PTP-owned text (the
   file is absent or unreadable from the caller's side) has no deliverable to inline, which is the case
   the non-silent outcome below covers.
2. **A path read from a resolved plugin's skill path** — the caller directs Codex to read
   `<plugin root>/skills/<skill-name>/SKILL.md`, where the **plugin root** is a plugin directory the
   session resolved. Two plugin roots are named: the **PTP plugin root** (the installed PTP plugin cache
   location, or the repository root when a ptp checkout is used directly), for PTP-owned skill text; and
   the **Superpowers install root** (resolved from `~/.claude/plugins/installed_plugins.json`'s
   `installPath` for `superpowers@claude-plugins-official`, the same source the presence check reads), for
   Superpowers skill text under the `tdd-plugin=superpowers` delivery below. This mode SHALL be used only
   when that path is verified readable from the Codex role's sandbox, and SHALL NOT be assumed readable.

Because a replacement skill references this contract rather than restating it, delivering the
replacement skill alone would hand a Codex role a dangling reference. Either mode SHALL therefore
deliver the **transitive closure**: the replacement `SKILL.md` **and** every PTP-owned file it
references for a rule it does not restate, `skills/ptp-skill-contract/SKILL.md` included. Under mode 1
the caller inlines each of them verbatim; under mode 2 each of their paths SHALL be separately verified
readable. Delivering the replacement skill without its referenced contract is an undelivered contract
and takes the non-silent outcome below.

A paraphrase, summary, abridgement, or any weaker inline fallback SHALL NOT be substituted for the
PTP-owned text. When neither mode can deliver it, the caller SHALL surface a non-silent terminal state
(`refused` or `needs-human-action`) naming the contract it could not deliver, and SHALL NOT proceed on a
reduced instruction set.

**Delivering Superpowers skill text to a Codex role.** The same two delivery modes, the same transitive-
closure rule, and the same non-silent terminal state SHALL also govern delivering **Superpowers** skill
text to a Codex role when `tdd-plugin` resolves to `superpowers` and `roles.main` resolves to `codex`.
The delivered set SHALL be the governing Superpowers skills the running command's work invokes, plus
their transitive closure. Because a Superpowers skill references sibling Superpowers files (same-directory
supporting files and, for a rule it does not restate, other Superpowers skills), the closure SHALL cover
each in-scope skill's whole directory (its `SKILL.md` and the same-directory supporting files it
references) and any cross-directory sibling Superpowers skill the run's step actually invokes. Mode 1
(verbatim inline carriage) SHALL be the default because it is always admissible; mode 2 SHALL read from
the **Superpowers install root** and SHALL be used only when that path is verified readable from the
Codex sandbox. When neither mode can deliver the Superpowers closure — even though the plugin is present
and enabled — the caller SHALL surface the same non-silent `refused` / `needs-human-action` terminal
state naming the undelivered Superpowers file, SHALL NOT paraphrase it, and SHALL NOT silently degrade to
the `ptp-*` skills. This delivery-failure outcome is distinct from the presence/enabled hard stop (which
fires when Superpowers is absent or disabled).

#### Scenario: A Claude role loads the skill through the Skill tool

- **WHEN** a Claude role runs a PTP step governed by a replacement skill
- **THEN** it invokes that skill through the Skill tool, the skill directs it to load
  `ptp-skill-contract` (and any other file it references instead of restating) through the Skill tool
  too, and it is bound by that whole closure

#### Scenario: A closed-book Codex reviewer receives the contract inline

- **WHEN** a read-only Codex reviewer that executes no commands runs a PTP step governed by a
  replacement skill
- **THEN** the caller inlines that skill's own text verbatim into the Codex prompt, together with
  `skills/ptp-skill-contract/SKILL.md` and any other PTP-owned file the skill references instead of
  restating

#### Scenario: An unverified skill path is not read

- **WHEN** a Codex role's sandbox has not been verified to permit reading a resolved plugin's skill
  path
- **THEN** the caller uses verbatim inline carriage instead of directing Codex to read that path

#### Scenario: An undeliverable contract stops the step rather than weakening it

- **WHEN** neither verbatim inline carriage nor a verified path read can deliver the PTP-owned text to a
  Codex role
- **THEN** the caller surfaces `refused` or `needs-human-action` naming the undelivered contract, and no
  paraphrased or reduced fallback instruction set is used

#### Scenario: A codex role receives Superpowers skill text under tdd-plugin=superpowers

- **WHEN** `tdd-plugin` resolves to `superpowers`, `roles.main` resolves to `codex`, the plugin is
  present and enabled, and the command's work invokes a Superpowers skill
- **THEN** the caller delivers that skill's text and its transitive closure (its whole directory plus any
  in-scope sibling Superpowers skill) to the Codex run by verbatim inline carriage (the default) or a
  verified path read under the Superpowers install root, and never a paraphrase

#### Scenario: Undeliverable Superpowers text stops the step rather than degrading to ptp

- **WHEN** Superpowers is present and enabled but neither mode can deliver a required Superpowers
  `SKILL.md` or supporting file to the Codex role
- **THEN** the caller surfaces `refused` or `needs-human-action` naming the undelivered Superpowers file,
  does not paraphrase it, and does not silently degrade to the `ptp-*` skills
