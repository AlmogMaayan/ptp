# TLDR — 0054_03_scope-code-fingerprint-to-change-footprint

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** The code-review convergence marker's fingerprint stops hashing the whole working
tree and instead hashes exactly the paths the reviewed change touched — recorded in the marker itself —
so a converged review's proof survives unrelated work by other changes. The six-condition skip
predicate is untouched, and every edit *inside* the recorded footprint still denies the skip; the one
thing that genuinely narrows is the deliberately-accepted residual `design.md` §1 names — a brand-new
file added to this same change after its marker was written is no longer caught by a digest (it is
caught in practice by `contractDigest`, which covers `tasks.md`).

## What changes

- Fingerprint version bumps `1` → `2` (domain tag `ptp-code-fingerprint/2`); v1 markers become
  unrecognized, which just means the review runs.
- `trackedDigest` / `untrackedDigest` are scoped to a **footprint**: the change's own merge-base diff
  paths plus untracked paths, captured at write time and frozen into the marker.
- A new `footprint` object records those paths; a new sixth input `footprintDigest` binds the value to
  them, so an edited footprint invalidates the marker instead of narrowing it.
- The scoped diff uses `--no-renames` and `:(literal)` pathspecs so the digest depends only on
  footprint paths; `--no-renames` is on the capture too, so a rename's *source* path is not dropped;
  and both capture commands run `-z` from the repo root so git never C-quotes or subtree-scopes a path
  out of the footprint.
- `contractDigest` is unchanged and still re-enumerated by rule, so a new spec delta still invalidates.
- The "whole-tree scope is the expected shape, not a defect" rationale is rewritten to say the opposite,
  and `ptp-full-apply`'s "proof survives for the last story only" concession is retired.
- `/ptp:backlog-continue`'s skip evidence now says "this change's diff footprint" rather than "the
  working tree".

## Surface area

**Files**
- `skills/ptp-review-loop/SKILL.md` — modified — the v2 algorithm, the footprint, and the rewritten
  scope rationale live here.
- `skills/ptp-full-apply/SKILL.md` — modified — retires the "last story only" concession.
- `skills/ptp-backlog-continue/SKILL.md` — modified — evidence and mismatch-reason wording.
- `openspec/specs/review-loop/spec.md` — modified — two requirements replaced.
- `openspec/specs/backlog-continue/spec.md` — modified — one requirement replaced.

**Classes / components** — None.

**Methods / functions** — None.

**Models / data** — the `kind = code` marker's `fingerprint` object: `version` `1` → `2`, new
`footprint` object (`codeTracked`, `codeUntracked`, `contract`), new `inputs.footprintDigest`,
redefined `inputs.trackedDigest` and `inputs.untrackedDigest`.
