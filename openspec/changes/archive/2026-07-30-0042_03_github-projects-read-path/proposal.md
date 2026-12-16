# 0042_03_github-projects-read-path

## Why

The epic backlog lives in a JSON file at `openspec/backlog.json`, and a file is a bad home for it. It
has no UI, so a user cannot see the backlog without running a command; it cannot be shared, commented
on, or dragged between columns; and in this repository — and in any repository whose `.gitignore`
covers `openspec/` — it is not even tracked, so it is one `git clean` from gone. A GitHub Projects
board is the thing the backlog was always approximating: a durable, shared, visible list of epics with
a status column.

Epic `0042` moves the backlog onto a board **as the only store**. This slice ships the **read** half:
the mapping from the backlog's entry model onto board carriers, and everything needed to *look at* a
real board through `/ptp:backlog`. It is the read-only-viewable-board milestone — configuration,
preflight, field mapping, id allocation and validation all get exercised against a real board before
any write risk is taken. Every writer still refuses, loudly, so there is no window in which a
half-shipped write path can scatter one backlog across two stores.

## What Changes

- **`openspec/backlog.json` stops being the store.** Its location rule, its file schema, its version
  key, its whole-file read-modify-write IO protocol, its on-demand creation rule and its
  never-repair-by-rewrite rule are deleted from `ptp-backlog` and from the `backlog` capability. A file
  already on disk in a host repository is left exactly as found — never read, never migrated, never
  deleted — and `/ptp:backlog` emits a one-line legacy notice when it sees one.
- **A field-mapping contract.** Ten entry field slots onto six board carriers: `id` → a `Backlog ID`
  custom field (whose presence is what makes a card an entry), `title` → the card title, `description`
  → the body before a sentinel comment, `status` → the board's `Status` column through a fixed
  five-value option table, the four remaining list/prose fields → a sentinel-fenced JSON block in the
  body, and the two timestamps → the board's own stamps. **Only two custom fields must pre-exist.**
- **A membership rule.** An item is an entry **iff** its `Backlog ID` is non-empty after trimming.
  A hand-dragged card is an *unmanaged item* — reported, never a defect, and never a writer lockout.
- **A version rule for a store with no `version` key** — a marker line in the project description; a
  newer version refuses both directions; an **absent marker reads as v1**, the one deliberate
  divergence from the file gate, because otherwise no pre-existing board is viewable.
- **`BK-NNNN` allocation over board items**, formula unchanged, with a **complete-fetch precondition**
  that makes a partial fetch fatal-equivalent instead of a quietly smaller backlog.
- **The same problem codes over board-shaped defects, with no new code** — including a missing or
  wrong-typed required custom field. Failing to *reach* the board is deliberately **not** a code: it is
  a distinct **`unreachable-store` outcome**, fatal-equivalent, and defined as distinct from "no
  entries yet" so an empty view can never stand in for a failure.
- **`/ptp:backlog` renders the board** — header naming the board and carrying the preflight verdict
  line, a scope note for unmanaged and archived items and ignored block keys, and a degraded-scope
  state that withholds allocation and the ready set when archived items are unreachable.
- **All four writers refuse** under the board store, with no fallback — and **this slice installs that
  refusal**, `0042_02` having shipped deliberately inert (it modifies no `/ptp:backlog*` command file and
  assigns the refusal to its consumer slices). The header's preflight verdict line is installed here for
  the same reason.
- **Two `0042_02` requirements are retired** — `config`'s *"…the keys are resolve-only"* (which asserts
  the epic backlog remains the local file) and `github-projects-mcp`'s *"The transport contract is
  defined but consumed by nothing in this change"*. This slice is their first consumer, so both make
  forward-looking claims it falsifies; every surviving clause is carried into a replacement.

## Context

The backlog contract was built for a file (`0036_01`–`0036_04`, `0038_01`) and every rule in it that
says *file* has to become a rule about a board or nothing at all. A previous six-slice attempt
(`0041_01`–`0041_06`, now under `openspec/superseded/`) designed this as a *dual-backend* migration
with a store abstraction, a backend registry and capability flags. That framing is dead: local-file
support is being removed entirely, so there is no second backend, no registry, no resolution seam and
no capability declaration. Its read-path work — the field mapping, the membership rule, the body-block
grammar, the version marker, the allocation precondition, the honest-failure rule — is valid, hard-won
and carried forward here with the abstraction stripped out.

Part of splitting the GitHub-Projects-backlog migration into slices 0042_01_drop-dependency-graph,
0042_02_github-projects-config-preflight, 0042_03_github-projects-read-path,
0042_04_github-projects-write-path-and-wiring. This slice depends on 0042_01_drop-dependency-graph,
0042_02_github-projects-config-preflight.

## Goals

1. A real GitHub Projects board is fully viewable through `/ptp:backlog`.
2. Every rule that made the backlog a *file* is deleted rather than emulated.
3. A board that cannot be read is never presented as an empty backlog.
4. A board a human touches by hand — a dragged card, an extra custom field, a note in a card body — is
   never a defect and never locks a writer out.
5. Nothing is written to the board, so the mapping can be proven against real boards at zero risk.

## Non-goals

- **Any write.** No item creation, no field update, no body write, no `Status`-option or custom-field
  creation, no ordered-write or partial-failure contract. All `0042_04`.
- **Rewriting the writer and runner contracts.** The published `/ptp:backlog-add` / `/ptp:backlog-edit`
  requirements and the `backlog-run` / `backlog-continue` capabilities still describe a whole-file
  read-modify-write. Rewriting them **is** writing the board write contract, so `0042_04` does it. This
  slice makes those clauses unreachable instead: its refusal requirement explicitly **governs over**
  them, and no writer runs far enough to reach the write they describe. Stated in `design.md` §5.3 and
  success criterion 8 rather than left to be discovered.
- **An importer** for an existing `openspec/backlog.json`, or any read of its contents.
- **Runner changes** beyond installing `/ptp:backlog-run`'s and `/ptp:backlog-continue`'s up-front
  refusal and removing surviving claims that a local file is read or written. Their step order, their
  recovery machinery and their reconciliation contract are untouched.
- **The config keys, the tool namespace and the preflight** — `0042_02` owns them and this slice
  redefines none of them. Retiring its two *inertness* claims (above) is not a redefinition: no key, no
  namespace rule, no tool name, no verdict and no STOP message is changed.
- **Reintroducing dependencies** in any form — `0042_01` deleted them and this slice carries no
  dependency carrier, cell, or problem code.
- **Renaming the file-shaped problem codes** (`unparseable-file`, `malformed-file`), which stay as they
  are; see *Alternatives considered*.

## Alternatives considered

**A custom field per entry field (ten board fields) instead of a body block.** Rejected on three
compounding grounds. `changeEpics` is a list of objects and `attributionWarnings` / `runBaseline` are
lists, so representing them in Projects TEXT fields means encoding JSON into single-line controls that
the UI truncates in every view a human looks at — the data present and unreadable. Each required field
is another way for a board to be unusable, turning a five-second setup into a ten-field checklist. And
the board's field row is what a human scans; four bookkeeping fields in it make the board worse at the
job a board exists for. The trade taken instead — metadata in an HTML-comment-fenced block — costs a
parse and a set of malformed-body rules, which this design pays for explicitly.

**Only one required custom field, with `status` in the body block too.** Rejected, and it is the
sharpest of the alternatives. `Status` is the reason a board is a board: it is the kanban columns, it is
what a human drags a card between, and it is what every board view groups by. Burying it in the body
would produce a board on which moving a card means nothing — the exact opposite of the migration's
purpose — and after `0042_01` `status` is the *whole* readiness predicate, so it would also bury the one
field the runner reads.

**Ship an importer that reads `openspec/backlog.json` and creates one card per entry.** Rejected for
this slice. An importer is a **writer**: it creates items, sets custom-field values and writes bodies —
every operation this slice exists not to do, against a write contract (`0042_04`'s) that does not exist
yet. Building it here would mean building the write path here, untested, inside the slice whose whole
value is that the read path is proven first. The chosen alternative is a presence-only legacy notice
plus a documented manual recipe; a one-shot import, if wanted later, belongs in an explicit
`/ptp:backlog-import` command rather than in a quiet read of a deleted contract.

**Treat a board with no `Backlog ID` field as an empty backlog rather than a fatal defect.** Rejected.
It is what a naive implementation does by accident — with no id field no item can pass the membership
test, so the entry set is trivially empty — and it produces a view a user *acts on*: they add an epic,
allocating `BK-0001` over an id space that was never read, onto a board with nowhere to put it. With the
local file deleted there is no second store to fall back to, so the cost of guessing wrong went up.

**Rename `unparseable-file` / `malformed-file` to `…-store` now that there is no file.** Rejected on
cost rather than principle. The codes are a fixed shared vocabulary reused verbatim by four commands and
three skills; the identifiers are opaque, report prose is free to say "board", and renaming would touch
every site for zero behavior change while colliding head-on with `0042_01`'s own edit of the same table.
Recorded as a defensible cosmetic follow-up.

**Treat an unreachable archived tier as `unreachable-store` and render nothing.** Rejected as
over-strict for a read-only view whose entire purpose is to make a board visible: a user with no
archived cards would be locked out by a transport capability they never used. The chosen middle
withholds exactly the two computations a partial id space makes wrong — allocation and the ready set —
and names them.

## Design

Full detail in `design.md`. The load-bearing decisions:

- **Membership before mapping** (`design.md` §1.1). An item is an entry iff its `Backlog ID` is
  non-empty **after trimming**; a whitespace-only value is unmanaged, not a malformed id, because the
  malformed reading turns one typed space into a whole-store writer lockout.
- **The body carries what a board field cannot** (§1.2, §1.5): prose is `description`; a sentinel-fenced
  JSON block carries `changeEpics`, `attributionWarnings`, `runBaseline` and `notes`; unknown keys and
  in-region text are preserved; and a body that **announces** metadata and fails to deliver it is a
  defect, never a default.
- **Two required carriers, everything else optional** (§1.3). A missing or wrong-typed required carrier
  is fatal; a missing optional carrier is not a defect at all.
- **The version marker defaults to 1 when absent** (§2) — a deliberate divergence, justified in the
  skill itself so it is not "fixed" into a rule that makes every pre-existing board unviewable.
- **The board owns the timestamps** (§3). Projects exposes no setter, so ptp sends no value and nothing
  computed reads one.
- **Allocation needs a complete fetch** (§4.1), because `max+1` over a partial board silently reuses a
  live id.
- **Failing to reach the board is an outcome, not a code** (§4.2), and never renders as "no entries
  yet" — three exits, two rendering shapes.
- **Retiring the siblings' inertness claims** (§0.2). `0042_02` shipped inert and said so in two
  published requirements; this slice is their first consumer, so both are retired under the same
  criterion this slice already applies inside `backlog` — a forward-looking claim this change falsifies
  is removed, not left to contradict the store contract.
- **Spec placement** (§0.2): file-shaped requirements are **REMOVED and re-ADDED under new names** in
  `backlog` rather than MODIFIED, because a MODIFIED block written now would silently reintroduce what
  `0042_01` deletes and because a requirement whose *title* names a file cannot be repaired by editing
  its body; board-shaped rules land in a new `backlog-github-projects` capability, which also keeps this
  slice structurally unable to overwrite a sibling's edit to the epic's most contended capability.

## Risks & edge cases

- **Sibling drift.** This slice is planned concurrently with `0042_01` and `0042_02`. Task 1.1 and 1.2
  verify what actually landed — the reduced field set and code list, and the preflight record's real
  field and verdict names — and rebase the artifacts onto it rather than re-deciding the design.
  Verdicts are referred to functionally ("a verdict that admits the read") for exactly this reason.
- **Delta ordering, now over both siblings.** The REMOVED headers must match the published spec
  byte-for-byte at apply time, or archiving silently no-ops (task 1.4). The declared dependency on
  `0042_01` is what makes REMOVED + ADDED order-independent in `backlog`; archiving this slice *before*
  `0042_01` would leave `0042_01`'s MODIFIED blocks targeting requirements that no longer exist. The
  dependency on `0042_02` is now load-bearing in the same way and for a sharper reason: the two
  requirements this slice retires **do not exist in the published spec yet** — `0042_02` adds them, and
  the whole `github-projects-mcp` capability with them. Archiving this slice first would silently no-op
  both retirements and then let `0042_02` re-publish the inertness claims on top of a shipped read path.
- **Archive reachability was not published** by the preflight record as of this slice's own review —
  checked, not assumed: `0042_02` originally fixed the record's field set at six and defined no
  archive-reachability fact, making the degraded-scope path the **standing** state rather than an edge
  case. **This has since been resolved**: `0042_02` was amended to add a seventh record field,
  `archiveReachable: true | false | "unknown"`, established once during preflight from the resolved
  tool's schema (fail-closed: `false` is the expected default; `true` only where an explicit
  include-archived affordance is present). Re-verify at apply time by reading `0042_02`'s current
  record shape — this slice's degraded-scope logic already reads the fact when present and requires no
  change of its own; it was written to consume "unknown" defensively and now simply resolves to a known
  value in the common case. The alternative this slice always rejected — inferring reachability from
  the result set — remains rejected: a complete fetch of a board with no archived cards is
  indistinguishable from an archive-limited one, which is exactly why the fact had to be established
  upstream rather than guessed here.
- **A hand-deleted card reuses its id.** Accepted, as the file contract accepted it, and mitigated by
  `done` / `cancelled` / archived cards all continuing to count. Deleting a card is one click and leaves
  no trace, so this is worse on a board than in a file, and it is stated rather than hidden.
- **The read is not transactional.** Two reads of one board may legitimately differ, so the purity
  guarantee is narrowed honestly to *the produced document* rather than *the board over time*.
- **A user upgrading mid-plan** has a populated `openspec/backlog.json` and an empty board. The legacy
  notice and the README migration note are what stop that being silent; no automatic import runs.
- **A writer left with no store and no refusal.** The plan originally assumed `0042_02` installed the
  writers' refusal; it does not, and says so — it is inert by contract and hands the refusal to its
  consumer slices. Uncorrected, this slice would have deleted the file store out from under four writers
  that still believe in it, which is the split-store hazard it exists to prevent. This slice therefore
  **installs** the refusal, worded over the **write** path alone being unshipped so it cannot lapse when
  the read path ships. Exactly one refusal exists per command; `0042_04` amends it rather than adding a
  second, divergently-worded one.

## Impact

- **Skills:** `skills/ptp-backlog/SKILL.md` — the store half replaced (the file, its serialization, its
  version key, its IO protocol, its allocation input) by the board mapping, the marker gate, a read
  protocol and a board-derived allocation input; frontmatter description updated.
  `skills/ptp-backlog-run/SKILL.md`, `skills/ptp-backlog-continue/SKILL.md` — minimal wording only,
  removing surviving claims that a local file is read or written.
  The GitHub Projects transport skill and `skills/ptp-config/SKILL.md` — minimal wording only, retiring
  the "nothing consumes this yet" statements `0042_02` required.
- **Commands:** `commands/backlog.md` — board-shaped header carrying the preflight verdict line, scope
  note, legacy notice, empty state, failed-preflight rendering. `commands/backlog-add.md`, `-edit.md`,
  `-run.md`, `-continue.md` — the **installed** writer refusal (one shared wording), plus minimal
  wording fixes. `commands/config.md` — the same "not yet consumed" retirement.
- **Docs:** `README.md` — the `/ptp:backlog` entry and Quick-reference card, the one-time board setup,
  the release's migration note, and the Configuration subsection's "not yet consumed" retirement.
- **Specs:** `backlog` — ten REMOVED, six ADDED; `backlog-github-projects` — new capability, sixteen
  ADDED; `config` and `github-projects-mcp` — one REMOVED + one ADDED each, retiring `0042_02`'s
  inertness claims without touching its keys, namespace rule, tool set, preflight or STOP message, plus
  one MODIFIED in `github-projects-mcp` narrowing its "the backlog contract SHALL remain exactly as
  defined" clause to its intent.
- **Runtime:** none. Every artifact in this repository is prose; nothing executes.
- **User-visible:** an existing `openspec/backlog.json` stops being read. This is a breaking change for
  anyone holding one, and the README migration note states it.

## Success criteria

1. `/ptp:backlog` renders a real board: header naming the board, its version, the entry count and the
   preflight verdict line; the entries table in ascending numeric id order; the ready set or a stated
   reason it is withheld — read from `0042_02`'s landed `archiveReachable` fact, which degrades to the
   withheld case on anything other than the reachable value, and which a Projects v2 transport is
   expected to report as not reachable; the attention section; the validation section; a
   recommendation.
2. A board that cannot be read **never** renders as an empty backlog, on any of the three exits.
3. A card with no `Backlog ID` is reported as unmanaged, is not a defect, and does not lock a writer out.
4. A board missing a required custom field is reported fatally and actionably, and no field, option,
   item, project or marker is ever created.
5. A card whose metadata block does not parse yields exactly one `malformed-entry` on `description`,
   its four block fields render **unavailable** rather than empty, and its region is preserved.
6. Nothing in `commands/`, `skills/` or `README.md` reads or writes `openspec/backlog.json`, and no ptp
   step creates, edits or deletes one.
7. All four writers refuse under the board store with no fallback, each carrying exactly one refusal,
   installed by this slice and worded over the unshipped **write** path alone.
8. No published requirement survives asserting that the **store** is a local file or that the transport
   contract is consumed by nothing. The surviving **writer** and **runner** contracts still describe a
   whole-file write; that residue is named in `design.md` §5.3, is unreachable while every writer
   refuses, and is `0042_04`'s to rewrite — it is **not** claimed as swept here.
9. `npx -y openspec validate 0042_03_github-projects-read-path --strict` passes.

## Source

`openspec/changes/0042_03_github-projects-read-path/brainstorm.md` (autonomous run), carrying forward
`openspec/superseded/0041_04_github-projects-read-path/design.md` (the read-path design, de-abstracted)
and `openspec/superseded/0041_03_github-projects-mcp-dispatch/design.md` §5–§6 (the preflight verdict
record and STOP message, now `0042_02`'s).

Part of splitting the GitHub-Projects-backlog migration into slices 0042_01_drop-dependency-graph,
0042_02_github-projects-config-preflight, 0042_03_github-projects-read-path,
0042_04_github-projects-write-path-and-wiring. This slice depends on 0042_01_drop-dependency-graph,
0042_02_github-projects-config-preflight.
