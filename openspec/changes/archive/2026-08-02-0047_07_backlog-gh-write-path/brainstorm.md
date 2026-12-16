# Brainstorm — 0047_07_backlog-gh-write-path

> Superpowers brainstorm, run in **autonomous mode** (no clarifying questions, no approval pauses).
> Where the input was ambiguous the most reasonable reading was taken and recorded under *Assumptions*.
> Scope: restore `ptp-backlog-write`'s W1/W2/W3 onto the `gh` CLI transport, and rewire the four writer
> commands and the README onto it.

---

## 1. Context

The epic backlog's store is one GitHub Projects v2 board (`skills/ptp-backlog/SKILL.md`). How a write is
dispatched onto it — the ordered W1/W2/W3 sequence, the status-commit invariant, the two re-read rules,
the write journal with its six outcomes and six terminal verdicts, fail-stop, the ambiguous-create board
scan and the orphan repair — lives in exactly one place, `skills/ptp-backlog-write/SKILL.md`.

That contract's §*The constraint* already records **`gh` facts** as its three verified backend facts —
*"`gh project item-edit` updates exactly one field value per invocation"*, *"`gh project item-create`
takes only `--title` and `--body`"* — while every transport obligation in the same file is delegated to
`ptp-github-projects-mcp`. The contract was therefore written against one transport and wired to another.
Epic 0047 resolves the split by **retiring MCP and adopting `gh`**:

- `0047_02_backlog-config-gate-enforcement` — hoists the configuration-completeness gate into every
  command's numbered steps and **establishes exactly one refusal contract per writer command**.
- `0047_05_backlog-gh-cli-transport` — retires the MCP skill/spec/`backlog.mcpServer`; four-stage `gh`
  preflight (binary / auth / token scope / board reachability) → `ready` | `read-only` | `unavailable`;
  owns the **shell-invocation contract** (argument construction, multi-line quoting on Windows/Git-Bash,
  exit codes, `--format json` / `--jq` parsing, the stderr surface).
- `0047_06_backlog-gh-read-path` — binds the read; establishes that `gh`'s item `id` **is** the
  `ProjectV2Item` node id, that `content.body` is readable for DraftIssue/Issue/PullRequest, and how the
  `Status` field id and its single-select **option ids** are resolved from `gh project field-list
  --format json`.
- **`0047_07_backlog-gh-write-path` (this slice)** — the write.

The MCP-shaped write plan is preserved at `openspec/superseded/0047_04_backlog-write-path-transport-fit/`.
It gated `/ptp:backlog-add` and `/ptp:backlog-run` out of existence because `add_project_item` requires a
pre-existing issue or PR and accepts no title and no body, `update_project_item` writes one project field
per call with no title/body route, and the namespace exposed no issue-writing tool. **`gh` restores
exactly those affordances**, so this slice is largely 04's inverse.

### Repository-state note (recorded because it changes what "restore" means)

`0047_04` was **superseded before it was applied**. The live repository source therefore still carries the
`0042_04` write path: `skills/ptp-backlog-write/SKILL.md` has no affordance table, and each of
`commands/backlog-add.md`, `backlog-edit.md`, `backlog-run.md`, `backlog-continue.md` still opens *"The
board write path has shipped, so this command writes."* Nothing in the repository is currently gated shut.

So this slice **does not un-gate** anything. It **re-grounds** a write path that is written against an
abstract transport onto a concrete one, and the honest claim is: *relative to the retired MCP transport
and to `0047_04`'s gating plan, `/ptp:backlog-add` and `/ptp:backlog-run` are restored rather than
deleted; relative to the repository as it stands, they become **performable** where they were only
nominally so.* Both statements are made in `proposal.md`; neither is dressed as the other.

---

## 2. Verified evidence (read-only, this session)

Every fact below was obtained without running a `gh` write command.

**E1 — version and auth.**

```
$ gh --version
gh version 2.89.0 (2026-03-26)

$ gh auth status
github.com
  ✓ Logged in to github.com account git37 (keyring)
  - Active account: true
  - Token scopes: 'gist', 'read:org', 'repo'
  ✓ Logged in to github.com account AlmogMaayan (keyring)
  - Active account: false
  - Token scopes: 'gist', 'read:org', 'repo'
```

**E2 — Projects scope is absent today.**

```
$ gh project list --owner "@me" --format json
error: your authentication token is missing required scopes [read:project]
To request it, run:  gh auth refresh -s read:project
```

`repo` alone does not reach Projects v2. Reading needs `read:project`; **writing needs `project`.** This
is `0047_05`'s stage-3 token-scope check, and it is currently **failing** — which is exactly the state in
which every writer of this slice must refuse rather than dispatch.

**E3 — `gh project item-create`.**

```
Create a draft issue item in a project

USAGE
  gh project item-create [<number>] [flags]

FLAGS
      --body string       Body for the draft issue
      --format string     Output format: {json}
      --owner string      Login of the owner. Use "@me" for the current user.
      --title string      Title for the draft issue
```

Source (`pkg/cmd/project/item-create/item_create.go`): the mutation is
`addProjectV2DraftIssue(input:$input)` over an `AddProjectV2DraftIssueInput` carrying `Body`, `ProjectID`
and `Title`; `--title` is `MarkFlagRequired("title")`; the response is exported as
`queries.ProjectItem`.

**E4 — `gh project item-edit`, both routes, from the command's own help.**

> Edit either a draft issue or a project item. Both usages require the ID of the item to edit.
>
> For non-draft issues, the ID of the project is also required, and only a single field value can be
> updated per invocation.

Flags: `--id`, `--title`, `--body`, `--project-id`, `--field-id`, `--single-select-option-id`, `--text`,
`--number`, `--date`, `--iteration-id`, `--clear`, `--format`, `--jq`.

**E5 — the draft route is one mutation carrying BOTH title and body** (`item_edit.go`, verified at tag
`v2.89.0`):

```go
func updateDraftIssue(config editItemConfig) error {
	if !strings.HasPrefix(config.opts.itemID, "DI_") {
		return cmdutil.FlagErrorf("ID must be the ID of the draft issue content which is prefixed with `DI_`")
	}

	var currentDraftIssue *queries.DraftIssue
	var err error
	if !config.opts.titleChanged || !config.opts.bodyChanged {
		currentDraftIssue, err = fetchDraftIssueByID(config, config.opts.itemID)
		...
	}

	query, variables := buildEditDraftIssue(config, currentDraftIssue)

	err = config.client.Mutate("EditDraftIssueItem", query, variables)
	...
}

func buildEditDraftIssue(config editItemConfig, currentDraftIssue *queries.DraftIssue) (*EditProjectDraftIssue, map[string]interface{}) {
	input := githubv4.UpdateProjectV2DraftIssueInput{
		DraftIssueID: githubv4.ID(config.opts.itemID),
	}
	if config.opts.titleChanged { input.Title = ... } else if currentDraftIssue != nil { input.Title = ...currentDraftIssue.Title }
	if config.opts.bodyChanged  { input.Body  = ... } else if currentDraftIssue != nil { input.Body  = ...currentDraftIssue.Body  }
	...
}
```

**Three consequences, and E5 is the single most important finding of this brainstorm.**

- **(a)** `--title` and `--body` land in **one** `UpdateProjectV2DraftIssueInput` and **one**
  `EditDraftIssueItem` mutation. Title and body are therefore **co-dispatched** on this transport.
- **(b)** The route requires `--id` to be the **DraftIssue content node id**, prefixed **`DI_`** — **not**
  the `ProjectV2Item` node id (`PVTI_`) that is the entry's identity.
- **(c)** When only one of the two flags is given, **`gh` itself performs a read-modify-write**: it
  fetches the current draft issue and re-sends the *other* field verbatim. So a `--title`-only invocation
  **still writes the body**, from `gh`'s read rather than from ptp's composed one.

**E6 — the field-value route's own preconditions** (`item_edit.go`):

```go
func fieldIdAndProjectIdPresence(config editItemConfig) error {
	if config.opts.fieldID == "" && config.opts.projectID == "" {
		return cmdutil.FlagErrorf("field-id and project-id must be provided")
	}
	if config.opts.fieldID == "" { return cmdutil.FlagErrorf("field-id must be provided") }
	if config.opts.projectID == "" { return cmdutil.FlagErrorf("project-id must be provided") }
	return nil
}
```

The field-value route carries **no `DI_` check**: it accepts the `PVTI_` item id for **any** content type.

**E7 — what `--format json` actually emits** (`pkg/cmd/project/shared/queries/queries.go`):

```go
func (p ProjectItem) ExportData(_ []string) map[string]interface{} {
	v := map[string]interface{}{
		"id":    p.ID(),      //  p.Id  — the ProjectV2Item node id
		"title": p.Title(),
		"body":  p.Body(),
		"type":  p.Type(),    //  p.Content.TypeName
	}
	if url := p.URL(); url != "" { v["url"] = url }
	return v
}
func (p ProjectItem) ID() string { return p.Id }
```

**CORRECTED — this exploration's reading was wrong; see `design.md` §0.6 F5, which supersedes it.**
`ProjectItem.ExportData` is the exporter `item-create --format json` uses, and there `"id"` is indeed the
`PVTI_` node id. But `item-list --format json` does **not** use it: it goes through
`Project.DetailedItems()` → `serializeProjectWithItems`, which writes `o["id"] = i.Id` **and**
`o["content"] = i.DetailedItem().ExportData(nil)`. `ProjectItem.DetailedItem()` **is** the
per-content-type override, and its `"DraftIssue"` branch returns a `DraftIssue{ID: p.Content.DraftIssue.ID,
…}` whose own `ExportData` emits `v["id"] = i.ID`. So `.items[].content.id` **does** carry the `DI_` id
E5(b) requires, and `0047_06` publishes it as the handle cell `draftIssueId`. **The architecture below is
unaffected** — D1 keeps the compose read authoritative on the freshness ground, not on this one.

**E8 — enumeration completeness is testable, and the default limit is a trap.**

```go
func (p Project) DetailedItems() map[string]interface{} {
	return map[string]interface{}{ "items": serializeProjectWithItems(&p), "totalCount": p.Items.TotalCount }
}
```

`gh project item-list` exports `{ "items": [...], "totalCount": N }`, and its `-L, --limit int` defaults
to **30**.

**E9 — field ids and option ids.**

```go
func (p ProjectField) ExportData(_ []string) map[string]interface{} {
	v := map[string]interface{}{ "id": p.ID(), "name": p.Name(), "type": p.Type() }
	if opts := p.Options(); len(opts) != 0 { v["options"] = ... /* each: {"id","name"} */ }
	return v
}
```

`gh project field-list --format json` → `{ "fields": [ { "id", "name", "type", "options": [ {"id","name"} ] } ], "totalCount" }`.

**E10 — the project node id.** `gh project view <number> --owner <owner> --format json` emits the
project's `id` (the `PVT_` node id) alongside `shortDescription` and `readme`.

---

## 3. Assumptions

Recorded because autonomous mode forbids asking.

1. **A1 — `0047_05` and `0047_06` land as briefed.** `0047_05` owns the preflight verdicts, the
   `gh`-invocation mechanics (argument construction, multi-line quoting, exit-code classification,
   `--format json` parsing, the stderr surface) and retires `backlog.mcpServer`. `0047_06` owns the read,
   binds `id` = `PVTI_` node id, and resolves the `Status` field id and option ids. This slice **cites**
   both and re-derives neither.
2. **A2 — the backlog board's items are draft issues in the normal case.** `/ptp:backlog-add` creates
   draft items (E3 creates nothing else), and the documented board setup produces draft cards. Issue- and
   PR-backed entries exist only because a human linked them, which `ptp-backlog` explicitly admits.
3. **A3 — SUPERSEDED. `0047_06` *does* publish a draft-issue content id**, as the handle cell
   `draftIssueId` from `item-list --format json`'s `.items[].content.id` (see E7's correction and
   `design.md` §0.6 F5). The assumption this slice was drafted under — that no `--format json` surface
   emits one — was false. **Decision D1 is unchanged**: the write path still obtains the coordinate from
   its own compose read, because a snapshot-era coordinate goes stale exactly where staleness is
   destructive, and `0047_06`'s cell may be taken only as a **hint**, never in place of the fresh read.
   This slice still legislates no handle into `0047_06`.
4. **A4 — the `gh` invocation happens through the Bash tool against a POSIX shell** (Git Bash on this
   platform), so an argv-array dispatch is not available and the body must survive one layer of shell
   quoting. Where `0047_05`'s shell contract offers a non-shell dispatch, that supersedes the realization
   named here and the obligations stated here still bind.
5. **A5 — "restore" is relative to the retired MCP transport and to `0047_04`'s gating plan**, not to a
   currently-gated repository. See §1's repository-state note; both readings are stated in `proposal.md`.
6. **A6 — no board-setup migration, and no new custom field.** Out of scope by instruction; the
   required-carrier floor stays at one (`Status`).

---

## 4. The problem, stated precisely

Five things must be true after this slice, and none of them is true today:

- **P1.** W1, W2 and W3 name **concrete `gh` invocations**, so an implementer has no gap to improvise
  into and the contract's transport delegation points at `0047_05` rather than at a retired MCP skill.
- **P2.** The write path can **address** what it writes. The entry identity is the `PVTI_` node id, but
  the title/body route needs a **different** id — the `DI_` draft content id (E5b) — which the write
  contract names nowhere and binds to no read of its own. (`item-list --format json` does publish it, per
  E7's correction, but a snapshot-era coordinate is not the one to dispatch; see D1.) Unresolved, every
  `/ptp:backlog-edit` title/description/notes edit, every runner WRITE 1 and WRITE 2, and every settling
  edit is undispatchable.
- **P3.** A **multi-line, sentinel-fenced, backtick-bearing body** reaches `gh` as exactly one argument,
  byte-intact, on Windows/Git-Bash. A single mangled line silently destroys `changeEpics`,
  `attributionWarnings`, `runBaseline` and `notes` for that entry — on a store with no backup, no history
  and no compensating writes.
- **P4.** `unresolved-create`, the journal's `unidentified`, the board scan and the orphan repair are
  **reachable again** and are described as reachable, with the six outcomes and six terminal verdicts
  intact.
- **P5.** The **per-content-type** premise survives with a real backend reason instead of a hypothetical
  one, so an issue- or PR-backed entry is refused precisely, per carrier, and not over-refused.

---

## 5. Options and decisions

Each decision is presented as options with tradeoffs, then a recommendation, inline.

### D1 — how the title/body route gets its `DI_` coordinate

| Option | How | Risk | Effort | Reversibility | Blast radius |
|---|---|---|---|---|---|
| **A (chosen)** | The **compose read** the contract already mandates before every carrier write is bound, for the title/body carriers, to one `gh api graphql` node read returning `content { __typename … on DraftIssue { id title body } }`. It yields the carrier contents compose needs **and** the `DI_` id dispatch needs, in one call. | low | low | high — one paragraph | write path only |
| **B** | Dispatch from `0047_06`'s handle cell `draftIssueId`, which per E7's correction **already exists**. Rejected on **freshness**: a snapshot-era coordinate goes stale exactly where staleness is destructive. Consumable as a **hint**. | medium | low | medium | crosses a slice boundary |
| **C** | Dispatch with the `PVTI_` id, read `gh`'s error string, then translate. | high | low | high | correctness |

**Chosen: A.** It adds **no new read** — `ptp-backlog-write` already states *"A carrier write SHALL be
composed from a read of that carrier taken immediately before the write — the same read the pre-write
check of its planned rows uses, so no extra round trip"* — and no new handle, so it neither re-opens
`0047_06` nor depends on a concurrently-planned sibling changing shape (A3). It is also the **freshest**
possible source: a card converted from draft to issue between the snapshot and the write is caught at the
compose read rather than at dispatch, where the entry's `__typename` no longer reads `DraftIssue` and the
per-content-type refusal fires with nothing dispatched.

**B is rejected on freshness, not on merit** — `0047_06` **does** publish such a handle (`draftIssueId`,
per E7's correction), so the seam is live rather than hypothetical, and it may be consumed as a **hint**.
The compose read remains **authoritative** for the coordinate actually dispatched, because a snapshot-era
handle can be stale exactly where staleness is destructive.

**C is rejected outright**: it dispatches a write already known to be rejected — a blind write by the
contract's own definition — and binds ptp to an upstream error string.

**The coordinate is a dispatch coordinate, never an identity.** This is `0047_04`'s numeric-`item_id`
doctrine reused verbatim: the `DI_` id never enters the entry model, never enters `/ptp:backlog-edit`'s
argument grammar, and never appears in a report as the entry's identifier. The entry `id` is the `PVTI_`
node id, unchanged from `0045_01`.

### D2 — title and body are two carriers but one dispatch

| Option | Consequence |
|---|---|
| **A (chosen)** — on this transport the **title and body carriers are co-dispatched**, on creation (W1) and on edit (W2) alike | one invocation writes both; the carrier table is untouched; the "several planned rows share one dispatch" machinery already in the contract carries it |
| **B** — keep them as two dispatches (`--title` alone, then `--body` alone) | **loses updates.** E5(c): a `--title`-only invocation re-sends the body from **`gh`'s own** fetch, discarding ptp's composed body. Two dispatches means the body is written twice, the first time with a value ptp never composed |
| **C** — bypass `gh` and call `gh api graphql` with `updateProjectV2DraftIssue` directly | works, but abandons the CLI the epic just adopted and re-implements what `gh` already does correctly |

**Chosen: A**, and it costs almost nothing to state, because the contract **already** says exactly this of
W1: *"The create call is one carrier write of two carriers — the item's title and its body."* This slice
**generalizes that sentence from W1 to W2** rather than inventing a rule.

Three consequences must be written down or the existing rules contradict each other:

1. A **title-only** edit still writes the body, so the body **must** be composed from the fresh read —
   which the compose rule already requires and which is now **load-bearing rather than prudent**. Body
   constituents with no planned row are carried through verbatim (unknown block keys, in-region prose,
   post-`end` text included).
2. The **skip rule** now takes the joint dispatch as its unit: the title+body dispatch is omitted only
   when **every** planned row on **both** carriers is `skipped-identical`.
3. The **halt propagation** rules follow the joint dispatch unchanged — a pre-write-check halt on any of
   its rows marks every non-`skipped-identical` row of **both** carriers `not-dispatched`; a failed or
   ambiguous dispatch is shared by every planned row of **both**.

### D3 — emitting a multi-line sentinel-fenced body through the shell

| Option | Risk |
|---|---|
| **A (chosen)** — one argv element built from a **single-quoted heredoc** inside a command substitution, with a **nonce delimiter verified absent** from the body and a **refusal** if it collides | no on-disk artifact; `<<'EOF'` suppresses **all** expansion, so backticks, `$`, `\` and the ```` ```json ```` fence pass through untouched; the only failure mode is delimiter collision, which is checked |
| **B** — write the body to a temp file, pass `--body "$(cat <file>)"` | eliminates delimiter collision entirely, but writes composed backlog content to disk, needs cleanup on every fail-stop path, and creates an artifact a reader can mistake for the second store `ptp-backlog` absolutely forbids |
| **C** — inline double-quoted string with per-character escaping | rejected: hand-rolled escaping of backticks, `$`, `\` and newlines is exactly the corruption P3 exists to prevent |

**Chosen: A.** `gh project item-create` and `gh project item-edit` expose **no `--body-file`** (E3, E4), so
the body must arrive as an argv element either way; A gets it there with the smallest surface and no
artifact. B's advantage is real and is recorded, and B is rejected on the second-store-confusion ground
rather than on mechanics.

**The obligations this slice states (transport-independent), with the heredoc as the shell-only
realization `0047_05` owns:**

- the composed body SHALL arrive at `gh` as **exactly one argument**, byte-identical to the composed value
  except for trailing newlines, which the store does not carry (`description` is read with trailing blank
  lines trimmed);
- line endings SHALL be **LF only** — a `\r` surviving into the body corrupts nothing at the sentinel
  lines, whose leading/trailing whitespace the read ignores, but it **does** persist into `description`
  prose and into the JSON fence's contents, and it accumulates on every re-write;
- **no shell expansion** SHALL be applied to any byte of the body — command substitution, parameter
  expansion, backslash processing and glob expansion all disabled;
- the delimiter SHALL be a **nonce**, its absence from the body SHALL be **verified before dispatch**, and
  a collision SHALL **refuse before dispatching** rather than truncate;
- the same obligations bind W1's `--body` and W2's `--body` identically — the create and the edit differ
  in nothing here.

### D4 — how W3 gets from a selected option **name** to an option **id**

`gh project item-edit --single-select-option-id` takes an **id** (E4); `ptp-backlog-write`'s existing
selection rule produces a **name**. The rule is kept **verbatim** and one resolution step is appended:

> After the existing rule selects a name, the option **id** is the `id` of the entry in `field-list`'s
> `options[]` whose `name` **normalizes** to the selected name — the same normalization (trimmed,
> case-insensitive) the read and the selection already use.

- The zero-match and ambiguous-match **refusal is untouched**: it is evaluated **over names, on the
  pre-dispatch snapshot, before W1**, exactly where it already sits, so no ordering concept moves.
- One new fail-closed leaf: an option that matches by name but for which the field-list read published
  **no id** is a transport defect → **refuse before W1**, naming the option and the missing id. It is
  rare, it is not the ambiguity refusal, and it must not be reported as one.
- Everything about board **option order, position and colour** stays unread. The id is a *consequence* of
  the selected name, never an alternative selection key.

### D5 — the per-content-type premise, re-grounded

`ptp-backlog-write`'s premise 2 currently reads title/body writability off three abstract rows. Under `gh`
it becomes a table of facts:

| Content type | Title/body write path | `Status` write path |
|---|---|---|
| **DraftIssue** | `gh project item-edit --id <DI_…> [--title] [--body]` — one mutation, both flags, **no `--project-id`** (E4, E5) | the field-value route |
| **Issue** | **none in-board.** The route refuses a non-`DI_` id by explicit prefix check (E5b) | the field-value route — **works** (E6: no `DI_` check) |
| **PullRequest** | **none in-board**, same reason | the field-value route — **works** |

Two things follow, and the second is a genuine refinement of the existing contract rather than a restatement:

1. **The refusal survives** for issue- and PR-backed entries, with a concrete missing mutation to name.
   `gh issue edit --body` / `gh pr edit --body` are **rejected, not overlooked**: they write a real
   repository issue or pull request **outside the board**, they need repository coordinates the board read
   does not publish, and they realize precisely the blast radius premise 2 flags. Not taking that path is
   the decision; the refusal is its consequence.
2. **The refusal is per *carrier*, not per entry.** The `Status` route has no `DI_` check, so an
   issue-backed entry is **status-writable and body-unwritable**. So the refusal fires **iff the operation
   plans a row on the title or body carrier**. Concretely: `/ptp:backlog-edit`'s pure status transitions
   still work on such an entry; its `title`/`description`/`notes` edits refuse; **every settling edit
   refuses**, because the mandatory `runBaseline` clear is a body row; and the runner **never takes** such
   an entry, because WRITE 0 writes `runBaseline` (body) with `status`. That last consequence is already
   the contract's *"the runner does not take it"* — now with a reason.

### D6 — W1's node-id capture and the fail-closed boundary

`gh project item-create … --format json` emits `{"id": "PVTI_…", "title", "body", "type": "DraftIssue"}`
(E3, E7). The capture rule:

- **exit 0** + parseable JSON + **non-empty `.id`** → the node id is **captured**, every `unidentified`
  journal row is **rebound**, and the report says they were rebound;
- an exit code `0047_05` classifies as **unambiguously pre-application** (connection refused, DNS failure,
  a rate-limit response that performed no mutation) → the existing `failed` row, **no scan**;
- **anything else** — a non-zero exit that is not unambiguously pre-application, a timeout, a killed
  process, unparseable stdout, valid JSON with no `.id` — is an **ambiguous W1** → the **board scan**.

The last clause is the important one and it is deliberately broad: a create that landed and whose response
was lost is indistinguishable from one that never landed, and `gh` exiting non-zero after the mutation
succeeded is an ordinary way to get there. `unresolved-create` exists for exactly this, and **retrying is
forbidden** — a retried create that in fact landed yields a second card.

### D7 — the board scan under `gh`, and the `--limit 30` trap

The scan is `gh project item-list --owner <owner> <number> --format json` with an **explicit `--limit`**,
compared against the snapshot's pre-existing match set, exactly as the contract already specifies.

The transport adds **one** obligation, and it is load-bearing:

> A scan may yield the **`failed`** row **only** when it **enumerated every item**, established by
> `length(.items) == .totalCount` from the same response (E8). A scan run at the **default `--limit 30`**
> on a board holding more than 30 items is an **incomplete** enumeration and SHALL yield
> **`unresolved-create`**, never `failed`.

This is the existing rule — *"Only a scan that enumerated every item in the project may yield the `failed`
row"* — given a concrete, checkable test, plus the concrete way to violate it. A false `failed` reports
"nothing on the board", which invites the re-run the contract forbids and the second card it would create.

### D8 — the writer-command rewiring

Minimal and uniform. In each of `commands/backlog-add.md`, `backlog-edit.md`, `backlog-run.md`,
`backlog-continue.md`:

- the refusal ground currently citing **`ptp-github-projects-mcp`'s `read-only` / `unavailable` preflight
  verdicts** cites **`0047_05`'s gh preflight** and its verdicts instead — same verdict names, new owner;
- the **content-type** ground is re-worded onto the DraftIssue/Issue/PullRequest table of D5, and scoped
  **to an operation that plans a title or body row**;
- everything stays **inside the single existing refusal contract** — the heading is not duplicated, no
  second refusal paragraph is added, and `0047_02`'s one-refusal-per-command rule is asserted by a
  `grep -c` check;
- `/ptp:backlog-add` additionally states that its creation is **two dispatches** (create, then commit) and
  that the node id arrives **with** the item;
- `/ptp:backlog-run` states that **WRITE 0's `runBaseline` write-back** and WRITE 1/WRITE 2's body writes
  ride the co-dispatched title/body route, so a non-draft entry is not taken;
- `/ptp:backlog-continue` states the same of the **resume write**;
- `README.md` states the write surface plainly: **`gh` restores creation and body/title updates on
  draft-issue entries; an issue- or PR-backed entry is status-writable only.**

---

## 6. Design

### 6.1 The concrete W1/W2/W3

| Stage | `gh` invocation | Notes |
|---|---|---|
| **W1 — existence** | `gh project item-create <number> --owner <owner> --title <title> --body <body> --format json` | one dispatch carrying **two carriers**; capture `.id` (the `PVTI_` node id) per D6; `--title` is required by `gh`, which agrees with the schema's non-empty `title` |
| **W2 — payload, title/body carriers** | `gh project item-edit --id <DI_…> --title <title> --body <body> --format json` | **draft-issue entries only** (D5); `--id` is the **content** id from the compose read (D1); **no `--project-id`**; **one** dispatch for both carriers (D2) |
| **W2 — payload, other carriers** | *(none in v1)* | the mapping puts every non-`status` field on title or body; a future custom field would land here |
| **W3 — commit** | `gh project item-edit --id <PVTI_…> --project-id <PVT_…> --field-id <PVTSSF_…> --single-select-option-id <opt-id> --format json` | `--id` is the **item** id (E6: no `DI_` check on this route); the option id resolves from the selected **name** per D4; `--project-id` and `--field-id` come from `0047_06`'s read, named **by role** |

**Nothing about the stage set changes.** Three stages, `status` last, the same disjointness claim, the same
"every mapped field with a writable carrier exactly once" partition, the same deleted identity stage.

### 6.2 The compose read, restated for this transport

For the **title/body** carriers the compose read is one read of the item's content returning
`__typename`, `title`, `body` and — for a `DraftIssue` — the content `id`. It serves three purposes at
once and is still **not a third check**:

- it supplies the **carrier contents** the composed write must carry through verbatim;
- it supplies the **`DI_` dispatch coordinate** (D1);
- it supplies the **`__typename`** on which the per-content-type refusal (D5) is decided **immediately
  before dispatch**, catching a draft-to-issue conversion the snapshot could not see.

Its existing failure path is inherited **verbatim**: a compose read that cannot be completed halts the
operation **before** that carrier's dispatch, every non-`skipped-identical` row of the joint dispatch is
`not-dispatched`, the report names **the carrier whose compose read could not be completed** rather than a
difference, and the verdict is `refused` where nothing had been dispatched and `uncommitted-partial`
otherwise.

### 6.3 What becomes reachable again

| Construct | Under MCP (`0047_04`) | Under `gh` (this slice) |
|---|---|---|
| W1 | unreachable — no create affordance | **reachable** — `item-create` |
| journal `entry = unidentified` | unreachable | **reachable** — every row of a creating operation at build time, rebound at capture |
| board scan | unreachable | **reachable** — `item-list` with the completeness test (D7) |
| `unresolved-create` | unreachable | **reachable** — ambiguous create + a scan that finds ≥2 new matches or cannot complete |
| orphan repair | unreachable | **reachable** — W1 landed, W3 did not |
| `committed-partial` | unreachable | **still unreachable** — the backstop refusal is untouched |

The six outcomes and six terminal verdicts are **unchanged in number, name and meaning**. The contract's
`committed-partial`-style *derivation* framing is reused for the one construct that stays unreachable, and
the artifacts state the direction of the flip in place so a reader of `0047_04` is not misled.

### 6.4 Error handling

- **Partial write.** Unchanged: fail-stop at the first `failed` or `unresolved` row, no compensating
  writes, full journal reported, `uncommitted-partial` or `uncommitted-partial (orphan item)`.
- **Body fence corruption.** Prevented before dispatch by D3's obligations; the delimiter-collision check
  refuses rather than truncating. A body that arrives corrupt is a **read-side** `malformed-entry` on
  `description` on the next read, which the existing malformed-body table already handles, and the write
  path adds no repair.
- **Option-name ambiguity.** Unchanged refusal, before W1, on the snapshot. D4's id resolution adds one
  fail-closed leaf (name matched, id absent).
- **Orphaned create.** Unchanged repair — set `Status` to `backlog`, or `/ptp:backlog-edit` against the
  node id — and the payload-restore step stays **vacuous** because `item-create` carries title and body.
- **Non-draft entry.** Per-carrier refusal (D5), naming the content type, the carrier, the fields riding
  it, and the missing in-board mutation; `Status`-only operations proceed.
- **Missing token scope.** E2's live state: `read:project` absent → `0047_05`'s preflight verdict is not
  `ready`, so every writer refuses inside its single refusal contract **before** the branch guard, per
  `0047_02`. `gh auth refresh` is a **user action ptp never performs**.
- **Which account writes.** `gh` writes as the **active** account (E1: `git37` active, `AlmogMaayan` not).
  The write path's report SHALL name the actor of every dispatch, so a card created under the wrong
  identity is legible immediately. Resolving or switching accounts is `0047_05`'s preflight surface, not
  this slice's.

### 6.5 Test plan

Everything in this change is prose — a skill contract, four command files, a README section and four spec
deltas — so verification is **assertion over the shipped text**, in the shape this repository already uses:

1. `npx -y openspec validate 0047_07_backlog-gh-write-path --strict` passes.
2. `grep -c` on each of the four command files' refusal heading returns exactly `1` (`0047_02`'s rule).
3. `skills/ptp-backlog-write/SKILL.md` names all three stages with a concrete `gh` invocation, and the
   file contains **no** surviving reference to a retired MCP tool name.
4. The `DI_` / `PVTI_` split is stated once and correctly: no artifact calls the `DI_` id an entry
   identity, and no artifact passes a `PVTI_` id to the `--title`/`--body` route.
5. The journal still enumerates **six** outcomes and **six** terminal verdicts; the four reachability
   flips of §6.3 are each stated as **reachable**, and `committed-partial` alone stays derived-unreachable.
6. The status-option selection rule's text is unchanged in substance and its zero/ambiguous refusal still
   fires **before W1** on the snapshot.
7. The scan's completeness test (`length(.items) == .totalCount`) and the `--limit 30` hazard both appear.
8. `README.md` states the restored write surface and the per-content-type limit.

### 6.6 Rollback

Every artifact is prose in this repository; the change is `git revert`-restorable in one commit. No board,
no entry, no node id and no configuration value is altered by shipping or by reverting it — the store is
untouched by a documentation change, and no migration exists to undo.

---

## 7. Non-goals

- The read protocol, the carrier mapping, the handle table, the ready-set scope — `0047_06`.
- The preflight, the configuration surface and the shell-invocation contract — `0047_05`.
- `0047_02`'s gate ordering and its one-refusal-per-command rule — consumed, never amended.
- Any board-setup migration or new custom field; the required-carrier floor stays at one.
- Any executable code. This slice ships prose.

---

## 8. Self-review

- **Placeholders:** none — every invocation, flag and JSON key is quoted from evidence in §2.
- **Internal consistency:** D2 (one dispatch for two carriers) and §6.1's W2 row agree; D5's per-carrier
  scoping and §6.4's non-draft row agree; D6's ambiguity boundary and D7's completeness test agree on
  which branch yields `failed`.
- **Scope:** one slice — one skill, four commands, one README section, four spec deltas.
- **Ambiguity:** the two readings of "restore" are disambiguated in §1 and A5; "the id" is always
  qualified as `PVTI_` (item / entry identity), `DI_` (draft content / dispatch coordinate) or `PVT_`
  (project), never bare.
