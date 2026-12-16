# Design — 0042_04_github-projects-write-path-and-wiring

This document settles four things and nothing else, because only four things are made false or
undecided by the store:

1. **the write order** (§ 1),
2. **what replaces whole-document read-modify-write** — the two re-reads (§ 2),
3. **the partial-failure contract** — the journal, its outcomes and verdicts (§ 3), and
4. **the `runBaseline`-clear dispatch order** and the residual it accepts (§ 4).

§ 5 covers creation's one irreducible ambiguity, § 6 the wiring of the four writers, and § 7 the
cross-slice boundaries.

Everything else — the schema and its canonical field order, id allocation, the validator and its
problem codes, writer eligibility, the ready set and its order, the status transition table and its
guards, the stale-`in-progress` definition, the change-prefix set, change-folder reconciliation, the
gate, the availability table, the dispositions, and *recovery never yields `done`* — is inherited from
`ptp-backlog` as `0042_01` and `0042_03` left it, and is **referenced, never restated**.

**There is no dependency-detection contract to inherit.** `0042_01` deleted the dependency fields, the
detector, the graph problem codes, and the topological ready set. Nothing in this slice writes an
edge, an evidence entry, or a rejection; nothing invokes detection; nothing reasons over unmet edges.

---

## 0. The constraint, and why a translation would not do

Verified against installed tooling, recorded in the preserved design rather than assumed here:

- `gh project item-edit --help`: "For non-draft issues, the ID of the project is also required, and
  **only a single field value can be updated per invocation.**"
- `gh project item-create --help`: `--title` and `--body` only.
- GraphQL: `addProjectV2DraftIssue` creates one item; `updateProjectV2ItemFieldValue` sets **one field
  of one item** per mutation. Aliased mutations may share a document, but root mutation fields execute
  **serially, with no transaction and no rollback** — a mid-document failure leaves earlier mutations
  applied.

**There is no whole-document write on this store at any layer, under any client.** So `ptp-backlog`'s

> "Every accepted edge, every evidence line, and the invoking writer's own primary write land in ONE
> write."

is unachievable, and `/ptp:backlog-edit`'s "if any step refuses, nothing is written" holds only for
*refusals*, not for *failures*.

A naive field-for-field translation of the JSON writer would produce silent, undefined states:
`in-progress` with a null `runBaseline` (which the contract says only a hand edit can produce, and
which is unreconcilable because there is nothing to diff), `cancelled` with a lingering baseline
(terminal, never taken by the runner, so the baseline could never be cleared by any later writer — the
permanent phantom the cancellation guard's mandatory clear exists to prevent), or a `pending` entry
sitting in the ready set whose `changeEpics` never recorded the attempt that produced it. Each is
silent. Hence the rules below.

### 0.1 There is no capability declaration, and the framing matters

The store is non-atomic, **full stop**. There is no `local-files` path, no store abstraction, no
backend registry, no capability flag, and no `atomic: true|false` declaration whose exception licenses
what follows.

This is not a cosmetic simplification. In the superseded six-slice design the ordered sequence was a
**substitute contract** an `atomic: false` backend owed *in place of* an atomicity guarantee that
another backend still met — so every rule had to be written twice over, once as the general contract
and once as the scoped exception, and every requirement carried a backend condition or a reading rule.
Here the ordered sequence is simply **the** write contract. **Every requirement this slice writes is
unconditional.** No sentence of this slice's output may describe the sequence as a substitute, a
fallback, a degraded mode, or an exception granted by a declaration, and no requirement may be
"backend-scoped".

### 0.2 What the removal of dependency tracking makes moot

Recorded explicitly, because the superseded design was written for a schema that had these and stale
text is the failure mode:

| Previously designed for | Status now |
|---|---|
| payload rows for `dependsOn`, `dependencyEvidence`, `dependencyRejected` | **removed** — the fields do not exist |
| detection's invocation by either writer, its write-target filter, and its atomic candidate-set cycle check as snapshot-bound decisions | **moot** — there is no detector |
| the snapshot's whole-board, in-full read set, motivated by detection deciding *which* entries get written | **moot** — the write-target set is known from the request alone. What is **not** moot is board-wideness itself: a creating operation still enumerates the board twice over, for id allocation and for the creation-payload match set (§ 2.1) |
| the payload stage's cross-entry ordering — "then every other affected entry ascending by numeric backlog id" | **vacuous, retained** — no operation here writes to a second entry, but the clause costs nothing and is what keeps the dispatch order **total** if one ever does |
| "the primary write leads the payload stage ahead of every detection-produced reverse-edge write" | **reduces** to *the subject's own fields open the payload stage* |
| the merge-written check category as **six** fields | **three** — `changeEpics`, `attributionWarnings`, `runBaseline` (§ 2.3) |
| `/ptp:backlog-edit`'s edge/evidence/rejection write point | **has no counterpart** — the command no longer offers edge edits at all, `0042_01` having removed them |
| the orphan repair's ordering justification — "`Status` first would publish the entry into the ready set **without the edges meant to hold it back**" | **that justification is moot; the ordering survives on a weaker, still-real ground** (§ 5.4) |

**What is *not* moot, and is not simplified away:** the ordered sequence itself. Even with the
dependency fields gone the operation still dispatches an item creation, an `id` write, several payload
writes, and a commit — with **no transaction across any two of them**. The ordered sequence, the single
commit point, the journal, and the six-outcome / six-verdict machinery are needed exactly as before;
only the **field set they range over** is smaller.

---

## 1. The deterministic ordered write sequence

**The unit — one operation — defined once, because everything below is quantified over it.** An
**operation** is **one write group**: one pre-dispatch snapshot, one journal, one ordered sequence, and
**at most one** `status` write.

**One command invocation may execute one or more operations, sequentially.** `/ptp:backlog-add` and
`/ptp:backlog-edit` each execute **exactly one** — that is what makes their persistence step a single
substitution (§ 6). A caller that must settle the status of **N** entries executes **N sequential
operations**, each with its own snapshot, journal, and commit, and each reported in its own right. What
it must **not** do is assemble **one** operation carrying N commit writes: that is precisely what
§ 1.3's backstop refusal rejects. So the backstop constrains the **shape of an operation**, never the
number of entries an invocation may ultimately settle.

An operation's store writes are dispatched in exactly four stages. The order is **fixed**, not a
heuristic, and this table is the only place it is stated.

| Stage | Contents | Applies to |
|---|---|---|
| **W1 — existence** | create the item; capture and retain the item's board node id | creation only |
| **W2 — identity** | write the entry's `id` field | creation only |
| **W3 — payload** | every **remaining** mapped field — that is, every mapped field except `status` and, **on a creation operation only**, except the `id` already written at W2 and any field the mapping carries **inside the created item's title/body**, which W1 therefore already wrote — the **subject** entry first, in the schema's **canonical field order**, then every other affected entry in ascending numeric backlog id, each in canonical field order | creation + edit |
| **W4 — commit** | the **single** `status` write | whichever operation writes `status` |

**The two exclusions are creation-scoped, and saying so is not pedantry.** On an **edit** no W1 and no
W2 run, so nothing was already written and **nothing is excluded on those grounds**: a title/body-carried
field the edit changes **is** a W3 row, dispatched through the item's title/body write rather than a
field-value write. Read the exclusion as unconditional and an edit to such a field would have **no
planned row at all** — the user's requested edit silently dropped, which is exactly the class of silent
failure this slice exists to remove.

**W3's cross-entry clause is vacuous here, and it is kept anyway — deliberately.** No writer in this
epic produces a second affected entry. The clause stays because it is what makes the dispatch order
**total** — the property § 1.1's partition argument and § 3.1's one-row-per-position journal both rest
on. It is **vacuous, not dead**.

### 1.1 The primary write first, `status` last — the answer, stated once

**The primary write is FIRST.** For `/ptp:backlog-add` that is item creation (W1). For
`/ptp:backlog-edit` it is the user's own requested field edits, which are subject-entry fields and
therefore **lead W3**.

**The single component that moves to the end is `status`.** One justification, which the shipped plugin
surface (`skills/`, `commands/`, `README.md`) states in exactly one place — the new skill — and nowhere
else:

> **`status` is the only field that *publishes a transition* in the backlog state machine** — it is the
> field the ready set, every guard's *from* row, writer eligibility's status checks, and the runner's
> take all key on to decide **what state an entry is in**. It is written last so that **an entry never
> advertises a state its supporting fields do not yet back.**

**Stated precisely, because the overbroad version is false.** `status` is **not** the only
decision-bearing field: `runBaseline` is read by the stale-`in-progress` flag, the recovery gate, and
reconciliation's diff. That is not a counterexample — it is the **reason** the order is what it is.
Those fields are **inputs** a decision procedure consults *once it knows the entry's state*, whereas
`status` is what *selects* the procedure. So every decision-bearing payload field must land **before**
the commit, and the ones whose stale read could invert a decision are protected by the pre-write check.
`status`-last is what makes the inputs already correct at the moment the state becomes observable.

**W1 → W2 → W3 is physics twice over,** not policy: nothing can be written onto an item that does not
exist, and an item carrying no `id` field is **unaddressable by every ptp command**, so identity is the
first thing written after existence. Whichever fields the mapping places in the created item's
**title/body** are written **by the creation call itself** and therefore cannot fail separately from
W1 — so they are **not** planned as W3 rows.

**No field is ever planned twice.** W1's title/body fields, W2's `id`, W3's remainder, and W4's `status`
are **disjoint**, and together they cover every mapped field exactly once. **The partition is per
operation kind, not global:** on a creation it is exactly as listed; on an **edit** W1 and W2 are empty,
so every mapped field the edit changes falls to W3 — **including** any the mapping carries in title/body
— and only `status` is held back for W4. Both partitions are total and disjoint; what differs is which
stages are non-empty. That disjointness is what makes the journal's one-row-per-planned-write shape
(§ 3.1) well defined. A corollary the mapping must satisfy: **`status` must be an independently writable
field**, not carried in title/body, or W4 could not exist as a separate stage — task 1.5 STOP-gates it.

### 1.2 Why `status`-last, checked against every operation that writes it

Not asserted — checked. In each row, "reverse" is the failure state if `status` were written first.

**The table is exhaustive over the operations that write `status`**, and it is enumerated as such rather
than sampled — the claim "checked, not asserted" is worth nothing if the enumeration has holes.

| Operation | `status`-last partial-failure state | Reverse order's state |
|---|---|---|
| **creation**, `/ptp:backlog-add`, absent → `pending` | an item with payload written and an **absent** `status` — a structural defect that withholds the ready set: loud, fail-safe, and repairable in the sequence's own order (§ 5.4) | a `pending` entry **in the ready set** whose `description`, `notes`, `changeEpics`, and `attributionWarnings` are absent — a runner may **take** it, so an epic runs against an empty request. **The worst reverse-order state anywhere in this table**, and the only one a later stage cannot undo |
| runner take, `pending` → `in-progress` + `runBaseline` | `pending` with a baseline set; in the ready set; a later take **overwrites** the baseline; **no work was done**, so nothing is lost | `in-progress` with a **null** baseline holding no `changeEpics` — genuinely stranded, needing a hand repair |
| runner converge, `in-progress` → `done`, baseline cleared | still `in-progress` with the baseline cleared — gated, reported, repairable via `/ptp:backlog-edit` | `done` with a **lingering** baseline: not `in-progress` so never flagged stale, and a later writer **silently destroys** it |
| runner **non**-convergence, `in-progress` → `blocked`, baseline cleared **and** a `notes` line appended | still `in-progress`, with the baseline cleared or set according to the failing dispatch (§ 6.3) and the `notes` line possibly appended — gated and reported either way | `blocked` with a **lingering** baseline **and** possibly no `notes` line: settled, out of the gate, with the halt's own record missing |
| a **disposition** settle of a stale `in-progress` entry, → `blocked` (claim) or → `pending` (disown / rerun anyway) | still `in-progress` — the gate re-applies and the disposition is simply restated (§ 4.5) | a `blocked` or `pending` entry with a **lingering** baseline: neither is *stale*, so nothing flags it and nothing gates it, and the next take **silently destroys** the value |
| the **ungated reset** of the availability table's first row | still `in-progress` with nothing to reconcile — the reset re-applies | as the disposition row |
| cancellation from a stale `in-progress` entry | still `in-progress` — the cancellation guard re-applies cleanly on the next attempt | `cancelled` with a non-null baseline — **terminal**, never taken by the runner, so the baseline can **never** be cleared: the permanent phantom the guard's mandatory clear exists to prevent |
| the out-of-enum `status` repair | as the disposition row | as the disposition row |
| `blocked` → `pending` reset (non-stale) | the status write is the only write; nothing precedes it | identical |
| any → `cancelled` from a **non-stale** source (`pending`, `done`, `blocked`) | the status write is the only write; nothing precedes it | identical |
| `cancelled` → `pending` revive | the status write is the only write; nothing precedes it | identical |
| the guarded `blocked` → `done` resume | still `blocked` with `changeEpics` intact — exactly what the guard already prescribes when any prefix fails to settle | `done` reached without the write shape completing |

`status`-last is better or equal in **every** row of the twelve — **strictly** better in **nine**, and
exactly equal in the **three** rows whose operation writes nothing but `status` (the non-stale
`blocked` → `pending` reset, a cancellation from a non-stale source, and the `cancelled` → `pending`
revive), where there is a single dispatch and therefore no order to choose. The rule is **derived,
not chosen by taste** — which is also why § 4 declines to carve an exception out of it for settling
edits.

### 1.3 The status-commit invariant — what replaces atomicity

> **No `status` write is dispatched until every payload row of the operation has reached its intended
> value.**

**"Reached its intended value" — stated precisely, because "has landed" is too strong and would make the
invariant unsatisfiable.** A payload row reaches its intended value when its outcome is `landed`,
`landed (verified by re-read)`, **or `skipped-identical`**. A skipped row's value is *already* correct on
the board — which is exactly what the commit needs — and requiring every payload row to have *landed*
would forbid the commit on any operation that happened to leave one field unchanged (§ 3.2.1), which is
the common case rather than an exotic one. What the invariant forbids is committing over a payload row
that is `failed`, `not-dispatched`, or `unresolved`.

Two consequences, and together they are the substitute for "one write":

1. **A partial failure never advances an entry's status — on every verdict except `unresolved-commit`.**
   **The exception is named here rather than only at § 3.5, because a reader of this consequence alone would
   otherwise take away an absolute that is false.** An **`unresolved` W4** is the one case in which the
   `status` write may in fact have landed; it carries its own verdict, and on it the entry's status is
   **UNKNOWN** — the report names both possibilities and asserts neither. Everything below states the
   guarantee for the other five verdicts. The guarantee is about **this operation's own
   writes**: no `status` write of this operation landed, so **this operation committed no transition**,
   and every **pre-existing** touched entry is left at the status the snapshot observed, with some subset
   of its payload fields updated. **Stated that way deliberately, because the stronger phrasing would
   over-claim.** The pre-write check is a detector and not a lock (§ 2.5), so a concurrent hand edit
   inside the residual window — or a human deleting the item outright — can change or remove the entry's
   status without this operation having done so. The invariant covers what the writer did; it does not,
   and cannot, promise what a human did alongside it.
   **The created item is the one exception, and it is not a counterexample:** an item created at W1 has
   **no prior status** — it has an **absent** one until W4 — so the claim about it is not "it kept its
   prior status" but the stronger and more precise **no status transition was committed**.
   **That absence is a premise about the board, not a deduction from the create call, so it is gated
   rather than assumed.** `item-create` accepting only `--title`/`--body` shows the *client* sets no
   status; it does not show the *project* leaves one unset — a single-select default, or the built-in
   "item added to project" automation, could populate `Status` at creation. If either can, W1 itself
   publishes a state, W4 stops being the commit point, and a default parsing as `pending` would put an
   incomplete entry in the **ready set** before its payload lands — a failure no later stage can undo.
   Task 1.6 is therefore a **STOP-gate** on it. This design claims the invariant **given** that gate.
2. **A committed-partial state is unreachable by construction** — nothing is dispatched after W4.

Consequence 2 is a **derivation**, and it holds only while there is **at most one** `status` write per
operation. That is true today — `/ptp:backlog-edit` targets exactly one entry's status and for a
field-only edit writes none; the runner moves exactly one entry's status per operation;
`/ptp:backlog-continue` writes at most one entry — so the design **pins it** rather than assuming a later
change will preserve it:

> **Backstop refusal.** An operation that would write `status` on **more than one** entry is **refused**,
> before W1, as an **upstream contract violation** — reported as such rather than as an ordinary refusal.

Such an operation would reintroduce a multi-write commit stage that could itself partially fail,
destroying consequence 2.

### 1.4 What is honestly lost

The file store guaranteed **no intermediate state existed at all**. Here an intermediate state is
**observable**: payload fields updated on an entry whose status is unchanged. The guarantee is downgraded
from **invisible** to **inert and reported**. This slice claims exactly that and no more.

### 1.5 The inherited "in the same write" clauses

A **class** of inherited clauses requires some write to happen **"in the same write"** as another. The
sequence dispatches each as **two or more** writes, so the mapping is recorded here. Members, by owning
contract:

| Inherited clause | Owning contract | Dispatch mapping |
|---|---|---|
| the transition row on which the runner takes the epic, "writes `runBaseline` in the same write" | the transition table | `runBaseline` is **W3**, `in-progress` is the **W4** commit |
| the cancellation guard's **mandatory** `runBaseline` clear "in the same write" as the `cancelled` transition | that guard | the clear is **W3**, `cancelled` is **W4** |
| *Every settling edit clears `runBaseline` in the same write* — any disposition, the ungated reset, a cancellation, **and** the out-of-enum `status` repair | the recovery machinery | the clear is **W3**, the settling `status` write is **W4** |
| the resume guard's write shape — set `done`, clear `runBaseline`, retain `changeEpics`, in one write | that guard | the clear is **W3**, `done` is **W4**; `changeEpics` is retained by **planning no row at all** (§ 6.4) |

**The mapping, stated once.** Every such clause resolves to **one operation**: the co-located writes are
all planned in the same journal, all dispatched in the fixed order, and any that must accompany a
`status` transition are **W3 payload writes that must have landed before the W4 commit is dispatched**.
The clause is therefore **never** satisfied by deferring a write to a later invocation — which is the
failure each clause exists to prevent, and which the status-commit invariant forecloses outright. § 1.2
already checks that this is the safe order in each `status`-bearing case.

**The class has *restatements* as well as members, and missing one of those is how a partial rewrite
happens.** The four rows above are the clauses that **own** the obligation. Separately, several published
requirements **restate** one of them in passing while owning something else entirely — the read-side flag
requirement's "a live backlog run sets `in-progress` and `runBaseline` in a **single write**" restates the
take row while owning `/ptp:backlog`'s flag, and the reconciliation requirement's identical sentence
restates it while owning reconciliation. **A restatement made false is exactly as false as a member made
false**, and it is easier to miss because the requirement's title names a different subject. So the rule
this slice applies is: sweep for the *sentence*, not for the *owning contract*, and rewrite every
occurrence — which is what turns up the flag requirement (§ 4.5), a requirement no sibling slice touches
and whose title mentions neither writing nor a write.

**The enumeration's completeness is what the lingering-baseline invariant rests on**, so it is cited from
`ptp-backlog` in full and narrowed nowhere: **every** edit that settles a stale `in-progress` entry
clears the baseline in the same write **group** — any disposition, the **ungated reset** of the
availability table's first row, and a **cancellation** — and two of those three carry no disposition at
all, so the disposition edit is not the sole other clear.

### 1.6 A field is the unit of planning; a **carrier** is the unit of dispatch

Everything above is written as though one mapped field were one dispatch. **It is not, and `0042_03`'s
landed mapping is what says so.** That mapping carries **ten entry fields on six board carriers** — and in
particular puts `description`, `changeEpics`, `attributionWarnings`, `runBaseline`, and `notes` on **one**
carrier, the item **body**, the last four inside its metadata block. `id` and `status` have custom fields
of their own, `title` is the item's content title, and the two stamps are board-owned. So several W3 rows
can share one physical write, and the model needs one rule rather than an unstated assumption.

> **A mapped field is the unit of *planning*: it gets its own journal row. A carrier is the unit of
> *dispatch*: every planned row sharing a carrier is dispatched as ONE write of that carrier, at the
> canonical position of its **earliest** constituent field, and those rows share that one write's
> outcome.**

The journal keeps one row per planned field — that is what makes the report answer *which fields* landed —
and the row records, additionally, **which carrier write it was dispatched by**, so two rows sharing an
outcome are visibly sharing a cause rather than coincidentally agreeing.

**Four consequences, and three of them make this slice's guarantees stronger rather than weaker:**

1. **The merge-written collections land together or not at all.** They share the body, so the split this
   design elsewhere reasons about — `changeEpics` landing while `attributionWarnings` does not — is
   **unreachable through this carrier**. § 6.2's canonical-order argument therefore *confirms* a safe order
   that is never actually exercised as two dispatches, and § 6.3's lost-warning residual is **unreachable**
   under the landed mapping. It is retained below as a **conditional** — recorded against the possibility
   that task 1.4 finds a different mapping — and is explicitly **not** claimed to be a live residual.
2. **§ 4's ordering decision is unaffected and strictly strengthened.** The `runBaseline` clear shares the
   body with the reconciliation appends, so ground 1's "the clear lands only after every append landed"
   holds **a fortiori**: they land in the same write. What still matters, and is the whole decision, is that
   the **body** write precedes the **`status`** write — different carriers, genuinely two dispatches. The
   accepted residual is unchanged: body landed, commit did not.
3. **The pre-write check's rationale is strengthened, not weakened.** A blind body write drops a concurrent
   hand edit to **every** field the body carries, not one — so the check matters more, and it is run **per
   planned field row** (each re-read from the freshly read carrier) while the halt it triggers stops the
   **carrier** write, since a carrier cannot be written partially.
4. **§ 3.8's exactness is stated at carrier granularity.** "Re-read the single field" remains exact for
   verification — a field is readable on its own whatever carries it — but the claim that *a write sets one
   field of one item* holds only for the single-field carriers. For a shared carrier the write sets every
   field that carrier holds, and verification re-reads **each** of that write's planned fields before its
   rows are settled.

**Outcome-sharing is scoped to the rows the carrier write actually changes, and the boundary is stated
precisely because "share the outcome" and "`skipped-identical`" would otherwise contradict each other.** A
carrier write is dispatched when **any** of its planned rows needs dispatching, and a carrier **all** of
whose planned rows already match is **not dispatched at all**. Then:

- A row whose own value **already matched** is `skipped-identical` — **whatever becomes of the carrier
  write**. That is not an exception to outcome-sharing but a consequence of what the outcomes mean: a
  failed carrier write leaves the carrier **unchanged**, so such a row's value is still its intended one and
  the row still *reached its intended value* for § 1.3's purposes. A row that needed no change cannot be
  made wrong by a write that did not happen.
- Every **other** row of that carrier — the ones the write existed to change — takes the carrier write's
  outcome verbatim: all `landed`, all `failed`, or all `unresolved`, together.

So the journal never carries two different verdicts about whether one physical write happened, and fail-stop
still keys on the first `failed`/`unresolved` row, which can only be one of the second kind.

#### 1.6.1 A carrier write is composed from a **fresh read of the carrier**, never from the snapshot

**The rule above opens a lost-update hole unless this one closes it, and the hole is at exactly the place
§ 2.2's check does not look.** A carrier write rewrites the **whole carrier**, but an operation plans rows
only for the fields it means to change. WRITE 1 plans `changeEpics` and `attributionWarnings` — yet the
body it writes also carries `description`, `notes`, `runBaseline`, any unrecognized keys, and the prose
before the sentinel. Compose that body from the **snapshot** and every one of those unplanned constituents
is written back at its snapshot value, **silently clobbering a concurrent hand edit** to any of them. They
have no planned row, so the pre-write check never looks at them; the check protects *planned* rows only.
That is precisely the lost update the whole-file rule prevented, reappearing one level down.

> **A carrier write SHALL be composed from a read of that carrier taken immediately before the write —
> the same read the pre-write check of its planned rows uses — and SHALL apply ONLY this operation's
> planned changes to it. Every constituent of the carrier for which the operation planned no row SHALL be
> carried through from that fresh read verbatim, never from the snapshot.**

Three notes on why this is the right shape and not merely a patch:

- **Where the carrier has a checked planned row, the check and the compose are one read, not two.** § 2.2
  already re-reads each protected field immediately before dispatch; on a shared carrier that is one read of
  the carrier, which serves both the check (for the planned rows) and the compose (for the unplanned
  constituents). No extra round trip **in that case**.
  **Where the carrier has NO checked planned row, the compose read is an additional round trip, and saying
  so is what keeps § 2's claim honest.** A `/ptp:backlog-edit` changing only `description`, or only `notes`,
  plans one body row and that row is an outright-set scalar, so no pre-write check runs and there is no read
  to piggyback on — yet the body must still be composed from a fresh read or the operation would clobber
  every other constituent of the body at its snapshot value. That read is **not a third check**: nothing is
  **compared** against it, so no *difference* can halt on it, and it grants the operation no new decision.
  **A compose read that cannot be COMPLETED does halt, and the distinction is not a quibble:** *not a check*
  means *nothing is compared*, never *no failure of it matters* — without the carrier's current contents
  there is nothing to compose, and composing from the snapshot instead is exactly the lost update this
  section exists to prevent. So it inherits § 2.2's transport rule verbatim: bounded read retries, then a
  halt **before** that carrier's dispatch with every non-`skipped-identical` row of it `not-dispatched`, a
  report naming the carrier whose *compose read* could not be completed rather than a difference, and the
  verdict `refused` if nothing had been dispatched and `uncommitted-partial` otherwise. Where the carrier
  has a checked planned row the compose read **is** the check's read, so that is one failure described once,
  not two. It is the **input half of a
  carrier write's own read-modify-write**, which a store offering no whole-document write forces on any
  writer touching a multi-field carrier. § 2's *deliberately no third* is therefore a claim about **checks**
  — there are exactly two checked categories and no third — and never a claim that an operation performs at
  most two reads: it already performs more than two whenever the pre-write check runs on several rows.
  § 2 states it in those terms.
- **It discharges `0042_03`'s unknown-key preservation actively rather than vacuously.** § 2.8 could claim
  vacuous preservation for *board custom fields*, which are never written. It is **not** vacuous inside the
  body: an unrecognized key in the metadata block survives only because the writer copies it forward from a
  current read. Read-then-compose is what makes that requirement true here.
- **It does not turn the unplanned constituents into checked fields.** They are carried through, not
  compared: the operation has no intended value for them, so there is nothing to disagree with. A
  concurrent edit to `description` is **preserved**, not detected — which is the correct outcome, since no
  decision procedure reads it and the user never asked to change it.

The residual is unchanged and is § 2.5's: the compose-to-write window is still one round trip, so an edit
landing inside it is still lost. The check remains a detector, not a lock.

#### 1.6.2 The body carrier's **writability** is a premise, not one of § 0's verified facts

§ 0's verified facts establish three things: `item-edit` updates **one custom field value** per invocation,
`item-create` accepts `--title`/`--body` **when creating**, and `updateProjectV2ItemFieldValue` sets **one
field value** of one item. **None of them establishes a path to update the title or body of an item that
already exists** — and the body is the carrier for five of the ten fields, including all three
merge-written collections. So every `/ptp:backlog-edit` of `description` or `notes`, and **all three of the
runner's write points**, depend on a mutation this design has not verified.

**The exposure is widened by the membership rule**, which admits an entry **whatever its content type —
draft issue, issue, or pull request**. Those are not one case:

- a **draft issue**'s title and body belong to the project item, and are plausibly updatable through the
  Projects API;
- an **issue** or **pull request**'s title and body belong to the **issue or PR itself**, not to the
  project item. Writing them is a different API, on an object the backlog does not own, with effects
  outside the board — a backlog write silently editing a real pull request's body is a blast radius this
  epic never signed up for.

**So the premise is gated rather than assumed, exactly as the `status`-default premise is (task 1.6).**
Task 1.6a STOP-gates it per content type. Two dispositions are stated in advance so the gate has somewhere
to land, and neither invents a fallback:

1. **If no body-update path exists for a content type**, an entry of that type is **not writer-eligible**:
   every writer refuses it, naming the content type and the missing mutation, and the runner does not take
   it. That is a refusal, not a degraded write, and it is loud.
2. **If a body-update path exists but reaches outside the board** — editing the underlying issue or PR —
   that consequence SHALL be surfaced in the blast-radius announcement (§ 6.8) alongside the shared-board
   item, because "writes land on a shared board" would then understate it.

This design claims the carrier model **given** that gate. If it fails for every content type the epic's
write path does not exist at all, which is precisely the kind of thing a STOP-gate is for.

Task 1.4 records the actual carrier partition and task 2.9 gates that every W3 row is assigned to exactly
one carrier, so this rule is checked against the landed mapping rather than assumed from it.

---

## 2. Never a blind write — per field instead of per document

`ptp-backlog` requires that "every writer re-reads the file immediately before modifying it." There is no
file. The substitute is **two re-read RULES** — the pre-dispatch snapshot (§ 2.1) and the per-field
pre-write check (§ 2.2) — and **deliberately no third CHECK** (§ 2.3).

**"No third" is a claim about checks, not about the number of reads an operation performs, and the
distinction is load-bearing rather than pedantic.** An operation already performs more than two reads
whenever the pre-write check runs on several rows, and § 1.6.1's carrier compose requires a fresh read of
each carrier it writes — which the check's own read supplies whenever that carrier has a checked planned
row, and which is one extra round trip when it does not (a `description`-only or `notes`-only body edit).
None of those is a **check**: nothing is compared, none can halt the operation, and none grants a new
decision. What § 2.3 forecloses is a **third category of field subjected to a pre-write comparison**, and
that claim is exact.

### 2.1 The pre-dispatch snapshot

Immediately before W1/W3 — after every **static** refusal check, before any write — re-read through
`0042_03`'s read path. *Static* means decidable without reading the store: the argument grammar, the
`model:` parse, an empty request, an unrecognizable mutation. Every **state-derived** check is the
opposite case: it is **evaluated on** the snapshot, so it necessarily comes *after* it, and it may still
refuse — writer eligibility, the transition-table check, and the recovery gate all refuse on what the
snapshot shows. There is therefore no ordering conflict between "after every refusal check" and "every
decision binds to the snapshot": static refusals precede it, state-dependent ones are computed from it.

The snapshot reads:

- **every *pre-existing* item the operation will write to**, in full — a creation's own subject item does
  not exist yet and cannot be read; it is represented by its **composed intended values** until W1
  creates it;
- when the operation **allocates an id**, **every item's `id`**, because allocation is
  `max(numeric part) + 1` over the board and is a **pure function of current contents**; and
- when the operation **creates an item**, the **pre-existing match set** for its intended creation
  payload — which board items, if any, *already* match the payload W1 will be dispatched with. This third
  read exists solely to make § 5.2's recovery sound: without it, a scan that finds one matching item
  cannot tell **a new item appeared** from **an item already looked like that**, and the operation would
  write its freshly allocated `id` onto a card it did not create. It is a census taken during the
  snapshot, not a fourth re-read. **It is board-wide, and it needs more than ids:** the match predicate is
  the composed title and body, so this census reads each item's **payload carriers**. Whether that costs
  an extra round trip depends on what `0042_03`'s enumeration returns per item, which is that slice's to
  decide; what is fixed here is that the census must be **complete** over the project, because § 5.2's
  `failed` row asserts *nothing was created* and cannot rest on a partial census.

**Every decision of the operation binds to this snapshot and to no earlier one**: writer eligibility, the
transition-table check, the recovery gate, reconciliation's diff, the availability table, and id
allocation.

**`0042_03`'s degraded-scope state is a refusal ground for two of the four writers, and it is stated here
because nothing else in this slice would state it.** That slice defines a state in which the transport can
enumerate board items but **cannot return archived ones**: it raises no problem code and the read still
proceeds, but **no id is allocated** (the id space is partial) and **the ready set is withheld** (an
incomplete set of `pending` entries can put the wrong entry at the head of the ascending-id order).

**It WAS the standing state as the siblings landed at the time of this slice's own review — since
resolved by an amendment to `0042_02`.** `0042_03` rules that archive reachability is established
**only** from the capability preflight's **record**, **only** where that record publishes it as a
capability fact, and is **never** inferred from the result set. `0042_02`'s record was amended to add a
seventh field, `archiveReachable: true | false | "unknown"`, established once during preflight
(fail-closed: `false` is the expected default; `true` only where an explicit include-archived
affordance is present). Re-verify `0042_02`'s current record shape at apply time rather than trust this
note. Task 1.4b remains the STOP-gate, and it gates on **whether the preflight record publishes an
archive-reachability fact**, never on what the transport can in fact return, which `0042_03` forbids
inferring from — but it is now expected to resolve rather than fire, since the fact is published.

**Nor is the state outside the preflight's reach.** What cannot express it is the preflight **verdict**
vocabulary (`ready` / `read-only` / `unavailable`), which is why it cannot be folded into task 1.3's
verdict handling; the **record** is exactly where it is established. So no artifact of this slice may say
the preflight cannot observe the state, or that a writer meets it only in the snapshot.

The dispositions follow directly from what it withholds, and each is a refusal rather than a degraded
write:

| Writer | Under degraded scope |
|---|---|
| `/ptp:backlog-add` | **refuses** — it allocates an id, and allocation is withheld. Proceeding would mean minting an id over a partial id space, which is the reuse `0042_03` withholds allocation to prevent. The refusal names archived unreachability as the cause |
| `/ptp:backlog-run` | **refuses at the top of the iteration** — it consumes the ready set, which is withheld. **A withheld ready set is NOT an empty one**, and the run SHALL NOT classify it as the empty-recomputed-ready-set terminal state, which would report the backlog exhausted when it is merely unreadable in part |
| `/ptp:backlog-edit` | **proceeds** — it allocates no id and consumes no ready set, resolving its target by an id the user supplied. Its snapshot reads the target item, which is not archived (an archived entry is not editable by this path in any case), so nothing it depends on is withheld |
| `/ptp:backlog-continue` | **proceeds** — likewise: it selects by the `blocked` + non-empty-`changeEpics` predicate over the returned entries and allocates nothing |

The distinction that makes this table derived rather than chosen: degraded scope withholds exactly **two**
things, and a writer refuses **iff it consumes one of them**. Task 1.4a records the landed degraded-scope
contract and task 8.8a wires the runner's disposition, so the set is checked rather than assumed.

**On an edit, which creates nothing and allocates no id, the snapshot reads only the target item and is
not board-wide at all.** Should a future whole-board decision arrive, the rule to apply is the general
one: it is evaluated **on** the snapshot, so the snapshot must cover what it reads, and reaching for an
**earlier** read instead stays forbidden outright.

**A snapshot that *completes* and fails validation is a different outcome, and the two are kept apart.**
The snapshot reads through `0042_03`'s read path, which validates, so a snapshot can fail in two distinct
ways. A read that **completed** and produced a document carrying a **fatal** problem is a **store defect**:
the operation dispatches nothing and reports the defect through the inherited problem vocabulary, and in
the runner it classifies as `store-defect halt` (§ 6.5's rung 3), never as a write failure — naming the
transport for a defect in the data would misdirect the repair. **It carries no journal verdict at all, and
that is deliberate.** § 3.5's six verdicts partition the outcomes of an **operation**, and a store defect
terminates **outside** that domain.

**The ground is where the failure and its repair lie — NOT whether an operation had been "formed".** An
earlier form of this design opened the domain "only once the snapshot yields a usable document", which
cannot support the split it was written to justify: an **incompletable** read yields no document at all, so
that rule would exclude it too, while § 3.5 deliberately gives it the verdict `refused`. The two are
separated on the criterion that actually distinguishes them:

- a read that **completed** and produced a **fatal** document is a defect in the **data**. The store's
  contents are wrong and the repair is a data repair, so the inherited problem vocabulary is the contract
  that names it. A journal verdict would misdirect: the journal reports on **dispatches**, and this defect
  is not one.
- a read that **could not be completed** is a **transport** outcome — a failure of the very channel the
  operation's writes would have used, and the thing the journal exists to name. So it keeps the verdict
  `refused`, with every plannable row `not-dispatched`.

So the store defect is an **exclusion**, not a seventh verdict and not `refused`, which asserts that an
operation declined to dispatch through a channel that was working; `/ptp:backlog-add` and
`/ptp:backlog-edit` report it through the inherited problem vocabulary exactly as the load-and-validate
gate does. Every ladder rung and every verdict keys on that data-versus-transport distinction rather than
on which read was taken.

**If the snapshot itself cannot be completed, the operation refuses before dispatching anything.** It is a
read, so — exactly as for the pre-write check's verification read and § 5.2's scan — it **may be retried
within a bounded budget**, ambiguous or not, because a read is idempotent and cannot half-apply. On
exhausting that budget the operation **halts before any write**: nothing is dispatched, every row it was
able to plan is `not-dispatched`, the verdict is **`refused`**, and the report names **which read could
not be completed** rather than a difference or a decision it never made. Where the failure prevented the
journal from being planned at all — an edit whose target item could not be read has no plannable rows —
the report says so and the journal is empty; the verdict is `refused` either way, since nothing was
dispatched. Fail-closed, because every decision below binds to this snapshot, so acting on one known to
be incomplete is the blind write this rule exists to prevent.

### 2.2 The pre-write field check

Required for exactly **two categories** and no others, and **only on items the snapshot could read** —
that is, on **pre-existing** items. Immediately before dispatching such a write, re-read **that one field
of that one item** and require it to equal the snapshot's value.

| Category | Fields | Why checked |
|---|---|---|
| **merge-written collections** | `changeEpics`, `attributionWarnings`, `runBaseline` | each is a **serialized collection**, so appending to one is a read-modify-write of the value that holds it; a blind overwrite would silently drop a concurrent hand edit — the exact lost update the whole-file rule prevented. Under `0042_03`'s landed mapping all three share **one** carrier (the body's metadata block) with `notes` and `description`, so a blind write drops a concurrent edit to **every** field that carrier holds, which makes the check **more** load-bearing, not less (§ 1.6) |
| **the commit field** | `status` | it is the commit point and the only field whose stale read can produce a **wrong transition** |

**`runBaseline` sits in the first row for a second and decisive reason — recorded so the check is not
removed later.** Nothing *appends* to `runBaseline`: the runner sets the whole snapshot on its take and
every settling edit clears it. The lost-update argument alone would therefore not put it in that row. It
is checked because the **stale-`in-progress` flag, the recovery gate, and reconciliation's diff all read
it**, so a stale read can invert a **disposition** exactly the way a stale `status` can invert a
**transition** — a `status`-class reason, not a merge-class one.

**On any difference:** the write is **not dispatched**; the operation halts at that row; the report names
the field, the snapshot's value, and the value found. Verdict `refused` when nothing had been dispatched,
otherwise `uncommitted-partial`.

**If the check's own re-read fails, the row still has exactly one outcome.** A transport failure on the
verification read is reachable — the check adds one read per protected row — and it is neither a
*difference* nor a dispatched write, so neither `failed` (which requires a write to have been sent) nor
the difference branch classifies it. Two rules close it:

1. **The re-read may be retried, because it is a read.** Unlike a write, a read is idempotent and cannot
   half-apply, so the never-retry rule of § 3.4 does not bind it: bounded retries with backoff are
   permitted on **any** read failure, ambiguous or not.
2. **On exhausting those retries the operation halts before the target write**, that row is
   `not-dispatched` — the check never let the write be sent — and the report names the field and the fact
   that its **verification read** could not be completed, rather than reporting a difference it did not
   observe. The verdict is `refused` when nothing had been dispatched, otherwise `uncommitted-partial`.

**Fail-closed is the only safe direction here:** proceeding with an unverified write to a protected field
is precisely the blind write this rule exists to prevent.

### 2.3 Why there is no third check — recorded so nobody adds one

The **outright-set scalars** — `title`, `description`, `notes` — are **set, not merged**, by a writer the
user has already authorized to set them. A concurrent edit to one can at worst be overwritten by a write
the user asked for; it **cannot invert a decision**, because no decision procedure reads those fields.
Adding a check there would cost a round trip per field and buy nothing.

**The timestamp fields are not in that list, because this store does not write them at all.**
`0042_03`'s mapping carries both from the **board item's own stamps**, which GitHub maintains: there is
no writable carrier for either. So they are neither W3 rows nor checked nor unchecked-but-written — they
are **never written here**, and putting them among the excluded scalars would have claimed a write this
store cannot perform. One consequence is worth recording rather than leaving implicit: the inherited
obligation to bump the modification stamp **only on entries the operation actually changed** is
discharged **by the board**, which stamps exactly the item a write touched — so the obligation holds with
no write of ours, and this slice adds none.

**`id` is unchecked too, and for a different reason.** `id` is written only at **W2**, onto an item this
same operation created at **W1** — an item **the snapshot could not read**, so there is no prior value a
check could disagree with. That, and not any claim that no other actor can see the brand-new card, is the
reason: W1 makes the card visible, and a human editing it in the gap before W2 is an attestation-bounded
residual (§ 2.5), not something the exclusion pretends away. **That reasoning is load-bearing, so the one
path that could break it is closed explicitly:** when W1's node id is *recovered* rather than returned —
§ 5.2's ambiguous-create scan — the recovery must prove the matched item is **new** relative to the
snapshot's pre-existing match set, or the premise "this operation created it" would be assumed rather
than established, and W2 could land on a card the operation never created.

**With that, every surviving recognized entry field is accounted for, in four buckets:**

| Bucket | Fields |
|---|---|
| **checked** — merge-written collections | `changeEpics`, `attributionWarnings`, `runBaseline` |
| **checked** — the commit field | `status` |
| **written, excluded from the check, with the reason recorded** | `title`, `description`, `notes` (outright-set), `id` (no snapshot value) |
| **never written**, so no check can apply — not an exclusion | the two board-owned timestamp stamps, which have no writable carrier |

The two checked categories are therefore **exhaustive over what this store writes** rather than merely a
list, and a later reviewer can find no uncategorized field to hang a third check on — nor read the fourth
bucket as an *exclusion*, which would license writing those fields blind rather than not writing them at
all. Task 1.4 records the mapping's actual field partition and task 3.5 gates that the four buckets sum
to it, so the exhaustiveness claim is checked rather than asserted.

### 2.4 The created item is outside the check entirely

An item this operation created at W1 is **outside the pre-write check**, and that is a consequence of
§ 2.3's `id` argument rather than a new exemption. The snapshot could not read it — it did not exist — so
there is no snapshot value to compare against, and any rule invented to fill the gap would be worse than
the exclusion: comparing the live field to its *intended* value would halt every creation at its first
protected write, and comparing it to a "just created" baseline would require this slice to know which
fields the mapping already populated via the creation call, which is precisely the mapping it must not
restate. **The load-bearing reason is the absence of a snapshot value, and it is the only one stated as
decisive.**

What is *not* claimed, because it would be false, is that **no other actor knows the item exists**: W1
puts a visible card on the board. The weaker and true statement is that no other actor has had reason to
touch an item this operation created moments ago, and any that does falls under § 2.5's attestation like
every other concurrent-edit hazard. This covers the created item's protected W3 fields **and** its W4
`status`, which is `absent` until the commit (§ 1.3) rather than a transition from anything. **No third
check is added to close it:** a W4 check against an `absent` status would be a check with no snapshot
value to compare against, which is the very gap that makes the exclusion necessary.

**And this exclusion is not a quiet second exemption from *never a blind write* — it is that obligation
discharged vacuously.** The obligation is a **lost-update** rule: do not overwrite a value that changed
after you read it. On an item **this operation created moments ago** there is no prior value any actor
could have written — every mapped field starts empty — so there is **no update to lose**, and a write onto
it cannot be the thing the rule forbids. The check is skipped only where it would have nothing to compare.

### 2.5 The check is not a lock, and this design does not pretend otherwise

A **one-round-trip TOCTOU window** remains between the check and the write. `ptp-backlog`'s no-locking
stance is inherited unchanged, and its attestation rule extends by exactly one clause:

> **Invoking a backlog writer is the user's attestation that no human is concurrently editing the
> board**, and the pre-write check is a best-effort detector layered on that attestation — never a
> substitute for it.

### 2.6 The board does not enforce the transition table; ptp's writers do

This is new with the board and is stated rather than left to be discovered. A human can drag a card from
one status column to another in one gesture. That **is** a transition, and **no guard saw it** — ptp
neither prevents it nor claims to. The transition table constrains **ptp's writes**.

Two consequences:

- **Every guard's *from* row is evaluated against the snapshot**, and the pre-write check on `status` is
  what stops ptp committing a transition whose *from* row the board has since invalidated. On a
  difference the operation halts at the commit row and reports the field, the snapshot's value, and the
  value found — which is exactly the right outcome, because the guard was evaluated against a state that
  no longer holds.
- **No sentence of this slice may describe the table as enforced by the store.** The table, its rows, and
  its guards are `ptp-backlog`'s and are cited here; none is reproduced, none is amended, and no new
  guard is added.

---

## 3. The partial-failure contract — the write journal

### 3.1 Shape

Before dispatching **anything**, the operation builds an in-memory **write journal**: **one row per planned
field**, in dispatch order.

| column | meaning |
|---|---|
| `#` | ordinal within the journal — ordered by **dispatch**, and within one dispatch by canonical field order |
| `dispatch` | the **carrier write** that carries this row. Rows sharing a carrier share this value (§ 1.6); it is what makes two rows with one outcome visibly one physical write |
| `entry` | backlog id — or the item's **board node id** when no `id` has been written yet |
| `field` | the mapped field, or a creation marker for W1 |
| `intended` | the intended value, elided past a stated length |
| `outcome` | exactly one of the six below |

**One row per planned *field*, not per planned *write*, and the distinction is § 1.6's.** Several fields can
share one carrier and therefore one physical dispatch, so "one row per write" and "`#` is the dispatch
position" would contradict each other outright: the rows of one body write would all have to claim the same
position. Splitting the two columns resolves it — `#` totally orders the rows, `dispatch` groups the ones
that go out together — and it keeps what the journal is **for**, which is answering *which **fields** landed*
rather than *how many calls were made* (the call count is reported separately, § 3.6 item 5).

The shape is well defined **because** § 1.1's stages are disjoint and together cover every mapped field
exactly once, so no field appears twice; and because § 1.6 assigns every planned row to exactly one carrier,
so the `dispatch` grouping is a partition rather than an overlap.

### 3.2 The six outcomes — exhaustive and mutually exclusive

| outcome | meaning |
|---|---|
| `landed` | dispatched and acknowledged |
| `landed (verified by re-read)` | the response was **ambiguous** and a re-read (or, for W1, the § 5.2 scan) found the intended value present |
| `skipped-identical` | the intended value already equalled the confirmed current value, so **nothing was dispatched** (see § 3.2.1 for how "current" is established) |
| `failed` | dispatched and rejected; **or** an unambiguously **pre-application** failure whose bounded retries were exhausted — a connection refused, a DNS failure, a rate-limit response that performed no mutation — the write provably never reaching the store; **or** ambiguous with a re-read showing the value **absent** |
| `not-dispatched` | never sent: the row at which the operation **halted** on a pre-write-check difference **or on a verification read that could not be completed**; **every other non-`skipped-identical` row of that same carrier, whatever its ordinal** — a carrier is unwritable in part, so a halt before its write means none of its rows was sent, the earlier ones included; plus every non-`skipped-identical` row **of a LATER dispatch** than the one that halted or first returned `failed`/`unresolved` |
| `unresolved` | dispatched, the response was **ambiguous**, and verification could **not** settle whether it landed — either the W1 row after an indeterminate § 5.2 scan, or **a field row whose post-dispatch verification read could not be completed within its retry budget**. A field write is resolvable by re-reading its one field *so long as that read succeeds*; when it does not, this outcome is what keeps the six exhaustive instead of nearly so |

**The exhausted pre-application class is `failed`, and it belongs there rather than in `unresolved`.**
§ 3.8 permits bounded retries for exactly the classes that are known to have applied **nothing**; when
those retries are exhausted, the write's fate is not unknown at all — it is known **not** to have applied.
`failed` is therefore the honest row, and `unresolved` would over-report doubt the operation does not have.
It matters that this is written down: an implementer who reads `failed` as *dispatched and rejected* alone
would find this class unclassified and the six-way partition incomplete.

**The halt propagates backwards across its carrier, not only forwards, and the partition depends on it.**
On a shared carrier a check that halts before the carrier write means **none** of that carrier's rows was
sent — including a row whose ordinal precedes the halting one and whose own check passed. Such a row is
`not-dispatched` too; only rows already decided `skipped-identical` keep that outcome, their value having
been correct without any write. Without the backwards rule an earlier sibling would carry **no** outcome at
all, which is the one way § 1.6's carrier model could have broken this partition.

**Exhaustive means exhaustive, including the two awkward rows.** A pre-write-check difference — or a
verification read that could not be completed — halts *before* dispatching, so that row is
`not-dispatched` and **never** `failed`; `failed` requires a write to have been sent. An indeterminate
ambiguous create — or an ambiguous **field** write whose verification read could not be completed — was
sent but cannot be judged, so it is `unresolved` and **never** `failed`, which would assert it did not
land.

Note the asymmetry the two `unresolved` cases keep: the **verdict** `unresolved-create` remains W1-only,
because only a create can leave *an item's existence* in doubt; an unresolved field row leaves a **known**
entry's **one field** in doubt, which the ordinary `uncommitted-partial` report can name exactly.

#### 3.2.1 `skipped-identical` and the pre-write check are decided together

For a **checked** row the check runs before the **decision**, not merely before a dispatch — otherwise a
row could be marked `skipped-identical` off the snapshot alone, a concurrent hand edit after the snapshot
would go undetected on exactly the fields the check exists to protect, and the operation would still
proceed to commit. So for each such row, re-read that one field and then:

| re-read vs snapshot | re-read vs intended | outcome |
|---|---|---|
| **differs** | — | **halt** — the write is not dispatched, that row is `not-dispatched` |
| equals the snapshot | **equals** intended | `skipped-identical` |
| equals the snapshot | differs from intended | **dispatch** the write |

For a row that is **not** checked (the outright-set scalars) there is no re-read, so "current value" means
**the snapshot's** value, and `skipped-identical` is decided from it. Naming which source applies to which
row is the point: "current" is otherwise ambiguous exactly where it matters.

**A row targeting the item this operation created at W1 has no "current value" at all, so it is always
dispatched.** The snapshot could not read that item and the check does not apply to it (§ 2.4), so neither
source exists for its W2 `id` row or for any of its W3 rows — and inventing one would be the same mistake
§ 2.4 already refuses. Such a row is therefore **never** `skipped-identical`: it is dispatched
unconditionally, and its outcome is one of the remaining five. That closes the last gap in the claim that
every planned row carries exactly one of the six, and it costs nothing — the only value it could
redundantly write is a clear of an already-empty field on a brand-new item.

**`skipped-identical` is reported as itself and never as `landed`**, so the report never claims a write
that did not happen. It is **not** the same thing as `ptp-backlog`'s no-op *operation* refusal (a `status`
write that changes nothing, refused rather than reported as success) — that rule is inherited unchanged
and applies to the operation, whereas this outcome is a per-field dispatch optimization.

### 3.3 Fail-stop, never fail-forward

On the **first** row that is `failed` **or `unresolved`** the operation **halts**, marks every remaining
row of a **later dispatch** `not-dispatched`, and reports the journal in full.

**Fail-stop propagates at DISPATCH granularity, not row granularity, and stating it the other way would
contradict § 1.6 outright.** A failing carrier write's other changed rows were **physically sent** with it,
so they take that write's outcome — `failed` or `unresolved`, together — and calling a later-ordinal
sibling of the *same* dispatch `not-dispatched` would assert it was never sent when it demonstrably was.
So the forward rule reaches only rows the operation had **not yet dispatched**, which is exactly the rows
of every later dispatch. Only `skipped-identical` rows are exempt in either direction, their value having
been correct without any write. Together with § 3.2's backwards rule for a **halt** — where the carrier
write was never sent, so *all* its non-skipped rows are `not-dispatched` — every planned row of every
carrier still carries exactly one outcome, and the two rules never disagree because they cover disjoint
cases: the halt case (nothing sent) and the failure case (the carrier write was sent and failed). It **never** continues in the hope that the rest
will succeed. `unresolved` halts for a stronger reason than `failed` does: continuing past a row whose
outcome is **unknown** would build later writes on an unverified premise.

### 3.4 No compensating writes, ever

Three reasons, any one sufficient:

1. The last write **just failed**; issuing a destructive write into that same failing channel is not a
   recovery strategy.
2. A `failed` row may reflect a lost **response**, not a lost write, so a "rollback" can delete work that
   in fact succeeded — or, on a mis-resolved item, someone else's card.
3. `ptp-backlog` ships **no delete operation** for backlog entries at all. A compensating delete would
   smuggle one in through the **error path**, where it is least reviewable.

### 3.5 The six terminal verdicts

| verdict | condition |
|---|---|
| `complete` | **every planned row** is `landed` / `landed (verified by re-read)` / `skipped-identical` — the W4 row included **when the operation plans one** |
| `refused` | **nothing was dispatched** — an inherited refusal, the backstop refusal, a **snapshot that could not be completed** (of which § 5.2's unestablishable match set is one instance), or a pre-write-check halt at the first planned row |
| `uncommitted-partial` | dispatch began, **at least one planned row did not succeed**, and **no orphan remains** — W1 did not land, the operation planned no W1, **or the item W1 created has since been removed from the board**. Because W4 is last and the operation is fail-stop, **no `status` write can have *landed***, so every touched entry keeps its **prior** status. The landed set may be a proper subset **or empty** — the very first dispatched write failing is this verdict, not `refused` |
| `uncommitted-partial (orphan item)` | the same failure condition **and** W1 landed **and the item is still there**, so an item exists on the board that is not yet a complete entry (its status is **absent**, not prior — § 1.3) |
| `unresolved-create` | W1's response was **ambiguous** and the board scan could not settle whether an item was created (§ 5.2). Reachable **only** at W1, so only for `/ptp:backlog-add` |
| `unresolved-commit` | the **W4** row is `unresolved` — the commit write's response was ambiguous and its verification read could not be completed — so the transition **may or may not** have committed. Reachable **only** at W4, and only for an operation that plans one |

**The six are exhaustive and mutually exclusive.** The two `unresolved-*` verdicts are not a function of
the journal's success/failure shape alone — each records that **one specific row's own outcome is
unknown** — so they are **separated out first**, and they cannot collide because fail-stop halts at the
*first* `unresolved` row: an operation that reaches W4 at all had no unresolved W1. **Each exists because
every alternative is a lie.** For W4: reporting `uncommitted-partial` would assert no transition
committed, and reporting `complete` would assert one did, while the truth is that nobody knows.

The remaining four then partition on **three** questions asked in this order: **did every planned row
succeed; was anything dispatched; does an item this operation created still exist on the board?**
Every-row-succeeded is `complete`; otherwise nothing-dispatched is `refused`; otherwise **an orphan
remaining is `uncommitted-partial (orphan item)` and only its absence is the bare `uncommitted-partial`**.
The order is what makes the two `uncommitted-partial` forms **disjoint rather than nested**. **"Landed" is
not sufficient for the orphan form, and the third question is asked about the item rather than about the
row for that reason:** a human may delete the item mid-sequence, in which case W1 landed yet there is no
orphan to name or repair, so that case takes the bare form and the report says the item **disappeared**
instead of naming an orphan that is gone.

Four consequences worth stating because each is a trap:

- **An operation that plans no `status` write reaches `complete` with no W4 row.** A field-only
  `/ptp:backlog-edit` plans no `status` write, so W4 is empty for it — the stage table already scopes W4
  to *whichever operation writes `status`*. Such an operation succeeding is `complete`; the status-commit
  invariant is **vacuous** there, not violated, and it must **never** be reported `uncommitted-partial`
  merely because no `status` write was dispatched. `/ptp:backlog-add` by contrast always plans a W4
  (`pending`).
- **A first-write failure is `uncommitted-partial` with an empty landed set, never `refused`** — a refusal
  asserts the store was never touched, and a dispatched-then-failed write cannot promise that.
- **"No `status` write can have landed" is the correct claim; "none can have been dispatched" would be
  false.** W4 *can* be the failing row — a rejected commit write, or an ambiguous one whose re-read shows
  the value absent — and on a status-only operation W4 is the *only* row and therefore the first one
  dispatched. Being last stops anything from being dispatched **after** the commit; it does not stop the
  commit itself from being attempted and failing. The guarantee is unaffected, because a failed write took
  no effect. The journal reports that row `failed` rather than pretending it was never sent.
- **The claim stays true only because `unresolved-commit` was separated out.** A W4 row whose outcome is
  **unknown** is the one case in which a `status` write may in fact have landed, so it is **not**
  `uncommitted-partial`: it has its own verdict, which asserts nothing about the entry's status.

**One crossing the partition does not name, and it is named here rather than left to inference:
`unresolved-commit` on a *creation*.** Because the two `unresolved-*` verdicts are separated **first**,
such an operation never carries the orphan label — yet W1 landed, so an item exists whose `status`
**may or may not** have been set. If it was not, that item is an orphan with an absent `status`, which is
structural and **withholds the ready set for the whole backlog**. The verdict is still
`unresolved-commit` and the orphan label is still withheld — asserting an orphan would assert the commit
failed, which is exactly what is unknown — but the **report** SHALL, for a creation reaching this
verdict, additionally state that the item's `status` may be absent, that an absent `status` withholds the
ready set, and that the user should inspect the item and, only if `Status` is unset, apply § 5.4's
identity-landed repair. It SHALL assert neither outcome. The two `unresolved-*` verdicts are alike in
this: each names one unknown and refuses to spend it.

**The one thing every consumer of a non-`complete` verdict must not do: read "no `status` write landed"
as if it covered `unresolved-commit`.** The claim in § 1.3's consequence 1 and in `uncommitted-partial`'s
row is *no `status` write can have **landed***, and it is true of **five** of the six verdicts.
`unresolved-commit` is the deliberate exception — that is the entire reason it was separated out — so on
that verdict the entry's status is **unknown**, and it may hold the **committed** value. Every downstream
contract that names a resulting status on a failed write group is therefore scoped:

> **On any verdict other than `unresolved-commit`, a failed write group leaves the entry at the status the
> snapshot observed and this operation committed no transition. On `unresolved-commit`, the status is
> UNKNOWN: the report SHALL name both possibilities, SHALL NOT assert either, SHALL NOT prescribe a
> residual shape, and SHALL direct the user to inspect the item before any repair or retry.**

This binds § 6.3's *a partial WRITE 2 always leaves the entry `in-progress`*, § 6.6's `take-failed` row and
its *unchanged `pending`*, and § 6.4's *a partial resume write leaves the entry `blocked`* — each of which
is true **except** under `unresolved-commit`, and each of which is stated with that exception rather than
absolutely. **A retry rule inherits the same scoping:** `/ptp:backlog-continue`'s "a later bare
re-invocation converges" holds because the candidate predicate survives — but if an unresolved `done`
commit in fact landed, the predicate no longer holds and the entry is simply finished, so convergence is
claimed only where the commit is known not to have landed.

**`committed-partial` is absent because § 1.3 makes it unreachable.** Its absence is a derivation from the
single-status-write backstop, not an omission.

### 3.6 The report — what a partial failure must say

Additional to the inherited report obligation, never replacing it. A non-`complete` verdict SHALL report:

1. the **verdict**, by name;
2. the **journal in full** — every row with its outcome, so *which items and which fields landed and which
   did not* is answered exactly, never summarized as "partially applied";
3. the **status of every touched entry**, phrased as what this operation knows: for a **pre-existing**
   entry, the status the **snapshot observed**, with the statement that **this operation committed no
   transition** — not a claim that no one else changed it, since the check is a detector and not a lock;
   for an item created by this operation, that its `status` is **absent** rather than prior; and for an
   entry whose write failed not-found, that the **item disappeared from the board** rather than any status
   at all. The invariant reported here is always *this operation committed no transition*, never the
   stronger *the entry is certainly still where the snapshot saw it*;
4. for a pre-write-check halt: the field, the snapshot's value, and the value found;
5. the **number of calls dispatched**;
6. the **repair path**, honouring the re-run asymmetry of § 3.7;
7. the verdict-specific content of § 3.7 and § 5.4 — and, when § 4's residual was produced, § 4.5's
   four-part obligation in full.

### 3.7 Re-run safety is asymmetric, and the report must say which case applies

| operation | re-run after `uncommitted-partial`? | why |
|---|---|---|
| `/ptp:backlog-edit` | **converges** | the landed values become `skipped-identical` on the next pass, so the second run completes the same intent |
| `/ptp:backlog-add` | **does NOT converge** | it allocates a **fresh id** and creates a **second item** |

So a creation's partial-failure report **never** directs a re-run of the add. Which repair it *does*
direct depends on **whether W2 landed**, and § 5.4 states the three cases, because conflating them would
name a repair the user cannot perform.

### 3.8 Rate limits, timeouts, and the ambiguity rule

One operation is now **O(fields)** calls instead of one write, so transport failure stops being rare.

- **Retry only what is unambiguously pre-application** — a secondary-rate-limit or 429 response that
  performed no mutation, a connection refused, a DNS failure — **bounded** attempts with backoff. The
  transport mechanics belong to `0042_02`'s tool namespace; what this slice fixes is **which classes are
  retryable**.
- **Never retry an ambiguous outcome** — a timeout, a 5xx, a connection closed mid-request. Resolve it by
  **re-reading the single field** and comparing to the intended value: present →
  `landed (verified by re-read)`; absent → `failed`, and the operation halts. **Ambiguity is resolved by
  re-read, never by retry.** For a **field** write this is **exact so long as the field can be read** —
  a field is readable on its own whatever carries it. Stated at carrier granularity (§ 1.6): a write sets
  one field of one item only for a **single-field carrier**; a shared carrier's write sets every field it
  holds, so the verification re-reads **each** of that write's planned fields before settling their rows.
  Either way the resolution is exact, because reading is per field even where writing is per carrier.
- **When the verification read itself cannot be completed, the row is `unresolved` — the honest floor.**
  The read may be **retried freely within a bounded budget**, since a read is idempotent and cannot
  half-apply. If that budget is exhausted the write's fate is genuinely unknown: it is **not** `landed` and
  **not** `failed`, either of which would assert more than is known. For a W3 payload row the verdict is
  `uncommitted-partial` (or its orphan form) and the operation halts, so no commit follows and the entry
  keeps its prior status. For an unresolved **W4** the verdict is `unresolved-commit`: nothing is
  dispatched after W4, so the entry either committed cleanly or did not move at all — a committed-partial
  state is still unreachable, and every payload row had already reached its intended value. Only the
  **transition** is in doubt, and the report says exactly that rather than naming a status it does not
  know.
- **Cost is reported, not capped.** The report states the number of calls dispatched. No ceiling refusal
  is added: a cap would make a legitimate large operation impossible with no safe alternative.

---

## 4. The `runBaseline`-clear decision

### 4.1 The problem, stated precisely

An edit that **settles** a stale `in-progress` entry — any disposition, the ungated reset of the
availability table's first row, a cancellation, and the out-of-enum-`status` repair — must clear
`runBaseline` "in the same write" as the settling `status` transition. There is no same write. Two
dispatches, one order to pick:

| Order | Dispatch sequence | Residual when it lands partially |
|---|---|---|
| **A** | every reconciliation append → clear `runBaseline` → write `status` | **`in-progress` with a null baseline** — unreconcilable, nothing to diff |
| **B** | write `status` → the appends → clear `runBaseline` | **a settled entry with a stale baseline**, and possibly **without its reconciliation appends** — a false crash signal a later run may silently destroy, over a record that was never written |
| **B′** | every reconciliation append → write `status` → clear `runBaseline` | **a settled entry with a stale baseline**, its appends durable — the **steelman**, and the only rival ground 1 does not reach |

**B′ is named explicitly because ground 1 does not defeat it and the decision must not appear to rest on
a rival that was never the strong one.** Ground 1's information-losslessness argument turns on the
appends landing before the clear; B′ satisfies that too, so against B′ ground 1 is **silent**. What
defeats B′ is grounds 3 and 4 — and § 1.2's independent, exhaustive check that `status`-last is
better-or-equal in **every** status-writing operation, of which a settling edit is one row and not a
special case. So the decision is over-determined: ground 1 rules out B, grounds 3–4 and § 1.2 rule out
both B and B′.

### 4.2 Decision

> **Order A. The `runBaseline` clear is a W3 payload write, dispatched in the schema's canonical field
> order — which places it **after `changeEpics` and `attributionWarnings`**, the two reconciliation
> appends — and the settling `status` write is the W4 commit, dispatched last of all. The accepted
> residual is an entry left `in-progress` with a null `runBaseline`.**

**Two corrections to how that decision is usually stated, and the second supersedes the first.**

*First*, the clear is **not "last among the payload writes"** as a matter of field order: the canonical key
order is `id`, `title`, `description`, `status`, `changeEpics`, `attributionWarnings`, `runBaseline`,
`createdAt`, `updatedAt`, `notes` — so `notes` **orders after** `runBaseline`. What ground 1 requires is
only that the clear not precede the reconciliation appends, which canonical order guarantees.

*Second, and decisively under the landed mapping*: **`changeEpics`, `attributionWarnings`, `runBaseline`,
and `notes` all ride ONE carrier — the item body — so they are ONE dispatch (§ 1.6), not four.** Canonical
order therefore orders the **rows within** that dispatch, not four separate writes in time. Three
consequences, and they simplify the decision rather than complicate it:

- The appends and the clear **co-land atomically**, so ground 1's "the clear lands only after the appends
  landed" is satisfied **a fortiori** and could not be violated even by a differently ordered schema.
- The halt path's `notes` line **cannot fail after the clear landed** — they are the same write. Any
  statement to that effect (including an earlier form of this very paragraph) is wrong.
- **What the decision actually governs is therefore: the BODY write precedes the `status` write.** Those are
  genuinely two carriers and genuinely two dispatches, which is exactly where a partial failure can fall.
  Read that way the decision is unchanged, its accepted residual is unchanged, and its four grounds all
  still apply — the canonical-field-order framing is the **planning** order, and it is what would carry the
  argument if these fields were ever placed on separate carriers.

### 4.3 The four grounds

**Which ground is decisive, stated once so two sections do not each claim the title.** Ground 1 is the
**derivation** — it is what makes the accepted residual *cost-free for this operation*, and it is the
reason the residual is acceptable at all. Ground 3's third bullet is what makes the **rejection of B and
B′ decisive** — fail-stuck beats fail-open. They answer different questions ("is A's residual tolerable?"
and "is B′'s worse?"), so neither displaces the other, and no artifact of this slice may present ground 1
as the reason B′ is rejected.

**Ground 1 — the residual is information-lossless, and this is a derivation rather than a preference.**
The canonical field order is `changeEpics` (before) `attributionWarnings` (before) `runBaseline`. W3
**plans its rows in that order** and the sequence is **fail-stop**, so the baseline clear can only ever
land **no earlier than** every reconciliation append of the same operation. Everything the baseline was
evidence **for** — every recovered prefix reconciliation materialized into `changeEpics`, and every
warning it left in place — is already durable at the moment the baseline is discarded.

**"No earlier than", not "after", and the difference is the carrier model rather than a hedge.** Under the
landed mapping the appends and the clear share the body carrier, so they **co-land** in one dispatch:
there is no moment at which the clear has landed and an append has not. That satisfies this ground **a
fortiori** rather than by the ordering, and the ordering is what would carry it if the fields were ever
placed on separate carriers. Stating the ground as *the clear lands **after** the appends* would assert a
temporal separation the landed mapping does not produce.

Order B has no such guarantee. With `status` first, a failure can settle the entry **before** the
recovered prefixes are written, destroying the evidence *and* the record derived from it in one stroke.
Task 1.2 STOP-gates the field order, because if it ever changed this ground would have to be re-derived
rather than merely re-worded.

**Ground 2 — the residual is a state the contract already specifies completely.** `ptp-backlog` already
defines `in-progress` with a null `runBaseline`: it is **not reconciled** (there is nothing to diff),
**the gate still applies** — the gate's trigger is `in-progress` plus a status-changing instruction, never
*staleness* — evaluated on the entry's existing `changeEpics` and `attributionWarnings` holdings, and any
refusal **states that no diff was possible**. The only published sentence that becomes false is *"Only a
hand edit can produce this state"*, which is a **provenance clause, not a rule**. Nothing downstream needs
inventing, and § 4.4 amends exactly that clause and nothing else.

**Ground 3 — order B's residual is strictly worse in three ways, one of them unrecoverable.**

- **Settled to `cancelled` → a permanent phantom.** `cancelled` is terminal; the runner never takes a
  `cancelled` entry, and every settling path keys on `in-progress`. **No writer could ever clear that
  baseline.** The cancellation guard's mandatory clear exists precisely to prevent this state, so order B
  would break the very guard it is implementing.
- **Settled to `pending` → silently destroyed evidence.** It is not *stale* (staleness requires
  `in-progress`), so nothing flags it and nothing gates it — and because `pending` is exactly what the ready
  set holds, the **next take overwrites** the baseline. The value is not merely noise; it is evidence
  destroyed without a report.
- **Settled to `blocked` → the same destruction, by a different route, and the route matters.** The "next
  take" argument does **not** apply here: the runner takes only `pending` entries, so a `blocked` entry is
  never taken and its lingering baseline is not overwritten that way. What reaches it instead is
  `/ptp:backlog-continue`, whose candidate predicate is exactly *`blocked` with non-empty `changeEpics`* and
  whose resume write **clears `runBaseline`** — or a `blocked` → `pending` reset followed by a take. Either
  way the value is discarded **without ever being reported**, which is the defect; but it is discarded by a
  writer that meant to clear it rather than by one that never knew it was there, so this bullet is a real
  cost and **not** the unrecoverable one. Stating it as "the next take overwrites it" would be simply
  false for `blocked`, and the two routes are separated here rather than lumped.
- **And decisively: order B leaves a *settled* entry.** It has left the gate, so the user is never asked
  again. Order A leaves an **unsettled** entry the gate still holds. **Fail-stuck is the correct direction
  when the alternative is fail-open.**

**Ground 4 — order B would be a per-operation exception, and the exception leaks.** `status`-last is
derived across **every** status-writing operation (§ 1.2), not chosen for settling edits. Carving an
exception here would license writing `status` first at the runner's take as well — where the resulting
`in-progress`-with-null-baseline entry holds **no** `changeEpics`, is genuinely stranded, and needs a hand
repair. Order A's take residual is instead `pending` with a baseline set: inert, and overwritten by the
next take. One rule applied everywhere beats two rules with a boundary to police.

### 4.4 What is honestly given up, and the one sentence that changes

Order A cannot recover a prefix minted by a crashed run that reconciliation did **not** already
materialize, because after the clear no diff is possible. For **this** operation's own reconciliation that
set is empty, by ground 1. It is **not** empty for a **later** crash on the same entry: once the residual
exists, a second crash's folders can be recovered only from the report, never by diff. That is the cost,
and it is named rather than argued away — which is exactly why § 4.5 obligation 2 requires the cleared
value verbatim.

The published provenance clause is MODIFIED to read, in substance: this state is reachable by a hand edit,
**or by a settling write group whose baseline clear landed and whose status commit did not**. No rule
attached to the state changes: it is still not reconciled, still gated on existing holdings, and every
refusal still states that no diff was possible.

### 4.5 The detection rule and the report obligation

**Layer 1 — in-operation, by the journal, exact and always available.** The operation that produces the
residual is the one that reports it, and it infers nothing:

> An operation whose `runBaseline` row's outcome is `landed` or `landed (verified by re-read)`, **and whose
> snapshot value for that field was non-null**, **while** its W4 row's outcome is `failed` **or**
> `not-dispatched`, **has produced the residual** and SHALL name it.

**`unresolved` is excluded from the commit-row condition, and excluding it is forced by § 3.5.** An
`unresolved` W4 is the one case in which the `status` write **may have landed** — that is why
`unresolved-commit` exists as its own verdict. Layer 1 fires only where the residual is **known** to have
been produced, and obligation 1 below says in terms that *the transition was not committed, so the entry is
still `in-progress`* — an assertion that would be **false** whenever the unresolved commit in fact landed.
So an operation whose baseline clear landed and whose commit is `unresolved` reports the
**unknown-status** shape instead: it states that the baseline **was** cleared (which is known), that the
transition **may or may not** have committed (which is all that is known), prints the cleared value
verbatim — obligation 2 still applies, the value being gone either way — and directs inspection before any
retry. It does **not** claim the entry is `in-progress`, and it does **not** claim the residual exists.
Layer 2's predicate settles it after the fact, on inspection, exactly as it settles any other observer's
question.

**`skipped-identical` is deliberately NOT in that list, and excluding it is the whole point of layer 1
being exact.** A `skipped-identical` baseline row means the field was **already null** — nothing was
cleared, so this operation produced nothing. Such an operation has *encountered* a **pre-existing**
residual, not created one, and obligation 2 below could not be met by it anyway: there is no cleared value
to print verbatim. Conflating the two would make a re-issued instruction (§ 4.5 obligation 3, where the
clear re-dispatches as `skipped-identical` by design) report itself as having destroyed a baseline it never
saw. So the two are reported differently: the **producer** names the cleared value and the four
obligations; an operation that merely **met** the state reports it as pre-existing, states that no diff was
possible, and prints no cleared value it does not have. Layer 2's predicate makes no such distinction, and
does not need to — it answers *is the entry in this state*, never *who put it there*.

**Layer 2 — after the fact, by a predicate over store state, for any later invocation:**

> `status` is `in-progress` **and** `runBaseline` is null.

Every consumer of the state — `/ptp:backlog-edit`'s gate refusal and report, the runner's every-rung
listing of entries left `in-progress` (§ 6.7), **and `/ptp:backlog`'s own view** — SHALL **distinguish
the two shapes**, baseline set versus baseline null, rather than collapsing them, because only the first
has a diff available.

**The view is the consumer that needs an amendment rather than a citation, and it is the one a naive
reading would miss.** `/ptp:backlog`'s published stale flag is keyed on `in-progress` **and a non-null
`runBaseline`**, so the residual — `in-progress` with a **null** baseline — fails the predicate and is
flagged by nothing. It is also outside the ready set and unreachable by the runner, so without an
amendment it appears **nowhere** in the read-only view. That published requirement is therefore MODIFIED
by this slice (§ 7.1's read-side carve-out does not reach it: what makes it false is a **write**-side
fact), on three counts at once — its "single write" clause is a member of § 1.5's class, its "file read"
noun survives a store with no file, and its predicate does not cover the new shape. The wording keeps
the inherited conditional register: **no sentence asserts that a crash occurred.**

**The report obligation.** An operation that produces the residual SHALL name, for that entry:

1. that the baseline **was cleared** and the transition was **not committed**, so the entry is still
   `in-progress` — never "the edit partially applied";
2. **the cleared value verbatim** — the prefix set that was in `runBaseline`. It is gone from the store,
   and this report is now its only record. A strengthening beyond the ordinary journal obligation, costing
   one line;
3. that a **re-issued identical instruction converges** — the reconciliation appends and the clear both
   re-dispatch as `skipped-identical`, leaving only the commit — **and** that reconciliation will **not**
   re-run, there being nothing to diff, so the disposition must be restated and will be evaluated on the
   entry's existing holdings alone;
4. that the entry **remains gated**, so nothing has silently settled — and, where the settling edit was a
   cancellation, that the cancellation guard **re-applies in full** on the next attempt, its
   acknowledgement included.

### 4.6 Two states this decision keeps unreachable

- **`in-progress` with a null baseline from the runner's take** — impossible, because `status` is
  dispatched last and only after `runBaseline` landed. The take's partial state is `pending` with a
  baseline set.
- **`done` from a partial write** — impossible, because `status` is the single last dispatch of its group,
  so `done` is either fully committed or never written. This is a **check** on *recovery never yields
  `done`*, not a restatement of it, and it adds no rule.

---

## 5. Creation — the one irreducible ambiguity

### 5.1 W1 is the exception to the exactness argument

§ 3.8's exactness covers **field writes only**. **W1 is not a field write**, and an ambiguous **create** is
the one outcome a single-field re-read cannot resolve: if the create's response is lost there is **no
field to re-read and no board node id to read it from**, so neither `landed (verified by re-read)` nor
`failed` can be asserted honestly — and a retry is **worse here than anywhere else**, because a create
that in fact landed would yield a **second item**. The journal's board-node-id fallback is unavailable
too, so § 3.6's obligation to *name the orphan* cannot be met by the ordinary path.

### 5.2 The scan, read against the snapshot's match set

An ambiguous create is resolved by a **board scan** — a read, never a write — through `0042_03`'s read
path, for an item matching the creation payload. The results are read **against the snapshot's
pre-existing match set, never in isolation**:

| scan result, compared to the snapshot's match set | resolution |
|---|---|
| exactly **one new** match — one match not in the snapshot's set — **however many pre-existing matches the scan also finds** | W1 is `landed (verified by re-read)`; the node id is **recovered from the scan** and the operation continues normally |
| **no new** match — every match is already in the snapshot's set, the no-match case included — from a scan that **completed** | **nothing new was created** → W1 is `failed` and the operation halts |
| **more than one new** match, or a scan that **did not complete** | **unresolvable** → the W1 row is `unresolved` and the verdict is `unresolved-create` |

**The rows partition on the count of *new* matches — 0, exactly 1, more than 1 — crossed with whether the
scan completed, which is what makes them exhaustive.** Pre-existing matches are subtracted first and then
ignored, deliberately: a scan that finds one pre-existing match **and** one new one is the **first** row,
not an unclassified case. That combination is reachable — an earlier partial creation can leave an orphan
whose payload matches a recomposed one — so counting *total* matches rather than *new* ones would strand
exactly the case the match set was introduced to handle.

**A match set that cannot be established is not one of these rows** — it is a **snapshot failure**, and the
snapshot precedes W1. Such an operation **halts before dispatching anything**: nothing is created, the W1
row is `not-dispatched`, and the verdict is `refused`. Classifying it `unresolved-create` would report that
an item **may** exist when no create was ever attempted.

**Why the comparison is not optional.** A payload is only as unique as its title and body, and this store
positively invites duplicates: a human adds cards in one click. A scan read in isolation would treat a
**pre-existing** card as proof that W1 landed, and the operation would then dispatch **W2** — writing its
freshly allocated `id` onto a card it never created, silently corrupting an unrelated entry. That is also
exactly what § 2.3's exclusion of `id` from the check rests on ("onto an item **this same operation**
created"), so the novelty test is what keeps that exclusion honest along the recovery path.

**Two residuals, named rather than closed.** A human creating an identically composed card inside the same
window is indistinguishable from the operation's own create. And the residual runs the other way too: a
human who **edits** the just-created card's title or body inside the same window makes it stop matching, so
a **completed** scan finds no new match and W1 is recorded `failed` — while in fact it landed, leaving an
id-less card the report will not name. (A human who **deletes** it instead is harmless: `failed` is then
also the true state.) So `failed` asserts *nothing was created* **given § 2.5's attestation**. **There is no
refusal backstop for this residual, and § 5.3 explains why:** an id-less card is an **unmanaged item**, so
it blocks nothing and no later invocation is forced to confront it. The only channels that surface it are
the view's **unmanaged-item report** and this operation's own terminal report — both of which name it and
neither of which compels action. That is a genuinely weaker backstop than an earlier draft of this design
claimed, and it is stated at its true strength rather than assumed away. Neither residual is a reason to downgrade every no-match scan to
`unresolved-create`, which would forfeit the exact answer the scan usually gives.

**"Bounded" bounds the effort, never the conclusion.** Only a scan that **enumerated every item in the
project** may yield the `failed` row, because `failed` asserts *nothing was created*, and a scan that
stopped early cannot support that assertion: a false `failed` reports "nothing on the board", which invites
exactly the re-run this section forbids and the second item it would create. So the scan enumerates
**completely** — bounded by the board's size, which is also the read path's own bound — and a scan that
**cannot** be completed, for any reason, is treated exactly like one that failed: `unresolved-create`,
**never** `failed`. The **match predicate is the creation payload itself**: the composed title and body W1
was dispatched with, compared for equality through the read path. Nothing narrower is available, since the
entry's `id` is not written until W2 — which is also why two entries composed with an identical payload are
the "more than one match" row rather than a resolvable case.

### 5.3 The id-less card is UNMANAGED, not a lockout — and that is the sibling's call, not this slice's

Adding a card to a GitHub Project is **one click**; hand-editing a JSON file was deliberate. So a human
**will** create items with no `id` field, and so can a creation whose W2 did not land.

**`0042_03`'s landed membership rule decides what such an item is, and it is not a defect.** A board item
is an entry **iff** its `Backlog ID` is non-empty after trimming. An item with **no** value, or one empty
after trimming, is an **unmanaged item**: not an entry, excluded from `epics`, excluded from id allocation,
**reported by the view**, and explicitly **not a validation problem** — that slice carries a scenario named
*A whitespace-only backlog id does not lock writers out* precisely to forbid the reading this section
previously took. The **`malformed-entry` on `id`** case is the *different* one: an id that is **non-empty**
and not a well-formed `BK-NNNN`. That one **is** an entry, that one **is** a defect, and that one **does**
make the store writer-ineligible, because `max(id)+1` is undefined over it.

**Two distinct objects, therefore, and this slice must not merge them:**

| Object | What the read path says | Effect on writers |
|---|---|---|
| **no / whitespace-only `Backlog ID`** | **unmanaged item** — not an entry, not a problem, **reported by the view** | **none.** Blocks nothing, refuses nothing |
| **non-empty, malformed `Backlog ID`** | `malformed-entry` on `id` — an **id-space** defect | writer eligibility **refuses every backlog write** until repaired |

**The consequence for this section is a correction, not a softening.** An orphan left by a failed W2 falls
in the **first** row, so **it blocks nothing**, and the claim this design previously rested on twice — that
an id-less card refuses every backlog write and therefore "surfaces loudly at the next invocation" — is
**false**. Neither rule is weakened here; the mistake was attributing the second row's effect to the first
row's object.

**The real surfacing channel is the view's unmanaged-item report**, which `0042_03` requires, and it is
weaker than a refusal in exactly one way that matters: **nothing forces the user to act**. So the
obligation moves onto the report, which is where this slice can put it:

> An operation that may have left an item with **no `Backlog ID`** SHALL name **every such item it observed
> or holds a handle for** in its own terminal report — by **board node id and title** — SHALL state the
> **two** repairs (set the item's `Backlog ID`, or remove the item from the board), and SHALL state that
> until then such an item is **unmanaged**: invisible to every backlog reader except the view's
> unmanaged-item list, counted in no ready set, and **blocking nothing**. The report SHALL NOT claim that
> the item will refuse a later write, because it will not.

**Scoped to what the operation can identify — the obligation cannot be universal.** In the
`unresolved-create` case (§ 5.5) the enumeration may not have completed, so there may be **no node id and
no title to print**: the report names every **observed** candidate and says plainly that further
unobserved ones may exist. An obligation to name "the item" unconditionally would be unmeetable in exactly
the case that most needs a report.

The board node id locates the card for a **human** and is **not** an address any ptp command accepts.

### 5.4 The orphan item is not softened, and its repair is ordered

An absent `status` reads as a `malformed-entry`, which is structural, which withholds the ready set for the
whole backlog. That is loud and fail-safe, and it **stays**: `ptp-backlog` forbids defaulting an absent
required field outright — inventing a `status` would silently place an entry in the ready set, which is
exactly the failure a tolerant reader must not commit. **No compensating delete** either (§ 3.4).

The repair, by the identity row's outcome — three genuinely different cases:

| orphan | its defect | repair the report directs |
|---|---|---|
| W2 **landed**, a later payload write did not | the entry has an `id`; its `status` is **absent** — structural, so the ready set is withheld, but **not** an id-space defect, so a writer may still proceed | **in the sequence's own order**: first restore every not-landed payload field via `/ptp:backlog-edit` against that backlog id, **then** set the item's `Status` on the board to the intended `pending`. `/ptp:backlog-edit` is **not** offered for the absent `status` itself, which its status-legality step does not accept |
| W2 **`failed`** | the item has **no `Backlog ID`**, so it is an **unmanaged item** (§ 5.3) — **not** a defect and **not** an id-space lockout | **the manual board repair of § 5.3**: set the item's `Backlog ID`, or remove the item. **`/ptp:backlog-edit` is NOT offered** — it resolves its target by backlog id, which this item has none of. The report SHALL state that the item is **unmanaged** and **blocks nothing**, so nothing will force the repair later, and SHALL NOT claim it will refuse a subsequent write |
| W2 **`unresolved`** | **unknown** whether the item carries an `id` | **inspect first, then branch.** The report names the board node id and the intended backlog id, states that the `id` **may or may not** have been written, and directs the user to look at the item: if it carries the `id`, the first row's repair applies; if not, the second's. It **asserts neither** and offers **no** command as unconditionally correct |

**Why the order matters, on a ground weaker than the original but still real.** The superseded design
ordered this repair because a payload failure could leave detected `dependsOn` edges missing, so a
`Status`-first repair would publish an entry into the ready set **with the very edges meant to hold it
back absent**. That ground is **moot** here — there are no edges. **The ordering survives on the remaining
ground:** `status` is still the field that publishes the entry's state, and the payload a failure can
leave missing is still decision-bearing to a consumer. Setting `Status` to `pending` first publishes an
entry a runner may **take** before its `notes`, `changeEpics`, and `attributionWarnings` are there — a run
started against an entry whose own record of prior attempts and attribution is absent. That is a milder
failure than a wrongly-ready entry, and the repair is still ordered because there is **no cost** to
ordering it correctly and a real cost to the alternative. The report states the **order**, not merely the
two steps, because a repair performed the other way round reintroduces by hand precisely the state the
write path refuses to create.

### 5.5 The `unresolved-create` repair keys on observation, never on the branch

Branch is the wrong discriminator: a scan that **did not complete** is `unresolved-create` regardless of
how many new matches it had already seen, so it may have observed none, one, or several, with **more
possibly unobserved**. And because fail-stop halted at the `unresolved` W1 row, **W2 was never
dispatched**: any item that does exist carries only W1's title/body and **no `Backlog ID`**, which makes it
exactly the § 5.3 object — an **unmanaged item**, invisible to every reader but the view's unmanaged list
and **blocking nothing**, so the report is the only thing that will make a user act. Two cases:

**There is exactly one case, not two, and the arithmetic is worth doing rather than assuming.**
`unresolved-create` is reachable by exactly two routes (§ 5.2): **more than one** new match from a scan
that **completed**, or a scan that **did not complete**. A **complete** enumeration finding **exactly one**
new match is not one of them — that row resolves to `landed (verified by re-read)` and the operation
continues. So *"exactly one new candidate, established by a complete enumeration"* is **unreachable from
this verdict**, and an earlier draft of this section offered it as a repair branch. It is removed rather
than reworded: a repair table with an unreachable row invites an implementer to synthesize the state that
would reach it. **Every `unresolved-create` therefore takes the same instruction**, and it is never "point
at the one card":

- **The only case** — two or more observed new candidates from a complete enumeration, **or** an
  enumeration that could not be completed (however many it observed, zero included). Which card this
  operation created, if any, is unknown, and where the enumeration did not complete the candidate list may
  itself be incomplete. The report SHALL name **every observed** new candidate
  by board node id and title, SHALL say plainly when the enumeration did not complete so further candidates
  may exist, and SHALL NOT direct setting the intended `id` on "the item": writing it on the wrong
  candidate would hand this operation's id to a human-created card, and writing it on several would create
  **duplicate ids** — a worse id-space defect than the one being repaired. The instruction is instead to
  **enumerate the board by hand and reconcile**, so that **at most one** card receives the intended id and
  **every remaining id-less candidate is removed or independently repaired** — not because a leftover would
  refuse a later write (it would not: it is an **unmanaged item**, § 5.3) but because it would otherwise sit
  on the board indefinitely, unmanaged and unnoticed, and a later creation composing the same payload would
  find it in the match set.

The report SHALL **never** direct re-running the creation, which would risk a second item on top of an
unknown first. This is the honest floor the store permits, and it is the **one** place this design cannot
offer an exact answer. It is confined to W1: it cannot arise for an edit, which has no create.

---

## 6. Wiring the four writers

### 6.1 `/ptp:backlog-add` and `/ptp:backlog-edit` — one changed step each

Unchanged in both commands: the argument grammar, the `model:` parse and its outer-session STOP, the
`ptp-branch-guard` preamble, the single `ptp-run-at-model` main run at `opus.high`, autonomy (no
clarifying questions), and the inherited report obligation.

**Changed in exactly one place each — the persistence step:**

- **`/ptp:backlog-add` step 4.5** ("persist one whole-file write"): persistence runs the ordered sequence
  with both re-reads and the journal. The subject entry's `status: pending` is **W4**, not part of
  composition's write — composition itself is unchanged.
- **`/ptp:backlog-edit` step 4.7** ("One whole-file write carrying every mutation of sub-steps 4–6,
  **including every `runBaseline` clear**"): the same substitution. Every `runBaseline` clear is a **W3**
  payload write and therefore precedes the `status` commit — which is exactly what § 1.2 and § 4 show to be
  the safe order.

**Under the landed mapping a creation's W3 is *empty*, and saying so is not a quibble.** W1's create call
takes a **title and a body**, and the body is the carrier for `description` **and** the metadata block's
`changeEpics`, `attributionWarnings`, `runBaseline`, and `notes`. So W1 writes six of the ten fields in one
call; `id` is W2, `status` is W4, and the two stamps are board-owned. **Nothing is left for W3.**
`/ptp:backlog-add` is therefore **three dispatches**, not the eight or nine a per-field reading suggests,
and three consequences follow: the ambiguous-create scan's payload match predicate is comparing against a
body that already carries the whole entry, which is why it is as discriminating as it is; § 5.4's
identity-landed repair's "restore every not-landed payload field" step is **vacuous under this mapping** —
if W1 landed, every body-carried field landed with it — so that repair reduces to *set `Status`*, and the
report SHALL say the shorter true thing rather than direct a `/ptp:backlog-edit` pass that would change
nothing; and the only creation orphan reachable is *W1 landed, `id` and/or `status` did not*. Task 1.4's
carrier record is what settles this, and task 5.6 is written against it.

The dispatch shapes those two persistence steps have:

| Command | Dispatch shape | Stages |
|---|---|---|
| `/ptp:backlog-add` | a new entry | W1 (the create, carrying **title and body** — and therefore `title`, `description`, `changeEpics`, `attributionWarnings`, `runBaseline`, and `notes` at once), W2 (`id`), **W3 empty**, W4 (`pending`) — **three dispatches in all** |
| `/ptp:backlog-edit` | an outright-set scalar edit | W3 only; no W4 |
| `/ptp:backlog-edit` | a guarded `status` transition, with any mandated `runBaseline` clear | W3 (the clear), W4 (the new status) |

**Both commands' atomicity paragraphs change in one way and keep the rest.** *If any step refuses, nothing
is written* holds for **refusals** and is retained verbatim. A **failure** mid-sequence is governed by the
journal and its verdicts, and neither command may claim a failure leaves the store byte-unchanged. The
failure case is added **beside** the refusal guarantee, not substituted for it.

Neither command restates the sequence, either re-read, the journal, the outcomes, the verdicts, the
backstop refusal, or the creation scan: they cite the new skill, in the same single-source-of-truth pattern
by which they already cite `ptp-backlog`.

### 6.2 `/ptp:backlog-run`'s three write points

| Write point | W3 — payload | W4 — commit |
|---|---|---|
| **WRITE 0** — take the epic | `runBaseline` (set) | `status: in-progress` |
| **WRITE 1** — record the link | `changeEpics`, `attributionWarnings` | **none — WRITE 1 writes no `status`** |
| **WRITE 2** — settle the run | `runBaseline` (field-value clear), and on the halt path the appended `notes` line | `status: done` \| `blocked` |

W1 and W2 of the sequence — item creation and the `id` write — are **not reached** by any of the three:
every one edits an entry that already exists. Every one touches **exactly one entry**, so the sequence's
cross-entry ordering clause is never exercised and the backstop refusal is trivially satisfied.

**Under the landed mapping WRITE 1 is ONE dispatch, and that is the safest shape available.** Both fields
share the body carrier (§ 1.6), so they land together or not at all: WRITE 1's journal has two rows and one
carrier write, and the "which dispatch failed" split below is **unreachable through this carrier**. It is
retained as a **conditional** — what the rule would be if task 1.4 found the two on separate carriers —
and no report may present the lost-warning residual as a live outcome while the mapping keeps them
together.

**Canonical field order already gives the safe order inside WRITE 1 — confirmed, not excepted, and
conditional on the two being separately dispatchable at all.** The
schema places `changeEpics` before `attributionWarnings`, and that is also the order a partial failure
should prefer: if `changeEpics` lands and `attributionWarnings` does not, the durable backlog↔change link —
the entire reason WRITE 1 is never coalesced into WRITE 2 — is **intact**, and the entry remains **gated**,
because the reconciliation gate keys on *any* `changeEpics` id whatever its attribution. The reverse would
orphan real change folders from the entry that produced them. So **no exception is needed and none is
written**; this slice *confirms* the inherited ordering rather than forking it, because a carve-out would
be a second place where field order is decided.

**WRITE 2's baseline clear is a W3 payload write.** WRITE 2 remains **the only runner-side `runBaseline`
clear**, and the *every settling edit clears `runBaseline`* enumeration stays **complete**: the clear still
happens in the same write **group**, merely not in the same **dispatch**. The halt path's `notes` append is
an outright-set scalar, so it carries **no** pre-write check.

### 6.3 The three halt rules

**Universal:** on any verdict other than `complete` the runner **halts**, performs **no write-group-level
re-dispatch**, and reports the journal in full. Two independent reasons re-dispatch is forbidden: ambiguity
is resolved by re-read never by retry (§ 3.8), and the halt path's **`notes` append is not idempotent**, so
a re-dispatched WRITE 2 would duplicate the line.

**WRITE 0 — harmless, and deliberately not made a new stale shape.** A partial take leaves `pending` with a
`runBaseline` set. Nothing is lost, and the reason is specific to this write point: **WRITE 0 precedes
`ptp-full`, so no work was done**, and a later take overwrites the baseline. Three decisions recorded
rather than left implicit: it is **not** a stale entry (staleness requires `in-progress`), **not** gated
(the gate's trigger is `in-progress` with a status-changing instruction, or a non-null baseline under an
out-of-enum repair), and **not** flagged — all three correct, because there is nothing to reconcile. This
slice therefore introduces **no new stale shape** and amends none of those triggers. The **report must
still name the stranded baseline**, state that it is inert, and state that the next take overwrites it;
otherwise a user meets an unexplained value with no way to know it is harmless. And a WRITE-0 failure
**halts rather than skipping** to the next ready epic: the transport is a **shared** resource, so the next
epic almost certainly fails identically; skipping would burn rounds silently and scatter stranded baselines
across several `pending` entries. The round is **consumed** either way, since the contract counts epics
**started**.

**WRITE 1 — the one genuinely new crash shape, and the reason is NOT the dispatch count.** On the file
store WRITE 1 was one whole-file write: `changeEpics` and `attributionWarnings` landed together or not at
all. **Under `0042_03`'s landed mapping they still do** — both ride the item body, so WRITE 1 is **one**
carrier dispatch and the together-or-not-at-all property survives the move. An earlier form of this section
said *here they are two dispatches*; that is the one-field-per-write model and it is wrong under the landed
mapping. What **is** genuinely new is the other half: WRITE 1 has **no commit stage**, because `status`
deliberately stays `in-progress`. So the status-commit invariant, which renders every *other* partial
failure inert, **has nothing to defend here** — and that, not a field split, is what makes this the one new
crash shape. (Were the two ever placed on separate carriers, WRITE 1 would become two dispatches and the
conditional split below would go live; that is why it is retained.)

> **When WRITE 1's verdict is not `complete`, the runner HALTS and does NOT dispatch WRITE 2.** The entry
> is left `in-progress` with `runBaseline` **still set**.

The reason this is right is that the state it leaves behind is **the definition of a stale entry**:
`in-progress` **and** a non-null `runBaseline`. The crash shape a partial WRITE 1 produces is therefore
**the crash shape the existing recovery machinery was built for**, and nothing new is invented.

**Which dispatch failed decides whether there is a residual at all:**

| Failed dispatch | The entry holds | Residual |
|---|---|---|
| `changeEpics` (the **first**) | no id and no warning from this attempt | **none** — nothing was skipped, because no warning was ever recorded; reconciliation recovers every diff prefix as it does for any stale entry. The report must say **no durable link landed this attempt** |
| `attributionWarnings`, after `changeEpics` landed | the durable link, without its warnings | the inversion below |

For the second row only: reconciliation **skips** a recovered prefix that is already in
`attributionWarnings` — the rule that prevents the silent union. If the `attributionWarnings` write is the
one that was lost, that skip does not happen, so the prefix is appended to `changeEpics` as
`folder-diff-unconfirmed`. **A lost warning therefore reappears later as a provisional claim rather than as
a warning** — in effect an inversion from *judged not ours* to *provisionally ours*. It is neither silent
nor unrecoverable — the id is **provisional**, and `disown` drops exactly the provisional ids — but it is
written down because an implementer or user who does not know it will read the resulting `changeEpics` as
evidence. The halt report names the prefixes the failed warning write was carrying.

**The halt is byte-indistinguishable from a live run, and the report is the disambiguator.** Leaving the
baseline set means the entry presents exactly as a healthy in-flight run does — the ambiguity
`ptp-backlog-run` already owns and words conditionally. Inherited verbatim: **no sentence of this slice
asserts the store can tell.** What makes this case tractable is that the halting invocation **reports** it,
in full, with the journal.

**WRITE 2 — and the sentence in `ptp-backlog` that stops being true.** A partial WRITE 2 always leaves the
entry **`in-progress`** — `status` is the group's last dispatch — and **which** shape it leaves depends on
**which dispatch failed**:

**Under the landed mapping WRITE 2 is TWO dispatches — the body, then `status` — so it has exactly two
shapes, and they are decided by whether the body write landed:**

| Which dispatch did not land | Resulting shape | Recovery |
|---|---|---|
| the **body** write landed; the **commit** did not | `in-progress` with a **null** baseline **and the `notes` line appended** — § 4's residual. The clear and the `notes` append share the body write, so they land **together**: there is no sub-case in which one is present and the other is not | not reconciled, nothing to diff; the gate still applies on existing holdings and every refusal states **no diff was possible** |
| the **body** write did not land | `in-progress` with the baseline **still set and no `notes` line** — the ordinary **stale** shape; fail-stop means the commit was never dispatched | reconciled exactly as WRITE 1's residue is, with a diff available and no such refusal wording |

**The `notes` line's fate is therefore not an independent variable**, and an earlier form of this section
treated it as one. It rides the body write, so it is present in the first row and absent in the second, and
no report may describe a state in which the baseline was cleared but the halt line was lost, or vice versa.
(Were the mapping ever to place `notes` on its own carrier, the row would split by dispatch order in the
ordinary way; nothing else in this section would change.) The `unresolved-commit` case is neither row: the
body landed, but the entry's status is unknown (§ 3.5), so no shape is asserted at all.

The first row is where *"Only a hand edit can produce this state"* becomes false, and § 4.4 states the
amended provenance clause. **Nothing downstream needs to change**, and that is the point: `ptp-backlog`
already handles the state completely. Because WRITE 1 landed the ids first, the gate fires on ids in both
rows and the ordinary dispositions are offered.

### 6.4 `/ptp:backlog-continue`'s resume write

| Write point | W3 — payload | W4 — commit |
|---|---|---|
| the guarded `blocked` → `done` resume | `runBaseline` (clear — normally `skipped-identical`) | `status: done` |

**`changeEpics` is "retained" by planning no write at all.** The guard's write shape says *retain
`changeEpics` exactly as-is — there is nothing to add and nothing to clear*. On a store with per-field
writes, **retain means plan no row for that field**. It therefore never appears in the journal, can never
be a `failed` row, and needs no pre-write check.

Small clarification, real payoff: the command's candidate predicate — `status === "blocked"` **and**
non-empty `changeEpics` — **survives every partial failure** of this write, which is precisely what makes
the documented retry shape work without new machinery.

**A partial resume write leaves the entry `blocked` with `changeEpics` intact**, which is *exactly what the
guard already prescribes* when any prefix fails to settle. Because the write is the **last** act — after
every prefix has archived — recovery is the command's own **retry shape**: a later **bare** re-invocation
re-selects the same candidate (the predicate still holds), finds **every** prefix absent from
`openspec/changes/` (its step 1 skips them and notes them as already-archived), and reaches the write
again, where the baseline clear re-dispatches as `skipped-identical`. The command already calls this "safe
and idempotent by construction"; this slice points at it rather than adding anything.

**One rule is stated as a hard rule rather than left implied: a failed resume write is never reported as a
finished epic.** The guard permits `done` only as this invocation's own result, and an
`uncommitted-partial` resume write has not produced it.

**The mandated pre-write step maps onto the two re-reads.** The command already requires that, immediately
before the write, it *re-read and re-validate and re-confirm the target is still `blocked` with the same
`changeEpics`*: the **pre-dispatch snapshot** is that re-read-and-re-confirm, and the **pre-write field
check** covers `status` and `runBaseline`. `changeEpics` needs no check because no write is planned for it.

### 6.5 The terminal-state ladder gains one rung

A store write that does not reach verdict `complete` is a new way for the run to end. **One** new terminal
state, **`store-write halt`**, parameterized by which write group failed — one state rather than three, so
the differences are carried by the report.

**It is rung 0, above `halted`, and the reason is not taste:**

> On a non-converged epic whose WRITE 2 then fails, both conditions hold — but `halted`'s bucket row
> asserts the entry's status is **`blocked`**, and it is not: it is still `in-progress`. Reporting
> `halted` would be **false**.

So `store-write halt` is evaluated first, and **its report also names the non-convergence** that WRITE 2
was trying to record — the information is not lost, it is reported under the honest label.

The amended ladder: **0.** a store write group returned a non-`complete` verdict → `store-write halt`;
**1.** otherwise, an epic's `/ptp:full` did not converge → `halted`; **2.** otherwise, the round cap was
consumed → rounds exhausted; **3.** otherwise, a mid-run re-read failed validation → **`store-defect
halt`**; **4.** otherwise the loop exited on an empty recomputed ready set. Rungs 1–4 are unchanged in
order and content, and task 1.7 records the exact surviving rung-4 set after `0042_01` rather than assuming
one.

**`file-defect halt` is renamed `store-defect halt` outright.** There is no file. The superseded design
kept the old contract name and merely relabelled the report, because a `local-files` path still existed to
keep byte-identical; here that reason is gone, the rename is free, and the old name would simply be a lie.
The rung, its trigger, and its position are unchanged.

**Required report content, per write group** — additional to the journal obligation, never replacing it,
and belonging to `ptp-backlog-run` because `store-write halt` is a **loop**-terminal state and
`/ptp:backlog-continue` has no loop:

| Failed group | The report SHALL also state |
|---|---|
| **WRITE 0** | the epic was **not taken** and `ptp-full` was **not invoked**; whether a `runBaseline` was stranded on a `pending` entry; that the stranded value is **inert** and the next take overwrites it |
| **WRITE 1** | the entry is left **`in-progress` with `runBaseline` set**, deliberately, and WRITE 2 was **not dispatched**; **which dispatch failed**, and therefore whether a durable link landed at all — on a failed `changeEpics` dispatch, that **none** did and that there is **no** residual; on a failed `attributionWarnings` dispatch, the prefixes it was carrying and the residual; that a resuming `/ptp:backlog-run` cannot take the entry and will report it as un-reconciled, naming **which** clause will do so; `/ptp:backlog-edit` as the repair |
| **WRITE 2** | the epic's convergence verdict that WRITE 2 was recording; the entry's actual status; **which of the two shapes resulted** (the `notes` line's presence following from that shape, never reported as an independent fact); and, for the null-baseline shape, § 4.5's four-part obligation in full |

**The remaining-ready count's basis for this state:** the last successfully validated read, adjusted only
by status changes the journal confirms were **committed** — none from the failed group, since `status` is
its last dispatch, but a **prior completed** group's does count, so on a WRITE-1 or WRITE-2 failure the
epic taken this iteration is already excluded by its own completed WRITE 0. Labelled **stale**, never
`unavailable`.

**`/ptp:backlog-continue`'s failure report is that command's own, not a fourth row here** — it states which
prefixes archived, that the entry remains `blocked` with `changeEpics` intact, that a later bare
re-invocation converges, and that the epic is **not** finished. Putting it in the runner's contract would
place one command's report obligation inside another's.

### 6.6 Backlog-level buckets gain a fourth: `take-failed`

A WRITE-0 failure fits none of the three existing buckets: not **`processed`** (the epic's `/ptp:full`
never ran); not **`halted`** (that row's entry status is `blocked`; this entry is `pending`); not
**`never-started`** (a write **was** attempted and may have landed a baseline — calling it "never reached"
would be false).

So: **`take-failed`**, entry status `pending`, at most one per invocation, **mutually exclusive with
`halted`** (a take failure halts before `ptp-full` runs, so no epic can both fail its take and fail to
converge in one invocation). Like `never-started`, it has **no per-slice three-bucket output to nest** and
says so under its own label rather than fabricating buckets.

A **WRITE-1 or WRITE-2** failure keeps the epic in the **`halted`** bucket — with the entry's **actual**
status printed instead of the bucket's nominal `blocked`, since the nominal value is exactly what is no
longer true — and the bucket's **meaning** widens to cover an epic whose post-`ptp-full` write group failed
**whether or not its `/ptp:full` converged**. That last point is the easy one to miss: WRITE 1 or WRITE 2
can fail on an epic whose `/ptp:full` **did** converge, so the row's *meaning* is false for it, not merely
its status cell. Such a row prints the convergence verdict, so a converged epic is never hidden behind a
halt label.

### 6.7 Surfacing a lingering `in-progress` entry to a later invocation

The pre-existing report clauses fire only when the lingering entry **blocks** the remaining work or **is**
the remaining work — and with the dependency graph gone the first cannot fire at all. So a resuming run
with unrelated ready epics that exits on **rounds exhausted** reaches neither, and the bucket contract puts
a pre-existing `in-progress` entry **outside** the buckets.

**One report clause closes the gap:** on **every** terminal state, the terminal report names any entry left
`in-progress` that the invocation did not take, as un-reconciled, **distinguishing the baseline-set shape
from § 4's null-baseline residual**, and pointing at `/ptp:backlog-edit`. It is a report obligation and
nothing else — no field, no state, no disposition, no gate trigger, and no ready-set change. The halting
invocation's own report must also name the shape it is deliberately leaving and which clause will surface
it.

The full surfacing set is therefore: the `pending`-only ready set (the entry is structurally un-takeable),
under-supply's existing un-reconciled clause, this every-rung listing, the read-side stale flag **as
§ 4.5 amends it**, and the halting invocation's own report. **The amendment is load-bearing rather than
tidying:** the published flag's predicate requires a **non-null** `runBaseline`, so unamended it would
catch the baseline-set shape and miss § 4's residual entirely, and the "full surfacing set" would have a
hole exactly where this slice introduces a new state.

### 6.8 Preconditions, recomputation, fan-out, and the announcement

**The capability preflight becomes an aborting precondition, before the branch guard.** The runner's
precondition order goes from four steps to five: 1 resolve `codex.mode`; 2 parse and strip `rounds:` then
the residual-argument refusal; **3 resolve the backlog config and evaluate the preflight verdict** (new); 4
resolve the `parallel` posture; 5 run the branch guard. The placement is derived, not arbitrary:
**pure-argument refusals cost nothing and must precede any act that touches the outside world**, and the
preflight is the first such act; the `parallel` posture aborts nothing and stays adjacent to the guard.
Steps 1, 2, **and 3** are the aborting preconditions and all three precede the guard — joining the existing
rule that no invalid invocation causes a branch to be cut. A verdict permitting only reads **STOPs** a
writer: the runner's first act on a taken epic is a write, and stating this converts a mysterious WRITE-0
failure into a clear precondition STOP. The verdict is resolved **once per invocation, never per epic** —
the same discipline as the branch guard and the `parallel` posture; a store degrading mid-run surfaces as a
write failure or a store-defect halt, never as a re-preflight. **That is not in tension with the read path's
"run the preflight first" clause, and the reason is the sibling's own:** `0042_02` already rules that when a
single invocation performs more than one backlog operation under the same resolved server name, **the
preflight is evaluated once and its verdict is reused**. Every per-iteration read of a run therefore
satisfies the read path's clause by reusing that one verdict; this slice adds no second evaluation and no
exemption from the clause.

`/ptp:backlog-continue`'s order becomes: 1 classify the invocation; 2 **resolve the config and evaluate the
preflight**; 3 read, validate, and select the target; 4 the branch guard. The gate precedes target
selection on purpose: a command that provably cannot write should not select a target and thereby imply it
might act.

**Recomputation is unchanged, with two additions and no subtractions.** **Cost is reported, not capped** —
the terminal report states the number of store reads performed, mirroring § 3.8's stance — and **no caching
is introduced**: a mid-run hand edit is *more* likely on a board (one click) than in a file, which is the
very thing re-reading exists to catch. And **the undetected-edit window widens by one write group**: the
existing scoping — re-reading "shrinks the window to a single iteration; it does not close it" — becomes *a
single iteration plus the duration of a write group*, because a group is many round trips rather than one
write. The pre-write check narrows it for the merge-written collections and `status`, and **closes it for
nothing**.

**No fan-out across backlog epics gains a second, independent ground.** The disjoint-write-set condition
already failed structurally on shared source; on a board every concurrent epic also writes **the same
board**, with no locking and with the pre-write check explicitly not a lock. The rule is unchanged and
gains a ground. And "no fan-out" still must **not** be misread as disabling `parallel.mode` **inside** one
epic, which the runner passes through unchanged.

**No commit / no archive is unchanged — but what it *means* is not**, and this is the one user-visible
consequence of the whole epic:

> Backlog status writes land on a **shared board, immediately, outside git, visible to the whole team**,
> and are **not undone by discarding the feature branch**.

Today's announcement says everything lands "on this one branch, uncommitted and unarchived" — true of the
**code**, and now false of the **backlog**. So the pre-run announcement gains a **sixth** item stating that
consequence. It remains an **announcement, not a confirmation gate**: the scope is still bounded twice, by
the round cap and by the ready set, so the counter-precedent argument the runner already records is
unaffected.

**Recovery and change-folder reconciliation are inherited whole.** All of it is storage-independent by
construction: the change-prefix set describes **the repository, not the backlog store**, so a board-backed
backlog still snapshots and diffs **local change folders**, the runner's corroborating after-snapshot uses
the identical definition, and `diff = after \ runBaseline` remains a diff between two identically-defined
sets. Referenced and restated nowhere: the stale-`in-progress` definition, the change-prefix set, additive
reconciliation and its steps, the gate and both halves of its key, the availability table, the disposition
outcomes and the combining table, *every settling edit clears `runBaseline`*, and *recovery never yields
`done`*. The only store-specific facts are about **storage**, and each is a rule above applied rather than a
new one: `runBaseline` is a single serialized collection field; it is merge-written, so it carries a
pre-write check; and it is emptied as a **field-value clear**, not an empty string.

---

## 7. Cross-slice boundaries

| Slice | Owns | This slice's relationship |
|---|---|---|
| `0042_01` | the removal of the dependency fields, the detector, the graph problem codes, and the topological ready set | **consumes** the post-removal contract; writes no edge, evidence, rejection, or detection pass; reasons over no unmet edge; tasks 1.7 and 1.8 record the surviving terminal-state and guard sets rather than assuming them |
| `0042_02` | the `backlog.*` config keys, the tool namespace, and the capability preflight with its verdict record | **gates** on the record and adds only the two writers' **dispositions** for it; defines no key, no namespace, and no verdict; dispatches transport through it and fixes only **which classes are retryable** |
| `0042_03` | the field mapping, the membership rule, id allocation, the problem codes, and the read path — leaving every writer refusing | **consumes** the mapping and reads through the read path for both re-reads and the creation scan; restates no mapping; **replaces** the refusals with the implementations of §§ 1–6 |
| `0036_*`, `0038_01` | the backlog contract, the runner, and the resume command being wired | modified **additively** except where a published clause is made false by the store, in which case it is MODIFIED with every unchanged clause carried forward verbatim |

Nothing downstream of this slice remains: `0042_04` is the last of four. **It closes the epic subject to
the blocking cross-slice defect of § 2.1** — degraded scope being the standing state under the siblings as
landed, which refuses `/ptp:backlog-add` and `/ptp:backlog-run` on every invocation. That repair belongs to
a change owning `0042_02`'s preflight record or `0042_03`'s withholding, **not** to this slice; until it
lands, the epic is not closed, and no artifact of this slice may say otherwise.

### 7.1 The delta-collision protocol

Three of the four slices emit onto the `backlog` capability, and `0042_03` in particular leaves the very
writer requirements this slice MODIFIES in a refusing state. Two slices MODIFYing one requirement archive
correctly **only** in dependency order **and only if** the later text is written against the earlier's
post-state. So:

- Every MODIFIED requirement in this slice's deltas is written to be **self-contained** — it states the
  final intended behavior in full rather than diffing against a predecessor.
- Tasks 1.1, 1.4, 1.7, and 1.8 are **STOP-gated preconditions** that re-read each sibling's landed text and
  reconcile this slice's carry-forwards against it before a line is written. Where a sibling left a
  different requirement name, a different count, or a different surviving set, **the sibling's is adopted**
  and the correction is recorded.
- Where a requirement's change is genuinely the **read side's** — the store-noun generalization of the
  load-and-validate gate, for instance — this slice does **not** MODIFY it, and states the write-side rule
  as an ADDED requirement instead. Two owners of one requirement is the collision; one owner plus a
  citation is not.
- **One requirement in `0042_03`'s own capability is the exception, and it is MODIFIED here by that slice's
  explicit instruction rather than despite it.** *The read path installs every writer's refusal* refuses
  all four writers **while the board write path is unshipped**, and binds its successor in terms: *"no
  second, divergently-worded refusal SHALL be added by any later change, **which SHALL amend this one
  instead**"*. This slice ships that write path, so the refusal's antecedent lapses; leaving it standing
  would publish a requirement asserting every writer refuses alongside this slice's requirements saying
  they write. Hence a **fourth delta**, on `backlog-github-projects`, MODIFYing exactly that one
  requirement. What makes it not a read-side change is that the fact retiring it is a **write**-side fact —
  the write path having shipped — which is the same test § 4.5's read-side carve-out applies. It is amended
  rather than removed because two of its clauses must survive: the **no-fallback** guarantee (widened to
  bind the error path) and the **one refusal per command** rule, which is carried forward unweakened, the
  surviving refusal grounds being conditions **within** that one contract rather than new contracts.
