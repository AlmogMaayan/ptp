# Design — `0047_06_backlog-gh-read-path`

Binds `ptp-backlog`'s READ protocol steps 2 / 2b / 3 onto concrete `gh` invocations and onto gh's actual
JSON. Every claim below is grounded in §1's evidence. **Four** files change:
`skills/ptp-backlog/SKILL.md`, `commands/backlog.md`, `skills/ptp-backlog-run/SKILL.md`, and — for the
single archive-reachability binding line of §10 and nothing else — `skills/ptp-github-projects-gh/SKILL.md`,
the transport contract `0047_05` creates.

`0047_05_backlog-gh-cli-transport` owns the preflight, the configuration surface, and the
**shell-invocation contract** — argument construction, multi-line quoting on Windows/Git-Bash, exit
codes, `--format json` / `--jq` parsing, and the stderr surface. All of that is **consumed** here and
restated nowhere. `0047_02_backlog-config-gate-enforcement` owns READ step 0, untouched.

---

## §1. The evidence, quoted

### §1.1 Tier 1 — the installed binary

```
$ gh --version
gh version 2.89.0 (2026-03-26)
https://github.com/cli/cli/releases/tag/v2.89.0
```

```
$ gh project field-list --help
  -L, --limit int         Maximum number of fields to fetch (default 30)

$ gh project item-list --help
  -L, --limit int         Maximum number of items to fetch (default 30)
      --query string      Filter items using the Projects filter syntax, e.g. "assignee:octocat -status:Done"

$ gh project view --help
      --format string     Output format: {json}
      --owner string      Login of the owner. Use "@me" for the current user.
    ( no --limit )

$ gh project item-edit --help
      --body string                      Body of the draft issue item
      --field-id string                  ID of the field to update
      --id string                        ID of the item to edit
      --project-id string                ID of the project to which the field belongs to
      --single-select-option-id string   ID of the single select option value to set on the field
      --title string                     Title of the draft issue item

$ gh project --help
  The minimum required scope for the token is: `project`.
```

`gh project item-list` has **no `--archived` flag and no archived-state flag of any kind**. Its only
result-widening or narrowing input is `--query`, a *narrowing* filter.

### §1.2 Tier 1 — `cli/cli` at tag `v2.89.0` (authority for what gh asks for)

**Limits** — `pkg/cmd/project/shared/queries/queries.go`:

```go
const (
	LimitDefault = 30
	LimitMax     = 100 // https://docs.github.com/en/graphql/overview/resource-limitations#node-limit
)
```

and `pkg/cmd/project/item-list/item_list.go`:

```go
listCmd.Flags().IntVarP(&opts.limit, "limit", "L", queries.LimitDefault, "Maximum number of items to fetch")
```

with the pager stopping at the limit and returning cleanly:

```go
func paginateAttributes[N projectAttribute](...) ([]N, error) {
	hasNextPage := p.HasNextPage()
	cursor := p.EndCursor()
	for {
		if !hasNextPage || len(nodes) >= limit {
			return nodes, nil
		}
		...
	}
}
```

**The project payload** — `Project.ExportData`:

```go
return map[string]interface{}{
	"number": p.Number, "url": p.URL, "shortDescription": p.ShortDescription,
	"public": p.Public, "closed": p.Closed, "title": p.Title, "id": p.ID, "readme": p.Readme,
	"items":  map[string]interface{}{"totalCount": p.Items.TotalCount},
	"fields": map[string]interface{}{"totalCount": p.Fields.TotalCount},
	"owner":  map[string]interface{}{"type": p.OwnerType(), "login": p.OwnerLogin()},
}
```

reached by `view.go` through `NewProject(canPrompt, owner, number, /*fields=*/true)`, which issues the
query with `firstItems: 0` and `firstFields: LimitMax` — so **both `totalCount`s are real even though
`view` fetches no item nodes**, `totalCount` being independent of `first`.

**The field payload** — `ProjectFields.ExportData` → `{"fields": […], "totalCount": N}`, each element:

```go
func (p ProjectField) ExportData(_ []string) map[string]interface{} {
	v := map[string]interface{}{"id": p.ID(), "name": p.Name(), "type": p.Type()}
	// Emulate omitempty
	if opts := p.Options(); len(opts) != 0 {
		options := make([]map[string]interface{}, len(opts))
		for i, opt := range opts { options[i] = opt.ExportData(nil) }
		v["options"] = options
	}
	return v
}

func (f SingleSelectFieldOptions) ExportData(_ []string) map[string]interface{} {
	return map[string]interface{}{"id": f.ID, "name": f.Name}
}

func (p ProjectField) Type() string { return p.TypeName }   // __typename
```

`ProjectField`'s inline fragments are `... on ProjectV2Field`, `... on ProjectV2IterationField`,
`... on ProjectV2SingleSelectField` — so `.type` is one of those three literals.

**The item payload** — `serializeProjectWithItems`, quoted in full because it is the single most
consequential function in this slice:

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

wrapped by

```go
func (p Project) DetailedItems() map[string]interface{} {
	return map[string]interface{}{"items": serializeProjectWithItems(&p), "totalCount": p.Items.TotalCount}
}
```

**The content exporters** — the body is present on all three:

```go
func (i DraftIssue) ExportData(_ []string) map[string]interface{} {
	v := map[string]interface{}{"title": i.Title, "body": i.Body, "type": "DraftIssue"}
	if i.ID != "" { v["id"] = i.ID }
	return v
}
func (i Issue) ExportData(_ []string) map[string]interface{} {
	return map[string]interface{}{"type": "Issue", "body": i.Body, "title": i.Title,
		"number": i.Number, "repository": i.Repository.NameWithOwner, "url": i.URL}
}
func (pr PullRequest) ExportData(_ []string) map[string]interface{} {
	return map[string]interface{}{"type": "PullRequest", "body": pr.Body, "title": pr.Title,
		"number": pr.Number, "repository": pr.Repository.NameWithOwner, "url": pr.URL}
}
```

and `ProjectItemContent` selects `DraftIssue { ID Body Title }`, so `content.id` is populated on draft
rows.

**How `content` becomes `nil`** — the two links §11 rests on, both re-verified at v2.89.0 / against the
live schema:

```go
type ProjectItemContent struct {
	TypeName    string      `graphql:"__typename"`
	DraftIssue  DraftIssue  `graphql:"... on DraftIssue"`
	PullRequest PullRequest `graphql:"... on PullRequest"`
	Issue       Issue       `graphql:"... on Issue"`
}
func (p ProjectItem) Type() string { return p.Content.TypeName }

func (p ProjectItem) DetailedItem() exportable {
	switch p.Type() {
	case "DraftIssue": …
	case "Issue":      …
	case "PullRequest":…
	}
	return nil            // every other value, INCLUDING the empty string
}
```

and, introspected this session:

```jsonc
// __type(name: "ProjectV2Item").fields[] where name == "content"
{ "name": "content", "type": { "kind": "UNION", "name": "ProjectV2ItemContent", "ofType": null } }
```

`kind` is **`UNION`, not `NON_NULL`** — so `content` is **nullable on the API**, and a null resolves the
Go struct's `TypeName` to the **empty string**, which falls through `DetailedItem()`'s switch to `nil` and
so to `o["content"] = nil`. A nullable node resolving to null is GitHub's standard shape for a node the
**viewer cannot resolve**, which is why §11 names an unresolvable repository as the *likely* cause rather
than the only one — the switch's fall-through also catches a **future fourth content type**, and §11 says
so.

**The single-select value** — the option **name only**:

```go
case "ProjectV2ItemFieldSingleSelectValue":
	return v.ProjectV2ItemFieldSingleSelectValue.Name
```

**The items connection gh asks for**, and the item fields it selects:

```go
Items struct {
	PageInfo   PageInfo
	TotalCount int
	Nodes      []ProjectItem
} `graphql:"items(first: $firstItems, after: $afterItems)"`      // and a `query: $query` variant

type ProjectItem struct {
	Content     ProjectItemContent
	Id          string
	FieldValues struct{ Nodes []FieldValueNodes } `graphql:"fieldValues(first: 100)"`
}
```

and, in `ProjectItems` (the function `item-list` calls), the fields are **not** paginated:

```go
variables := map[string]interface{}{
	"firstItems":  githubv4.Int(first),
	"afterItems":  (*githubv4.String)(nil),
	"firstFields": githubv4.Int(LimitMax),      // 100, fixed
	"afterFields": (*githubv4.String)(nil),
	"number":      githubv4.Int(number),
}
```

> **`rg -c 'archivedStates|isArchived|createdAt|updatedAt' queries.go` → 0.** None of the four appears
> anywhere in the file.

**The empty-board path** — `item_list.go` returns through the exporter *before* the table printer's
no-results error:

```go
if config.opts.exporter != nil {
	return config.opts.exporter.Write(config.io, project.DetailedItems())
}
return printResults(config, project.Items.Nodes, owner.Login)   // NewNoResultsError lives here
```

**The two meanings of `item-edit --id`** — `pkg/cmd/project/item-edit/item_edit.go`:

```go
func updateDraftIssue(config editItemConfig) error {
	if !strings.HasPrefix(config.opts.itemID, "DI_") {
		return cmdutil.FlagErrorf("ID must be the ID of the draft issue content which is prefixed with `DI_`")
	}
	...
}
```

against the field-value path, which passes the same flag as the **item** id:

```go
ItemID: githubv4.ID(config.opts.itemID),   // updateProjectV2ItemFieldValue
```

### §1.3 Tier 1 — GitHub's live GraphQL schema (authority for what is possible)

Introspected this session via `gh api graphql`:

```jsonc
// __type(name: "ProjectV2").fields[] where name == "items" → args[] where name == "archivedStates"
{
  "name": "archivedStates",
  "description": "Filter items by their archived state. Defaults to only returning items that are not archived.",
  "defaultValue": "[NOT_ARCHIVED]",
  "type": { "kind": "LIST", "name": null,
            "ofType": { "kind": "NON_NULL", "name": null,
                        "ofType": { "kind": "ENUM", "name": "ProjectV2ItemArchivedState" } } }
}
```

```
__type(name: "ProjectV2ItemArchivedState").enumValues  → ARCHIVED, NOT_ARCHIVED
__type(name: "ProjectV2Item").fields                   → content, createdAt, creator, fieldValueByName,
                                                          fieldValues, fullDatabaseId, id, isArchived,
                                                          project, type, updatedAt
__type(name: "ProjectV2ItemContent").possibleTypes     → DraftIssue, Issue, PullRequest
```

**Therefore both residual gaps are gh's selection set, not the API's.** `createdAt`, `updatedAt`, and
`isArchived` exist on `ProjectV2Item`; `archivedStates` exists on the connection with an
`[ARCHIVED, NOT_ARCHIVED]` value available; gh asks for none of them. `gh api graphql` reaches all four
under the same binary and the same credentials.

### §1.4 The reachability audit

| # | Entry slot | MCP path (superseded `0047_03`) | gh path |
|---|---|---|---|
| 1 | `id` | node id **+** a separate numeric address | **`.items[].id` — one value, identity and address** |
| 2 | `title` | reachable | reachable — `content.title` |
| 3 | `description` | **unreachable** | **reachable** — `content.body` |
| 4 | `status` | only if `fields:` was passed | reachable — flattened under `camelCase(<field name>)` |
| 5 | `changeEpics` | **unreachable** | **reachable** — `content.body` block |
| 6 | `attributionWarnings` | **unreachable** | **reachable** — `content.body` block |
| 7 | `runBaseline` | **unreachable** | **reachable** — `content.body` block |
| 8 | `createdAt` | reachable | **only via `gh api graphql`** |
| 9 | `updatedAt` | reachable | **only via `gh api graphql`** |
| 10 | `notes` | **unreachable** | **reachable** — `content.body` block |
| — | project URL | **unreachable** | **reachable** — `.url` |
| — | project readme | **unreachable** | **reachable** — `.readme` |
| — | project node id | not established | **reachable** — `.id` |
| — | `Status` option **ids** | not established | **reachable** — `.options[].id` |
| — | archived tier | **unreachable** | **only via `gh api graphql`** |

---

## §2. Ownership and blast radius

| Owned here | Owned elsewhere, cited |
|---|---|
| which `gh` invocations the read issues, in what order, with what arguments | how a `gh` argument list is built, quoted, and parsed — `0047_05` |
| what each JSON path means for the entry model | the preflight, its stages, its verdicts, its record — `0047_05` |
| the `--limit` / `totalCount` reconciliation | READ step 0's two configuration grounds — `0047_02`, as reduced by `0047_05` when `backlog.mcpServer` was retired |
| the camelCase collision rules and the 100-field ceiling | the entry model, the status enum, the option table's matching semantics — `ptp-backlog`, unchanged |
| the handle table's cells | the four problem codes and their fatal/structural split — `ptp-backlog`, unchanged |
| the **upward correction** of `archiveReachable`'s established value to `true`, at `0047_05`'s single binding point, and its consequences | the field name, the three literals, the establishment rule, and the record that publishes them — `0047_05` |
| every write's inherited inputs, **stated** | every write, **designed** — `0047_07` |

---

## §3. The four reads

### §3.1 The dispatch

```
R1.  gh project view <backlog.projectNumber> --owner <backlog.projectOwner> --format json

     .title             → the header's project title
     .url               → the header's project URL          (never composed; see §9.1)
     .shortDescription  → version-marker candidates, PRIMARY limb
     .readme            → version-marker candidates, FALLBACK limb   (see §9.2)
     .id                → the PROJECT node id                (`item-edit --project-id`; for 0047_07)
     .owner.type        → "User" | "Organization"            (R4's ROOT SELECTOR: the raw
                          read enters through `organization(login:)` or `user(login:)`,
                          the porcelain's bare --owner having no raw equivalent)
     .owner.login       → corroborates backlog.projectOwner
     .items.totalCount  → the exact --limit for R3           (the NOT_ARCHIVED count)
     .fields.totalCount → the exact --limit for R2, and the >100 guard input

     not obtained → the `unreachable-store` outcome. STOP.

R2.  gh project field-list <number> --owner <login> --format json --limit <max(.fields.totalCount, 1)>

     reconcile (.fields | length) == .totalCount              (§6)
     establish, BEFORE ANY ITEM CALL:
       the `Status` field's PRESENCE by ptp's own normalization  → absent ⇒ malformed-file, FATAL
       .type == "ProjectV2SingleSelectField"                     → else   ⇒ malformed-file, FATAL
       a ptp-normalized NAME collision on `Status`               → malformed-file, FATAL, naming both
       a camelCase KEY collision (§5.2)                          → malformed-file, FATAL, naming both
       .totalCount > 100                                         → unparseable-file, FATAL (§5.3)
       .id                                                       → the Status FIELD node id (for 0047_07)
       .options[] as {id, name}, board order, names UNNORMALIZED → returned by the read

R3.  gh project item-list <number> --owner <login> --format json --limit <max(.items.totalCount, 1)>

     NO --query is ever passed (§3.3).
     reconcile (.items | length) == .totalCount               (§6)
     yields one row per NON-ARCHIVED item.

R4.  gh api graphql  — ONE QUERY, TWO aliased item connections (§7), re-issued once per
     page round with each alias advancing on its OWN cursor. One query shape, not two.

     all      → { id, isArchived, createdAt, updatedAt } for EVERY item, archived or not
     archived → { id, content{…}, fieldValues{…} } for the items R3 could not return

     a page not obtained, or a loop not reaching hasNextPage:false
       → the `unreachable-store` outcome. STOP.
```

### §3.2 Why this order

**R1 first because it sizes R2 and R3.** `.fields.totalCount` and `.items.totalCount` are the only
free, in-band counts available before a list read, and §6 requires an explicit `--limit`. Without R1
first, both list reads would have to guess a limit and then correct — two calls each in the common case
instead of one.

**R2 before R3** because every **carrier** `malformed-file` decision — presence, type, and both collision
rules — is a property of the **field list**, and taking those decisions before any item call is what keeps
a *board defect* from being laundered into a *transport error*. (The **version-marker** `malformed-file`
is the one that is not: it is a property of R1's `.shortDescription`, and the READ block applies the
version gate at step 4, after the item fetch. That ordering is `ptp-backlog`'s existing one and this slice
does not move it.) It is also what makes §5.2's collision detection a pure function of R2's output: the
collision is decided from field **names**, never by inspecting an item.

**R4 last** because its `archived` alias supplies content for items R3 did not return, and reading it
last makes that content the freshest observation — which is what settles the both-sources case in §7.3.

**The READ block's step labels `2`, `2b`, and `3` are not renumbered.** Other prose in `ptp-backlog`,
`commands/backlog.md`, and `ptp-backlog-write` cites "step 3" (the option names a read returns) and
"step 2b" (the item fetch) **by name**. R1 lands in step 2, R2 in step 3, and R3 + R4 in step 2b. Prose
cites a step by what it does, never by its position — the same judgement the superseded plan made, for
the same reason.

### §3.3 `--query` is never passed

Three independent reasons, and each alone is sufficient:

1. **It would make membership a function of a filter string.** `ptp-backlog` states that *every item on
   the resolved board is a backlog entry* and that *no membership test is performed*. A `--query` is a
   membership test with a different name.
2. **It is host-gated.** `item_list.go` runs a feature detection when `--query` is set and errors with
   *"the `--query` flag is not supported on this GitHub host"* on older GHES — a failure mode bought for
   nothing.
3. **It would corrupt §6's reconciliation.** Under a filter, `totalCount` is the count of the
   **filtered** set, so `len(items) == totalCount` would hold over a truncated view of the board and the
   check would silently become self-fulfilling.

---

## §4. The JSON → entry-model mapping

| # | Entry field | Required | Source | Path |
|---|---|---|---|---|
| 1 | `id` | **yes** | R3 / R4 `archived` | `.items[].id` — the `ProjectV2Item` node id |
| 2 | `title` | **yes** | the same row's content | `content.title` |
| 3 | `description` | no | the same row's content | `content.body`, everything before the `begin` sentinel |
| 4 | `status` | **yes** | R3: the same row, flattened · R4 `archived`: the row's `fieldValues` | **R3** `.items[].<camelCase(<Status field name>)>` — the option **name**. **R4 `archived`** the `fieldValues.nodes[]` entry whose `__typename` is `ProjectV2ItemFieldSingleSelectValue` **and** whose `field.id` equals R2's `Status` field `.id` → its `.name`. No such node ⇒ the same *no `Status` selected* state as a missing flattened key |
| 5 | `changeEpics` | no | `content.body` | sentinel block key `changeEpics` |
| 6 | `attributionWarnings` | no | `content.body` | sentinel block key `attributionWarnings` |
| 7 | `runBaseline` | no | `content.body` | sentinel block key `runBaseline` |
| 8 | `createdAt` | no | **R4 `all`** | `nodes[].createdAt`, normalized to a UTC instant |
| 9 | `updatedAt` | no | **R4 `all`** | `nodes[].updatedAt`, normalized to a UTC instant |
| 10 | `notes` | no | `content.body` | sentinel block key `notes` |

Document level: `version` from the marker in R1's `.shortDescription`, falling back to R1's `.readme`;
`epics` from the joined item set in `ptp-backlog`'s canonical `createdAt` order.

Handle table, keyed by node id: `contentType` from `content.type`; `isArchived` per §7.4;
`draftIssueId` from `content.id` where `content.type == "DraftIssue"`, `null` otherwise. **The two
sources agree on that key by construction**: R3's porcelain synthesizes `content.type`, and R4's
`archived` alias aliases `__typename` to `type` for exactly that reason (§7.1) — the raw schema has no
`type` field on `ProjectV2ItemContent` and would otherwise deliver `__typename`.

**The two sources carry `status` in two shapes, and the archived shape must be spelled out or the second
alias fails at its whole purpose.** The porcelain flattens the value under a camel-cased key; the raw
GraphQL does not flatten anything, returning `fieldValues.nodes[]` instead. Selecting by **`field.id`
against R2's `Status` field node id** — not by name, and not by position — is what makes the two agree:
it is the same field object R2 already identified, so no second normalization is performed and no name
matching is repeated. The selected node's `.name` then enters the **same** option table by the **same**
case-insensitive, whitespace-trimmed match as an unarchived row's. Without this, an archived item reaches
`epics` with no `status`, raising a structural `malformed-entry` that withholds the ready set — which is
exactly the outcome §7.2 says the second alias exists to prevent.

**No entry field is read from more than one carrier.** R3 and R4's `archived` alias are two sources of
the same carriers, **partitioned by the board's archive state** — the connections they draw from are
disjoint by their own filters — not two carriers for one field. The one case where a single id appears in
both is the mid-read archive transition of §7.3, and the **join resolves it to exactly one row before any
carrier is read** (the `archived` row wins, as the later observation), so every produced entry still reads
each field from exactly one payload. The mapping rule in `ptp-backlog` is unchanged.

**All ten slots are reachable, so this slice introduces no board-wide unavailable mask and adds no second
cause to the existing one.** The unavailable mask keeps exactly the meaning `ptp-backlog` gives it: the
four block-carried fields of an entry whose **sentinel block did not parse**, plus `description` never.
The superseded plan's `body-unreachable` cause is **not carried forward** and must not be reintroduced;
`description`, `changeEpics`, `attributionWarnings`, `runBaseline`, and `notes` are all read from a body
that is in hand.

---

## §5. The flattening, the collision, and the field ceiling

### §5.1 What gh does

```go
o["id"] = i.Id
o["content"] = …                                   // or nil
for _, v := range i.FieldValues.Nodes {
	o[fields[v.ID()]] = projectFieldValueData(v)   // fields[id] == camelCase(fieldName)
}
```

Three properties follow directly and all three matter:

1. **The field loop runs last**, so a field value can overwrite `id` or `content`, and never the reverse.
2. **`camelCase` lowercases only the first *byte*** — `strings.ToLower(s[0:1]) + s[1:]`, a byte slice
   rather than a rune — and alters nothing else. `Status` → `status`; `In Progress` → `in Progress`
   (the space survives); `ID` → `iD`; `Id` → `id`. Every name the collision rule turns on is ASCII, where
   byte and rune coincide, so the rule below is unaffected; the distinction is recorded because the rule
   claims to reproduce this function exactly.
3. **A field with no value on an item contributes no key.** So an item object *without* the `Status`
   key is the genuine *no `Status` selected* state — `malformed-entry` on `status`, structural — and it
   can never mean *ptp did not ask for the field*, because ptp does not choose what is flattened.

### §5.2 The collision rule

| Condition | What gh's JSON does | Binding |
|---|---|---|
| a board field whose `camelCase(name)` is **`id`** (named `Id` or `id`) | on every item carrying a value for it, the item's **node id is replaced** by that field's value | **`malformed-file`, FATAL**, naming the field and the key |
| a board field whose `camelCase(name)` is **`content`** (named `Content` or `content`) | the item's **entire content object is replaced** — `title` and `body` together | **`malformed-file`, FATAL**, naming the field and the key |
| two board fields sharing one `camelCase` key where **one is `Status`** | the status value is overwritten by, or overwrites, an unrelated field's value | **`malformed-file`, FATAL**, naming **both** field names and the key |
| two board fields sharing one `camelCase` key that is **neither `id` nor `content`**, **neither field being `Status`** | one unread value overwrites another unread value | **not a defect** |

**Why fatal, and why never resolved by picking one.** This is `ptp-backlog`'s existing normalized-name
collision doctrine — *never resolved by picking one; the problem names both* — extended to the collision
the **transport's serializer** introduces rather than the one the board's own names introduce. The first
two rows are worse than the existing rule's case: they do not make a carrier ambiguous, they make an
entry's **identity** or its **whole content** silently wrong, and a wrong `id` is a wrong
`/ptp:backlog-edit` target.

**The two rules are not the same rule and both run.** ptp's normalization is case-insensitive and
whitespace-trimmed and applies only to a **required carrier name**; it therefore does not reach `Id`
versus `id` (neither is a carrier name), and it does not model `camelCase`'s first-rune-only lowering.
Either rule alone is fatal, and both are decided at R2.

**Why the fourth row is not a defect.** ptp reads neither field. Refusing a board over two custom fields
it never looks at would be a lockout the user owes nobody a repair for — the same reasoning that makes an
unrecognized custom field inert rather than a problem.

**The four rows are evaluated in order and the first three win, so the fourth is a residue rather than a
competing rule.** Two fields named `Id` and `id` share a key *and* that key is the reserved `id`: rows one
and four both describe them, and **row one governs** — the entry's identity is overwritten either way, and
the number of fields doing the overwriting changes nothing. The fourth row therefore reads *neither field
is `Status`* **and** *the shared key is neither `id` nor `content`*; only then is nothing ptp reads at
risk.

**Detection is a pure function of R2's `.fields[].name`.** No item is inspected, so the rule cannot
depend on which items happen to carry which values.

### §5.3 The 100-field ceiling

`ProjectItems` requests `"firstFields": githubv4.Int(LimitMax)` — **100, fixed** — and paginates
**items** only. So the `fields` map used for the flattening covers at most the **first 100** board
fields. A value whose field id is outside that map is written under `fields[id]`'s zero value — the
**empty string** — and if `Status` is among the unmapped fields, **every entry silently reads as having
no status**, which would render as a board-wide `malformed-entry` storm blamed on the cards.

**Bound: `.fields.totalCount > 100` at R2 is `unparseable-file`, FATAL**, naming the count, the
100-field ceiling, and the transport as the cause.

**The ceiling counts every board field, not just the custom ones.** `ProjectV2.fields` — and therefore
both `.fields.totalCount` and the `fields(first: 100)` window the flattening map is built from — returns
built-in configurations (`Title`, `Assignees`, `Labels`, `Repository`, `Milestone`, `Reviewers`, `Linked
pull requests`, …) alongside custom ones, all as `ProjectV2Field` / `ProjectV2IterationField` /
`ProjectV2SingleSelectField`. gh offers no custom-only count and no filter, so the predicate is and must
be the **total**. Every artifact states it as a total; a board's built-ins consume part of the same
budget, and describing the rule as *more than 100 custom fields* would understate when it fires.

`unparseable-file` is the right home and no fifth code is required. Its existing definition is *"the
board **was obtained** and its content could not be turned into the in-memory document — a field response
of an unexpected shape, an item payload not interpretable at all"*, and an item payload whose field keys
cannot be resolved is exactly an item payload that cannot be interpreted. `malformed-file` was considered
and rejected: its conditions are a missing, mistyped, or name-colliding **required carrier** and a bad
version marker, and a 101st unrelated field is none of those.

(`ProjectItem.FieldValues` is `fieldValues(first: 100)`, hardcoded per item. With the board's field count
capped at 100 by this rule, no item can carry more than 100 field values, so that second ceiling is
unreachable and needs no rule of its own. It is stated so a later reader does not re-derive it.)

### §5.4 Reading the status value

- **Match on the flattened value through the resolved option table** — case-insensitively,
  whitespace-trimmed — unchanged. `projectFieldValueData` returns the option **`Name`** for a
  single-select, so the flattened value is a plain string.
- **No option id and no colour reach the entry model from an item.** The existing prohibition on
  inferring anything from an option's order, position, or colour is unchanged; the option **ids** used by
  the write path come from **R2**, never from an item row.
- **The key is `camelCase(<the board's Status field name, verbatim>)`**, derived from R2's `.name` —
  not the literal `status`. A board whose field is named `  Status  ` matches ptp's normalization (which
  trims) and flattens under the key `  Status  ` (which gh does not trim), and only deriving the key from
  the verbatim name reads it.

---

## §6. `--limit` and the `totalCount` reconciliation

### §6.1 The defect being closed

`LimitDefault = 30`; `paginateAttributes` returns as soon as `len(nodes) >= limit`; and the command
exits **0**. So `gh project item-list --format json` against a 41-entry board returns 30 rows, no
warning, and a successful exit. A short read is **indistinguishable from a small board** except by
`totalCount`, which `DetailedItems` and `ProjectFields.ExportData` both return.

### §6.2 The rule

1. **Every list read passes `--limit` explicitly.** An invocation that omits it is **non-conformant**.
2. The value is `max(<the matching totalCount from R1>, 1)`. `max(…, 1)` is required because gh rewrites
   a zero limit — `if limit == 0 { limit = LimitDefault }` — so `--limit 0` on an empty board would
   silently become 30. Harmless in effect, non-conformant in form; the guard removes the special case.
3. **Each read then reconciles against its own returned `totalCount`**, not against R1's. R1 is a sizing
   hint taken at an earlier instant; the authority is the response in hand.
4. On a shortfall, the read **re-issues once** at the returned `totalCount`.
5. A shortfall after that re-issue is the **`unreachable-store` outcome**, under the existing condition
   *the paged fetch did not complete* — never a short board, and never an empty one.

### §6.3 Why a constant limit was rejected

Any hardcoded ceiling — 500, 1000 — is a silent truncation waiting for the board that exceeds it, and it
would have to be re-tuned by editing a contract. Sizing from `totalCount` is correct for every board and
costs no extra call in the common case, R1 being issued anyway.

### §6.4 The empty board stays reachable

`item_list.go` returns through the exporter **before** `printResults`, where `NewNoResultsError` lives.
So a board with the required field and no items yields `{"items":[],"totalCount":0}` at exit 0, the
reconciliation passes trivially (`0 == 0`), and `/ptp:backlog`'s "no entries yet" wording keeps its single
legal source. An implementer must not treat gh's *no results* error as reachable on the JSON path.

---

## §7. The `gh api graphql` supplement

### §7.1 The query

**One query shape, two aliased connections over the same project**, so a single query closes both gaps
rather than two separate ones. It is one *query*, not necessarily one *invocation*: a cursor is only
returned by a completed response, so a board whose either tier exceeds one page needs the same query
re-issued with the advanced cursors. On a board within one page — the common case — that is exactly one
call.

```graphql
query($login: String!, $number: Int!, $first: Int!, $afterAll: String, $afterArch: String) {
  owner: organization(login: $login) {          # `user(login: $login)` when R1's .owner.type is "User"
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

`$first` is **100** — `ProjectV2`'s connection page maximum, per `LimitMax`'s own cited node-limit
reference. Each alias advances on its **own** cursor — `$afterAll` and `$afterArch` are separate
variables for exactly this reason — and the query is re-issued until **both** report
`pageInfo.hasNextPage: false`; an alias already exhausted simply returns no further nodes on a later
round.

**R4's reconciliation is §6.2's *test* but not §6.2's *remedy*, and the two must not be conflated.**
`$first` is pinned at the connection maximum, so there is no limit to re-size and §6.2's *re-issue once at
the returned `totalCount`* step has nothing to act on — a cursor traversal is already the exhaustive form
that step exists to reach. So for each alias: page to `hasNextPage: false`, then compare the accumulated
node count against **that alias's own** `totalCount`. A traversal that does not reach the end, **and** a
completed traversal still short of its own `totalCount`, are both the **`unreachable-store` outcome
directly**, with no retry. §6.2's four-step rule governs the two **porcelain** list reads, whose truncation
is a *limit* artifact; R4's is a *traversal* artifact, and they are repaired differently.

**Which round's `totalCount`, when a traversal spans several.** A porcelain read is one response, so *its
own* count is unambiguous; a cursor traversal is several, and a live board can report a different
`totalCount` on each round. The reconciliation therefore compares the accumulated node count against the
**lowest `totalCount` that alias reported across the rounds of its own traversal**. That floor is chosen
because **both** directions of drift are the benign race of §7.3 and neither may manufacture a failure: a
card added mid-traversal raises the count, and comparing against the *last* round would report a shortfall
on a healthy board; a card removed mid-traversal lowers it, and comparing against the *first* round would
do the same. The lowest observed count is the tightest bound no benign race can violate, so a completed
traversal falling short of **it** is a genuine truncation rather than a board that moved. A `totalCount`
that merely *changes* between rounds is **not** itself a defect and raises nothing — it is the same
mid-read race the join already tolerates, and it is not evidence about archive reachability in either
direction.

**`__typename` is aliased to `type`** so an archived row's content object carries the same key the
porcelain synthesizes (`DraftIssue.ExportData` writes `"type": "DraftIssue"`; the raw schema has no
`type` field on `ProjectV2ItemContent`). Without the alias §4's `contentType ← content.type` would hold
for R3's rows and silently fail for the `archived` alias's — the one place the two sources must agree. The root selector is
chosen from R1's `.owner.type`; no owner-type key is added to the configuration, `ptp-github-projects`'s
existing *"a bare `--owner` login resolves for organizations and user accounts alike"* reasoning holding
for the porcelain while the raw GraphQL needs the discriminator R1 already returned.

Argument construction and multi-line quoting for this call — including on Windows / Git-Bash — are
`0047_05`'s shell contract, cited and not restated.

### §7.2 Why the second alias is not optional

Recovering only the stamps and `isArchived` would bind `archiveReachable: true` and change nothing an
operator can see: an archived item would enter `epics` with a `createdAt` and **no `title` and no
`status`**, raising two `malformed-entry` problems, which are **structural**, which withholds the ready
set — the same outcome as `archiveReachable: false`, reached by a longer road. The `archived` alias is
what makes the un-withholding **real rather than nominal**, and it is cheap: archived items are the small
tier by construction, and the alias fetches only them.

**Why `all` selects no content.** It is a **roster and stamp lookup**. Selecting content there would
double the payload for the non-archived majority, which R3 already returned in full.

### §7.3 The join, and its residual

The three item sources are read at three instants against a live board, so:

| Situation | Binding | Why |
|---|---|---|
| an id in `all` with **no** row in R3 ∪ `archived` | **skipped** | a card created, archived, or unarchived between calls; it cannot be assembled, and it is seen whole on the next read |
| a row in R3 or `archived` with **no** `all` row | produced with `createdAt` and `updatedAt` **`null`** | `ptp-backlog` already states *a stamp the transport omits reads as `null`* and *this is not a defect*; the canonical order already places an unusable `createdAt` **after** every usable one |
| an id in **both** R3 and `archived` | the **`archived`** row wins | the later observation, R4 being read last |

**This is deliberately tolerant rather than fail-closed, and the asymmetry is the reason.** The condition
a fail-closed rule would catch here is a **benign race on a live board**; the cost would be an
`unreachable-store` on a healthy board every time a human touches a card mid-read. The direction that
*is* fail-closed is the one that matters: a raced card carries no `createdAt`, so it orders **last** and
can never reach the **head** of the ready set — which is precisely the position the whole degraded-scope
machinery exists to protect. `ptp-backlog`'s purity claim is already narrowed to *the produced document*
rather than the board over time, so a race changes which document is produced and nothing about the
determinism of what is computed from it.

### §7.4 `isArchived`

Taken from **`all.nodes[].isArchived`** wherever a roster row exists — one authoritative source, read
last — and **by construction of the source connection** otherwise: `false` for a row that came only from
R3, whose connection returns non-archived items alone, and `true` for a row that came only from the
`archived` alias. There is no third case.

The rule **never** inspects how many archived rows came back. That is the inference `ptp-backlog` and the
preflight contract both forbid, and it is forbidden here in the same words.

---

## §8. Identity, the handle table, and what `0047_07` inherits

### §8.1 One id

`serializeProjectWithItems` writes `o["id"] = i.Id`, and `ProjectItem.Id` is the **`ProjectV2Item` node
id**. `item_edit.go`'s field-value path passes exactly that flag as `ItemID` to
`updateProjectV2ItemFieldValue`. **Identity and address are the same value.**

Consequences:

- `0045_01`'s node-id identity rule holds **unchanged and unqualified**. Nothing is allocated, minted,
  derived, or written; two ids cannot collide; an id cannot be malformed.
- The superseded MCP plan's node-id-versus-numeric split **dissolves**: its promoted `itemId` cell, its
  *"neither is ever substituted for the other"* prose, and its fatal rule for a payload carrying only one
  of the two are **not carried forward**.
- The `id`-by-construction claim in the entry model becomes true again in the plain sense: the transport
  supplies a node id on every row it returns.

### §8.2 The handle table

```
nodeId → { contentType, isArchived, draftIssueId }
```

| Cell | Source | Why it is there |
|---|---|---|
| `contentType` | `content.type` — `"DraftIssue"` \| `"Issue"` \| `"PullRequest"` | the write path's content-type refusal is defined over it |
| `isArchived` | §7.4 | the view's board-archived scope-note item — now genuinely populated rather than uniformly `false` |
| `draftIssueId` | `content.id` where `contentType == "DraftIssue"`, else `null` | **`gh project item-edit --title` / `--body` refuse any `--id` not prefixed `DI_`** |
| ~~`itemId`~~ | — | **removed** — it existed only to hold an address distinct from the identity, and there is no such address |

**`draftIssueId` is forced by evidence, not by preference.** The brief anticipated the table collapsing to
content type alone. `item_edit.go` refuses a title/body write whose `--id` is not the draft issue's own
node id while the field-value write takes the item node id — two different ids, one flag, disambiguated
by which *other* flags are present. `content.id` is already in R3's payload, so carrying it costs nothing.

**It is a hint, not the dispatch source.** `0047_07` binds its own **compose read**, taken immediately
before the title/body dispatch, as the **authoritative** source of that coordinate — a coordinate carried
from a snapshot goes stale destructively — and takes this cell only as a hint. What is load-bearing here is
the **`null`**: `draftIssueId` being absent on `Issue` and `PullRequest` is the concrete shape of the write
path's content-type refusal, and that fact is established by this read. This slice therefore states the
value's source and its `null` case and designs no dispatch.
The handles stay **outside** the entry objects, so the entry model gains no eleventh field and unknown-key
preservation has nothing new to reason about.

### §8.3 The inheritance, stated

1. **Every field-value write addresses an item by the entry's own `id`.** No second address, no
   translation step.
2. **A draft-issue title or body write addresses the draft issue's own node id, not the entry `id`.**
   Passing the entry `id` there is refused by gh with a `DI_` prefix error — loud, not silent.
   `handle.draftIssueId` carries that value and may be taken as a **hint**; `0047_07`'s own compose read
   stays **authoritative** for the dispatch coordinate.
3. **`handle.draftIssueId` is `null` for `Issue` and `PullRequest`**, which is the concrete shape of the
   content-type refusal the read path already installs: there is no `gh project item-edit` route to a
   non-draft item's title or body at all.
4. **The three write ids all come from this read**: `--field-id` ← R2's `Status` field `.id`;
   `--project-id` ← R1's project `.id`; `--single-select-option-id` ← R2's `.options[].id` for the option
   the resolved status row selects **by name**.
5. **Selection matches on the option `name` and then uses that option's `id`.** Matching on the id would
   put opaque board-generated strings into `backlog.statusOptions`; matching on the name and carrying the
   id is what keeps that key human-writable, and it is why the read returns the pair rather than either
   half.
6. **The body is reachable, so the never-destroy-the-user's-text obligation is satisfiable.** The
   superseded plan's finding that a composing write could not preserve a body it never read does **not**
   transfer and must not be carried forward.

---

## §9. The project payload

### §9.1 The URL

`.url` is in the payload, so `/ptp:backlog`'s header renders it from the payload on every path that
retrieved the project, and renders `unavailable` on the paths that did not — a preflight that did not
admit the read, or a post-preflight failure to obtain it — exactly as the existing rule already says.

**It is still never composed** from the owner, the owner type, and the project number. That prohibition
was written when composition was the only route; it survives because a composed link that is wrong points
a user at someone else's board, and it is now *unnecessary as well as forbidden*.

### §9.2 The readme and the version gate

`.readme` is in the payload, so the version marker's precedence rule — *the first candidate in
`shortDescription` wins; the `readme` is consulted only when `shortDescription` carries no candidate at
all, and there the first candidate wins* — operates with **both limbs live**, exactly as `ptp-backlog`
writes it.

Therefore the superseded plan's inert-limb wording and its long assumed-version rendering
(`1 (assumed — no version marker in the board's short description; the project README is not reachable
through the resolved transport)`) are **not carried forward**. The assumed case renders
`1 (assumed — no version marker on the board)`, and that wording is now literally true: both strings were
read and neither carried a candidate.

### §9.3 The project node id

`.id` is captured and returned by the read. `0047_07` needs it for `gh project item-edit --project-id`,
and it has no other free source.

---

## §10. Archive reachability, degraded scope, and the runner

`archiveReachable` is published on **`0047_05`'s preflight record**, bound there from whether the
contract admits `gh api graphql`. `0047_05` lands that binding at `false` and reserves an **upward
correction on positive schema evidence only**, naming this slice as the one that may make it. **This
slice makes that correction**: it supplies the evidence and edits `0047_05`'s single binding point to
`true`, via a `MODIFIED` delta on `github-projects-gh`. The correction is not a consequence this slice
merely observes — without it the established value stays `false` and everything below is unreachable.

The evidence is §7's two aliases, which together return every archived item **whole** — id, stamps,
archive flag, content, and status. Returning the archived tier whole is itself required: a `true` binding
served by a partial archived read would lift the withholding condition without supplying the entries that
withholding protected.

**The correction is the value, its evidence, and everything in that section that spoke for the value —
and nothing else.** `0047_05`'s archive-reachability section carries **five** things this slice must move
together, because a section binding `true` while still saying any of the other four would contradict
itself in the shipped contract:

| In `0047_05`'s section | After the correction |
|---|---|
| the established value, bound `false` in one clearly-marked line | bound **`true`** in that same one line |
| its evidence — no include-archived input on the porcelain's flag set | the **positive schema evidence** of §1.3: the item connection accepts a documented archived-state selector whose value domain includes archived items |
| the marking that this is *an assumption a later slice may correct upward*, **naming `0047_06`** | **retired** — the correction has been made; what remains is that the value stays bound in exactly **one** place, so a future transport lacking the selector is corrected back **downward** there |
| the stated consequence — *with `false` the ready set is withheld on every invocation and `/ptp:backlog-run` refuses* | **inverted**: the withholding does not fire on this ground, the ready set is produced, and the runner is startable |
| the note that first-hand re-verification was impossible, the planning token lacking `read:project` | kept only as provenance of the retired `false`, never as a caveat on the `true` |

Everything outside that section is untouched: the field name, the three literals, the record shape, the
three absolutes, the verdict set, and every consumer.

`ptp-backlog`'s consumer rule is unchanged and still binds, verbatim: **only `true` establishes full
scope**; `false` and `"unknown"` are treated identically as *not established*; and reachability is
**never inferred from a result set**, a board with no archived cards being indistinguishable from an
archive-limited transport. What changes is that the fact is `true` on evidence.

Consequences:

- **Degraded scope does not hold under this transport.** The store-shaped withholding condition is not
  met, so the ready set is not withheld on that ground. The **problem-based** withholding condition is
  entirely unaffected: a `malformed-entry` anywhere still withholds the ready set.
- **An archived item is an ordinary entry** — in `epics`, in the canonical order, eligible for the ready
  set, flagged board-archived in the scope note. That is `ptp-backlog`'s existing rule finally being
  satisfiable rather than a new rule.
- **`/ptp:backlog-run` is startable.** Its withheld-ready-set paragraph currently cites `0042_03`'s
  degraded scope by name as though it were the standing state; it becomes **conditional** on what the
  preflight record establishes, while keeping word for word the rule that a withheld ready set is
  **never** reported as clean exhaustion.

**The degraded-scope machinery is kept, not deleted.** It is the correct behavior for any transport that
cannot reach archived items; `archiveReachable` is a per-transport fact rather than a constant; and
deleting the rule would mean a future transport silently ran the backlog on a partial order.

---

## §11. `content: null`

`serializeProjectWithItems` writes `o["content"] = nil` when `DetailedItem()` returns `nil`, which happens
when the item's content typename is none of `DraftIssue` / `Issue` / `PullRequest` — **including the empty
string**, which is what a null `content` resolves to. §1.2 carries the two links: `DetailedItem()`'s switch
falls through to `nil` on any other value, and `ProjectV2Item.content` is introspected as a **nullable**
union (`kind: UNION`, not `NON_NULL`). Two conditions reach it: a node the **viewer cannot resolve** —
canonically a repository the token cannot see, which is why the message names that as the *likely* cause
and not the certain one — and a **future fourth content type** the switch does not know. The problem's
wording is hedged for exactly that reason, and its repair names both routes.

Such a row yields **no `title`** (required) and **no body** (three further slots, plus `description`), and
`ptp-backlog` is explicit that every board item is an entry with no membership test, so it cannot be
dropped.

**Bound: `unparseable-file`, FATAL**, naming the item by its node id and stating the likely cause — a
token that cannot see the content's repository — with the repair (grant access, or remove the card from
the board).

Two alternatives were considered and both reintroduce something this slice exists to avoid. **Masking it**
would resurrect a body-unreachable mask cause under a new name, on the very slice whose finding is that
the body is reachable. **`malformed-entry` on `title`** would report a *card* as defective when the
*token's access* is what is defective, and would leave the entry in `epics` asserting an empty body the
read never obtained — the `unavailable`-is-not-empty violation, reached by a shorter path.

---

## §12. Error handling — the exit map

Nothing is added to the four-code vocabulary and `unreachable-store` remains not-a-code.

| Condition | Outcome | Rendering |
|---|---|---|
| R1 not obtained | `unreachable-store` | short fatal form |
| R2 page not obtained, or short after one re-issue | `unreachable-store` | short fatal form |
| R3 short after one re-issue | `unreachable-store` | short fatal form |
| R4 alias page not obtained, or a loop not completing | `unreachable-store` | short fatal form |
| R4 alias loop completing but short of the **lowest** `totalCount` that alias reported across its traversal | `unreachable-store` | short fatal form; no retry, §6.2's re-issue step being inapplicable to a cursor traversal (§7.1) |
| R4 alias reporting a **different** `totalCount` on a later round than an earlier one | **no problem** | nothing rendered; the §7.3 race, which the lowest-observed floor absorbs |
| `Status` absent from R2's field list | `malformed-file`, **fatal** | short fatal form; the advisory is withheld, as already ruled |
| `Status` `.type != "ProjectV2SingleSelectField"` | `malformed-file`, **fatal** | short fatal form |
| two field names ptp-normalizing to `Status` | `malformed-file`, **fatal**, naming both | short fatal form |
| a field whose `camelCase` key is `id` or `content` | `malformed-file`, **fatal**, naming both | short fatal form |
| two fields sharing `Status`'s `camelCase` key | `malformed-file`, **fatal**, naming both | short fatal form |
| two fields sharing a `camelCase` key that is neither `id` nor `content`, neither field `Status` | **no problem** | nothing rendered |
| R2 `.totalCount > 100` | `unparseable-file`, **fatal** | short fatal form |
| an item row with `content: null` | `unparseable-file`, **fatal** | short fatal form |
| marker in `.shortDescription` above the supported version | `unsupported-version`, **fatal** | short fatal form |
| marker present and invalid in `.shortDescription` | `malformed-file`, **fatal** | short fatal form |
| no candidate in `.shortDescription` **or** `.readme` | **not a defect** — v1 assumed | `1 (assumed — no version marker on the board)` |
| an item object with no key for the `Status` field | `malformed-entry` on `status`, structural | entry renders; ready set withheld |
| the flattened status naming an option outside the resolved table | `malformed-entry` on `status`, structural | entry renders; ready set withheld |
| a stamp that will not normalize | `malformed-entry` on that field, structural | entry renders and orders last; ready set withheld |
| `Status` with zero options (no `options` key) | **no problem** | the existing missing-status-option advisory names every status |
| a roster row with no content row | **no problem** | skipped |
| a content row with no roster row | **no problem** | stamps `null`; the entry orders last |

**Two orderings that matter.** Every **carrier** `malformed-file` — the four rows above it — and the
`> 100` `unparseable-file` are decided at **R2**, before any item call, so a board defect is never
laundered into a transport error. The two **version-marker** rows are the exception and always were:
they are decided from R1's strings at the version gate, which `ptp-backlog` places at step 4. And the
`unreachable-store` outcome remains distinct from "no entries yet" **at the level of the value returned**,
unchanged.

---

## §13. Exact replacement text

The apply phase transcribes these; `tasks.md` cites this section per task.

### §13.1 `skills/ptp-backlog/SKILL.md` — READ steps 2, 2b, 3

Replace the bodies of steps `2.`, `2b.`, and `3.` inside the fenced `READ:` block with:

```
  2. Fetch the PROJECT itself:
       gh project view <backlog.projectNumber> --owner <backlog.projectOwner> --format json
     → .title (project title) · .url (project URL) · .shortDescription and .readme
       (the two strings the version marker may live on) · .id (the PROJECT node
       id, an input to the write path) · .owner.type ("User" | "Organization"),
       which SELECTS THE ROOT of the raw read in step 2b — that read entering
       through the organization root or the user root explicitly, the porcelain's
       owner-agnostic form having no raw equivalent
       · .items.totalCount and .fields.totalCount, which SIZE the two list reads
       below. This is the only source of those values; none is inferred from the
       items and the URL is never composed.
       not obtained → the `unreachable-store` outcome. STOP.

  3. Fetch the BOARD FIELDS, before any item call:
       gh project field-list <number> --owner <login> --format json
                              --limit <max(.fields.totalCount from step 2, 1)>
     Reconcile (.fields | length) against .totalCount per *Explicit limits and the
     totalCount reconciliation* below. Then establish, over the returned field
     descriptors and under THIS contract's own normalization (case-insensitive,
     surrounding whitespace trimmed, nothing further inferred):
       · the `Status` field's PRESENCE        → absent ⇒ `malformed-file`, FATAL
       · .type == "ProjectV2SingleSelectField" → otherwise ⇒ `malformed-file`, FATAL
       · a normalized-name COLLISION           → `malformed-file`, FATAL, naming both
       · a FLATTENED-KEY COLLISION             → `malformed-file`, FATAL, naming both
         (*The item object's flattened field keys* below)
       · .totalCount > 100                     → `unparseable-file`, FATAL (same section)
       · the `Status` field's NODE ID          → returned by the read
       · its OPTIONS as {id, name}, in board order, names UNNORMALIZED → returned
       a page not obtained → the `unreachable-store` outcome. STOP.

  2b. Fetch the ITEMS, in two parts:
       gh project item-list <number> --owner <login> --format json
                             --limit <max(.items.totalCount from step 2, 1)>
     — NO `--query` is ever passed: it is a membership test by another name, it is
       host-gated, and under it `.totalCount` counts the FILTERED set, which would
       make the reconciliation self-fulfilling.
     Reconcile (.items | length) against .totalCount, same rule.
     This returns the NON-ARCHIVED items only, and carries NEITHER board stamp —
     both being gh's selection set rather than an API limit.
       then, in ONE `gh api graphql` QUERY — one query shape rather than two,
       re-issued once per page round because a cursor only comes back with a
       completed response — TWO ALIASED item connections over the same project,
       each advancing on its OWN cursor until hasNextPage:false and each
       reconciled against the LOWEST totalCount that alias reported across
       the rounds of its OWN traversal — a traversal spanning several rounds
       may see the count move in either direction on a live board, which is
       the same benign race the join tolerates and is NOT itself a defect,
       and that floor is the tightest bound no such race can violate:
         `all`      — items(archivedStates: [ARCHIVED, NOT_ARCHIVED]),
                      selecting id · isArchived · createdAt · updatedAt
                      for EVERY item: the roster and the stamp source. It
                      selects NO content: the porcelain already returned the
                      non-archived majority's in full.
         `archived` — items(archivedStates: [ARCHIVED]), selecting id · content
                      · the single-select field values: the content and status of
                      exactly the items the porcelain could not return. These rows
                      are NOT flattened, so an archived item's `Status` is the
                      single-select field value whose FIELD NODE ID equals the one
                      step 3 returned — matched on that id, never on a name and
                      never on a position — and its option NAME then enters the
                      resolved option table by the same match as any other row.
                      No such value is the same *no `Status` selected* state as a
                      missing flattened key on a non-archived row.
       TWO SELECTIONS THIS SECOND ALIAS MUST CARRY, both load-bearing and
       neither supplied by default:
         · the content's TYPE NAME, aliased onto the SAME key the porcelain
           writes it under, so one content-type rule reads both sources; the
           raw surface names it `__typename` and carries no `type` field, so
           without the alias every archived entry loses its content type and
           with it the write path's per-content-type refusal;
         · on each single-select value, its FIELD's NODE ID, which is the only
           thing the `Status` value is selected by (step 3's id) — never a
           name, never a position, these rows not being flattened.
       A raw read that omits either is NON-CONFORMANT: it would bind archive
       reachability while returning archived entries the contract cannot place.
       a page not obtained, or a loop not reaching hasNextPage:false
         → the `unreachable-store` outcome. STOP.
       a loop that DOES reach hasNextPage:false but whose accumulated rows
       still fall short of that LOWEST observed totalCount
         → the `unreachable-store` outcome, DIRECTLY and with NO retry. The
           re-issue-once step above belongs to a limit-bounded list read, which
           has a limit to re-size; a cursor traversal is already the exhaustive
           form that step exists to reach, so there is nothing to retry with.

     Step 3 runs BEFORE step 2b, and the labels are deliberately NOT renumbered:
     every CARRIER `malformed-file` decision — presence, type, and both collision
     rules — is a property of the FIELD LIST and is taken before any item call, so
     a board defect can never be laundered into a transport error. (The
     VERSION-MARKER `malformed-file` is not one of these: it belongs to the
     version gate at step 4, unmoved.) And "step 3" (the option data a read returns) and
     "step 2b" (the item fetch) are cited by name elsewhere. Prose cites a step by
     what it does, never by its position.
```

**Step 6's tail is amended in the same fence.** Steps `0`, `1`, `4`, and `5` stay byte-for-byte unchanged,
but step 6 is the fence's own summary of what a read returns and would otherwise contradict §13.5 and omit
both values `0047_07` takes as `--field-id` and `--single-select-option-id`. Replace

```
  6. Return the document, the problem list, the unavailable mask, the
     handle table, and the `Status` field's option names as read at
     step 3.
```

with

```
  6. Return the document, the problem list, the unavailable mask, the
     handle table, and the `Status` field's NODE ID together with its
     options as {id, name} pairs, verbatim and in board order, as read
     at step 3.
```

### §13.2 `skills/ptp-backlog/SKILL.md` — new subsection, immediately after §*The board mapping* → *Field-name matching, and the collision that is fatal*

> #### The item object's flattened field keys
>
> The resolved transport returns each item as one JSON object carrying `id`, `content`, **and every field
> value the item holds, flattened in under a key derived from that field's name** — `Status` becoming
> `status`. The derivation lowercases the **first character only** and alters nothing else, so
> `In Progress` becomes `in Progress` and `Id` becomes `id`.
>
> **The identity and content keys are written first and the field values second**, so a board field whose
> derived key collides with one of them **silently overwrites** it. Three collisions are therefore fatal,
> and the problem **names both** the field and the key, exactly as the normalized-name rule above does:
>
> | Collision | What is silently lost | Outcome |
> |---|---|---|
> | a field whose derived key is the **identity key** | the entry's **node id** — the value a user copies and hands `/ptp:backlog-edit` | `malformed-file`, **fatal** |
> | a field whose derived key is the **content key** | the item's **title and body together** | `malformed-file`, **fatal** |
> | two fields sharing a derived key where one is **`Status`** | the entry's `status` | `malformed-file`, **fatal**, naming both |
> | two fields sharing a derived key that is **neither** the identity nor the content key, **neither** field being `Status` | one unread value overwrites another | **not a defect** — this contract reads neither |
>
> **The rows are read in order and the first three win.** Two fields whose shared key *is* the identity
> key are the first row, not the fourth: the entry's node id is overwritten either way, and how many
> fields overwrite it changes nothing. The fourth row is the residue — a shared key that reaches nothing
> this contract reads.
>
> **This is a second, independent rule and both run.** The normalized-name rule above is
> case-insensitive, whitespace-trimmed, and scoped to a **required carrier name**; it therefore does not
> reach two fields named `Id` and `id` — neither is a carrier name — and it does not model a
> first-character-only lowering. Either rule alone is fatal, and **both are decided from the field list,
> before any item is fetched**, so neither can depend on which items happen to carry which values.
>
> **A board carrying more than 100 fields in total is `unparseable-file`, fatal.** Built-in and custom
> fields count alike toward that ceiling. The transport resolves an
> item's field keys from at most the first 100 fields of the board and does not page them, so a value
> whose field falls outside that window is flattened under an empty key — and where `Status` falls outside
> it, **every entry silently reads as having no status**, a board-wide defect blamed on the cards. The
> problem names the count, the ceiling, and the transport as the cause. It is `unparseable-file` rather
> than `malformed-file` because the board **was obtained** and it is the **item payload** that cannot be
> interpreted; `malformed-file`'s conditions are a missing, mistyped, or name-colliding required carrier
> and a bad version marker, and a 101st unrelated field is none of those.
>
> **An item object carrying no key for the `Status` field is the genuine *no `Status` selected* state** —
> `malformed-entry` on `status`, unchanged. It can never mean *the read did not ask for the field*: the
> transport flattens every value an item holds, and this contract chooses none of them.
>
> **The `Status` field's type is matched against the literal `ProjectV2SingleSelectField`.** The
> transport reports a field's type as its GraphQL type name, and the string `SINGLE_SELECT` does not occur
> in its output — so every place this contract previously named `SINGLE_SELECT` as the compared type now
> either says **single-select** in English or names the transport's own literal, and no artifact compares
> against a literal the transport never emits.
>
> **A `Status` field carrying no options at all returns no options key**, which reads as *zero options*
> and never as *the key was not returned*. It is **not** a defect — the field exists and has the right
> type — and the existing missing-status-option advisory names every status in consequence.

### §13.3 `skills/ptp-backlog/SKILL.md` — new subsection, immediately after the READ fence's step-ordering note

> #### Explicit limits and the `totalCount` reconciliation
>
> **Every list read passes an explicit limit, and an invocation that omits one is non-conformant.** The
> resolved transport's list commands default to **30** results, stop there, and exit **successfully** — so
> a backlog of forty entries reads as thirty, with no warning and no error, and a short read is
> **indistinguishable from a small board**. The only in-band evidence is the `totalCount` each response
> carries beside its rows.
>
> The rule, applied to the field read and the item read alike:
>
> 1. pass a limit of `max(<the matching totalCount from the project read>, 1)`. The `1` floor is required
>    because the transport rewrites a **zero** limit to its default of 30, so an empty board would
>    silently request thirty rows;
> 2. compare the returned row count against **that response's own** `totalCount` — never against the
>    project read's, which was taken at an earlier instant;
> 3. on a shortfall, **re-issue once** at the returned `totalCount`;
> 4. a shortfall after that re-issue is the **`unreachable-store` outcome**, under this contract's
>    existing *the paged fetch did not complete* condition — never a short board and never an empty one.
>
> **A board carrying the required field and no items still returns rows and a `totalCount` of zero, at a
> successful exit**, so the reconciliation passes trivially and *no entries yet* keeps its single legal
> source. The transport's own "no results" error is unreachable on the JSON path and must not be treated
> as an empty-backlog signal.

### §13.4 `skills/ptp-backlog/SKILL.md` — the carrier table's note, after *Five carriers:*

Append:

> **Under a transport that returns an item's body, all four block-carried slots and `description` are
> read from that body.** On the resolved transport that body is the item row's **`content.body`**, present
> on **every** content type it exposes — draft issue, issue, and pull request alike — with `description`
> being everything before the opening sentinel and `changeEpics`, `attributionWarnings`, `runBaseline` and
> `notes` coming from the sentinel-fenced block that follows. Where a transport cannot return one of the
> ten slots at all, that is a
> **transport capability limit** governed by *Degraded scope* below and by the unavailable mask's existing
> single cause — and **no such limit applies to the resolved transport**, which returns the body on every
> content type it exposes. The unavailable mask therefore keeps exactly one cause: an entry whose
> **sentinel block did not parse**.

### §13.5 `skills/ptp-backlog/SKILL.md` — §*What a read returns*

Replace handle line 2:

> 2. a **handle table keyed by the board item's node id** —
>    `nodeId → { itemId, contentType, isArchived }`;

with

> 2. a **handle table keyed by the board item's node id** —
>    `nodeId → { contentType, isArchived, draftIssueId }`, where `contentType` is the item's content type,
>    `isArchived` is the item's own archived flag, and **`draftIssueId` is the draft issue's own node id
>    on a draft-issue item and `null` on every other content type**;

and replace item 3 with

> 3. the **`Status` field's node id, and its options as `{ id, name }` pairs, verbatim and in board
>    order** — the values step 3 already read in order to map the carrier;

and append after the paragraph beginning *"The table is keyed by the node id"*:

> **There is no second identifier, and that is the point.** The board item's node id is the entry's
> **identity** *and* the **address** the transport's item-scoped writes take, so nothing is translated,
> nothing is substituted, and no handle cell holds an address. That is why the table carries no `itemId`.
>
> **`draftIssueId` is a different value and is not an alternative identity.** The transport's title and
> body writes address a **draft issue** rather than a board item and refuse an item id outright, so the
> draft issue's own node id has to reach the write path — and the item payload already carries it, making
> the read the only place it is free. It is `null` for every non-draft content type, which is the concrete
> shape of the content-type refusal the read path already installs: there is **no route at all** to a
> non-draft item's title or body through the item-scoped write.
>
> **The option `id`s are returned alongside the names because the write path takes an id.** The names stay
> **unnormalized** for the advisory and the write refusal, exactly as before; the ids are carried because
> the field read is the only place they are free, and because selection still matches on the **name**
> through the resolved table — matching on an id would put opaque board-generated strings into
> `backlog.statusOptions` and take that key out of the user's hands.

### §13.6 `skills/ptp-backlog/SKILL.md` — §*Degraded scope*, after the *How the read knows* paragraph

Append:

> **Archive reachability is a property of the resolved transport, not a constant of GitHub Projects, and
> this machinery is retained for transports that lack it.** Where a transport can address the item
> connection's archived-state filter directly — as one that admits a raw GraphQL read can — archived
> items come back **whole**, `archiveReachable` is `true`, and **this section's withholding does not
> fire**: the ready set is produced, an archived item is an ordinary entry in the canonical order, and a
> consumer of the ready set proceeds. **Recovering only an archived item's stamps would not be enough and
> must not be mistaken for enough** — an archived entry reaching `epics` with no `title` and no `status`
> raises two `malformed-entry` problems, which are structural, which withholds the ready set anyway. A
> transport establishes reachability only when it returns archived items **as complete entries**.
>
> Nothing above is relaxed by this: **only `true` establishes full scope**, `false` and `"unknown"` are
> still treated identically, and reachability is still **never inferred from the result set**.

### §13.7 `skills/ptp-backlog/SKILL.md` — §*Entry object*, the construction claim

Replace:

> **`id`'s requirement is satisfied by construction:** the transport supplies a node id on every board
> item, so a read cannot produce an entry without one.

with:

> **`id`'s requirement is satisfied by construction:** the transport supplies a node id on every board
> item it returns, so a read cannot produce an entry without one — and the node id it supplies is the
> **same value** the transport's item-scoped writes address, so the identity is never derived, translated,
> or paired with a second handle.
>
> **An item the transport returns with no interpretable content at all** — no title and no body, its
> content type being none the transport exposes, most often because the token cannot see the content's
> repository — is **`unparseable-file`, fatal**, naming the item by its node id and stating that cause.
> It is not masked and it is not a `malformed-entry` on `title`: masking would assert an empty body the
> read never obtained, and blaming the entry would report a **card** as defective when the token's
> **access** is what is defective. The repair is to grant the token access to the content's repository or
> to remove the card from the board.

### §13.8 `commands/backlog.md` — header rendering

In §*The header's board identity and verdict line*, leave the URL sentence as written (it already renders
`unavailable` only on paths that did not retrieve the project) and append to that bullet:

> **Where the resolved transport's project payload carries the URL, it is rendered from the payload.** It
> is **never composed** from the owner, the owner type and the project number — a composed link that is
> wrong points the user at someone else's board — and with the payload carrying it, composing is
> unnecessary as well as forbidden.

### §13.9 `commands/backlog.md` — the scope note

The list carries **five** bullets — board-archived, ignored block keys, degraded scope, the
missing-status-option advisory, and the legacy-file line. Leave all five as written and insert one as the
**fourth**, immediately after the **degraded-scope** bullet, so the two bullets that merely point at
subsections stay last:

> - entries whose **`createdAt` could not be established** — reported as ordering **last** rather than as
>   having no creation stamp on the board, the two being different claims.

### §13.10 `skills/ptp-backlog-run/SKILL.md` — the withheld-ready-set paragraph

Replace:

> **A withheld ready set is not an empty one.** When the recomputed read runs under `0042_03`'s
> **degraded scope** — archived items unreachable, so the ready set is **withheld** — the runner
> **refuses at the top of that iteration**, naming **archived unreachability** as the cause, per
> `ptp-backlog-write`'s degraded-scope dispositions. It **does NOT** classify the iteration as the
> empty-recomputed-ready-set terminal state: reporting the backlog exhausted when it is merely unreadable
> in part would be false. The empty-ready-set rung's own trigger is otherwise unchanged.

with:

> **A withheld ready set is not an empty one.** When the recomputed read runs under **degraded scope** —
> the resolved transport cannot return archived items, so the ready set is **withheld** — the runner
> **refuses at the top of that iteration**, naming **archived unreachability** as the cause, per
> `ptp-backlog-write`'s degraded-scope dispositions. It **does NOT** classify the iteration as the
> empty-recomputed-ready-set terminal state: reporting the backlog exhausted when it is merely unreadable
> in part would be false. The empty-ready-set rung's own trigger is otherwise unchanged.
>
> **This refusal is conditional on what the preflight record establishes, not a standing state of the
> backlog.** Archive reachability is a property of the **resolved transport**, so under a transport that
> returns archived items as complete entries the ready set is **not** withheld on this ground and the
> refusal does not fire at all; under one that cannot, it fires on the run's **first** recomputation and
> is therefore the run's terminal state, and the refusal says so — that the ready set is withheld for the
> whole invocation rather than for this iteration, and what would lift it. A message worded for a
> transient hiccup, repeated against a permanent condition, reads as a bug in the runner rather than a
> limit of the transport. Neither wording is ever clean exhaustion.

### §13.11 The retired `SINGLE_SELECT` literal

§13.2's new subsection binds `ProjectV2SingleSelectField` as the compared type. The live contracts still
name `SINGLE_SELECT` as the compared type in four body places, one of which is an outright comparison, so
leaving them would leave the same file naming two different literals for one check. Four verbatim edits,
and **no other occurrence is touched** — in particular `skills/ptp-backlog/SKILL.md`'s frontmatter
`description:` is `0047_05`'s to rewrite and is left alone here, and `skills/ptp-backlog-write/SKILL.md`
is `0047_07`'s:

| File | From | To |
|---|---|---|
| `skills/ptp-backlog/SKILL.md`, carrier table row 4 | ``the board's **`Status`** SINGLE_SELECT, through the option table below`` | ``the board's **`Status`** single-select field, through the option table below`` |
| `skills/ptp-backlog/SKILL.md`, *Required and optional carriers* | ``**Exactly one custom field must pre-exist:** `Status` (SINGLE_SELECT).`` | ``**Exactly one custom field must pre-exist:** `Status`, a single-select field.`` |
| `skills/ptp-backlog/SKILL.md`, *The four situations* row 3 | ``the board **has no `Status` field**, or it is not a SINGLE_SELECT`` | ``the board **has no `Status` field**, or its type is not the transport's single-select type literal`` |
| `commands/backlog.md`, the withheld-advisory paragraph | ``*the board has no `Status` field, or it is not a SINGLE_SELECT*`` | ``*the board has no `Status` field, or its type is not the transport's single-select type literal*`` |

Only the compared **literal** moves; the English word *single-select* stays, no situation changes its
outcome, and the `malformed-file` binding is untouched.

---

## §14. Rollback

Single-commit revert of the four edited files. Nothing is created, migrated, or persisted; no board is
touched; no state exists to unwind. The spec deltas are inert until `/ptp:archive` syncs them, so
reverting before archive leaves `openspec/specs/**` untouched.

## §15. Test plan

The repository ships **prose contracts**, not code, so each task's test cycle is a targeted `rg`
assertion, and the change closes with `npx -y openspec validate 0047_06_backlog-gh-read-path --strict`.
`tasks.md` carries the exact commands and expected results. Five cross-cutting checks close the change:

1. **Vocabulary** — two commands, because an alternation over four known names can confirm their presence
   but can never reveal a fifth.
   `rg -n "unparseable-file|unsupported-version|malformed-file|malformed-entry" skills/ptp-backlog/SKILL.md`
   shows all four still present; and
   `rg -c "^\| .[a-z-]+. \| (fatal|structural) \|" skills/ptp-backlog/SKILL.md` → exactly **4**, counting
   the rows of the `### Problem codes` table itself, which is the one place a fifth code would have to be
   declared. This slice maps three new conditions onto existing codes and adds no row.
2. **No resurrected mask** — `rg -n "body-unreachable" skills/ commands/ openspec/specs/` returns nothing.
3. **Containment** —
   `rg -n "mcp__" skills/ptp-backlog/SKILL.md commands/backlog.md skills/ptp-backlog-run/SKILL.md`
   returns nothing.
4. **Scope** — `git diff --name-only` lists exactly `skills/ptp-backlog/SKILL.md`, `commands/backlog.md`,
   `skills/ptp-backlog-run/SKILL.md`, and `skills/ptp-github-projects-gh/SKILL.md`, and **nothing else**.
   The change folder itself does **not** appear: this repository gitignores `/openspec/` (`.gitignore:24`),
   so `openspec/changes/**` is invisible to `git diff` by construction and its absence is not evidence the
   artifacts were not written.
5. **The correction landed and left nothing behind** —
   `rg -ni "withheld on every invocation|correctable upward|may correct upward" skills/ptp-github-projects-gh/SKILL.md`
   returns nothing, and the file's one archive-reachability binding line reads `true`. The `git diff` of
   that file touches its `## Archive reachability` section and no other.
