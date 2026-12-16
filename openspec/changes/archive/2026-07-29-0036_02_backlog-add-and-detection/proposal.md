# 0036_02_backlog-add-and-detection

## Why

The backlog file, its schema, and the `ptp-backlog` skill that reads and writes it (slice
`0036_01`) give the plugin a place to record epics, but nothing to put epics *into* it and no
answer to the request's central ask — "when adding/editing backlogs the ptp detect dependencies on
other epics (and specify in the file)". This slice supplies both: the `/ptp:backlog-add` entry
point, and the dependency-detection contract that every add and (later) every edit runs.

## What Changes

- Add `commands/backlog-add.md` — a thin, autonomous command that takes a free-text epic request,
  allocates a backlog id through the `ptp-backlog` skill's id allocation, writes one new entry, runs
  dependency detection, and reports. No clarifying-question loop.
- Extend `skills/ptp-backlog/SKILL.md` (created by `0036_01`) with the **dependency-detection
  contract**: the bounded input set, mandatory both-directions candidate analysis, additive-only
  write semantics, `dependencyEvidence` as provenance, the `dependencyRejected` consultation rule
  keyed on the entry being *written to*, status-aware refusal of automatic writes onto `done` /
  `in-progress` targets, and an atomic cycle check over the complete candidate edge set.
- Add a `backlog` capability spec delta covering the add command and the detection contract.
- Add README command-catalog and Quick-reference entries for `/ptp:backlog-add`.

## Context

`0036_01_backlog-schema-skill-view` establishes `openspec/backlog.json`, its versioned schema, the
`skills/ptp-backlog/SKILL.md` owner skill (file location, whole-file read-modify-write IO,
validation, id allocation), and the read-only `/ptp:backlog` view. It deliberately stops short of
any writer: nothing yet creates an entry, and `dependsOn` / `dependencyEvidence` /
`dependencyRejected` exist in the schema with no producer.

The gap is therefore two-sided. There is no command to add an epic, and — more consequentially —
there is no definition of what "detect dependencies" means operationally. That definition is not a
detail that can be left to the implementation: the edge set it produces is what `0036_01`'s ready-set
and topological-order definition reads (together with each entry's `status`), and what
`/ptp:backlog-run` (slice `0036_04`) then executes against, so a detector that writes the wrong edges
silently mis-sequences work that then runs `/ptp:full` against the repository.
The epic brainstorm's §4.2 settles the semantics precisely for that reason, and §10 Q2 fixes the
detection input bound as a decided item rather than an open one.

The surface this slice touches is small and additive: one new command file, one new section on a
skill that slice `0036_01` creates, one spec delta, and two README lines. `ptp-change-selector`,
`ptp-run-at-model`, `ptp-branch-guard`, `ptp-codex-mode`, and `ptp-parallel-fanout` are all
referenced and unmodified.

## Source

Part of splitting `0035_01_epic-backlog-management` into slices `0036_01_backlog-schema-skill-view`,
`0036_02_backlog-add-and-detection`, `0036_03_backlog-edit-and-recovery`,
`0036_04_backlog-run-and-rounds`. This slice depends on: 0036_01_backlog-schema-skill-view.

- Slice brainstorm (copy of the epic brainstorm):
  `E:\git\AlmogMaayan\ptp\openspec\changes\0036_02_backlog-add-and-detection\brainstorm.md`
- Epic brainstorm: `E:\git\AlmogMaayan\ptp\openspec\brainstorms\0035_01_epic-backlog-management-brainstorm.md`
  — §4.2 (dependency detection) is the normative source for this slice; §9 assumptions 8, 11, 17,
  21, 22, 23; §10 Q2 (the decided detection-input bound).
- Consumed contract: `0036_01_backlog-schema-skill-view` — the schema, the `ptp-backlog` skill's
  file IO / validation / id allocation, and the `backlog` capability spec this delta extends.

## Goals

- A user can run `/ptp:backlog-add "<free-text epic request>"` and get exactly one new backlog entry
  with an allocated id, `status: pending`, and the request text preserved as its `description`,
  without being asked a single clarifying question.
- Every add runs dependency detection over a **fixed, bounded** input set — all backlog entries'
  titles and descriptions in full, plus the `openspec list --specs` capability-name list and the
  active change-folder ids as **names only** — so the candidate scope of one add is the same as the
  candidate scope of any other.
- Every add on which detection runs evaluates candidate edges in **both** directions: edges from the
  new entry to existing entries, and edges from existing entries to the new entry. The sole exception
  is a loaded file carrying a writer-eligible structural defect, which suppresses detection entirely
  while the add still proceeds.
- Every edge detection writes carries a one-line `dependencyEvidence` rationale on the entry that
  received it, so a reader can audit why the edge exists. The marker is a convention detection holds
  over its own writes — in a hand-editable file it cannot establish authorship after the fact.
- Detection never removes or rewrites an existing edge, never writes to `dependencyRejected`, and
  never touches `status`, `changeEpics`, `attributionWarnings`, or `runBaseline`.
- A candidate edge is refused, and named in the report, when its target id is unknown, when it is a
  self-edge, when the id already sits in the write-target entry's `dependencyRejected`, or when the
  write-target entry is `done` or `in-progress`.
- The cycle check runs once over the complete candidate edge set together with the existing graph;
  if the resulting graph is cyclic the **entire candidate edge set** is discarded and the cycle is
  named, rather than writing whichever subset validated first.
- The command's report names every entry it modified — including entries the user did not mention —
  and every candidate edge it refused, with the reason.

## Non-goals

- `/ptp:backlog-edit`, the recovery/reconciliation dispositions, and the re-accepting of a rejected
  edge — slice `0036_03`. This slice defines the detection contract that edit will *reuse*; it does
  not define edit's own semantics.
- `/ptp:backlog-run` and the `rounds:` token — slice `0036_04`. Note that the ready set and its
  topological order are *defined* by `0036_01`'s `ptp-backlog` skill, not by `0036_04` and not here;
  this slice only produces the `dependsOn` edges that definition reads.
- The backlog file's location, schema, `version` field, whole-file IO protocol, id-allocation
  algorithm, and base validation (unknown id, self-edge, cycle, duplicate id, unparseable file, and
  the `dependsOn` ∩ `dependencyRejected` invariant) — all owned by `0036_01`'s `ptp-backlog` skill
  and consumed here, never restated.
- Re-litigating the detection input bound. §10 Q2 records it as **decided**; this slice transcribes
  it and neither widens it (no spec bodies, no artifact bodies, no source files) nor narrows it (the
  `--specs` name list is kept).
- Duplicate- or near-duplicate-entry detection at add time. `/ptp:backlog-add` creates what it is
  asked to create; deduplication is a user judgment made through `/ptp:backlog-edit`.
- A `backlog.rounds` config key, priority/estimate/owner fields, locking, and per-epic branching —
  all deferred to v2 by the epic brainstorm (§6, §10 Q3).
- Adding backlog ids to the `ptp-change-selector` `epic:` / `story:` selector grammar.
- The epic-wide `plugin-docs` spec delta. This slice carries its own README obligation inside the
  `backlog` spec (see *Design*), so that four concurrently-planned slices do not each author a
  competing `plugin-docs` delta.

## Alternatives considered

**Forward-only detection (the new entry may gain edges; existing entries never do).** Considerably
simpler — one entry is written, the blast radius is trivially bounded, and no status-awareness or
write-target rejection rule is needed at all, because the only entry ever written to is the one the
user just created. Rejected because it is wrong in the common case: adding epic X very often means
an *existing* epic Y now depends on X, and a forward-only detector can never express that. The
missing edge would not be visible as a gap — it would simply produce a run order that schedules Y
before its prerequisite. Risk of adopting it: high (silently wrong ordering); effort saved: moderate;
reversibility: good (it could be widened later), but every backlog written under the narrow rule
would carry the missing edges permanently, since detection is additive-only and never revisits an
entry it did not touch. The epic brainstorm makes bidirectional analysis **mandatory** (§4.2,
assumption 22) for exactly this reason.

**Detection as a reader rather than a writer — re-infer edges at ordering time and never
materialize them.** Attractive because it keeps the file minimal and always "fresh": no stale edge
can persist, and the `dependencyRejected` / `dependencyEvidence` / additive-only machinery all
disappear. Rejected because it makes run order **non-deterministic** — detection is LLM judgment, so
two `/ptp:backlog-run` invocations over an unchanged file could order epics differently and execute
`/ptp:full` in different sequences. It also fails the request directly, which asks for the detected
dependencies to be "specif[ied] in the file". Risk: high; effort: lower; reversibility: poor (once
ordering depends on inference, making the file authoritative later is a breaking change to every
consumer). Materializing at write time is what buys the guarantee that actually matters: given a
saved file, ready-set computation and ordering are fully deterministic.

**Let detection remove and rewrite edges (a full reconciling detector rather than an additive
one).** This would let a detector correct its own earlier mistakes, and would keep the file
converging on the detector's current best judgment rather than accumulating history. Rejected on
asymmetry of harm: a stale extra edge only over-serializes the run — the work still happens, just in
a more conservative order — whereas a detector empowered to delete edges can silently un-order
genuinely dependent work, and would do so on the same non-reproducible judgment that created the
edge in the first place. It would also destroy the user's authority: a user who deliberately removes
an edge would see it resurrected on the next add. Risk: high; effort: comparable; reversibility:
poor. Additive-only, with removal reserved as a user act that lands the edge in
`dependencyRejected`, is the correct bias and is what §4.2 and assumption 21 settle on.

**Edge-by-edge cycle checking instead of one atomic check over the whole candidate set.** Cheaper to
describe and the obvious first implementation. Rejected because mandatory bidirectional detection can
propose several edges in one operation, and two edges that are each individually acyclic (`X → Y`
and `Y → X`) form a cycle together. Under edge-by-edge checking the outcome would depend on which
edge happened to be validated first — the same operation could produce two different files. Risk:
high (order-dependent, non-reproducible writes); effort saved: negligible; reversibility: good but
the damaged files are not self-identifying.

## Design

**Command shape — thin command, fat skill.** `commands/backlog-add.md` follows the established
pattern (`commands/analyze.md`, `commands/brainstorm.md`): frontmatter with `description` and
`argument-hint`, an `## Inputs` block, the `ptp-branch-guard` preamble by reference, a short `##
Steps` list that delegates the methodology to `skills/ptp-backlog/SKILL.md`, and a `## Hard rules`
block. No detection rule is restated in the command — the skill owns the concept, so the skill owns
its contract.

**Outer session vs. main run.** In the outer session, in order: (1) parse and strip the optional
`model:<model>.<effort>` override token per `ptp-run-at-model`, refusing before anything else on an
invalid or duplicated candidate; (2) run the `ptp-branch-guard` preamble, deriving a branch name from
a ≤5-kebab-word summary of the request when HEAD is the base branch (there is no change id here — the
same derivation `/ptp:analyze` uses). Then a single `ptp-run-at-model` main run at the `opus.high`
target performs the real work: read and validate the backlog file, allocate the id, compose the
entry, run detection, apply the write, and report. The command spawns nothing of its own — it invokes
the `ptp-backlog` skill inline in the main run's own context — so it wraps cleanly with no second
nesting level, exactly as `/ptp:plan` does.

**Entry composition.** The new entry is written with `status: "pending"`, empty `dependsOn`,
`dependencyEvidence`, `dependencyRejected`, `changeEpics`, and `attributionWarnings`, `runBaseline:
null`, `notes: ""`, and `createdAt` = `updatedAt` = the current UTC ISO-8601 instant. `description`
carries the user's request text substantively verbatim, because assumption 9 makes it what
`/ptp:full` later receives as its free-text request — the command must not paraphrase it into its
own words. `title` is a short derived label — one to eight words, never empty — for the
`/ptp:backlog` view.

**The detection contract**, added to `skills/ptp-backlog/SKILL.md` as its own section, is a
five-phase pipeline. It is written to be invoked by any *detection-invoking* backlog writer — not by
`/ptp:backlog-run`, which writes execution state and infers nothing — so slice `0036_03`'s
`/ptp:backlog-edit` reuses it without amendment:

1. **Assemble the bounded input set** (§10 Q2, decided): every backlog entry's `title` and
   `description`; the capability-name list from `npx -y openspec list --specs`; and the active
   change-folder ids under `openspec/changes/`. The backlog's own prose is read in full; sources 2 and
   3 are **names only** — never a full spec body, never a change artifact, never a source file. The `--specs` name list is retained deliberately: it is one
   CLI call returning ~23 short strings and it is what lets detection notice that two epics target
   the same capability, the highest-signal edge available.
2. **Propose candidates in both directions** — for the invocation's subject entry `E` and every other
   entry `T`: the forward candidate `E depends on T`, and the reverse candidate `T depends on E`.
   This analysis is **mandatory**, not conditional. It fixes the candidate *scope*, not the *outcome*:
   detection is LLM judgment and is not reproducible, so mandating both directions guarantees only
   that a missing edge reflects a judgment call rather than an operation that never looked.
3. **Filter each candidate against the entry it would be written to.** For a candidate `A depends on
   B`, the **write-target** is `A` — the entry whose `dependsOn` would gain `B`. Refuse and report
   when: `B` is not an existing entry id; `A` and `B` are the same entry; `B` already appears in
   `A.dependencyRejected` (the rule is keyed on the write-target, so a rejection recorded while
   editing `A` survives a later add of `B`); or `A.status` is `done` or `in-progress`. Silently skip
   — as an ordinary no-op, not a refusal — a candidate already present in `A.dependsOn`.
4. **Check the whole candidate set for cycles at once.** Build the graph of existing `dependsOn`
   edges plus every surviving candidate, and test it. If it is acyclic, all candidates are accepted.
   If it is cyclic, **every candidate is discarded together** and the report names the cycle. The
   all-or-nothing unit is the candidate edge set; the invocation's own primary write — entry creation
   here, the user's explicit field edit under `/ptp:backlog-edit` — is a separate write that still
   proceeds, so a cycle never silently swallows the user's request.
5. **Apply and report.** Append each accepted edge to its write-target's `dependsOn`, write a one-line
   rationale at `dependencyEvidence[<target id>]` on that same entry citing which input grounded it,
   bump every modified entry's `updatedAt`, and persist through the skill's whole-file
   read-modify-write. Report the created entry, every entry modified (naming reverse-edge targets
   explicitly), and every refused candidate with its reason.

**Additive-only, stated as prohibitions** so the boundary is unambiguous: detection MAY add an edge
absent from both `dependsOn` and `dependencyRejected` of the write-target. It MUST NOT remove an edge
from any `dependsOn`; MUST NOT rewrite an existing edge or overwrite the `dependencyEvidence` entry
of an edge already present in `dependsOn` — the one narrow exception being a *residual* entry, whose
key names an edge absent from `dependsOn`, which is replaced by the current rationale when detection
adds that very edge in this operation (see *Design* in `design.md` §5); MUST NOT write an evidence
entry for an edge it did not add in this operation; MUST NOT write to `dependencyRejected`; and MUST NOT modify `status`,
`changeEpics`, `attributionWarnings`, or `runBaseline`. Edge removal is only ever a user act through
`/ptp:backlog-edit`.

**Evidence as provenance.** Because detection writes an evidence line for every edge it adds and
never for an edge it did not, the presence of a `dependencyEvidence` key is the
detected-vs-user-entered marker — as a convention detection holds over its own writes, not as a file
invariant, since the file is hand-editable and `0036_01`'s validator does not tie an evidence key to
an edge in `dependsOn`. Ordering ignores the distinction entirely (`dependsOn` is the single
authoritative edge set); it exists as non-authoritative audit metadata, and specifically not as proof
of authorship a later pass may rely on — a hand edit can leave an edge marked or unmarked either way.
The lifecycle rules that keep the marker honest on *removal* and
*re-add* live with `/ptp:backlog-edit` in slice `0036_03`; this slice owns only the write side.

**Status-aware reverse-edge refusal.** Automatic writes go only to targets whose status is `pending`,
`blocked`, or `cancelled`. An edge onto a `done` entry asserts an ordering already violated — the
work shipped without the prerequisite — and is unenforceable by construction, since only `pending`
entries enter the ready set. An edge onto an `in-progress` entry is worse: that epic is executing and
mid-write by the runner. Both are refused and **reported with the target's status**, so a real
dependency noticed too late surfaces to the user rather than vanishing; the user can still record it
deliberately through `/ptp:backlog-edit`, which is a status-aware human act. In practice the forward
direction is unaffected — the subject of an add is a brand-new `pending` entry.

**README.** The `plugin-docs` capability obliges a new command to appear in the README command
catalog (bold-command + em-dash prose) and the Quick-reference card (that card's arrow-and-comment
column format), and obliges
the manifests to stay command-free (auto-discovery). This slice adds the two `/ptp:backlog-add`
lines and touches no manifest command list.

## Risks & edge cases

- **Empty or absent backlog file.** `/ptp:backlog-add` is the natural creator of
  `openspec/backlog.json`. When the file is absent, the skill's creation rule from `0036_01` applies
  and the new entry is the first; detection then has no other entries to consider and correctly
  writes zero edges. This is a normal outcome, not a failure, and the report says so.
- **A file that fails `0036_01`'s validation.** The outcome follows `0036_01`'s writer-eligibility
  rule. An id-space defect (any fatal problem, `duplicate-id`, or a `malformed-entry` on an entry's
  `id`) STOPs the add before it writes anything to the backlog and names the defect — id allocation
  and canonical ordering are undefined there, so extending the file would bury the defect under new
  state. The five writer-eligible structural defects (`unknown-id`, `self-edge`, `cycle`,
  `depends-and-rejected`, and a `malformed-entry` on a non-`id` field) do **not** stop the add, because
  `0036_01` forbids refusing there: a backlog defective in those ways must stay repairable through
  ptp. The entry is created, the defect is reported, detection writes no edge at all that operation,
  and `/ptp:backlog-edit` is named as the repair path — so the defect stays visible rather than
  being buried, without the add having to refuse. The STOP guarantee is scoped to the backlog file:
  the branch guard runs in the outer session, before the main run reads the file, so a feature branch may already exist — repo
  preparation, not a backlog mutation.
- **Cycle detected among candidates on a fresh add.** The entry is still created (with no edges) and
  the discarded cycle is reported in full, so the user's request is never thrown away. The residual
  risk is a user who does not read the report and later runs the backlog with the entry unordered;
  it is mitigated by the report being explicit and by the entry appearing in `/ptp:backlog`'s
  entries table with an empty `dependsOn`.
- **Detection writes an edge on flawed reasoning.** Accepted explicitly: the edge persists until a
  human removes it. This is the deliberate bias — a stale extra edge over-serializes, a deleted
  correct edge un-orders real dependencies.
- **A reverse edge onto an `in-progress` entry mid-run.** Refused by the status rule, so no automatic
  edge is written onto an epic the runner is executing. The guarantee is snapshot-limited and is not a
  concurrency mechanism: the status is read from the document the add loaded, and `0036_01`'s
  whole-file read-modify-write has no locking, so a runner that flips an entry to `in-progress` after
  the add's read is not protected by this rule. Genuine cross-writer safety is out of scope by
  assumption 3 (backlog operations are user-driven and sequential, and fan-out is forbidden for the
  backlog family); what the status rule buys is that the add never *deliberately* schedules an edge
  onto work already running.
- **Concurrent writers.** Out of scope by assumption 3 — backlog edits are user-driven and sequential,
  and fan-out is forbidden for the backlog family. The whole-file read-modify-write of `0036_01`
  applies unchanged; this slice adds no locking.
- **Growth of the input set.** The bound is entry titles + descriptions, ~23 capability names, and the
  active change-folder ids. Titles and descriptions grow linearly with the backlog, which is the one
  unbounded term; at the scale a hand-maintained epic backlog reaches it is negligible, and narrowing
  it would trade away the description text that carries almost all the detection signal.
- **Slice-ordering hazard.** This slice's spec delta extends the `backlog` capability that `0036_01`
  creates, and its skill edit adds a section to a file `0036_01` writes. Applying it before `0036_01`
  has landed would target a missing file — the first task is therefore a precondition check that
  STOPs rather than creating a stub skill.

## Impact

- **Spec capabilities:** `backlog`
  (`openspec/changes/0036_02_backlog-add-and-detection/specs/backlog/spec.md`) gains requirements for
  the add command, the bounded detection input set, mandatory bidirectional analysis, additive-only
  write semantics, evidence provenance, the write-target `dependencyRejected` rule, status-aware
  refusal, the atomic cycle check, and the non-silent report. The delta is **additive** — it adds
  requirements to the capability `0036_01` creates and modifies none of them.
- **Backwards compatibility:** N/A — new capability, no existing behavior changes. No existing
  command, workflow, or agent file is modified; the one modified file is
  `skills/ptp-backlog/SKILL.md`, which `0036_01` creates and this slice extends additively.
- **Docs:** README command catalog + Quick-reference entries for `/ptp:backlog-add`. The manifests
  stay command-free per the `plugin-docs` auto-discovery requirement.
- **Telemetry:** no change. The command's `ptp-run-at-model` main run brackets its own ledger run
  through the existing protocol.
- **Migration:** none.

## Success criteria

- `commands/backlog-add.md` exists, is thin (no restatement of the detection rules), carries the
  `ptp-branch-guard` preamble by reference, delegates to the `ptp-backlog` skill, and states the
  autonomous no-clarifying-questions contract.
- `skills/ptp-backlog/SKILL.md` contains a dependency-detection section stating: the §10 Q2 input
  bound names-only; mandatory both-direction candidate analysis; the four refusal grounds; the
  write-target keying of `dependencyRejected`; the `done`/`in-progress` write refusal; the atomic
  whole-candidate-set cycle check; the additive-only prohibitions; and the evidence-write rule.
- Running `/ptp:backlog-add "<request>"` against an empty or absent backlog creates exactly one
  `pending` entry whose `description` carries the request text, with empty `dependsOn`, and reports
  that no other entries existed to compare against.
- Running it against a backlog whose existing entry `BK-0001` is plainly a prerequisite produces
  `dependsOn: ["BK-0001"]` on the new entry **and** a `dependencyEvidence` line for it.
- Running it where an existing `pending` entry plainly depends on the new epic writes the reverse edge
  onto that entry and the report names that entry as modified.
- A reverse-edge candidate whose target is `done` or `in-progress` is not written, and the report
  names the target and its status.
- A reverse-edge candidate whose target entry already lists the new id in its `dependencyRejected` is
  not written, and the report says so.
- When the surviving candidate set would make the graph cyclic, no candidate edge is written, the
  cycle is named, and the new entry still exists with an empty `dependsOn`.
- No detection path writes to `dependencyRejected`, `status`, `changeEpics`, `attributionWarnings`, or
  `runBaseline`, and no detection path removes an id from any `dependsOn`.
- README's command catalog and Quick-reference card each carry a `/ptp:backlog-add` line in the
  established format; `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` carry no
  command list entry.
- `npx -y openspec validate 0036_02_backlog-add-and-detection --strict` passes.
