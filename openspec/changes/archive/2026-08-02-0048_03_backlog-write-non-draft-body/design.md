# Design — 0048_03_backlog-write-non-draft-body

## Context

`ptp-backlog-write` is a pure prose contract over a store with **no backup, no history and no
compensating writes**. Every rule in it is derived from a stated backend fact, and the file is written so
that a reader can trace each rule to its ground. This slice **removes a ground** (the title/body route's
`DI_` prefix check being the only route there is) and therefore has to remove or re-derive **every rule
standing on it** — not merely add a branch.

Three things make that non-mechanical:

1. the refusal being retired is load-bearing in **four** places the contract enumerates as consequences;
2. the invariant being widened (*the title and body carriers are always dispatched together*) has **two
   halves with different grounds**, only one of which survives generalization;
3. the capability being added has an **irreversible external side effect** the old contract explicitly
   promised would never happen.

## Assumptions

Recorded rather than verified, this slice being planned concurrently with its dependencies.

- **A1.** `0048_01` admits a `gh api graphql` mutation route whose `updateIssue` / `updatePullRequest`
  inputs accept `title` and `body` **in one input object, applied in one mutation**, and leave an
  **omitted** input field **unchanged**. Decision D2 rests on the second half of this and names it.
- **A2.** `0048_02`'s handle table publishes a **content node id** for `Issue` and `PullRequest` content,
  and the archived-item raw GraphQL read returns it. This slice consumes those cells only as **hints**;
  the compose read remains authoritative, exactly as it already does for `DI_`.
- **A3.** GitHub notifies an Issue's or Pull Request's subscribers on a body or title edit and records the
  edit in that object's history. The disclosure below is written to be true under the **conservative**
  reading; nothing in this slice depends on the precise notification rules, and no artifact enumerates
  them as if ptp had verified them.
- **A4.** `0048_01` settles the token-scope question for the mutation route (its preflight decision).
  This slice **cites** it and adds no scope check of its own.

## Decisions

### D1 — The content type selects a route; it no longer decides a refusal

The compose read already establishes the content type **immediately before dispatch**, and that placement
exists for a stated reason: to catch a card converted from draft to issue **after** the snapshot. The
placement is **kept verbatim**; only its **consequence** changes.

| | Before | After |
|---|---|---|
| where the type is established | the compose read, immediately before dispatch | **unchanged** |
| what it decides | refuse iff the operation plans a title/body row | **which mutation is dispatched** |
| what a mid-operation conversion causes | a refusal naming the content type | **the other route**, chosen from the observed type |

**Why not keep a refusal and add a branch beside it.** A refusal that fires on no reachable input is worse
than no refusal: it invites an implementer to synthesize the state that reaches it, which is the same
objection this contract already raises against the unreachable `unresolved-create` repair row.

**Two fail-closed leaves replace it**, and they are genuinely different failures rather than the old
refusal renamed:

- an **unrecognized content type** — anything outside the three literals `DraftIssue`, `Issue`,
  `PullRequest` — has no route, so the operation refuses before dispatch naming the observed type;
- a content type whose **content node id the read did not return** has a route but no address. That is a
  **transport defect**, and it takes the same shape as the existing fail-closed leaf for a selected
  `Status` option name for which the read published no id.

Both refuse **before** anything is dispatched, so both land on the existing `refused` verdict where
nothing had been dispatched and `uncommitted-partial` otherwise. **No new verdict, outcome or stage.**

### D2 — *One dispatch* generalizes; *both values always sent* does not

The existing rule has two halves with **different grounds**, and carrying both across would be
cargo-culting the second past its justification.

| Half | Ground | Generalizes? |
|---|---|---|
| the title and body carriers land in **one dispatch** | `gh` builds one `UpdateProjectV2DraftIssueInput` and mutates once | **yes** — `updateIssue` / `updatePullRequest` likewise carry both in one input, one mutation |
| **both values are always sent**, even where only one carrier has a planned row | `gh` **fetches and re-sends** an omitted flag from its own read, so omitting one writes a body ptp never composed | **no** — the content mutation leaves an omitted field **unchanged** (A1), so the hazard does not exist |

**Chosen: send only the carriers with a planned row on `Issue` and `PullRequest`; keep sending both on
`DraftIssue`.**

Rejected alternative — **send both on every content type, for uniformity.** Its appeal is real: one rule,
no case split, and the joint-dispatch consequences stay verbatim. It is rejected because on a non-draft
entry it means a title-only edit **rewrites a live repository body** with a recomposed value, for no
instruction the user gave — an extra external write, an extra edit-history entry and an extra
notification, purchased with nothing but tidiness. The whole point of this slice's disclosure is that
these writes are not free.

**What the case split does *not* disturb**, and this is why it is affordable:

- the **carrier table** is unchanged — title and body remain two carriers on all three content types;
- the **journal** is unchanged — one row per planned field, grouped by dispatch;
- the **skip rule**, **halt propagation** and the **mixed-verification** rule all quantify over *the
  planned rows of the dispatch*. A dispatch that carries one carrier's rows has one carrier's rows, which
  those rules already handle — they predate the joint dispatch;
- the **compose read is still mandatory on every content type**, because it carries the content type and
  the coordinate. Only the *body contents* purpose is conditional, and the read's shape and cost do not
  change.

### D3 — What the retired refusal takes with it, enumerated

The refusal's **four consequences** are retired **together with it**, because each is a statement of the
refusal's reach rather than an independent rule:

| Retired consequence | After |
|---|---|
| pure status transitions still work on such an entry | still true, and now **unremarkable** — it stops being a consequence of anything |
| its `title` / `description` / `notes` edits refuse | **they dispatch** |
| every settling edit refuses, the `runBaseline` clear being a body row | **settling edits dispatch** |
| the runner's take is refused before anything is dispatched, landing in `take-failed` | **the take dispatches**; the `take-failed` bucket and the `store-write halt` terminal state are **kept**, this cause simply stops routing into them |

The last row is the one to get wrong. **No bucket, terminal state, verdict or skip-and-continue behaviour
is removed** — a genuine transport failure still lands exactly where it did. What is removed is one
*cause*. The runner's own contract text is `0048_04`'s.

**The `--clear` scoping survives untouched.** `Status` remains the only board-field carrier and is never
written empty, so **no field-value clear is dispatched in any version**; a body-carried clear is still the
metadata key emitted with its empty value **inside the composed body**. Its backend justification is
extended rather than replaced: on the draft route `--clear` is tested **before** the title/body route, and
on the content mutation route there is **no clear flag at all** — so on neither route could a body-carried
clear be expressed as one.

### D4 — The reversal is recorded with its cost, not with its resolution

The retired text rejected `gh issue edit` / `gh pr edit` on **two** grounds and concluded **"No backlog
write reaches a repository issue or pull request."** The grounds are settled **separately**, and
collapsing them would be dishonest:

- **the coordinate ground dissolves.** It read *they need repository coordinates the board read does not
  publish*. The content mutation needs **no** repository coordinates: it is addressed by the content node
  id, which `0048_02` publishes and which the compose read returns.
- **the blast-radius ground does not dissolve. It is accepted.** A backlog body write on a non-draft entry
  **does** edit a real repository object.

So the replacement text states, in terms:

> A body or title write on an `Issue`- or `PullRequest`-backed entry **edits that live repository object**.
> Its title and body change for every viewer, the edit is recorded in the object's history, and its
> subscribers are notified. The backlog's sentinel-fenced metadata block is written **into that object's
> body**, where it is visible to everyone who can see the repository.

And **`gh issue edit` / `gh pr edit` stay rejected**, on the surviving half of the original ground: they
address an object by owner, repository and number, which the board read does not publish, and the
admitted surface reaches the same object by node id without them. The reversal is about the
**capability**, not about those two commands.

**The report obligation is in this slice, not a later one**, because a capability that edits an external
object silently is the thing being objected to. An operation that dispatched a content mutation names the
**content type** and states that a **repository object was edited** — a fact about what happened, never a
warning offered before the fact, which would be a confirmation prompt this non-interactive contract does
not have.

**The attestation is extended by one clause rather than rewritten.** Invoking a backlog writer already
attests that no human is concurrently editing the **board**; on a non-draft entry the concurrently-edited
surface includes the **repository object** — a bot, a template, or a maintainer commenting on and editing
the issue body. The existing compose-from-a-fresh-read rule is what preserves their text, and it is
**load-bearing here for a second reason** rather than a new rule.

### D5 — Creation stays draft-only, so the creation machinery is untouched

`gh project item-create` creates a **draft**. A non-draft entry exists only because a human added a
repository item to the board. Therefore **W1, the node-id capture boundary, the ambiguous-create board
scan, its completeness test, `unresolved-create` and the orphan repair are all unchanged**, and this
slice adds no content-type branch to any of them. Saying so explicitly is what stops an implementer
inventing a non-draft creation path that has no caller.

### D6 — Verification gets *better*, and that is stated rather than assumed

The mixed-verification rule requires re-reading each of a dispatch's planned fields. Before this slice a
non-draft item's title and body were **not returned** by the compose read at all. Widening the fragment
means the verification re-read has a **readable surface on all three content types**, so the ambiguity
rule reaches the content mutation **unchanged** rather than by extension.

## Risks

| Risk | Mitigation |
|---|---|
| A reader takes the retired refusal's absence for an oversight and re-adds it | the reversal is **recorded in place**, with what dissolved and what was accepted |
| An implementer wires the content mutation to the **project item** node id | the route table names the coordinate **by role and prefix**, and the identity rule is restated as unchanged in the same section |
| The case split in D2 is read as *the joint dispatch is gone* | the contract keeps *one dispatch carries both carriers* as the headline on all three types and scopes the split to **which values are sent** |
| A stale sentence survives elsewhere in the 1442-line file | a dedicated sweep task greps the known phrases (`none in-board`, `body-unwritable`, `per CARRIER`, `No backlog write reaches`) |
| `0048_01` lands a different mutation shape than A1 | the route table names the mutation **by role** and cites `0048_01` for its argument construction and emission rules, restating neither |

## Out of scope

The consumer command files and the README (`0048_04`); the `gh` surface admission and the mutation's
emission and token-scope rules (`0048_01`); the read path's handle table (`0048_02`). No implementation
code exists to change — the plugin is prose.
