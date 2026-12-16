## 1. Durable published policy copy

- [x] 1.1 Rewrite the `superpowers-migration` policy in durable copy `skills/ptp-skill-contract/SKILL.md`
  "Supported environment and coexistence" (~:100-117) to the two-environment `tdd-plugin` policy; leave
  "Agent neutrality" untouched.
  verify: `grep -c "tdd-plugin=superpowers" skills/ptp-skill-contract/SKILL.md` ≥1, `grep -c
  "tdd-plugin=ptp" skills/ptp-skill-contract/SKILL.md` ≥1, `grep -c "out-of-scope"
  skills/ptp-skill-contract/SKILL.md` is `0`. [prose-exempt: ptp-skill-contract readers]

## 2. Conditional invocation gate

- [x] 2.1 Add `scripts/ptp-superpowers-invocation-gate.js` (zero-dep Node) admitting each `superpowers:`
  token iff it is `superpowers:using-superpowers` or shares its line with `tdd-plugin=superpowers`,
  asserting the citation occurs once, exit 0/1; plus test `scripts/ptp-superpowers-invocation-gate.test.js`
  cases `clean-pass`, `unmarked-fail`, `marked-pass`, `citation-count-fail`.
  verify: `node scripts/ptp-superpowers-invocation-gate.test.js` exits 0.

## 3. README prose

- [x] 3.1 Rewrite the migration note (`README.md` ~:21) to the two-environment framing: `tdd-plugin=ptp`
  (default) requires Superpowers absent/disabled, `tdd-plugin=superpowers` requires it present/enabled,
  and the `SessionStart`-hook caveat stays.
  verify: `grep -c "tdd-plugin=superpowers" README.md` ≥1 and `grep -c "SessionStart" README.md` ≥1.
  [prose-exempt: README readers]
- [x] 3.2 Add a prerequisites-table row `Superpowers (optional — required only when
  \`tdd-plugin=superpowers\`)` in `README.md` "## Prerequisites".
  verify: `grep -cE "Superpowers .optional — required only when" README.md` prints `1`.
  [prose-exempt: README prerequisites readers]
- [x] 3.3 Insert one `**0.13.0**` row atop `README.md`'s `## Changelog` table (above the `**0.12.0**`
  row) summarizing the epic-0073 `tdd-plugin` switch.
  verify: `grep -c "^| \*\*0\.13\.0\*\* |" README.md` prints `1`.
  [prose-exempt: changelog readers]

- [x] 3.4 Update `0073_01`'s `tdd-plugin` Key-reference row in `README.md` to drop its "not yet consumed"
  claim and state its now-live environment selection; leave the separate `tdd` row untouched.
  verify: `grep -cE "tdd-plugin.*not yet consumed" README.md` prints `0` and `grep -c "tdd-plugin" README.md` is ≥1.
  [prose-exempt: README reader]

## 4. Version bump

- [x] 4.1 Set `.claude-plugin/plugin.json` `"version"` to `"0.13.0"`.
  verify: `node -e "if(require('./.claude-plugin/plugin.json').version!=='0.13.0')process.exit(1)"`.
- [x] 4.2 Set `.claude-plugin/marketplace.json` `plugins[0].version` to `"0.13.0"`.
  verify: `node -e "const a=require('./.claude-plugin/plugin.json').version,b=require('./.claude-plugin/marketplace.json').plugins[0].version;if(a!==b||a!=='0.13.0')process.exit(1)"`.

## 5. Final verification

- [x] 5.1 Verify the whole change: the spec delta validates, the gate passes repo-wide, and the compact
  lint is clean (verifies `specs/superpowers-migration/spec.md`, `scripts/ptp-superpowers-invocation-gate.js`).
  verify: `npx -y openspec validate 0073_07_spec-policy-rewrite-and-version --strict` exits 0,
  `node scripts/ptp-superpowers-invocation-gate.js` exits 0, and `node scripts/ptp-compact-lint.js
  --assume-contract=ptp-compact --change 0073_07_spec-policy-rewrite-and-version` reports no overrun.
