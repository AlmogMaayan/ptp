# Design — 0059_01_review-cycle-tally-capture

## 1. Why a new `review-cycle-tally` capability rather than more `review-loop` requirements

`review-loop` (21 requirements) owns loop *control*: the cap, the severity threshold, the terminal
states, the fix target, the markers. The tally is *observation* — a quantity derived from that
control flow and consumed by five downstream slices (`0059_02`…`0059_06`) that touch rendering,
persistence, and orchestrators, none of which belong to `review-loop`. A separate capability gives
those slices one owner to amend and keeps this slice from widening a 1600-line spec whose every other
requirement decides something. The tally decides nothing: `review-loop`'s convergence, severity, cap,
and terminal-state semantics are untouched, and this capability states that explicitly so a later
reader cannot infer a gate from a counter.

## 2. The disposition-to-counter mapping

Each disposition is pinned to an **existing** step of the loop, so the accumulator measures nothing
new and can never disagree with `per_iteration_summary`:

| Counter | Source | Step |
|---|---|---|
| `found` | every finding the review pass emitted, before any filter | (b) |
| `droppedManual` | pure manual-check / tests-required findings dropped | (c1) |
| `belowThreshold` | findings ranked under `MIN_SEVERITY` | (c2) |
| `rejected` | `REJECTED` + `REJECTED (carry-over)` | (e) + (d) |
| `accepted` | `CONFIRMED` in-scope findings | (e) |
| `fixed` | fixed candidates recorded at (g2) and never re-raised afterwards | (g2), finalized at terminal |
| `capped` | accepted-but-unfixed findings open at the cap | terminal |

**Why `belowThreshold` is not folded into `rejected`.** A rejection is a judgment: step (e) read the
cited location and decided it was not a defect. A below-threshold finding was never examined — the
loop's hard rules require it to be reported with an explicit `(unconfirmed)` marker. Merging the two
would publish an unexamined finding as a judged non-defect, which is the misrepresentation those
rules exist to prevent. `droppedManual` is separated for the same reason and to make the arithmetic
reconcile: `found = droppedManual + belowThreshold + rejected + accepted`, so a rendering slice can
detect a lost finding instead of silently absorbing it. That identity holds **per iteration**, which
fixes the unit: the counters accumulate finding *instances*, not distinct findings. A finding re-raised
across three iterations is three `found`s. Counting distinct findings instead would break the identity
(a carry-over is re-raised but already counted) and would need a cross-iteration identity the loop only
keeps for rejections.

**Why `fixed` is a terminal counter with a candidate set.** Step (h)'s verification may fail without
aborting the loop, and it is not per-finding, so it cannot decide `fixed` on its own: counting an
edit before verification lets a reverted or regressing edit inflate the number, and counting only on
a passing verification under-counts. The evidence the loop actually has is *recurrence* — a fix that
did not hold comes back in a later pass.

That evidence arrives **after** the iteration that applied the edit, so `fixed` cannot be a
per-iteration counter. The mechanism is a candidate set: (g2) records the applied finding's **stable
key** (the loop's existing one — no new identity scheme) as a *fixed candidate*; a later (b) pass
raising a matching key removes it; at the terminal state `fixed` is what is left. This is why `fixed`
and `capped` sit apart from the six per-iteration counters, and why the retained keys live in
in-conversation state beside `rejected_findings` — the same never-persisted lifetime.

The recurrence test is deliberately *not* step (d)'s `REJECTED (carry-over)` test: that one matches
only findings already in `rejected_findings`, so a fixed finding that recurs shows up as a fresh
candidate at (e) and would never be seen as a carry-over.

**Why `capped` is terminal-only.** In-scope findings still open mid-run are not "capped"; they are
pending. The quantity only exists at `ITERATION CAP REACHED`, computed once from the last completed
review pass — the same snapshot the terminal report's *Open findings* section already uses. At `DONE`
it is `0` by construction, because step (f) exits only on zero confirmed in-scope findings.

## 3. The accumulator and return contract

```
reviewTally = { }                       # keyed by reviewer: "ptp" | "codex"
reviewTally[reviewer] = {
  cycles: 0, found: 0, accepted: 0, rejected: 0,
  fixed: 0, capped: 0, belowThreshold: 0, droppedManual: 0
}
```

**Where it is accumulated.** The six per-iteration counters (`cycles`, `found`, `droppedManual`,
`belowThreshold`, `rejected`, `accepted`) once per iteration, at the point that iteration ends — step
(h) for an iteration that ran a fix pass, and the step (f) exit for the converging one, which never
reaches (h). Step (h) alone would silently lose the converging iteration entirely: its cycle, and the
`found`, `droppedManual`, `belowThreshold` and `rejected` counts of the very pass that decided
convergence. `fixed` and `capped` are the two exceptions, computed once at the terminal state (§2).

A single loop invocation runs exactly one reviewer, so a standalone run returns a single-key map. The
map shape — rather than a flat object — exists so a `-full` orchestrator can merge two phase returns
by key-wise addition with no mapping table, mirroring how `reviewers` is assembled today.

`reviewTally` is **in-conversation state**, sitting in the same table as `iteration`,
`rejected_findings`, and `per_iteration_summary`; the never-persist-loop-control-state rule covers it
unchanged, and this slice adds no on-disk side effect. It is returned in the terminal outcome next to
`terminalState` / `reviewer` / `iterations` / `minSeverity` (the loop return's singular `reviewer`,
not the marker's `reviewers` array), identically in the standalone
`deferMarker = false` and the `deferMarker = true` orchestrator-facing return, for all four kinds.

**Additive, so no migration.** The marker JSON schema is not touched, no marker version is bumped, no
stored record is rewritten, and a consumer that does not key on `reviewTally` is unaffected. A
missing `reviewTally` on any return is read as "not reported", never as zeroes.

## 4. Why the in-memory tally is the source of truth, not telemetry

`ptp-telemetry` is off by default, so a tally sourced from it would be empty on a default install and
would make every downstream summary conditional on an opt-in. The loop already holds the numbers in
context at the moment it reports; reading them there is exact and always available. Telemetry remains
an unrelated ledger — this capability takes no dependency on it in either direction.
