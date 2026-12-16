opus.medium

32 tasks across seven files — two new (`skills/ptp-telemetry-setup/SKILL.md`, `commands/telemetry-setup.md`),
four edited (the 3459-line `ptp-telemetry` monolith, the `/ptp:telemetry` router, `ptp-config`,
`ptp-run-at-model`), one
explicitly verified-not-modified (`scripts/ptp-otel-sink.js`) — plus one spec capability, a seam that
must be reconciled against a concurrently-planned sibling slice, and twenty-one `§13.x` cross-references
that fail silently if the move is done wrong. That cross-cutting reach and the fidelity requirement on
a credential-writing procedure keep the MODEL dial at opus.

Effort lands on `medium` via the "broad blast radius, but `tasks.md` leaves no design judgment open"
row: every task names the file, the concrete edit, and how to verify it, the §22.3 seam is pinned in
`design.md` §3, and task 1.4 resolves the sibling-dependency ambiguity before any §22 edit is made —
so the implementer transcribes decisions rather than making them. The round-down is already built into
that row and is not applied a second time. The work is prose relocation, not concurrency, invariant,
security, or migration *implementation*, so the executional-risk carve-out does not force it back up.
