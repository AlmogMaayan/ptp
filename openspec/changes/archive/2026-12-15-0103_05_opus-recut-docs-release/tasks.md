## 1. README and manifests

- [x] 1.1 `README.md:210` and `README.md:211`: insert the `design.md` row clause right after each row's `under the existing caps`; verify: `grep -c "aimed at sonnet-rated children, and a declined attempt is a no-op" README.md` prints 2 and `grep -c "under the existing caps" README.md` prints 2. [prose-exempt: README readers]
- [x] 1.2 `README.md`: insert the `design.md` `0.40.0` row as a new line directly above the `| **0.39.0** |` row (`README.md:393`); verify: `grep -n '^| \*\*0\.40\.0\*\*' README.md` prints line 393 and `grep -n '^| \*\*0\.39\.0\*\*' README.md` prints line 394. [prose-exempt: changelog readers]
- [x] 1.3 Change `"0.39.0"` to `"0.40.0"` at `.claude-plugin/plugin.json:4` and `.claude-plugin/marketplace.json:11`; verify: `node -e "const a=require('./.claude-plugin/plugin.json').version,b=require('./.claude-plugin/marketplace.json').plugins[0].version;if(a!=='0.40.0'||b!==a)process.exit(1)"` exits 0. [prose-exempt: plugin installer readers]

## 2. Verification

- [x] 2.1 Check the diff scope: `git diff --numstat -- README.md .claude-plugin` prints `3 2` for `README.md` and `1 1` for each manifest; `git diff --quiet -- skills/ptp-config/SKILL.md` exits 0; `test -f skills/ptp-full/references/opus-recut.md` exits 0.
- [x] 2.2 Run the checks: `node scripts/ptp-superpowers-invocation-gate.js` prints `PASS`; `npx -y openspec validate 0103_05_opus-recut-docs-release --strict` passes.
