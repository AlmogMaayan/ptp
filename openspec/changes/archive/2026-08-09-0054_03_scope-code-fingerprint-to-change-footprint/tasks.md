# Tasks — 0054_03 Scope the code-marker fingerprint to the change's diff footprint

<!--
APPLY-TIME ORDERING NOTE (not a plan-time dependency):
This change assumes `0054_02_rename-review-markers-to-stages` has ALREADY BEEN APPLIED, so the
marker file lives at `openspec/changes/<id>/stages/code.json` and the marker directory is `stages/`.
0054_02 was planned concurrently with this change and its artifacts were deliberately not read.

Two consequences the implementer must honor:
  1. If `stages/` has not landed yet, apply 0054_02 first. Do NOT perform the rename here — this
     change owns no path or directory work.
  2. This change and 0054_02 both edit the SAME `review-loop` requirement ("The code
     review-convergence marker carries a content fingerprint"). Task 1 therefore re-reads the
     requirement as it stands on disk and layers this change's edits onto it, so 0054_02's rename is
     preserved rather than reverted by a stale copy.
If the tree still says `reviews/` at apply time, use whatever directory name the tree actually
carries and record that in the task-9 report rather than silently rewriting paths.
-->

## Task 1 — Establish the apply-time baseline

- [x] Read the current `## Code-marker fingerprint` and `## Code-marker skip eligibility` sections of
      `skills/ptp-review-loop/SKILL.md` and the two requirements *The code review-convergence marker
      carries a content fingerprint* and *A code marker authorizes skipping a review only under six
      conjunctive conditions* in `openspec/specs/review-loop/spec.md`, **as they stand on disk now**.
- [x] Run `git grep -n "reviews/code.json\|stages/code.json" -- skills commands agents openspec/specs`
      and record which marker-directory name the tree currently carries. Every path this change writes
      uses that name. If it is still `reviews/`, note in the task-9 report that `0054_02` has not
      landed and that the paths were written against the tree as found.
- [x] **Record the machine-comparable baselines task 7 and task 9 compare against**, because neither
      check is satisfiable without them. Write to a scratch file: (a) the total
      `grep -c "^### Requirement:"` count of `openspec/specs/review-loop/spec.md` and of
      `openspec/specs/backlog-continue/spec.md`; and (b) the `grep -c "^#### Scenario:"` count within
      each of the three requirements this change replaces, taken between that requirement's heading and
      the next `^### Requirement:` heading.
- [x] Verify the baseline assumption automatically: run
      `git grep -c "ptp-code-fingerprint/1" -- skills openspec/specs` and confirm the live prose still
      describes v1 (a non-zero count outside `openspec/changes/archive/`). If it already says
      `ptp-code-fingerprint/2`, stop and report that this change has already been applied.

## Task 2 — Rewrite the fingerprint algorithm in `skills/ptp-review-loop/SKILL.md`

- [x] In `## Code-marker fingerprint`, replace the **Shape** paragraph so the object is
      `version` (the integer `2`), `algorithm` (`"sha256"`), `value`, `footprint`, and `inputs`, per
      `design.md` §3.
- [x] Replace the **Value** code block with the seven-line v2 form from `design.md` §4: domain tag
      `"ptp-code-fingerprint/2"`, then `baseBranch`, `mergeBase`, `footprintDigest`, `trackedDigest`,
      `untrackedDigest`, `contractDigest`. Keep the existing sentence explaining that the tag carries
      the same number as `fingerprint.version` so a future algorithm change cannot collide — updated to
      say a v2 value cannot collide with a v1 value.
- [x] Add a **The footprint** subsection defining the three captured lists (`codeTracked` from
      `git diff --no-renames --name-only -z <mergeBase>`, `codeUntracked` from
      `git ls-files --others --exclude-standard -z --full-name`, `contract` from the review contract set), their
      bytewise-sorted duplicate-free repo-root-relative form, the capture point (after the final fix
      edit and final verification, immediately before the write), the marker-directory exclusion applied
      **at capture**, and the statement that an empty footprint is valid and distinct from an
      uncomputable one — per `design.md` §2.
- [x] Replace the five-input table with the six-input table from `design.md` §4, including the
      `--no-renames` and `:(literal)` requirements on the scoped tracked diff, the "`git ls-files` is
      not re-run at read time" rule for `untrackedDigest`, and the "contract set is enumerated **by
      rule**, not from the recorded list" rule for `contractDigest`.
- [x] Add the two rationale paragraphs from `design.md` §4 for why `footprintDigest` is an input
      (attribution **and** binding — an altered `footprint` moves `value`) and why `--no-renames` plus
      `:(literal)` are mandatory.
- [x] Add the mandatory-`-z` rule and its rationale from `design.md` §2 (default git output C-quotes
      non-ASCII / shell-special paths; a quoted string fed back as `:(literal)` matches nothing, so the
      path is silently dropped from the footprint identically for writer and reader — silent
      under-scoping), plus the rule that a path carrying an LF byte or invalid UTF-8 makes the
      fingerprint **uncomputable** rather than ambiguously serialized, and that paths are hashed and
      sorted over raw bytes so ordering is locale-independent.
- [x] Add the **capture-side `--no-renames`** rule and its *independent* rationale from `design.md` §2
      — under default rename detection `--name-only` reports only a rename's destination, so the source
      path (a deletion the review evaluated) never enters `codeTracked` and restoring that file would
      not deny. Make explicit that this is a different reason from the scoped diff's `--no-renames`
      (§4) and that neither rule implies the other.
- [x] Add the **repository-root execution** rule plus `--full-name` (`git ls-files` is implicitly
      scoped to, and renders relative to, the current directory) and the pinned scoped-diff flags
      `--no-ext-diff --no-textconv --no-color` with their fail-open rationale, per `design.md` §2.
- [x] Add a **Read-time recomputation** subsection transcribing `design.md` §5's four numbered steps.
- [x] Keep the existing one-revision `git diff` rule, extending it to cover the `--name-only` capture.
- [x] Keep the **Ordering** and **Failure** paragraphs, extending Failure with the explicit
      empty-vs-uncomputable distinction from `design.md` §7.
- [x] Verify: `git grep -n "ptp-code-fingerprint/2" skills/ptp-review-loop/SKILL.md` returns a match,
      `git grep -c "ptp-code-fingerprint/1" skills/ptp-review-loop/SKILL.md` returns 0, and each of
      `--no-renames --name-only -z`, `--full-name`, and `--no-ext-diff` appears in
      `skills/ptp-review-loop/SKILL.md`.

## Task 3 — Replace the "over-invalidation is the expected shape" rationale

- [x] Delete the **Scope, and the over-invalidation it implies** paragraph in
      `skills/ptp-review-loop/SKILL.md` and replace it with a **Scope: the change's own diff footprint**
      paragraph that (a) states the claim the marker makes (`design.md` §1), (b) states that repo-wide
      scope was a defect rather than the expected shape, and (c) names both sibling bugs by their
      concrete setting: cross-epic churn on `/ptp:backlog-run`'s shared uncommitted branch, and the
      intra-epic multi-story case `skills/ptp-full-apply/SKILL.md` previously conceded.
- [x] Carry `design.md` §1's **residual** paragraph into that same replacement: a brand-new file added
      to *this* change after its own marker was written falls outside the frozen footprint, so the
      "covered by whatever change owns it" argument does not reach it; the residual is bounded by the
      last-possible-moment capture point and covered in practice by `contractDigest`'s by-rule
      enumeration of `tasks.md`, and it is accepted deliberately because closing it would reinstate the
      repo-wide scope this change removes. Do not let the replacement paragraph rest on the circular
      sentence alone.
- [x] Rework the existing **Exclusions** block so the marker-directory exclusion is expressed as a
      capture-time filter over the footprint lists (it no longer needs the "reader must subtract the
      same paths" symmetry argument, because the reader hashes an already-clean recorded list) while
      keeping both of its fatal-without-it reasons and the `HEAD`-is-not-an-input rule.
- [x] Verify: `git grep -n "expected shape, not a defect" -- skills commands agents openspec/specs`
      returns no matches, and `git grep -n "repo-wide" skills/ptp-review-loop/SKILL.md` returns no hit
      that **asserts** repo-wide scope — a descriptive back-reference naming `version: 1` as the
      superseded repo-wide algorithm (task 4) is permitted, so zero hits is not the pass condition.

## Task 4 — Update condition 3 under `## Code-marker skip eligibility`

- [x] Rewrite condition 3's well-formedness list to require `version`, `algorithm`, `value`, a
      `footprint` object carrying `codeTracked` / `codeUntracked` / `contract` (any of which may be
      empty), and an `inputs` object carrying the six named entries.
- [x] State explicitly that `version: 1` is **not** recognized by a reader implementing this algorithm,
      and that the existing fail-closed rule therefore makes such a marker ineligible with no error,
      refusal, or halt.
- [x] Add to condition 4 that the recomputation uses the marker's **recorded** `footprint` as its path
      set — never one re-derived at check time — and enumerates the contract set by rule.
- [x] Leave conditions 1, 2, 5 and 6, the `reviewers`-is-load-bearing note, and the **Fail-closed**
      paragraph unchanged in substance; the predicate keeps its six-condition shape.
- [x] Verify: `git grep -n "all six of the" skills/ptp-review-loop/SKILL.md` still matches (the
      predicate was not reshaped) and `git grep -n "footprintDigest" skills/ptp-review-loop/SKILL.md`
      matches inside the condition-3 list.

## Task 5 — Retire the "last story only" concession in `skills/ptp-full-apply/SKILL.md`

- [x] Rewrite the paragraph at `skills/ptp-full-apply/SKILL.md:133` (the marker paragraph): drop
      "**On a multi-story run, expect that proof to survive for the last story only**" and the
      "hashes the **whole** merge-base working-tree diff" sentence, and replace them with the
      footprint-scoped behavior — story N's marker survives story N+1's apply **unless** story N+1
      edits a file inside story N's footprint, in which case denying is correct because story N's review
      genuinely did not see that edit. Keep the closing "adds **no** report column and **no** workflow
      argument" sentence and the marker path (from task 1's finding).
- [x] Verify: `git grep -n "last story only\|whole\*\* merge-base" skills/ptp-full-apply/SKILL.md`
      returns no matches.

## Task 6 — Update the consuming reader's prose in `skills/ptp-backlog-continue/SKILL.md`

- [x] In the *Review-clean* evidence bullet (form 2) and in the *Report contract* success shape, change
      the verified-fingerprint phrasing from "verified against the working tree and this change's review
      contract" to "verified against this change's recorded diff footprint and its review contract",
      keeping every other element of the evidence (timestamp, reviewers, gateState, minSeverity) and the
      "never phrased as a review that ran in this invocation" rule.
- [x] Add `footprintDigest` to the illustrative list of attributable mismatch components under
      condition 4, and add "`version: 1`" as a named instance of the unrecognized-version reason under
      condition 3.
- [x] Leave the step-4 flow, the two branches, the where-the-evaluation-happens rule, and the
      checkbox-flip-self-invalidation paragraph unchanged — `contractDigest` still covers `tasks.md`, so
      that paragraph remains true verbatim.
- [x] Verify: `git grep -n "diff footprint" skills/ptp-backlog-continue/SKILL.md` returns at least two
      matches, and `git grep -n "verified against the working tree" skills/ptp-backlog-continue/SKILL.md`
      returns no matches.

## Task 7 — Apply the spec deltas to the capabilities

- [x] Replace the requirement *The code review-convergence marker carries a content fingerprint* in
      `openspec/specs/review-loop/spec.md` with the MODIFIED text from
      `openspec/changes/0054_03_scope-code-fingerprint-to-change-footprint/specs/review-loop/spec.md`,
      layered onto the on-disk text from task 1 so no concurrent edit is reverted.
- [x] Replace the requirement *A code marker authorizes skipping a review only under six conjunctive
      conditions* in the same file with this change's MODIFIED text, same layering rule.
- [x] Replace the requirement *A skipped review-full is reported as skipped and supplies the archive's
      evidence* in `openspec/specs/backlog-continue/spec.md` with this change's MODIFIED text.
- [x] **No-drop check on both `review-loop` replacements.** A `MODIFIED` delta replaces a requirement's
      *whole* text, so before accepting either replacement, diff the on-disk requirement (task 1's
      baseline) against the delta text and confirm every normative sentence and every `#### Scenario:`
      the delta does not deliberately supersede is still present. In particular the six-condition
      requirement's condition-6 sufficiency sub-list (the two-phase / one-phase bullets, the
      keyed-on-what-a-review-now-would-produce paragraph, the `gateState`-reported-never-deciding note),
      the "Evaluating eligibility SHALL NOT write, repair, or delete the marker" sentence, the
      skip-reporting paragraph, and the reviewer-sufficiency / severity-floor / absent-marker /
      never-mutates scenarios are **unchanged in substance** and MUST survive the replacement. Assert
      mechanically: the scenario count of each replaced requirement in `openspec/specs/review-loop/spec.md`
      after the edit is no lower than the baseline task 1 recorded for it.
- [x] Verify: `git grep -c "ptp-code-fingerprint/1" openspec/specs/` returns 0 and
      `git grep -n "footprintDigest" openspec/specs/review-loop/spec.md openspec/specs/backlog-continue/spec.md`
      matches in both files.

## Task 8 — Drift check across the repository

- [x] Run `git grep -n "trackedDigest\|untrackedDigest\|fingerprint" -- skills commands agents openspec/specs`
      and read every hit outside the files already edited. The full current set outside those files is
      `commands/review-loop.md`, `commands/codex-review-loop.md`, `commands/review-full.md`,
      `commands/review-fix.md`, `commands/backlog-continue.md`, `agents/ptp-review.md`, and
      **`skills/ptp-backlog/SKILL.md`** — the last carrying five statements about what an eligible
      marker's fingerprint proves ("recomputed against the current content", "re-proving an eligible
      marker's fingerprint against the content it is about to archive"), which is exactly the claim
      this change narrows and therefore must be read, not assumed absent. Two further files match the
      word `fingerprint` in unrelated senses and are **out of scope**: `skills/ptp-telemetry/SKILL.md`
      (`credential_fingerprint`) and `skills/ptp-run-at-model/SKILL.md` (a snapshot freshness check).
      Confirm each in-scope hit either delegates to `ptp-review-loop` by reference or makes a statement
      still true under v2; edit only those that assert repo-wide scope, a five-input shape, or
      `version: 1`.
- [x] Verify: `git grep -rn "repo-wide" -- skills commands agents openspec/specs` returns no hit
      **asserting** repo-wide fingerprint scope. Three classes of hit are expected and left alone: the
      `telemetry` spec's unrelated "repo-wide search"; and the two *descriptive back-references* this
      change itself introduces — `openspec/specs/review-loop/spec.md`'s condition-3 phrase "`version: 1`,
      the superseded repo-wide algorithm" and any matching sentence task 4 transcribes into
      `skills/ptp-review-loop/SKILL.md`. Naming the superseded algorithm is not asserting it; a zero-hit
      result is therefore NOT the pass condition here.
- [x] Verify the skill and the capability agree: for each of the six input names plus the three
      footprint list names, `git grep -c "<name>" skills/ptp-review-loop/SKILL.md` and
      `git grep -c "<name>" openspec/specs/review-loop/spec.md` are both non-zero.

## Task 9 — Final verification

- [x] Run `npx -y openspec validate 0054_03_scope-code-fingerprint-to-change-footprint --strict` and
      confirm it exits 0.
- [x] Run `npx -y openspec list --specs` and confirm `review-loop` and `backlog-continue` still parse.
      Then re-take the two `^### Requirement:` counts and the three per-requirement `^#### Scenario:`
      counts exactly as task 1 took them, and assert each is **no lower** than the baseline task 1
      wrote to the scratch file — the mechanical proof that no `MODIFIED` replacement dropped a
      requirement or a scenario.
- [x] Assert every `proposal.md > Success criteria` bullet that is machine-checkable, in one pass:
      `ptp-code-fingerprint/2` present in both the skill and the capability; `ptp-code-fingerprint/1`
      absent from both; `"expected shape, not a defect"` absent repo-wide outside
      `openspec/changes/archive/`; `"last story only"` absent from `skills/ptp-full-apply/SKILL.md`;
      `footprintDigest` present in the skill, both capabilities, and
      `skills/ptp-backlog-continue/SKILL.md`; `--no-renames` present in both the skill and the
      `review-loop` capability.
- [x] Report which marker-directory name the tree carried (task 1) and whether any file outside this
      change's planned set had to be edited (task 8).
