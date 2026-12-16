## 1. Command and skill

- [x] 1.1 `commands/full.md`: parse and strip `scout:on|off` beside `fast:`/`parallel:`, citing `scout-prestep.md` § *The scout gate*; pass `scout` to `ptp-full`; description names the brainstorm phase. [prose-exempt: `/ptp:full` outer session]; verify: grep finds `scout:on|off` and `The scout gate` in the file.
- [x] 1.2 `skills/ptp-full/SKILL.md` Purpose and Inputs: three phases, three gates; optional `scout` input row (absent resolves `brainstorm.scout`, never STOP). [prose-exempt: `ptp-full` runners]; verify: grep finds a `| \`scout\` |` row.
- [x] 1.3 Same file: add `## Phase 0 — brainstorm` above Phase A, per design D1, D2, D5 and D8. `/ptp:full` only, never `/ptp:full-plan`. [prose-exempt: `ptp-full` runners]; verify: grep finds the heading, `ptp-brainstorm-full`, and `family-default-target.md`.
- [x] 1.4 Same file: add the brainstorm-convergence gate after Phase 0, per design D6, with all six terminal-state literals verbatim. [prose-exempt: `ptp-full` runners]; verify: grep finds `Brainstorm-convergence gate` and `PHASE 2 ARTIFACT BUDGET EXCEEDED` inside the Phase 0 section.
- [x] 1.5 Same file, Phase A step 1: hand Phase 0's change id and re-append a given `scout:` token (design D3, D4); leave step 0 byte-identical. [prose-exempt: `ptp-full` runners]; verify: `git diff -U0 skills/ptp-full/SKILL.md` shows no hunk inside step 0.
- [x] 1.6 Same file: Terminal report gets a Phase 0 section and a brainstorm-convergence STOP bullet, citing `review-tally-table.md`; Hard rules gain gate and `scout:` rules. [prose-exempt: `ptp-full` runners]; verify: grep finds `Review tally: unknown` and `/ptp:review-brainstorm-full <id>`.
- [x] 1.7 `skills/ptp-backlog-run/references/the-write-protocol.md`: drop "three declared inputs"; note `scout` is unsupplied, so `ptp-full` resolves it. [prose-exempt: `ptp-backlog-run` runners]; verify: grep for `three declared inputs` returns nothing.

## 2. Docs and release

- [x] 2.1 `README.md`: add `/ptp:full` to the `scout:` row; name Phase 0 in the `/ptp:full` row; add a `0.22.0` changelog row above `0.21.0`. [prose-exempt: README readers]; verify: grep finds `**0.22.0**` once.
- [x] 2.2 `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`: `0.21.0` → `0.22.0`. [prose-exempt: plugin loader]; verify: `node -e` parses both files and asserts `0.22.0`.

## 3. Verification

- [x] 3.1 Verifies all files above: `npx -y openspec validate 0086_01_add-brainstorm-phase-to-full --strict` passes; `node scripts/check-prompt-budgets.js` names neither `commands/full.md` nor `skills/ptp-full`; `node scripts/ptp-compact-lint.js --workspace . --change 0086_01_add-brainstorm-phase-to-full --assume-contract=ptp-compact` reports no budget overrun.
