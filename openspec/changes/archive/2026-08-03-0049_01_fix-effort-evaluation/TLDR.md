# TLDR — 0049_01_fix-effort-evaluation

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** `/ptp:effort` gains a second, explicitly-selected `mode:fix` that scores the
`{model}.{effort}` pair for *fixing* a frozen set of confirmed review findings — a rubric of its own,
computed independently of the change's apply score — while the apply rubric stays unmodified
(additions only) and no consumer is wired.

## What changes

- A `mode:` token selects the mode: `mode:fix` for the new rubric, `mode:apply` (or no token) for
  today's document. An out-of-enum value is reported and treated as `apply`, never stopping.
- Fix mode's input is a **frozen set of confirmed findings supplied by the caller**. It never reviews,
  confirms, or invents a finding; an absent or empty set declines to recommend and is not an error.
- Four fix-specific signals: finding count, severity mix (ceiling, not modal), file count and spread
  across surfaces, and transcription vs open design judgment.
- Two dials in the unchanged vocabulary (`haiku`/`sonnet`/`opus` × `low`/`medium`/`high`/`xhigh`), an
  eight-row non-exhaustive anchor table, a one-step effort round-down when every finding is a
  transcription, and an executional-risk carve-out that outranks it.
- The divergence from apply scoring is stated in the contract with both counter-examples: task count
  and spec-delta count are not inputs, and the fix target is neither floored at nor capped by the
  apply target.
- Fix mode **writes no file** — in particular it never touches `effort.md`. Indeterminate signals fall
  back to `opus.high`, named in the justification.
- Under `roles.main=codex` the fix recommendation is an optional prompt hint only; the runtime
  `-c model_reasoning_effort` stays sourced solely from `codex.reasoningEffort`.
- Nothing consumes the rubric yet: `/ptp:review-fix` still dispatches at `opus.high` and
  `ptp-full-apply`'s review agent stays hardcoded `opus`. `0049_02` and `0049_03` wire it.

## Surface area

**Files**
- `commands/effort.md` — modified — a Mode paragraph under `## Inputs` and one new trailing
  `## Fix mode (mode:fix)` section (including the divergence sub-part). The apply rubric — steps 1–6,
  both tables, the round-down prose, `## Hard rules` — is additions-only, zero modified lines.
- `commands/plan.md` — modified — 2–3 pointer sentences under the existing *Model + effort rubric for
  `/ptp:apply`* section; no fix table, threshold, or trigger is copied.
- `openspec/changes/0049_01_.../specs/effort-rubric/spec.md` — added — 7 ADDED requirements on the
  existing `effort-rubric` capability; none modified, none removed.

**Classes / components**
- None. Prose-only contract slice: no skill file (`/ptp:effort` is command-only — there is no
  `skills/ptp-effort/`), no workflow, no `.js`.

**Methods / functions**
- None.

**Models / data**
- The two-part output block — unchanged in shape (line 1 exactly `{model}.{effort}`, line 2 empty,
  lines 3+ justification), now also emitted ephemerally by fix mode.
- `openspec/changes/<id>/effort.md` — unchanged; explicitly never written by fix mode.
- No config key, no new model or effort token, no second machine format.

**Recommended apply settings:** `opus.medium` (per `effort.md`).
