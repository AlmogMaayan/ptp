# Design — 0059_06_multi-change-orchestrator-tally-rollup

## 1. Why the apply phase needs a fallback that the plan phase does not

In the plan phase every member returns into the orchestrator's own session, so its `reviewTally`
arrives with its terminal state and nothing can lose it. The apply phase crosses a process boundary
twice: the review runs as a spawned `ptp:ptp-review` agent whose result is shaped by the workflow's
`REVIEW_SCHEMA`, and the workflow sandbox can read no file at all
(`workflows/ptp-full-apply.js:93-102`). Two returns therefore carry no tally even though a review
ran: a `null` agent result (which the workflow already tolerates, `:240`, `:347`) and a result whose
tally field was dropped or omitted.

The durable record already exists: `0059_03` persists `reviewTally` on
`openspec/changes/<id>/stages/code.json`, written by the review agent at **every** terminal outcome
(`agents/ptp-review.md:70-85`). So the rule is: **prefer the return, fall back to the marker, then
`unknown`** — and the fallback read belongs to `skills/ptp-full-apply/SKILL.md`, the launcher, which
holds `Bash`, not to the workflow, which cannot read.

**When the fallback is attempted.** Only for a story whose review was actually spawned — determinable
from the story record alone as `applyOk === true`, since the workflow reaches the review call for
exactly those stories. A `never-started` story, or one halted at apply, is never read for and never
gets a table: a marker found there would be some earlier run's, and printing it would assert a review
that this run did not perform.

**Why a marker-sourced table is labelled.** Two terminal outcomes deliberately write no marker — a
`FIX_TARGET_ESCALATION` return and the aborting `codex.mode = required` precondition
(`agents/ptp-review.md:82-85`) — so for those a marker on disk is necessarily from an earlier run.
Marker writes are last-successful-rename-wins (`openspec/specs/stage-records/spec.md:26-33`), which
makes the marker of any story whose review *did* write one this run's, but the two exceptions mean
the source is not provable from the file. Labelling the table marker-sourced keeps the report honest
without forcing a freshness scheme; a marker carrying no `reviewTally` renders `unknown`, per
`0059_03`'s absent-reads-unknown rule. No fabricated zeroes anywhere.

## 2. Two multi-pass cases, two different merges

| Case | Rule | Why |
|---|---|---|
| Phase A post-join cross-slice recheck (`skills/ptp-full/SKILL.md:53`) | key-wise **sum** of the slice's passes, pass count named | The recheck is a fresh pass over content a *sibling* slice changed; its findings are new work, and summing is exactly the key-wise merge `reviewTally`'s reviewer-keyed map shape exists for |
| Apply-phase fix-target escalation (`workflows/ptp-full-apply.js:286-325`) | the **escalated** run's tally is the row's table; the first run's is surfaced alongside, never summed | The first run returns `FIX_TARGET_ESCALATION` *before any edit* for the same finding set, so summing would double-count `found`/`accepted` for findings reviewed once. This also matches the existing row rule, which renders the escalated run's `terminalState` and surfaces `reviewEscalatedFrom` beside it (`skills/ptp-full-apply/SKILL.md:131`) |

## 3. Byte-stability across the serial and parallel paths

The plan phase already requires completion-order independence
(`openspec/specs/full-plan/spec.md:296-303`); this change extends the same rule to the tables. The
rendering is a pure function of the map `slice id → tally` plus the pass-count metadata above,
emitted in ascending change id order, so the serial and parallel paths produce identical bytes over
identical joined results. The paths still differ in **coverage**, not in ordering: the parallel path
lists every slice in the set, while the serial fail-fast path lists only the slices actually reviewed,
up to and including the first non-green one (`openspec/specs/full-plan/spec.md:306-308`). No table is
fabricated for a slice the report does not reach, and the report's existing coverage statement stays
the record of why. (The apply phase's `never-started` bucket is `ptp-full-apply`'s, not the plan
phase's — see §1.)

## 4. What is deliberately not touched

No gate reads a tally: the plan-convergence gate keys on the terminal state and the apply gate on the
workflow's `halted` / `terminalState`, unchanged. The workflow's `args`, prompts, `timings`,
telemetry byte-identity, and halt rules are unchanged, so a launch that omits everything new behaves
exactly as today. The three buckets, the resume command, and the per-story `/ptp:archive`
recommendation are unchanged — the rollup is slotted **into** that report, never replacing it.
