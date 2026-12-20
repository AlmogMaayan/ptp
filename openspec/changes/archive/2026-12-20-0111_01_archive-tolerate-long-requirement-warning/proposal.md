## Why

`/ptp:archive` refuses any change that fails `openspec validate --strict`, and changes planned before the 500-character requirement rule fail it on that one warning alone.

OpenSpec itself treats the finding as a warning and archives without `--strict`, so the block comes only from ptp's gate.

## What Changes

- `commands/archive.md` step 3 defines the validation gate once.  It still runs `npx -y openspec validate <change-id> --strict`.  It also passes when at least one finding is reported and every one is a `[WARNING]` whose message contains `Requirement text is very long (>500 characters)`.
- When the gate passes that way, the archive report names each tolerated requirement in one line per change.
- Any error, or any other warning, still refuses.  The tasks-complete gate is unchanged.
- Step 6's subagent refusal, step 4's gate paragraph, and the hard rules cite the step-3 rule instead of a bare strict run.
- `skills/ptp-archive-and-deploy/SKILL.md` and `skills/ptp-archive-and-merge-to-master/SKILL.md` cite the same rule wherever they restate the validation gate.
- `/ptp:plan`, `/ptp:apply`, `/ptp:status`, plan review, `/ptp:archive-force` and the `/ptp:backlog-continue` re-verification are unchanged.
- Version 0.51.1 becomes 0.52.0, with one README changelog row.

## Capabilities

### Modified Capabilities

- `archive-and-deploy`: the archive validation gate tolerates only the long-requirement warning, and the requirements naming a bare strict run point to that gate.
- `review-severity`: the archive-flow requirement names the strict validation gate with its one tolerated warning.

## Impact

- An archived change can bring a requirement over 500 characters into `openspec/specs/`.  Nothing in ptp strict-validates main specs.
- `/ptp:status` can still show such a change as failing validation while `/ptp:archive` accepts it.

## Build state

GREEN
