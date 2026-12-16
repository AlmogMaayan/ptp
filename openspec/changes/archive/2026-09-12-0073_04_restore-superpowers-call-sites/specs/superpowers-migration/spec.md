## MODIFIED Requirements

### Requirement: No active runtime surface invokes a Superpowers skill

Every PTP capability previously borrowed from the Superpowers plugin SHALL be invoked as its PTP-owned
replacement whenever `tdd-plugin` resolves to `ptp` (the default) or is unset: `superpowers:brainstorming`
→ `ptp-brainstorming`, `superpowers:writing-plans` → `ptp-writing-plans`,
`superpowers:test-driven-development` → `ptp-test-driven-development`, `superpowers:systematic-debugging`
→ `ptp-systematic-debugging`, `superpowers:requesting-code-review` → `ptp-requesting-code-review`,
`superpowers:receiving-code-review` → `ptp-receiving-code-review`, and
`superpowers:verification-before-completion` → `ptp-verification-before-completion`.

No file under `commands/`, `agents/`, `skills/`, `workflows/`, `scripts/`, `README.md`, or
`.claude-plugin/` SHALL contain the invocation token `superpowers:`, with two admitted classes of
exception:

1. The migration note's citation of `superpowers:using-superpowers`, which names the skill an
   independently installed plugin's own `SessionStart` hook can inject. That citation is a statement of
   fact about another plugin, not a PTP invocation, and the `plugin-docs` and `superpowers-migration`
   requirements added by `0057_07` require it to be present.
2. A **restored directive-gated branch line**: a `superpowers:<x>` token that shares its line with the
   literal marker `tdd-plugin=superpowers`. Such a line is the `superpowers` arm of a caller branch that
   invokes `superpowers:<x>` only when the run's skill-set directive names `tdd-plugin=superpowers`, and
   the PTP-owned `ptp-<x>` replacement otherwise. These lines exist solely to serve the opted-in
   `tdd-plugin=superpowers` environment; the default environment never reaches them.

The gate that proves the rule SHALL therefore be a token-level, exit-status-safe check whose pass
condition is that every `superpowers:` occurrence in an active file is either the admitted
`superpowers:using-superpowers` citation or sits on a line also bearing the `tdd-plugin=superpowers`
marker. Four properties of that check are normative, not incidental:

1. **It searches the invocation token, not the word.** `Superpowers` is legitimately used by the migration
   note and by the legacy-tolerance clauses, so the check SHALL match `superpowers:` and SHALL NOT be
   widened to the bare word.
2. **It classifies tokens, not lines by blanket suppression.** The check emits one `file:line:token` per
   occurrence and admits a token only by the citation identity or the same-line `tdd-plugin=superpowers`
   marker. A line-level `grep -v` that suppresses a whole line SHALL NOT be used, because it would hide a
   forbidden invocation sharing a line with an admitted one, defeating the exactly-classified-exception
   rule this requirement states.
3. **It exits `0` when it passes.** The check SHALL be an exit-status-safe pass/fail command every caller
   can run without reinterpreting its status.
4. **It is paired with a positive assertion.** Absence of every other token proves only half; the check
   SHALL be accompanied by an assertion that the admitted `superpowers:using-superpowers` citation is
   present exactly once in the migration note.

The gate SHALL NOT be widened to any path holding history: archived changes under
`openspec/changes/archive/` and the README changelog table SHALL NOT be rewritten by this migration.

A call site SHALL NOT name a `ptp-*` replacement skill that has no `SKILL.md`, so a rewiring performed
before its replacement exists is a defect rather than a silent no-op.

#### Scenario: The invocation gate passes

- **WHEN** the gate check is run against the repository after this change
- **THEN** it reports pass, every `superpowers:` occurrence in an active file being either the filtered `superpowers:using-superpowers` citation in the migration note or a restored branch line that also carries the `tdd-plugin=superpowers` marker, and every branch names both a `superpowers:<x>` token and a `ptp-<x>` skill whose `SKILL.md` exists

#### Scenario: The default environment names no live Superpowers invocation

- **WHEN** `tdd-plugin` is unset or `ptp` and any restored caller is read
- **THEN** the live invocation it selects is the `ptp-<x>` replacement, the `superpowers:<x>` token being reachable only under `tdd-plugin=superpowers`

#### Scenario: History is left intact

- **WHEN** the repository is searched for `superpowers:` under `openspec/changes/archive/`, and the README changelog rows are read
- **THEN** matches remain in the archive and the changelog rows still name the Superpowers plugin, and the migration is still considered complete, because those paths record what happened rather than what runs
