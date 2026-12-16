# Brainstorm — `0045_01_node-id-entry-identity`

**Autonomous run.** Produced by `superpowers:brainstorming` invoked inline from `/ptp:plan`: no
clarifying questions were asked and no approval gate was taken. Every ambiguity is resolved below and
recorded under *Assumptions*, which is the durable record of what was decided without the user in the
loop.

---

## Context — what exists today

The epic backlog is **one GitHub Projects v2 board per repository**. Its whole contract lives in two
prose skills:

- `skills/ptp-backlog/SKILL.md` — the store, the ten-field entry model, the mapping of those fields
  onto **six** board carriers, the version marker and gate, the read protocol, **id allocation**,
  the validator's **five-code** vocabulary with its fatal/structural split and its narrower *Writer
  eligibility* rule, the ready set, the status transition table, and the recovery machinery.
- `skills/ptp-backlog-write/SKILL.md` — how a write is dispatched: the four-stage ordered sequence
  (**W1 existence, W2 identity, W3 payload, W4 commit**), the status-commit invariant, the two
  re-read rules, the write journal, fail-stop, the ambiguous-create scan, and the orphan repair.

Entry identity today is a **`Backlog ID` TEXT custom field** holding a `BK-NNNN` string that ptp mints
itself as `max(numeric part) + 1` over the board's current contents. That one design decision is load
bearing in far more places than it looks:

| Where | What it does today |
|---|---|
| *Membership* | an item is an entry **iff** its `Backlog ID` is non-empty after trimming; everything else is an **unmanaged item** |
| Carrier table | `Backlog ID` is one of **two required custom fields**; the floor is **two** |
| *Id allocation* | `max + 1`, zero-padded, over a **complete** fetch, every status counted |
| Canonical `epics` order | **ascending numeric** `BK-NNNN` |
| Ready set order | the same ascending numeric id |
| Problem sort key | component 1 is the ascending numeric id, falling back to node id |
| Problem vocabulary | `duplicate-id`; `malformed-entry` on `id` |
| *Writer eligibility* | refuses past any fatal problem **and past exactly those two structural ones** |
| Handle table | keyed by node id, carrying a separate raw `backlogId` |
| Degraded scope | withholds **allocation** and the ready set |
| `ptp-backlog-write` | **W2 — identity** exists solely to write the `id`; the orphan repair splits three ways on W2's outcome; the "id-less card is unmanaged" section |
| `ptp-github-projects-mcp` | `archiveReachable` exists, by its own words, because a partial id space makes `max + 1` **collide** |
| `/ptp:backlog-edit` | targets the entry by a typed `BK-NNNN` positional argument |
| README | one-time board setup: create **two** custom fields |

Every one of those is a consequence of ptp minting its own identifier. **The board already has a
perfectly good identifier**: each item's GraphQL node id, which the read path already fetches, already
uses to key the handle table, and already leans on as the *last* tie-break in every ordering rule
precisely because it is present, unique and total over every item.

## The problem

ptp is maintaining an identifier the store already provides. The cost is not cosmetic:

1. **A one-time setup burden that fails fatally.** A user must hand-create a TEXT field with the right
   name before the board is usable at all; getting it wrong is `malformed-file`, fatal.
2. **An allocation algorithm with a hard precondition and a known unfixable defect.** `max + 1` needs a
   pagination-complete fetch *and* archive coverage, and the contract already admits, in writing, that
   hand-deleting the highest-numbered card silently causes id reuse.
3. **Two problem codes that exist only to police ptp's own identifier** — `duplicate-id` and
   `malformed-entry` on `id` — which in turn are the **only** two structural conditions that make the
   entire store writer-ineligible. A typed space nearly produced a full lockout; the contract carries a
   dedicated whitespace carve-out to prevent it.
4. **A whole write stage.** W2 exists only to write the id, and it drags the three-way orphan repair,
   the id-less-card section, and the journal's "unbound intended id" third `entry` form behind it.

## Goal

Make **the board item's own node id** the entry identifier, and delete every rule that existed only to
manufacture, validate, order by, or repair ptp's own one.

---

## Options considered

### The identity model

**Option A — node id as the entry `id` (chosen).**
`id` becomes the opaque node-id string the transport already returns. Nothing is minted, nothing is
written, nothing can collide, nothing can be malformed. Membership collapses (every item has a node
id, so every item is an entry). The `Backlog ID` field, allocation, `duplicate-id`, the
`malformed-entry`-on-`id` case, and W2 all delete.

**Option B — keep `BK-NNNN` but derive it from the node id** (e.g. a hash, or a `BK-` prefix over the
node id). Rejected: it keeps the field, keeps the write, keeps the malformed case, and buys only a
familiar-looking string. It is the current design with extra machinery.

**Option C — keep `Backlog ID` but make it optional**, falling back to the node id when absent.
Rejected outright: **two** identity models in one store is worse than either. Every rule downstream
(order, dedup, targeting, handles, writer eligibility) would need a two-branch form, and the
`duplicate-id` / malformed cases would survive on the branch that still exists. This is the option
that looks like a gentle migration and is in fact the most expensive outcome.

**Chosen: A.** It is the only option that actually removes machinery.

### The ordering key — the real open question

`epics` order, the ready-set order, and the problem sort key all read "ascending numeric `BK-NNNN`".
Node ids are **opaque strings**; ptp may not assume any structure in them. So the ordering key has to
be re-chosen, and the choice has consequences.

What the old key actually meant: because allocation was `max + 1`, ascending id order was
**creation order** — first added, first run. That FIFO semantic, not the digits, is what users and
`/ptp:backlog-run` depend on: the runner takes the **head** of the ready set.

| Candidate | Total? | Deterministic? | Meaning to a human | Verdict |
|---|---|---|---|---|
| **(a) `createdAt` ascending, node id as final tie-break** | yes, with a stated fallback | yes, over the produced document | **preserves FIFO exactly** — the semantic the old key had | **chosen** |
| (b) node id lexicographic | yes | yes | **none** — GitHub node ids are opaque and not documented as monotonic, so the run order would be arbitrary | rejected |
| (c) board / column position | no — Projects exposes position as view state, not a stable item property | no | some | rejected |
| (d) `title` lexicographic | no (titles collide, titles are editable) | no across edits | some | rejected |

**(b) is the tempting one and it is wrong for a specific reason.** It is trivially total and needs no
fallback rule — but it makes the order of the work queue *arbitrary*. `/ptp:backlog-run` consumes the
head; under (b) "which epic runs first" becomes an accident of GitHub's id encoding, and a user cannot
predict, explain, or influence it. The old contract's ordering rule was never valued for being
*numeric*; it was valued for being **first-in-first-out**. (a) keeps that; (b) discards it while
looking like a simplification.

**(a)'s two costs, both accepted and both handled:**

1. `createdAt` is **optional on read** (`null` when the transport omits it) and can be a
   `malformed-entry` when it will not normalize. So the key needs a fallback. It gets the **same shape
   the contract already uses** for a malformed id: **an entry with an unusable `createdAt` — absent or
   malformed — orders after every entry with a usable one, and node id ascending is the final
   tie-break in every case.** That makes the key total for exactly the reason the old one was total.
2. It falsifies *Timestamps*' claim that **"nothing computed reads a timestamp."** The claim must be
   amended rather than quietly dropped. Crucially the amendment is narrow and the underlying safety
   argument **survives intact**: the order reads **`createdAt` only**, and `createdAt` is the one board
   stamp the board never mutates after creation. `updatedAt` — the stamp that *does* churn when a human
   touches a card in the UI — is still read by **nothing computed**. So "a card touched in the UI changes
   what the view displays and nothing about what the view computes" remains true, for a slightly
   different and now-stated reason.

### How a user targets an entry for `/ptp:backlog-edit`

`/ptp:backlog-edit BK-0007 "…"` works because `BK-0007` is short and typeable. A node id
(`PVTI_lADOA…`) is neither. Candidates:

| Candidate | Assessment |
|---|---|
| **(i) the node id, rendered by `/ptp:backlog` as a copyable column (chosen)** | exact, unambiguous, needs no new state and no new concept; the cost is that it is copied rather than typed |
| (ii) a positional ordinal ("entry 3") | **rejected as unsafe** — the ordinal is a property of a *rendering*, so a card added between the view and the edit silently retargets the write to a different epic. A write command may not have a target that moves |
| (iii) title / title substring | rejected — titles are editable, non-unique, and would need a fuzzy-match plus a disambiguation refusal; the contract's whole posture is *never guess* |
| (iv) a unique node-id **prefix** | rejected for v1 — it adds a matching rule and a new ambiguity refusal for a keystroke saving, and users copy-paste the id either way |

**Chosen: (i).** With one deliberate simplification it enables: the argument grammar becomes **"the
first whitespace-delimited token is the target, full stop."** Today's rule — *count only positional
`BK-NNNN`s, and a `BK-NNNN` inside the instruction text is not a second target* — exists only because
the id has a recognizable shape that can appear mid-sentence. An opaque token has no such shape, so
the counting rule deletes and is replaced by something simpler and stricter.

Its accepted cost, stated rather than hidden: `/ptp:backlog-edit fix the auth epic's title` now reads
`fix` as the target, finds no such entry, and **refuses while listing every entry's node id and
title**. That is the existing unknown-id refusal doing its job — it never guesses and never writes —
but it is a worse error message than a `BK-NNNN` grammar would give. Accepted: a refusal that prints
the valid targets is a fine failure mode for a write command.

### Writer eligibility after the collapse

Both structural refusal conditions (`duplicate-id`, `malformed-entry` on `id`) become **unreachable by
construction**. The question the design has to answer honestly is whether something else must take
their place.

**Answer: no.** The old rule's justification was explicit — those two, *and only those two*, left the
**id space** untrustworthy, and both the canonical order and `max + 1` were undefined over them.
Allocation is gone, and the new order key is total by construction over any document a read can
produce. So *Writer eligibility* collapses to **"a writer refuses past any fatal problem, and past no
structural problem at all."**

The one candidate for a replacement condition — *a `malformed-entry` on `createdAt`, since the order
now reads it* — was considered and **rejected**, for a decisive reason: `createdAt` is
**board-maintained with no setter**, so a store made writer-ineligible by a bad stamp would be
**unrepairable through ptp forever**. That is precisely the lockout the writer-eligibility rule exists
to prevent. The total fallback already keeps the order well-defined over such an entry, so refusing
would buy nothing and cost everything.

### The one real regression, and how it is bounded

Deleting *Membership* means **a human's stray card is now an entry**. With no `Status` set it raises
`malformed-entry` on `status` — structural — which **withholds the ready set for the whole backlog**.
Today that same card is a harmless "unmanaged item".

Three things make this acceptable rather than a lockout:

1. It is **visible and named**: the view renders the problem and the offending entry.
2. It is **repairable through ptp**, because every structural defect is now writer-eligible:
   `/ptp:backlog-edit <node-id> "set status to pending"` fixes it — or one click in the UI does.
3. It requires the existing **out-of-enum `status` repair** rule to be widened from *out of enum* to
   *unset or out of enum*. Without that widening the stray card would be unrepairable through ptp,
   which would turn an accepted cost into a real lockout. This is a required part of the slice, not a
   nicety.

The honest statement of the consequence, which belongs in the README: **the board is ptp's backlog;
do not park unrelated cards on it.**

---

## Assumptions (decided without the user, per autonomous mode)

1. **Ordering key = `createdAt` ascending, unusable stamps last, node id ascending as the final
   tie-break in every case.** Chosen over node-id lexicographic order because it preserves the FIFO
   semantic the old ascending-numeric-id order actually delivered, which `/ptp:backlog-run` consumes
   at the head. Consequences accepted and handled: *Timestamps*' "nothing computed reads a timestamp"
   is amended to "nothing computed reads `updatedAt`; the order reads `createdAt`, the one stamp the
   board never mutates after creation", and the `null`/malformed stamp falls to the stated fallback.
2. **Targeting = the exact node id as the first whitespace-delimited positional token**, rendered as a
   copyable column by `/ptp:backlog`. No ordinal, no title match, no prefix match. The positional-id
   counting rule deletes.
3. **Writer eligibility = fatal problems only.** No structural condition replaces the two that became
   unreachable. A `malformed-entry` on `createdAt` deliberately does **not** refuse writes, because
   the field has no setter and refusing would be a permanent lockout.
4. **The problem vocabulary shrinks from five codes to four.** `duplicate-id` is deleted outright (two
   items cannot share a node id). `malformed-entry` survives, minus its `id` case. The fatal/structural
   split is kept even though *structural* now has one member, because it still does real work:
   *fatal* stops all computation, *structural* still renders every entry while withholding the ready
   set.
5. **The problem sort key's node-id component collapses into its first component.** Component 1
   becomes *the entry's position in the canonical `epics` order* (itself total), and the separate
   fourth node-id tie-break is **deleted** — it existed only to separate two entries sharing one id,
   which is now impossible. Board-level problems still sort ahead of entry-scoped ones within a code.
6. **The ordered write sequence keeps three stages, renamed rather than renumbered around a hole**:
   **W1 existence, W2 payload, W3 commit**. The old W2 (identity) is deleted, and the artifacts say so
   explicitly so a reader does not read the new W2 as the old one.
7. **`id` joins the never-written bucket** alongside `createdAt` and `updatedAt`: it is mapped, it has
   no writable carrier, it is never planned, and no check can apply to it. The four-bucket partition
   still sums to ten.
8. **Degraded scope now withholds only the ready set.** Allocation is gone, so by
   `ptp-backlog-write`'s own derivation rule (*a writer refuses iff it consumes something withheld*),
   **`/ptp:backlog-add` now proceeds under degraded scope** and only `/ptp:backlog-run` refuses. The
   ready-set withholding survives on its original reasoning — an unreachable archived tier can still
   put the wrong entry at the **head** of the order.
9. **`archiveReachable` keeps its fail-closed posture on re-grounded reasoning.** Its justification
   moves from *a partial id space makes `max + 1` collide* to *a partial item set can misorder the head
   of the ready set*. The asymmetry survives: wrong toward not-reachable costs a withheld ready set,
   repaired by one correction; wrong toward reachable costs the runner **taking the wrong epic**,
   discovered late.
10. **`createdAt` ordering does not make a read non-deterministic.** Determinism continues to be
    claimed **over the produced document** and never over the store across time, exactly as today.
11. **No migration is written.** ptp is pre-production and the board is a live store the user owns;
    existing `Backlog ID` values simply stop being read. The field is **never deleted by ptp** — it
    becomes an unrecognized custom field, which the contract already preserves by construction. The
    README says it may be removed by hand.
12. **`0045_02_configurable-status-options` is not planned here.** It depends on this slice and is
    planned separately; only the cross-reference is recorded.

## Non-goals

- No change to the status transition table's rows, its guards, or the recovery/reconciliation
  machinery — beyond widening the out-of-enum `status` repair to cover an **unset** `Status`.
- No change to `ptp-change-selector`. The `epic:` / `story:` grammar still addresses change folders
  only, and node ids stay outside it, exactly as `BK-NNNN` did.
- No new config key, no new per-invocation token, no new problem code.
- No delete operation, no compensating write, no migration tooling.

## Risks

| Risk | Handling |
|---|---|
| A stray card withholds the whole ready set | named by the view, repairable via the widened `status` repair, documented in the README |
| A creation is an entry from the moment W1 lands (the old "not an entry until W2" bound is gone), so an unset `Status` transiently withholds the ready set | the window is one round trip; the existing no-concurrent-writer attestation bounds it; premise 1 (creation does not populate `Status`) becomes load-bearing **without** its old bound and must be restated as such |
| Node ids are long and ugly in the view and in reports | accepted; they are copyable and exact, and no shorter stable handle exists |
| The `epics`/ready order changes for existing boards | deliberate and recorded as a behavior change: it moves from mint order to board `createdAt` order, which for any board ptp itself populated is the same order |
| A reader confuses the new W2 (payload) with the deleted W2 (identity) | the stage rename is stated explicitly in both the skill and the spec delta |

## Success criteria

- No shipped surface names `Backlog ID`, `BK-NNNN`, or id allocation except as history.
- One required custom field (`Status`); the README setup table has one row.
- Four problem codes; *Writer eligibility* refuses on fatal problems only.
- `/ptp:backlog` renders a copyable node id per entry; `/ptp:backlog-edit <node-id> "…"` targets it.
- `npx -y openspec validate 0045_01_node-id-entry-identity --strict` passes.
