opus.high

Eleven task groups, all read-side, but the hardest ones are genuine algorithms rather than edits.
Critical-path reconstruction is a graph problem — group by trace, build a parent forest from
`parent_span_id`, take the longest dependent chain, then union intervals across traces — and it needs a
labelled fallback when the forest is disconnected, which is a real possibility because span shapes are
only fully known after slice 2's spike. Opus is warranted because the correctness bar here is
interpretive rather than mechanical: the whole slice exists to stop a plausible-looking wrong number
being reported, so an implementer who quietly emits "other time" by subtraction, or who substitutes an
interval union for a critical path without labelling it, produces something that runs, looks right, and
misleads. Several tasks also leave judgment open — how to group ledger runs into review-loop
iterations, and how to rank repeated tool calls so expensive repetition outranks cheap chatter. High
rather than xhigh because nothing here is concurrent, nothing is security-sensitive, and the only
destructive operation, retention pruning, is tightly bounded to aged files under `raw/` during
`report`; its constraints are enumerated and mechanically checkable.
