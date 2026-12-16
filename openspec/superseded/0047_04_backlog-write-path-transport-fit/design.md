# Design — 0047_04 backlog write path ↔ `projects_write`

> `proposal.md > Design` is the summary. This is the substance: the schema evidence verbatim, the
> affordance-by-affordance reconciliation, the data flow, the non-obvious wiring, and the tradeoffs.

## 1. The schema evidence

Fetched with `ToolSearch` (`select:mcp__mcp-github-git37__projects_write,…`) from this session's own
deferred-tool listing. **`projects_write` was never called.** Fetching a schema is read-only; calling it
would mutate a real GitHub board.

### 1.1 The method enum — six methods, closed

```
"method": {
  "description": "The method to execute",
  "enum": ["add_project_item", "update_project_item", "delete_project_item",
           "create_project_status_update", "create_project", "create_iteration_field"]
}
```

Top-level `"required": ["method", "owner"]`. `project_number` is *"The project's number. **Required for
all methods except `create_project`**."*

### 1.2 `add_project_item` — the required-field list, verbatim

| Field | Type | Schema description (verbatim) |
|---|---|---|
| `item_type` | `enum ["issue","pull_request"]` | "The item's type, either issue or pull_request. **Required for 'add_project_item' method.**" |
| `item_owner` | string | "The owner (user or organization) of the repository containing the issue or pull request. **Required for 'add_project_item' method.** Also accepted by 'update_project_item' when resolving the item by issue number." |
| `item_repo` | string | "The name of the repository containing the issue or pull request. **Required for 'add_project_item' method.** …" |
| `issue_number` | number | "The issue number. **Required for 'add_project_item' when item_type is 'issue'.** Also accepted by 'update_project_item' to resolve the item by issue number (combine with item_owner and item_repo)." |
| `pull_request_number` | number | "The pull request number (use when item_type is 'pull_request' for 'add_project_item' method). Provide either issue_number or pull_request_number." |

And the two fields whose **names** invite a misreading, quoted precisely so they cannot be:

- `title` — *"The project title. **Required for 'create_project' method**."*
- `body` — *"The body of the **status update** (markdown). Used for **'create_project_status_update'**
  method."*

**Neither reaches an item.** There is no `item_title`, no `item_body`, no `content`, no `draft`, and the
method enum contains **no draft-item creation and no draft-issue update**.

### 1.3 `update_project_item` — the required-field list, verbatim

| Field | Type | Schema description (verbatim, abridged where marked …) |
|---|---|---|
| `item_id` | **number** | "The project item ID. Required for 'delete_project_item'. For 'update_project_item', provide either item_id, or (item_owner + item_repo + issue_number) to resolve the item by issue." |
| `updated_field` | object | "Object describing **the field** to update and its new value. **Required for 'update_project_item'.** Two shapes are accepted: (1) by ID — `{\"id\": 123456, \"value\": \"…\"}`; (2) by name — `{\"name\": \"Status\", \"value\": \"In Progress\"}`. **For single-select fields, option-name resolution requires the by-name shape**; on the by-ID shape, pass the option ID. Set value to null to clear the field." |

**One project field per call.** No `title`, no `body`, no array form, no multi-field object.

### 1.4 The corroborating negative fact

The `mcp__mcp-github-git37__` namespace's full tool listing contains `issue_read`, `list_issues`,
`search_issues`, `pull_request_read` — and **no issue-writing or PR-writing tool whatsoever**.
`projects_write` is the **only** write tool in the namespace. So the "create an issue, then
`add_project_item` it" route is not merely awkward here; it is unavailable.

## 2. Affordance-by-affordance reconciliation

`ptp-backlog`'s *carrier table* maps ten fields onto five carriers. Reconciled against §1:

| # | Carrier | Entry fields | Candidate affordance | Verdict | Evidence |
|---|---|---|---|---|---|
| 1 | `Status` SINGLE_SELECT custom field | `status` | `update_project_item` + `updated_field: {name:"Status", value:"<option>"}` | **WRITABLE** | §1.3 — a single-select is a project field, and the by-name shape is documented as the option-name route |
| 2 | the item's **title** | `title` | none | **NOT ESTABLISHED → unwritable** | §1.2 (`add_project_item` accepts no title), §1.3 (`update_project_item` writes a project *field* and documents no title affordance) |
| 3 | the item **body** | `description`, `changeEpics`, `attributionWarnings`, `runBaseline`, `notes` | none | **UNWRITABLE** | §1.2 and §1.3 — no method accepts an item body; the enum has no draft-issue update |
| 4 | the two board stamps | `createdAt`, `updatedAt` | none | unchanged — never written | `ptp-backlog`, *Timestamps*: "Projects v2 exposes **no setter**" |
| 5 | *(no carrier)* | `id` | n/a | unchanged — nothing to write to | `ptp-backlog`, *Identity* |

**One of ten entry fields has a write route.**

### 2.1 Why title is refused rather than attempted

Row 2 is the one honest judgment call, so it is recorded rather than buried. GitHub's Projects v2 puts a
draft item's title and body behind `updateProjectV2DraftIssue`, a **different mutation** from
`updateProjectV2ItemFieldValue`, and the latter's value union is text/number/date/single-select/iteration —
a `TITLE`-dataType field is not among the settable types. The tool schema exposes neither mutation for
title and documents no title affordance either way.

The rule applied is **fail closed: a carrier whose write the tool schema does not establish is
unwritable.** Attempting it to find out would be a mutating call on a real board, which this planning pass
is forbidden to make and which a contract should not depend on anyway.

**The cost of being wrong is one table row.** If a later slice establishes a title affordance, row 2 flips
and `/ptp:backlog-edit`'s title edits become performable **with no structural change** — not to W1/W2/W3,
not to the journal, not to the verdicts, not to any writer. That asymmetry is the whole argument for
publishing an affordance *table* rather than hard-coding refusals per operation.

### 2.2 Why `add_project_item` is not a creation route

Three separate blockers, each sufficient:

1. It requires `item_type ∈ {issue, pull_request}` — a **draft item cannot be added at all**.
2. It requires an **existing** `item_owner`/`item_repo`/`issue_number`; it composes nothing.
3. Nothing in the namespace can create the issue it would link (§1.4).

And a fourth, semantic: even if all three fell, linking an issue would make the *issue's* title and body
the entry's carriers — moving the store outside the board and making a backlog edit rewrite a real
repository issue. `ptp-backlog-write`'s premise 2 already names that blast radius; this slice does not
opt into it.

### 2.3 The five methods ptp never calls

| Method | Why never |
|---|---|
| `delete_project_item` | the backlog ships **no delete operation**, and *No compensating writes, ever* forbids it on three independent grounds — smuggling one in through the error path is grounds 3 exactly |
| `create_project` | `ptp-backlog`: "This contract creates nothing … no project" |
| `create_iteration_field` | same; ptp creates no custom field, and no mapped field is an iteration |
| `create_project_status_update` | a **project-level** status update is not a per-entry carrier; routing entry metadata through it would invent a sixth carrier with no read counterpart |

Recording this closes the obvious implementer detour: the enum has six methods, and a reader who sees
`create_project_status_update` next to a `body` parameter could mistake it for the body route.

## 3. The write-affordance table and the precheck

### 3.1 Why a table, and why in `ptp-backlog-write`

The alternative — writing "refuses because the body is unwritable" into each of the four commands — would
put the transport's capability in **four** places, which is precisely the enumeration drift this
repository's single-source-of-truth pattern forbids and which `ptp-backlog-write`'s own *Hard rules*
close with *"Never restate an inherited contract."* One table, cited by four commands.

It belongs in `ptp-backlog-write` rather than `ptp-github-projects-mcp` because it is a statement about
**carriers**, and carriers are the write path's unit of dispatch. `ptp-github-projects-mcp` owns which
**tools** are callable; this owns which **carriers** are writable. The split matches the existing one
between the preflight (`ready` = the tools are callable) and the write path (which writes are performable).

### 3.2 The precheck, stated

> **After the journal is planned and before W1, an operation whose set of carriers-to-dispatch includes
> any carrier the affordance table marks as having no affordance is REFUSED. Nothing is dispatched and the
> verdict is `refused`.**

Three design properties, in order of importance:

**(a) It sits in an existing slot.** `ptp-backlog-write`'s *The pre-dispatch snapshot* already
distinguishes **static** checks (decidable without reading the store) from **state-derived** ones
(evaluated *on* the snapshot, and explicitly permitted to still refuse). The status-option refusal already
lives there under exactly that justification. The precheck is a state-derived check of the same kind. So:
**no new stage, no new verdict, no new ordering concept.**

**(b) It is over carriers, not fields.** This is the load-bearing choice and it is what makes
`/ptp:backlog-continue` survive. `ptp-backlog-write` already states that *"a carrier all of whose planned
rows are `skipped-identical` is not dispatched at all."* The resume write plans a `runBaseline` clear
whose value is already null in every case its own sources produce (`ptp-backlog-continue/SKILL.md` says so
in as many words: *"the `runBaseline` clear — normally `skipped-identical`"*), and retains `changeEpics`
by **planning no row**. So its body carrier is **not in the dispatch set**, the precheck does not examine
it, and the operation proceeds to a single `Status` write. A field-granular precheck would refuse it, and
would be **wrong** — it would refuse an operation that never touches the unwritable carrier.

**(c) Its race case needs no new rule — this is a derivation, not an omission.** For a **checked** row,
`skipped-identical` is decided against the **pre-write re-read**, not the snapshot
(*"`skipped-identical` and the pre-write check are decided together"*). `runBaseline` is a checked row.
Enumerate the three reachable states:

| snapshot `runBaseline` | pre-write re-read | Outcome |
|---|---|---|
| non-null | — | **precheck refuses up front**; the body would be dispatched |
| null | null | `skipped-identical` → carrier **not dispatched** → no affordance needed |
| null | non-null | **differs from the snapshot** → the existing pre-write-check difference rule **halts before that carrier's dispatch**, verdict `refused` (nothing dispatched, the body preceding the commit) |

The partition is exhaustive, so the race is fully covered by rules that already exist.

### 3.3 The refusal's required content

Six parts, and the last two are what keep it from becoming a dead end or a lie:

1. the **writer** and the **operation**;
2. the **entry** — node id and title — where the refusal is entry-scoped;
3. the **carrier** that cannot be written;
4. the **entry fields riding it**;
5. the **missing affordance, concretely** — which method was inspected and what it accepts instead
   (e.g. *"`projects_write` exposes no method that writes a project item's body: `add_project_item` links
   an existing issue or pull request and accepts no body, `update_project_item` writes exactly one project
   field via `updated_field`, and the method enum contains no draft-issue update"*);
6. the **honest alternative** — edit the card by hand in the GitHub UI, then re-read with `/ptp:backlog` —
   and **no workaround ptp performs**.

Part 5 is what distinguishes this from a generic "cannot write" message: a user reading it can check the
claim against their own server's tool list, and a future maintainer can tell at a glance which row of the
affordance table would have to change.

## 4. Data flow of a surviving write

`/ptp:backlog-edit "<node-id> promote it to ready"`:

```
outer session
  ├─ parse model: token, require node id + instruction        (existing)
  ├─ branch guard                                             (existing)
  └─ main run
       ├─ read + validate through ptp-backlog                 (existing; slice 03 owns the read)
       │    └─ returns document, problems, mask,
       │       HANDLE TABLE  nodeId → { dispatch coordinate, contentType, isArchived },
       │       Status option names verbatim
       ├─ resolve target by exact node-id equality            (existing)
       ├─ classify instruction → mutation set                 (existing)
       ├─ AFFORDANCE PRECHECK over the carriers the mutation set would dispatch   ← NEW
       │    └─ { Status }  → every carrier has an affordance → proceed
       ├─ transition-table legality, then the recovery gate   (existing)
       ├─ pre-dispatch snapshot (re-read); precheck re-evaluated on it            ← NEW
       ├─ status-option selection + zero/ambiguous refusal    (existing, unchanged)
       ├─ pre-write check on `status`                         (existing, unchanged)
       └─ W3 commit — ONE call:
            projects_write {
              method: "update_project_item",
              owner: <backlog.projectOwner>,
              project_number: <backlog.projectNumber>,
              item_id: <dispatch coordinate from the handle table>,
              updated_field: { name: "Status", value: <selected option name> }
            }
```

**The by-name shape is a fit, not a compromise.** `ptp-backlog-write`'s selection rule already produces
*"the FIRST name in the resolved table's row for `S` that the board's `Status` field actually offers"* — an
option **name**. `updated_field`'s by-name shape takes exactly that, and the schema states option-name
resolution **requires** it. The zero-match and ambiguous-match refusals stay where they are, on the
pre-dispatch snapshot, before W1.

**Cost collapses from O(fields) to one call.** *Rate limits, timeouts, and the ambiguity rule* opens with
*"One operation is now **O(fields)** calls instead of one write"*; that premise no longer holds for a
surviving operation, and the section's rules (retry only unambiguous pre-application failures, never retry
an ambiguous outcome, resolve by re-read, report the call count) remain correct and mostly vacuous.

## 5. Handle reconciliation — the non-obvious wiring

Three identifiers are in play and conflating any two would be a real defect:

| Identifier | Shape | Role | Written? |
|---|---|---|---|
| the entry `id` | opaque node id string | **identity** — the canonical order's tie-break, `/ptp:backlog-edit`'s target token, every report's name for an entry | never (no carrier) |
| the dispatch coordinate | `item_id`, **number** per §1.3 | **transport address** for `update_project_item` | never |
| `(item_owner, item_repo, issue_number)` | triple | `update_project_item`'s **alternate** resolution | never |

**The rule:** the numeric handle is a coordinate, never an identity. It does not enter the entry model, is
not accepted by `/ptp:backlog-edit`'s argument grammar, is not rendered as an entry's name, and is never
written. This is not a new concept — `ptp-backlog`'s read already returns the handle table **outside** the
entry objects precisely so *"the entry model gains no store-specific field for unknown-key preservation to
reason about."* The write path consumes it; it does not extend it.

**The dependency on `0047_03`, stated as a premise rather than a guess.** Slice 03 settles what the read
can return and therefore what the handle table carries. Two obligations discharge the dependency without
pre-empting it:

1. The write path names the handle **by role** — *"the dispatch coordinate `update_project_item` accepts"* —
   never by shape. Whatever 03 binds is what the write consumes.
2. Where the read publishes **no usable dispatch coordinate for an entry**, that entry is **not
   writer-eligible**: every writer refuses **that entry**, naming it and the missing handle. Per-entry, not
   global, so one bad entry never strands the backlog. This reuses the shape of the existing *"content type
   offers no path to update a carrier"* refusal rather than adding a second refusal concept.

**The alternate triple is rejected.** It resolves only issue-backed items (a draft item has no issue
number), and admitting it would give the contract a second way to address an entry — reopening exactly what
`0045_01` closed by making the node id the sole identity.

## 6. What becomes unreachable, and why it is derived rather than deleted

`ptp-backlog-write` already contains the idiom: *"`committed-partial` is absent because the backstop
refusal makes it unreachable — a derivation, not an omission."* Four more items join it:

| Item | Unreachable because |
|---|---|
| **W1** | no operation can create an item; every creating operation is refused at the precheck |
| **`unresolved-create`** | *"Reachable **only** at W1"* — and W1 is unreachable |
| the journal's **`unidentified`** entry value | it exists only for *"a creating operation before that id exists"* |
| the **board scan** and the **orphan repair** | both are keyed on an ambiguous or landed W1 |

**Nothing is removed from the journal.** The six outcomes and the six terminal verdicts stay enumerated in
full. Two reasons: an enumeration that shrinks and re-grows with every transport change is worse than one
that is stable with unreachable members; and the moment an affordance-table row flips, the removed members
would have to be re-derived from scratch. Unreachability is a **property of the current transport**, and
the contract says so in that voice.

The same treatment applies to two rules that become vacuous rather than unreachable:

- **Compose-from-a-fresh-read-of-the-carrier** exists because a multi-field carrier is rewritten whole.
  `Status` is a single-field carrier, so there is nothing to carry through. **Retained** — it is exactly
  what would be needed the moment a multi-field carrier becomes writable — and recorded as vacuous.
- **The status-commit invariant** is trivially satisfied: a surviving operation reaches the commit with an
  empty dispatched payload, so there is no row to commit over. Retained for the same reason.

Reachable terminal verdicts collapse to **`complete`**, **`refused`**, and **`unresolved-commit`**.
`unresolved-commit` keeps its full scoping rule — status unknown, both possibilities named, neither
asserted, inspection directed before any repair or retry — and is now the **only** partial-failure verdict
a user can actually encounter.

## 7. Per-writer derivation — how each survivor and each refusal falls out

Each row below is derived by taking the operation's planned rows from its owning contract, dropping the
rows that plan nothing and the rows that are `skipped-identical`, and reading off the carriers.

| Operation | Planned rows | Dispatched carriers | Verdict |
|---|---|---|---|
| `/ptp:backlog-add` (create) | `title`, `description`, `changeEpics`, `attributionWarnings`, `runBaseline`, `notes` at W1; `status` at W3 | **item creation**, then `Status` | **REFUSE** — no creation affordance |
| `/ptp:backlog-edit` `backlog ↔ ready`, `cancelled → ready` | `status` | `Status` | **SURVIVES** |
| `/ptp:backlog-edit` `blocked → ready` (guard 1) | `status` — guard 1 *"retains the prior attempt's `changeEpics` in full"* and performs **no `runBaseline` step** | `Status` | **SURVIVES** |
| `/ptp:backlog-edit` any → `cancelled` from `backlog`/`ready`/`done`/`blocked`/`in-review` | `status` — `changeEpics` and `attributionWarnings` *"survive the cancellation unchanged"*, no `runBaseline` step | `Status` | **SURVIVES** |
| `/ptp:backlog-edit` unset-or-out-of-enum `status` **repair**, `runBaseline` **null** | `status` — *"the repair is the whole edit"* | `Status` | **SURVIVES** — and this is the one that matters most: it is the only repair for a hand-added card with no `Status`, the defect that withholds the ready set for the whole backlog |
| `/ptp:backlog-edit` `title` / `description` / `notes` edit | that field | title or **body** | **REFUSE** |
| `/ptp:backlog-edit` any settling edit on a **stale `in-progress`** entry (`claim`/`disown`/`rerun anyway`/`promote`/`dismiss`, and cancellation from a stale `in-progress`) | reconciliation appends to `changeEpics`/`attributionWarnings` + the **mandatory `runBaseline` clear** + `status` | **body**, then `Status` | **REFUSE** |
| `/ptp:backlog-edit` repair with **non-null** `runBaseline` | routed through recovery → as above | **body**, then `Status` | **REFUSE** |
| `/ptp:backlog-run` WRITE 0 (take) | `runBaseline` (set) + `status: in-progress` | **body**, then `Status` | **REFUSE — whole command** |
| `/ptp:backlog-run` WRITE 1 (record link) | `changeEpics`, `attributionWarnings`; **no commit stage** | **body** | unreachable (the run already refused) |
| `/ptp:backlog-run` WRITE 2 (settle) | the `runBaseline` clear, the halt-path `notes` append, + `status` | **body**, then `Status` | unreachable (as above) |
| `/ptp:backlog-continue` resume write, `runBaseline` **null** | the clear (**`skipped-identical`**) + `changeEpics` retention (**plans no row**) + `status: done` | `Status` **only** | **SURVIVES** |
| `/ptp:backlog-continue` resume write, `runBaseline` **non-null** (hand edit) | a real clear + `status` | **body**, then `Status` | **REFUSE** |
| `/ptp:backlog-continue` **issue-text fix-pass flow** | none — *"No status transition"* | none | **UNAFFECTED** — it performs no board write at all |

**A self-consistency check worth stating in the contract.** Because `/ptp:backlog-run` refuses **before
taking any epic**, no ptp writer can produce a live `runBaseline`. So the recovery/reconciliation surface
that becomes unperformable is also a surface ptp can no longer create work for: it is reachable only from
**pre-existing** or **hand-edited** state. The refusals do not strand a state ptp is still manufacturing.

## 8. Refusal placement — why earliness is a design property here

A refusal arriving after irreversible work is nearly as bad as a late failure, so each writer evaluates at
the earliest decidable point:

| Writer | Point | What it prevents |
|---|---|---|
| `/ptp:backlog-add` | an **outer-session aborting precondition** after configuration + preflight, **before the branch guard** | a branch being cut and a main run spawned for a write that can never happen. Decidable from the affordance table alone — no board read is needed to know creation is unperformable. Mirrors `/ptp:backlog-run`'s existing precondition-3 placement, so the shape is precedented rather than invented |
| `/ptp:backlog-edit` | immediately after the instruction is classified into a mutation set (step 4.3) | composing mutations and taking a snapshot for a write that cannot be dispatched. The mutation set is the earliest point at which the carriers are known |
| `/ptp:backlog-run` | with the three aborting preconditions, **before the branch guard and before any `/ptp:full`** | **the worst outcome in this change**: applying a whole epic's code that the backlog can never record, leaving no durable link between the branch and the entry |
| `/ptp:backlog-continue` | at **target selection**, and again on the pre-dispatch snapshot | driving `/ptp:review-full` to convergence and `/ptp:archive` across every prefix, then discovering the settling write cannot be dispatched. **Both emit the same refusal text**, so a user never sees two differently-worded versions of one condition |

The duplicate check in `/ptp:backlog-continue` is deliberate and is the one place the design accepts
redundancy: the early check reads the target's `runBaseline` at selection, and a hand edit landing between
selection and the snapshot is caught by the second. The residual falls under `ptp-backlog`'s existing
attestation that no human is concurrently editing the board.

## 9. The `ready`-verdict gap, and why it is closed here rather than in `0047_01`

`ptp-github-projects-mcp` is explicit that a `ready` verdict means *the required tools are callable*.
Under the consolidated shape that is still true and still useful — `projects_write` **is** callable — but
it no longer implies that a backlog write is performable, because performability is now a property of
**carriers**, which that skill does not model.

Redefining the verdict would reach into `0047_01`'s surface. Instead the gap is closed by two obligations
that live entirely in the write path:

1. the **affordance table** is the single authority on performability, and `ptp-backlog-write` says in its
   own voice that `ready` establishes callability and never performability; and
2. **every writer states its own performable surface up front** — by proceeding, or by the refusal — so a
   `ready` verdict is never the last thing a user hears before an unperformable write.

Where `/ptp:backlog`'s **rendering** should also carry that statement is `0047_01`/`0047_03`'s surface and
is deliberately left to them; this slice's non-goals say so.

## 10. Tradeoffs accepted, recorded rather than hidden

- **Over-refusal on title (§2.1).** Accepted; cost is one table row if a later slice establishes it.
- **Capability loss with no ptp-side remedy.** `/ptp:backlog-add` and `/ptp:backlog-run` are gone on this
  transport. The remedy is Option B in `proposal.md` — a coordinated carrier remap onto custom fields —
  which is a separate epic with a board-setup migration, and this slice does not smuggle it in.
- **A user can still reach a stale `in-progress` entry that ptp cannot settle.** Only if it pre-exists or
  is hand-made (§7). The refusal must say so and direct a hand edit; no partial settlement is offered,
  because settling `status` without the mandatory `runBaseline` clear is exactly the permanent-phantom
  outcome `ptp-backlog`'s *Every settling edit clears `runBaseline`* rule exists to prevent.
- **Redundant check in `/ptp:backlog-continue` (§8).** Accepted for the cost it avoids.
- **The contract keeps machinery it can no longer reach (§6).** Accepted deliberately: stability of the
  enumeration beats a contract that shrinks and re-grows per transport.
