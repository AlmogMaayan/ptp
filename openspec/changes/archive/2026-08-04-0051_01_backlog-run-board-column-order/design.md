# Design — 0051_01_backlog-run-board-column-order

*This file holds the **exact prose** to transcribe and the anchor each block replaces. `tasks.md`
sequences the work; this file supplies the words. Anchors are quoted **sentences**, never line numbers —
the working tree carries unrelated uncommitted edits to two of these files (see `proposal.md` > Context).*

---

## 0. The one decision everything else follows from

**The canonical order's key becomes the board item's position, and the rank is the arrival order of one
explicitly ordered traversal.**

Two verified schema facts fix the shape (introspected live, `gh` 2.89.0, 2026-08-04):

| Fact | Consequence |
|---|---|
| `ProjectV2.items` accepts `orderBy: ProjectV2ItemOrder`, and `ProjectV2ItemOrderField` has exactly one value — `POSITION` | the order can be **requested explicitly**, never merely hoped for from a default |
| `ProjectV2Item` exposes `content, createdAt, creator, databaseId, fieldValueByName, fieldValues, fullDatabaseId, id, isArchived, project, type, updatedAt` — and **no** position field | a rank is **derivable only from arrival order**; no per-item read of position exists to write against |

**The rank's single source is the read protocol's raw `all` alias**, because it is the only connection that
returns **every** item — archived and not — in **one** traversal. It is already issued; it gains one
argument and no new call, page round, or selection. The rank never enters an entry object: it materializes
as **the order of the returned `epics` array**, which is how order was expressed before the store was a
board.

**The honest bound, stated in the contract rather than assumed:** `POSITION` is the **project's** item
position. A board **view's** own sort is not exposed by the public API at all. Where a view
applies no sort of its own — the default, and the case the request describes — the project's position order
**is** the Ready column's visible top-to-bottom order.

**Sorting and grouping are not the same qualifier, and only one of them belongs in the bound.** A board
view **groups** by `Status` — that is what makes a `Ready` column exist — and grouping partitions items
without reordering them inside a partition. A bound written as *no sort **or grouping*** would exclude
every view that has a `Ready` column and would empty itself. Every statement of the bound, in every file
this change touches, says **sort**.

---

## 1. `skills/ptp-backlog/SKILL.md`

### 1.1 Frontmatter description

**Anchor** (in the `description:` value): `and the ready-set definition — the `ready` entries in the
board's creation-stamp order — with its order deterministic over the produced document`

**Replace with:**

> and the ready-set definition — the `ready` entries in the board's item-position order, which is the
> column read top-first wherever a view adds no sort of its own — with its order deterministic over the
> produced document

### 1.2 §*Top level* — the schema comment

**Anchor:** `"epics": [ /* entry objects, in the canonical createdAt order */ ]`

**Replace with:** `"epics": [ /* entry objects, in the canonical board-position order */ ]`

### 1.3 §*Top level* — the `epics` table row

**Anchor** (the Notes cell): `May be empty. Ordered by the canonical key below — never board order, never
column order, never any view's position.`

**Replace with:**

> May be empty. Ordered by the canonical key below — the board's own **item position**, which is what the
> arrangement of a column top-to-bottom means; never a creation stamp, and never a view's own sort.

### 1.4 §*Top level* — the canonical-key paragraph

**Anchor:** the paragraph beginning `**The `epics` order is total, which a file's array position made free
and a board does not.**` through `two entries can share a `createdAt`, but never a node id.`

**Replace the whole paragraph with:**

> **The `epics` order is total, which a file's array position made free and a board does not.** The
> canonical key is: **the board item's position, ascending; an entry with no position — one the ordered
> traversal did not return — orders after every entry with one; the node id ascending by Unicode code
> point of its canonical JSON serialization is the final tie-break in every case.** That last component is
> what makes the order total: two entries can be positionless, but never share a node id.
>
> **Position is the order a human arranges by hand, and that is the point.** A card dragged to the top of a
> column is a statement about what should run first, and this key is what makes ptp read it. The key is
> deliberately **not** a date: no creation stamp, no update stamp, and no other time-derived value takes
> part in it, at any tie-break depth.

### 1.5 §*Top level* — retire the instant-comparison paragraph

**Anchor:** the paragraph beginning `**`createdAt` is compared as an *instant*, never lexicographically**`
through `Only the node-id component is compared by code point, and it says so in place.`

**Replace the whole paragraph with:**

> **A position is an *ordinal*, not a field value, and the difference is load-bearing.** GitHub's
> `ProjectV2Item` exposes **no** position field: the board's order is observable only as the **order a
> connection returns items in**, so an entry's position is the **index it arrived at** in the one ordered
> traversal *Read protocol* below pins for that purpose — never a value read off an item, and never a
> number ptp stores. Two entries returned by one traversal therefore cannot share a position; what two
> entries *can* share is having **none**, and the node-id tie-break settles exactly that case. Only the
> node-id component is compared by code point, and it says so in place.

### 1.6 §*Timestamps* — the churn paragraph

**Anchor:** the paragraph beginning `**Why the churn is harmless where it matters:**` through `rather than
an abandonment of it.`

**Replace the whole paragraph with:**

> **Neither stamp is an ordering input, and neither is read by any computed result.** The canonical `epics`
> order, the ready-set order, and the problem sort key all read the board item's **position** (*Top level*
> above, *Read protocol* below); `createdAt` and `updatedAt` are **displayed and never computed with**. The
> one way either stamp still reaches a computed outcome is the `malformed-entry` a stamp that will not
> normalize raises, immediately below — which is **validation of** the stamp, not computation **with** it. This retires, rather than amends,
> the churn argument the creation-stamp key rested on: that argument existed to keep a human's UI touch
> from moving what ptp computes, and under a position key a human's arrangement of the board **is** the
> input ptp is asked to read. What a UI edit moves is now a deliberate signal where it is a position, and
> inert where it is a stamp.

### 1.7 §*Timestamps* — the malformed-`createdAt` consequences

**Anchor:** the paragraph beginning `A `malformed-entry` on `createdAt` therefore does reach a
computation, and its three consequences are stated together:` through `(*Writer eligibility* below).`

**Replace the whole paragraph with:**

> A `malformed-entry` on `createdAt` **reaches no computation**, and its **two** consequences are stated
> together: the **ready set is withheld** as under any structural problem, and the store is **not** made
> writer-ineligible (*Writer eligibility* below). It **no longer affects the entry's place in the canonical
> order**, that order having no date component at any depth. The problem is still reported, still
> structural, and still never coerced — a stamp ptp cannot read is a fact about the board, and demoting it
> to silence because nothing computes with it would hide a broken store.

### 1.8 §*Read protocol* — step 2b's `all` alias

**Anchor:** inside step 2b, the line
`         `all`      — items(archivedStates: [ARCHIVED, NOT_ARCHIVED]),`

**Replace that one line with:**

```
         `all`      — items(archivedStates: [ARCHIVED, NOT_ARCHIVED],
                            orderBy: {field: POSITION, direction: ASC}),
```

**And insert, immediately after that alias's existing paragraph** (the one ending `no title, no body, no
new call and no new page round.`), this new paragraph at the same indentation as the surrounding prose:

> THE `all` ALIAS IS ALSO THE CANONICAL ORDER'S ONE SOURCE. Its `orderBy` is passed
> EXPLICITLY and is never left to a transport default, on the same ground as the
> explicit-limit rule below: a read never rests on a default it did not state.
> `POSITION` is the ONLY value the order field admits, so the argument names the
> board's own item order and nothing else. Each item's POSITION IS THE INDEX IT
> ARRIVED AT in this traversal, the page rounds concatenated in the order they were
> issued — `ProjectV2Item` exposes no position field, so arrival order is the only
> form the fact has. That rank is held OUTSIDE the entry objects, exactly as
> `handle.contentNodeId` is, and it materializes as the ORDER OF THE RETURNED
> `epics` ARRAY and nowhere else: no entry field is added, and no carrier is
> touched. The order is the PROJECT's item order; a board VIEW's own sort or
> grouping is not exposed by this surface at all, and where a view carries NO SORT
> OF ITS OWN — the default — the project's order IS the column's visible
> top-to-bottom order. GROUPING by `Status` is what makes the column exist and
> does NOT reorder inside it; only a view's own SORT displaces this order.
> The `archived` alias takes NO `orderBy`: it is joined by node id and contributes
> no rank. An item a live reorder causes this traversal to return TWICE takes its
> FIRST arrival index and its later arrivals are IGNORED — the same benign race
> the join already tolerates, settled here rather than left to the reader, so
> that "the index it arrived at" names exactly one index for every item and the
> key stays TOTAL over the produced document.

### 1.9 §*Read protocol* — step 6

**Anchor:** `  6. Return the document, the problem list, the unavailable mask, the`

**Replace with:** `  6. Return the document — its `epics` in the canonical order the `all` alias's`
followed by the continuation line `     traversal fixed — the problem list, the unavailable mask, the`
so that the rest of step 6 is untouched.

### 1.10 §*The join* — the content-row-without-roster row

**Anchor** (the Binding cell of the row whose Situation is `a **content** row with no roster row`):
`produced, with `createdAt` and `updatedAt` reading **`null`** — the *a stamp the transport omits* case
*Timestamps* above already states is **not** a defect, and which the canonical order already places
**after** every entry with a usable stamp`

**Replace with:**

> produced, with `createdAt` and `updatedAt` reading **`null`** — the *a stamp the transport omits* case
> *Timestamps* above already states is **not** a defect — and with **no position**, the roster being the
> canonical order's one rank source, which the canonical order already places **after** every entry that
> has one

### 1.11 §*The join* — the fail-closed paragraph

**Anchor:** `The direction that *is* fail-closed is the one that matters: a raced card carries no
`createdAt`, so it **orders last** and can never reach the **head** of the ready set — the position the
whole degraded-scope machinery exists to protect.`

**Replace with:**

> The direction that *is* fail-closed is the one that matters: a raced card that came back without a
> **roster row** carries no **position**, so it **orders last** and can never reach the **head** of the
> ready set — the place the whole degraded-scope machinery exists to protect.

### 1.12 §*Ready set* → *Order* — the canonical-order paragraph

**Anchor:** the paragraph beginning `The **canonical order**, identical to the `epics` order above:` through
`the board's creation stamp supplies the stable, first-in-first-out order.`

**Replace the whole paragraph with:**

> The **canonical order**, identical to the `epics` order above: **the board item's position, ascending; an
> entry with no position orders after every entry with one; the node id ascending by Unicode code point of
> its canonical JSON serialization is the final tie-break in every case.** There is **no `priority`
> field** and **no date component at any depth**; the board's own arrangement supplies the order, so the
> head of the ready set is the first `ready` entry in the project's item order — the **top card of the
> `Ready` column** for a view that applies no sort of its own — and `/ptp:backlog-run` takes the ready epics
> **top first**. Re-ordering the work is dragging a card, and ptp reads that and writes it **never**.

**And immediately after that paragraph, insert:**

> **What ptp can and cannot see.** The order is the **project's** item position, which is what the API
> exposes. A board **view's** own sort or grouping is **not** exposed, so a view that sorts by something
> else displays one order while ptp computes the project's — ptp neither detects that nor honors it, and
> says so here rather than promising a fidelity it cannot deliver.

### 1.13 §*Ready set* → *Order* — the unchanged-by-the-deletion paragraph

**Anchor:** `**The order *within* a ready set is unchanged** by the deletion of the dependency pass`

Leave the paragraph's argument intact; append to its end:

> That history is about the **dependency pass**, not about the key: the key itself changed once more in
> `0051_01`, from the board's creation stamp to the board's item position, which is a **deliberate behavior
> change** — a board whose `Ready` column is not in creation order now runs its epics in a different order —
> recorded as such in the release notes.

### 1.14 §*Writer eligibility* — the considered-and-rejected candidate

**Anchor:** the paragraph beginning `**The one candidate, considered and rejected.** The canonical order
now reads `createdAt`, so a `malformed-entry` on `createdAt` is the natural replacement condition.`
through `The order's fallback already keeps the order well-defined over such an entry, so refusing would
buy nothing.`

*(This site asserts the retired key inside the very file being re-keyed, and is exactly the silent
self-contradiction `proposal.md` > Risks names. The paragraph's **conclusion** — do not make a bad stamp a
writer-ineligibility condition — is unchanged and still correct; only its premise moves, and the argument
gets **stronger**, the stamp now reaching no computation at all.)*

**Replace the whole paragraph with:**

> **The one candidate, considered and rejected.** A `malformed-entry` on `createdAt` is the condition an
> earlier reading of this rule would have reached for, the canonical order having once been keyed on that
> stamp. It is rejected twice over. First, the key no longer reads it at all (*Order* below), so a bad
> stamp moves nothing computed and there is nothing for a refusal to protect. Second — and decisively even
> had the key not moved — **`createdAt` is board-maintained and the store exposes no setter**, so a store
> made writer-ineligible by a bad stamp would be **unrepairable through ptp forever**, precisely the
> lockout this rule exists to prevent.

### 1.15 Determinism paragraph — one word

**Anchor:** `**Determinism, over the produced document.** Ordering reads **only materialized fields**, so`

**Replace the opening clause with:** `**Determinism, over the produced document.** Ordering reads **only
what one read materialized** — the entries' `status` and the order the traversal returned them in — so`
(the rest of the paragraph is unchanged).

---

## 2. `skills/ptp-github-projects-gh/SKILL.md`

**Anchor:** rule 8's first bullet, `- **Query everywhere.** The passthrough is admitted as a **query on
every path**,`

**Append to that bullet:**

> A query may carry any **connection argument** the schema defines — page size, cursor, `archivedStates`,
> and **`orderBy`** — arguments being part of the query the passthrough already admits and not a further
> permission. Where an order is load-bearing it is passed **explicitly**, never left to a default, on the
> same ground as the explicit-limit rule.

**And append to rule 8's second bullet** (`- **Mutation only on the write path, and only from the closed
enumerated set.**`):

> Concretely, **no mutation that moves an item's position is admitted anywhere** — it is outside the closed
> set, and stating it here is an **application** of that set rather than a new prohibition. ptp reads the
> board's arrangement and never authors it.

---

## 2A. `skills/ptp-backlog-continue/SKILL.md`

*This file claims to cite the order and in fact **enumerates its components**, so it names the retired key
in prose. Its own capability spec already obliges it to cite rather than define (`backlog-continue`:
*"canonical order `ptp-backlog` already owns and which this capability **cites rather than defines**"*), so
the edit below makes the skill match a shipped requirement rather than changing one — which is why this
file needs **no spec delta**. The paragraph's argument — among `in-review` candidates the only open
question is a **schedule**, and the published order answers it — is untouched.*

### 2A.1 The enumerated key

**Anchor** (inside the *canonical order* sentence): `` `createdAt` ascending, an entry whose `createdAt` is
unusable ordering after every entry with a usable one, and the node id as the final tie-break in every
case ``

**Replace with:**

> `ptp-backlog`'s *Order* section defines it and this paragraph does not restate its components

### 2A.2 The components named in the never-redefined claim

**Anchor:** `components — the unusable-stamp clause and the exact node-id comparison included.`

**Replace with:**

> components, every one of them, this paragraph naming none.

*(Naming the components — even as a list of labels rather than as definitions — is what made the
paragraph's own "cited, never redefined" claim false. The replacement asserts the ownership without
reproducing any part of the key, so the claim becomes true rather than nearly true, and the sentence
needs no further edit when the key next changes.)*

**Verify the surrounding claim survives**: the sentence *"The order is cited, never redefined"* becomes
**true** after these two edits, where before it sat beside an enumeration that contradicted it.

## 3. `commands/backlog.md`

### 3.1 The entries-table row

**Anchor:** `| 2 | **Entries** | one row per entry, in the **canonical creation-stamp order**:`

**Replace the order phrase only:** `| 2 | **Entries** | one row per entry, in the **canonical
board-position order** — the same order `/ptp:backlog-run` takes epics in:`

### 3.2 The scope-note bullet

**Anchor** (a bullet in the scope-note list — the list the uncommitted in-progress edit also touches;
anchor on the bullet's own text):

`- entries whose **`createdAt` could not be established** — reported as ordering **last** rather than as
  having no creation stamp on the board, the two being different claims.`

**Replace with:**

> - entries the board returned **no position for** — reported as ordering **last** rather than as absent
>   from the board, the two being different claims. An entry whose **`createdAt` could not be established**
>   is reported as exactly that and **no ordering claim is made from it**, no date taking part in the order.

---

## 4. `README.md`

**Anchor:** the `Status` row of the one-time board-setup field table (the row beginning
`| `Status` | **single select** |`).

Two insertions, and the split between them is prescribed rather than left to the implementer.

**(a) Append to the `Status` cell — exactly this, and nothing else:**

> **The vertical order of the cards inside `Ready` is the run order:** `/ptp:backlog-run` takes the top
> card first and works down, so re-prioritising is dragging a card up the column.

**(b) Add as prose in the surrounding board-setup material**, immediately after the existing paragraph that
ends *"the column order above is an instruction to you, not something ptp establishes or enforces."* — a
paragraph of its own, this text and nothing else:

> That order is the **canonical order the `ptp-backlog` skill defines** — this material echoes it and adds
> nothing to it. ptp **reads** the card order and never writes it: it still creates no project, no field, no
> option and no card, and reorders no field, no option and **no card**. One caveat worth knowing: ptp reads
> the
> **project's** card order, which is what a board view shows when the view applies no sort of its own; a
> view you have explicitly sorted by some other field displays an order ptp does not see and does not
> follow.

The cell carries the **rule**, the prose carries the **bound and the no-write restatement** — the cell
being a field-setup reference a reader scans, and the caveat needing room the cell does not have.

---

## 5. What deliberately does not change

| Untouched | Why |
|---|---|
| `skills/ptp-backlog-run/SKILL.md`, `commands/backlog-run.md` | they cite the order **by reference** and name no key — correct by construction before and after |
| `ptp-backlog-write` | no writer reads or writes an order |
| `ptp-backlog-continue`'s **spec**, and its selection rule | the spec already cites the order by reference; only the **skill prose** that covertly enumerated the key is edited (§2A), and the head-of-the-canonical-order selection rule is unchanged — it now resolves to a different entry because the order did, which is the intended behavior change |
| the ten-field entry model, the five carriers, every count | the rank lives outside the entry objects |
| the four problem codes, the fatal/structural split, writer eligibility | a missing position is not a defect; it is the *orders-last* slot that already existed |
| §*Degraded scope* | its ground — an unreachable tier can displace the **head** — is unchanged, and under position order it is if anything sharper |
| the problem sort key's *"position in the canonical `epics` order"* | already phrased over the canonical order, still total via the node-id tie-break |
| `plugin.json` / `marketplace.json` versions, README version-history row | deploy-time concerns, as in every recent slice |
