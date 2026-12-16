## REMOVED Requirements

### Requirement: The telemetry report is a set-capable selector consumer

**Reason**: Epic 0085 removes `/ptp:telemetry report` with the rest of the telemetry capability, so the selector has no such consumer.

**Migration**: None.  The selector grammar is unchanged, and every remaining set-capable consumer resolves selectors exactly as before.
