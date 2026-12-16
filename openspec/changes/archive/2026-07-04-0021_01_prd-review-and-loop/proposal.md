# Proposal — 0021_01_prd-review-and-loop

## Why

`/ptp:prd` authors an epic-scoped PRD at `openspec/prds/<epic>-<slug>.md`, but there is no PRD-quality
gate before it feeds `/ptp:plan` — every other artifact stage (code, plan, brainstorm) has a review
family, while the PRD stage has none, so a thin PRD silently yields a thin epic plan.

## What Changes

- Add `/ptp:review-prd` (command) + `ptp-review-prd` (skill) — a read-only single-pass Superpowers
  PRD-quality gate over an epic's PRD, emitting PASS/WARN/FAIL, running **no** `openspec validate`.
- Add `/ptp:codex-review-prd` (command) — a read-only single-pass closed-book Codex PRD audit.
- Add `/ptp:codex-review-prd-loop` (command) — a Codex PRD-review inline-fix convergence loop.
- Extend the shared `ptp-review-loop` skill with a first-class `kind = prd` (epic-scoped target, no
  `openspec validate`, epic-scoped convergence marker at `openspec/prds/reviews/<epic>-<slug>.json`).
- Update `README.md` and bump the plugin version.

## Context

The ptp review pipeline mirrors each artifact type with a review family. Code review is
`/ptp:review` / `/ptp:codex-review` / `/ptp:codex-review-loop` / `/ptp:review-full`; plan-artifact
review is `/ptp:review-plan` / `/ptp:codex-review-plan` / `/ptp:codex-review-plan-loop` /
`/ptp:review-plan-full` (see `commands/review-plan.md`, `commands/codex-review-plan.md`,
`commands/codex-review-plan-loop.md`); brainstorm review is `/ptp:review-brainstorm` /
`/ptp:review-brainstorm-full` (`commands/review-brainstorm.md`, `skills/ptp-review-brainstorm/SKILL.md`).
The shared loop semantics live once in `skills/ptp-review-loop/SKILL.md`, parameterised by
`kind ∈ {code, artifact, brainstorm}` and `reviewer ∈ {superpowers, codex}`.

PRDs are the one artifact stage with no review family. They differ structurally from existing targets:
they are **epic-scoped** (`openspec/prds/<epic>-<slug>.md`, one per epic, `<slug>` from the epic's
lowest-numbered story per `skills/ptp-prd/SKILL.md`), and like a brainstorm they **precede any
proposal/spec** so there is **nothing to `openspec validate`**. This slice adds the base PRD-review
layer plus the shared `kind = prd` loop infrastructure.

This change is **Part of splitting** the "add `/ptp:review-prd`, `/ptp:codex-review-prd`,
`/ptp:codex-review-prd-loop`, `/ptp:review-prd-full`, `/ptp:prd-full` command+skill family" request
into slices `0021_01_prd-review-and-loop` and `0021_02_prd-full-orchestrators`. This slice (`0021_01`)
is the base and depends on nothing; `0021_02` depends on this slice's `kind = prd` `ptp-review-loop`
infrastructure and the `ptp-review-prd` skill.

## Goals

- A user can run `/ptp:review-prd [epic-selector]` to get a read-only PASS/WARN/FAIL audit of the
  targeted epic(s)' PRD(s), with no `openspec validate` call and a missing PRD treated as Critical.
- A user can run `/ptp:codex-review-prd <epic-selector>` for a read-only closed-book Codex PRD audit
  that never fixes anything and runs no `openspec validate`.
- A user can run `/ptp:codex-review-prd-loop <epic-selector>` to loop Codex PRD review + inline fixes
  to convergence (or the configured cap), editing the PRD file in place.
- `ptp-review-loop` supports `kind = prd` end-to-end (dispatch, fix target, N/A verify, stable key,
  terminal next-command, epic-scoped marker), leaving `code` / `artifact` / `brainstorm` unchanged.
- The Codex commands STOP with the install message when `codex` is not on PATH.

## Non-goals

- The dual-reviewer `/ptp:review-prd-full` orchestrator and its `ptp-review-prd-full` skill, and the
  full-pipeline `/ptp:prd-full` command — deferred to `0021_02_prd-full-orchestrators`.
- A `/ptp:status` PRD-review column — out of scope (a future change, exactly as the brainstorm-review
  column arrived separately in `0014_02`). The marker is written durably now so slice 2 and any future
  status work can read it.
- Any change to the `ptp-change-selector` grammar — the epic projection is the additive layer already
  owned by `ptp-prd`, reused here.
- Authoring or regenerating PRDs from scratch (that is `/ptp:prd`); this change reviews PRDs and, in
  the loop variant (`/ptp:codex-review-prd-loop`), applies targeted inline fixes to converge them — it
  never re-authors a PRD.

## Alternatives considered

- **Reuse `kind = brainstorm` for PRDs.** Lowest effort, but `kind = brainstorm` is hard-coded to a
  change-scoped `brainstorm.md` and a change-scoped `reviews/brainstorm.json` marker keyed on
  `change-id`. PRDs are epic-scoped, so this would corrupt the brainstorm marker semantics and
  `/ptp:status`'s brainstorm column. Rejected.
- **A standalone PRD-only loop skill (no `ptp-review-loop` reuse).** Avoids touching the shared loop,
  but duplicates iteration/cap/rejection-carry-over/marker logic that `ptp-review-loop` already owns,
  guaranteeing drift. Rejected — violates the single-source-of-truth command→skill split the codebase
  enforces.
- **First-class `kind = prd` in `ptp-review-loop` (CHOSEN).** Slightly more loop wiring (an epic-scoped
  input variant and marker location), but keeps loop semantics in one place, respects epic scoping, and
  is the only option the slice-2 orchestrators can build on cleanly. Mirrors how `kind = brainstorm`
  and `kind = artifact` were each added as first-class kinds.

## Design

**Selector model.** The three commands are epic-selector-based, reusing `ptp-prd`'s selector→epic
projection (bare id / `story:NN` → the change's epic; `epic:XXXX` → that epic; `epic:all` / omitted →
all active epics). `/ptp:review-prd` preserves the empty-argument "review all active epics' PRDs"
default (mirroring `/ptp:review-brainstorm`). The loop command resolves the selector to epics in the
outer session and drives `ptp-review-loop` **once per epic** (exactly as the change-scoped loops
iterate once per change).

**PRD file + slug resolution.** For an epic, resolve `<slug>` from the epic's lowest-numbered story's
`<desc>` across **both active and archived** changes (the `ptp-prd` rule), then target
`openspec/prds/<epic>-<slug>.md`. A missing PRD file is a **Critical** finding inside the rubric (the
single-pass) or an unfixable Critical the iteration cap backstops (the loop), never an outer abort —
mirroring the missing-`brainstorm.md` handling.

**`ptp-review-prd` skill (single-pass).** A PRD-specific rubric retargeted from `ptp-review-brainstorm`
(read-only, no validate), checking the PRD schema `ptp-prd` authors: Problem/Why, Goals, Non-goals,
Scope, Users/Stakeholders, Requirements (functional + non-functional), Acceptance criteria,
Dependencies, Risks, Open questions — each present and non-placeholder; plus cross-checks (acceptance
criteria testable; requirements trace to goals; scope vs non-goals consistent). Critical/High/Medium/Low
classification and PASS/WARN/FAIL verdict identical to the other gates. PASS → recommend `/ptp:plan`;
WARN/FAIL → recommend re-running `/ptp:prd`. The thin `/ptp:review-prd` command runs the work at
`opus.high` via `ptp-run-at-model`, runs no branch guard (read-only), and edits nothing.

**`kind = prd` in `ptp-review-loop`.** Parallel to `kind = brainstorm`: (1) the caller resolves the
epic and the PRD file path and passes them in (an epic-scoped input variant of the change-id contract);
(2) dispatch the review pass to `reviewer = codex` running the `codex-review-plan.md` closed-book
protocol retargeted to the PRD file with **no** `openspec validate`, piped to `codex exec -s read-only`
over stdin (this slice ships only the Codex loop; the Superpowers prd loop is exercised by slice 2's
orchestrator); (3) fix confirmed findings by minimal targeted edits to the PRD file, never regenerating
it via `/ptp:prd`; (4) run **no** `openspec validate`, recording `verify = N/A (PRD precedes any spec)`;
(5) compute the stable key with the artifact-style shape, `artifact_filename = <epic>-<slug>.md`,
missing-PRD sentinel `section_heading = "<missing file>"`. DONE recommends `/ptp:plan <change-id>`.

**Epic-scoped convergence marker.** `kind = prd` writes its marker to
`openspec/prds/reviews/<epic>-<slug>.json` (a `reviews/` subfolder created on demand under
`openspec/prds/`, basename parallel to the PRD file), `kind: "prd"`, via the same atomic
write-temp-then-rename protocol and the same `deferMarker` contract as the other kinds. A standalone
`/ptp:codex-review-prd-loop` run writes it directly; slice 2's `/ptp:review-prd-full` will drive the
loop with `deferMarker = true` and perform the single combined write to this same path.

**Codex single-pass command.** `/ptp:codex-review-prd` mirrors `commands/codex-review-plan.md` exactly,
retargeted to the PRD file and with **no** `openspec validate`: the caller reads the PRD, builds one
closed-book prompt, pipes it to `codex exec -s read-only` over stdin; Codex runs no commands; read-only,
never fixes; STOP if `codex` absent.

## Risks & edge cases

- **Epic with no PRD yet** → Critical "no PRD to review" (single-pass) / unfixable Critical the cap
  backstops (loop). Never an outer crash.
- **Epic with only archived stories** → slug still resolves (the rule scans archive); PRD path stable.
- **Multiple epics (review-all / multi-selector)** → iterate per epic, report per epic, one marker per
  epic.
- **`openspec/prds/` or `openspec/prds/reviews/` absent** → created on demand (mkdir-if-absent), like
  `openspec/prds/` itself.
- **Codex absent** → STOP with the install message; never silently fall back to another reviewer.
- **Marker-write failure** → reported, does not change the terminal state (same guarantee as other
  kinds); a failed overwrite leaves the prior marker intact via the atomic protocol.
- **Legacy/unprefixed ids** in a selector → cannot project to an epic (per `ptp-prd`); reported as
  unsupported for PRD review and skipped.

## Impact

- **Affected spec capabilities:** new `review-prd` capability (`openspec/specs/review-prd/` after
  archive); MODIFIED `review-loop` capability (adds the `kind = prd` requirement and extends the
  marker requirement for the epic-scoped PRD marker location). Cites `openspec/specs/review-loop/spec.md`.
- **Surface area:** `commands/review-prd.md`, `commands/codex-review-prd.md`,
  `commands/codex-review-prd-loop.md` (new); `skills/ptp-review-prd/SKILL.md` (new);
  `skills/ptp-review-loop/SKILL.md` (modified); `README.md`, `.claude-plugin/plugin.json` (version).
- **Backwards-compatibility:** N/A — pre-production. The `code` / `artifact` / `brainstorm` loop kinds
  and all existing review commands are unchanged.
- **Docs:** README review-step section + Skills table + version-history row.

## Success criteria

- `/ptp:review-prd [epic-selector]` produces a read-only PASS/WARN/FAIL audit per targeted epic's PRD,
  runs no `openspec validate`, and reports a missing PRD as Critical; the empty-argument default reviews
  all active epics' PRDs.
- `/ptp:codex-review-prd <epic-selector>` runs a closed-book Codex audit over the PRD (read-only, no
  fixes, no `openspec validate`) and STOPs if `codex` is absent.
- `/ptp:codex-review-prd-loop <epic-selector>` drives `ptp-review-loop` with `kind = prd,
  reviewer = codex` to convergence or the cap, editing the PRD inline, and writes
  `openspec/prds/reviews/<epic>-<slug>.json` on its terminal state.
- `skills/ptp-review-loop/SKILL.md` documents `kind = prd` wherever it enumerates kinds; `code` /
  `artifact` / `brainstorm` behavior is unchanged.
- README and the plugin version are updated.
- `npx -y openspec validate 0021_01_prd-review-and-loop --strict` passes.

## Source

- `E:\git\AlmogMaayan\ptp\openspec\changes\0021_01_prd-review-and-loop\brainstorm.md`
- Mirrored references: `commands/review-brainstorm.md`, `commands/codex-review-plan.md`,
  `commands/codex-review-plan-loop.md`, `skills/ptp-review-brainstorm/SKILL.md`,
  `skills/ptp-review-loop/SKILL.md`, `skills/ptp-prd/SKILL.md`.
