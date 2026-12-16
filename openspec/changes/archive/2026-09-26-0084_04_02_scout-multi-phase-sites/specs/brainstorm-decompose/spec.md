## ADDED Requirements

### Requirement: brainstorm-decompose scouts for beat 2 only

`/ptp:brainstorm-decompose` SHALL parse the `scout:on|off` token exactly as `/ptp:plan-multiple` does,
its beat-1 ordering SHALL name that parse in sub-step (1), and it SHALL follow `/ptp:plan-multiple`'s beat-2 scout-map rule by reference: with the gate `on`, one
outer-session scout pre-step runs on beat 2's call and beat 2 carries the map as part (i). No beat-3
`/ptp:brainstorm` member SHALL carry part (i), and a fallback `/ptp:brainstorm` SHALL receive the
stripped token again when one was given. With the gate `off`, every prompt SHALL be byte-identical to
today's.

#### Scenario: Members brainstorm without the map

- **WHEN** `/ptp:brainstorm-decompose scout:on <request>` splits into two slices
- **THEN** beat 2 carries the map, and neither `/ptp:brainstorm` member prompt carries part (i)

#### Scenario: Fallback keeps the token

- **WHEN** beat 2 returns `BRAINSTORM-DECOMPOSE-FALLBACK` for `scout:on <request>`
- **THEN** the single `/ptp:brainstorm` is invoked with `scout:on` appended again
