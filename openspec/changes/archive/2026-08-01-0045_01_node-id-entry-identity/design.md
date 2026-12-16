# Design — `0045_01_node-id-entry-identity`

`proposal.md > Design` is the summary. This is the substance: the derivations, the exact replacement
text for the rules that change shape, and the assumptions taken without the user in the loop.

---

## 1. The identity substitution and what it forces

The substitution is one sentence — *the entry `id` is the board item's GraphQL node id* — and every
other change in this slice is a **consequence** of it rather than an independent decision. Stating the
derivation chain explicitly is what keeps the implementer from re-litigating each consequence:

```
id := the board item's node id
 ├─ node ids are supplied by the transport on EVERY item
 │    └─ every item has an id  ⇒  MEMBERSHIP has nothing to decide  ⇒  section deleted
 │         ├─ no "unmanaged item" concept
 │         ├─ no trimming rule, no whitespace-lockout carve-out
 │         └─ a hand-added card is an ENTRY (see §6, the one regression)
 ├─ node ids are minted by GitHub, not by ptp
 │    └─ ID ALLOCATION has nothing to allocate  ⇒  section deleted
 │         ├─ no max+1, no zero-padding
 │         ├─ no complete-fetch precondition FOR ALLOCATION
 │         │    (the precondition survives elsewhere: an incomplete fetch is
 │         │     still `unreachable-store` in the read protocol — that is a
 │         │     different rule and is NOT deleted)
 │         ├─ no reuse-after-hand-deletion limitation
 │         └─ no "no interaction with ptp-change-selector" note
 ├─ node ids cannot collide       ⇒  `duplicate-id` UNREACHABLE  ⇒  code deleted
 ├─ node ids cannot be malformed  ⇒  `malformed-entry` on `id` UNREACHABLE
 │    └─ both structural refusal conditions gone  ⇒  WRITER ELIGIBILITY collapses (§4)
 ├─ node ids are opaque           ⇒  no numeric order available  ⇒  new ORDER KEY (§2)
 │    └─ nobody types one         ⇒  new TARGETING rule (§3)
 ├─ the id is never written by ptp ⇒  W2 (identity) deleted  ⇒  write sequence is 3 stages (§5)
 │    ├─ `id` joins the never-written bucket
 │    ├─ the orphan repair's 3-way split collapses to 1 shape
 │    └─ the "id-less card is unmanaged" section deleted
 └─ allocation gone ⇒ DEGRADED SCOPE withholds only the ready set (§7)
      └─ archiveReachable's rationale re-grounded on the ready set's head
```

## 2. The ordering key

### The rule, in the exact form it must land in `ptp-backlog`

> **`epics` is ordered by the entry's `createdAt`, ascending.** An entry whose `createdAt` is
> **unusable** — absent (`null`) or a `malformed-entry` — orders **after** every entry with a usable
> one. The **node id**, ascending by Unicode code point of its canonical JSON serialization, is the
> **final tie-break in every case**, which is what makes the order total: two entries can share a
> `createdAt`, but never a node id.

This is deliberately the **same shape** as the rule it replaces (*a malformed id orders after every
well-formed one; the node id is the last tie-break in every case*), so a reader of the old contract
recognizes the new one and no new ordering concept is introduced.

The **ready-set order** is the same key restricted to `pending` entries. The **problem sort key**'s
first component becomes *the entry's position in this canonical order*.

### Why `createdAt` and not the node id

The old key's meaning came from allocation: `max + 1` made ascending id order **be** creation order.
The FIFO semantic — first added, first run — is what `/ptp:backlog-run` consumes when it takes the
**head** of the ready set, and it is what a user reasons about when they add an epic. Node-id
lexicographic order is total and needs no fallback, but GitHub node ids are opaque and are not
documented as monotonic; adopting them would make "which epic runs first" an accident of id encoding.
The old rule was never valued for being *numeric*.

### What this costs, paid explicitly

**Cost 1 — a fallback is required.** `createdAt` is optional on read and can be a `malformed-entry`, so
unlike the node id it is not total on its own. Paid by the unusable-orders-last clause above.

**Cost 2 — *Timestamps*' claim is falsified and must be amended, not dropped.** Today:

> *nothing computed reads a timestamp. The ready set reads `status` alone, the canonical order reads
> `id`, and the problem sort key reads id / field / value.*

Replacement:

> **`updatedAt` is read by nothing computed.** The canonical order, the ready-set order, and the problem
> sort key all read **`createdAt`** — and `createdAt` is the one board stamp the board never mutates
> after creation, so the churn argument survives: a card **touched** in the UI moves `updatedAt`, which
> nothing computes over, and changes what the view *displays* about it and nothing about what the view
> *computes*.

The distinction between the two stamps is what makes the amendment safe rather than a weakening, and it
must be stated in place — a reader who sees only "the order now reads a timestamp" will reasonably
suspect the old argument was abandoned.

**Cost 3 — a `malformed-entry` on `createdAt` now affects a computation.** It withholds the ready set
(as every structural problem does) and drops the entry to the tail of the order (per the fallback). It
deliberately does **not** make the store writer-ineligible; see §4.

## 3. Targeting

### The rule

> **The first whitespace-delimited token of `$ARGUMENTS` (after the `model:` token is stripped) is the
> target**, matched against the read set by **exact node-id equality**. The remainder is the free-text
> instruction. A first token matching no entry is a **refusal listing every entry's node id and title**.

`/ptp:backlog` renders the node id **verbatim, in its own column**, so the value is copyable.

**The assumption the grammar rests on, stated because it is load-bearing.** A first-*whitespace-delimited*-
token rule is only well-defined if a node id **contains no whitespace**. `id` is otherwise specified as an
*opaque* string with no ptp-defined format, so opacity alone does not supply this. It comes from the
transport instead: GitHub GraphQL node ids are base64-form ASCII identifiers, and no whitespace-bearing one
has ever been issued. This is recorded as an assumption (§9.14) rather than asserted as a format rule,
because ptp must not re-acquire a format constraint on an identifier it just made opaque.

**And the failure mode is bounded even if it is ever violated.** A hypothetical whitespace-bearing node id
would make the first token a strict prefix of the real id, which matches **no** entry under exact equality —
so the command **refuses and lists every entry's node id and title**. It never mis-targets and never writes.
No quoting or escaping form is therefore introduced: a new grammar would be paid for now against a
fail-safe, currently-unreachable case.

### What deletes with it

`commands/backlog-edit.md` currently carries a counting rule:

> *The count is of positional target ids only. A `BK-NNNN` appearing inside the free-text instruction —
> as in `BK-0001 note that this supersedes BK-0002` — is part of the instruction, not a second target.*

That rule exists **only** because `BK-NNNN` has a recognizable shape that can appear mid-sentence. An
opaque token has no shape to recognize, so the rule deletes and is replaced by the strictly simpler
first-token rule. This is a genuine simplification, not a relocation.

### The accepted cost

`/ptp:backlog-edit fix the auth epic's title` reads `fix` as the target, matches nothing, and refuses
while printing the valid targets. That is the existing unknown-id refusal doing its job — it never
guesses and never writes — but it is a worse message than a shaped grammar would give. Accepted: for a
write command, a refusal that prints every valid target is a good failure mode.

Rejected alternatives are recorded in `proposal.md > Alternatives considered`; the decisive one is the
positional **ordinal**, which is unsafe because an ordinal is a property of a rendering and would
silently retarget the write when a card is added between the view and the edit.

## 4. Writer eligibility after the collapse

Today:

> A writer refuses past **any fatal problem**, and past **exactly two** structural ones — a
> `malformed-entry` on an entry's **`id`**, and **`duplicate-id`**.

Both are unreachable. The rule becomes:

> **A writer refuses past any fatal problem, and past no structural problem at all.**

**Why nothing takes their place.** The old rule's own justification was that those two, *and only those
two*, left the **id space** untrustworthy, and that both the canonical order (ascending numeric id) and
allocation (`max + 1`) were undefined over them. Allocation no longer exists, and the new order key is
**total by construction over any document a read can produce** — the node-id final tie-break guarantees
it. So the justification has no surviving instance.

**The one candidate, considered and rejected.** The order now reads `createdAt`, so a
`malformed-entry` on `createdAt` is the natural candidate for a replacement refusal condition. It is
rejected for a decisive reason: **`createdAt` is board-maintained and the store exposes no setter**, so
a store made writer-ineligible by a bad stamp would be **unrepairable through ptp forever** — precisely
the lockout the writer-eligibility rule exists to prevent, and a strictly worse version of the
whitespace lockout the old contract carved out. The fallback already keeps the order well-defined over
such an entry, so a refusal would buy nothing.

**Consequential wording.** The singular phrase *the writer-eligible structural defect — the set has
exactly one member* is replaced by *every structural defect is writer-eligible*. Its rationale is
unchanged and still load-bearing: `/ptp:backlog-edit` must stay able to repair a bad `status`.

## 5. The write sequence

### Stages

| Was | Becomes |
|---|---|
| W1 — existence | **W1 — existence** (unchanged) |
| **W2 — identity** (write the entry's `id`) | **deleted** |
| W3 — payload | **W2 — payload** |
| W4 — commit | **W3 — commit** |

The stages are **renamed, not renumbered around a hole**, and `skills/ptp-backlog-write/SKILL.md` and
the spec delta both say so explicitly: *the old W2 wrote the entry's `id` and no longer exists; the new
W2 is the payload stage that used to be W3.* Leaving a gap (W1, W3, W4) would invite a reader to hunt
for the missing stage; silently reusing "W2" without the note would invite them to read the payload
stage as an identity stage.

### Everything that falls out

- **W2 (payload)'s creation-scoped exclusion of `id`** deletes. The remaining creation-scoped exclusion
  — fields the mapping carries inside the created item's title/body, which W1 already wrote — is
  **retained unchanged**, along with its "the exclusions are creation-scoped, and saying so is not
  pedantry" note.
- **The carrier table** loses its `Backlog ID` row; the never-written row becomes
  *(never written — `id`, `createdAt`, `updatedAt`)*.
- **The four buckets of *Why there is no third check*** re-partition and still sum to ten:

  | Bucket | Fields | Count |
  |---|---|---|
  | checked — merge-written collections | `changeEpics`, `attributionWarnings`, `runBaseline` | 3 |
  | checked — the commit field | `status` | 1 |
  | written, excluded from the check | `title`, `description`, `notes` | 3 |
  | **never written — no writable carrier** | **`id`**, `createdAt`, `updatedAt` | 3 |

  `id`'s old justification for exclusion (*it has no snapshot value because it is written onto an item
  this same operation just created*) deletes with it; `id` is now excluded for the stronger reason that
  it is never written at all.
- **The journal's third `entry` form** — the *intended backlog id, marked unbound* — deletes. Its whole
  reason for existing was that at W1 a creating operation had written no `id` yet and captured no node
  id yet. There is no intended id to name any more, so the `entry` column carries the board node id,
  captured at W1 or **recovered from the board scan**, and where the scan never settles it the report
  says exactly that rather than printing an identity it does not have.
- **The orphan repair** collapses from three rows keyed on the identity row's outcome to **one shape**:
  W1 landed, the commit did not, so the item exists with `Status` unset — a `malformed-entry` on
  `status`, structural, so the ready set is withheld. The repair is **set the item's `Status` to
  `pending` on the board**; the payload restore step stays vacuous under the landed carrier mapping (the
  create carries title *and* body), exactly as it already is today. No compensating delete is offered,
  and the absent `status` is not softened.
- **The *id-less card is unmanaged, not a lockout* section deletes outright.** There are no id-less
  cards. What survives from it, and must be carried into the new orphan text, is the honest bound on
  reporting: where the enumeration did not complete there may be no node id and no title to print, so
  the report names every **observed** candidate and says so.
- **`unresolved-create`** is unchanged in substance. Its repair still keys on the observed new
  candidates and on whether the enumeration completed, and it still never directs re-running the
  creation. What changes is only that it can no longer speak of "the intended id".

### Premise 1 loses its bound — and the loss is stated

`ptp-backlog-write`'s premise 1 (*creating an item does not populate the mapped `status` field*) is
today made safe by a bound:

> an item is **not an entry** until its `Backlog ID` is written at W2, so it is outside `epics`, outside
> allocation and outside the ready set for the whole of W1.

**That bound evaporates**: a created item is an entry the instant W1 lands. The premise therefore
becomes load-bearing **without** a safety net, and must be restated as such rather than left carrying a
justification that no longer holds. What remains true and must be said in its place:

- the create call carries the **entire payload** (title and body), so an entry visible from W1 is
  visible **with its payload intact** — only `status` is outstanding;
- an outstanding `status` is a `malformed-entry`, which **withholds the ready set** rather than
  admitting the entry to it, so the failure direction is fail-closed;
- the window is **one round trip**, bounded by the existing attestation that no other writer and no
  human is concurrently editing the board;
- a board whose own automation stamps `Status` on add is **reported, never worked around**.

## 6. The one regression, and the widening that bounds it

Deleting *Membership* means a human's one-click card is an entry. With no `Status` it raises
`malformed-entry` on `status` — structural — and the ready set is withheld **for the whole backlog**.

The chain that makes this recoverable rather than a lockout:

1. the view **names** the problem and the offending entry (by node id and title);
2. **every structural defect is writer-eligible** (§4), so a writer may proceed over it;
3. `/ptp:backlog-edit <node-id> "set status to pending"` repairs it — **provided** the repair rule
   reaches an *unset* `Status`.

Point 3 is a required edit. `skills/ptp-backlog/SKILL.md`'s *Repairing an out-of-enum `status`* is
worded over a stored status that is **out of enum**; an item with no `Status` selected is also a
`malformed-entry` on `status` with **no *from* row in the transition table**, and it must be governed by
the same repair. The section's heading and opening sentence widen to **"a `status` that is unset or out
of enum"**, and every bound of the repair — the permitted destinations (`pending`, `blocked`,
`cancelled` only), the `runBaseline` routing, the disposition-binding rule, the same-write clear — is
**unchanged and applies identically**. Without this widening the stray card is unrepairable through ptp
and the accepted cost becomes a real lockout.

`README.md` gains the plain statement: **the board is ptp's epic backlog; do not park unrelated cards on
it.**

## 7. Degraded scope and `archiveReachable`

**What is withheld now.** Allocation is gone, so degraded scope withholds **only the ready set**. The
ready-set withholding survives on its **original** reasoning, which the new order key does not weaken:
an unreachable archived tier can put the **wrong entry at the head** of the order, and the head is
exactly what a runner consumes. (An archived item is an ordinary entry with an ordinary `createdAt`, so
an older archived `pending` entry genuinely belongs at the head.)

**The dispositions re-derive themselves.** `ptp-backlog-write`'s rule is *a writer refuses iff it
consumes something withheld*:

| Writer | Was | Becomes | Because |
|---|---|---|---|
| `/ptp:backlog-add` | refuses | **proceeds** | it no longer allocates an id and consumes no ready set |
| `/ptp:backlog-run` | refuses at the top of the iteration | unchanged | it consumes the ready set |
| `/ptp:backlog-edit` | proceeds | unchanged | consumes neither |
| `/ptp:backlog-continue` | proceeds | unchanged | consumes neither |

`commands/backlog-add.md`'s refusal contract loses its degraded-scope ground accordingly, and
`commands/backlog.md`'s scope note loses "and the next id".

**The residual false negative changes shape.** Today: *an archived entry sharing an id with a visible one
yields no `duplicate-id` under degraded scope*, bounded by the withheld allocation. That sentence
deletes — `duplicate-id` no longer exists. What replaces it is simply that **an archived entry is not
seen at all**, whose only consequence is on the order's head, which is what the withheld ready set
already bounds.

**Re-grounding `archiveReachable`.** `skills/ptp-github-projects-mcp/SKILL.md` says today:

> *`0042_03` allocates `BK-NNNN` ids as `max + 1` … a fresh allocation can collide with an id an
> archived card already holds.*

and its fail-closed asymmetry is *wrong toward `false` costs a withheld id allocation; wrong toward
`true` costs a reused live id.* Both re-ground onto the ready set:

> The backlog's ready set is the `pending` entries in `createdAt` order, and a runner takes its **head**.
> If the item-listing tool silently omits archived items, an older archived `pending` entry is missing
> from that order and the head can be the **wrong epic**. Being wrong toward not-reachable costs a
> **withheld ready set**, repaired by one correction here the moment the affordance is confirmed; being
> wrong toward reachable costs the runner **executing the wrong epic**, discovered late. The asymmetry
> is not close.

Everything else about the fact — never inferred from a result set, never changing the verdict, the three
values, the consumer rule that only `true` establishes reachability — is **unchanged**.

## 8. What is deliberately NOT changed

Naming these prevents scope creep during apply:

- The **status transition table**'s eight rows, its three guards, and every refusal in the *Refusals*
  list — except that the out-of-enum repair widens to *unset or out of enum* (§6).
- The whole **recovery and reconciliation** machinery: the stale definition, the change-prefix set,
  reconciliation, the gate, the availability table, the disposition outcomes, the combining table,
  *every settling edit clears `runBaseline`*, and *recovery never yields `done`*.
- The **version marker and gate**, including the absent-marker-reads-as-v1 divergence.
- The **item body** grammar: the sentinels, the malformed-body table, `unavailable is not empty`, the
  unknown-key preservation rules in both scopes, and the block's canonical form.
- The **`status` option table** — that is `0045_02`'s subject.
- The **read protocol**'s step 0 configuration-completeness refusal, its preflight step, and the
  `unreachable-store` outcome including its **pagination-complete** requirement. Only the
  *allocation-specific* complete-fetch precondition deletes.
- The **status-commit invariant**, the backstop refusal, the two re-read rules, the six journal outcomes,
  the six terminal verdicts, fail-stop, and *no compensating writes* — **substantively**. Each of these
  that names a stage by number is **renumbered** with the sequence (the invariant's *nothing is dispatched
  after W4* → *after the commit stage, W3*; `unresolved-commit` *reachable only at W4* → *at W3*; the
  carrier partition's *W3 row* → *W2 row*). A renumber is not a change of rule, and stating it here is what
  keeps an implementer from reading "unchanged" as "leave the old stage numbers standing".
- **`ptp-change-selector`**, untouched and unread by the backlog.

## 9. Assumptions

Recorded because `/ptp:plan` ran autonomously; each was decided rather than asked.

1. **Ordering key = `createdAt` ascending, unusable stamps last, node id ascending as the final
   tie-break.** Chosen over node-id lexicographic order to preserve the FIFO semantic
   `/ptp:backlog-run` consumes at the head of the ready set. *Timestamps* is amended (§2) rather than
   dropped, and the `null`/malformed stamp falls to the stated fallback.
2. **Targeting = the exact node id as the first whitespace-delimited positional token**, rendered as a
   copyable column by `/ptp:backlog`. No ordinal, no title match, no prefix match; the positional-id
   counting rule deletes (§3).
3. **Writer eligibility = fatal problems only**, with a `malformed-entry` on `createdAt` explicitly
   rejected as a replacement condition because the field has no setter (§4).
4. **Four problem codes**, keeping the fatal/structural split despite *structural* having one member.
5. **The problem sort key's fourth node-id component is deleted** and its first component becomes the
   entry's canonical-order position.
6. **The write sequence is renamed W1/W2/W3**, with the deletion of the identity stage stated in place.
7. **`id` joins the never-written bucket**; the four-bucket partition still sums to ten.
8. **Degraded scope withholds only the ready set**, so `/ptp:backlog-add` proceeds under it.
9. **`archiveReachable` keeps its fail-closed posture on re-grounded reasoning** (§7).
10. **Determinism is still claimed over the produced document only**, never over the store across time.
11. **No migration.** The `Backlog ID` field stops being read, is never deleted by ptp, and becomes an
    ordinary unrecognized custom field the contract already preserves by construction.
12. **The out-of-enum `status` repair widens to *unset or out of enum*** — required, not optional (§6).
13. **`0045_02_configurable-status-options` is cross-referenced only**, never planned here.
14. **Node ids contain no whitespace** — a transport property (GitHub GraphQL node ids are base64-form
    ASCII), not a ptp-imposed format, and the premise the first-whitespace-token grammar needs (§3). A
    violation degrades to the unmatched-target **refusal**, never to a mis-target, so no quoting or
    escaping form is introduced.
