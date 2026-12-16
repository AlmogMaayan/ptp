## 1. Command and owner skill

- [x] 1.1 Create `skills/ptp-backlog-continue-and-deploy/SKILL.md` modelled on `skills/ptp-archive-and-deploy/SKILL.md`: a 10–25-word one-sentence `description`; Purpose, Outer preconditions (`master`/`main` and `gh auth status` STOPs), Phase A (`ptp-backlog-continue` unchanged, outer session, unwrapped), Hard rules; verify: `node scripts/check-prompt-budgets.js` names no line for this file. [prose-exempt: outer session running this command]
- [x] 1.2 Same file: Deploy gate (every prefix archived or absent; the `done` write never gates; issue-text, `phase:apply`, stall, pre-settle refusal say "deploy was not reached"), Phase B (one `ptp-run-at-model` run, `sonnet.medium`, start `commit`, mode `deploy`), Terminal report (three relayed states, no `done` revert); verify: `grep -cF "deploy was not reached"` prints ≥1. [prose-exempt: outer session]
- [x] 1.3 Create `commands/backlog-continue-and-deploy.md` in the layout of `commands/archive-and-deploy.md` (`disable-model-invocation: true`, argument-hint from `commands/backlog-continue.md:3`, one `Invoke the` line); add its router row above `commands/backlog-continue.md` in `skills/ptp/SKILL.md:26`; verify: `node scripts/check-prompt-budgets.js --list-ordinary` lists it with owner `skills/ptp-backlog-continue-and-deploy/SKILL.md`. [prose-exempt: slash-command loader and ptp router readers]

## 2. Registration and release

- [x] 2.1 `skills/ptp-run-at-model/SKILL.md:129`: append `ptp-backlog-continue-and-deploy` to the `skills/` list of the `sonnet.medium` row; verify: `grep -cF "ptp-backlog-continue-and-deploy" skills/ptp-run-at-model/SKILL.md` prints 1. [prose-exempt: model-dispatch auditors of ptp-run-at-model]
- [x] 2.2 `skills/ptp-branch-guard/SKILL.md`: after the `merge-to-master` paragraph (:42-59) add a category paragraph: the command refuses up front on `master`/`main`, so its continue phase's guard is always a no-op, and Phase B uses the deploy exemption; leave the write-capable list (:16) unchanged; verify: `grep -cF "backlog-continue-and-deploy"` prints at least 1 there. [prose-exempt: ptp-branch-guard readers]
- [x] 2.3 `README.md`: add a row below `/ptp:backlog-continue` (:300) saying it runs that flow unchanged (its flow alone writes `done`) and deploys once when every prefix settled; add a quick-reference line below :360 and the skill to the Skills list (:308); verify: `grep -cF "backlog-continue-and-deploy" README.md` prints at least 3. [prose-exempt: README readers]
- [x] 2.4 `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`: `0.30.0` to `0.31.0`; add a `**0.31.0**` README changelog row above `0.30.0`, tagged `0098_01`; verify: `node -e` asserts both versions equal `0.31.0`, and `grep -cF "**0.31.0**" README.md` prints 1. [prose-exempt: plugin installer and changelog readers]

## 3. Verification

- [x] 3.1 `npx -y openspec validate 0098_01_backlog-continue-and-deploy --strict` passes; `node scripts/ptp-test.js 0098_01_backlog-continue-and-deploy` fails only on the 8 pre-existing `prompt-budgets` violations; `git diff --quiet -- skills/ptp-backlog-continue/SKILL.md` exits 0.
