# Tasks — 0071_01_prompt-commands-run-at-model

`CID = 0071_01_prompt-commands-run-at-model`. Paths repo-relative. Do not restate the `model:` token
grammar; every edit references `ptp-run-at-model`'s override-token section. Design and spec deltas own
the rationale.

## 1. skills/ptp-run-at-model/SKILL.md — enumeration + audit

- [x] 1.1 Add the three prompt commands (and skills `ptp-prompt-draft`, `ptp-prompt-write`) to the
  `model:` token supporting-callers sentence and to the Spawn-site audit `opus.high` row.
  verify: `grep -c "/ptp:prompt-write" skills/ptp-run-at-model/SKILL.md` prints `2` or more.
  [prose-exempt: ptp-run-at-model supporting callers]

## 2. skills/ptp-prompt-draft/SKILL.md — wrap prompt + prompt-fix

- [x] 2.1 Add a `## Run at model` section per the `ptp-prompt-draft` delta: outer-session `model:`
  parse-and-strip, then one `ptp-run-at-model` main run at the resolved target with the token-stripped
  argument and prior understanding.
  verify: `grep -c "ptp-run-at-model" skills/ptp-prompt-draft/SKILL.md` is `≥1`.
  [prose-exempt: /ptp:prompt and /ptp:prompt-fix dispatch]
- [x] 2.2 Drop the "no `ptp-run-at-model` wrap / no subagent dispatch" rules; state `AskUserQuestion`
  is not used inside the main run (outer session asks after relay); keep read-only / no-file /
  no-auto-chain rules.
  verify: `grep -ic "no .ptp-run-at-model. wrap" skills/ptp-prompt-draft/SKILL.md` prints `0`.
  [prose-exempt: /ptp:prompt and /ptp:prompt-fix readers]

## 3. skills/ptp-prompt-write/SKILL.md — wrap prompt-write

- [x] 3.1 Add a `## Run at model` section per the `ptp-prompt-write` delta: outer-session order
  (parse → STOPs → resolve/allocate → branch guard → `ptp-run-at-model` main run writes `prompt.md`),
  relaying the terminal result.
  verify: `grep -c "ptp-run-at-model" skills/ptp-prompt-write/SKILL.md` is `≥1`.
  [prose-exempt: /ptp:prompt-write dispatch]

## 4. commands/*.md — thin front doors advertise the token

- [x] 4.1 In `commands/prompt.md` and `commands/prompt-fix.md`, replace "No selector, no token
  parsing" with a token pointer to the owning skill, add the token to `argument-hint`, keep three
  sections.
  verify: per file, `grep -ci "no token parsing"` is `0`, `grep -c "model:"` is `≥1`, `grep -cE "^## "`
  is `3`. [prose-exempt: /ptp:prompt and /ptp:prompt-fix users]
- [x] 4.2 In `commands/prompt-write.md`, add the token to `argument-hint` and one `## Arguments`
  pointer; keep three sections; restate no grammar.
  verify: `grep -c "model:" commands/prompt-write.md` is `≥1`, `grep -cE "^## " commands/prompt-write.md`
  is `3`. [prose-exempt: /ptp:prompt-write users]

## 5. README + version bump

- [x] 5.1 Add the three prompt commands to the `model:<model>.<effort>` row's "Accepted by" cell in
  `README.md` "## Per-invocation switches".
  verify: `grep -nE "model:<model>\\.<effort>.*prompt-write" README.md` prints one line.
  [prose-exempt: README readers]
- [x] 5.2 Insert one `**0.12.0**` row atop `README.md`'s `## Changelog` table (above `**0.11.1**`),
  naming the prompt family's wrap + `model:` override (0071_01); modify no existing row.
  verify: `grep -c "^| \\*\\*0\\.12\\.0\\*\\* |" README.md` prints `1`. [prose-exempt: changelog readers]
- [x] 5.3 Set `.claude-plugin/plugin.json` `"version"` to `"0.12.0"`.
  verify: `node -e "if(require('./.claude-plugin/plugin.json').version!=='0.12.0')process.exit(1)"`
  exits 0.
- [x] 5.4 Set `.claude-plugin/marketplace.json` `plugins[0].version` to `"0.12.0"`.
  verify: `node -e "const a=require('./.claude-plugin/plugin.json').version,b=require('./.claude-plugin/marketplace.json').plugins[0].version;if(a!==b||a!=='0.12.0')process.exit(1)"`
  exits 0.

## 6. Validation

- [x] 6.1 Gate: run `npx -y openspec validate 0071_01_prompt-commands-run-at-model --strict`,
  `node scripts/ptp-compact-lint.js --workspace . --change 0071_01_prompt-commands-run-at-model
  --assume-contract=ptp-compact`, and the 5.3/5.4 node assertions.
  verify: validate exits 0 with no errors, lint reports no keyed-budget overrun, both node assertions
  exit 0.
