# TLDR — 0041_06_github-projects-runner-wiring

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Wire the last four backlog writes — `/ptp:backlog-run`'s take, link-record, and
settle writes plus `/ptp:backlog-continue`'s single `blocked → done` write — through the non-atomic
Projects write path, and settle the one crash shape the local file cannot produce: a **partially landed
WRITE 1**, which halts the run *before* the settle write and deliberately leaves the entry in the
**stale** shape the existing recovery machinery was already built for, so nothing new has to be invented.

## What changes

- **Four write points, mapped stage by stage** onto `0041_05`'s ordered sequence: WRITE 0 = `runBaseline`
  then `status: in-progress`; WRITE 1 = `changeEpics` then `attributionWarnings` and **no commit stage at
  all**; WRITE 2 = the baseline field-value clear (plus the `notes` halt line) then the terminal `status`;
  the resume write = the baseline clear then `status: done`. Creation stages are never reached.
- **All four touch exactly one entry**, so the sequence's multi-entry ordering is never exercised, the
  multi-`status` backstop refusal is trivially satisfied, and **dependency detection never runs**.
- **Two backend capabilities, and the second one deletes a whole half of the inheritance.** These backends
  declare `atomic: false` — hence the ordered-write substitute contract above — **and**
  `dependencyTracking: false`, so `dependsOn` / `dependencyEvidence` / `dependencyRejected` are not tracked
  at all. So: "take the next ready task" is just **the next `pending` entry in ascending `BK-NNNN` order**
  (no graph, no topological pass); detection has nothing to trigger on; **both starvation states are
  unreachable**, leaving under-supply as the empty-ready-set outcome; edge reconciliation on resume
  **does not apply** (change-folder reconciliation, the gate, the availability table, the dispositions and
  never-yields-`done` are generic and unaffected); nothing reaches `blocked` via a dependency rejection; and
  **WRITE 0/1/2 plus the resume write are untouched** — a baseline snapshot, a link record, and a terminal
  status are not dependency concepts.
- **The new crash shape.** WRITE 1 has **no commit stage**, so the status-commit invariant — what makes
  every other partial failure inert — has nothing to defend. On a non-complete WRITE 1 the runner
  **halts and does not dispatch WRITE 2**, leaving the entry `in-progress` with `runBaseline` still set.
  That *is* the stale-entry definition, so a resuming `/ptp:backlog-run` cannot take it (the ready set
  holds `pending` only) and always reports it — via blocked-predecessor starvation's existing
  print-the-statuses clause (`local-files` only — it cannot fire without edges), or under-supply's existing
  refusal to call a backlog exhausted while an
  `in-progress` entry lingers, or — for the rungs neither of those reaches, `rounds exhausted` above all —
  **one added backend-scoped report clause** that names any entry left `in-progress` the invocation did
  not take. **Zero new recovery machinery** (no field, no state, no disposition), and nothing changes on
  the local path.
- **The residual is stated, not glossed:** reconciliation skips a prefix already in
  `attributionWarnings`, so a **lost warning reappears later as a provisional `changeEpics` id** — which
  `disown` drops, and which the halt report names.
- **The other three partials are inert.** WRITE 0 → `pending` with a harmless stranded baseline (no work
  was done; the next take overwrites it) — reported, but deliberately **not** made a new stale shape.
  WRITE 2 → `in-progress`, with the baseline **cleared or still set depending on which dispatch failed** —
  cleared is the shape the store contract attributed to a **hand edit alone**, so that sentence becomes
  **backend-scoped** (a provenance clause, not a rule change); still set is just the ordinary stale shape. The
  resume write → still `blocked` with `changeEpics` intact, exactly what guard 4 prescribes, recovered by
  the command's own documented retry shape.
- **One new terminal state, `store-write halt`, at rung 0** — above `halted`, because on a non-converged
  epic whose WRITE 2 failed the `halted` bucket asserts `blocked` and the entry is `in-progress`. Its
  report also names the non-convergence. **One new bucket, `take-failed`** (a WRITE-0 failure fits none of
  the three). `file-defect halt` is **relabelled** `store-defect halt` off the local path, not renamed.
- **A preflight gate becomes an aborting precondition in both commands, before the branch guard** —
  `read-only`, `unavailable`, and `misconfigured` STOP; resolved once per invocation, never per epic.
- **The blast-radius announcement gains a sixth item:** backlog writes land on a **shared board,
  immediately, outside git**, and are **not undone by discarding the branch**. Today's item 4 is true of
  the code and newly false of the backlog. The item prints on the **local** path too (naming that system,
  with no board consequence), which is the one place local-files output is not byte-identical to today —
  additive text only, no behavior change.
- **Confirmations, written down rather than left to inference:** no fan-out across epics (now failing the
  disjoint-write-set condition on a **second** ground — one shared board, no lock), per-epic
  `parallel.mode` untouched, no commit/push/merge/archive/deploy, recomputation unchanged with cost
  **reported not capped** and its detection window widened by one write group, and the whole recovery
  contract inherited from `0041_02` with **zero** restated copies.
- **No write-group retry**, on two independent grounds: ambiguity is resolved by re-read never by retry,
  and the halt path's `notes` append is not idempotent.

## Surface area

**Files**
- `skills/ptp-backlog-run/SKILL.md` — modified (additive, plus five scoping edits) — the five-step
  precondition order with the preflight dispositions; the per-write-point stage mapping; the three halt
  rules and the new crash shape with its residual; `store-write halt` at rung 0 and its per-group report
  content (three rows — the resume write's failure report belongs to the *continue* skill); `take-failed`;
  the `store-defect halt` relabel; the sixth announcement item; the recomputation cost/window amendments;
  the recovery citation block, split into a generic half that is inherited whole and a dependency-scoped
  half that **does not apply** here; the second no-fan-out ground. Plus five **scoping**
  edits, each inert on the local path: the six-state and three-bucket count sentences plus the YAML
  frontmatter `description` that repeats both; the count of aborting preconditions (the load-and-validate
  section says *two*) and that section's pre-guard "no write to `openspec/backlog.json`" guarantee read as
  the resolved store; the convergence section's "marked `blocked`" scoped to a **completed** WRITE 2 group;
  and the file→store / write→write-group reading rules.
- `skills/ptp-backlog-continue/SKILL.md` — modified (additive) — the preflight gate as precondition 2; the
  row-8 stage mapping; retain-by-planning-no-write; the partial-write retry recovery; the pre-write
  mapping; one new hard rule.
- `commands/backlog-run.md`, `commands/backlog-continue.md` — modified — precondition lists and citation
  pointers only; argument grammar, execution contract, residual refusal, and autonomy rules untouched.
- `skills/ptp-backlog/SKILL.md` — modified — **exactly one clause**, scoping "only a hand edit can produce
  this state". No guard, table row, or enumeration changes.
- `openspec/changes/0041_06_github-projects-runner-wiring/specs/backlog-run/spec.md` — added — **twelve**
  MODIFIED requirements (precondition order and announcement as shape changes; the two closed-count
  enumerations — the six terminal states and the three report buckets, whose counts must become
  backend-conditional or the archived spec would assert a closed count alongside an extra member; and eight
  store-genericity / consequence carry-forwards — the load-and-validate gate, the recomputation rule, the
  two-write write-back protocol, the non-convergence halt, the `rounds:` token, the no-fan-out rule, the
  ready-set-consumption rule, and the README rule, each of which names the local file, the
  whole-file IO protocol, a single durable **write**, a `dependsOn` graph, a count of aborting
  preconditions, or a `blocked` marking that this change makes conditional) plus sixteen ADDED
  backend-scoped ones — the last being the no-dependency-tracking requirement (ascending-order take,
  detection without referent, starvation unreachable, recomputation still mandatory, writes unaffected).
- `openspec/changes/0041_06_github-projects-runner-wiring/specs/backlog-continue/spec.md` — added — **two**
  MODIFIED requirements (target selection and the bare flow, both made store-generic — the latter because
  its row-8 transition "in one write" is one write **group** on a per-field store) plus six ADDED ones —
  one of them the `blocked`-provenance clause: nothing reaches `blocked` through a dependency rejection
  here.
- `README.md`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` — modified — quick-reference
  lines and a patch version bump.

**Classes / components**
- None. Prose contracts only; no new skill, no workflow, no script, no agent. `ptp-parallel-fanout`,
  `ptp-run-at-model`, `ptp-branch-guard`, `ptp-codex-mode`, `ptp-agent-roles`, `ptp-change-selector`,
  `ptp-telemetry`, and the sibling backend skills are referenced, never modified.

**Methods / functions**
- None.

**Models / data**
- No schema change, no new entry field, no `version: 2`, no new config key, no new store operation, and no
  seventh write point — `0041_02`'s table stays closed. Existing fields gain dispatch rules only:
  `runBaseline` is a merge-written serialized collection, pre-write-checked, emptied as a field-value
  clear (and it, `changeEpics`, and `attributionWarnings` are the **only** merge-written collections here,
  since the three dependency collections are not tracked); `changeEpics` and `attributionWarnings` are merge-written and dispatched in that canonical order;
  `changeEpics` is "retained" in the resume write by planning **no** write for it; `notes` and `updatedAt`
  are outright-set and unchecked; `status` is the single commit field of every group that has one.
