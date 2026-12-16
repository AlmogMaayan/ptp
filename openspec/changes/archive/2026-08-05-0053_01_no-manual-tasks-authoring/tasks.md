# Tasks — 0053_01_no-manual-tasks-authoring

All edits are additive prose in `E:\git\AlmogMaayan\ptp\commands\plan.md`. The spec delta at
`openspec/changes/0053_01_no-manual-tasks-authoring/specs/tasks-authoring/spec.md` already exists
(written during planning) and is not re-authored here — it is only re-validated.

Every task below is completable and checkable by the implementing agent unaided, per the rule this
change introduces.

## 1. Wire the ban into step 3's `tasks.md` bullet

- [x] **1.1** In `commands/plan.md`, replace the single step-3 bullet that currently reads exactly:

  ```
     - `tasks.md` — small, sequential, checkbox-style tasks derived from the `superpowers:writing-plans` output. Each task should be independently verifiable. Include a final "verification" task that maps to the `Success criteria` block in `proposal.md`.
  ```

  with exactly:

  ```
     - `tasks.md` — small, sequential, checkbox-style tasks derived from the `superpowers:writing-plans` output. Each task should be independently verifiable — and **every checkbox MUST be completable by the implementing agent unaided**: it can both perform the task and establish that it succeeded (a test, a script's exit code or output, an assertion over a file it can read, an `npx -y openspec validate <change-id> --strict` run, an automated browser check) with **no human performing, observing, or confirming any step**. Banned shapes — and any paraphrase of them, the list being exemplary rather than exhaustive — are: **manual QA**, **manual or exploratory testing**, **"manually verify"**, **"verify by hand"**, **"check in the browser"**, **"have a human confirm"**, **"ask the user to try"**. Judge the *actor*, not the wording: "Confirm the layout looks right" matches no listed phrase and is still banned, while "Add a test asserting the manual fallback logs a warning" merely names manual subject matter and is fine. Manual-verification **intent is never deleted** — apply this ordered rule: **(1) substitute** — rewrite it as an automated equivalent the agent can run and read the result of, keeping it a `tasks.md` checkbox; **(2) relocate** — if and only if no automated equivalent exists, move the intent **out of `tasks.md`** into `proposal.md > Success criteria` as a plain **non-checkbox** note (prose or a plain bullet, never `- [ ]`), so nothing is lost and no un-tickable box is left behind. Include a final "verification" task that maps to the `Success criteria` block in `proposal.md` — **that final task is itself bound by this rule** and must be automatable, so it maps to the *automatable* criteria and never pulls a relocated human-observation note back into a checkbox. The full contract lives in the `tasks-authoring` capability.
  ```

  Verify: `grep -c 'completable by the implementing agent unaided' commands/plan.md` prints `1`, and
  `grep -c 'Each task should be independently verifiable' commands/plan.md` prints `1` (the old
  sentence survives as the lead-in of the rewritten bullet, not as a second copy of the bullet).

- [x] **1.2** Assert no other bullet in step 3 was disturbed: run
  `grep -n '^   - \`' commands/plan.md` and confirm it prints **7** lines — the six step-3 artifact
  bullets in this order (`proposal.md`, `design.md`, `tasks.md`, `specs/<capability>/spec.md`,
  `effort.md`, `TLDR.md`), followed by the unrelated `npx -y openspec validate <change-id> --strict`
  bullet under step 4, which shares the same indentation and is expected in the output. A count other
  than 7, or any reordering of the six artifact bullets, is a defect.

## 2. Wire the ban into the `## Hard rules` block

- [x] **2.1** In `commands/plan.md`, insert a new bullet in the `## Hard rules` block immediately
  **after** the existing bullet that begins `- Do **not** omit any required section in
  \`proposal.md\`` and **before** the bullet that begins `- Do **not** stop the flow and ask the user
  to run \`/ptp:brainstorm\` first.`. The new bullet is exactly:

  ```
  - Do **not** write a `tasks.md` checkbox the implementing agent cannot complete unaided — no manual QA, no manual or exploratory testing, no "manually verify" / "verify by hand" / "check in the browser" / "have a human confirm" / "ask the user to try", and no paraphrase of those. Substitute an automated equivalent; if none exists, move the intent into `proposal.md > Success criteria` as a **non-checkbox** note rather than deleting it. This binds the final verification task too. The ban is **authoring-time only**: it does not retroactively rewrite existing changes, and it removes nothing from the downstream manual-only recovery path — `/ptp:apply` still refuses to check off a box whose acceptance condition was not verified, and `/ptp:backlog-continue` remains the recovery route for an epic halted that way.
  ```

  Verify: `grep -c 'cannot complete unaided' commands/plan.md` prints `1`, and
  `grep -n 'Do \*\*not\*\*' commands/plan.md | tail -8` shows the new bullet sitting between the
  `omit any required section` bullet and the `stop the flow` bullet.

- [x] **2.2** Assert the pre-existing Hard rules are all still present and unmodified: run
  `grep -c '^- Do \*\*not\*\*' commands/plan.md` and confirm it prints `9` — exactly one more than
  the 8 that exist before this change.

## 3. Assert no collateral damage

**Scope note — the sibling slices share this branch.** `0053_02_manual-finding-filter-carveout` and
`0053_03_plan-review-manual-task-rubric` legitimately modify `skills/ptp-review-loop/SKILL.md`
(`0053_02` also `agents/ptp-review.md`; `0053_03` also `commands/review-plan.md`,
`commands/codex-review-plan.md`, `commands/review-plan-loop.md`, `commands/review-plan-full.md`,
`README.md`)
on the same feature branch. The assertions below therefore test **what this slice's own edits
touched**, never the absolute cleanliness of the working tree. **Never revert a modification you did
not make** — this slice edits exactly one file, `commands/plan.md`, so everything else in the working
tree is out of its scope and is left alone.

- [x] **3.1** Assert this slice's own diff is confined to `commands/plan.md`: run
  `git diff -- commands/plan.md` and confirm the output contains exactly two hunks and nothing else:
  the task-1.1 **replacement** of the step-3 `tasks.md` bullet (one removed line — the old bullet —
  and one added line — the rewritten bullet) and the task-2.1 **insertion** of the new `## Hard
  rules` bullet (one added line, no removal). Any third hunk, or any other removed line, is a defect.
  This is a positive assertion over the file this slice edits — it does not attempt to
  attribute any other file's hunks, which `git status` / `git diff --stat` cannot establish.

- [x] **3.2** Assert none of the six preserved files carries this slice's wording: run
  `grep -l -e 'completable by the implementing agent unaided' -e 'cannot complete unaided' commands/plan-multiple.md commands/full-plan.md commands/apply.md skills/ptp-backlog-continue/SKILL.md skills/ptp-backlog/SKILL.md skills/ptp-review-loop/SKILL.md`
  and confirm it lists no file — these six are preserved *by this change*
  (`proposal.md > Success criteria`, and the `tasks-authoring` preservation requirement). A grep for
  this slice's own strings is used rather than `git diff --stat`, because `skills/ptp-review-loop/SKILL.md`
  may legitimately already carry sibling hunks from `0053_02` / `0053_03` on this shared branch and a
  non-empty diff there is therefore not evidence of anything this slice did.

- [x] **3.3** Confirm no README/docs update is owed: run
  `grep -n 'tasks-authoring' README.md` and confirm it prints nothing. This change adds no command
  and no skill, so the `plugin-docs` capability's command and skill tables stay accurate and
  `README.md` is intentionally unmodified.

## 4. Verification

- [x] **4.1** Run `npx -y openspec validate 0053_01_no-manual-tasks-authoring --strict` and confirm
  it exits 0.

- [x] **4.2** Assert the spec delta is intact and complete: run
  `grep -c '^### Requirement:' openspec/changes/0053_01_no-manual-tasks-authoring/specs/tasks-authoring/spec.md`
  and confirm it prints `5` (completability; named vocabulary; substitute-then-relocate;
  final-task restatement; authoring-time-only preservation).

- [x] **4.3** Assert this change's own `tasks.md` complies with the rule it introduces — the
  self-application check from `proposal.md > Success criteria`: every checkbox in this file is
  discharged by an `Edit`, a `grep`, a `git diff`, or an `openspec validate` run, and none requires a
  human. Confirm by reading this file top to bottom; if any box requires human action, the change has
  failed its own contract.

- [x] **4.4** Re-read the two edited regions of `commands/plan.md` and confirm each success criterion
  in `proposal.md > Success criteria` that names them is met: the step-3 bullet states the ban, names
  the banned shapes, gives the substitute-then-relocate rule, and binds the final verification task;
  the Hard rules bullet states the ban and the authoring-time-only preservation clause.
