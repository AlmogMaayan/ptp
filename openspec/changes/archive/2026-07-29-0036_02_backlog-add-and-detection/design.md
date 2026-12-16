# Design — 0036_02_backlog-add-and-detection

`proposal.md > Design` is the summary. This file is the substance: the exact detection pipeline, the
data it reads and writes, the wiring order, and the decisions that are easy to get subtly wrong.

## 1. What this slice owns, and what it borrows

| Concern | Owner | This slice |
|---|---|---|
| File location `openspec/backlog.json`, schema, `version` | `0036_01` `ptp-backlog` skill | consumes, never restates |
| Whole-file read-modify-write IO, on-demand creation | `0036_01` | consumes |
| Base validation (unknown id, self-edge, cycle, duplicate id, unparseable, `dependsOn` ∩ `dependencyRejected`) | `0036_01` | consumes as a precondition |
| Backlog id allocation (`BK-NNNN`) | `0036_01` | consumes |
| `/ptp:backlog` read-only view | `0036_01` | untouched |
| **`/ptp:backlog-add`** | **this slice** | `commands/backlog-add.md` |
| **The dependency-detection contract** | **this slice** | a new section of `skills/ptp-backlog/SKILL.md` |
| `/ptp:backlog-edit`, rejection re-accept, evidence lifecycle on removal, recovery dispositions | `0036_03` | out of scope; the detection contract is written to be reused by it unchanged |
| Ready-set definition and its topological order | `0036_01` | consumed as rationale (the status rule in §4.3 rests on it); never restated |
| `/ptp:backlog-run`, `rounds:`, executing the ready set | `0036_04` | out of scope |

The detection contract lives on the skill rather than in the command because the skill owns the
concept — the same single-source-of-truth pattern as `ptp-branch-guard` (branch safety),
`ptp-codex-mode` (the reviewer gate), and `ptp-run-at-model` (the `model:` / `fast:` tokens). Writing
it into `commands/backlog-add.md` would force `/ptp:backlog-edit` to either duplicate it or reference
a command, both of which the repo's conventions rule out.

## 2. `/ptp:backlog-add` — wiring order

```
OUTER SESSION
  1. Parse and strip the optional model:<model>.<effort> token
     (ptp-run-at-model's two-stage detect-then-validate — cited, not restated).
     Invalid / duplicated  → STOP here, before the branch guard, before any spawn.
     Absent                → target = opus.high.
  1a. Require a non-empty request AFTER the token is stripped.
     Empty → STOP here too (before the guard, before any spawn): `/ptp:backlog-add model:opus.high`
     leaves nothing to compose from, and the schema requires a non-empty title. Never invent an epic.
  2. ptp-branch-guard preamble.
     HEAD on master/main → derive ptp/<=5-kebab-word summary of the request> and launch
       ptp-branch-prep before anything is written. (No change id exists here, so the branch
       name derives from the request text — the same derivation /ptp:analyze uses.)
     HEAD on a feature branch → no-op.

ptp-run-at-model MAIN RUN at the resolved target (opus.high default)
  3. Invoke the ptp-backlog skill: read + validate openspec/backlog.json.
       absent            → read as the in-memory empty backlog; NO file is created here
                           (0036_01: no read ever creates it — the on-demand creation
                            happens in step 7's single write)
       fails validation  → per 0036_01's WRITER-ELIGIBILITY rule, not a stricter rule of our own:
                           STOP on any fatal problem and on the two id-space structural ones
                             (duplicate-id, malformed-entry on an entry's id) — id allocation
                             is undefined there — naming the defect and mutating nothing;
                           PROCEED over the five WRITER-ELIGIBLE STRUCTURAL DEFECTS (unknown-id,
                             self-edge, cycle, depends-and-rejected, malformed-entry on a
                             non-id field): create the entry, report the defect, and write NO
                             detected edge this operation (an unusable graph or an unparseable
                             description/status is an unusable detection input either way);
                             name /ptp:backlog-edit as the repair path.
                           Refusing over those would make a defective backlog unrepairable
                             through ptp — 0036_01 forbids it.
  4. Allocate the next backlog id via the skill's id allocation.
  5. Compose the new entry (§3 below).
  6. Run dependency detection (§4 below) with the new entry as the subject.
  7. Persist ONE whole-file write carrying the new entry plus every accepted edge,
     every evidence line, and every touched entry's bumped updatedAt.
  8. Report (§6 below). STOP — never chains into /ptp:backlog-run.
```

Note what step 2 costs: the branch guard runs *before* the file is read, so an add against a
defective backlog can leave a freshly-cut feature branch behind even though it writes nothing to the
backlog. That is accepted — the guard exists precisely to keep a write off the base branch, and it
cannot know in advance whether the write will happen — but it means the "mutates nothing" guarantee
is scoped to `openspec/backlog.json`, not to the repository.

Two orderings are load-bearing. The `model:` parse must precede the branch guard, so an invalid token
never leaves a freshly-cut branch behind — the ordering every other token-carrying ptp command uses.
And validation (step 3) must precede id allocation and every mutation, so that the writer-eligibility
decision is made before anything is written: allocating an id over a duplicate or unparseable id is
undefined, and writing detected edges into a graph already carrying a cycle or a dangling edge would
bury the defect under new state. Note the asymmetry `0036_01` imposes — the id-space defects stop the
add outright, while the five writer-eligible structural defects only suppress detection, because a
backlog that is defective in those ways must still be repairable through ptp.

`/ptp:backlog-add` spawns nothing of its own — the skill is invoked inline in the main run's own
context — so wrapping it in a `ptp-run-at-model` main run consumes exactly one Agent nesting level
and introduces no nesting hazard. This is the ordinary case (`/ptp:plan`, `/ptp:brainstorm`), and it
is explicitly **unlike** `/ptp:backlog-run` in slice `0036_04`, which must stay unwrapped because
`/ptp:full` spends the nesting budget itself.

**Why `opus.high` rather than something cheaper.** A detected edge is durable: additive-only
semantics mean nothing corrects it but a human, and the edge set is the sole input to run ordering,
which then executes `/ptp:full` against the repository. The input set is small and bounded, so the
cost is bounded too, and the standard `model:` token is available to downgrade a particular
invocation. This is an assumption, recorded as such in §7.

## 3. The composed entry

```jsonc
{
  "id": "BK-0007",                  // allocated by 0036_01's id allocation
  "title": "Per-epic telemetry rollup",   // derived, 1-8 words, non-empty, for the /ptp:backlog view
  "description": "<the user's request text, substantively verbatim>",
  "status": "pending",
  "dependsOn": [],                  // populated by detection in the same write
  "dependencyEvidence": {},         // populated by detection in the same write
  "dependencyRejected": [],
  "changeEpics": [],
  "attributionWarnings": [],
  "runBaseline": null,
  "createdAt": "<now, UTC ISO-8601>",
  "updatedAt": "<same instant>",
  "notes": ""
}
```

`description` is not a summary. Assumption 9 of the epic brainstorm makes it the free-text request
`/ptp:full` receives verbatim when `/ptp:backlog-run` eventually takes the epic, so paraphrasing it
here silently degrades the input to every downstream planning run. `title` is the derived label: one
to eight words, human-readable, and **never empty** — `0036_01` classifies a present-but-empty title
as a `malformed-entry`, and since its writer-eligibility rule lets writes past non-`id` malformed
fields, nothing downstream would refuse an entry we composed badly. The composed entry must satisfy
the schema it is written under.

## 4. The detection pipeline

### 4.1 Phase 1 — assemble the bounded input set

Exactly three sources. Sources 2 and 3 are **names only**; source 1 is the backlog's own prose, which
is deliberately read in full because it carries almost all the detection signal:

1. Every backlog entry's `title` and `description` (including the subject entry's).
2. The capability-name list from `npx -y openspec list --specs` (~23 short strings today).
3. The active change-folder ids under `openspec/changes/`.

Never a full spec body, never a change artifact (`proposal.md` / `design.md` / `tasks.md`), never a
source file. This bound is **decided** by §10 Q2 of the epic brainstorm and is transcribed, not
re-derived. The `--specs` list is kept deliberately: it is one CLI call whose cost is negligible next
to the backlog text already being read, and capability overlap between two epics is the
highest-signal edge available.

### 4.2 Phase 2 — propose candidates in both directions

For the subject entry `E` and every other entry `T`, two candidates are considered:

- **forward**: `E depends on T` — write-target `E`
- **reverse**: `T depends on E` — write-target `T`

Both directions are evaluated on **every** add and every edit on which detection runs. Not "may be" —
**must be**. The single exception is the §2-step-3 suppression case, where a writer-eligible
structural defect in the loaded file means detection does not run at all and no candidate is
proposed in either direction; there is no other ground for skipping or narrowing it. The
permissive phrasing elsewhere in the source brainstorm ("detection is *allowed* to write that edge
onto Y") governs only whether writing to another entry is permissible at all; it does not make the
analysis optional.

What this buys is precise and worth not overclaiming: detection is LLM judgment and is **not**
reproducible — the same add run twice may propose different edges. Mandating both directions fixes
the **candidate scope**, so a missing edge always reflects a judgment call rather than an operation
that never looked. The determinism the design actually guarantees is downstream: given a saved file,
ready-set computation and ordering are pure functions of it, because they read only materialized
fields.

### 4.3 Phase 3 — filter each candidate against its write-target

For a candidate `A depends on B`, the **write-target is `A`** — the entry whose `dependsOn` array
would gain `B`. Every check below is evaluated against `A`, whichever entry the invocation nominally
targets.

| Condition on candidate `A → B` | Outcome |
|---|---|
| `B` is not an existing backlog entry id | **refuse**, report `unknown-id` |
| `A` and `B` are the same entry | **refuse**, report `self-edge` |
| `B ∈ A.dependencyRejected` | **refuse**, report `rejected-by-target` |
| `A.status` ∈ { `done`, `in-progress` } | **refuse**, report `target-status` with `A`'s status |
| `B ∈ A.dependsOn` already | **skip** as a no-op — not a refusal, nothing to report beyond "already present" |

Two rows are **backstops, not routine outcomes**. `unknown-id` and `self-edge` are unreachable from
detection-proposed candidates — Phase 2 draws every endpoint from the existing entry set and never
pairs the subject with itself, and a file already holding a dangling or self edge is a
writer-eligible structural defect that suppresses detection entirely (§2 step 3) — the add still
proceeds, but no candidate is
ever evaluated. They stay in the table because this contract is
reused unchanged by `/ptp:backlog-edit` (`0036_03`), whose candidate edges can come from user input;
if either fires against a detection-proposed candidate it signals a contract violation upstream, not
an ordinary refusal.

The rows are **ordered**: the already-present check runs *first* and settles the candidate outright,
ahead of every refusal check. Otherwise an already-present edge on a `done` or `in-progress` target
matches two rows at once — no-op and `target-status` refusal — and the outcome would be undefined.
Precedence resolves it in the only coherent direction: detection is attempting no write there, and the
refusal checks govern attempted writes only. The case is reachable under `/ptp:backlog-edit`, which
re-runs this same contract over entries that already carry edges.

**These labels are detection-refusal grounds, not validation problem codes.** `unknown-id`,
`self-edge`, and `cycle` are also three of `0036_01`'s fixed validation problem codes, and the two
vocabularies must not be conflated: a validation problem is a defect *already in the file*, which per
§2 step 3 either STOPs the add (fatal and id-space defects) or suppresses detection while the add
proceeds (writer-eligible structural defects), whereas a refusal ground describes a *candidate
edge detection
declined to write* to a file whose graph was sound enough for detection to run at all. Detection does not report
refusals through the validator and does not raise validation problems.

The **write-target keying** of `dependencyRejected` is the subtle one and is the precise case the
field exists to prevent. A user editing `Y` removes the `Y → X` edge, which lands `X` in
`Y.dependencyRejected`. Later, an unrelated `/ptp:backlog-add` or `/ptp:backlog-edit` of `X` proposes
the reverse candidate `Y depends on X` — and it must be refused, because the write-target is `Y` and
`Y` rejected it. Keying the check on the *invocation's* entry instead would let a rejection be
resurrected from the other end of the edge, and the user could never win.

The **status rule** restricts automatic writes to targets that are `pending`, `blocked`, or
`cancelled`. An edge onto a `done` entry asserts an ordering that has already been violated (the work
shipped without the prerequisite) and is unenforceable by construction, since only `pending` entries
enter the ready set. An edge onto an `in-progress` entry is worse: that epic is running now and the
runner is mid-write on it. Neither is silently dropped — both are reported with the target's status,
so a real dependency noticed too late reaches the user, who may record it deliberately through
`/ptp:backlog-edit` (a status-aware human act, which on a `done` target documents history rather than
schedules work). The forward direction is unaffected in practice: the subject of an add is a
brand-new `pending` entry.

`cancelled` is deliberately on the permissive side of the line even though it, like `done`, is a
status no work will run from. The difference is reversibility: a cancelled entry can be revived back
to `pending` (`/ptp:backlog-edit`, slice `0036_03`), at which point an edge written onto it becomes
live and enforceable, so recording it now is useful rather than inert. A `done` entry has no
corresponding revival — the work already shipped — so an edge onto it could only ever document a
violated ordering. `blocked` is permissive for the same reason as `cancelled`, one step nearer.

### 4.4 Phase 4 — one atomic cycle check over the complete candidate set

Let `G` be the directed graph of every existing `dependsOn` edge, and `C` the set of candidates that
survived phase 3. Test `G ∪ C` for cycles **once**.

- acyclic → every candidate in `C` is accepted
- cyclic → **every** candidate in `C` is discarded together, and the report names the candidate cycle

This phase presumes `G` itself is sound. When the loaded file already carries a writer-eligible
structural defect, §2 step 3 has already suppressed detection outright, so `C` is empty and this
check never has to separate a pre-existing cycle from one the candidates introduced.

Edge-by-edge checking is specifically wrong here, and this is the failure it prevents: bidirectional
detection can propose `X → Y` and `Y → X` in one operation. Each is individually acyclic against the
pre-existing graph; together they are a cycle. Validating them one at a time would accept whichever
was examined first and reject the other, making the file a function of evaluation order rather than
of the analysis.

**The all-or-nothing unit is `C`, not the invocation.** Entry creation (here) and the user's explicit
field edit (under `/ptp:backlog-edit`) are a separate write that still proceeds. Refusing the whole
invocation would throw away the user's free-text request over a detector artifact and force a retype;
the atomicity concern is entirely about not writing a validated subset of edges. So a cycle-refusing
add still yields the new entry, with `dependsOn: []`, plus a report naming the cycle.

### 4.5 Phase 5 — apply and persist

For each accepted candidate `A → B`:

1. append `B` to `A.dependsOn`
2. set `A.dependencyEvidence[B]` to a one-line rationale naming the input that grounded it
3. bump `A.updatedAt`

Then persist through `0036_01`'s whole-file read-modify-write. Every accepted edge, every evidence
line, and the new entry land in **one** write — there is no intermediate state in which the entry
exists without its detected edges.

Evidence rationales cite the input that produced them, e.g.:

```jsonc
"dependencyEvidence": {
  "BK-0002": "both target the telemetry capability (openspec list --specs)",
  "BK-0005": "BK-0005's description introduces the backlog schema this epic extends"
}
```

## 5. Additive-only, as prohibitions

Detection **MAY**:

- add an edge `B` to `A.dependsOn` when `B ∉ A.dependsOn` and `B ∉ A.dependencyRejected`
- write `A.dependencyEvidence[B]` for an edge it just added
- bump `updatedAt` on entries it modified

Detection **MUST NOT**:

- remove any id from any `dependsOn`
- rewrite an edge it added earlier, or overwrite the `dependencyEvidence` entry of an edge already
  present in `dependsOn` — with one narrow exception: a **residual** entry, whose key names an edge
  *absent* from `dependsOn`, is replaced by the current rationale when detection adds that very edge
  in this operation. (Without it, adding an edge whose stale evidence a hand edit left behind would
  have to both write a current rationale and preserve the old value.) A residual entry whose edge
  detection is *not* adding is left exactly as found — repairing it is a user act
- write an evidence entry for an edge it did not add in this operation
- write to `dependencyRejected` — removal is only ever a user act via `/ptp:backlog-edit`
- modify `status`, `changeEpics`, `attributionWarnings`, `runBaseline`, `id`, or `createdAt`
- modify `title`, `description`, or `notes` on **any** entry, the subject included — detection writes
  only edges, evidence, and `updatedAt`. Composing those fields on the subject is the invoking
  command's primary write under its own contract, not an act of detection

The asymmetry is deliberate. A stale extra edge only over-serializes the run — the work still happens,
in a more conservative order. A detector empowered to delete edges could silently un-order genuinely
dependent work, on the same non-reproducible judgment that created the edge. Consequence accepted
explicitly: an edge detected on flawed reasoning persists until a human removes it.

**Evidence as provenance.** Because detection writes evidence for exactly the edges it adds and never
for others, `dependencyEvidence[B]` present on `A` means "detected", absent means "user-entered" — but
this is a convention detection upholds over *its own* writes, not an invariant of the file. The
backlog is hand-editable, and `0036_01`'s validator only requires an evidence key to name an existing
entry; it does not tie the key to an edge in `dependsOn`. So a hand-written file can carry evidence
for a user-entered edge or a residual entry for a removed one, and detection may not repair either
(the additive-only prohibitions forbid it). The marker is therefore load-bearing for nothing:
ordering ignores it — `dependsOn` is the single authoritative edge set — and it exists as
non-authoritative audit metadata only. It is specifically *not* a proof of authorship a later pass may
rely on, since a hand edit can leave an edge marked or unmarked either way. Keeping the marker honest across *removal* and *re-add* is
`/ptp:backlog-edit`'s obligation (slice `0036_03`): removing an edge deletes its evidence entry in the
same write, and a user re-adding a previously-detected edge leaves evidence absent, because the edge is
user-entered *now* whatever its history.

## 6. The report

Non-silent is the whole point — the failure mode to avoid is editing a record the user did not ask
about, or dropping a refused edge, without saying so. The report states:

- the created entry's id, title, and status
- **every entry modified**, named — the new entry and every reverse-edge target, so a write the user
  did not request is never invisible
- for each written edge: direction, the two ids, and its evidence line
- **every refused candidate**, with its ground: `unknown-id`, `self-edge`, `rejected-by-target`,
  `target-status` (naming the target's status), or `cycle` (naming the cycle, with the whole candidate
  set discarded)
- when no other entries existed, an explicit "no other entries to compare against" rather than silence
- the next step (`/ptp:backlog` to view, `/ptp:backlog-edit` to adjust). The command never chains into
  `/ptp:backlog-run`.

## 7. Assumptions made autonomously in this slice

1. **`/ptp:backlog-add` wraps in a `ptp-run-at-model` main run at `opus.high`**, with the standard
   `model:` override token. Detection is durable, non-self-correcting judgment feeding run order.
   Nesting is safe because the command spawns nothing itself.
2. **The branch name on `master`/`main` derives from a ≤5-kebab-word summary of the request**, since
   no change id exists — the derivation `/ptp:analyze` already uses.
3. **A cycle among candidates discards the edges but still creates the entry.** The alternative
   (refuse the whole add) discards the user's request over a detector artifact. Recorded here because
   the source brainstorm's phrase "refuses the whole mutation atomically" is about the edge set.
4. **`description` is the request text substantively verbatim; `title` is a derived ≤8-word label.**
   Forced by assumption 9 of the epic brainstorm — `description` is what `/ptp:full` later receives.
5. **Validation outcomes follow `0036_01`'s writer-eligibility rule**, not a stricter one: id-space
   defects STOP the add; writer-eligible structural defects let the add proceed but suppress
   detection entirely
   and are reported. Nothing is ever repaired by this slice.
6. **No duplicate/near-duplicate entry detection.** YAGNI; deduplication is a user judgment.
7. **This slice adds no `plugin-docs` spec delta.** The README obligation is carried as a requirement
   inside the `backlog` spec, so four concurrently-planned slices do not author competing
   `plugin-docs` deltas. The README edit itself is still made.
8. **A candidate already present in the write-target's `dependsOn` is a no-op, not a refusal** — it is
   the ordinary re-detection case and does not belong in the refusal list.
9. **The plugin version bump is an epic-level concern.** If a sibling slice has already bumped
   `.claude-plugin/plugin.json` / `marketplace.json` for this epic, this slice does not bump again.

## 8. What could go wrong

| Risk | Handling |
|---|---|
| Applied before `0036_01` lands — no `ptp-backlog` skill, no `backlog` spec | Task 1 is a precondition check that STOPs; never create a stub skill |
| Detection restated in the command as well as the skill | Explicit hard rule in `commands/backlog-add.md`; the verification step diffs for restatement |
| Reverse edge written onto a running epic | Phase-3 status rule refuses `in-progress` and `done` targets and reports them |
| Rejection resurrected from the other end of an edge | Phase-3 keys `dependencyRejected` on the write-target, not the invocation's subject |
| Order-dependent edge writes | Phase-4 single atomic check over `G ∪ C`; no per-edge validation anywhere |
| User's request lost to a detector artifact | Entry creation is a separate write from the candidate set |
| Input-set creep (someone "improves" detection by reading spec bodies) | The bound is written as a normative requirement with an explicit never-list, not as guidance |
