## ADDED Requirements

### Requirement: The 0.25.1 bump is declared in lockstep and recorded as one README changelog entry

`.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json` `.plugins[0].version`
SHALL both move from `0.25.0` to `0.25.1`, changing nothing else. `README.md`'s changelog SHALL gain
one `0.25.1` row directly above `0.25.0`, saying the scout map check strips uncited lines instead of
failing the map, tagged `0091_01`. Existing rows SHALL NOT be modified.

#### Scenario: Versions and changelog agree

- **WHEN** both manifests and the README changelog are read
- **THEN** both manifests parse and declare `0.25.1`, and one `0.25.1` row heads the changelog
