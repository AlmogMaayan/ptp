## 1. Reference file

`count "<p>"` means, from the repo root: `node -e "const t=require('fs').readFileSync('skills/ptp-full/references/opus-recut.md','utf8').replace(/\s+/g,' ');console.log(t.split(process.argv[1]).length-1)" "<p>"`.

- [x] 1.1 In `skills/ptp-full/references/opus-recut.md` part 5, change `It leaves the folder untouched` to `It leaves the plan untouched`; verify: `count "leaves the plan untouched"` prints 1 and `count "leaves the folder untouched"` prints 0. [prose-exempt: ptp-full readers]
- [x] 1.2 Insert the `## Record` section from `design.md` between `## Failure` and `## Invariants`; verify: `count "## Record"` prints 1, `count "after the last listing comparison"` prints 1, `count "Never create a slice folder"` prints 1, and `count "opusParent"` prints 1. [prose-exempt: ptp-full readers]
- [x] 1.3 Check the section against the `opus-recut` kind in 0106_02's stage-records delta, or in `openspec/specs/stage-records/spec.md` once archived; verify: each of `reason`, `effortLine`, `opusParent`, `split`, `declined`, `fallback`, `failed` and `not-needed`, wrapped in backticks, is found by `count` in `opus-recut.md` and by `grep -cF` in that source. [prose-exempt: ptp-full readers]

## 2. Spec delta composition

`diff01 "<p>"` means, from the repo root: `node -e "const f=p=>{const t=require('fs').readFileSync(p,'utf8').replace(/\r/g,'');const s=t.indexOf('### Requirement: Phase A offers');const e=t.indexOf('\n### ',s+5);return t.slice(s,e<0?undefined:e).split('\n').filter(l=>l.trim())};const o=new Set(f(process.argv[2]));console.log(f(process.argv[1]).filter(l=>!o.has(l)).join('\n'))" "<p>" openspec/changes/0106_04_opus-recut-record-writer/specs/full-plan/spec.md`.

- [x] 2.1 Carry into this change's `MODIFIED` block any change 0106_01's block of that requirement made after this plan; verify: `diff01` on 0106_01's `specs/full-plan/spec.md`, or on `openspec/specs/full-plan/spec.md` once archived, prints only the no-op paragraph and three `- **THEN**` lines, and `grep -cF "changes no slice's plan, and the terminal report's" openspec/changes/0106_04_opus-recut-record-writer/specs/full-plan/spec.md` prints 1. [prose-exempt: spec readers]

## 3. Release

- [x] 3.1 Set `"version"` to `"0.45.0"` at `.claude-plugin/plugin.json:4` and `.claude-plugin/marketplace.json:11`; verify: `node -e "const a=require('./.claude-plugin/plugin.json').version,b=require('./.claude-plugin/marketplace.json').plugins[0].version;if(a!=='0.45.0'||b!==a)process.exit(1)"` exits 0. [prose-exempt: plugin installer readers]
- [x] 3.2 Add a `| **0.45.0** |` row to the README changelog directly above the `| **0.44.0** |` row, naming the `stages/opus-recut.json` record and the "plan untouched" wording; verify: `grep -n '^| \*\*0\.4[45]\.0\*\*' README.md` prints the 0.45.0 line one above the 0.44.0 line. [prose-exempt: changelog readers]

## 4. Verification

- [x] 4.1 Run the checks; verify: `npx -y openspec validate 0106_04_opus-recut-record-writer --strict` passes, `node scripts/check-prompt-budgets.js` prints no `skills/ptp-full` line, and `node scripts/ptp-test.js 0106_04_opus-recut-record-writer` fails no step other than `prompt-budgets`.
