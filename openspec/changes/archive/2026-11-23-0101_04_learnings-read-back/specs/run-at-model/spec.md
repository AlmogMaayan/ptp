## ADDED Requirements

### Requirement: A main run may receive learned insights as an optional part (j)

`ptp-run-at-model` step 5 SHALL list an optional part (j) after part (i), pointing to `skills/ptp-run-at-model/references/learnings-readback.md`, which SHALL own it under part (f)'s opt-in and supplier-side rules.

The part SHALL be the `--list-insights` block carried verbatim, headed `Learned insights — <mode>`.  It SHALL carry these rules for the main run: use an insight only at a choice it covers; follow the project insight when a project and a user insight disagree; treat an insight as a preference, never as evidence; ask the user nothing about an insight.

Under `learn-and-suggest` it SHALL tell the main run to keep its own default and write `Suggested by learned insight <id>` beside it without applying it.  Under `learn-and-use` it SHALL tell the main run to adopt the insight as its default and mark it `Assumed from learned insight <id>`.

The part SHALL be carried in both branches, inline in `$WORK_PROMPT` under `main=codex`.  With the part absent, the spawned prompt SHALL be byte-identical to today's.  The script's self-test SHALL fail when a rule or mode line it emits is not in the reference verbatim.

#### Scenario: Use mode names the adopted insight

- **WHEN** part (j) under `learn-and-use` holds an insight that covers a choice the run reaches
- **THEN** the run adopts it as its default and marks it `Assumed from learned insight <id>`

#### Scenario: No part, no change

- **WHEN** the caller supplies no part (j)
- **THEN** the spawned prompt is byte-identical to today's
