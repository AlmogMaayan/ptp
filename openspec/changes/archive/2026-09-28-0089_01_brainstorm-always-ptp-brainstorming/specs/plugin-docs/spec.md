## ADDED Requirements

### Requirement: The README scopes tdd-plugin to everything but brainstorming

`README.md`'s *Migration note* and its `tdd-plugin` configuration row SHALL state that `tdd-plugin` selects the skill set for planning, TDD, debugging, verification and review.

Both SHALL state that brainstorming always runs `ptp-brainstorming`, under both values.

Neither SHALL name a `superpowers:brainstorming` token.

#### Scenario: The README names the brainstorming exception

- **WHEN** the README's migration note and `tdd-plugin` row are read
- **THEN** each says brainstorming always runs `ptp-brainstorming`, and `node scripts/ptp-superpowers-invocation-gate.js` still exits `0`

### Requirement: The 0.24.0 bump is declared in lockstep and recorded as one README changelog entry

The plugin version SHALL move in lockstep from `0.23.0` to `0.24.0` in `.claude-plugin/plugin.json` (`.version`) and in `.claude-plugin/marketplace.json` (`.plugins[0].version`).

Both files SHALL remain valid JSON.

The bump SHALL change nothing else in either manifest.

`README.md`'s `## Changelog` table SHALL gain exactly one `0.24.0` entry, directly above the `0.23.0` row.

It SHALL state that brainstorming always runs `ptp-brainstorming` while `tdd-plugin=superpowers` still switches planning, TDD, debugging, verification and review, tagged `0089_01`.

Existing entries SHALL NOT be modified.

#### Scenario: Both manifests declare the same bumped version

- **WHEN** both manifests are compared after the bump
- **THEN** both declare `"0.24.0"`, neither contains `0.23.0`, and both parse as valid JSON

#### Scenario: The README records the change in one changelog entry

- **WHEN** `README.md` is read
- **THEN** a single `0.24.0` entry heads the changelog, directly above the `0.23.0` row
