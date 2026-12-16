# 0042_01 — Drop the epic-dependency graph from the backlog

## Why

ptp's epic backlog carries a dependency feature that costs far more than it returns.

Three of the entry schema's thirteen fields (`dependsOn`, `dependencyEvidence`, `dependencyRejected`)
exist only to hold it. Four of the validator's nine problem codes (`unknown-id`, `self-edge`, `cycle`,
`depends-and-rejected`) exist only to police it. A **five-phase, ~250-line detection contract** —
bounded input set, mandatory bidirectional candidate proposal, a five-row write-target filter, an
atomic whole-candidate-set cycle check, additive-only prohibitions, an evidence-provenance convention,
and a non-silent report obligation — exists only to populate it. Two of `/ptp:backlog-run`'s six
loop-terminal states, one of `/ptp:backlog-edit`'s four guards, an entire class of user edge edits, a
topological ready-set pass, and two cells of `/ptp:backlog`'s entries table all hang off it.

What the user gets for that is an ordering hint produced by **non-reproducible LLM judgment**. The
contract says so itself: *"Detection is LLM judgment and is not reproducible: the same add run twice
may legitimately propose different edges."* And because detection is deliberately additive-only, *"an
edge detected on flawed reasoning persists until a human removes it"* — a wrong edge is durable, and
removing it takes a separate `/ptp:backlog-edit` invocation that then permanently rejects the pair.
The realistic failure mode is a backlog quietly over-serialized by edges nobody asked for.

Meanwhile the same contract is about to be **migrated to GitHub Projects** (epic `0042`), where there
is no carrier for any of the three fields. Carrying the graph across that migration would mean either
inventing a board-shaped encoding for a feature of dubious value, or shipping a backend that silently
drops it. Deleting it **first**, while the backlog is still a single local JSON file that is trivial to
reason about, means the migration carries a materially smaller contract — and every deletion here is
independently grep-verifiable, which it would not be once a board is in the loop.

## What Changes

**Schema.** The entry object goes from **thirteen** recognized fields to **ten**: `dependsOn`,
`dependencyEvidence`, and `dependencyRejected` are removed. `version` stays `1`.

**Validator.** Nine problem codes become **five** — `unparseable-file`, `unsupported-version`,
`malformed-file` (fatal); `duplicate-id`, `malformed-entry` (structural). The four graph codes are
deleted. The fatal/structural split survives with the graph half of the structural class's definition
removed. The writer-eligibility rule keeps its shape (refuse past any fatal problem, past
`duplicate-id`, and past a `malformed-entry` on an entry's `id`); the set on its permissive side
collapses from **five** writer-eligible structural defects to **one** — a `malformed-entry` on a
non-`id` field.

**Ready set.** An entry is ready when its `status` is `pending`. The ready set is the `pending` entries
in ascending numeric `BK-NNNN` order. No satisfaction table, no predicate over another entry's status,
**no topological pass**. The observable order is unchanged.

**Detection.** The whole *Dependency detection* section of `ptp-backlog` — all five phases, the
additive-only rules, the evidence-provenance convention, and the report obligation — is deleted.
`/ptp:backlog-add` loses its detection step; `/ptp:backlog-edit` loses its re-detection step and its
edge-settle rules.

**Transitions.** The eight-row table is unchanged in its rows. **Guard 3** — the `cancelled` →
`pending` inversion refusal, whose predicate is literally *"any entry listing this id in
`dependsOn`"* — is deleted, so row 7 becomes unconditional and the guard count goes 4 → 3. The other
three survive and are **renumbered 1–2–3**, so the resume row's guard is cited as guard **3** rather
than guard 4 in the six files that name it (`design.md` §3.4 — a label rename, not a behavior change;
row numbers do not move). All three lose their dependency-shaped rationale halves — guards 1 and 2
their "unblocks dependents" clauses, the resume guard its "`done` unblocks dependents" — and keep the
unreviewed-code-on-the-branch and no-durable-proof grounds that were always load-bearing.

**`/ptp:backlog-edit`.** The mutation vocabulary reduces to three classes — field edits
(`title`/`description`/`notes`), status transitions, recovery dispositions. Edge add/remove, the
`dependencyRejected` settle, the `dependencyEvidence` delete, the re-add clear, the
`depends-and-rejected` pre-write check, and the introduces-only cycle check are all deleted. The fixed
step order goes from **eight** steps to **seven**.

**`/ptp:backlog`.** The entries table loses its `dependsOn` cell and its unsatisfied-blockers cell.
The ready-set suppression requirement loses blocked-predecessor starvation, leaving **empty backlog**
as its only non-defect condition.

**`/ptp:backlog-run`.** Six loop-terminal states become **four** — `rounds exhausted`, `under-supply`,
`halted`, `file-defect halt`. Blocked-predecessor starvation and structural starvation are both
deleted (their shared premise, *"the ready set is empty **and** `pending` entries remain"*, is now a
contradiction). The remaining-ready count collapses from two derivations to one.

**Legacy data.** A `backlog.json` written by an older ptp keeps its three dependency fields
**verbatim**, through `ptp-backlog`'s existing unrecognized-key preservation rule. They are never
reported, never stripped, never migrated — and never read.

## Context

The backlog was built across `0036_01`–`0036_04` and extended by `0038_01`. It lives in
`skills/ptp-backlog/SKILL.md` (the contract), four commands, two consumer skills, and three published
capabilities (`backlog`, `backlog-run`, `backlog-continue`).

Part of splitting the GitHub-Projects-backlog migration into slices 0042_01_drop-dependency-graph, 0042_02_github-projects-config-preflight, 0042_03_github-projects-read-path, 0042_04_github-projects-write-path-and-wiring. This slice has no dependencies.

This slice deliberately runs **first**, and **while the backlog is still file-backed**. It changes
nothing about where or how the backlog is stored: after it lands, the store is still
`openspec/backlog.json`, read and written by the same whole-file read-modify-write protocol. Its whole
job is to make the contract the later slices migrate smaller.

A previous six-slice **dual-backend** attempt at this epic (`0041_01`–`0041_06`) was planned, fully
reviewed, and then superseded by the decision to make GitHub Projects the only store. Its folders are
preserved under `openspec/superseded/`. For this slice only one part of it is live evidence:
`openspec/superseded/0041_04_github-projects-read-path/design.md` §1.7 and §5 independently derived
which problem codes survive when the graph codes go, and the identical *"pending entries in ascending
`BK-NNNN` order, no topological pass"* ready-set formulation — including two wrong readings of it
worth inheriting. Everything in those folders about store abstraction, backend registries, capability
flags, and dual-backend scoping is dead and is not consulted.

## Goals

1. Remove the dependency feature **completely** — no vestigial field, no vestigial code, no rule
   defined in terms of a deleted one.
2. Leave the backlog **working end to end** on the existing file store: add, view, edit, run, and
   continue all behave, with a strictly simpler ready rule.
3. Make every deletion **grep-verifiable** on its own.
4. Preserve **the dependency data** — each key with its name and its complete value, nested structure
   included — in any `backlog.json` a published-plugin user already holds. Not byte-for-byte at the
   *file* level: the document is reserialized canonically on every write, so whitespace, indentation,
   and key placement are not retained, exactly as `ptp-backlog`'s unrecognized-key rule already says.
5. Land matching `REMOVED` / `MODIFIED` deltas in `specs/backlog` and `specs/backlog-run` so the
   published capabilities stop describing a feature that no longer exists.

## Non-goals

- **Anything GitHub.** No `backlog.system` config key, no MCP dispatch, no board, no store
  abstraction, no backend registry, no capability flag. Slices `0042_02`–`0042_04` own all of it.
- **No change to where or how the backlog is stored.** Same path, same format, same IO protocol.
- **No replacement ordering mechanism.** No `priority` field, no manual ordering token, no
  "prerequisites" free-text convention. The ascending-id order is the whole order.
- **No schema version bump.** `version` stays `1`.
- **No migration tooling.** No command, flag, or prompt that rewrites an existing `backlog.json`.
- **No change to `blocked` as a status**, to `changeEpics` / `attributionWarnings` / `runBaseline`, or
  to the recovery-and-reconciliation machinery.
- **No new command, no new capability, no new config key, no new problem code.**

## Alternatives considered

### A. Deprecate in place — keep the fields, stop populating them

Leave `dependsOn` / `dependencyEvidence` / `dependencyRejected` in the schema and the validator, keep
all nine problem codes, but delete only the detector and mark the fields "user-maintained, no longer
auto-populated".

**Tradeoff.** Cheapest diff, and it preserves a hand-editing affordance for a user who genuinely wants
to serialize two epics. But it keeps **every single thing this slice exists to delete**: the four graph
codes, the cycle detector, the topological pass, guard 3, the edge-edit machinery, the starvation
states, the `dependsOn` view cells. The migration would carry all of it. And it produces the worst
possible contract to explain — a graph the system maintains, validates, orders by, and refuses writes
over, that nothing ever writes. **Rejected:** it pays the full complexity cost for none of the
benefit, and leaves the follow-on slices exactly where they started.

### B. Do the deletion inside the GitHub migration, not before it

Ship `0042_02`–`0042_04` first and let the Projects backend simply not carry the graph, as the
superseded `0041_04` design did with its `dependencyTracking: false` declaration.

**Tradeoff.** One fewer slice, and no interim state. But it forces exactly the thing this epic's
simplification was meant to end: a contract that has to describe **two** ready sets, **two** meanings
for four problem codes ("vacuous on this backend"), and a detection contract that is defined in full
and then declared never-invoked. The superseded design needed ~120 lines of §1.7 prose to say
carefully that the dependency conjunct is *not* evaluated-and-vacuously-true — prose that exists only
because the graph was still in the contract. It also makes every deletion verifiable only *through* a
board, when it could be verified with `grep`. **Rejected:** it makes the migration slice strictly
harder for no gain, and the interim state (file backend, no graph) is a perfectly coherent shipped
product.

### C. Replace the graph with a lighter ordering primitive — a `priority` integer, or a `blockedBy`
free-text note

Delete the machinery but keep *some* affordance for "do this one first".

**Tradeoff.** Preserves the user-facing intent at a fraction of the cost, and a `priority` integer
needs no detector, no cycle check, and no graph codes. But it is **new scope in a deletion slice**: a
new field, a new sort key, a new validation rule, a new `/ptp:backlog-edit` mutation class, a new view
cell, and a new question for `0042_03` about where it lives on a board. No evidence exists that users
want it — the graph was auto-derived, so nobody has ever expressed an ordering preference by hand.
**Rejected as YAGNI:** ascending id order is already a stable, predictable, user-controllable order
(you add epics in the order you want them run), and if a real need appears later it can be added on
its own evidence.

## Design

Full detail in `design.md`. The shape:

**One deletion, propagated.** `dependsOn` is the root. Every other deletion in this slice is reachable
from it by asking *"does this rule have a non-dependency reason to exist?"* Where the answer is no, the
rule goes; where it is yes-but-partly, the rationale is edited and the rule stays. That question is
answered explicitly for each of the ~20 affected rules in `design.md` §2, so no deletion is a judgment
call at apply time.

**`ptp-backlog` is edited first and everything else follows it.** The skill owns the schema, the
codes, the split, writer eligibility, the ready set, detection, the transition table, and recovery.
Four commands and two consumer skills cite it. Editing the owner first means the citing files are
reconciled against a settled contract rather than against each other.

**Three things survive that look like they should not.** `blocked` (produced by a non-converged
`/ptp:full`, not by a dependency — see `design.md` §3); the fatal/structural split (both surviving
structural codes still withhold the ready set, and `status` now carries the entire readiness predicate,
so withholding is *more* load-bearing than before); and the named concept *writer-eligible structural
defect*, now a one-member set, because three commands cite it by name and an unnamed special case
would be worse.

**Legacy data rides the existing unknown-key rule.** No new machinery: three names simply stop being
recognized, and `ptp-backlog`'s existing preservation rule — *preserved with name and complete value
intact, emitted after the recognized keys in ascending lexicographic order, and not a validation
problem* — does the rest.

## Risks & edge cases

| # | Risk | Mitigation |
|---|---|---|
| 1 | **A user's existing backlog silently loses its ordering.** A file carrying a real edge chain will, after this lands, present every `pending` entry as ready at once. A `/ptp:backlog-run rounds:5` could then run five epics in id order rather than dependency order. | Not preventable and **not papered over**. The README version-history entry states it explicitly as a behavior change, and the `/ptp:backlog` view no longer shows a `dependsOn` cell that would imply otherwise. Users who need an order add epics in that order. |
| 2 | **Dropped data.** The three fields carry user-visible content (evidence rationales, deliberate rejections). | Each key is **preserved with its name and its complete value** as an unrecognized key through every read-modify-write. Nothing is stripped or rewritten. The claim is scoped to the **data**, not the file's lexical form — the document is reserialized canonically, so layout changes while every value survives. |
| 3 | **A rule left defined in terms of a deleted one.** E.g. keeping structural starvation, which is defined as blocked-predecessor starvation's complement, or keeping guard 3's bypass 1, which is an edge removal. | `design.md` §2 enumerates every dependent rule with its disposition; `tasks.md` 8.2 greps for each deleted token across `skills/`, `commands/`, and `README.md`. **Four residuals carry no sweepable token** and are therefore dispositioned by name and asserted by hand in task 8.4a: the `done` → `cancelled` parenthetical *"`done` already satisfied dependents' edges"*, the resume guard's *"`done` unblocks dependents"*, the recovery gate's *"fields **or edges**"*, and the writer-eligibility lockout's remove-the-cycle-edge example. |
| 4 | **Count drift.** The prose says "nine codes", "thirteen fields", "five writer-eligible structural defects", "six terminal states", "four guards", "eight steps" in many places, several of them in dense README version-history paragraphs. | Every count is listed in `design.md` §8 with its new value and every location that states it; a dedicated task sweeps them. The **guard renumber** (4 → 3 on the resume row) is the one rename that carries no deleted token, so it gets its own enumeration in `design.md` §3.4 and its own sweep in `tasks.md` 8.1a. |
| 5 | **A published requirement is left describing a deleted feature.** | **Twenty-four** `backlog` requirements and **eight** `backlog-run` requirements are dispositioned individually in the deltas — `REMOVED` where the whole requirement is dependency-shaped (11), `MODIFIED` where only part is (**21**). Of the nine remaining `backlog` requirements, eight carry no dependency content of any kind; the one **judgment call** left alone is the historical scope note *This change ships the backlog contract without a writer*, which records what slice `0036_01` shipped, and the delta preamble says so. |
| 6 | **Over-deletion — removing `blocked`, or the recovery machinery, because they are adjacent to the graph.** | `design.md` §3 and §4 argue explicitly for their survival, row by row. |
| 7 | **`/ptp:backlog-continue` breakage.** Its skill twice cites the graph. | Both are incidental (a "no decision reads a `dependsOn` edge" reassurance, and a "detection's trigger is unmet" note). Both become vacuous and are deleted; its **published requirements are untouched**, so it needs no spec delta. |
| 8 | **A residual `cycle` in unrelated prose.** The word appears in the repo in non-graph senses (review loops, iteration caps). | The verification grep targets the graph-sense tokens (`dependsOn`, `dependencyEvidence`, `dependencyRejected`, `unknown-id`, `self-edge`, `depends-and-rejected`) and inspects `cycle` hits by hand rather than counting them. |

## Impact

**Modified — the contract**
- `skills/ptp-backlog/SKILL.md` — the largest edit: schema table, canonical write, validation section,
  fatal/structural split, writer eligibility, ready set, the entire *Dependency detection* section
  (deleted), guard 3 (deleted), guards 1 and 2 (rationale), and the frontmatter `description`.

**Modified — consumers**
- `commands/backlog.md`, `commands/backlog-add.md`, `commands/backlog-edit.md`
- `commands/backlog-continue.md` — **label only**: its two "row 8, guard 4" citations become "guard 3"
  under the renumber. It carries no dependency prose.
- `skills/ptp-backlog-run/SKILL.md`, `skills/ptp-backlog-continue/SKILL.md`
- `README.md` — the `/ptp:backlog-add` and `/ptp:backlog-edit` catalog entries, the `/ptp:backlog-run`
  catalog entry, the `/ptp:backlog-continue` entry's guard label, the Quick-reference lines, the three
  backlog **Skills-table rows** (which restate the nine-code vocabulary, the whole detection contract,
  four guards, six terminal states, and guard 4), and a new version-history row stating the behavior
  change. The `/ptp:plan-multiple` entry's "in dependency order" is a change-slice order and is left
  alone.
- `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` — patch version bump only.

**Unmodified, deliberately**
- `commands/backlog-run.md` (carries no dependency prose and cites no guard by number).
- `openspec/specs/backlog-continue/spec.md` — no published requirement of that capability mentions the
  graph, and it cites the resume transition as *row 8* rather than by guard number, so the renumber
  does not reach it either.
- `ptp-change-selector`, `ptp-run-at-model`, `ptp-branch-guard`, `ptp-codex-mode`,
  `ptp-parallel-fanout`, `ptp-config`.
- `openspec/backlog.json` — does not exist in this repository, and this change does not create it.

**Spec deltas**
- `specs/backlog/spec.md` — 11 `REMOVED`, 13 `MODIFIED`.
- `specs/backlog-run/spec.md` — 8 `MODIFIED`, 0 `REMOVED`.

## Success criteria

1. `grep -rn "dependsOn\|dependencyEvidence\|dependencyRejected"` over `skills/`, `commands/`, and
   `README.md` returns **zero** hits (bar the 0.2.13–0.2.15 version-history rows). `openspec/specs/`
   is **not** in that scope: this slice edits no published spec by hand, so those files still carry
   every token until `/ptp:archive` syncs the deltas — asserted separately by `tasks.md` 8.7.
2. The same over `unknown-id`, `self-edge`, and `depends-and-rejected` returns **zero** hits; every
   surviving `cycle` hit is a non-graph sense (review/iteration).
2a. `grep -rn "guard 4\|guards 1–3"` over the same scope returns hits **only** inside the 0.2.17
   version-history row — the renumber carries no deleted token, so it needs its own sweep.
3. `skills/ptp-backlog/SKILL.md` states exactly **five** problem codes, **ten** entry fields, **eight**
   transition-table rows, and **three** guards, and contains no *Dependency detection* section.
4. `ptp-backlog`'s ready set reads `status` alone, is ordered by ascending numeric `BK-NNNN`, and
   states that no topological pass is performed.
5. `skills/ptp-backlog-run/SKILL.md` and this change's **`specs/backlog-run` delta** enumerate exactly
   **four** loop-terminal states. `openspec/specs/backlog-run/spec.md` still enumerates six for the
   whole life of the apply — it is never hand-edited and is rewritten only when `/ptp:archive` syncs
   the delta — so its four-state assertion is **deferred to after archive** (`tasks.md` 8.7), exactly
   like criteria 1–2's spec-scope carve-out.
6. `commands/backlog-add.md` describes no detection step; `commands/backlog-edit.md` describes
   **seven** ordered steps and **three** mutation classes.
7. `blocked` is still written by the runner's non-convergence halt and by recovery's `claim`, and is
   still read by the reset, the cancellation, and `/ptp:backlog-continue`'s row 8.
8. The unrecognized-key preservation rule is unchanged, and the release note states that a legacy
   file's dependency fields are preserved but ignored.
9. `npx -y openspec validate 0042_01_drop-dependency-graph --strict` passes.

## Source

- Brainstorm: `openspec/changes/0042_01_drop-dependency-graph/brainstorm.md`
- Design: `openspec/changes/0042_01_drop-dependency-graph/design.md`
- Owning contract under edit: `skills/ptp-backlog/SKILL.md`
- Published capabilities under edit: `openspec/specs/backlog/spec.md`,
  `openspec/specs/backlog-run/spec.md`
- Originating changes: `0036_01` (schema, codes, ready set, view), `0036_02` (detection,
  `/ptp:backlog-add`), `0036_03` (`/ptp:backlog-edit`, transitions, recovery), `0036_04`
  (`/ptp:backlog-run`), `0038_01` (`/ptp:backlog-continue`, row 8)
- Prior-art evidence, partially live: `openspec/superseded/0041_04_github-projects-read-path/design.md`
  §1.7 and §5 — the surviving-code analysis and the graph-free ready-set formulation. Everything in
  `openspec/superseded/` about store abstraction, backend registries, capability flags, and
  dual-backend scoping is superseded and was not consulted.
- Part of splitting the GitHub-Projects-backlog migration into slices 0042_01_drop-dependency-graph, 0042_02_github-projects-config-preflight, 0042_03_github-projects-read-path, 0042_04_github-projects-write-path-and-wiring. This slice has no dependencies.
