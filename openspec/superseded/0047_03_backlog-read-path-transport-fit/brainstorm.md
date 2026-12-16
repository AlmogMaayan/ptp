# Brainstorm — 0047_03 backlog read-path transport fit

> Superpowers brainstorm, run in **autonomous mode** (no clarifying questions; ambiguity resolved by
> the fetched schemas and recorded under *Assumptions*). Part of epic 0047. Depends on
> `0047_01_backlog-projects-tool-shape-mismatch`, which establishes the three consolidated carrier
> tools and the method-dispatch rule; this brainstorm treats that as landed and asks the next
> question: **what can that transport actually return?**

---

## 1. The question this slice exists to answer

Slice 01 re-addresses `ptp-github-projects-mcp`'s required-tool table from eight per-verb names onto
the three consolidated method-dispatch carriers `projects_list` / `projects_get` / `projects_write`.
Re-addressing the *names* establishes that the transport is **callable**. It establishes nothing about
whether the **data** `ptp-backlog`'s contract depends on comes back.

That gap is not hypothetical. `ptp-backlog`'s ten-field entry model maps onto five carriers, three of
which are properties of the item payload (`title`, the **body**, and the two board stamps) and one of
which is a custom field value (`Status`). The consolidated tools' own descriptions promise only
*"only titles returned"* unless field values are explicitly requested — which is already a direct
contradiction of a read protocol that never requests any. So the honest scope of this slice is a
**carrier-by-carrier reachability audit**, and the binding of every unreachable carrier into the
contract's existing honest-failure machinery instead of into an invented empty value.

Five questions fall out. Three were named in the slice brief; two more surfaced from the schemas and
are in scope because they are the same question about a different carrier.

| # | Question | Bound answer |
|---|---|---|
| Q1 | Does `list_project_items`' `query` input count as `archiveReachable`'s explicit include-archived affordance? | **No — `archiveReachable` is `false`.** Ready set withheld on every invocation. |
| Q2 | Is the item **body** reachable through these methods? | **No.** Five of ten entry slots route through the unavailable mask. |
| Q3 | Does the transport return the GraphQL **node id**, or only the numeric `item_id`? | **Both.** Node id stays the identity; the numeric id becomes the load-bearing call handle. |
| Q4 | Are the project's **URL** and **readme** reachable? | **No.** URL renders `unavailable`; the version gate's readme fallback is inert. |
| Q5 | How is the `Status` field value actually obtained? | Resolve the field **id** from a paged `list_project_fields`, then pass it via `fields`. Never `field_names`. |

---

## 2. Ground truth

### 2.1 The live fetched schemas (primary evidence)

These are the real schemas fetched this session from the deferred-tool listing. No Projects tool was
**called** — fetching a schema is read-only, and no board is configured.

**`projects_list`** — `method` enum: `list_projects`, `list_project_fields`, `list_project_items`,
`list_project_status_updates`. Inputs: `after`, `before`, `field_names`, `fields`, `method`, `owner`,
`owner_type`, `per_page`, `project_number`, `query`.

- `fields` — *"Field IDs to include when listing project items… **CRITICAL: Always provide to get
  field values. Without this (and without 'field_names'), only titles returned.** Mutually exclusive
  with 'field_names'… Only used for 'list_project_items' method."*
- `field_names` — *"Field names to include when listing project items… **Resolved server-side to
  field IDs** — pass this instead of 'fields' when you only know the human-readable names. **Names
  that fail to resolve return a structured error.** Mutually exclusive with 'fields'…"*
- `query` — *"Filter/query string. For list_projects: filter by title text and state (e.g. 'roadmap
  is:open'). **For list_project_items: advanced filtering using GitHub's project filtering syntax.**"*
- `per_page` — *"Results per page (max 50)"*; `after` — *"Forward pagination cursor from previous
  pageInfo.nextCursor."*

**`projects_get`** — `method` enum: `get_project`, `get_project_field`, `get_project_item`,
`get_project_status_update`.

- `item_id` — **`"type": "number"`** — *"The item's ID. Required for 'get_project_item' method."*
- `status_update_id` — **`"type": "string"`** — *"The **node ID** of the project status update."*
- `fields` / `field_names` — *"If neither 'fields' nor 'field_names' is provided, **only the title
  field is included**."*

**`projects_write`** — `method` enum: `add_project_item`, `update_project_item`,
`delete_project_item`, `create_project_status_update`, `create_project`, `create_iteration_field`.

- `item_id` — **`"type": "number"`** — *"The project item ID. Required for 'delete_project_item'. For
  'update_project_item', provide either item_id, or (item_owner + item_repo + issue_number)…"*

**Two observations the schemas make on their own.** First, the schemas document **inputs only** — no
tool description states a return shape beyond the two "only titles returned" remarks. So the schemas
settle Q1 and Q5 outright and settle Q2/Q3/Q4 only in the negative direction (nothing promises a
body, a node id, or a URL). Second, the contrast between `item_id: number` and
`status_update_id: string, "The node ID of…"` is deliberate authorial signalling within one schema:
where this server means a node id it says so and types it `string`. Every item-addressing input is
`number`. That is decisive for the **write** direction of Q3 regardless of what the response carries.

### 2.2 Corroborating source (secondary evidence)

To settle what the schemas leave undocumented — the **response** shape — I read the server's own
source at `github/github-mcp-server@HEAD` (`pkg/github/projects.go`, `pkg/github/minimal_types.go`)
via ordinary read-only repo tools. Verbatim:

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
    ID, NodeID, Number, Title, State, StateReason, HTMLURL, Repository, Author,
    Assignees, Labels, Milestone, Comments, Draft, Merged,
    CreatedAt, UpdatedAt, ClosedAt, MergedAt   // ← no body field of any kind
}

type MinimalProject struct {
    ID, NodeID, Owner, Creator, Title, Description, Public, ClosedAt, CreatedAt,
    UpdatedAt, DeletedAt, Number, ShortDescription, DeletedBy, OwnerType
    // ← no url, no readme
}

type MinimalProjectItemFieldValue struct { ID int64; Name string; DataType string; Value any }
type minimalProjectOptionValue      struct { ID string; Name string; Color string }
```

and the list call's option struct:

```go
opts := &github.ListProjectItemsOptions{
    Fields: fields,
    ListProjectsOptions: github.ListProjectsOptions{
        ListProjectsPaginationOptions: pagination,
        Query: queryStr,
    },
}
```

`listProjectFields` returns `{"fields": <raw fields>, "pageInfo": …}` — **paginated**. `pageInfo` is
`{hasNextPage, hasPreviousPage, nextCursor, prevCursor}`. Both `getProjectItem` and `listProjectItems`
marshal through the same `convertToMinimalProjectItem`, so the get and the list return the identical
shape. All three content converters (issue, pull request, **draft issue**) populate `Title` and never
a body.

**Weight of this evidence, stated honestly.** HEAD is *not* the build in this session — HEAD's
`projects_write` carries a `node_id` reference variant and an `update_project_items` batch method that
the fetched schema does not. So the source proves the **shape family** and the **direction of travel**;
it does not pin the live build. That asymmetry is exactly why every rule below is written as
*schema-derived at preflight time*, never as a hardcoded fact about one server. Where the source and
the schema disagree, the **schema wins**, and where the schema is silent the contract **fails closed**.

### 2.3 The reachability audit

| # | Entry slot | Carrier | Reachable? | Route / verdict |
|---|---|---|---|---|
| 1 | `id` | item node id | **yes** | `node_id` on the item payload |
| 2 | `title` | item content title | **yes** | `content.title` (all three content types) |
| 3 | `description` | body prose before the sentinel | **NO** | no body field on any content type |
| 4 | `status` | `Status` SINGLE_SELECT | **conditionally** | only when `fields`/`field_names` is passed — see Q5 |
| 5 | `changeEpics` | body block key | **NO** | body unreachable |
| 6 | `attributionWarnings` | body block key | **NO** | body unreachable |
| 7 | `runBaseline` | body block key | **NO** | body unreachable |
| 8 | `createdAt` | item stamp | **yes** | `created_at`, normalized |
| 9 | `updatedAt` | item stamp | **yes** | `updated_at`, normalized |
| 10 | `notes` | body block key | **NO** | body unreachable |

| Board-level value | Reachable? | Route / verdict |
|---|---|---|
| project title | **yes** | `title` |
| project URL | **NO** | absent from the project payload |
| `shortDescription` (version marker, primary) | **yes** | `short_description` |
| `readme` (version marker, fallback) | **NO** | absent from the project payload |
| `Status` field id / type / option names | **yes** | `list_project_fields`, **paged** |
| handle `itemId` | **yes** | numeric `id` |
| handle `contentType` | **yes** | `content_type` |
| handle `isArchived` | **yes**, but see Q1 | `archived_at` present ⇒ archived |

**Five of ten entry slots are unreachable, and a sixth is only reachable after a fix.** That is the
headline, and it is a far larger finding than the archive question the slice brief opened with.

---

## 3. Q1 — `archiveReachable` and the `query` input

### The rule being applied

`ptp-github-projects-mcp` §*Archive reachability* is unambiguous about what may set `true`:

> the resolved `list_project_items` tool's **fetched schema** exposes an explicit affordance for
> including archived items (an include-archived parameter, filter, or **equivalent documented
> input**) → **`true`** — *the only route to `true` — a documented input, read off the schema the
> lookup returned*

and three absolutes: **never inferred from a result set**, **fails closed**, **never changes the
verdict**.

### The candidate

`query` is the only input that could plausibly qualify: *"For list_project_items: advanced filtering
using GitHub's project filtering syntax."*

### Options weighed

**(a) Read `query` as the affordance and set `true`.** Attractive because it un-bricks
`/ptp:backlog-run` in one line. Rejected on three grounds, each independently sufficient:

1. **It is a narrowing filter, not an inclusion switch.** An include-archived affordance widens the
   result set; a filter restricts it. Nothing in the description says the filter's domain contains
   archived items at all, and if the underlying connection excludes them, no filter expression can
   reach them.
2. **The grammar is not enumerated in the schema.** "GitHub's project filtering syntax" is a
   free-text pointer at an external, versioned grammar. The rule demands a *documented input*; a
   free-text string whose accepted qualifiers the schema does not list is not documentation of an
   include-archived qualifier. Accepting it would let any tool with a generic `query` parameter claim
   `true`, which drains the rule of content.
3. **It could only be confirmed by trial, which is forbidden.** The only way to find out whether
   `query: "is:archived"` widens the set is to call it and count — and *"a complete fetch of a board
   with no archived cards is byte-identical to an archive-limited fetch"*. Establishing the fact by
   observation is precisely the one mistake the field exists to prevent.

**(b) Read the presence of `archived_at` on the response type as evidence archived items come back.**
Rejected. It is inference from the *response shape*, not from a documented **input**, and it is the
same trap one level up: a field that would carry a stamp *if* an archived item were returned says
nothing about whether one can be. The corroborating source also shows `ListProjectItemsOptions`
carries only `Fields` and `Query` — no archive control of any kind.

**(c) Bind `false`.** Chosen.

### Decision and its cost, stated plainly

> **`archiveReachable` resolves `false` for the consolidated transport.** `query` is **not** an
> include-archived affordance.

The consequence is not softened anywhere in this design:

- The read runs under **degraded scope on every invocation**.
- The **ready set is withheld on every invocation** — `/ptp:backlog` renders entries but never a run
  order.
- **`/ptp:backlog-run` can never take an epic.** Its first recomputation refuses at the top of the
  iteration, and the refusal is the run's terminal state.

`ptp-backlog-run` already carries the right machinery for this — *"A withheld ready set is not an
empty one… the runner **refuses at the top of that iteration**, naming **archived unreachability** as
the cause… It does **NOT** classify the iteration as the empty-recomputed-ready-set terminal state"*.
Nothing new is invented; what changes is that the branch fires **always** rather than rarely, so its
cause string and the view's scope note must both be good enough to explain a permanent condition
rather than a transient one, and must name the repair seam.

### The alternative that would un-brick the runner, recorded rather than taken

**Redefine the ready set to exclude archived entries.** If an archived card is by definition not
runnable work, then an unreachable archived tier can no longer put the wrong entry at the head of the
order — the hazard the withholding exists to prevent **dissolves**, and the ready set can be shown
under `archiveReachable: false`. This is sound, and it is the only route that restores the runner
without weakening any safety property.

It is **not taken here**, for scope reasons that are real and not procedural: it changes
`ptp-backlog`'s ready-set predicate, which the contract states is *"a single equality on `status`"*
gaining *"no second disjunct"*, and it changes *"an archived item is an ordinary entry"*. That is a
semantic change to the backlog model, not a reconciliation of the contract with its transport, and
bundling it into a transport-fit slice would hide a behavior change (drag a card to the archive and it
silently stops being run) inside a bug fix. It is written out here in full so a later change can take
it deliberately without re-deriving the argument.

The **cheap** repair seam is also named: the moment a resolved transport documents an include-archived
input, `archiveReachable` becomes `true` by the existing rule with **no contract edit at all** — the
rule is already schema-derived per resolved tool, exactly so this can happen without a code change.

---

## 4. Q2 — the item body

### The finding

The body is **not reachable** through `list_project_items` or `get_project_item`. No content type —
issue, pull request, or **draft issue** — carries a body field in the returned payload, and the tool
descriptions promise only "title plus explicitly-requested project fields", which the body is neither
(it is not a project field, so no `fields` / `field_names` value can request it).

This is the single most consequential finding in the slice. The body carries **five** entry slots: the
prose is `description`, and the sentinel-fenced block carries `changeEpics`, `attributionWarnings`,
`runBaseline`, and `notes`.

### Options weighed

**(a) Default the five slots to their empty values.** Rejected outright — this is the exact failure
`ptp-backlog` §*`unavailable` is not empty* was written to forbid: *"Defaulting them would make the
entry **assert** that it holds no undispositioned `attributionWarnings` prefix and links to no change
epic — two claims a card whose block failed to parse does not support."* A card whose body was never
fetched supports those claims even less.

**(b) Raise `malformed-entry` on `description` for every entry.** Rejected. An unreachable body is a
**transport capability limit, not a document defect** — the identical doctrine `Degraded scope`
already applies to archived items. Raising a structural problem on every entry of every board would
withhold the ready set for a *false reason*, would make every board look defective, and would put a
board-repair instruction in front of a user who has nothing to repair.

**(c) Fetch the body out of band** via `issue_read` / `pull_request_read` on the same server, using
`content.repository` + `content.number` from the item payload. Rejected, on three grounds:

1. It widens the **required-tool table**, which is slice `0047_01`'s file and its decision.
2. It **cannot cover `DraftIssue`** items — draft-issue bodies exist only inside the project and are
   reachable only through GraphQL, which no exposed tool provides. Draft issues are the ordinary card
   type on a ptp backlog board (`README.md` §*One-time board setup* describes creating cards on the
   board itself, and the metadata block presumes a body a user types into the card).
3. It would therefore split entries into **two reachability classes by content type** — an
   issue-backed entry with a full ten-field model beside a draft-issue entry with five masked slots.
   *"Every board item is an entry"* and *"There is no unmanaged-item concept"* exist to keep exactly
   one class of entry, and a content-type-dependent entry model reintroduces the distinction through
   the back door. It also adds an N+1 call per item to a read that must already page.

It is recorded as a **named future seam**: if a later transport exposes draft-issue bodies (or ptp
mandates issue-backed cards), the mask lifts by the same route it was applied.

**(d) Route all five slots through the existing unavailable mask.** Chosen.

### Decision

> **The body is unreachable. `description`, `changeEpics`, `attributionWarnings`, `runBaseline`, and
> `notes` are covered by the unavailable mask on every entry, with a second, distinct cause:
> `body-unreachable`.** No problem code is raised, no empty value is substituted, and the mask's
> existing rendering discipline applies unchanged.

The mask today has exactly one cause — a sentinel block that does not parse — and covers exactly the
four block-carried fields, with `description` carrying the `malformed-entry` instead. The new cause
differs in both respects and the difference is load-bearing:

| | malformed block (existing) | body unreachable (new) |
|---|---|---|
| Slots masked | the four block keys | those four **plus `description`** |
| Problem raised | `malformed-entry` on `description` | **none** — a capability limit |
| Scope | the affected entry | **every** entry, board-wide |
| Reported reason | the body is broken | the transport does not return bodies |
| Repair | fix the card | none available to the user; a transport seam |

Keeping the two causes distinct is what lets the view say something true. Collapsing them would tell a
user their cards are malformed when they are not.

### Downstream consequences that must be bound, not left to inference

Three consumers read masked fields today, and each would otherwise render a **false negative** — the
worst class of output, because it is indistinguishable from a healthy answer:

1. **The stale `in-progress` flag** reads `runBaseline`. With it masked, the flag is neither raised
   nor silently dropped: staleness is **undeterminable** for that entry and the view says so. Rendering
   "not stale" would assert a null baseline the read never saw.
2. **The entries table's `changeEpics` cell** already has the right rule (`unavailable`, never a count,
   never `0`) — it now fires on every row, and the *reason* line must attribute it correctly.
3. **The Recommendation** is gated on *"any entry is `blocked` with a non-empty `changeEpics`, or any
   entry is `in-review` with a non-empty `changeEpics`"*. With `changeEpics` masked the predicate is
   unevaluable: the view **neither recommends `/ptp:backlog-continue` nor asserts there is nothing to
   continue**, and states which input it lacked.

And one statement for the write path, made here and designed in slice 04: the mask does **not** make
the store writer-ineligible (it raises no problem code, and eligibility refuses only past a *fatal*
problem — the same reasoning `Degraded scope` already records). What it establishes is narrower and
sufficient: **a writer that must preserve the body cannot proceed**, because the *"preserved
byte-for-byte"* obligation and the *"never destroy the user's text"* obligation are both defined over
a body the read never obtained. A composing write under this transport would silently delete every
card's prose and metadata block.

---

## 5. Q3 — node id vs numeric `item_id`

### The finding

The transport carries **both**, and they are not interchangeable:

- the item payload emits `node_id` (string, opaque) **and** `id` (numeric);
- **every item-addressing input** on `projects_get` and `projects_write` is typed `number`.

So the two questions the brief posed as alternatives are both yes, and the reconciliation is a split
of roles rather than a choice between them.

### Decision

> **The node id remains the entry `id` and the handle table's key**, per `0045_01`. The **numeric
> `id`** is bound as the handle table's `itemId` and is the **only** value any `get`/`update`/`delete`
> may pass as `item_id`.

The handle table's declared shape — `nodeId → { itemId, contentType, isArchived }` — turns out to be
exactly right and needs no restructuring. What changes is that every cell acquires a concrete,
non-optional binding, and `itemId` stops being decorative:

| Cell | Bound to | Note |
|---|---|---|
| key `nodeId` | item payload `node_id` | the entry's `id`; the copy-paste column; `/ptp:backlog-edit`'s target |
| `itemId` | item payload numeric `id` | **the address every call takes**; typed `number` on all three methods |
| `contentType` | `content_type` | draft issue / issue / pull request |
| `isArchived` | `archived_at` present and non-empty | see below |

**The fail-closed rule when `node_id` is absent.** `node_id` is `omitempty`, and the fetched schema
documents no response shape at all, so its presence cannot be assumed. `ptp-backlog` currently claims
`id`'s requirement is *"satisfied by construction: the transport supplies a node id on every board
item"* — a claim this audit cannot underwrite. Options:

- **Fall back to the numeric id as `id`.** Rejected. It silently changes what the entry's identity
  *is*, breaks the opaque-string identity rule, changes what a user copies out of the node-id column,
  and hands `/ptp:backlog-edit` a target of a different kind. A silent identity substitution is the
  worst available outcome.
- **Mask `id`.** Impossible — `id` is the key of the canonical order, the handle table, the problem
  sort key, and every write.
- **Fail closed with `unparseable-file`.** Chosen. Its definition already fits exactly: *"the board
  **was obtained** and its content could not be turned into the in-memory document — a field response
  of an unexpected shape, **an item payload not interpretable at all**"*. Fatal, board-level, names no
  entry — correct, since the offending item cannot be named by the identifier it lacks; it is named by
  its numeric `id` instead. The same rule covers a payload missing the numeric `id`, which makes the
  item unaddressable by any write.

So the construction claim is **narrowed rather than deleted**: the requirement is satisfied by the
transport's payload carrying a node id, and a payload that does not is a fatal transport-shape defect
rather than an entry-level problem.

**`isArchived` under `archiveReachable: false`.** Derived from `archived_at`, it will be uniformly
`false` — because no archived item is returned to carry the stamp. That is *consistent*, not a claim
that the board holds no archived items, and the scope note's board-archived list being empty must
never be rendered as "no archived entries". The existing "render when non-empty" rule already produces
the right behavior; the degraded-scope note is what carries the honest statement.

### What slice `0047_04` inherits

Unambiguously, and this is the decision that slice is waiting on:

1. **Writes address items by the numeric `itemId` from the handle table, never by the node id.** The
   live `projects_write` schema types `item_id` as `number`; passing an opaque node-id string is a
   type error, not a near-miss.
2. **The handle table is therefore a required input to every write**, not an optional convenience —
   there is no other route from an entry's `id` to a callable address.
3. **`add_project_item` cannot create a draft issue at all** on the fetched schema (it requires
   `item_owner` + `item_repo` + `issue_number` or `pull_request_number`), and it returns the created
   item — from which W1's *"capture and retain the item's board node id"* must take `node_id`, with
   the same fail-closed rule as above. That is slice 04's to resolve; it is flagged, not decided.
4. **The body-preservation obligation cannot be met** under a transport that does not return bodies
   (§4). Slice 04 must decide the writer's refusal, not work around it.

---

## 6. Q4 — the project payload: URL and readme

Not in the brief, in scope by the same logic: it is the same audit applied to `get_project`'s carriers,
and both `/ptp:backlog`'s header and the version gate depend on values the payload does not carry.

### URL

`MinimalProject` carries `title`, `number`, `short_description`, `description`, `node_id`, `owner`,
`owner_type`, and stamps — and **no URL**.

`/ptp:backlog`'s rendering rule today says the title and URL render `unavailable` *"on any path that
never retrieved the project"*. This is a **new fourth case**: the project *was* retrieved, and the URL
still is not available. The rule must widen.

- **Compose it** — `https://github.com/{users|orgs}/{owner}/projects/{n}` is derivable from
  `owner`, `owner_type`, and `number`. **Rejected.** It is the same doctrine as *"compose no `mcp__`
  literal"*: a composed identifier that is wrong points a user at **someone else's board**, and the
  value is decorative — nothing in ptp follows the link.
- **Render `unavailable`.** Chosen. Honest, costs a hyperlink, and satisfies the
  always-show-the-store-identity rule exactly as the existing `unavailable` rendering does.

### Readme — and the version gate

`MinimalProject` carries **no readme**. `short_description` is present, so the marker's **primary**
source works fully.

Consequence: the gate's precedence rule — *"its `readme` is consulted **only when**
`shortDescription` carries no candidate at all"* — has an inert second limb. Critically, **every
refusing direction of the gate survives**: a marker parsing above the supported version, or a present
but malformed marker, is found in `short_description` and still refuses. Only the *fallback* is lost,
and it can only ever have promoted an absent marker to a present one.

- **Treat the unreachable readme as fatal.** Rejected, decisively. The gate's own justification for
  reading an absent marker as v1 — *"Treating it as fatal would make **every pre-existing board
  unviewable**, which is this contract's purpose negated"* — applies here with more force, since here
  it would be fatal for **every** board on this transport.
- **Re-point the fallback at the payload's `description` field.** Rejected. `description` is not the
  readme; re-pointing would invent a new marker location and silently change which string a user must
  edit. Stated explicitly so a later maintainer does not "fix" it this way.
- **Keep the v1 assumption, and make the rendering say why.** Chosen. `1 (assumed — no version marker
  in the board's short description; the project README is not reachable through the resolved
  transport)`, never a bare `1` and never the current wording *"no version marker on the board"*,
  which would assert the readme was checked and found empty.

---

## 7. Q5 — actually getting the `Status` value

### The finding

`list_project_items` returns **only titles** unless `fields` or `field_names` is passed. The read
protocol as written passes neither. So on the corrected transport, with slice 01 landed and every tool
callable, **every item would come back with no field values**, `Status` would read as unset for every
card, every entry would raise `malformed-entry` on `status`, and the ready set would be withheld —
a second, entirely independent route to the same dead end as Q1.

This is the one question in the slice with a clean, complete fix.

### The dispatch, bound

```
READ step 3 (carrier mapping), in this order:

  3a. projects_list { method: "list_project_fields", owner, owner_type, project_number,
                      per_page: 50, after: <cursor> }
      — PAGED TO EXHAUSTION.
      Over the returned field descriptors, apply ptp's OWN normalization
      (case-insensitive, whitespace-trimmed, no fuzzy match) to establish:
        · the Status field's PRESENCE          → absent ⇒ malformed-file, FATAL
        · its data type is SINGLE_SELECT       → wrong type ⇒ malformed-file, FATAL
        · a normalized-name COLLISION          → malformed-file, FATAL, naming both
        · its FIELD ID                         → the value passed at 3b
        · its OPTION NAMES, verbatim, in board order → returned by the read

  3b. projects_list { method: "list_project_items", owner, owner_type, project_number,
                      fields: [ <the Status field id from 3a> ],
                      per_page: 50, after: <cursor> }
      — PAGED TO EXHAUSTION: after = previous pageInfo.nextCursor,
        loop while pageInfo.hasNextPage.
      Any page failing ⇒ unreachable-store. A loop that does not reach
      hasNextPage: false ⇒ unreachable-store (the existing
      "paged fetch did not complete" condition).
```

### Why `fields` (ids) and never `field_names`

Two independent reasons, and the second is the non-obvious one:

1. **`field_names` resolution is server-side with unspecified matching semantics.** ptp owns a
   specific normalization — case-insensitive, whitespace-trimmed, *"Nothing further is inferred"* —
   and delegating it to an opaque server-side resolver would mean the board's field-matching rule is
   whatever the server does that week. Resolving the id in ptp's own step 3a keeps the rule where the
   contract puts it.
2. **`field_names` turns a board defect into a transport error.** *"Names that fail to resolve return
   a structured error."* A board with no `Status` field is a `malformed-file` — a **fatal board
   defect** the view must name as such. Passed through `field_names`, that same condition arrives as a
   tool error, and a tool error after the preflight is the **`unreachable-store` outcome**. One
   condition, two different renderings, decided by which input ptp happened to choose. Resolving the
   id at 3a means the missing-`Status` case is decided from the field list and **never reaches the
   item call at all**.

### Why the field list must be paged

`list_project_fields` returns a `pageInfo` — it is a paginated connection, and `per_page` caps at 50.
A board carrying more than fifty custom fields would truncate the field page, and a truncated page
that happens not to contain `Status` would produce a **false fatal `malformed-file`** against a
perfectly good board. This is the direct analogue of `ptp-github-projects-mcp`'s own anti-truncation
rule (*"reading that truncation as absence would manufacture a false … verdict"*), applied to the
field read rather than the tool probe.

### Reading the value

The item payload's field entries are `{id, name, data_type, value}`, and a single-select `value` is
`{id, name, color}`.

- Match on **`value.name`** through the resolved option table, unchanged.
- **Ignore `value.id` and `value.color`.** The existing prohibition on inferring anything from an
  option's order, position, or colour now has concrete fields to name.
- An item returning **no field entry for `Status`** is the real Projects state *no `Status` set* —
  already `malformed-entry` on `status`. It must never again be conflated with *ptp did not ask for
  the field*, which after this change cannot occur, because the read always asks.

---

## 8. Is this change worth shipping, given the outcome?

Worth confronting rather than assuming, because the honest result is that after this slice
`/ptp:backlog` renders four of ten entry slots and `/ptp:backlog-run` cannot start.

**The alternative is not a working backlog — it is a lying one.** Today's contract, with slice 01
landed and nothing else, would produce a `/ptp:backlog` that renders every card as having no change
links, no notes, no description and no run baseline; a stale flag that reports every entry healthy; a
recommendation that reports nothing to continue; and — the moment slice 04 lands a writer against it —
a write that deletes every card's body. Every one of those is a **false negative that looks exactly
like a healthy answer**.

`ptp-backlog`'s own doctrine already settles the choice: *"a view that refuses over a limit it can
describe is useless"*, and *"An unreadable board may never render as 'no entries yet'"*. The reachable
half — node id, title, status, both stamps, the board identity, the option advisory — is genuinely
useful as a board mirror, and the unreachable half is reported as unreachable. That is the whole of
what this slice delivers, and it is the precondition for slice 04 being safe rather than destructive.

The change also converts three open questions into **bound, cited, falsifiable** contract statements
with named repair seams, which is what lets the next transport improvement be a one-line correction
instead of a re-investigation.

---

## 9. Assumptions

Recorded explicitly, per autonomous-mode discipline. Each is a place the schemas did not settle the
question and the fail-closed answer was taken.

1. **The fetched schema is the authority; the server source is corroboration.** Where the two
   disagree (they do: HEAD carries a `node_id` write variant the live schema lacks), the contract is
   written against the schema and made schema-derived so a better transport lifts the restriction
   without a contract edit.
2. **`node_id` is present on the live build's item payload.** The source shows it emitted; the schema
   documents no response shape. The contract therefore *requires* it and fails closed with
   `unparseable-file` when it is absent, rather than assuming either way.
3. **`archived_at` presence is the archived test.** No documented alternative exists. Under
   `archiveReachable: false` it is expected to be uniformly absent, and the contract does not read
   that uniformity as evidence of anything.
4. **`get_project_item` returns the same shape as `list_project_items`.** Both marshal through one
   converter in the source, and the schemas describe the same `fields`/`field_names` semantics. The
   re-read the never-a-blind-write rule requires therefore inherits every limit above — it cannot
   recover the body either.
5. **`per_page: 50` is the schema's stated maximum and is used.** A smaller page size is not wrong,
   only slower; the cap is stated so the pagination loop's termination condition is unambiguous.
6. **No Projects tool was called during this planning.** Every statement above rests on fetched
   schemas and public source. Nothing here was validated against a live board, and the tasks include
   no step that would call one.

---

## 10. What changes

Prose-contract change; no executable code. Implementation targets (for the apply phase, not for this
plan):

| File | Change |
|---|---|
| `skills/ptp-backlog/SKILL.md` | carrier reachability; read protocol steps 2/2b/3 rewritten onto the two-stage paged dispatch; the mask's second cause; the handle-table binding and the `unparseable-file` fail-closed rule; the version gate's readme note; the resolved `archiveReachable` value and its permanence |
| `commands/backlog.md` | URL `unavailable`; version-assumed wording; the mask's board-wide rendering; the stale flag's undeterminable state; the recommendation's unevaluable state; the degraded-scope note's wording and repair seam |
| `skills/ptp-backlog-run/SKILL.md` | the existing withheld-ready-set refusal fires on the first iteration; its cause names the transport reason and the seam; never reported as exhaustion |

Deliberately **not** touched: `skills/ptp-github-projects-mcp/SKILL.md` (slice 01 is concurrently
rewriting its tool table, and the `archiveReachable` determination rule **already yields `false`** on
the live schema with no edit — this slice applies the rule rather than changing it);
`skills/ptp-backlog-write/SKILL.md`, `commands/backlog-add.md`, `commands/backlog-edit.md`,
`commands/backlog-continue.md` (slice 04); `README.md` (no user-facing setup change).

Spec deltas: `backlog`, `backlog-github-projects`, `backlog-run`.

---

## 11. Risks and edges

| Risk | Handling |
|---|---|
| Empty board | unchanged — the required field present and no items is still the only route to "no entries yet"; the degraded-scope and body-unreachable notes still render |
| Board with >50 custom fields | the field read pages to exhaustion; without it, a false fatal `malformed-file` |
| Board with >50 items | the item read pages via `after`/`nextCursor`; an incomplete loop is `unreachable-store`, never a short board |
| `Status` present but not single-select | `malformed-file`, fatal — decided at 3a, before any item call |
| `Status` absent | `malformed-file`, fatal — decided at 3a; never a `field_names` structured error, never `unreachable-store` |
| Item with no `Status` value | `malformed-entry` on `status` — the genuine unset state, now unambiguous |
| Item with no `node_id` | `unparseable-file`, fatal, naming the numeric `id`; never a substituted identity |
| Archived items | invisible; scope note states the transport excludes them and that the ready set is withheld for that reason |
| A future transport exposing bodies or archives | both facts are schema-derived at preflight; the mask lifts and the ready set returns with no contract edit |
| Over-reading the source evidence | every rule is written against the fetched schema; the source is cited as corroboration only |
