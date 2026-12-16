# 0046_04_board-setup-docs-and-migration

## Why

`0046_01`–`0046_03` change what the epic backlog's `Status` column **means**: a seventh status value
appears (`backlog` and `ready` where there was one `pending`, plus `in-review`), the default board-option
table gains `Backlog` / `Ready` / `In Review` and **loses `Todo`**, and the ready set stops being "the
pending entries" and becomes "the entries in the **Ready** column". None of those three slices touches
`README.md`, which is the *only* place a user is told how to build the board in the first place.

Left as it stands, the README would instruct a new user to create a board that the shipped contract no
longer reads — its board-setup table names five status values and offers `Todo` as a default option name
— and would tell an existing user nothing at all about why their `Todo` column stopped working. This
epic is **breaking** for a board built under the old instructions, and a breaking change with no
migration note is a support burden, not a release.

## What Changes

- **The one-time board-setup table** (`README.md`, `## Configuration` → `backlog.mcpServer, ...` →
  *One-time board setup*) is rewritten to tell a user to create a `Status` single-select field whose
  options are, **in order**, **Backlog / Ready / In Progress / In Review / Done**, plus **Blocked** and
  **Cancelled** — the latter two named as options ptp *writes* on a halt or a cancellation rather than
  columns a card is dragged through. The echoed default option table goes from five rows to seven, and
  `Todo` disappears from it.
- **A new migration subsection** placed after that table *and* the paragraphs explaining it, immediately
  before `### backlog.statusOptions` (`design.md` §1), states, plainly and without hedging: ptp
  still creates and reorders **nothing** (unchanged by this epic); a board built under the old
  instructions keeps working **only insofar as its option names still match** the new default table;
  `Todo` no longer maps to anything by default; the two supported remedies are renaming/adding the
  board's columns, or configuring `backlog.statusOptions` to restore the old spellings. It also states
  the consequence that a pure rename does **not** cover — the `Backlog`/`Ready` split is a workflow
  change, so migrated epics sit in `Backlog` and are **not** run until moved to `Ready`.
- **The `backlog.statusOptions` section** is brought onto the widened enum: "the five entry status
  values" becomes seven everywhere it appears, the recognized-key list and the echoed default table are
  re-transcribed from `0046_01`'s contract, and the two worked examples that lean on `pending`/`Todo`
  (the "`Todo` no longer reads as `pending`" rationale and the "a board offering `Todo` and not
  `pending` gets `Todo`" write example) are re-cast onto names the new default table actually contains.
- **The backlog command narrative** in the command catalog is aligned: `/ptp:backlog-add` writes an entry
  that lands in **Backlog** (not `pending`) and is therefore **not** picked up by the next
  `/ptp:backlog-run`; `/ptp:backlog-run` runs the **Ready** entries and, on convergence, leaves an epic
  in **In Review** rather than `done`; `/ptp:backlog-continue` reaches `done` from **In Review** as well
  as from `blocked`. The skill-catalog row for `ptp-backlog` ("the `pending` entries in the board's
  creation-stamp order") and the Quick-reference card's backlog block are corrected to match.
- **A residual front-matter sweep** over `commands/*.md` and `skills/*/SKILL.md` `description:` fields
  for stale status names. Exactly two are known to exist today — `commands/backlog-add.md` ("writes a
  single **pending** entry") and `skills/ptp-backlog/SKILL.md` ("the **pending** entries in the board's
  creation-stamp order") — and **both are owned by `0046_02` and `0046_01` respectively**. This slice
  **verifies** them and fixes one **only if** the owning slice left it stale; it never re-decides
  behavior text.
- **One lockstep version bump** (`.claude-plugin/plugin.json` + `.claude-plugin/marketplace.json`) and
  **one appended** README version-history row covering all four `0046` slices, which ship together — the
  same "a single lockstep bump covering both slices satisfies this" precedent the `0039` slices set. **No
  version-history row for a previously released version is edited, reworded, or reordered.** The one
  carve-out, and the only one: if a `0046` sibling already added the row for **this** unreleased epic,
  this slice **extends that row** rather than adding a second — that row is this epic's own row, not
  history, and extending it is what keeps the epic to exactly one row (`design.md` §3, `tasks.md` task 8).
- A `plugin-docs` spec delta adding two requirements, because `openspec/specs/plugin-docs/spec.md`
  currently constrains **none** of the backlog documentation surface (it covers
  `/ptp:archive-and-deploy`, the selector grammar, the codex config placeholder, and telemetry). The
  board-setup instructions and the migration note become spec-bound so a later slice cannot silently
  regress them.

## Context

Part of splitting "refactor the plugin to use default GitHub Projects columns Backlog / Ready / In
Progress / In Review / Done, with ready-to-run defined by the Ready column" into slices
`0046_01_status-enum-and-default-columns`, `0046_02_ready-split-consumer-alignment`,
`0046_03_in-review-stage-transitions`, `0046_04_board-setup-docs-and-migration`. This slice depends on
`0046_01`, `0046_02`, `0046_03`.

The surfaces this slice edits, as they stand before it:

- `README.md` **line ~458** — the *One-time board setup* `Status` row, which names five status values and
  offers `pending` (or `Todo`), `in-progress` (or `In Progress`), `done` (or `Done`), `blocked` (or
  `Blocked`), `cancelled` (or `Cancelled` / `Canceled`).
- `README.md` **§`backlog.statusOptions`** (~lines 474–545) — "the five entry status values", the JSON
  example keyed on `pending`, "**The default is unset**, which means the built-in option table in full:
  …", the *replaces rather than extends* rationale built on `Todo`/`pending`, and the two refusal
  examples.
- `README.md` **§Backlog command catalog** (~lines 797–805) — the five `/ptp:backlog*` entries.
- `README.md` **skill catalog** (~line 1244) and **Quick-reference card** (~lines 1304–1309).
- `.claude-plugin/plugin.json` / `marketplace.json` at **`0.2.26`**.

The README already carries the carve-out this slice depends on, established by `0045_02`'s tasks: the
README is user documentation, not an executable contract, so it MAY *describe* a rule in user-facing
terms, but it names the owning skill as authoritative and introduces no obligation, bound, or exception
the owner does not state. This slice is written entirely inside that carve-out.

## Goals

- A user who has never used ptp can follow `README.md` alone and build a board the shipped contract
  reads on the first try, with the five workflow columns in the documented order.
- A user whose board was built under the old instructions can read one subsection and know exactly what
  broke, why, and which of the two remedies to apply — **including** that renaming columns alone leaves
  their epics parked in `Backlog` and not running.
- Every status-name string in `README.md`'s forward-looking prose matches the **applied** `0046_01`
  contract (`skills/ptp-backlog/SKILL.md` on the working branch — archival is not a precondition, see
  `design.md` §0), with the default option table **transcribed from** that contract rather than restated
  from memory.
- `openspec/specs/plugin-docs/spec.md` constrains the board-setup instructions and the migration note
  after this change, so the next backlog slice cannot regress them unnoticed.
- `npx -y openspec validate 0046_04_board-setup-docs-and-migration --strict` passes.

## Non-goals

- **No behavior change of any kind.** No skill, no command body, no spec capability other than
  `plugin-docs` is touched. The status enum, the default table, the ready-set rule, the transition table
  and the `in-review` transitions are `0046_01`/`02`/`03`'s and are cited, never re-decided.
- **No bootstrap.** ptp still creates no project, no custom field, no `Status` option, and no card, and
  reorders nothing. This slice documents that it does not; it does not change it.
- **No rewriting of history.** README version-history rows for **previously released** versions, and the
  `openspec/backlog.json` note above them, are left exactly as written — the same rule that note itself
  states. Exactly one row describes the `0046` epic when this slice is done. That row is normally the
  one this slice appends; if a sibling already added it, this slice **extends** it instead — an
  unreleased row this epic itself authored is not history, and the alternative (a second `0046` row)
  would be worse. No other row is touched under either branch.
- **No migration tooling.** The remedy is a board edit or a config key, both performed by the user. ptp
  ships no command that renames a column or moves a card in bulk.
- **No `backlog.statusOptions` semantic change.** The key's shape, its per-status-key precedence, its
  forgiving reader, and its two refusals are unchanged; only the *set of recognized status keys* widens,
  and that widening is `0046_01`'s.
- **No `/ptp:config` registry edit.** The parameter count stays at sixteen; the `statusOptions` member
  menu widening from five rows to seven is `0046_01`'s schema change, verified here and not authored
  here.

## Alternatives considered

**Fold the docs into `0046_01`.** The status enum and the README's board setup are the same fact, so
one slice is defensible. Rejected because it makes the epic's only user-visible artifact — the migration
note — hostage to the riskiest slice's review, and because the note must be accurate against **all
three** behavioral slices, not just the first; it can only be written honestly once they exist.

**Ship no migration note and rely on the version-history row.** The version-history row is one table cell
scrolled far below the board-setup instructions a broken user is actually re-reading. Rejected: the
person who needs this is the person looking at a `Todo` column that stopped working, and they will be in
§*One-time board setup*, not in the changelog.

**Auto-create or rename the `Status` options.** The obvious "migration" — have ptp add `Ready` and
`In Review` and rename `Todo`. Rejected outright and re-stated as a non-goal: *ptp creates nothing on the
board* is a load-bearing invariant of the whole backlog contract (`/ptp:backlog` "creates nothing — no
project, no custom field, no `Status` option, no card"), and a rename is destructive to saved views and
automations ptp cannot see.

**Put the migration note in its own top-level README section.** Better discoverability in the table of
contents, worse locality: a reader hits the setup table first and needs the caveat *there*. Rejected in
favor of a subsection immediately after the table, which the changelog row can link to.

**Add no `plugin-docs` requirement and treat this as an unspec'd README edit,** as `0045_02` did.
Rejected on two grounds: strict validation wants a delta, and — more substantively — the migration note
is the one artifact in this epic whose accuracy nobody else's spec protects.

## Design

See `design.md` for the four decisions worth recording (where the migration note lives, how `Blocked`
and `Cancelled` are presented against five ordered columns, who owns the version bump, and how the
residual sweep defers to its owners). The rest is transcription.

## Risks & edge cases

- **The README overclaims what still works.** The highest-value risk in the slice: a note that says
  "your board keeps working" when the ready set is silently withheld is worse than no note. Mitigated by
  writing the claim in its narrow form — *only insofar as its option names still match* — and by the
  explicit "renaming is not enough, the `Backlog`/`Ready` split is a workflow change" paragraph.
- **The README's default option table drifts from `0046_01`'s.** Mitigated by a binding tasks.md
  constraint: transcribe the table from the applied `skills/ptp-backlog/SKILL.md` at apply time, and
  STOP if `0046_01` has not been applied.
- **A sibling slice also bumps the version.** Realistic, since three siblings ship with this one.
  Mitigated by a tasks.md rule: if a `0046` version row already exists, **extend** it rather than adding
  a second row, and leave the manifests at whatever version it names.
- **A residual front-matter fix collides with `0046_02`'s edit.** Mitigated by making the sweep
  verify-first: fix only what the owning slice demonstrably left stale, and report rather than re-decide.
- **`Cancelled` / `Canceled` spelling.** The default row carries both; the setup instruction names one.
  The table must not read as though a board offering only `Canceled` is broken.
- **A reader on a board using `backlog.statusOptions` already** (the `Backlog / Doing / Shipped` case the
  key was built for) now has a `Backlog` column that means something new. "A configured board is
  unaffected" would be the easy claim and it is **false** in one case that must be named: a row keyed on
  a status the widened enum no longer carries — a `pending:` row — becomes an **unrecognized key**, which
  the forgiving reader **ignores**, so that mapping silently stops applying. The migration note therefore
  says three things: rows on retained keys are unaffected by the default-table change; a `pending:` row
  must be re-keyed (onto the runnable status if the reader wants the old column still picked up); and the
  board may carry no option for the new statuses, which surfaces as `/ptp:backlog`'s existing
  missing-option advisory, not as a new failure.

## Impact

- **Spec capabilities:** `openspec/specs/plugin-docs/spec.md` only. The delta ships under
  `specs/plugin-docs/` in this change folder.
- **Shipped surfaces:** `README.md`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, and
  — conditionally, only if their owning slices left them stale — the `description:` front matter of
  `commands/backlog-add.md` and `skills/ptp-backlog/SKILL.md`.
- **Backwards compatibility:** this slice is documentation-only and changes nothing at runtime. The
  **epic** it documents is breaking; describing that accurately is this slice's entire job.
- **Telemetry:** none. No write point, record shape, or span attribute changes.
- **Upstream:** depends on `0046_01`, `0046_02`, and `0046_03`, and MUST be applied after all three.

## Success criteria

- `npx -y openspec validate 0046_04_board-setup-docs-and-migration --strict` passes.
- `README.md`'s *One-time board setup* `Status` row names the five workflow options **in the order**
  Backlog, Ready, In Progress, In Review, Done, and names `Blocked` and `Cancelled` as ptp-written rather
  than as columns to drag through.
- `rg -n "\bTodo\b" README.md` returns **only** hits inside the migration subsection and the
  `## Version history` section — nowhere in forward-looking setup or `backlog.statusOptions` prose.
- `rg -n "\bpending\b" README.md` returns **only** hits inside the migration subsection and the
  `## Version history` section. Two scoping details are load-bearing: the word boundary, because an
  unanchored `pending` also matches `appending` in the telemetry section (README ~L1011); and the
  migration carve-out, because that subsection deliberately states that `pending` is no longer a status
  value (`design.md` §1, statement 3).
- `rg -n "five entry status values|five status values" README.md` returns hits **only** below the
  `## Version history` heading — the `0.2.21` and `0.2.26` rows carry the phrase historically and are
  **not** rewritten (see *Non-goals*) — and **none** above it.
- The migration subsection contains all four required statements: ptp still creates/reorders nothing;
  an old board works only insofar as its names still match; `Todo` maps to nothing by default; the two
  remedies — rename the columns, or set `backlog.statusOptions` — plus the `Backlog`-is-not-`Ready`
  consequence.
- The README's default option table **agrees with** `skills/ptp-backlog/SKILL.md`'s resolved default
  table after `0046_01` is applied — the same statuses, the same option names, the same accepted
  spellings. Not byte-identical: the README renders the defaults inside a table cell, the skill renders
  them as a table of its own.
- `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` declare the same version, and
  **exactly one** version-history row covers the `0046` epic — appended by this slice, or a sibling's
  `0046` row extended by it — with **no row for a previously released version** edited, reworded, or
  reordered.

## Source

- `E:\git\AlmogMaayan\ptp\README.md` — the surface being edited (board setup ~L453–470,
  `backlog.statusOptions` ~L474–545, command catalog ~L797–805, skill catalog ~L1244, quick-reference
  ~L1304–1309, version history ~L1356+).
- `E:\git\AlmogMaayan\ptp\openspec\specs\plugin-docs\spec.md` — the capability being extended; verified
  to constrain none of the backlog documentation today.
- `E:\git\AlmogMaayan\ptp\openspec\changes\archive\2026-08-01-0045_02_configurable-status-options\` —
  the precedent for README-as-user-documentation carve-out and for the `backlog.statusOptions` prose this
  slice amends.
