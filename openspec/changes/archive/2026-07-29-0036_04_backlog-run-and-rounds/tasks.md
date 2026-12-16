# Tasks — 0036_04_backlog-run-and-rounds

Sequential. Each task is independently verifiable. This slice is **additive**: it creates one skill,
one command, one capability spec, and README documentation. It **consumes** the `backlog` capability
from `0036_01`/`0036_03` and **must not redefine** any part of it, and it **references but never
modifies** `ptp-run-at-model`, `ptp-branch-guard`, `ptp-codex-mode`, `ptp-change-selector`,
`ptp-full`, `ptp-full-apply`, and `ptp-parallel-fanout`.

This is a prose-artifact repo: the deliverables are markdown skill/command/spec/README text, so each
task's test cycle is a **Verify** assertion over the written text plus, at the end,
`npx -y openspec validate 0036_04_backlog-run-and-rounds --strict`.

## Global constraints

Copied verbatim from the design; every task's requirements implicitly include these.

- `/ptp:backlog-run` is **UNWRAPPED**: outer session only, **zero** Agent nesting levels consumed,
  never wrapped in a `ptp-run-at-model` main run — its own or per-epic.
- Each epic is run by invoking the **`ptp-full` skill inline**, never a nested agent that runs the
  `/ptp:full` command.
- `rounds:` default **5**; body valid iff `^[0-9]+$` **and** value ≥ 1; absent → 5.
- The runner takes **no** `model:` / `fast:` / `parallel:` token and **no** selector.
- **One** branch guard for the whole run. Never commits, pushes, merges, archives, or deploys.
- Two separate durable writes after the `in-progress` write; **never coalesced**.
- WRITE 1 **merges** into existing `changeEpics` / `attributionWarnings`; it never replaces them.
- WRITE 2 is the runner's **only** `runBaseline` clear; `0036_03`'s clears are **every** settling edit
  of a stale `in-progress` entry, not the disposition edit alone.
- The `runBaseline` prefix-set membership rule is **`ptp-backlog`'s**; this slice states none.
- The status transition table and the validator's problem-code vocabulary are **`ptp-backlog`'s**;
  this slice cites and never restates them.
- Backlog-level buckets are `processed` / `halted` / `never-started`; `applied (review pending)`
  never appears at backlog level.
- Grammar mechanics are stated **by reference** to `ptp-run-at-model` § *Optional caller-side `fast:`
  switch*, never restated.
- The **ready-set definition and its deterministic order belong to `ptp-backlog`** (`0036_01`) and are
  stated **by reference**, never restated — this slice owns only the recompute-after-every-epic loop
  over that ready set.

## File structure

| File | Responsibility |
|---|---|
| `skills/ptp-backlog-run/SKILL.md` | **create** — the fat owner skill: token, execution contract, recomputation loop (ordering itself is referenced from `ptp-backlog`, not owned), writes, classification, report, v2 seam |
| `commands/backlog-run.md` | **create** — the thin entry point: preconditions and delegation only |
| `openspec/changes/0036_04_backlog-run-and-rounds/specs/backlog-run/spec.md` | **created at plan time** — the capability spec delta; tasks verify the implementation matches it |
| `README.md` | **modify** — catalog, Quick-reference, `rounds:` switch bullet, Skills row, version history |
| `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` | **modify** — patch version bump only; **no** command list |

## 1. Preconditions

- [x] 1.1 Confirm `skills/ptp-backlog/SKILL.md` exists (from `0036_01`) and read its file location,
      schema, whole-file read-modify-write IO protocol, and validator. **Verify:** the field names
      this slice writes — `status`, `changeEpics` (with its `{ id, attribution }` element shape and
      three-valued `attribution`), `attributionWarnings`, `runBaseline`, `notes` — all resolve to
      real schema fields. **Also verify** that skill states the **ready-set definition and its
      deterministic order** (`0036_01` design § 10.1 moved that ownership into `ptp-backlog`), since
      this slice references rather than defines it. **Also verify** that skill carries (a) the
      **4-digit change-prefix set definition** the `runBaseline` snapshot uses — the single definition
      `/ptp:backlog-edit`'s reconciliation diffs against — and (b) the **status transition table** with
      its performer column. If any is missing, **STOP**: this slice cannot land before `0036_01`, and
      it must never supply a second, local copy of either.
- [x] 1.2 Confirm `commands/backlog-edit.md` (from `0036_03`) exists and read its reconciliation
      gate. **Verify:** the gate keys on *any* `changeEpics` id whatever its attribution, **or** any
      undispositioned `attributionWarnings` entry — the shape §8.7 of `design.md` obliges this runner
      to produce. If the gate keys only on unconfirmed ids, **STOP and report the mismatch** rather
      than changing what this runner writes.
- [x] 1.3 Re-read `skills/ptp-run-at-model/SKILL.md` § *Optional caller-side `fast:` switch* and its
      *Nesting caveat*. **Verify:** both section titles resolve, so the by-reference citations in
      tasks 2 and 3 point at real headings.
- [x] 1.4 Re-read `skills/ptp-full-apply/SKILL.md`'s three-bucket terminal report. **Verify:** the
      bucket names `processed`, `applied (review pending)`, and `never-started` are quoted exactly as
      that skill writes them, since this slice nests them verbatim.

## 2. Create `skills/ptp-backlog-run/SKILL.md` — contract and token

- [x] 2.1 Create the skill with frontmatter (`name: ptp-backlog-run`, a description naming what it
      owns: the `rounds:` token, the recompute-after-every-epic loop over `ptp-backlog`'s ready set
      (whose definition and ordering this skill does **not** own), the unwrapped-outer-session
      execution contract, the per-epic inline `ptp-full` invocation, the halt gate, the two-write
      status write-back, and the terminal report) plus a *Purpose* section. **Verify:** the
      description says the runner is never wrapped in a `ptp-run-at-model` main run.
- [x] 2.2 Write the **execution contract** as four numbered points, matching the spec requirement
      *"`/ptp:backlog-run` is an unwrapped outer-session command"*: (1) outer session only, zero
      nesting levels, performs the parse / guard / file IO / loop itself, never wraps itself or any
      epic; (2) invokes the `ptp-full` **skill inline**; (3) `ptp-full`'s own per-slice subagents and
      `ptp-full-apply` Workflow launch are the one permitted nesting level; (4) no runner-level
      `model:` / `fast:` token in v1. **Verify:** all four points are present and numbered, and the
      text names the Workflow-launch throw that wrapping would cause, citing `ptp-run-at-model`'s
      *Nesting caveat*.
- [x] 2.3 Add the nesting-budget diagram from `design.md` §1 (outer session level 0 → `ptp-full`
      inline still level 0 → its spawns level 1; wrapped runner → its spawns level 2 → throws).
      **Verify:** both the permitted and the forbidden shape appear, with the failing one marked.
- [x] 2.4 Write the **`rounds:{count}` token** section. State ownership (this skill owns the token,
      per the `parallel:` / `ptp-parallel-fanout` precedent), then define grammar, detect-then-validate
      recognition, lowercase-prefix-only candidacy, at-most-one-candidate with all-candidates
      reporting, recognized-but-invalid-refuses, and strip-before-use ordering **by reference** to
      `skills/ptp-run-at-model/SKILL.md` § *Optional caller-side `fast:` switch* ("read `rounds:` for
      `fast:`"). **Verify:** none of those mechanics is restated in this file — a reader must be sent
      to `ptp-run-at-model` for each.
- [x] 2.5 State the four token **deltas** only: integer body `^[0-9]+$` with value ≥ 1 (leading zeros
      accepted, `rounds:05` = 5); absent → **default 5** (absent has a positive meaning, unlike
      `fast:`); persists nothing and there is no `backlog.rounds` config key in v1; one round = one
      backlog epic, counting epics **started**, so a halt consumes the invocation. **Verify:** the
      deltas list has exactly these four items and the file contains no configuration-parameter
      registration.
- [x] 2.6 Add the worked recognition table from `design.md` §3, covering absent, `rounds:1`,
      `rounds:5`, `rounds:05`, `rounds:100`, `rounds:0`, `rounds:-1`, `rounds:5.5`, `rounds:abc`,
      `rounds:`, two candidates, `Rounds:3`, and `backgrounds:3`. Label it explicitly as **worked
      examples of `ptp-run-at-model`'s rules applied to `rounds:`, not a restatement of them**, and
      state the **scoped** precedence rule: if a row disagrees with `ptp-run-at-model` on a mechanic
      **that skill owns** (candidacy, lowercase-prefix, at-most-one, strip ordering,
      recognized-but-invalid-refuses) then that skill wins and the row is the bug — but the
      **body-validity verdict** in every row is this slice's delta 1 and is owned here, since
      `ptp-run-at-model` supplies the consequence of an invalid body and not the predicate for one.
      **Verify:** every invalid row says REFUSE, no invalid row falls through to the default, and the
      label plus the **scoped** precedence sentence are both present — so the table cannot be read as
      the second enumeration task 2.4 forbids, and no reader is sent to `ptp-run-at-model` for the
      `rounds:0` verdict.
- [x] 2.7 Write the **residual-argument refusal**: no selector, no backlog id, no `model:`/`fast:`/
      `parallel:` token; any non-whitespace residue after the strip refuses, naming the residue and
      why no other token is accepted, **keeping the two reasons distinct**: `model:` is structurally
      impossible (it means spawning a main run — wrapping), while `fast:` and `parallel:` are a v1
      scope decision, since `ptp-full` declares both as ordinary inline inputs and either could be
      threaded through without a wrapper — and note they are declined on **different** grounds: `fast`
      has **no** config key and is therefore fixed to `false`, while `parallel` is resolved from
      `parallel.mode`. **Verify:** no sentence claims a `fast:` or `parallel:` token would force a
      wrapper or would imply fan-out across epics, and none describes `fast` as config-derived; the
      section states the residue is never silently ignored, and
      names the `fast:on` case explicitly.

## 3. `skills/ptp-backlog-run/SKILL.md` — preconditions, ordering, loop

- [x] 3.1 Write the **precondition order**: (1) resolve `codex.mode` once per `ptp-codex-mode`,
      `required` + missing `codex` → STOP with no work and no writes — a **fail-fast gate, not a
      hand-off**, since `ptp-full` declares no `codex.mode` input and resolves it itself,
      idempotently, from the same layered config; (2) parse and strip `rounds:` then apply the
      residual refusal; (4) `ptp-branch-guard` **once** for the whole run. (Step 3 — the `parallel`
      posture resolution — is task 3.1a.) **Verify:** both aborting
      preconditions are documented as preceding the guard; the text states the reason the gate exists
      (an environment failure aborts before WRITE 0, so it never marks a backlog entry `blocked`);
      and no sentence claims a pre-resolved `codex.mode` is passed into `ptp-full`.
- [x] 3.1a Write the **`parallel` posture resolution** as **step 3** of the precondition sequence —
      after the `rounds:` parse/refusal and **before** the branch guard, matching the spec's
      "exactly this order" list and `design.md` §1: the runner resolves `parallel.mode` from layered
      ptp config in the outer session, accepting **no** `parallel:` token of its own, and holds the
      resulting `on`/`off` posture fixed for the whole invocation — one resolution per run, not one
      per epic, so every epic behaves identically. **Verify:** the step is numbered 3 in the same
      sequence as task 3.1's steps, is noted as aborting nothing, and states that the same posture
      value is supplied to every inline `ptp-full` invocation as that skill's declared `parallel`
      input.
- [x] 3.2 Write the **backlog load and validation gate**: read and validate via the `ptp-backlog`
      skill; absent file or zero epics → STOP as a no-op **with respect to the backlog file**, pointing
      at `/ptp:backlog-add`; **any** problem the validator reports → STOP naming it by its
      `ptp-backlog` code, never guessing past it. State the **stricter-than-eligible posture**: this
      gate STOPs on all five of `0036_02`'s **writer-eligible structural defects**, which `0036_01`
      says a writer `SHALL NOT` refuse over, because that eligibility exists to keep the *repair* path
      reachable and the runner repairs nothing — it **consumes** the `dependsOn` graph, so a defective
      graph corrupts its input. Note that `0036_01`'s view is already calibrated against this posture.
      Also state the **scoping note**: this gate runs *after* the branch guard, so every "nothing was
      written" claim from here on is scoped to `openspec/backlog.json` and none is described as leaving
      the repository untouched. **Verify:** the empty case is described as a no-op and not as a defect;
      the file re-enumerates **none** of `ptp-backlog`'s validator problem codes; the term
      *writer-eligible structural defects* is used and the divergence is stated as a decision; and the
      scoping note is present.
- [x] 3.3 Write the **ready-set reference** section: state that `ptp-backlog` (`0036_01`) owns the
      ready-set definition **and** the deterministic order, cite it by name, and send the reader
      there — the same by-reference discipline task 2.4 applies to the `rounds:` grammar. State why:
      `/ptp:backlog` and `/ptp:backlog-run` must never disagree about which epics are ready, so one
      rule has one owner. **Verify:** the section contains **no** satisfaction table (no `done` /
      `cancelled` / `blocked` / `in-progress` / `pending` verdict list), no ordering rule, and no
      determinism claim of its own — a reader is sent to `ptp-backlog` for each.
- [x] 3.4 Add the **antichain reading note**, explicitly labelled a note on `ptp-backlog`'s rule
      rather than a rule of this skill, and stating a **consequence only**: every ready entry already
      has all predecessors satisfied, so the ready set is an antichain with respect to unmet edges —
      therefore nothing constrains the order within the ready set beyond whatever `ptp-backlog`'s own
      tie-break yields, and this skill adds no sort on top of it. **Verify:** the note is present and
      labelled as a reading note, it does **not** name or reproduce the tie-break mechanism (so it
      cannot go stale if `ptp-backlog` changes it), and it points at `ptp-backlog` for the mechanism.
- [x] 3.5 Write the **recomputation** rule: re-read **and** re-validate the file and recompute the
      ready set before **every** iteration; never carry an in-memory model; a mid-run validation
      defect halts the run and reports what was processed. Include the `BK-0001 ← BK-0002 ← BK-0003`
      worked example showing a one-shot ready set would process exactly one epic. **Scope the
      detection claim**: only an edit *present at* the mandated re-read is caught, because `0036_01`'s
      IO is whole-file read-modify-write **with no locking**, so an edit arriving after that read and
      before the next write may go undetected and be overwritten — re-reading shrinks the window to one
      iteration rather than closing it. **Verify:** the
      chain example is present with its "defeats run-epic-after-epic" conclusion, and **no** sentence
      claims every mid-run hand edit is caught.
- [x] 3.6 Write the **terminal-state table** (rounds exhausted / under-supply / blocked-predecessor
      starvation / structural starvation / halted / **file-defect halt**) with the defect column, the
      **halt-takes-control-flow-priority** ordering that makes "exactly one" well defined (a halt
      exits before the cap or the ready set is consulted), the mechanical
      classification question, and the required report content for each. State that the **file-defect
      halt** is the mid-run counterpart of the load-and-validate STOP — the file is re-validated at
      the top of every iteration, so the same defect can end a run that already processed epics, and
      it reports the defect **plus** every epic processed so far, leaving nothing `in-progress` (the
      re-read sits after the previous epic's WRITE 2). State that starvation
      reachability is **transitive** (with the `BK-0003 → BK-0002 → BK-0001` chain as the worked
      case), that cycles/dangling edges are caught by the validation STOP and so never reach this
      classification, and that structural starvation is the exact **complement** of
      blocked-predecessor starvation — carrying the termination argument that makes it unreachable on
      a validated file, and its defence-in-depth reporting.
      Write the classification ladder in full — **halted**, then **rounds exhausted**, then
      **file-defect halt**, then the empty-ready-set trio — and state that it is read off the one way
      the run reached its end, which may be a loop exit **or** a run-start ready set that was already
      empty. State that **under-supply is not reported as clean exhaustion while an `in-progress`
      entry lingers**: its condition tests `pending` only, so a backlog whose sole remaining work is an
      entry left `in-progress` by an earlier crashed run satisfies it, and the report must name those
      entries as un-reconciled and point at `/ptp:backlog-edit` rather than call the backlog exhausted.
      State also that the blocked-predecessor label covers an **`in-progress`** predecessor as readily
      as a `blocked` one, which is why that report prints the blocking entries' **statuses**.
      **Verify:** blocked-predecessor starvation
      is explicitly described as *not* a file defect; the transitive chain case is present; structural
      starvation is **not** defined in terms of cycles; the file-defect halt appears as its own
      classified outcome rather than only as a pre-loop STOP **and occupies its own rung of the
      ladder**; the lingering-`in-progress` caveat on under-supply is present; and **no** precedence
      rule between the two starvation states is stated, because they cannot both hold.
- [x] 3.7 Write the **blast-radius announcement** section with its five required elements and the
      explicit statement that it is an announcement, **not** a confirmation gate — including the
      recorded reason (scope is bounded twice, by the round cap and by the ready set). **Verify:** the
      projected epic list is labelled a projection, and the "one branch, uncommitted, unarchived" and
      "never commits/pushes/merges/archives/deploys" clauses both appear.

## 4. `skills/ptp-backlog-run/SKILL.md` — writes, convergence, report, seam

- [x] 4.1 Write **WRITE 0**: `status: in-progress` **and** `runBaseline` in one write, before
      `ptp-full` is invoked. **Cite** `ptp-backlog`'s 4-digit change-prefix definition for what the
      snapshot contains; state no membership rule here and take no position on whether it covers
      `openspec/changes/archive/`. State the reason: `0036_03` computes
      `recovered = current \ runBaseline` and requires the identical definition on both sides, and a
      baseline narrower than the set it is diffed against would sweep unrelated change prefixes into a
      crashed entry. State that the runner's corroborating after-snapshot uses that same definition.
      **Verify:** the write is described as a single durable write occurring *before* the invocation;
      the snapshot's storage shape defers to `0036_01`'s schema; and the file contains **no** prefix-set
      membership rule of its own and no `archive/` ruling.
- [x] 4.2 Write the **inline `ptp-full` invocation**: exactly that skill's three declared inputs and
      no others — the epic's `description` passed **verbatim** as `big-change-id-or-request`,
      `fast = false`, and the `parallel` posture resolved in task 3.1a. **Verify:** the word
      *verbatim* is used; the section restates that this is a skill invocation, not a spawned agent;
      and it passes **no** `codex.mode` input, matching `skills/ptp-full/SKILL.md`'s Inputs table.
- [x] 4.3 Write **WRITE 1** with the **seven-row** attribution table from `design.md` §8.3 — total over
      the six report×diff combinations, the extra row being a second *present, names ids* case split
      by whether the diff holds an unexplained prefix — plus the two
      asymmetries (a report-named id absent from the diff is **not** a warning; an unexplained diff
      prefix is **never** unioned into `changeEpics`) and the persisted-not-printed rule. **Verify:**
      the absent-report row records `folder-diff-unconfirmed` into `changeEpics` rather than into
      warnings; that **"absent entirely" and "empty" are defined as distinct conditions** — an empty
      report (one that exists but names no slices) takes the "present, names no ids" row, contributing
      **no** `changeEpics` id and routing diff prefixes to `attributionWarnings`, while only a wholly
      absent report yields `folder-diff-unconfirmed` ids; and the section states the runner never
      writes `user-confirmed-reconciliation`. **Also write** the two empty-diff rows —
      *present-names-no-ids over an empty diff* (nothing recorded either side) and *absent report over
      an empty diff* (nothing recorded, but the entry is **still** flagged attribution-unconfirmed,
      because the flag is keyed on the missing report and never on the diff's content) — and the rule
      that **WRITE 1 merges into the entry's existing `changeEpics` and `attributionWarnings` rather
      than replacing them**, since an epic re-taken after a `blocked` → `pending` reset still carries
      the prior attempt's ids, which `0036_03` retains in full while persisting no attempt boundary.
      Also state the **merge-collision attribution rule**: a stored attribution stands, **except** that
      a `folder-diff-unconfirmed` id this attempt's report names is raised to `terminal-report`, and
      `user-confirmed-reconciliation` is **never** overwritten — so the runner only ever raises
      provenance. **Verify:** every report×diff combination has a row; the merge rule states the runner
      never drops or prunes an id it did not itself add; and the collision rule is present, since
      without it "keep the stored attribution" and "report-named ids are `terminal-report`" contradict
      each other on a re-take.
- [x] 4.4 Write the **convergence decision** as a mechanical rule: every slice in `processed` →
      converged; any slice in `applied (review pending)` or `never-started`, a plan-convergence STOP,
      or an empty / absent / mixed report → not converged. Include the all-or-nothing collapse
      justification. **Verify:** the plan-convergence-STOP case is listed explicitly, and the rule is
      labelled as not a judgment call.
- [x] 4.5 Write **WRITE 2**: converged → `done` + clear `runBaseline`; otherwise → `blocked` + append
      one line to `notes` + clear `runBaseline` + **HALT**. State that this is the runner's **only**
      `runBaseline` clear, that the other clears are `0036_03`'s — **every** edit that settles a stale
      `in-progress` entry: any disposition, the **ungated reset** of the availability table's first
      row, and a **cancellation**, so `/ptp:backlog-edit`'s disposition edit is **not** described as
      the sole other clear — and
      that a lingering `runBaseline` therefore means an un-reconciled crashed run and nothing else
      **once no backlog run is live** — carrying the reason the qualifier is required (WRITE 0 makes a
      healthy in-flight run byte-identical on disk to a crashed one, and v1 has no locking).
      **Verify:** the `notes` rule says *append, never replace*, states the runner writes `notes`
      nowhere else, and **no** sentence asserts unconditionally that a lingering `runBaseline` proves
      a crash — the wording matches `0036_01`'s and `0036_03`'s conditional phrasing.
- [x] 4.6 Add the **why-two-writes** paragraph and the **crash-shape table** from `design.md` §8.6–8.7,
      naming `/ptp:backlog-edit`'s gate as the consumer. **Verify:** the text forbids coalescing WRITE
      1 into WRITE 2 and gives the orphaned-folders reason.
- [x] 4.7 State the **runner's transition scope** by **citing** the status transition table owned by
      `ptp-backlog` and taking only the three rows whose performer is `/ptp:backlog-run`
      (`pending` → `in-progress`, `in-progress` → `done`, `in-progress` → `blocked`) — never restating
      the table and never introducing a transition rule of this skill's own. Never resets, never
      revives a `cancelled` entry, never
      retries a `blocked` one, never dispositions an `attributionWarnings` entry. **Verify:** all four
      prohibitions are present.
- [x] 4.8 Write the **terminal report** section: the three-row backlog-level bucket table, the
      explicit non-reuse of `applied (review pending)` at backlog level, the verbatim nesting of each
      **`processed`/`halted`** epic's `ptp-full-apply` per-slice report, the `never-started` row shape
      (id, title, reason never reached — and **no** fabricated empty report, since no `/ptp:full`
      ran), the **`halted`-with-no-report row** shape (labelled "no `/ptp:full` terminal report was
      produced", carrying the `changeEpics` ids WRITE 1 recorded plus the attribution-unconfirmed
      flag, and likewise never fabricating buckets — this row exists because an absent or empty report
      is itself a halt cause per task 4.4), the **`halted`-with-an-empty-report row** shape (labelled
      "`/ptp:full` reported no slices", carrying the recorded `attributionWarnings` prefixes, with
      **no `changeEpics` id contributed by this attempt** (a re-taken entry still shows its retained
      ids) and **no** attribution-unconfirmed flag — distinct from the absent-report row
      because a report that named nothing is evidence, not missing evidence), the
      **`halted`-at-plan-convergence row** shape (labelled "stopped at plan convergence — the apply
      phase was never entered", nesting `/ptp:full`'s own plan-convergence STOP report **verbatim**
      with its per-slice plan-review terminal states and resume pointers, since that run never entered
      the apply phase and so produced no `ptp-full-apply` buckets — and it is **not** an absent- or
      empty-report row), the additional report fields, and the never-report-a-partial-run-as-success
      rule.
      Enumerate the **required report fields** explicitly: terminal state (one of the six), effective
      and consumed round counts, branch name, remaining-ready count **with its as-of-last-validated-read
      semantics** — on a **non-convergence halt**, the last validated read **less the epic just
      halted** (nothing more, since `blocked` satisfies no edge); on **`rounds exhausted`**, the last
      validated read with the runner's own WRITE 2 change applied and the ready set **recomputed** over
      that snapshot per `ptp-backlog`'s rule, because the epic reached `done` and `done` *does* satisfy
      its dependents' edges — merely subtracting it would report 0 on `BK-0001 ← BK-0002` under
      `rounds:1`, hiding the very continuation the report exists to give; both labelled as of that read
      and therefore stale against concurrent edits, and neither constituting the forbidden in-memory
      model; stale-marked on a file-defect halt, where the `never-started` rows take the same
      last-validated-read basis rather than being omitted; and a validated read always exists, so
      there is **no** `unavailable` case — every
      `attributionWarnings` prefix recorded this run, every attribution-unconfirmed entry, the
      nothing-was-committed-or-archived restatement, and the next-step pointers.
      **Verify:** every one of those fields is named in the written section; the remaining-ready count
      is never presented as freshly computed at report time; **no `unavailable` branch is specified**
      for it (stating that no such case exists is fine; providing one is not),
      since the loop is entered only after a validating read and a file-defect halt is by definition a
      mid-run failure, so a last-validated count always exists and is simply marked stale; the bucket
      table matches the spec's table
      row for row; entries already `done`, `cancelled`, or `blocked` before the invocation began are
      stated to be **outside** the three buckets, appearing only where a terminal-state report names
      them; the nested-verbatim rule
      names the per-slice resume hints as surviving, and **all four** rows with no three-bucket output
      — `never-started`, `halted`-with-an-absent-report, `halted`-with-an-empty-report, and
      `halted`-at-plan-convergence — are explicitly excused from nesting `ptp-full-apply` buckets and
      given their own distinct labels, with the plan-convergence row nesting `/ptp:full`'s STOP report
      instead of nothing.
- [x] 4.9 Write the **no-fan-out** section, distinguishing the forbidden backlog-epic level from the
      unchanged `/ptp:full` Phase-A per-slice level, and stating that `ptp-parallel-fanout` is
      referenced and unmodified. **Verify:** both levels are named, so "no fan-out" cannot be misread
      as disabling `parallel.mode`.
- [x] 4.10 Write the **v2 inter-epic seam** note: the boundary after WRITE 2 and before the next
      recomputation, `/ptp:archive-and-deploy` as the intended filler, marked **documentation-only**
      (no hook, no registration point, no config key, no behavior in v1), plus **branch-per-epic
      recorded as explicitly rejected** with the `ptp-branch-prep` stash hazard stated. **Verify:**
      the note says v1 ships nothing at that boundary, so no implementer builds a hook.
- [x] 4.11 Write the skill's **Hard rules** block: never wrapped in a main run; never fans out across
      epics; never commits, pushes, merges, archives, or deploys; one branch guard per run; the two
      writes are never coalesced; WRITE 2 is the only runner-side `runBaseline` clear; a non-converged
      epic halts the whole run; grammar mechanics are never restated. **Verify:** each rule appears
      once, as an imperative.

## 5. Create `commands/backlog-run.md`

- [x] 5.1 Create the command with frontmatter (`description` naming the runner and the `rounds:`
      default of 5; `argument-hint: "[rounds:{count}]"`) and a one-paragraph lead stating that the
      methodology lives in the `ptp-backlog-run` skill and is not restated here. **Verify:** the file
      follows the thin-command shape of `commands/full.md` and restates no ordering, write-protocol,
      or report detail.
- [x] 5.2 Write the **Preconditions** section in the fixed order — `codex.mode`, then `rounds:` parse
      plus residual refusal, then the `parallel.mode` posture resolution, then the branch guard once —
      each deferring to its owning skill. **Verify:** the four steps appear in that order, and both
      aborts (`codex.mode` and the `rounds:`/residual refusals) precede the branch guard in document
      order.
- [x] 5.3 Write a short **What this command does** section that hands off to the skill for the loop,
      and an explicit statement that the command is **unwrapped** — it starts no `ptp-run-at-model`
      main run of its own and drives `ptp-full` inline — **including the reason**, which the spec
      requires in this file and not only in the skill: `ptp-run-at-model`'s *Nesting caveat* forbids
      naively wrapping a command whose work spawns a subagent or a Workflow, `/ptp:full` does both, so
      a wrapped runner would make the first epic's Workflow launch throw. Also state, in one line, that
      ready-set membership and ordering are **`ptp-backlog`'s** to define and are referenced, not
      restated, here. **Verify:** the command file itself contains the unwrapped statement, the named
      Workflow-launch failure, and the `ptp-backlog` ready-set citation — and restates no ready-set or
      ordering rule of its own.
- [x] 5.4 Write the command's **Hard rules** block mirroring the skill's, condensed. **Verify:** the
      never-wrapped, never-fan-out, never-commit/archive, and halt-on-non-convergence rules all
      appear.

## 6. README documentation (`plugin-docs` obligations)

- [x] 6.1 Add the **command catalog** entry for `/ptp:backlog-run [rounds:{count}]` in the established
      bold-command + em-dash format, alongside the sibling slices' backlog entries, stating: runs
      backlog epics through `/ptp:full` in dependency order, five per invocation by default, halts on
      non-convergence, never commits or archives. **Verify:** the entry's format matches its
      neighbours and the default of 5 is stated.
- [x] 6.2 Add the **Quick-reference card** line for `/ptp:backlog-run [rounds:{count}]` in the backlog
      block. **Verify:** the line sits inside the fenced quick-reference block and matches the
      surrounding arrow/comment style.
- [x] 6.3 Add the **`rounds:{count}` bullet** to the *Per-invocation switches* section: default 5,
      positive-integer body, token-only with no config key, one round = one backlog epic, and
      `skills/ptp-backlog-run/SKILL.md` named as the owning skill. **Verify:** the bullet sits
      alongside the `fast:` and `model:` bullets in the same section.
- [x] 6.4 Add the **Skills-table row** for `ptp-backlog-run`. **Verify:** the row's Role text names
      the token, the recomputation loop, the inline `ptp-full` invocation, the halt gate, the
      write-back, and the report — and states that ordering is **referenced from `ptp-backlog`**
      rather than describing the ordering rule itself.
- [x] 6.5 Add a **version-history** entry for this slice. **Verify:** it follows the format of the
      adjacent entries.
- [x] 6.6 Bump the patch version in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`
      and confirm **no command list** was added to either. **Verify:** both files still contain no
      per-command registration — auto-discovery is unchanged.

## 7. Verification

- [x] 7.1 Re-read `specs/backlog-run/spec.md` against the two authored files and confirm every
      requirement has a corresponding passage. **Verify:** each of the sixteen requirements maps to
      named text in `skills/ptp-backlog-run/SKILL.md`, `commands/backlog-run.md`, or `README.md`.
- [x] 7.2 Grep the two new files for accidental restatement of `ptp-run-at-model`'s token mechanics
      (`detect-then-validate`, `lowercase`, `at most one candidate`) **and** of `ptp-backlog`'s
      ready-set rule (`cancelled`, `satisfies`, `topological`, `tie-brea`). **Verify:** each hit is a
      *reference* to the owning skill or the labelled antichain reading note, never a restatement of
      the rule.
- [x] 7.3 Grep the two new files for `ptp-run-at-model` used as an *invocation* rather than a
      citation. **Verify:** no sentence instructs the runner to run its work at a target model or to
      spawn a main run.
- [x] 7.4 Confirm `skills/ptp-change-selector/SKILL.md`, `skills/ptp-run-at-model/SKILL.md`,
      `skills/ptp-branch-guard/SKILL.md`, `skills/ptp-codex-mode/SKILL.md`, `skills/ptp-full/SKILL.md`,
      `skills/ptp-full-apply/SKILL.md`, `skills/ptp-parallel-fanout/SKILL.md`,
      `workflows/ptp-full-apply.js`, and — because they are this slice's likeliest accidental edit,
      being the files it reads most and the ones whose rules it is forbidden to restate —
      `skills/ptp-backlog/SKILL.md`, `commands/backlog.md`, and `commands/backlog-edit.md` are
      **unchanged** by this slice. **Verify:** `git status` shows none of them modified (a file a
      sibling slice has not yet created is trivially unmodified and is not a failure here).
- [x] 7.5 Run `npx -y openspec validate 0036_04_backlog-run-and-rounds --strict`. **Verify:** it
      passes. Fix any reported error without changing design direction.
- [x] 7.6 Confirm `proposal.md` still contains the exact split cross-reference line naming all four
      slices and this slice's two dependencies. **Verify:** the line is present verbatim under
      `## Context`.
