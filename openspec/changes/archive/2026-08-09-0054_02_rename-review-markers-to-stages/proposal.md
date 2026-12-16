# 0054_02_rename-review-markers-to-stages

## Why

The review-convergence marker family lives in a folder literally named `reviews/`, but the epic is
about to record apply and archive outcomes in that same folder — a name that would then be a lie. The
rename has to land on its own, before any new vocabulary, so the relocation can be reviewed as the
zero-judgment mechanical change it is.

## What Changes

- **BREAKING** The review-convergence marker directory moves from `openspec/changes/<id>/reviews/` to
  `openspec/changes/<id>/stages/`. The four marker files keep their names: `brainstorm.json`,
  `plan.json`, `prd.json`, `code.json`.
- The atomic write protocol's temp file moves with its target, staying in the **same** directory
  (`stages/<kind>.json.<pid-or-rand>.tmp`), so the final replace remains a same-directory rename.
- The code-marker fingerprint's marker-directory exclusion becomes `openspec/changes/*/stages/`, wildcard
  form unchanged. Each of the two sites keeps the scope it has today: `skills/ptp-review-loop/SKILL.md`
  (the operative algorithm) keeps its all-three-digests scope, and the `review-loop` capability's
  narrower **contract-set-only** sentence keeps *its* scope. The acknowledged skill-vs-spec divergence is
  therefore relocated, not resolved — reconciling it is `0054_01`'s job (`design.md` §3).
- The `openspec archive` carry rule now names `openspec/changes/<change-id>/stages/`.
- Every writer and reader is updated: `skills/ptp-review-loop/SKILL.md` (owning contract),
  `agents/ptp-review.md`, 13 `commands/*.md`, 8 further `skills/*/SKILL.md`, and the 6 capability specs
  whose normative text names the path.
- **Not** renamed: `openspec/prds/reviews/`, the retired pre-`prd-location` PRD-marker location, which
  both `prd-location` and `review-loop` reference negatively.
- No schema change, no new fields, no new marker kinds, no fingerprint-scope change, no
  eligibility-predicate change, and no migration.

## Context

`ptp`'s review loops write a small durable JSON marker at every terminal state, recording
`kind` / `terminalState` / `reviewers` / `iterations` / `minSeverity` / `timestamp`, plus `gateState`
and `fingerprint` for `kind = code`. The family lives at `openspec/changes/<change-id>/reviews/`, a
sibling of the change folder's `specs/`. `skills/ptp-review-loop/SKILL.md` owns the contract — the
kind→filename mapping (§ *Review-convergence marker*), the atomic write protocol, the digest algorithm
and its exclusions (§ *Code-marker fingerprint*), and the six-condition skip predicate. The `review-loop`
capability carries the normative statement; `status`, `backlog-continue`, `prd-location`, `review-prd`,
and `full-plan` each restate the path for their own surface.

The gap is naming, not behavior. Sibling slice `0054_04_stages-record-apply-and-archive` extends the
same folder to record apply and archive completion, and `/ptp:backlog-continue` already reads the code
marker as archive evidence (`openspec/specs/backlog-continue/spec.md`, *A skipped review-full is
reported as skipped and supplies the archive's evidence*). A folder called `reviews/` cannot honestly
hold an archive record, so the directory name has to widen to `stages/` before the contents do.

Doing the rename inside `0054_04` would fuse a mechanical relocation with a genuine semantic extension
and make the combined review unable to separate "did the path move correctly" from "is the new
vocabulary right". Hence this slice: path only, nothing else.

## Goals

- Every writer of a marker writes it under `openspec/changes/<id>/stages/`, and the write is still a
  same-directory temp-then-replace.
- Every reader — `/ptp:status`'s two review rows, `/ptp:backlog-continue`'s skip predicate,
  `ptp-backlog`'s archive-evidence prose, the `-full` orchestrators' combined writes — resolves the
  marker at `stages/`.
- The code-marker fingerprint excludes `openspec/changes/*/stages/` on the tracked, untracked, and
  contract digests **per `skills/ptp-review-loop/SKILL.md`, the operative algorithm** (the `review-loop`
  capability sentence retains its narrower contract-set-only scope, renamed but not widened), so a marker
  still cannot be an input to its own digest and a sibling change's marker still cannot invalidate this
  one.
- `openspec archive` carries `openspec/changes/<change-id>/stages/` with the archived change.
- A grep over `agents/`, `commands/`, `skills/`, `workflows/`, and `openspec/specs/` finds no `reviews/`
  outside the three preserved `openspec/prds/reviews/` references.
- The marker schema, kind→filename mapping, fingerprint algorithm, six-condition predicate, and every
  `gateState` / `terminalState` literal are unchanged apart from the path segment.

## Non-goals

- Does NOT add marker fields, marker kinds, or any stage vocabulary beyond review — apply and archive
  records are `0054_04`.
- Does NOT change the fingerprint's scope or inputs — that is `0054_03`.
- Does NOT change the six-condition skip-eligibility predicate — `0054_01` verifies it as-is.
- Does NOT touch `in-review` semantics — that is `0054_05`.
- Does NOT rename `BOTH_PHASES_DONE` in either of its two distinct senses: the marker's `gateState`
  value and the `ptp-review` agent's `terminalState` return that `workflows/ptp-full-apply.js` gates on.
  They share a literal and are different symbols; neither moves.
- Does NOT rename `openspec/prds/reviews/`.
- Does NOT ship a migration, a dual-read fallback, or a deprecation shim.
- Does NOT touch `README.md` or the `backlog` capability spec — verified to carry no marker-path
  reference (see *Impact*).

## Alternatives considered

**A. One-shot rename with no compatibility layer — chosen.** Rewrite every occurrence; readers meeting a
pre-existing `reviews/` folder take their existing marker-absent branch. *Risk:* low — the marker-absent
branch is the conservative branch everywhere (`/ptp:status` renders `inferred / not tracked`;
`/ptp:backlog-continue` and the skip predicate fall back to **running** the review), so a stale folder
costs one redundant review and can never authorize a skipped one. *Effort:* moderate, mechanical.
*Reversibility:* total — the inverse rename is the same operation. *Blast radius:* wide in file count,
nil in semantics.

**B. Dual-read compatibility — write `stages/`, read `stages/` then fall back to `reviews/`.** Rejected.
It buys only the avoidance of one redundant review on a change planned before this slice landed, and
`openspec list` currently reports **no active changes** carrying markers at all. The cost is permanent:
two paths in the fingerprint exclusion, two paths in every reader's precedence rule, and a
both-exist precedence question that would then need specifying and testing. Permanent contract
complexity for a transient, self-healing, fail-safe inconvenience is the wrong trade.

**C. Fold the rename into `0054_04`.** Rejected. It fuses a zero-judgment relocation with a real
semantic extension, so `0054_04`'s review could not separate a path-correctness question from a
vocabulary-correctness one. Keeping them separable is precisely why this slice exists.

## Design

The change is a single guarded substitution over the path token:

```
openspec/changes/<id>/reviews/  →  openspec/changes/<id>/stages/
reviews/<kind>.json             →  stages/<kind>.json
openspec/changes/*/reviews/     →  openspec/changes/*/stages/
```

with `openspec/prds/reviews/` protected from the substitution.

Three occurrences are load-bearing rather than cosmetic and are detailed in `design.md`:

1. **The atomic write protocol** (`skills/ptp-review-loop/SKILL.md` § *Review-convergence marker*,
   mirrored in `commands/review-full.md`, `commands/review-plan-full.md`,
   `skills/ptp-review-brainstorm-full/SKILL.md`, `skills/ptp-review-prd-full/SKILL.md`). The temp file
   is specified to live in the **SAME** directory as the target. Target and temp must move together or
   the contract's same-directory atomic rename silently degrades to a cross-directory move.

2. **The fingerprint exclusion** (`skills/ptp-review-loop/SKILL.md` § *Code-marker fingerprint* →
   *Exclusions*, and the `review-loop` capability's digest requirement). It must name the new segment on
   all three digests and keep the wildcard `openspec/changes/*/stages/` form. Left pointing at
   `reviews/`, the code marker becomes unimplementable wherever `openspec/` is tracked: the marker write
   would land inside its own hashed inputs and could never match itself.

3. **The archive carry rule** (`review-loop` and `prd-location` capabilities). `openspec archive` is
   specified as carrying the marker folder along as an unrecognized artifact, stated by path — so the
   path must move or archived changes lose their markers.

Everything else is prose: `/ptp:status`'s two review rows and its read-only permitted-operations list,
`/ptp:backlog-continue`'s evidence sentences, the `deferMarker` orchestrator wording in the four `-full`
surfaces, cross-reference tables in `ptp-backlog-continue` and `ptp`, and the
`skills/ptp-review-loop/SKILL.md` YAML frontmatter `description`, which names the path in the rendered
skill listing.

Authoring order is contract → writers → readers → specs, so a reader of the diff always meets the
owning contract already moved. Nothing executes mid-change, so the ordering is hygiene, not a runtime
constraint.

## Risks & edge cases

- **A change folder that already carries `reviews/`.** Fail-safe: every reader's marker-absent branch
  means *do more work*, never *skip more*, and `openspec validate --strict` ignores non-artifact
  siblings. The folder is inert; no cleanup ships. Markers are disposable evidence and regenerate on the
  next review run.
- **Both `reviews/` and `stages/` present.** Unreachable from ptp after this change (nothing writes
  `reviews/` any more); if hand-created, `stages/` is the only thing read, with no precedence question.
- **Collateral rename of `openspec/prds/reviews/`.** The single real hazard of a mechanical
  substitution: it would fabricate a retired location and silently weaken a prohibition
  (*"writes NO marker under `openspec/prds/reviews/`"*). Guarded explicitly in the tasks and asserted by
  a verification grep on the three surviving occurrences.
- **A missed occurrence.** Caught by a grep asserting zero `reviews/` outside the `prds/reviews/`
  allowance across all five source roots — exact and automatable, so a miss cannot pass silently.
- **`BOTH_PHASES_DONE` collateral damage.** The literal carries no path and is not matched by the
  substitution; the risk is only a careless "rename the review vocabulary" reading. Asserted unchanged
  by an occurrence-count grep.
- **Textual overlap with concurrently-planned `0054_01`.** `0054_01` edits contradictory prose in the
  `review-severity` and `review-loop` specs without moving the path. If both land, their `review-loop`
  deltas overlap textually and must be reconciled at apply time — a merge concern, not a semantic one.

## Impact

**Affected spec capabilities (6 deltas, all `MODIFIED`):**

- `openspec/specs/review-loop/spec.md` — *Review-loop writes a per-kind review-convergence marker at its
  terminal states*, *The code review-convergence marker carries a content fingerprint*, *A code marker
  authorizes skipping a review only under six conjunctive conditions*
- `openspec/specs/status/spec.md` — *Review steps render as inferred and tolerate marker absence*
- `openspec/specs/backlog-continue/spec.md` — *A bare invocation finishes the halted epic end-to-end*,
  *A skipped review-full is reported as skipped and supplies the archive's evidence*
- `openspec/specs/prd-location/spec.md` — *PRD artifacts are co-located in the change folder*
- `openspec/specs/review-prd/spec.md` — *codex-review-prd-loop command*, *review-prd-full command*,
  *ptp-review-prd-full skill*
- `openspec/specs/full-plan/spec.md` — *full-plan fans out per-slice plan review under the parallel
  contract*, *A post-join cross-slice recheck preserves the coherence the serial path gave for free*

**Verified NOT affected**, correcting the slice brief's candidate list: `README.md` (its only "reviews"
hit is a changelog row, *"…for plan and code reviews"*), the `backlog` capability spec
(`grep -c reviews` → 0 — the *skill* `skills/ptp-backlog/SKILL.md` names the path, the spec does not),
and `workflows/` (zero `reviews/` occurrences, so no executable script changes). Hits in the
`review-brainstorm`, `full-apply-review-target`, and `run-at-model` specs are the English verb
"reviews", not the path. Note that `openspec/` is gitignored in this repository, so a plain repo-wide
ripgrep sweep silently omits the specs; they were grepped by explicit path.

**Backwards compatibility:** N/A — pre-production, and markers are disposable regenerable evidence, not
persisted state.

**Telemetry:** unaffected. No telemetry field, span, or attribute names the marker path.

**Docs:** no `README.md` change is required. The `skills/ptp-review-loop/SKILL.md` frontmatter
`description` changes, which is what the rendered skill listing shows.

**Migration:** none.

## Success criteria

- `grep -rn "reviews/" agents commands skills workflows openspec/specs` returns only the three
  `openspec/prds/reviews/` references (`prd-location` ×2, `review-loop` ×1).
- `grep -rn "openspec/prds/reviews/" openspec/specs` still returns exactly those three lines, byte-identical.
- `grep -ro "stages/" agents commands skills | wc -l` returns **96** — the exact count of `reviews/`
  path occurrences those roots carried before (spread over 73 matching lines) — so every site is
  accounted for and none invented. (Measured at apply time; the planning figure of 95/72 was one low. See
  `tasks.md` 1.1 for the reconciliation.)
- `grep -ro "stages/" openspec/specs | wc -l` returns **71** — the 74 pre-change `reviews/` occurrences
  in the specs minus the 3 preserved `openspec/prds/reviews/` ones.
- `grep -ro "BOTH_PHASES_DONE" agents commands skills workflows openspec/specs | wc -l` returns **45** —
  the measured pre-change occurrence count, unchanged. (The same command and value `design.md` §7 and
  `tasks.md` 6.4 assert; `-ro … | wc -l` counts occurrences, whereas `-rc` would emit a per-file line
  tally rather than a single value.)
- `npx -y openspec validate 0054_02_rename-review-markers-to-stages --strict` passes.
- The marker schema, field names, kind→filename mapping, fingerprint algorithm, and six-condition
  predicate read identically to their pre-change text apart from the path segment.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0054_02_rename-review-markers-to-stages\brainstorm.md`
- Owning contract: `E:\git\AlmogMaayan\ptp\skills\ptp-review-loop\SKILL.md`
- Normative spec: `E:\git\AlmogMaayan\ptp\openspec\specs\review-loop\spec.md`

Part of splitting "Fix: /ptp:backlog-continue re-runs code review that /ptp:full already completed" into slices 0054_01_verify-review-gate-and-reconcile-marker-specs, 0054_02_rename-review-markers-to-stages, 0054_03_scope-code-fingerprint-to-change-footprint, 0054_04_stages-record-apply-and-archive, 0054_05_clarify-in-review-semantics. This slice depends on 0054_01_verify-review-gate-and-reconcile-marker-specs.
