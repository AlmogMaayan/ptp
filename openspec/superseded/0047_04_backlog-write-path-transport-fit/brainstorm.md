# Brainstorm — 0047_04 backlog write path ↔ `projects_write` transport fit

> Autonomous brainstorm (`superpowers:brainstorming`, non-interactive mode). No clarifying questions
> were asked; every ambiguity is resolved to the most defensible reading and recorded under
> **Assumptions**. Slice `0047_04` of epic `0047`.

## 1. Project context

`ptp` is its own plugin's source. The canonical contracts live in this repo under `skills/`,
`commands/`, and `openspec/specs/` — **not** in `~/.claude/plugins/cache/ptp/...`, which is a mirror
overwritten on plugin update. Everything below is scoped to the repo source.

The epic backlog is a GitHub Projects v2 board. Four skills and five commands share one contract:

| File | Owns |
|---|---|
| `skills/ptp-backlog/SKILL.md` | the store, the ten-field entry model, the **five-carrier mapping**, the status option table, the transition table, recovery/reconciliation, the read protocol, the handle table |
| `skills/ptp-backlog-write/SKILL.md` | the **W1/W2/W3 ordered write sequence**, the status-commit invariant, carrier-is-the-unit-of-dispatch, the two re-read rules, the journal (six outcomes, six verdicts), fail-stop, the creation scan and orphan repair |
| `skills/ptp-github-projects-mcp/SKILL.md` | the `backlog.*` config, the namespace, the required-tool table, the capability preflight |
| `commands/backlog-add.md`, `backlog-edit.md`, `backlog-run.md`, `backlog-continue.md` | the four writers |

`0047_01`'s `analysis.md` established that the required-tool table demanded **eight discrete per-verb
Projects tools** that no live server exposes; `ghcr.io/github/github-mcp-server --toolsets=default,projects`
exposes **three consolidated method-dispatch tools** instead. Slice `0047_01` re-addresses the tool table
and preflight onto that shape. Slice `0047_03` settles the read path and the handle table.

**This slice asks the question the prior analysis never reached: given the consolidated shape, what can
the write path actually *do*?**

## 2. Ground truth — the live `projects_write` schema

Fetched via `ToolSearch` from this session's own deferred-tool listing
(`mcp__mcp-github-git37__projects_write`). **`projects_write` was never called** — fetching a schema is
read-only; calling it would mutate a real board.

**`method` enum — six methods, and no others:**

```
add_project_item | update_project_item | delete_project_item
create_project_status_update | create_project | create_iteration_field
```

**Top-level required:** `method`, `owner`. `project_number` is "required for all methods except
`create_project`".

**`add_project_item` — the fields it takes:**

| Field | Schema text (verbatim, abridged) |
|---|---|
| `item_type` | "The item's type, either issue or pull_request. **Required for 'add_project_item' method.**" — `enum: ["issue","pull_request"]` |
| `item_owner` | "The owner … of the repository containing the issue or pull request. **Required for 'add_project_item' method.**" |
| `item_repo` | "The name of the repository containing the issue or pull request. **Required for 'add_project_item' method.**" |
| `issue_number` | "The issue number. **Required for 'add_project_item' when item_type is 'issue'.**" |
| `pull_request_number` | "use when item_type is 'pull_request' … Provide either issue_number or pull_request_number." |

There is **no `title` and no `body` input for an item.** The `title` field is documented as "The project
title. **Required for 'create_project' method**"; `body` as "The body of the **status update** (markdown).
Used for 'create_project_status_update'". Neither reaches an item.

**`update_project_item` — the fields it takes:**

| Field | Schema text (verbatim, abridged) |
|---|---|
| `item_id` | "The project item ID … For 'update_project_item', provide either item_id, or (item_owner + item_repo + issue_number) to resolve the item by issue." — **`type: number`** |
| `updated_field` | "Object describing **the field** to update and its new value. **Required for 'update_project_item'.** Two shapes … (1) by ID — `{\"id\":123456,\"value\":\"…\"}`; (2) by name — `{\"name\":\"Status\",\"value\":\"In Progress\"}`. **For single-select fields, option-name resolution requires the by-name shape** … Set value to null to clear the field." |

**No `title`, no `body`, no `content`, no multi-field form.** One project field per call.

**Corroborating negative facts from the same namespace's tool listing:** `mcp__mcp-github-git37__` exposes
`issue_read`, `list_issues`, `search_issues`, `pull_request_read` — and **no issue-writing or
PR-writing tool of any kind**. `projects_write` is the **only** write tool in the namespace.

## 3. The gap, stated precisely

The contract's five carriers versus what the transport can write:

| Carrier | Entry fields it holds | Transport affordance | Verdict |
|---|---|---|---|
| the `Status` SINGLE_SELECT custom field | `status` | `update_project_item` + `updated_field: {name:"Status", value:"<option>"}` | **WRITABLE** |
| the item's **title** | `title` | none documented — `add_project_item` accepts no title; `update_project_item` writes a *project field*, and the transport documents no title affordance | **NOT ESTABLISHED → treated as unwritable** |
| the item **body** | `description`, `changeEpics`, `attributionWarnings`, `runBaseline`, `notes` | **none** — no method accepts a body for an item; there is no draft-issue update method in the enum | **UNWRITABLE** |
| the two board stamps | `createdAt`, `updatedAt` | none (already never written) | unchanged |
| *(no carrier)* | `id` | n/a (already never written) | unchanged |

So **one of ten entry fields has a write route.** Two structural consequences:

1. **W1 as written does not exist.** `ptp-backlog-write` defines W1 as *"create the item with its composed
   title and body, thereby writing every mapped field those two carriers hold"*, justified by three
   "verified backend facts", the second of which is *"`gh project item-create` takes only `--title` and
   `--body`"*. That is a **different mechanism** — the `gh` CLI's draft-item creation — and it is not what
   this transport exposes. `add_project_item` **links an existing issue or pull request**: it needs
   `item_owner`/`item_repo`/`issue_number` and cannot invent content. And the namespace exposes no
   issue-creating tool, so even "create an issue, then link it" is unavailable here.
2. **W2 is empty of everything but the impossible.** Every W2 row the four writers actually plan —
   `description`, `notes`, `changeEpics`, `attributionWarnings`, `runBaseline` — rides the **body**. There
   is no route to any of them. Only W3, the `status` commit, survives.

The carrier-is-the-unit-of-dispatch rule turns out to be the thing that makes this tractable: because a
carrier is the unit of dispatch, "can this operation be performed?" reduces to "**does every carrier this
operation would dispatch have a write affordance?**" — a question answerable from the pre-dispatch
snapshot, before anything is written.

## 4. Assumptions (recorded, not asked)

- **A1 — slice `0047_01` has landed.** The three consolidated carriers (`projects_list`, `projects_get`,
  `projects_write`) and a method-dispatch rule are the required-tool shape; the preflight's three verdicts
  (`ready` / `read-only` / `unavailable`) keep their names and their non-silent STOP.
- **A2 — slice `0047_03` has landed and binds a handle.** Its outcome is a **premise, not an assumption
  about which way it went**: this slice consumes *whichever* handle 03 binds. The design is written so
  that the entry **identity** stays the node id (`0045_01`) while the **dispatch coordinate** is whatever
  03 publishes, and it refuses per-entry when 03 publishes none.
- **A3 — the transport's `Title` project field is not a supported write target.** GitHub's Projects v2
  `updateProjectV2ItemFieldValue` accepts text/number/date/single-select/iteration values; a draft
  issue's title and body go through a **different** mutation the enum does not expose. The tool schema
  documents no title affordance either way. **Fail closed**: treat title as unwritable and record it as
  the one row a future single-call experiment could flip.
- **A4 — the board's `Status` field is the only mapped custom field.** A board may carry others; the
  mapping recognizes none of them, so `update_project_item`'s general field-writing power reaches exactly
  one entry field.
- **A5 — no new board setup is imposed by this slice.** `ptp-backlog`'s floor of *exactly one required
  custom field* stands; this slice creates nothing and requires nothing new to pre-exist.
- **A6 — the sentinel-fenced metadata block, the ten fields, and the transition table are untouched.**
  They are out of scope by the slice definition. What changes is only **which writes are dispatchable**.

## 5. Options considered

### Option A — Narrow the write contract to the transport's real affordances and refuse the rest, up front (**recommended, chosen**)

Publish a **write-affordance table** in `ptp-backlog-write` — carrier → affordance → the concrete
`projects_write` method and argument that performs it, or the literal words *no affordance*. Add one new
gate, the **affordance precheck**, evaluated on the pre-dispatch snapshot over the set of carriers the
operation **would dispatch**. Any operation planning a dispatch on a carrier with no affordance is
**refused before W1**, non-silently, naming the carrier, the fields riding it, and the missing transport
affordance. Every writer's existing single-refusal contract gains this as one more named ground.

- **Risk:** low. Nothing is dispatched that was not dispatchable before; the change is a refusal added
  ahead of writes that would otherwise fail late and leave partial state.
- **Effort:** moderate — prose contracts plus four command files plus spec deltas; no code.
- **Reversibility:** high, and this is the design's best property. When the transport gains an
  affordance, **one row of the affordance table flips** and the operations it gates become performable
  with no structural change to W1/W2/W3, the journal, the verdicts, or any writer.
- **Blast radius:** large but **honest and bounded** — `/ptp:backlog-add` and `/ptp:backlog-run` stop
  working entirely; `/ptp:backlog-edit` narrows to a status-only writer; `/ptp:backlog-continue` survives
  in its common case. Nothing degrades silently.

### Option B — Remap the body-carried fields onto new board custom fields

`update_project_item` **can** write an arbitrary project field by name. Create `ptp Description`,
`ptp Change Epics`, `ptp Attribution Warnings`, `ptp Run Baseline`, `ptp Notes` as TEXT fields and remap
the carrier table onto them. This would restore nine of ten fields (all but `title`).

**Rejected, for four independent reasons, any one of which is sufficient:**

1. **It desynchronizes the epic.** The carrier mapping is shared by the read and the write. Slice `0047_03`
   is settling the read path **concurrently and unreadably**, so unilaterally remapping carriers here would
   guarantee a read that looks in the body and a write that writes to custom fields.
2. **ptp cannot create the fields.** The method enum has `create_iteration_field` and nothing else that
   creates a field. So five new fields would have to be **required to pre-exist**, raising
   `ptp-backlog`'s floor from one custom field to six and making **every existing board fatal**
   (`malformed-file`) until re-set-up by hand.
3. **It contradicts `ptp-backlog`'s "this contract creates nothing" absolute** and its "floor of one,
   never a cap" statement, both of which are that skill's, not this slice's, to amend.
4. **Capacity.** `description` carries the user's epic request **substantively verbatim** — the text
   `/ptp:full` later consumes — and Projects v2 text fields are not sized for it. Silently truncating the
   planning input to every downstream run is worse than refusing.

**Kept as the named seam**: this is the one route that could restore the write path, and it needs its own
epic — a coordinated read+write carrier remap, a board-setup migration, and a capacity rule.

### Option C — Make the entry an *issue*, so title/body live on a real issue

`add_project_item` links an issue; an issue has a title and a body. **Rejected:** the namespace exposes
**no issue-writing tool at all**, so nothing can create or edit the issue; `add_project_item` still cannot
compose content; and it would move the store outside the board, so a backlog edit would rewrite a real
repository issue — a blast-radius expansion `ptp-backlog-write` already flags as the reason its second
premise is conditional.

### Option D — Accept the capability loss as a documented limitation and let writers fail at runtime

**Rejected outright.** It is exactly the silent degradation the slice exists to prevent: a `ready`
preflight would keep promising writes, `/ptp:backlog-run` would take an epic, run a whole `/ptp:full`, and
then fail its WRITE 2 — leaving applied code with no backlog record and an entry stranded `in-progress`
with a live `runBaseline`. Late failure on a store with no backup and no compensating writes is the worst
available outcome.

### Option E — Fall back to a local backlog file for the unwritable fields

**Rejected without weighing.** `ptp-backlog` forbids it in absolute terms: *"no local backlog file, no
second store, and no fallback … A fallback would split one backlog across two stores, which is the one
unrecoverable outcome this contract exists to prevent."*

**Chosen: Option A**, with Option B named as the v2 seam.

## 6. The design

### 6.1 The write-affordance table — the single new artifact

`ptp-backlog-write` publishes one table, and it is the **only** thing that changes when the transport
changes:

| Carrier | Entry fields | Affordance | Dispatch |
|---|---|---|---|
| `Status` custom field | `status` | **yes** | `projects_write` `method: update_project_item`, `updated_field: { name: "Status", value: <selected option name> }`, with `owner`, `project_number`, and the item handle |
| item **title** | `title` | **no** | — the transport documents no write path to an item's title |
| item **body** | `description`, `changeEpics`, `attributionWarnings`, `runBaseline`, `notes` | **no** | — no method accepts an item body; the enum has no draft-issue update |
| board stamps | `createdAt`, `updatedAt` | **no (unchanged)** | never written; the store exposes no setter |
| *(none)* | `id` | **n/a (unchanged)** | nothing to write to |

Two rules travel with it:

- **The by-name shape is mandatory for the commit.** The schema states option-name resolution requires it.
  This is a *fit*, not a compromise: `ptp-backlog-write`'s existing selection rule already produces an
  **option name** — "the first name in the resolved table's row that the board offers" — which is exactly
  `updated_field.name`/`.value`'s input. **The status-option selection rule and its zero-match /
  ambiguous-match refusal survive verbatim.**
- **ptp calls exactly one of the six methods.** `delete_project_item` is never called (the backlog ships
  no delete, and compensating writes are forbidden on three independent grounds); `create_project`,
  `create_iteration_field`, and `create_project_status_update` are never called (the contract creates
  nothing, and a project-level status update is not a per-entry carrier).

### 6.2 The affordance precheck — one gate, at the existing snapshot slot

> **After the journal is planned and before W1, an operation whose set of carriers-to-dispatch includes
> any carrier the affordance table marks *no* is REFUSED. Nothing is dispatched; the verdict is
> `refused`.**

Three properties make this fit without new machinery:

- **It is a state-derived check evaluated on the pre-dispatch snapshot** — the slot `ptp-backlog-write`
  already defines for checks that are computed from the snapshot and explicitly permitted to still refuse.
  **No new stage, no new verdict, no new ordering concept**, exactly like the status-option refusal that
  already lives there.
- **It is over carriers, not fields** — the unit of dispatch. This is what makes a vacuous payload
  survive: a carrier **all** of whose planned rows are `skipped-identical` is **not dispatched at all**,
  so it is not in the set the precheck examines.
- **Its late case is already covered.** The `skipped-identical` determination for a *checked* row uses the
  pre-write re-read, which happens after the snapshot. If a concurrent hand edit sets `runBaseline`
  between the two, the re-read **differs from the snapshot**, and the existing pre-write-check difference
  rule already halts before that carrier's dispatch with `refused` (nothing having been dispatched, the
  body preceding the commit). **No new rule is needed for the race** — it is a derivation.

**The refusal's required content:** the writer and the operation; the entry by node id and title where
entry-scoped; the **carrier**; the **entry fields riding it**; the **missing affordance named concretely**
(which method was inspected and what it accepts instead); the honest alternative — **edit the card by hand
in the GitHub UI, then re-read with `/ptp:backlog`**; and **no workaround ptp performs**.

### 6.3 The re-derived W1/W2/W3

The stage names and their order are **retained, not renumbered** — the same discipline `0045_01` applied
when it deleted the identity stage.

| Stage | Status under this transport |
|---|---|
| **W1 — existence** | **unreachable.** No operation can create an item. Every creating operation is refused at the precheck, before W1. |
| **W2 — payload** | **reachable but empty in practice.** It admits any row on a carrier with an affordance; `Status` is the only such carrier and it is W3's. So every W2 row any current writer plans rides the body and is refused. |
| **W3 — commit** | **fully performable**, unchanged in every respect: `status` last, the option-selection rule, the zero/ambiguous-match refusal, the pre-write check on `status`. |

Derived consequences, each following from the existing text rather than amending it:

- **`unresolved-create` and the journal's `unidentified` entry value become unreachable by construction** —
  precisely as `committed-partial` already is. The journal's **six outcomes and six verdicts are not
  narrowed**; two verdicts simply have no reachable trigger. The **board scan** and the **orphan repair**
  become unreachable for the same reason: both are keyed on a W1 that landed.
- **The compose-from-a-fresh-read-of-the-carrier rule becomes vacuous.** It exists because a multi-field
  carrier is rewritten whole; `Status` is a single-field carrier, so there is nothing to carry through.
  The rule is retained (it is what would be needed the moment a multi-field carrier becomes writable) and
  recorded as vacuous, not deleted.
- **Both pre-write-check categories survive.** The commit field keeps its check in full. The
  merge-written collections keep theirs too — but only as the **`skipped-identical` determination and its
  difference-halt**, never as a gate before a dispatch, since no dispatch of theirs can occur.
- **The status-commit invariant is untouched and becomes trivially satisfied**: an operation that reaches
  the commit has an empty dispatched payload, so there is no row to commit over.
- **Cost collapses.** A surviving operation is **one call**, not O(fields).

### 6.4 Handle reconciliation — `item_id` is a coordinate, not an identity

`update_project_item` takes `item_id` as a **number**. The entry `id` is the board item's **opaque node id
string** (`0045_01`). They are different things and the design keeps them apart:

> **The numeric `item_id` is a transport dispatch coordinate. It is never the entry's `id`, never enters
> the entry model, is never rendered as identity, is never accepted by `/ptp:backlog-edit`'s argument
> grammar, and is never written anywhere.**

This is not a new concept: `ptp-backlog`'s read already returns a handle table
`nodeId → { itemId, contentType, isArchived }` deliberately **outside** the entry objects. The write path
simply **consumes** it: resolve the entry's node id → the handle table → the dispatch coordinate.

**The dependency on `0047_03` is stated as a premise, not assumed either way:** the write consumes
**whichever** handle slice 03 binds for dispatch. Two obligations discharge it honestly:

1. The write path **names the handle it needs by role** ("the dispatch coordinate `update_project_item`
   accepts"), not by shape, so 03's choice binds it.
2. Where the read publishes **no** usable dispatch coordinate for an entry, **that entry is not
   writer-eligible** and every writer refuses it up front, naming the entry and the missing handle. This
   reuses the shape of `ptp-backlog-write`'s existing "content type offers no path to update a carrier"
   refusal rather than inventing a second one.

`update_project_item`'s alternate `(item_owner + item_repo + issue_number)` resolution is **rejected**: it
works only for issue-backed items, would introduce a second identity route into a contract whose whole
`0045_01` point was one, and buys nothing the handle table does not already give.

### 6.5 What survives and what refuses — the enumeration

**Survives (performable):**

| Operation | Why |
|---|---|
| `/ptp:backlog-edit` — `backlog → ready`, `ready → backlog` | ungated, status-only |
| `/ptp:backlog-edit` — `blocked → ready` (guard 1) | retains `changeEpics` by **planning no row**; no `runBaseline` step; status-only |
| `/ptp:backlog-edit` — `cancelled → ready` | status-only |
| `/ptp:backlog-edit` — any → `cancelled` from `backlog` / `ready` / `done` / `blocked` / `in-review` | `changeEpics` survives unchanged (no row); no `runBaseline` step; status-only |
| `/ptp:backlog-edit` — the unset-or-out-of-enum `status` **repair** with a **null** `runBaseline` | *"the repair is the whole edit"* — status-only. **This is the one that matters most: it is the only repair for a hand-added card with no `Status`, and it stays reachable.** |
| `/ptp:backlog-continue` — the resume write (`blocked → done`, `in-review → done`) with `runBaseline` already null | the clear is `skipped-identical`, `changeEpics` retention plans no row → the body carrier is **not dispatched**; only `Status` goes out. This is the **common and only case its own sources produce** |
| `/ptp:backlog-continue` — the **issue-text fix-pass flow** | it writes **no status and touches the board not at all**, so it is untouched by this slice |

**Refuses (up front, naming the missing affordance):**

| Operation | Missing affordance |
|---|---|
| **`/ptp:backlog-add` — entirely** | item creation. `add_project_item` links an existing issue/PR and accepts no composed title or body; no issue-creating tool exists in the namespace |
| `/ptp:backlog-edit` — every `title` edit | the title carrier |
| `/ptp:backlog-edit` — every `description` or `notes` edit | the body carrier |
| `/ptp:backlog-edit` — every settling edit on a **stale `in-progress`** entry (every disposition; `claim` / `disown` / `rerun anyway` / `promote` / `dismiss`), including any → `cancelled` from a stale `in-progress` | the reconciliation appends **and** the mandatory `runBaseline` clear are body rows |
| `/ptp:backlog-edit` — the unset-or-out-of-enum repair with a **non-null** `runBaseline` | routed through recovery → same body rows |
| **`/ptp:backlog-run` — entirely**, at precondition time | WRITE 0 (take) needs `runBaseline` on the body. WRITE 1 is body-only. WRITE 2 needs the clear and the halt-path `notes` append on the body |
| `/ptp:backlog-continue` — the resume write when a hand edit left `runBaseline` **non-null** | the clear is a real body row |

**The `runBaseline` phantom cannot be created.** Because `/ptp:backlog-run` refuses **before** taking any
epic, no ptp writer can produce a live `runBaseline`, so the whole recovery/reconciliation surface is
reachable only from **pre-existing** or **hand-edited** state. That is worth saying out loud: the refusals
are self-consistent — the machinery that becomes unperformable is also the machinery ptp can no longer
create work for.

### 6.6 Where each refusal fires — earliness matters more than usual

A refusal that arrives *after* irreversible work is nearly as bad as a late failure. So each writer
evaluates the precheck at the **earliest point at which it is decidable**:

| Writer | Refusal point | Why there |
|---|---|---|
| `/ptp:backlog-add` | an **outer-session aborting precondition**, after configuration + preflight resolution and **before the branch guard** | the creation refusal is decidable from the affordance table alone — no board read needed — so **no branch is cut** and no main run is spawned. Mirrors `/ptp:backlog-run`'s existing precondition-3 placement |
| `/ptp:backlog-edit` | immediately after the instruction is classified into a mutation set (step 4), before any mutation is composed | the mutation set is what determines the carriers; nothing has been written |
| `/ptp:backlog-run` | with the **three aborting preconditions**, before the branch guard and **before any `/ptp:full` is invoked** | WRITE 0 is unperformable for every epic, so running even one `/ptp:full` would apply code the backlog can never record |
| `/ptp:backlog-continue` | at **target selection** (an early advisory refusal on the target's `runBaseline`), and again on the pre-dispatch snapshot | refusing at selection avoids driving a whole `/ptp:review-full` → `/ptp:archive` sequence whose result cannot be recorded. **Both emit the same refusal text** |

### 6.7 The `ready`-verdict promise

`ptp-backlog-write` states, in its own voice, that a `ready` preflight verdict establishes **that the
consolidated carriers are callable** — never **that a backlog write is performable**. The gap is closed by
two obligations, not by redefining a verdict that belongs to `0047_01`:

1. the **affordance table** is the single authority on performability; and
2. **every writer states its own performable surface up front** — either by proceeding or by the refusal
   above — so a `ready` verdict is never the last word a user hears before an unperformable write.

### 6.8 Error handling and failure modes

- **Refusal ≠ failure**, and the existing distinction is preserved verbatim: a refusal guarantees nothing
  was written to the store; a failure is governed by the journal and its terminal verdicts.
- A surviving operation's **only** failure surface is a single `update_project_item` call, so the reachable
  verdicts collapse to `complete`, `refused`, and `unresolved-commit`. `uncommitted-partial`,
  `uncommitted-partial (orphan item)`, and `unresolved-create` become unreachable — again, **derived**, not
  legislated away.
- **`unresolved-commit` keeps its full scoping rule**: status unknown, both possibilities named, neither
  asserted, inspection directed before any repair or retry.
- **Fail-stop, no compensating writes, never-retry-an-ambiguous-outcome** are all unchanged and, with one
  dispatch, mostly vacuous.

## 7. What is honestly lost

Stated plainly, because the slice's value is in not hiding it:

- **The backlog can no longer be created or edited from ptp except in `status`.** Entries are added and
  their text is edited **by hand in the GitHub UI**. `ptp-backlog`'s *every board item is an entry* rule —
  written to tolerate hand-added cards — becomes the **primary** creation path rather than a tolerated one.
- **`/ptp:backlog-run` does not run.** The epic-runner loop is unavailable end to end on this transport.
- **Recovery/reconciliation is unperformable**, though it is also uncreatable (§6.5).
- **What is preserved is the useful half**: the board remains fully **readable** (slice 03), and the
  **status pipeline** — promote, defer, reset, cancel, revive, repair, and settle to `done` — remains
  fully **writable**. A user can still drive an epic through the board's columns from ptp.

## 8. Self-review

- **Placeholders:** none. Every table row resolves to a concrete verdict.
- **Internal consistency:** the survivor/refusal enumeration (§6.5) is derived from the affordance table
  (§6.1) via the carrier-dispatch rule (§6.2) and cross-checks against each writer's documented write
  shape in `ptp-backlog/SKILL.md` and `ptp-backlog-run/SKILL.md`.
- **Ambiguity:** the one genuinely ambiguous affordance (title) is resolved **fail-closed** and flagged as
  a single-row future flip (A3).
- **Scope:** no change to the ten fields, the status option table, the transition table, the read path,
  the tool table, or the configuration gate — those are slices 01/02/03 and explicit non-goals.
