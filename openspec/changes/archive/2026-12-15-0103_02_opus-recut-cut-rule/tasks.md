## 1. Cut rule in beat 2

- [x] 1.1 Copy `commands/plan-multiple.md` to the scratchpad as `plan-multiple.before.md` before any edit, so 1.4 can prove the edit stayed inside steps 2 and 3; verify: `git diff --no-index --stat <scratchpad>/plan-multiple.before.md commands/plan-multiple.md` prints nothing.

- [x] 1.2 Step 2 of `commands/plan-multiple.md` (opus re-cut requirement, decompose half): insert this paragraph, 3-space indented and blank-line separated, after the paragraph starting `A good decomposition:`; verify: `grep -n "^   \*\*Opus re-cut input only.\*\*" commands/plan-multiple.md` prints one line, between the `2. **Decompose` and `3. **Decide` lines. [prose-exempt: plan-multiple beat-2 run]

  ```
     **Opus re-cut input only.** When the opus re-cut input is present, three more rules bind this step. Every checkbox in the parent's `tasks.md` and every `### Requirement:` block in its spec deltas goes to exactly one slice. That slice's scope carries their content and every parent-plan constraint on them — scope limits, `design.md` decisions, dependencies — so its planner covers them. Each slice's rating is predicted by applying the unchanged `commands/effort.md` apply rubric to what its scope carries. The prediction feeds only step 3: it never sets a slice's model, which comes only from the `effort.md` its own `/ptp:plan` writes.
  ```

- [x] 1.3 Step 3 of `commands/plan-multiple.md` (opus re-cut requirement, decide half): replace its two bullets (`- If the work genuinely factors` through `see *Beat 2's return* below.)`) with these three; verify: `grep -c "^   - \*\*Opus re-cut rule\*\*" commands/plan-multiple.md` prints 1 and `grep -c "reports that no split was needed" commands/plan-multiple.md` prints 0. [prose-exempt: plan-multiple beat-2 run]

  ```
     - If the work genuinely factors into **≥ 2** independently-shippable slices, and the opus re-cut rule below holds whenever that input is present → continue to step 4, then return the `PLAN-MULTIPLE-SLICES` list.
     - If it is really one unit, or the opus re-cut rule fails → **fall back**: return `PLAN-MULTIPLE-FALLBACK` with the original id/request as its single payload line (in container mode, the container id itself, which `/ptp:plan` then plans as the epic's next story per §4c) and **stop beat 2 there — do not run step 4**. Do not create artificial slices. (*Beat 2's return* below says what the outer session does with each return.)
     - **Opus re-cut rule** — applied only when the opus re-cut input is present. Split only when all four hold: (1) the work is two or more independently-shippable units; (2) no slice would declare a `RED` build state; (3) the slices predicted `haiku` or `sonnet` hold at least half of the parent's checkboxes; (4) at most one slice is predicted `opus`, and only by a subject row of `commands/effort.md`'s rubric (concurrency, security, migration, novel architecture, cross-app coordination), never by size alone. Anything else falls back. A parent with no checkbox cannot meet (3), so it falls back.
  ```

- [x] 1.4 Isolation check for `commands/plan-multiple.md`: diff it against the 1.1 snapshot; verify: every hunk header from `git diff --no-index -U0 <scratchpad>/plan-multiple.before.md commands/plan-multiple.md` starts after the `2. **Decompose` line and ends before the `4. **Create the epic container` line of the edited file.

## 2. Verification

- [x] 2.1 Verify `commands/plan-multiple.md` and this change: `npx -y openspec validate 0103_02_opus-recut-cut-rule --strict` passes; `node scripts/check-prompt-budgets.js` prints the 8 baseline `backlog-add-multiple`/`backlog-draft-to-ready` violations and names no `plan-multiple` finding; `node scripts/ptp-compact-lint.js --workspace . --change 0103_02_opus-recut-cut-rule --assume-contract=ptp-compact` reports no keyed-budget overrun.
