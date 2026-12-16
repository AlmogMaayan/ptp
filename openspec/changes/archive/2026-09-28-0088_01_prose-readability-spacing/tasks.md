## 1. Contract rewording

- [x] 1.1 `skills/ptp-artifact-contract/SKILL.md` §4 opening sentence: add `prompt.md` to the file list and name every change-agnostic `openspec/brainstorms/*.md`, per the MODIFIED requirement's scope. [prose-exempt: every ptp writer]; verify: `sed -n '/^## 4\./,/^3\./p' skills/ptp-artifact-contract/SKILL.md` prints both `prompt.md` and `openspec/brainstorms/*.md`.
- [x] 1.2 Same file, §4 rule 3: replace its heading and body with "Blank line between sentences" plus the MODIFIED requirement's part 3 (qualifier grouping, no hard-wrapped sentence). [prose-exempt: every ptp writer]; verify: in that file, `grep -cE "every prose line|every two lines of prose"` prints 0 and `grep -c "Blank line between sentences"` prints 1.

## 2. Writer pointers

Pointer P, verbatim: `Prose in every markdown artifact this step writes follows skills/ptp-artifact-contract/SKILL.md §4 "Prose readability".`

- [x] 2.1 `skills/ptp-brainstorming/SKILL.md` `## Output — one capsule`: add P after the "Impact or flow context" line. [prose-exempt: brainstorm writers]; verify: `node scripts/ptp-skill-behavior-tests.js` exits 0 and the body after the frontmatter counts fewer than 500 words (`awk` past the second `---`, then `wc -w`).
- [x] 2.2 Add P as its own paragraph: end of `skills/ptp-writing-plans/SKILL.md` `## Shape`; `skills/ptp-analyze/SKILL.md` `## Write the analysis doc`, before `**Schema`; `skills/ptp-prompt-write/SKILL.md` right after the `prompt.md` shape fence. [prose-exempt: plan, analysis and prompt writers]; verify: `grep -lF` of P over the three files lists all three.
- [x] 2.3 Append P to: `commands/brainstorm.md` step 7 and `commands/brainstorm-only.md` step 6, after the path-surfacing sentence; `skills/ptp-brainstorm-full/SKILL.md` Phase A item 5, after "rather than appending to it."; `commands/plan.md` step 3's lead paragraph. [prose-exempt: superpowers-arm writers]; verify: `grep -lF` of P over the four files lists all four.

## 3. Release

- [x] 3.1 `README.md` `## Changelog`: add one `0.23.0` row directly above `0.22.2` per the plugin-docs ADDED requirement, tagged `0088_01`. [prose-exempt: README readers]; verify: `grep -c '\*\*0.23.0\*\*' README.md` prints 1 and that row's line number is one less than the `0.22.2` row's.
- [x] 3.2 `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`: `0.22.2` → `0.23.0`, nothing else. [prose-exempt: plugin loader]; verify: `node -e` parses both files and asserts `.version` and `.plugins[0].version` equal `0.23.0`.

## 4. Verification

- [x] 4.1 Verifies 2.1-2.3: `grep -rlF` of P over `skills commands` lists exactly the eight files named above. verify: the sorted list equals those eight paths.
- [x] 4.2 Verifies all files above: `node scripts/ptp-test.js 0088_01_prose-readability-spacing` passes every step except `prompt-budgets`, whose output stays the 8 pre-existing `backlog-add-multiple` / `backlog-draft-to-ready` violations; `npx -y openspec validate 0088_01_prose-readability-spacing --strict` passes.
