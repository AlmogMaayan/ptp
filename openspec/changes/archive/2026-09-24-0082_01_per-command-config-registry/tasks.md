## 1. Registry and menu

- [x] 1.1 In `skills/ptp-config/SKILL.md`, add ten `kind: "string"` registry rows: `models.<family>` (jsonPath `["models","<family>"]`, default `"opus.high"`) and `codex.<family>` (jsonPath `["codex","<family>"]`, default `"gpt-6-astra--high"`) for analyze, prompt, brainstorm, plan-review, apply-review; verify: `grep -cE 'key: +"(models|codex)\.(analyze|prompt|brainstorm|plan-review|apply-review)"' skills/ptp-config/SKILL.md` prints `10`. [prose-exempt: /ptp:config editor]
- [x] 1.2 Same file: change "twenty-four entries" to "thirty-four entries" and append Step 2 menu lines 25–34 naming each new key; verify: `grep -c 'thirty-four entries' skills/ptp-config/SKILL.md` prints `1` and `grep -cE '^(2[5-9]|3[0-4])\. \*\*' skills/ptp-config/SKILL.md` prints `10`. [prose-exempt: /ptp:config editor]

## 2. Validation, membership, parents

- [x] 2.1 Same file, Step 4: add a per-family `string` subsection. It trims input and validates `models.*` against the `model:` section of `skills/ptp-run-at-model/SKILL.md` and `codex.<family>` against `references/codex-model-token.md`, by reference, on the bare value.  It rejects and re-prompts.  verify: `grep -c 'codex-model-token.md' skills/ptp-config/SKILL.md` ≥ 1; `git diff --quiet -- skills/ptp-run-at-model/` exits 0. [prose-exempt: /ptp:config editor]
- [x] 2.2 Same subsection: add the spec delta's family-to-command table and a note that no command reads these keys yet; verify: `grep -c 'review-plan-loop' skills/ptp-config/SKILL.md` ≥ 1 and `grep -c 'prompt-write-to-backlog' skills/ptp-config/SKILL.md` ≥ 1. [prose-exempt: /ptp:config editor]
- [x] 2.3 Same file: add the `models` parent to the Step 3 STOP list, the absent-parents list and the Step 5 create list.  Add `codex.<family>` to every `codex`-parent rule (STOP, Step 5 create, error table), preserving `judgment`/`mechanical`.  Add error-table rows and Hard rules for the new keys.  verify: `grep -c '"models":' skills/ptp-config/SKILL.md` ≥ 2. [prose-exempt: /ptp:config editor]
- [x] 2.4 Same file: relabel the targets "global"/"Global" as "User" at the target menu, path resolution, current-value display, telemetry.root rule and collision-check lines, as a wording-only change; verify: `grep -ni 'global' skills/ptp-config/SKILL.md` prints only the "global re-derivation" telemetry line. [prose-exempt: /ptp:config editor]

## 3. Release

- [x] 3.1 Bump `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` from `0.17.0` to `0.18.0`.  Add a `**0.18.0**` README changelog row above `0.17.0`, and ten README key-reference rows for the new keys, each marked "not yet consumed".  verify: `grep -c '"version": "0.18.0"' .claude-plugin/plugin.json .claude-plugin/marketplace.json` prints `1` per file and `grep -c 'models.apply-review' README.md` ≥ 1. [prose-exempt: plugin users reading README]

## 4. Verification

- [x] 4.1 Verify `skills/ptp-config/SKILL.md`, the README, the manifests and this change.  verify: `node scripts/check-prompt-budgets.js` reports no `skills/ptp-config/SKILL.md` finding; `node -e "JSON.parse(require('fs').readFileSync('.claude-plugin/plugin.json'));JSON.parse(require('fs').readFileSync('.claude-plugin/marketplace.json'))"` exits 0; `npx -y openspec validate 0082_01_per-command-config-registry --strict` passes.
