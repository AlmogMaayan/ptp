# Design — 0041_06_github-projects-runner-wiring

This document settles exactly what routing the four execution-state writes through a non-atomic backend
makes true or false. Everything else — the eight-row transition table, guards 1–4,
the availability table, the dispositions, the change-prefix set, `never-yields-done`,
the validator, writer eligibility, Rule W, Rule R, the write journal — is inherited from
`ptp-backlog` via `0041_02` and from `0041_05`, and is **referenced, never restated**.

Source: `openspec/changes/0041_06_github-projects-runner-wiring/brainstorm.md`.

---

## 0.0 Two backend capability declarations, and why one of them removes a whole half of the inheritance

`0041_02` gives a backend **two capability declarations**, and the GitHub-Projects backends
(`global-github-projects`, `custom-github-projects`) declare **both** of them negatively:

| Declaration | These backends | Consequence for this slice |
|---|---|---|
| `atomic` | **`false`** | `write-document`'s one-durable-operation guarantee is replaced by `0041_05`'s **ordered-write substitute contract** (Rule W, Rule R, the journal, the status-commit invariant). This is the reason the slice exists, and everything in §§ 1–4 below is about it. |
| `dependencyTracking` | **`false`** | `dependsOn`, `dependencyEvidence`, and `dependencyRejected` are **not tracked at all** — no field, no edge, no evidence entry, no rejection. `ready-set` is `0041_04`'s plain **ascending `BK-NNNN` order over the `pending` entries**. |

The second declaration is not a detail of the store; it deletes the referent of a whole family of rules
this slice used to cite as one inherited block. So the inheritance is split **explicitly**, once, here,
and every later section says which half it is standing on.

**Generic — applies to every backend, `dependencyTracking` irrelevant.** The stale-`in-progress`
definition; the change-prefix set; additive **change-folder** reconciliation and its four steps
(`recovered = current \ runBaseline`); the reconciliation gate and both halves of its key
(`changeEpics` **or** `attributionWarnings`); the availability table and its four rows; the disposition
outcomes and their combining table; *every settling edit clears `runBaseline`*; *recovery never yields
`done`*; the eight-row transition table and guards 1–4; the validator's fatal/structural split; writer
eligibility; and all of `0041_05`'s Rule W, Rule R, journal, status-commit invariant, and backstop
refusal. **None of these is a dependency concept** — "reconciliation" here means reconciling *local
change folders* against a `runBaseline` snapshot, which has nothing to do with edges.

**Dependency-scoped — `dependencyTracking: true` only, i.e. `local-files`, and with no referent on a
GitHub-Projects backlog.** The two-condition ready predicate and its **topological** order over
`dependsOn`; the dependency-detection contract and every trigger, candidate, evidence, and rejection
rule in it; reverse-edge fan-out; the *satisfaction* rule for a `blocked` predecessor; the two
**starvation** terminal states, both of which are defined over *unmet `dependsOn` edges*; the
"a `done` epic satisfies its dependents' edges" reasoning; and the dependency-edge half of the
no-fan-out ground.

**Where the sibling amendments live.** `0041_02` owns the two declarations and the
`dependencyTracking`-conditional `ready-set`; `0041_04` drops the dependency field mapping and defines
the ascending-order ready set for these backends; `0041_05` declares `atomic: false` and owns the
substitute contract. This slice **consumes** all three and defines none of them.

**What this does *not* touch: WRITE 0, WRITE 1, and WRITE 2.** A `runBaseline` snapshot, a
`changeEpics`/`attributionWarnings` link record, and a terminal `status` are **not** dependency
concepts. Every rule about them below stands unchanged on a `dependencyTracking: false` backend, routed
through the substitute contract exactly as designed.

---

## 0. The four writes, and the one property that makes them easy

`0041_02` § 3.3's closed write-point table names six durable backlog writes. `0041_05` wired the
`add-entry` and `edit-entry` write points (`0041_02`'s W1 and W2). This slice wires the remaining four:

| `0041_02` write point | Contract that owns the field-level rules | Fields it decides |
|---|---|---|
| **`take-epic`** (W3) | `ptp-backlog-run` § *WRITE 0* | `status: in-progress` **and** `runBaseline` |
| **`record-links`** (W4) | `ptp-backlog-run` § *WRITE 1* | `changeEpics`, `attributionWarnings` |
| **`settle-run`** (W5) | `ptp-backlog-run` § *WRITE 2* | terminal `status`, the `notes` halt line, the baseline clear |
| **`resume-done`** (W6) | `ptp-backlog-continue` § *The transition, and only then*, under `ptp-backlog` guard 4 | `status: done`, the baseline clear |

> **Naming note — two independent `W`-numbered axes, never conflated below.** `0041_02` numbers its six
> **write points** W1–W6, and `0041_05`'s Rule W numbers its four **dispatch stages** W1–W4. The two
> vocabularies collide on W1–W4 and mean entirely different things. This document therefore names every
> write point by its **operation name** (`take-epic`, `record-links`, `settle-run`, `resume-done`) or by
> the runner's own label (WRITE 0/1/2), and every dispatch stage as an explicit **"Rule W stage W`n`"**.
> No bare `W1`–`W6` token appears anywhere else in this document.

**Every one of the four touches exactly one entry.** The runner takes the *first* entry of the recomputed
ready set, one per iteration, never a batch; WRITE 1 and WRITE 2 target that same entry;
`/ptp:backlog-continue` writes **at most one** entry and never more than once. Nothing here resembles
`/ptp:backlog-add`'s reverse-edge fan-out.

**What "the first entry of the recomputed ready set" means on a `dependencyTracking: false` backend.**
It means **the next `pending` entry in ascending `BK-NNNN` order**, and nothing else. There is no
dependency-graph filtering, no topological pass, no unmet-edge test, and no `dependencyRejected`
consultation — because there are no edges. The runner's step is unchanged in *wording* and cites
`ready-set` exactly as before; what changed is which of `0041_02`'s two `ready-set` definitions the
operation resolves to. On `local-files` (`dependencyTracking: true`) it is still the two-condition,
topologically ordered predicate.

Three consequences, each recorded so an implementer does not rediscover it:

1. **Rule W's multi-entry half of stage W3** — "then every other affected entry in ascending numeric
   backlog id" — is **never exercised** by these write points. The only ordering that matters is *within*
   one entry: canonical field order, then the single `status` write.
2. **`0041_05`'s backstop refusal** (an operation writing `status` on more than one entry is refused
   before Rule W stage W1 as an upstream contract violation) is **trivially satisfied** by all four, so the
   status-commit invariant's *committed-partial is unreachable* derivation holds here with no new
   argument.
3. **Dependency detection never runs**, for two independent reasons, and it matters which one applies:
   - **On any backend, including `local-files`:** detection's trigger is a change to `title`,
     `description`, `dependsOn`, or `dependencyRejected`; none of these four writes touches one.
     `ptp-backlog-continue` already states this for `resume-done`; the same reasoning extends to
     WRITE 0/1/2, and stating it stops an implementer wiring a detection pass into the runner.
   - **On a `dependencyTracking: false` backend, a fortiori:** the detection contract has **no referent
     at all** — there is no `dependsOn` to write, no `dependencyEvidence` to co-locate, and no
     `dependencyRejected` to settle. So the claim here is not "the trigger did not fire"; it is that the
     machinery does not exist. Both statements are recorded because the runner text is shared: the
     trigger argument is what keeps the `local-files` path byte-identical.

---

## 1. Each write point, mapped onto Rule W

Rule W's **stage W4** is the single `status` write and is dispatched only after every payload write of
the operation has landed. Applying that mechanically, in the schema's canonical field order:

| Write point | Rule W stage W3 — payload | Rule W stage W4 — commit |
|---|---|---|
| **WRITE 0** (`take-epic`) | `runBaseline` (set), `updatedAt` | `status: in-progress` |
| **WRITE 1** (`record-links`) | `changeEpics`, `attributionWarnings`, `updatedAt` | **none — WRITE 1 writes no `status`** |
| **WRITE 2** (`settle-run`) | `runBaseline` (field-value clear), `updatedAt`, and on the halt path the appended `notes` line | `status: done` \| `blocked` |
| **`resume-done`** | `runBaseline` (clear — normally `skipped-identical`), `updatedAt` | `status: done` |

Rule W's **stages W1 and W2** (item creation, the `id` write) belong to creation operations only and are
**not reached** by any of the four: every one of them edits an entry that already exists.

### 1.1 Canonical field order already gives the safe order inside WRITE 1 — confirmed, not excepted

The schema's canonical key order places `changeEpics` (field 8) **before** `attributionWarnings`
(field 9). That is also the order a partial failure should prefer, and the asymmetry is worth stating:

- **`changeEpics` lands, `attributionWarnings` does not** — the durable backlog↔change link, which is the
  entire reason WRITE 1 is never coalesced into WRITE 2, is **intact**, and the entry remains **gated**,
  because the reconciliation gate keys on *any* `changeEpics` id whatever its attribution.
- **The reverse** would orphan real change folders from the entry that produced them — exactly the
  failure WRITE 1 exists to prevent — while leaving the entry gated only on its warnings limb.

So **no exception to Rule W is needed here**, and none is written. This slice *confirms* the inherited
ordering rather than forking it; the distinction matters because a carve-out would be a second place
where field order is decided.

### 1.2 WRITE 2's baseline clear is a Rule W stage-W3 payload write

`0041_05` § 1.2 rows 2 and 3 already derived that this is the safe order. Two things follow for this
slice:

- WRITE 2 remains **the only runner-side `runBaseline` clear**, and `ptp-backlog`'s *Every settling edit
  clears `runBaseline` in the same write* enumeration stays **complete**: the clear still happens in the
  same write **group**, merely not in the same **dispatch**. The enumeration's completeness is what the
  lingering-baseline invariant rests on, so this is stated rather than assumed.
- The **halt path's `notes` append** is an outright-set scalar under `0041_05`'s Rule R, so it carries no
  pre-write check. It is dispatched in Rule W stage W3 and can therefore land while the `status` write does not — see
  § 3.3.

### 1.3 `changeEpics` is "retained" in `resume-done` by planning no write at all

Guard 4's write shape says *retain `changeEpics` exactly as-is — there is nothing to add and nothing to
clear*. On a store with per-field writes, **retain means plan no write for that field**. It therefore
never appears in `resume-done`'s journal, can never be a `failed` row, and needs no Rule R check.

Small clarification, real payoff: `/ptp:backlog-continue`'s candidate predicate (`status === "blocked"`
**and** non-empty `changeEpics`) **survives every partial failure of `resume-done`**, which is precisely what makes
the retry shape in § 3.2 work without new machinery.

---

## 2. The new crash shape — a partially-landed WRITE 1

This is the one thing the backend makes newly possible, and it is the reason the slice exists.

On the local backend WRITE 1 is one whole-file write: `changeEpics` and `attributionWarnings` land
together or not at all. On the Projects backend they are **two dispatches** — and WRITE 1 has **no
commit stage**, because `status` deliberately stays `in-progress`. So the status-commit invariant, which
is what renders every *other* partial failure inert, **has nothing to defend here**. This is a crash
shape the local backend cannot produce.

### 2.1 The decision: halt before WRITE 2, and leave the entry exactly as it is

> **When WRITE 1's verdict is not `complete`, the runner HALTS and does NOT dispatch WRITE 2.** The entry
> is left `in-progress` with `runBaseline` **still set**.

The two rejected alternatives are recorded in `proposal.md` § *Alternatives considered*. The reason the
chosen one is right is that the state it leaves behind is **the definition of a stale entry** in
`ptp-backlog`'s *Recovery and reconciliation*: `in-progress` **and** a non-null `runBaseline`. The crash
shape a partial WRITE 1 produces is therefore **the crash shape the existing machinery was built for**,
and nothing new is invented.

### 2.2 How it reaches a resuming `/ptp:backlog-run` — through two clauses that already exist

| Mechanism | Already-existing rule it uses |
|---|---|
| **The resuming runner cannot take it** | the ready set contains `pending` entries only, so the entry is structurally unreachable and can never be silently re-run |
| **It is reported when it blocks work** — ***`dependencyTracking: true` only; unreachable on a GitHub-Projects backlog*** | **blocked-predecessor starvation**, whose required report content names the blocking entries **and their statuses** — the clause that exists precisely because the state fires on an `in-progress` predecessor as readily as a `blocked` one. Its condition is *unmet `dependsOn` edges*, so with `dependencyTracking: false` there is nothing for a lingering entry to block and this row never fires |
| **It is reported when it is the only work left** | **under-supply**'s existing clause: with `pending` empty and `in-progress` non-empty, the report **names those entries as un-reconciled** and points at `/ptp:backlog-edit` rather than calling the backlog exhausted |
| **It is reported on every other rung too** | **one added backend-scoped report clause** — the two clauses above are *not* exhaustive over terminal states, so a resuming run that works unrelated ready epics and exits on **rounds exhausted** reaches neither; the terminal report therefore names any entry left `in-progress` the invocation did not take, on every terminal state |
| **It is flagged outside the runner too** | `/ptp:backlog`'s **Attention** section flags stale `in-progress` entries. This is **generic** — it keys on `status` + a non-null `runBaseline`, not on edges — so it survives `dependencyTracking: false` unchanged and is cited, not amended |
| **The repair exists** | `/ptp:backlog-edit` reconciles, the gate fires on the landed `changeEpics` id, the availability table offers `claim` / `rerun anyway` (`disown` withheld once a confirmed id is present), and the settling edit clears the baseline. All **generic**: change-folder reconciliation, not edge reconciliation |

So the answer to *how a WRITE-1-partial-landing crash shape is surfaced to a resuming
`/ptp:backlog-run`* is: **as an ordinary stale `in-progress` entry, through report clauses that are almost
entirely already normative.** Almost, and the exception is stated rather than glossed: the two existing
clauses fire only when the lingering entry *blocks* the remaining work or *is* the remaining work, so a
resuming run with unrelated ready epics that exits on **rounds exhausted** — or on a store-write or
store-defect halt — reaches neither, and the bucket contract puts a pre-existing `in-progress` entry
*outside* the buckets. One **backend-scoped report clause** closes that gap: every terminal report names
any entry left `in-progress` that the invocation did not take, as un-reconciled. It is a report obligation
and nothing else — no field, no state, no disposition, no gate trigger, no ready-set change, and no effect
on the `local-files` path. This slice's job is to say all of that, and to require that the halting
invocation's own report names the shape it is deliberately leaving and which clause will surface it.

**And on a `dependencyTracking: false` backend the gap is wider still, which is why the added clause is
not optional.** Blocked-predecessor starvation cannot fire there at all (its condition is unmet
`dependsOn` edges, and there are none), so of the two pre-existing clauses only **under-supply**'s
un-reconciled refusal survives — and it fires only when the lingering entry *is* the remaining work. On
such a backend the surfacing set is therefore exactly: the `pending`-only ready set (un-takeability),
under-supply's clause, the added every-rung listing, `/ptp:backlog`'s stale flag, and the halting
invocation's own report. Nothing about this changes a rule; it changes which citations a reader may rely
on, so it is stated rather than left to be discovered from a report that never came.

### 2.3 The residual, stated honestly — and scoped to the dispatch that produces it

**Which of WRITE 1's two payload dispatches failed decides whether there is a residual at all.** The halt
rule, the resulting stale shape, and the recovery path are identical either way; what differs is what
landed:

| Failed dispatch | The entry holds | Residual |
|---|---|---|
| `changeEpics` (the **first**) | no id and no warning from this attempt | **none** — nothing was skipped, because no warning was ever recorded; reconciliation recovers every diff prefix as it does for any stale entry. The report must say **no durable link landed this attempt** |
| `attributionWarnings`, after `changeEpics` landed | the durable link, without its warnings | the inversion below |

For the second row only: reconciliation **skips** a recovered prefix that is already in
`attributionWarnings` — the rule that
prevents the silent union. If the `attributionWarnings` write is the one that was lost, that skip does
not happen, so the prefix is appended to `changeEpics` as `folder-diff-unconfirmed`.

**A lost warning therefore reappears later as a provisional claim rather than as a warning** — in effect
an inversion from *judged not ours* to *provisionally ours*.

It is neither silent nor unrecoverable: the id is **provisional**, `disown` drops exactly the provisional
ids, and the halt report names the prefixes the failed warning write was carrying. But it is written down
here because an implementer or user who does not know it will read the resulting `changeEpics` as
evidence.

### 2.4 The halt is byte-indistinguishable from a live run, and the report is the disambiguator

Leaving the baseline set means the entry presents exactly as a healthy in-flight run does — the ambiguity
`ptp-backlog-run` already owns and words conditionally. Inherited verbatim: **no sentence of this slice
asserts the store can tell.** What makes this case tractable is that the halting invocation **reports**
it, in full, with the journal.

---

## 3. The other three partial shapes

### 3.1 WRITE 0 — harmless, and deliberately not made a new stale shape

A partial WRITE 0 leaves `pending` with a `runBaseline` set. `0041_05` § 1.2 row 1 already established
that nothing is lost, and the reason is specific to this write point: **WRITE 0 precedes `ptp-full`, so
no work was done.** A later take overwrites the baseline.

Two decisions recorded rather than left implicit:

- **It is not a stale entry** (`stale` requires `in-progress`), **not gated** (the gate's trigger is
  `in-progress` with a status-changing instruction, or a non-null baseline under an out-of-enum-status
  repair), and **not flagged** by `/ptp:backlog`. All three are **correct**, because there is nothing to
  reconcile. This slice therefore introduces **no new stale shape** and amends none of those triggers.
- The **report must still name the stranded baseline**, state that it is inert, and state that the next
  take overwrites it. Otherwise a user meets an unexplained value with no way to know it is harmless.

**And the shape that is unreachable:** `in-progress` with a **null** baseline can never arise from
WRITE 0, because `status` is dispatched last and only after `runBaseline` landed. That is the concrete
payoff of `0041_05`'s ordering restated in the runner's own terms — the unreconcilable state cannot be
produced by the take.

### 3.2 `resume-done` — already covered by the existing retry shape

A partial `resume-done` leaves the entry **`blocked` with `changeEpics` intact**, which is *exactly what guard 4
already prescribes* when any prefix fails to settle (`0041_05` § 1.2 row 5).

Because the write is the **last** act — after every prefix has archived — recovery is the command's own
documented *Retry shape*: a later **bare** re-invocation re-selects the same candidate (the predicate
still holds, per § 1.3), finds **every** prefix absent from `openspec/changes/` (step 1 skips them and
notes them as already-archived), and reaches the write again, where the baseline clear re-dispatches as
`skipped-identical`. `ptp-backlog-continue` already calls this "safe and idempotent by construction";
this slice points at it rather than adding anything.

One rule is stated as a hard rule rather than left implied: **a failed `resume-done` write is never reported as a finished
epic.** Guard 4 permits `done` only as this invocation's own result, and an `uncommitted-partial` `resume-done` has
not produced it.

**How an entry reaches `blocked` here in the first place — stated so no reader imports a dependency
path.** On a `dependencyTracking: false` backend **nothing sets an entry to `blocked` through a
dependency-rejection mechanism, because there are no rejections** — `dependencyRejected` is not tracked,
and no edge is ever proposed, accepted, or refused. Guard 4's row-8 candidate therefore arrives at
`blocked` through whatever **backend-agnostic** means the transition table defines, of which the runner's
own WRITE 2 non-convergence settle is the one this epic exercises. A reader must **not** assume the
dependency-blocking path applies, and no artifact of this slice may describe it as the usual route on such
a backend. What is unchanged either way: the candidate predicate (`blocked` **and** non-empty
`changeEpics`), guard 4's write shape, and the retry shape.

### 3.3 WRITE 2 — and the sentence in `ptp-backlog` that stops being true

A partial WRITE 2 always leaves the entry **`in-progress`** — `status` is the group's last dispatch — and
**which** shape it leaves depends on **which dispatch failed**, which is worth splitting rather than
asserting one way:

| Which dispatch did not land | Resulting shape | Recovery |
|---|---|---|
| the baseline clear **landed**; a later dispatch (the `notes` line, or the commit) did not | `in-progress` with a **null** baseline | the shape below — not reconciled, nothing to diff |
| the baseline clear **did not land** | `in-progress` with the baseline **still set** — the ordinary **stale** shape | reconciled exactly as § 2.1's WRITE-1 residue is, with no new machinery |

The `notes` line's fate follows from fail-stop and the dispatch order: it can only have landed in the
**first** row (and there, only if the failing dispatch came after it); in the **second** the baseline clear
is itself the failing dispatch, so nothing after it — the `notes` line included — was dispatched at all.
The second row is the benign one and needs nothing new; everything below is about the **first**.

> "Only a hand edit can produce this state." — `ptp-backlog`, on `in-progress` with a null `runBaseline`.

On a backend with no atomic whole-document write, **that sentence is false**: an interrupted settle write
produces it too.

Nothing downstream needs to change, and this is the point. `ptp-backlog` already handles the state
completely: such an entry is **not reconciled** (there is nothing to diff), **the gate still applies**,
evaluated on the entry's **existing** `changeEpics` and `attributionWarnings` holdings, and any refusal
must **state that no diff was possible**. Because WRITE 1 landed the ids first, the gate fires on ids and
the ordinary dispositions are offered.

So the fix is a **provenance clause, not a rule change**: the sentence becomes **backend-scoped**. The
normative statement belongs to the **producer** — `/ptp:backlog-run` — so it lands in the `backlog-run`
spec delta, and the skill edit is one clause. See § 6 for why it does not become a third sibling delta on
the `backlog` capability.

**No automatic re-dispatch of WRITE 2.** Beyond `0041_05`'s settled position that ambiguity is resolved by
re-read and never by retry, there is a reason specific to this write group: the halt path's **`notes`
append is not idempotent**, so a re-dispatched WRITE 2 would duplicate the line. The runner performs no
write-group-level re-dispatch at any of its three write points; transport-level retry classes remain
`0041_05`'s and `0041_03`'s.

---

## 4. The terminal-state ladder gains one rung

A store write that does not reach verdict `complete` is a new way for the run to end. **One** new
terminal state, **`store-write halt`**, parameterized by which write group failed — one state rather than
three, so the table goes from six rows to seven rather than nine, and the differences are carried by the
report.

### 4.1 It is rung 0, above `halted`

The existing ladder is read off the **one** way the run reached its end, and `halted` takes control-flow
priority. `store-write halt` goes **above** it, and the reason is not taste:

> On a non-converged epic whose WRITE 2 then fails, both conditions hold — but `halted`'s bucket row
> asserts the entry's status is **`blocked`**, and it is not: it is still `in-progress`. Reporting
> `halted` would be **false**.

So `store-write halt` is evaluated first, and **its report also names the non-convergence** that WRITE 2
was trying to record — the information is not lost, it is reported under the honest label.

The amended ladder:

0. a store write group returned a non-`complete` verdict → **`store-write halt`**;
1. otherwise, an epic's `/ptp:full` did not converge → **`halted`**;
2. otherwise, the round cap was consumed → **rounds exhausted**;
3. otherwise, a mid-run re-read failed validation → **file-defect halt** (see § 4.3);
4. otherwise the loop exited on an empty recomputed ready set → exactly one of **under-supply**,
   **blocked-predecessor starvation**, **structural starvation**.

Rungs 1–4 are unchanged, in order and in content.

**Rung 4 on a `dependencyTracking: false` backend collapses to under-supply — a reachability fact, not a
rule change.** Both starvation conditions are defined over *unmet `dependsOn` edges*, and with no edges
the ready set is every `pending` entry, so "the ready set is empty" and "no `pending` entries remain" are
the **same** condition — which is under-supply's. The trio therefore still holds "exactly one applies",
and the one that applies is always under-supply. Nothing in the rung is reworded, no state is removed
from the set, and on `local-files` all three stay reachable. It is written down because a reader who
assumes a board-backed run can report starvation will look for a report that can never be emitted — and
because it is why § 2.2's added every-rung listing carries the whole surfacing burden here.

**The existing terminal-state requirement is MODIFIED, not merely supplemented.** It closes the set at
"exactly one of the **six** states", instructs that "every artifact that enumerates them SHALL enumerate
all six", and gives `halted` an unqualified "full stop" priority — three unconditional sentences a rung 0
falsifies. So the count, the ladder ordering, and the table gain a backend-scoped seventh row in a MODIFIED
carry-forward, while everything about `store-write halt` beyond its existence stays in the ADDED
requirement. See § 6.

### 4.2 Required report content, per write group

Additional to `0041_05`'s inherited journal report obligation, never replacing it. **These three rows are
`store-write halt`'s own report content and belong to `ptp-backlog-run`** — the state is a *loop*-terminal
state, and `/ptp:backlog-continue` has no loop and no terminal-state ladder:

| Failed group | `store-write halt`'s report SHALL also state |
|---|---|
| **WRITE 0** | the epic was **not taken** and `ptp-full` was **not invoked**; whether a `runBaseline` was stranded on a `pending` entry; that the stranded value is **inert** and the next take overwrites it |
| **WRITE 1** | the entry is left **`in-progress` with `runBaseline` set**, deliberately, and WRITE 2 was **not dispatched**; **which dispatch failed**, and therefore whether a durable link landed at all — on a failed `changeEpics` dispatch, that **none** did and that there is **no** § 2.3 residual; on a failed `attributionWarnings` dispatch, the prefixes it was carrying and the § 2.3 residual; that a resuming `/ptp:backlog-run` cannot take the entry and will report it as un-reconciled, naming **which** clause will do so — under-supply's or the added every-rung listing on this backend, never blocked-predecessor starvation; `/ptp:backlog-edit` as the repair |
| **WRITE 2** | the epic's convergence verdict that WRITE 2 was recording; the entry's actual status, **which of § 3.3's two shapes resulted** (i.e. whether the baseline clear landed) and whether the `notes` line was appended; and — for the null-baseline shape only — that the recovery gate still applies on the entry's existing holdings with **no diff possible**, the baseline-still-set shape being an ordinary stale entry with a diff available |

**`resume-done`'s failure report is `/ptp:backlog-continue`'s own, not a fourth row here.** A failed
`resume-done` write states which prefixes archived, that the entry remains **`blocked`** with
`changeEpics` intact, that a later **bare** re-invocation converges, and that the epic is **not**
finished — and it lands in `ptp-backlog-continue`'s § *Report contract* (§ 3.2 above), because that
command classifies no loop-terminal state and never reports `store-write halt`. Stating it here as a
fourth row of the runner's table would put one command's report obligation inside another's contract and
break the one-owner rule the uniqueness sweep enforces.

### 4.3 `file-defect halt` is a misnomer on a board — relabelled, not renamed

The rung is unchanged: a **mid-run** re-read that fails validation. On a Projects backend its trigger is
`0041_04`'s board-shaped conditions for the three fatal problem codes, and there is no file.

**And the surrounding prose is scoped by a reading rule, not rewritten.** The requirements this slice
carries forward MODIFIED say *file* in many places — "a file that passed validation", "no valid file at
report time" — and every one of those sentences is false on a board. Rewriting each would churn text this
slice promises not to touch, so each MODIFIED requirement instead opens with a one-sentence **reading
rule**: where the pre-change text says *file*, read *the resolved backlog store* off the local-files path.
That generalizes a **noun** and changes no condition, ordering, derivation, or report obligation — the same
relabel-don't-rename move made for the state itself.

**Decision:** the state keeps its rung, its trigger, and its name in the contract, and is **reported** as
**`store-defect halt`** whenever the resolved system is not `local-files`. Both labels are named once, as
one rung. Renaming the state outright would churn the six-state table, the report-content list, the
command file, and the spec for a cosmetic gain.

### 4.4 Backlog-level buckets gain a fourth: `take-failed`

`ptp-backlog-run`'s terminal report maps slice-level buckets to backlog-level ones. A WRITE-0 failure fits
none of the three:

- not **`processed`** (the epic's `/ptp:full` never ran);
- not **`halted`** (that row's entry status is `blocked`; this entry is `pending`);
- not **`never-started`** (a write **was** attempted and may have landed a baseline — calling it
  "never reached" would be false).

So: **`take-failed`**, entry status `pending`, at most one per invocation, **mutually exclusive with
`halted`** (a take failure halts before `ptp-full` runs, so no epic can both fail its take and fail to
converge in one invocation). Like `never-started`, it has **no `ptp-full-apply` three-bucket output to
nest** and says so under its own label rather than fabricating buckets.

A **WRITE-1 or WRITE-2** failure keeps the epic in the **`halted`** bucket — with the entry's **actual**
status printed instead of the bucket's nominal `blocked`, since the nominal value is exactly what is no
longer true.

**The existing bucket requirement is likewise MODIFIED**, for the same reason as § 4.1: it says the report
classifies epics "into exactly three buckets", defines `halted` as "the epic whose `/ptp:full` did not
converge", and pins that row's entry status at `blocked` — all three unconditionally. All three are
falsified here, and the third is the easy one to miss: **WRITE 1 or WRITE 2 can fail on an epic whose
`/ptp:full` did converge**, so the row's *meaning* is false for it, not merely its status cell. The
carry-forward therefore makes the count backend-conditional, adds the `take-failed` row marked
backend-scoped, widens the `halted` row's meaning to cover a failed post-`ptp-full` write group regardless
of convergence, and qualifies its status cell — and nothing else. See § 6.

### 4.5 A WRITE-0 failure halts rather than skipping to the next ready epic

Recorded as a decision because "skip and continue" is the intuitive reading of a per-epic loop. The
transport is a **shared** resource, so the next epic almost certainly fails identically; skipping would
burn rounds silently and scatter stranded baselines across several `pending` entries, multiplying § 3.1's
inert-but-confusing state. The round is **consumed** either way, since the contract counts epics
**started**.

---

## 5. The rest of the surface

### 5.1 Preflight becomes an aborting precondition, before the branch guard

`0041_03`'s preflight verdict record is `{ system, serverName, namespace, verdict, present, missing,
cause }`, with verdicts `not-applicable` / `ready` / `read-only` / `unavailable` / `misconfigured`,
resolved **once per invocation**. Both commands write, so both gate on it — and the gate fires **before
the branch guard**, joining the existing rule that *both aborting preconditions precede the branch guard,
so no invalid invocation causes a branch to be cut*.

**Runner precondition order** (was four steps, becomes five):

1. resolve `codex.mode` once — unchanged, and still first, for the reason it is already first;
2. parse and strip `rounds:`, then the residual-argument refusal — unchanged;
3. **resolve `backlog.system` and evaluate the preflight verdict** — **new**;
4. resolve the `parallel` posture once — unchanged content, renumbered;
5. run the `ptp-branch-guard` preamble exactly once — unchanged content, renumbered.

The placement is derived, not arbitrary: **pure-argument refusals cost nothing and must precede any act
that touches the outside world**, and the preflight is the first such act; the `parallel` posture aborts
nothing and stays adjacent to the guard. Steps 1, 2, **and 3** are the aborting preconditions and all
three precede the guard.

**Verdict dispositions.** They differ from `/ptp:backlog`'s deliberately: a read-only view may proceed
where a writer may not.

| verdict | `/ptp:backlog-run` and `/ptp:backlog-continue` |
|---|---|
| `not-applicable` (`local-files`) | **proceed** — behavior byte-identical to today |
| `ready` | **proceed** |
| `read-only` | **STOP** — the runner's first act on a taken epic is a write, and `/ptp:backlog-continue`'s entire purpose is one write. Stating this converts a mysterious WRITE-0 failure into a clear precondition STOP |
| `unavailable` | **STOP**, naming the `cause`, writing nothing |
| `misconfigured` | **STOP**, naming the `cause` and the `missing` set, writing nothing |

**Not re-run per epic** — the same discipline as the branch guard and the `parallel` posture. A backend
that degrades mid-run surfaces as a write failure (§ 2–3) or as a **file-defect / store-defect halt**
(§ 4.3), never as a re-preflight.

**`/ptp:backlog-continue`'s order** becomes: 1 classify the invocation; 2 **resolve the backend and
evaluate the preflight**; 3 read, validate, and select the target; 4 the branch guard. The gate precedes
target selection on purpose: a command that provably cannot write should not select a target and thereby
imply it might act.

### 5.2 Recompute-before-every-iteration — unchanged, with one honest amendment

The rule stays exactly as written, and it stays load-bearing — but **why** it is load-bearing splits by
capability, and the worked example belongs to only one half:

- **`dependencyTracking: true` (`local-files`):** recomputation is what lets `BK-0001` reaching `done`
  **promote** `BK-0002` inside one invocation. That worked example is a **dependency** example and is
  untouched on its own path.
- **`dependencyTracking: false`:** nothing is ever *promoted*, because every `pending` entry is already in
  the ready set. Recomputation is still mandatory for two backend-agnostic reasons: the entry just settled
  must leave the set, and a **mid-run hand edit on a shared board** — a card dragged, an entry added — must
  be picked up. So the rule is not weakened here; it is load-bearing for the second reason instead of the
  first, which is worth stating because an implementer told "there are no dependencies" might conclude the
  ready set is static and cache it.

Two additions and no subtractions:

- **Cost is reported, not capped.** Each recomputation is a full read through `0041_04`'s read path, so
  the terminal report states the number of store reads performed — mirroring `0041_05` § 4's
  reported-not-capped stance. **No caching is introduced**: a mid-run hand edit is *more* likely on a
  board (one click) than on a file, which is the very thing re-reading exists to catch.
- **The undetected-edit window widens by one write group.** The runner's existing scoping — re-reading
  "shrinks the window to a single iteration; it does not close it" — needs exactly one amendment: the
  window is now **a single iteration plus the duration of a write group**, because a group is many round
  trips rather than one write. Rule R's pre-write check narrows it for the **merge-written collection
  fields** and `status`, and closes it for nothing. The set is cited by name, not by count: with
  `dependencyTracking: false` the three dependency collections are not tracked, so it is `changeEpics`,
  `attributionWarnings`, and `runBaseline`.

### 5.3 Recovery and change-folder reconciliation are inherited whole; the dependency half is not inherited at all

**This section is deliberately split in two**, because citing the whole of `ptp-backlog`'s *Recovery and
reconciliation* as one inherited block would be wrong on a `dependencyTracking: false` backend.

**Half one — generic, inherited whole, applies on every backend.** All of it is `0041_02`'s **core**,
storage-independent by construction: § 6.3 of that design keeps the
`openspec/changes/` scan in the core *because it describes the repository, not the backlog store*. So a
Projects-backed backlog still snapshots and diffs **local change folders**, and the runner's corroborating
after-snapshot uses the identical definition, so `diff = after \ runBaseline` remains a diff between two
identically-defined sets.

**Referenced from `0041_02`/`ptp-backlog` and restated nowhere in this slice:** the stale-`in-progress`
definition, the change-prefix set, additive **change-folder** reconciliation and its four steps, the gate
and both halves of its key, the availability table and its four rows, the disposition outcomes and the
combining table, *every settling edit clears `runBaseline`*, and *recovery never yields `done`*. Every one
of these keys on `status`, `runBaseline`, `changeEpics`, `attributionWarnings`, and the local change
folders — **never on an edge** — so all of them survive `dependencyTracking: false` untouched.

**Half two — dependency-scoped, and it does not apply here at all.** Anything in the inherited recovery
machinery that reconciles **dependency edges** — re-detecting edges on a resume or a settling edit,
settling `dependencyRejected`, deleting or rewriting a `dependencyEvidence` entry, the edge-edit
settlement clauses, and the *satisfaction* consequence of an entry reaching `done` — has **no referent** on
a `dependencyTracking: false` backend. The correct statement is **not** "referenced from `0041_02`
unchanged"; it is **"does not apply"**. No runner or continue write on such a backend performs, defers, or
owes an edge reconciliation, and no artifact of this slice may cite that machinery as inherited here.

The practical consequence for a resuming invocation: recovery on this backend reconciles **change folders
only**. There is no second, edge-shaped reconciliation waiting to happen, and an implementer must not add
one to "finish" a resume.

The only Projects-specific facts are about **storage**, and each is `0041_05`'s rule applied rather than a
new one: `runBaseline` is a single serialized collection field; it is **merge-written**, so it carries a
pre-write check; and it is emptied as a **field-value clear**, not an empty string.

`never-yields-done` needs a **check**, not a restatement: could a partial write reach `done` outside the
machinery? **No** — `status` is the single last dispatch of its group, so `done` is either fully committed
or never written.

### 5.4 No fan-out, no commit, no archive — confirmed, with one real blast-radius change

**No fan-out across backlog epics gains a second, independent ground.** `ptp-parallel-fanout`'s
disjoint-write-set condition already failed structurally on **two** counts — shared source, and dependency
edges between epics — of which the **edge count has no referent** on a `dependencyTracking: false`
backend; the shared-source count is generic and stands alone. On a board
every concurrent epic also writes **the same board**, with no locking and with Rule R explicitly not a
lock. So the rule is unchanged and, on precisely the backend that loses the edge ground, **gains a
stronger one** — which is why dropping dependency tracking does not weaken the fan-out prohibition
anywhere. And "no fan-out" still must **not** be misread as
disabling `parallel.mode` **inside** one epic, which the runner passes through unchanged.

**No commit / no archive is unchanged — but what it *means* is not**, and this is the one user-visible
consequence of the whole epic:

> On a Projects-backed backlog, backlog status writes land on a **shared board, immediately, outside git,
> visible to the whole team**, and are **not undone by discarding the feature branch**.

Today's announcement says everything lands "on this one branch, uncommitted and unarchived" — true of the
**code**, and now false of the **backlog**. So the pre-run announcement gains a **sixth** item naming the
resolved backlog system and, when it is not `local-files`, that consequence. It remains an
**announcement, not a confirmation gate**: the scope is still bounded twice, by the round cap and by the
ready set, and the counter-precedent argument the runner already records is unaffected.

---

## 6. Spec placement — decided, because this is the last slice

Two deltas: **`specs/backlog-run/spec.md`** and **`specs/backlog-continue/spec.md`**.

Both capabilities exist in `openspec/specs/` and both already own precisely what changes here — the
precondition order, the loop-terminal states, the write protocol, the terminal report, the blast-radius
announcement, target selection, and the bare flow. Extending them is the honest placement.

Three decisions inside that:

- **No delta on `backlog`.** `0041_02` and `0041_05` both emit into it. A third concurrent delta is
  exactly how two requirements validate individually and then silently overwrite each other at archive
  time — the hazard `0041_04` § 0 opened its own capability to avoid. The § 3.3 provenance clause is
  therefore stated normatively in **`backlog-run`**, where its **producer** lives, and the corresponding
  skill edit is recorded as a one-clause documentation change.
- **No new capability.** `0041_03` and `0041_04` each opened one because their requirements were entirely
  new *and* entirely backend-conditional. These are neither: most are modifications to command behavior
  that the two existing capabilities already own, and a third backend-scoped capability would split the
  runner's contract across two files.
- **MODIFIED only where the existing text would otherwise be false unconditionally** — **fourteen**
  requirements across the two deltas, in three kinds. **Two are *shape* changes:** the runner's
  precondition order (a four-step list that becomes five) and the pre-run blast-radius announcement (five
  items that become six).

  **Ten are *store-genericity and consequence* carry-forwards**, and they are the ones an ADDED-only
  delta leaves quietly false rather than loudly self-contradictory: `/ptp:backlog-continue`'s
  target-selection requirement and its **bare-flow** requirement (which name `openspec/backlog.json`, the
  IO protocol, and the row-8 transition "in one write" directly, and must become store-generic), and on
  the runner side *The backlog is loaded and validated before any epic runs* (the file, the IO protocol,
  the `dependsOn`-graph justification that has no referent under `dependencyTracking: false`, and a
  literal count of **two** aborting preconditions that § 5.1 makes three), *The ready set is recomputed
  after every epic* (the file, `0036_01`'s whole-file no-locking window that § 5.2 widens, and the
  promotion worked example that is `dependencyTracking: true`-only), *Per-epic execution uses a two-write
  status write-back protocol* (the file, the IO protocol, and each write point stated as **one write**
  where § 1 makes it one write **group**), *Non-convergence halts the whole run* (which states
  unconditionally that a non-converged epic **SHALL be marked `blocked`** — false exactly when the settle
  write group does not complete, which is § 4.1's whole reason for putting `store-write halt` above
  `halted`), *The `rounds:{count}` per-invocation token* (whose "counting epics **started**" would leave
  § 4.5's attempted-but-incomplete take outside the counting rule altogether), and *Fan-out across backlog
  epics is forbidden* (whose structural ground rests partly on dependency edges between epics — § 5.4's
  edge count, which has no referent under `dependencyTracking: false`), and *Ready-set computation and
  ordering are consumed from `ptp-backlog`, never redefined* (whose antichain reading note reasons over
  unmet edges, vacuous rather than wrong on such a backend — § 0's take-step paragraph), and *The runner is
  documented in the README* (which obliges the catalog entry to say the command runs epics **in dependency
  order**, false on a backend with no edges). Each is a verbatim carry-forward plus a reading rule or a backend condition, pointing at the
  ADDED requirement that owns the substance.

  **The remaining two are closed-count enumerations**, and they are
  the ones an ADDED-only delta would silently break: *Loop-terminal states are classified and reported
  distinctly* fixes the set at "exactly one of the **six** states", instructs that "every artifact that
  enumerates them SHALL enumerate all six", and gives `halted` an unqualified "full stop" ladder
  priority; *The terminal report uses backlog-level buckets* fixes the report at "exactly three buckets"
  and pins the `halted` row's entry status at `blocked`. Every one of those sentences is unconditional
  and normative, so § 4's seventh state and § 4.4's fourth bucket cannot be introduced by an ADDED
  requirement alone: each requirement would validate on its own and the pair would archive into a spec
  that contradicts itself — which is precisely the hazard invoked below to decline a third `backlog`
  delta. Both are therefore carried forward MODIFIED with **only** their count sentences, ladder
  ordering, table rows, and the `halted` row's meaning and entry-status cells made backend-conditional; the
  substance of the new state and the new bucket stays in the ADDED requirements and is not duplicated.
  **ADDED,
  explicitly backend-scoped, everywhere else** — the pattern `0041_05` established, for the same reason:
  an ADDED backend-scoped requirement cannot make an existing requirement false only sometimes.

---

## 7. Cross-slice boundaries

| Slice | Owns | This slice's relationship |
|---|---|---|
| `0041_01` | the `backlog.system` key and its enum | **reads** the resolved value; defines no key |
| `0041_02` | the store interface, the four operations, the six write points, **and the two backend capability declarations** (`atomic`, `dependencyTracking`) with the `dependencyTracking`-conditional `ready-set` | **wires** `take-epic`, `record-links`, `settle-run`, and `resume-done` through them; **reads** both declarations and declares neither; declares no new operation and no seventh write point |
| `0041_03` | transport, the tool namespace, the preflight record and its five verdicts | **gates** on the record; adds only the two writers' **dispositions** for it |
| `0041_04` | the field mapping and the read path, **the absence of any dependency field mapping**, and the plain ascending-order ready set for these backends | the recomputation reads through it; restates no mapping; **consumes** the ascending-order ready set as the meaning of "the next ready task" here |
| `0041_05` | Rule W, Rule R, the journal, the status-commit invariant, the backstop refusal — the **ordered-write substitute contract** these backends' `atomic: false` declaration licenses | **consumes** all five as primitives; adds no sixth rule and forks none |
| `0036_01`–`0036_04`, `0038_01` | the runner and continue contracts being wired | modified **additively**; no inherited rule is rewritten |

Nothing downstream of this slice remains: `0041_06` is the last of six.
