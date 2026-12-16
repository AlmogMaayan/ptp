# archive-and-deploy Specification (delta)

## ADDED Requirements

### Requirement: The archive flow records an archive stage record after a successful archive

The `/ptp:archive` flow SHALL write an `archive` stage record after a successful archive — and therefore
Phase A of `skills/ptp-archive-and-deploy/SKILL.md`, which **is** that flow and SHALL NOT diverge from it,
SHALL do the same. After the archive operation reports success and before
its report, the flow SHALL write the `archive` stage record into the **archived** change folder as
`<archive-location>/stages/archive.json`, per the stage-records capability: `kind: "archive"`,
`terminalState: "archived"`, an ISO-8601 UTC `timestamp`, and — when known — `archivedTo` and
`specsSynced` (defined by outcome per the `stage-records` capability: `true` when delta specs were
synchronized into the main specs, `false` when none were — the CLI's `--skip-specs` case, and the
manual-fallback path with no deltas to sync). The archive location SHALL be
taken from the archive operation's own report, falling back to
`openspec/changes/archive/<YYYY-MM-DD>-<change-id>`.

This write SHALL be the last action of the archive step **before its report**, and SHALL NOT be a gate: if the location cannot be
resolved or the write fails, the flow SHALL report that and continue, the archive's terminal state
remaining successful. The record SHALL NEVER be written to the pre-move change folder, so a refused
archive leaves no record.

`/ptp:archive-force` SHALL write the record on the same post-success terms; the record SHALL NOT carry any
marker distinguishing a force-archive.

#### Scenario: A successful archive leaves an archive stage record

- **WHEN** a resolved change passes the archive gates and `npx -y openspec archive <change-id> --yes`
  succeeds
- **THEN** `<archive-location>/stages/archive.json` is written with `kind: "archive"`,
  `terminalState: "archived"`, a timestamp, and the specs-synced fact when known

#### Scenario: A refused archive writes no record

- **WHEN** the archive subagent's re-enforced tasks-complete or validation gate refuses, or an outer
  confirmation is not given
- **THEN** no `stages/archive.json` is written anywhere — in particular not into the still-active change
  folder

#### Scenario: A record-write failure does not affect the archive or the convergence gate

- **WHEN** the archive succeeds but the archive-location resolution or the record write fails
- **THEN** the failure is reported, the change is still reported as archived, and the
  archive-convergence gate — which keys on the archive subagent's terminal state, never on the record —
  is unaffected

### Requirement: No archive or deploy gate reads a stage record

No archive or deploy gate SHALL read any stage record.

*(The archive carry-along of `stages/` and the rule that stage records do not affect
`npx -y openspec validate <change-id> --strict` are owned by the `stage-records` capability. They are not
restated here; this requirement governs only the archive and deploy **gates**.)* The tasks-complete gate, the validation gate, the
review-clean confirmation, the archive-convergence gate, the outer abort-preconditions, and the
never-self-approve rule SHALL all be entirely unchanged by the existence of stage records — in particular,
a `stages/code.json` or `stages/apply.json` SHALL NOT substitute for the review-clean confirmation or for
the tasks-complete gate.

#### Scenario: Stage records soften no archive gate

- **WHEN** a change carries a `converged` `stages/code.json` and a `completed` `stages/apply.json` but
  still has unchecked tasks or fails validation
- **THEN** the archive gates refuse exactly as they do today, no stage record having been consulted
