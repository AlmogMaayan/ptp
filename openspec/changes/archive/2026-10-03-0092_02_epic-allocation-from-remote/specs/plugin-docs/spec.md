## ADDED Requirements

### Requirement: The 0.26.0 bump is declared in lockstep and recorded as one README changelog entry

`.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json` `.plugins[0].version`
SHALL both move from `0.25.1` to `0.26.0`, changing nothing else.  `README.md`'s changelog SHALL gain
one `0.26.0` row directly above `0.25.1`, saying epic numbers are now claimed on the git remote, tagged `0092_01–0092_02`.  Existing rows SHALL NOT be modified.

#### Scenario: Versions and changelog agree

- **WHEN** both manifests and the README changelog are read
- **THEN** both manifests parse and declare `0.26.0`, and one `0.26.0` row heads the changelog
