# review-cycle-tally Specification

## Purpose
TBD - created by archiving change 0059_01_review-cycle-tally-capture. Update Purpose after archive.

## Requirements

### Requirement: A review cycle is one review-loop iteration attributed to its reviewer

PTP SHALL define a **review cycle** as exactly one `ptp-review-loop` iteration: an execution that
begins at step (a) and ends at whichever comes first — the step (f) `DONE` exit, or the completion of
step (h). A converging iteration therefore never reaches steps (g)–(i) and is a full cycle
nonetheless. Every cycle SHALL be attributed to the `reviewer` of the phase that ran it, either `ptp`
or `codex`.

The cycle count for a reviewer SHALL equal the number of iterations that reviewer's loop **completed**
— the same number the run reports as `iterations` — so the vocabulary introduces no second way to
count. At `ITERATION CAP REACHED` this is the resolved cap.  The final-pass fix check that ends the last allowed pass SHALL NOT count as a cycle, and neither SHALL step (a)'s backstop increment past `MAX_ITERATIONS`.

This definition SHALL be stated in `skills/ptp-review-loop/references/review-cycle-tally.md` and SHALL NOT be restated normatively elsewhere.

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
5. **capped** — in-scope confirmed findings still open when the run ends in any state but `DONE`.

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

**capped** SHALL be a terminal quantity, computed once at the terminal state from the confirmed findings the final-pass fix check left open, or those the last completed pass left open when no check ran.  It SHALL NOT be derived from the fixed candidates, and SHALL NOT count a failed verify.  It SHALL be `0` at `DONE`.  The fix check SHALL add nothing to the per-iteration counters.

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

#### Scenario: A size halt counts only what is still open

- **WHEN** a pass confirms three in-scope findings and fixes two, and a size breach then halts the run at `ARTIFACT BUDGET EXCEEDED`
- **THEN** `fixed` is `2` and `capped` is `1`

#### Scenario: A failed verify is not capped

- **WHEN** a run ends in a state other than `DONE` with one confirmed finding open and a failed verify
- **THEN** its `capped` counter is `1`

### Requirement: The loop accumulates a per-run reviewTally keyed by reviewer

`ptp-review-loop` SHALL produce a per-run `reviewTally`, an object keyed by reviewer (`ptp` or
`codex`), each key holding the cycle count and the seven counters above.  The loop SHALL record the counts of each iteration, and at the terminal state SHALL pass them to the `tally` job, which returns the object.

The **per-iteration counters** — `found`, `droppedManual`, `belowThreshold`, `rejected` and
`accepted` — SHALL be recorded **exactly once per iteration, at the point that iteration ends**:
at step (h), alongside the existing `per_iteration_summary` entry, for an iteration that reached the
fix pass; and at the **step (f) exit** for the converging iteration that leaves the loop with zero
confirmed in-scope findings — which never reaches step (h). Recording only at step (h) would drop
the converging iteration's cycle together with its `found`, `droppedManual`, `belowThreshold` and
`rejected` counts, and would leave the cycle count one short of the completed-iteration count at
`DONE`.

The two **terminal counters** are `fixed` and `capped`: neither is accumulated per iteration, and
both SHALL be computed once at the terminal state — `fixed` from the retained fixed-candidate set,
`capped` from the findings still open. Alongside `rejected_findings`, the loop SHALL therefore
hold the retained fixed-candidate keys as in-conversation state for the duration of the run.

The recorded counts SHALL sit **alongside** `per_iteration_summary`, never replacing it: the per-iteration
rows carry fix-target, fix-dispatch, fully-honored and verification detail the counts do not.

They SHALL be **in-conversation state**, listed in the loop's in-conversation state table
beside `iteration`, `rejected_findings` and `per_iteration_summary`. This change (`review-cycle-tally`)
adds only accumulation and the terminal-outcome return; it SHALL add no on-disk side effect of its own
and SHALL NOT itself modify the review-convergence marker schema. This is a **scope boundary, not a
standing prohibition**: a separate capability (`stage-records`, via `review-tally-in-stage-markers`)
MAY add `reviewTally` to the marker schema as its own additive field, sourced from this requirement's
return value — that is a different change to a different spec, not a violation of this one.

Because a single loop invocation runs exactly one reviewer, a standalone run's `reviewTally` SHALL
carry exactly one key. The map shape exists so the `tally` job can merge two phase returns by reviewer key.

#### Scenario: The tally is accumulated per iteration

- **WHEN** a loop run completes its second iteration and appends its `per_iteration_summary` entry at
  step (h)
- **THEN** the counts of that iteration have been recorded in the same step, and the recorded list has two entries

#### Scenario: The converging iteration is counted before the loop exits

- **WHEN** an iteration's review pass confirms zero in-scope findings and the loop leaves at the step
  (f) exit without reaching step (h)
- **THEN** that iteration's `found`, `droppedManual`, `belowThreshold` and `rejected`
  counts are recorded at that exit, and the final cycle count equals the loop's
  `iteration` value

#### Scenario: This change writes the tally to disk nowhere

- **WHEN** a loop run terminates and writes its per-kind review-convergence marker, under this
  change (`review-cycle-tally`) alone
- **THEN** the marker's fields are unchanged from the schema it carried before this change — this
  requirement itself adds no marker field and no other file. (A later, separate change may add
  `reviewTally` to the marker schema as its own additive field; see the scope-boundary note above.)

### Requirement: The terminal outcome returns reviewTally in both marker modes

At every terminal state, `ARTIFACT BUDGET EXCEEDED` included, `ptp-review-loop` SHALL return
`reviewTally` in its terminal outcome, beside `terminalState`, `reviewer`, `iterations` and
`minSeverity` — the singular `reviewer` the loop's terminal outcome already carries, not the
`reviewers` array of the review-convergence marker. This SHALL hold identically in the standalone `deferMarker = false` mode and in the
`deferMarker = true` mode a `-full` orchestrator drives, and for every loop kind.  Only a failed `tally` job leaves it out, and the outcome then names the reason.

A consumer reading a return that carries no `reviewTally`
SHALL treat it as **not reported**, never as a tally of zeroes.

#### Scenario: A deferred-marker phase returns its tally to the orchestrator

- **WHEN** a `-full` orchestrator drives a phase loop with `deferMarker = true` and that phase reaches
  a terminal state
- **THEN** the phase writes no marker and returns `terminalState`, `reviewer`, `iterations`,
  `minSeverity` and `reviewTally` to the orchestrator

#### Scenario: Every kind returns a tally

- **WHEN** the loop is driven with `kind` set to `code`, `artifact`, `brainstorm` or `prompt`
- **THEN** each run's terminal outcome carries a `reviewTally` for the reviewer that ran it

#### Scenario: An absent tally is not zero

- **WHEN** a consumer receives a terminal outcome carrying no `reviewTally` field
- **THEN** it reports the tally as not reported rather than rendering zeroes

#### Scenario: A size halt returns its tally

- **WHEN** a run halts at `ARTIFACT BUDGET EXCEEDED`, with `deferMarker` set to `true` or `false`
- **THEN** its terminal outcome carries `reviewTally` with every counter, `fixed` and `capped` included

### Requirement: The tally decides nothing and needs no external record

Capturing the tally SHALL change no loop behavior.  Convergence, the severity threshold, the iteration cap, the terminal states, the fix target, fix dispatch, and the review-convergence markers SHALL all behave as they did before the tally existed.  No counter SHALL be an input to any gate, skip predicate, or terminal-state decision.

The in-memory `reviewTally` SHALL be the **primary source of truth** for review-cycle counts.  No external record SHALL be required for a tally to be produced.

#### Scenario: Convergence is unaffected by the tally

- **WHEN** a loop run's `reviewTally` records a non-zero `belowThreshold` or `rejected` count
- **THEN** the step (f) exit check is decided solely by the count of confirmed in-scope findings, exactly as before

#### Scenario: A tally is produced from the loop alone

- **WHEN** a loop run completes on a default installation
- **THEN** its terminal outcome carries a fully populated `reviewTally`

### Requirement: One script job adds and merges the counts

`node scripts/ptp-stage-record.js tally` SHALL read the counts as one JSON object on stdin and print the `reviewTally` object, or the table with `--table`.

The caller SHALL supply every count, `fixed` and `capped` included, except the `cycles` of listed iterations, which is their number.  The job SHALL judge nothing, keep no state and write no file.

#### Scenario: Iterations are added

- **WHEN** one reviewer's input lists two iterations with `found` 4 and 2, and `fixed` 3
- **THEN** its entry has `cycles` 2, `found` 6 and `fixed` 3

#### Scenario: Two phases are merged by key

- **WHEN** the input holds a returned tally of `ptp` and one of `codex`
- **THEN** the output has both keys, each with the counts it came with

#### Scenario: A repeated reviewer is added

- **WHEN** the input holds a full review's tally and one recheck's counts, both with the key `ptp`
- **THEN** each `ptp` counter is the sum of the two, and a `codex` entry is unchanged

### Requirement: Counts that do not add up are reported, never changed

The `tally` job SHALL check `found = droppedManual + belowThreshold + rejected + accepted` for each supplied iteration and for each returned tally.  A mismatch SHALL print one notice on stderr that names the reviewer, and SHALL change neither the output nor the exit code.

#### Scenario: A lost finding is named

- **WHEN** the second iteration of `ptp` has `found` 6 and its four outcomes add up to 5
- **THEN** a notice names `ptp` and iteration 2, no count changes, and the exit code is 0

### Requirement: A tally that cannot be produced is omitted

The `tally` job SHALL treat a count that is not a non-negative integer as unknown.  Without `--table` it SHALL exit non-zero, with a one-line reason and no data, when any count is unknown or no reviewer ran.

The caller SHALL then omit `reviewTally` and report the reason.  It SHALL NOT add the counts by hand or fill in a zero.

#### Scenario: An unknown count gives a table but no data

- **WHEN** a returned tally has no `capped` value
- **THEN** the table call prints `unknown` in that cell and exits 0, and the data call exits non-zero

#### Scenario: A failed data call changes no result

- **WHEN** a run at `DONE` cannot get its data from the job
- **THEN** its marker is written without `reviewTally`, its report names the reason, and the run still ends at `DONE`
