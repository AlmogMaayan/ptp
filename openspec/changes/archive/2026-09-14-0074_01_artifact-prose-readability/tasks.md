## 1. Prose-readability rule in the contract owner

- [x] 1.1 In `skills/ptp-artifact-contract/SKILL.md`, add a `## 4. Prose readability` section
  carrying `brainstorm.md`'s two-part rule, and renumber the current `## 4` version section to
  `## 5`.
  verify: `grep -c "^## 4. Prose readability" SKILL` prints 1 and `grep -Ec "^## 4. Contract version"
  SKILL` prints 0, where `SKILL` is `skills/ptp-artifact-contract/SKILL.md`.
  [prose-exempt: ptp writers reading the artifact contract]

## 2. Version and changelog

- [x] 2.1 Set `.claude-plugin/plugin.json` `"version"` to `"0.13.1"`.
  verify: `node -e "if(require('./.claude-plugin/plugin.json').version!=='0.13.1')process.exit(1)"`.
- [x] 2.2 Set `.claude-plugin/marketplace.json` `plugins[0].version` to `"0.13.1"`.
  verify: `node -e "const a=require('./.claude-plugin/plugin.json').version,b=require('./.claude-plugin/marketplace.json').plugins[0].version;if(a!==b||a!=='0.13.1')process.exit(1)"`.
- [x] 2.3 Insert one `**0.13.1**` row atop `README.md`'s `## Changelog` table, above the `**0.13.0**`
  row, summarizing the added prose-readability contract rule (0074_01).
  verify: `grep -c "^| \*\*0\.13\.1\*\* |" README.md` prints 1.
  [prose-exempt: README changelog readers]

## 3. Final verification

- [x] 3.1 Verify the whole change: the spec delta validates and the compact lint is clean (verifies
  `specs/compact-artifact-contract/spec.md`, `skills/ptp-artifact-contract/SKILL.md`).
  verify: `npx -y openspec validate 0074_01_artifact-prose-readability --strict` exits 0, and
  `node scripts/ptp-compact-lint.js --assume-contract=ptp-compact --change 0074_01_artifact-prose-readability`
  reports no keyed-budget overrun.
