# 0036_01_backlog-schema-skill-view

## Why

ptp has no durable place to record the epics a user intends to build *before* they become change
folders. Everything the plugin knows about future work today lives in a `openspec/changes/<id>/`
folder that only exists once planning has already started, so an epic that has been decided but not
begun is invisible to every ptp command. The parent request asks for a JSON backlog of epics with
ids, dependency detection at add/edit time, and a runner that walks the backlog through `/ptp:full`.

None of that can be built until one thing exists: a **file format with an owner**. The detector
(slice 2), the editor and its crash-recovery gate (slice 3), and the runner (slice 4) all read and
write the same document, all classify the same defects, and all need the same ready-set definition.
This slice ships that foundation — the schema, the skill that owns it, and a read-only view — and
deliberately ships **no writer at all**, so the contract can be reviewed on its own terms before
anything mutates it.

## What Changes

- Define the **v1 `openspec/backlog.json` schema** — `{ version, epics[] }`, each entry carrying
  `id, title, description, status, dependsOn, dependencyEvidence, dependencyRejected, changeEpics,
  attributionWarnings, runBaseline, createdAt, updatedAt, notes` — with a canonical serialization
  (key order, sort order, 2-space indent, trailing newline) so the file diffs cleanly.
- Add a new **`ptp-backlog` skill** (`skills/ptp-backlog/SKILL.md`) owning, in one place: the file
  location, the schema and its `version` gate, the whole-file read-modify-write IO protocol
  (including **on-demand creation** by the first writer), `BK-NNNN` id allocation, the validator and
  its fixed problem-code vocabulary, and the ready-set + deterministic-order definition.
- Add a read-only **`/ptp:backlog` command** (`commands/backlog.md`) rendering the entries table,
  the computed ready set in run order, the stale-`in-progress` and unconfirmed-attribution flags,
  and any validation problems. It takes no argument, runs no branch guard, runs no
  `openspec validate`, and writes nothing — not even the backlog file.
- Add the new **`backlog` capability spec**, covering schema / IO / validation / id allocation /
  ready-set definition / the view command only.
- README: a `/ptp:backlog` command-catalog entry, a Quick-reference line, a `ptp-backlog` skills-table
  row, and a version-history entry with the matching patch bump in both manifests.

## Context

The parent brainstorm (`openspec/brainstorms/0035_01_epic-backlog-management-brainstorm.md`,
converged and dual-reviewed) recommends **Option A** — two skills and four thin commands — and
explicitly names the slice boundary this change sits on: "(1) file + schema + `ptp-backlog` skill +
view command, (2) add/edit + detection, (3) `backlog-run` + `rounds:` + docs" (§5, Effort;
§10 Q1). That decomposition exists because the maintenance half touches exactly one JSON file while
the runner drives `/ptp:full` repeatedly — "splitting them means the maintenance half can land, be
used, and be reviewed before the runner exists" (§6, reason 3).

Two settled brainstorm decisions do the most work here. First, **backlog ids are backlog-native**
(`BK-NNNN`), not reserved ptp epic numbers (§4.1): `ptp-change-selector` §4 derives the next epic
number from the filesystem alone and reads no persisted state, so a reserved-but-unbuilt number
would be invisible to it and would collide — and one backlog epic can legitimately decompose into
several ptp epics anyway, which a one-to-one reservation could never represent. Second, the file is
the **stable artifact**: detection is LLM judgment and is not reproducible, so it runs as a writer
and never as a reader, and every consumer reads only materialized fields (§4.2). Both decisions make
the schema — not any command — the thing that has to be right, which is precisely why it gets its own
slice.

This slice follows the contract-first precedent of `0034_01_parallel-fanout-contract` and
`0027_01_agent-role-config-foundation`: a shared skill plus a documented contract, landing with only
a read-only consumer, so it can be judged on its design rather than on behavior it changes.

## Source

Part of splitting `0035_01_epic-backlog-management` into slices `0036_01_backlog-schema-skill-view`,
`0036_02_backlog-add-and-detection`, `0036_03_backlog-edit-and-recovery`,
`0036_04_backlog-run-and-rounds`. This slice depends on: none.

- Slice brainstorm (copy of the parent's):
  `openspec/changes/0036_01_backlog-schema-skill-view/brainstorm.md`
- Epic brainstorm: `openspec/brainstorms/0035_01_epic-backlog-management-brainstorm.md`
  (§4.1 ids, §4.2 the both-fields invariant, §4.3 ready set and ordering, §5 statuses and schema,
  §7 the JSON sketch, §9 assumptions 1–3, 10, 12, 25)
- Contract-first precedents: `skills/ptp-parallel-fanout/SKILL.md` +
  `openspec/specs/parallel-fanout/spec.md` (`0034_01`); `skills/ptp-agent-roles/SKILL.md`
  (`0027_01`)
- Read-only-command precedents: `commands/status.md`, `commands/version.md`,
  `commands/telemetry.md` (`status` subcommand)

## Goals

- A reader of `skills/ptp-backlog/SKILL.md` can write a valid `openspec/backlog.json` by hand, and
  can state for any candidate file whether it is valid and why not.
- Every field a sibling slice will write is defined **here**, so no later slice has to widen the
  schema or teach the validator a field it would otherwise reject.
- The validator names every defect the parent brainstorm requires — unparseable file, duplicate id,
  unknown id, self-edge, cycle, and an id present in both `dependsOn` and `dependencyRejected` —
  with a stable problem code per defect that the sibling slices reuse verbatim.
- `BK-NNNN` allocation is a pure function of the file's current contents, requires no persisted
  counter, and never touches `ptp-change-selector`.
- The ready set and its order are defined exactly once, and `/ptp:backlog` shows a ready set only
  under the conditions in which the future runner would be willing to act on it.
- `/ptp:backlog` is provably read-only: it creates no file (including the backlog file), edits none,
  runs no git command, and runs no `openspec validate`.
- Nothing in the repository writes `openspec/backlog.json` after this change lands.

## Non-goals

- **No writer of any kind.** `/ptp:backlog-add`, `/ptp:backlog-edit`, and `/ptp:backlog-run` are not
  created here, and no command in this change writes the backlog file. On-demand creation is
  *specified* by the IO protocol; nothing performs it yet.
- **No `openspec/backlog.json` committed by this change.** The repository contains no backlog file
  when this slice lands; the file appears the first time a future writer runs.
- **No dependency detection.** The detector, its input bound, its additive-only merge semantics, its
  mandatory bidirectional analysis, and its reverse-edge status/rejection rules are slice `0036_02`.
  This slice only defines the fields detection materializes into and validates the result.
- **No status transitions, no recovery, and no disposition gate.** The transition table, the
  `runBaseline` reconciliation, and the `claim`/`disown`/`rerun anyway` availability rules are slice
  `0036_03`. This slice defines `status` and `runBaseline` as data and flags a lingering baseline in
  the view — it performs no transition.
- **No runner, no `rounds:` token, no `/ptp:full` invocation, no ready-set recomputation loop.**
  Slice `0036_04`.
- **No `ptp-change-selector` change.** `BK-NNNN` ids are deliberately outside the `epic:`/`story:`
  selector grammar, and `/ptp:backlog` accepts no selector.
- **No config parameter.** v1 adds no `backlog.*` key, so the `config` spec's
  every-enumeration-agrees obligation is untouched.
- **No locking, no concurrent-writer protocol, and no migration tooling.** Whole-file
  read-modify-write with a `version` gate is the entire concurrency and evolution story in v1.

## Alternatives considered

**Define the schema inline in each consuming command instead of in an owner skill.** Fewer files, and
each command would carry exactly the fields it touches. Rejected outright on repo convention: ptp's
house style is one owner skill per concept (`ptp-branch-guard`, `ptp-codex-mode`, `ptp-agent-roles`,
`ptp-change-selector`, `ptp-parallel-fanout`), and the `config` spec already forbids the multi-place
enumeration drift this would guarantee — four commands each restating a thirteen-field schema and a
seven-code validator is the drift, not a risk of it. Effort: marginally lower now, substantially
higher at every later edit. Reversibility: poor, since unwinding means editing four commands.

**Ship the schema together with `/ptp:backlog-add` (merge this slice with `0036_02`).** The schema
would be validated against a real writer immediately instead of landing with only a reader, and the
intermediate state would not advertise a command that does not exist yet. Rejected on
reviewability and on where the risk actually is: the combined diff would span the schema, the IO
protocol, the validator, the id allocator, the view, *and* the whole detection contract — the
largest and most judgment-laden piece of the epic — reviewable and revertable only as a whole. The
`0034_01` precedent shows the contract-first shape reviews substantially better. The intermediate
wart is real but small and is recorded in *Risks* with its mitigation.

**Use a plain string array for `changeEpics` and record provenance in a parallel field (or not at
all).** Simpler schema, and no slice in this change writes the field anyway. Rejected because the
brainstorm establishes (§4.1) that a bare array "cannot express 'this id came from the authoritative
report' versus 'this id was inferred from a folder diff and may belong to another session'" — and
`/ptp:backlog`, shipped *in this slice*, is required to surface exactly that distinction. Defining
the structured element now costs nothing and avoids a v2 schema migration for a field whose shape is
already known.

**Let `/ptp:backlog` create an empty `openspec/backlog.json` when it finds none.** Would make the
file appear at first use and give later writers a guaranteed-present file. Rejected because it makes
a command documented as read-only write to disk — the exact honesty failure ptp calls out for
`/ptp:telemetry report` ("never describe it as read-only, not even qualified") — for the sake of a
file whose absence the IO protocol already handles as the empty-backlog state. Effort: zero either
way; risk: a read-only command with a side effect is a spec violation waiting to happen.

## Design

The full design is in `design.md`. In brief:

**The file.** `openspec/backlog.json`, project-scoped (assumption 2), a plain data file that the
OpenSpec CLI neither reads nor validates. It is *intended* to be durable project data, but ptp never
asserts it is tracked and never touches an ignore rule to make it so — whether the path is committed
is the host repository's decision (ptp's own repo ignores `/openspec/` wholesale), so git recovery of
a lost write is not assumed anywhere in the design. Top level is `{ "version": 1, "epics": [ … ] }`.
The `version` gate is strict in one direction only: `version` greater than the supported version
means the file was written by a newer ptp and every operation — read *and* write — refuses rather
than degrading, because a tolerant read of an unknown shape is how data gets silently dropped.

**Reading is tolerant, writing is canonical.** A hand-edited entry may omit any field with an obvious
empty value (`[]`, `{}`, `""`, `null`) and the reader supplies it in memory; only `id`, `title`, and
`status` are load-bearing enough to require presence. Every write emits the complete field set in a
fixed key order, with `epics` and every id-array sorted, so two writes of the same logical state
produce byte-identical files. Keys the schema does not recognize are **preserved verbatim** through a
read-modify-write rather than dropped — the single most damaging thing a whole-file rewriter can do.

**IO.** Read whole file → parse → validate → modify in memory → serialize the complete document →
one write. An unparseable file **refuses and never overwrites**; there is no repair-by-rewrite path.
An absent file reads as `{ version: 1, epics: [] }` in memory without being created, and the first
*writer* creates it in the same write that adds its content. No locking: edits are user-driven and
sequential, and the runner is forbidden from fanning out (assumption 3).

**Ids.** `BK-` + a zero-padded decimal, minimum width 4. The next id is `max(numeric part of every id
in the file) + 1` across **all** entries regardless of status, or `BK-0001` when there are none — a
pure function of the file, mirroring `ptp-change-selector` §4's filesystem-derived allocation and
requiring no persisted counter. All ordering on ids is **numeric**, never lexicographic, so ids widen
past `BK-9999` without breaking sort order.

**Validation.** A pure function returning a list of problems, each with a stable code — nine in all.
Three fatal codes (`unparseable-file`, `unsupported-version`, and `malformed-file` for a document that
parses but has a bad top-level shape) stop everything; the structural codes (`duplicate-id`,
`unknown-id`, `self-edge`, `cycle`, `depends-and-rejected`, plus `malformed-entry` for type/enum/format
violations) leave the entries renderable but make the ready set untrustworthy. The validator never
repairs and never writes.

**Ready set.** `pending` entries whose every `dependsOn` target is satisfied — `done` **or**
`cancelled` (a cancelled epic is a decision, not an obstacle); `blocked` and `in-progress` do not
satisfy. Order is topological over `dependsOn`, tie-broken by ascending numeric id. This rule is
owned **here**, not in the future runner skill, because `/ptp:backlog` needs it in this slice and two
owners would be the enumeration drift the repo forbids; the runner will own only the iteration
semantics layered on top. This is a deliberate refinement of the brainstorm's §5 split and is
recorded as such in `design.md`.

**The view.** `/ptp:backlog` renders: a header (path, version, entry count, or the file's absence);
an entries table; the ready set in run order **or** the reason it is withheld; an attention section
(stale `in-progress`, `folder-diff-unconfirmed` links, undispositioned `attributionWarnings`); the
validation problems; and a recommendation line. Its governing rule: **it shows a ready set only when
the file is clean enough that the future runner would act on it** — if the runner would STOP, the
view withholds the ready set and names the defect, so the two can never disagree. Its stale-entry
flag is honest rather than confident: an `in-progress` entry with a live `runBaseline` is reported as
un-reconciled *if no run is currently live*, because a read of the file cannot distinguish a running
epic from a crashed one, and the command never asserts a crash.

## Risks & edge cases

- **The schema is inherited by three sibling slices, so a wording error propagates.** Mitigated by
  defining every field those slices write *here* (including `runBaseline` and the three-valued
  `attribution`), by transcribing the brainstorm's field semantics rather than re-deriving them, and
  by the slices landing in the same epic where a defect is cheap to correct.
- **Fields defined but never written in this slice could be specified wrongly and nobody would
  notice.** Accepted deliberately, and it is the same trade `0034_01` made. Mitigated by the view
  *reading* most of them (`changeEpics` attribution, `attributionWarnings`, `runBaseline`), which
  exercises their shape.
- **The intermediate state advertises commands that do not exist.** After this slice and before
  `0036_02`, `/ptp:backlog` on a repo with no backlog file must say something useful. Mitigated by
  wording the empty-state message so it names `/ptp:backlog-add` as the way entries are added
  *without* implying it is installed, and by the slices being planned to land together.
- **Whole-file rewrite can silently drop data.** This is the highest-consequence failure mode in the
  design, since an LLM re-serializing a document is exactly where fields go missing. Mitigated by the
  explicit unknown-key-preservation rule, by the never-overwrite-an-unparseable-file rule, by
  canonical serialization making an unintended drop visible in the diff, and by the never-a-blind-write
  rule (every writer re-reads immediately before modifying). Git is deliberately **not** listed as a
  mitigation: whether the path is tracked is the host repository's decision, so version-control
  recovery is never assumed.
- **A tolerant reader can mask a real defect.** Treating an absent `dependsOn` as `[]` is convenient,
  but treating an absent `status` the same way would silently invent `pending`. Mitigated by keeping
  exactly three fields mandatory (`id`, `title`, `status`) and by making every type/enum/format
  violation a reported `malformed-entry` problem rather than a coerced value.
- **Numeric vs. lexicographic id ordering.** `BK-10000` sorts before `BK-0002` lexicographically.
  Mitigated by specifying numeric comparison everywhere ordering appears and by a spec scenario.
- **Id reuse after a hand-deletion.** Allocation derives from the file, so deleting the
  highest-numbered entry by hand makes the next allocation reuse its number. Accepted and stated
  explicitly rather than fixed with a persisted counter, which would introduce exactly the persisted
  state §4.1 was at pains to avoid. v1 ships no delete operation.
- **The view could disagree with the future runner about what is ready.** Mitigated by the
  suppression rule above and by a spec scenario asserting it, so the disagreement is structurally
  impossible rather than merely unlikely.
- **Unhappy path:** if a required field turns out to be un-writable by a sibling slice, the correct
  response is a `version: 2` migration through the gate this slice ships — not a tolerant reader
  patched after the fact.

## Impact

- **Spec capabilities:** new `backlog` capability
  (`openspec/changes/0036_01_backlog-schema-skill-view/specs/backlog/spec.md`). No existing spec is
  modified. `change-selector`, `run-at-model`, `parallel-fanout`, `config`, and `telemetry` are
  referenced or explicitly not-interacted-with, never edited.
- **Files added:** `skills/ptp-backlog/SKILL.md`, `commands/backlog.md`.
- **Files modified:** `README.md` (catalog entry, Quick-reference line, skills-table row, version
  history), `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` (patch bump).
- **Files deliberately NOT added:** `openspec/backlog.json` — created on demand by a future writer.
- **Backwards compatibility:** fully preserved. No existing command changes behavior; the only
  user-visible difference is one new read-only command.
- **Registration:** none required — commands are auto-discovered from `commands/*.md` and neither
  manifest enumerates commands (`plugin-docs` spec).
- **Line endings:** `.gitattributes` already normalizes all text to LF via `* text=auto eol=lf`, so
  the future `openspec/backlog.json` needs no new rule — verified as a no-op.
- **Ignore rules:** untouched in both directions. ptp adds no `.gitignore` entry for the backlog file
  and removes none; whether the path is tracked stays the host repository's decision.
- **Migration:** none.

## Success criteria

- `skills/ptp-backlog/SKILL.md` exists and states the file location, the complete v1 field list with
  types, the `version` gate in both directions, the tolerant-read / canonical-write rule, the
  unknown-key-preservation rule, the whole-file IO protocol including on-demand creation and the
  refuse-don't-overwrite rule, `BK-NNNN` allocation, the numeric-ordering rule, all validation
  problem codes with their fatal/structural classification, and the ready-set + ordering definition.
- `commands/backlog.md` exists, takes no argument, and specifies all six output sections plus the
  ready-set suppression rule and the honest stale-`in-progress` wording.
- A repository-wide search finds **no** instruction anywhere in `commands/`, `skills/`, `workflows/`,
  or `agents/` that writes, creates, or modifies `openspec/backlog.json` — the slice is provably
  writer-free.
- `openspec/backlog.json` does not exist in the repository after this change.
- Every validation problem code named in `specs/backlog/spec.md` appears in
  `skills/ptp-backlog/SKILL.md` with the same spelling, and vice versa.
- `skills/ptp-change-selector/SKILL.md`, `skills/ptp-run-at-model/SKILL.md`,
  `skills/ptp-branch-guard/SKILL.md`, `skills/ptp-parallel-fanout/SKILL.md`,
  `skills/ptp-config/SKILL.md`, and `commands/config.md` are unmodified by this slice.
- README lists `/ptp:backlog` in the command catalog and the Quick-reference card, and
  `ptp-backlog` in the skills table.
- `npx -y openspec validate 0036_01_backlog-schema-skill-view --strict` passes.
