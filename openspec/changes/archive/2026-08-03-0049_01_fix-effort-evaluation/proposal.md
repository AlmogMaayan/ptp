# Proposal — 0049_01_fix-effort-evaluation

## Why

`/ptp:effort` scores exactly one question — how hard is this change to **build** — and its two
headline signals are total task count and spec-delta-file count. Nothing in ptp scores how hard
it is to **fix a review's findings**, so every fix-running surface hardcodes the same constant:
`commands/review-fix.md` step 2 runs its confirm-and-fix work via `ptp-run-at-model` at
`opus.high`; `commands/review-loop.md` and `commands/review-full.md` do the same; and
`skills/ptp-full-apply/SKILL.md` pins its per-story review agent to `model: 'opus'`, explicitly
independent of that story's `effort.md`.

That constant is wrong in both directions, and the apply score cannot repair it because it is a
measurement of a different quantity. A 40-task `opus.high` apply can yield three one-line `low`
findings whose fixes are typo corrections; a 6-task `sonnet.medium` apply can yield one
`high`-severity finding that a contract contradicts an upstream skill, whose remedy is genuine
opus judgment. Before any fix runner can stop hardcoding, one scoring contract has to exist for
it to read.

## Context

Part of splitting "the model effort for fixing review comments in both plan and apply
(implementation) may be different than the one was required for the initial plan and apply. for
every review fixing agent select the correct newly evaluated model effort" into slices
0049_01_fix-effort-evaluation, 0049_02_review-fix-dispatch-target,
0049_03_full-apply-review-agent-effort. This slice depends on -.

This slice is **contract definition only**, mirroring the `ptp-agent-roles` 0027_01 precedent:
that slice added the `roles.main` contract and edited no orchestrator, leaving 0027_02/03/04 to
consume it. Here likewise, `/ptp:review-fix`'s `opus.high` and `ptp-full-apply`'s `model: 'opus'`
are **not** edited — `0049_02` re-points the `/ptp:review-fix` dispatch target and `0049_03` the
`ptp-full-apply` review agent. Landing this slice alone changes no observable ptp behavior.

The rubric's home is fixed by the existing `effort-rubric` capability, which requires it to be
"stated authoritatively in `commands/effort.md` … and mirrored in `commands/plan.md`", with
`commands/effort.md` winning on disagreement. There is **no** `skills/ptp-effort/SKILL.md` in
this repo — `/ptp:effort` is a command-only surface — so the "skill surface" of `/ptp:effort` is
`commands/effort.md` plus that `commands/plan.md` mirror, and this slice adds no new skill.

## What Changes

- **`/ptp:effort` gains a second mode.** Selected by an explicit `mode:fix` token in the
  invocation (the repo's existing per-invocation token style — `rounds:{count}`, `fast:on`), and
  consumed before the remainder is resolved as a change selector. Without the token the command
  behaves **exactly as today**: `mode:apply` is the default and is the entire existing document.
  The file itself is not byte-identical — it gains a Mode paragraph under `## Inputs` and a new
  trailing section — but every existing apply row, threshold, trigger, and output rule is
  **unmodified**, additions only.
- **`fix` mode takes a frozen finding set as an input, not a review.** The caller supplies
  findings that have already been produced and independently confirmed (`review-fix`'s frozen
  set). `fix` mode never reviews, never confirms, and never invents a finding.
- **A fix-specific rubric with four signals**, none of them inherited from the apply table:
  1. **Finding count** — how many confirmed findings are in the frozen set.
  2. **Severity mix** — the ceiling severity present and how many findings sit at it.
  3. **File count and spread** — how many distinct files the fixes touch, and whether they sit
     in one surface or spread across command / skill / spec / source surfaces.
  4. **Transcription vs open design judgment** — per finding, whether the review states a
     concrete remedy at a concrete location (transcription) or names a problem whose fix must
     still be designed.
- **The divergence from apply scoring is stated explicitly, not left implied.** Total task count
  and spec-delta-file count are **undefined over a finding set** and SHALL NOT be carried into
  fix scoring; the fix target is **neither floored nor capped** by the change's apply target and
  may legally land above or below it.
- **The fix-side round-down and the executional-risk carve-out.** When every confirmed finding is
  a transcription, the effort dial rounds down exactly one step — the fix-side analogue of the
  existing `tasks.md`-detail trigger, sharing its one-step cap, its EFFORT-dial-only bound, and
  its carve-out (concurrency, invariants, security, auth, data migration keep `high`/`xhigh`
  regardless of how precisely the remedy is written).
- **Output is an ephemeral two-part block, and no file is written.** Line 1 is exactly
  `{model}.{effort}` in the unchanged vocabulary, line 2 empty, lines 3+ the justification — the
  same shape apply mode writes, so a consumer can hand line 1 straight to `ptp-run-at-model` as a
  target. `fix` mode SHALL NOT write, overwrite, or create any file, and in particular SHALL NOT
  touch `effort.md`.
- **The `roles.main=codex` branch is carried over unweakened.** A fix evaluation MAY inform an
  optional natural-language prompt hint only; the runtime `-c model_reasoning_effort` value stays
  sourced **solely** from `codex.reasoningEffort` and the model from `codex.model`.
- **No consumer wiring.** `review-fix`, `review-loop`, `review-full`, `ptp-full-apply`, the
  `full*` family, and `workflows/ptp-full-apply.js` are untouched.

## Goals

- One authoritative statement, in `commands/effort.md`, of how a `{model}.{effort}` pair is
  scored for a fix run, computable from inputs a fix runner already holds.
- The recommendation is expressed in the existing vocabulary and the existing block shape, so it
  is consumable by `ptp-run-at-model` with no new parsing and no new token.
- The reason fix scoring diverges from apply scoring is recorded in the contract itself, with its
  counter-example, so a later reader cannot "helpfully" re-import the task-count signal.
- Apply mode is provably untouched: no existing row, threshold, trigger, or output rule changes.

## Non-goals

- Re-pointing `/ptp:review-fix`'s `opus.high` dispatch target — that is `0049_02`.
- Re-pointing `ptp-full-apply`'s hardcoded `model: 'opus'` review agent, or editing
  `workflows/ptp-full-apply.js` — that is `0049_03`.
- Changing `ptp-review-loop`'s iteration cap, severity floor, rejection carry-over, or
  convergence-marker contract.
- Producing or persisting review findings, or changing where reviews live (they stay in the
  conversation).
- Adding a config key, a new model token, a new effort token, or a second machine format.
- Creating a `skills/ptp-effort/` skill.

## Assumptions

Recorded rather than resolved by asking, this slice being planned autonomously:

1. **`mode:fix` is the selector.** No consumer depends on the spelling yet, so `0049_02` and
   `0049_03` bind to whatever this slice fixes; the token style follows `rounds:`/`fast:`.
2. **The frozen finding set is an input, supplied by the caller.** `fix` mode is usable from
   inside a `ptp-review-loop` iteration precisely because it does not run a review itself.
3. **An absent or empty finding set is not an error.** The mode declines to recommend and says
   so; the caller keeps its existing default. This is what lets the slice ship inert.
4. **The mode is review-kind-agnostic in structure.** Code, artifact, and brainstorm findings all
   score through the same four signals; the one kind-specific note is that artifact fixes carry a
   re-validation coupling (a spec-delta edit must keep `proposal.md`, `tasks.md`, and the delta
   mutually consistent and still pass `openspec validate --strict`), which counts toward spread.

## Alternatives considered

- **A durable `effort-fix.md` sibling file.** Rejected: a fix score is valid only for the finding
  set that produced it, and `ptp-review-loop` can produce up to five different sets for one change
  in one run — a file would be stale at the next iteration and would raise an ownership question
  no consumer needs answered.
- **Overwriting `effort.md` with the fix score.** Rejected and promoted to an explicit
  prohibition: it would destroy the apply recommendation that `/ptp:apply` and `ptp-full-apply`
  still read, so a resumed apply would silently run at a fix score.
- **Clamping the fix target to the apply target** (either as a floor or as a cap). Rejected in
  both directions by the two counter-examples in *Why*; clamping re-imports the very error the
  slice removes.
- **Reusing the apply signal table with re-tuned thresholds.** Rejected: its two headline signals
  have no defined value over a finding set, so there is no threshold to re-tune.
- **A separate coarse fix scale** (e.g. `trivial|normal|deep`). Rejected: unconsumable by
  `ptp-run-at-model`, which validates targets against `{haiku|sonnet|opus|fable}.{low|medium|high|xhigh}`.

## Design

See `design.md` for the two-dial construction, the signal-to-dial mapping tables, the precedence
order between the round-down and the carve-out, and the `roles.main=codex` branch.

## Risks & edge cases

- **Silent behavior change.** Mitigated structurally: no consumer file is edited, and the
  no-token default path is the unchanged document. A task step greps to prove it.
- **Apply-mode contamination.** The two rubrics live in one file; mitigated by scoping every new
  statement under an explicitly-titled `fix` section and by a task step that diffs the apply
  section for zero changes.
- **A caller passing unconfirmed findings.** The contract states confirmation is the caller's
  precondition; `fix` mode scores what it is handed and says so in the justification.
- **Empty or absent finding set.** Declines to recommend; caller keeps its default. No crash, no
  STOP.
- **Indeterminate signals** (e.g. findings with no severity labels). Falls back to `opus.high` —
  the same default `ptp-run-at-model` and `ptp-full-apply` already use for an unparseable
  `effort.md` — and names the fallback in the justification.
- **Rubric drift between `commands/effort.md` and `commands/plan.md`.** Governed by the existing
  `effort-rubric` authority rule, which this slice reuses rather than restates.

## Impact

- **Command files:** `commands/effort.md` (new `fix` mode section, new mode selector, apply
  section untouched); `commands/plan.md` (a short mirror pointer under its existing *Model +
  effort rubric* section, deferring to `commands/effort.md` as authority).
- **Spec capability:** `effort-rubric` — requirements ADDED only; no existing requirement is
  modified or removed.
- **Not touched:** `commands/review-fix.md`, `commands/review-loop.md`, `commands/review-full.md`,
  `commands/full-apply.md`, `skills/ptp-review-loop/`, `skills/ptp-full-apply/`,
  `skills/ptp-run-at-model/`, `skills/ptp-agent-roles/`, `skills/ptp-codex-mode/`,
  `workflows/ptp-full-apply.js`, and every `full*` command.
- **Backwards-compatibility:** N/A (pre-production); absent the `mode:fix` token every existing
  flow behaves exactly as before — the apply rubric's rows, thresholds, triggers, and output rules
  are unmodified (the file gains only the Mode paragraph and the new trailing section).
- **Docs:** README needs no change — no config key is added and no command is added.

## Success criteria

- `commands/effort.md` states a fix-scoped rubric over exactly the four named signals, with the
  round-down, the carve-out, and the two-dial split, and states that apply mode is the default.
- The contract explicitly forbids importing task count and spec-delta count into fix scoring, and
  explicitly forbids flooring or capping the fix target by the apply target, each with its
  counter-example.
- The contract states that `fix` mode writes no file and never touches `effort.md`.
- The `roles.main=codex` branch states the prompt-hint-only rule and that
  `-c model_reasoning_effort` stays sourced solely from `codex.reasoningEffort`.
- Line 1 of the fix block parses as `{model}.{effort}` in the unchanged vocabulary.
- A grep proves no consumer file (`review-fix`, `review-loop`, `review-full`, `full-apply`,
  `ptp-full-apply`, `workflows/ptp-full-apply.js`) was modified by this change.
- `npx -y openspec validate 0049_01_fix-effort-evaluation --strict` passes.

## Source

- Brainstorm: `openspec/changes/0049_01_fix-effort-evaluation/brainstorm.md`
