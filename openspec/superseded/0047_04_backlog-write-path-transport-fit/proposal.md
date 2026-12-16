# 0047_04_backlog-write-path-transport-fit

## Why

`ptp-backlog-write`'s W1/W2/W3 sequence assumes it can create a board item carrying a composed title and
body and then update those carriers — but the live consolidated transport's `projects_write` exposes
`add_project_item`, which only **links an existing issue or pull request**, and `update_project_item`,
which writes **exactly one project field** and reaches neither title nor body. Nine of the entry model's
ten fields therefore have no write route at all, so every writer would pass a `ready` preflight and then
fail late — on a store with no backup, no history, and no compensating writes.

## What Changes

- **BREAKING:** **`/ptp:backlog-add` no longer writes.** It refuses up front, before the branch guard,
  naming item creation as the missing affordance. Backlog entries are added **by hand in the GitHub UI**.
- **BREAKING:** **`/ptp:backlog-run` no longer runs.** It refuses at precondition time — before the branch
  guard and before any `/ptp:full` — because its WRITE 0 (`runBaseline` + `status`) is unperformable.
- **BREAKING:** **`/ptp:backlog-edit` becomes a status-only writer.** Every `title`, `description`, and
  `notes` edit refuses, and so does every settling edit on a stale `in-progress` entry (all recovery
  dispositions, cancellation from a stale `in-progress`, and the unset-or-out-of-enum `status` repair with
  a non-null `runBaseline`), because the reconciliation appends and the mandatory `runBaseline` clear ride
  the body.
- **BREAKING:** **`/ptp:backlog-continue`'s resume write refuses** when a hand edit left `runBaseline`
  non-null; the refusal fires at **target selection**, so no `/ptp:review-full` → `/ptp:archive` sequence
  is driven whose result cannot be recorded. Its common case — a null `runBaseline` — is unaffected, and
  its issue-text fix-pass flow performs no board write and is untouched.
- `ptp-backlog-write` publishes a **write-affordance table**: carrier → whether the transport can write it
  → the concrete `projects_write` method and argument that does. It is the single authority on what is
  performable, and the only artifact that changes when the transport changes.
- A new **affordance precheck** is added at the existing pre-dispatch-snapshot slot: an operation whose
  set of carriers-to-**dispatch** includes a carrier with no affordance is **refused before W1**. It is
  evaluated over carriers, not fields, so an operation whose payload rows are all `skipped-identical`
  still proceeds.
- The **W1/W2/W3 stages are re-derived, not renumbered**: W1 becomes unreachable, W2 admits only rows on
  carriers with an affordance (of which `Status` is the only one, and it is W3's), and **W3 is unchanged
  in every respect** — the status-option selection rule and its zero/ambiguous-match refusal survive
  verbatim, and the schema's mandatory by-name `updated_field` shape is exactly what that rule produces.
- The numeric `item_id` that `update_project_item` takes is fixed as a **transport dispatch coordinate,
  never the entry's identity**, consumed from the read's handle table and never entering the entry model,
  the argument grammar, or any report as identity.
- `unresolved-create`, the journal's `unidentified` entry value, the board scan, and the orphan repair
  become **unreachable by construction** — derived exactly as `committed-partial` already is. **No outcome
  and no verdict is removed from the journal.**
- Every writer's up-front refusal names the carrier, the entry fields riding it, the missing affordance,
  and the hand-edit alternative — and offers **no workaround ptp performs**.

## Context

`ptp-backlog` maps ten entry fields onto **five carriers**: the `Status` SINGLE_SELECT custom field, the
item's title, the item's body (whose prose is `description` and whose sentinel block carries
`changeEpics`, `attributionWarnings`, `runBaseline`, and `notes`), and the two board stamps
(`skills/ptp-backlog/SKILL.md`, *The carrier table*). `ptp-backlog-write` dispatches a write as W1
(create the item with its composed title and body), W2 (the remaining payload in canonical field order),
and W3 (the single `status` commit), and justifies that shape with three "verified backend facts", the
second of which is *"`gh project item-create` takes only `--title` and `--body`"*
(`skills/ptp-backlog-write/SKILL.md`, *The constraint*). That is the `gh` CLI's draft-item creation — a
**different mechanism** from the MCP transport the epic is migrating onto.

The live schema settles it. `projects_write`'s `add_project_item` requires `item_type ∈ {issue,
pull_request}` plus `item_owner`, `item_repo`, and `issue_number`/`pull_request_number`; it accepts no
title and no body for an item, and the method enum contains no draft-item creation and no draft-issue
update. `update_project_item` requires `updated_field`, described as *"Object describing **the field** to
update and its new value"* with an id-or-name shape — one **project field** per call, with no route to an
item's title or body. The same MCP namespace exposes no issue-writing tool at all, so even "create an
issue, then link it" is unavailable. So `/ptp:backlog-add`'s W1 cannot be performed, every W2 row the four
writers plan rides the unwritable body, and the only surviving write in the whole contract is the `Status`
commit — which fits the transport exactly, since `update_project_item`'s by-name shape takes the option
**name** that `ptp-backlog-write`'s selection rule already produces.

The response is to narrow the contract to what the transport can do and make every now-unreachable write
an **explicit up-front refusal naming the missing affordance**, so a `ready` preflight verdict never
promises a write the transport cannot perform and no writer degrades into a late runtime failure. Part of
splitting the epic-0047 GitHub Projects backlog transport fix into slices
`0047_01_backlog-projects-tool-shape-mismatch`, `0047_02_backlog-config-gate-enforcement`,
`0047_03_backlog-read-path-transport-fit`, `0047_04_backlog-write-path-transport-fit`. This slice depends
on `0047_01_backlog-projects-tool-shape-mismatch` and `0047_03_backlog-read-path-transport-fit`.

## Goals

- `ptp-backlog-write` publishes a write-affordance table naming, per carrier, the concrete
  `projects_write` method and argument that writes it, or the literal absence of one.
- Every operation whose dispatched carriers include one with no affordance is **refused before anything is
  dispatched**, with a refusal that names the carrier, the fields riding it, and the missing affordance.
- Each writer's refusal fires at the **earliest decidable point**: `/ptp:backlog-add` and
  `/ptp:backlog-run` before the branch guard; `/ptp:backlog-edit` after instruction classification;
  `/ptp:backlog-continue` at target selection **and** at the snapshot.
- No epic's `/ptp:full` is ever invoked by a runner that cannot record its outcome.
- The surviving write surface is stated plainly in the contract, in every writer's refusal, and in the
  README: reads are available; **writes are the `Status` field only**.
- The status commit, the option-selection rule, and its zero/ambiguous-match refusal are unchanged.
- The journal's six outcomes and six terminal verdicts are **not narrowed**; unreachability is derived.
- The entry `id` remains the board node id; the numeric `item_id` never becomes an identity.

## Non-goals

- **The required-tool table and the capability preflight** — `0047_01_backlog-projects-tool-shape-mismatch`.
  This slice consumes its three consolidated carriers and its verdicts and re-addresses neither.
- **The configuration-completeness gate and board-identity provenance** —
  `0047_02_backlog-config-gate-enforcement`.
- **The read path, what a read can return, the handle table's shape, and ready-set withholding** —
  `0047_03_backlog-read-path-transport-fit`. This slice consumes whichever dispatch handle 03 binds and
  states that as a premise rather than deciding it.
- **The entry model's ten fields, the sentinel-fenced metadata block, the status option table, and the
  status transition table** — all unchanged. This slice changes only which writes are dispatchable.
- **Adding board custom fields, changing the required-carrier floor, or any board-setup migration** — the
  named v2 seam, deliberately not taken here (see *Alternatives considered*).
- **Any code.** Every artifact in this change is a prose contract, a command file, or a spec.

## Alternatives considered

**A. Narrow the contract to the transport's real affordances and refuse the rest, up front (chosen).**
Publish the affordance table, add one precheck at the existing snapshot slot, and convert every
unreachable write into a named refusal. *Risk:* low — nothing newly dispatched, and a refusal replaces a
late failure. *Effort:* moderate; prose plus four command files plus spec deltas, no code. *Reversibility:*
highest of the three — when the transport gains an affordance, **one row of the table flips** and the
gated operations become performable with no change to W1/W2/W3, the journal, the verdicts, or any writer.
*Blast radius:* large but bounded and honest — two commands stop working, one narrows, one survives — and
nothing degrades silently. **Chosen** because it is the only option that keeps the fail-closed guarantee
while leaving a one-row upgrade path.

**B. Remap the body-carried fields onto new board custom fields.** `update_project_item` *can* write an
arbitrary project field by name, so `ptp Description`, `ptp Change Epics`, `ptp Attribution Warnings`,
`ptp Run Baseline`, and `ptp Notes` as TEXT fields would restore nine of ten fields. **Rejected on four
independent grounds, each sufficient.** (1) The carrier mapping is shared by read and write, and
`0047_03` is settling the read path concurrently and unreadably — remapping here would guarantee a read
that looks in the body against a write that writes to fields. (2) ptp cannot create the fields: the method
enum creates only iteration fields, so five fields would have to be *required to pre-exist*, raising
`ptp-backlog`'s floor from one custom field to six and making **every existing board fatal**
(`malformed-file`) until re-set-up by hand. (3) It contradicts `ptp-backlog`'s *"this contract creates
nothing"* absolute and its *"floor of one, never a cap"*, neither of which is this slice's to amend.
(4) `description` carries the user's epic request substantively verbatim — the text `/ptp:full` later
consumes — and a Projects text field is not sized for it; silently truncating the planning input to every
downstream run is worse than refusing. *Reversibility:* poor — it is a store-format migration users
perform by hand. **Kept as the named v2 seam**, needing its own epic with a coordinated read+write remap,
a board-setup migration, and a capacity rule.

**C. Make the entry a real issue so title and body live on the issue.** *Rejected:* the namespace exposes
**no issue-writing tool of any kind**, so nothing can create or edit the issue; `add_project_item` still
composes no content; and it would move the store outside the board so a backlog edit rewrites a real
repository issue — the blast-radius expansion `ptp-backlog-write`'s second premise already flags.

**D. Accept the capability loss as a documented limitation and let writers fail at runtime.** *Rejected
outright* — this is the silent degradation the slice exists to prevent. A `ready` verdict would keep
promising writes; `/ptp:backlog-run` would take an epic, drive a whole `/ptp:full`, and then fail WRITE 2,
leaving applied code with no backlog record and an entry stranded `in-progress` with a live `runBaseline`
on a store with no backup and no compensating writes. *Blast radius:* unbounded and invisible.

**E. Fall back to a local file for the unwritable fields.** *Rejected without weighing* —
`skills/ptp-backlog/SKILL.md` forbids it absolutely: *"no local backlog file, no second store, and no
fallback … A fallback would split one backlog across two stores, which is the one unrecoverable outcome
this contract exists to prevent."*

## Design

**The write-affordance table** (new, in `skills/ptp-backlog-write/SKILL.md`) is the single authority: the
`Status` custom field is writable via `projects_write` `method: update_project_item` with
`updated_field: { name: "Status", value: <selected option name> }`; the item **title** and the item
**body** have **no affordance**; the two board stamps and `id` are unchanged (never written). The table
also records that ptp calls **exactly one** of the method enum's six methods — `delete_project_item` never
(no delete operation, and compensating writes are forbidden), and `create_project`,
`create_iteration_field`, and `create_project_status_update` never (the contract creates nothing, and a
project-level status update is not a per-entry carrier).

**The affordance precheck** is one new rule, placed in the slot `ptp-backlog-write` already defines for
state-derived checks evaluated on the pre-dispatch snapshot that may still refuse — the same slot the
status-option refusal occupies, so there is **no new stage, no new verdict, and no new ordering concept**.
It is evaluated over the set of carriers the operation would **dispatch**, not over planned fields, which
is what lets a vacuous payload through: a carrier all of whose planned rows are `skipped-identical` is not
dispatched at all. Its race case needs no new rule — if a concurrent hand edit sets a checked field
between the snapshot and the pre-write re-read, the re-read **differs from the snapshot** and the existing
pre-write-check difference rule already halts before that carrier's dispatch with verdict `refused`.

**The re-derived sequence** keeps its stage names: **W1 is unreachable** (no operation can create an
item); **W2 is reachable but empty in practice** (it admits only rows on carriers with an affordance, and
`Status` is W3's); **W3 is unchanged**. Four consequences are derived rather than legislated:
`unresolved-create`, the journal's `unidentified` value, the board scan, and the orphan repair become
unreachable by construction — exactly as `committed-partial` already is — with the journal's six outcomes
and six verdicts left intact; the compose-from-a-fresh-read rule becomes vacuous (`Status` is a
single-field carrier) and is retained rather than deleted; both pre-write-check categories survive, the
merge-written collections' check persisting only as the `skipped-identical` determination and its
difference-halt; and the status-commit invariant becomes trivially satisfied.

**Handle reconciliation.** `update_project_item` takes `item_id` as a **number**, while the entry `id` is
the opaque node id (`openspec/changes/archive/2026-08-01-0045_01_node-id-entry-identity/`). The design
keeps them apart: the numeric handle is a **dispatch coordinate**, consumed from the read's handle table
(`nodeId → { itemId, contentType, isArchived }`, already deliberately outside the entry objects), never
entering the entry model, `/ptp:backlog-edit`'s argument grammar, or any report as identity. Because
`0047_03` is settling that table concurrently, the write path names the handle **by role** — "the dispatch
coordinate `update_project_item` accepts" — so 03's choice binds it, and where the read publishes no
usable coordinate for an entry, that entry is refused per-entry, reusing the shape of the existing
"content type offers no path to update a carrier" refusal. `update_project_item`'s alternate
`(item_owner + item_repo + issue_number)` route is rejected: it works only for issue-backed items and
would introduce a second identity route.

**Refusal placement and content.** `commands/backlog-add.md` refuses as an outer-session aborting
precondition after configuration + preflight and **before the branch guard** (no branch cut, no main run
spawned); `commands/backlog-edit.md` refuses immediately after the instruction is classified into a
mutation set; `commands/backlog-run.md` refuses with its three aborting preconditions, before the branch
guard and before any `/ptp:full`; `commands/backlog-continue.md` refuses at **target selection** and again
at the snapshot, with identical text. Each refusal names the writer and operation, the entry by node id
and title where entry-scoped, the **carrier**, the **entry fields riding it**, the **missing affordance in
concrete terms**, and the hand-edit alternative — and offers **no workaround ptp performs**. Each is a
**condition within the existing single-refusal contract** of its command, not a second refusal beside it.

**The `ready`-verdict promise.** `ptp-backlog-write` states in its own voice that a `ready` preflight
verdict establishes that the consolidated carriers are **callable**, never that a backlog write is
**performable**; the affordance table is the authority on performability, and every writer states its own
surface up front. This closes the gap without redefining a verdict that belongs to `0047_01`.

## Risks & edge cases

- **`ready` preflight followed by an unperformable write — the headline case.** Explicitly covered: the
  preflight is not the authority on performability, the affordance table is, and every writer evaluates it
  before dispatching. The residual is that `/ptp:backlog` may render a ready set the runner then refuses
  to consume; the refusal names archived-scope-independent grounds (the missing affordance), so it is
  never mistaken for a withheld or empty ready set. Where the view should also announce the write surface
  is `0047_01`/`0047_03`'s rendering surface and is deliberately left to them.
- **A concurrent hand edit flipping a `skipped-identical` row into a dispatched one** between the snapshot
  and the pre-write re-read. Covered with no new rule by the existing pre-write-check difference halt
  (verdict `refused`, nothing dispatched, the body preceding the commit).
- **`/ptp:backlog-continue` reaching its refusal only at the snapshot** — after `/ptp:review-full` and
  `/ptp:archive` have already run. Mitigated by the duplicate check at target selection; the residual is a
  hand edit landing mid-invocation, which falls under the existing attestation.
- **A board whose automation stamps `Status` on add.** Unchanged: reported, never worked around. It is now
  more visible, since hand-added cards are the primary creation path.
- **An entry for which the read publishes no dispatch coordinate.** Refused per-entry rather than
  globally, so one bad entry never strands the whole backlog.
- **Recovery machinery becoming unperformable while a stale entry already exists on someone's board.** The
  entry is not repairable through ptp beyond a status-only repair with a null `runBaseline`; the refusal
  must say so and direct a hand edit. Noted as a genuine, unmitigated capability loss.
- **`ptp` can no longer create the state it can no longer settle.** Because `/ptp:backlog-run` refuses
  before taking any epic, no ptp writer can produce a live `runBaseline`, so the unperformable recovery
  surface is reachable only from pre-existing or hand-edited state. Self-consistent, and stated.
- **Over-refusal on `title`.** Treated fail-closed on schema silence; if a later slice verifies a title
  affordance, admitting it is a **one-row table edit** with no structural change.

## Impact

**Affected spec capabilities.** `openspec/specs/backlog/spec.md` (the write sequence, the creation/orphan
shape, `/ptp:backlog-add`, `/ptp:backlog-edit`), `openspec/specs/backlog-github-projects/spec.md` (the
board write surface and the affordance table), `openspec/specs/backlog-run/spec.md` (the runner's
up-front refusal), `openspec/specs/backlog-continue/spec.md` (the resume write's precheck).

**Backwards compatibility.** Breaking, in the strong sense: the store is unchanged and every board stays
readable, but four commands lose capability. **No data migration is required and no board setup changes** —
a board that worked before still works, for the operations that survive. Nothing already written to a
board is invalidated, and nothing is deleted.

**Which backlog operations stop working, plainly.**

- **`/ptp:backlog-add` stops working entirely.** Entries are added by hand in the GitHub UI.
- **`/ptp:backlog-run` stops working entirely.** The epic-runner loop is unavailable end to end.
- **`/ptp:backlog-edit` loses** every `title`, `description`, and `notes` edit, and every settling edit on
  a stale `in-progress` entry — all recovery dispositions, cancellation from a stale `in-progress`, and
  the unset-or-out-of-enum repair with a non-null `runBaseline`.
- **`/ptp:backlog-continue` loses** the resume write when a hand edit left `runBaseline` non-null.
- **What keeps working:** the whole read path; every pure status transition `/ptp:backlog-edit` performs
  (`backlog ↔ ready`, `blocked → ready`, `cancelled → ready`, any → `cancelled` from a non-stale source,
  and the unset-or-out-of-enum repair with a null `runBaseline`); `/ptp:backlog-continue`'s resume write
  in its common case; and `/ptp:backlog-continue`'s issue-text fix-pass flow, which performs no board
  write at all.

## Success criteria

1. `skills/ptp-backlog-write/SKILL.md` contains a write-affordance table naming, per carrier, either the
   concrete `projects_write` method plus argument that writes it or the absence of one, and states that
   ptp calls exactly one of the six methods in the enum.
2. The affordance precheck is stated once, is evaluated over **carriers to dispatch** (not planned
   fields), sits at the pre-dispatch-snapshot slot, refuses **before W1** with verdict `refused`, and
   adds **no** new stage, outcome, or verdict.
3. The journal still enumerates **six** outcomes and **six** terminal verdicts; `unresolved-create`, the
   `unidentified` entry value, the board scan, and the orphan repair are each stated as **unreachable by
   construction**, citing the `committed-partial` precedent.
4. W3, the status-option selection rule, and its zero/ambiguous-match refusal are byte-unchanged in
   substance, and the contract states that the by-name `updated_field` shape is what that rule produces.
5. Each of `commands/backlog-add.md`, `backlog-edit.md`, `backlog-run.md`, `backlog-continue.md` carries
   the new ground **inside its existing single-refusal contract**, at the placement the design names, and
   none gains a second refusal contract.
6. `commands/backlog-run.md` states that the refusal precedes the branch guard and precedes any
   `/ptp:full` invocation; `commands/backlog-add.md` states that it precedes the branch guard.
7. No file states that the numeric `item_id` is an entry identity; the entry `id` is the node id
   everywhere, and the handle is named by role so `0047_03`'s choice binds it.
8. `README.md` states the surviving write surface and that entries are added by hand.
9. `npx -y openspec validate 0047_04_backlog-write-path-transport-fit --strict` passes.
10. No local-file fallback is introduced anywhere, and no refusal offers a workaround ptp performs.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0047_04_backlog-write-path-transport-fit\brainstorm.md`
- Prior diagnostic: `E:\git\AlmogMaayan\ptp\openspec\changes\0047_01_backlog-projects-tool-shape-mismatch\analysis.md`
- Live tool schema: `mcp__mcp-github-git37__projects_write` (fetched read-only via `ToolSearch`; **never
  called**), quoted field-by-field in `design.md`.

Part of splitting the epic-0047 GitHub Projects backlog transport fix into slices
`0047_01_backlog-projects-tool-shape-mismatch`, `0047_02_backlog-config-gate-enforcement`,
`0047_03_backlog-read-path-transport-fit`, `0047_04_backlog-write-path-transport-fit`. This slice
depends on `0047_01_backlog-projects-tool-shape-mismatch` and
`0047_03_backlog-read-path-transport-fit`.
