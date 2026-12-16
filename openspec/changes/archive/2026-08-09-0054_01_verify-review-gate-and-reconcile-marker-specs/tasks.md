# Tasks — 0054_01 verify review gate and reconcile marker specs

The spec deltas were authored during planning and are part of this change folder. The implementation
work is the one documentation edit plus the verification that the deltas say what they must and drop
nothing. All paths are absolute.

## 1. Land the marker-directory exclusion in the skill text

- [x] 1.0 **Capture the task-5 baseline first — this must happen before any edit in this section.**
  Perform task 5.1's two-part baseline capture now: (a) record `git status --porcelain` from
  `E:\git\AlmogMaayan\ptp`, and (b) copy the pre-edit `skills/ptp-review-loop/SKILL.md` to a scratch
  path outside the repository. Section 5 verifies against this baseline and cannot reconstruct it
  afterwards, which is why the capture is ordered here rather than there. Record the scratch path.

- [x] 1.1 Read `E:\git\AlmogMaayan\ptp\skills\ptp-review-loop\SKILL.md` lines 419–455 (the
  `**Exclusions.**` block inside `## Code-marker fingerprint`) and confirm the second paragraph of the
  `reviews/` bullet still contains both the string `The capability text should be amended to carry this
  exclusion on all three digests` and the string `this section is the operative algorithm`.

- [x] 1.2 Rewrite that paragraph so it records **agreement** rather than divergence. It must:
  (a) state that the marker-directory exclusion holds for all three digests **as the capability's own
  rule**, this section restating that mechanism rather than diverging from it — attributed to the
  `review-loop` fingerprint requirement *as amended by this change* (`0054_01`);
  (b) keep the two fatal reasons (self-invalidation and sibling invalidation) intact;
  (c) keep the narrowing-not-weakening statement and the "writer and reader apply the identical
  exclusion, so the value stays reproducible" statement;
  (d) contain **no** wording asserting the capability *should be* amended, that an amendment is
  pending, or that this section is operative *until* one lands;
  (e) be **true both before and after `openspec archive`**. The amendment reaches
  `openspec/specs/review-loop/spec.md` only when this change is archived, so the wording SHALL NOT
  assert that the *live shipped spec file* presently carries the exclusion — that is false during
  apply. Attributing the rule to the capability as this change amends it (per (a)) satisfies both
  moments; a bare present-tense claim about the shipped file does not.
  Do **not** change the algorithm itself, the five inputs, the contract set, the digest definitions,
  or any other section of the file.

- [x] 1.3 Verify by grep that the hedge is gone **from the `## Code-marker fingerprint` section**:
  searching `E:\git\AlmogMaayan\ptp\skills\ptp-review-loop\SKILL.md` for `should be amended`, for
  `operative algorithm`, and for `until it is` returns **zero** matches *within that section*
  (equivalently: `operative algorithm` returns zero matches file-wide, and neither `should be amended`
  nor `until it is` matches at a line inside `## Code-marker fingerprint`). Record the three counts.

  **Out of scope, and it must survive:** the same three phrases also occur in the *separate*
  `## Code-marker skip eligibility` section (currently around lines 538–541), where condition 6's
  role-resolution paragraph carries its own divergence notice — "**The capability text should be
  amended to resolve the role first**; until it is, **this section is the operative predicate**". That
  divergence is about condition 6, not about the digest exclusion, and this slice amends no
  condition-6 capability text (see `proposal.md > Non-goals`). Do **not** edit it, and do **not** treat
  its matches as a failure of this task. A file-wide zero-match assertion would be wrong here.

- [x] 1.4 Verify the substance survived: searching the same file for `sibling`, for
  `unimplementable` or `could never match itself`, and for `reproducible` each returns at least one
  match inside the `## Code-marker fingerprint` section. Record the matches.

## 2. Verify the review-severity repair is complete

- [x] 2.1 Search `openspec/specs/**/spec.md` and `openspec/changes/0054_01_*/specs/**/spec.md` under
  `E:\git\AlmogMaayan\ptp` for the phrase `no review-convergence marker`. Exactly **two** matches are
  permitted, and both are expected: (a) the delta's own sentence stating that the superseded claim
  **SHALL be removed and SHALL NOT be reintroduced**; and (b) the still-stale sentence at
  `openspec/specs/review-severity/spec.md:48-49`. Match (b) is **expected and is not a failure** — a
  MODIFIED delta lands in the live spec only when `openspec archive` syncs it, and this slice is not
  archived during apply, so the live spec necessarily still carries the sentence the delta removes.
  Any third match — in particular a bare no-marker assertion in a *different* live capability or in
  another of this change's deltas — is a failure of this task. Record the match list.

  Do **not** run a bare `SHALL continue to write` grep as a second assertion: that phrase is ordinary
  spec English with unrelated legitimate uses in scope (`openspec/specs/analyze/spec.md` on file
  writes, and this change's own `backlog-run` delta on the runner writing `done` nowhere), so a
  match count over it asserts nothing. If a second search is wanted, require the phrase to
  **co-occur** with `review-convergence marker` on the same line — which yields exactly one match,
  the live `openspec/specs/review-severity/spec.md:48`, expected for the same pre-archive reason as
  (b) above.

- [x] 2.2 Confirm the MODIFIED delta at
  `E:\git\AlmogMaayan\ptp\openspec\changes\0054_01_verify-review-gate-and-reconcile-marker-specs\specs\review-severity\spec.md`
  reproduces the requirement whole: extract every `#### Scenario:` heading from that file and from the
  `### Requirement: Workflow review agent applies the review.minSeverity threshold` block of
  `E:\git\AlmogMaayan\ptp\openspec\specs\review-severity\spec.md`, and assert the delta's heading set is
  a **superset** of the live set. Expected: the live set's 7 headings all present, plus
  `#### Scenario: This capability makes no claim about the code marker`. Print both lists and the
  set difference.

  Then run the **body-level** comparison, because a heading list cannot detect a dropped paragraph or
  an altered WHEN/THEN under a preserved heading — and silent transcription loss is exactly the risk
  this task exists to catch. Diff the delta's requirement block against the live
  `### Requirement: Workflow review agent applies the review.minSeverity threshold` block (lines 6–98
  of the live file) and assert the diff consists of **only** the two intended changes: the replacement
  of the trailing `kind = code` marker sentence with the deference paragraph, and the appended eighth
  scenario. Any other differing line — in a normative paragraph or in a retained scenario's body — is a
  transcription defect and must be restored from the live text. Print the diff.

- [x] 2.3 Assert the delta's requirement heading is byte-identical to the live one — `### Requirement:
  Workflow review agent applies the review.minSeverity threshold` — so the MODIFIED delta targets an
  existing requirement rather than silently creating a second one.

## 3. Verify the review-loop repair is complete

- [x] 3.1 Confirm the MODIFIED delta at
  `E:\git\AlmogMaayan\ptp\openspec\changes\0054_01_verify-review-gate-and-reconcile-marker-specs\specs\review-loop\spec.md`
  contains, in its exclusion paragraph, all three digest names — `contract digest` (or
  `contractDigest`), `tracked digest` (or `trackedDigest`), and `untracked digest` (or
  `untrackedDigest`) — and the literal path glob `openspec/changes/*/reviews/`. Record the line
  numbers.

- [x] 3.2 Confirm the delta no longer carries the narrow single-digest sentence: searching that delta
  for `excluded from the contract set, so a marker is never an input to its own digest` returns zero
  matches.

- [x] 3.3 Extract every `#### Scenario:` heading from that delta and from the
  `### Requirement: The code review-convergence marker carries a content fingerprint` block of
  `E:\git\AlmogMaayan\ptp\openspec\specs\review-loop\spec.md`, and assert the delta's set is a
  **superset** of the live set. Expected: the live set's 8 headings all present, plus the three added
  ones (`The marker write does not invalidate the marker it just wrote`, `A sibling marker does not
  invalidate this change's marker`, `The exclusion narrows without weakening`). Print both lists and
  the set difference.

  Then run the same **body-level** comparison task 2.2 requires, for the same reason: diff the delta's
  requirement block against the live `### Requirement: The code review-convergence marker carries a
  content fingerprint` block (lines 940–1034 of the live file) and assert the diff consists of **only**
  the intended changes: the removal of the narrow single-digest exclusion sentence, the added
  "less the marker-directory exclusion" sentence, the added marker-directory exclusion paragraphs, and
  the three appended scenarios. Any other differing line — including inside a retained scenario's
  WHEN/THEN body or one of the five digest-definition bullets — is a transcription defect and must be
  restored from the live text. Print the diff.

- [x] 3.4 Assert the delta's requirement heading is byte-identical to the live one — `### Requirement:
  The code review-convergence marker carries a content fingerprint`.

## 4. Verify the two ADDED deltas do not collide with existing requirements

- [x] 4.1 Extract every `### Requirement:` heading from
  `E:\git\AlmogMaayan\ptp\openspec\specs\full-apply-review-target\spec.md` and assert that
  `The per-slice review-convergence gate is exhaustive and reads the final review` is **not** among
  them, so the ADDED delta introduces a genuinely new requirement name.

- [x] 4.2 Extract every `### Requirement:` heading from
  `E:\git\AlmogMaayan\ptp\openspec\specs\backlog-run\spec.md` and assert that
  `An epic reaches \`in-review\` only through every slice's converged review` is **not** among them.

- [x] 4.3 Confirm neither ADDED delta contradicts the source it describes, by re-reading the three
  cited locations and asserting each cited fact still holds:
  (a) `E:\git\AlmogMaayan\ptp\workflows\ptp-full-apply.js` still contains a gate testing
  `terminalState !== 'BOTH_PHASES_DONE'` that assigns `halted` and `break`s, and still consumes
  `escalationHalt` **before** that gate;
  (b) `E:\git\AlmogMaayan\ptp\skills\ptp-full\SKILL.md` Phase B still launches
  `Workflow({ name: 'ptp:ptp-full-apply', ... })` and contains no second apply path;
  (c) `E:\git\AlmogMaayan\ptp\skills\ptp-backlog-run\SKILL.md` still defines WRITE 2's converged branch
  as `status: in-review`, and its non-converged branch as the halting branch that lands on
  `status: blocked` **exactly when WRITE 2's write group completes** — a group ending otherwise leaving
  the entry `in-progress` under `store-write halt`, or, on `unresolved-commit`, leaving its status
  reported as unknown. Assert the qualified form, not an unconditional "non-converged ⇒ `blocked`":
  the `backlog-run` capability expressly forbids any artifact from stating that unconditionally, and
  this change's own delta is written to respect it.
  If any assertion fails, stop and report — the delta text would then be describing code that has
  changed since planning.

## 5. Confirm no behavior changed

- [x] 5.1 Retrieve the two-part baseline captured by **task 1.0** — (a) the pre-edit
  `git status --porcelain` listing, and (b) the scratch copy of the pre-edit
  `skills/ptp-review-loop/SKILL.md`. Part (b) is what makes 5.2's hunk attribution possible at all: a
  path-level status listing cannot distinguish this slice's hunks from hunks that were already there.
  If task 1.0's baseline was not captured, **stop and report** rather than substituting `HEAD` for it —
  a `HEAD` comparison silently reattributes pre-existing hunks to this slice. Now run
  `git status --porcelain` again and assert that the only file this slice **added** to
  the (a) set is `skills/ptp-review-loop/SKILL.md`. No `.js` file — in particular
  `workflows/ptp-full-apply.js` — may be newly modified by this slice. Pre-existing modifications are
  **reported, not reverted**: list them in the completion report as untouched pre-existing state.
  (`openspec/` is gitignored in this repository, so the change folder itself will not appear; that is
  expected.)

- [x] 5.2 Diff the post-edit `skills/ptp-review-loop/SKILL.md` against the **5.1 (b) pre-edit copy** —
  not against `HEAD`, which conflates this slice's hunks with any that predated it — and assert every
  hunk in that diff lies inside the `**Exclusions.**` block of `## Code-marker fingerprint`. Every hunk
  in this diff is by construction one this slice introduced, so any hunk outside that block is in scope
  to revert. Hunks visible only in `git diff HEAD -- skills/ptp-review-loop/SKILL.md` but absent from
  this diff predate the slice: report them and leave them alone. Never revert an unrelated change to
  reach a clean assertion. Record both diffs' hunk headers.

## 6. Validate

- [x] 6.1 Run `npx -y openspec validate 0054_01_verify-review-gate-and-reconcile-marker-specs --strict`
  and assert exit code 0. Fix any structural validation error (heading levels, missing scenario
  blocks, delta operation headers) **without** changing the agreed direction; if a fix would require
  changing direction, stop and surface it.

- [x] 6.2 Final verification pass mapping to `proposal.md > Success criteria`: re-run the checks from
  tasks 1.3, 2.1, 3.1, 2.2, and 3.3, plus 6.1, and record each as pass/fail in the completion report.
  All six must pass.
