# Tasks — 0040_03_full-apply-review-agent-severity

Prerequisite: `0040_01_review-min-severity-config` and `0040_02_review-loop-severity-threshold` are
applied. Task 1 verifies this. All edits are prose/schema; there is no test suite to add to.

- [x] 1. **Verify the consumed contract is in place.** Read
      `skills/ptp-review-loop/SKILL.md`'s *Resolution* section and confirm it defines `MIN_SEVERITY` from
      `review.minSeverity` (domain `low|medium|high|critical`, default `low`, layered global-then-project
      forgiving reader, case-insensitive read canonicalized to lowercase). Confirm `commands/config.md`
      registers `review.minSeverity`. If either is missing, STOP and report that the dependency slices
      have not landed — do not re-implement them here.

- [x] 2. **Add the `MIN_SEVERITY` precondition to `agents/ptp-review.md`.** Insert one bullet
      immediately after the existing `MAX_ITERATIONS` bullet and before the `{ main, reviewer }` bullet,
      per `design.md` §3.1: resolve per the `ptp-review-loop` skill's *Resolution* section, once at the
      start of the run, held fixed, with **both phases sharing the same value** (explicitly contrasted
      with the per-phase `MAX_ITERATIONS` cap), never crashing or stopping over a config typo, default
      `low` = today's behavior, and a note that this is the same threshold the interactive
      `/ptp:review-full` path uses. Verify: the bullet names `review.minSeverity`, the four domain
      values, the default, and `ptp-review-loop` as the normative source.

- [x] 3. **Split the Phase 1 `Filter` bullet into the two-part filter.** Per `design.md` §3.2: keep the
      existing manual-check / tests-required sentence **verbatim** as part 1, then add part 2 — the
      severity partition on `Low < Medium < High < Critical`, in-scope iff at or above `MIN_SEVERITY`,
      below-threshold findings reported but never confirmed / fixed / added to the carry-over rejection
      list / counted toward convergence, absent-or-unrecognized severity treated as in scope (fail-safe),
      the bucket re-derived each iteration and never persisted. State that part 1 runs before part 2 and
      why. Verify: the original manual-check sentence is byte-identical in the diff, and part 2 states
      all five bucket properties plus the fail-safe direction.

- [x] 4. **Qualify the Phase 1 `Confirm`, `Fix`, and `Terminate` bullets to in-scope findings.** Per
      `design.md` §3.3 — `Confirm` acts on in-scope candidates, `Fix` edits confirmed in-scope findings
      only, `Terminate` reads "zero confirmed **in-scope** findings → Phase 1 DONE". Leave the cap half of
      `Terminate` (`MAX_ITERATIONS + 1`th iteration → `PHASE1_CAP`, do not start Phase 2) and the
      `Carry-over` and `Verify` bullets untouched. Verify: `PHASE1_CAP`, `PHASE2_CAP`, and
      `BOTH_PHASES_DONE` appear unchanged in the diff.

- [x] 5. **Apply the same partition to Phase 2.** Per `design.md` §3.4: add one sentence stating that the
      same two-part filter and in-scope qualification apply, with a **fresh** below-threshold bucket that
      does not carry over from Phase 1, and one sentence stating that a Codex reviewer's closed-book
      prompt still requests findings at every severity — the partition is applied by the agent to what the
      reviewer returns. Verify: the `codex exec -s read-only` invocation text, the flag-append reference,
      and the sandbox prohibitions are unchanged in the diff.

- [x] 6. **Update the agent's Return value and Hard rules sections.** Per `design.md` §3.5-3.6: the
      returned object becomes
      `{ terminalState, superpowersFixes, codexFixes, openFindings, minSeverity, notes }`; document
      `minSeverity` as the lowercase-canonical effective threshold emitted on every run; state explicitly
      that `openFindings` counts open **in-scope** findings and that the fix counts count confirmed
      in-scope fixes; document the `notes` requirement — a
      `Below threshold — not blocking convergence (minSeverity = …)` listing from each phase's last
      completed review pass, each entry carrying its severity label and an `(unconfirmed)` marker, and the
      literal word `None` when empty, **and** the composition rule that this listing and the existing
      `Codex phase skipped (mode=…)` note are additive — when both apply, `notes` carries both on separate
      lines, mode-skip line first, neither suppressing the other. Add the hard rule "never fix a
      below-threshold finding" and extend
      the existing `MAX_ITERATIONS` hard rule with the parallel `MIN_SEVERITY` sentence. Verify: the
      `terminalState` enum listing in this section is unchanged.

- [x] 7. **Cross-read against 0040_02 for parity.** Read the amended `agents/ptp-review.md` clause by
      clause against
      `openspec/changes/0040_02_review-loop-severity-threshold/design.md` §§2, 3, 4 (ordering only), 5 and
      confirm there is no behavioral difference in: the resolution algorithm and its forgiving-reader
      posture, the severity lattice, the fail-safe direction on unlabeled severities, the
      manual-check-before-partition ordering, and every one of the bucket-semantics rows. Fix any
      divergence found in `agents/ptp-review.md` only — never by editing 0040_02's files.

- [x] 8. **Declare `minSeverity` in `workflows/ptp-full-apply.js`'s `REVIEW_SCHEMA`.** Per `design.md`
      §4: add `minSeverity: { type: 'string' }` between `openFindings` and `notes`, with a short comment
      naming it as the effective threshold the review ran at and why it is a plain string rather than an
      enum (reporting-only; the load-bearing enum is `terminalState`). Do **not** add it to `required`.
      Verify: `required: ['terminalState']` is unchanged, the `terminalState` enum line is byte-identical,
      `APPLY_SCHEMA` is untouched, the `!== 'BOTH_PHASES_DONE'` gate is untouched, and
      `node --check workflows/ptp-full-apply.js` passes.

- [x] 9. **Surface `minSeverity` in `skills/ptp-full-apply/SKILL.md`'s terminal report.** Per `design.md`
      §5: add the story's `minSeverity` to the per-story outcome table's listed columns (item 2 under
      `## Terminal report`), rendering `low` when absent; extend the existing never-silent `notes` rule so
      a `Below threshold — not blocking convergence` listing is surfaced in that story's row alongside the
      Codex mode-skip line. Do not change the three-bucket membership definitions (item 1), the resume
      command (item 3), the archive recommendation (item 4), the `Resume` section, or any hard rule.
      Verify: items 1, 3, and 4 and the `Hard rules` section are unchanged in the diff.

- [x] 10. **Verification** (maps to `proposal.md > Success criteria`):
       - `npx -y openspec validate 0040_03_full-apply-review-agent-severity --strict` passes.
       - `node --check workflows/ptp-full-apply.js` passes.
       - `git diff --name-only` outside `openspec/changes/0040_03_.../` lists exactly three files:
         `agents/ptp-review.md`, `workflows/ptp-full-apply.js`, `skills/ptp-full-apply/SKILL.md`.
         In particular no `skills/ptp-review-loop/`, no `commands/*loop*.md`, no `commands/config.md`,
         no `skills/ptp-config/`, no standalone reviewer, and no archive gate.
       - `grep -n "minSeverity" agents/ptp-review.md workflows/ptp-full-apply.js skills/ptp-full-apply/SKILL.md`
         returns hits in all three files.
       - The manual-check drop is stated before the severity partition in `agents/ptp-review.md`.
       - Read-through of the remaining `Success criteria` that no grep can establish: the agent's
         `Return value` section documents `minSeverity` as the lowercase-canonical effective threshold
         emitted on every run, documents the `notes` below-threshold listing including its `None`
         rendering and its additive composition with the `Codex phase skipped (mode=…)` line, and states
         that `openFindings` counts open **in-scope** findings.
       - Read-through of `skills/ptp-full-apply/SKILL.md`: the per-story outcome table lists
         `minSeverity` with the absent-reads-as-`low` rendering, and the never-silent `notes` rule names
         the below-threshold listing alongside the mode-skip line.
       - The clause-by-clause parity read of task 7 is recorded as done, with any divergence it found
         fixed in `agents/ptp-review.md` only.
