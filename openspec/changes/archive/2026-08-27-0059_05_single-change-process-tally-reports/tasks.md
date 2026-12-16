## 0. Resolve the upstream reference

- [x] 0.1 **Prerequisite gate.** `0059_02` must already be applied: run
  `ls skills/ptp-review-loop/references/` and `grep -n "review-tally-table" skills/ptp-review-loop/SKILL.md`.
  If the owner document is absent or unregistered in that skill's `## Section index`, STOP before any
  edit and report the unmet dependency on `0059_02` — do not invent the file. Otherwise resolve the
  shared tally format's **owner document path**, which `0059_02` fixes normatively as exactly
  `skills/ptp-review-loop/references/review-tally-table.md` — do **not** accept a different path as
  a substitute; a landed document elsewhere is a nonconforming upstream and is itself the unmet
  dependency to report. Cite that **path** — not a capability name, and never restating any of its rules (caption, columns,
  row set, totals, edge renderings) — in the four **tally-printing** surface edits only (tasks 1.1,
  1.3, 2.1, 2.3). Do **not** cite it in the no-review command edits (tasks 3.1, 3.2), which print no
  tally; verify: `ls skills/ptp-review-loop/references/` lists the resolved file and the `grep` above
  matches.
- [x] 0.2 **Prerequisite gate, `0059_04`.** The wrappers relay an aggregate only the sibling
  orchestrators produce, so `0059_04` must already be applied too — otherwise every green run would
  relay `unknown` forever. Gate on what `0059_04` normatively lands: the single aggregation rule and
  the two wrapped orchestrators printing the aggregate. Anchor on the **content** `0059_04`'s spec
  requires, never on a heading string it does not pin: inside
  `skills/ptp-review-loop/SKILL.md`'s `## Review-convergence marker` section, the aggregation rule
  must be present — that section must match all four of `verbatim`, `capped`, `skip row`, and
  `unknown` — and
  `grep -c "review tally" skills/ptp-review-brainstorm-full/SKILL.md skills/ptp-review-prd-full/SKILL.md`
  must print at least `1` for both files. If the aggregation rule is absent, or either wrapped
  orchestrator does not yet render the aggregate, STOP before any edit and report the unmet
  dependency on `0059_04`.

  These anchors gate on the **rendered aggregate**, which is the relay source design.md pins; they do
  **not** assert a structured caller-visible return field, because `0059_04` defines one only for
  `agents/ptp-review.md` and not for the two `-full` skills this slice wraps. If `0059_04` later
  gains such a return for those skills, prefer it as the relay source — the wrapper's behavior is
  unchanged either way.

## 1. ptp-brainstorm-full

Every `grep` assertion below is chosen to fail on the pre-edit tree: `review tally` occurs zero times
in all six edited files today, so each is a real done/not-done discriminator rather than a token that
already matches.

- [x] 1.1 In `skills/ptp-brainstorm-full/SKILL.md`, add the relayed tally to the `## Terminal report`
  format as a new numbered item between the Phase B summary and the next-step recommendation, printed
  at every terminal state (both caps included) and rendered `unknown` on the brainstorm-gate STOP;
  verify: in the `## Terminal report` section, `grep -n "review tally"` matches, the same section
  renders the gate-STOP case as the non-table line `Review tally: unknown` (per design.md's
  *Gate-STOP renders a line, not an empty table*) beside `Brainstorm-gate STOP`, and its numbered item for the tally sits between the
  Phase B item and the next-step item; and `node scripts/ptp-skill-behavior-tests.js` exits 0.
- [x] 1.2 In `skills/ptp-brainstorm-full/SKILL.md`, add a `## Hard rules` bullet forbidding zero
  counts as a substitute for a missing tally and forbidding recomputation from `stages/` records;
  verify: one `## Hard rules` bullet matches all three of `zero`, `stages/`, and `recompute`; and
  `node scripts/check-prompt-budgets.js` prints no violation line naming
  `skills/ptp-brainstorm-full/SKILL.md` (the script exits non-zero on pre-existing violations in
  unrelated files; only lines naming a file this change edits count).
- [x] 1.3 In `commands/brainstorm-full.md`, extend the `## Report` section to require the relayed
  review tally at every terminal state, citing the task-0.1 owner document by path and deferring the
  table's rules to it and to the skill; verify: `grep -c "review tally" commands/brainstorm-full.md`
  prints at least `1`, the same `## Report` section names the task-0.1 owner path, and
  `node scripts/check-prompt-budgets.js` prints no violation line naming
  `commands/brainstorm-full.md`.

## 2. ptp-prd-full

- [x] 2.1 In `skills/ptp-prd-full/SKILL.md`, add the relayed tally to the `## Terminal report` format
  as a new numbered item between the Phase B summary and the next-step recommendation, with the same
  every-terminal-state and `unknown`-on-prd-gate-STOP rules; verify: in the `## Terminal report`
  section, `grep -n "review tally"` matches, the same section renders the gate-STOP case as the non-table line `Review tally: unknown`
  (per design.md) beside `prd-gate STOP`,
  and its tally item sits between the Phase B item and the next-step item; and
  `node scripts/ptp-skill-behavior-tests.js` exits 0.
- [x] 2.2 In `skills/ptp-prd-full/SKILL.md`, extend `## Multi-epic selector` to require one tally
  table per epic inside that epic's report block, never merged, and add the matching `## Hard rules`
  bullet (no zero counts, no recomputation); verify: the `## Multi-epic selector` section matches
  `review tally` (do **not** assert on `per epic` — it already occurs three times in this file
  pre-edit and so proves nothing) and names `never merged` or equivalent; one `## Hard rules` bullet
  matches all three of `zero`, `stages/`, and `recompute`; and
  `node scripts/check-prompt-budgets.js` prints no violation line naming
  `skills/ptp-prd-full/SKILL.md`.
- [x] 2.3 In `commands/prd-full.md` — the surface of the `prd-full command` requirement — extend the
  `## Report` section to require the relayed review tally at every terminal state, citing the
  task-0.1 owner document by path; verify: `grep -c "review tally" commands/prd-full.md` prints at
  least `1`, the same `## Report` section names the task-0.1 owner path, and
  `node scripts/check-prompt-budgets.js` prints no violation line naming `commands/prd-full.md`.

## 3. The no-review negative rule

- [x] 3.1 In `commands/plan.md` step 6, state that the report carries no review tally because the
  command runs no review, that no `unknown` placeholder is printed, and that the plan-stage tally
  appears in `/ptp:review-plan-full`; verify: step 6 matches all three of `no review tally`,
  `unknown`, and `/ptp:review-plan-full`; `grep -c "review-tally-table.md" commands/plan.md` prints
  `0` (this surface prints no tally, so it cites no format); and
  `node scripts/check-prompt-budgets.js` prints no violation line naming `commands/plan.md`.
- [x] 3.2 In `commands/apply.md` `## Closing report`, state the same negative rule, naming
  `/ptp:review-full` as where the code-stage tally appears; verify: `## Closing report` matches all
  three of `no review tally`, `unknown`, and `/ptp:review-full`;
  `grep -c "review-tally-table.md" commands/apply.md` prints `0`; and
  `node scripts/check-prompt-budgets.js` prints no violation line naming `commands/apply.md`.

## 4. Verification

- [x] 4.1 Verify the whole change: `npx -y openspec validate 0059_05_single-change-process-tally-reports --strict`
  passes; `grep -l "skills/ptp-review-loop/references/review-tally-table.md" skills/ptp-brainstorm-full/SKILL.md
  skills/ptp-prd-full/SKILL.md commands/brainstorm-full.md commands/prd-full.md` names all four
  tally-printing surfaces, and the same grep over `commands/plan.md commands/apply.md` names neither
  (they print no tally, so they cite no format);
  `grep -c "review tally"` prints at least `1` for each of the four tally-printing surfaces (it
  printed `0` for all six files pre-edit, so this is a real done/not-done check);
  `node scripts/ptp-skill-behavior-tests.js` exits 0; and
  `node scripts/check-prompt-budgets.js` prints no violation line naming any of the six files this
  change edits (`commands/brainstorm-full.md`, `commands/prd-full.md`, `commands/plan.md`,
  `commands/apply.md`, `skills/ptp-brainstorm-full/SKILL.md`, `skills/ptp-prd-full/SKILL.md`) — the
  script exits non-zero on pre-existing violations elsewhere, which this change neither introduces
  nor fixes.
