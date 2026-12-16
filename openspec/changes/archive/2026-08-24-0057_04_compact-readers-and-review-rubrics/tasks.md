# Tasks — 0057_04_compact-readers-and-review-rubrics

## 1. Author the rubric once in `commands/review-plan.md`

- [x] 1.1 Replace the numbered rubric in step 3 of `commands/review-plan.md` with the exhaustive
  eight-condition block-list from `design.md`, keeping the file's six-step structure and step
  numbering intact; verify each condition is present individually (a single alternation count can be
  satisfied by eight lines all matching one alternative):
  `for p in "openspec validate" "capability mapping" "no .#### Scenario" "no implementing task" "agent-executable" "non-obvious" "artifacts disagree" "obsolete truth"; do grep -q "$p" commands/review-plan.md || echo "MISSING: $p"; done`
  prints nothing.
- [x] 1.2 Add the closed must-not-require list (fixed alternative count, `None`-filled sections,
  rationale in both proposal and design, effort justification, `TLDR.md` presence/consistency,
  restated happy/unhappy-path prose) to the same step; verify:
  `grep -c "must not require\|MUST NOT be required" commands/review-plan.md` returns ≥ 1 and
  `grep -c "Alternatives considered.*≥2\|at least two alternatives" commands/review-plan.md` returns 0.
- [x] 1.3 Restate the banned-manual-task check inside the "task is not agent-executable or
  verifiable" blocking condition, carrying the executor test, the narrow automated-test exception,
  the High severity, the finding shape, and the fix contract over verbatim from the current step 3
  item 5; verify: `grep -c "outside the reach of the agent" commands/review-plan.md` returns ≥ 1 and
  `grep -c "rubric item 5" commands/review-plan.md` returns 0.
- [x] 1.4 Replace step 3's `effort.md` and `TLDR.md` sanity items and step 2's `TLDR.md` load with
  the new input rule (load proposal/design/tasks/specs and `effort.md` line 1 only; never load
  `TLDR.md`; `brainstorm.md` only to adjudicate a disputed decision source; a non-resolving `Source`
  is not blocking); verify: the only surviving `TLDR` mentions in `commands/review-plan.md` are the
  legacy-tolerance ones added by task 1.6 — assert with
  `grep -n "TLDR" commands/review-plan.md | grep -v "legacy" | wc -l` printing `0` (every remaining
  `TLDR` line also carries the word `legacy`), and `grep -c "TLDR.*sanity" commands/review-plan.md`
  returning 0.
- [x] 1.5 Rewrite step 4's classification examples to the Critical/High/Medium/Low mapping in
  `design.md`, leaving step 5's PASS/WARN/FAIL arithmetic and the whole `review.minSeverity` block
  byte-identical; verify the pre-edit value is read from git rather than remembered:
  `test "$(grep -c "review.minSeverity" commands/review-plan.md)" = "$(git show HEAD:commands/review-plan.md | grep -c "review.minSeverity")"`
  exits 0, and `grep -c "PASS.*no \*\*actionable\*\* Critical or High" commands/review-plan.md`
  returns ≥ 1.
- [x] 1.6 Add the legacy-tolerance paragraph (a `TLDR.md`, a multi-line `effort.md`, or a `design.md`
  on mechanical work is never a finding; absent/malformed `effort.md` line 1 stays at most Medium and
  never blocks apply); verify: `grep -c "legacy" commands/review-plan.md` returns ≥ 1.

## 2. Sequence the lint ahead of the model pass

- [x] 2.1 Insert the ordered pass definition into `commands/review-plan.md` step 3 — validate, then
  the compactness lint defined by `0057_02_compact-artifact-contract-and-schema`, then exactly one
  model review pass returning all findings in one structured emission — and state that lint reports
  are classified by the same severity mapping and that an unavailable lint is a non-blocking note;
  verify: `grep -c "compactness lint" commands/review-plan.md` returns ≥ 1 and
  `grep -c "one structured" commands/review-plan.md` returns ≥ 1.
- [x] 2.2 Add the caller-side lint step to `commands/codex-review-plan.md` (run it alongside
  `openspec validate` in step 2 and inline its report as authoritative text in step 4's prompt),
  leaving the stdin invocation, the `-s read-only` sandbox rule, and the trailing `VERDICT:` line
  shape untouched; verify: `grep -c "compactness lint" commands/codex-review-plan.md` returns ≥ 1 and
  `test "$(grep -c "VERDICT: PASS" commands/codex-review-plan.md)" = "$(git show HEAD:commands/codex-review-plan.md | grep -c "VERDICT: PASS")"`
  exits 0.

## 3. Retarget the other artifact readers by reference

- [x] 3.1 Replace the audit-instruction bullets in `commands/codex-review-plan.md` step 4 that
  enumerate required `proposal.md` sections and cross-artifact prose checks with the eight blocking
  conditions and the must-not-require list, referencing `commands/review-plan.md` as the author, and
  drop `TLDR.md` from the step 1 artifact list; verify:
  `grep -c "Context, Goals, Non-goals, Alternatives considered" commands/codex-review-plan.md`
  returns 0 and `grep -c "TLDR" commands/codex-review-plan.md` returns 0.
- [x] 3.2 Update the single rubric-summary sentence in `commands/review-plan-loop.md` and
  `commands/review-plan-full.md` to name the block-list, the lint-then-one-pass ordering, and the
  banned-manual-task check, without restating the rubric; verify:
  `grep -c "TLDR" commands/review-plan-loop.md commands/review-plan-full.md` returns 0 for both and
  `grep -c "banned-manual-task check" commands/review-plan-loop.md commands/review-plan-full.md`
  returns ≥ 1 for both.
- [x] 3.3 Update `commands/codex-review-plan-loop.md` so its description of the per-iteration review
  pass points at the same rubric by reference; verify:
  `grep -c "review-plan.md" commands/codex-review-plan-loop.md` returns ≥ 1.
- [x] 3.4 Rewrite the `superpowers` / `artifact` and `codex` / `artifact` dispatch bullets of
  `skills/ptp-review-loop/SKILL.md` step (b) to name the block-list, the lint-first ordering, and the
  banned-manual-task check, and remove the `TLDR.md` sanity mention; verify:
  `grep -n "TLDR" skills/ptp-review-loop/SKILL.md | grep -vc "excluded\|fingerprint\|contract"`
  returns 0.
- [x] 3.5 Confirm the code-review exclusion of `TLDR.md`, `brainstorm.md`, and `effort.md` and the
  whole fingerprint/marker section of `skills/ptp-review-loop/SKILL.md` are untouched; verify:
  `git diff -- skills/ptp-review-loop/SKILL.md | grep -c "^[-+].*fingerprint\|^[-+].*gateState\|^[-+].*minSeverity\|^[-+].*rejected_findings"`
  returns 0.

## 4. Retarget the brainstorm rubric

- [x] 4.1 Replace the seven-row rubric table and the classification list in
  `skills/ptp-review-brainstorm/SKILL.md` with the semantic-sufficiency rubric and classification
  from the `review-brainstorm` spec delta (decision stated, materially available alternatives named,
  assumptions recorded, usable handoff, no internal contradiction, no coexisting obsolete truth), and
  delete the fixed ≥2-option and four-tradeoff-axes requirements; verify:
  `grep -c "≥2 real options\|four tradeoff axes" skills/ptp-review-brainstorm/SKILL.md` returns 0 and
  `grep -c "materially available" skills/ptp-review-brainstorm/SKILL.md` returns ≥ 1.
- [x] 4.2 Confirm the skill's severity-threshold block, its verdict rules, its no-`openspec validate`
  rule, its missing-brainstorm Critical, and its hard rules are unchanged; verify:
  `git diff -- skills/ptp-review-brainstorm/SKILL.md | grep -c "^[-+].*review.minSeverity\|^[-+].*openspec validate\|^[-+].*no brainstorm to review"`
  returns 0.
- [x] 4.3 Update the `superpowers` / `brainstorm` dispatch bullet of `skills/ptp-review-loop/SKILL.md`
  step (b) to summarise the new brainstorm rubric without re-authoring it; verify:
  `grep -c "four tradeoff axes" skills/ptp-review-loop/SKILL.md` returns 0.

## 5. Verify the whole slice

- [x] 5.1 Run `npx -y openspec validate 0057_04_compact-readers-and-review-rubrics --strict` and
  confirm it exits 0.
- [x] 5.2 Assert no reader still demands a retired pressure; verify:
  `grep -rn "Alternatives considered.*≥2\|at least two alternatives\|TLDR.md.*sanity\|second line is empty\|lines 3+ contain a non-empty justification" commands/review-plan.md commands/review-plan-loop.md commands/review-plan-full.md commands/codex-review-plan.md commands/codex-review-plan-loop.md skills/ptp-review-brainstorm/SKILL.md skills/ptp-review-loop/SKILL.md`
  returns no matches (exit status 1).
- [x] 5.3 Assert every preserved semantic is still present; verify:
  `grep -c "review.maxIterations" skills/ptp-review-loop/SKILL.md` returns ≥ 1,
  `grep -c "review.minSeverity" skills/ptp-review-loop/SKILL.md commands/review-plan.md commands/codex-review-plan.md skills/ptp-review-brainstorm/SKILL.md`
  returns ≥ 1 for each file, and
  `test "$(grep -c "BOTH_PHASES_DONE\|PHASE1_DONE_CODEX_SKIPPED" skills/ptp-review-loop/SKILL.md)" = "$(git show HEAD:skills/ptp-review-loop/SKILL.md | grep -c "BOTH_PHASES_DONE\|PHASE1_DONE_CODEX_SKIPPED")"`
  exits 0.
- [x] 5.4 Assert the `review-severity` requirement holds across the rewrite — the four-label
  vocabulary, the PASS/WARN/FAIL thresholds, and the below-threshold reporting obligations are
  independent of what the rubric requires, so none of them may move; verify:
  `git diff -- commands/review-plan.md commands/review-plan-loop.md commands/review-plan-full.md commands/codex-review-plan.md commands/codex-review-plan-loop.md skills/ptp-review-brainstorm/SKILL.md skills/ptp-review-loop/SKILL.md | grep -c "^[-+].*\(below the configured\|Severity order is\|actionable\*\* Critical\|resolved threshold\)"`
  returns 0.
