## MODIFIED Requirements

### Requirement: The review run follows a returned restatement

Only when the first run returns a restatement SHALL a second `ptp-run-at-model` run start, at the review target.  It SHALL drive `ptp-review-loop` with `kind=prompt`: Phase 1 with the main agent, then, only after its `DONE` and when the `codex.mode` gate permits, Phase 2 with the reviewer agent on the returned text.

#### Scenario: No restatement means no review

- **WHEN** the restatement run returns no restatement
- **THEN** no review run starts, the state is `failed`, and the held understanding is unchanged

### Requirement: The commands honor the model token and the prompt family

Both commands SHALL accept the `model:` token by reference to `ptp-run-at-model`.  A valid token SHALL set both runs.  Without it, the restatement run SHALL resolve its target per *Scored target* in `family-default-target.md`, and the review run SHALL use the `prompt` family default target, which is never scored.

The caller lists of `ptp-run-at-model`, `ptp-review-loop` and `ptp-codex-mode`, and the no-guard lists of `ptp-branch-guard`, SHALL name both commands.

#### Scenario: An override covers both runs

- **WHEN** `/ptp:prompt-full model:sonnet.medium "<request>"` runs
- **THEN** both main runs execute at `sonnet.medium`

#### Scenario: The review run is not scored

- **WHEN** `/ptp:prompt-full "<request>"` runs with no token and no `models.prompt` entry, and the request scores `sonnet.medium`
- **THEN** the restatement run executes at `sonnet.medium`, and the review run at `opus.high`
