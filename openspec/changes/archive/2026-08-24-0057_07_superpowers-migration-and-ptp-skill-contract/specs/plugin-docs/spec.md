# plugin-docs Specification

## ADDED Requirements

### Requirement: README records that an installed Superpowers SessionStart hook is outside PTP's reach

`README.md` SHALL carry a short caveat, placed with the prerequisites material, stating that an
installed Superpowers plugin registers its own `SessionStart` hook, that the hook can inject
`superpowers:using-superpowers` and direct an agent toward applicable Superpowers skills, and that PTP
cannot neutralize another plugin's hook — so an installed Superpowers plugin can put Superpowers
instructions in play **independently of** PTP's own invocations. The caveat SHALL NOT claim that PTP's
own invocations are irrelevant, because PTP does still invoke Superpowers today.

The caveat SHALL NOT state or imply that Superpowers is optional, deprecated, or no longer used by PTP,
and SHALL NOT describe a migration to PTP-owned replacement skills, because neither is true until the
slice that removes the invocations lands. The existing Superpowers prerequisite row SHALL be left
unchanged.

Because this change adds no command and alters no runtime behavior, it SHALL make no plugin version bump
and no README version-history entry: `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`
SHALL be byte-identical after the change, the epic's single version bump being owned by its
version-bump slice.

#### Scenario: A reader learns the hook is not something PTP controls

- **WHEN** a reader consults `README.md`'s prerequisites material
- **THEN** a caveat states that an installed Superpowers plugin's `SessionStart` hook can inject
  `superpowers:using-superpowers` and that PTP cannot neutralize another plugin's hook

#### Scenario: The caveat does not announce a dependency removal

- **WHEN** the caveat is read alongside the existing Superpowers prerequisite row
- **THEN** the two do not contradict each other, the prerequisite row is unchanged, and no sentence says
  Superpowers is optional, deprecated, or no longer used

#### Scenario: The manifests are untouched

- **WHEN** `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` are compared before and
  after the change
- **THEN** both are byte-identical and the README version history has gained no entry
