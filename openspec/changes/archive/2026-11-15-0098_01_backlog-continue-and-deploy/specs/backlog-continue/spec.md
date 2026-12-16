## ADDED Requirements

### Requirement: `/ptp:backlog-continue-and-deploy` runs the backlog-continue flow unchanged, then ships

`/ptp:backlog-continue-and-deploy` SHALL be a thin front door over the `ptp-backlog-continue-and-deploy` skill.  It SHALL accept the same argument forms as `/ptp:backlog-continue`.

Before any write or spawn, the skill SHALL STOP when HEAD is `master` or `main`, and SHALL STOP when `gh auth status` fails.

Phase A SHALL run the `ptp-backlog-continue` flow exactly as `/ptp:backlog-continue` runs it.  The `ptp-backlog-continue` skill SHALL NOT be edited, and its rule that it never commits, pushes, merges, or deploys SHALL stay.

The skill SHALL run in the outer session and SHALL NOT be wrapped in a `ptp-run-at-model` main run of its own.

#### Scenario: Invoked on the base branch

- **WHEN** `/ptp:backlog-continue-and-deploy` runs while HEAD is `master`
- **THEN** it STOPs before reading the backlog, cuts no branch, writes nothing, and spawns nothing

#### Scenario: The continue phase is unchanged

- **WHEN** `/ptp:backlog-continue-and-deploy` runs on a feature branch with a `blocked` candidate
- **THEN** target selection, sign-off, re-verification, the archive drive, and the `done` write happen exactly as `/ptp:backlog-continue` performs them

### Requirement: Deploy runs only after the bare flow settled every prefix

Phase B SHALL run only when the bare flow settled every prefix in the candidate's `changeEpics`, each archived in this invocation or found absent.

Phase B SHALL NOT run after the issue-text flow, after a `phase:apply` invocation, after any refusal that fires before every prefix settled, or when any prefix stalled at re-verification or archive.  In each of those cases the report SHALL say the deploy was not reached.

The outcome of the board `done` write SHALL NOT gate Phase B.  A write that is partial, refused over drift, or `unresolved-commit` SHALL be reported as the backlog-continue flow reports it, and the deploy SHALL still run.

When every prefix was already absent, Phase B SHALL still run, and the report SHALL say nothing was archived in this invocation.

#### Scenario: A prefix stalls

- **WHEN** one prefix fails its `openspec validate --strict` re-verification
- **THEN** no deploy runs, and the report names the stalled prefix and says the deploy was not reached

#### Scenario: Issue text is given

- **WHEN** `/ptp:backlog-continue-and-deploy "the button is misaligned"` runs
- **THEN** the issue-text fix pass runs as it does today, no deploy runs, and the report says the deploy was not reached

#### Scenario: The done write does not complete

- **WHEN** every prefix archived but the `done` write ends partial
- **THEN** the report carries that write's verdict, and the deploy still runs

### Requirement: The deploy runs once and its terminal state is relayed

Phase B SHALL run `ptp-deploy` exactly once, on the current feature branch, through one `ptp-run-at-model` run at `sonnet.medium` with start phase `commit` and mode `deploy`.

The skill SHALL relay the deploy's terminal state.  `completed` SHALL produce a ship summary.  `refused` SHALL be reported as a failure, never as success.  `needs-human-action` SHALL report the reason, the PR URL, and the follow-up `/ptp:deploy-pr-approved`.

The skill SHALL NOT approve its own PR and SHALL NOT use `--admin`.  A deploy that fails SHALL NOT revert `done`; after a `complete` `done` write the report SHALL say the epic was archived and marked done but not shipped.

#### Scenario: Approval required

- **WHEN** after a `complete` `done` write the deploy returns `needs-human-action` because branch protection requires a review
- **THEN** the report gives the PR URL and `/ptp:deploy-pr-approved`, and the entry stays `done`

#### Scenario: Deploy refused

- **WHEN** after a `complete` `done` write the deploy returns `refused` because its fix-loop budget ran out
- **THEN** the report states the refusal reason, says the work was archived and marked done but not shipped, and names `/ptp:deploy` as the next step
