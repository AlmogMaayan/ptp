# Tasks — 0053_03_plan-review-manual-task-rubric

**Goal:** make every artifact-review gate detect a `tasks.md` task that requires a human executor, at
a defined High severity, in a shape the fixing loops rewrite in place.

**Architecture:** two authoritative prose edits (`commands/review-plan.md`,
`commands/codex-review-plan.md`) that every artifact-review surface already consumes by reference,
plus three summary-sync edits and one README edit. No runtime code, no config key, no new command.

**Global constraints (apply to every task):**
- Prose-only edits to Markdown command/skill/doc files. Do **not** add scripts, regexes, linters, or
  any executable surface.
- Do **not** edit `commands/review.md`, `agents/ptp-review.md`, `openspec/specs/**`, or the `(c1)`
  filter in `skills/ptp-review-loop/SKILL.md` — those belong to other slices or to archive-time sync.
- Preserve the existing numbering of `commands/review-plan.md` step 3's rubric items (1–8) and the
  existing four severity bullets in step 4; this change extends them, it never renumbers them.
- Preserve the byte shape of the Codex `VERDICT:` line contract.
- Every task below is executable end-to-end by the implementing agent — no human step exists in this
  file, per the rule this epic introduces.
- Every verification command in this file is a **POSIX shell** command, to be run with the Bash tool
  from the repo root (this repo's sessions are Windows-hosted with PowerShell primary, but `grep`,
  `git`, and `npx` are available via the Bash tool). Do not transliterate them into PowerShell
  cmdlets; run them as written, or use the equivalent `git grep` form.

---

## 1. Extend rubric item 5 with the banned-manual-task check

**Files:** Modify `commands/review-plan.md` (step 3, rubric item 5 — currently the single sentence
"small, sequential, independently verifiable tasks; ends with a verification task that maps to
`Success criteria`.")

- [x] 1.1 Keep item 5's existing sentence verbatim, and append to item 5 a labelled
  **Banned manual tasks** clause stating the executor test: a task is banned when its completion
  depends on a person acting outside the reach of the agent that runs `/ptp:apply`.
- [x] 1.2 In that clause, list the illustrative banned shapes, carrying over verbatim the vocabulary
  `0053_01_no-manual-tasks-authoring` owns — **manual QA**; **manual or exploratory testing**;
  **"manually verify"**; **"verify by hand"**; **"check in the browser"**; **"have a human confirm"**;
  **"ask the user to try"** — optionally followed by further illustrations in the same spirit
  ("visually inspect"; human sign-off or approval steps; "test on a physical device"). Drop or reword
  **none** of `0053_01`'s shapes: this slice is the follower on vocabulary, so if `0053_01`'s shipped
  wording differs from the list above, transcribe `0053_01`'s wording as shipped. State explicitly
  that these are **illustrations of the executor test, not the test itself**, so the check is never
  applied as a word blacklist.
- [x] 1.3 In that clause, state the exception verbatim in substance: a task that **authors an
  automated test**, or that runs a command and asserts on its output, is acceptable even when its
  prose describes user-facing behavior, because its executor is the implementing agent. State that the
  exception is **narrow**: it applies only where the checkbox is otherwise completable by the agent
  unaided, and the executor test is applied to the checkbox **as a whole** rather than to the clause
  naming the test — so a mixed checkbox that authors a test *and* additionally asks a human to
  perform, observe, or confirm something is still flagged.
- [x] 1.4 In that clause, name `0053_01_no-manual-tasks-authoring` as the normative source of the
  authoring ban, so the rubric reads as detection of an existing rule rather than a second rule.
- [x] 1.5 Verify by running `grep -n "Banned manual tasks" commands/review-plan.md` and confirming
  exactly one hit, inside step 3's item 5, and that `grep -c "^   5\. \*\*\`tasks.md\` quality\*\*" commands/review-plan.md`
  still returns 1 (item 5 was extended, not replaced or renumbered).

## 2. Give the finding a defined place in the severity classification

**Files:** Modify `commands/review-plan.md` (step 4, the four `**Critical**` / `**High**` /
`**Medium**` / `**Low**` bullets).

- [x] 2.1 Add to the **High** bullet, alongside its existing items, an item reading in substance: *a
  `tasks.md` task that requires manual QA, manual testing, or any human executor (the
  banned-manual-task check in rubric item 5)*.
- [x] 2.2 Leave the Critical, Medium, and Low bullets textually unchanged, and leave step 4's existing
  "Classification is **threshold-independent**" paragraph unchanged.
- [x] 2.3 Verify by running `grep -n "banned-manual-task" commands/review-plan.md` and confirming a
  hit on the `**High**` bullet line, and by running
  `grep -n "^   - \*\*Critical\*\*\|^   - \*\*Medium\*\*\|^   - \*\*Low\*\*" commands/review-plan.md`
  and confirming those three lines are byte-identical to `git show HEAD:commands/review-plan.md`
  (use `git diff -U0 commands/review-plan.md` and confirm no Critical/Medium/Low bullet appears in the
  diff).

## 3. State the required finding shape and the fix / non-fix contract

**Files:** Modify `commands/review-plan.md` (immediately after the step-4 High bullet edit, as a short
sub-paragraph attached to the classification, or as a closing paragraph of rubric item 5 — pick one
location and use it for all of 3.1–3.3 so the contract is authored once).

- [x] 3.1 State that every banned-manual-task finding SHALL quote the **exact offending checkbox**,
  identified as a task line inside the change's own `tasks.md`, and SHALL state a concrete
  **intent-preserving** remedy drawn from `0053_01_no-manual-tasks-authoring`'s ordered **two-branch**
  rule: (1) **substitute** — an automatable replacement checkbox (where an existing task already
  carries the intent, fold the offending checkbox into it); else, if and only if no automated
  equivalent exists, (2) **relocate** — remove the checkbox and record its intent in
  `proposal.md > Success criteria` as a plain non-checkbox note. Add **no** third branch: state
  explicitly that the remedy SHALL NOT be stated as **deletion** and SHALL NOT propose silently
  dropping the verification intent, `0053_01`'s rule being *substituted, and only otherwise relocated
  — never deleted*.
- [x] 3.2 State why: this shape satisfies **both** conjunctive conditions of the `(c1)` carve-out
  established by `0053_02_manual-finding-filter-carveout` — the finding's **subject** is a banned task
  line inside the change's own `tasks.md` (quoted as evidence) and its **remedy** is a concrete edit
  to that same `tasks.md` — so the finding reads as a concrete artifact-defect pointer rather than a
  bare "check this by hand" suggestion and survives `ptp-review-loop`'s per-iteration manual-check /
  tests-required filter (step `(c1)`). Reference that slice by name; do **not** edit `(c1)`.
- [x] 3.3 State the fix contract for the fixing loops as the same ordered two-branch rule: the
  offending checkbox is **rewritten in place** into something the implementing agent can execute (an
  automated test, a command plus an assertion on its output, or a file/content check); else its intent
  is **relocated out of `tasks.md`** into `proposal.md > Success criteria` as a non-checkbox note.
  State explicitly that deleting the checkbox while preserving its intent nowhere, annotating the
  task, moving it under a "manual follow-up" heading **inside `tasks.md`**, marking it optional, or
  demoting it to a note that stays in `tasks.md` does **not** count as a fix — and that relocation
  **out of** `tasks.md` per branch 2 *is* a fix, not to be confused with that banned in-file move.
- [x] 3.4 Confirm the existing *## Hard rules* section of `commands/review-plan.md` still states that
  the command is read-only and does not fix; if the new text could be misread as licensing this
  command to edit, add a half-sentence clarifying that the fix contract governs the fixing loops
  (`/ptp:review-plan-loop`, `/ptp:codex-review-plan-loop`, `/ptp:review-plan-full`), not
  `/ptp:review-plan` itself.
- [x] 3.5 Verify by running `grep -n "0053_02_manual-finding-filter-carveout\|rewritten in place\|does \*\*not\*\* count as a fix" commands/review-plan.md`
  and confirming all three ideas are present; by running
  `grep -ni "deletion\|deleted\|delete" commands/review-plan.md` and confirming at least one hit that
  states the **no-deletion** rule of 3.1 (and that no hit licenses deletion as a remedy or a fix); by
  running `grep -n "Success criteria" commands/review-plan.md` and
  confirming the relocate branch of 3.1/3.3 names `proposal.md > Success criteria` as the
  destination; and by running
  `grep -n "read-only" commands/review-plan.md` and confirming the Hard-rules read-only statement is
  still present.

## 4. Add the matching closed-book audit instruction for Codex

**Files:** Modify `commands/codex-review-plan.md` (step 4, the bullet list introduced by "The audit
instructions must tell Codex to:").

- [x] 4.1 Add one bullet to that list directing Codex to check `tasks.md` for **banned manual tasks**,
  carrying the same executor test as task 1, the same automated-test-authoring exception, the same
  **High** severity as task 2, and the same finding shape as task 3 — the exact offending checkbox
  plus an intent-preserving remedy (substitute, else — only when no automated equivalent exists —
  relocate the intent into `proposal.md > Success criteria` as a non-checkbox note), never deletion.
- [x] 4.2 Place the bullet among the existing content checks (after the spec-delta-format bullet and
  before the line-reference-accuracy bullet) so the classification, threshold, and `VERDICT:` bullets
  remain the last three in the list.
- [x] 4.3 Confirm the added bullet asks Codex to run **no** command, to read **no** file, and to
  resolve **no** configuration — the evidence is the `tasks.md` text the caller already inlines under
  its `=== tasks.md ===` delimiter. Make no change to step 1's artifact-gathering list, step 4's
  prompt-ordering list, step 5's stdin invocation, or the `VERDICT:` line contract.
- [x] 4.4 Verify by running `git diff -U0 commands/codex-review-plan.md` and confirming the diff
  touches only step 4's audit-instruction bullet list; and by running
  `grep -n "VERDICT: PASS\|codex exec -s read-only\|Do NOT run any commands" commands/codex-review-plan.md`
  and confirming those lines are unchanged from `git show HEAD:commands/codex-review-plan.md`.

## 5. Sync the three rubric-item summary sentences

**Files:** Modify `commands/review-plan-loop.md` (the sentence containing "`tasks.md` quality,
reasoning depth, and `TLDR.md` sanity"), `commands/review-plan-full.md` (the same sentence), and
`skills/ptp-review-loop/SKILL.md` (the `superpowers` / `artifact` dispatch bullet containing the same
sentence).

- [x] 5.1 In each of the three files, change the `tasks.md` quality item of that sentence to name the
  new check — e.g. ``` `tasks.md` quality (including the banned-manual-task check) ``` — leaving the
  rest of each sentence unchanged.
- [x] 5.2 Do **not** add the executor test, the exception, the severity, the finding shape, or the fix
  contract to any of the three: they stay summaries, authored once in `commands/review-plan.md`.
- [x] 5.3 Verify by running
  `grep -rn "banned-manual-task check" commands/review-plan-loop.md commands/review-plan-full.md skills/ptp-review-loop/SKILL.md`
  and confirming exactly one hit per file; and by running
  `git diff -U0 skills/ptp-review-loop/SKILL.md` and confirming the only hunk **this task** introduced
  is the `superpowers`/`artifact` dispatch bullet. Do **not** assert a whole-file changed-line count:
  the sibling slice `0053_02_manual-finding-filter-carveout` adds a paragraph inside step `(c1)` of the
  same file, and under a same-branch sequential apply its edit is present and uncommitted here. The
  assertion is that **this** task left `(c1)` untouched, not that the file has exactly one changed line.

## 6. Update the README `/ptp:review-plan` entry

**Files:** Modify `README.md` (the `**`/ptp:review-plan [change-id]`**` entry in the *Step 2 — Plan*
subsection).

- [x] 6.1 Extend that entry's prose to state that the gate flags `tasks.md` tasks requiring manual QA,
  manual testing, or any human executor, and that such a finding is classified **High**. Keep the
  entry's existing format (bold backticked command, the optional/single-reviewer marker, em-dash, then
  prose) and its existing PASS / WARN / FAIL and advisory statements.
- [x] 6.2 Add **no** Quick-reference card row and **no** selector-grammar row — this change adds no
  command. Add no version/changelog row.
- [x] 6.3 Verify with three commands, each with a stated expected value. Run
  `git diff -U0 README.md | grep -c '^@@'` and confirm it prints `1` (exactly one modified hunk). Run
  `git diff -U0 README.md | grep -n '^@@'` and confirm the hunk's line range falls at the
  `/ptp:review-plan` entry in *Step 2 — Plan* (locate it with
  `grep -n '^\*\*`/ptp:review-plan \[change-id\]`\*\*' README.md`), not in the
  `## Quick-reference card` section (locate that with `grep -n '^## Quick-reference card' README.md`;
  the hunk's start line must be **below** the entry's line and **above** the card's). Run
  `git diff -U0 README.md | grep -c '^[+-]|'` and confirm it prints `0` — no table row anywhere in
  README (the Quick-reference card and the selector-grammar table are both tables) was added or
  removed.

## 7. Verification

- [x] 7.1 Run `npx -y openspec validate 0053_03_plan-review-manual-task-rubric --strict` and confirm it
  passes (success criterion 7).
- [x] 7.2 Confirm each required element of the item-5 clause with its own command rather than by
  reading around a single hit (success criterion 1). Run `grep -n "Banned manual tasks" commands/review-plan.md`
  to locate the clause, then run each of these and confirm at least one hit each, all falling inside
  the clause's line range: `grep -n "outside the reach of the agent" commands/review-plan.md` (the
  executor test); `grep -n "illustrations of the executor test" commands/review-plan.md` (the
  not-a-blacklist disclaimer); `grep -n "authors an automated test" commands/review-plan.md` (the
  exception); `grep -n "as a whole" commands/review-plan.md` (the narrow-exception qualification of
  1.3); `grep -n "0053_01_no-manual-tasks-authoring" commands/review-plan.md` (the authoring
  source). If a phrase was worded differently at authoring time, grep for the wording actually used
  and record it here — the obligation is that each of the five elements is independently greppable.
  Then confirm the vocabulary carry-over of task 1.2: run
  `grep -c "check in the browser" commands/review-plan.md`,
  `grep -c "have a human confirm" commands/review-plan.md`, and
  `grep -c "ask the user to try" commands/review-plan.md`, confirming at least one hit each — these
  are `0053_01`-owned shapes this rubric must not drop. If `0053_01` shipped different wording for any
  shape, grep for the wording it actually shipped and align the rubric to it (this slice is the
  follower on vocabulary).
- [x] 7.3 Run `grep -n "banned-manual-task" commands/review-plan.md` and confirm a hit on the step-4
  **High** bullet (success criterion 2), and confirm the finding-shape and fix/non-fix text from task 3
  is present (success criterion 3).
- [x] 7.4 Run `grep -ni "banned manual task" commands/codex-review-plan.md` and
  confirm the audit-instruction bullet is present and names High; run
  `git diff -U0 commands/codex-review-plan.md` and confirm no other section changed (success
  criterion 4).
- [x] 7.5 Run
  `grep -rn "banned-manual-task check" commands/review-plan-loop.md commands/review-plan-full.md skills/ptp-review-loop/SKILL.md`
  and confirm one hit per file (success criterion 5).
- [x] 7.6 Run `grep -n "manual QA" README.md` and confirm the `/ptp:review-plan` entry states the rule
  (success criterion 6).
- [x] 7.7 Self-check this change's own `tasks.md`: run
  `grep -niE "manually verify|manual QA|by hand|visually inspect|have the user|sign-off" openspec/changes/0053_03_plan-review-manual-task-rubric/tasks.md`
  and confirm every hit is inside a quoted description of the banned vocabulary (tasks 1.2, 6.1, 7.x),
  not an instruction for the implementer to perform a human action — i.e. this file complies with the
  rule it ships.
- [x] 7.8 Run `git status --short` and confirm that **no file this slice did not name** was modified by
  this slice: the six files in `proposal.md > Impact > Files` plus the new/updated files under
  `openspec/changes/0053_03_plan-review-manual-task-rubric/`. Under a same-branch sequential apply the
  sibling slices are also present and uncommitted, so `commands/plan.md` (`0053_01`),
  `agents/ptp-review.md` and the `(c1)` paragraph of `skills/ptp-review-loop/SKILL.md` (`0053_02`), and
  their own change folders, may legitimately appear in the list — do not treat them as failures, and do
  not revert them. Do **not** commit.
