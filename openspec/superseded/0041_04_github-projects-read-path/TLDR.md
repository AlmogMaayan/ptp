# TLDR — 0041_04_github-projects-read-path

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Defines where each of the backlog's thirteen entry fields lives on a GitHub Projects
v2 board — and which three of them a board does not carry at all — then implements the read half over it, so a
Projects-backed backlog is viewable through `/ptp:backlog` while every writer still refuses.

## What changes

- A **field-mapping contract**: `id` → a `Backlog ID` custom field (whose presence is what makes a card an
  entry), `title` → the card title, `description` → the body before a sentinel comment, `status` → the
  board's `Status` column through a fixed five-value table, the **four** remaining list/prose fields → a fenced
  JSON block in the body, and the timestamps → the board's own. Only two custom fields must already exist.
- **No dependency tracking on this backend** — the capability `dependencyTracking: false`, declared in the new
  backend skill (which is where a backend states its own capabilities) and covering both GitHub
  `backlog.system` values. `dependsOn`, `dependencyEvidence`, and `dependencyRejected` are carried nowhere on a
  board: never read, never written, and not materialized at all in the document — their slots stay in the shared
  schema, but this backend supplies no value for them. Among the backends this epic registers, `local-files` is
  the one that keeps them (the interface lets any backend declare the capability or omit it, an omission
  reading as `true`). Two knock-ons: the **ready set is simply the
  `pending` entries in ascending `BK-NNNN` order** — the core operation, order, and suppression rule inherited
  unchanged, but with no dependency clause in its filter — and four of the nine problem codes (`unknown-id`,
  `self-edge`, `cycle`, `depends-and-rejected`) become **vacuous** here. The view says so rather than showing an
  empty dependency column.
- A **version rule for a store with no `version` key** — a marker line in the project description; a newer
  version refuses both directions; an absent marker reads as v1, the one deliberate divergence from the
  file contract.
- **`BK-NNNN` allocation over board items with no counter** — `max + 1` over every entry including
  `done`, `cancelled`, and archived ones — plus the complete-fetch precondition that makes a partial fetch
  fatal-equivalent instead of a quietly smaller backlog.
- **The same nine problem codes over board-shaped defects, with no tenth code** — including a missing
  custom field. Two of the nine turn out to be backend-invariant and four vacuous. Failing to *reach* the board at all is
  deliberately **not** a problem code (the core reserves those for a document it actually read): an
  unreadable board and a partial fetch return a named **`unreachable-store` outcome** instead —
  fatal-equivalent, and defined as distinct from "no backlog yet" so an empty view can never stand in for a
  failure.
- **A tolerant read** — the `read-document` primitive and nothing else — that gives each absent *optional*
  carrier the schema's empty value without coercing anything (an unset or unrecognized `Status` is a
  reported defect, never defaulted), preserves unknown keys in both board scopes, and returns board handles
  *outside* the entry model so the model stays identical across backends.
- **Registration, not branching**: two rows in the backend registry for the two GitHub `backlog.system`
  values, so no command grows an `if system == …` test.
- **`/ptp:backlog` wired** with a board-shaped header, a scope note for unmanaged and archived cards, and
  the hard rule that a post-preflight failed read renders the shorter fatal output naming the
  fatal-*equivalent* `unreachable-store` outcome — never "no entries yet".
- **Every writer still refuses** — that refusal is `0041_03`'s and is verified here, though the *obligation*
  is restated as this slice's own, because `0041_03` guarded it on both GitHub paths being absent and this
  slice ships the read half (its stale "read/write paths" wording is a non-blocking note back to `0041_03`).
  This slice also ships no `write-document` primitive, so nothing can reach a board even if a refusal were
  bypassed.

## Surface area

**Files**
- `skills/ptp-backlog-store-github-projects/SKILL.md` — added — the `0041_02` backend store skill holding
  the field-mapping, version, timestamp, allocation, problem-code, and read-path sections. (Not
  `0041_03`'s `ptp-github-projects-mcp`, which is transport-only and is left untouched.)
- `skills/ptp-backlog/SKILL.md` — modified — two backend-registry rows (value→skill only; the
  `dependencyTracking: false` declaration lives in the backend's own skill), and nothing else (a named
  cross-reference line was considered and dropped: it would breach `0041_02`'s backend-naming check, and the
  generic backend pointer already routes the reader).
- `commands/backlog.md` — modified — board-shaped header, scope note (which states that dependencies are not
  tracked), dependency cells reading *not tracked on this backend*, empty state, hard rules. No backend
  test: the registry row is the wiring.
- `commands/backlog-add.md`, `-edit.md`, `-run.md`, `-continue.md` — **read and verified, not modified**;
  `0041_03` owns their refusal.
- `README.md` — modified — one sentence on the `/ptp:backlog` entry, one skills-table row.
- `openspec/changes/0041_04_github-projects-read-path/specs/backlog-github-projects/spec.md` — added — the
  new capability's requirements.
- `openspec/changes/0041_04_github-projects-read-path/specs/backlog/spec.md` — added — one narrowly
  MODIFIED requirement: the `/ptp:backlog` header's store identity becomes backend-dependent, because the
  existing clause unconditionally says "the file path" and an added requirement cannot override it.

**Classes / components**
None — this repository's commands and skills are prose contracts, not code.

**Methods / functions**
None.

**Models / data**
- The backlog entry model — unchanged; this slice maps ten of its thirteen field slots onto board carriers,
  leaves three unmapped, and amends nothing.
- The metadata block inside a board item's body — new: a sentinel-delimited JSON object carrying
  `changeEpics`, `attributionWarnings`, `runBaseline`, and `notes`, with unknown keys preserved (a
  hand-written `dependsOn` key among them: retained, reported, never read).
- The handle table returned alongside the document — new: keyed by the board item's node id,
  `nodeId → { itemId, backlogId, contentType, isArchived }`, deliberately kept outside the entry objects
  (node id rather than backlog id, so a duplicated or malformed `Backlog ID` still gets a row).
