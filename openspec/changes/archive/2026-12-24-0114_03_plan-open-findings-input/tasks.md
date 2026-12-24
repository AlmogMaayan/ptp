`PM` is `commands/plan-multiple.md`.  `PL` is `commands/plan.md`.  `COUNT <text> <file>` is what `grep -ci` prints.  `design.md` has the report lines and rules.  The text that 1 and 2 add enters a prompt or report only with a non-empty list.

## 1. `/ptp:plan`

- [x] 1.1 In `PL` *Inputs*, add an "Open review findings input" paragraph: optional, caller-supplied beside the request, never parsed from text, scanned for tokens, scored or saved; empty means absent; verify: `COUNT "open review findings input" PL` is 1 or more. [prose-exempt: planning runs]
- [x] 1.2 In `PL`'s "Run steps 2–6" paragraph, make the run's prompt carry the whole list unchanged in both `main` directions; verify: `COUNT "open review findings" PL` is 2 or more. [prose-exempt: outer session]
- [x] 1.3 In `PL` step 2, before (b), check every finding that touches the change or that its scope names, then reject it or fix it in the story's `brainstorm.md` if present, (b) and step 3's artifacts, with `design.md`'s container, `brainstorm-run` and no-mention rules; verify: `COUNT "open review findings" PL` is 3 or more. [prose-exempt: planning runs]
- [x] 1.4 In `PL` step 6, add the four `finding <n>:` lines to the normal and `NEEDS SPLIT` reports; verify: `grep -c "finding <n>:" commands/plan.md` is 4 or more. [prose-exempt: planning runs]

## 2. `/ptp:plan-multiple`

- [x] 2.1 In `PM` *Inputs*, add the "Open review findings input" paragraph with 1.1's rules, for all three modes; verify: `COUNT "open review findings input" PM` is 1 or more. [prose-exempt: outer session]
- [x] 2.2 In `PM`'s beat-2 prompt notes, carry the list and add `design.md`'s placing rule, saying it adds no line to the return; verify: `COUNT "open review findings" PM` is 2 or more. [prose-exempt: beat-2 runs]
- [x] 2.3 In `PM`'s fallback section, pass the list as an explicit input beside the one-line payload, and let step 6 alone decide the `/ptp:apply` line; verify: `COUNT "open review findings" PM` is 3 or more. [prose-exempt: outer session]
- [x] 2.4 In `PM` step 5d, add the whole list and the duty to settle and report it to the member prompt; verify: `COUNT "open review findings" PM` is 4 or more. [prose-exempt: members]
- [x] 2.5 In `PM` step 6, make the list a report input, list each finding with every slice's result (the opus fallback report too), and offer no `/ptp:apply` while the spec counts one open; verify: `COUNT "open review findings" PM` is 5 or more. [prose-exempt: outer session]

## 3. Release and verification

- [x] 3.1 Bump the patch version in both `.claude-plugin/` manifests, and add a matching `README.md` changelog row tagged `(0114_03)`; verify: `node scripts/check-version-consistency.js` exits 0 and `grep -c "(0114_03)" README.md` is 1 or more. [prose-exempt: installers]
- [x] 3.2 Run `node scripts/check-prompt-budgets.js`, `node scripts/ptp-test.js 0114_03_plan-open-findings-input` and `npx -y openspec validate 0114_03_plan-open-findings-input --strict`; verify: all exit 0.
