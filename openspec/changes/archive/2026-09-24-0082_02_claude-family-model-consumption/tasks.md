# Tasks — `0082_02_claude-family-model-consumption`

Prose edits only.  "Cite the rule" means: name the site's family and cite `references/family-default-target.md`, keeping `opus.high` only as the built-in default.

## 1. The rule

- [x] 1.1 Create `skills/ptp-run-at-model/references/family-default-target.md` per design *Where the rule lives* and *Resolution*; verify: `rg -n "models\.<family>|opus\.high|main=codex" skills/ptp-run-at-model/references/family-default-target.md` hits each. `[prose-exempt: family-command outer sessions]`
- [x] 1.2 In `skills/ptp-run-at-model/SKILL.md`, split the family commands into their own table row citing the reference, and reword the carve-out per design; verify: `node scripts/check-prompt-budgets.js` names no `ptp-run-at-model` violation. `[prose-exempt: ptp-run-at-model readers]`

## 2. Consuming sites

- [x] 2.1 Cite the rule in `skills/ptp-analyze/SKILL.md` (L10, L36, L51); verify: `rg -n "family-default-target" skills/ptp-analyze/SKILL.md` hits three lines. `[prose-exempt: /ptp:analyze outer session]`
- [x] 2.2 Cite the rule in `skills/ptp-prompt-draft/SKILL.md` (L42, L84, L105), `skills/ptp-prompt-write/SKILL.md` (L23, L94), `skills/ptp-prompt-write-to-backlog/SKILL.md` (L26); verify: `rg -c "family-default-target"` over the three files is non-zero for each. `[prose-exempt: prompt-family outer sessions]`
- [x] 2.3 Cite the rule in `commands/brainstorm.md` (L14, L32, L42, L53) and `commands/brainstorm-only.md` (L23, L26, L27, L31); verify: `rg -n "at \`opus\.high\`|foreground \`opus\`" commands/brainstorm.md commands/brainstorm-only.md` is empty and `rg -c "family-default-target"` is non-zero for each. `[prose-exempt: brainstorm outer sessions]`
- [x] 2.4 Cite the rule in `skills/ptp-brainstorm-full/SKILL.md` (L31, L33), `skills/ptp-review-brainstorm/SKILL.md` (L10), `skills/ptp-review-brainstorm-full/SKILL.md` (L34), `commands/brainstorm-decompose.md` (L155, the beat-3 member target); verify: `rg -c "family-default-target"` is non-zero for each. `[prose-exempt: brainstorm-family runs]`
- [x] 2.5 Cite the rule in `commands/review-plan.md` (L16, L45, L49, L52) and `commands/review-plan-full.md` (L30, L34, L37), and the Phase A member target in `skills/ptp-full/SKILL.md` (L79); verify: `rg -n "at \`opus\.high\`|foreground \`opus\`" commands/review-plan.md commands/review-plan-full.md` is empty and `rg -c "family-default-target"` is non-zero for each of the three files. `[prose-exempt: plan-review outer sessions]`
- [x] 2.6 Cite the rule in `commands/review.md` (L9, L38, L43, L44) and `commands/review-full.md` (L28, L32, L35); verify: `rg -n "at \`opus\.high\`|foreground \`opus\`" commands/review.md commands/review-full.md` is empty and `rg -c "family-default-target"` is non-zero for each. `[prose-exempt: apply-review outer sessions]`
- [x] 2.7 In `skills/ptp-review-loop/SKILL.md` L18, give `/ptp:review-loop` and `/ptp:review-plan-loop` their family targets and keep the three `codex-review*-loop` commands at `opus.high`, without growing the body; verify: `node scripts/check-prompt-budgets.js` names no `ptp-review-loop` violation. `[prose-exempt: review-loop callers]`

## 3. Full-apply review target

- [x] 3.1 In `skills/ptp-full-apply/SKILL.md` step 2 and the L186 bullet, add the `models.apply-review` rule per the `full-apply-review-target` delta, scoping the `main=claude` byte-identical claim to the Codex fields; in `skills/ptp-full/SKILL.md` step 1 and L242, cite it, scoping L184's same claim; verify: `rg -n "models\.apply-review"` hits both files and `git diff --quiet workflows/ptp-full-apply.js` exits 0. `[prose-exempt: full-apply launchers]`
- [x] 3.2 Reword the floor-only claims at `skills/ptp-full-apply/SKILL.md` L63, `skills/ptp-full/SKILL.md` L32 and L225, `skills/ptp-run-at-model/SKILL.md` L133, and `README.md` L175 to name the entry; verify: `rg -n "models\.apply-review"` hits each of those passages. `[prose-exempt: full-apply launchers]`

## 4. Release

- [x] 4.0 In `skills/ptp-config/SKILL.md`, stop the "no command reads these keys yet" note covering `models.*` and cite `references/family-default-target.md` for them, per the `run-at-model` delta; in `README.md`, drop "not yet consumed" from the five `models.*` rows; verify: `rg -n "family-default-target" skills/ptp-config/SKILL.md` hits and `rg -n "models\.[a-z-]+.*not yet consumed" README.md` is empty. `[prose-exempt: /ptp:config editor and README readers]`
- [x] 4.1 Set both `version` fields in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` to `0.18.0` (idempotent with siblings), and add or extend the `0.18.0` README changelog row with this slice; verify: `rg -n '"version": "0.18.0"' .claude-plugin/` shows both and `rg -n "0\.18\.0.*models\.<family>|models\.apply-review" README.md` hits. `[prose-exempt: README and manifest readers]`

## 5. Verification

- [x] 5.1 Verifies tasks 1–4: `npx -y openspec validate 0082_02_claude-family-model-consumption --strict` passes; `node scripts/ptp-compact-lint.js --workspace <root> --change 0082_02_claude-family-model-consumption --assume-contract=ptp-compact` reports no keyed-budget overrun; `node scripts/check-prompt-budgets.js` reports no violation beyond the nine present before this change.
