# Tasks — 0085_02_unwire-claude-run-telemetry

## 1. ptp-run-at-model

- [x] 1.1 In `skills/ptp-run-at-model/SKILL.md` step 4, delete the *Telemetry auto-start preamble*, *Command bracket (telemetry)* and *Ledger open (telemetry)* paragraphs; in step 6 delete *Ledger close (telemetry)* and *Command bracket close (telemetry)* [prose-exempt: ptp-run-at-model callers]; verify: `grep -nE "Ledger (open|close)|Command bracket|Telemetry auto-start" skills/ptp-run-at-model/SKILL.md` prints nothing.
- [x] 1.2 Delete the `## Telemetry: bracketing the main run` section and the three telemetry hard-rule bullets (never-delays, the `/ptp:telemetry setup` exception, the preamble bound); keep the "ptp never enables fast mode" bullet [prose-exempt: ptp-run-at-model callers]; verify: `grep -ciE "telemetry|ledger" skills/ptp-run-at-model/SKILL.md` prints `0`.
- [x] 1.3 In `skills/ptp-run-at-model/references/scout-prestep.md`, delete the `## Telemetry` section and change the pre-step slot to "after step 4 and before step 5" [prose-exempt: scout pre-step callers]; verify: `grep -ciE "telemetry|ledger|bracket" skills/ptp-run-at-model/references/scout-prestep.md` prints `0`.

## 2. Full-apply pipeline

- [x] 2.1 In `workflows/ptp-full-apply.js`, delete the telemetry comment block, `nowIso`, `mintRunId`, `telemetryNote`, the `telemetry` const, every `telemetry ?` branch, timing variable, `timings` assignment and telemetry or timing comment; reword "Internal telemetry only" to "Reporting only"; verify: `grep -ciE "telemetry|timing|run_?id" workflows/ptp-full-apply.js` prints `0` and test case "legacy telemetry arg" (this `tasks.md`, task 2.2) passes.
- [x] 2.2 Test "legacy telemetry arg" (harness below): a `telemetry: true` launch whose escalated re-spawn runs yields no telemetry prompt text and no timing entry, and each story review tally still reaches its launcher record; verify: it prints `OK` and exits 0.
- [x] 2.3 In `skills/ptp-full-apply/SKILL.md`, delete the `telemetry` input row, the second launch form, its two-form comment and the first form's trailing `telemetry.mode` comment, the "and neither is `telemetry`" clause, and the `## Telemetry: the launcher owns the gate and the append` section [prose-exempt: /ptp:full-apply launcher]; verify: `grep -ciE "telemetry|run_id|timings" skills/ptp-full-apply/SKILL.md` prints `0`.
- [x] 2.4 Delete the **telemetry run id** input bullet from `agents/ptp-apply.md` and `agents/ptp-review.md` [prose-exempt: ptp-apply and ptp-review agents]; verify: `grep -ci telemetry agents/ptp-apply.md agents/ptp-review.md` prints `0` for both.

```
node -e "const fs=require('fs');const src=fs.readFileSync('workflows/ptp-full-apply.js','utf8').replace(/^export /m,'');const AF=Object.getPrototypeOf(async function(){}).constructor;const ps=[];let n=0;new AF('args','agent','log',src)({stories:[{id:'x',model:'sonnet',effort:'high',reviewModel:'sonnet',reviewEffort:'high'}],telemetry:true},async(p,o)=>{ps.push(p);n++;if(o.agentType==='ptp:ptp-apply')return{stageReached:'completed'};return n===2?{terminalState:'FIX_TARGET_ESCALATION',fixTarget:'opus.high'}:{terminalState:'BOTH_PHASES_DONE'}},()=>{}).then(r=>{if(ps.length!==3||ps.some(p=>/telemetry|run id/i.test(p))||r.results.some(x=>'timings' in x)||r.results[0].reviewTally!=='unknown'){console.error('FAIL');process.exit(1)}console.log('OK')})"
```

## 3. Verification

- [x] 3.1 Run `npx -y openspec validate 0085_02_unwire-claude-run-telemetry --strict`, `node scripts/ptp-compact-lint.js --workspace . --change 0085_02_unwire-claude-run-telemetry --assume-contract=ptp-compact` and the task 2.2 harness; verify: validation passes, the harness prints `OK` and the linter reports no keyed budget overrun.
- [x] 3.2 Confirm the slice bumps no version and deletes nothing; verify: `git diff --name-only -- .claude-plugin README.md "skills/ptp-telemetry*"` prints nothing.
