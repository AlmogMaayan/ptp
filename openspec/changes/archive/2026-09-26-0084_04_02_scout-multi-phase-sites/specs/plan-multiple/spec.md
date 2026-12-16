## ADDED Requirements

### Requirement: The decompose run receives the scout map and members do not

`/ptp:plan-multiple` SHALL parse and strip the `scout:on|off` token in beat 1, in the same position as
the `parallel:` parse and on every path, per `ptp-run-at-model`'s scout gate, and SHALL refuse an
invalid token before the branch guard; beat 1's ordering SHALL name the `scout:` parse in sub-step
(1) and SHALL skip only the `parallel:` parse under a supplied posture. With the gate `on`, the outer session SHALL run the brainstorm
scout pre-step on beat 2's `ptp-run-at-model` call, only after beat 1 has passed, and beat 2 SHALL
carry the checked map as part (i) in both directions, inline in `$WORK_PROMPT` under
`roles.main=codex`. No beat-3 member SHALL carry part (i). A fallback `/ptp:plan` SHALL be invoked
with the stripped `scout:` token re-appended when one was given. With the gate `off`, every prompt
SHALL be byte-identical to today's.

#### Scenario: One scout for the decompose run

- **WHEN** `/ptp:plan-multiple scout:on <request>` splits into three slices
- **THEN** one scout runs before beat 2, beat 2 carries its map, and none of the three member prompts carries part (i)

#### Scenario: A guaranteed abort spawns no scout

- **WHEN** beat 1's "implementation already started" STOP fires with the gate `on`
- **THEN** no scout is spawned
