# backlog-continue — delta for 0046_02_ready-split-consumer-alignment

`/ptp:backlog-continue`'s capability text names no status value that `0046_01` renames: its candidate
predicate is `blocked` with a non-empty `changeEpics`, its terminal transition is `blocked → done`, and
its refusal text points at a "possibly-reset entry" without naming the reset's destination. Those are
correct as they stand and are **not** modified.

**One requirement is genuinely wrong after the split, and it is the only one this delta touches.** *Finishing one epic does not start the next* asserts that other backlog epics "are now ready as a
result" of the candidate entry reaching `done`. That was already an inherited artefact of the dependency
graph `0042_01` deleted — readiness has not been derived from another entry's status since — and under the
split it is doubly wrong: readiness is now the `ready` status alone, which finishing an epic cannot
confer. The requirement's real content is the **no-chaining rule**, which is unchanged; only its
ready-set-facing wording and that scenario's premise are re-pointed.

**This delta ADDS no requirement and REMOVES none.**

## MODIFIED Requirements

### Requirement: `/ptp:backlog-continue` never chains into further backlog epics

`/ptp:backlog-continue` SHALL act on at most one backlog entry per invocation and SHALL NOT invoke or
resume `/ptp:backlog-run` after finishing (or failing to finish) that entry. Its report SHALL point at
`/ptp:backlog-run` as the separate, explicit next step for running the entries that carry the `ready`
status.

That pointer SHALL be worded as *the rest of the ready set as the store already holds it*, and SHALL NOT
be worded as though finishing this entry made other entries ready. Readiness is the `ready` status alone,
under the ready-set definition `ptp-backlog` owns; no entry's transition to `done` confers it on another,
and this capability SHALL NOT imply otherwise.

#### Scenario: Finishing one epic does not start the next

- **WHEN** `/ptp:backlog-continue`'s bare flow transitions its candidate entry to `done`, and other
  backlog entries already carry the `ready` status
- **THEN** the command's report states that those entries are ready and points at `/ptp:backlog-run`,
  without itself invoking it

#### Scenario: The report does not claim to have made other entries ready

- **WHEN** the bare flow finishes its candidate entry
- **THEN** the report SHALL NOT state or imply that any other entry became ready as a result, and SHALL
  attribute readiness to the `ready` status those entries already carried
