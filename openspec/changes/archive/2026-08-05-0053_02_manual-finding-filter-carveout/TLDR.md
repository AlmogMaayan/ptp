# TLDR — 0053_02_manual-finding-filter-carveout

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Sharpen the review loop's "manual check / add a test" drop filter so it never
swallows a finding that *reports* a banned manual-QA task inside a change's `tasks.md` — because
fixing that finding means editing the file, not asking a human to go check something.

## What changes

- Step **(c1)** of the shared review loop gains an explicit carve-out with two required conditions:
  the finding's *subject* is a banned manual-task line in the change's own `tasks.md`, **and** its
  remedy is an edit to that file.
- The rule is restated once as the memorable general test: **(c1) drops a finding for what it asks
  *you* to do, never for which words appear in it.**
- The `review-loop` capability gains a requirement carrying the carve-out, its conditions, and an
  explicit note that surviving (c1) does not exempt a finding from the severity partition.
- The code-review agent's two-part Filter carries the carve-out in Phase 1, and Phase 2 carries it
  **by reference** so the two phases cannot drift.
- Everything else about the filter is untouched — pure "verify by hand" and pure "add a test"
  suggestions with no defect pointer are still dropped, word for word.

## Surface area

**Files**
- `skills/ptp-review-loop/SKILL.md` — modified — one paragraph added inside step (c1).
- `agents/ptp-review.md` — modified — Phase 1 Filter sub-bullet states the carve-out; Phase 2 bullet
  carries it by reference.
- `openspec/changes/0053_02_manual-finding-filter-carveout/specs/review-loop/spec.md` — added — ADDED
  requirement with five scenarios.

**Classes / components**
- None.

**Methods / functions**
- None.

**Models / data**
- None.
