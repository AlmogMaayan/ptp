`count <file> "<p>"` means, from the repo root: `node -e "const t=require('fs').readFileSync(process.argv[1],'utf8').replace(/\s+/g,' ');console.log(t.split(process.argv[2]).length-1)" <file> "<p>"`.  `LOOP` is `skills/ptp-review-loop`.

## 1. Failing assertions first

- [x] 1.1 Add to the json fence of `LOOP/behavior-tests.md`: requires `references/prompt-kind\.md`; forbids `all three\s+loop kinds`; forbids `Every\*\* kind writes one`; and, with `"file": "references/prompt-kind.md"`, requires `names no rubric of its own`, `in place of the write-capable call` and `Write no marker and no other file`; verify: `node scripts/ptp-skill-behavior-tests.js` exits non-zero and names the new ids.

## 2. The prompt kind

- [x] 2.1 Create `LOOP/references/prompt-kind.md` with the text in `design.md` § *The reference file*; verify: `count` on it prints 1 for each of `names no rubric of its own` and `Write no marker and no other file`, and 0 for `change-id>`. [prose-exempt: loop]
- [x] 2.2 In `LOOP/SKILL.md`, add the file to `## Section index`, add `prompt` to the `kind` input row, scope the `change-id` row to the other kinds, add a `kind=prompt` precondition bullet, and add a `promptText` row to the state table, each pointing to the file; verify: `count LOOP/SKILL.md "references/prompt-kind.md"` prints 3 or more. [prose-exempt: loop]
- [x] 2.3 In steps (b), (g1), (g2) and (h) of `LOOP/SKILL.md`, add one short `prompt` entry each, pointing to the file, one per reviewer in step (b); add `prompt` where step (h) says `kind = code` measures nothing; verify: `count LOOP/SKILL.md "/ \`prompt\` —"` prints 2. [prose-exempt: loop]
- [x] 2.4 Add a `kind=prompt` section to `LOOP/references/stable-finding-key.md` with the key the spec delta defines; verify: `count` on it prints 1 or more for each of `<prompt text>` and `<no heading>`. [prose-exempt: loop]

## 3. Kind lists

- [x] 3.1 In `LOOP/SKILL.md`, limit every "every kind" marker statement to `brainstorm`, `artifact` and `code` (the marker section, both terminal-state marker writes, the hard rules); verify: `count` on it prints 0 for each of `**Every** kind writes one`, `For **every** kind`, `For every kind the marker`, `for every kind** (` and `apply to every kind`. [prose-exempt: loop]
- [x] 3.2 In `LOOP/SKILL.md`, correct the fix-dispatch section (`prompt` is always `inline`; its Codex fix is read-only), the tally return, the stable-key list, both next-command and cap-statement items, and the `openspec validate` hard rule; verify: `node scripts/check-prompt-budgets.js` exits 0. [prose-exempt: loop]
- [x] 3.3 In `LOOP/references/`, add `prompt` to the kind statements of `bounded-review.md` (measures nothing), `final-pass-fix-check.md` (`N/A` verify) and `review-cycle-tally.md` (tally return); make the `review-tally-table.md` caption name `prompt` for a `kind = prompt` run; verify: `grep -lF "kind = prompt" LOOP/references/*.md` lists all four files, and `grep -rF "all three loop kinds" LOOP` prints nothing. [prose-exempt: loop]
- [x] 3.4 In `skills/ptp-codex-mode/SKILL.md`, add `prompt` → `prompt` to both review-kind maps; verify: `count skills/ptp-codex-mode/SKILL.md "\`prompt\` → \`prompt\`"` prints 2. [prose-exempt: Codex callers]
- [x] 3.5 In `commands/effort.md` add a `**Prompt findings**` note: the fix rubric's four signals score one passed text, one surface, no selector, no validate step; in its `roles.main=codex` branch, source a `kind = prompt` fix from the `prompt` family; verify: `count` on it prints 1 for each of `**Prompt findings**` and `kind = prompt`. [prose-exempt: fix mode]

## 4. Release

- [x] 4.1 Set `version` to `0.52.1` in both `.claude-plugin/` manifests, and add a `0.52.1` README changelog row tagged `(0112_01)` above the `0.52.0` row; verify: `node scripts/check-version-consistency.js` exits 0. [prose-exempt: installers]

## 5. Verification

- [x] 5.1 Check the scope; verify: `git status --porcelain` lists no path outside `LOOP`, `skills/ptp-codex-mode/SKILL.md`, `commands/effort.md`, `.claude-plugin/`, `README.md` and `openspec/`.
- [x] 5.2 Run `node scripts/ptp-test.js 0112_01_review-loop-prompt-kind` and `npx -y openspec validate 0112_01_review-loop-prompt-kind --strict`; verify: both exit 0.
