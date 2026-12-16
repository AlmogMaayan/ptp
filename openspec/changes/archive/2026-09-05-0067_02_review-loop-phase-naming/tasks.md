> Dependency prerequisite: this slice states the reviewer-input dispatch-naming rule that
> `0067_03_review-fix-dispatch-codex` and `0067_05_single-pass-role-resolution` reference; land it first.

## 1. State the rule in ptp-review-loop

- [x] 1.1 In `skills/ptp-review-loop/SKILL.md`, rewrite the `reviewer` input row (line 56) per the `review-loop` spec delta: the value is the review dispatch running the pass (`ptp`=in-session, `codex`=`codex exec`), not the main phase, derived from `{ main, reviewer }`; verify: `grep -n "names the main phase" skills/ptp-review-loop/SKILL.md` returns no match [prose-exempt: callers of the reviewer input]
- [x] 1.2 In `skills/ptp-review-loop/SKILL.md` step (b) (line 477), re-point the dispatch prose to call `reviewer` the dispatch running the pass per `## Inputs`, not a phase; verify: `grep -n "review dispatch" skills/ptp-review-loop/SKILL.md` matches step (b) and the input row [prose-exempt: an agent following step (b) dispatch]

## 2. Re-point the orchestrators and the review agent to the rule

- [x] 2.1 In `commands/review-full.md` and `commands/review-plan-full.md`, replace `<the main phase>`/`<the reviewer phase>` in the `reviewer =` bullets with the agent-playing-the-role dispatch and cite `ptp-review-loop` **## Inputs** once per file; verify: `grep -rn "the main phase\|the reviewer phase" commands/review-full.md commands/review-plan-full.md` shows no match in a `reviewer =` bullet [prose-exempt: readers of the review-full inputs]
- [x] 2.2 Make the identical edit in `skills/ptp-review-brainstorm-full/SKILL.md` and `skills/ptp-review-prd-full/SKILL.md`; verify: `grep -rn "the main phase\|the reviewer phase" skills/ptp-review-brainstorm-full/SKILL.md skills/ptp-review-prd-full/SKILL.md` shows no match in a `reviewer =` bullet [prose-exempt: agents driving the brainstorm/prd -full loops]
- [x] 2.3 In `agents/ptp-review.md`, add one Task-section sentence citing `skills/ptp-review-loop/SKILL.md` **## Inputs** for the per-phase dispatch naming; verify: `grep -n "SKILL.md.*## Inputs" agents/ptp-review.md` matches the new reference (no line pairs `SKILL.md` with `## Inputs` before this edit) [prose-exempt: the workflow spawning ptp-review]

## 3. Verify

- [x] 3.1 Confirm the change validates and the contradiction is gone; verify: `npx -y openspec validate 0067_02_review-loop-phase-naming --strict` exits 0 and `grep -rn "names the main phase" skills/ptp-review-loop/SKILL.md` returns no match
