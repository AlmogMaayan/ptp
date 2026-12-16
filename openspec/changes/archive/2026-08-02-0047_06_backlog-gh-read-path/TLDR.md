# TLDR — 0047_06_backlog-gh-read-path

> Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
> design.md / tasks.md / specs for the authoritative detail.

**In one sentence:** Bind the epic backlog's read protocol onto four concrete `gh` invocations — project,
fields, items, and one `gh api graphql` supplement — so every entry slot, the project URL and readme, the
board's creation stamps, and the archived tier all become reachable, the ready set stops being withheld,
and `/ptp:backlog-run` can start again.

## What changes

- **The read names its calls.** `gh project view` (title, URL, `shortDescription`, `readme`, the project
  node id, and the counts that size the next two reads), `gh project field-list` (the `Status` field's id,
  type, and option **ids and names**), `gh project item-list` (the entries), and one `gh api graphql` **query**
  for what the porcelain cannot reach — one query *shape*, not necessarily one *call*: a board whose
  either tier exceeds a page needs the same query re-issued with advanced cursors.
- **No more silent truncation.** `gh project item-list` defaults to **30** items and exits **0** on a short
  read. Both list reads now pass an explicit `--limit` and reconcile against the response's own
  `totalCount`; an unreconciled shortfall is a transport failure, never a short board.
- **The body is reachable**, on draft issues, issues and pull requests alike — so `description`,
  `changeEpics`, `attributionWarnings`, `runBaseline` and `notes` all come back. The MCP path's
  board-wide "body unreachable" mask is **not** carried forward.
- **Archived items are reachable**, via the GraphQL supplement's `archivedStates` filter — which the
  porcelain never passes and gh's own code never mentions. Degraded scope lifts, the ready set is
  produced, and the runner is startable.
- **The board's creation stamps are reachable.** Without them `createdAt` would be `null` on every entry
  and the backlog's FIFO order would silently degrade into an arbitrary node-id tie-break.
- **One id, not two.** `gh project item-list`'s `.items[].id` is both the entry's identity and the string
  `gh project item-edit --id` takes, so the MCP path's node-id-vs-numeric split dissolves and `itemId`
  leaves the handle table. A `draftIssueId` cell is added, because `gh` refuses a title/body write whose
  `--id` is not the draft issue's own `DI_…` id.
- **Three new fatal conditions.** Two are decided at the field read, **before any item is fetched**: a
  board field whose flattened key collides with gh's `id` or `content` keys or with `Status`'s (it would
  silently overwrite an entry's identity, its content, or its status), and a board with more than 100
  fields in total, built-in and custom alike (gh resolves item field keys from only the first 100). The
  third is necessarily decided **at the item read**, there being no item row before it: an item row gh
  returns with no interpretable content.

## Surface area

**Files**

- `skills/ptp-backlog/SKILL.md` — modified
- `commands/backlog.md` — modified
- `skills/ptp-backlog-run/SKILL.md` — modified
- `skills/ptp-github-projects-gh/SKILL.md` — modified (the archive-reachability binding line only; the
  file itself is `0047_05`'s to create)
- `openspec/changes/0047_06_backlog-gh-read-path/specs/backlog/spec.md` — added
- `openspec/changes/0047_06_backlog-gh-read-path/specs/backlog-github-projects/spec.md` — added
- `openspec/changes/0047_06_backlog-gh-read-path/specs/backlog-run/spec.md` — added
- `openspec/changes/0047_06_backlog-gh-read-path/specs/github-projects-gh/spec.md` — added

**Classes / components**

None — this repository ships prose contracts, not code.

**Methods / functions**

None — no executable is added or changed. The `gh` invocations the contract names
(`gh project view`, `gh project field-list`, `gh project item-list`, `gh api graphql`) are external
commands, not functions defined here.

**Models / data**

- The entry model's ten fields — **unchanged**; only where each is read from changes.
- The handle table — `nodeId → { contentType, isArchived, draftIssueId }`, replacing
  `nodeId → { itemId, contentType, isArchived }`.
- The read's returned option data — the `Status` field's node id plus its options as `{ id, name }` pairs,
  replacing names alone.
- The problem vocabulary — **unchanged** at four codes; three new conditions map onto existing ones.
