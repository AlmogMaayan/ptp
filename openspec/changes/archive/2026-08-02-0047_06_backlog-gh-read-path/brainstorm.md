# Brainstorm — `0047_06_backlog-gh-read-path`

> Superpowers brainstorming, run in **autonomous mode**: no clarifying questions were asked and no
> approval pause was taken. Every ambiguity is resolved to the most reasonable reading and recorded
> under **Assumptions**. Where evidence does not settle a point, the **fail-closed** answer is bound and
> said to be fail-closed.

## 0. What this slice is for

Epic `0047` is switching the epic backlog's transport from a GitHub Projects MCP server to the **`gh`
CLI**. Slice `0047_05` retires the MCP skill, establishes the four-stage gh preflight and its three
verdicts, re-shapes the preflight record, and owns the shell-invocation contract. Slice `0047_07` owns
every write.

**This slice binds `ptp-backlog`'s READ protocol steps 2 / 2b / 3 onto concrete `gh` invocations and
onto gh's actual JSON**, and settles what that JSON can and cannot reach. Its output is a set of
*bindings*, not a set of options: `0047_07` consumes the identity decision, the handle table, and the
`Status` field/option-id decision directly.

The closest prior art is the **superseded** MCP-shaped read-path plan at
`openspec/superseded/0047_03_backlog-read-path-transport-fit/`. Its structure transfers; **almost every
one of its bound answers inverts**, because the reachability audit it was built on was an audit of a
different transport. That inversion is the single most important fact in this document and is tabulated
in §2.

---

## 1. The evidence

Everything below is either a `--help` transcript from the installed binary, a quotation from
`cli/cli` at tag **`v2.89.0`** (the installed version), or an introspection response from GitHub's live
GraphQL schema. Nothing is inferred from documentation prose and nothing is inferred from a result set.

### 1.1 Environment

```
$ gh --version
gh version 2.89.0 (2026-03-26)
https://github.com/cli/cli/releases/tag/v2.89.0

$ gh auth status
github.com
  ✓ Logged in to github.com account git37 (keyring)
  - Token scopes: 'gist', 'read:org', 'repo'
```

`read:project` / `project` is **absent** from the token's scopes, so a live board read fails with a
scope error today. That is expected and is `0047_05`'s stage-3 preflight concern, not this slice's; every
fact below is therefore established from `--help`, from source, and from schema introspection rather
than from a live board call.

`gh project --help` states the requirement in terms:

> The minimum required scope for the token is: `project`.

### 1.2 `gh project view` — the project payload

`pkg/cmd/project/view/view.go` (v2.89.0) routes `--format json` through the exporter:

```go
project, err := config.client.NewProject(canPrompt, owner, config.opts.number, true)
...
if config.opts.exporter != nil {
    return config.opts.exporter.Write(config.io, *project)
}
```

`pkg/cmd/project/shared/queries/queries.go`, `Project.ExportData`:

```go
func (p Project) ExportData(_ []string) map[string]interface{} {
	return map[string]interface{}{
		"number":           p.Number,
		"url":              p.URL,
		"shortDescription": p.ShortDescription,
		"public":           p.Public,
		"closed":           p.Closed,
		"title":            p.Title,
		"id":               p.ID,
		"readme":           p.Readme,
		"items": map[string]interface{}{
			"totalCount": p.Items.TotalCount,
		},
		"fields": map[string]interface{}{
			"totalCount": p.Fields.TotalCount,
		},
		"owner": map[string]interface{}{
			"type":  p.OwnerType(),
			"login": p.OwnerLogin(),
		},
	}
}
```

Five consequences, each load-bearing later:

1. **`url` is present.** The MCP path had none.
2. **`readme` is present.** The MCP path had none, which made the version marker's readme limb inert.
3. **`shortDescription` is present** — the marker's primary carrier, as before.
4. **`id` is the project's own node id** — the value `gh project item-edit --project-id` takes.
5. **`items.totalCount` and `fields.totalCount` are present**, which makes `gh project view` a *sizing*
   read: both list reads can be given an exact `--limit` derived from it.

`NewProject` issues the project query with `firstItems: 0` and (because `view` passes `fields: true`)
`firstFields: LimitMax`, and `newProjectFromQueryBase` / `…WithoutItemsQuery` copy both `TotalCount`
values across — so the two counts are real even though `view` fetches no item nodes.

### 1.3 `gh project field-list` — the `Status` field, its type, and its option **ids**

```
$ gh project field-list --help
FLAGS
      --format string     Output format: {json}
  -L, --limit int         Maximum number of fields to fetch (default 30)
      --owner string      Login of the owner. Use "@me" for the current user.
```

`ProjectFields.ExportData` → `{ "fields": [ … ], "totalCount": N }`, and each element is
`ProjectField.ExportData`:

```go
func (p ProjectField) ExportData(_ []string) map[string]interface{} {
	v := map[string]interface{}{
		"id":   p.ID(),
		"name": p.Name(),
		"type": p.Type(),
	}
	// Emulate omitempty
	if opts := p.Options(); len(opts) != 0 {
		options := make([]map[string]interface{}, len(opts))
		for i, opt := range opts {
			options[i] = opt.ExportData(nil)
		}
		v["options"] = options
	}
	return v
}

func (f SingleSelectFieldOptions) ExportData(_ []string) map[string]interface{} {
	return map[string]interface{}{
		"id":   f.ID,
		"name": f.Name,
	}
}
```

and `Type()` returns the GraphQL `__typename`:

```go
func (p ProjectField) Type() string { return p.TypeName }
// "ProjectV2Field" | "ProjectV2IterationField" | "ProjectV2SingleSelectField"
```

Three consequences:

1. The single-select **option `id`s** come back alongside their names. This is what
   `gh project item-edit --single-select-option-id` takes, so **the whole of `0047_07`'s status-write
   input is reachable from one read**.
2. **The type discriminator is the string `ProjectV2SingleSelectField`, not `SINGLE_SELECT`.** Any
   contract text that tests for `SINGLE_SELECT` against this JSON tests for a value that never occurs.
3. `options` is emitted under an **omitempty emulation**: a single-select field carrying **zero**
   options has **no `options` key at all**, which must not be read as "the key was not returned".

### 1.4 `gh project item-list` — entries, bodies, and the flattening

```
$ gh project item-list --help
FLAGS
      --format string     Output format: {json}
  -L, --limit int         Maximum number of items to fetch (default 30)
      --owner string      Login of the owner. Use "@me" for the current user
      --query string      Filter items using the Projects filter syntax, e.g. "assignee:octocat -status:Done"
```

`item_list.go` exports `project.DetailedItems()`:

```go
func (p Project) DetailedItems() map[string]interface{} {
	return map[string]interface{}{
		"items":      serializeProjectWithItems(&p),
		"totalCount": p.Items.TotalCount,
	}
}
```

and the serializer — the single most consequential function in this slice:

```go
func serializeProjectWithItems(project *Project) []map[string]interface{} {
	fields := make(map[string]string)

	// make a map of fields by ID
	for _, f := range project.Fields.Nodes {
		fields[f.ID()] = camelCase(f.Name())
	}
	itemsSlice := make([]map[string]interface{}, 0)

	for _, i := range project.Items.Nodes {
		o := make(map[string]interface{})
		o["id"] = i.Id
		if projectItem := i.DetailedItem(); projectItem != nil {
			o["content"] = projectItem.ExportData(nil)
		} else {
			o["content"] = nil
		}
		for _, v := range i.FieldValues.Nodes {
			id := v.ID()
			value := projectFieldValueData(v)

			o[fields[id]] = value
		}
		itemsSlice = append(itemsSlice, o)
	}
	return itemsSlice
}

func camelCase(s string) string {
	if len(s) == 0 { return "" }
	if len(s) == 1 { return strings.ToLower(s) }
	return strings.ToLower(s[0:1]) + s[1:]
}
```

with

```go
o["id"] = i.Id   // ProjectItem.Id — the ProjectV2Item node id
```

and the content exporters:

```go
func (i DraftIssue) ExportData(_ []string) map[string]interface{} {
	v := map[string]interface{}{"title": i.Title, "body": i.Body, "type": "DraftIssue"}
	if i.ID != "" { v["id"] = i.ID }          // the DRAFT ISSUE's node id, not the item's
	return v
}
func (i Issue) ExportData(_ []string) map[string]interface{} {
	return map[string]interface{}{"type": "Issue", "body": i.Body, "title": i.Title,
		"number": i.Number, "repository": i.Repository.NameWithOwner, "url": i.URL}
}
func (pr PullRequest) ExportData(_ []string) map[string]interface{} { /* same shape, type "PullRequest" */ }
```

and the single-select value serializer:

```go
case "ProjectV2ItemFieldSingleSelectValue":
    return v.ProjectV2ItemFieldSingleSelectValue.Name     // the option NAME only — no id, no colour
```

Six consequences:

1. **`.items[].id` is the `ProjectV2Item` node id** — the same opaque string `gh project item-edit --id`
   accepts for a field-value write. `0045_01`'s node-id identity rule therefore holds **unchanged**, and
   the MCP path's node-id-versus-numeric-handle split **dissolves**.
2. **`content.body` is returned for all three content types** — `DraftIssue`, `Issue`, and
   `PullRequest`. The MCP path returned no body on any type; five of the ten entry slots were therefore
   unreachable there and are reachable here.
3. **`content` is `null`** when `DetailedItem()` returns `nil` — i.e. when the item's content typename is
   none of the three (an item whose content the token cannot see, or a future content type).
4. **`content.id` exists only on `DraftIssue` rows and is the draft issue's own node id**, a *different*
   value from `.items[].id`.
5. **Field values are flattened into the item object under `camelCase(fieldName)`** — `Status` →
   `status` — and `camelCase` lowercases **only the first rune**, altering nothing else (`In Progress`
   → `in Progress`, `ID` → `iD`).
6. **The flattening writes `id` and `content` first and the field loop second**, so a board field whose
   `camelCase(name)` is `id` or `content` **silently overwrites the entry's identity or its whole
   content object**. This is a genuine, reachable data-integrity hazard and is bound in §4.

Two further hazards visible in the same code:

- `ProjectItems` requests `"firstFields": githubv4.Int(LimitMax)` (= **100**) and paginates **items
  only**, so the `fields` map used for the flattening covers at most the **first 100** board fields. On a
  board with more than 100 fields, a value whose field id is not in that map is written under the **empty
  string key** (`o[""]`), and if `Status` is among the unmapped fields **every entry silently loses its
  status**.
- `ProjectItem.FieldValues` is `fieldValues(first: 100)`, hardcoded — bounded by the same 100.

And the truncation default:

```go
const ( LimitDefault = 30 ; LimitMax = 100 )
...
listCmd.Flags().IntVarP(&opts.limit, "limit", "L", queries.LimitDefault, "Maximum number of items to fetch")
```

`paginateAttributes` stops at `len(nodes) >= limit`, so **an invocation that omits `--limit` reads at
most 30 items and reports no error** — a short read indistinguishable from a small board except by
`totalCount`.

The empty-board path is clean: `runList` returns through the exporter **before** `printResults`, so
`--format json` on a board with no items yields `{"items":[],"totalCount":0}` and exit 0 rather than
gh's `NewNoResultsError`.

### 1.5 What `gh project item-list` cannot reach — and the schema that says why

`queries.go` at v2.89.0 contains **zero** occurrences of `archivedStates`, `isArchived`, `createdAt`, or
`updatedAt`. The items connection is requested as:

```go
Items struct {
    PageInfo   PageInfo
    TotalCount int
    Nodes      []ProjectItem
} `graphql:"items(first: $firstItems, after: $afterItems)"`          // and a `query: $query` variant
```

and `ProjectItem` selects only `Content`, `Id`, and `FieldValues`.

GitHub's live schema, introspected this session:

```jsonc
// __type(name: "ProjectV2").fields → items → args → archivedStates
{
  "name": "archivedStates",
  "description": "Filter items by their archived state. Defaults to only returning items that are not archived.",
  "defaultValue": "[NOT_ARCHIVED]",
  "type": { "kind": "LIST", "ofType": { "kind": "NON_NULL",
            "ofType": { "kind": "ENUM", "name": "ProjectV2ItemArchivedState" } } }
}
// __type(name: "ProjectV2ItemArchivedState").enumValues → ["ARCHIVED", "NOT_ARCHIVED"]
// __type(name: "ProjectV2Item").fields →
//   content:ProjectV2ItemContent, createdAt:DateTime, creator:Actor, fieldValueByName, fieldValues,
//   fullDatabaseId:BigInt, id:ID, isArchived:Boolean, project:ProjectV2, type, updatedAt:DateTime
// __type(name: "ProjectV2ItemContent").possibleTypes → ["DraftIssue", "Issue", "PullRequest"]
```

So the two gaps are exactly and only:

- **no board stamps** — `createdAt` and `updatedAt` exist on `ProjectV2Item` and gh never selects them;
- **no archived items** — `archivedStates` exists, defaults to `[NOT_ARCHIVED]`, and gh never passes it.

Both are **gh's selection set**, not the API's. Both are recoverable by `gh api graphql`, which is a
first-class subcommand of the same binary under the same authentication.

### 1.6 `gh project item-edit` — read here only because it fixes what the read must return

```
$ gh project item-edit --help
      --body string                      Body of the draft issue item
      --field-id string                  ID of the field to update
      --id string                        ID of the item to edit
      --project-id string                ID of the project to which the field belongs to
      --single-select-option-id string   ID of the single select option value to set on the field
      --title string                     Title of the draft issue item
```

and `item_edit.go`:

```go
func updateDraftIssue(config editItemConfig) error {
	if !strings.HasPrefix(config.opts.itemID, "DI_") {
		return cmdutil.FlagErrorf("ID must be the ID of the draft issue content which is prefixed with `DI_`")
	}
	...
}
```

while the field-value path passes `ItemID: githubv4.ID(config.opts.itemID)` to
`updateProjectV2ItemFieldValue`.

**So `--id` means two different node ids depending on which write is being made**: the
`ProjectV2Item` node id for a field-value write, and the **draft issue's** node id (`DI_…`) for a
title/body write. That is a write-path fact, but it lands on **this** slice, because the draft issue's
node id is returned by the read (`content.id`) and by nothing else the write path has in hand.

---

## 2. What inverts relative to the superseded MCP read-path plan

`openspec/superseded/0047_03_backlog-read-path-transport-fit/` bound seven answers. Under `gh` they
land as follows. The table is the fastest way for a reviewer to see that this is not the same design
with different call names.

| Question | MCP path (`0047_03`, superseded) | gh path (this slice) |
|---|---|---|
| item **body** | unreachable — five slots masked board-wide, new mask cause introduced | **reachable** on all three content types — **no body-unreachable mask is introduced at all** |
| project **URL** | absent from the payload; renders `unavailable` on every path, never composed | **present** — rendered from `.url`, still never composed |
| project **readme** | absent; the version marker's readme limb inert | **present** — the readme limb is **live**, and the gate's precedence rule works as written |
| **archived** items | unreachable; `archiveReachable: false`; ready set withheld on every invocation; `/ptp:backlog-run` could never start | **reachable** via `gh api graphql`; `archiveReachable` binds **true**; degraded scope lifts; the ready set is un-withheld and the runner is startable |
| **identity** | node id **and** a numeric item id; handle table's `itemId` promoted to required; a payload missing either is fatal | **one** id — `.items[].id` is both the identity and the address `item-edit --id` takes. The split **dissolves**; `itemId` leaves the handle table |
| **status** value | required an explicit `fields:` argument or nothing came back | flattened in **by default** under `camelCase(fieldName)`; the hazard moves from *absence* to **key collision** |
| board **stamps** | returned by the item payload | **not** returned by the porcelain; recovered by the same `gh api graphql` read that recovers the archived tier |

The one thing that does **not** invert: `unparseable-file`, `malformed-file`, `unsupported-version`,
`malformed-entry` remain the whole vocabulary, and `unreachable-store` remains not-a-code.

---

## 3. Options considered

### Option A — porcelain-only

Use `gh project view` + `field-list` + `item-list` and nothing else. Accept that `createdAt`,
`updatedAt`, and the archived tier are unreachable; bind `archiveReachable: false`; leave both stamps
`null` on every entry.

*Risk:* **high, and permanent.** With `createdAt` `null` for every entry, the canonical `epics` order and
the ready-set order both collapse onto their final tie-break — the node id's code-point order — so the
backlog's declared FIFO becomes an **arbitrary but stable** order that looks correct and is not. And with
`archiveReachable: false`, degraded scope holds on every invocation, the ready set is withheld on every
invocation, and `/ptp:backlog-run` refuses at its first recomputation and can never take an epic.
*Effort:* lowest — three calls, no join. *Reversibility:* high. *Blast radius:* the runner, plus every
ordering claim in `ptp-backlog`.

**Rejected.** It reproduces the superseded MCP plan's dead end for no reason other than declining to
issue a query the same binary already supports under the same credentials. Losing `createdAt` is worse
than the superseded plan understood: that plan lost the *body* and kept the stamps; this one would lose
the **sort key** and keep everything else, which is the quieter failure of the two. It is written out
here, and again in `proposal.md`, precisely so it is visibly rejected rather than defaulted into.

### Option B — GraphQL-only

Drop the three porcelain reads and issue one hand-written `gh api graphql` query for the project, the
fields, and the items.

*Risk:* moderate. *Effort:* highest. *Reversibility:* good. *Blast radius:* the whole read.

**Rejected, and recorded as a named future seam.** It is genuinely attractive — one call, one consistent
snapshot, no join, no camelCase flattening and therefore no collision hazard at all. It loses on
ownership: ptp would have to hand-roll the fragment set for **eleven** `ProjectV2ItemField*Value`
variants and re-implement `projectFieldValueData` in prose, and would own a ~60-line query against a
schema it does not control, with no supported-output-contract fallback. The porcelain's JSON is gh's
**documented, versioned output contract**; a hand-written query is ptp's own. Keeping the supplement
**narrow** — four scalars per item plus one archived-only selection — keeps ptp's schema-drift exposure
to the smallest surface that closes the gaps.

### Option C — porcelain for the bulk, a narrow `gh api graphql` supplement for the residue *(recommended, chosen)*

Four reads. `gh project view` for the project (identity, marker carriers, project node id, and the two
`totalCount`s that size the next two reads); `gh project field-list` for the `Status` field's id, type,
and option ids/names; `gh project item-list` for every non-archived entry, its content and its flattened
field values; and one `gh api graphql` call carrying **two aliased item connections** — one over
`[ARCHIVED, NOT_ARCHIVED]` selecting only the stamps and the archive flag for every item, one over
`[ARCHIVED]` selecting the content and status of the items the porcelain omitted.

*Risk:* low, and every residual is named in §7. *Effort:* moderate — one join keyed on the item node id.
*Reversibility:* high; each read is independently replaceable. *Blast radius:* the read protocol only.

**Chosen.** Every entry-model slot is reachable, `archiveReachable` binds `true` on evidence, the
supplement is small enough to review in one screen, and gh keeps ownership of the field-value
serialization that is the hardest part to re-implement.

---

## 4. The design

### 4.1 The four reads, in execution order

`gh` argument construction, quoting, exit codes, stderr handling and `--format json` parsing are
**`0047_05`'s shell-invocation contract**, consumed here and not restated. What follows is *which*
invocations, with *which* arguments, in *which* order, and what is established from each.

```
R1.  gh project view <projectNumber> --owner <projectOwner> --format json
     establishes:  .title                → the header's project title
                   .url                  → the header's project URL (REACHABLE; still never composed)
                   .shortDescription     → version-marker candidate source, PRIMARY
                   .readme               → version-marker candidate source, FALLBACK (REACHABLE)
                   .id                   → the PROJECT node id (`gh project item-edit --project-id`)
                   .owner.type/.login    → "User" | "Organization", for R4's root selector
                   .items.totalCount     → the exact --limit for R3   (NOT_ARCHIVED count)
                   .fields.totalCount    → the exact --limit for R2, and the >100 guard input
     not obtained → the `unreachable-store` outcome. STOP.

R2.  gh project field-list <projectNumber> --owner <projectOwner> --format json
                             --limit <max(.fields.totalCount from R1, 1)>
     reconcile:    (.fields | length) == .totalCount, else re-issue ONCE at --limit .totalCount,
                   else the `unreachable-store` outcome. STOP.
     establishes, BEFORE any item call:
                   the `Status` field's PRESENCE          → absent  ⇒ `malformed-file`, FATAL
                   .type == "ProjectV2SingleSelectField"  ⇒ else    ⇒ `malformed-file`, FATAL
                   a ptp-normalized name COLLISION        ⇒ `malformed-file`, FATAL, naming both
                   a camelCase KEY collision (§4.3)       ⇒ `malformed-file`, FATAL, naming both
                   .totalCount > 100                      ⇒ `unparseable-file`, FATAL (§4.3)
                   .id                                    → the Status FIELD node id
                   .options[] as {id, name} in board order → returned by the read

R3.  gh project item-list <projectNumber> --owner <projectOwner> --format json
                            --limit <max(.items.totalCount from R1, 1)>
     NO --query is ever passed (§4.6).
     reconcile:    (.items | length) == .totalCount, else re-issue ONCE at --limit .totalCount,
                   else the `unreachable-store` outcome. STOP.
     yields one row per NON-ARCHIVED item.

R4.  gh api graphql -f query='…' -F login=… -F number=… -F first=100 [-F afterAll=… -F afterArch=…]
     ONE query, TWO aliased item connections (§4.4), each paged to exhaustion on its own cursor.
     `all`      → { id, isArchived, createdAt, updatedAt } for EVERY item, archived or not
     `archived` → { id, content{…}, fieldValues{…} } for the items R3 could not return
     a page not obtained, or a loop not reaching hasNextPage:false
                  → the `unreachable-store` outcome. STOP.
```

**The field read precedes the item read**, as in the superseded plan and for a related but not identical
reason: there the `Status` field id was an *input* to the item call; here it is the key the flattened
`status` value is *matched* by, and every `malformed-file` decision is still taken at R2 **before any
item call**, so a board defect can never be laundered into a transport error.

**The step labels `2`, `2b`, `3` in `ptp-backlog`'s `READ:` block are not renumbered.** Other prose cites
"step 3" (the option names a read returns) and "step 2b" (the item fetch) by name. R1 lands in step 2,
R2 in step 3, R3 and R4 in step 2b, and the protocol says so in place.

### 4.2 The JSON → entry-model mapping

| # | Entry field | gh source | Notes |
|---|---|---|---|
| 1 | `id` | R3 `.items[].id` / R4 `archived` `nodes[].id` | the `ProjectV2Item` node id — identity **and** address. It comes from the row that carried the item's **content**, never from the `all` roster, so an archived row with no roster row still has an identity (§4.4's second join case) |
| 2 | `title` | R3 `.items[].content.title` / R4 `archived…content.title` | required |
| 3 | `description` | the same row's `content.body`, before the `begin` sentinel | **reachable** |
| 4 | `status` | R3 `.items[].<camelCase(Status field name)>` / R4 single-select value `.name` | the option **name**; matched through the resolved table |
| 5 | `changeEpics` | `content.body`'s sentinel block | **reachable** |
| 6 | `attributionWarnings` | `content.body`'s sentinel block | **reachable** |
| 7 | `runBaseline` | `content.body`'s sentinel block | **reachable** |
| 8 | `createdAt` | **R4** `all.nodes[].createdAt` | absent from the porcelain entirely |
| 9 | `updatedAt` | **R4** `all.nodes[].updatedAt` | absent from the porcelain entirely |
| 10 | `notes` | `content.body`'s sentinel block | **reachable** |

Document-level: `version` from the marker in R1's `.shortDescription`, falling back to R1's `.readme`;
`epics` from the joined item set in `ptp-backlog`'s canonical order.

Handle table (`nodeId → …`): `contentType` from `content.type`; `isArchived` from R4
`all.nodes[].isArchived`; **`draftIssueId`** from `content.id` where `content.type == "DraftIssue"` and
`null` otherwise (§5).

**No entry field is read from more than one carrier.** R3 and R4's `archived` alias are two sources of the
same carriers, **partitioned by the board's archive state** — the connections they draw from are disjoint
*by their own filters* — not two carriers for one field. The one case where a single id appears in both is
the mid-read archive transition of §4.4, and the **join resolves it to exactly one row before any carrier
is read** (the `archived` row wins, as the later observation), so every produced entry still reads each
field from exactly one payload.

**All ten slots are reachable, so this slice introduces no board-wide unavailable mask, and it adds no
second cause to the existing one.** The existing mask keeps exactly the meaning `ptp-backlog` gives it:
an entry whose *sentinel block* did not parse. `0047_03`'s `body-unreachable` cause is **not carried
forward** and must not be reintroduced.

### 4.3 The camelCase flattening, and the collision that is fatal

`gh project item-list` writes `id` and `content` into the item object **before** the field loop, and the
field loop writes `o[camelCase(fieldName)] = value` with no collision check. Three collisions are
therefore reachable on a real board, and they are not equally serious:

| Collision | Effect on gh's JSON | Binding |
|---|---|---|
| a board field whose `camelCase(name)` is **`id`** — i.e. named `Id` or `id` | on every item carrying a value for it, the item's **node id is replaced by that field's value** | **`malformed-file`, FATAL**, naming the field and the key |
| a board field whose `camelCase(name)` is **`content`** — named `Content` or `content` | the item's **entire content object is replaced** — title and body both | **`malformed-file`, FATAL**, naming the field and the key |
| two board fields sharing one `camelCase` key where **one of them is `Status`** | the status value is overwritten by, or overwrites, an unrelated field's value | **`malformed-file`, FATAL**, naming **both** field names and the key |
| two board fields sharing one `camelCase` key that is **neither `id` nor `content`**, **neither** field being `Status` | one unread value overwrites another unread value | **not a defect** — ptp reads neither, and refusing a board over two fields it never looks at would be a lockout with no repair the user owes anyone |

**The rows are evaluated in order and the first three win, so the fourth is a residue rather than a
competing rule.** Two fields named `Id` and `id` share a key *and* that key is the reserved `id`: rows one
and four both describe them, and **row one governs** — the entry's identity is overwritten either way, and
how many fields do the overwriting changes nothing. That is why the fourth row reads *neither `id` nor
`content`* **and** *neither field is `Status`*; only then is nothing ptp reads at risk.

This is the same doctrine as `ptp-backlog`'s existing normalized-name collision rule — *never resolved by
picking one*, the problem **names both** — extended to the collision the *transport's own serializer*
introduces rather than the one the board's names introduce. The two rules are **not** the same rule:
ptp's normalization is case-insensitive and whitespace-trimmed and applies only to a **required carrier
name**, so it does not reach `Id` versus `id` (neither is a carrier name) and it does not reach
`camelCase`'s first-rune-only lowering. Both rules run, at R2, and either alone is fatal.

**Detection is a pure function of R2's field list** — every input is a field name — so it is decided
before an item is fetched and never requires inspecting an item.

**Separately: a board carrying more than 100 fields in total — built-in and custom alike — is
`unparseable-file`, fatal.** `ProjectV2.fields` returns the board's built-in configurations (`Title`,
`Assignees`, `Labels`, …) alongside its custom ones, and `.fields.totalCount` counts them all, so the
predicate is and must be the **total**; stating it as *custom fields* would understate when it fires.
`ProjectItems` requests `fields(first: 100)` and paginates items only, so the field-id → key map used for
the flattening covers at most the first 100 fields; a value whose field is outside that window is written
under the **empty-string key**, and if `Status` is outside it **every entry silently reads as having no
status**. The condition is decided from R2's `.totalCount` before any item call. `unparseable-file` is the
right home and no fifth code is needed: the existing definition is *"the board **was obtained** and its
content could not be turned into the in-memory document — a field response of an unexpected shape, an
item payload not interpretable at all"*, and an item payload whose field keys cannot be resolved is
exactly that. The problem names the count, the 100-field ceiling, and the transport as the cause.

### 4.4 The `gh api graphql` supplement

One **query shape**, two aliased connections over the same project, so a single query closes both gaps.
It is one *query*, **not necessarily one invocation**: a cursor is only returned by a completed response,
so a board whose either tier exceeds one page needs the same query re-issued with the advanced cursors,
each alias advancing on its **own**. On a board within one page — the common case — that is exactly one
call.

```graphql
query($login: String!, $number: Int!, $first: Int!, $afterAll: String, $afterArch: String) {
  owner: organization(login: $login) {            # `user(login: $login)` when R1's .owner.type is "User"
    projectV2(number: $number) {
      all: items(first: $first, after: $afterAll,
                 archivedStates: [ARCHIVED, NOT_ARCHIVED]) {
        totalCount
        pageInfo { hasNextPage endCursor }
        nodes { id isArchived createdAt updatedAt }
      }
      archived: items(first: $first, after: $afterArch,
                      archivedStates: [ARCHIVED]) {
        totalCount
        pageInfo { hasNextPage endCursor }
        nodes {
          id
          content {
            type: __typename          # aliased to `type`, matching the porcelain's own key
            ... on DraftIssue  { id title body }
            ... on Issue       { title body number url repository { nameWithOwner } }
            ... on PullRequest { title body number url repository { nameWithOwner } }
          }
          fieldValues(first: 100) {
            nodes {
              __typename
              ... on ProjectV2ItemFieldSingleSelectValue {
                name
                field { ... on ProjectV2SingleSelectField { id } }
              }
            }
          }
        }
      }
    }
  }
}
```

`$first` is 100 (`ProjectV2`'s connection page maximum); each alias pages on its **own** cursor until its
own `pageInfo.hasNextPage` is false, and each then reconciles its accumulated node count against its own
`totalCount`. That reconciliation is R2/R3's **test** but not R2/R3's **remedy**, and the two must not be
conflated: `$first` is already pinned at the connection maximum, so there is no limit to re-size and the
*re-issue once* step has nothing to act on — a cursor traversal is already the exhaustive form that step
exists to reach. A traversal that does not reach its end, **and** a completed traversal still short of its
own `totalCount`, are therefore both the `unreachable-store` outcome **directly, with no retry**. Where a
traversal spans several rounds the count is pinned to the **lowest** that alias reported across them: a
live board can move the count in either direction mid-traversal, that is the same benign race the join
tolerates, and the lowest observed is the tightest bound no such race can violate.

**Why the second alias is not optional.** The brief frames the supplement as recovering the two stamps
and `isArchived`. Recovering only those would bind `archiveReachable: true` and change nothing: an
archived item would enter `epics` with a `createdAt` and **no `title` and no `status`**, raising two
`malformed-entry` problems — structural — so the ready set would be **withheld anyway**, by a different
route. The `archived` alias is what makes the un-withholding real rather than nominal, and it is
cheap because archived items are the small tier by construction.

**Why `all` selects no content.** It is a **roster and stamp lookup**, joined onto the other two by item
node id. Selecting content there would double the payload for the non-archived majority to no purpose.

**The join, and the residual.** The three item sources are read at three different instants and the board
is live, so:

- an id in `all` with no row in R3 ∪ `archived` (a card created, archived, or unarchived between calls) →
  **skipped**, not fatal. It cannot be assembled and it will be seen whole on the next read.
- a row in R3 or `archived` with no `all` row → the entry is produced with `createdAt` and `updatedAt`
  **`null`**. That is not an invention: `ptp-backlog` already states that *a stamp the transport omits
  reads as `null`, and this is not a defect*, and the canonical order already places an entry with an
  unusable `createdAt` **after** every entry with a usable one. So a raced card lands at the **tail** of
  the order and can never displace the head — which is the only place the ordering is load-bearing.
- an id in **both** R3 and `archived` (archived between R3 and R4) → the **`archived` row wins**, being
  the later observation, and the entry is flagged board-archived.

**`isArchived` is taken from `all.nodes[].isArchived` wherever a roster row exists** — one authoritative
source, read last — and **by construction of the source connection otherwise**: `false` for a row that
came only from R3, whose connection returns non-archived items alone, and `true` for a row that came only
from the `archived` alias. There is no third case, and the rule never inspects how many archived rows came
back, which is the inference `ptp-backlog` forbids.

This is deliberately **tolerant rather than fail-closed**, and the asymmetry is the reason: the failure
mode a fail-closed rule would prevent here is a *benign race on a live board*, while the cost would be an
`unreachable-store` on a healthy board every time a human touches a card mid-read. The one direction
that *is* fail-closed is the one that matters — a raced entry can never reach the head of the ready set,
because a missing stamp orders it last.

### 4.5 `--limit` and the `totalCount` reconciliation

**Every list read passes `--limit` explicitly. An invocation that omits it is non-conformant.** gh's
default is 30 (`queries.LimitDefault`), `paginateAttributes` stops at that count, and the command exits
**0** — so a 40-entry backlog silently reads as a 30-entry one, the missing ten being whichever the
connection ordered last. A short read is indistinguishable from a small board **except** by comparing
against `totalCount`, which is why the comparison is mandatory and not advisory.

The value is not a constant. R1's `.items.totalCount` / `.fields.totalCount` size R2 and R3 exactly; each
read then re-checks against **its own** returned `totalCount`; a shortfall is re-issued **once** at that
count; a second shortfall is the `unreachable-store` outcome, under the existing *"the paged fetch did
not complete"* condition. `max(count, 1)` is used because `--limit 0` is silently rewritten to 30 by
`if limit == 0 { limit = LimitDefault }`, and a board can legitimately have zero items.

### 4.6 `--query` is never passed

`gh project item-list --query` is a server-side Projects filter. The read **passes none**, ever. Three
reasons: it would make membership a function of a filter string when `ptp-backlog` states that *every
board item is an entry and no membership test is performed*; it is gated behind a host feature detection
that fails on older GHES, adding a failure mode for nothing; and a filtered `totalCount` is the count of
the **filtered** set, which would silently make the §4.5 reconciliation self-fulfilling.

### 4.7 The version marker, the URL, and the project node id

All three of the superseded plan's project-payload degradations lift:

- **URL** — `.url` is rendered from the payload. The prohibition on **composing** it from owner/type/number
  stands unchanged: it is now unnecessary as well as forbidden.
- **readme** — `.readme` is returned, so the version gate's precedence rule (*the first candidate in
  `shortDescription` wins; the `readme` is consulted only when `shortDescription` carries no candidate at
  all*) operates exactly as written, with **both** limbs live. The superseded plan's inert-limb wording
  and its long assumed-version rendering are **not** carried forward, and the assumed case renders
  `1 (assumed — no version marker on the board)` again.
- **project node id** — `.id` is captured and returned by the read. `0047_07` needs it for
  `gh project item-edit --project-id`, and it has no other free source.

### 4.8 `Status` — type string, option ids, and the zero-option case

- The type test is `.type == "ProjectV2SingleSelectField"`. **`SINGLE_SELECT` never appears in this
  JSON**; a contract that tests for it tests for nothing. Contract prose may keep saying "single-select"
  in English — what changes is the literal an executor compares against.
- The read returns the `Status` field's **`id`**, and its options as **`{id, name}` pairs in board
  order**, names **unnormalized**. `ptp-backlog` already requires the option **names** to be returned
  verbatim for the missing-option advisory and the write path's option selection; this slice adds the
  **ids** alongside, because `gh project item-edit --single-select-option-id` takes an id and the field
  read is the only place it is free.
- A `Status` field with **zero** options has **no `options` key** (omitempty emulation), which reads as
  *zero options*, never as *the key was not returned*. It is **not** a `malformed-file`: the field exists
  and has the right type. Every one of the seven statuses is then named by the existing
  missing-status-option advisory, and the existing write-path zero-match refusal governs the rest.

### 4.9 A `content: null` row is `unparseable-file`

`serializeProjectWithItems` writes `o["content"] = nil` when the item's content typename is none of
`DraftIssue` / `Issue` / `PullRequest` — reachable when the token cannot see the content's repository, or
against a future content type. Such a row yields **no title** (required) and **no body** (three more
slots), and `ptp-backlog` is explicit that *every board item is an entry* with no membership test, so it
cannot simply be dropped.

**Bound: `unparseable-file`, fatal, naming the item by its node id and stating the likely cause.** It is
the existing code's existing definition — *"an item payload not interpretable at all"* — and it needs no
new vocabulary and no new mask. It is fail-closed, and deliberately so: the alternative bindings each
introduce something this slice is specifically meant not to introduce. Masking it would resurrect a
body-unreachable mask cause under a new name; `malformed-entry` on `title` would report a card as
defective when the *token's access* is what is defective, and would leave the entry in `epics` asserting
an empty body it never read. The repair is stated with the problem: grant the token access to the
content's repository, or remove the card from the board.

### 4.10 What the read returns, and what stops being returned

Unchanged in shape, changed in cells:

1. the **document** `{ version, epics }`, the ordered **problem list**, and the **unavailable mask** —
   the mask keeping its single existing cause;
2. the **handle table**, keyed by node id — see §5;
3. the **`Status` field's option names, verbatim and in board order** — now carried as **`{id, name}`**
   pairs, the names still unnormalized;
4. **new:** the **`Status` field's own node id** and the **project's node id**, both required by
   `0047_07` and both free here.

---

## 5. Identity and the handle table — the bindings `0047_07` inherits

**The entry `id` is `gh project item-list`'s `.items[].id`, which is the `ProjectV2Item` node id, which
is the string `gh project item-edit --id` takes for a field-value write.** Identity and address are the
**same value**. `0045_01`'s node-id identity rule therefore stands **unchanged and unqualified**, and the
superseded MCP plan's node-id-versus-numeric split — with its promoted `itemId` cell, its
"never substituted for the other" prose, and its fatal rule for a payload carrying only one of them —
**dissolves entirely** and is not carried forward.

**The handle table becomes `nodeId → { contentType, isArchived, draftIssueId }`.**

| Cell | Source | Why it survives |
|---|---|---|
| `contentType` | `content.type` | the write path's content-type refusal is defined over it |
| `isArchived` | R4 `all.nodes[].isArchived` | the view's board-archived scope-note item; now genuinely populated rather than uniformly `false` |
| `draftIssueId` | `content.id` where `content.type == "DraftIssue"`, else `null` | **`gh project item-edit --title` / `--body` refuse any `--id` not prefixed `DI_`** |
| ~~`itemId`~~ | — | **removed** — it existed only to hold an address distinct from the identity, and there is no such address |

`draftIssueId` is the one cell the brief did not anticipate, and the evidence forces it:
`item_edit.go` refuses a title/body write whose `--id` is not the draft issue's own node id, while the
field-value write takes the item node id. Two different ids, one flag, decided by which other flags are
present. The read is the only place both are free — `content.id` is already in R3's payload — so omitting
it would send `0047_07` back to the board for a value it had and threw away.

**What `0047_07` inherits, stated so it can be consumed without re-deriving anything:**

1. **Every write addresses an item by the entry's own `id`** — the node id — for field-value writes. There
   is no second address and no translation step.
2. **A draft-issue title or body write addresses the draft issue's own node id, not the entry `id`.**
   Passing the entry `id` is refused by gh with a `DI_` prefix error, not silently misapplied.
   `handle.draftIssueId` carries that value and `0047_07` may take it as a **hint**; that slice's own
   **compose read**, taken immediately before the dispatch, stays **authoritative** for the coordinate — a
   coordinate carried from a snapshot goes stale destructively. What this slice establishes for that path
   is the value's **source** and its **`null`** case (item 3), never the dispatch.
3. **`handle.draftIssueId` is `null` for `Issue` and `PullRequest` items**, which is the concrete shape of
   the content-type refusal the read path already installs: there is no `gh project item-edit` path to a
   non-draft item's title or body at all.
4. **The `Status` field's node id** (R2 `.id`) is `--field-id`; the **project's node id** (R1 `.id`) is
   `--project-id`; the **option id** for the resolved status row (R2 `.options[].id`) is
   `--single-select-option-id`. All three come from this read and none needs a further call.
5. **The status option table's write-side selection matches on the option `name`** through the resolved
   table and then uses that option's **`id`**. Matching on the id would make a configuration file hold
   opaque board-generated strings; matching on the name and carrying the id is what keeps
   `backlog.statusOptions` human-writable.
6. **The body is reachable, so the never-destroy-the-user's-text obligation is satisfiable.** The
   superseded plan's finding that a composing write could not preserve a body it never read **does not
   transfer**; `0047_07` is not blocked on it and must not carry that refusal forward.

---

## 6. `archiveReachable`, degraded scope, and the runner

`archiveReachable` is published on **`0047_05`'s preflight record** and is bound there from whether the
contract admits `gh api graphql`. This slice **consumes** it and supplies the read that justifies `true`:
the `archivedStates: [ARCHIVED, NOT_ARCHIVED]` roster plus the `archivedStates: [ARCHIVED]` content
selection together return every archived item **whole**.

`ptp-backlog`'s consumer rule is unchanged and still binds: **only `true` establishes full scope**;
`false` and `"unknown"` are treated identically as *not established*, and reachability is **never inferred
from a result set** — a board with no archived cards returns exactly what an archive-limited transport
returns. Nothing here relaxes that; what changes is that the fact is now `true` on evidence.

Consequences, stated rather than left to inference:

- **Degraded scope does not hold** under this transport. The store-shaped withholding condition is not
  met, so the ready set is **not** withheld on that ground. The problem-based withholding condition is
  entirely unaffected — a `malformed-entry` anywhere still withholds the ready set, exactly as before.
- **An archived item is an ordinary entry**, in `epics`, in the canonical order, eligible for the ready
  set, and flagged board-archived in the view's scope note. That is `ptp-backlog`'s existing rule finally
  being satisfiable.
- **`/ptp:backlog-run` is startable.** `skills/ptp-backlog-run/SKILL.md`'s *"A withheld ready set is not
  an empty one"* paragraph currently cites `0042_03`'s degraded scope by name as though it were the
  standing state. It is rewritten to describe a withheld ready set as the **conditional** state it now is
  — it fires when the preflight record does not establish archive reachability, and under a transport
  that does establish it the refusal does not fire at all — while keeping, word for word, the rule that a
  withheld ready set is **never** reported as clean exhaustion.

The degraded-scope machinery is **kept, not deleted**. It is the correct behavior for any transport that
cannot reach archived items, `archiveReachable` is a per-transport fact rather than a constant, and
deleting the rule would mean a future transport silently ran the backlog on a partial order.

---

## 7. Risks and edge cases

| Case | Handling |
|---|---|
| **empty board** | R3 returns `{"items":[],"totalCount":0}` at exit 0 — the exporter returns before gh's no-results error — so "no entries yet" stays reachable **only** from a successfully-read board with the required field and no items |
| **`--limit` omitted** | non-conformant; the read states the flag explicitly and reconciles against `totalCount`. gh's default of 30 exits 0 on a short read |
| **`--limit 0`** | never issued; `max(count, 1)` is used because gh rewrites 0 to 30 |
| **short read after one re-issue** | `unreachable-store`, under *the paged fetch did not complete* — never a short board |
| **board with > 30 items** | sized from R1's `items.totalCount`; gh pages internally at 100 per page |
| **board with > 100 fields in total, built-in and custom alike** | `unparseable-file`, fatal, decided at R2 — the flattening's field map is capped at 100 and `Status` could fall outside it |
| **field named `Id` / `Content`** | `malformed-file`, fatal, naming the field and the key it collides with |
| **two fields sharing a camelCase key, one being `Status`** | `malformed-file`, fatal, naming both |
| **two fields sharing a camelCase key that is neither `id` nor `content`, neither being `Status`** | **not a defect** — neither is read. A shared key that *is* `id` or `content` is the fatal row above, not this one |
| **`Status` absent / wrong type** | `malformed-file`, fatal, decided at R2 before any item call; the type literal is `ProjectV2SingleSelectField` |
| **`Status` with zero options** | no `options` key; **not** a defect; every status is named by the existing advisory |
| **item with no `Status` value** | no key for it in that item object → the genuine unset state → `malformed-entry` on `status`, structural. Unambiguous, because the flattening always includes every field the item has a value for |
| **`content: null`** | `unparseable-file`, fatal, naming the item and the likely cause (token cannot see the content's repository) |
| **`archived` alias returns an item R3 also returned** | the `archived` row wins as the later observation; the entry is flagged board-archived |
| **`all` roster row with no content row** | skipped — a card created or moved mid-read; seen whole next time |
| **content row with no `all` row** | `createdAt` / `updatedAt` `null` — already not a defect — and the entry orders **last**, so it can never head the ready set |
| **stamp that will not normalize** | unchanged: `malformed-entry` on that field, never coerced |
| **token lacking `project` scope** | `0047_05`'s stage-3 preflight refusal, before any read; never surfaces here |
| **a future gh that returns stamps in `item-list`** | the supplement's `all` alias becomes redundant; the join degenerates; **no contract edit is forced**, because the mapping names the source per field |

---

## 8. Assumptions

Recorded because autonomous mode took them without asking.

1. **`0047_05` lands `archiveReachable` as a preflight-record fact bound from whether the contract admits
   `gh api graphql`, and admits it.** This slice supplies the query that justifies `true` and consumes the
   record; it never re-derives the fact and never infers it from a result set. If `0047_05` binds
   otherwise, this slice's degraded-scope consequences do not fire and everything else stands unchanged —
   the mapping, the collision rules, and the `--limit` reconciliation are independent of it.
2. **`0047_05`'s shell contract covers argument construction, quoting, exit codes, stderr, and JSON
   parsing**, including multi-line `-f query='…'` on Windows/Git-Bash. This slice names invocations and
   arguments and restates none of that.
3. **The installed gh is 2.89.0 and the pinned source is the authority.** Where a `--help` transcript and
   the source disagree, the source wins; where the source and GitHub's live schema disagree about what is
   *possible*, the schema wins and the source describes only what gh currently *asks for*.
4. **`ptp-backlog`'s READ step labels are cited by name elsewhere**, so they are not renumbered — the same
   judgement the superseded plan made and for the same reason.
5. **Handles stay outside the entry objects.** `draftIssueId` is a handle cell, not an eleventh entry
   field; the entry model gains nothing store-specific.
6. **`0047_02`'s configuration gate runs first and is untouched.** READ step 0 keeps all three of its
   grounds; this slice begins at step 1's exit.
7. **Board-identity keys are `backlog.projectOwner` / `backlog.projectNumber`.** They are named as
   `--owner` and the positional `<number>` and are not redefined here.
8. **A raced card is tolerated rather than refused.** Bound in §4.4; the fail-closed direction is
   preserved where it matters (a stampless entry orders last and cannot head the ready set).

---

## 9. Success criteria

Provable by reading the changed files, without calling a Projects command:

1. `skills/ptp-backlog/SKILL.md`'s `READ:` block names `gh project view`, `gh project field-list`,
   `gh project item-list`, and `gh api graphql`; passes an explicit `--limit` to both list reads;
   reconciles each against its own `totalCount`; and states that the field read precedes the item read
   while the step labels are not renumbered.
2. The same file carries a camelCase-flattening subsection binding the three fatal collisions, the
   not-a-defect fourth case, and the `> 100` fields `unparseable-file` rule.
3. The same file's carrier mapping names `content.body` as the source of `description` and of the four
   block keys, and the string `body-unreachable` appears **nowhere** under `skills/`, `commands/`, or
   `openspec/specs/` — the shipped contract paths. It survives only where it is named in order to be
   rejected: this change's own planning artifacts and the superseded plan they cite.
4. The same file's handle-table paragraph reads `nodeId → { contentType, isArchived, draftIssueId }`,
   states that identity and address are one value, and carries no `itemId` cell.
5. The same file's degraded-scope section states that reachability is a per-transport fact, that this
   transport establishes it via `gh api graphql`, and that the withholding therefore does not fire — while
   keeping the never-infer-from-a-result-set prohibition verbatim.
6. `commands/backlog.md` renders the project URL from the payload (still never composed), renders the
   assumed-version wording without the readme-unreachable qualifier, and carries no unreachable-body
   scope-note item.
7. `skills/ptp-backlog-run/SKILL.md`'s withheld-ready-set paragraph describes the condition as
   conditional on the preflight record and keeps the never-clean-exhaustion rule.
8. `npx -y openspec validate 0047_06_backlog-gh-read-path --strict` passes.
9. The four problem codes are the same four, and `rg -n "mcp__" skills/ptp-backlog/SKILL.md
   commands/backlog.md skills/ptp-backlog-run/SKILL.md` returns nothing.
