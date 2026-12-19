## MODIFIED Requirements

### Requirement: A review cycle is one review-loop iteration attributed to its reviewer

PTP SHALL define a **review cycle** as exactly one `ptp-review-loop` iteration: an execution that
begins at step (a) and ends at whichever comes first — the step (f) `DONE` exit, or the completion of
step (h). A converging iteration therefore never reaches steps (g)–(i) and is a full cycle
nonetheless. Every cycle SHALL be attributed to the `reviewer` of the phase that ran it, either `ptp`
or `codex`.

The cycle count for a reviewer SHALL equal the number of iterations that reviewer's loop **completed**
— the same number the run reports as `iterations` — so the vocabulary introduces no second way to
count. At `ITERATION CAP REACHED` this is the resolved cap.  The final-pass fix check that ends the last allowed pass SHALL NOT count as a cycle, and neither SHALL step (a)'s backstop increment past `MAX_ITERATIONS`.

This definition SHALL be stated in `skills/ptp-review-loop/SKILL.md`, the owner of the loop's
iteration semantics, and SHALL NOT be restated normatively elsewhere.

#### Scenario: A standalone loop run attributes its cycles to one reviewer

- **WHEN** `/ptp:review-plan-loop` drives the loop with `reviewer = ptp` and it terminates after three
  iterations
- **THEN** the run records three cycles attributed to `ptp`, and none attributed to `codex`

#### Scenario: The cycle count is the completed-iteration count

- **WHEN** a loop run terminates at `ITERATION CAP REACHED` after the final-pass fix check of its last allowed pass
- **THEN** the cycle count recorded for that reviewer is the resolved cap, and the fix check adds no cycle

### Requirement: Five dispositions map onto counters the loop already produces

PTP SHALL define exactly five review-finding dispositions and SHALL pin each to a step the loop
already performs, so that no disposition requires a new measurement:

1. **found** — every finding the step (b) review pass raised, counted before any step (c) filter.
2. **accepted** — findings step (e) marked `CONFIRMED` and in scope after the step (c) filters.
3. **rejected** — findings step (e) marked `REJECTED`, together with findings step (d) marked
   `REJECTED (carry-over)`.
4. **fixed** — accepted findings whose step (g2) edit was applied, which were not raised again by any later iteration's step (b) pass, and which the final-pass fix check did not leave open.

   Recognition SHALL use the loop's existing **stable finding key**, and the counter SHALL have this
   lifecycle: applying a finding's edit at step (g2) records its stable key as a **fixed candidate**;
   a later iteration's step (b) pass raising a finding whose stable key matches a retained candidate
   SHALL remove that candidate, the fix having not held.  A final-pass fix check that leaves the finding open SHALL remove it as well. `fixed` SHALL therefore be **finalized once
   at the terminal state** as the number of candidates still retained — it is not accumulated per
   iteration and is never provisionally reported mid-run. The retained-candidate set SHALL be
   in-conversation state held beside `rejected_findings`, never persisted.

   This SHALL NOT be read as step (d)'s `REJECTED (carry-over)` test, which matches only findings
   already in `rejected_findings`: a fixed finding that recurs arrives as a fresh candidate at
   step (e), never as a carry-over.
5. **capped** — in-scope confirmed findings still open when the run ends at `ITERATION CAP REACHED`.

Two reconciling counters SHALL be recorded beside the five: **belowThreshold**, the size of the step
(c2) below-threshold bucket, and **droppedManual**, the count of findings dropped by the step (c1)
manual-check / tests-required filter.

A below-threshold finding SHALL NOT be counted as **rejected**. Such a finding was never confirmed,
and the loop already requires it to be reported with an explicit `(unconfirmed)` marker; counting it
as a rejection would publish an unexamined finding as a judged non-defect.

The counters SHALL reconcile as `found = droppedManual + belowThreshold + rejected + accepted`, so a
consumer can detect a lost finding rather than absorb it silently. The reconciliation is
**per iteration**, and the counters SHALL accumulate finding **instances** rather than distinct
findings across the run: a finding raised again by a later iteration's pass — including one step (d)
marks `REJECTED (carry-over)` — increments `found` and its disposition counter again in that
iteration.

**capped** SHALL be a terminal quantity, computed once at `ITERATION CAP REACHED` from the findings left open by the final-pass fix check, or by the last completed review pass on step (a)'s backstop.  It SHALL be `0` at the `DONE` terminal state, which is reached only when an iteration confirmed zero in-scope findings or the final-pass fix check left nothing open.  The fix check SHALL add nothing to the per-iteration counters.

#### Scenario: A below-threshold finding is not a rejection

- **WHEN** an iteration's review pass raises four findings, one of which is ranked under the resolved
  `MIN_SEVERITY` and is therefore never confirmed
- **THEN** that finding increments `belowThreshold` and increments neither `rejected` nor `accepted`

#### Scenario: The counters reconcile against the findings raised

- **WHEN** an iteration raises six findings, of which one is dropped by the manual-check filter, one
  falls below threshold, two are rejected, and two are confirmed
- **THEN** `found` is 6 and equals `droppedManual` 1 plus `belowThreshold` 1 plus `rejected` 2 plus
  `accepted` 2

#### Scenario: A fix that does not hold is not counted as fixed

- **WHEN** an iteration applies the edit for a confirmed finding, and a later iteration's step (b)
  pass raises a finding whose stable key matches that one
- **THEN** the retained fixed candidate is removed, the terminal `fixed` count does not include it,
  and the re-raised instance is counted in the later iteration's `found` and disposition counters

#### Scenario: A fix the final-pass check leaves open is not counted as fixed

- **WHEN** the final-pass fix check returns `unresolved` for a fixed finding and step (e) confirms it
- **THEN** its fixed candidate is removed, the terminal `fixed` count does not include it, `capped` counts it, and no per-iteration counter changes

#### Scenario: capped is zero on convergence

- **WHEN** a loop run reaches the `DONE` terminal state
- **THEN** its `capped` counter is `0`

#### Scenario: An unfixed confirmed finding at the cap is counted as capped

- **WHEN** a loop run reaches `ITERATION CAP REACHED` with two in-scope confirmed findings left open by the final-pass fix check
- **THEN** its `capped` counter is `2`
