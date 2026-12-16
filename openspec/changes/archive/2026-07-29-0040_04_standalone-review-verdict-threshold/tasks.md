# Tasks — 0040_04_standalone-review-verdict-threshold

All edits are instruction prose. The shared wording block is defined in `design.md` §3; each task
below instantiates it with that surface's verdict vocabulary. Severity algebra is `design.md` §2.

## 1. Establish the shared wording

- [x] 1.1 Draft the concrete **severity-threshold paragraph** from `design.md` §3 (resolve
      `review.minSeverity` once per pass; layered global → project, default `low`; never-STOP
      fallback; `low < medium < high < critical`; *actionable* = at-or-above; below-threshold
      findings still classified, still listed, marked non-blocking; the `low`/`medium`/`high`
      collapse note; report the resolved threshold **and the layer it resolved from** — default /
      global / project — and say when it demoted a finding). Keep it to
      one short block — it is pasted, with only the verdict token swapped, into all ten verdict/gate
      files. `skills/ptp/SKILL.md` (task 5.3) does **not** receive it.
      *Verify:* the drafted block reads correctly for each of the four verdict tokens
      (`WARN`/`FAIL`, `NEEDS FIXES`, `FIX BEFORE COMMIT`, archive refusal), and its one structural
      adaptation for the two archive gates — confirmation prompt instead of report, no
      classify/list sentence — reads correctly too (`design.md` §3).

## 2. The two one-shot command reviewers

- [x] 2.1 `commands/review.md` — add the threshold paragraph to **step 6 (Decide outcome)** and
      qualify both branches with *actionable* ("actionable Critical or High → list, route to
      `/ptp:review-fix`, do not archive"; otherwise ready to archive). Add a one-line note to
      **step 5** that classification itself is threshold-independent. Leave the "NEVER fixes
      anything" hard rule a blanket rule — it must not be narrowed by the threshold.
      *Verify:* reading step 6 with `T = low` yields today's sentence; with `T = critical` a
      High-worst change is told it is ready to archive while the High is still listed.

- [x] 2.2 `commands/review-plan.md` — threshold paragraph in **step 5 (Assign a verdict)**;
      `PASS`/`WARN`/`FAIL` qualified with *actionable*; **step 4** gains the
      threshold-independent-classification note; **step 6 (Report)** requires the resolved threshold
      in both the single-change report and the all-changes summary table, resolved **once for the
      pass**. Leave the "advisory, not enforced" rule untouched.
      *Verify:* the all-changes table cannot mix thresholds across rows; `T = low` reproduces today.

## 3. The two review methodology skills

- [x] 3.1 `skills/ptp-review-brainstorm/SKILL.md` — threshold paragraph in the **Verdict** section;
      qualify `PASS`/`WARN`/`FAIL`; note in **Classification** that the rubric is unchanged; state
      explicitly that the Critical "no brainstorm to review" finding is actionable at **every**
      threshold, so the `FAIL due to a missing brainstorm` branch of *Report + next step* is
      unchanged. Do not touch the read-only / no-git / no-branch-guard / no-`openspec validate`
      hard rules.
      *Verify:* a missing `brainstorm.md` still FAILs with `review.minSeverity = critical`.

- [x] 3.2 `skills/ptp-review-prd/SKILL.md` — same treatment as 3.1, with the Critical "no PRD to
      review" finding as the never-threshold-able case and the same untouched hard rules.
      *Verify:* a missing `prd.md` still FAILs with `review.minSeverity = critical`.

## 4. The four Codex one-shot reviewers

- [x] 4.1 `commands/codex-review.md` — caller resolves `review.minSeverity` and **inlines it as a
      literal** into the closed-book prompt (never instruct Codex to read `config.json` or run a
      config-reading command); the inlined review instructions require all findings to be listed
      with below-threshold ones marked non-blocking; the terminal verdict line becomes
      `READY TO ARCHIVE` (no actionable Critical/High) vs `NEEDS FIXES` (any) with the
      **single-line-at-the-end format preserved verbatim**; step 6's caller summary states the
      resolved threshold, applies the rule itself, and flags any disagreement with Codex's emitted
      line; step 7's outcome branches use the qualified verdict.
      *Verify:* the `-s read-only` / stdin / no-`npx` constraints are unchanged and no new command
      is asked of Codex, and the "**NEVER fixes anything** … not even if Critical/High findings are
      obvious" hard rule is still an unqualified blanket rule (`design.md` §4.5–4.8 item 6) — the
      same protection task 2.1 gives `commands/review.md`. This applies to 4.2–4.4 as well.

- [x] 4.2 `commands/codex-review-plan.md` — same caller-side inlining; `VERDICT: PASS | WARN | FAIL`
      computed per the qualified predicates; the exact `VERDICT:` line shape preserved (the command
      polls the output file for it); the caller summary and the "guidance, not a hard block" step
      re-expressed against the qualified verdict.
      *Verify:* the polled line format is byte-identical to today.

- [x] 4.3 `commands/codex-review-prd.md` — same as 4.2, and confirm the Critical "no PRD to review"
      finding still forces `VERDICT: FAIL` at every threshold.
      *Verify:* the missing-PRD path is unaffected by the threshold.

- [x] 4.4 `commands/codex-review-uncommitted.md` — same caller-side inlining; verdict line becomes
      `SAFE TO COMMIT` (no actionable Critical/High) vs `FIX BEFORE COMMIT` (any), format preserved;
      caller summary states the resolved threshold.
      *Verify:* `T = low` reproduces today's rule exactly.

## 5. The archive gates

- [x] 5.1 `commands/archive.md` — resolve the threshold in the **outer session** (step 4's
      review-clean confirmation is interactive and must display it); reword the confirmation from
      "no unresolved Critical or High findings" to "no unresolved **actionable** Critical or High
      findings — Critical/High at or above the resolved `review.minSeverity`", naming the
      non-default threshold and which severities it no longer blocks on; update the matching
      **hard rule** the same way; and state explicitly that the **tasks-complete** and
      **`openspec validate --strict`** gates are unaffected by the threshold.
      *Verify:* the `sonnet.medium` subagent gains no new refusal; the two non-severity gates read
      as absolute; and — per `design.md` §3's Critical wording constraint — the gate is **not**
      worded as bare "findings at or above the threshold", which at the default `low` would make an
      unresolved **Low** nit block the archive.

- [x] 5.2 `skills/ptp-archive-and-deploy/SKILL.md` — apply the same rewording to Phase A step 1's
      review-clean confirmation bullet; in **Hard rules**, clarify under "Archive gates reused
      unweakened" that a configured severity cutoff is **not** a weakening while tasks-complete and
      validation-passes remain absolute. Leave the archive-convergence (no-partial-deploy) gate and
      the never-self-approve rule untouched.
      *Verify:* Phase A still mirrors `/ptp:archive` steps 1–5 exactly, and Phase A's threshold
      resolution happens in the **outer session** (matching 5.1), since the skill already runs there.

- [x] 5.3 `skills/ptp/SKILL.md` — the summary mirror, **one-line reference edits only** per
      `design.md` §4.11: reword the *Hard rules* line "Never archive a change with unchecked tasks
      or unresolved Critical/High review findings" identically to task 5.1's rewording, and point
      the flow table's `/ptp:review-plan` and `/ptp:review` rows at **actionable** Critical/High
      findings. Do **not** paste the full threshold paragraph here — this file
      computes no verdict. Leave every other line, rule, and row untouched.
      *Verify:* no line of `skills/ptp/SKILL.md` still asserts a hardcoded Critical/High archive
      cutoff, and its archive hard rule is now word-for-word consistent with `commands/archive.md`'s.

## 6. Scope discipline

- [x] 6.1 Confirm **no** edit reached any out-of-scope file: `skills/ptp-review-loop/SKILL.md`, the
      four `-loop` commands, `commands/codex-review-prd-loop.md`, every `-full` orchestrator command
      and skill, `agents/ptp-review.md`, `workflows/ptp-full-apply.js`, `commands/config.md`,
      `skills/ptp-config/SKILL.md`, `README.md` (deliberately excluded — see `design.md` §5 and the
      recorded staleness of `README.md:559` in `proposal.md > Risks & edge cases`).
      *Verify:* `git diff --name-only` **for this change's own diff** lists exactly the eleven
      in-scope files (the ten verdict/gate surfaces plus `skills/ptp/SKILL.md`) plus this change
      folder. The negative check is **diff-scoped, not repo-scoped**: no occurrence of
      `minSeverity` outside those eleven files may be *introduced by this change*. It must **not**
      be run as a bare repo-wide absence grep — `0040_01` owns `review.minSeverity` in
      `commands/config.md`, `skills/ptp-config/SKILL.md`, and `README.md`, and once that dependency
      has landed those legitimate occurrences exist. Sibling-owned occurrences are expected and are
      not a scope violation.

## 7. Spec deltas

- [x] 7.1 Write `specs/review-severity/spec.md` (new capability) with the added requirements: the
      threshold-aware standalone verdict, below-threshold findings still reported, non-silent
      threshold reporting, caller-side inlining for the Codex one-shots, and default equivalence.
- [x] 7.2 Write `specs/archive-and-deploy/spec.md` with the added requirement for the
      threshold-aware review-clean gate that leaves tasks-complete and validation absolute.

## 8. Verification (maps to `proposal.md > Success criteria`)

- [x] 8.1 **Default-equivalence read-through** — substitute `T = low` into every edited verdict rule
      across all ten files and confirm each reproduces today's outcome for Critical, High, Medium,
      and Low.
- [x] 8.2 **`critical` read-through** — substitute `T = critical` and confirm a High-worst finding
      set yields `PASS` from the five `PASS/WARN/FAIL` surfaces, a "ready to archive" outcome from
      `/ptp:review` (the eighth reviewer, whose outcome is prose rather than a verdict token),
      `READY TO ARCHIVE`, `SAFE TO COMMIT`, and a non-refusing archive gate — all eight reviewers
      plus both gates — with the High still listed as reported-non-blocking.
- [x] 8.3 **Presence grep** — each of the ten verdict/gate files contains `review.minSeverity`, the
      `low < medium < high < critical` order, and an *actionable* qualifier on its verdict test. The
      **eight reviewer** surfaces additionally contain the below-threshold-still-reported sentence
      and a report-the-threshold instruction; the **two archive gates** instead state the resolved
      threshold in their interactive confirmation prompt, since they classify and list no findings
      of their own. `skills/ptp/SKILL.md` is checked per task 5.3's narrower criterion only.
- [x] 8.4 **Scope grep** — re-run task 6.1's negative check as a final gate.
- [x] 8.5 Run `npx -y openspec validate 0040_04_standalone-review-verdict-threshold --strict` and
      confirm it passes.
