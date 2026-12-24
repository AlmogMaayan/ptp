# ptp-prompt-full Specification

## Purpose

Define /ptp:prompt-full and /ptp:prompt-fix-full, which restate a request or merge a correction and have both reviewers review and fix that restatement before the user sees it.

## Requirements

### Requirement: Two commands review a restatement before showing it

ptp SHALL provide `/ptp:prompt-full "<free text>"` and `/ptp:prompt-fix-full "<correction>"`.  Each SHALL restate as `/ptp:prompt` or `/ptp:prompt-fix` does, then review and fix that restatement before the user sees it.

One skill, `skills/ptp-prompt-full/SKILL.md`, SHALL own and declare both commands.

#### Scenario: The user sees only the reviewed text

- **WHEN** `/ptp:prompt-full "<request>"` runs and its review changes the draft
- **THEN** the turn relays only the fixed restatement

### Requirement: The restatement run is unchanged draft work

The first main run SHALL be `ptp-prompt-draft`'s restatement run, payload and read-back unchanged.  The outer session SHALL hold back its relay, lesson append and ask.

#### Scenario: A correction with nothing held

- **WHEN** `/ptp:prompt-fix-full` runs and nothing is held
- **THEN** its text is reviewed as a first request, and no lesson is recorded

### Requirement: The review run follows a returned restatement

Only when the first run returns a restatement SHALL a second `ptp-run-at-model` run start, at the review target.  It SHALL drive `ptp-review-loop` with `kind=prompt`: Phase 1 with the main agent, then, only after its `DONE` and when the `codex.mode` gate permits, Phase 2 with the reviewer agent on the returned text.

#### Scenario: No restatement means no review

- **WHEN** the restatement run returns no restatement
- **THEN** no review run starts, the state is `failed`, and the held understanding is unchanged

### Requirement: The rubric checks the restatement against request and code

`ptp-prompt-full` SHALL hold the review rubric.  It SHALL check the text against request and code.  On a correcting turn the request SHALL be the correction plus the understanding held before that turn.

Style, missing design detail and learned-insight marks SHALL NOT be findings.

#### Scenario: A lost earlier point is a finding

- **WHEN** a correcting restatement drops a point the correction did not touch
- **THEN** the review raises it, and the fix restores it

### Requirement: Refusals come before any run

The outer session SHALL refuse before any main run on an invalid or duplicate `model:` token, on empty text, and when the reviewer is Codex, `codex.mode` is `required` and `codex` is not on PATH.  A refusal SHALL leave the held understanding unchanged.

It SHALL resolve `codex.mode` once and pass the decision to the review run.

#### Scenario: Required Codex is missing

- **WHEN** `codex.mode` is `required` and the Codex reviewer is not on PATH
- **THEN** the state is `refused`, and no main run starts

### Requirement: The held steps run once on the final text

After the review, the outer session SHALL relay the final text with its state and tally, append any lesson, then ask, naming `/ptp:prompt-fix-full`.

Only a correcting `/ptp:prompt-fix-full` turn SHALL record a lesson, by the `ptp-prompt-draft` rules and with source `prompt-fix`.

#### Scenario: A correcting turn records one lesson

- **WHEN** a correcting `/ptp:prompt-fix-full` runs under `learn-only`
- **THEN** one lesson is appended, after the relay and before the ask

### Requirement: An unfinished review still relays the latest text

When the review is capped or fails, the outer session SHALL relay and hold the latest text either run returned.  It SHALL name the terminal state, or `REVIEW FAILED` when there is none, and list the open findings.  A missing tally SHALL print as `Review tally: unknown`.

#### Scenario: The Codex phase breaks

- **WHEN** Phase 1 is `DONE` and Phase 2 breaks before it returns a terminal state
- **THEN** the turn relays and holds Phase 2's text if returned, else Phase 1's, with state `REVIEW FAILED`

### Requirement: The commands honor the model token and the prompt family

Both commands SHALL accept the `model:` token by reference to `ptp-run-at-model`.  A valid token SHALL set both runs.  Without it, the restatement run SHALL resolve its target per *Scored target* in `family-default-target.md`, and the review run SHALL use the `prompt` family default target, which is never scored.

The caller lists of `ptp-run-at-model`, `ptp-review-loop` and `ptp-codex-mode`, and the no-guard lists of `ptp-branch-guard`, SHALL name both commands.

#### Scenario: An override covers both runs

- **WHEN** `/ptp:prompt-full model:sonnet.medium "<request>"` runs
- **THEN** both main runs execute at `sonnet.medium`

#### Scenario: The review run is not scored

- **WHEN** `/ptp:prompt-full "<request>"` runs with no token and no `models.prompt` entry, and the request scores `sonnet.medium`
- **THEN** the restatement run executes at `sonnet.medium`, and the review run at `opus.high`

### Requirement: The commands persist no artifact

Neither command SHALL write a file, except the lesson append and its input file.  Neither SHALL allocate an epic, run the branch guard or start a follow-on command.

#### Scenario: A full turn on master

- **WHEN** `/ptp:prompt-full "<request>"` runs on `master`
- **THEN** `git status` and the branch are unchanged
