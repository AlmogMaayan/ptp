# Design — `0047_03_backlog-read-path-transport-fit`

> The architectural drill-down. `proposal.md > Design` is the summary; this is the substance.
> Source: `openspec/changes/0047_03_backlog-read-path-transport-fit/brainstorm.md`.
>
> **Authority order.** Where this file and `tasks.md` disagree, **this file wins**. Where this file and
> the spec deltas under `specs/` disagree, **the deltas win**.

---

## §0. The evidence, quoted

Every decision below rests on two evidence tiers. They are ranked, and the ranking is load-bearing.

### §0.1 Tier 1 — the live fetched tool schemas (authority)

Fetched this session from the deferred-tool listing for namespace `mcp__mcp-github-git37__`. **No
Projects tool was called**; fetching a schema is read-only, and no board is configured.

**`projects_list`** — `method` enum: `list_projects`, `list_project_fields`, `list_project_items`,
`list_project_status_updates`. Input properties: `after`, `before`, `field_names`, `fields`, `method`,
`owner`, `owner_type`, `per_page`, `project_number`, `query`. Required: `method`, `owner`.

| Input | Type | Description, verbatim |
|---|---|---|
| `fields` | `array<string>` | *"Field IDs to include when listing project items (e.g. [\"102589\", \"985201\"]). **CRITICAL: Always provide to get field values. Without this (and without 'field_names'), only titles returned.** Mutually exclusive with 'field_names' — provide one, not both. Only used for 'list_project_items' method."* |
| `field_names` | `array<string>` | *"Field names to include when listing project items (e.g. [\"Status\", \"Priority\"]). **Resolved server-side to field IDs** — pass this instead of 'fields' when you only know the human-readable names. **Names that fail to resolve return a structured error.** Mutually exclusive with 'fields'…"* |
| `query` | `string` | *"Filter/query string. For list_projects: filter by title text and state (e.g. \"roadmap is:open\"). **For list_project_items: advanced filtering using GitHub's project filtering syntax.**"* |
| `per_page` | `number` | *"Results per page (max 50)"* |
| `after` | `string` | *"Forward pagination cursor from previous pageInfo.nextCursor."* |
| `before` | `string` | *"Backward pagination cursor from previous pageInfo.prevCursor (rare)."* |

**`projects_get`** — `method` enum: `get_project`, `get_project_field`, `get_project_item`,
`get_project_status_update`. Required: `method`.

| Input | Type | Description, verbatim |
|---|---|---|
| `item_id` | **`number`** | *"The item's ID. Required for 'get_project_item' method."* |
| `status_update_id` | **`string`** | *"The **node ID** of the project status update. Required for 'get_project_status_update' method."* |
| `fields` / `field_names` | `array<string>` | *"**If neither 'fields' nor 'field_names' is provided, only the title field is included.**"* |

**`projects_write`** — `method` enum: `add_project_item`, `update_project_item`,
`delete_project_item`, `create_project_status_update`, `create_project`, `create_iteration_field`.

| Input | Type | Description, verbatim |
|---|---|---|
| `item_id` | **`number`** | *"The project item ID. Required for 'delete_project_item'. For 'update_project_item', provide either item_id, or (item_owner + item_repo + issue_number) to resolve the item by issue."* |

**Two facts the schemas establish on their own.**

1. **The schemas document inputs only.** No tool description states a return shape beyond the two
   "only titles returned" remarks. So they settle §2 (archive) and §6 (field values) outright, and
   they settle §3 (body), §4 (identity), and §5 (project metadata) **only in the negative direction**:
   nothing promises a body, a node id, or a URL.
2. **Where this server means a node id, it says so and types it `string`.** `status_update_id` is
   documented as *"The node ID of…"*; every item-addressing input on both `projects_get` and
   `projects_write` is typed `number`. That contrast is authorial signalling inside one schema, and it
   settles the **write** direction of §4 regardless of what any response carries.

### §0.2 Tier 2 — the server's own source (corroboration only)

Read from `github/github-mcp-server@HEAD` via ordinary read-only repository tools
(`pkg/github/minimal_types.go`, `pkg/github/projects.go`). Verbatim:

```go
type MinimalProjectItem struct {
    ID          int64                          `json:"id"`
    NodeID      string                         `json:"node_id,omitempty"`
    ContentType string                         `json:"content_type,omitempty"`
    Content     *MinimalProjectItemContent     `json:"content,omitempty"`
    Fields      []MinimalProjectItemFieldValue `json:"fields,omitempty"`
    ArchivedAt  string                         `json:"archived_at,omitempty"`
    CreatedAt   string                         `json:"created_at,omitempty"`
    UpdatedAt   string                         `json:"updated_at,omitempty"`
    Creator     string                         `json:"creator,omitempty"`
}

type MinimalProjectItemContent struct {
    ID          int64    `json:"id,omitempty"`
    NodeID      string   `json:"node_id,omitempty"`
    Number      int      `json:"number,omitempty"`
    Title       string   `json:"title,omitempty"`
    State       string   `json:"state,omitempty"`
    StateReason string   `json:"state_reason,omitempty"`
    HTMLURL     string   `json:"html_url,omitempty"`
    Repository  string   `json:"repository,omitempty"`
    Author      string   `json:"author,omitempty"`
    Assignees   []string `json:"assignees,omitempty"`
    Labels      []string `json:"labels,omitempty"`
    Milestone   string   `json:"milestone,omitempty"`
    Comments    int      `json:"comments,omitempty"`
    Draft       bool     `json:"draft,omitempty"`
    Merged      bool     `json:"merged,omitempty"`
    CreatedAt   string   `json:"created_at,omitempty"`
    UpdatedAt   string   `json:"updated_at,omitempty"`
    ClosedAt    string   `json:"closed_at,omitempty"`
    MergedAt    string   `json:"merged_at,omitempty"`
}
// ^ no body field of any kind, on any content type

type MinimalProject struct {
    ID, NodeID, Owner, Creator, Title, Description, Public,
    ClosedAt, CreatedAt, UpdatedAt, DeletedAt, Number,
    ShortDescription, DeletedBy, OwnerType
}
// ^ short_description present; no url, no readme

type MinimalProjectItemFieldValue struct {
    ID       int64  `json:"id,omitempty"`
    Name     string `json:"name,omitempty"`
    DataType string `json:"data_type,omitempty"`
    Value    any    `json:"value,omitempty"`
}
type minimalProjectOptionValue struct {
    ID    string `json:"id,omitempty"`
    Name  string `json:"name,omitempty"`
    Color string `json:"color,omitempty"`
}
```

and, in `listProjectItems`:

```go
opts := &github.ListProjectItemsOptions{
    Fields: fields,
    ListProjectsOptions: github.ListProjectsOptions{
        ListProjectsPaginationOptions: pagination,
        Query:                         queryStr,
    },
}
```

Further corroborating facts from the same source: `listProjectFields` returns
`{"fields": …, "pageInfo": …}` and is therefore **paginated**; `pageInfo` is
`{hasNextPage, hasPreviousPage, nextCursor, prevCursor}`; `getProjectItem` and `listProjectItems`
marshal through the **same** `convertToMinimalProjectItem`, so the get and the list return the
identical item shape; all three content converters (issue, pull request, draft issue) populate
`Title` and never a body.

**Why this is Tier 2 and not Tier 1.** HEAD is **not** the build in this session: HEAD's
`projects_write` carries a `node_id` reference variant and an `update_project_items` batch method that
the fetched schema does not expose. The source therefore proves the shape *family* and the direction
of travel; it does not pin the live build. Every rule below is consequently written as
**schema-derived at preflight time**, never as a hardcoded fact about one server, and where the two
tiers disagree the **schema wins**.

### §0.3 The reachability audit

| # | Entry slot | Carrier | Reachable | Route / verdict |
|---|---|---|---|---|
| 1 | `id` | item node id | **yes** | `node_id` on the item payload (§4) |
| 2 | `title` | item content title | **yes** | `content.title`, all three content types |
| 3 | `description` | body prose before the sentinel | **no** | §3 |
| 4 | `status` | `Status` SINGLE_SELECT | **conditionally** | only when `fields`/`field_names` is passed (§6) |
| 5 | `changeEpics` | body block key | **no** | §3 |
| 6 | `attributionWarnings` | body block key | **no** | §3 |
| 7 | `runBaseline` | body block key | **no** | §3 |
| 8 | `createdAt` | item stamp | **yes** | `created_at`, normalized |
| 9 | `updatedAt` | item stamp | **yes** | `updated_at`, normalized |
| 10 | `notes` | body block key | **no** | §3 |

| Board-level value | Reachable | Route / verdict |
|---|---|---|
| project title | **yes** | `title` |
| project URL | **no** | §5.1 |
| `shortDescription` (marker, primary) | **yes** | `short_description` |
| `readme` (marker, fallback) | **no** | §5.2 |
| `Status` field id / type / options | **yes** | `list_project_fields`, **paged** (§6) |
| handle `itemId` | **yes** | numeric `id` (§4) |
| handle `contentType` | **yes** | `content_type` |
| handle `isArchived` | **yes**, but see §2 | `archived_at` present ⇒ archived |

---

## §1. Ownership and blast radius

Three files change, and three deliberately do not.

| File | In scope | Why |
|---|---|---|
| `skills/ptp-backlog/SKILL.md` | **yes** | owns the carrier table, the read protocol, the mask, the handle table, the version gate, degraded scope |
| `commands/backlog.md` | **yes** | owns every rendering of the above |
| `skills/ptp-backlog-run/SKILL.md` | **yes** | owns the withheld-ready-set refusal, which now fires always |
| `skills/ptp-github-projects-mcp/SKILL.md` | **no** | slice `0047_01` is concurrently rewriting its tool table; and the `archiveReachable` determination rule **already yields `false`** on the live schema with no edit — this slice *applies* the rule (§2), it does not change it |
| `skills/ptp-backlog-write/SKILL.md`, `commands/backlog-add.md`, `commands/backlog-edit.md`, `commands/backlog-continue.md` | **no** | every write is slice `0047_04` |
| `README.md` | **no** | no user-facing setup change; the board setup is unaltered |

**The non-restatement discipline is unchanged.** The store contract, the entry model, the mapping, the
read protocol, the problem codes, the identity rule, and the ready-set definition live in
`skills/ptp-backlog/SKILL.md` **only**; `commands/backlog.md` cites and renders. No `mcp__…` literal is
composed anywhere. **Bare method and tool names may be written** — `projects_list`,
`list_project_items`, `fields`, `per_page` — because the containment invariant is over the **namespace
prefix**, not over tool names, and slice 01 puts the same bare names in the required-tool table.

---

## §2. `archiveReachable` — bound `false`

### §2.1 The rule being applied

`skills/ptp-github-projects-mcp/SKILL.md` §*Archive reachability* admits exactly one route to `true`:

> the resolved `list_project_items` tool's **fetched schema** exposes an explicit affordance for
> including archived items (an include-archived parameter, filter, or **equivalent documented input**)
> → **`true`** — *the only route to `true` — a documented input, read off the schema the lookup
> returned*

with three absolutes: **never inferred from a result set**; **fails closed**; **never changes the
verdict**.

### §2.2 The determination

The only candidate input is `query`. It does **not** qualify, on three independently sufficient
grounds:

1. **A filter narrows; an include-archived affordance widens.** Nothing states the filter's domain
   contains archived items, and if the underlying connection excludes them no filter expression
   reaches them. Tier-2 corroboration: `ListProjectItemsOptions` carries only `Fields` and `Query` —
   no archive control of any kind.
2. **The grammar is not enumerated in the schema.** *"GitHub's project filtering syntax"* is a
   free-text pointer at an external, versioned grammar. The rule demands a **documented input**; a
   free-text string whose accepted qualifiers the schema does not list is not documentation of an
   include-archived qualifier. Admitting it would let any tool with a generic `query` parameter claim
   `true`, which drains the rule of content.
3. **It could only be confirmed by trial, which is forbidden.** The only way to learn whether some
   qualifier widens the set is to call and count — and *"a complete fetch of a board with no archived
   cards is byte-identical to an archive-limited fetch"*.

A fourth candidate — reading the presence of `archived_at` on the response type as evidence — is
rejected for the same reason at one remove: it is inference from the **response shape**, not from a
documented **input**, and a field that would carry a stamp *if* an archived item were returned says
nothing about whether one can be.

> **Bound: `archiveReachable` resolves `false` for the consolidated transport.**

### §2.3 The consequence, unsoftened

- The read runs under **degraded scope on every invocation**.
- The **ready set is withheld on every invocation**.
- **`/ptp:backlog-run` can never take an epic**: its first recomputation refuses at the top of the
  iteration, and that refusal is the run's terminal state.

No new machinery is invented. `skills/ptp-backlog-run/SKILL.md` §*Recomputation* already carries the
correct branch (*"A withheld ready set is not an empty one… the runner **refuses at the top of that
iteration**… It does **NOT** classify the iteration as the empty-recomputed-ready-set terminal
state"*). What changes is that the branch fires **always** rather than rarely, so its cause string —
and the view's scope note — must explain a **permanent** condition and name the repair seam, rather
than reading as a transient hiccup.

### §2.4 The repair seam, and the alternative not taken

**The seam is free.** The moment a resolved transport's fetched schema documents an include-archived
input, `archiveReachable` becomes `true` by the existing rule **with no contract edit at all**. That is
precisely why the rule is schema-derived per resolved tool rather than hardcoded, and it is why §1
leaves `ptp-github-projects-mcp` untouched.

**The alternative that would un-brick the runner, recorded and not taken:** redefine the ready set to
**exclude archived entries**. If an archived card is by definition not runnable work, the hazard the
withholding exists to prevent — an unreachable archived `ready` entry belonging at the head of the
order — **dissolves**, and the ready set may be shown under `archiveReachable: false`. It is sound and
it is the only route that restores the runner without weakening a safety property. It is not taken
here because it changes `ptp-backlog`'s ready-set predicate — stated as *"a single equality on
`status`"* gaining *"no second disjunct"* — and changes *"an archived item is an ordinary entry"*.
That is a semantic change to the backlog model, not a reconciliation of the contract with its
transport, and bundling it into a transport-fit slice would hide a behavior change (archive a card and
it silently stops being run) inside a bug fix. It is written out in full here and in `brainstorm.md`
§3 so a later change can take it deliberately without re-deriving the argument.

---

## §3. The item body — unreachable, masked, never defaulted

### §3.1 The finding

The body is **not reachable** through `list_project_items` or `get_project_item`. No content type —
issue, pull request, or draft issue — carries a body field in the returned payload, and the tool
descriptions promise only title plus explicitly-requested **project fields**, which the body is
neither: it is not a project field, so no `fields` / `field_names` value can request it.

The body carries **five** entry slots: the prose is `description`, and the sentinel-fenced block
carries `changeEpics`, `attributionWarnings`, `runBaseline`, and `notes`.

### §3.2 The routing decision

Three alternatives were weighed and rejected in `brainstorm.md` §4: defaulting the slots to their
empty values (forbidden by *`unavailable` is not empty* — it makes the entry **assert** claims it does
not support); raising `malformed-entry` on `description` for every entry (an unreachable body is a
**transport capability limit, not a document defect** — the identical doctrine *Degraded scope*
already applies to archived items, and this would withhold the ready set for a false reason while
telling users to repair cards that are fine); and fetching the body out of band via `issue_read` /
`pull_request_read` (widens slice 01's required-tool table; **cannot cover `DraftIssue`**, whose body
is reachable only through GraphQL; and would split entries into **two reachability classes by content
type**, which *"Every board item is an entry"* and *"There is no unmanaged-item concept"* exist to
prevent).

> **Bound: the five body-carried slots are covered by the unavailable mask on every entry, under a
> second, distinct cause — `body-unreachable`.** No problem code is raised, no empty value is
> substituted, and the mask's existing rendering discipline applies unchanged.

### §3.3 Why the second cause must stay distinct from the first

| | malformed block (existing cause) | body unreachable (new cause) |
|---|---|---|
| Slots masked | the four block keys | those four **plus `description`** |
| Problem raised | `malformed-entry` on `description` | **none** — a capability limit |
| Scope | the affected entry | **every** entry, board-wide |
| Reported reason | the body is broken | the transport does not return bodies |
| Repair | fix the card | none available to the user; a transport seam |

Collapsing the two would tell a user their cards are malformed when they are not, and would make every
board on this transport structurally defective for a reason that is not true of the board at all.

### §3.4 The three consumers that would otherwise emit a false negative

Each currently reads a masked field and would render an answer indistinguishable from a healthy one —
the worst available failure mode.

1. **The stale `in-progress` flag** reads `runBaseline`. With it masked the flag is **neither raised
   nor silently dropped**: staleness is **undeterminable** for that entry and the view says so.
   Rendering "not stale" would assert a null baseline the read never saw.
2. **The entries table's `changeEpics` cell** already has the right rule — `unavailable`, never a
   count, never `0` — and now fires on **every** row; the reason line must attribute it to the
   transport, not to a broken block.
3. **The Recommendation** is gated on *"any entry is `blocked` with a non-empty `changeEpics`, or any
   entry is `in-review` with a non-empty `changeEpics`"*. With `changeEpics` masked the predicate is
   unevaluable: the view **neither recommends `/ptp:backlog-continue` nor asserts there is nothing to
   continue**, and states which input it lacked.

### §3.5 The write-path statement (made here, designed in slice 04)

The mask does **not** make the store writer-ineligible: it raises no problem code, and eligibility
refuses only past a **fatal** problem — the same reasoning *Degraded scope* already records. What it
establishes is narrower and sufficient:

> **A writer that must preserve the body cannot proceed**, the *"preserved byte-for-byte"* and
> *"never destroy the user's text"* obligations both being defined over a body the read never
> obtained.

Slice `0047_04` owns the writer's refusal. This slice states the fact and stops.

---

## §4. Identity — node id **and** numeric `item_id`

### §4.1 The finding

The two questions the brief posed as alternatives are **both yes**, and the reconciliation is a split
of roles:

- the item payload emits `node_id` (opaque string) **and** `id` (numeric);
- **every item-addressing input** on `projects_get` and `projects_write` is typed `number`.

### §4.2 The binding

> **The node id remains the entry `id` and the handle table's key** (`0045_01`, unchanged). **The
> numeric `id` is bound as the handle table's `itemId`** and is the **only** value any
> `get_project_item` / `update_project_item` / `delete_project_item` may pass as `item_id`.

The declared handle shape `nodeId → { itemId, contentType, isArchived }` needs **no restructuring** —
it turns out to be exactly right. What changes is that every cell acquires a concrete, non-optional
binding, and `itemId` stops being decorative:

| Cell | Bound to | Note |
|---|---|---|
| key `nodeId` | item payload `node_id` | the entry's `id`; the copy-paste column; `/ptp:backlog-edit`'s target |
| `itemId` | item payload numeric `id` | **the address every call takes**; typed `number` on all three methods |
| `contentType` | `content_type` | draft issue / issue / pull request |
| `isArchived` | `archived_at` **present and non-empty** | see §4.4 |

### §4.3 The fail-closed rule when a payload carries no `node_id`

`node_id` is `omitempty` in the Tier-2 source and the Tier-1 schema documents **no** response shape,
so its presence cannot be assumed. `ptp-backlog` currently claims `id`'s requirement is *"satisfied by
construction: the transport supplies a node id on every board item"* — a claim this audit cannot
underwrite.

Alternatives rejected: **falling back to the numeric id as `id`** (a silent identity substitution — it
changes what the entry's identity *is*, breaks the opaque-string rule, changes what a user copies out
of the node-id column, and hands `/ptp:backlog-edit` a target of a different kind); **masking `id`**
(impossible — it keys the canonical order, the handle table, the problem sort key, and every write).

> **Bound: a returned item payload carrying no `node_id`, or no numeric `id`, is `unparseable-file` —
> fatal, board-level, naming the offending item by whichever identifier it does carry.**

`unparseable-file`'s definition already fits exactly: *"the board **was obtained** and its content
could not be turned into the in-memory document — a field response of an unexpected shape, **an item
payload not interpretable at all**"*. It is board-level and names no entry, which is correct: the
offending item cannot be named by the identifier it lacks.

The construction claim is therefore **narrowed rather than deleted**: satisfied by the transport's
payload carrying a node id, with a payload that does not being a fatal transport-shape defect rather
than an entry-level problem. `malformed-entry` remains unraisable on `id`, and `duplicate-id` remains
non-existent — both unchanged.

### §4.4 `isArchived` under `archiveReachable: false`

Derived from `archived_at`, it will be uniformly `false`, because no archived item is returned to
carry the stamp. That is **consistent**, not a claim that the board holds no archived items, and the
scope note's board-archived list being empty must **never** be rendered as "no archived entries". The
existing render-when-non-empty rule already produces the right behavior; the degraded-scope note
carries the honest statement.

### §4.5 What slice `0047_04` inherits

1. **Writes address items by the numeric `itemId` from the handle table, never by the node id.**
   Passing an opaque node-id string to an `item_id` typed `number` is a type error, not a near-miss.
2. **The handle table is a required input to every write**, not an optional convenience — there is no
   other route from an entry's `id` to a callable address.
3. **`add_project_item` cannot create a draft issue** on the fetched schema (it requires `item_owner`
   + `item_repo` + `issue_number` or `pull_request_number`), and W1's *"capture and retain the item's
   board node id"* must take `node_id` from the creation response under §4.3's same fail-closed rule.
   Flagged, not decided — slice 04's.
4. **The body-preservation obligation cannot be met** under a transport that does not return bodies
   (§3.5).

---

## §5. The project payload

### §5.1 The URL

`MinimalProject` carries `title`, `number`, `short_description`, `description`, `node_id`, `owner`,
`owner_type` and stamps — and **no URL**. `commands/backlog.md` currently renders the title and URL as
`unavailable` *"on any path that never retrieved the project"*. This is a **new fourth case**: the
project *was* retrieved and the URL still is not available, so the rule must widen.

**Composing** `https://github.com/{users|orgs}/{owner}/projects/{n}` from `owner`, `owner_type`, and
`number` is rejected under the same doctrine as *"compose no `mcp__` literal"*: a composed identifier
that is wrong points a user at **someone else's board**, and the value is decorative — nothing in ptp
follows the link.

> **Bound: the project URL renders `unavailable` on every path, including a fully successful read, and
> the header states that the transport does not return it.**

### §5.2 The readme and the version gate

`MinimalProject` carries **no readme**; `short_description` is present, so the marker's **primary**
source works fully.

**Every refusing direction of the gate survives**: a marker parsing above the supported version, or a
present-but-malformed marker, is found in `short_description` and still refuses. Only the *fallback*
is lost, and it could only ever have promoted an absent marker to a present one.

Rejected: **treating the unreachable readme as fatal** — the gate's own justification for reading an
absent marker as v1 (*"Treating it as fatal would make **every pre-existing board unviewable**, which
is this contract's purpose negated"*) applies here with more force, since it would be fatal for
**every** board on this transport. Also rejected: **re-pointing the fallback at the payload's
`description` field** — `description` is not the readme; re-pointing would invent a new marker
location and silently change which string a user must edit. Stated explicitly so a later maintainer
does not "fix" it this way.

> **Bound: the readme limb of the marker's precedence rule is inert under this transport. The v1
> assumption stands, and the rendering says why.**

Exact replacement wording for the assumed case, `commands/backlog.md`:

`1 (assumed — no version marker in the board's short description; the project README is not reachable through the resolved transport)`

never a bare `1`, and never the current *"no version marker on the board"*, which would assert the
readme was checked and found empty.

---

## §6. The read dispatch — getting `Status` at all

### §6.1 The defect being fixed

`list_project_items` returns **only titles** unless `fields` or `field_names` is passed, and the read
protocol as written passes neither. So with slice 01 landed and every tool callable, **every item
would come back with no field values**, `Status` would read as unset for every card, every entry would
raise `malformed-entry` on `status`, and the ready set would be withheld — a second, entirely
independent route to the same dead end as §2. This is the one question in the slice with a clean,
complete fix.

### §6.2 The bound dispatch

Replacing `skills/ptp-backlog/SKILL.md` READ steps 2, 2b, and 3:

```
READ (steps 2–3), on the consolidated method-dispatch carriers:

  2.  projects_get { method: "get_project", owner, owner_type, project_number }
      → the project's TITLE and its SHORT DESCRIPTION (the marker's primary source).
        The project URL is NOT carried by this payload — it renders `unavailable`.
        The project README is NOT carried by this payload — the marker's readme
        limb is inert (§5.2).
        not obtained → the `unreachable-store` outcome. STOP.

  3a. projects_list { method: "list_project_fields", owner, owner_type,
                      project_number, per_page: 50, after: <cursor> }
      — PAGED TO EXHAUSTION: after = the previous page's pageInfo.nextCursor,
        looping while pageInfo.hasNextPage.
      Over the returned field descriptors apply THIS contract's OWN normalization
      (case-insensitive, surrounding whitespace trimmed, nothing further inferred)
      and establish, before any item call:
        · the `Status` field's PRESENCE      → absent ⇒ `malformed-file`, FATAL
        · its type is SINGLE_SELECT          → otherwise ⇒ `malformed-file`, FATAL
        · a normalized-name COLLISION        → `malformed-file`, FATAL, naming both
        · its FIELD ID                       → the value passed at 2b
        · its OPTION NAMES, verbatim and in board order → returned by the read
      a page not obtained → the `unreachable-store` outcome. STOP.

  2b. projects_list { method: "list_project_items", owner, owner_type,
                      project_number, fields: [ <the Status field id from 3a> ],
                      per_page: 50, after: <cursor> }
      — PAGED TO EXHAUSTION, by the same cursor rule.
      a page not obtained, or the loop not reaching hasNextPage: false
        → the `unreachable-store` outcome. STOP.
```

**The field read now precedes the item read**, which is a real ordering change and not a
presentational one: the `Status` field id is an **input** to the item call, so the two steps acquired
a dependency the old numbering did not have. The step **labels** `2`, `2b`, `3` are retained so every
existing citation of "step 3" (the option names the read returns) and "step 2b" (the paged item fetch)
still resolves; only their **order of execution** and their content change, and the protocol says so
in place.

### §6.3 Why `fields` (ids) and never `field_names`

Two independent reasons; the second is the non-obvious one and is the single most consequential piece
of wiring in the slice.

1. **`field_names` resolution is server-side with unspecified matching semantics.** This contract owns
   a specific normalization — case-insensitive, whitespace-trimmed, *"Nothing further is inferred: a
   differently-named field (`Status #`, `State`) is a **missing** field, not a fuzzy match"* —
   and delegating it to an opaque server-side resolver would make the board's field-matching rule
   whatever the server does that week. Resolving the id at 3a keeps the rule where the contract puts
   it.
2. **`field_names` turns a board defect into a transport error.** *"Names that fail to resolve return
   a structured error."* A board with no `Status` field is a `malformed-file` — a **fatal board
   defect** the view must name as such, with the carrier and the type it must have. Passed through
   `field_names`, that same condition arrives as a tool error, and a tool error after the preflight is
   the **`unreachable-store` outcome**. One condition, two different renderings, decided by nothing
   but which input ptp happened to choose. Resolving the id at 3a means the missing-`Status` case is
   decided **from the field list and never reaches the item call at all**.

### §6.4 Why the field read must be paged

`list_project_fields` returns a `pageInfo` — it is a paginated connection, and `per_page` caps at 50.
A board carrying more than fifty custom fields would truncate the field page, and a truncated page
that happens not to contain `Status` would produce a **false fatal `malformed-file`** against a
perfectly good board. This is the direct analogue of `ptp-github-projects-mcp`'s own anti-truncation
rule — *"reading that truncation as absence would manufacture a false … verdict"* — applied to the
field read rather than to the tool probe.

### §6.5 Reading the value

Item field entries are `{id, name, data_type, value}`; a single-select `value` is
`{id, name, color}`.

- **Match on `value.name`** through the resolved option table — case-insensitively, whitespace-trimmed
  — unchanged.
- **`value.id` and `value.color` are read into nothing.** The existing prohibition on inferring
  anything from an option's order, position, or colour now has concrete fields to name.
- An item returning **no field entry for `Status`** is the real Projects state *no `Status` set* —
  already `malformed-entry` on `status`. It must never be conflated with *ptp did not ask for the
  field*, which after this change cannot occur, because the read always asks.

### §6.6 What just works, stated so a reader does not re-derive it

`content.title` → carrier 2; item `created_at` / `updated_at` → carriers 8 and 9, normalized as
already specified. The canonical order depends on `createdAt`, so its reachability is worth stating
rather than leaving to inference. The `Status` option names the read returns — consumed by the
missing-status-option advisory and by the write path's option selection — come from **3a**, which is
where they already came from; that consumer contract is unchanged.

---

## §7. Error handling — the exit map

Every condition this slice touches, and where it lands. Nothing new is added to the four-code problem
vocabulary, and `unreachable-store` remains not-a-code.

| Condition | Outcome | Rendering |
|---|---|---|
| project payload not obtained | `unreachable-store` | short fatal form |
| a field page not obtained | `unreachable-store` | short fatal form |
| an item page not obtained, or the page loop not completing | `unreachable-store` | short fatal form |
| `Status` field absent from the paged field list | `malformed-file`, **fatal** | short fatal form; the advisory is withheld, as already ruled |
| `Status` present, not SINGLE_SELECT | `malformed-file`, **fatal** | short fatal form |
| two field names normalizing to `Status` | `malformed-file`, **fatal**, naming both | short fatal form |
| version marker in `short_description` > supported | `unsupported-version`, **fatal** | short fatal form |
| version marker in `short_description` present and invalid | `malformed-file`, **fatal** | short fatal form |
| no marker candidate in `short_description` (readme unreachable) | **not a defect** — v1 assumed | §5.2's exact wording |
| item payload with no `node_id` or no numeric `id` | `unparseable-file`, **fatal** | short fatal form |
| item with no field entry for `Status` | `malformed-entry` on `status`, structural | entry renders; ready set withheld |
| item's `Status` option outside the resolved table | `malformed-entry` on `status`, structural | entry renders; ready set withheld |
| body unreachable (**every** entry) | **no problem code** | five slots `unavailable`; scope note states the cause |
| archived items unreachable (**every** read) | **no problem code** | ready set withheld; scope note states the cause and the seam |
| project URL absent from the payload | **no problem code** | header renders `unavailable` and says why |

**Two orderings that matter.** The `malformed-file` decisions all happen at **3a**, before any item
call — so a board defect is never laundered into a transport error. And the **`unreachable-store`
outcome remains distinct from "no entries yet" at the level of the value returned**, unchanged: a
board whose item pages fail is never an empty backlog.

---

## §8. Exact replacement text

The apply phase transcribes these; `tasks.md` cites this section per task.

### §8.1 `skills/ptp-backlog/SKILL.md` — the construction claim (§*Entry object*)

Replace:

> **`id`'s requirement is satisfied by construction:** the transport supplies a node id on every board
> item, so a read cannot produce an entry without one.

with:

> **`id`'s requirement is satisfied by the transport's item payload carrying a node id.** Where a
> payload carries **no node id — or no numeric item id —** the read does **not** substitute one and
> does **not** produce a partial entry: it is `unparseable-file`, **fatal**, naming the offending item
> by whichever identifier it does carry (*Problem codes* below). Falling back to the numeric handle
> would silently change what an entry's identity *is* — the value a user copies from the node-id
> column and hands `/ptp:backlog-edit` — which is the one substitution this contract may never make.

### §8.2 `skills/ptp-backlog/SKILL.md` — new subsection after §*The item body — prose, then a sentinel block*'s malformed-body material, immediately before §*`unavailable` is not empty*

> #### When the body itself is unreachable
>
> **A transport that returns board items without their body is a transport capability limit, not a
> document defect** — the same standing *Degraded scope* gives an unreachable archived tier. It raises
> **no problem code**, and the read still proceeds.
>
> Under it, **all five body-carried slots are unavailable on every entry**: `description` from the
> prose, and `changeEpics`, `attributionWarnings`, `runBaseline`, and `notes` from the block. This is a
> **second, distinct cause** of the unavailable mask, and it is never merged with the first:
>
> | | a malformed block | an unreachable body |
> |---|---|---|
> | slots masked | the four block keys | those four **plus `description`** |
> | problem raised | `malformed-entry` on `description` | **none** |
> | scope | the one entry | **every** entry |
> | repair | fix the card | none the user holds — a transport seam |
>
> Reporting an unreachable body as a malformed one would tell a user their cards are broken when they
> are not, and would make every board on such a transport structurally defective for a reason that is
> not true of the board at all. The mask therefore **carries its cause**, and every consumer that
> renders it names the right one.
>
> **Three consumers read a masked slot, and none may answer as though it were empty.** A view that
> renders "no links, not stale, nothing to continue" over an unread body is emitting a **false
> negative indistinguishable from a healthy answer** — the failure *`unavailable` is not empty*
> exists to forbid, reached by a shorter path:
>
> - staleness (`runBaseline`) is **undeterminable**, neither flagged nor reported as not-stale;
> - the `changeEpics` cell renders **`unavailable`**, never a count and never `0`;
> - a recommendation gated on `changeEpics` is **not computed**, and its absence is stated rather
>   than rendered as *nothing to continue*.
>
> **It does not make the store writer-ineligible** — it raises no problem code, and eligibility
> refuses only past a **fatal** problem. What it establishes is narrower and sufficient: **a writer
> that must preserve the body cannot proceed**, both the *preserved byte-for-byte* obligation and the
> never-destroy-the-user's-text obligation being defined over a body the read never obtained. Which
> writers those are is the write path's question.
>
> **This is a property of the resolved transport, established from its fetched schema, and it lifts
> the moment a transport returns bodies** — no rule here is a claim about GitHub Projects as such.

### §8.3 `skills/ptp-backlog/SKILL.md` — the version gate's last row (§*The gate*)

Append to the paragraph ending *"The view renders it honestly as `1 (assumed — no version marker on
the board)`."*:

> **Where the resolved transport does not return the project's `readme` at all, the readme limb of the
> precedence rule is inert**, and the `shortDescription` limb decides alone. Every **refusing**
> direction of this gate survives untouched — a marker above the supported version, or a present but
> invalid one, is found in `shortDescription` and still refuses — so only the *fallback* is lost, and
> it could only ever have promoted an absent marker to a present one. An unreachable readme is
> therefore **not fatal**: making it fatal would make every board on such a transport unviewable,
> which is the same outcome this row's own reasoning rejects. The view renders it as
> `1 (assumed — no version marker in the board's short description; the project README is not
> reachable through the resolved transport)`, never as a bare `1` and never as *no version marker on
> the board*, which would assert the readme was checked. The project's other description field is
> **not** a substitute source and the fallback is **never** re-pointed at it: it is not the readme,
> and re-pointing would invent a marker location and silently change which string a user must edit.

### §8.4 `skills/ptp-backlog/SKILL.md` — READ steps 2, 2b, 3

Replace the three step bodies in the fenced `READ:` block with §6.2's text, preserving the step labels
`2.`, `2b.`, and `3.` and the surrounding steps `0`, `1`, `4`, `5`, `6` byte-for-byte. Immediately
below the fence, add:

> **Step 3 runs before step 2b, and the labels are deliberately not renumbered.** The `Status` field's
> **id** is an *input* to the item fetch, so the two steps acquired a dependency the original order did
> not have; the labels are retained because "step 3" (the option names a read returns) and "step 2b"
> (the paged item fetch) are cited by name elsewhere, and renumbering would break those citations for
> zero behavioral gain. Prose cites a step by what it does, never by its position.

### §8.5 `skills/ptp-backlog/SKILL.md` — §*What a read returns*, handle table

Replace the handle line

> 2. a **handle table keyed by the board item's node id** —
>    `nodeId → { itemId, contentType, isArchived }`;

with

> 2. a **handle table keyed by the board item's node id** —
>    `nodeId → { itemId, contentType, isArchived }`, where **`nodeId` is the item payload's node id**
>    (which is also the entry's `id`), **`itemId` is the item payload's *numeric* item id**,
>    `contentType` is the item's content type, and `isArchived` is true exactly when the payload
>    carries a non-empty archived stamp;

and append, after the paragraph beginning *"The table is keyed by the node id"*:

> **The two identifiers are not interchangeable, and the split is the point.** The **node id** is the
> entry's identity — opaque, rendered verbatim as `/ptp:backlog-edit`'s copy-paste target, and the key
> of this table. The **numeric item id** is the **address**: it is what a transport's item-scoped
> methods take, and where they type that input as a number an opaque node-id string is a type error
> rather than a near-miss. So `itemId` is **required, not decorative** — it is the only route from an
> entry's `id` to a callable address, which makes this table a **required input to every write** and
> not a convenience. Neither identifier is ever substituted for the other; a payload carrying neither
> is `unparseable-file` (*Entry object* above).

### §8.6 `skills/ptp-backlog/SKILL.md` — §*Degraded scope*, after the *How the read knows* paragraph

Append:

> **Under a transport whose item-listing method exposes no documented include-archived input,
> `archiveReachable` is `false` and this state is therefore permanent rather than occasional: the ready
> set is withheld on *every* invocation, and a consumer of the ready set — `/ptp:backlog-run` above all
> — can never proceed.** That is stated plainly rather than left to be discovered: it is the difference
> between a view that lists entries and a runner that can never start. A general-purpose **filter**
> input is **not** such an affordance — a filter narrows a result set where an include-archived input
> widens it, and a free-text filter whose accepted qualifiers a schema does not enumerate documents
> nothing. Nor may the affordance be established by **trying** one: a board with no archived cards
> returns exactly what an archive-limited transport returns, which is the inference this fact exists to
> forbid. **The repair is a transport property, not a contract edit** — the fact is derived from the
> resolved tool's fetched schema, so a transport that documents such an input reports `true` and the
> ready set returns with nothing here changed.

### §8.7 `commands/backlog.md` — header rendering

In §*The header's board identity and verdict line*, replace the sentence

> The **project title** and the **URL** require a board call, so on any path that never retrieved the
> project — a preflight that did not admit the read, or a post-preflight failure to obtain it — they
> render as `unavailable`.

with

> The **project title** and the **URL** require a board call, so on any path that never retrieved the
> project — a preflight that did not admit the read, or a post-preflight failure to obtain it — they
> render as `unavailable`. **A value the retrieved project payload does not carry renders `unavailable`
> too, and the header says which**: a successful read is not a promise that every header value came
> back, and where the resolved transport's project payload carries no URL the URL is `unavailable` on
> every path, the successful one included. **It is never composed** from the owner, the owner type and
> the project number: a composed link that is wrong points the user at someone else's board, and
> nothing in ptp follows it.

and, in the version bullet immediately above, replace *"a board with no marker renders
`1 (assumed — no version marker on the board)` rather than a bare `1`"* with

> a board with no marker renders `1 (assumed — no version marker on the board)` rather than a bare `1`,
> and where the resolved transport returns no project README the assumed case renders
> `1 (assumed — no version marker in the board's short description; the project README is not reachable
> through the resolved transport)` — never a bare `1`, and never a wording that asserts the README was
> checked.

### §8.8 `commands/backlog.md` — the mask, the flag, and the recommendation

Append to §*The attention section*, after the four-bullet MUST list:

> **The unavailable mask carries its cause, and the report names it.** A slot may be unavailable
> because an entry's metadata block did not parse — a defect of that card — or because the resolved
> transport does not return item bodies at all, which is a capability limit covering **every** entry
> and no card's fault. The two render differently and are never merged: the first names the entry and
> points at repairing it; the second is reported **once**, in the scope note, naming the transport and
> stating that `description`, `changeEpics`, `attributionWarnings`, `runBaseline`, and `notes` are
> unavailable board-wide. See `ptp-backlog` §*When the body itself is unreachable*, cited and not
> restated.

Append to §*The stale `in-progress` flag*:

> **Where `runBaseline` is covered by the unavailable mask, staleness is undeterminable and is reported
> as exactly that** — the flag is **neither raised nor withheld as "not stale"**. Reporting an entry as
> not stale would assert a null baseline the read never saw, which is the false negative the mask
> exists to prevent, reached through the flag instead of through the cell.

Append to the §*Output* table's Recommendation row description, as a following paragraph:

> **Where `changeEpics` is covered by the unavailable mask the recommendation's predicate is
> unevaluable**, and the view **neither recommends `/ptp:backlog-continue` nor reports that there is
> nothing to continue**: it states that the recommendation could not be computed and names the
> unavailable input. Recommending blindly would send the user into a refusal; reporting nothing to
> continue would assert an emptiness the read never established.

### §8.9 `commands/backlog.md` — the scope note

In §*The scope note*, replace the degraded-scope bullet

> - the **degraded-scope** state and exactly what it withholds (the ready set);

with

> - the **degraded-scope** state and exactly what it withholds (the ready set) — and, where the
>   resolved transport establishes archive unreachability as a **standing** property rather than an
>   occasional one, that the ready set is withheld on **every** invocation and that `/ptp:backlog-run`
>   therefore cannot start, naming the transport-side condition that would lift it;
> - the **unreachable-body** state, reported **once** for the board rather than per entry, naming the
>   five entry slots it makes unavailable;

### §8.10 `skills/ptp-backlog-run/SKILL.md` — §*Recomputation*, the withheld-ready-set paragraph

Append to the paragraph beginning *"**A withheld ready set is not an empty one.**"*:

> **Where the resolved transport establishes archive unreachability as a standing property, this
> refusal fires on the run's *first* recomputation and is therefore the run's terminal state: no epic
> is ever taken.** The refusal SHALL say so — that the ready set is withheld for the whole invocation
> rather than for this iteration, and what would lift it — because a message worded for a transient
> hiccup, repeated against a permanent condition, reads as a bug in the runner rather than a limit of
> the transport. It is still **not** the empty-recomputed-ready-set terminal state, and the run is
> still **not** reported as clean exhaustion: reporting the backlog exhausted when it was never
> readable would be false, and is the one thing this paragraph exists to prevent.

---

## §9. Rollback

Single-commit revert of the three edited files. Nothing is created, migrated, or persisted; no board
is touched; no state exists to unwind. The spec deltas are inert until `/ptp:archive` syncs them, so
reverting before archive leaves `openspec/specs/**` untouched.

## §10. Test plan

The repository ships **prose contracts**, not code, so the test cycle is a targeted `rg` assertion per
task plus `npx -y openspec validate 0047_03_backlog-read-path-transport-fit --strict` at the end.
`tasks.md` carries the exact commands and expected results. Three cross-cutting checks close the
change:

1. **Containment** — `rg -n "mcp__" skills/ptp-backlog/SKILL.md commands/backlog.md skills/ptp-backlog-run/SKILL.md`
   returns nothing, the namespace-literal invariant being unchanged.
2. **Scope** — `git diff --name-only` lists exactly `skills/ptp-backlog/SKILL.md`,
   `commands/backlog.md`, `skills/ptp-backlog-run/SKILL.md`, and files under
   `openspec/changes/0047_03_backlog-read-path-transport-fit/`.
3. **Vocabulary** — no fifth problem code was introduced:
   `rg -n "unparseable-file|unsupported-version|malformed-file|malformed-entry" skills/ptp-backlog/SKILL.md`
   shows the same four names and no other code.
