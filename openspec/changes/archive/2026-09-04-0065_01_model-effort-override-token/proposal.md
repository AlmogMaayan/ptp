# Wire /ptp:analyze into the caller-side model: override token

## Why

`/ptp:brainstorm`, `/ptp:prd`, `/ptp:brainstorm-full`, and `/ptp:prd-full` already accept the opt-in
`model:<model>.<effort>` override token, but `/ptp:analyze` — the remaining `opus.high` main-run
caller — still hardcodes `opus.high` with no override, an inconsistency a user hits the moment they
try `/ptp:analyze model:fable.high "<subject>"`. This slice extends the already-single-sourced token
to `/ptp:analyze`.

## What Changes

- **`skills/ptp-analyze/SKILL.md` "## Run at model"** gains a `model:` parse-and-strip step that runs
  in the outer session **before** the branch guard, **references** `ptp-run-at-model`'s "Optional
  caller-side `model:` override token" section rather than restating it, and passes the resolved
  target (`opus.high` by default, or the valid override) to the single `ptp-run-at-model` invocation
  in place of the hardcoded `opus.high`; the main run receives the **token-stripped** subject text.
- **`commands/analyze.md`** gains only a non-normative advertisement — the frontmatter `argument-hint`
  notes the optional token and `## Arguments` adds one pointer line to the owning skill — restating no
  dispatch policy, keeping the thin front door the `analyze` spec mandates.
- **`skills/ptp-run-at-model/SKILL.md`**'s supporting-callers sentence adds `/ptp:analyze` (and its
  skill `skills/ptp-analyze`).
- **Spec deltas:** `run-at-model` gains an ADDED "analyze honors the caller-side model: override
  token" requirement (mirroring the brainstorm-full one); `analyze` gets a MODIFIED "opus.high via
  ptp-run-at-model" requirement so the branch guard is no longer its **only** outer-session
  precondition and the main run receives the token-stripped (not raw) subject.
- **`README.md`** gains a changelog row; **`.claude-plugin/plugin.json`** and
  **`.claude-plugin/marketplace.json`** are version-bumped.

## Build state

GREEN

## Context

The token was generalized in `skills/ptp-run-at-model/SKILL.md` (present on master);
`commands/brainstorm.md` is the reference parse-and-strip. Reconciled against the live tree:
`git log master..HEAD` is empty (branch `epic-0065` equals master) and `/ptp:brainstorm` already
supports the token, so **no brainstorm edit is in scope** — analyze is the only remaining opt-in.
Reference precedent: archived `0030_01_brainstorm-full-model-tag`.
