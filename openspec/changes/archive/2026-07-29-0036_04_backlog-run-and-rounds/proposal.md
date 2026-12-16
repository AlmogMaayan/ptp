# 0036_04_backlog-run-and-rounds

## Why

The backlog slices `0036_01`–`0036_03` give ptp a durable, validated, hand-auditable list of future
epics with materialized dependency edges — and nothing that *runs* them. This slice adds the runner:
`/ptp:backlog-run [rounds:{count}]`, which walks the backlog in dependency order and drives each
ready epic through `/ptp:full`, default five epics per invocation.

The runner is the one genuinely dangerous half of the backlog capability. Everything else touches a
single JSON file; this drives `/ptp:full` repeatedly against the working tree. Two constraints make
it easy to get wrong in ways nothing would catch, and both are why the design is written down before
a line of it is authored:

- **Nesting.** `/ptp:full` already spawns subagents *and* launches the `ptp-full-apply` Workflow.
  Wrapping the runner in a `ptp-run-at-model` main run — ptp's default shape for a write command —
  would make the first epic's Workflow launch throw. The runner must be an **unwrapped**
  outer-session command, which is the opposite of the house pattern and therefore must be stated,
  not inferred.
- **Blast radius.** `/ptp:full` never commits and never archives, so five of them back-to-back leave
  five epics of uncommitted, unarchived work on one branch. v1 accepts this deliberately and
  announces it loudly rather than inventing a per-epic ship or branch step.

## What Changes

- Add `skills/ptp-backlog-run/SKILL.md` — the owner skill for the runner: the `rounds:{count}` token,
  the recompute-after-every-epic loop over the ready set **whose definition and order `ptp-backlog`
  owns** (`0036_01`; referenced here, never restated), the unwrapped-outer-session execution contract, the
  single up-front branch guard and blast-radius announcement, the per-epic `ptp-full` invocation, the
  halt-on-non-convergence gate, the two-write status write-back protocol, the terminal-state
  classification, and the three-bucket terminal report.
- Add `commands/backlog-run.md` — a thin entry point that resolves `codex.mode`, parses and strips
  `rounds:`, resolves the `parallel.mode` posture, runs the branch guard once, and defers all
  methodology to the skill.
- Add the **`backlog-run` capability spec** — deliberately separate from the `backlog` capability
  that `0036_01`–`0036_03` define, because the maintenance half and the execution half have wildly
  different blast radii and should be reviewable and revisable independently.
- Introduce the `rounds:{count}` per-invocation token: default 5, grammar and refusal contract reused
  **verbatim by reference** from `ptp-run-at-model`'s two-stage detect-then-validate `fast:` section,
  with the body validated as a positive integer ≥ 1. Owned by the `ptp-backlog-run` skill, following
  the `parallel:` / `ptp-parallel-fanout` ownership precedent.
- Update `README.md` — command catalog entry, Quick-reference line, a `rounds:{count}` bullet in
  **Per-invocation switches**, a Skills-table row for `ptp-backlog-run`, and a version-history entry.
- Bump the **patch version** in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` —
  version fields only. Neither manifest gains a command list: command discovery is automatic.
- Name the **v2 inter-epic hook seam** explicitly in the spec as a documentation-only extension
  point, and record branch-per-epic as explicitly rejected.

## Context

Part of splitting `0035_01_epic-backlog-management` into slices `0036_01_backlog-schema-skill-view`, `0036_02_backlog-add-and-detection`, `0036_03_backlog-edit-and-recovery`, `0036_04_backlog-run-and-rounds`. This slice depends on: 0036_01_backlog-schema-skill-view, 0036_03_backlog-edit-and-recovery.

- Slice brainstorm: `openspec/changes/0036_04_backlog-run-and-rounds/brainstorm.md`
- Epic brainstorm (Option A, §4.3–§4.5, §7, §9, §10):
  `openspec/brainstorms/0035_01_epic-backlog-management-brainstorm.md`
- Consumed, not modified: `skills/ptp-run-at-model/SKILL.md` (the token grammar and the nesting
  caveat), `skills/ptp-branch-guard/SKILL.md`, `skills/ptp-codex-mode/SKILL.md`,
  `skills/ptp-full/SKILL.md`, `skills/ptp-full-apply/SKILL.md`,
  `skills/ptp-parallel-fanout/SKILL.md`, `skills/ptp-change-selector/SKILL.md`.
- Consumed from sibling slices: the `openspec/backlog.json` schema, the `ptp-backlog` skill's
  whole-file read-modify-write IO protocol and validator, **and its ready-set + deterministic-order
  definition** (all `0036_01` — see that slice's design § 10.1, which moved ready-set ownership to
  `ptp-backlog` so the read-only view and this runner share one rule), and the reconciliation /
  disposition gate that reads what this runner writes (`0036_03`).

**Why the slicing landed here.** The epic brainstorm's §10 Q1 proposed three slices
(file+schema+view / add+edit+detection / run+`rounds:`+docs). The fan-out realized it as **four**, by
splitting the middle slice into add-and-detection (`0036_02`) and edit-and-recovery (`0036_03`). This
slice is the brainstorm's third slice, unchanged in scope. Q1 is hereby confirmed: the runner is
plannable independently of `0036_02`, because it reads no detection logic — it reads only
materialized fields (§4.2's writer-never-a-reader rule). It is **not** independent of `0036_01` (the
schema and IO it writes through) or `0036_03` (whose reconciliation gate reads the exact field shapes
this runner leaves behind).

## Goals

- `/ptp:backlog-run` runs entirely in the real outer session, consumes **zero** Agent nesting levels,
  and never wraps itself or any individual epic in a `ptp-run-at-model` main run — so each epic's
  `/ptp:full` reaches its own per-slice subagents and its `ptp-full-apply` Workflow launch as the one
  permitted nesting level.
- A `rounds:{count}` token anywhere in the argument text sets the round cap for that invocation only;
  absent → 5; a recognized-but-invalid body refuses **before** the branch guard and before any file
  write.
- The ready set is **recomputed from the re-read file after every epic**, so one invocation walks a
  dependency chain instead of processing a single epic.
- Ordering adds nothing to `ptp-backlog`'s rule: the sequence the runner produces is exactly that
  definition applied at each recomputation, so it stays deterministic for a given saved file and can
  never diverge from what `/ptp:backlog` displays.
- Every epic the runner takes is recorded in exactly **two durable writes** after the `in-progress`
  write, in the exact field shapes `0036_03`'s reconciliation gate reads, so no crash window loses
  the backlog↔change link.
- A `/ptp:full` that does not fully converge marks its epic `blocked` and **halts the whole run** — no
  epic ever starts on top of unreviewed code.
- Under-supply, blocked-predecessor starvation, and structural starvation are three distinct,
  mechanically-classified terminal states, each with a non-zero-information report.
- The terminal report uses the backlog-level buckets `processed` / `halted` / `never-started`, with
  each `processed`/`halted` epic's own `ptp-full-apply` three-bucket per-slice report nested
  underneath **verbatim when that output exists**. Four rows have no three-bucket output and say so
  rather than fabricating buckets: a `never-started` epic (ran no `/ptp:full`), a halt on an
  **absent** report, a halt on an **empty** one, and a halt at **plan convergence** — which never
  entered the apply phase and instead nests `/ptp:full`'s own STOP report. The spec's report
  requirement is authoritative on how each is labelled.
- The command never commits, pushes, merges, archives, or deploys, and says so in its pre-run
  announcement and again in its terminal report.

## Non-goals

- The backlog file, its schema, its validator, its IO protocol, id allocation, **the ready-set
  definition and its deterministic order**, and the read-only `/ptp:backlog` view — `0036_01`. This
  slice references the ready-set rule; it does not define or restate it.
- `/ptp:backlog-add` and dependency detection — `0036_02`.
- `/ptp:backlog-edit`, the reconciliation gate, the disposition availability table, and the
  stale-entry recovery flow — `0036_03`. This slice **writes the shapes that gate reads**; it never
  performs a recovery, never resets an entry, and never dispositions an `attributionWarnings` entry.
- A `backlog.rounds` config key. §10 Q3 decides this **deferred to v2**; `rounds` is token-only in
  v1, so no `config` spec enumeration changes.
- Any inter-epic hook, per-epic archive/deploy, or per-epic branch. The seam is *named*; nothing is
  built.
- Fan-out across backlog epics, and any runner-level `model:` / `fast:` / `parallel:` token.
- Auto-retry of `blocked` epics, and auto-revival of `cancelled` ones.
- Adding backlog ids to the `epic:` / `story:` selector grammar.
- Modifying `ptp-change-selector`, `ptp-run-at-model`, `ptp-branch-guard`, `ptp-codex-mode`,
  `ptp-full`, `ptp-full-apply`, or `ptp-parallel-fanout`.

## Alternatives considered

**(ii) Ship between epics — call `/ptp:archive-and-deploy` after each epic.** This is the *right*
long-term shape: it already archives through the gates, refuses on `master`/`main`, and never
self-approves a PR, and it would dissolve the pile-up entirely. Rejected for v1 because it turns
`/ptp:backlog-run` into a **committing, merging, deploying** command — a categorically larger blast
radius than the request asked for, and one whose failure modes (a merge conflict five epics deep, a
half-deployed backlog) are far worse than an unreviewable branch. Risk: high; effort: medium;
reversibility: poor once users depend on auto-shipping. **Recorded as the intended v2 seam**, and the
v1 loop's per-epic boundary is placed so as to accommodate the hook rather than preclude it.

**(iii) Cut a branch per epic.** Superficially the cleanest answer to the pile-up. Rejected as
**actively dangerous** as things stand: `ptp-branch-prep` **stashes** the working tree and switches
to the base branch, which would strand the previous epic's uncommitted work in a stash. Recorded
explicitly so a later reader does not rediscover the stash hazard the hard way. Risk: high (silent
data displacement); effort: low; reversibility: good, but the damage is done per-run.

**Wrap `/ptp:backlog-run` in a `ptp-run-at-model` main run**, the way nearly every ptp write command
is wrapped. Rejected on the nesting rule: `ptp-run-at-model`'s own *Nesting caveat* states a command
whose work spawns a subagent or a Workflow cannot be naively wrapped, and `/ptp:full` does **both**.
The wrapper would become "the outer session", and the first epic's Workflow launch would throw — the
recommended design would not run at all. Cost accepted: the runner cannot take a `model:` or `fast:`
token. For `model:` that is structural — taking one implies wrapping. For `fast:` it is a v1 scope
decision rather than an impossibility (`ptp-full` declares `fast` as an ordinary inline input), and the
proposal states it that way rather than overclaiming.

**Fan out across backlog epics** under `ptp-parallel-fanout`. Rejected structurally, not
probabilistically: the contract's first safety condition is provably disjoint write sets, and backlog
epics write shared source *and* have dependency edges on each other. Stated as forbidden rather than
left to inference.

**A `backlog.rounds` config key.** Rejected for v1 per §10 Q3, which records the cost of adding it
later: the `config` spec obliges *every* enumeration in `skills/ptp-config/SKILL.md` and
`commands/config.md` to be updated in one pass. Cheap to retrofit, provided it is one pass — so
deferring costs nothing now.

**Auto-retry a `blocked` epic on the next invocation.** Rejected per §10 Q8: a failing epic silently
retried in a loop is the worst version of this command. Reset is an explicit `/ptp:backlog-edit` act
(`0036_03`).

**A confirmation gate before the run** (mirroring `/ptp:full-apply`'s no-arg scope confirmation).
Rejected in favor of **announcement-only**: the scope here is already bounded by `rounds` (default 5)
and by the file's own ready set, and the rest of the `full` family is autonomous once invoked. The
counter-precedent is named honestly in `design.md` §9 rather than hidden.

**Fold `backlog-run` into the `backlog` capability spec.** Rejected: the read/edit half and the
execute half have different blast radii and different reviewers' concerns, and three sibling slices
are concurrently editing the `backlog` spec. A separate capability keeps this slice's spec surface
conflict-free and independently revisable.

## Design

`proposal.md > Design` is the summary; `design.md` is the drill-down.

**Shape.** A thin `commands/backlog-run.md` and a fat `skills/ptp-backlog-run/SKILL.md`, exactly like
`commands/full.md` / `skills/ptp-full/SKILL.md`. The command owns only the outer-session
preconditions (token parse, `codex.mode`, branch guard) and defers everything else.

**The nine-step outer-session flow**, all in the real outer session, none of it wrapped:

1. Resolve `codex.mode` once, up front (`ptp-codex-mode`). `required` with no `codex` on PATH →
   **STOP** before any write, so no entry is ever marked `blocked` for a missing CLI. This is a
   **fail-fast gate, not a hand-off**: `ptp-full` takes no `codex.mode` input and resolves the mode
   itself from the same layered config, idempotently.
2. Parse and strip `rounds:{count}`; refuse on a recognized-but-invalid body or two candidates. Then
   refuse on any non-whitespace residual argument text — the command takes no selector and no other
   token, and silently ignoring a stray `fast:on` would be worse than refusing it.
3. Resolve the `parallel` posture once from layered `parallel.mode` (no `parallel:` token is
   accepted); the value is held fixed for the invocation and supplied to every epic's `ptp-full`.
4. `ptp-branch-guard`, once, for the whole run.
5. Read and validate `openspec/backlog.json` through the `ptp-backlog` skill. Absent file or zero
   epics → STOP as a no-op *with respect to the backlog file* pointing at `/ptp:backlog-add`. **Any**
   problem the validator reports → STOP naming its `ptp-backlog` code; the runner never guesses past
   one and never reproduces that code vocabulary. This is deliberately **stricter** than `0036_01`'s
   writer-eligibility rule, which permits a writer to proceed over the five **writer-eligible
   structural defects** — the runner declines that eligibility because it *consumes* the dependency
   graph rather than repairing it. Both STOPs fire **after** the branch guard, so their "nothing was
   written" guarantee is scoped to `openspec/backlog.json` and neither is described as having left the
   repository untouched.
6. Compute the ready set and the order **using `ptp-backlog`'s definition** (`0036_01`, referenced
   never restated); classify a zero-ready result.
7. Emit the blast-radius announcement — effective `rounds` and its source, the branch, the projected
   epic list, the explicit "all of this lands on one branch, uncommitted and unarchived", and what the
   user must do afterwards.
8. Loop at most N times: **re-read and re-validate the file**, recompute the ready set, take the
   first ready epic, write `in-progress` + `runBaseline`, invoke the `ptp-full` **skill inline**,
   WRITE 1 (`changeEpics` + `attributionWarnings`, status still `in-progress`), decide convergence
   mechanically, WRITE 2 (`done` or `blocked` + clear `runBaseline`), halt on non-convergence.
9. Terminal report: `processed` / `halted` / `never-started`, with each **`processed`/`halted`**
   epic's `ptp-full-apply` three-bucket report nested verbatim underneath **when it exists**. Four
   rows have none: a `never-started` row ran no `/ptp:full`; a halt caused by an absent report; a halt
   caused by an empty one; and a halt at plan convergence, which nests `/ptp:full`'s own STOP report
   instead. Each such row is labelled per the spec rather than filled with fabricated buckets.

**Why two writes and not one.** WRITE 1 exists so that a `/ptp:full` which did not converge — or a
session killed immediately after it returned — never loses the link to the change folders it minted.
Coalescing the two writes would mean a crash in that window orphans real change folders from the
backlog entry that produced them, which is exactly what `runBaseline` and the `0036_03`
reconciliation gate exist to prevent.

**Attribution.** `/ptp:full`'s in-session terminal report is authoritative; a before/after folder diff
of `openspec/changes/` is a corroborating cross-check only. Ids the report names are recorded
`terminal-report`; diff prefixes the report did **not** explain are persisted to
`attributionWarnings` and **never** unioned into `changeEpics`; a wholly absent report makes the diff
the only evidence there is, so its prefixes are recorded `folder-diff-unconfirmed` and the entry is
flagged attribution-unconfirmed in the report. WRITE 1 **merges** into whatever `changeEpics` the
entry already holds rather than replacing it: an epic re-taken after a `blocked` → `pending` reset
still carries the prior attempt's ids, which `0036_03` retains in full and which are the only durable
record that the epic is not a clean slate.

**The `runBaseline` prefix set has exactly one definition, and it is not this slice's.** The runner
writes the snapshot; `ptp-backlog` owns what it contains. `0036_03` diffs against it with
`recovered = current \ runBaseline` and requires the identical definition on both sides, so a
membership rule stated here could disagree with the one stated there — and a baseline narrower than
the set it is diffed against would sweep every unrelated change prefix into a crashed entry.

**Convergence is mechanical, never a judgment call.** Every slice in `ptp-full-apply`'s `processed`
bucket → converged → `done`. Anything else — a slice in `applied (review pending)` or
`never-started`, a plan-convergence STOP that never entered the apply phase, an empty or absent
report, a mixed report — → not converged → `blocked` + halt.

## Risks & edge cases

- **The unwrapped contract is a single sentence away from being broken.** If an implementer adds
  "run this via `ptp-run-at-model` at `opus.high`" — the reflex for every other ptp write command —
  the first epic's Workflow launch throws and the command never works. Mitigated by stating the
  contract as a numbered, spec-level requirement with its own scenarios, by an explicit hard rule in
  both the skill and the command, and by the `model:`/`fast:`-token prohibition that makes the
  wrapping temptation visibly absent.
- **Two levels of "parallel" are easy to conflate.** Fan-out across *backlog epics* is forbidden;
  `/ptp:full`'s own Phase-A per-slice fan-out *inside one epic* is unchanged and still governed by
  `parallel.mode`. Both are stated, with a scenario for each, because reading "no fan-out" as
  "disable `parallel.mode`" would silently regress `/ptp:full`.
- **A one-shot ready set silently defeats the whole command.** On the chain
  `BK-0001 ← BK-0002 ← BK-0003`, computing the ready set once yields exactly one epic and a
  `rounds:5` run processes one. Mitigated by making recomputation-from-the-re-read-file a spec
  requirement with its own chain scenario.
- **A `codex.mode=required` environment failure could have marked a real epic `blocked`.** Resolving
  the mode as an up-front guaranteed-abort precondition — before the branch guard and before any
  status write — keeps an environment problem out of the backlog file. The gate is deliberately not
  described as passing a pre-resolved mode into `ptp-full`: that skill declares no such input and
  this slice may not modify it, so each epic re-resolves the identical value itself.
- **Writing `notes` could clobber user text.** The runner records a halt's terminal state by
  **appending** a single line to `notes`, never replacing existing content; it writes `notes` nowhere
  else. A dedicated per-attempt field is a v2 seam owned by `0036_01`'s schema, not something this
  slice invents.
- **A long run diverging from the file on disk.** The file is re-read and re-validated at every
  recomputation, so a hand-edit present at that re-read is caught rather than silently overwritten
  from a stale in-memory model; a mid-run validation defect halts the run with everything processed so
  far reported. The guarantee stops there: `0036_01`'s IO protocol is whole-file read-modify-write
  **with no locking**, so an edit landing after a re-read and before the next write may still be
  overwritten. Re-reading shrinks the window to one iteration rather than closing it.
- **`rounds:` has no upper bound in v1.** `rounds:100` is accepted; the ready set and the pre-run
  announcement are the mitigation, and the loop stops at exhaustion anyway. Recorded as an assumption
  rather than a hidden cap.
- **A second definition of the `runBaseline` prefix set would be silently catastrophic.** The failure
  is invisible until a crash, and then it is severe: if the baseline is computed over a narrower set
  than `0036_03`'s reconciliation compares it against, `recovered` contains every prefix in the
  difference — potentially every archived change in the repository — each appended to the crashed
  entry as `folder-diff-unconfirmed`. Mitigated by refusing to state a membership rule anywhere in
  this slice and citing `ptp-backlog` as the sole owner, with a precondition task that STOPs if that
  definition is not present.
- **WRITE 1 could silently undo `0036_03`'s retention.** A reset epic returns to `pending` still
  carrying the prior attempt's `changeEpics`, and `0036_03` persists no attempt boundary, so a
  replacing write on the re-take would destroy that record irrecoverably. Mitigated by specifying
  WRITE 1 as a merge that never drops, prunes, or relabels an id it did not itself add.
- **The runner is stricter than the writer-eligibility rule permits, which reads as a contradiction
  unless stated.** `0036_01` says a writer `SHALL NOT` refuse over the five writer-eligible structural
  defects; the runner STOPs on all of them. Mitigated by stating the divergence and its ground — the
  eligibility protects the *repair* path, and the runner consumes the dependency graph rather than
  repairing it — in the spec, the design, and here.
- **Cross-slice validation caveat.** `specs/backlog-run/spec.md` refers to the `backlog` capability
  and to `/ptp:backlog-edit` by name. Those live in sibling slices being planned concurrently, so
  those references are prose, never spec-delta dependencies — this slice's `openspec validate
  --strict` neither requires nor asserts their presence.

## Impact

- **Spec capabilities:** new `backlog-run`
  (`openspec/changes/0036_04_backlog-run-and-rounds/specs/backlog-run/spec.md`). The `backlog`
  capability from `0036_01`–`0036_03` is **referenced, not modified**. `run-at-model`,
  `parallel-fanout`, `change-selector`, `codex-mode`, and `branch-guard` are referenced and
  unmodified.
- **`plugin-docs` obligation:** discharged by a documentation requirement inside the `backlog-run`
  spec rather than a separate `plugin-docs` delta, so four concurrently-planned sibling slices do not
  contend for one spec file. The README obligations themselves (catalog, Quick-reference, switches
  bullet) are unchanged in kind.
- **Backwards compatibility:** fully additive. No existing command, skill, workflow, or agent changes
  behavior. Nothing runs unless the user invokes `/ptp:backlog-run`.
- **Docs:** `README.md` gains a catalog entry, a Quick-reference line, a `rounds:{count}` bullet under
  **Per-invocation switches**, a `ptp-backlog-run` Skills-table row, and a version-history entry.
- **Manifests:** `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` take a patch
  version bump and nothing else — no command registration, since discovery is automatic.
- **Config:** none. No new parameter, so the `config` spec's "every enumeration agrees" obligation is
  untouched.
- **Telemetry:** none of its own. Each epic's `/ptp:full` brackets its own runs through the existing
  protocol; the runner starts no main run and so brackets nothing.
- **Migration:** none.

## Success criteria

- `skills/ptp-backlog-run/SKILL.md` and `commands/backlog-run.md` exist, and the command restates no
  methodology the skill owns.
- The skill states the four-point execution contract verbatim in substance: outer session only, zero
  nesting levels consumed, `ptp-full` invoked **inline as a skill**, and no runner-level
  `model:`/`fast:` token.
- Both files carry a hard rule forbidding wrapping the runner — or any individual epic — in a
  `ptp-run-at-model` main run, and forbidding fan-out across epics.
- The `rounds:` section defines the token by **reference** to `ptp-run-at-model`'s `fast:` section and
  states only the deltas (integer body ≥ 1, absent → 5).
- `rounds:0`, `rounds:-1`, `rounds:5.5`, `rounds:abc`, `rounds:`, and two `rounds:` candidates each
  abort before the branch guard and before any file write, and refuse with the `rounds:` message
  reporting every detected candidate whenever the precondition sequence reaches step 2 — the
  `codex.mode` gate is step 1, so a `required` mode with no `codex` on PATH aborts first, also before
  the guard.
- `Rounds:3` falls through as absent (so `rounds:` resolves to the default 5) and is then refused as
  residual argument text before the branch guard — the fall-through settles candidate detection, not
  whether the run proceeds.
- The skill **references** `ptp-backlog`'s ready-set and deterministic-order definition (`0036_01`)
  and contains no satisfaction table, ordering rule, or determinism claim of its own — only the
  antichain reading note, labelled as a note on that rule.
- The recomputation requirement names the `BK-0001 ← BK-0002 ← BK-0003` chain case explicitly.
- The **six** loop-terminal states — rounds-exhausted, under-supply, blocked-predecessor starvation,
  structural starvation, halted, and the **file-defect halt** (a mid-run re-read failing validation,
  the mid-loop counterpart of the pre-loop STOP) — are each defined with their own report; starvation reachability is
  **transitive**, cycles are a validation STOP rather than a starvation state, and structural
  starvation is documented as the complement of blocked-predecessor starvation and provably
  unreachable on a validated file.
- The two-write protocol is stated as two **separate durable writes** with the reason coalescing is
  forbidden, and the field shapes match what `0036_03`'s gate reads.
- The report mapping table matches the **epic brainstorm's §7** exactly (drilled down in
  `design.md` §10) and `applied (review pending)` appears **only** nested inside an epic's own report,
  never as a backlog-level bucket.
- The v2 inter-epic seam is named explicitly, marked documentation-only, with
  `/ptp:archive-and-deploy` as the intended filler and branch-per-epic recorded as rejected with the
  stash hazard stated.
- `README.md` contains all five obligations: the catalog entry, the Quick-reference line, the
  `rounds:{count}` bullet, the `ptp-backlog-run` Skills-table row, and the version-history entry.
- `npx -y openspec validate 0036_04_backlog-run-and-rounds --strict` passes.
