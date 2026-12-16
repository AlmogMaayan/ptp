# TLDR — 0043_01_opus-medium-effort-rubric

> Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
> design.md / tasks.md / specs for the authoritative detail.

**In one sentence:** Make `opus.medium` reachable in the ptp model+effort rubric by adding the missing
decision-table rows, and stop the one-directional upward ratchet by giving the EFFORT dial an explicit
round-down trigger that outranks the round-up rule when `tasks.md` leaves no design judgment open.

## What changes

- Two new rows in `commands/effort.md`'s step-4 decision table: `opus | medium` (broad blast radius,
  but the tasks leave no design judgment open — and not concurrency/security/migration work, which
  keeps its existing higher-effort rows) and `sonnet | low` (mechanical sonnet-scope work whose tasks
  leave no design judgment open).
- The table is re-framed as **non-exhaustive calibration anchors**, not the list of legal
  `{model}.{effort}` pairs — so any combination the two dials independently point to is valid.
- A new **round-down trigger** below that table: when `tasks.md` names the file and the edit for each
  task and leaves nothing for the implementer to decide (the verification half can be per-task or a
  mapped `## Verification` section), drop the EFFORT dial one step. It never touches the MODEL dial, never
  drops more than one step, explicitly outranks the round-up rule, and does not fire when the risk is
  executional (concurrency, invariants, security, auth, migration) rather than design.
- The step-3 signal row "effort can be lower" becomes a pointer to that trigger instead of a weaker
  second statement of it.
- `commands/plan.md` mirrors all of it: `opus · medium` joins the legal-pairs sentence and the anchor
  chain, the round-up rule gains the round-down exception, and `commands/effort.md` is named as
  authoritative if the two ever disagree.
- Motivation, in one number: 41 of 73 archived changes recommended opus, 16 of the last 20, and only
  two ever reached `opus.medium` — both by an author overriding the table by hand.

## Surface area

**Files**
- `commands/effort.md` — modified — step-3 signal row repointed; step-4 table gains two rows, an
  anchors framing clause, and the round-down trigger block.
- `commands/plan.md` — modified — mirrored rubric gains `opus · medium` in two places and the
  round-down exception beside the round-up rule.
- `openspec/changes/0043_01_opus-medium-effort-rubric/{brainstorm,proposal,design,tasks,effort,TLDR}.md`
  — added — planning artifacts for this change.
- `openspec/changes/0043_01_opus-medium-effort-rubric/specs/effort-rubric/spec.md` — added — new
  capability capturing the rubric as a tracked contract for the first time (all-ADDED).

**Classes / components**
- None

**Methods / functions**
- None

**Models / data**
- None — the `{model}.{effort}` token contract is unchanged. `medium` and `low` were already valid
  effort tokens; this change only makes them reachable from the table. The new `effort-rubric`
  capability documents the choice procedure and introduces no new data shape.
