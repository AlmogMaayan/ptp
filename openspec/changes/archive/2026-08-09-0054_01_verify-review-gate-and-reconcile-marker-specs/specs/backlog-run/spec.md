## ADDED Requirements

### Requirement: An epic reaches `in-review` only through every slice's converged review

The epic-level `in-review` status SHALL be reachable **only** through a chain in which every one of
the epic's slices reached a converged code review. The chain SHALL be, in order:

1. each slice's review returns `terminalState: "BOTH_PHASES_DONE"` at `ptp-full-apply`'s per-slice
   convergence gate (owned by the `full-apply-review-target` capability, **cited here and restated
   nowhere**);
2. no slice halts, so `ptp-full-apply` places **every** slice in its `processed` bucket;
3. the runner's slice-to-epic collapse — already specified as **all-or-nothing** — classifies the epic
   as `processed`;
4. WRITE 2's **converged** branch commits `status: in-review`.

Each link SHALL be a rule already specified elsewhere; this requirement SHALL introduce no new gate,
no new bucket, no new status value, no new write point, and no new transition. It exists so that a
future edit which weakens any single link is visibly a change to a stated end-to-end property rather
than a local adjustment whose consequence must be rediscovered.

The runner's convergence decision SHALL remain exactly the mechanical, report-derived classification
the existing collapse requirement specifies — every slice in `processed` is converged, anything else
is not — and the runner SHALL NOT add any **further** convergence check on top of it: no review of its
own, no re-running of a review, and no reading of any review-convergence marker. It SHALL NOT need
one: the per-slice
gate has already halted the run before a non-converged slice could be reported as `processed`, and the
collapse is all-or-nothing precisely so a partially-converged epic cannot present as epic-level
success. A slice left in `applied (review pending)` — code applied, review not converged — SHALL
therefore drive the epic down WRITE 2's **non-converged** branch, with the terminal-state line
appended to `notes` and the run halted, and SHALL NOT drive it to `in-review`.

Where that branch **lands** is the existing collapse requirement's to define; the outcomes are named
here only to fix their relation to `in-review`, and their definition, conditions, and any future
change to them remain that requirement's: the epic is marked `blocked` exactly when WRITE 2's write
group completes, a group
ending in any other verdict leaving the entry `in-progress` under `store-write halt`, and a group
ending `unresolved-commit` leaving its status to be reported as unknown. Nothing in this requirement
SHALL be read as asserting unconditionally that a non-converged epic is marked `blocked` — an
assertion that requirement expressly forbids of every artifact. What this requirement asserts across
all of those outcomes is the single property it exists for: **none of them is `in-review`**.

The runner SHALL continue to write `done` nowhere, and `in-review` SHALL remain WRITE 2's commit
stage, so a partially-completed write group can produce neither value. Both properties are **defined**
by the existing `A converged epic lands on 'in-review' and the runner writes 'done' nowhere`
requirement and are named here only as links in this chain; that requirement governs them, and this
one SHALL NOT be read as an independent source for either.

#### Scenario: The chain from per-slice convergence to `in-review`

- **WHEN** every slice of an epic returns `BOTH_PHASES_DONE`, no slice halts, and `ptp-full-apply`
  reports every slice in `processed`
- **THEN** the collapse classifies the epic as `processed` and WRITE 2's converged branch commits
  `status: in-review` — each step being a rule owned elsewhere and cited, not re-decided here

#### Scenario: One non-converged slice keeps the epic out of `in-review`

- **WHEN** an epic's slices all converge except one, which reaches its review iteration cap
- **THEN** `ptp-full-apply` halts at that slice, the epic cannot be classified `processed` under the
  all-or-nothing collapse, and WRITE 2 takes its **non-converged** branch with the run halted —
  landing on `status: blocked` where its write group completes, and on the existing `store-write halt`
  outcomes (`in-progress`, or a status reported as unknown) where it does not; `in-review` is
  unreachable on every one of them

#### Scenario: The runner adds no convergence check of its own

- **WHEN** the runner receives `ptp-full-apply`'s per-slice report for an epic
- **THEN** it classifies the epic from that report alone, performing no independent review, no
  re-reading of any review-convergence marker, and no second convergence test — the per-slice gate and
  the all-or-nothing collapse together already establish the property

#### Scenario: No path marks a slice processed without a converged review

- **WHEN** any path is taken through `/ptp:backlog-run` → `/ptp:full` → Phase B → `ptp-full-apply`
- **THEN** no slice appears in the `processed` bucket, and no epic reaches `in-review`, unless that
  slice's review returned `BOTH_PHASES_DONE` at the per-slice gate
