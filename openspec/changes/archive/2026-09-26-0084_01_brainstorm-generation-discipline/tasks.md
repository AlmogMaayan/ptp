Rule content, clauses that must survive, fixture setups and the release rule are in `design.md`.

## 1. Skill text (test first)

- [x] 1.1 Create `skills/ptp-brainstorming/behavior-tests.md` per `design.md` § Fixtures. verify: `node scripts/ptp-skill-behavior-tests.js` prints `FAIL ptp-brainstorming` lines for the new-rule assertions (RED against the current `SKILL.md`), and no `FAIL ptp-brainstorming fixture` line.
- [x] 1.2 Rewrite the body of `skills/ptp-brainstorming/SKILL.md` per `design.md` § Invariants and § Decisions, keeping the frontmatter byte-identical. verify:
  - the harness prints no `FAIL ptp-brainstorming` line,
  - `awk '/^---$/{f++;next} f>=2' skills/ptp-brainstorming/SKILL.md | wc -w` prints under 500,
  - `grep -ciE 'superpowers|budget-exception' skills/ptp-brainstorming/SKILL.md` prints 0.

## 2. Pressure fixtures and boundary

- [x] 2.1 Append PT-B6 to PT-B9 to `skills/ptp-brainstorming/pressure-tests.md` per `design.md` § Fixtures, in the six-label shape. [prose-exempt: maintainers grading ptp-brainstorming] verify: `node -e "const t=require('fs').readFileSync('skills/ptp-brainstorming/pressure-tests.md','utf8');const s=t.split(/^### PT-/m).slice(1);const L=['Failure mode','Setup','Prompt','Required behavior','Failing behavior','Observable check'];process.exit(s.length===9&&s.every((b,i)=>b.startsWith('B'+(i+1)+' ')&&L.map(l=>b.indexOf('- **'+l+':**')).every((x,j,a)=>x>=0&&(!j||x>a[j-1])))?0:1)"` exits 0.
- [x] 2.2 Boundary gate: leave the `superpowers:brainstorming` dispatch lines unedited. verify:
  - `grep -c 'superpowers:brainstorming'` prints 4, 3, 3, 1, 2, 2 for `commands/plan.md`, `commands/brainstorm.md`, `commands/brainstorm-only.md`, `commands/brainstorm-full.md`, `commands/plan-multiple.md`, `skills/ptp-brainstorm-full/SKILL.md`,
  - `grep -c 'invoke .superpowers:brainstorming. instead'` prints 1 for `commands/brainstorm.md` and `commands/brainstorm-only.md`.

## 3. Release

- [x] 3.1 Apply `design.md` § Release to `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`. [prose-exempt: plugin loader] verify: `grep -h '"version"' .claude-plugin/*.json` shows one identical version, newer than 0.19.0.
- [x] 3.2 In the `README.md` changelog, add the row or the "(0084_01)" sentence per `design.md` § Release. Name the intent-first, bounded-search, specs-as-index and existing-architecture rules and the new fixtures. [prose-exempt: README readers] verify:
  - `grep -c '0084_01' README.md` prints at least 1,
  - `grep -c 'ptp-brainstorming' README.md` prints 0.

## 4. Verification

- [x] 4.1 Final checks. All of the following must pass:
  - `node scripts/ptp-skill-behavior-tests.js` prints no `FAIL ptp-brainstorming` line,
  - `node scripts/ptp-single-pass-role-tests.js` exits 0,
  - `node scripts/ptp-test.js 0084_01_brainstorm-generation-discipline` reports no `FAIL` step,
  - `npx -y openspec validate 0084_01_brainstorm-generation-discipline --strict` passes.
