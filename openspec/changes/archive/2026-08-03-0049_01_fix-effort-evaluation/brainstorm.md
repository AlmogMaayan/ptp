# Brainstorm — 0049_01_fix-effort-evaluation

Run **autonomously** (no clarifying questions were asked). Every open question below was
answered by a recorded assumption rather than by asking, and each assumption names what would
falsify it.

## Problem

`/ptp:effort` scores one thing: how hard it is to **build** a change, from `tasks.md` size,
spec-delta count, and subject matter. Its output (`openspec/changes/<id>/effort.md` line 1,
`{model}.{effort}`) drives `/ptp:apply` and `ptp-full-apply`'s apply agent through
`ptp-run-at-model`'s read-from-`effort.md` target.

Nothing scores how hard it is to **fix a review's findings**. Every fix-running surface in the
repo therefore hardcodes one constant, `opus.high`:

- `commands/review-fix.md` step 2 — "invoke `ptp-run-at-model` with target `opus.high`".
- `commands/review-loop.md` / `commands/review-full.md` — the loop and the dual-reviewer
  orchestrator both run their confirm-and-fix work at `opus.high`.
- `skills/ptp-full-apply/SKILL.md` and `commands/full-apply.md` — the per-story review agent is
  hardcoded `model: 'opus'`, explicitly independent of that story's `effort.md`.

That constant is wrong in both directions. Three one-line `low` typo fixes in a spec delta do
not need `opus.high`; one `high`-severity finding that says "this contract contradicts
`ptp-backlog`'s status table" needs opus judgment even if the change it landed in was scored
`sonnet.medium`.

## Constraint discovered while exploring

There is **no `skills/ptp-effort/SKILL.md`**. `/ptp:effort` is a command-only surface: the
`effort-rubric` capability states the rubric "SHALL be stated authoritatively in
`commands/effort.md` … and mirrored in `commands/plan.md`", and mandates that where the two
disagree `commands/effort.md` wins. So "the skill surface of `/ptp:effort`" is `commands/effort.md`
itself plus the `commands/plan.md` mirror — this slice creates no new skill, and follows the
existing authority/mirror rule rather than inventing a second home for the rubric.

## Options considered

### Where the fix recommendation lives

- **A. Ephemeral return value only — no file. (chosen.)** `fix` mode returns the same
  strict two-part block `/ptp:effort` already emits, and writes nothing. Rationale: the input is
  a *frozen set of confirmed findings*, and `commands/review-fix.md` already establishes that
  "reviews … are **displayed in the conversation, not persisted to a file**". A fix score is
  valid only for the finding set that produced it; `ptp-review-loop` can produce up to five
  different finding sets for one change in one run. A file would be stale the moment the next
  iteration reviews. The block shape is preserved so a consumer can hand line 1 straight to
  `ptp-run-at-model` as a `{model}.{effort}` target with no new parsing.
- **B. A durable sibling file `effort-fix.md`.** Rejected: encodes a per-round value as a
  per-change fact, and forces a staleness/ownership question (who rewrites it on iteration 3?
  does an archived change keep it?) that buys nothing — no consumer needs it after the fix run
  it was computed for.
- **C. Overwrite `effort.md`.** Rejected outright and turned into an explicit prohibition: it
  would destroy the apply recommendation that `/ptp:apply` and `ptp-full-apply` still read, and
  a resumed apply would silently run at a fix score.

### How the fix score relates to the apply score

- **A. Independent, neither floored nor capped by the apply score. (chosen.)** The apply score
  measures the size of the thing being built; the fix score measures the size of the
  corrections. They are different quantities over different inputs, so clamping one by the other
  imports the exact error this slice exists to remove.
- **B. Clamp to at most the apply target ("a fix can never be harder than the build").**
  Rejected by counter-example: a `sonnet.medium` change can attract one architectural
  `high`-severity finding whose remedy is genuinely opus work.
- **C. Floor at the apply target.** Rejected by the scope's own counter-example: a 40-task
  `opus.high` apply can yield three trivial `low` fixes.

### Which signals to score

- **A. A fix-specific signal set — finding count, severity mix, file count and spread, and
  transcription-vs-judgment. (chosen.)** All four are computable from the frozen findings plus
  the change artifacts, which is exactly what the fix runner already holds.
- **B. Reuse the apply signal table with re-tuned thresholds.** Rejected: the two headline apply
  signals (total task count, spec-delta-file count) have **no** defined value over a finding
  set. Re-tuning a threshold on a quantity that is not an input is not a rubric.

### Vocabulary

- **A. Reuse `haiku|sonnet|opus` × `low|medium|high|xhigh` unchanged. (chosen.)** The
  `effort-rubric` capability pins those two sets, and `ptp-run-at-model` validates targets
  against that grammar. A fix-only token would be unconsumable.
- **B. A separate coarse scale (e.g. `trivial|normal|deep`).** Rejected — needs a translation
  layer at every call site.

## Assumptions recorded (not asked)

1. **`fix` mode is selected by an explicit `mode:fix` token**, matching the repo's existing
   per-invocation token style (`rounds:{count}` in `ptp-backlog-run`, `fast:on` in
   `ptp-run-at-model`). Absent the token, `/ptp:effort` behaves exactly as today.
2. **The finding set is supplied by the caller, already confirmed and frozen.** `/ptp:effort` does
   not review, does not confirm, and does not invent findings — it scores what it is handed. This
   mirrors `review-fix`'s freeze-then-hand-off structure and keeps the mode usable from inside a
   loop iteration.
3. **The mode is review-kind-agnostic in structure** (code / artifact / brainstorm findings all
   score through the same four signals), with one kind-specific note: artifact fixes carry a
   re-validation coupling because an edit to a spec delta must keep `proposal.md`, `tasks.md`, and
   the delta mutually consistent and still pass `openspec validate --strict`.
4. **An absent or empty frozen finding set is not an error.** The mode declines to produce a
   recommendation and says so; the caller keeps whatever default it has today (`opus.high`), so
   this slice can land with zero consumer edits and change no behavior.
5. **No consumer is wired here.** `review-fix`, `review-loop`, `review-full`, `ptp-full-apply` and
   the `full*` family are untouched and keep their hardcoded `opus.high`. This mirrors the
   `ptp-agent-roles` 0027_01 precedent exactly: define the contract, wire nothing.

## Design sketch (validated against the repo, then carried into design.md)

Two dials, as in apply mode. Model dial from severity ceiling, cross-surface spread, and whether
any finding leaves design open. Effort dial from finding count and the transcription test, with a
round-down when *every* confirmed finding is a transcription of a stated remedy at a stated
location — the fix-side analogue of the existing `tasks.md`-detail round-down — and the same
executional-risk carve-out (concurrency, invariants, security, auth, data migration keep their
`high`/`xhigh` regardless of how precisely the remedy is written).

The `roles.main=codex` branch is inherited verbatim from the existing preamble rather than
restated with new force: the fix recommendation may inform an **optional natural-language prompt
hint only**; the runtime `-c model_reasoning_effort` value stays sourced **solely** from
`codex.reasoningEffort` and the model from `codex.model`.
