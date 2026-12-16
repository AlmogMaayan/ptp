## ADDED Requirements

### Requirement: A valid models.apply-review entry sets every story's review target

The `ptp-full-apply` launcher SHALL resolve `models.apply-review` once per run, before the workflow launch.  It SHALL use the rule in `skills/ptp-run-at-model/references/family-default-target.md`.  `/ptp:full` Phase B SHALL follow the same rule by citing `ptp-full-apply`.

- When the entry is valid and its model is `haiku`, `sonnet`, or `opus`, every story's `reviewModel` and `reviewEffort` SHALL be the entry's pair.  The `sonnet`/`high` floor SHALL NOT apply to it.
- When the entry is valid and its model is `fable`, the launcher SHALL keep the `effort.md`-derived review target and SHALL note that it skipped the entry.
- When no layer supplies a valid entry, the `effort.md`-derived review target SHALL be unchanged.

This requirement SHALL take precedence over the `sonnet` floor of *The ptp-full-apply review agent's model and effort are per-story args, not literals*, and over the `roles.main=claude` byte-identical claim of *The ptp-full-apply launchers resolve per-story Codex targets under roles.main=codex*, which SHALL still mean that no Codex field is added.  Escalation SHALL stay bounded because an already-escalated run never escalates again, not because of that floor.

The apply target SHALL NOT change.  Resolving the entry SHALL never throw and SHALL never stop the run.  `workflows/ptp-full-apply.js` SHALL NOT change.

#### Scenario: An entry replaces the derived review target

- **WHEN** `models.apply-review` is `sonnet.medium` and a story's `effort.md` says `opus.high`
- **THEN** that story applies at `opus.high` and is reviewed at `sonnet` with effort `medium`

#### Scenario: No entry keeps the derivation

- **WHEN** no layer sets `models.apply-review` and a story's `effort.md` says `haiku.low`
- **THEN** that story is reviewed at `sonnet` with effort `high`

#### Scenario: A fable entry is skipped with a note

- **WHEN** `models.apply-review` is `fable.high`
- **THEN** each story keeps its derived review target and the run report notes the skipped entry
