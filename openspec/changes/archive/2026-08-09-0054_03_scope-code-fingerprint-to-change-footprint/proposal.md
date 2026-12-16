# Scope the code-marker fingerprint to the reviewed change's own diff footprint

## Why

The `kind = code` review-convergence marker's content fingerprint hashes the **whole** working tree,
so a converged review's proof is destroyed by any byte that moves anywhere — including bytes owned by
a completely different change. Under `/ptp:backlog-run`'s shared, never-committed branch and under a
multi-story `/ptp:full-apply`, that means the marker almost never survives long enough to authorize
the skip it exists to authorize, and `/ptp:backlog-continue` re-runs a full dual-reviewer review over
content that already converged byte-for-byte.

## What Changes

- **BREAKING** `fingerprint.version` becomes `2` with domain tag `ptp-code-fingerprint/2`; a `version: 1`
  marker is no longer a recognized version and is therefore ineligible (the review simply runs).
- **BREAKING** `trackedDigest` and `untrackedDigest` are redefined as **footprint-scoped** rather than
  repo-wide: they cover exactly the path set the reviewed change occupied at marker-write time.
- A new `fingerprint.footprint` object records that path set verbatim (`codeTracked`, `codeUntracked`,
  `contract`), and a new sixth input `footprintDigest` folds it into the composite value, so a reader
  recomputes over exactly the writer's paths and a mismatch stays attributable.
- The scoped tracked diff is taken with `--no-renames` and an explicit literal pathspec, making each
  footprint path's status path-local and reproducible between writer and reader.
- The **## Code-marker fingerprint** section's "Scope, and the over-invalidation it implies" rationale —
  which declares whole-tree scope "the expected shape, not a defect" — is rewritten to state the
  opposite and name the two sibling bugs it caused.
- `skills/ptp-full-apply/SKILL.md`'s "expect that proof to survive for the last story only" concession
  is retired.
- Skip-eligibility condition 3's well-formedness list grows to the six named inputs plus the
  `footprint` object, and condition 4 gains the rule that the recomputation uses the marker's
  **recorded** footprint as its path set, never one re-derived at check time. The six-condition
  predicate keeps its shape; conditions 1, 2, 5 and 6 are unchanged in substance.
- `/ptp:backlog-continue`'s evidence and ineligibility-reason reporting names the change's diff
  footprint instead of "the working tree".

## Context

`skills/ptp-review-loop/SKILL.md` **## Code-marker fingerprint** and
`openspec/specs/review-loop/spec.md` (*The code review-convergence marker carries a content
fingerprint*) jointly define the v1 algorithm: a `sha256` over `baseBranch`, `mergeBase`,
`trackedDigest` (`git diff <mergeBase>`, one-revision form), `untrackedDigest` (every path from
`git ls-files --others --exclude-standard`) and `contractDigest` (the change folder's review contract
set, hashed directly because `openspec/` may be gitignored). The only consumer today is
`/ptp:backlog-continue`'s step-4 review gate, specified in `skills/ptp-backlog-continue/SKILL.md`
and `openspec/specs/backlog-continue/spec.md`.

Two of those three digests are repo-wide by construction, and the skill defends that in prose as
deliberate: over-invalidation "in the safe direction … the expected shape, not a defect to work around
by narrowing the digest." That reasoning conflates what the reviewer *looked at* with what the marker
*claims*. The marker claims only that the content this review evaluated has not moved since; a file
created afterward by a different change cannot falsify that claim, and is covered by its own change's
own review gate. `skills/ptp-full-apply/SKILL.md:133` already concedes the resulting damage inside a
single epic ("expect that proof to survive for the last story only"); `/ptp:backlog-run`'s shared
uncommitted branch produces the same loss across epics.

The gap is that nothing anywhere records **which paths** a given review covered, so neither writer
nor reader can scope a digest without guessing. This change closes that by capturing the path set at
write time and carrying it in the marker.

## Goals

- A marker written for change A survives an apply that only touches files A never touched — no
  `/ptp:review-full` re-run for A on that basis alone.
- Any edit to any file inside the recorded footprint, any contract-set edit (including adding or
  deleting a spec delta), and any `mergeBase` move still deny the skip.
- A reader recomputes over **exactly** the path set the writer hashed, because that set is recorded
  in the marker rather than re-derived.
- A fingerprint mismatch names the component that changed, `footprintDigest` included.
- A `version: 1` marker authorizes nothing under a v2-aware reader, and the resulting behavior is
  exactly "the review runs", never an error.

## Non-goals

- No path- or directory-layout work: this slice does not move, rename, or create any file location.
  The marker lives at `openspec/changes/<id>/stages/code.json` as `0054_02` leaves it.
- No other marker kind: `brainstorm.json`, `plan.json` and `prd.json` carry no fingerprint and are
  untouched.
- No board-status prose, no `/ptp:status` column, no new report column or workflow argument.
- No dual-version reader: v1 markers are not migrated, rewritten, or recomputed.
- No change to the six-condition predicate's shape, to the atomic write protocol, or to who writes a
  marker.

## Alternatives considered

- **Re-derive the footprint at read time from the change folder** (parse `tasks.md` / spec deltas for
  the files the change claims to touch). *Rejected:* the derivation is heuristic over prose, so writer
  and reader can disagree about the path set. A path the derivation misses is a file whose edit
  silently fails to deny the skip — a genuine weakening of a safety gate, which is the one direction
  this change must not move. Risk: high; reversibility: poor (silent).
- **Keep repo-wide digests, subtract other changes' churn via an allow-list.** *Rejected:* "belongs to
  another change" is unknowable from the working tree — ptp never commits during apply or review, so
  there is one undifferentiated diff. It needs the same write-time capture as the chosen option plus a
  subtraction step, and still invalidates on any brand-new file. Strictly more effort, strictly less
  benefit.
- **Teach readers both v1 and v2 (dual-version reader).** *Rejected on cost:* it doubles the algorithm
  surface that must stay byte-reproducible between writer and reader, permanently, to save one extra
  review of each in-flight marker in a pre-production repo. The fail-closed rule already makes the
  unrecognized-version path safe and silent.
- **Do nothing.** *Rejected:* this is the status quo the parent bug names, and the prose defending it
  is what this slice was carved out to correct.

## Design

The full drill-down is in `design.md`. In summary:

**Capture (write time).** At the existing ordering point — after the run's final fix edit and final
verification, immediately before the marker write — the writer captures three bytewise-sorted path
lists: `codeTracked` from `git diff --no-renames --name-only -z <mergeBase>`, `codeUntracked` from
`git ls-files --others --exclude-standard -z --full-name` (both NUL-delimited, so no path is C-quoted;
both run from the repository root; `--no-renames` at capture so a rename's source path is not dropped),
and `contract` from the change folder's review contract
set. The existing marker-directory exclusion is applied **at capture**, so excluded paths never enter
the frozen lists. All three are recorded verbatim in `fingerprint.footprint`.

**Digests.** `footprintDigest` hashes a canonical serialization of the recorded footprint.
`trackedDigest` hashes `git diff --no-renames <mergeBase> -- :(literal)<path> …` over exactly the
recorded `codeTracked` paths. `untrackedDigest` hashes `<path>\0<sha256 bytes | absent>` lines for
exactly the recorded `codeUntracked` paths — `git ls-files` is **not** re-run at read time.
`contractDigest` is unchanged in definition and is still **re-enumerated by rule** at read time, so a
spec delta added after the write still moves it; the recorded `contract` list exists for attribution
only.

**Value.** `sha256` over the LF-joined `"ptp-code-fingerprint/2"`, `baseBranch`, `mergeBase`,
`footprintDigest`, `trackedDigest`, `untrackedDigest`, `contractDigest`.

**Predicate.** Unchanged in shape. Condition 3's well-formedness list becomes the six named inputs
plus a present `footprint` object with its three arrays; condition 4 recomputes per the v2 algorithm.
Everything else — `cap-reached` rejection, severity-floor ranking, reviewer sufficiency, fail-closed —
is untouched.

## Risks & edge cases

- **Under-scoping (the one dangerous direction).** Mitigated structurally: the footprint is captured
  from the change's own merge-base diff at the last possible moment, so everything the review saw is
  in it; the list is frozen into the marker rather than re-derived; and every disappearance inside it
  denies the skip.
- **Rename or deletion inside the footprint between write and read.** A tracked footprint path that is
  deleted or renamed away appears in the scoped diff as a deletion hunk; an untracked one reads as
  `<absent>`. Either moves the digest and denies the skip. The rename's *new* path is outside the
  footprint and is never hashed — harmless, the deny already fired.
- **Rename detection distorting a scoped diff.** Without `--no-renames`, git may pair a footprint path
  with a counterpart outside the pathspec, making output depend on excluded files. `--no-renames` is
  mandatory on the scoped diff for exactly this reason.
- **Empty footprint vs. uncomputable footprint.** An empty footprint (a change touching no tracked or
  untracked file) is legitimate and yields well-defined digests. A command that fails leaves the
  fingerprint **uncomputable**, and the existing rule stands unchanged: write the marker with
  `fingerprint` omitted entirely. Conflating the two would produce a marker that covers nothing.
- **Staging a footprint file with no byte change** no longer moves any digest, and this is a
  deliberate divergence from v1. The scoped diff's pathspec is exactly the recorded `codeTracked`
  list, which does not contain a path recorded as untracked, so the new-file hunk v1's unscoped diff
  rendered is never produced; the path is still on disk with the same bytes, so its `untrackedDigest`
  line is unchanged. The marker stays valid — correctly, the content the review evaluated being
  byte-identical. Scoping removes this over-invalidation rather than preserving it.
- **Quoted paths in the capture output.** `git diff --name-only` and `git ls-files --others` C-quote
  paths with non-ASCII or shell-special bytes by default; a quoted string recorded as a path matches
  nothing as a `:(literal)` pathspec, which would silently drop that file from the footprint — the
  one dangerous direction. Both capture commands are therefore `-z` (NUL-delimited, unquoted), and a
  path containing an LF byte or invalid UTF-8 — neither representable unambiguously in the LF-joined
  serialization and the marker's JSON respectively — makes the fingerprint **uncomputable** rather
  than ambiguous.
- **A rename's source path escaping the capture.** Under default rename detection
  `git diff --name-only` reports only a rename's destination, so the source path — a deletion the
  review evaluated — would never enter `codeTracked`, and restoring that file later would not deny.
  `--no-renames` is therefore mandatory on the capture as well as on the scoped diff, for an
  independent reason.
- **Ambient git state changing what the digest sees.** `git ls-files` is implicitly scoped to the
  current directory, and an external diff driver or `textconv` filter can render differing content
  identically. Every command runs from the repository root with `--full-name`, and the scoped diff
  carries `--no-ext-diff --no-textconv --no-color`.
- **Very large footprints** make a long pathspec and a long recorded array. If the scoped diff
  invocation fails for any reason (argument limits included), the fingerprint is uncomputable and the
  existing omit-the-field rule applies — fail-safe, never fail-open.
- **Concurrent editing with `0054_02`.** Both slices modify the same `review-loop` requirement text.
  Handled by apply-time ordering plus an explicit re-read-and-rebase step in `tasks.md`.

## Impact

- **Specs:** `openspec/specs/review-loop/spec.md` (two MODIFIED requirements: the fingerprint
  requirement and the six-condition skip predicate) and `openspec/specs/backlog-continue/spec.md`
  (one MODIFIED requirement: the skipped-review reporting/evidence requirement).
- **Prose sources:** `skills/ptp-review-loop/SKILL.md` (**## Code-marker fingerprint** and the
  condition-3 text under **## Code-marker skip eligibility**), `skills/ptp-full-apply/SKILL.md`,
  `skills/ptp-backlog-continue/SKILL.md`.
- **Backwards compatibility:** N/A — pre-production. Any in-flight v1 marker becomes ineligible, whose
  entire observable effect is that a `/ptp:review-full` runs, exactly as it did before the marker
  feature existed.
- **Telemetry / migration:** none. No code, no schema migration, no data rewrite.
- **Depends on:** `0054_02_rename-review-markers-to-stages` — the marker path
  `openspec/changes/<id>/stages/code.json` and the marker-directory name `stages/` used throughout
  this change's text assume that rename has landed.

## Success criteria

- `skills/ptp-review-loop/SKILL.md` defines a v2 algorithm with six inputs plus a recorded
  `footprint`, and contains no claim that `trackedDigest`/`untrackedDigest` are repo-wide.
- The string "expected shape, not a defect" no longer appears in the repository's live prose, and the
  replacement rationale names both the cross-epic and intra-epic sibling bugs.
- `skills/ptp-full-apply/SKILL.md` no longer tells the reader to expect the proof to survive for the
  last story only.
- `openspec/specs/review-loop/spec.md` and `skills/ptp-review-loop/SKILL.md` describe the identical
  algorithm — same six inputs, same domain tag, same `--no-renames` scoped-diff rule.
- Condition 3's well-formedness list in both the skill and the capability names six inputs and the
  `footprint` object.
- `skills/ptp-backlog-continue/SKILL.md` and `openspec/specs/backlog-continue/spec.md` describe the
  verified evidence as covering the change's diff footprint and review contract, and list
  `footprintDigest` among the attributable mismatch components.
- `npx -y openspec validate 0054_03_scope-code-fingerprint-to-change-footprint --strict` passes.

## Source

- `E:\git\AlmogMaayan\ptp\openspec\changes\0054_03_scope-code-fingerprint-to-change-footprint\brainstorm.md`
- Current algorithm: `E:\git\AlmogMaayan\ptp\skills\ptp-review-loop\SKILL.md` (**## Code-marker
  fingerprint**, **## Code-marker skip eligibility**)
- Current capability text: `E:\git\AlmogMaayan\ptp\openspec\specs\review-loop\spec.md`
- Conceded symptom: `E:\git\AlmogMaayan\ptp\skills\ptp-full-apply\SKILL.md:133`

Part of splitting "Fix: /ptp:backlog-continue re-runs code review that /ptp:full already completed" into slices 0054_01_verify-review-gate-and-reconcile-marker-specs, 0054_02_rename-review-markers-to-stages, 0054_03_scope-code-fingerprint-to-change-footprint, 0054_04_stages-record-apply-and-archive, 0054_05_clarify-in-review-semantics. This slice depends on 0054_02_rename-review-markers-to-stages.
