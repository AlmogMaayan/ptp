# Tasks — 0054_02_rename-review-markers-to-stages

**Global constraints — these bind every task below:**

- The substitution is `reviews/` → `stages/` on the **path token only**. Marker filenames
  (`brainstorm.json`, `plan.json`, `prd.json`, `code.json`), field names, field values, the fingerprint
  algorithm, and the six-condition skip predicate do not change.
- **Never rename `openspec/prds/reviews/`.** Any scripted substitution must protect that substring first
  (sentinel → substitute → restore, per `design.md` §5). Three occurrences must survive byte-identical.
- **Never rename `BOTH_PHASES_DONE`**, `PHASE1_DONE_CODEX_SKIPPED`, `PHASE1_CAP`, `PHASE2_CAP`,
  `LOOP_DONE`, or `LOOP_CAP`.
- Where the atomic write protocol is restated, the **temp file moves with its target** — it must stay in
  the same directory as the marker it replaces.
- Do not touch `README.md`, the `backlog` capability spec, or `workflows/` — verified to carry no
  marker-path reference.

Baseline counts measured before any edit (used by the verification tasks):
`grep -ro "reviews/" agents commands skills | wc -l` = **96**
(reconciled at apply time — the planning figure of 95 was one low; see task 1.1);
`grep -ro "reviews/" openspec/specs | wc -l` = **74** (of which `prds/reviews/` = **3**);
`grep -ro "BOTH_PHASES_DONE" agents commands skills workflows openspec/specs | wc -l` = **45**.

---

## 1. Baseline

- [x] 1.1 Record the pre-change baseline by running
      `grep -ro "reviews/" agents commands skills | wc -l`,
      `grep -ro "reviews/" openspec/specs | wc -l`,
      `grep -ro "prds/reviews/" openspec/specs | wc -l`, and
      `grep -ro "BOTH_PHASES_DONE" agents commands skills workflows openspec/specs | wc -l`.
      Assert the four values are `96`, `74`, `3`, `45`. If any differs, stop and reconcile against
      `proposal.md > Impact` before editing — a differing count means the inventory drifted (e.g. a
      concurrently-landed sibling slice).
      **Reconciliation performed at apply time:** measured `96`, `74`, `3`, `45`. The planning figure for
      the first count was `95` (over 72 lines); the working tree carried `96` over 73 lines. Cause
      identified — **drift from the sibling slice `0054_01`, applied to this working tree but not
      committed**: `git grep -o "reviews/" HEAD -- agents commands skills | wc -l` is exactly `95` at
      `2ec92c1`, and `git show HEAD:skills/ptp-review-loop/SKILL.md | grep -c` gives `31` against the
      working tree's `32`. The extra occurrence is inside the *Code-marker fingerprint → Exclusions*
      self-describing paragraph, which `0054_01` rewrote from "*deliberate, narrowing refinement*" to
      "*restates the `review-loop` capability's own rule … as amended by change `0054_01`*". No other
      file differs from `HEAD` outside this rename (verified: every non-rename diff line is confined to
      `skills/ptp-review-loop/SKILL.md`). Every one of the 96 occurrences is a marker path, and all sit in
      files already enumerated by §2–§4 (per-file totals match the task text exactly, e.g.
      `commands/review-fix.md` = 8, `commands/status.md` = 10). The pre-change occurrence count of
      `stages/` in those roots is `0`, so the one-for-one invariant becomes `96` post-change; `6.3` and
      `proposal.md > Success criteria` were corrected accordingly.
- [x] 1.2 Capture the byte-level guard baseline **before any edit**: write the output of
      `grep -rn "openspec/prds/reviews/" openspec/specs` (three lines) to a scratch file. Task 6.2
      compares the post-change output against this saved text byte-for-byte; without it there is no
      recorded input to prove byte identity against, `/openspec/` being gitignored. The same three lines
      are quoted verbatim with their line numbers in `design.md` §5, so the capture can be cross-checked
      against it.

## 2. The owning contract — `skills/ptp-review-loop/SKILL.md`

- [x] 2.1 In the YAML frontmatter `description` (line 3), change
      `under openspec/changes/<id>/reviews/` to `under openspec/changes/<id>/stages/`.
- [x] 2.2 In **§ Review-convergence marker**, rename the kind→file mapping bullets so they read
      `stages/brainstorm.json`, `stages/plan.json`, `stages/prd.json`, `stages/code.json`, and change
      the directory sentence to `openspec/changes/<change-id>/stages/` — keeping the "*a subfolder
      **sibling to `specs/`**, created on demand*" clause verbatim.
- [x] 2.3 In the same section's atomic-write steps, change all three path tokens: the temp file goes in
      "*the SAME `stages/` directory*" with example `stages/<kind>.json.<pid-or-rand>.tmp`; the replace
      target becomes `stages/<kind>.json`; the failure clause leaves the live `stages/<kind>.json`
      untouched. **The word "SAME" and the same-directory guarantee must survive** (`design.md` §2).
- [x] 2.4 In **§ Code-marker fingerprint → Exclusions**, change all **five** `reviews/` occurrences: the
      exclusion bullet to "*`stages/` is excluded*", the wildcard to `openspec/changes/*/stages/`, the two
      supporting clauses to `stages/code.json`, and — inside the self-describing paragraph — the
      "*That requirement states the `stages/` exclusion against the **contract set***" clause. Keep the
      "not merely this change's own" wording, the all-three-digests scope, and the self-describing
      "*deliberate, narrowing refinement … this section is the operative algorithm*" paragraph otherwise
      **unchanged apart from the path token** (one of the two `stages/code.json` clauses also sits inside
      that paragraph) — resolving that divergence is `0054_01`'s job, not this slice's.
      **Apply-time note:** `0054_01` had already landed in this working tree, so the paragraph now reads
      "*This section restates the `review-loop` capability's own rule; it is not a divergence from it …
      as amended by change `0054_01`*" instead of the "*deliberate, narrowing refinement*" wording quoted
      above, and the section carries **six** `reviews/` occurrences rather than five. This slice changed
      the path token only and left that upstream wording exactly as found — the divergence was resolved
      upstream, not here.
- [x] 2.5 In the `gateState`/`fingerprint` code-only note and the § skip-predicate condition 1, change
      `reviews/code.json` → `stages/code.json` and
      `openspec/changes/<change-id>/reviews/code.json` → `.../stages/code.json`.
- [x] 2.6 In the two per-kind marker-write rule restatements (the kind→file parenthetical appearing twice)
      and the Hard-rules bullet, change every marker path to `stages/…`.
- [x] 2.7 Assert the file is clean: `grep -c "reviews/" skills/ptp-review-loop/SKILL.md` returns `0`.

## 3. Writers — orchestrators that perform a combined marker write

- [x] 3.1 `commands/review-full.md`: change the `deferMarker` bullet, the combined
      `openspec/changes/<change-id>/reviews/code.json` write sentence (and its `reviews/plan.json`
      comparison), the atomic-protocol sentence (temp file "*in `stages/`*", replace `stages/code.json`),
      the "*No `/ptp:status` column reads `stages/code.json`*" note, and the cap-reached hard rule.
- [x] 3.2 `commands/review-plan-full.md`: change the combined `reviews/plan.json` write sentence and the
      atomic-protocol sentence (temp file "*in `stages/`*", replace `stages/plan.json`, "*The
      `/ptp:status` plan-review column reads this `stages/plan.json`*").
- [x] 3.3 `commands/review-brainstorm-full.md` and `skills/ptp-review-brainstorm-full/SKILL.md`: change
      the combined `reviews/brainstorm.json` write sentences, the atomic-protocol sentence (temp file in
      `stages/`, replace `stages/brainstorm.json`), and the "*`kind = brainstorm` always feeds
      `stages/brainstorm.json`*" note.
- [x] 3.4 `commands/review-prd-full.md` and `skills/ptp-review-prd-full/SKILL.md`: change every
      `openspec/changes/<id>/reviews/prd.json` to `.../stages/prd.json`, the sibling-of note, the
      atomic-protocol sentence (temp file in `openspec/changes/<id>/stages/`), and the one-combined-write
      -per-epic sentence.
- [x] 3.5 `commands/review-loop.md` and `commands/codex-review-loop.md`: change the
      `openspec/changes/<change-id>/reviews/code.json` stamp sentence in each.
- [x] 3.6 `commands/review-plan-loop.md` and `commands/codex-review-plan-loop.md`: change the
      `reviews/plan.json` stamp sentence in each.
- [x] 3.7 `commands/codex-review-prd-loop.md`: change the `openspec/changes/<id>/reviews/prd.json` stamp
      sentence and the "*`openspec/changes/<id>/stages/` subfolder is created on demand*" sentence.
- [x] 3.8 `commands/review-fix.md`: change every marker path across its **three** sites — the Step-7
      kind-routing bullet, the all-`REJECTED` Hard-rules bullet, and the Marker-write Hard-rules bullet
      (8 occurrences in total: `stages/plan.json`, `stages/brainstorm.json`, `stages/code.json`) —
      preserving the **code → no marker** exception exactly as written.
- [x] 3.9 `agents/ptp-review.md`: change the
      `openspec/changes/<change-id>/reviews/code.json` write sentence to `.../stages/code.json`. Confirm
      the file's `BOTH_PHASES_DONE` occurrences are untouched with
      `grep -c "BOTH_PHASES_DONE" agents/ptp-review.md` (expect the pre-change value).
- [x] 3.10 Assert the writer group is clean — scoped to the files §3 just edited, **not** all of
      `commands/`:
      `grep -n "reviews/" agents/ptp-review.md commands/review-full.md commands/review-plan-full.md
      commands/review-brainstorm-full.md commands/review-prd-full.md commands/review-loop.md
      commands/codex-review-loop.md commands/review-plan-loop.md commands/codex-review-plan-loop.md
      commands/codex-review-prd-loop.md commands/review-fix.md` returns nothing.
      A repo-wide `grep -rn "reviews/" agents commands` would still FAIL here by design:
      `commands/status.md`, `commands/backlog-continue.md`, and `commands/full-plan.md` are reader files
      that tasks 4.1, 4.2 and 4.6 have not yet touched. The all-roots sweep is 6.1's job.

## 4. Readers and cross-references

- [x] 4.1 `commands/status.md`: change all **ten** occurrences, spread over its nine matching lines — the
      two source cells in the status table, the two Step-D-review read bullets, the malformed-marker
      example, the two rendering rows, the read-only bullet (which carries **two** occurrences,
      `stages/brainstorm.json` and `stages/plan.json`), and the permitted-operations bullet
      (`stages/<kind>.json`).
- [x] 4.2 `commands/backlog-continue.md`: change the two `reviews/code.json` references (the
      review-redundancy bullet and the re-proved-marker bullet).
- [x] 4.3 `skills/ptp-backlog-continue/SKILL.md`: change all four `reviews/code.json` references,
      including the delegation-table row naming the marker schema.
- [x] 4.4 `skills/ptp-backlog/SKILL.md`: change all three `reviews/code.json` references (the
      archive-evidence sentence and the two `kind = code` marker notes).
- [x] 4.5 `skills/ptp-full-apply/SKILL.md`: change the durable
      `openspec/changes/<id>/reviews/code.json` sentence in the marker paragraph.
- [x] 4.6 `skills/ptp-full/SKILL.md` and `commands/full-plan.md`: change the per-slice
      `openspec/changes/<id>/reviews/` marker-write-disjointness references.
- [x] 4.7 `skills/ptp-prd/SKILL.md`: change the "*the `reviews/` subfolder is created on demand*"
      sentence to `stages/`.
- [x] 4.8 `skills/ptp/SKILL.md`: change the `reviews/plan.json` reference in the
      `/ptp:review-plan-loop` flow-table row.
- [x] 4.9 Assert the reader group is clean: `grep -rn "reviews/" skills` returns nothing.

## 5. Capability specs

- [x] 5.1 `openspec/specs/review-loop/spec.md`: apply the rename across the three affected requirements
      — *Review-loop writes a per-kind review-convergence marker at its terminal states*, *The code
      review-convergence marker carries a content fingerprint*, and *A code marker authorizes skipping a
      review only under six conjunctive conditions* — matching
      `openspec/changes/0054_02_rename-review-markers-to-stages/specs/review-loop/spec.md` exactly.
      **Leave the single `openspec/prds/reviews/` reference untouched**, and leave the contract-set-only
      scope of the exclusion sentence unchanged.
- [x] 5.2 `openspec/specs/status/spec.md`: apply the rename across *Review steps render as inferred and
      tolerate marker absence*, matching the delta file.
- [x] 5.3 `openspec/specs/backlog-continue/spec.md`: apply the rename across *A bare invocation finishes
      the halted epic end-to-end* and *A skipped review-full is reported as skipped and supplies the
      archive's evidence*, matching the delta file.
- [x] 5.4 `openspec/specs/prd-location/spec.md`: apply the rename across *PRD artifacts are co-located in
      the change folder*, matching the delta file. **Leave both `openspec/prds/reviews/` references
      untouched** — they name the retired location negatively.
- [x] 5.5 `openspec/specs/review-prd/spec.md`: apply the rename across *codex-review-prd-loop command*,
      *review-prd-full command*, and *ptp-review-prd-full skill*, matching the delta file.
- [x] 5.6 `openspec/specs/full-plan/spec.md`: apply the rename across *full-plan fans out per-slice plan
      review under the parallel contract* and *A post-join cross-slice recheck preserves the coherence
      the serial path gave for free*, matching the delta file.

> Note for the implementer: tasks 5.1–5.6 edit the **live** specs so the repository is self-consistent
> after apply. The delta files under this change's `specs/` already carry the post-rename text and are
> what `openspec archive` will sync; treat them as the authoritative target text and do not re-derive it.

## 6. Verification

- [x] 6.1 Assert no stragglers:
      `grep -rn "reviews/" agents commands skills workflows openspec/specs | grep -v "prds/reviews/"`
      returns nothing (exit status 1).
- [x] 6.2 Assert the guard held: `grep -rno "openspec/prds/reviews/" openspec/specs | wc -l` returns `3`,
      and `grep -rn "openspec/prds/reviews/" openspec/specs` returns output byte-identical to the
      baseline captured in task 1.2 (`prd-location/spec.md` ×2 at the *writes NO marker* and
      retired-location clauses, `review-loop/spec.md` ×1) — compare the two with `diff`, which must
      report no difference. Do **NOT** use `git diff` for this check: `/openspec/` is
      gitignored in this repository (`proposal.md > Impact`), so any `git diff` over `openspec/specs/` is
      unconditionally empty and would pass vacuously.
- [x] 6.3 Assert full accounting: `grep -ro "stages/" agents commands skills | wc -l` returns `96`
      (the reconciled baseline — see 1.1), and
      `grep -ro "stages/" openspec/specs | wc -l` returns `71`.
- [x] 6.4 Assert the shared literals are intact:
      `grep -ro "BOTH_PHASES_DONE" agents commands skills workflows openspec/specs | wc -l` returns `45`.
- [x] 6.5 Assert the marker filenames survived: for each of `brainstorm.json`, `plan.json`, `prd.json`,
      `code.json`, `grep -rq "stages/<name>"` succeeds in `skills/ptp-review-loop/SKILL.md`.
- [x] 6.6 Assert the same-directory atomicity clause survived:
      `grep -n "SAME \`stages/\`" skills/ptp-review-loop/SKILL.md` matches, and no occurrence of
      `reviews/` remains in that file.
- [x] 6.7 Assert the wildcard exclusion moved intact:
      `grep -n "openspec/changes/\*/stages/" skills/ptp-review-loop/SKILL.md` matches, and
      `grep -c "openspec/changes/\*/reviews/" skills/ptp-review-loop/SKILL.md` returns `0`.
- [x] 6.8 Assert `workflows/` is untouched: `git diff --name-only -- workflows/` returns nothing.
- [x] 6.9 Run `npx -y openspec validate 0054_02_rename-review-markers-to-stages --strict` and confirm it
      exits `0`.
- [x] 6.10 Final verification pass mapping to `proposal.md > Success criteria`: re-run 6.1, 6.2, 6.3,
      6.4, and 6.9 together and confirm all five pass in one sweep.
