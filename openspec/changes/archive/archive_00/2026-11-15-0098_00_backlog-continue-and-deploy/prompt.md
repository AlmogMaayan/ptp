# Prompt

## Understanding

User request (verbatim): "add new ptp command and skill /ptp:backlog-continue-and-deploy . do the same as ptp continue and after succssful archive run the ptp:deploy"

What it will do:

- Add a new command `commands/backlog-continue-and-deploy.md` and a new owning skill `skills/ptp-backlog-continue-and-deploy/SKILL.md`. The skill is modelled on `skills/ptp-archive-and-deploy/SKILL.md`.
- The command has three sections: Arguments, Owner, and Report. It has one line that says `Invoke the \`ptp-backlog-continue-and-deploy\` skill`. Its frontmatter sets `disable-model-invocation: true`. Its layout copies `commands/archive-and-deploy.md`.
- The skill chains two existing flows with one gate. Phase A runs the existing /ptp:backlog-continue flow unchanged. The Gate checks that the archive succeeded. Phase B runs /ptp:deploy once on the current feature branch. Phase B uses ptp-deploy via ptp-run-at-model at sonnet.medium, with start phase commit and mode deploy.
- Today only the bare /ptp:backlog-continue flow archives (skills/ptp-backlog-continue/SKILL.md:309-356). The board `done` write is at :386-412. The issue-text flow never archives (:524-529). Apply mode never archives (:564-594).
- The ptp-backlog-continue hard rule "Never commit, push, merge, or deploy" (:697) stays. So deploy lives only in the new skill, and ptp-backlog-continue is left unedited.
- The skill relays deploy's three end states the way ptp-archive-and-deploy does (:142-148). Completed means a ship summary. Refused means a failure, never a success. Needs-human-action means the PR URL plus a follow-up /ptp:deploy-pr-approved. The skill never approves its own PR and never uses --admin.
- The skill runs in the outer session. It is not wrapped in its own ptp-run-at-model run. Wrapping would nest the archive, fix, and deploy runs too deep (see ptp-backlog-continue/SKILL.md:32-53).
- Repo housekeeping: bump plugin.json and marketplace.json from 0.30.0 to 0.31.0 (.claude-plugin/plugin.json:4, marketplace.json:11).
- Update README.md: the Epic backlog table (~:292-300), the quick-reference card (~:353-360), the Skills list (~:308), and a changelog row (~:374).
- Add a row to the router table in skills/ptp/SKILL.md (~:17-67).
- Add the new skill to the sonnet.medium site list in skills/ptp-run-at-model/SKILL.md (~:129).
- Give the command a category in skills/ptp-branch-guard/SKILL.md (~:14-40).
- Keep the command body at 300 words or fewer, with exactly three sections and one invocation line. Keep each description at 10-25 words. Keep the total skill and command description word budgets within the scripts/check-prompt-budgets.js limits (:25-29, :444-446, :486-505).
- The full test suite is `node scripts/ptp-test.js <change-id>`.

## Assumptions

- "ptp continue" means /ptp:backlog-continue. No /ptp:continue exists in commands/.
- Deploy runs only when the bare flow settled every prefix. The order is: archive every prefix, then the existing board `done` write, then deploy.
- If deploy fails after `done` was written, `done` is not reverted. The report says the work was archived and marked done but not shipped. It names /ptp:deploy or /ptp:deploy-pr-approved as the next step.
- The command accepts the same argument forms as /ptp:backlog-continue. The issue-text and phase:apply forms behave as they do today and never deploy. The report says deploy was not reached.
- The command refuses up front on master or main, like ptp-archive-and-deploy:47-49. Otherwise the branch guard would cut a fresh branch that lacks the work.
- The guard step stays for the continue phase, where it is a no-op on a feature branch. The command gets its own branch-guard category.
- If nothing was archived in this run, the skill still deploys. This covers an earlier run that archived but whose deploy failed. The report says plainly that nothing was archived this time.
- Deploy depends on the archives succeeding, not on the board `done` write. A failed board write is reported but does not block the ship.
- Under unresolved-commit, the report states both possible statuses (ptp-backlog-continue:439-444).
- The issue-text flow's ask-the-user prompt (:468-487) is acceptable inside this command, because that flow never reaches deploy.
- This is a minor version bump to 0.31.0 with one changelog row.
- The pre-existing check-prompt-budgets.js failures are out of scope. There are 8 violations in commands/backlog-add-multiple.md and commands/backlog-draft-to-ready.md. The new files must add none.
- The deploy runs one level deep in the outer session. Its fix loops run inline (ptp-archive-and-deploy:136-140).

## Source

Captured via /ptp:prompt-write from a /ptp:prompt / /ptp:prompt-fix conversation on 2026-11-15.
