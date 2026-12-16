# Spec delta — 0042_04_github-projects-write-path-and-wiring — `backlog-run`

**Capability target.** The existing **`backlog-run`** capability (`openspec/specs/backlog-run/spec.md`),
which owns the runner's precondition order, its loop-terminal states, its write protocol, its terminal
report, and its blast-radius announcement.

**Every requirement below is unconditional.** There is one backlog store — a GitHub Project — so no
requirement is backend-scoped, none carries a reading rule, and none is conditional on a resolved system.
Where the pre-change text said *file*, the carried-forward text says **store**; where it said a durable
*write*, it says a durable **write group**.

**Sibling ordering.** `0042_01` removed the dependency graph and with it the two starvation terminal
states and the topological ready set. This change's tasks 1.7 and 1.8 are STOP-gated preconditions that
record the surviving terminal-state and bucket sets before the carry-forwards below are finalized; where
`0042_01` left a different surviving set, **its** set is adopted and the correction recorded.

## ADDED Requirements

### Requirement: The runner's three write points are dispatched through the ordered write sequence

Each of `/ptp:backlog-run`'s three durable writes SHALL be dispatched as **one write group** — one
pre-dispatch snapshot, one journal, one ordered sequence, at most one commit — with its field-level
decisions unchanged, mapped as:

| Write point | Payload stage | Commit stage |
|---|---|---|
| **WRITE 0** — take the epic | `runBaseline` (set) | `status: in-progress` |
| **WRITE 1** — record the link | `changeEpics`, `attributionWarnings` | **none — WRITE 1 writes no `status`** |
| **WRITE 2** — settle the run | `runBaseline` (field-value clear), and on the halt path the appended `notes` line | `status: done` \| `blocked` |

The sequence's creation stages — item creation and the `id` write — SHALL NOT be reached by any of the
three, every one editing an entry that already exists. Each write point SHALL touch **exactly one entry**,
so the sequence's cross-entry ordering clause is never exercised and the backstop refusal against a
multi-entry `status` write is trivially satisfied.

The schema's canonical field order already **orders the planned row for `changeEpics` before the one for
`attributionWarnings`**, and that SHALL be recorded as **confirming** the inherited order rather than as
an exception to it. **It SHALL NOT be stated as dispatching one before the other**: under the field
mapping as `0042_03` landed it both ride the item body, so canonical order orders **rows within one
dispatch** and the two land together. The confirmation is therefore **conditional** — it is the order that
would be right **if** the two were ever placed on separate carriers, in which case a landed `changeEpics`
without its `attributionWarnings` leaves the durable backlog↔change link intact and the entry **gated**,
the reconciliation gate keying on *any* `changeEpics` id whatever its attribution, whereas the reverse
would orphan real change folders from the entry that produced them. No second field-order rule SHALL be
introduced, and no artifact SHALL present that split as a live outcome while the mapping keeps the two on
one carrier.

WRITE 2's `runBaseline` clear SHALL be a **payload** write preceding the commit. WRITE 2 SHALL remain the
**only** runner-side `runBaseline` clear, and the inherited *every settling edit clears `runBaseline`*
enumeration SHALL remain **complete**: the clear happens in the same write **group**, merely not in the
same **dispatch**. The halt path's `notes` append SHALL be an outright-set scalar carrying no pre-write
check.

#### Scenario: The take sets the baseline before it commits

- **WHEN** the runner takes a ready epic
- **THEN** `runBaseline` is dispatched as a payload write and `status: in-progress` is dispatched last, as
  the group's only commit

#### Scenario: The link record plans no commit

- **WHEN** WRITE 1 runs
- **THEN** its journal contains `changeEpics` and `attributionWarnings` and no `status` row at all

### Requirement: A write group that does not complete halts the run without re-dispatch

On any terminal verdict other than `complete`, the runner SHALL **halt**, SHALL perform **no
write-group-level re-dispatch**, and SHALL report the journal in full per the write contract's obligation.
Two independent grounds SHALL be recorded: ambiguity is resolved by re-read and never by retry, and the
halt path's **`notes` append is not idempotent**, so a re-dispatched WRITE 2 would duplicate the line.

**On a WRITE 0 failure other than `unresolved-commit`** the epic SHALL be reported as **not taken** and
`ptp-full` SHALL NOT be invoked. The round SHALL be **consumed**, the counting rule counting epics started.
The run SHALL **halt rather than skip** to the next ready epic, because the transport is a shared resource
so the next epic almost certainly fails identically, and skipping would burn rounds silently and scatter
stranded baselines across several `pending` entries. A `runBaseline` stranded on a `pending` entry SHALL be
described as **inert** — WRITE 0 precedes `ptp-full`, so no work was done — and SHALL be reported as such,
with the statement that the next take overwrites it. It SHALL **not** be treated as a stale entry, SHALL
**not** be gated, and SHALL **not** be flagged, and no stale definition, gate trigger, or flag SHALL be
amended to accommodate it.

**On a WRITE 0 that ends `unresolved-commit`**, per `ptp-backlog-write`'s scoping rule: WRITE 0 **has** a
commit (`status: in-progress`), so this is the one WRITE-0 verdict on which the take may in fact have
landed. The entry's status SHALL be reported as **unknown**, and the report SHALL name **both**
possibilities and assert **neither**. It SHALL NOT state that the entry is `pending`, SHALL NOT describe
the baseline as inert, and SHALL NOT promise that the next take overwrites it — none of which holds on the
`in-progress` branch, where the entry is instead the ordinary stale shape (`in-progress` with its baseline
set) that the runner never takes. The report SHALL direct inspection before any repair or retry. Every
other WRITE-0 rule above is scoped to the five verdicts on which no `status` write can have landed.

`in-progress` with a **null** `runBaseline` SHALL be unreachable from WRITE 0, `status` being dispatched
last and only after `runBaseline` landed — a derivation from the ordering, not an assertion, that holds on
the `unresolved-commit` branch too: an `in-progress` entry there carries its baseline.

**On a WRITE 2 failure other than `unresolved-commit`** the entry SHALL be left `in-progress`, `status`
being the group's last dispatch, and **which** shape results SHALL depend on whether the **body** carrier
write landed. Where it landed, the entry holds a **null** baseline **and the appended `notes` line** — the
residual the write contract accepts, not reconciled, still gated on existing holdings, with every refusal
stating that no diff was possible. Where it did not land, the baseline is **still set and no `notes` line
was appended**, and the entry is an ordinary stale entry with a diff available and no such refusal wording.

**The `notes` line SHALL NOT be reported as an independent variable.** The mapping carries it on the same
body carrier as the baseline clear, so the two land **together**: no report SHALL describe a state in which
the baseline was cleared but the halt line was lost, or the reverse, while the mapping keeps them on one
carrier. Both shapes SHALL be recovered by the inherited
machinery unchanged, the gate firing on the ids WRITE 1 landed first.

**On a WRITE 2 that ends `unresolved-commit`** the entry's status SHALL be reported as **unknown** — the
commit may or may not have landed — and the report SHALL name both possible statuses, SHALL prescribe
**neither** of the two shapes above, and SHALL direct the user to inspect the item before any repair. The
terminal state is still `store-write halt`.

A partial write SHALL never reach `done` **through a half-applied commit**: `status` is the single last
dispatch of its group, so `done` is either fully committed or never written — never partially. This SHALL
be recorded as a check on *recovery never yields `done`* and SHALL add no rule to it. It SHALL NOT be
overstated into a claim that a non-`complete` group cannot have reached `done` at all: under
`unresolved-commit` a fully-applied `done` whose acknowledgement was lost is exactly the unknown case, and
the report SHALL say so rather than assert the entry is not `done`.

#### Scenario: A failed take halts rather than moving on

- **WHEN** WRITE 0's write group returns a non-`complete` verdict
- **THEN** the epic is not taken, `ptp-full` is not invoked, the round is consumed, the run halts, and no
  further ready epic is attempted

#### Scenario: A stranded take baseline is named and explained

- **WHEN** WRITE 0's baseline landed and its commit did not
- **THEN** the report names the stranded `runBaseline` on the `pending` entry, states that it is inert, and
  states that the next take overwrites it

#### Scenario: An unresolved take commit asserts no shape

- **WHEN** WRITE 0's write group ends `unresolved-commit`
- **THEN** the report states the entry's status is unknown, names both possibilities (`pending` with an
  inert baseline, or `in-progress` with its baseline set), asserts neither, and directs inspection before
  any repair or retry

#### Scenario: A failed settle reports which shape resulted

- **WHEN** WRITE 2's write group ends in a non-`complete` verdict other than `unresolved-commit`
- **THEN** the report states the entry is `in-progress` and states whether the body write landed, so
  the user knows whether a diff is available

#### Scenario: An unresolved settle commit asserts no shape

- **WHEN** WRITE 2's write group ends `unresolved-commit`
- **THEN** the report states the entry's status is unknown, names both possibilities, prescribes neither
  residual shape, and directs inspection before any repair

### Requirement: A partial WRITE 1 halts before WRITE 2 and leaves the entry exactly as it is

When WRITE 1's terminal verdict is not `complete`, the runner SHALL **HALT** and SHALL **NOT** dispatch
WRITE 2. WRITE 1 dispatches no `status` write, so the runner **commits no transition** and the entry is
left at the status its snapshot observed — `in-progress` — with `runBaseline` **still set**.

**That SHALL be phrased as what the operation knows, exactly as every other failed-group report in this
slice is.** WRITE 1 plans no `status` row, so no pre-write check reads `status` at this write point and the
check is in any case a detector and not a lock: the runner SHALL state that **it** committed no transition
and that the snapshot observed `in-progress`, and SHALL NOT assert that the entry is **certainly** still
`in-progress`, a concurrent hand edit being able to have moved the card. Where the halt was itself a
`status`-adjacent pre-write-check difference on any planned row, the **actual** observed value SHALL be
printed.

The reason SHALL be recorded: that state **is** the stale-entry definition, so the entire inherited
recovery contract applies with **no new machinery**. WRITE 1 has **no commit stage** — `status`
deliberately stays `in-progress` — so the status-commit invariant has nothing to defend at this write
point, which is what makes this the one genuinely new crash shape.

**Under the field mapping as `0042_03` landed it, WRITE 1 is ONE carrier write.** `changeEpics` and
`attributionWarnings` share the item body, so they land together or not at all: WRITE 1's journal carries
two rows and one dispatch, and the two-case split below is **unreachable through that carrier**. It SHALL
be stated as **conditional** — the rule that applies if the two are ever separately dispatchable — and no
report SHALL present the lost-warning residual as a live outcome while the mapping keeps them together.

**Where they are separately dispatchable, which dispatch failed SHALL decide what the report says**, and
the two cases SHALL NOT be conflated:

- **`changeEpics` (the first dispatch) failed** — the entry holds no id and no warning from this attempt.
  There is **no residual**: nothing was skipped, because no warning was ever recorded, and reconciliation
  recovers every diff prefix as it does for any stale entry. The report SHALL state that **no durable link
  landed this attempt** and SHALL NOT report a lost-warning residual.
- **`attributionWarnings` failed after `changeEpics` landed** — the entry holds the durable link without
  its warnings. Reconciliation **skips** a recovered prefix already present in `attributionWarnings`, so
  with that write lost the skip does not happen and the prefix is appended to `changeEpics` as
  `folder-diff-unconfirmed`: **a lost warning reappears later as a provisional claim** rather than as a
  warning. It SHALL be stated as a residual, not as an acceptable equivalence; the mitigation SHALL be
  named — the id is provisional and `disown` drops exactly the provisional ids — and the halt report SHALL
  name the prefixes the failed warning write was carrying.

The halt SHALL be reported rather than left to be discovered: leaving the baseline set means the entry
presents exactly as a healthy in-flight run does, and **no sentence SHALL assert that the store can tell**
the two apart. The halting invocation's report SHALL name the shape it is deliberately leaving and **which
clause** will surface it to a resuming invocation.

#### Scenario: A partial link record leaves a recoverable stale entry

- **WHEN** WRITE 1's write group does not complete
- **THEN** WRITE 2 is not dispatched, the entry is left `in-progress` with `runBaseline` set, and the
  report names that shape and the clause that will surface it

#### Scenario: A shared carrier makes the two cases one

- **WHEN** the field mapping carries `changeEpics` and `attributionWarnings` on the same body carrier and
  WRITE 1's carrier write fails
- **THEN** both rows share that outcome, the report states that no durable link landed this attempt, and no
  lost-warning residual is reported

#### Scenario: A lost warning is named as a residual

- **WHEN** the two are separately dispatchable, `changeEpics` landed, and the `attributionWarnings`
  dispatch did not
- **THEN** the report names the prefixes that write was carrying and states that they will later reappear
  as `folder-diff-unconfirmed` ids which `disown` would drop

#### Scenario: A lost link is not reported as a residual

- **WHEN** the `changeEpics` dispatch itself failed
- **THEN** the report states that no durable link landed this attempt and reports no lost-warning residual

### Requirement: `store-write halt` is a loop-terminal state ranked above `halted`

A store write group returning a non-`complete` verdict SHALL be classified as the loop-terminal state
**`store-write halt`**, parameterized by which write group failed, and SHALL be placed at **rung 0** of the
terminal-state ladder — **above `halted`**.

The ranking SHALL be justified rather than asserted: on a non-converged epic whose WRITE 2 then fails, both
conditions hold, but the `halted` bucket row asserts the entry's status is **`blocked`** and it is not — it
is still `in-progress` — so reporting `halted` would be **false**. `store-write halt`'s report SHALL
therefore **also name the non-convergence** WRITE 2 was recording, so the information is reported under the
honest label rather than lost.

It SHALL be **one** state rather than three, the differences being carried by the report, which SHALL state
per failed write group:

| Failed group | The report SHALL also state |
|---|---|
| **WRITE 0** | the epic was **not taken** and `ptp-full` was **not invoked**; whether a `runBaseline` was stranded on a **`pending`** entry; and that the stranded value is **inert** and the next take overwrites it — **except on `unresolved-commit`**, where the entry's status is **unknown**, both possibilities are named and neither asserted, no inertness and no next-take promise is made, and inspection is directed before any repair |
| **WRITE 1** | the entry is left **`in-progress` with `runBaseline` set**, deliberately, and WRITE 2 was **not dispatched**; **which dispatch failed**, and therefore whether a durable link landed at all; on a failed `attributionWarnings` dispatch, the prefixes it was carrying and the residual; that a resuming `/ptp:backlog-run` cannot take the entry and will report it as un-reconciled, **naming which clause** will do so; and `/ptp:backlog-edit` as the repair |
| **WRITE 2** | the epic's convergence verdict that WRITE 2 was recording; the entry's actual status — or that it is **unknown**, under `unresolved-commit`; **which of the two shapes resulted**, the `notes` line's presence following from that shape rather than being reported as an independent fact; and, for the null-baseline shape, the settling-edit report obligation in full |

This report content SHALL be **additional to** the write contract's journal obligation and SHALL never
replace it. It SHALL belong to `/ptp:backlog-run` alone: `store-write halt` is a **loop**-terminal state
and `/ptp:backlog-continue` classifies none, so that command's failed-write report is its own capability's
and SHALL NOT appear here.

The **remaining-ready count** for this state SHALL be the last successfully validated read, adjusted only
by status changes the journal confirms were **committed** — none from the failed group, `status` being its
last dispatch, but a **prior completed** group's does count — labelled **stale** and never `unavailable`.

#### Scenario: A failed settle on a non-converged epic is not reported as `halted`

- **WHEN** an epic's `/ptp:full` did not converge and its WRITE 2 write group then fails
- **THEN** the terminal state is `store-write halt`, the entry's status is reported as `in-progress`, and
  the report also names the non-convergence WRITE 2 was recording

#### Scenario: The failed group determines the report content

- **WHEN** the terminal state is `store-write halt`
- **THEN** the report identifies which of WRITE 0, WRITE 1, or WRITE 2 failed and carries that group's
  required content

### Requirement: `take-failed` is a fourth backlog-level bucket

An epic whose take write group did not complete SHALL be classified into a fourth backlog-level bucket,
**`take-failed`**, **at most one** per invocation, and
**mutually exclusive with `halted`** — a take failure halts before `ptp-full` runs, so no epic can both
fail its take and fail to converge in one invocation.

Its entry-status cell SHALL be **unchanged by this runner** — normally `pending`; the entry's **actual**
status wherever the take halted on a `status` pre-write-check difference; and **unknown** where the take
ended `unresolved-commit`, in which case the row SHALL name both possibilities and assert neither, the
take's commit being `in-progress` and possibly landed. No nominal value SHALL be printed as fact.

Its need SHALL be justified against the three existing buckets: not **`processed`**, the epic's
`/ptp:full` never having run; not **`halted`**, whose row asserts the entry is `blocked` while this entry
is `pending`; and not **`never-started`**, a write having **been attempted** and possibly landed a
baseline, so "never reached" would be false.

Like `never-started`, a `take-failed` row SHALL have **no per-slice three-bucket output to nest** and SHALL
say so under its own label rather than fabricating buckets.

A **WRITE-1 or WRITE-2** failure SHALL keep the epic in the **`halted`** bucket, with the entry's
**actual** status printed instead of the bucket's nominal `blocked`, and the `halted` bucket's **meaning**
SHALL widen to cover an epic whose post-`ptp-full` write group failed **whether or not its `/ptp:full`
converged**. Such a row SHALL print the convergence verdict, so a converged epic is never hidden behind a
halt label.

#### Scenario: A failed take gets its own bucket

- **WHEN** WRITE 0's write group does not complete
- **THEN** the epic appears in the `take-failed` bucket with entry status `pending`, and no fabricated
  three-bucket per-slice report is shown for it

#### Scenario: A converged epic with a failed settle is not hidden

- **WHEN** an epic's `/ptp:full` converged and its WRITE 2 write group failed
- **THEN** the epic appears in the `halted` bucket with its actual status printed and its convergence
  verdict shown

### Requirement: Every terminal report names entries left `in-progress` that the invocation did not take

On **every** terminal state, `/ptp:backlog-run`'s terminal report SHALL name any entry left `in-progress`
that the invocation did not take, as **un-reconciled**, pointing at `/ptp:backlog-edit`, and SHALL
**distinguish the baseline-set shape from the null-baseline shape** rather than collapsing them, only the
former having a diff available.

The need SHALL be recorded: the pre-existing report clauses fire only when the lingering entry **blocks**
the remaining work or **is** the remaining work, and the bucket contract places a pre-existing
`in-progress` entry **outside** the buckets — so a resuming run with unrelated ready epics that exits on
**rounds exhausted** would otherwise reach none of them.

This SHALL be a **report obligation and nothing else**: it SHALL add no field, no state, no bucket, no
disposition, no gate trigger, and no ready-set rule. The wording SHALL keep the inherited conditional
register and SHALL NOT assert that a crash occurred.

#### Scenario: A lingering entry is named even on a clean rounds-exhausted exit

- **WHEN** a run works unrelated ready epics, consumes its round cap, and a previously-halted entry is
  still `in-progress`
- **THEN** the terminal report names that entry as un-reconciled and points at `/ptp:backlog-edit`

#### Scenario: The two lingering shapes are distinguished

- **WHEN** the report names a lingering `in-progress` entry
- **THEN** it states whether the entry's `runBaseline` is set or null, so the user knows whether a
  reconciliation diff is available

### Requirement: Fan-out across backlog epics is additionally forbidden by the shared store

`/ptp:backlog-run` SHALL NOT fan out across backlog epics, and the prohibition SHALL carry a **second,
independent ground** alongside the shared-source one: every concurrent epic would write **the same board**,
with no locking and with the pre-write check explicitly not a lock.

The prohibition SHALL be unchanged in scope. It SHALL apply at the **backlog-epic level only**, and no
artifact SHALL misread "no fan-out" as disabling `parallel.mode` **inside** one epic, which the runner
resolves once and passes into each `ptp-full` invocation unchanged.

#### Scenario: The shared store is a ground of its own

- **WHEN** a reader asks why backlog epics cannot run concurrently
- **THEN** both grounds are stated — shared source, and the shared board written with no locking — and
  per-epic `parallel.mode` is confirmed unaffected

## MODIFIED Requirements

### Requirement: Outer-session preconditions run in a fixed order with one branch guard

`/ptp:backlog-run` SHALL run its preconditions in exactly this order, all in the outer session:

1. **Resolve `codex.mode` once** per the `ptp-codex-mode` skill. Under `required`, run `codex --version`;
   if it is missing, **STOP** with the install-or-change-mode message, performing no work and writing
   nothing. Under `auto` or `off`, proceed.

   This up-front resolution is a **fail-fast gate, not a hand-off**. `ptp-full` declares only
   `big-change-id-or-request`, `fast`, and `parallel` as inputs and resolves `codex.mode` **itself**, per
   the same skill, and this capability may not modify `ptp-full`. The runner SHALL therefore **not** claim
   to pass a pre-resolved mode into `ptp-full`. Each epic re-resolves the mode from the same layered
   config, which is idempotent.

   The safety property is unchanged: a `required` mode with no `codex` on PATH aborts **before** the branch
   guard and before any entry is marked `in-progress`, so an environment failure can never mark a real
   backlog entry `blocked`.
2. **Parse and strip `rounds:`**, then apply the residual-argument refusal.
3. **Resolve the backlog configuration and evaluate the capability preflight verdict.** A verdict that
   permits only reads SHALL **STOP** the runner, whose first act on a taken epic is a write — stating this
   converts a mysterious take failure into a clear precondition STOP — and a verdict reporting the store
   unusable or misconfigured SHALL **STOP** naming the cause and, where applicable, what is missing,
   having written nothing. The verdict SHALL be resolved **once per invocation, never per epic**, the same
   discipline as the branch guard and the `parallel` posture; a store degrading mid-run SHALL surface as a
   write failure or a store-defect halt, never as a re-preflight.
4. **Resolve the `parallel` posture once** — read `parallel.mode` from layered ptp config, accepting **no**
   `parallel:` token of its own, and hold the resulting `on`/`off` value fixed for the whole invocation.
   One resolution per run, never one per epic; this same value is supplied to every inline `ptp-full`
   invocation as that skill's declared `parallel` input. This step aborts nothing, so its position after
   the refusals is immaterial to safety and is fixed here only so that two implementations cannot order it
   differently.
5. **Run the `ptp-branch-guard` preamble exactly once**, for the whole run, per that skill. Every epic in
   the invocation runs on that one feature branch. The runner SHALL NOT re-run the guard per epic and SHALL
   NOT cut a branch per epic.

**All three aborting preconditions — steps 1, 2, and 3 — SHALL precede the branch guard**, so no invalid
invocation and no unusable store causes a branch to be cut. Every artifact that counts the aborting
preconditions SHALL count **three**.

The placement of step 3 SHALL be recorded as derived: pure-argument refusals cost nothing and must precede
any act that touches the outside world, and the preflight is the first such act.

#### Scenario: A missing required Codex never touches the backlog store

- **WHEN** `codex.mode` resolves to `required` and `codex --version` fails
- **THEN** the command STOPs before the branch guard, marks no entry `in-progress`, and writes nothing to
  the backlog store

#### Scenario: An unusable store aborts before a branch is cut

- **WHEN** the capability preflight reports the store unusable, misconfigured, or read-only
- **THEN** the command STOPs before the branch guard, naming the cause, having written nothing

#### Scenario: One guard for the whole run

- **WHEN** an invocation processes several epics
- **THEN** the branch guard ran exactly once, before the first epic, and every epic landed on that same
  feature branch

### Requirement: The ready set is recomputed after every epic

The runner SHALL **re-read and re-validate** the backlog store and **recompute** the ready set and order
**before every iteration** of the loop — not once up front. The runner SHALL NOT carry an in-memory model
of the backlog across iterations.

Recomputation is load-bearing for two reasons that survive independently of any ordering rule: the entry
just settled must leave the ready set, and a **mid-run hand edit on a shared board** — a card dragged, a
card added — must be picked up. **No caching SHALL be introduced**: a mid-run hand edit is *more* likely on
a board, where adding or moving a card is one click, than in a file, which is precisely what re-reading
exists to catch.

A validation defect found on a mid-run re-read SHALL halt the run and report every epic processed so far.

**Cost SHALL be reported, not capped.** Each recomputation is a full read through the read path, so the
terminal report SHALL state the number of store reads performed. No ceiling refusal SHALL be added.

**The detection guarantee SHALL be scoped to edits present at the mandated re-read, and the window SHALL
be stated at its true width.** The IO model has no locking, so an edit arriving after an iteration's
re-read and before the runner's next write is not guaranteed to be detected. Re-reading every iteration
shrinks that window to **a single iteration plus the duration of a write group** — a group being many
round trips rather than one write — and the pre-write check narrows it further for the merge-written
collections and `status` while **closing it for nothing**. No artifact SHALL claim that every mid-run hand
edit is caught, and none SHALL state the window as a single iteration alone.

#### Scenario: A mid-run hand edit is caught

- **WHEN** the store is hand-edited into a defect between epics and the edit is present at the next
  iteration's mandated re-read
- **THEN** the next recomputation's re-validation halts the run and reports the epics already processed

#### Scenario: The report states the read cost

- **WHEN** an invocation processes several epics
- **THEN** the terminal report states the number of store reads performed

### Requirement: Per-epic execution uses a two-write status write-back protocol

For each epic the runner takes, it SHALL perform these durable **write groups** to the backlog store, in
this order. The protocol's name counts the **two groups that follow the take** — WRITE 1 and WRITE 2.
WRITE 0 is the take itself, and no wording here licenses coalescing it with either of them. Each of the
three is **one write group** — a payload stage followed by at most one commit write — and SHALL NOT be
described as a single durable write.

**WRITE 0 — take the epic.** Set `status` to `in-progress` **and** store `runBaseline` in the **same write
group**, `runBaseline` dispatched as a payload write and `in-progress` as the commit, **before**
`/ptp:full` is invoked. A session killed after this point is therefore reconcilable.

`runBaseline` holds the 4-digit change-prefix snapshot **as the store contract defines it**. This
capability SHALL NOT define, restate, or vary that membership rule. There SHALL be exactly **one** such
definition, and it SHALL be the same one `/ptp:backlog-edit`'s reconciliation uses when it computes
`recovered = current \ runBaseline`: a diff between two differently defined sets is meaningless, and a
baseline narrower than the set it is later diffed against would sweep unrelated change prefixes into a
crashed entry. The runner's own corroborating after-snapshot SHALL use that identical definition too.

**Invoke the `ptp-full` skill inline** with exactly that skill's three declared inputs and no others: the
epic's `description` passed **verbatim** as `big-change-id-or-request`, `fast = false`, and the resolved
`parallel` posture. `codex.mode` is **not** among them.

**WRITE 1 — record the link.** Persist `changeEpics` and `attributionWarnings` while the status **stays**
`in-progress` and `runBaseline` **stays** set. This SHALL be a separate durable write group and SHALL NOT
be coalesced into WRITE 2: a crash between `/ptp:full` returning and the status write would otherwise lose
the link and orphan real change folders from the entry that produced them. `changeEpics` SHALL be recorded
on **every** epic, converged or not.

WRITE 1 SHALL **merge into** the entry's existing `changeEpics` and `attributionWarnings` rather than
replacing them, an epic re-taken after a `blocked` → `pending` reset still carrying the prior attempt's
ids. The runner SHALL NOT drop, prune, or relabel an id it did not itself add in this attempt. Ids SHALL
remain unique within `changeEpics`. An id already present SHALL keep its stored attribution, with exactly
one exception: a `folder-diff-unconfirmed` id that **this attempt's** report names SHALL be raised to
`terminal-report`. A `user-confirmed-reconciliation` attribution SHALL **never** be overwritten. The runner
therefore only ever raises provenance, never lowers it.

**WRITE 2 — persist the terminal status.** On convergence, set `status` to `done` and clear `runBaseline`.
On non-convergence, set `status` to `blocked`, record the terminal state, clear `runBaseline`, and **halt
the run**. Those describe what WRITE 2 **dispatches**; what the entry ends up holding when the group does
not complete is governed by the write contract's verdicts and is not asserted here. In both cases the `runBaseline` clear SHALL be dispatched as a **payload write before** the
`status` commit.

WRITE 2 SHALL be the **only** point at which **the runner** clears `runBaseline`. The other clears belong
to `/ptp:backlog-edit` and SHALL be cited in full rather than narrowed: **every** edit that settles a stale
`in-progress` entry clears the baseline in the same write group — any disposition, the **ungated reset** of
the availability table's first row, and a **cancellation**. Two of those three carry no disposition at all,
so the runner SHALL NOT describe the disposition edit as the sole other clear. Between them the two writers
exhaust the clear set, which is what lets a lingering `runBaseline` mean an un-reconciled run rather than a
merely failed one.

That invariant SHALL be worded conditionally: a lingering `runBaseline` means an un-reconciled **crashed**
run **only if no backlog run is currently live**. It SHALL NOT be stated as an unconditional proof of a
crash, and this capability in particular must not overstate it, because **this runner is precisely what
produces the indistinguishable live state**: WRITE 0's group sets `runBaseline` then `in-progress` before
the epic's work begins, so between WRITE 0 and WRITE 2 a healthy in-flight run presents the same observable
state as a crashed one, and there is no multi-writer locking with which to tell them apart.

The runner SHALL record a halt's terminal state by **appending** a single line to the entry's `notes`
field, never replacing existing content, and SHALL write `notes` nowhere else. That append SHALL be a
payload write dispatched before the commit, and SHALL be noted as **not idempotent**, which is one of the
two grounds forbidding a write-group re-dispatch.

The runner SHALL perform only the three rows that the status transition table assigns to
`/ptp:backlog-run`, SHALL cite that table rather than restate it, and SHALL introduce no transition rule of
its own. It SHALL never reset an entry, never revive a `cancelled` entry, never retry a `blocked` entry,
never disposition an `attributionWarnings` entry, and never write the `user-confirmed-reconciliation`
attribution.

#### Scenario: The epic is marked in-progress before any work starts

- **WHEN** the runner takes a ready epic
- **THEN** `runBaseline` and then `status: in-progress` are persisted in one write group **before** the
  `ptp-full` invocation begins

#### Scenario: A non-converged epic still keeps its change ids

- **WHEN** an epic's `/ptp:full` minted change folders but did not converge
- **THEN** WRITE 1's group records those ids in `changeEpics` while the status is still `in-progress`, and
  WRITE 2's group then sets `blocked`

#### Scenario: A crash between the two groups leaves a reconcilable entry

- **WHEN** the session is killed after WRITE 1 and before WRITE 2
- **THEN** the entry is left `in-progress` with `runBaseline` still set and `changeEpics` populated — the
  shape the reconciliation gate reads

### Requirement: Non-convergence halts the whole run

The convergence decision SHALL be mechanical, never a judgment call:

- **converged** — **every** slice of the epic's `/ptp:full` landed in `ptp-full-apply`'s `processed`
  bucket;
- **not converged** — anything else: any slice in `applied (review pending)`, any slice in
  `never-started`, a plan-convergence STOP that never entered the apply phase, or an empty, absent, or
  mixed report.

The slice-to-epic collapse SHALL be **all-or-nothing**. A non-converged epic SHALL **halt the whole run**:
no further epic is taken, no ready set is recomputed, and the terminal report is emitted. Applying the next
epic on top of unreviewed code is the hazard this gate exists to prevent.

**The epic SHALL be marked `blocked` exactly when WRITE 2's write group completes.** Where that group ends
in a verdict that is neither `complete` nor `unresolved-commit`, the entry is left `in-progress` and the
invocation classifies as **`store-write halt`**
instead — the halt itself, the convergence decision, and the all-or-nothing collapse being unchanged. Where
that group ends **`unresolved-commit`**, the invocation likewise classifies as `store-write halt` but the
entry's status SHALL be reported as **unknown**: the `blocked` commit may or may not have landed, and no
artifact SHALL assert either. No
artifact SHALL state unconditionally that a non-converged epic is marked `blocked`.

#### Scenario: A partially-reviewed epic halts the run

- **WHEN** an epic's `/ptp:full` leaves one slice in `applied (review pending)` while the rest are
  `processed` and WRITE 2's group completes
- **THEN** the epic is marked `blocked`, its change ids are still recorded, the run halts, and no later
  epic is started

#### Scenario: A non-converged epic whose settle fails is not marked blocked

- **WHEN** an epic does not converge and WRITE 2's write group ends in a verdict that is neither `complete`
  nor `unresolved-commit`
- **THEN** the entry is still `in-progress`, the terminal state is `store-write halt`, and the report names
  the non-convergence WRITE 2 was recording

#### Scenario: A non-converged epic whose settle is unresolved asserts no status

- **WHEN** an epic does not converge and WRITE 2's write group ends `unresolved-commit`
- **THEN** the terminal state is `store-write halt`, the report names the non-convergence WRITE 2 was
  recording, and the entry's status is reported as unknown with both possibilities named and neither
  asserted

### Requirement: The `rounds:{count}` per-invocation token

`/ptp:backlog-run` SHALL accept an optional `rounds:{count}` per-invocation token whose grammar,
detect-then-validate recognition, lowercase-prefix-only candidacy, at-most-one-candidate rule,
recognized-but-invalid refusal, and outer-session strip-before-use ordering are defined **by reference** to
`ptp-run-at-model`'s `fast:` switch section and SHALL NOT be restated.

Four deltas from `fast:` SHALL apply, and no fifth: the body is a **positive integer ≥ 1**, valid iff it
matches `^[0-9]+$` with an integer value of at least 1, leading zeros accepted; **absent resolves to the
default 5**; the token **persists nothing**, no configuration parameter existing for it; and **one round is
one backlog epic** run through `/ptp:full`.

**A round counts an epic the invocation *started*, and an epic whose take write group returned any verdict
other than `complete` counts as started — including `refused`, where nothing was dispatched at all.**
Otherwise a take write would report zero rounds consumed while having possibly landed a `runBaseline` on
the board, and a take **refused** at its first planned row — reachable, the take's first row being the
pre-write-checked `runBaseline` — would consume no round while the run has already halted on it. The
counting rule SHALL be keyed on the **verdict**, never on whether anything was dispatched, so that every
non-`complete` take falls inside it. No artifact SHALL state the counting rule in a way that leaves an
attempted-but-incomplete take, dispatched or not, outside it.

This capability SHALL register **no configuration parameter**; `rounds:` is token-only.

#### Scenario: An invalid body refuses rather than falling back

- **WHEN** `rounds:0`, `rounds:-1`, or `rounds:abc` is supplied
- **THEN** the command refuses, and no invalid body falls through to the default

#### Scenario: A failed take still consumes its round

- **WHEN** an epic's take write group is dispatched and does not complete
- **THEN** the report counts that epic as a consumed round and classifies it into the `take-failed` bucket

### Requirement: Loop-terminal states are classified and reported distinctly

The runner SHALL classify every loop-terminal outcome into exactly one state and SHALL report it
distinctly. It SHALL never end as a silent no-op.

The states are not independent predicates evaluated together; they are read off the **one** way the run
reached its end — a loop exit, **or** a run-start ready set that was already empty, which reaches the same
classification without the loop ever iterating. The ladder:

0. If a store write group returned a non-`complete` verdict, the terminal state is **`store-write halt`**.
   It is evaluated **first**, above `halted`, because on a non-converged epic whose WRITE 2 then fails both
   conditions hold while the `halted` bucket row asserts the entry is `blocked` and it is not — it is still
   `in-progress` — so reporting `halted` would be false.
1. Otherwise, if an epic's `/ptp:full` did not converge, the loop exits **immediately** and the terminal
   state is **`halted`**. The round cap and the ready set are not consulted, so a `rounds:1` invocation
   whose single epic failed is `halted`, **not** rounds exhausted, and a halt that leaves no `pending`
   entries is `halted`, **not** under-supply.
2. Otherwise, if the round cap was consumed, the terminal state is **rounds exhausted**.
3. Otherwise, if a mid-run re-read failed validation, the terminal state is **`store-defect halt`**.
4. Otherwise the loop exited on an empty recomputed ready set, and the empty-ready-set state applies.

**Rungs 0 and 3 SHALL be disjoint by trigger, not merely ordered, because a write group's own pre-dispatch
snapshot is also a mid-run re-read.** The two are separated by **what the read did**, not by which read it
was: a read that **could not be completed** yields the write contract's `refused` verdict and therefore
rung 0, whereas a read that **completed and whose document failed validation** is a **store defect** and
yields rung 3 — wherever it was taken, a write group's snapshot included. A validation defect SHALL NOT be
reported as a write failure, which would name the transport for a defect in the data; and an incompletable
read SHALL NOT be reported as a store defect, which would assert a defect nobody observed. Where a write
group's snapshot fails validation the group dispatches nothing, so no journal row is dispatched and the
report carries the defect exactly as the pre-loop gate would, plus every epic already processed.

**`halted` no longer has an unqualified "full stop" priority**: rung 0 outranks it, and every artifact that
states the ladder SHALL state rung 0 first.

**The state formerly named `file-defect halt` SHALL be named `store-defect halt`.** There is no file; the
rung, its trigger — a **mid-run** re-read that fails validation — and its position are unchanged, and every
artifact SHALL print the literal `store-defect halt`, so that two implementations cannot print different
words for one rung. It remains a loop-terminal outcome and not a pre-loop STOP only: the load-and-validate
gate runs at run start **and** at every mid-run re-read, so the same defect can end an invocation that has
already processed epics, and when it fires mid-loop it SHALL name the defect exactly as the pre-loop STOP
would **plus** every epic already processed.

**Every artifact that enumerates the loop-terminal states SHALL enumerate the same set**, `store-write
halt` included, and no artifact SHALL assert a closed count that omits it — the skill body, its YAML
frontmatter `description`, the command file, and this specification alike.

#### Scenario: A store-write failure outranks a non-convergence halt

- **WHEN** an epic does not converge and its settle write group then fails
- **THEN** the terminal state reported is `store-write halt`, not `halted`

#### Scenario: The mid-run defect state is named for the store

- **WHEN** a mid-run re-read fails validation
- **THEN** the terminal state is reported as `store-defect halt`, with the defect named and every epic
  already processed listed

#### Scenario: No artifact asserts a stale closed count

- **WHEN** the skill, its frontmatter, the command file, and this specification are compared
- **THEN** all four enumerate the same loop-terminal state set, `store-write halt` among them

### Requirement: The terminal report uses backlog-level buckets with per-slice reports nested verbatim

The terminal report SHALL classify the backlog epics this invocation processed, halted on, failed to take,
or could have reached into these buckets:

| Backlog-level bucket | Meaning | Entry status |
|---|---|---|
| `processed` | the epic's `/ptp:full` converged end to end and its settle write group completed | `done` |
| `halted` | the epic whose `/ptp:full` did not converge, **or** whose post-`ptp-full` write group did not complete whether or not it converged, and which stopped the run (at most one per invocation) | `blocked` when the settle group completed; otherwise the entry's **actual** status, printed in place of the nominal value |
| `take-failed` | the epic whose take write group did not complete (at most one per invocation, mutually exclusive with `halted`) | **unchanged by this runner** — normally `pending`; the entry's **actual** status wherever the take halted on a `status` pre-write-check difference; and **unknown, with both possibilities named and neither asserted**, where the take ended `unresolved-commit` |
| `never-started` | ready or pending epics the invocation never reached (rounds exhausted, or the halt) | unchanged `pending` |

Entries that were already `done`, `cancelled`, or `blocked` before the invocation began are **outside** the
buckets. A pre-existing `in-progress` entry is likewise outside them and is instead named by the
un-reconciled listing requirement.

`ptp-full-apply`'s per-slice bucket `applied (review pending)` SHALL **not** be reused as a backlog-level
bucket: it is a per-slice state with no epic-level meaning.

Each `processed` or `halted` epic's own `/ptp:full` output SHALL be preserved **verbatim and nested
underneath** that epic's backlog row **when that output exists**, keeping the three per-slice buckets and
their resume hints unrenamed and unreinterpreted.

**An absent or empty report is itself a halt cause, so the nesting SHALL be conditional.** Such a row SHALL
NOT fabricate empty buckets and SHALL instead be labelled: **absent entirely** → "no `/ptp:full` terminal
report was produced", carrying the `changeEpics` ids WRITE 1 recorded plus the attribution-unconfirmed
flag; **empty** → "`/ptp:full` reported no slices", carrying the recorded `attributionWarnings` prefixes,
with no attribution-unconfirmed flag and no `changeEpics` id contributed by this attempt. A
**plan-convergence STOP** is a further row with no three-bucket report and is not an empty one: it SHALL be
labelled "stopped at plan convergence — the apply phase was never entered" and SHALL nest `/ptp:full`'s own
plan-convergence STOP report verbatim with its resume pointers.

A **`never-started`** epic ran no `/ptp:full` and SHALL carry only the entry id, its title, and the reason
it was never reached. A **`take-failed`** epic likewise ran none, and its row SHALL say so under its own
label, carrying the entry id, its title, and the fact that the take write group did not complete — neither
row SHALL fabricate an empty three-bucket report.

**No bucket row SHALL assert a status the runner does not know.** Every row's entry-status cell states what
**this invocation** did — it committed no transition on a failed group — and SHALL print the entry's
**actual** status wherever the nominal value may no longer hold, the pre-write check being a detector and
not a lock. This applies to the `halted` row's nominal `blocked` and to the `take-failed` row's nominal
`pending` alike; the discipline is the write contract's and is applied here rather than restated.

The report SHALL also carry: the terminal state, the effective and consumed round counts, the branch name,
the remaining-ready count, the **number of store reads performed**, every `attributionWarnings` prefix
recorded during the run, every entry flagged attribution-unconfirmed, every entry left `in-progress` that
the invocation did not take, a restatement that nothing was committed or archived, and the next-step
pointers.

**The remaining-ready count SHALL be defined against the last successfully validated read** and SHALL be
labelled as such, never recomputed at report time. A **non-convergence halt** takes that read less the epic
just halted. A **rounds-exhausted** exit takes that read, applies the runner's own settle status change to
it, and recomputes over that snapshot. A **`store-defect halt`** takes the count from the last read that
validated, marked **stale** with the defect named, and the `never-started` rows take that same basis and
are likewise marked stale rather than omitted. A **`store-write halt`** takes that read adjusted only by
status changes the journal confirms were **committed**, marked stale. The empty-ready-set exit needs no
correction, exiting at the top of an iteration on a fresh read. The count SHALL never be `unavailable`, a
validated read always existing, and SHALL never be presented as current when it was not computed from the
store as it stands at report time.

A partial run SHALL never be presented as success.

#### Scenario: A failed take is bucketed distinctly

- **WHEN** an epic's take write group does not complete
- **THEN** it appears in `take-failed` with entry status `pending`, and not in `halted` or `never-started`

#### Scenario: A halted row prints the entry's actual status when the settle failed

- **WHEN** an epic's post-`ptp-full` write group did not complete
- **THEN** its `halted` row prints the entry's actual status rather than the nominal `blocked`, and prints
  the convergence verdict

#### Scenario: The two vocabularies stay distinct

- **WHEN** the report is emitted
- **THEN** the backlog-level buckets are `processed` / `halted` / `take-failed` / `never-started`, and
  `applied (review pending)` appears only inside an epic's nested per-slice report

### Requirement: The pre-run blast-radius announcement

Before the first epic runs, and after the ready set is computed, `/ptp:backlog-run` SHALL emit an
announcement stating:

1. the effective round cap and its source (the default, or the `rounds:` token),
2. the feature branch every epic will land on,
3. the projected epic list — the currently-ready epics in order, up to the cap — explicitly labelled a
   **projection**, because recomputation may change what is ready,
4. that all of this **code** lands on that **one** branch, **uncommitted and unarchived**, and that the
   command never commits, pushes, merges, archives, or deploys,
5. what the user must do afterwards: review the branch, run `/ptp:archive <id>` per fully-processed slice,
   and ship manually,
6. that **backlog status writes are not covered by item 4**: they land on a **shared board, immediately,
   outside git, visible to the whole team**, and are **not undone by discarding the feature branch**.

Item 6 SHALL be stated because item 4 is true of the **code** and false of the **backlog**, and leaving the
difference unstated would let a user believe a discarded branch undoes the run entirely.

The announcement is an **announcement, not a confirmation gate**: the run proceeds without waiting for user
input, because the scope is already bounded twice — by the round cap and by the store's own ready set.

#### Scenario: The board consequence is announced before it happens

- **WHEN** an invocation is about to process five epics
- **THEN** the announcement names the branch, states that five epics of uncommitted and unarchived code
  will land on it, and states that the backlog status writes land immediately on a shared board and are not
  undone by discarding the branch
