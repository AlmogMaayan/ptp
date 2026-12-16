opus.high

The work is entirely prose — one new skill, a config-registry extension, three spec deltas, and
README updates — but two of its tasks carry real blast radius and real judgment. The `run-at-model`
amendment (task 4) edits the single clause that governs how *every* ptp command spawns work; wording
it a shade too wide would silently licence parallel apply, which the change explicitly forbids, so
the exclusion clause and its scenario must be written with care rather than transcribed. The
`ptp-parallel-fanout` contract itself (task 2) is a safety argument about concurrent writers on a
shared working tree, where a vague condition is worse than no condition — the four conditions,
the token-never-overrides-safety ordering, and the join-then-gate trade all need precise language.
Opus for the cross-cutting spec surface and the subtlety of the safety wording; `high` rather than
`xhigh` because nothing executes, the design is already settled in `design.md`, and the remaining
tasks (registry enumeration across eight surfaces, README, verification greps) are mechanical
consistency work with an explicit checklist. Rounded up from `sonnet.high` on the spec-amendment
blast radius: this file's wording is inherited by every later slice of the epic.
