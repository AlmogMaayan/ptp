# TLDR — 0045_01_node-id-entry-identity

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** The epic backlog stops minting its own `BK-NNNN` identifier into a hand-created
`Backlog ID` custom field and uses the board item's own GraphQL node id instead, which deletes id
allocation, the membership rule, a problem code, a write stage, and both structural writer-refusal
conditions.

## What changes

- An entry's `id` is the board item's opaque node id. Nothing is allocated, minted, or written.
- **Every board item is an entry.** No membership test, no "unmanaged item", no trimming rule.
- Board setup needs **one** custom field (`Status`), down from two.
- Entries and the ready set order by the board's **`createdAt` ascending**, with unstamped entries last
  and the node id as the final tie-break — chosen over node-id lexicographic order because it preserves
  the first-in-first-out run order the old numeric ids actually delivered.
- `/ptp:backlog-edit <node-id> "<what to change>"` — the first whitespace-delimited token is the target,
  copied from `/ptp:backlog`'s new node-id column.
- Four problem codes instead of five (`duplicate-id` deleted), and a writer now refuses past **fatal
  problems only**.
- The write sequence loses its identity stage: W1 existence, W2 payload, W3 commit. A creation is two
  dispatches.
- Degraded scope withholds only the ready set, so `/ptp:backlog-add` proceeds under it; the
  `archiveReachable` capability fact is re-justified on the ready set's head rather than id collision.
- The `status` repair widens to cover an **unset** `Status`, so a hand-added card stays fixable through
  ptp.

## Surface area

**Files**
- `skills/ptp-backlog/SKILL.md` — modified — the identity model, membership, carriers, allocation,
  validation, writer eligibility, ready set, timestamps, and the `status` repair.
- `skills/ptp-backlog-write/SKILL.md` — modified — the write stages, the buckets, the journal, the orphan
  repair, degraded-scope dispositions, and premise 1.
- `skills/ptp-github-projects-mcp/SKILL.md` — modified — `archiveReachable`'s justification.
- `skills/ptp-backlog-run/SKILL.md`, `skills/ptp-backlog-continue/SKILL.md` — modified — stale `BK-NNNN`
  wording.
- `commands/backlog.md` — modified — node-id column, scope note, empty state.
- `commands/backlog-add.md` — modified — allocation step removed, refusal ground removed.
- `commands/backlog-edit.md` — modified — node-id targeting grammar.
- `commands/backlog-run.md`, `commands/backlog-continue.md` — modified — stale identifier wording.
- `README.md` — modified — one-row board setup, do-not-park-cards note, changelog.
- `openspec/changes/0045_01_node-id-entry-identity/specs/{backlog,backlog-github-projects,backlog-run,github-projects-mcp}/spec.md`
  — added — spec deltas.

**Classes / components** — None.

**Methods / functions** — None.

**Models / data**
- The backlog entry model — modified. `id` changes from a `BK-NNNN` string on a TEXT custom field to the
  board item's opaque node id, and becomes never-written. The other nine fields are unchanged.
- The board carrier mapping — modified. Six carriers become five; `Status` is the only required custom
  field.
- The validation problem vocabulary — modified. Five codes become four.
