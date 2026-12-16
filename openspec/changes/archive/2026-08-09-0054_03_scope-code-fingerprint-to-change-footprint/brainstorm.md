# Brainstorm — 0054_03 Scope the code-marker fingerprint to the change's diff footprint

*Autonomous brainstorm (run inline from `/ptp:plan` under `/ptp:plan-multiple`). No clarifying
questions were asked; every ambiguity is resolved below with the assumption recorded.*

## Context

`skills/ptp-review-loop/SKILL.md` (**## Code-marker fingerprint**) and
`openspec/specs/review-loop/spec.md` (*The code review-convergence marker carries a content
fingerprint*) define a `sha256` content fingerprint stamped into a `kind = code`
review-convergence marker. Today it is:

```
value = sha256( "ptp-code-fingerprint/1" LF baseBranch LF mergeBase LF
                trackedDigest LF untrackedDigest LF contractDigest )
```

- `trackedDigest` = `sha256` of the bytes of `git diff <mergeBase>` (one-revision form → working tree)
- `untrackedDigest` = `sha256` over the sorted `<path>\0<sha256 bytes>` lines of **every** path from
  `git ls-files --others --exclude-standard`
- `contractDigest` = `sha256` over the sorted lines of the change folder's review contract set
  (`tasks.md`, `proposal.md`, `design.md`, every `specs/**/spec.md`)

The first two are **repo-wide by construction**, and the skill currently declares that deliberate:

> "**Scope, and the over-invalidation it implies.** … That is over-invalidation in the **safe**
> direction … and it is the expected shape, not a defect to work around by narrowing the digest."

The consequence is that the marker is invalidated by **any** byte moving anywhere in the working
tree — including bytes that belong to a *different* change. Two live siblings of that bug:

1. **Cross-epic churn.** `/ptp:backlog-run` runs epics back-to-back on one shared, never-committed
   feature branch. Epic 1's converged marker stops matching the instant epic 2's apply writes a
   file, so `/ptp:backlog-continue` re-runs a `/ptp:review-full` that already converged over
   byte-identical content.
2. **Intra-epic multi-story.** `skills/ptp-full-apply/SKILL.md:133` already concedes this in prose:
   "**On a multi-story run, expect that proof to survive for the last story only.**"

The stated justification — "a code review's own contract is the repo-wide merge-base diff, so a
change-scoped digest would claim more than the review proved" — conflates two different things: what
the reviewer *looked at* and what the marker *claims*. The marker claims only "the content this
review evaluated has not moved." Files the review never saw (they did not exist yet) cannot falsify
that claim, and every one of them is covered by its own change's own review gate.

## Goal

Replace the two repo-wide digests with digests scoped to the **reviewed change's own diff
footprint** — the concrete path set captured at write time — while preserving the safety predicate
exactly: any edit inside the footprint, any contract-set edit, any `mergeBase` move, an uncomputable
input, or a `cap-reached` terminal state still denies the skip.

## Options considered

### Option A — Freeze the write-time footprint into the marker and scope the digests to it *(recommended)*

At write time, immediately before the marker write (the existing ordering point), capture:

- `codeTracked` — `git diff --name-only <mergeBase>` (one-revision, working tree)
- `codeUntracked` — `git ls-files --others --exclude-standard`
- `contract` — the change folder's review-contract paths, as enumerated by the existing rule

…minus the marker-directory exclusion that already applies to every input. Record all three lists
verbatim in the marker as `fingerprint.footprint`, add `footprintDigest` (a digest of that recorded
footprint) as a **sixth** fingerprint input, and redefine:

- `trackedDigest` = `sha256` of `git diff --no-renames <mergeBase> -- :(literal)<p> …` over exactly
  the recorded `codeTracked` paths, bytewise sorted
- `untrackedDigest` = `sha256` over sorted `<path>\0<sha256 bytes | absent>` lines for exactly the
  recorded `codeUntracked` paths — **never** re-running `git ls-files` at read time

Bump `fingerprint.version` to `2` and the domain tag to `ptp-code-fingerprint/2`.

*Why it wins:* it is the only option where the reader provably recomputes over **the same paths the
writer hashed**, which is what makes a mismatch attributable rather than opaque. Frozen-set semantics
also give the rename/delete answer for free: a footprint path that disappears reads as a deletion
hunk (tracked) or `<absent>` (untracked), so the digest moves and the skip is denied. Blast radius is
two prose files plus two spec capabilities; no code.

*Cost:* the recorded footprint makes markers larger, and the reader must build a pathspec list.

### Option B — Re-derive the footprint at read time from the change folder

Do not record paths; at read time derive "this change's files" from its `tasks.md` / spec deltas and
hash those.

*Rejected.* The derivation is heuristic (tasks.md names files in prose), so writer and reader can
disagree about the path set, which is exactly the failure mode a fingerprint must not have. A path
the derivation misses is a file whose edit silently does **not** deny the skip — a real weakening.

### Option C — Keep the repo-wide digests, add a per-change allow-list of "expected" churn

Keep `trackedDigest` repo-wide but subtract paths known to belong to other changes.

*Rejected.* "Belongs to another change" is not knowable from the working tree — ptp never commits
during apply/review, so there is one undifferentiated diff. It would need the same footprint capture
as Option A, plus a subtraction step, and would still invalidate on any brand-new file.

### Option D — Do nothing; accept the over-invalidation

*Rejected.* This is the status quo the parent bug report names. It costs a full dual-reviewer
`/ptp:review-full` per already-converged change on every multi-epic run, and the prose that defends
it is what this slice was carved out to correct.

## Design decisions (assumptions recorded)

- **D1 — v1 markers become ineligible, not dual-read.** A v2-aware reader recognizes version `2`
  only. An in-flight v1 marker is *unrecognized* and therefore ineligible under the existing
  fail-closed rule, so the review simply runs. Rejected alternative: teach readers both algorithms —
  double the surface to keep reproducible, for one extra review in a pre-production repo.
- **D2 — the contract set is still enumerated at read time, by rule.** `fingerprint.footprint.contract`
  is recorded for **attribution only**; `contractDigest` re-enumerates `tasks.md`, `proposal.md`,
  `design.md`, `specs/**/spec.md` when it is recomputed. Freezing that list would let a spec-delta
  file added after the write escape the digest — a weakening.
- **D3 — `--no-renames` is mandatory on the scoped tracked diff.** With a pathspec, git's rename
  detection can pair a footprint path against a counterpart *outside* the pathspec, making the output
  depend on files the footprint deliberately excludes. `--no-renames` makes each footprint path's
  status path-local and the digest reproducible. A rename still denies the skip: the old path shows
  a deletion.
- **D4 — an empty footprint is legitimate; an uncomputable one is not.** A change whose merge-base
  diff touches no tracked or untracked file yields empty lists and well-defined digests. Any command
  that fails (non-zero exit, no merge base, no git) leaves the fingerprint **uncomputable**, and the
  existing rule applies unchanged: write the marker with `fingerprint` **omitted entirely**. The two
  must never be confused, because an empty footprint that was really a silent failure would cover
  nothing.
- **D5 — the marker-directory exclusion survives, applied at capture.** The existing rule ("a marker
  is never reviewed content", excluding all `openspec/changes/*/<marker-dir>/`) is applied when the
  footprint is captured, so excluded paths never enter the frozen list and cannot re-enter at read
  time. Per the dependency on `0054_02`, the marker directory is `stages/`.
- **D6 — staging an untracked footprint file still moves the digest.** `git add` of a footprint file
  changes the scoped `git diff <mergeBase>` output even though no byte changed. This is unchanged
  from v1 and is over-invalidation in the safe direction; it is not worth special-casing.
- **D7 — the six-condition predicate keeps its shape.** Only condition 3's well-formedness list
  grows (six named inputs plus the `footprint` object). Conditions 1, 2, 4, 5, 6 are untouched.

## Risks

- **Under-scoping is the one dangerous direction.** Mitigated by: the footprint being captured from
  the change's *own* merge-base diff at the last possible moment (so everything the review saw is in
  it), the frozen list being recorded in the marker, and every disappearance inside it denying.
- **Concurrent spec edits with `0054_02`.** Both slices modify the same `review-loop` requirement.
  Apply-time ordering (0054_02 first) plus a re-read-then-rebase step in `tasks.md`.
- **Marker size.** A large change records a long path list. Acceptable: it is a JSON array of paths,
  and it is the price of reader/writer agreement.

## Success criteria

- The skill and the capability both define a v2, footprint-scoped algorithm with six inputs.
- The "expected shape, not a defect" rationale is gone, replaced by one that names the two sibling
  bugs.
- `skills/ptp-full-apply/SKILL.md`'s "last story only" concession is retired.
- `/ptp:backlog-continue`'s reporting text names the footprint in its evidence and mismatch reasons.
- `openspec validate 0054_03_… --strict` passes.
