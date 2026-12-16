## ADDED Requirements

### Requirement: The 0.22.1 bump is declared in lockstep and recorded as one README changelog entry

The plugin version SHALL move in lockstep from `0.22.0` to `0.22.1` in `.claude-plugin/plugin.json` (`.version`) and in `.claude-plugin/marketplace.json` (`.plugins[0].version`).  Both files SHALL remain valid JSON.  The bump SHALL change nothing else in either manifest.

`README.md`'s `## Changelog` table SHALL gain exactly one `0.22.1` entry, directly above the `0.22.0` row.  It SHALL state that `ptp-run-at-model` now pins the `general-purpose` agent type, fixing the "Agent type 'ptp:ptp-run-at-model' not found" spawn failure, and that `node scripts/ptp-test.js` gains an agent-type check, tagged `0087_01`.  Existing entries SHALL NOT be modified.

The README paragraph describing `node scripts/ptp-test.js` SHALL list the agent-type check among the suite's steps.

#### Scenario: Both manifests declare the same bumped version

- **WHEN** both manifests are compared after the bump
- **THEN** both declare `"0.22.1"`, neither contains `0.22.0`, and both parse as valid JSON

#### Scenario: The README records the fix in one changelog entry

- **WHEN** `README.md` is read
- **THEN** a single `0.22.1` entry heads the changelog, and the `ptp-test.js` paragraph names the agent-type check
