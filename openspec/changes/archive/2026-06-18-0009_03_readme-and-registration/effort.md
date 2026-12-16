sonnet.low

This slice is pure documentation/registration polish: three additive edits to a single human-facing
markdown file (`README.md` — one selector-table row, one Shipping-subsection command entry, one
Quick-reference-card line plus the card's selectors line) and one manifest verify-no-op (confirm
`plugin.json`/`marketplace.json` carry no command list — auto-discovery — and make no edit). There is no
source code, no logic, no executable test suite, and no interacting contract to get right the first
time. The semantics being documented are fully pinned by the upstream slices — the `epic:all` resolution
text is copied in meaning from 0009_01, and the command description is copied in meaning from the 0009_02
contract — so the apply agent is transcribing already-decided facts into the existing house style, not
designing anything. The exact target sections, the sibling entries to mirror (`/ptp:archive`,
`/ptp:deploy`, `/ptp:merge-to-master`), and the manifest finding are all identified in design.md and
tasks.md, leaving low design judgement. The only care required is matching the established entry format
and not contradicting the upstream slices' wording — mechanical, fully specified work that sits at the
low end of effort on a capable mid-tier model. `sonnet.low` rather than `sonnet.medium` because there is
no correctness-sensitive ordering/priority invariant here (unlike sibling 0009_01's classification
ordering): every task is an additive transcription into a named location with a named template.
