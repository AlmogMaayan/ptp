## Decision

The archive family's validation gate will pass a change whose only strict-validation findings are OpenSpec's "Requirement text is very long (>500 characters)" warning.  The rule is stated once, in the step-3 validation bullet of `commands/archive.md`, and the step-6 refusal, the hard rules, `skills/ptp-archive-and-deploy/SKILL.md` and `skills/ptp-archive-and-merge-to-master/SKILL.md` cite it.

The block comes from ptp, not OpenSpec.  OpenSpec emits the finding as a `WARNING` (`validator.js:275-280`, `:677-684`), only `--strict` fails on warnings (`validator.js:909-911`), and OpenSpec's own archive does not validate strictly (`dist/core/archive.js:1160`).  ptp's gate runs `--strict` at `commands/archive.md:46` and `:79`.

The gate still runs `npx -y openspec validate <change-id> --strict`.  It passes when that run passes, or when every reported finding is a `[WARNING]` whose message contains that exact text.  The report then names each tolerated requirement, taken from the message's `ADDED "<name>"` or `MODIFIED "<name>"` prefix.  Any error, or any other warning, still refuses.

## Alternatives

- Drop `--strict` from the gate — rejected: it would also admit the missing SHALL/MUST warning and the scenario warnings (`validator.js:265-269`).
- A new script that classifies `validate --strict --json` output — rejected: no script implements the gate today (grep of `scripts/` and `workflows/` for `--strict` finds none), and the rule is one sentence the outer session and subagent apply to output they already read.
- Rewrite the 34 stories of epic 0584 — rejected: they live in another workspace, and the next pre-0110 change would hit the same wall.

## Assumptions

- Only the length warning is tolerated (open question 1).  Evidence: `prompt.md` Assumptions.
- A story that genuinely fails still ends the story loop (`commands/archive.md:124-126`), so a RED/closing pair is never half-archived.
- Apply, `/ptp:status`, plan review, and the bare `/ptp:backlog-continue` re-verification (`skills/ptp-backlog-continue/SKILL.md:341-346`) keep plain strict validation.  That re-verification is a sign-off check, not the archive gate.
- `/ptp:plan` keeps writing requirements within 500 characters (`skills/ptp-artifact-contract/SKILL.md:100-104`).
- No config key and no durable record.  The terminal report alone names the warning.
- The archived main spec may then hold a requirement over 500 characters.  Nothing in ptp strict-validates main specs.
- The release is a minor bump, 0.51.1 to 0.52.0, because the gate's behavior changes (README changelog: 0.51.0 for a rule change, 0.51.1 for "no behavior change").
