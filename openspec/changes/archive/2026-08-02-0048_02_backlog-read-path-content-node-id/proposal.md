# 0048_02_backlog-read-path-content-node-id

## Why

The backlog read path publishes exactly one content-scoped coordinate — `handle.draftIssueId` — and it is
`null` for every non-draft content type. Two artifacts then read meaning into that `null` that the board
does not support: `skills/ptp-backlog/SKILL.md` says the `null` cell "is the concrete shape of the
content-type refusal the read path already installs: there is **no route at all** to a non-draft item's
title or body through the item-scoped write", and
`openspec/specs/backlog-github-projects/spec.md` §*The read returns the document and the board handles as
separate results* says the same in the same words.

Both claims are false about the store. An `Issue` and a `PullRequest` are ordinary GraphQL nodes with
their own node ids and their own content-scoped mutations; the missing route was never a property of the
board, only of the one item-scoped invocation the write path happened to use. `0048_01` establishes the
content mutation surface for those types, and a write path cannot reach it while the read path publishes a
coordinate for draft issues alone and encodes "not a draft" as "unwritable". This slice removes that
blocker on the **read** side only: it generalizes the handle cell into a content node id published for
every content type the transport exposes, gives the archived-item raw selection the same `id` on `Issue`
and `PullRequest` that it already selects on `DraftIssue`, and retires the two now-false claims — while
leaving identity, the coordinate-is-never-an-identity rule, and the authority of the compose read exactly
where they are.

## What Changes

- **BREAKING** the handle table's `draftIssueId` cell becomes **`contentNodeId`**, published for **every
  content type the transport exposes** — draft issue, issue and pull request alike — in
  `skills/ptp-backlog/SKILL.md` §*What a read returns* and in the `backlog-github-projects` handle
  requirement. The cell's old name and its draft-only population are removed, not deprecated in place.
- **BREAKING** the meaning of a `null` cell changes. It no longer means *this item is not a draft issue*
  and no longer encodes any refusal; it means only **the read obtained no content node id for this item**,
  which is an anomaly rather than a decision. No consumer may infer a content type, a writability verdict
  or a refusal from the cell. Content type is read from the handle's own `contentType`, and the
  authoritative content type remains the compose read's.
- The archived-items raw `gh api graphql` selection selects the content's **`id` inside the `Issue` and
  `PullRequest` inline fragments** as it already does inside `DraftIssue`. Omitting either is
  non-conformant on the same ground the existing three selections are: an archived non-draft entry would
  reach the write path with a `null` cell — a false negative, not a gap.
- The **roster** alias gains a minimal content selection — the content's **type name** and its **own
  `id`, selected inside one inline fragment per content type** (`content` being a union, on which `id` is
  not selectable directly) — so a **non-archived** item, whose content payload comes from the porcelain,
  has a source for the cell **without any additional per-item call**. It selects no title and no body, so
  the alias's existing "it selects no content the porcelain already returned in full" rationale survives
  intact.
- The two now-false sentences are **retired** from `skills/ptp-backlog/SKILL.md` and from the
  `backlog-github-projects` handle requirement: the `null`-cell-is-the-refusal-shape claim, and the
  no-route-at-all claim. Neither is replaced by a weakened variant; the per-content-type write surface is
  stated by the write-surface contract (`0048_01`), never by the presence or absence of a handle cell.
- **Preserved verbatim in substance, and restated in the deltas so nothing is weakened by omission**: the
  entry's identity is the board item's node id and nothing else; the content node id is a **dispatch
  coordinate and never an identity**, never entering the entry model, any argument grammar, or any report
  as an identifier; the **compose read remains authoritative** and a read-path-published coordinate is
  consumable **only as a hint**; the handle table stays **outside** the entry objects; and no read
  allocates, mints or writes anything.
- `skills/ptp-backlog-write/SKILL.md` tracks the rename in **one sentence** — the one naming the read
  path's handle cell in §*Why the coordinate is not taken from the pre-dispatch snapshot, nor from a
  read-path handle*. This is a name-tracking edit only: it changes no write stage, adds and removes no
  refusal, and leaves the **hint** rule and the **compose read remains authoritative** rule untouched.
- Spec deltas land in `backlog` (the identity requirement) and `backlog-github-projects` (the handle
  requirement, plus one added requirement pinning the supplementary read's content-id selection).
- Read-path-only slice: no write surface changes, no writer wiring, no command file changes — the sole
  edit outside `skills/ptp-backlog/SKILL.md` and the deltas is the one write-skill sentence above.

## Context

Part of splitting "Widen the epic backlog's board write path so it can write body-carried fields to
non-draft board items too" into slices 0048_01_backlog-gh-content-mutation-surface,
0048_02_backlog-read-path-content-node-id, 0048_03_backlog-write-non-draft-body,
0048_04_backlog-non-draft-take-consumers. This slice depends on
0048_01_backlog-gh-content-mutation-surface.

`skills/ptp-backlog/SKILL.md` owns the read protocol: step 2b issues the porcelain item read for
non-archived items and one raw `gh api graphql` query carrying two aliased connections — `all` (the
roster: every item's id, archive flag and both stamps, selecting no content) and `archived` (the archived
items' content and single-select values). §*What a read returns* enumerates the four returned results, the
second being the handle table `nodeId → { contentType, isArchived, draftIssueId }`.
`openspec/specs/backlog/spec.md` §*The entry identifier is the board item's own node id* and
§*The draft-issue content id is a dispatch coordinate and never an identity* fix identity and the
coordinate's status; `openspec/specs/backlog-github-projects/spec.md` §*The ten entry fields map to five
board carriers* already requires the body to be read on **every content type the transport exposes**, so
the read is already type-general everywhere except this one cell.

## Assumptions

Recorded rather than asked, this slice being planned autonomously.

1. **`0048_01` is depended on by name only.** Its artifacts were not read and MUST NOT be. This slice
   asserts nothing about the shape of the mutation it establishes; it only stops the read path from
   pre-empting it. If `0048_01` names the cell differently, `0048_03` reconciles the two — this slice
   states the name it introduces in one place so a rename is a single edit.
2. **`0048_01` owns the write-surface requirement.** This slice does not touch
   `backlog-github-projects` §*The board's write surface is stated per content type and the refusal is per
   carrier* or §*The board write path is documented with its transport prerequisites*, to keep the two
   concurrently-planned slices' deltas disjoint.
3. **The porcelain item list is not assumed to carry a content id.** The roster selection is specified
   because that assumption is unverified. If the resolved transport's list output is verified to carry it
   for every exposed content type, the implementer may take it from there instead — the binding obligation
   is *published for every item, with no additional per-item call*, not *from one named alias*.
4. **Every content type the transport exposes** means the three the union carries today — `DraftIssue`,
   `Issue`, `PullRequest`. The **obligation** is written over the phrase rather than the list, so a fourth
   type needs no new *requirement*. It does need a new **inline fragment**: a union selection is
   enumerated per type, so a newly exposed member yields no id until its fragment is added, and until then
   the read is non-conformant against the obligation it already carries. That is the intended reading —
   the obligation generalizes, the selection is mechanically extended — not a claim that the query is
   future-proof as written.
