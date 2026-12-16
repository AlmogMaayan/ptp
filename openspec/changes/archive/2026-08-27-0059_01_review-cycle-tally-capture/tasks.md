# Tasks — 0059_01_review-cycle-tally-capture

<!-- budget-exception: seventeen checkboxes each naming an exact heading anchor and a grep-checkable literal -->

Paths are repo-relative. "The section" means the `## Review cycle tally` section added in task 1.1.

## 1. Define the vocabulary in the loop's owning skill

- [x] 1.1 In `skills/ptp-review-loop/SKILL.md`, add a `## Review cycle tally` section between
  `## In-conversation state` and `## Review-convergence marker`, defining a cycle as one iteration
  that begins at step (a) and ends at whichever comes first — the step (f) `DONE` exit or the
  completion of step (h) — attributed to the phase's `reviewer` (`ptp` / `codex`), and stating that
  the cycle count is the number of **completed** iterations (the resolved cap at
  `ITERATION CAP REACHED`, not the `iteration` variable's post-abort value); verify:
  `grep -n "^## Review cycle tally" skills/ptp-review-loop/SKILL.md` prints one line whose number is
  between the `## In-conversation state` and `## Review-convergence marker` line numbers.
- [x] 1.2 In the section, add a table mapping the five dispositions to their source steps — `found`
  (b), `accepted` (e), `rejected` (e)+(d), `fixed` (g2), finalized at terminal, `capped` terminal — plus
  `belowThreshold` (c2) and `droppedManual` (c1); verify: the section body contains all seven counter
  names and the strings `(b)`, `(c1)`, `(c2)`, `(d)`, `(e)`, `(g2)`, `(h)`.
- [x] 1.3 In the section, state that a below-threshold finding is never counted as `rejected`, that
  the counters reconcile per iteration as
  `found = droppedManual + belowThreshold + rejected + accepted` over finding **instances** rather
  than distinct findings, and that `fixed` and `capped` are the two terminal counters — `capped`
  being `0` at `DONE` — while the other six accumulate per iteration; verify: the section
  body contains `found = droppedManual + belowThreshold + rejected + accepted`, the word `instances`,
  and `never` on the same line as `rejected` in the below-threshold statement.
- [x] 1.4 In the section, give the `fixed` lifecycle: step (g2) records the finding's existing
  **stable key** as a *fixed candidate*, a later step (b) pass raising a matching key removes that
  candidate, and `fixed` is finalized once at the terminal state as the count of retained candidates
  — never accumulated per iteration; also state that this is not step (d)'s `REJECTED (carry-over)`
  test, which matches only findings already in `rejected_findings`; verify: the section body contains
  `fixed candidate`, `stable key`, `REJECTED (carry-over)` and `rejected_findings`.

## 2. Accumulate the tally

- [x] 2.1 Add a `reviewTally` row to the `## In-conversation state` table of
  `skills/ptp-review-loop/SKILL.md` with initial value `{}` and type "object keyed by reviewer";
  verify: `grep -c "reviewTally" skills/ptp-review-loop/SKILL.md` is at least 1 and the
  `## In-conversation state` table has a row whose first cell names `reviewTally`.
- [x] 2.2 In the section, give the per-reviewer entry shape (`cycles` plus the seven counters) and
  state that a standalone run carries exactly one key so a `-full` orchestrator merges two phase
  returns by key-wise addition; verify: the section body contains `cycles`, `key-wise`, and the
  literals `"ptp"` and `"codex"`.
- [x] 2.3 Amend step (h) of `## Per-iteration steps` in `skills/ptp-review-loop/SKILL.md` to update
  `reviewTally` alongside the existing `per_iteration_summary` append, and state that the tally sits
  beside that list rather than replacing it; verify: the step (h) body between the `### (h) Verify`
  heading and the `### (i) Loop` heading contains `reviewTally` and `per_iteration_summary`.
- [x] 2.4 Amend step (f) of the same section so the converging iteration accumulates its cycle and
  counters into `reviewTally` before exiting to `DONE`; verify: the body between the
  `### (f) Exit check` heading and the `### (g) Fix pass` heading contains `reviewTally`.
- [x] 2.5 Add a `fixed_candidates` row to the `## In-conversation state` table (initial value `[]`,
  "list of stable finding keys", beside `rejected_findings`) and amend step (g2) so each applied fix
  records its stable key there and each step (b) match removes it; verify: the
  `## In-conversation state` table has a row whose first cell names `fixed_candidates`, and the body
  between the `#### (g2) Carry out the fix` heading and the `### (h) Verify` heading contains
  `fixed_candidates`.
- [x] 2.6 In the section, state that `reviewTally` and `fixed_candidates` are in-conversation state
  covered by the existing never-persist rule and that the review-convergence marker schema is unchanged; verify: the section
  body contains `never persist` or `never-persist`, and the fenced block following
  `**Marker JSON schema**` is byte-identical to its `HEAD` version.

## 3. Return the tally in both terminal states

- [x] 3.1 In the `### DONE` terminal state of `skills/ptp-review-loop/SKILL.md`, add `reviewTally` to
  the list of fields returned to the orchestrator under `deferMarker = true` and state that the same
  outcome is returned in the standalone `deferMarker = false` mode; verify: the text between the
  `### DONE` heading and the `### ITERATION CAP REACHED` heading contains `reviewTally` and both
  `deferMarker = true` and `deferMarker = false`.
- [x] 3.2 In the `### ITERATION CAP REACHED` terminal state, do the same and additionally state that
  `capped` is computed there from the last completed review pass's open findings; verify: the text
  between the `### ITERATION CAP REACHED` heading and the `## Hard rules` heading contains
  `reviewTally` and `capped`.
- [x] 3.3 In the section, state that the return holds for all four kinds (`code`, `artifact`,
  `brainstorm`, `prd`), that the addition is purely additive with no marker version bump, and that a
  return carrying no `reviewTally` means "not reported" rather than zeroes; verify: the section body
  contains all four kind literals and the string `not reported`.

## 4. Pin the non-goals

- [x] 4.1 Add one rule under `## Hard rules` of `skills/ptp-review-loop/SKILL.md`: the tally decides
  nothing — no counter is an input to convergence, the severity threshold, the cap, a terminal state,
  the fix target, or the code-marker skip predicate; verify: `grep -n "decides nothing"
  skills/ptp-review-loop/SKILL.md` prints a line whose number is greater than the `## Hard rules`
  line number.
- [x] 4.2 In the section, record that the in-memory tally is the primary source of truth and that
  `ptp-telemetry` — off by default — is not a dependency in either direction; verify: the section
  body contains `ptp-telemetry`, `off by default`, and `primary source of truth`.

## 5. Verification

- [x] 5.1 Confirm the edits are confined to `skills/ptp-review-loop/SKILL.md`, no rendering, marker,
  or orchestrator surface being touched; verify: `git diff --name-only` lists no path under
  `commands/`, `agents/`, `workflows/`, `scripts/`, or any `skills/` directory other than
  `skills/ptp-review-loop/`.
- [x] 5.2 Run `npx -y openspec validate 0059_01_review-cycle-tally-capture --strict`,
  `node scripts/check-prompt-budgets.js`, and `node scripts/ptp-skill-behavior-tests.js`; verify:
  validate passes, `ptp-skill-behavior-tests.js` exits `0`, and `check-prompt-budgets.js` reports no
  violation naming `skills/ptp-review-loop/SKILL.md` and no violation absent from its pre-change
  output (it exits `1` on `HEAD` over two unrelated skills, which task 5.1 forbids touching).
