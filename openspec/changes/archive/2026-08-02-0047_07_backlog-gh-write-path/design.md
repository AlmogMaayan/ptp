# Design — 0047_07_backlog-gh-write-path

The substance of the slice: the exact `gh` invocation per write stage, the composed-body emission strategy
and its quoting, the node-id capture boundary, the journal-outcome re-derivation, and the per-command
wiring. Every backend claim below is quoted from evidence gathered **read-only** this session; **no `gh`
write command was run**.

---

## 0. Evidence

### 0.1 Version, auth and the live scope state

```
$ gh --version
gh version 2.89.0 (2026-03-26)
https://github.com/cli/cli/releases/tag/v2.89.0

$ gh auth status
github.com
  ✓ Logged in to github.com account git37 (keyring)
  - Active account: true
  - Git operations protocol: https
  - Token scopes: 'gist', 'read:org', 'repo'
  ✓ Logged in to github.com account AlmogMaayan (keyring)
  - Active account: false
  - Token scopes: 'gist', 'read:org', 'repo'

$ gh project list --owner "@me" --format json
error: your authentication token is missing required scopes [read:project]
To request it, run:  gh auth refresh -s read:project
```

Two facts this slice must respect and does not own. **(i)** Projects v2 is not reachable with `repo`
alone; reading needs `read:project` and **writing needs `project`**. That is `0047_05`'s stage-3
token-scope check, and it is presently failing — the state in which every writer refuses rather than
dispatches. **(ii)** Two accounts are authenticated and `gh` acts as the **active** one, so the write
path's report must name the actor of every dispatch.

### 0.2 `gh project item-create` — the affordance MCP lacked

```
$ gh project item-create --help
Create a draft issue item in a project

USAGE
  gh project item-create [<number>] [flags]

FLAGS
      --body string       Body for the draft issue
      --format string     Output format: {json}
  -q, --jq expression     Filter JSON output using a jq expression
      --owner string      Login of the owner. Use "@me" for the current user.
  -t, --template string   Format JSON output using a Go template; see "gh help formatting"
      --title string      Title for the draft issue

EXAMPLES
  # Create a draft issue in the current user's project "1"
  $ gh project item-create 1 --owner "@me" --title "new item" --body "new item body"
```

From `pkg/cmd/project/item-create/item_create.go`: the mutation is `addProjectV2DraftIssue(input:$input)`
over an `AddProjectV2DraftIssueInput` carrying `Body`, `ProjectID` and `Title`; `--title` is registered
with `createItemCmd.MarkFlagRequired("title")`; the response is a `queries.ProjectItem` aliased
`projectItem`, written through the exporter when `--format json` is given.

**This is the single affordance whose absence made `/ptp:backlog-add` and `/ptp:backlog-run` impossible
under MCP** — one call that creates an item carrying its **full composed body**.

### 0.3 `gh project item-edit` — two routes on one command

```
$ gh project item-edit --help
Edit either a draft issue or a project item. Both usages require the ID of the item to edit.

For non-draft issues, the ID of the project is also required, and only a single field value can be updated per invocation.

Remove project item field value using `--clear` flag.

FLAGS
      --body string                      Body of the draft issue item
      --clear                            Remove field value
      --date string                      Date value for the field (YYYY-MM-DD)
      --field-id string                  ID of the field to update
      --format string                    Output format: {json}
      --id string                        ID of the item to edit
      --iteration-id string              ID of the iteration value to set on the field
      --number float                     Number value for the field
      --project-id string                ID of the project to which the field belongs to
      --single-select-option-id string   ID of the single select option value to set on the field
      --text string                      Text value for the field
      --title string                     Title of the draft issue item

EXAMPLES
  # Edit an item's text field value
  $ gh project item-edit --id <item-id> --field-id <field-id> --project-id <project-id> --text "new text"
```

### 0.4 The draft route — one mutation, both fields, and a `DI_` id

`pkg/cmd/project/item-edit/item_edit.go`, verified at tag **`v2.89.0`**:

```go
// update draft issue
if config.opts.titleChanged || config.opts.bodyChanged {
	return updateDraftIssue(config)
}
```

```go
func updateDraftIssue(config editItemConfig) error {
	if !strings.HasPrefix(config.opts.itemID, "DI_") {
		return cmdutil.FlagErrorf("ID must be the ID of the draft issue content which is prefixed with `DI_`")
	}

	var currentDraftIssue *queries.DraftIssue
	var err error
	if !config.opts.titleChanged || !config.opts.bodyChanged {
		currentDraftIssue, err = fetchDraftIssueByID(config, config.opts.itemID)
		if err != nil {
			return err
		}
	}

	query, variables := buildEditDraftIssue(config, currentDraftIssue)

	err = config.client.Mutate("EditDraftIssueItem", query, variables)
	if err != nil {
		return err
	}

	if config.opts.exporter != nil {
		return config.opts.exporter.Write(config.io, query.UpdateProjectV2DraftIssue.DraftIssue)
	}

	return printDraftIssueResults(config, query.UpdateProjectV2DraftIssue.DraftIssue)
}
```

```go
func buildEditDraftIssue(config editItemConfig, currentDraftIssue *queries.DraftIssue) (*EditProjectDraftIssue, map[string]interface{}) {
	input := githubv4.UpdateProjectV2DraftIssueInput{
		DraftIssueID: githubv4.ID(config.opts.itemID),
	}

	if config.opts.titleChanged {
		input.Title = githubv4.NewString(githubv4.String(config.opts.title))
	} else if currentDraftIssue != nil {
		input.Title = githubv4.NewString(githubv4.String(currentDraftIssue.Title))
	}

	if config.opts.bodyChanged {
		input.Body = githubv4.NewString(githubv4.String(config.opts.body))
	} else if currentDraftIssue != nil {
		input.Body = githubv4.NewString(githubv4.String(currentDraftIssue.Body))
	}

	return &EditProjectDraftIssue{}, map[string]interface{}{
		"input": input,
	}
}
```

**Three findings, each load-bearing.**

- **F1 — title and body are ONE mutation.** Both land in one `UpdateProjectV2DraftIssueInput`, mutated
  once as `EditDraftIssueItem`. The title and body carriers are therefore **co-dispatched** on this
  transport. `--project-id` is never consulted on this route.
- **F2 — the route needs the DRAFT CONTENT id, not the item id.** The prefix check is explicit and its
  error is *"ID must be the ID of the draft issue content which is prefixed with `DI_`"*. An issue- or
  PR-backed item can never satisfy it.
- **F3 — giving only one flag makes `gh` perform its own read-modify-write.** With `--title` alone, `gh`
  calls `fetchDraftIssueByID` and re-sends the body **from its own read**. Splitting the two carriers into
  two invocations would therefore write the body twice, the first time with a value ptp never composed —
  a lost update on the one carrier holding four merge-written fields.

### 0.5 The field-value route's preconditions — and its silence about `DI_`

```go
func fieldIdAndProjectIdPresence(config editItemConfig) error {
	if config.opts.fieldID == "" && config.opts.projectID == "" {
		return cmdutil.FlagErrorf("field-id and project-id must be provided")
	}
	if config.opts.fieldID == "" {
		return cmdutil.FlagErrorf("field-id must be provided")
	}
	if config.opts.projectID == "" {
		return cmdutil.FlagErrorf("project-id must be provided")
	}
	return nil
}
```

**F4** — the field-value route requires **both** `--field-id` and `--project-id`, and carries **no** `DI_`
check. It accepts the `PVTI_` item id for **every** content type, which is why an issue-backed entry stays
`Status`-writable.

### 0.6 What `--format json` actually publishes

`pkg/cmd/project/shared/queries/queries.go`:

```go
func (p ProjectItem) ExportData(_ []string) map[string]interface{} {
	v := map[string]interface{}{
		"id":    p.ID(),
		"title": p.Title(),
		"body":  p.Body(),
		"type":  p.Type(),
	}
	// Emulate omitempty.
	if url := p.URL(); url != "" {
		v["url"] = url
	}
	return v
}

func (p ProjectItem) ID() string { return p.Id }

func (p ProjectItem) Type() string { return p.Content.TypeName }

type ProjectItem struct {
	Content     ProjectItemContent
	Id          string
	FieldValues struct {
		Nodes []FieldValueNodes
	} `graphql:"fieldValues(first: 100)"`
}

type DraftIssue struct {
	ID    string
	Body  string
	Title string
}
```

**F5** — `ProjectItem.ExportData` emits `"id": p.ID()`, the **`ProjectV2Item`** node id. **That method is
not the one `item-list --format json` uses, and the `DI_` id IS published.** The chain, at v2.89.0:
`item-list` calls `project.DetailedItems()`, which calls `serializeProjectWithItems`, which writes

```go
o["id"] = i.Id                                    // the PVTI_ item node id
if projectItem := i.DetailedItem(); projectItem != nil {
    o["content"] = projectItem.ExportData(nil)    // the per-content-type override
}
```

and `ProjectItem.DetailedItem()` returns, for `"DraftIssue"`, `DraftIssue{ID: p.Content.DraftIssue.ID, …}`
whose own `ExportData` emits `v["id"] = i.ID` when non-empty. So the per-content-type override **does**
exist — it is `DetailedItem()` — and `.items[].content.id` carries the **`DI_` draft-content id** that F2
requires, alongside `.items[].id` carrying the `PVTI_` item id.

**Consequence — a correction of fact, not of architecture.** `0047_06` publishes this same `content.id`
as its handle-table cell `draftIssueId` (`null` for `Issue` and `PullRequest`, which is the same `null`
that expresses this slice's per-content-type refusal). That cell is therefore real and consistent with
this slice, and §1 records it as such.

It does **not** become the dispatch source. The compose read stays **authoritative** for the coordinate,
for the reason §3 gives: a snapshot-era coordinate goes stale exactly where staleness is destructive — a
card converted from draft to issue between the snapshot and the dispatch would otherwise be written
through a `DI_` id that no longer addresses it. `0047_06`'s cell may be taken as a **hint**; the compose
read decides. What changes here is only that the cell exists at all, which F5 previously denied.

### 0.7 Enumeration completeness, and the `--limit` trap

```go
func (p Project) DetailedItems() map[string]interface{} {
	return map[string]interface{}{
		"items":      serializeProjectWithItems(&p),
		"totalCount": p.Items.TotalCount,
	}
}
```

```
$ gh project item-list --help
FLAGS
      --format string     Output format: {json}
  -L, --limit int         Maximum number of items to fetch (default 30)
      --owner string      Login of the owner. Use "@me" for the current user
```

**F6** — `item-list --format json` publishes `{ "items": [...], "totalCount": N }`, so completeness is
**testable** as `length(.items) == .totalCount`; and the default `--limit` is **30**, so a scan run without
an explicit limit on a larger board is silently partial.

### 0.8 Field ids and option ids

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
```

with each option exporting `"id"` and `"name"`, and

```go
func (p ProjectFields) ExportData(_ []string) map[string]interface{} {
	fields := make([]map[string]interface{}, len(p.Nodes))
	for i := range p.Nodes {
		fields[i] = p.Nodes[i].ExportData(nil)
	}
	return map[string]interface{}{
		"fields":     fields,
		"totalCount": p.TotalCount,
	}
}
```

**F7** — `gh project field-list --format json` →
`{ "fields": [ { "id", "name", "type", "options": [ { "id", "name" } ] } ], "totalCount" }`. This is
`0047_06`'s resolution surface; W3 consumes the `Status` field's `id` and the selected option's `id` from
it. **F8** — `gh project view <number> --owner <owner> --format json` publishes the project's own `id`
(the `PVT_` node id) alongside `shortDescription` and `readme`, which is where `--project-id` comes from.

---

## 1. The three identifiers, kept apart

| Identifier | Shape | Role | Where it comes from |
|---|---|---|---|
| **item node id** | `PVTI_…` | **the entry's `id`** — its identity, per `0045_01`; and the `--id` of W3's field-value route | `item-create --format json` `.id` on creation; `0047_06`'s read thereafter |
| **draft content id** | `DI_…` | a **dispatch coordinate** — the `--id` of the title/body route, and nothing else | **the compose read, immediately before the title/body dispatch — authoritative** (§3: a snapshot-era coordinate goes stale destructively). `0047_06`'s handle cell `draftIssueId` carries the same value from `.items[].content.id` and may be taken as a **hint**; it is `null` for `Issue` / `PullRequest`, which **is** this slice's per-content-type refusal condition |
| **project node id** | `PVT_…` | W3's `--project-id` | `0047_06`'s read of the project (F8), named **by role** |

**The `DI_` id is a dispatch coordinate, never an identity.** This is `0047_04`'s numeric-`item_id`
doctrine reused verbatim: it never enters the entry model, never enters `/ptp:backlog-edit`'s argument
grammar, and never appears in any report as the entry's identifier. Reports name entries by `PVTI_` node
id and title, unchanged.

---

## 2. The concrete write sequence

The **stage set is unchanged** — three stages, `status` last, the identity stage still deleted, the same
disjointness claim, the same "every mapped field with a writable carrier exactly once" partition per
operation kind. Only the dispatch mechanics are bound.

### W1 — existence (creating operations only)

```
gh project item-create <projectNumber> \
  --owner <projectOwner> \
  --title <composed title> \
  --body <composed body> \
  --format json
```

- **One dispatch carrying two carriers** — the item's title and its body — exactly as the contract already
  states of W1. Every mapped field those two carriers hold gets its own journal row, all sharing the W1
  dispatch and therefore W1's outcome.
- `--title` is required by `gh` (§0.2), which agrees with the schema's non-empty `title`; a creation with
  an empty title is already refused upstream by `/ptp:backlog-add`'s composition rule.
- `--format json` yields `{"id","title","body","type"}` (F5). `.id` is the entry's `id`.
- `--project-id` is **not** a flag of this command; the project is addressed positionally by number plus
  `--owner`.

### W2 — payload, title/body carriers (edits; draft-issue entries only)

```
gh project item-edit \
  --id <DI_…> \
  --title <composed title> \
  --body <composed body> \
  --format json
```

- **One dispatch for both carriers** (F1). `--project-id` is not passed and is not required (§0.4).
- `--id` is the **draft content id** from the compose read (§3), never the `PVTI_` id (F2).
- **Both flags are always passed**, even when only one carrier has a planned row, precisely because F3
  means omitting one hands the write to `gh`'s own read. The omitted-carrier value is ptp's
  **fresh-read-composed** value, so passing it explicitly is not a redundant write — it is the write that
  keeps the compose rule true.
- Where an operation plans rows on **neither** carrier, this dispatch does not occur at all.

### W2 — payload, other carriers

**None in v1.** The mapping puts every non-`status` field on the title or the body. A future ptp-owned
custom field would land here through the field-value route; nothing is added for it now.

### W3 — commit

```
gh project item-edit \
  --id <PVTI_…> \
  --project-id <PVT_…> \
  --field-id <Status field id> \
  --single-select-option-id <resolved option id> \
  --format json
```

- `--id` is the **item** id — this route has no `DI_` check (F4), so it works for DraftIssue, Issue and
  PullRequest alike.
- `--project-id` and `--field-id` come from `0047_06`'s read, named **by role**: *the project node id* and
  *the `Status` field's id*.
- The option id is resolved from the selected **name** per §5.
- A `status` **clear** is not a thing this contract does: `status` is required on read and is never
  written empty. `--clear` is reserved for the field-value-clear rule of a future custom field; the
  `runBaseline` "field-value clear" of the existing contract is a **body** operation (the block key is
  emitted with its empty value), not a `--clear` invocation.
- **This forces one wording repair elsewhere in the contract, and it is not cosmetic.** §*Every
  recognized field is emitted* states flatly that *"an empty value is written as a field-value clear,
  never as an empty string"* — which, read on this transport, routes the **mandatory `runBaseline`
  clear** of every settling edit and of the resume write to `--clear`. It must be **split by carrier**:
  verbatim and presently **vacuous** on a board-field carrier (`Status` is the only one and is never
  written empty, so **no `--clear` is dispatched in v1**), and, on the **body** carrier, the block key
  emitted with its empty value inside the composed body, dispatched through the joint title/body route.
  The backend reason the two cannot be blurred: `runEditItem` tests `--clear` **before** the title/body
  route (§0.3/§0.4), so a `--clear` invocation never reaches the draft mutation at all.

---

## 3. The compose read, and where the draft coordinate comes from

`ptp-backlog-write` already requires:

> **A carrier write SHALL be composed from a read of that carrier taken immediately before the write — the
> same read the pre-write check of its planned rows uses, so no extra round trip — and SHALL apply ONLY
> this operation's planned changes.**

For the **title/body** carriers that read is bound to **one `gh api graphql` node read** of the item,
selecting `content { __typename … on DraftIssue { id title body } }`. The **content type comes back for
every content type**; the `id`, `title` and `body` come back **inside the `DraftIssue` fragment only** —
which is exactly right, because a non-draft is **refused on the type before anything is composed**, so it
needs neither a coordinate nor carrier contents. It serves three purposes in one call:

1. the **carrier contents** every constituent with no planned row is carried through from, verbatim —
   `description`, `notes`, the unrecognized block keys, the in-region prose and the post-`end` text;
2. the **`DI_` dispatch coordinate** the route requires (F2, F5);
3. the **content type** on which §6's per-content-type refusal is decided **immediately before dispatch**,
   which catches a card converted from draft to issue after the snapshot.

**The content type has two spellings and one value set, and the artifacts say which is which.** On the
GraphQL surface this read uses it is the meta-field **`__typename`**; on the `--format json` surface
`0047_06` reads it is exported as **`type`** (`ProjectItem.DetailedItem()` / `ExportData` write
`"type"`, §0.6). Both carry the **same three literals** — `DraftIssue`, `Issue`, `PullRequest` — and §6's
table is written over those literals, so nothing depends on the spelling. No artifact may name
`__typename` as a key of a `--format json` payload, nor `type` as a GraphQL selection.

**It is still not a third check.** Nothing is compared against it and it grants no decision, so no
*difference* can halt on it. Its **failure** path is inherited verbatim: a compose read that cannot be
completed halts the operation **before** that carrier's dispatch, every non-`skipped-identical` row of the
joint dispatch is `not-dispatched`, the report names **the carrier whose compose read could not be
completed** rather than a difference, and the verdict is `refused` where nothing had been dispatched and
`uncommitted-partial` otherwise.

**Rejected: taking the coordinate from the pre-dispatch snapshot** — including from `0047_06`'s handle
cell `draftIssueId`, which per §0.6 **does** exist and does carry this exact value. A snapshot-era
coordinate goes stale exactly where staleness is destructive, and the compose read already happens, so the
cell is consumed as a **hint** at most and the compose read stays **authoritative** for the coordinate
actually dispatched. That the cell is `null` for `Issue` and `PullRequest` agrees with §6's refusal
condition; agreement is not authority, and a `null` read there is never the ground the refusal fires on —
§6 decides on the compose read's content type.

---

## 4. The composed body, and how it survives the shell

`gh project item-create` and `gh project item-edit` expose **no `--body-file`** (§0.2, §0.3), so the
composed body must arrive as an **argv element**. The body is multi-line and hostile to naive quoting: it
carries the user's prose, a blank line, `<!-- ptp-backlog:begin -->`, a ```` ```json ```` fence, a JSON
object, a closing fence, `<!-- ptp-backlog:end -->` and any preserved post-`end` text — so backticks, `$`,
backslashes and newlines are all ordinary content.

### The obligations (transport-independent; this slice states them)

1. The composed body SHALL arrive at `gh` as **exactly one argument**, byte-identical to the composed
   value except for **trailing** newlines, which the store does not carry (`description` is read with
   trailing blank lines trimmed).
2. Line endings SHALL be **LF only**. A `\r` corrupts nothing at the sentinel lines — the read ignores
   their leading and trailing whitespace — but it **does** persist into `description` prose and into the
   fence's contents, and it accumulates on every rewrite.
3. **No shell expansion** SHALL be applied to any byte of the body: no command substitution, no parameter
   expansion, no backslash processing, no globbing.
4. The delimiter used to carry the body SHALL be a **nonce**, its absence from the body SHALL be
   **verified before dispatch**, and a collision SHALL **refuse before dispatching** rather than truncate
   or re-encode.
5. W1's `--body` and W2's `--body` are bound **identically**; the create and the edit differ in nothing
   here.

### The realization (shell-only; the mechanics are `0047_05`'s)

Under a POSIX shell — Git Bash on this platform — the form that satisfies 1–4 is a **single-quoted
heredoc inside a command substitution**:

```sh
gh project item-create 5 --owner ORG \
  --title 'Composed title' \
  --body "$(cat <<'PTP_BODY_a1b2c3'
<composed body, verbatim, LF-only>
PTP_BODY_a1b2c3
)" \
  --format json
```

`<<'DELIM'` with a **quoted** delimiter suppresses every expansion inside the heredoc, so the fence,
backticks and `$` pass through untouched; `"$( … )"` makes the result exactly one argument; command
substitution strips **trailing** newlines only, which obligation 1 already permits. The delimiter carries a
nonce and obligation 4's check is what makes the form safe rather than merely usual.

Where `0047_05`'s shell contract offers a dispatch that does not pass through a shell at all, **that
supersedes this realization** and obligations 1–5 still bind.

**Rejected: a temp file plus `--body "$(cat <file>)"`.** It removes delimiter collision entirely, which is
a genuine advantage and is recorded as one. It is rejected because it writes composed backlog content to
disk, needs cleanup on every fail-stop path, and creates an artifact a reader can mistake for the second
store `ptp-backlog` forbids absolutely. **Rejected: hand-rolled escaping** into a double-quoted string —
that is precisely the corruption these obligations exist to prevent.

---

## 5. W3: from a selected option **name** to an option **id**

The existing rule is kept **verbatim**:

> When an operation commits `status = S`, it writes the board `Status` option whose normalized name —
> trimmed and compared case-insensitively, the same normalization the read applies — is the FIRST name in
> the resolved table's row for `S` that the board's `Status` field actually offers.

`--single-select-option-id` takes an **id**, so exactly one step is appended:

> The option **id** is the `id` of the entry in `field-list`'s `options[]` whose `name` **normalizes** to
> the selected name, under that same normalization.

- The **zero-match and ambiguous-match refusal is untouched** — evaluated over **names**, on the
  **pre-dispatch snapshot**, **before W1**. No stage, verdict or ordering concept moves.
- **One fail-closed leaf is added:** an option matching by name for which the read published **no id** is
  a transport defect and refuses **before W1**, naming the option and the missing id. It is **not** the
  ambiguity refusal and must never be reported as one, and it is not the no-op refusal either.
- Board option **order, position and colour** stay unread. The id is a **consequence** of the selected
  name, never an alternative selection key — otherwise the determinism property the selection rule rests
  on would quietly become a property of `field-list`'s array order.

---

## 6. The per-content-type premise, re-grounded and narrowed

`ptp-backlog-write`'s premise 2 becomes a table of facts rather than of possibilities:

| Content type | Title/body write path | `Status` write path |
|---|---|---|
| **DraftIssue** | `gh project item-edit --id <DI_…> --title … --body …` — one mutation, both flags, **no `--project-id`** (F1) | the field-value route |
| **Issue** | **none in-board** — the route refuses a non-`DI_` id by explicit prefix check (F2) | the field-value route, **works** (F4) |
| **PullRequest** | **none in-board**, same reason | the field-value route, **works** (F4) |

**The refusal is per CARRIER, not per entry.** It fires **iff the operation plans a row on the title or
body carrier**. Consequences, stated rather than left to inference:

- `/ptp:backlog-edit`'s **pure status transitions still work** on an issue- or PR-backed entry;
- its `title` / `description` / `notes` edits **refuse**;
- **every settling edit refuses**, the mandatory `runBaseline` clear being a body row;
- the runner's **take is refused before anything is dispatched**, WRITE 0 writing `runBaseline` (body)
  together with `status` — the contract's existing *"the runner does not take it"*, now with a backend
  reason. That refusal is routed through the runner's **existing** machinery and adds none: a WRITE 0
  group that does not complete is already the `store-write halt` terminal state and the **`take-failed`**
  bucket with entry status unchanged (`ready`). **No skip-and-continue is introduced** — the
  at-most-one-`take-failed` rule and the halt-on-first-failure rule are both unchanged, so a later ready
  entry is reported under `never-started` rather than taken in its place.

The refusal names the **content type**, the **carrier**, the **entry fields riding it**, and the **missing
in-board mutation**, and offers **no workaround ptp performs**.

**Rejected: `gh issue edit --body` / `gh pr edit --body`.** They write a real repository issue or pull
request **outside the board** — the blast radius premise 2 flags in terms — and they need repository
coordinates the board read does not publish. Not taking that path **is** the decision; the refusal is its
consequence, and it is recorded as a decision rather than as an absence.

---

## 7. Node-id capture and the ambiguity boundary

`item-create --format json` emits `{"id": "PVTI_…", "title": …, "body": …, "type": "DraftIssue"}` (F5).

| Observation | Classification |
|---|---|
| exit 0, parseable JSON, **non-empty `.id`** | **captured** — every `unidentified` journal row is **rebound** to it, and the report says they were rebound |
| an exit `0047_05` classifies as **unambiguously pre-application** — connection refused, DNS failure, a rate-limit response that performed no mutation | the contract's **existing bounded retry with backoff** runs first, exactly as for any pre-application failure; **on its exhaustion** the existing **`failed`** row, **no scan** |
| **anything else** — a non-zero exit that is not unambiguously pre-application, a timeout, a killed process, unparseable stdout, valid JSON carrying **no `.id`** | **ambiguous W1** → the **board scan** (§8) |

The second row **keeps the inherited retry rule rather than narrowing it.** The contract already says
*"retry only what is unambiguously pre-application … with bounded attempts and backoff"*, and W1 is the
one create it can apply to safely: a failure that provably performed no mutation cannot yield a second
card, so the retry prohibition below does not reach it. `failed` is what **exhausted** retries settle to,
not what the first such exit settles to — and nothing about the boundary's three-way shape changes,
because an exhausted retry is still the same row.

The third row is deliberately broad. A create that landed and whose response was lost is
**indistinguishable** from one that never landed, and `gh` exiting non-zero *after* the mutation succeeded
is an ordinary way to reach that state. **Retrying an ambiguous create stays forbidden** — a retry of a
create that in fact landed yields a second card. This is the existing *never retry an ambiguous outcome*
rule reaching its one non-field-write case. The two rows do not overlap: the retry the second row inherits
is licensed **only** by the unambiguous-pre-application classification, which the third row is defined by
the absence of.

---

## 8. The board scan under `gh`

```
gh project item-list <projectNumber> --owner <projectOwner> --limit <N> --format json
```

Results are read **against the snapshot's pre-existing match set, never in isolation**, and the three-row
resolution table (exactly one new match → `landed (verified by re-read)` with the node id recovered from
the scan; no new match from a **completed** scan → `failed`; more than one new match **or** a scan that did
not complete → `unresolved-create`) is unchanged.

The transport adds exactly **one** obligation:

> A scan may yield the **`failed`** row **only** where it **enumerated every item**, established by
> `length(.items) == .totalCount` on the same response (F6). A scan run at the **default `--limit` of 30**
> on a board holding more than 30 items is an **incomplete** enumeration and SHALL yield
> **`unresolved-create`**, never `failed`. The scan SHALL therefore pass an **explicit `--limit`
> sufficient for the board**, and where a response nevertheless fails the test the scan SHALL
> **re-enumerate at a limit at least that response's own `.totalCount`** before concluding — which is the
> existing *the scan enumerates completely, bounded by the board's size* rule given its concrete bound.

A re-enumeration is **not** a retry of anything: the scan is a **read, never a write**, so the
never-retry-an-ambiguous-outcome rule — which governs re-**dispatching** the create — is untouched, and no
outcome, verdict or stage is added. `unresolved-create` remains the honest floor for a scan that still
cannot establish completeness.

This is the existing *"Only a scan that enumerated every item in the project may yield the `failed` row"*
given a **checkable test**, a **named way to violate it** and a **stated remedy**. A false `failed` reports
"nothing on the board", which invites the re-run the contract forbids and the second card it would create.

The **match predicate** is unchanged: the composed **title and body** W1 was dispatched with, compared for
equality through the read path. `item-list --format json` publishes both (F5), so the comparison needs no
extra call.

---

## 9. Journal-outcome re-derivation

`0047_04` derived four constructs as **unreachable by construction** because MCP had no create affordance.
Under `gh` the derivation **reverses**, and the artifacts say so in place so a reader of the superseded
plan is not misled.

| Construct | Under MCP (`0047_04`) | Under `gh` (this slice) | Reached by |
|---|---|---|---|
| **W1** | unreachable | **reachable** | `item-create` |
| journal `entry = unidentified` | unreachable | **reachable** | every row of a creating operation at build time, before the node id exists; rebound at capture |
| **the board scan** | unreachable | **reachable** | an ambiguous W1 (§7) |
| **`unresolved-create`** | unreachable | **reachable** | a scan finding ≥2 new matches, or a scan that could not complete |
| **the orphan repair** | unreachable | **reachable** | W1 landed and the commit did not |
| `committed-partial` | unreachable | **still unreachable** | — the backstop refusal is untouched |

**The six outcomes and the six terminal verdicts are unchanged in number, name and meaning.** Nothing is
added, nothing is removed, and the one construct that stays unreachable keeps its existing derivation.

The **orphan repair** is unchanged in shape: W1 landed carrying the **full composed payload** with `Status`
unset, which is an ordinary entry with a `malformed-entry` on `status` — structural, so every entry still
renders and **the ready set is withheld**. The repair is **set `Status` to `backlog`**, or
`/ptp:backlog-edit` against the node id, and the payload-restore step stays **vacuous** because
`item-create` carries title and body. Where the enumeration did not complete there may be **no node id and
no title to print**, and the report names every observed candidate and says so.

---

## 10. Carrier co-dispatch: the three consequences

The contract already says of W1: *"The create call is one carrier write of two carriers — the item's title
and its body."* F1 makes the same true of W2. The generalization is one sentence; its consequences must be
written down or existing rules contradict each other.

1. **The compose read becomes load-bearing rather than prudent.** A title-only edit still writes the body
   (F1/F3), so the body it writes must be the **fresh-read-composed** one. Every body constituent with no
   planned row is carried through verbatim.
2. **The skip rule takes the joint dispatch as its unit.** The title+body dispatch is omitted only when
   **every** planned row on **both** carriers is `skipped-identical`. A row whose own value already matched
   is still `skipped-identical` even when the joint dispatch went out for a sibling row on the other
   carrier.
3. **Halt propagation covers both carriers.** A pre-write-check halt on any planned row of the joint
   dispatch marks every **other** non-`skipped-identical` row of **both** carriers `not-dispatched`
   (nothing was sent); a dispatched-then-failed or dispatched-then-ambiguous joint write is shared by every
   planned row of **both** (they were sent). The two rules stay disjoint — *nothing sent* versus *sent and
   failed* — so every planned row still carries exactly one outcome. **This lands as a wording sweep, not
   a new rule.** Before the co-dispatch one dispatch carried exactly one carrier, so *carrier write* and
   *dispatch* were interchangeable and the contract uses them so; they no longer are, and **five** sites
   now under-reach — leaving a joint dispatch's sibling-carrier rows with no outcome at all, which the
   *exactly one outcome per planned row* rule forbids. The five: the journal's **`dispatch` column**, the
   six outcomes' **backwards-halt boundary** and its `not-dispatched` covers-exactly sentence,
   **fail-stop**'s forward and backwards rules, the **mixed-verification** bullet, and the **compose
   read's failure path**. Each is re-expressed at **dispatch** granularity and nothing else changes —
   which is what the fail-stop section already declares itself to be (*"at DISPATCH granularity, never at
   row granularity"*), so the wording is being made to agree with a claim the contract already makes. The
   carrier table's five rows, the *carrier is the unit of dispatch* headline and the *a carrier write
   rewrites the whole carrier* premise all stand: title and body are still two carriers.

The **mixed-verification** rule is unchanged and now has a wider domain: where the post-write verification
read finds some of the joint dispatch's planned fields at their intended values and others not, **every**
planned row of the dispatch is settled `unresolved` together, the operation halts, and the report names the
mixed observation field by field. Settling matching rows `landed` and the rest `failed` stays **forbidden**.

---

## 11. Per-command wiring

Uniform, minimal, and **inside each command's single existing refusal contract** — `0047_02` makes exactly
one refusal per writer a spec obligation, so no heading is duplicated and no second refusal paragraph is
added anywhere.

| File | Edit |
|---|---|
| `commands/backlog-add.md` | the preflight-verdict ground cites **`0047_05`'s gh preflight** instead of `ptp-github-projects-mcp`; the content-type ground is re-worded onto §6's table and scoped to an operation planning a title or body row; the existing *"a creation is two dispatches"* note is re-grounded on `item-create` + the commit, and the node id is stated to arrive **with** the item from `--format json` |
| `commands/backlog-edit.md` | same two ground edits; plus a statement that its `title`/`description`/`notes` edits and **every settling edit** ride the co-dispatched title/body route and therefore refuse on an issue- or PR-backed entry, while its **pure status transitions still work** there |
| `commands/backlog-run.md` | same two ground edits; plus that **WRITE 0**'s `runBaseline` write-back and WRITE 1/WRITE 2's body writes ride that route, so a non-draft entry is **not taken**, and that the take's commit is the field-value route |
| `commands/backlog-continue.md` | same two ground edits; plus that the **resume write**'s `runBaseline` clear rides that route while its `done` commit is the field-value route |
| `README.md` | states the write surface: `gh` restores creation and title/body updates on **draft-issue** entries; an **issue- or PR-backed** entry is **`Status`-writable only** |

No command gains a new refusal ground that its owning contract does not already define; the content-type
ground is the existing *"an entry whose content type offers no path to update a carrier a planned field
rides"*, re-worded onto a concrete backend fact and narrowed from entry scope to carrier scope.

---

## 12. What this slice does not decide

- **The preflight, its four stages and its three verdicts**, the exit-code classification, the
  argument-construction mechanics and the stderr surface — `0047_05`, consumed by role.
- **The read**, the carrier mapping, the handle table, the project-id / field-id / option-id resolution and
  ready-set scope — `0047_06`, consumed by role.
- **The configuration gate's placement, the three step-0 grounds, board-identity provenance and the
  one-refusal-per-command rule** — `0047_02`, consumed unchanged.
- **The entry model, the sentinel block's grammar, the status option table and the transition table** —
  `ptp-backlog`, cited and never copied.
