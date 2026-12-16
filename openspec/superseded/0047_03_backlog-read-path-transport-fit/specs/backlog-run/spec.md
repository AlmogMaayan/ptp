# backlog-run — delta for `0047_03_backlog-read-path-transport-fit`

One addition: the runner's existing withheld-ready-set refusal, worded for a **standing** condition
rather than an occasional one.

**Scope note.** The refusal itself already exists and is not being introduced here. Nothing about the
loop, the `rounds:` token, the write points, the halt rules, or the four report buckets changes.

## ADDED Requirements

### Requirement: A standing withheld ready set terminates the run on its first recomputation without reporting exhaustion

The runner's existing withheld-ready-set refusal SHALL fire on the run's **first** recomputation, and
SHALL be the run's **terminal state**, wherever the read path withholds the ready set as a **standing**
property of the resolved transport rather than as an occasional condition: no epic is taken, and no
later iteration occurs.

The refusal SHALL say so. It SHALL state that the ready set is withheld for the **whole invocation**
rather than for this iteration, and SHALL name the transport-side condition that would lift it. A message
worded for a transient condition, emitted against a permanent one, reads as a fault in the runner rather
than as a limit of the transport, and sends a user to re-run a command that cannot succeed.

The refusal SHALL remain distinct from the **empty-recomputed-ready-set** terminal state and SHALL NOT be
reported as clean exhaustion, an under-supplied run, or an exhausted backlog. Reporting a backlog
exhausted when it was never fully readable would be false, and no report SHALL state or imply that no
un-run work remains.

The runner SHALL perform **no write** on this path — not the take, not `runBaseline`, not `changeEpics`,
and not a status — the refusal occurring at the top of the iteration and before any write point.

The terminal report SHALL still be emitted, SHALL name the refusal as the run's outcome, and SHALL list
entries left `in-progress` that this invocation did not take, exactly as every other terminal state
does.

#### Scenario: The run ends on its first recomputation

- **WHEN** `/ptp:backlog-run` is invoked against a resolved transport under which the read path withholds
  the ready set on every read
- **THEN** the runner refuses at the top of its first iteration, takes no epic, performs no write, and
  the refusal is the run's terminal state

#### Scenario: The refusal names the condition as standing

- **WHEN** that refusal is emitted
- **THEN** it states that the ready set is withheld for the whole invocation rather than for this
  iteration, and names the transport-side condition that would lift it

#### Scenario: A permanently withheld ready set is never clean exhaustion

- **WHEN** that refusal is the run's terminal state
- **THEN** the terminal report does not classify the run as the empty-recomputed-ready-set state, does
  not report the backlog as exhausted, and does not state that no un-run work remains
