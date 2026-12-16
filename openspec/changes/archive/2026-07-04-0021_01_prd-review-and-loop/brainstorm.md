# Brainstorm — 0021_01_prd-review-and-loop

> Autonomous brainstorm (no clarifying questions; assumptions documented inline). Slice 1 of 2 of the
> "PRD review family" request. Companion slice: `0021_02_prd-full-orchestrators` (the dual-reviewer
> `/ptp:review-prd-full` orchestrator and the `/ptp:prd-full` pipeline command), which depends on this
> slice's `kind=prd` `ptp-review-loop` infrastructure and the new `ptp-review-prd` skill.

## Problem

`/ptp:prd` (epic `0019`) authors an epic-scoped Product Requirements Document at
`openspec/prds/<epic>-<slug>.md`, but there is **no way to review a PRD's quality** before it feeds
`/ptp:plan`. Every other ptp artifact stage has a review family:

| Stage | single-pass | Codex single | Codex loop | dual `-full` |
| --- | --- | --- | --- | --- |
| code | `/ptp:review` | `/ptp:codex-review` | `/ptp:codex-review-loop` | `/ptp:review-full` |
| plan artifacts | `/ptp:review-plan` | `/ptp:codex-review-plan` | `/ptp:codex-review-plan-loop` | `/ptp:review-plan-full` |
| brainstorm | `/ptp:review-brainstorm` | — | — | `/ptp:review-brainstorm-full` |
| **PRD** | **(missing)** | **(missing)** | **(missing)** | **(missing)** |

A thin or hand-wavy PRD silently yields a thin epic plan. This slice adds the base PRD-review layer
(single-pass Superpowers + single-pass Codex + Codex loop) and the shared `kind=prd` loop
infrastructure the loop and the slice-2 orchestrators build on.

## What makes a PRD different from the existing review targets

Two structural facts drive every decision below:

1. **PRDs are epic-scoped, not change-scoped.** They live at `openspec/prds/<epic>-<slug>.md`, one per
   epic, where `<slug>` derives from the epic's **lowest-numbered story's** `<desc>` (per the `ptp-prd`
   skill's naming rule — stable even after that story is archived). So the prd-review commands take
   **epic selectors** (reusing `ptp-prd`'s selector→epic projection layer), not change selectors, and
   resolve a **PRD file path**, not a change folder.
2. **A PRD precedes any proposal/spec.** Like a brainstorm, there is **nothing to `openspec validate`**.
   So the prd-review family mirrors the **brainstorm** family on the "no validate" axis, while mirroring
   the **plan** family on rubric/closed-book/loop structure.

## Options considered

### Option A — Reuse `kind=brainstorm` for PRDs

Treat a PRD like a brainstorm and run the existing `kind=brainstorm` loop against it.

- Pro: zero new loop wiring.
- Con: `kind=brainstorm` is hard-coded to a **change-scoped** `brainstorm.md` and a change-scoped
  `reviews/brainstorm.json` marker, keyed on `change-id`. PRDs are epic-scoped — the change-id keying
  and the change-folder marker location do not apply. Forcing PRDs through the brainstorm kind would
  corrupt the brainstorm marker semantics and `/ptp:status`'s brainstorm column. **Rejected.**

### Option B — Add a first-class `kind=prd` to `ptp-review-loop` (CHOSEN)

Extend the shared loop with a fourth `kind=prd`, parallel to `kind=brainstorm` (no `openspec validate`)
but **epic-scoped**: the loop operates on a resolved PRD file path and writes an epic-scoped marker.

- Pro: single source of truth for the loop semantics; the Codex prd-loop and the slice-2 orchestrators
  all drive the same protocol; respects PRD epic-scoping; mirrors the precedent that each artifact kind
  is a first-class loop kind.
- Con: the loop's input contract, which is `change-id`-centric, needs an epic-scoped variant. Acceptable
  and localized.
- **Chosen** — it is the only option that keeps the loop semantics in one place while honoring epic
  scoping.

### Option C — A standalone PRD-only loop skill (no `ptp-review-loop` reuse)

Write a separate loop just for PRDs.

- Pro: no change to `ptp-review-loop`.
- Con: duplicates the iteration/cap/rejection-carry-over/marker logic that `ptp-review-loop` already
  owns; guarantees drift. **Rejected** — violates the single-source-of-truth split the codebase enforces
  everywhere else.

**Recommendation: Option B.** It is consistent with how `kind=brainstorm` and `kind=artifact` were
each added as first-class kinds, and it is the only option the slice-2 orchestrators can build on
cleanly.

## Key design decisions (assumptions documented)

- **Selector model.** The prd-review commands are **epic-selector-based**, reusing the `ptp-prd`
  selector→epic projection (bare id / `story:NN` → the change's epic; `epic:XXXX` → that epic;
  `epic:all` / omitted → all active epics). The single-pass `/ptp:review-prd` preserves the
  empty-argument "review all active epics' PRDs" default (mirroring `/ptp:review-brainstorm`'s
  review-all default). The loop (`/ptp:codex-review-prd-loop`) resolves the selector to epics in the
  outer session and drives the loop **once per epic**, exactly as the change-scoped loops iterate once
  per change.
- **PRD file resolution.** For an epic, resolve `<slug>` from the epic's lowest-numbered story's
  `<desc>` across **both active and archived** changes (the same rule `ptp-prd` uses), then target
  `openspec/prds/<epic>-<slug>.md`. A **missing PRD file** is a **Critical** finding inside the rubric
  (nothing to review / loop cannot fix), never an outer abort — mirroring `kind=brainstorm`'s missing-
  `brainstorm.md` handling.
- **No `openspec validate`.** `kind=prd` records `verify = N/A (PRD precedes any spec)` per iteration,
  exactly like `kind=brainstorm`. Stated explicitly so a maintainer does not "fix" it by adding a
  validate call.
- **Convergence marker — epic-scoped location.** The change-scoped `openspec/changes/<id>/reviews/`
  location cannot hold an epic marker. Decision: write the `kind=prd` marker to
  **`openspec/prds/reviews/<epic>-<slug>.json`** (a `reviews/` subfolder created on demand under
  `openspec/prds/`, basename parallel to the PRD file), `kind: "prd"`, using the **same** atomic
  write-temp-then-rename protocol and the same `deferMarker` contract as the other kinds. (Slice 2's
  `/ptp:review-prd-full` will drive the loop with `deferMarker=true` and perform the single combined
  write to this same path.) **No `/ptp:status` PRD column is added in this slice** — status integration
  is out of scope (a future change, exactly as the brainstorm column came separately in `0014`); the
  marker is durable now so slice 2 and any future status work can read it.
- **Stable finding key.** Reuse the `kind=artifact` key shape with `artifact_filename` = the PRD
  basename (`<epic>-<slug>.md`); the missing-PRD Critical finding uses the sentinel
  `section_heading = "<missing file>"`, exactly like the missing-brainstorm sentinel.
- **Edit target (loop fix pass).** The resolved PRD file. Targeted hand-edits only — never regenerate
  the PRD via `/ptp:prd`.
- **DONE next-command for `kind=prd`.** Recommend `/ptp:plan <change-id>` (the PRD is sound; proceed to
  plan the epic's first change). Recommend in text only — never invoke it.
- **Rubric for the single-pass `ptp-review-prd` skill.** A PRD-specific rubric retargeted from
  `ptp-review-brainstorm` (read-only, no validate) but checking the PRD schema authored by `ptp-prd`:
  Problem/Why, Goals, Non-goals, Scope, Users/Stakeholders, Requirements (functional + non-functional),
  Acceptance criteria, Dependencies, Risks, Open questions — each present and non-placeholder; plus
  cross-checks (acceptance criteria are testable; requirements trace to goals; scope vs non-goals are
  consistent). Same Critical/High/Medium/Low vocabulary and PASS/WARN/FAIL verdict as the other gates.
  PASS → `/ptp:plan`; WARN/FAIL → re-run `/ptp:prd`.

## Scope

**In:** `/ptp:review-prd` command + `ptp-review-prd` skill; `/ptp:codex-review-prd` command;
`/ptp:codex-review-prd-loop` command; the `kind=prd` extension to `ptp-review-loop`; README + version
registration.

**Out (slice 2):** `/ptp:review-prd-full` + `ptp-review-prd-full` skill; `/ptp:prd-full` command.
**Out (future):** a `/ptp:status` PRD-review column.

## Risks & edge cases

- **Epic with no PRD yet** → Critical "no PRD to review" finding (single-pass) / unfixable Critical
  that the iteration cap backstops (loop). Never an outer crash.
- **Epic with only archived stories** → slug still resolves (rule scans archive); PRD path is stable.
- **Multiple epics (review-all / multi-selector)** → iterate per epic, report per epic; one marker per
  epic.
- **`openspec/prds/` or `openspec/prds/reviews/` absent** → created on demand (mkdir-if-absent), like
  `openspec/prds/` itself is runtime-created by `ptp-prd`.
- **Codex absent** for the Codex commands → STOP with the install message (same precondition as the
  other Codex commands); never silently fall back.
- **Marker-write failure** → reported, does not change the terminal state (same guarantee as other
  kinds).

## Success criteria

- `/ptp:review-prd [epic-selector]` audits the targeted epic(s)' PRD(s) read-only and reports
  PASS/WARN/FAIL with no `openspec validate` call; missing PRD = Critical.
- `/ptp:codex-review-prd <epic-selector>` runs a closed-book Codex PRD audit (read-only, no fixes, no
  `openspec validate`); STOPs if `codex` is absent.
- `/ptp:codex-review-prd-loop <epic-selector>` drives `ptp-review-loop` with `kind=prd, reviewer=codex`
  to convergence or the cap, editing the PRD inline, and writes
  `openspec/prds/reviews/<epic>-<slug>.json` on its terminal state.
- `ptp-review-loop` documents `kind=prd` everywhere it enumerates kinds (inputs, preconditions,
  dispatch, verify, key, terminal next-command, marker naming/location, hard rules).
- README and the version are updated.
