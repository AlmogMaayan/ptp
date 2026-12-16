# Proposal — `0047_06_backlog-gh-read-path`

## Why

Slice `0047_05` establishes that the `gh` CLI is reachable, authenticated, and scoped — and establishes
nothing about whether the data `ptp-backlog`'s ten-field entry model depends on actually comes back from
it. `ptp-backlog`'s READ protocol steps 2 / 2b / 3 are still written against a designed transport: they
name no invocation, no argument, and no JSON path. Bound to `gh` as written, three things go wrong
silently. `gh project item-list` defaults to **30** items and exits **0** on a short read, so a
41-entry backlog reads as a 30-entry one. It returns neither board stamp, so `createdAt` — the canonical
`epics` order, the ready-set order, **and** the problem sort key — is `null` on every entry and the
backlog's declared FIFO degrades into an arbitrary node-id tie-break that looks correct. And it returns
no archived items at all, so `archiveReachable` would bind `false`, degraded scope would hold on every
invocation, the ready set would be withheld on every invocation, and `/ptp:backlog-run` could never take
an epic. None of the three produces an error; all three produce a plausible-looking wrong answer.

## What Changes

- **BREAKING** `ptp-backlog`'s READ steps 2 / 2b / 3 are rewritten onto **four concrete `gh`
  invocations**: `gh project view --format json` (title, URL, `shortDescription`, `readme`, project node
  id, and the two `totalCount`s that size the next two reads); `gh project field-list --format json` (the
  `Status` field's node id, its type, and its single-select option **ids and names**);
  `gh project item-list --format json` (entries); and one `gh api graphql` read (the two board stamps,
  the archive flag, and the archived tier) — that fourth read being **one query shape rather than
  necessarily one call**, re-issued per cursor round until both of its aliased connections are exhausted.
- **BREAKING** Both list reads **SHALL pass an explicit `--limit`** and reconcile the returned row count
  against the response's own `totalCount`. gh's default of 30 is never relied on; an unreconciled short
  read is the `unreachable-store` outcome, never a short board.
- **BREAKING** `archiveReachable` binds **`true`** under this transport. This slice **performs** the
  upward correction `0047_05` bound at `false` and reserved to this slice by name — a single edit to that
  contract's one archive-reachability section, moving the value, its evidence, its reserved-correction
  marking, and its stated consequence together, and touching **no** consumer. Degraded scope therefore
  does **not** hold, the ready set is **un-withheld**, and `/ptp:backlog-run` is startable again.
  `skills/ptp-backlog-run/SKILL.md`'s withheld-ready-set refusal is rewritten from a standing state to a
  conditional one.
- **BREAKING** The handle table becomes `nodeId → { contentType, isArchived, draftIssueId }`. The MCP
  path's node-id-versus-numeric split **dissolves** — `gh project item-list`'s `.items[].id` is the
  `ProjectV2Item` node id **and** the string `gh project item-edit --id` accepts — so `itemId` is
  **removed**. A **`draftIssueId`** cell is added, because `gh project item-edit --title` / `--body`
  refuse any `--id` not prefixed `DI_`.
- **BREAKING** A new fatal condition: a board field whose `camelCase(name)` collides with gh's own
  reserved keys `id` or `content`, or with `Status`'s key, is `malformed-file` naming both — gh writes
  `id` and `content` **before** its field loop, so such a field silently overwrites an entry's identity or
  its whole content object.
- A board carrying **more than 100 fields in total** — built-in and custom alike, which is exactly what
  `.fields.totalCount` counts — is `unparseable-file`, fatal: `gh project item-list` resolves field keys
  from at most the first 100 fields, so `Status` can fall outside the map and every entry silently loses
  its status. The ceiling is **not** custom-fields-only; a board's built-in fields consume part of the
  same budget.
- An item row whose `content` is `null` is `unparseable-file`, fatal, naming the item and the likely cause.
- The item **body is reachable** on `DraftIssue`, `Issue`, and `PullRequest` alike, so `description`,
  `changeEpics`, `attributionWarnings`, `runBaseline`, and `notes` are all restored. **No board-wide
  body-unreachable mask is introduced**, and the existing unavailable mask keeps its single existing
  cause.
- The project **URL** and **readme** are reachable, so the URL renders from the payload (still never
  composed) and the version marker's `readme` fallback limb is live.
- The `Status` type discriminator is the literal **`ProjectV2SingleSelectField`**; `SINGLE_SELECT` never
  occurs in this JSON.
- Spec deltas land in `backlog`, `backlog-github-projects`, `backlog-run`, and — carrying the
  `archiveReachable` upward correction alone — `github-projects-gh`, the capability `0047_05` adds.

## Context

`skills/ptp-backlog/SKILL.md` maps ten entry-model slots onto five board carriers — the `Status`
single-select, the item's title, the item's body (whose prose is `description` and whose sentinel-fenced
block carries four more slots), and the two board stamps — and its READ protocol fetches the project,
then "every item page to cursor exhaustion", then maps the carriers. Nothing in it names a call.
`skills/ptp-github-projects-mcp/SKILL.md` named eight MCP tools that no live server exposes, which
`openspec/changes/0047_01_backlog-projects-tool-shape-mismatch/analysis.md` diagnosed and slice
`0047_05_backlog-gh-cli-transport` is retiring in favour of the `gh` CLI.

This slice binds the read half of that switch against **evidence**: `gh --version` (2.89.0), the
installed binary's `--help` output, `cli/cli` at tag `v2.89.0` — `Project.ExportData`,
`ProjectField.ExportData`, `SingleSelectFieldOptions.ExportData`, `ProjectItem.ExportData`,
`serializeProjectWithItems`, `camelCase`, `LimitDefault = 30`, `LimitMax = 100`, and `item_edit.go`'s
`DI_` prefix check — and GitHub's live GraphQL schema, whose `ProjectV2.items` carries
`archivedStates` with `defaultValue` `[NOT_ARCHIVED]`, the description *"Defaults to only returning items
that are not archived"*, and the enum `{ARCHIVED, NOT_ARCHIVED}`. `queries.go` at that tag contains
**zero** occurrences of `archivedStates`, `isArchived`, `createdAt`, or `updatedAt` — so both residual
gaps are gh's selection set, not the API's, and both are recoverable by `gh api graphql` under the same
binary and the same credentials.

Almost every answer the superseded MCP read-path plan bound **inverts** here: the body is reachable, the
URL is reachable, the readme is reachable, the archived tier is reachable, and identity is one value
rather than two. What does not invert is the vocabulary — `unparseable-file`, `unsupported-version`,
`malformed-file`, `malformed-entry` remain the whole of it, and `unreachable-store` remains not-a-code.
The **four** edited files are `skills/ptp-backlog/SKILL.md`, `commands/backlog.md`,
`skills/ptp-backlog-run/SKILL.md`, and — for the single archive-reachability binding line and nothing
else — `skills/ptp-github-projects-gh/SKILL.md`, the transport contract `0047_05` creates.

*Part of epic 0047's GitHub Projects backlog transport switch to the `gh` CLI, sliced as
`0047_02_backlog-config-gate-enforcement`, `0047_05_backlog-gh-cli-transport`,
`0047_06_backlog-gh-read-path`, `0047_07_backlog-gh-write-path`. This slice depends on
`0047_02_backlog-config-gate-enforcement` and `0047_05_backlog-gh-cli-transport`; slice
`0047_07_backlog-gh-write-path` depends on it. It supersedes the MCP-shaped read-path plan preserved at
`openspec/superseded/0047_03_backlog-read-path-transport-fit/`.*

## Goals

1. The READ protocol names the exact `gh` invocations, their arguments, their order, and the JSON path
   every entry-model slot is read from.
2. No read can silently truncate: both list reads pass an explicit `--limit` and reconcile against
   `totalCount`, and an unreconciled shortfall is the `unreachable-store` outcome.
3. `createdAt` is reachable, so the canonical order, the ready-set order, and the problem sort key rest on
   the key the contract says they rest on.
4. `archiveReachable` binds `true` **on evidence**, degraded scope lifts, the ready set is un-withheld,
   and `/ptp:backlog-run` is startable — with the never-infer-from-a-result-set prohibition intact.
5. Every hazard gh's serializer introduces — the camelCase key collision, the 100-field ceiling, the
   `content: null` row — lands on an **existing** problem code, fatally and before any silent
   overwrite can reach the entry model.
6. `0047_07` inherits an unambiguous identity, handle table, and field/option-id story, and inherits **no**
   body-preservation blocker.

## Non-goals

- **Every write, journal, transition, and writer refusal** — slice `0047_07_backlog-gh-write-path`. This
  slice states what that slice inherits under **Impact** and designs none of it.
- **The preflight, the configuration surface, and the shell-invocation contract** — slice
  `0047_05_backlog-gh-cli-transport`. Its four preflight stages, its three verdicts, its record shape, and
  its rules for argument construction, quoting, exit codes, stderr and `--format json` parsing are
  consumed here and restated nowhere. **One carve-out, and only one:** the `archiveReachable` upward
  correction under *What Changes*, which `0047_05` reserves to this slice by name and which is confined to
  that contract's single archive-reachability section. Nothing else in that file is edited, no stage,
  verdict, or record field is added, moved, or renamed, and no other slice's file is touched.
- **The configuration-completeness gate and board-identity provenance** — slice
  `0047_02_backlog-config-gate-enforcement`. READ step 0 is untouched.
- **The entry model.** No field is added, removed, retyped, or re-required.
- **The status enum.** The seven values, their canonical order, and the resolved option table's matching
  semantics are untouched.
- **The four problem codes.** No fifth code, no new verdict, no new outcome; `unreachable-store` remains
  not-a-code.
- **The ready-set predicate.** It remains a single equality on `status`, gains no disjunct, and is not
  redefined to exclude archived entries.
- **`README.md` and any board-setup change.** Nothing a user has done to their board becomes wrong.

## Alternatives considered

**A. Porcelain-only — three `gh project` reads, no `gh api graphql`, `archiveReachable` left `false`
and both board stamps left absent.** *Risk:* **highest, and permanent.** With `createdAt` `null` on every
entry the canonical order collapses onto its node-id tie-break, so the backlog's declared FIFO becomes an
arbitrary-but-stable order that renders correctly and orders wrongly — the quietest possible failure. With
`archiveReachable: false` degraded scope holds on every invocation, the ready set is withheld on every
invocation, and `/ptp:backlog-run` refuses at its first recomputation and never takes an epic. *Effort:*
lowest — three calls, no join. *Reversibility:* high — one supplement restores everything. *Blast radius:*
the runner, plus every ordering claim in `ptp-backlog`. **Rejected.** It reproduces the superseded MCP
plan's dead end for no reason other than declining to issue a query the same binary already supports under
the same credentials, and it loses the *sort key* where that plan lost only the body. It is stated here
explicitly so it is visibly rejected rather than defaulted into by an implementer who reads only the
porcelain's `--help`.

**B. GraphQL-only — one hand-written `gh api graphql` read for the project, the fields, and the items,
dropping the three porcelain reads.** *Risk:* moderate. *Effort:* highest — ptp would hand-roll the
fragment set for **eleven** `ProjectV2ItemField*Value` variants and re-implement gh's
`projectFieldValueData` in prose. *Reversibility:* good. *Blast radius:* the whole read. **Rejected, and
recorded as a named future seam.** It is genuinely attractive — one call, one consistent snapshot, no
join, and no camelCase flattening and therefore no collision hazard at all. It loses on ownership: the
porcelain's JSON is gh's documented, versioned output contract, while a hand-written query is ptp's own
against a schema it does not control. Keeping the supplement **narrow** — four scalars per item plus one
archived-only selection — holds ptp's schema-drift exposure to the smallest surface that closes both gaps.

**C. Supplement the stamps and the archive flag but not the archived items' content.** *Risk:* moderate
and self-defeating. *Effort:* slightly lower. *Reversibility:* high. *Blast radius:* the ready set.
**Rejected.** It would bind `archiveReachable: true` and change nothing: an archived item would enter
`epics` with stamps but **no `title` and no `status`**, raising two `malformed-entry` problems, which are
structural, which withholds the ready set anyway — the same outcome by a longer road. The second aliased
connection is what makes the un-withholding real rather than nominal.

**D. Mask the five body-carried slots anyway, carrying the superseded plan's `body-unreachable` cause
forward for safety.** *Risk:* low technically, high in what users would believe. *Effort:* zero — it is
already written. *Reversibility:* high. *Blast radius:* every consumer of the mask. **Rejected.** The body
is demonstrably returned on all three content types (`DraftIssue.ExportData`, `Issue.ExportData`,
`PullRequest.ExportData` each emit `body`). A mask asserting unavailability over data that is in hand is a
false negative in the opposite direction, and it would leave `/ptp:backlog-continue` permanently
un-recommendable.

**E. Refuse a board with more than 100 fields as `malformed-file` rather than
`unparseable-file`.** *Risk:* low. *Effort:* identical. *Reversibility:* high. *Blast radius:* one problem
row's code. **Rejected** on definitional grounds: `malformed-file`'s conditions are a missing, mistyped,
or name-colliding **required carrier** and a bad version marker, and a 101st unrelated field is
none of those. `unparseable-file` is defined as *the board was obtained and its content could not be
turned into the in-memory document — a field response of an unexpected shape, an item payload not
interpretable at all*, and an item payload whose field keys cannot be resolved is exactly that.

**The chosen approach** — porcelain for the bulk, one narrow `gh api graphql` supplement for the residue —
wins because every entry-model slot becomes reachable, `archiveReachable` binds `true` on evidence rather
than on hope, every gh-introduced hazard lands on an existing code fatally and early, and gh keeps
ownership of the field-value serialization that is the hardest part to re-implement.

## Design

Full detail, with the quoted evidence, in `design.md`. Summary:

**Four reads, in execution order** (`design.md` §3). **R1** `gh project view <number> --owner <login>
--format json` → `.title`, `.url`, `.shortDescription`, `.readme`, `.id` (the project node id),
`.owner.type`, and `.items.totalCount` / `.fields.totalCount`, which **size** the next two reads. **R2**
`gh project field-list … --limit <max(fields.totalCount,1)>` → the `Status` field's `.id`, its
`.type == "ProjectV2SingleSelectField"`, and its `.options[]` as `{id, name}` in board order; every
**carrier** `malformed-file` decision — presence, type, and both collision rules — is taken here,
**before any item call**. (The version-marker `malformed-file` is not a carrier decision and stays where
`ptp-backlog` already puts it, at the version gate.) **R3** `gh project item-list … --limit
<max(items.totalCount,1)>`, no `--query` ever → one row per non-archived item. **R4** one `gh api
graphql` **query** carrying **two aliased item connections** — `all: items(archivedStates:[ARCHIVED,
NOT_ARCHIVED]) { nodes { id isArchived createdAt updatedAt } }` and `archived:
items(archivedStates:[ARCHIVED]) { nodes { id content{…} fieldValues{…} } }` — one query shape rather
than two, re-issued once per page round with each alias advancing on its own cursor. The READ block's step **labels** `2` / `2b` / `3` are not renumbered; other prose cites them by
name.

**The JSON → entry-model mapping** (`design.md` §4). `id` ← `.items[].id`; `title` ← `content.title`;
`description` and the four block keys ← `content.body`; `status` ← the item object's
`camelCase(<Status field name>)` key, carrying the option **name**; `createdAt` / `updatedAt` ← **R4**'s
roster. All ten slots are reachable, so **no board-wide mask is introduced** and the existing unavailable
mask keeps its single existing cause — an entry whose sentinel block did not parse.

**The camelCase flattening and its collision** (`design.md` §5). `serializeProjectWithItems` writes
`o["id"]` and `o["content"]` and *then* loops `o[camelCase(fieldName)] = value` with no collision check,
and `camelCase` lowercases only the first **byte** (`strings.ToLower(s[0:1]) + s[1:]`) — every name the
rule turns on is ASCII, where byte and rune coincide. A field named `Id` therefore silently replaces an entry's
identity; one named `Content` replaces its title and body together; one sharing `Status`'s key replaces
its status. All three are **`malformed-file`, fatal, naming both**; two ordinary fields sharing a key that
is neither reserved nor `Status`'s is explicitly **not** a defect, ptp reading neither. The fatal rows take
precedence: a shared key that *is* `id` or `content` is fatal however many fields share it. Detection is a pure function of R2's field list.
Separately, `ProjectItems` requests `fields(first: 100)` and paginates items only, so a board with more
than 100 fields in total can leave `Status` unmapped and every entry statusless — `unparseable-file`, fatal,
decided from R2's `.totalCount`.

**The `--limit` / `totalCount` reconciliation** (`design.md` §6). `LimitDefault = 30`,
`paginateAttributes` stops at the limit, and the command exits **0** — so a short read is
indistinguishable from a small board except by `totalCount`. Both list reads therefore pass an explicit
`--limit` sized from R1, compare their row count to their own returned `totalCount`, re-issue **once** at
that count on a shortfall, and treat a second shortfall as `unreachable-store` under the existing *the
paged fetch did not complete* condition. `max(count, 1)` is used because gh rewrites `--limit 0` to 30.

**The `gh api graphql` supplement and the join** (`design.md` §7). The roster is joined onto the content
rows by item node id. A roster row with no content row is skipped; a content row with no roster row reads
`createdAt` / `updatedAt` as `null` — already not a defect — and therefore orders **last**, so a card
raced mid-read can never head the ready set; an id in both R3 and `archived` resolves to the `archived`
row. `isArchived` comes from the roster where one exists and by construction of the source connection
otherwise, never from counting archived rows.

**Identity, handles, and the two project-payload restorations** (`design.md` §8–§9). One id serves as both
identity and address, so the handle table loses `itemId` and gains `draftIssueId`. The URL renders from
`.url` and is still never composed; the version gate's `readme` limb is live and the assumed-version
rendering returns to `1 (assumed — no version marker on the board)`.

## Risks & edge cases

| Case | Handling |
|---|---|
| **Empty board** | `--format json` returns through the exporter before gh's no-results error, so an empty board yields `{"items":[],"totalCount":0}` at exit 0; "no entries yet" stays reachable only from a successfully-read board with the required field and no items |
| **Pagination — `--limit` omitted** | non-conformant. gh reads 30 and exits 0; the protocol states the flag and the reconciliation |
| **Pagination — shortfall after one re-issue** | `unreachable-store`, under *the paged fetch did not complete* — never a short board |
| **Pagination — `--limit 0`** | never issued; `max(count, 1)`, because gh rewrites 0 to 30 |
| **Pagination — the graphql supplement** | each alias pages on its own cursor to `hasNextPage: false` and reconciles against the **lowest** `totalCount` it observed across its rounds; an incomplete loop is `unreachable-store` |
| **Pagination — a `totalCount` that moves mid-traversal** | not a defect and no problem code — the same live-board race the join tolerates; the lowest-observed floor absorbs drift in either direction, so neither an added nor a removed card manufactures a shortfall |
| **Field absent — no `Status` field** | `malformed-file`, fatal, decided at R2 before any item call |
| **Field absent — `Status` present, wrong type** | `malformed-file`, fatal; the literal compared is `ProjectV2SingleSelectField` |
| **Field absent — `Status` with zero options** | the `options` key is omitted under gh's omitempty emulation; **not** a defect; every status is named by the existing missing-status-option advisory |
| **Collision — a field named `Id` or `Content`** | `malformed-file`, fatal, naming the field and the reserved key it overwrites |
| **Collision — two fields sharing `Status`'s camelCase key** | `malformed-file`, fatal, naming both |
| **Collision — two ordinary fields sharing a key that is neither reserved nor `Status`'s** | **not a defect**; ptp reads neither, and refusing would be a lockout over fields it never looks at. A shared key that *is* `id` or `content` is the fatal row above, not this one |
| **Collision — more than 100 fields in total** | `unparseable-file`, fatal, decided at R2 |
| **Archived — an archived item** | an ordinary entry, in `epics` and in the canonical order, flagged board-archived in the scope note; content and status come from the `archived` alias |
| **Archived — reachability** | consumed from the preflight record; `true` under this transport; **never** inferred from how many archived rows came back |
| **Archived — a card archived between R3 and R4** | returned by both; the `archived` row wins as the later observation |
| **Race — a card created mid-read** | either skipped (roster-only) or produced with `null` stamps and ordered **last**; it can never head the ready set |
| **`content: null`** | `unparseable-file`, fatal, naming the item and the likely cause — a token that cannot see the content's repository |
| **A stamp that will not normalize** | unchanged — `malformed-entry` on that field, never coerced |
| **A future gh that returns stamps in `item-list`** | the roster alias becomes redundant and the join degenerates; **no contract edit is forced**, the mapping naming its source per field |

## Impact

**Affected spec capabilities.**

- `openspec/specs/backlog/spec.md` — *The backlog entry model is a versioned document read tolerantly from
  the store* (its `id`-by-construction claim) and *The entry identifier is the board item's own node id*
  (the identity-equals-address binding).
- `openspec/specs/backlog-github-projects/spec.md` — *The backlog store is read whole and read-only* (the
  four reads and the `--limit` reconciliation), *The ten entry fields map to five board carriers* (the JSON
  sources), *Exactly one custom field must pre-exist…* (the type literal, the camelCase collision, the
  100-field ceiling), *The read returns the document and the board handles as separate results* (the handle
  table's new shape), *Board-shaped defects are reported through the fixed problem codes with no new code*
  (`content: null`), *The version marker gates reads and writes…* (both limbs live), *Unreachable archived
  items degrade scope without manufacturing defects* (a per-transport fact, `true` here), and
  *`/ptp:backlog` renders a Projects-backed backlog…* (the URL from the payload).
- `openspec/specs/backlog-run/spec.md` — *The ready set is recomputed after every epic* (the withheld
  ready set as a conditional rather than standing state).
- `openspec/specs/github-projects-gh/spec.md` — the capability `0047_05` adds. *The preflight establishes
  whether the transport can see archived board items* is `MODIFIED` to bind the established value **`true`**
  and to require that the archived tier come back **whole**. This is the upward correction `0047_05`
  reserved to this slice by name; the requirement header matches `0047_05`'s byte-for-byte, the three
  absolutes carry over unweakened, and no consumer is edited. Because the capability does not exist in
  `openspec/specs/` until `0047_05` archives, this delta requires `0047_05` to be **archived first** —
  which the epic's story order already gives.
- `openspec/specs/github-projects-mcp/spec.md` — **not touched.** It is `0047_05`'s to retire.

Two live requirements are **cited above as context but receive no delta**, their existing text already
being correct under this transport: *The version marker gates reads and writes and an absent marker reads
as v1* (both limbs simply become live) and *Board-shaped defects are reported through the fixed problem
codes with no new code* (the `content: null` rule lands as a new `ADDED` requirement rather than as an
edit to that one).

**Backwards compatibility.** Behaviorally breaking in the user's favour on every axis: `/ptp:backlog`
renders five entry slots that the MCP path could not reach, renders a real project URL, orders entries by
their real creation stamps, and shows a ready set instead of withholding one; `/ptp:backlog-run` starts
instead of refusing. The **three** new fatal conditions listed under *What Changes* — a board field whose
flattened key collides with gh's `id` or `content` key or with `Status`'s; a board carrying more than 100
fields in total; and an item row returned with no interpretable content — can each make a
previously-rendering board refuse, and each is a board on which the previous behavior would have been
**silently wrong**: a stolen identity or content object, a board-wide statusless read blamed on the cards,
or an entry asserting an empty body the read never obtained. Nothing about a user's board becomes wrong,
no setup step changes, no migration is required, and no stored data is affected.

**What slice `0047_07_backlog-gh-write-path` inherits** — stated unambiguously, because it is this
slice's output and that slice's input:

1. **The entry `id` is the address.** `gh project item-list`'s `.items[].id` is the `ProjectV2Item` node
   id and is exactly the string `gh project item-edit --id` takes for a field-value write. There is **no
   second identifier and no translation step**, and `0045_01`'s node-id identity rule stands unchanged.
2. **A draft-issue title or body write addresses the draft issue's own node id, not the entry `id`.**
   `item_edit.go` refuses any `--id` not prefixed `DI_` on that path. The read supplies that value from
   `content.id` as `handle.draftIssueId`, and `0047_07` may take it as a **hint** — its own compose read,
   taken immediately before the dispatch, stays **authoritative** for the coordinate, a snapshot-era
   coordinate going stale destructively. What this slice establishes for that path is the value's source
   and its `null` case (item 3), not the dispatch.
3. **`handle.draftIssueId` is `null` for `Issue` and `PullRequest` items**, which is the concrete shape of
   the content-type refusal the read path already installs: there is no `gh project item-edit` route to a
   non-draft item's title or body at all.
4. **The three write ids all come from this read**: `--field-id` from R2's `Status` field `.id`,
   `--project-id` from R1's project `.id`, and `--single-select-option-id` from R2's `.options[].id` for
   the option the resolved status row selects **by name**.
5. **The body is reachable, so the never-destroy-the-user's-text obligation is satisfiable.** The
   superseded plan's finding that a composing write could not preserve a body it never read does **not**
   transfer, and that refusal must not be carried forward.
6. **The handle table is a required input to every write** — it is the only source of `draftIssueId` and
   `contentType` — and it carries **no** `itemId`.

## Success criteria

Provable during review by reading the changed files, without running a Projects command:

1. `skills/ptp-backlog/SKILL.md`'s `READ:` block names `gh project view`, `gh project field-list`,
   `gh project item-list`, and `gh api graphql`; passes an explicit `--limit` to both list reads;
   reconciles each against its own `totalCount`; states that the field read precedes the item read; and
   states that the step labels are not renumbered.
2. The same file carries a flattening subsection binding the three fatal camelCase collisions, the
   not-a-defect fourth case, and the more-than-100-fields `unparseable-file` rule, and naming
   `ProjectV2SingleSelectField` as the type literal.
3. The same file's carrier mapping names `content.body` as the source of `description` and of the four
   block keys, and `rg -n "body-unreachable" skills/ commands/ openspec/specs/` returns nothing. The
   criterion is scoped to the **shipped contract paths** deliberately: this change's own planning
   artifacts name the string in order to reject it, as does the superseded plan they cite, so a
   repository-wide absence claim would be unsatisfiable by construction.
4. The same file's handle-table paragraph reads `nodeId → { contentType, isArchived, draftIssueId }`,
   states that identity and address are one value, and carries no `itemId` cell.
5. The same file's degraded-scope section states that reachability is a per-transport fact established
   from the preflight record, that this transport establishes it, and that the withholding therefore does
   not fire — while keeping the never-infer-from-a-result-set prohibition verbatim. And
   `skills/ptp-github-projects-gh/SKILL.md`'s one archive-reachability section binds the established value
   **`true`** on schema evidence, carries no surviving `false`-era sentence (no *withheld on every
   invocation*, no *may correct upward*), and keeps its three absolutes unweakened.
6. `commands/backlog.md` renders the project URL from the payload while still forbidding composition, and
   renders the assumed-version wording without a readme-unreachable qualifier.
7. `skills/ptp-backlog-run/SKILL.md`'s withheld-ready-set paragraph is conditional on the preflight record
   and keeps the never-clean-exhaustion rule.
8. `npx -y openspec validate 0047_06_backlog-gh-read-path --strict` passes.
9. `rg -n "unparseable-file|unsupported-version|malformed-file|malformed-entry" skills/ptp-backlog/SKILL.md`
   shows all four names still present, and the `### Problem codes` table — the one place a fifth would have
   to be declared — still carries exactly **four** code rows, that being the check that can actually
   establish closure where an alternation over four known names cannot. And
   `rg -n "mcp__" skills/ptp-backlog/SKILL.md commands/backlog.md skills/ptp-backlog-run/SKILL.md`
   returns nothing.
10. `git diff --name-only` lists exactly the four implementation files — `skills/ptp-backlog/SKILL.md`,
    `commands/backlog.md`, `skills/ptp-backlog-run/SKILL.md`, and
    `skills/ptp-github-projects-gh/SKILL.md` — and nothing else. The change folder does not appear:
    this repository gitignores `/openspec/`.

## Source

- `E:\git\AlmogMaayan\ptp\openspec\changes\0047_06_backlog-gh-read-path\brainstorm.md`
- `E:\git\AlmogMaayan\ptp\openspec\changes\0047_06_backlog-gh-read-path\design.md`
- `E:\git\AlmogMaayan\ptp\openspec\changes\0047_01_backlog-projects-tool-shape-mismatch\analysis.md`
  (the prior diagnostic; read, not modified)
- `E:\git\AlmogMaayan\ptp\openspec\superseded\0047_03_backlog-read-path-transport-fit\` (the superseded
  MCP-shaped read-path plan this change supersedes; read, not modified)
