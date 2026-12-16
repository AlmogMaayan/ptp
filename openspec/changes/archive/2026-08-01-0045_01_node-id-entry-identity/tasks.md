# Tasks — `0045_01_node-id-entry-identity`

Sequential. Each task is independently verifiable. This repo ships **prose contracts**, so the test cycle
per task is a targeted `rg` assertion plus, at the end, `npx -y openspec validate --strict`.

**Global constraints, binding on every task:**

- The authoritative decisions are `design.md` §§1–9. Where this file and `design.md` disagree,
  `design.md` wins; where `design.md` and the spec deltas under `specs/` disagree, the deltas win.
- **Never restate a contract in a consumer.** Command files cite skills; skills cite each other. If an
  edit would put a rule in two places, put it in the owning skill and cite it from the other.
- **Do not touch** the status transition table's rows, the three guards (except the widening in Task 5),
  the recovery/reconciliation machinery, the version marker and gate, the item-body grammar and its
  malformed-body table, the `status` option table (that is `0045_02`), the status-commit invariant, the
  journal's six outcomes, the six terminal verdicts, fail-stop, or *no compensating writes* —
  **substantively**. Where one of these names a write stage **by number**, renumbering it with the
  three-stage sequence is required, not a violation of this constraint (Task 6's renumber bullet;
  `design.md` §8 states the same distinction).
- **Do not commit.** No task ends in `git commit`.
- The ordering key, verbatim, wherever it must be stated: *`createdAt` ascending; an entry whose
  `createdAt` is unusable — absent or `malformed-entry` — orders after every entry with a usable one; the
  node id ascending by Unicode code point of its canonical JSON serialization is the final tie-break in
  every case.*

---

## 1. `skills/ptp-backlog/SKILL.md` — the schema, membership, and carriers

- [x] Rewrite the **`id` row** of the *Entry object* table: type becomes `string, opaque board node id`,
      **Required on read** stays **yes**, *Written by* becomes **nobody — board-supplied** (matching the
      two stamp rows). Add one sentence under the table: the requirement is satisfied **by construction**
      — a read cannot produce an entry without a node id.
- [x] In *Tolerant read*, keep the three required fields but note that `id` is transport-supplied, so only
      `title` and `status` can actually be absent. Delete "or a malformed `id`" from the never-coerced
      sentence.
- [x] **Delete the entire *Membership — decided before any field is read* section**, including the three
      consequences, the trim paragraph, the trimmed-value-is-the-value-that-maps paragraph, and the
      deciding-membership-first paragraph. Replace it with a short *Every board item is an entry* section
      stating: no membership test; every item is an entry whatever its content type and whether or not it
      is archived; there is no unmanaged-item concept; and the consequence that a hand-added card is an
      entry whose unset `Status` is a `malformed-entry` (cross-referencing the repair in Task 5).
- [x] Keep *Field-name matching, and the collision that is fatal* unchanged.
- [x] Rewrite **the carrier table**: delete the `Backlog ID` row's carrier and replace it with *the board
      item's own **node id** — the item's identity, not a carried value*. Replace the "Six carriers in
      three groups" paragraph with: **five carriers** — one required custom field (`Status`), two
      positional carriers on the item itself (its title and its body), and two board stamps — plus `id`,
      which is the identity the other nine hang on rather than a slot the item carries.
- [x] Rewrite *Required and optional carriers — a floor of two, never a cap* → **a floor of one, never a
      cap**: `Status` (SINGLE_SELECT) is the only required custom field. Keep the fatal treatment of a
      missing/mistyped required carrier, the extra-fields-are-fine rule, and the missing-optional-carrier
      rule. Rewrite the empty-backlog sentence over a board carrying **no items**. Add: a leftover
      `Backlog ID` field is an ordinary unrecognized custom field — never read, never written, never
      removed, never a problem.
- [x] Rewrite the **Top level** table's `epics` note and the *`epics` order is total* paragraph to the
      global-constraint ordering key. Delete the duplicate-id tie-break sentence and the
      malformed-id-orders-last sentence.

**Verify.** A raw stem grep cannot be the assertion here: three of this task's own required sentences
*name* the deleted concepts in order to deny them (*"there is no unmanaged-item concept"*, the leftover-
`Backlog ID` sentence). Assert the **live rules** instead:

- `rg -n "^#+ .*Membership" skills/ptp-backlog/SKILL.md` returns nothing — no *Membership* heading survives.
- `rg -n "Backlog ID|BK-" skills/ptp-backlog/SKILL.md` returns only: the frontmatter (rewritten in Task 4),
  the historical *What `0036_01` did not ship* section, and the **one** new leftover-field sentence — which
  must name `Backlog ID` literally, a user cannot recognize the field on their board otherwise.
- Every surviving `unmanaged` occurrence is a **denial** of the concept, never a rule that classifies an
  item as one; read each match and confirm this by eye.

## 2. `skills/ptp-backlog/SKILL.md` — delete *Id allocation*, rewrite *Timestamps*

- [x] **Delete the whole *Id allocation* section**: the format paragraph, the allocation formula, the
      pure-function paragraph, *The board-derived input, and its precondition* with its
      `PREPARE-FOR-ALLOCATE` block and its four properties, the all-ordering-is-numeric paragraph, the
      *No interaction with the change selector* paragraph, the reuse-after-hand-deletion limitation, and
      the read-path-allocates-nothing paragraph.
- [x] Add, in its place, a short *Identity* section: the `id` is the board item's node id; nothing is
      allocated, minted, or written; two ids cannot collide and an id cannot be malformed; node ids stay
      outside `ptp-change-selector`'s `epic:` / `story:` grammar and reserve no ptp change-epic numbers
      (this last obligation is carried forward from the deleted section, not dropped).
- [x] In *Read protocol*, **delete step 3 (*Apply MEMBERSHIP (entries vs unmanaged items)*)** from the
      ordered step block and renumber 4→3, 5→4, 6→5, 7→6; step 4's carrier line becomes *the one custom
      field, the title, the body and its block, the two stamps*. Confirm step 2b's **pagination-complete**
      requirement and the `unreachable-store` outcome are **left intact** — only the allocation-specific
      complete-fetch precondition was deleted.
- [x] In *The `unreachable-store` outcome*, delete "no id allocated" from its fatal-equivalent list; keep
      the tool-name/transport-error clause, the distinct-at-the-level-of-the-value-returned clause, and the
      short-fatal-form rendering verbatim.
- [x] In *Version marker and gate* → *The gate*, rewrite the rejected sentinel-*item* parenthetical: it
      names "exclusion from the entry set, from allocation, and from the view — three special cases for one
      integer". Allocation is gone and **every item is now an entry**, so the rejection is *stronger*, not
      weaker — say so rather than deleting the alternative's rejection.
- [x] Rewrite *Timestamps*' final "Why the churn is harmless" paragraph to the amended claim in
      `design.md` §2 cost 2: `updatedAt` is read by nothing computed; the canonical order, the ready-set
      order and the problem sort key read `createdAt`; `createdAt` is the one stamp the board never
      mutates after creation. Add that a `malformed-entry` on `createdAt` orders the entry last, withholds
      the ready set, and does **not** make the store writer-ineligible.

**Verify:** `rg -n "^#+ .*Id allocation" skills/ptp-backlog/SKILL.md` returns nothing;
`rg -n "max \+ 1|BK-0001|PREPARE-FOR-ALLOCATE" skills/ptp-backlog/SKILL.md` returns nothing outside the
historical section; and every surviving `allocat` match is a **denial** (*"nothing is allocated, minted, or
written"*) rather than a rule that allocates — read each by eye. `rg -n "nothing computed reads a
timestamp" skills/` returns nothing.

## 3. `skills/ptp-backlog/SKILL.md` — validation, writer eligibility, ready set, handles

- [x] In *What a read returns*, delete `backlogId` from the handle table's shape
      (`nodeId → { itemId, contentType, isArchived }`) and delete the *Why the node id keys the table, and
      not `BK-NNNN`* paragraph and the derived-`BK-NNNN`-lookup paragraph. Replace with one sentence: the
      table is keyed by node id, which is also the entry's `id`, so the justification is trivially true.
- [x] Rewrite the *Validation* ordering paragraph: emit in table order, then **the entry's position in the
      canonical `epics` order**, then the offending field name, then the offending value. **Delete
      component 4** (the node-id tie-break) and say why in one clause — it existed only to separate two
      entries sharing one id, which is now impossible. Keep the board-level-problems-sort-first paragraph.
- [x] Rewrite the *Problem codes* table to **four** rows: delete the `duplicate-id` row; in the
      `malformed-entry` row delete "a `Backlog ID` present and non-empty-trimmed but malformed". Rewrite
      the "These **five** codes" paragraph to **four**, and add that `duplicate-id` and a
      `malformed-entry` on `id` are **unreachable by construction**.
- [x] Rewrite *Fatal vs. structural*: fatal computes nothing (delete "and no id is allocated"); structural
      leaves entries renderable while an entry's own data is untrustworthy, so the ready set is withheld
      (delete the "id space" half). Rewrite the "Withholding is more load-bearing" paragraph — drop the
      `duplicate-id` sentence, keep the out-of-enum-`status` sentence. Add one sentence keeping the split
      despite `structural` having a single member.
- [x] Rewrite ***Writer eligibility*** to: *a writer refuses past any **fatal** problem, and past no
      structural problem at all.* Delete the two-condition rule and the singular *the writer-eligible
      structural defect* phrase, replacing it with *every structural defect is writer-eligible*. Add the
      rejected-candidate paragraph from `design.md` §4 — a `malformed-entry` on `createdAt` deliberately
      does not refuse, `createdAt` having no setter, so refusing would be a permanent unrepairable
      lockout. Keep the *Degraded scope is deliberately not on this list* note, updated to say what it
      establishes is that a ready-set consumer cannot proceed.
- [x] Rewrite *Ready set* and its *Order* subsection to the global-constraint ordering key. Delete the
      "no `priority` field — the ids supply the stable order" clause's id reference. Keep the two
      wrong-readings paragraphs, the determinism-over-the-produced-document paragraph, and the ownership
      note verbatim.
- [x] Rewrite *Degraded scope*: it withholds **only the ready set** (delete the allocation bullet).
      Replace the `duplicate-id` residual paragraph with the archived-entry-is-not-seen statement from
      `design.md` §7. Keep *How the read knows* verbatim.

**Verify:** `rg -n "writer-eligible structural defect" skills/ commands/` returns nothing (the singular
phrase is deleted everywhere, with no denial form). Every surviving `duplicate-id` match across `skills/`
and `commands/` is either historical or one of the **unreachable-by-construction** denials this change
requires — never a problem-code table row, a refusal condition, or a raise rule; read each by eye and
confirm the problem-code table has four rows.

## 4. `skills/ptp-backlog/SKILL.md` — the description frontmatter and Purpose

- [x] *Purpose*: in the single-source-of-truth sentence, "its read protocol, **its id allocation**, its
      validation vocabulary" → "its read protocol, its **identity rule**, its validation vocabulary", and
      in the following sentence "the field list, the problem codes, **the id rule**, or …" keep the id
      wording only where it still names a rule that exists.
- [x] Rewrite the `description:` frontmatter to match the contract as edited: drop the membership clause,
      the "two required custom fields Backlog ID (TEXT) and Status", "six carriers", "board-derived
      BK-NNNN id allocation with its complete-fetch precondition and the numeric-ordering rule", "fixed
      five-code problem vocabulary", "the narrower writer-eligibility rule", and "the pending entries in
      ascending backlog-id order". Replace with: every item is an entry; ten fields on five carriers with
      `Status` the only required custom field; node-id identity with no allocation; the fixed four-code
      vocabulary; writer eligibility refusing past fatal problems only; and the ready set as the pending
      entries in the board's creation-stamp order.

**Verify:** `rg -n "six carriers|five-code" skills/ptp-backlog/SKILL.md` returns nothing, and
`rg -n "BK-NNNN|Backlog ID" skills/ptp-backlog/SKILL.md` returns **no frontmatter match** — the two
permitted matches elsewhere in the file (Task 1's leftover-field sentence and the historical section)
stand.

## 5. `skills/ptp-backlog/SKILL.md` — widen the `status` repair

- [x] Rename *Repairing an out-of-enum `status` — a repair, not a transition* to *Repairing an unset or
      out-of-enum `status` — a repair, not a transition*, and widen its opening paragraph so an item with
      **no `Status` selected** is governed by the same rule: it too is a `malformed-entry` on `status`
      with no *from* row in the table.
- [x] In that same opening paragraph, replace "That state is a `malformed-entry` on a **non-`id`** field —
      **the writer-eligible structural defect**" with the plural rule this change installs: a
      `malformed-entry` on `status`, and **every** structural defect is writer-eligible. Keep the rest of
      the paragraph — *Writer eligibility* deliberately letting a writer proceed, `/ptp:backlog-edit` being
      the repair tool, and the unrepairable-lockout argument — verbatim.
- [x] Leave **every bound of the repair unchanged and say so**: the permitted destinations (`pending`,
      `blocked`, `cancelled` only), the null / non-null `runBaseline` routing, the
      disposition-outcome-is-binding rule with its `cancelled` exception, the same-write `runBaseline`
      clear, and the still-named-in-the-report rule.
- [x] Add one sentence naming why the widening is required: without it a hand-added card is unrepairable
      through ptp, which would turn the accepted membership regression into a lockout.

**Verify:** `rg -n "unset or out of enum" skills/ptp-backlog/SKILL.md` returns the heading and the opening
paragraph.

## 6. `skills/ptp-backlog-write/SKILL.md` — the sequence, the buckets, the journal

- [x] Rewrite *The ordered write sequence* to **three stages**: W1 existence (create with composed title
      and body; capture and retain the node id), W2 payload, W3 commit. Delete the identity row. Add the
      explicit note from `design.md` §5: *the previous W2 wrote the entry's `id` and is deleted; the
      payload stage was previously W3 — the stages are renamed, not renumbered around a gap.*
- [x] In W2's contents, delete "excluding the `id` already written at W2"; keep the title/body exclusion
      and keep the two-exclusions-are-creation-scoped paragraph, reworded for one exclusion. Rewrite W2's
      cross-entry clause's "ascending numeric backlog id" to the canonical order, keeping the clause's
      vacuous-but-retained note.
- [x] Rewrite the "W1 → W2 → W3 is physics twice over" paragraph: the second half ("an item carrying no
      `id` is unaddressable by every ptp command") is deleted, the item's node id being its address.
- [x] In *A field is the unit of planning; a carrier is the unit of dispatch*, change "ten entry fields on
      six board carriers" to **five**, delete the `Backlog ID` row from the carrier table, and change the
      never-written row to *(never written — `id`, `createdAt`, `updatedAt`)*.
- [x] The **delegation table** near the top of the file: its row *"the field mapping onto board carriers,
      the membership rule, id allocation, and the read path"* → *"the field mapping onto board carriers,
      the identity rule, and the read path"* — membership and allocation no longer exist to delegate.
- [x] *The pre-dispatch snapshot*'s reads list: delete the bullet **"every item's `id`, when the operation
      allocates one"** and the paragraph justifying it by allocation being a pure function of current
      contents. Replace with one sentence: no snapshot reads the store in order to allocate an identifier,
      none being allocated. Keep the creation **match-set** census bullet unchanged — it is a different
      read with a different purpose.
- [x] *The ambiguous-create board scan*: rewrite the consequence of reading a scan in isolation — today it
      says the operation "would write its freshly allocated `id` onto **a card it never created**". Nothing
      is written onto the card now, so state the surviving hazard: the operation would **adopt** a
      pre-existing lookalike as its own creation, reporting that card's node id as the new entry's `id` and
      dispatching the `status` commit onto it. Keep the enumerated-every-item bound on the `failed` row and
      the payload match predicate.
- [x] Rewrite *Why there is no third check*'s four-bucket table per `design.md` §5: move `id` into the
      **never written** bucket and delete its old justification from the written-but-excluded bucket.
      Confirm in the text that the buckets still sum to **ten**. Widen the fourth bucket's "not an
      exclusion" paragraph to cover three fields.
- [x] **Renumber every remaining stage reference in the file**, not only the sequence table: the
      status-commit invariant's consequence 2 (*nothing is dispatched after W4* → *after the commit stage,
      W3*), the carrier-partition text (*Every W3 row* → *Every W2 row*; the `Status` row's `status` (W4) →
      (W3)), and the verdict table plus its following paragraph (`unresolved-commit` *Reachable only at W4*
      → *at W3*; *an operation that reached W4 at all* → *W3*). This is a mechanical renumber of the
      **same** rules — `design.md` §8 keeps the status-commit invariant substantively unchanged.
- [x] In *The write journal*, delete the third `entry` form (the unbound intended backlog id) from the
      column table and delete the paragraph explaining it. Replace it with: the `entry` column carries the
      board node id, captured at W1 or recovered from the board scan; where it is never captured the
      report says exactly that rather than printing an identity it does not have. Keep *W1 is not an
      exception to one row per planned field* verbatim.

**Verify:** `rg -n "W4|Backlog ID" skills/ptp-backlog-write/SKILL.md` returns only two permitted matches —
the explicit identity-stage deletion note (this task) and premise 1's statement that the old
`Backlog ID`-at-W2 bound **no longer holds** (Task 7, which must name the dead bound in order to retire
it); every surviving `identity` match is either that deletion note or the
delegation table's *identity rule* row — read each by eye, and confirm no stage, carrier, or journal row
writes an `id`. `rg -n "ten fields|five carriers" skills/ptp-backlog-write/SKILL.md` matches the rewritten
text.

## 7. `skills/ptp-backlog-write/SKILL.md` — orphan, degraded scope, premise 1, frontmatter

- [x] **Delete the whole *The id-less card is unmanaged, not a lockout* section**, including its
      two-object table and its report obligation. Carry forward into the next section the one obligation
      it holds that survives: where the enumeration did not complete there may be no node id and no title
      to print, so the report names every **observed** candidate and says so.
- [x] Rewrite *The orphan repair, split by the identity row's outcome* → *The orphan repair* with **one**
      shape: W1 landed and the commit did not, so the item exists carrying its full payload with `Status`
      unset — an ordinary entry with a `malformed-entry` on `status`, structural, so the ready set is
      withheld. The repair: set the item's `Status` to `pending` on the board, or repair through
      `/ptp:backlog-edit` against its node id. Keep the *Applying the landed carrier record* paragraph's
      conclusion (the restore step is vacuous, so direct setting `Status` alone) and keep *the absent
      `status` is not softened; no compensating delete is offered* verbatim.
- [x] In *The `unresolved-create` repair*, delete every reference to "the intended id" and to setting an
      id on a candidate; keep the enumerate-by-hand-and-reconcile direction, the never-re-run-the-creation
      rule, and the complete-vs-incomplete enumeration distinction.
- [x] Rewrite *The degraded-scope dispositions*: the read path withholds **one** thing, the ready set.
      Change `/ptp:backlog-add`'s row to **proceeds**, with the reason *it allocates no id and consumes no
      ready set*. Keep `/ptp:backlog-run`'s refusal and the other two rows. Keep *no writer is given a
      degraded write path*.
- [x] Rewrite **premise 1** per `design.md` §5: state plainly that the old bound (*not an entry until its
      `Backlog ID` is written at W2*) **no longer holds**, and replace it with the four surviving
      statements — the create carries the entire payload; an outstanding `status` withholds the ready set
      rather than admitting the entry to it, so the failure direction is fail-closed; the window is one
      round trip bounded by the existing attestation; and a board whose automation stamps `Status` on add
      is reported, never worked around.
- [x] Rewrite the `description:` frontmatter: "existence, identity, payload, commit" → "existence,
      payload, commit"; delete "the id-less item's report-and-manual-repair obligation, and the orphan
      repair split by the identity row's outcome" → "and the single orphan repair shape"; delete **both**
      "the membership rule" and "id allocation" from the delegation sentence's
      "the field mapping, the membership rule, id allocation and the read path" clause.

**Verify:** `rg -n "id-less|identity row|W2 — identity" skills/ptp-backlog-write/SKILL.md` returns only
the explicit deletion note.

## 8. `skills/ptp-github-projects-mcp/SKILL.md` — re-ground `archiveReachable`

- [x] Rewrite *Why the field exists* per `design.md` §7: the ready set is the `pending` entries in the
      backlog's canonical order and a runner takes its **head**; an item-listing surface that omits
      archived items can hide an entry belonging at that head and make the runner take the **wrong epic**.
      Delete every mention of `BK-NNNN`, `max + 1`, a partial id space, and id collision.
- [x] Rewrite the fail-closed asymmetry (point 2 of the three numbered properties): wrong toward
      `false`/`unknown` costs a **withheld ready set**, repaired by one edit here; wrong toward `true`
      costs the runner **executing the wrong epic**, discovered late.
- [x] In *How consumers read `archiveReachable`*, change "a consumer that must see the whole id space" to
      "a consumer that must see every entry" in both places.

**Verify:** `rg -n "BK-NNNN|max \+ 1|id space" skills/ptp-github-projects-mcp/SKILL.md` returns nothing.

## 9. `commands/backlog.md` — the view

- [x] Entries table row of the *Output* section: render in **canonical creation-stamp order** (not
      "canonical ascending-numeric-id order"), and make the id column the **board item node id, rendered
      verbatim so it can be copied** as `/ptp:backlog-edit`'s target. Add one line saying that is what it
      is for.
- [x] *The scope note*: delete the **unmanaged items** bullet entirely. Change the degraded-scope bullet
      to withhold **the ready set** only (delete "and the next id"). Leave the archived-entries bullet,
      the ignored-block-keys bullet and the legacy-file bullet unchanged.
- [x] *The legacy-file line survives the short output* paragraph: drop **unmanaged items** from its
      enumeration of board-derived scope-note items, and rewrite its closing sentence ("the short output
      never asserts that a board carries no unmanaged item") over a surviving item — the withheld-not-
      emptied rule itself is unchanged.
- [x] *The empty state*: rewrite the reachable-only rule over a successfully-read board carrying the
      required custom field and **no items**.
- [x] *The ready-set suppression rule*: delete "and the **next id** renders `unavailable`" from the
      degraded-scope paragraph.
- [x] *Hard rules*: change "Backlog ids are outside the `epic:` / `story:` selector grammar" to name
      entry identifiers generically; change "the id-allocation rule" to "the identity rule" in both
      never-restate bullets.

**Verify:** `rg -n "unmanaged|next id|ascending-numeric-id" commands/backlog.md` returns nothing.

## 10. `commands/backlog-add.md` — drop allocation

- [x] Delete step **4.2** (*Allocate the id*) and renumber 4.3 → 4.2, 4.4 → 4.3, 4.5 → 4.4.
- [x] In the surviving read-and-validate step, delete the writer-eligibility branch's "having allocated no
      id" clause and rewrite the two outcomes over *any fatal problem → STOP; otherwise proceed* (every
      structural defect being writer-eligible now).
- [x] In the persist step, rewrite the dispatch-count paragraph: the create carries title and body; there
      is **no identity write**; `status` is the commit; **a creation is two dispatches**.
- [x] *The refusal contract*: delete the degraded-scope ground (`/ptp:backlog-add` now proceeds under it);
      keep the writer-eligibility, preflight-verdict, and content-type grounds.
- [x] *Entry composition*: rewrite the `id` bullet — the entry's `id` is the node id the creation returns;
      it is **not composed** and **not written**. Add `id` to the board-supplied list alongside
      `createdAt` / `updatedAt`.
- [x] The **report step**'s writer-eligibility clause: replace "over **the writer-eligible structural
      defect**, that defect too" with the plural form (*any outstanding structural defect*), keeping
      `/ptp:backlog-edit` named as the repair.
- [x] Delete "allocates a backlog id" / "id allocation" / "the id-allocation rule" **everywhere in the
      file** — the `description:` frontmatter, the opening delegation paragraph, and *Hard rules* — not
      only in the last two. The Verify below is the binding form of this bullet.

**Verify:** `rg -n "allocat" commands/backlog-add.md` returns nothing.

## 11. `commands/backlog-edit.md` — node-id targeting

- [x] `argument-hint:` → `"<board-item-node-id> <what to change> [model:<model>.<effort>]"`.
- [x] *Inputs*: "a **required first positional backlog id** (`BK-NNNN`)" → "a **required first positional
      board item node id**", noting it is copied from `/ptp:backlog`'s entries table.
- [x] *Argument grammar*: replace the four bullets with the first-token rule from `design.md` §3 — the
      **first whitespace-delimited token** is the target, matched by **exact node-id equality**; the
      remainder is the instruction; an unmatched token refuses, **listing every entry's node id and
      title**. **Delete the positional-count rule** ("a `BK-NNNN` inside the free-text instruction is not
      a second target") and state in one clause why it is gone: an opaque token has no shape that can
      appear mid-sentence. Keep the not-routed-through-`ptp-change-selector` bullet, reworded over node
      ids. Add one clause recording the grammar's premise per `design.md` §3 / §9.14: the rule works
      because node ids carry **no whitespace** (a transport property, not a ptp format rule), and a
      violation would make the first token a strict prefix that matches nothing and therefore **refuses**
      — so no quoting or escaping form is added.
- [x] Step 1a: "a **positional backlog id**" → "a **positional node id**", and update the example
      invocation.
- [x] Sub-step 4.1: rewrite the STOP condition to **any fatal problem** only, delete the `duplicate-id`
      and `malformed-entry`-on-`id` conditions, and replace *the writer-eligible structural defect* with
      *every structural defect is writer-eligible*. Keep the repair-through-this-command reasoning and
      the name-every-outstanding-structural-problem obligation.
- [x] Sub-step 4.4's out-of-enum clause: widen to **unset or out of enum**, citing the skill's widened
      repair rule.
- [x] The sibling-contrast blockquote and `description:` frontmatter: replace "`BK-NNNN`" with node-id
      wording.
- [x] Delete the two surviving allocation references: the refusal-grounds note's "this command allocates
      no id and consumes no ready set" (keep the ready-set half, which is still the reason degraded scope
      is not a ground) and the delegation line's "the skill's id-allocation contract" → "the skill's
      identity rule".

**Verify (added):** `rg -n "allocat" commands/backlog-edit.md` returns nothing.

**Verify:** `rg -n "BK-NNNN|BK-000" commands/backlog-edit.md` returns nothing.

## 12. `commands/backlog-run.md`, `commands/backlog-continue.md`, and the two runner skills

- [x] `commands/backlog-run.md` `description:` — "in ascending backlog-id order" → "in the backlog's
      canonical order"; *Hard rules* — "no backlog id" → "no entry identifier".
- [x] `commands/backlog-continue.md` *Inputs* — "no `BK-NNNN` backlog id" → "no backlog entry identifier";
      and its refusal-grounds note's "this command allocates no id and consumes no ready set" → keep the
      ready-set half only, allocation no longer existing to disclaim.
- [x] `skills/ptp-backlog-run/SKILL.md` — the *Residual-argument refusal* section's "no backlog `BK-NNNN`
      id" → "no backlog entry identifier"; the worked example at the recompute rationale ("three `pending`
      entries `BK-0001`, `BK-0002`, `BK-0003`") → three pending entries named neutrally (A, B, C).
- [x] `skills/ptp-backlog-run/SKILL.md` *Purpose* — "records the epics a user intends to build, in
      ascending backlog-id order" → "in the backlog's canonical order", citing `ptp-backlog` as the owner
      rather than naming a key.
- [x] `skills/ptp-backlog-run/SKILL.md`'s *stricter-than-eligible posture* paragraph — replace "This gate
      STOPs on **the writer-eligible structural defect** too — the one `ptp-backlog` says a writer
      `SHALL NOT` refuse over" with the plural form (*every structural defect is now writer-eligible, and
      this gate STOPs on all of them*), and delete "that one defect" in favour of the `malformed-entry` on
      `status` it actually means. Do not copy the vocabulary here — keep the by-reference discipline.
- [x] `skills/ptp-backlog-continue/SKILL.md` — *Invocation shape*'s "no `BK-NNNN` backlog id" → "no
      backlog entry identifier".
- [x] `skills/ptp-backlog-continue/SKILL.md` *Target selection* — it restates the **old** writer-eligibility
      rule: rewrite "STOP … on any **fatal** problem, on `duplicate-id`, and on a `malformed-entry` on an
      entry's **`id`**" to **any fatal problem** only, and "**Proceed** over **the writer-eligible
      structural defect**" to *proceed over **every** structural defect*. Keep the per-entry-predicate
      reasoning, the name-every-outstanding-structural-problem obligation, and the withheld newly-ready
      pointer verbatim.

**Verify:** `rg -n "BK-" skills/ptp-backlog-run/SKILL.md skills/ptp-backlog-continue/SKILL.md
commands/backlog-run.md commands/backlog-continue.md` returns nothing.

## 13. `README.md`

- [x] *One-time board setup*: reduce the table to **one row** (`Status`, single select, with its option
      list unchanged), and rewrite the lead-in to "add **one** custom field to it". Delete the
      `Backlog ID` row and the unmanaged-item sentence it carries.
- [x] Add, immediately below the table, the two consequences: **every card on the board is a backlog
      entry — do not park unrelated cards on it**, and a card with no `Status` is reported as a defect
      that withholds the ready set until it is set. Add one sentence: a `Backlog ID` field left over from
      an earlier ptp is ignored and may be removed by hand.
- [x] Keep the field-name-matching and extra-fields-are-fine paragraph; change "A board missing either
      required field" to "A board missing the required field".
- [x] Command list: `/ptp:backlog-edit <BK-NNNN> "<what to change>"` →
      `/ptp:backlog-edit <node-id> "<what to change>"`.
- [x] *Command catalog*, `/ptp:backlog-add` entry: delete "allocates a `BK-NNNN` id"; rewrite the ordered
      sequence clause ("the create carrying title and body, then the `id`, then the `status: pending`
      commit last") to the two-dispatch form; and delete "or archived items being unreachable, which
      withholds the id allocation this command needs" from its single up-front refusal, that ground being
      gone (Task 10).
- [x] *Command catalog*, `/ptp:backlog-edit` entry: `<BK-NNNN>` → `<node-id>` in the bolded signature.
- [x] *Command catalog*, `/ptp:backlog-run` entry: "in ascending backlog-id order" → "in the backlog's
      canonical order".
- [x] *Quick-reference card*: `→ /ptp:backlog-edit <BK-NNNN> "<what to change>"` → `<node-id>`.
- [x] *Skills table*, the `ptp-backlog-write` row: apply the same rewrite as Task 7's frontmatter — the
      ordered write sequence "(existence → identity → payload → the single `status` commit)" → "(existence
      → payload → the single `status` commit)", and drop the id-less-item and identity-row-split clauses.
- [x] *Skills table*, the `ptp-backlog` row: apply the same rewrite as Task 4's frontmatter — drop the
      membership rule, "six board carriers", "the two required custom fields `Backlog ID` and `Status`",
      "board-derived `BK-NNNN` id allocation with its complete-fetch precondition and the numeric-ordering
      rule", "five-code problem vocabulary" (twice), "the narrower writer-eligibility rule", and "the
      `pending` entries in ascending backlog-id order".
- [x] Add a changelog row for this change in the version table, worded as **BREAKING**.

**Verify:** `rg -n "Backlog ID|BK-NNNN" README.md` returns only: the **version-history rows** (every one
of them — they are history and are never rewritten, and there are several, not one), and the **one** new
leftover-field sentence under the board-setup table, which must name `Backlog ID` literally.

## 14. Verification

Maps to `proposal.md > Success criteria`.

- [x] `npx -y openspec validate 0045_01_node-id-entry-identity --strict` passes.
- [x] `rg -in "backlog id|BK-NNNN|BK-0" skills/ commands/ README.md` returns only these permitted
      matches, and no others: `skills/ptp-backlog/SKILL.md`'s *What `0036_01` did not ship* section;
      **every** row of README's version-history table (history, never rewritten — several rows, not one);
      and the **two** deliberate leftover-field sentences added by Tasks 1 and 13, which name `Backlog ID`
      literally so a user can recognize the field on their own board.
- [x] The **live-rule** assertions, in place of a stem grep — several tasks deliberately *name* a deleted
      concept in order to deny it, so a bare `rg -n "unmanaged|duplicate-id|allocat"` is unsatisfiable by
      construction:
      - `rg -n "^#+ .*(Membership|Id allocation|id-less)" skills/ commands/` returns nothing — no section
        for any of the three survives;
      - `rg -n "max \+ 1|PREPARE-FOR-ALLOCATE|writer-eligible structural defect" skills/ commands/`
        returns nothing;
      - every surviving `unmanaged` / `duplicate-id` / `allocat` match is historical, or a **denial**
        ("there is no unmanaged-item concept", "unreachable by construction", "nothing is allocated"), or
        the `ptp-change-selector` epic-allocation reference that is unrelated to the backlog — read each
        match and confirm none states a live membership, allocation, or duplicate-validation rule.
- [x] `skills/ptp-backlog/SKILL.md` contains no *Membership* heading and no *Id allocation* heading; its
      carrier prose names **five carriers** and **one** required custom field; its problem-code table has
      **four** rows; its *Writer eligibility* rule names fatal problems only.
- [x] `skills/ptp-backlog-write/SKILL.md` names **three** write stages, carries the explicit
      identity-stage-deleted note, has no *id-less card* section, and lists `id` in the never-written
      bucket.
- [x] `commands/backlog-edit.md`'s `argument-hint` names a node id, and its grammar takes the first
      whitespace-delimited token as the target.
- [x] `README.md`'s board-setup table has exactly one row.
- [x] `skills/ptp-github-projects-mcp/SKILL.md`'s `archiveReachable` justification names the ready set's
      head and names no id collision.
- [x] Re-read `design.md` §8 and confirm nothing on its do-not-change list was modified.
