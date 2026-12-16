# Design — 0048_02_backlog-read-path-content-node-id

Prose-contract change. The decisions below are the ones a reader of the resulting contract could
otherwise reconstruct wrongly.

## D1 — Generalize the existing cell rather than add a second one

**Decision.** `draftIssueId` is **renamed and generalized** to `contentNodeId`. No second cell is added.

**Why.** Two cells would mean two coordinates of the same kind whose only difference is which content
types populate them, and every consumer would need a two-branch lookup that re-derives the content type it
already has in `contentType`. It would also resurrect exactly the shape the identity requirement forbids —
a family of alternative handles for one item. One cell, one meaning, one lookup.

**Cost accepted.** The name change is breaking for any artifact naming `draftIssueId`. The contract is
prose and the name occurs in two places, so the cost is one grep. Retaining `draftIssueId` as a draft-only
alias was rejected: an alias is a second cell with extra steps and it preserves the false claim's carrier.

## D2 — A `null` cell is an anomaly, not a signal

**Decision.** After this change the cell is expected non-null on every item whose content the transport
exposes. `null` means only *the read obtained no content node id for this item*. It does **not** mean the
item is not a draft, does not encode a refusal, and does not license inferring a content type.

**Why.** The retired claim's whole defect was that a *value* was being read as a *decision*. Replacing
"null means not-a-draft" with "null means not-writable" would repeat the mistake one type wider. The
content type is carried explicitly, so nothing needs to be inferred from the coordinate's presence.

**Why the cell stays present-and-null rather than absent.** Unchanged from the existing contract, and for
the unchanged reason: a consumer must be able to distinguish *no content node id for this item* from
*this handle was never populated*.

**Interaction with the existing fatal.** An item returned without interpretable content is already the
fatal `unparseable-file` case. This change adds no new problem code and no new fatal: a `null` cell on a
returned, interpretable item is not itself a defect, and no problem code is raised for it.

## D3 — The archived alias carries its own content id (scope item 2)

**Decision.** The archived alias's content selection selects `id` inside the `Issue` and `PullRequest`
inline fragments exactly as it already does inside `DraftIssue`, and omitting either is non-conformant.

**Why not rely on the roster alone**, which by construction covers archived items too: the archived alias
is the **complete-entry source** for an archived item — its title, its body and its status all come from
that payload. Sourcing the same row's coordinate from a different alias would split one row's assembly
across two payloads for no gain, in a contract that argues at length that the join resolves each id to
exactly one row **before any carrier is read**.

**Non-conformance ground.** Identical in kind to the three selections the contract already declares
load-bearing: `content` is a union with no default field set, so an unselected `id` is not returned at all,
and an archived non-draft entry would then reach the write path with a `null` cell. That is a **false
negative, not a gap** — the same words the contract already uses for the archived draft case.

## D4 — Where a non-archived item's coordinate comes from

**Decision.** The roster alias gains a **minimal content selection — the type name and the content's own
`id`, and nothing else: no title, no body**. Because `content` is a **union**, `id` is **not selectable on
the union itself** — a union exposes no field but `__typename` — so the id is selected **inside a
per-type inline fragment**, one per content type the transport exposes, exactly as the archived alias
already does. `content { __typename id }` is **not** a valid shape and is not what this specifies. Where
both aliases return a coordinate for one item they return the same value; the **join's winning
row** is authoritative, and the roster is the source only for an item whose winning payload carries none
(today: every non-archived item, whose payload is the porcelain's).

**Options considered.**

| Option | Verdict |
|---|---|
| One extra `gh api graphql` per non-draft item | **Rejected** — N calls on a read whose whole design is a fixed call budget, and the contract already forbids a consumer making a board call for a value the read could return free |
| Select the full content (title, body, id) on the roster | **Rejected** — duplicates the payload the porcelain already returned in full, on every item, doubling the response for one string per row |
| Assume the porcelain list output carries a content id | **Rejected as a specified fact** — unverified against the resolved transport. Permitted as an implementation if verified, because the requirement binds *published for every item with no additional per-item call*, not a named alias |
| Minimal type-name-and-`id` selection on the roster, the `id` inside one inline fragment per exposed content type | **Chosen** — one extra scalar per row on a query already issued, no new call, no new round trip |

**The roster's "selects NO content" rationale survives** because it was never "no content field": it was
*the porcelain already returned the non-archived majority's content in full*. Type name and id are the two
things the porcelain does not hand back, so selecting them duplicates nothing. The contract's sentence is
narrowed to say that, not deleted.

**The one-payload rule is untouched.** It governs **entry fields**. The content node id is a **handle**,
kept outside the entry objects by the existing rule, so sourcing it from the roster assembles no entry
field from two payloads. This is stated explicitly rather than left to inference.

## D5 — "No handle cell holds an address" keeps its meaning, sharpened

The identity requirement says no handle cell holds an address. That prohibition is about a **second way to
address the board item** — the thing that would make identity and address diverge. A content node id
addresses a **different object** (the content) through a **different route** (a content-scoped mutation);
it grants no item-scoped write and cannot be passed where an item id is expected. The delta says this in
one sentence so a reader does not resolve the apparent tension by deleting the wrong rule. This was already
true of `draftIssueId`; generalizing the cell makes it worth stating.

## D6 — What this slice deliberately does not do

- It does not state that any carrier is now writable on any content type. Whether a route exists, and what
  refuses, belongs to the write-surface contract (`0048_01`) and to `0048_03`.
- It does not touch the compose-read requirement's substance. That requirement already says a read-path
  coordinate **may be consumed as a hint** and the fresh read **remains authoritative** — both survive
  unchanged, and both are restated in the `backlog` delta so the generalization cannot be read as
  promoting the handle to a dispatch source.
- It adds no problem code, no new fatal, no new refusal, and no new read.
