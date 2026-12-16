# run-at-model Specification

## ADDED Requirements

### Requirement: The never-write-a-setting rule gains exactly one named exception

The system SHALL preserve in force the hard rule in `skills/ptp-run-at-model/SKILL.md` that ptp never
writes `fastMode`, or any other Claude Code setting, to any settings file. That rule SHALL be amended
only to name a single exception: `/ptp:telemetry setup`.

The amendment SHALL state that the exception is confirm-first and interactive, that it writes only the
telemetry `env` block and preserves every other key, and that it exists because telemetry requires
process-start environment variables which no read-only advisory can supply. It SHALL NOT generalize to
any other setting, any other command, or any automatic path.

Every other ptp step SHALL continue to follow the declare, verify read-only, advise, never-auto-enable
posture unchanged, including the `fast:` preflight, which SHALL remain purely advisory.

#### Scenario: The exception is named and bounded

- **WHEN** the hard rule in `skills/ptp-run-at-model/SKILL.md` is read
- **THEN** it names `/ptp:telemetry setup` as its only exception, states that the exception is
  confirm-first and limited to the telemetry environment block, and does not extend to any other
  setting or command

#### Scenario: Fast mode remains advisory

- **WHEN** the `fast:` preflight runs and finds fast mode disabled
- **THEN** it advises without writing, exactly as before this change, and no settings file is modified

#### Scenario: No automatic path writes a setting

- **WHEN** any ptp command runs without an explicit user confirmation
- **THEN** no Claude Code setting is written, regardless of the resolved telemetry mode

### Requirement: The spawn boundary runs the telemetry auto-start preamble

`skills/ptp-run-at-model/SKILL.md` SHALL run the telemetry auto-start preamble defined in
`skills/ptp-telemetry/SKILL.md` in the same per-invocation slot the `fast:` preflight occupies — after
step 4 (main-agent role resolution) and before step 5 (the main run), ahead of the ledger open the
telemetry capability places at the same boundary, so that the receiver is listening before the first
span of the run it observes.

The skill SHALL **reference** the preamble rather than restating its steps, exactly as it references the
branch guard, so the auto-start contract remains defined in exactly one file.

The preamble SHALL be incapable of affecting the skill's own contract: it SHALL NOT block or alter
target resolution, role resolution, the spawn, the effort directive, or the relayed terminal state, and
a telemetry failure of any kind SHALL leave the skill's behavior and terminal state identical to
running with telemetry off, its output differing by at most the one non-blocking advisory line the
telemetry capability permits.

"Does not delay" SHALL be expressed as a bound rather than an absolute, since a port probe and a
process launch cannot cost literally nothing: the preamble SHALL perform **at most two pre-launch**
port probes — one conditional old-port identity probe when the store's lockfile names a different port,
and one probe of the configured port — each a single attempt with a **250 ms** timeout and **no**
retries.

A launch SHALL be followed by a **bounded readiness wait**, not by no wait at all. "Launch and proceed
immediately" would contradict this requirement's own purpose — the receiver is started here precisely
so it is listening before the spawn emits spans, and a process that has not yet bound its socket drops
them. The bound SHALL be stated as real numbers rather than as "short", or the permitted delay is not
checkable: the wait SHALL poll on a **250 ms start-to-start cadence** — each interval containing that
poll's own 250 ms timeout, so attempts never overlap or drift past the cadence — for at most **8**
attempts and under a hard overall deadline of **2 seconds**, whichever comes first. It SHALL poll
the identity endpoint rather than assume readiness from process creation, and SHALL end the moment the
endpoint answers. These readiness polls are the only probes permitted beyond the pre-launch budget
above, and they occur only after a launch.
When the cap elapses first, the preamble SHALL emit the single advisory and proceed — it SHALL NOT
extend the wait, retry the launch, or block the spawn. Beyond that bounded window it SHALL NOT wait on
the receiver at any point. It SHALL write no Claude Code setting and SHALL NOT invoke
`/ptp:telemetry setup`, leaving the never-write-a-setting rule and its single named exception intact.

When `telemetry.mode` does not resolve to `on`, the preamble SHALL return after its configuration read
without probing a port, starting a process, or emitting output, so the skill is byte-identical to its
pre-change behavior.

#### Scenario: The preamble runs before the spawn

- **WHEN** `ptp-run-at-model` runs with telemetry on and configured and no receiver listening
- **THEN** the auto-start preamble runs after role resolution and before the main run, so the receiver
  is up before the spawn emits spans

#### Scenario: The preamble cannot change the relay

- **WHEN** the auto-start fails for any reason
- **THEN** the skill's target resolution, spawn, and relayed terminal state are unchanged, and the
  failure surfaces only as the single non-blocking advisory line, with no retry and no wait beyond the
  stated bounded readiness window

#### Scenario: The contract is referenced, not restated

- **WHEN** `skills/ptp-run-at-model/SKILL.md` is read
- **THEN** it points at `ptp-telemetry` for the auto-start steps rather than duplicating the mode gate,
  the environment verification, the port probe, or the lockfile rules
