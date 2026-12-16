opus.high

The task count is small and no production code ships, but the work is almost entirely judgment: running
targeted experiments against an installed CLI, reading raw OTLP captures, and then drawing distinctions
that are easy to get subtly wrong and expensive downstream — "observed on the wire" versus "persisted by
the baseline raw record" (only the second decides whether a later re-derivation can route records),
"Codex emitted this" versus "the `codex exec` ptp launched emitted this", and a shortfall that is a
scoped consequence versus one that is a go/no-go. The decision this slice records binds
`0032_06_codex-telemetry` entirely, and the predecessor change failed review precisely because these
questions were answered from a desk. Several rules also cut against the obvious move: an unavailable CLI
must select **no** outcome rather than defaulting to coarse attribution; a mechanism needing a new ledger
field is a no-go rather than a schema proposal; and a proven configuration mechanism must not be vetoed
by a column gap. Opus for the judgment and blast radius of a wrong conclusion; high rather than xhigh
because there is no concurrency, no production state, and no code to get wrong — the risk is analytical,
not implementational.
