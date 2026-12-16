# backlog-run — delta for 0042_01_drop-dependency-graph

**Eight** requirements are modified. None is removed: every one of the runner's obligations survives
the deletion of the dependency graph — four of them re-grounded on a narrower but sufficient
justification (the load-and-validate posture, the pre-run projection label, the recompute loop, the
fan-out prohibition) and four with a count, a cited input, or an enumerated cause corrected.

## MODIFIED Requirements

### Requirement: The backlog is loaded and validated before any epic runs

After the branch guard, `/ptp:backlog-run` SHALL read and validate `openspec/backlog.json` through
the `ptp-backlog` skill, which owns the file location, schema, IO protocol, and validator.

- An **absent file, or a file holding zero epics**, SHALL be a **STOP** reported as a clean no-op
  **with respect to `openspec/backlog.json`** — not a defect — pointing the user at
  `/ptp:backlog-add`.
- **Any** problem the `ptp-backlog` validator reports SHALL be a **STOP** naming that problem by its
  `ptp-backlog` code. The runner SHALL never guess past one. This capability SHALL NOT reproduce the
  validator's problem-code vocabulary — that enumeration is `ptp-backlog`'s, and a partial copy here
  would be exactly the enumeration drift this capability avoids elsewhere.

This posture is **deliberately stricter than the writer-eligibility rule**, and SHALL be stated as
such rather than left to look like a contradiction. That rule permits a writer to proceed over **the
writer-eligible structural defect** — a `malformed-entry` on a non-`id` field — so that the **repair**
path stays reachable: `/ptp:backlog-edit` is the repair tool and must not be locked out of the write
that fixes the defect. The runner is not a repair tool.

The ground for the stricter posture SHALL be stated as **`status`**, not as the dependency graph: the
runner consumes `status` to compute the ready set, which under `ptp-backlog`'s definition is the
`pending` entries in ascending numeric id order, and a `malformed-entry` covers an **out-of-enum
`status`** — so that defect corrupts the runner's *input*, not merely its output. A runner that
guessed past an unreadable `status` could take an epic that is not `pending`, or skip one that is.
`ptp-backlog`'s own view requirement is already calibrated against this posture, withholding the
ready set on the same problems "so that the view can never present a ready set that a backlog runner
would refuse to consume". Declining an eligibility that is granted is therefore the designed
behavior, not an oversight.

**Scoping of every STOP from this gate onward.** The `ptp-branch-guard` preamble has already run and
MAY have stashed the working tree and cut a feature branch. Every "nothing was written" guarantee at
or after this gate SHALL therefore be scoped to `openspec/backlog.json`, and no such STOP SHALL be
described as having left the repository untouched. The two aborting preconditions run **before** the
guard precisely to keep that window as small as the ordering allows.

#### Scenario: An empty backlog is a no-op, not an error

- **WHEN** `openspec/backlog.json` is absent or holds no epics
- **THEN** the command STOPs, states that the backlog is empty, recommends `/ptp:backlog-add`,
  reports no defect, and does **not** claim the repository is untouched — the branch guard may
  already have cut a branch

#### Scenario: The runner declines an eligibility the writer rule grants it

- **WHEN** the backlog file carries a `malformed-entry` on a non-`id` field that `/ptp:backlog-edit`
  would be permitted to write past
- **THEN** the runner STOPs anyway, naming the defect, and states that it consumes `status` to compute
  the ready set rather than repairing the file — so the stricter posture is visible as a decision
  rather than read as a conflict with the writer-eligibility rule

#### Scenario: A hand-edited out-of-enum status stops the run

- **WHEN** an entry's `status` is not one of the five enum values
- **THEN** the command STOPs naming the `malformed-entry`, and no epic is marked `in-progress`

### Requirement: Ready-set computation and ordering are consumed from `ptp-backlog`, never redefined

The runner SHALL compute the ready set and its order using the definition **owned by the
`ptp-backlog` skill** — the `backlog` capability requirement *"The ready set and its deterministic
order are defined once"*, which obliges any backlog runner to **reference** that definition rather
than restate it.

`skills/ptp-backlog-run/SKILL.md` and `commands/backlog-run.md` SHALL therefore carry **no**
independent readiness rule, ordering rule, or determinism claim of their own. Each SHALL cite
`ptp-backlog` as the owner and send the reader there — the same by-reference discipline the `rounds:`
grammar uses toward `ptp-run-at-model`. Two owners of one rule is exactly the enumeration drift this
repo forbids, and it would let `/ptp:backlog` and `/ptp:backlog-run` drift into disagreeing about
which epics are ready.

The runner SHALL add no ordering semantics on top of that definition and SHALL introduce no
additional sort. It SHALL carry **no antichain reading note**: that note existed to tell an
implementer that a topological ordering constrained nothing *within* a ready set, and `ptp-backlog`'s
definition performs no topological pass at all, so the note now explains a mechanism that does not
exist.

What this capability owns is only what is genuinely the runner's: the `rounds:` token, the
recompute-after-every-epic loop, the per-epic inline `ptp-full` invocation, the halt gate, the status
write-back, the terminal-state classification, and the terminal report.

#### Scenario: The runner cites the ready-set rule instead of restating it

- **WHEN** a reader looks up how the runner decides which backlog epics are ready and in what order
- **THEN** `skills/ptp-backlog-run/SKILL.md` points at the `ptp-backlog` skill's ready-set and
  ordering definition, and contains no readiness rule or ordering rule of its own

#### Scenario: The runner and the read-only view can never disagree

- **WHEN** `/ptp:backlog` and `/ptp:backlog-run` are run over the same saved backlog file
- **THEN** both compute the identical ready set in the identical order, because both read the single
  definition `ptp-backlog` owns

#### Scenario: No antichain note and no extra sort are carried

- **WHEN** an implementer orders a computed ready set
- **THEN** `ptp-backlog`'s ascending-numeric-id order alone determines it, no additional sort is
  introduced, and no antichain reading note appears in the skill

### Requirement: The ready set is recomputed after every epic

The runner SHALL **re-read and re-validate** `openspec/backlog.json` and **recompute** the ready set
and order **before every iteration** of the loop — not once up front.

The runner SHALL NOT carry an in-memory model of the backlog across iterations.

The justification SHALL be stated as the two reasons that survive the removal of dependency
promotion, and SHALL NOT be stated as promotion: the re-read is what lets a **mid-run hand edit or a
file defect** be seen at all — the file-defect halt below exists only because of it — and the
in-memory-model prohibition is what keeps the runner honest about the file it is acting on. Processing
one epic can no longer promote another into the ready set, so a worked example SHALL NOT use a
dependency chain.

A validation defect found on a mid-run re-read SHALL halt the run and report every epic processed so
far.

**The detection guarantee SHALL be scoped to edits present at the mandated re-read.** The IO protocol
is whole-file read-modify-write **with no locking**, so an edit arriving *after* an iteration's
re-read and before the runner's next write is not guaranteed to be detected and may be overwritten.
Re-reading every iteration shrinks that window to a single iteration; it does not close it, and no
artifact SHALL claim that every mid-run hand edit is caught.

#### Scenario: Three pending epics consume three rounds

- **WHEN** the backlog holds `BK-0001`, `BK-0002`, and `BK-0003` all `pending` and `/ptp:backlog-run`
  is invoked with the default 5 rounds, and each epic's `/ptp:full` converges
- **THEN** all three epics are processed in one invocation, in ascending id order

#### Scenario: A mid-run hand edit is caught

- **WHEN** the file is hand-edited into a defect between epics and the edit is present at the next
  iteration's mandated re-read
- **THEN** the next recomputation's re-validation halts the run and reports the epics already
  processed

### Requirement: Loop-terminal states are classified and reported distinctly

The runner SHALL classify every loop-terminal outcome into exactly one of the **four** states below —
all four appear in the table, the file-defect halt among them — and SHALL report it distinctly. It
SHALL never end as a silent no-op.

**`halted` takes control-flow priority, so "exactly one" is well defined.** The states are not
independent predicates evaluated together; they are read off the **one** way the run reached its end —
a loop exit, **or** a run-start ready set that was already empty, which reaches the same
classification without the loop ever iterating:

1. If an epic's `/ptp:full` did not converge, the loop exits **immediately** at WRITE 2 and the
   terminal state is **`halted`** — full stop. The round cap and the ready set are not consulted, so a
   `rounds:1` invocation whose single epic failed is `halted`, **not** `rounds exhausted`.
2. Otherwise, if the round cap was consumed, the terminal state is **`rounds exhausted`**.
3. Otherwise, if a mid-run re-read failed `ptp-backlog` validation, the terminal state is
   **file-defect halt**.
4. Otherwise the loop exited on an empty recomputed ready set, and the terminal state is
   **under-supply**.

**The file-defect halt is a loop-terminal outcome, not a pre-loop STOP only.** The load-and-validate
gate runs at run start **and** at every mid-run re-read, so the same validation defect can end an
invocation that has already processed epics. When it fires mid-loop it SHALL be reported as its own
terminal state — naming the defect exactly as the pre-loop STOP would, **plus** every epic processed
so far. Because the re-read happens at the **top** of an iteration, after the previous epic's WRITE 2
completed, no epic is ever in flight when it fires: the run is left with no `in-progress` entry of its
own making.

| Terminal state | Condition | Defect? |
|---|---|---|
| **rounds exhausted** | the round cap was consumed; ready epics may remain | no |
| **under-supply** | fewer than the cap were processed and the recomputed ready set is empty | no — clean exhaustion, **unless** an `in-progress` entry lingers (see below) |
| **halted** | an epic's `/ptp:full` did not converge | run halted |
| **file-defect halt** | a **mid-run** re-read failed `ptp-backlog` validation | **yes** — a file defect, reported with every epic processed so far |

**Blocked-predecessor starvation and structural starvation SHALL NOT be classified, reported, or
named.** Both were defined over a shared premise — *the ready set is empty **and** `pending` entries
remain* — that `ptp-backlog`'s ready-set definition now makes a contradiction: the ready set **is**
the `pending` entries, so an empty ready set means none remain. Neither is rare; both are
unsatisfiable. Structural starvation SHALL NOT be retained as a defence-in-depth state either, since
it was defined as blocked-predecessor starvation's exact complement and would otherwise be a state
defined against something that no longer exists.

**Under-supply SHALL NOT be reported as clean exhaustion while an `in-progress` entry lingers.** Its
condition is that the ready set is empty, so a backlog whose only remaining work is an `in-progress`
entry left by a previously crashed run satisfies it. That entry is un-reconciled work, not
exhaustion. When the ready set is empty but one or more `in-progress` entries remain, the terminal
state is still under-supply, and the report SHALL name those entries as un-reconciled and point at
`/ptp:backlog-edit` rather than describing the backlog as exhausted. This keeps the four states
exhaustive while denying the misleading "clean" label.

An under-supply report SHALL state how many rounds were consumed of how many requested and that no
further `pending` epics remain.

#### Scenario: A halt outranks a consumed cap

- **WHEN** `/ptp:backlog-run rounds:1` is invoked and its single epic's `/ptp:full` does not converge
- **THEN** the terminal state is `halted`, **not** `rounds exhausted`, even though the cap was also
  fully consumed — the loop exited on non-convergence before the cap was consulted

#### Scenario: Rounds exhausted names what was left behind

- **WHEN** the round cap is consumed and ready epics still remain
- **THEN** the terminal state is `rounds exhausted`, and the report states the effective and consumed
  round counts and the remaining-ready count, so the user can re-run to continue

#### Scenario: An empty ready set beside a blocked entry is under-supply

- **WHEN** the loop exits with the ready set empty and one entry `blocked` from a prior halt
- **THEN** the terminal state is under-supply, and no starvation state is named, because a `blocked`
  entry holds nothing back

#### Scenario: Under-supply is reported, not treated as failure

- **WHEN** two epics are processed under a cap of 5 and the backlog then holds no `pending` and no
  `in-progress` entries
- **THEN** the run reports under-supply — two of five rounds consumed, backlog exhausted — as a clean
  outcome

#### Scenario: A lingering in-progress entry is not called exhaustion

- **WHEN** the ready set is empty but one entry is still `in-progress` from a previously crashed run
- **THEN** the terminal state is under-supply, and the report names that entry as un-reconciled and
  points at `/ptp:backlog-edit` instead of describing the backlog as cleanly exhausted

#### Scenario: Exactly four terminal states are enumerated

- **WHEN** any artifact of this capability enumerates the loop-terminal states
- **THEN** it lists exactly `rounds exhausted`, `under-supply`, `halted`, and `file-defect halt`, and
  names no starvation state

### Requirement: The pre-run blast-radius announcement

Before the first epic runs, and after the ready set is computed, `/ptp:backlog-run` SHALL emit an
announcement stating:

1. the effective round cap and its source (the default, or the `rounds:` token),
2. the feature branch every epic will land on,
3. the projected epic list — the currently-ready epics in order, up to the cap — explicitly labelled
   a **projection**. The label SHALL be retained, but its ground SHALL NOT be stated as promotion:
   processing an epic can no longer make another ready, because the ready set is the `pending`
   entries and a `done`, `blocked`, or `in-progress` entry promotes nothing. The surviving and
   sufficient ground is that the list is computed **once, before the loop**, while the ready set is
   recomputed from a fresh read before every iteration — so a **hand edit arriving mid-run** can add
   or remove `pending` entries, and a mid-run file defect can end the run early, either of which
   makes the announced list a forecast rather than a commitment,
4. that all of this work lands on that **one** branch, **uncommitted and unarchived**, and that the
   command never commits, pushes, merges, archives, or deploys,
5. what the user must do afterwards: review the branch, run `/ptp:archive <id>` per fully-processed
   slice, and ship manually.

The announcement is an **announcement, not a confirmation gate**: the run proceeds without waiting
for user input, because the scope is already bounded by the round cap and by the file's own ready
set.

#### Scenario: The pile-up is announced before it happens

- **WHEN** an invocation is about to process five epics
- **THEN** the announcement names the branch, states that five epics of uncommitted and unarchived
  work will land on it, and states that the command never commits or archives

#### Scenario: The projection label survives its old justification

- **WHEN** a reader asks why the projected epic list is only a projection
- **THEN** the stated reason is that the list is computed once before the loop while the ready set is
  re-read every iteration, so a mid-run hand edit or file defect can change it — and **not** that
  recomputation may promote an epic that is not yet ready, which can no longer happen

### Requirement: The terminal report uses backlog-level buckets with per-slice reports nested verbatim

The terminal report SHALL sort every epic the invocation touched into exactly three backlog-level
buckets — `processed`, `halted`, and `never-started` — and SHALL NOT reuse `/ptp:full`'s slice-level
`applied (review pending)` bucket at backlog level.

The `never-started` bucket SHALL hold the ready or `pending` epics the invocation never reached
because the rounds were exhausted or the run halted. It SHALL NOT name an unmet dependency as a
cause, there being no dependency that could go unmet.

Each processed or halted epic's own `ptp-full-apply` per-slice report SHALL be nested **verbatim**
beneath its row. The four rows that have no per-slice buckets to nest — a never-started epic, an
absent report, an empty report, and a plan-convergence STOP — SHALL each carry this capability's own
label instead, and a fabricated empty three-bucket report SHALL NOT be emitted to fill one.

**The remaining-ready count SHALL be defined against the last successfully validated read**, SHALL be
labelled as such, and SHALL NOT be recomputed at report time. It SHALL be derived by a **single**
rule in every terminal state: the ready set from that read, **less the epics processed since that
read** — a set that holds exactly one epic on three of the four terminal states and is **empty** on
under-supply, as the table below sets out. Processing an epic can no longer promote another into the
ready set — the ready set is the `pending`
entries and a `done`, `blocked`, or `in-progress` entry promotes nothing — so the two-derivation rule
this requirement previously carried, which recomputed the ready set over the last read plus the
runner's own WRITE 2 because `done` satisfied dependents' edges, SHALL NOT be retained.

The subtrahend SHALL be **the epics processed since that last validated read** — never the epics the
whole invocation processed, which after a multi-round run is a strictly larger set whose earlier
members that read already reflects as `done` and therefore already excludes from its ready set.
Which epics those are follows mechanically from **where in the iteration each terminal state exits**,
and SHALL be stated so the single rule is total rather than left to be inferred:

| Terminal state | Where it exits | Epics processed since the last validated read | Count |
|---|---|---|---|
| **halted** | at WRITE 2, after the epic ran | exactly one | that read's ready set less that epic |
| **rounds exhausted** | after the final epic's WRITE 2 | exactly one | that read's ready set less that epic |
| **file-defect halt** | at a re-read that **failed**, so the last read that *validated* is the previous iteration's | exactly one | that read's ready set less that epic, marked **stale** |
| **under-supply** | at the **top** of an iteration, on the very read that found the ready set empty | **none** | that read's ready set **unchanged** — which is empty, so zero |

**Under-supply's subtrahend is empty on every under-supply exit**, not only on a run whose start-of-run
ready set was already empty. Under-supply is by definition reached on a fresh, validated, *empty*
recomputed ready set at the top of an iteration, so no epic has been processed since the read the
count is taken from — whether the loop iterated three times before that read or zero. A rule phrased
as "less the epic just processed" would subtract an epic that was processed **before** the read, and
would double-count it against a read that already excludes it.

A **file-defect halt** has no valid file at report time, so both the count and the `never-started`
rows SHALL be taken from the last read that validated, reported with the defect named and explicitly
marked **stale** rather than omitted, which would silently shrink the report exactly when the user
most needs to see what was left untouched. Such a read always exists: the loop is entered only after
the pre-loop load-and-validate gate passed, and a file-defect halt is by definition a **mid-run**
re-read failure — so no terminal state reaches this report with no validated read behind it, and the
count is never `unavailable`.

The report SHALL carry next-step pointers: `/ptp:backlog` to view, `/ptp:backlog-edit <id>` to
disposition a halted entry, and re-running `/ptp:backlog-run` once the halt or the remaining work is
resolved.

#### Scenario: One derivation covers every terminal state

- **WHEN** the report computes the remaining-ready count after a rounds-exhausted exit and after a
  non-convergence halt
- **THEN** both use the same rule — the last validated read's ready set less the epics processed
  since that read, which on both of these exits is the single epic that ran after it — and neither
  recomputes a ready set over a synthesized snapshot

#### Scenario: An under-supply exit subtracts nothing, however many epics ran

- **WHEN** two epics are processed under a cap of five and the next iteration's re-read finds the
  ready set empty, ending the invocation under-supply
- **THEN** the remaining-ready count is that read's ready set with **nothing** subtracted — zero —
  because no epic has been processed since it, and the two that were are already `done` in it

#### Scenario: The count is defined when no epic was processed at all

- **WHEN** the run-start ready set is already empty, so the loop never iterates and the invocation
  ends under-supply
- **THEN** the remaining-ready count is the last validated read's ready set with nothing subtracted —
  zero — rather than an undefined subtraction against an epic that was never processed

#### Scenario: A never-started row names no unmet dependency

- **WHEN** the round cap is consumed with `pending` epics left over
- **THEN** those epics appear under `never-started` attributed to the exhausted cap, and no row cites
  an unmet dependency

#### Scenario: A halted epic's per-slice report is nested verbatim

- **WHEN** an epic halts the run with a mixed slice outcome
- **THEN** its `/ptp:full` three-bucket per-slice report appears verbatim under its `halted` row, so
  the user can see which slices did land

### Requirement: Fan-out across backlog epics is forbidden; per-epic fan-out is unchanged

`/ptp:backlog-run` SHALL process backlog epics strictly **one at a time** and SHALL NOT fan out across
them. `ptp-parallel-fanout`'s first safety condition — provably disjoint write sets — fails
structurally here, because backlog epics write shared source: two epics running concurrently would
both edit the repository's skills, commands, and specs with no way to establish disjointness in
advance. That ground SHALL be stated as sufficient on its own, and the prohibition SHALL NOT be
justified by dependency edges between backlog epics, there being none.

This prohibition SHALL apply at the **backlog-epic level only**. `/ptp:full`'s own Phase-A per-slice
fan-out **inside** a single epic is unchanged and remains governed by `parallel.mode`; the runner
SHALL resolve `parallel.mode` from layered config and pass the resulting posture into each `ptp-full`
invocation, so per-epic behavior matches a hand-typed `/ptp:full`.

`skills/ptp-parallel-fanout/SKILL.md` SHALL NOT be modified by this capability — it is referenced
only.

#### Scenario: Two epics never overlap

- **WHEN** two epics are both ready
- **THEN** the second is not started until the first has reached WRITE 2

#### Scenario: The prohibition rests on shared writes alone

- **WHEN** a reader looks up why epic-level fan-out is forbidden
- **THEN** the stated reason is the shared write set, and no dependency relationship between backlog
  epics is cited

#### Scenario: A `/ptp:full` run inside one epic still honors `parallel.mode`

- **WHEN** `parallel.mode` is `on` and an epic's `/ptp:full` reaches its Phase-A per-slice planning
- **THEN** that fan-out proceeds exactly as a hand-typed `/ptp:full` would, unaffected by the
  epic-level prohibition

### Requirement: The runner is documented in the README

`README.md` SHALL document `/ptp:backlog-run`:

1. a **command catalog** entry in the established bold-command + em-dash format, stating that the
   command runs backlog epics through `/ptp:full` in **ascending backlog-id order**, five per
   invocation by default, halts on non-convergence, and never commits or archives. It SHALL NOT
   describe the order as a dependency order;
2. a **Quick-reference card** line for `/ptp:backlog-run [rounds:{count}]`;
3. a **`rounds:{count}` bullet in the *Per-invocation switches* section**, stating the default of 5,
   the positive-integer body, that it is token-only with no configuration key, and pointing at
   `skills/ptp-backlog-run/SKILL.md` as the owning skill;
4. a **Skills-table row** for `ptp-backlog-run`;
5. a **version-history** entry.

`.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` SHALL each take a **patch version
bump** and **no other change**. In particular the manifests SHALL remain command-free, per the
plugin's auto-discovery mechanism: neither file gains a command list entry for `/ptp:backlog-run`.

#### Scenario: The catalog entry names the id order

- **WHEN** a reader looks up `/ptp:backlog-run` in the README command catalog
- **THEN** the entry says the runner takes ready epics in ascending backlog-id order and does not call
  it a dependency order

#### Scenario: The manifests change only in their version field

- **WHEN** this capability's manifest edits are inspected
- **THEN** `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` differ only by a patch
  version bump, and neither has gained a command registration

#### Scenario: The switches section lists `rounds:`

- **WHEN** a user reads the *Per-invocation switches* section
- **THEN** `rounds:{count}` is listed alongside `fast:` and `model:`, with its default of 5 and its
  owning skill named
