## REMOVED Requirements

### Requirement: Codex telemetry reuses the three-mode resolution and adds no second authority

**Reason**: Epic 0085 removes ptp telemetry.  The `-c otel.*` relaxation, its consent-record gate and the ledger bracketing of a read-only `codex exec` window existed only for telemetry.  With them gone, the canonical read-only invocation rule in *Read-only Codex invocations always name model and effort* is the whole rule, and `codex.mode` stays the only authority over whether Codex runs.

**Migration**: None.  Telemetry was off by default, so the constructed `codex exec` line was already the non-telemetry rendering.  A past consent record under the telemetry store is left on disk and nothing reads it.
