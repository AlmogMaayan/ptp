## ADDED Requirements

### Requirement: A brainstorm reviewer payload forwards the running scout map

When the run executing `ptp-review-loop` with `kind=brainstorm` carries a scout map as
`ptp-run-at-model` part (i), every `codex`/`brainstorm` payload SHALL inline that map verbatim under
its `Scout map — INDEX, NOT EVIDENCE` header on every iteration, as prompt context outside the
required set that SHALL NOT serve as a finding's evidence. With no map, the payload SHALL be
unchanged. The required set, the iteration steps, the terminal states, the tally, the Codex fallback
and the artifact budget SHALL be unchanged.

#### Scenario: The Codex reviewer receives the held map

- **WHEN** Phase 2 runs a Codex brainstorm review inside a Phase B run that carries a scout map
- **THEN** each iteration's payload holds `brainstorm.md`, the cited excerpts and the verbatim map, and a finding cites code rather than a map line

#### Scenario: No map, no change

- **WHEN** the running prompt carries no part (i)
- **THEN** the `codex`/`brainstorm` payload is byte-identical to today's
