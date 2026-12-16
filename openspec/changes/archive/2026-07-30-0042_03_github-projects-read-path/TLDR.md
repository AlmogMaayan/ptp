# TLDR — 0042_03_github-projects-read-path

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Deletes the `openspec/backlog.json` file contract and replaces it with a GitHub
Projects board as the one and only backlog store, shipping the **read** half — the field mapping, the
version marker, id allocation, and validation over board-shaped defects — so a real board is viewable
through `/ptp:backlog` while every writer still refuses.

## What changes

- **The backlog file contract is deleted.** Its location, its file schema, its `version` key, its
  whole-file read-modify-write IO protocol, its on-demand creation rule and its never-repair-by-rewrite
  rule all go from the `ptp-backlog` skill and the `backlog` capability. A file already on disk is left
  exactly as found — never read, never migrated, never deleted — and `/ptp:backlog` emits a one-line
  legacy notice when it sees one. There is **no importer**; the migration recipe is manual and
  documented.
- **A field-mapping contract.** Ten entry fields onto six board carriers: `id` → a `Backlog ID` custom
  field (whose presence is what makes a card an entry), `title` → the card title, `description` → the
  body before a sentinel comment, `status` → the board's `Status` column through a fixed five-value
  option table, the four remaining list/prose fields → a fenced JSON block in the body, and the
  timestamps → the board's own stamps. **Only two custom fields must already exist**: `Backlog ID`
  (text) and `Status` (single-select).
- **A membership rule.** An item is an entry **iff** its `Backlog ID` is non-empty after trimming. A
  hand-dragged card is an *unmanaged item* — reported, never a defect, and never a writer lockout, which
  is what a whitespace-only value would otherwise cause.
- **A version rule for a store with no `version` key** — a marker line in the project description; a
  newer version refuses both directions; an absent marker reads as v1, the one deliberate divergence
  from the file gate, because otherwise no pre-existing board is viewable.
- **`BK-NNNN` allocation over board items with no counter** — `max + 1` over every entry including
  `done`, `cancelled` and archived ones — plus the complete-fetch precondition that makes a partial
  fetch fatal-equivalent instead of a quietly smaller backlog.
- **The same problem codes over board-shaped defects, with no new code** — including a missing or
  wrong-typed required custom field, which is fatal rather than an empty backlog. Failing to *reach* the
  board is deliberately **not** a code: an unreadable board and a partial fetch produce a named
  **`unreachable-store` outcome**, fatal-equivalent and defined as distinct from "no entries yet", so an
  empty view can never stand in for a failure.
- **A tolerant read** that gives each absent *optional* carrier the entry model's empty value without
  coercing anything (an unset or unrecognized `Status` is a reported defect, never defaulted), preserves
  unknown data in both board scopes, reports a broken metadata block's fields as **unavailable** rather
  than empty, and returns board handles *outside* the entry model.
- **`/ptp:backlog` wired** with a board-shaped header carrying the preflight verdict line, a scope note
  for unmanaged and archived cards and ignored block keys, a degraded-scope state that withholds
  allocation and the ready set when archived items are unreachable, and the hard rule that a failed read
  renders the short fatal form — never "no entries yet".
- **Every writer refuses**, with no fallback to any local file — and **this slice installs that
  refusal**. `0042_02` turned out to be inert by contract (it edits no `/ptp:backlog*` file and hands
  the refusal to its consumers), so assuming an existing refusal would have left four writers with no
  store and no guard. It is worded over the **write** path alone being unshipped, so it cannot lapse
  when the read path ships. The header's preflight verdict line is installed here for the same reason.
  The published writer and runner requirements still *describe* a whole-file write — rewriting them is
  writing the board write contract, so `0042_04` does it; this slice's refusal explicitly **governs
  over** them, making those clauses unreachable rather than silently contradicted.
- **Two `0042_02` requirements are retired** — the `config` one asserting the `backlog.*` keys are
  resolve-only and the backlog remains the local file, and the `github-projects-mcp` one asserting the
  transport contract is consumed by nothing. This slice is their first consumer; every surviving clause
  is carried into a replacement, and no key, tool name, verdict or STOP message changes.
- **Degraded scope applies whenever archive reachability isn't established.** `0042_02`'s preflight
  record now publishes an `archiveReachable` fact (amended after this slice's own review), so this
  resolves to a known value in the common case; `/ptp:backlog` still withholds the ready set and
  renders the next id as `unavailable` whenever that fact is `false` or `unknown`.

## Surface area

**Files**
- `skills/ptp-backlog/SKILL.md` — modified — the store half replaced: `## The file` → `## The store`,
  the IO protocol → a read-only read protocol, the file schema's serialization rules → the board field
  mapping, the item body and its metadata block, the status option table, the version marker, timestamp
  reconciliation, the board-derived allocation input, and the board-shaped problem conditions plus the
  `unreachable-store` outcome. Frontmatter description updated.
- `commands/backlog.md` — modified — board-shaped header, scope note, legacy-file notice, empty state,
  failed-preflight rendering. It still restates none of the skill's contract.
- `commands/backlog-add.md`, `-edit.md`, `-run.md`, `-continue.md` — **read and verified, not
  restructured**; minimal wording only, to remove surviving claims that a local file is read or written.
- `skills/ptp-backlog-run/SKILL.md`, `skills/ptp-backlog-continue/SKILL.md` — minimal wording only, same
  reason.
- `README.md` — modified — the `/ptp:backlog` catalog entry and Quick-reference card, the one-time board
  setup (two custom fields), and the release's migration note.
- `openspec/changes/0042_03_github-projects-read-path/specs/backlog/spec.md` — added — ten REMOVED
  requirements (the file-shaped ones) and six ADDED store-agnostic replacements. REMOVED + ADDED rather
  than MODIFIED, because a MODIFIED block written now would silently reintroduce what `0042_01` deletes.
- `openspec/changes/0042_03_github-projects-read-path/specs/backlog-github-projects/spec.md` — added —
  the new capability's sixteen board-shaped requirements.
- `openspec/changes/0042_03_github-projects-read-path/specs/config/spec.md` and
  `.../specs/github-projects-mcp/spec.md` — added — one REMOVED + one ADDED each, retiring `0042_02`'s
  two inertness requirements and carrying every surviving clause into the replacement.

**Classes / components**
None — this repository's commands and skills are prose contracts, not code.

**Methods / functions**
None.

**Models / data**
- The backlog entry model — unchanged in content; this slice maps its ten fields (as `0042_01` leaves
  them) onto board carriers and deletes the file serialization that used to define it.
- The metadata block inside a board item's body — new: a sentinel-delimited JSON object carrying
  `changeEpics`, `attributionWarnings`, `runBaseline` and `notes`, with unknown keys preserved (a
  hand-written `dependsOn` among them: retained, reported, never read).
- The version marker — new: a `ptp-backlog-version:` line in the project's short description, else its
  readme; no candidate reads as v1.
- The handle table returned alongside the document — new: keyed by the board item's node id, carrying
  the item id, the raw `Backlog ID`, the content type and whether the item is archived, deliberately
  kept outside the entry objects so a duplicated or malformed id still gets a row.
- The `unreachable-store` outcome — new: a returned value distinct from both a document and an empty
  backlog, carrying the tool name and the transport error.
