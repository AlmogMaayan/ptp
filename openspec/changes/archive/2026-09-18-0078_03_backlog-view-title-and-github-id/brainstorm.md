## Decision

Extend `/ptp:backlog`'s read-only view so each rendered entry shows its ticket **title** and its board item node **`id`**, labeled as the entry's GitHub board node id.

That node id is the value `/ptp:backlog-edit` already takes as a selector (`skills/ptp-backlog/SKILL.md` *Identity*; `openspec/specs/backlog/spec.md:200`), and the value slice `0078_02` will teach `/ptp:backlog-run` to accept.

The change is display-only.  It touches `skills/ptp-backlog/SKILL.md`, `commands/backlog.md`, the `backlog` view requirement, and `README.md`, plus the version bump.  It touches no read path, no write path, and no token parsing.

## The "GitHub id" judgment call

The task asked me to decide what a human-meaningful "GitHub id" is for an entry.  I inspected the entry model in `skills/ptp-backlog/SKILL.md` and `skills/ptp-backlog/references/the-board-mapping.md` and the read output in `references/read-protocol.md`.

The read produces only opaque GraphQL node ids, never a human issue/PR number:

- the entry `id` is the **board item** node id (a `ProjectV2Item` node id) — the entry's identity and the address every item-scoped write takes;
- `handle.contentNodeId` is the **content object** (issue/PR/draft) node id, carried outside the entry model;
- `handle.contentType` is `draft issue` / `issue` / `pull request`.

A human GitHub issue/PR **number** or **URL** is **not** in the entry model and is **not** produced by the read path.  Surfacing one would need a new transport selection (`content { number url }`), which is a read-path change this display-only slice must not make.

So "GitHub id" for display is the board item node **`id`** — already the `/ptp:backlog-edit` selector and slice `0078_02`'s planned `/ptp:backlog-run` selector.  This keeps the three slices consistent: the id the view shows is exactly the id the runner and editor consume.  The view labels it honestly as the board node id and never presents it as a human issue/PR number.

## Alternatives

- Display `contentNodeId` as the "GitHub id" — rejected: it is also an opaque node id, is not a human number, is not the selector any backlog command accepts, and lives outside the entry model.
- Fetch and display a human issue/PR number or URL — rejected: not produced by the current read, so it needs a transport/read-path change this display-only slice is scoped out of.  Recorded as possible future work.

## Assumptions

- Mode is autonomous — no clarifying questions asked.
- "ticket title" is the entry `title` field, which the view already carries; this slice makes it an explicit, labeled part of the per-entry rendering and adds it to the ready-set rows.
- Epic `0078` targets one new plugin version `0.16.0`; each slice sets that same value idempotently, matching the `0077` precedent (`openspec/changes/archive/2026-09-17-0077_02_backlog-draft-to-ready/`).
