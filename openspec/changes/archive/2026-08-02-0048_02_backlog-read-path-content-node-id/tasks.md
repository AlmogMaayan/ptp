# Tasks — 0048_02_backlog-read-path-content-node-id

> **For agentic workers:** implement task-by-task in the order given. Source of truth: `proposal.md`,
> `design.md`, and `specs/` in this folder.

**Goal:** make the backlog read path publish a **content node id** for every item on every content type
the transport exposes, give the archived-items raw selection the same `id` on `Issue` and `PullRequest`
that it already selects on `DraftIssue`, and retire the two false claims that a `null` cell is a
content-type refusal and that a non-draft item's title and body have no route at all.

**Architecture:** prose only. Almost all of it lands in `skills/ptp-backlog/SKILL.md` (the read protocol's
step 2b and §*What a read returns*), plus one name-tracking sentence in `skills/ptp-backlog-write/SKILL.md`.
The two spec deltas in this folder are synced by `/ptp:archive`, not by these tasks.

**Tech stack:** Markdown prose contracts. **This repository ships no test framework**, so every task's
verification is a `grep` / `Read` assertion. Run every command from the repository root,
`E:\git\AlmogMaayan\ptp`.

## Global constraints

- **This repository is the plugin's source of truth.** Edit only
  `E:\git\AlmogMaayan\ptp\skills\…`. **Never** edit `~/.claude/plugins/cache/ptp/...` — a mirror
  overwritten on plugin update.
- **Never commit, push, stage, merge, archive, or deploy.**
- **Never run a `gh` command that writes.** Read-only verification (`gh --version`, `gh … --help`,
  `gh api graphql` read queries) is fine.
- **This slice changes no write surface.** Do not state that any carrier became writable on any content
  type, do not add or remove a refusal, and do not edit
  `openspec/specs/backlog-github-projects/spec.md` §*The board's write surface is stated per content type
  and the refusal is per carrier* or §*The board write path is documented with its transport
  prerequisites* — a concurrently-planned sibling owns both.
- **Add no problem code, no fatal, no new read, and no per-item call.**
- **One name for the cell.** `contentNodeId`, introduced by task 2 and used by every later task. If a
  sibling slice has already introduced a different name for the same value, adopt that name everywhere
  instead and change it in one pass — do not carry two.

## Task 1 — Extend the archived alias's content selection

- [x] In `skills/ptp-backlog/SKILL.md`, in the read protocol's step 2b, find the second of the **three
      selections this second alias must carry** — the one requiring the content's TITLE and BODY on every
      content type plus, on a DRAFT-ISSUE content, the draft issue's own node id.
- [x] Restate it so the content's **own node id** is required on **every content type the transport
      exposes** — inside the `Issue` and `PullRequest` inline fragments exactly as inside `DraftIssue` —
      and so the value it feeds is named `handle.contentNodeId`.
- [x] Keep the existing non-conformance argument and its wording: `content` is a union with no default
      field set, an unselected value is not returned at all, and an archived entry reaching a consumer with
      a `null` cell is a **false negative, not a gap**. Extend the false-negative sentence from the
      archived draft case to the archived issue and pull-request cases.
- [x] **Delete the embedded false claim inside that same sentence** — the clause saying the `null` handle
      is what *"this contract defines as 'this item is NOT a draft issue'"*. It is the step-2b copy of the
      claim task 3 retires, and it contradicts the delta's rule that a `null` cell carries exactly one
      meaning. Replace it with the `null`-is-an-anomaly reading: the handle reads `null` although the
      transport exposes the content. Write no weakened variant.
- [x] Leave the first and third selections, the `__typename` alias rule, and the "a raw read that omits ANY
      of the three is NON-CONFORMANT" sentence intact — still three selections, only the second widened.

**Verify:** `grep -n "PullRequest\|contentNodeId\|false negative" skills/ptp-backlog/SKILL.md` shows the
widened selection; `grep -n "omits ANY" skills/ptp-backlog/SKILL.md` still finds the non-conformance rule.

## Task 2 — Give the roster alias a minimal content selection

- [x] In the same step 2b, amend the `all` (roster) alias so it also selects the content's **type name and
      its own `id` only** — no title, no body. State that the `id` is selected **inside one inline
      fragment per content type the transport exposes**, because `content` is a union on which nothing but
      the type name is selectable directly — the same union argument the second alias already makes. Do
      **not** write it as a bare `content { __typename id }`: that shape is invalid.
- [x] Narrow, rather than delete, its existing rationale sentence: it selects none of the content **the
      porcelain already returned in full**, which the type name and id are not.
- [x] State the precedence rule from `design.md` D4: where both aliases return a coordinate for one item
      they return the same value, and the **row the join already resolved that item to** is authoritative;
      the roster is the source only for an item whose winning payload carries none.
- [x] State that this assembles no entry field from two payloads — the coordinate is a **handle**, kept
      outside the entry objects, and the one-payload rule governs entry fields and is unchanged.
- [x] Add nothing else to the roster: it still carries the roster's own four values, still selects no
      title and no body, and no new call or page round is introduced.

**Verify:** `grep -n "roster" skills/ptp-backlog/SKILL.md` shows the amended alias and the narrowed
rationale; the join's three-row table and the one-payload sentence are unchanged.

## Task 3 — Generalize the handle cell in §*What a read returns*

- [x] Change the handle table shape to `nodeId → { contentType, isArchived, contentNodeId }` and describe
      `contentNodeId` as the node id of the object the item's content is, published on **every content
      type the transport exposes** — draft issue, issue and pull request alike.
- [x] Rewrite the paragraph currently opening **`draftIssueId` is a different value and is not an
      alternative identity** so it keeps that claim, generalized: the coordinate exists because
      content-scoped writes address the content object rather than the board item, and the item payload
      already carries it, making the read the only place it is free.
- [x] **Delete** the two false claims outright — that the `null` cell "is the concrete shape of the
      content-type refusal the read path already installs", and that "there is **no route at all** to a
      non-draft item's title or body through the item-scoped write". Write no weakened variant of either.
- [x] In their place state the `null` rule from the deltas: a `null` cell means only that the read obtained
      no content node id for that item; it is not a content type, not a refusal and not a writability
      verdict; the cell stays **present and `null`** rather than absent so *no content node id* stays
      distinguishable from *never populated*; it raises no problem code; and what the write surface offers
      per content type is the write-surface contract's to state.
- [x] Keep unchanged, in the same section: that the handles stay **outside** the entry objects; that the
      table is keyed by the node id which is also the entry's `id`; that there is **no second identifier**
      and no handle cell holds an **item** address — adding only that a content node id addresses the
      content object through a content-scoped route, grants no item-scoped write, and is never passed where
      an item id is expected; and the third and fourth returned results with their justifications.

**Verify:** `grep -rn "draftIssueId\|no route at all\|concrete shape of the content-type refusal"
skills/ commands/ README.md` returns nothing outside `skills/ptp-backlog-write/SKILL.md` before task 4 and
nothing at all after it.

## Task 4 — Track the rename in the write skill's hint sentence

- [x] In `skills/ptp-backlog-write/SKILL.md` §*Why the coordinate is not taken from the pre-dispatch
      snapshot, nor from a read-path handle*, update the one sentence naming the read path's handle-table
      cell `draftIssueId`, `null` on every non-draft content type, to name `contentNodeId` and its new
      population rule.
- [x] Change nothing else in that file. The **hint** rule, the **compose read remains authoritative** rule,
      the `DI_`-is-a-dispatch-coordinate paragraph and every refusal stay exactly as they are.
- [x] If a sibling slice has already renamed this reference, confirm the sentence is consistent and make no
      edit.

**Verify:** `grep -n "contentNodeId\|hint\|authoritative" skills/ptp-backlog-write/SKILL.md` shows the
updated sentence with both rules intact; `git diff --stat` shows one changed line region in that file.

## Task 5 — Consistency sweep and validation

- [x] `grep -rn "draftIssueId" skills commands README.md openspec/specs` — no hit. Scope the sweep to the
      shipped contract surface: this change's **own** folder keeps the retired name on purpose (it names
      what it is retiring), and `openspec/changes/archive/` is history — neither is a residual.
- [x] `grep -rn "no route at all" skills commands README.md` — no hit.
- [x] Re-read `skills/ptp-backlog/SKILL.md` §*What a read returns* **and the read protocol's step 2b** end
      to end and confirm neither still contains a sentence in which the absence or `null`-ness of a handle
      cell decides a content type, a refusal or a writability verdict.
- [x] Confirm the front-matter `description` of `skills/ptp-backlog/SKILL.md` still describes the read's
      returned handle table truthfully; amend only if it names the retired cell or the retired claim.
- [x] Run `npx -y openspec validate 0048_02_backlog-read-path-content-node-id --strict` and fix any
      reported error.
