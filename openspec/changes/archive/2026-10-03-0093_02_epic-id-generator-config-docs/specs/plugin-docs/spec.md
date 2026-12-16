## ADDED Requirements

### Requirement: The README documents epic-id-generator and its conditional claim

`README.md`'s *Key reference* table SHALL carry an `epic-id-generator` row: values `self` | `github`, default `self`, saying `self` allocates from the local scan and `github` claims each number on the git remote.  The row SHALL say that a clone whose layers do not set `github` allocates under `self`.  The `/ptp:backlog-run` row SHALL except the §4 epic claim from "never … pushes" only under `github`.

#### Scenario: The key row and the claim exception agree

- **WHEN** the README is read
- **THEN** one `epic-id-generator` key row exists, and the backlog-run row's epic-claim exception names `github`

### Requirement: The 0.27.0 bump is declared in lockstep and recorded as one README changelog entry

`.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json` `.plugins[0].version` SHALL both move from `0.26.0` to `0.27.0`, changing nothing else.  `README.md`'s changelog SHALL gain one `0.27.0` row directly above `0.26.0`, saying the `epic-id-generator` key picks local or git-remote epic numbering with `self` the default, tagged `0093_01–0093_02`.  Existing rows SHALL NOT be modified.

#### Scenario: Versions and changelog agree

- **WHEN** both manifests and the README changelog are read
- **THEN** both manifests parse and declare `0.27.0`, one `0.27.0` row heads the changelog, and the `0.26.0` row is unchanged
