# Brainstorm — 0014_02_review-completion-markers

> Slice 2 of 2 in epic 0014. Sibling (depends on): `0014_01_status-step-table`.
> Autonomous brainstorm (no clarifying questions; assumptions documented below).

## Request (slice scope)

The overall request asks `/ptp:status` to show each lifecycle step including
**brainstorm review** and **plan review**. Slice `0014_01` renders the whole table
and recommendation but can only show those two review steps as *inferred /
not-tracked*, because the review loops leave no durable record. This slice
(`0014_02`) makes those two columns **authoritative** by having the write-capable
review commands record a durable "review converged" marker in the change folder,
and by upgrading `/ptp:status` to read that marker (falling back to the inferred
value `0014_01` already produces when the marker is absent).

## Project context

- Review of a brainstorm: `/ptp:review-brainstorm-full` (write-capable inline-fix
  loop, runs the branch guard) and `/ptp:review-brainstorm` (strictly read-only
  audit-only PASS/WARN/FAIL — "edits nothing", runs no branch guard).
- Review of plan artifacts: `/ptp:review-plan-full` and the `-loop` variants
  (write-capable inline-fix loops) and `/ptp:review-plan` (read-only audit-only).
- The shared loop protocol lives in `skills/ptp-review-loop/SKILL.md`. It iterates
  review→confirm→fix until **DONE** (zero confirmed findings) or **ITERATION CAP
  REACHED**. These are the natural points to stamp a marker.
- `commands/status.md` is the read-only status command that `0014_01` rewrote into a
  per-step table; its two review columns are the consumers of this marker.

## Assumptions (autonomous mode)

1. **Only write-capable review commands stamp the marker.** The read-only audit
   commands (`/ptp:review-brainstorm`, `/ptp:review-plan`) must keep editing nothing
   — stamping a file would violate their read-only contract. So markers come from the
   `-full` / `-loop` inline-fix families (and `/ptp:review-fix`), which already run
   the branch guard and write to the change folder. A PASS from a read-only audit
   does NOT produce a marker (documented limitation; the inferred value covers it).
2. **Marker = a small durable file in the change folder**, one per review kind:
   - brainstorm review → e.g. `reviews/brainstorm.json` (or `.brainstorm-review`)
   - plan review → e.g. `reviews/plan.json`
   Contents: terminal state (`converged` vs `cap-reached`), reviewer(s) that ran
   (superpowers / codex / both), iteration count, timestamp. Status only needs the
   terminal state + which reviewers, but recording the rest is cheap and useful.
3. **Marker is written on loop termination** — both on DONE (converged) and on
   ITERATION CAP REACHED (so status can distinguish "reviewed & clean" from
   "reviewed but hit the cap with findings open"). For the dual-reviewer `-full`
   commands, the marker reflects the combined outcome (Phase 2 only runs if Phase 1
   converged, per existing semantics).
4. **Status reads the marker, falls back gracefully.** `0014_01` already renders the
   two columns tolerantly when no marker exists; this slice just makes status prefer
   the marker when present. Absence stays non-erroring — this preserves `0014_01`'s
   tolerance contract verbatim.
5. **Marker placement must not break OpenSpec validate or archive.** The marker lives
   under the change folder but must not be mistaken for a spec/proposal artifact. A
   `reviews/` subfolder (sibling to `specs/`) keeps it clearly out of the artifact
   set. Verify `openspec validate --strict` ignores it.

## Options considered

### Option A — `reviews/<kind>.json` markers written by the write-capable loops (recommended)
The `ptp-review-loop` terminal states (DONE / CAP) write a small JSON marker per
kind; the `-full`/`-loop` commands (and `/ptp:review-fix`) wire it; status reads it.
- Pros: authoritative, distinguishes converged vs cap-reached, records reviewer set,
  cheap, lives in one shared skill (single wiring point), preserves read-only audit
  commands, preserves `0014_01` fallback.
- Cons: read-only audit-only PASS still doesn't stamp (acceptable, documented).

### Option B — Append a marker line to the reviewed artifact itself (e.g. an HTML comment in brainstorm.md / proposal.md)
- Cons: pollutes the artifact, brittle to parse, risks confusing other readers and
  the review loops themselves; muddies the artifact's authority. Rejected.

### Option C — A single per-change state file covering all steps
- Cons: same over-engineering rejected in `0014_01` — couples reviews to a
  cross-cutting state machine every command must maintain. Out of scope. Rejected.

## Decision

**Option A.** Add durable per-kind review markers under `openspec/changes/<id>/reviews/`,
written by the write-capable review loops at their terminal states (converged /
cap-reached, with reviewer set + iteration count + timestamp), wired once in the
shared `ptp-review-loop` skill and surfaced by its `-full`/`-loop` commands and
`/ptp:review-fix`; then update `/ptp:status` to prefer the marker for the two review
columns, falling back to `0014_01`'s inferred value when absent. Read-only audit
commands keep editing nothing.

## Dependency / cross-reference

Depends on `0014_01_status-step-table`, which establishes the two review columns and
their tolerant-of-absence rendering. This slice fills that column contract with a
durable marker and makes status read it. Shipping order: `0014_01` then `0014_02`.
