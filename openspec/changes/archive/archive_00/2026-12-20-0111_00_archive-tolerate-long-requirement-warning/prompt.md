# Prompt

## Understanding

The user asked: "this should not block:".  The message was followed by a pasted `/ptp:archive` refusal report for epic 0584.

What the report showed:

- 34 of 39 stories fail `openspec validate --strict`.
- The only finding in each is the warning "Requirement text is very long (>500 characters)".
- Plain `validate` passes.
- Nothing was archived.
- The report said to send the stories back to `/ptp:plan`.

### Goal

Change `/ptp:archive`, and the flows that reuse its gates, so this one warning no longer refuses an archive.

A change whose only strict-validation failure is OpenSpec's "Requirement text is very long (>500 characters)" warning is archived.  The report names the warning.

### How it works today

- `/ptp:archive` runs `npx -y openspec validate <change-id> --strict` and stops on any failure.
  - The outer session does this at commands/archive.md:46.
  - The subagent does it again, as a hard refusal, at commands/archive.md:79.
- The gate is declared absolute at commands/archive.md:66-70 and :181.
- The only remedy offered is a bounce back to `/ptp:plan` (commands/archive.md:183).
- A step-3 stop ends the whole story loop (commands/archive.md:124-126).
  - So the 5 passing stories behind 0584_01 were not archived either.

### Why the block comes from ptp

The OpenSpec file read is `C:/Users/maaya/AppData/Roaming/npm/node_modules/@fission-ai/openspec/dist/core/validation/validator.js`.

- The length finding is only a WARNING in OpenSpec (validator.js:275-280 and :677-684).
- Only `--strict` turns warnings into a failure (validator.js:909-911).
- OpenSpec's own archive validates without `--strict` (dist/core/archive.js:1160 and :1251-1252).
- So the blocking comes from ptp's extra strict gate, not from OpenSpec.

The 500-character rule entered ptp one day ago, in 0110 / v0.51.0 (skills/ptp-artifact-contract/SKILL.md:100-104 and README.md:401).  It did not consider changes that were planned or applied before it.

### Planned changes

1. Tolerate that one warning at both gate points.
   - The archive proceeds and names the affected requirements.
   - The tasks-complete gate still refuses.
   - Every other strict failure still refuses: errors, and any other warning.
2. Leave `/ptp:plan` as it is.
   - It keeps writing requirements within 500 characters.
   - It keeps validating strictly (commands/plan.md:128-132).
3. Update every restatement of the gate.
   - skills/ptp-archive-and-deploy/SKILL.md:94-97
   - skills/ptp-archive-and-merge-to-master/SKILL.md:96 and :119-123
   - The spec requirements that call the gate absolute:
     - openspec/specs/review-severity/spec.md:430-436 and :454-458
     - openspec/specs/archive-and-deploy/spec.md:222-223
4. Do the release work the project CLAUDE.md asks for.
   - Bump plugin.json and marketplace.json from 0.51.1.
   - Add a row to the README changelog.

## Assumptions

- "This should not block" means the >500-character warning must not block the archive.  It does not mean "one failing story should not stop the loop".
- Only this one warning is tolerated.
  - Dropping `--strict` wholesale would also admit the missing SHALL/MUST warning and the scenario-step warnings (validator.js:265-269 and :979-981).
- Detection: read the strict run's findings and match this message.
  - An equal test: plain `validate` passes and every strict finding is the length warning.
  - Nothing like this exists in the repo today.
- The fix belongs in the ptp plugin, not in the 34 stories of epic 0584.
  - That epic is in another workspace, on branch app-dashboard-tuning.
- The stories were planned and applied on an older OpenSpec, before an upgrade.
  - Apply also stops on a strict failure (agents/ptp-apply.md:45-46).
  - This cannot be verified from the ptp repo.
- Main specs may then hold requirements over 500 characters.
  - This is consistent with 0110 (openspec/changes/archive/2026-12-19-0110_01_upgrade-openspec-2-compat/proposal.md:23).
  - Nothing in ptp strict-validates main specs.
- `/ptp:archive-force` stays as it is.
  - It also bypasses the tasks-complete gate.
  - It is scoped to abandoned changes (skills/ptp-archive-force/SKILL.md:12 and :30-31).
- Open question 1: tolerate only the length warning, or every strict-only warning?  Assumed: only the length warning.
- Open question 2: should a story that genuinely fails still stop the loop, or be skipped?  Assumed: it still stops (commands/archive.md:124-126).
  - Skipping risks archiving half of a RED/closing pair (skills/ptp-artifact-contract/SKILL.md:92-94).
- Open question 3: should apply's strict preflight and final check get the same tolerance (agents/ptp-apply.md:45 and :57, commands/apply.md:51 and :62)?  Assumed: no, the archive family only.
- Open question 4: should `/ptp:status` and plan review stop flagging such a change (commands/status.md:73 and :84, commands/review-plan.md:115)?  Assumed: no, they stay unchanged.
  - So status may show "invalid" for a change that archive accepts.
- Open question 5: always on, or behind a config key?  Assumed: always on, with one warning line per archived change.
- Open question 6: should the tolerated warning be recorded durably, for example in stages/archive.json (commands/archive.md:90-93)?  Assumed: no, the terminal report only.

## Source

Captured via /ptp:prompt-write on 2026-12-20.
