# TLDR — 0047_03_backlog-read-path-transport-fit

> Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
> design.md / tasks.md / specs for the authoritative detail.

**In one sentence:** An audit of the live GitHub Projects tool schemas shows the backlog read can only
get four of its ten entry fields — the item body and the archived tier are unreachable and the `Status`
field is never even requested — so this slice fixes the request that *is* fixable and routes every
unreachable value through the contract's existing "unavailable" machinery instead of letting the view
quietly claim things it never read.

## What changes

- **The read finally asks for `Status`.** The board's field list is fetched first and paged in full,
  the `Status` field's **id** is passed to the item fetch, and both reads page by cursor. Without this,
  the transport returns titles only and every entry looks like it has no status.
- **The item body is bound unreachable.** `description`, `changeEpics`, `attributionWarnings`,
  `runBaseline`, and `notes` show as **unavailable** on every entry — never as empty. This is reported
  once, as a transport limit, and never as "your cards are malformed".
- **Archived items are bound unreachable** (a generic `query` filter is not an include-archived
  switch). Consequence, stated plainly: the ready set is withheld on **every** invocation, so
  `/ptp:backlog` still lists entries but **`/ptp:backlog-run` can never start**. It refuses on its first
  recomputation and says so, rather than reporting the backlog exhausted.
- **Both item identifiers get distinct jobs.** The GraphQL node id stays the entry's identity and the
  copy-paste column; the **numeric** item id is the address every call actually takes. An item payload
  carrying neither is a fatal `unparseable-file` — the numeric id is never silently used as the identity.
- **Three false negatives are closed.** Staleness reports **undeterminable**, the change-links cell
  reports `unavailable`, and the next-command recommendation reports **not computed** — instead of "not
  stale", "0 links", and "nothing to continue".
- **The project URL renders `unavailable`** (and is never guessed), and the version marker's README
  fallback is inert, with the assumed-`1` line saying why.
- Nothing on anyone's board changes; no setup step changes; no migration.

## Surface area

**Files**
- `skills/ptp-backlog/SKILL.md` — modified — the read protocol, the mask's second cause, the handle
  bindings, the identity fail-closed rule, the version gate, degraded scope.
- `commands/backlog.md` — modified — header, scope note, stale flag, recommendation, mask rendering.
- `skills/ptp-backlog-run/SKILL.md` — modified — the withheld-ready-set refusal is the run's terminal
  state.
- `openspec/changes/0047_03_backlog-read-path-transport-fit/specs/backlog/spec.md` — added — 2 new
  requirements, 2 modified.
- `openspec/changes/0047_03_backlog-read-path-transport-fit/specs/backlog-github-projects/spec.md` —
  added — 2 new requirements, 2 modified.
- `openspec/changes/0047_03_backlog-read-path-transport-fit/specs/backlog-run/spec.md` — added — 1 new
  requirement.

**Classes / components**

None.

**Methods / functions**

None.

**Models / data**
- Entry model — unchanged in shape; five of its ten slots become mask-covered under this transport.
- Handle table `nodeId → { itemId, contentType, isArchived }` — unchanged in shape; every cell gains a
  concrete binding, and `itemId` becomes a required input to every write.
- Problem vocabulary — unchanged: the same four codes plus the `unreachable-store` outcome, with no
  fifth code and no new verdict.
