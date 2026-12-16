opus.medium

Model is `opus` on blast radius, not diff size: the two edits land in `commands/plan.md`, the file
that governs how every future ptp change is planned, and it is reached by `/ptp:plan`,
`/ptp:plan-multiple`, and `/ptp:full-plan` — wording that over- or under-reaches would degrade all
future planning, and the rule must interlock with two sibling slices without contradicting them.
Effort is `medium` because the anchor row here is exactly `opus · medium` (broad reach and contract
subtlety, but `tasks.md` leaves no design judgment open): every task names the file, quotes the exact
replacement text verbatim, and states the `grep` / `git diff` / `openspec validate` check that
discharges it, so the implementer transcribes decisions rather than making them. Per the rubric's
"not applied twice" clause the `opus · medium` row already reflects the round-down, so the effort dial
is taken as written and not lowered again. The risk is not executional — no concurrency, security,
auth, or data migration is involved; all four changed regions are prose in Markdown.
