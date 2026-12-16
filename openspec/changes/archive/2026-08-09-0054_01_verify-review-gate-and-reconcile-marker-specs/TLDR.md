# TLDR — 0054_01_verify-review-gate-and-reconcile-marker-specs

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** We checked whether a slice can be marked processed without its code review
converging — it cannot, the gate holds end to end — and we lock that chain into the specs while
repairing the two spec contradictions the check exposed.

## What changes

- The verified gate chain (`BOTH_PHASES_DONE` per slice → every slice `processed` → epic `in-review`)
  becomes explicit spec scenarios in `full-apply-review-target` and `backlog-run`, so weakening any
  link is visibly a spec change.
- `review-severity` stops claiming that a `kind = code` review-convergence marker is never written —
  a sentence that was true in 2024's `0040_03` and false since `0052`, and which contradicted both
  `review-loop` and the shipped `agents/ptp-review.md`. `review-loop` becomes the single owner of that
  fact.
- `review-loop` now excludes marker directories from **all three** fingerprint digests, not just the
  contract digest. Without this the marker can never match itself wherever `openspec/` is tracked, so
  the skip feature would be inert.
- `skills/ptp-review-loop/SKILL.md` stops describing itself as diverging from its own capability,
  because it no longer does.
- No runtime behavior changes. No `.js` file is touched.

## Surface area

**Files**
- `openspec/changes/0054_01_.../specs/full-apply-review-target/spec.md` — added — new requirement
  pinning the per-slice gate's exhaustiveness, its final-review input, and Phase B's single door.
- `openspec/changes/0054_01_.../specs/backlog-run/spec.md` — added — new requirement pinning the
  end-to-end chain up to the epic-level `in-review` write.
- `openspec/changes/0054_01_.../specs/review-severity/spec.md` — added — MODIFIED delta removing the
  stale no-marker claim and deferring to `review-loop`.
- `openspec/changes/0054_01_.../specs/review-loop/spec.md` — added — MODIFIED delta widening the
  marker-directory exclusion to all three digests.
- `skills/ptp-review-loop/SKILL.md` — modified — the *Exclusions* paragraph now records agreement with
  the capability instead of a pending amendment.

**Classes / components**
None.

**Methods / functions**
None.

**Models / data**
None. The `reviews/code.json` marker schema is unchanged — no field added, removed, or renamed, and no
version bump. Existing markers remain valid.
