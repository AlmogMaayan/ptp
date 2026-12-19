## ADDED Requirements

### Requirement: Each agent() call carries its effort natively

`workflows/ptp-full-apply.js` SHALL pass the resolved effort as the `effort` option of every `agent()` call: the apply spawn, the first review spawn and the escalated review re-spawn.

The apply effort SHALL be read by strict membership in `low`, `medium`, `high` and `xhigh`, with `high` as the fallback, the same way the review effort is read.  A supplied apply effort that is rejected SHALL be recorded in the per-story log line.

`effortDirective()` SHALL return only the line `Work at **<effort>** effort.`, naming the same token that is passed as `effort`, with no deliberation sentence.

The script SHALL NOT state that `agent()` has no effort parameter.

#### Scenario: The apply spawn carries the story's effort

- **WHEN** a story's resolved apply target is `sonnet.medium`
- **THEN** its apply `agent()` call carries `effort: 'medium'`, and its apply prompt carries `Work at **medium** effort.` with no deliberation sentence

#### Scenario: The review and escalated review spawns carry their own effort

- **WHEN** a story's review target is `sonnet.high` and its review escalates to the fix target `opus.xhigh`
- **THEN** the first review `agent()` call carries `effort: 'high'`, and the escalated re-spawn carries `effort: 'xhigh'`

#### Scenario: An unrecognized apply effort falls back to high

- **WHEN** a story entry carries `effort: 'max'`, `effort: 'HIGH'` or a non-string effort
- **THEN** its apply `agent()` call carries `effort: 'high'`, its effort line names `high`, and the per-story log line records the rejected value without halting the run
