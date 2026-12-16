sonnet.high

The hard part of this change is already done and written down. The investigation — which required
grepping a 265 MB compiled Claude Code binary for the emitter, then standing up an OTLP dump server
and running paired headless sessions differing in exactly one environment variable — is what carried
the real uncertainty, and it terminated in a captured wire payload rather than an inference. The
implementer is not being asked to discover the attribute key. They are being handed
`tool_parameters` → `full_command`, the four-step resolution order with the reasoning for each step,
the finding that the emission gate `OTEL_LOG_TOOL_DETAILS` is a second and independent defect, and
the exact code for both the helper and the chain. `plan.md` carries every test in full source with
its expected output.

What remains is careful transcription into three sites in one file plus prose in two more, and the
judgment left is local rather than architectural. An implementer must not read the payload's
`bash_command` field as a synonym for the record's `bash_command` extra — the names are identical and
the trap is real, but it is flagged three separate times (proposal, design, and an inline code
comment the plan supplies verbatim). They must keep the JSON parse total, but the guard set is
enumerated and unit-tested case by case. They must match a conservative house style — no `??`, no
`?.` — which is stated as a global constraint with the verification (zero occurrences in 2,974 lines)
already performed. None of these needs a model that can hold a large design in tension; they need one
that reads the plan and does not improvise.

`high` rather than `medium` because two failure modes are silent and neither is caught by a type
system or a linter. Reading the head token instead of the full line produces code that passes a
casual test on `git status`, fails only on compound commands, and — because the raw store is
append-only — discards the text permanently, so the mistake is unrecoverable rather than merely
wrong. And shipping the sink half without the `setup` half produces a change that looks complete,
passes every unit test, and fixes the bug for nobody; the plan's own live-verification step is the
only thing that catches it, and an implementer under time pressure is exactly who skips a step that
requires a Claude Code restart. `high` effort is what makes the implementer actually run Task 6
rather than reason that the unit tests suffice.

Not `opus` because there is no open architectural choice, no file being restructured, no
cross-component contract being negotiated, and no prose whose exact wording changes system behavior.
The one genuinely debatable decision — whether the eighth environment key belongs in ptp's
confirm-first `setup` block at all, given it causes full command lines to be recorded — is escalated
explicitly in the brainstorm's assumptions and flagged for the reviewer rather than left for the
implementer to settle. If a reviewer overturns it, that is a planning-stage reversal, not an
implementation-stage one.
