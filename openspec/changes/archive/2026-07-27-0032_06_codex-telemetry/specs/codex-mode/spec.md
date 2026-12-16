# codex-mode Specification

## ADDED Requirements

### Requirement: Codex telemetry reuses the three-mode resolution and adds no second authority

Codex telemetry SHALL reuse `skills/ptp-codex-mode/SKILL.md`'s existing three-mode resolution verbatim and SHALL NOT introduce any second authority over whether Codex runs.

The rationale SHALL be recorded rather than assumed: two authorities can disagree about whether Codex
ran, and the resulting failure is a report that confidently shows zero Codex time when Codex ran
normally — worse than no report at all.

`skills/ptp-codex-mode/SKILL.md` SHALL gain one short reference stating that a mode-skipped Codex phase
produces no Codex ledger run and no Codex span rows, reported through the existing non-silent-skip rule.
That reference SHALL point at `skills/ptp-telemetry/SKILL.md` rather than restating the telemetry record
shape.

The canonical `codex exec` flag-append rule and the three resolver pseudocode blocks SHALL remain
textually unchanged, **except** for exactly the invariant relaxation `0032_05_codex-telemetry-scope-spike`'s
decision record explicitly decided and documented, which SHALL be restated in this
change's artifacts naming precisely what is added to the invocation and citing that record.

That relaxation, as the record decided it, is: repeated **`-c` arguments confined to the `otel.*` key
space** MAY be appended to a `codex exec` invocation — no environment variable, no configuration file, and
no key outside `otel.*` — and **only when telemetry is on**. Whenever `telemetry.mode` is off, and
whenever the repository-scoped telemetry-consent record does not record consent, a constructed
`codex exec` command line SHALL be byte-identical to the one telemetry-off would produce.

#### Scenario: A mode-skipped Codex phase records nothing

- **WHEN** `codex.mode` resolution skips the Codex phase
- **THEN** no Codex ledger run and no Codex span rows are produced, and the skip is reported through the
  existing non-silent-skip rule

#### Scenario: The resolvers and the flag-append rule are unchanged except by the decided relaxation

- **WHEN** `skills/ptp-codex-mode/SKILL.md` is compared before and after the change
- **THEN** the flag-append rule block and the three resolver blocks differ only by the decided
  `-c otel.*` relaxation, and by nothing else

#### Scenario: No telemetry-specific Codex authority is added

- **WHEN** the configuration surface is inspected
- **THEN** `codex.mode` alone decides whether Codex runs, and no telemetry-specific authority over that
  question exists alongside it — a telemetry-wiring opt-in that only changes which rows are produced not
  being such an authority
