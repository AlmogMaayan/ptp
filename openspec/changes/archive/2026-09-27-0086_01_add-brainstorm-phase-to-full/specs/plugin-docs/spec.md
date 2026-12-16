## ADDED Requirements

### Requirement: The 0.22.0 bump is declared in lockstep and recorded as one README changelog entry

The plugin version SHALL move in lockstep from `0.21.0` to `0.22.0` in `.claude-plugin/plugin.json` (`.version`) and in `.claude-plugin/marketplace.json` (`.plugins[0].version`).  Both files SHALL remain valid JSON.  The bump SHALL change nothing else in either manifest.

`README.md`'s `## Changelog` table SHALL gain exactly one `0.22.0` entry, directly above the `0.21.0` row.  It SHALL state that `/ptp:full` gains a reviewed brainstorm phase, its convergence gate and `scout:` forwarding, tagged `0086_01`.  Existing entries SHALL NOT be modified.

The README's `scout:on` / `scout:off` row SHALL list `/ptp:full`.  Its `/ptp:full` command row SHALL name the brainstorm phase.

#### Scenario: Both manifests declare the same bumped version

- **WHEN** both manifests are compared after the bump
- **THEN** both declare `"0.22.0"`, neither contains `0.21.0`, and both parse as valid JSON

#### Scenario: The README documents the new phase

- **WHEN** `README.md` is read
- **THEN** a single `0.22.0` entry heads the changelog, and the `scout:` row lists `/ptp:full`
