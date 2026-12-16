# skill-contract Specification

## Purpose
TBD - created by archiving change 0057_07_superpowers-migration-and-ptp-skill-contract. Update Purpose after archive.
## Requirements
### Requirement: One PTP reference owns every rule shared by the replacement skills

The plugin SHALL carry a single reference skill, `skills/ptp-skill-contract/SKILL.md`, that is the sole
owner of the rules shared by the seven PTP-owned replacement skills named by the token-reduction
program: `ptp-brainstorming`, `ptp-writing-plans`, `ptp-test-driven-development`,
`ptp-systematic-debugging`, `ptp-requesting-code-review`, `ptp-receiving-code-review`, and
`ptp-verification-before-completion`.

Those shared authoring rules are exactly: the pointer to the compact artifact contract, the
structured-finding emission format, the agent-neutrality rule, and the per-skill `SKILL.md` budget. A
replacement skill, a command, an agent, or a workflow SHALL reference this file rather than restating
any of them.

The same file SHALL additionally host the supported-migration and coexistence policy text, whose
normative content the `superpowers-migration` capability owns, so that the replacement program has a
single entry point. Hosting that text SHALL NOT add a fifth shared authoring rule.

The skill's frontmatter `description` SHALL be trigger-only — a routing sentence naming when to consult
the contract — and SHALL NOT summarize the contract's content.

The file SHALL cite the `compact-artifact-contract` capability, by that literal id, as the authority on `proposal.md`,
`design.md`, `tasks.md`, `effort.md`, and brainstorm shapes, and SHALL NOT restate any artifact shape,
section list, or word target that contract owns.

#### Scenario: The contract file exists and names its scope

- **WHEN** `skills/ptp-skill-contract/SKILL.md` is read
- **THEN** it names all seven replacement skills as its scope, carries a trigger-only frontmatter
  description, and contains the finding format, the agent-neutrality rule, and the skill budget

#### Scenario: Artifact shapes are cited, not copied

- **WHEN** the file's artifact-shape material is compared with the `compact-artifact-contract` capability
- **THEN** the file cites that capability by its literal id and reproduces no artifact shape, section
  list, or word target from it

### Requirement: Structured findings use one closed six-field format

The contract SHALL define the structured-finding emission format used by every PTP-owned skill that
emits review findings, as a closed set of exactly six fields, named literally: **`key`**, **`severity`**,
**`location`**, **`defect`**, **`evidence`**, and **`remedy`**. The `key` field carries the stable
finding key; `key` is its one canonical field name, not `stable key`.

The `key` field SHALL be the stable finding key computed per `skills/ptp-review-loop/SKILL.md` for the
review kind in play, and the contract SHALL NOT restate that computation. The `severity` field SHALL
take a value from the `review-severity` capability's four-label domain and ordering, which the contract
SHALL NOT redefine.

A skill emitting findings SHALL emit nothing besides those six fields per finding — no rubric
restatement, no review essay, no per-iteration narrative. Widening or narrowing the field set SHALL
amend this capability rather than an individual skill.

The format SHALL be an emission shape only: it SHALL NOT alter `review.minSeverity` or
`review.maxIterations` resolution, convergence counting, rejection carry-over, stage records, or code
fingerprints.

#### Scenario: A finding carries the six fields and nothing else

- **WHEN** a PTP-owned reviewing skill emits a finding under this contract
- **THEN** the finding carries `key` (the stable finding key), `severity`, `location`, `defect`,
  `evidence`, and `remedy`, and carries no rubric restatement or review narrative

#### Scenario: The contract defers to the existing owners

- **WHEN** the finding format is compared with `skills/ptp-review-loop/SKILL.md` and the
  `review-severity` capability
- **THEN** the contract cites both as authoritative for key computation and for the severity domain, and
  restates neither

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

### Requirement: Each replacement skill fits a fixed size and content budget

The contract SHALL bind each of the seven replacement `SKILL.md` files to: normally **under 500 words**;
a **trigger-only** frontmatter `description`; and four content bans — no tutorials, no narrative
examples, no mandatory worktree or commit behavior, and no meta-skill machinery.

Exceeding the word budget SHALL be permitted only with an explicit stated reason in the file; the budget
SHALL be a soft budget enforced by removing duplication, never by truncating necessary normative content.

`skills/ptp-skill-contract/SKILL.md` itself SHALL be exempt from the 500-word budget, because it is the
single owner of material the seven skills would otherwise each carry. In exchange it SHALL contain
nothing already owned by another capability or skill, and no replacement skill SHALL restate anything it
owns. The `superpowers-migration` policy text this file is required to host is the **single stated
exception** to that no-duplication rule: it is hosted here by design so the replacement program has one
entry point, and hosting it SHALL NOT be treated as a duplication defect.

#### Scenario: A replacement skill stays within budget

- **WHEN** any of the seven replacement `SKILL.md` files is measured
- **THEN** it is under 500 words, or states an explicit reason for exceeding the budget, and its
  frontmatter description is a routing sentence rather than a summary of its method

#### Scenario: The banned content shapes are absent

- **WHEN** a replacement skill is inspected against the four bans
- **THEN** it contains no tutorial, no narrative example, no mandatory worktree or commit step, and no
  meta-skill machinery

#### Scenario: The reference is exempt from the word budget but not from the duplication rule

- **WHEN** `skills/ptp-skill-contract/SKILL.md` exceeds 500 words
- **THEN** that is permitted, and the file still contains nothing owned by another capability or skill

