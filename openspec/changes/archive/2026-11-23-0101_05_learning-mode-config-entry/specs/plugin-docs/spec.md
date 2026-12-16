## ADDED Requirements

### Requirement: The README documents learning-mode as an opt-in key

`README.md`'s *Key reference* table SHALL carry one `learning-mode` row, directly after the `epic-id-generator` row.  Its values SHALL read `off` | `learn-only` | `learn-and-suggest` | `learn-and-use`, and its default SHALL read `off`.

The row SHALL say that learning is opt-in and that `off` records nothing and reads nothing back.  It SHALL say what each of the other three values does.  It SHALL recommend setting the key at the global layer (`~/.claude/ptp/config.json`) for learning across all repos, and SHALL say that a repo can still opt out by setting `off` at its own layer.

#### Scenario: The key row states the default and the opt-in scope

- **WHEN** the README is read
- **THEN** exactly one `learning-mode` key row exists, its default is `off`, and it names the global layer and the per-repo opt-out
