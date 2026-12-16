# plugin-docs spec delta

## ADDED Requirements

### Requirement: The 0.23.0 bump is declared in lockstep and recorded as one README changelog entry

The plugin version SHALL move in lockstep from `0.22.2` to `0.23.0` in `.claude-plugin/plugin.json` (`.version`) and in `.claude-plugin/marketplace.json` (`.plugins[0].version`).

Both files SHALL remain valid JSON.

The bump SHALL change nothing else in either manifest.

`README.md`'s `## Changelog` table SHALL gain exactly one `0.23.0` entry, directly above the `0.22.2` row.

It SHALL state that the contract's prose-readability rule now breaks at sentences rather than lines, covers `prompt.md` and `openspec/brainstorms/*.md`, and is cited by every writer, tagged `0088_01`.

Existing entries SHALL NOT be modified.

#### Scenario: Both manifests declare the same bumped version

- **WHEN** both manifests are compared after the bump
- **THEN** both declare `"0.23.0"`, neither contains `0.22.2`, and both parse as valid JSON

#### Scenario: The README records the change in one changelog entry

- **WHEN** `README.md` is read
- **THEN** a single `0.23.0` entry heads the changelog, directly above the `0.22.2` row
