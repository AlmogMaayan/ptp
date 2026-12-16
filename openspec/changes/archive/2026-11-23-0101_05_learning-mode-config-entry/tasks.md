## 1. Config editor

- [x] 1.1 `skills/ptp-config/SKILL.md` registry: append entry 34 after `epic-id-generator` — key and jsonPath `learning-mode`, label "Learning mode", kind `enum`, values `off` (default; records nothing, reads nothing back), `learn-only`, `learn-and-suggest`, `learn-and-use` with one-line descriptions, `default: "off"`; verify: `grep -c 'key:      "learning-mode"' skills/ptp-config/SKILL.md` prints 1. [prose-exempt: /ptp:config editor runs]
- [x] 1.2 Same file: the parameter-menu line says `thirty-four entries`; add step-2 menu line `34. **Learning mode** (`learning-mode`)` after line 33; verify: on that file, `grep -c "thirty-four entries"` and `grep -c "^34\. \*\*Learning mode\*\*"` each print 1, and `grep -c "thirty-three"` prints 0. [prose-exempt: /ptp:config editor runs]
- [x] 1.3 Same file: after the `epic-id-generator` step-4 subsection, add one for `learning-mode` listing the four values in order; state `ptp-learn` reads it, `off` is the default (opt-in), every other value records, recommend the User target for all repos, and a repo opts out with `off`; verify: `grep -c "e.g. \`learning-mode\`" skills/ptp-config/SKILL.md` prints 1. [prose-exempt: /ptp:config editor runs]
- [x] 1.4 Same file: name `learning-mode` last in step 5's top-level-key clause, and add its not-offered error-table row and out-of-enum hard rule; verify: on that file, `grep -c` of `learning-mode\` — all \*\*top-level\*\*`, `^| \`learning-mode\` selection outside` and `^- \*\*Never write an out-of-enum value for \`learning-mode\`` each print 1. [prose-exempt: /ptp:config editor runs]

## 2. Docs and release

- [x] 2.1 `README.md` *Key reference*: add the `learning-mode` row after `epic-id-generator`, with the four values and default `off`; say learning is opt-in, what each value does, recommend the global layer `~/.claude/ptp/config.json` for all repos, and that a repo opts out with `off`; verify: `grep -c "^| \`learning-mode\`" README.md` prints 1. [prose-exempt: README readers]
- [x] 2.2 `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`: move both versions to the next minor version after the one current at apply time; add a changelog row for it above the top row, saying `/ptp:config` can set `learning-mode`, tagged `0101_05`; verify: `node -e` asserts both versions match and the first changelog row names that version. [prose-exempt: plugin installer and changelog readers]

## 3. Verification

- [x] 3.1 Verifies `skills/ptp-config/SKILL.md`, `README.md` and both manifests: `npx -y openspec validate 0101_05_learning-mode-config-entry --strict` passes; `node scripts/check-prompt-budgets.js` reports no violation naming `skills/ptp-config/SKILL.md` or `README.md`; `node scripts/ptp-test.js 0101_05_learning-mode-config-entry` fails on no step except the existing `prompt-budgets` violations.
