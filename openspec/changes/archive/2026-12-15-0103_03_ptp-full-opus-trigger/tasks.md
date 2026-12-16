## 1. Reference file

- [x] 1.1 Create `skills/ptp-full/references/opus-recut.md`: the `> Loaded from skills/ptp-full/SKILL.md when:` line 1 and `## The opus trigger`, then `design.md` parts 1-3 (when, offered, declines in order); verify: `head -1` starts with `> Loaded from skills/ptp-full/SKILL.md when:`, and `grep -c` finds `opus.xhigh`, `depth 2` and `more than 30` at least once each. [prose-exempt: ptp-full readers]
- [x] 1.2 Append `design.md` parts 4-5, then its `## Failure` and `## Invariants` sections, to that file, naming the input exactly as `commands/plan-multiple.md` does; verify: `grep -ci "opus re-cut" commands/plan-multiple.md` prints at least 1, and the reference contains `opusGrowth`, `openspec/brainstorms/` and `last-write time`. [prose-exempt: ptp-full readers]

## 2. SKILL.md pointers

- [x] 2.1 `skills/ptp-full/SKILL.md`: add the `:108` sentence and turn "two/Two triggers" into "three/Three triggers" at `:124-125`, copy per `design.md`; verify: `grep -ci "two triggers"` prints 0 and `grep -c "opus trigger's one pass"` prints 1. [prose-exempt: ptp-full readers]
- [x] 2.2 Insert the **Opus trigger** bullet after the budget trigger bullet (`:132-136`), copy per `design.md`; verify: `grep -c "Opus trigger — always on, optional"` prints 1. [prose-exempt: ptp-full readers]
- [x] 2.3 Add the re-cut STOP (`:144`), recursion-safety (`:179`), depth cap (`:190-195`), growth cap (`:211`) and guard (`:212-214`) sentences, copy per `design.md`; verify: `grep -c` prints 1 each for `no-op instead`, `declines instead`, `adds no depth`, `left out of`, `recommends nothing`. [prose-exempt: ptp-full readers]
- [x] 2.4 Add the hard rule after the `review.autoRecutOnBudgetExceeded` hard rule (`:310`), copy per `design.md`; verify: `grep -c "An opus attempt that changes nothing never stops a run"` prints 1 and `grep -c "references/opus-recut.md"` prints at least 3. [prose-exempt: ptp-full readers]

## 3. Verification

- [x] 3.1 Run the static checks (this change is `RED`; run no test suite): `npx -y openspec validate 0103_03_ptp-full-opus-trigger --strict` passes; `node scripts/check-prompt-budgets.js` prints only the 8 baseline `backlog-add-multiple`/`backlog-draft-to-ready` violations; a `node -e` using its `wordCount`/`splitFrontmatter` exports prints at most 8300 for `skills/ptp-full/SKILL.md`.
- [x] 3.2 `git diff -U0 HEAD -- skills/ptp-full/SKILL.md` shows no hunk in lines 1-4; the `## Terminal report` through `## Model/effort posture` slice of `git show HEAD:skills/ptp-full/SKILL.md` equals the working file's (an empty `diff`).
