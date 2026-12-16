# superpowers-migration Specification

## ADDED Requirements

### Requirement: The supported migration is Superpowers absent or disabled

PTP SHALL declare exactly one supported, conflict-free operating environment for its PTP-owned
replacement skills: **Superpowers absent or disabled**. The declaration SHALL live in a
*Supported environment and coexistence* section of `skills/ptp-skill-contract/SKILL.md`, and SHALL be
the environment every later slice of the replacement program is written and verified against.

The declaration SHALL be scoped to those replacement skills and SHALL NOT be phrased as a claim about
the plugin as it ships today, which still lists Superpowers as an installation prerequisite and still
invokes it; it becomes the plugin's published prerequisite only when the rewiring slice removes those
invocations.

The declaration SHALL state its reason — that a live Superpowers installation supplies its own
instruction set through a mechanism PTP does not control — rather than asserting the requirement bare.

This requirement SHALL NOT change the plugin's current installation prerequisites, which the
replacement program's rewiring slice updates when the replacements exist.

#### Scenario: The supported environment is stated with its reason

- **WHEN** the migration policy is read
- **THEN** it states that conflict-free operation of PTP's replacement skills requires Superpowers absent
  or disabled, scopes the claim to those skills rather than to the plugin as it ships today, and gives
  the reason rather than asserting it bare

#### Scenario: The declaration does not pre-empt the prerequisite change

- **WHEN** the installation prerequisites are inspected after this change
- **THEN** they are unchanged, the prerequisite edit belonging to the slice that removes the invocations

### Requirement: PTP does not claim to neutralize another plugin's SessionStart hook

The policy SHALL record that an independently installed Superpowers plugin registers its own
`SessionStart` hook, that the hook can inject `superpowers:using-superpowers` and direct an agent toward
applicable Superpowers skills, and that PTP cannot neutralize another plugin's hook by rewiring its own
calls.

PTP material SHALL NOT state or imply that removing every active `superpowers:*` invocation guarantees
that no agent will ever invoke a Superpowers skill.

#### Scenario: The hook mechanism is recorded

- **WHEN** the migration policy is read
- **THEN** it names the Superpowers `SessionStart` hook, the `superpowers:using-superpowers` injection,
  and PTP's inability to neutralize another plugin's hook

#### Scenario: No guarantee is claimed from PTP's own rewiring

- **WHEN** PTP material describing the removal of `superpowers:*` invocations is read
- **THEN** no sentence claims that the removal guarantees an agent will never invoke a Superpowers skill

### Requirement: Coexistence is out of scope and separately testable

The policy SHALL declare coexistence with an installed, enabled Superpowers plugin an explicitly
**out-of-scope compatibility mode**, and SHALL name the obligation that supporting it would carry:
platform-specific precedence tests establishing which instruction set governs when a Superpowers hook
and a PTP-owned skill are both live, on each supported platform. **Platform** here SHALL mean the agent
runtime that receives the instruction set — a Claude Code session and a `codex exec` run being distinct
platforms — since that is the dimension on which precedence can differ. Enumerating the full platform
set is part of the deferred obligation, not of this change.

The declaration SHALL be a deferral with a named discharge condition, not a permanent refusal, so a
later change can add coexistence by discharging that obligation without contradicting this policy.

This change SHALL ship no coexistence behavior and no precedence test.

#### Scenario: Coexistence is deferred with a named obligation

- **WHEN** the migration policy's coexistence material is read
- **THEN** it declares coexistence out of scope, names platform-specific precedence tests as the
  obligation that would discharge the deferral, and does not present the deferral as permanent

#### Scenario: No coexistence behavior ships here

- **WHEN** the change's file set is inspected
- **THEN** it contains no coexistence mechanism and no precedence test
