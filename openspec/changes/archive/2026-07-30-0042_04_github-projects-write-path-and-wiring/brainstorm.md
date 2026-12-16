# Brainstorm — 0042_04_github-projects-write-path-and-wiring

Slice 4 of 4 in epic 0042, which moves ptp's epic backlog from `openspec/backlog.json` to a GitHub
Project as the **only** store. This slice owns the **write path** and the **wiring** of every writer
that consumes it, and it closes the epic.

Two questions this document exists to settle, and it settles both:

1. **The `runBaseline`-clear dispatch order.** Several published requirements say a settling edit
   clears `runBaseline` "in the same write" as the settling `status` transition. On this store there
   is no same write. Neither order is free. § 3 makes the call, derives it, names the residual it
   accepts, and gives the detection rule and the report obligation that surface it.
2. **The partial-failure reporting shape** — what a writer must say when a write group lands
   halfway. § 4.

Everything else in scope is inherited from two preserved, fully-reviewed design documents and is
recorded here only where this slice's model changes it.

---

## Assumptions

This slice was planned autonomously, alongside its three siblings. No clarifying question was asked;
every judgment call is recorded here instead.

- **A1 — 0042_01 removed the two starvation terminal states.** Both `blocked-predecessor starvation`
  and `structural starvation` are defined over *unmet `dependsOn` edges*, and 0042_01 deleted the
  dependency fields and the topological ready set, so neither condition has a referent any more.
  This slice therefore assumes the loop-terminal set it inherits is **four** — rounds exhausted,
  under-supply, halted, store-defect halt — and that it becomes **five** with `store-write halt`.
  A STOP-gated task re-reads 0042_01's landed delta and reconciles the count before implementation.
- **A2 — 0042_03 leaves every writer refusing, and this slice replaces those refusals.** Where
  0042_03 MODIFIED a published writer requirement to say "writes refuse", this slice MODIFIES the
  same requirement again with the real implementation. That is safe only if the two archive in
  dependency order; a STOP-gated task checks 0042_03's landed text and merges onto it rather than
  onto today's text.
- **A3 — guard 3 (`cancelled` → `pending`, the inversion refusal) is gone or gutted by 0042_01**,
  being defined over `dependsOn` dependents. This slice cites "the guards as they stand" and
  restates none of them, so it is correct either way.
- **A4 — there is no dual-backend anything.** No `local-files`, no capability flags, no
  `atomic: true|false` declaration, no store abstraction, no backend registry. The store is
  non-atomic, so the ordered write sequence is simply *the* write contract. Every requirement this
  slice writes is **unconditional** — no backend scoping, no reading rules, no MODIFIED
  carry-forwards whose only job is to make an existing sentence conditional.
- **A5 — `createdAt` / `updatedAt` are board-owned stamps with no writable carrier** (0042_03's
  mapping). This slice writes neither and plans no journal row for either.
- **A6 — `status` is an independently writable board field**, not carried inside the item's
  title or body. Without this the commit stage cannot exist as a separate dispatch. STOP-gated.
- **A7 — item creation does not populate the mapped `status` field.** A single-select default or a
  project automation that stamped `Status` at creation would make creation itself the commit point
  and could place an incomplete entry in the ready set. STOP-gated.
- **A8 — the change-folder machinery is untouched.** `runBaseline`, the change-prefix set, and
  reconciliation describe **local change folders under `openspec/changes/`**, not the store. Moving
  the backlog to a board changes none of it.
- **A9 — the reader's decision procedure keys on `status` alone.** Every other field is an input a
  procedure consults *after* it knows which procedure applies. This is the premise the whole
  ordering rests on; it is inherited from the preserved design and re-checked in § 3.

---

## 1. What the store makes false

Verified against installed tooling in the preserved design, not assumed here:

- `gh project item-edit` updates **exactly one field value per invocation**.
- `gh project item-create` takes only `--title` and `--body`.
- GraphQL `updateProjectV2ItemFieldValue` sets one field of one item per mutation; aliased root
  mutation fields execute **serially, with no transaction and no rollback**, so a mid-document
  failure leaves earlier mutations applied.

**There is no whole-document write at any layer under any client.** So the published

> "Every accepted edge, every evidence line, and the invoking writer's own primary write land in ONE
> write."

and every "in the same write" clause descended from it cannot be met literally. And
`/ptp:backlog-edit`'s "if any step refuses, nothing is written" now holds for **refusals** only, not
for **failures**.

A naive field-for-field translation produces silent, undefined states — `in-progress` with a null
baseline, `cancelled` with a lingering one, a `pending` entry in the ready set whose `changeEpics`
never recorded the attempt that produced it. Each is silent. That is the whole problem.

---

## 2. Approaches considered for the write contract

### 2A — Ordered sequence with `status` last, fail-stop, journal, no compensating writes *(chosen)*

Four dispatch stages per operation: create the item, write `id`, write every remaining payload field
in canonical field order, then **the single `status` write, last**. A **status-commit invariant**
replaces atomicity: no `status` write is dispatched until every payload row has reached its intended
value. A **write journal** records one row per planned write with an exhaustive outcome, and the
operation halts on the first failure or unknown, writing nothing to compensate.

- **Buys:** every partial failure is **inert** — the entry keeps the status a reader would have seen
  anyway — and **reported** exactly, row by row. The guarantee is downgraded from *no intermediate
  state exists* to *the intermediate state is inert and named*, which is the most the store permits.
- **Costs:** the intermediate state is now **observable**. A user watching the board can see payload
  fields update before the status moves.

### 2B — Two-phase with a scratch item, then a swap

Compose the whole entry on a hidden/draft item and flip a pointer once complete.

- **Rejected.** There is no pointer to flip: a Project item *is* the entry, identified by its `id`
  field, and there is no atomic rename or swap primitive. Building one would need a second `id`-like
  field and a reconciliation pass to garbage-collect abandoned scratch items — inventing a
  distributed-transaction protocol on top of a store that offers none, in a plugin whose whole design
  discipline is single-source-of-truth prose.

### 2C — Compensating writes (roll back what landed)

On a failure, undo the writes that already landed and report a clean refusal.

- **Rejected on three independent grounds, any one sufficient:** (i) the last write **just failed**,
  so issuing a destructive write into that same failing channel is not a recovery strategy; (ii) a
  `failed` row may reflect a lost **response** rather than a lost write, so a "rollback" can delete
  work that in fact succeeded — or, on a mis-resolved item, someone else's card; (iii) the backlog
  ships **no delete operation at all**, and a compensating delete would smuggle one in through the
  error path, where it is least reviewable.

**Chosen: 2A.**

---

## 3. The `runBaseline` decision — the headline

### 3.1 The problem, stated precisely

An edit that **settles** a stale `in-progress` entry — any disposition, the ungated reset of the
availability table's first row, a cancellation, and the out-of-enum-`status` repair — must clear
`runBaseline` "in the same write" as the settling `status` transition. Two dispatches, one order to
pick:

| Order | Dispatch sequence | Residual when it lands partially |
|---|---|---|
| **A** | clear `runBaseline` → then write `status` | **`in-progress` with a null baseline** — unreconcilable, nothing to diff |
| **B** | write `status` → then clear `runBaseline` | **a settled entry with a stale baseline** — a false crash signal a later run may silently destroy |

### 3.2 Decision

> **Order A. The `runBaseline` clear is a payload write, dispatched in canonical field order — which
> places it after `changeEpics` and `attributionWarnings` and therefore last among the payload
> writes — and the settling `status` write is the commit, dispatched last of all. The accepted
> residual is an entry left `in-progress` with a null `runBaseline`.**

### 3.3 Why — four grounds, the first of which is a derivation rather than a preference

**Ground 1 — the residual is information-lossless, and that follows from the field order rather than
from good intentions.** The schema's canonical field order is `changeEpics` (8),
`attributionWarnings` (9), `runBaseline` (10). Payload writes are dispatched **in that order**, and
the sequence is **fail-stop**. So the baseline clear can only ever land *after* every reconciliation
append of the same operation has already landed. Everything the baseline was evidence **for** — every
recovered prefix reconciliation materialized into `changeEpics` — is already durable at the moment
the baseline is discarded. Order B has no such guarantee: with `status` first, a failure can settle
the entry *before* the recovered prefixes are written, destroying the evidence and the record of it
in one stroke.

**Ground 2 — the residual is a state the contract already specifies completely.** `ptp-backlog`
already defines `in-progress` with a null `runBaseline`: it is **not reconciled** (there is nothing
to diff), **the gate still applies** — the gate's trigger is `in-progress` plus a status-changing
instruction, never *staleness* — evaluated on the entry's existing `changeEpics` and
`attributionWarnings` holdings, and any refusal **states that no diff was possible**. The only
published sentence that becomes false is *"reachable only by hand-edit"*, and that is a provenance
clause, not a rule. Nothing downstream needs inventing.

**Ground 3 — order B's residual is strictly worse in three ways, and one of them is unrecoverable.**

- **Settled to `cancelled` → a permanent phantom.** `cancelled` is terminal; the runner never takes a
  `cancelled` entry, and every settling path keys on `in-progress`. **No writer could ever clear that
  baseline.** Guard 2's mandatory clear exists precisely to prevent this state, so order B would
  break the guard it is implementing.
- **Settled to `pending` or `blocked` → silently destroyed evidence.** Neither is *stale* (staleness
  requires `in-progress`), so nothing flags it, nothing gates it — and the next take **overwrites**
  the baseline. The value is not merely noise; it is evidence destroyed without a report.
- **Fail-open beats nothing.** Order B leaves a **settled** entry: it has left the gate, so the user
  is never asked again. Order A leaves an **unsettled** entry the gate still holds. **Fail-stuck is
  the correct direction when the alternative is fail-open.**

**Ground 4 — order B would be a per-operation exception to the write order, and the exception leaks.**
`status`-last is derived across **every** status-writing operation, not chosen for settling edits.
Carving out an exception here would license writing `status` first at the runner's take as well —
where the resulting `in-progress`-with-null-baseline entry is genuinely stranded, holding no
`changeEpics` and needing a hand repair, because no work has been recorded yet. Order A's take
residual is instead `pending` with a baseline set: inert, and overwritten by the next take. One rule,
applied everywhere, beats two rules with a boundary to police.

### 3.4 What is honestly given up

Order A cannot recover a prefix minted by the crashed run that reconciliation **did not** already
materialize — because reconciliation is exactly what runs first, its output lands before the clear,
and after the clear no diff is possible. In practice that set is empty for this operation's own
reconciliation. It is **not** empty for a *later* run: if the same entry crashes again after the
residual is created, the second crash's folders can never be recovered by diff, only by the report.
That is the cost, and it is named rather than argued away.

### 3.5 The detection rule — two layers, both exact

**Layer 1 — in-operation, by the journal, exact and always available.** The operation that produces
the residual is the one that reports it, and it does not have to infer anything: it knows what it
dispatched.

> An operation whose `runBaseline` row's outcome is `landed`, `landed (verified by re-read)`, or
> `skipped-identical` **while** its commit row's outcome is `failed`, `not-dispatched`, or
> `unresolved` **has produced the residual** and SHALL name it.

**Layer 2 — after the fact, by a predicate over store state, for any later invocation.**

> `status` is `in-progress` **and** `runBaseline` is null.

That is exactly the state the contract already names; what changes is its **provenance clause**:
reachable by a hand edit, **or** by a settling write group whose baseline clear landed and whose
status commit did not. Every consumer of the state — `/ptp:backlog-edit`'s gate refusal and report,
and the runner's terminal listing of entries left `in-progress` — SHALL distinguish the two shapes
(baseline set versus baseline null) rather than collapsing them, because only the first has a diff
available. The wording keeps the inherited conditional register: no sentence asserts that a crash
occurred.

### 3.6 The report obligation

An operation that produces the residual SHALL name, for that entry:

1. that the baseline **was cleared** and the transition was **not committed**, so the entry is still
   `in-progress` — never "the edit partially applied";
2. **the cleared value verbatim** — the prefix set that was in `runBaseline`. It is gone from the
   store, and this report is now its only record. This is a strengthening beyond the inherited
   journal obligation and it costs one line;
3. that a **re-issued identical instruction converges** — the reconciliation appends and the clear
   both re-dispatch as `skipped-identical`, leaving only the status commit — **and** that
   reconciliation will **not** re-run, there being nothing to diff, so the disposition must be
   restated and will be evaluated on the entry's existing holdings alone;
4. that the entry **remains gated**, so nothing has silently settled; and, where the settling edit was
   a cancellation, that **guard 2 re-applies in full** on the next attempt — its acknowledgement
   included.

### 3.7 Published requirements this decision MODIFIES

- `backlog` — *The reconciliation gate offers only the dispositions the availability table allows*
  (the "every settling edit clears `runBaseline` in the same write" sentence).
- `backlog` — *Cancelling a blocked or stale in-progress entry carries the same guard* (guard 2's
  two mandatory-clear clauses).
- `backlog` — *A stale in-progress entry is reconciled before it can be settled* (the
  "reachable only by hand-edit" provenance clause, and the single-write rationale).
- `backlog` — */ptp:backlog-edit edits exactly one backlog entry in exactly one write* (step 7).
- `backlog` — */ptp:backlog-add creates one backlog entry from a free-text request* (its single
  whole-file write and its "no intermediate state exists" claim).
- `backlog-run` — *Per-epic execution uses a two-write status write-back protocol* (WRITE 0's
  same-write clause and WRITE 2's clear).
- `backlog-continue` — *A bare invocation finishes the halted epic end-to-end* (row 8's "in one
  write").

---

## 4. The partial-failure reporting shape

### 4.1 Approaches

- **4A — a summary line.** "Partially applied; some fields did not land." **Rejected**: it asserts an
  outcome it does not have and gives the user nothing to repair from.
- **4B — the journal in full, plus a named terminal verdict** *(chosen)*. One row per planned write,
  each carrying exactly one of six outcomes; one of six verdicts for the operation. The report names
  the verdict, prints the journal, states each touched entry's status as *what this operation knows*,
  reports the number of calls dispatched, and directs a repair whose shape depends on which row
  failed.
- **4C — reconstruct the truth by re-reading everything and diffing.** **Rejected**: it converts a
  precise, cheap, in-hand record into an expensive inference that is wrong the moment a human edits
  the board concurrently, and it still cannot resolve an ambiguous *create*.

### 4.2 The shape, settled

**Six outcomes, exhaustive and mutually exclusive**: `landed`; `landed (verified by re-read)`;
`skipped-identical`; `failed`; `not-dispatched`; `unresolved`.

`unresolved` is what keeps "exhaustive" true rather than nearly true — an ambiguous write whose
verification read cannot itself be completed is neither landed nor failed, and asserting either would
be a fabrication.

**Six verdicts**: `complete`; `refused` (nothing dispatched); `uncommitted-partial`;
`uncommitted-partial (orphan item)`; `unresolved-create`; `unresolved-commit`.

Three traps the shape closes:

- **A first-write failure is `uncommitted-partial` with an empty landed set, never `refused`** — a
  refusal asserts the store was never touched, which a dispatched-then-failed write cannot promise.
- **An operation that plans no `status` write reaches `complete` with no commit row.** A field-only
  edit is not `uncommitted-partial` merely because no commit was dispatched.
- **An unresolved commit gets its own verdict.** `uncommitted-partial`'s guarantee is that no
  `status` write **landed**; on an ambiguous commit, one may have. Without the separation the
  guarantee would be false in exactly one reachable case.

**Never retry an ambiguous write; resolve it by re-reading the one field.** Reads may be retried
freely within a bounded budget, because a read is idempotent and cannot half-apply.

**Ambiguous *creation* is the one exception** and it is resolved by a **complete** board scan compared
against a pre-dispatch census of items already matching the creation payload. Only a scan that
enumerated every item may conclude *nothing was created*; anything else is `unresolved-create`. The
comparison against the census is not optional: without it a pre-existing lookalike card would be read
as proof the create landed, and the operation would write its freshly allocated `id` onto a card it
never created.

**Cost is reported, not capped.** The report states the number of calls dispatched. A ceiling refusal
would make a legitimate large operation impossible with no safe alternative.

### 4.3 The runner's own three shapes, and the new rung

- **A partial take (WRITE 0)** leaves `pending` with a baseline set. **Inert** — the take precedes
  `ptp-full`, so no work was done, and the next take overwrites it. It is deliberately **not** made a
  new stale shape and no trigger is amended; the report simply names the stranded value and says it is
  inert. A take failure **halts** rather than skipping to the next ready epic: the transport is
  shared, so the next epic almost certainly fails identically, and skipping would burn rounds silently
  and scatter stranded baselines.
- **A partial link record (WRITE 1)** is the one genuinely new crash shape, because WRITE 1 has **no
  commit stage** — `status` deliberately stays `in-progress` — so the status-commit invariant has
  nothing to defend. **Decision: halt before WRITE 2 and leave the entry exactly as it is,**
  `in-progress` with the baseline still set. That is *the definition of a stale entry*, so the shape a
  partial WRITE 1 produces is the shape the existing recovery machinery was built for. One residual is
  named rather than hidden: if the `attributionWarnings` dispatch is the one lost after `changeEpics`
  landed, a later reconciliation will not skip those prefixes and will append them to `changeEpics` as
  provisional — an inversion from *judged not ours* to *provisionally ours*. It is neither silent nor
  unrecoverable (the ids are provisional, `disown` drops exactly those), and the halt report names the
  prefixes the lost write was carrying.
- **A partial settle (WRITE 2)** always leaves the entry `in-progress`, and **which** shape depends on
  whether the baseline clear landed — the residual of § 3 when it did, an ordinary stale entry when it
  did not. Both are reported by name. **No automatic re-dispatch of WRITE 2**, for a reason specific
  to it beyond the never-retry rule: the halt path's `notes` append is **not idempotent**.
- **One new terminal state, `store-write halt`, at rung 0 — above `halted`.** On a non-converged epic
  whose settle write then fails, both conditions hold, but `halted`'s bucket row asserts the entry is
  `blocked` and it is not. Reporting `halted` would be **false**. The new state's report also names
  the non-convergence the settle was trying to record, so nothing is lost.
- **One new backlog-level bucket, `take-failed`,** entry status `pending`, at most one per invocation,
  mutually exclusive with `halted`. A take failure fits none of the three existing buckets: not
  `processed` (no `ptp-full` ran), not `halted` (that row's status is `blocked`), not `never-started`
  (a write **was** attempted and may have landed a baseline).
- **`file-defect halt` is renamed `store-defect halt` outright.** There is no file. With no
  dual-backend to keep byte-identical, the rename is free and the old name would be a lie.

### 4.4 Surfacing a lingering `in-progress` entry to a *later* invocation

The existing report clauses fire only when the lingering entry **blocks** the remaining work or **is**
the remaining work — and with dependencies gone the first of those cannot fire at all. So **every
terminal report SHALL name any entry left `in-progress` that the invocation did not take**, as
un-reconciled, distinguishing the baseline-set shape from the § 3 null-baseline residual. It is a
report obligation and nothing else: no field, no state, no disposition, no gate trigger.

---

## 5. The rest of the surface, decided

- **Backstop refusal.** An operation that would write `status` on **more than one** entry is refused
  before anything is dispatched, as an **upstream contract violation**. It is what keeps
  "committed-partial is unreachable" a derivation rather than an assumption. It constrains the shape
  of **one operation**, never the number of entries an invocation may settle across several sequential
  operations.
- **Re-read before write, per field.** A **pre-dispatch snapshot** re-reads every pre-existing item the
  operation will write to (plus every item's `id` when allocating, plus the creation-payload census
  when creating), and every decision of the operation binds to that snapshot and no earlier one. A
  **per-field pre-write check** re-reads the one field immediately before dispatching it, for exactly
  two categories: the merge-written collections (`changeEpics`, `attributionWarnings`, `runBaseline`)
  and the commit field (`status`). On any difference the write is not dispatched and the operation
  halts. **It is a detector, never a lock** — a one-round-trip window remains, and invoking a backlog
  writer is the user's attestation that no human is concurrently editing the board.
- **The board does not enforce the transition table; ptp's writers do.** A human dragging a card
  between columns performs a transition no guard saw. This is stated rather than left to be
  discovered: the table constrains **ptp's writes**, and the pre-write check on `status` is what stops
  ptp from committing a transition whose *from* row the board has since invalidated.
- **An item with no `id` field is a hazard the board invites** — adding a card is one click. It is an
  id-space defect that refuses every backlog write, and the rule is not weakened. What is added is
  that the refusal must be **usable**: name the item by its board node id and title, and state the two
  repairs (set the item's `id`, or remove the item). A correct refusal the user cannot act on is a
  lockout in practice.
- **Preflight becomes an aborting precondition ahead of the branch guard**, for both writers, joining
  the existing rule that no invalid invocation causes a branch to be cut. A read-only verdict STOPs a
  writer where it would let a viewer proceed — converting a mysterious take failure into a clear
  precondition STOP.
- **The blast-radius announcement gains a sixth item.** "Everything lands on this one branch,
  uncommitted and unarchived" is true of the **code** and now **false of the backlog**: backlog status
  writes land on a shared board, immediately, outside git, visible to the whole team, and are **not**
  undone by discarding the feature branch. It remains an announcement, not a confirmation gate.
- **The resume path (`blocked` → `done`) is unchanged in shape and gains an idempotency note.** Its
  write plans no `changeEpics` row at all — *retain* means *plan no write* — so the candidate predicate
  (`blocked` with non-empty `changeEpics`) survives every partial failure, which is exactly what makes
  the documented retry shape work with no new machinery. A failed resume write is **never** reported as
  a finished epic.
- **Where the contract lives.** A new skill, `ptp-backlog-write`, is the single source of truth for the
  ordered sequence, the re-read rules, the journal, the outcomes and verdicts, the backstop refusal,
  the ambiguous-create scan, and the orphan refusal. `ptp-backlog` keeps owning *what the store holds*
  and *which transitions are legal*; the new skill owns *how a write is dispatched* and *what a partial
  failure means*. Both commands and both runner skills cite it and restate none of it — the same
  single-source-of-truth discipline `ptp-branch-guard`, `ptp-codex-mode`, and `ptp-agent-roles` already
  follow.

---

## 6. Success criteria

1. Every write is dispatched in the fixed order with `status` last, and no operation writes `status`
   on more than one entry.
2. Every partial failure is reported with its journal in full and one named verdict; none is
   summarized as "partially applied", and none asserts an outcome the writer does not have.
3. A settling edit's `runBaseline` clear precedes its status commit, and the residual it can leave is
   detected by the two-layer rule and named by the four-part report obligation.
4. No compensating write exists anywhere in the write path.
5. The runner halts before WRITE 2 on a partial WRITE 1, reports the shape it is leaving, and names
   the clause that will surface it to a resuming invocation.
6. `store-write halt` sits above `halted` in the ladder; `take-failed` is the fourth backlog-level
   bucket; the preflight aborts ahead of the branch guard in both writers.
7. A user who reads only the terminal report of a failed operation knows exactly which fields landed,
   what the entry's status is, and what to do next.
