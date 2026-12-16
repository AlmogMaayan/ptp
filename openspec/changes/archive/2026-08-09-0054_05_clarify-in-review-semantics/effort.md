sonnet.medium

Documentation prose only: four edited files, five edits, zero executable surface — `tasks.md`'s final
task asserts `git diff -- workflows scripts agents` is empty. The three capability corrections are carried
by spec deltas already authored during planning and applied by `/ptp:archive`, so Tasks 2–4 are read-only
delta verifications that edit nothing. There is no state machine, **runtime** concurrency, security, or
data-integrity exposure, and no schema, transition row, guard, or configuration key moves, so nothing
pulls the MODEL dial to opus; the blast radius is prose a reader consults, not code a runner executes.
The one concurrency the slice does carry is at **planning and archive time**, not at runtime: two of the
deltas are `MODIFIED` restatements, and a sibling slice restating the same requirement would be
overwritten by whichever change archives second (see `proposal.md > Risks & edge cases`). That is
handled by the prescribed pre-archive delta comparison and by Task 0's baseline digests, both of which
are mechanical checks rather than judgment calls, so it does not move the MODEL dial either. Sonnet is
the right capability level.

The EFFORT anchor would be `sonnet · high` — Tasks 2–4 require reading three dense normative spec files
whose requirements cross-reference each other and checking two long `MODIFIED` restatements clause by
clause against the live requirements they replace, which is fiddly and unforgiving. The **round-down
trigger** fires against that anchor: every task names the exact file, the exact sentence to locate, the
end-state wording, what must not be touched, and a `grep` assertion that proves it, so the implementer
transcribes decisions rather than making them — the one open judgment (exact phrasing of the four file
edits) is bounded by quoted target wording in each task. `sonnet · high` therefore rounds down to
**`sonnet · medium`**, one step, per the EFFORT-dial-only rule.

The task ordering constraint (Task 1 before Tasks 5–6, so the README cites a rule its owner already
states) is stated explicitly in `tasks.md` rather than left to be inferred, so it costs judgment rather
than reasoning depth.
