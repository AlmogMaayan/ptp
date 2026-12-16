## 1. Delta re-base

- [x] 1.1 Re-base this change's `specs/ptp-prompt-draft/spec.md` MODIFIED block onto the requirement text 0101_02 left (its delta, or the archived spec), per design.md § Deltas; verify: a `node -e` check finds every sentence of 0101_02's block in ours, and `openspec validate --strict` passes. [prose-exempt: ptp-prompt-draft spec archive]

## 2. Listing script

- [x] 2.1 `scripts/ptp-learn.js` self-test, failing first: `list-project-first`, `list-shared-id-project-wins`, `list-same-file-shared`, `list-silent` (missing files, `off`, `learn-only`, zero lessons), `list-no-insight-skipped`, `list-crlf`, `list-unreadable-warns`, `list-mode-rules`; plus `list-usage-combined` (with another operation or `--self-test`, exit 2), which already passes; verify: `node scripts/ptp-learn.js --self-test` fails on exactly the first eight.
- [x] 2.2 Implement `parseLessons(text)` per design.md § Contracts and the `--list-insights` flag per `specs/ptp-learn/spec.md`, printing the design's block; remove the `usage-reserved-operation` case; verify: `node scripts/ptp-learn.js --self-test` passes every 2.1 case, and `grep -c "LESSON_HEADING_RE =" scripts/ptp-learn.js` prints 1.

## 3. Part (j)

- [x] 3.1 Create `skills/ptp-run-at-model/references/learnings-readback.md`: header, entry line shape, the four shared rules, both mode rules, both-branch carriage, supplier rules, byte-identical absence; add self-test case `readback-rules-in-reference` per design.md § Block shape; verify: `node scripts/ptp-learn.js --self-test` passes `readback-rules-in-reference`.
- [x] 3.2 `skills/ptp-run-at-model/SKILL.md`: add part (j) after (i), pointing at the reference; in `behavior-tests.md` add ordered `(i)`, `(j)`, foreground sentence, plus reference requires `Learned insights —` and `follow the project insight`; verify: `node scripts/ptp-skill-behavior-tests.js` passes. [prose-exempt: ptp-run-at-model main runs]

## 4. Owner and callers

- [x] 4.1 `skills/ptp-learn/SKILL.md`: add `## Read-back` naming the two modes, the operation, the caller list, the excluded runs and the `learned insights omitted: <reason>` line; verify: `grep -c "learned insights omitted" skills/ptp-learn/SKILL.md` prints at least 1. [prose-exempt: ptp-learn readers]
- [x] 4.2 `skills/ptp-prompt-draft/SKILL.md` *Run at model*, on the post-0101_02 text: the outer session runs the listing every turn, first-request fallback included, and passes non-empty output as part (j); verify: `grep -c "part (j)" skills/ptp-prompt-draft/SKILL.md` prints at least 1. [prose-exempt: prompt outer session]
- [x] 4.3 `commands/brainstorm.md` and `commands/brainstorm-only.md`: one outer-session read-back paragraph beside the scout gate: the listing runs after the branch guard (in `brainstorm.md`, also after step 1) and right before the `ptp-run-at-model` call; verify: `grep -c "part (j)"` prints at least 1 per file. [prose-exempt: brainstorm outer session]
- [x] 4.4 `skills/ptp-brainstorm-full/SKILL.md`: Phase A carries part (j), Phase B none; add a `behavior-tests.md` requires for that sentence; verify: `node scripts/ptp-skill-behavior-tests.js` passes. [prose-exempt: brainstorm-full outer session]
- [x] 4.5 `commands/brainstorm-decompose.md` beat 3: the outer session runs the listing once; each member prompt carries the block as part (j) under both `roles.main`; beat 2 gets none; verify: `grep -c "part (j)" commands/brainstorm-decompose.md` prints at least 2. [prose-exempt: decompose outer session]

## 5. Release

- [x] 5.1 `README.md`: read-back text beside the existing learnings text; bump both manifests to the next minor version after the one current at apply time; add its changelog row above the top row, tagged `0101_04`; verify: `node -e` asserts both versions are equal, and `grep -c "0101_04" README.md` prints at least 1.

## 6. Verification

- [x] 6.1 `npx -y openspec validate 0101_04_learnings-read-back --strict` passes; `node scripts/ptp-test.js 0101_04_learnings-read-back` passes except violations `check-prompt-budgets.js` already reported before this change; none names a file this change edited.
