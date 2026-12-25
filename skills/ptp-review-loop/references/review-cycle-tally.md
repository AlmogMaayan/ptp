# Review cycle tally — counting detail

Loaded when recording counts, or finalizing or returning `reviewTally`. The owning section is
`## Review cycle tally` in `SKILL.md`. The calls, the entry forms and failure handling are in
`review-tally-table.md`.

## The cycle

A **review cycle** is one `ptp-review-loop` iteration: it begins at step (a) and ends at whichever
comes first — the step (f) `DONE` exit, or the completion of step (h). A converging iteration never
reaches steps (g)-(i) and is still a full cycle. Every cycle is attributed to the `reviewer` of the
phase that ran it — `ptp` or `codex`.

The cycle count equals the number of iterations that reviewer's loop **completed**, the same number the
run reports as `iterations`. At `ITERATION CAP REACHED` this is the resolved cap. The final-pass fix
check (`final-pass-fix-check.md`) is not a cycle, and neither is step (a)'s backstop increment past
`MAX_ITERATIONS`.

A completed extra review is one cycle, so the count may be one above the cap. One whose review call
failed is none (`size-repair.md`): record no counts for it.

## Counters

| Counter | Source step |
|---|---|
| `found` | every finding raised by the review pass (b) |
| `droppedManual` | findings dropped by the step (c1) manual-check / tests-required filter |
| `belowThreshold` | the step (c2) below-threshold bucket |
| `rejected` | `REJECTED` (e) plus `REJECTED (carry-over)` (d) |
| `accepted` | `CONFIRMED` findings (e) |
| `fixed` | fixed candidates recorded at (g2), finalized at the terminal state |
| `capped` | in-scope confirmed findings still open when the run ends in any state but `DONE` |

The first five are the **per-iteration counts**, recorded once for each iteration, at the point where it
ends. They count finding **instances** rather than distinct findings, and for each iteration:

`found = droppedManual + belowThreshold + rejected + accepted`

A below-threshold finding is **never** counted as `rejected`: step (e) never examined it, so that would
publish an unexamined finding as a judged non-defect.

`fixed` and `capped` are the **terminal counters**, computed once at the terminal state.

**`capped`** is always `0` at `DONE`. Otherwise it counts the confirmed findings the final-pass fix check
left open, or those the last completed pass left open when no check ran. It is counted from those findings,
never from `fixed_candidates` or the length of `openFindings`, and it does not count a failed verify.

**The `fixed` lifecycle.** Step (g2) records a fixed finding's existing **stable key** as a *fixed
candidate*. A later iteration's step (b) review pass raising a finding whose stable key matches a
retained candidate removes that candidate — the fix did not hold. A final-pass fix check that leaves the
finding open removes it too. `fixed` is the number of candidates still retained at the terminal state,
never reported mid-run. This is **not** step (d)'s `REJECTED (carry-over)` test, which matches only
findings already in `rejected_findings`: a fixed finding that recurs arrives as a fresh candidate at
step (e), never as a carry-over.

## Return contract

The terminal outcome returns `reviewTally`
at every terminal state, `ARTIFACT BUDGET EXCEEDED` included,
for every loop kind (`code`, `artifact`, `brainstorm` and `prompt`), in both the standalone
`deferMarker = false` mode and the `deferMarker = true` mode a `-full` orchestrator drives. Only a failed
data call leaves it out, and the outcome then names the reason. An outcome without `reviewTally` means
**not reported**, never a tally of zeroes. Only a `deferMarker = false` run prints the table.

## Omit, never fabricate; non-deciding

A writer whose data call failed omits `reviewTally` from the stage marker **entirely**: no partial tally,
no zero-filled placeholder, no count added by hand. Its **own terminal report** notes that in one line,
with the reason of the call, beside the place where it reports a marker-write failure:

```
Review tally omitted from the stage marker (could not be produced): <reason>
```

The note is **reported but not fatal**: it changes no terminal state, no verdict and no convergence
decision, and the rest of the marker is still written. `SKILL.md`'s `## Review-convergence marker`
section **owns** this rule; every other marker writer references that section. The two *Preconditions*
STOPs that write no marker carry no tally and no note.

`reviewTally` is **non-deciding**: it is no condition of `code-marker-skip-eligibility.md`, no input to
the content `fingerprint`, and it steers no ptp step.
