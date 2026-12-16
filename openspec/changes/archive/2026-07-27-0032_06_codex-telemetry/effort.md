opus.xhigh

The hardest tasks are the attribution join and the consented configuration write, and both are the kind
of work that fails silently rather than loudly. The join must route on a positive origin discriminator at
trace-group scope (never the tempting negative predicate), keep correlation and window as claim and
consistency check rather than as alternatives, deliberately *not* inherit the innermost-window tiebreak
on the uncorrelated branch, substitute the near-miss set's `session_id` term, take `agent_role` from the
ledger rather than the span, and distinguish permanently-unattributed records from ones a later `export`
genuinely recovers — every one of which produces plausible-looking wrong rows if implemented naively. The
write is data-integrity sensitive: managed-key replacement that preserves unmanaged keys *inside* the
managed block, refusal without overwrite on an unparseable file, a credential reused and never re-minted
or printed, and a gate on the credential file rather than on the Claude-side answer. Layered on top is a
selector: the first task group reads another change's decision record, re-fits these artifacts to one of
two shapes, and stops outright when the record is missing, undecided, or version-stale — judgment that
cannot be mechanized. The blast radius spans the sink's routing, `setup`, `status`, two skills, the
command file, the README, and three spec capabilities, and the predecessor change failed review on
precisely these distinctions. Opus for the subtlety and cross-cutting reach; xhigh rather than high
because the failure mode throughout is silently misattributed data or a destroyed user configuration,
where extra deliberation materially lowers the risk. (Under shape C the work is far smaller — documentation
plus one `status` line — and `sonnet.medium` would suffice; this recommendation deliberately covers the
shape that carries the risk.)
