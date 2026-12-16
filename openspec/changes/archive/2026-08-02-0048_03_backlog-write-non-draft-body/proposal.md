# 0048_03_backlog-write-non-draft-body

## Why

`ptp-backlog-write` can write the title and body carriers of exactly one kind of board item, so an entry
backed by a repository issue or pull request can be moved into `in-progress` by hand and can never be
settled through ptp — and with `0048_01`'s content mutation and `0048_02`'s content node id now in hand,
the one transport fact that blocked it is gone. Widening the write path also means recording an honest
cost rather than deleting it: after this slice the contract's closing absolute — **"No backlog write
reaches a repository issue or pull request"** — is **false**, and the blast radius it was built on is
accepted rather than answered.

## What Changes

- **BREAKING** `skills/ptp-backlog-write/SKILL.md`'s **WRITE 2 dispatch table** gains a **per-content-type
  route**: a draft item keeps `gh project item-edit --id <DI_…> --title --body`; an `Issue` and a
  `PullRequest` are written through `0048_01`'s admitted **`gh api graphql` content mutation**
  (`updateIssue` / `updatePullRequest`), addressed by the **content node id** and never by the project
  item node id. **W3 is untouched** — `Status` stays on the field-value route for all three content types.
- **BREAKING** the compose read's selection widens from `content { __typename ... on DraftIssue { id title
  body } }` to carry `... on Issue { id title body }` and `... on PullRequest { id title body }` as well.
  The deliberate asymmetry it documented — contents returned for drafts only, because a non-draft was
  refused before anything was composed — is **retired with the refusal that justified it**.
- **BREAKING** the compose read's third purpose changes from **deciding a refusal** to **selecting the
  route**. The content type is still established **immediately before dispatch**, so a card converted
  between the snapshot and the dispatch is still caught — it now changes which mutation is dispatched
  rather than stopping the operation.
- **BREAKING** the **always-dispatched-together** title/body invariant is **re-derived per content type**
  rather than carried across unexamined. *One dispatch carries both carriers* survives on **all three**.
  *Both values are always sent* was justified **solely** by `gh` re-sending an omitted flag from its own
  read; the content mutation leaves an omitted input field **unchanged**, so on `Issue` and `PullRequest`
  **only the carriers with a planned row are sent**, and a title-only edit no longer rewrites a repository
  body it had no instruction to touch.
- **BREAKING** the **per-carrier refusal is retired**, together with its **four consequences** and with
  premise 2's two **`none in-board`** rows. An issue- or PR-backed entry becomes **title/body-writable**,
  so its `title` / `description` / `notes` edits, its settling edits and the runner's take all become
  ordinary writes. **Two fail-closed leaves replace it**: an **unrecognized content type**, and a content
  type whose **content node id the compose read did not return**, each refused before dispatch.
- **BREAKING** *Rejected: `gh issue edit` / `gh pr edit`* is replaced by a **recorded reversal** rather
  than deleted. It states which objection dissolved (repository coordinates — the content node id is
  published and addresses the object directly), which objection was **accepted rather than answered**
  (blast radius), and the **real blast radius in terms**: a body write on a non-draft entry edits a live
  repository Issue or Pull Request, appends to its edit history, and **notifies its watchers**; and the
  sentinel-fenced metadata block becomes visible in that object's body. `gh issue edit` / `gh pr edit`
  stay rejected **as mechanisms**, needing repository coordinates the board read does not publish.
- A **report obligation** is added: an operation that dispatched a content mutation names, per entry, the
  **content type** and that a **repository object was edited**.
- The entry-identity rule is **unchanged**: the entry `id` remains the `PVTI_` **project item** node id.
  The content node id joins `DI_` as a **dispatch coordinate, never an identity**, and the requirement
  that named only the draft-issue id is generalized to cover all three.
- Spec deltas land in **`backlog`** (the write-sequence transport bindings, the joint-dispatch rule, and
  the dispatch-coordinate requirement) and in **`backlog-github-projects`** (the per-content-type write
  surface whose refusal is retired).

## Context

`E:\git\AlmogMaayan\ptp\skills\ptp-backlog-write\SKILL.md` is a 1442-line prose contract governing every
write the epic backlog makes to its GitHub Projects v2 board. Its §*Two premises this contract is claimed
under* records, in premise 2, a per-content-type table whose `Issue` and `PullRequest` rows read
**`none in-board`** for the title/body path, on the verified transport fact that `gh project item-edit`'s
title/body route rejects any identifier that is not a draft-issue content id. From that one fact the
contract derives a **per-carrier refusal**, its **four consequences**, and the closing absolute
**"No backlog write reaches a repository issue or pull request."**

The board, meanwhile, admits all three content types as entries. A human who adds a repository issue to
the board creates an entry ptp can move into `in-progress` by hand and can never settle — its `title` /
`description` / `notes` edits refuse, every settling edit refuses (the mandatory `runBaseline` clear being
a body row), and the runner's take is refused before anything is dispatched. The blocking fact was never
the board and never the entry model in `E:\git\AlmogMaayan\ptp\skills\ptp-backlog\SKILL.md`; it was that
the write path had **no mutation** for non-draft content and **no coordinate** to address one with.

`0048_01` admits the mutation (`updateIssue` / `updatePullRequest` over `gh api graphql`, addressed by the
**content** node id) in `E:\git\AlmogMaayan\ptp\skills\ptp-github-projects-gh\SKILL.md`, and `0048_02`
makes every content type publish that id on the read path. This slice is the write path itself finally
being widened onto them. Part of splitting 'Widen the epic backlog's board write path so it can write
body-carried fields to non-draft board items too' into slices
0048_01_backlog-gh-content-mutation-surface, 0048_02_backlog-read-path-content-node-id,
0048_03_backlog-write-non-draft-body, 0048_04_backlog-non-draft-take-consumers. This slice depends on
0048_01_backlog-gh-content-mutation-surface, 0048_02_backlog-read-path-content-node-id.

## Goals

- `skills/ptp-backlog-write/SKILL.md`'s compose read returns `__typename` and the `id` / `title` / `body`
  triple for **all three** content types, not for `DraftIssue` alone.
- WRITE 2's dispatch table names **one route per content type** — the draft item-edit call, and the
  `updateIssue` / `updatePullRequest` content mutation for the other two — each addressed by the
  **content** node id and never by the `PVTI_` project item node id.
- The content type observed by the compose read **selects the route** rather than deciding a refusal, so a
  card converted between the snapshot and the dispatch is written through its observed type's route.
- A title-only edit against an `Issue`- or `PullRequest`-backed entry sends **the title alone**, leaving
  the repository object's body untouched; a title-only edit against a draft still sends both values.
- No occurrence of `none in-board`, `body-unwritable`, `per CARRIER`, or `No backlog write reaches`
  survives anywhere in `skills/ptp-backlog-write/SKILL.md`.
- Two fail-closed leaves — an **unrecognized content type** and a **routable type with no content node
  id** — refuse before dispatch, on the existing `refused` / `uncommitted-partial` verdicts.
- An operation that dispatched a content mutation names, per entry, the **content type** and the fact that
  a **repository object was edited**.
- The three write stages, five carriers, six outcomes and six terminal verdicts are unchanged in number,
  name and meaning.

## Non-goals

- **The transport surface.** The `gh api graphql` admission, the mutation's argument construction, its
  body-emission rules and its token-scope preflight decision are `0048_01`'s. Cited here, never restated.
- **The read path.** `0048_02`'s per-content-type handle table. Consumed here only as a **hint**; the
  compose read stays authoritative.
- **The consumer surface.** `commands/backlog-*.md`, `README.md`, and the `backlog-run` /
  `backlog-continue` spec scenarios that still assert an issue-backed take or resume refuses are
  `0048_04`'s. Not read here, not edited here.
- **Creation.** `gh project item-create` creates a draft, so W1, the node-id capture boundary, the
  ambiguous-create board scan, its completeness test, `unresolved-create` and the orphan repair gain **no**
  content-type branch.
- **The commit stage.** W3 keeps `Status` on the field-value route for all three content types.
- **No bucket, terminal state, verdict, outcome, stage or skip-and-continue behaviour** is added, renamed,
  merged or removed. The runner's `take-failed` bucket and its `store-write halt` terminal state stay;
  only one *cause* stops routing into them.
- **No executable code.** The plugin is prose; this slice ships no JavaScript, workflow script or config.

## Alternatives considered

1. **Keep the refusal and add a branch beside it.** *Rejected.* Once every content type has a route the
   refusal fires on **no reachable input**, and an unreachable refusal invites an implementer to synthesize
   the state that reaches it — the same objection this contract already raises against the unreachable
   `unresolved-create` repair row. Risk: low effort, but it leaves dead prose in a document whose whole
   value is that every rule traces to a live ground. Blast radius: the contract's credibility.
2. **Send both title and body on every content type, for uniformity.** *Rejected.* Appeal is real — one
   rule, no case split, and the joint-dispatch consequences stay verbatim. But the *both values always
   sent* half is justified **solely** by `gh` re-sending an omitted flag from its own read; the content
   mutation leaves an omitted input **unchanged**. On a non-draft entry the uniform rule would make a
   title-only edit **rewrite a live repository body** for no instruction given — an extra external write,
   an extra edit-history entry and an extra notification, bought with nothing but tidiness. Reversibility:
   none — a repository edit cannot be withdrawn.
3. **Route non-draft writes through `gh issue edit` / `gh pr edit`.** *Rejected as a mechanism.* They
   address an object by owner, repository and number — coordinates the board read does not publish — and
   reach nothing the content mutation does not already reach by node id. Effort: an extra read to recover
   repository coordinates; blast radius: identical to the chosen route, so the extra read buys nothing.
4. **Chosen: a per-content-type route selected by the compose read, with the send-set derived per route.**
   It reuses the read the contract already requires (no new read, no new handle), keeps the `Status` path
   and every outcome rule untouched, and pays the one unavoidable cost — the repository blast radius —
   **explicitly**, as a recorded reversal plus a report obligation, rather than by silence.

## Design

The substance is in `design.md` (D1–D6); the summary:

- **Route selection (D1).** The compose read in §*What the compose read is, concretely, for the title/body
  carriers* keeps its placement **immediately before dispatch** verbatim; only purpose 3's consequence
  changes, from *decide a refusal* to *select the route*. Two fail-closed leaves replace the refusal.
- **Send-set derivation (D2).** *One dispatch carries both carriers* generalizes to all three routes;
  *both values are always sent* does **not**, and is scoped to the draft route by its own ground.
- **Retirement bookkeeping (D3).** The refusal's four consequences are retired **with** it, each being a
  statement of its reach rather than an independent rule. `--clear` scoping survives: the draft route
  tests the clear flag **before** the title/body route, and the content-mutation route has **no clear flag
  at all**.
- **The reversal (D4).** Recorded in place with its cost — coordinate ground dissolved, blast-radius
  ground **accepted rather than answered** — plus a post-hoc report obligation and a one-clause extension
  of §*The check is not a lock*'s attestation. Never a pre-write prompt: this contract is non-interactive.
- **Creation untouched (D5)** and **verification improves (D6)** — the widened fragment gives the
  mixed-verification re-read a readable surface on all three content types.
- **Identifier hygiene.** Four identifiers — `PVTI_` (entry identity), `DI_`, `PVT_`, and the content node
  id (dispatch coordinate) — are kept apart by role and prefix in the dispatch table's
  identifier-by-role paragraph.

## Risks & edge cases

| Risk / edge case | Handling |
|---|---|
| A reader takes the retired refusal's absence for an oversight and re-adds it | the reversal is **recorded in place**, naming what dissolved and what was accepted |
| An implementer wires the content mutation to the **project item** node id | the route table names the coordinate **by role and prefix**, and the identity rule is restated as unchanged in the same section |
| D2's case split is read as *the joint dispatch is gone* | *one dispatch carries both carriers* stays the headline on all three types; the split is scoped to **which values are sent** |
| A stale sentence survives elsewhere in the 1442-line file | task 6 greps the known phrases (`none in-board`, `body-unwritable`, `per CARRIER`, `No backlog write reaches`) and fixes every hit |
| `0048_01` lands a different mutation shape than assumption A1 | the route table names the mutation **by role** and cites `0048_01` for argument construction and emission rules, restating neither |
| **Mid-operation conversion:** a card converts draft→issue between snapshot and dispatch | the observed type selects the route; the stale draft coordinate is never dispatched |
| **Unhappy path:** the compose read cannot be completed | the inherited failure path is unchanged — halt before that carrier's dispatch, every non-`skipped-identical` row `not-dispatched`, verdict `refused` / `uncommitted-partial` |
| **Unhappy path:** a routable content type with no published content node id | refused before dispatch as a **transport defect**, never as a configuration problem |
| **Boundary:** every planned row on both carriers already matches | the joint dispatch is skipped entirely and each row reports `skipped-identical` |
| **Concurrency:** a bot or maintainer edits the repository object's body concurrently | the compose-from-a-fresh-read rule preserves their text; the attestation is extended by one clause to name the repository object as a concurrently-edited surface |

## Impact

- **Affected specs:** `backlog`, `backlog-github-projects`
- **Affected code:** `skills/ptp-backlog-write/SKILL.md` (prose contract only)
- **Backwards compatibility:** N/A — pre-production plugin. No entry, no board item and no configuration
  value changes shape.
- **Not in this slice:** the `gh` surface admission, the mutation's own emission rules and its token-scope
  preflight decision (`0048_01`); the read path's per-content-type handle table (`0048_02`); the consumer
  command files, the README write-surface section, and the `backlog-run` / `backlog-continue` spec
  scenarios that still assert an issue-backed take or resume refuses (`0048_04`).
- **Docs:** the README write-surface section is deliberately `0048_04`'s, so between this slice and that
  one the README understates the write path. The report obligation in this slice is what keeps the
  behaviour honest in the interim.
- **Migration:** none. The first observable difference is that an edit which previously refused now
  dispatches — which is exactly why the report obligation lands in the same slice as the capability.

## Success criteria

Checkable during `/ptp:review` against `skills/ptp-backlog-write/SKILL.md`:

- `grep -n "on Issue { id title body }"` matches, and `grep -n "asymmetry is deliberate"` returns nothing.
- `grep -n "updateIssue\|updatePullRequest"` matches inside the dispatch table, which still carries
  exactly one W1 row and one W3 row.
- `grep -n -i "none in-board\|body-unwritable\|per CARRIER\|per-carrier\|No backlog write reaches\|refused on its content type\|non-draft item is refused\|DraftIssue fragment only"` returns nothing.
- `grep -n "notif"` matches the new repository-edit disclosure, and the reversal record names both the
  dissolved ground and the accepted ground.
- The outcome and verdict tables still show **six rows each**; the three write stages and five carriers are
  unchanged; `committed-partial`'s unreachability derivation still stands.
- The frontmatter `description` names the per-content-type payload route and the repository-edit
  disclosure, with every other clause intact.
- `npx -y openspec validate 0048_03_backlog-write-non-draft-body --strict` passes, and `git status --short`
  shows nothing modified outside `skills/ptp-backlog-write/SKILL.md` and this change folder.

## Source

- `E:\git\AlmogMaayan\ptp\skills\ptp-backlog-write\SKILL.md` — the contract this slice edits: §*Two
  premises this contract is claimed under* (premise 2, the per-carrier refusal, its four consequences and
  the `gh issue edit` / `gh pr edit` rejection), §*The dispatch table — one concrete invocation per
  stage*, §*What the compose read is, concretely, for the title/body carriers*, §*On this transport the
  title and body carriers are dispatched together*, §*Every recognized field is emitted*, §*Rate limits,
  timeouts, and the ambiguity rule*, §*The constraint*, and §*The check is not a lock*.
- `E:\git\AlmogMaayan\ptp\openspec\specs\backlog\spec.md` — *Each write stage names one concrete transport
  invocation*, *The title and body carriers are dispatched together*, and *The draft-issue content id is a
  dispatch coordinate and never an identity* (the requirement this slice removes and replaces).
- `E:\git\AlmogMaayan\ptp\openspec\specs\backlog-github-projects\spec.md` — *The board's write surface is
  stated per content type and the refusal is per carrier*, the requirement whose every operative clause
  this slice falsifies.
- `E:\git\AlmogMaayan\ptp\skills\ptp-github-projects-gh\SKILL.md` — the transport surface `0048_01` widens
  and this slice cites for the content mutation.
- `E:\git\AlmogMaayan\ptp\openspec\changes\0048_01_backlog-gh-content-mutation-surface\`,
  `...\0048_02_backlog-read-path-content-node-id\`, `...\0048_04_backlog-non-draft-take-consumers\` — the
  sibling slices this one depends on and defers to (see `design.md` §*Assumptions* A1–A4).
- `E:\git\AlmogMaayan\ptp\openspec\changes\archive\2026-08-02-0047_07_backlog-gh-write-path\` — the
  precedent that first grounded this contract on the `gh` transport and authored the joint dispatch.
- `E:\git\AlmogMaayan\ptp\openspec\changes\0048_03_backlog-write-non-draft-body\design.md` — the design
  drill-down (D1–D6) this proposal summarizes.
