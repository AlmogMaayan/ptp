opus.high

`tasks.md` carries ~50 tasks across eight sections and reaches 21 reference points repo-wide — a
cross-cutting blast radius that puts the MODEL dial on opus regardless of how mechanical any single
edit is: a rule deleted from the router with no home in a leaf is a silent behavior regression, and
nothing in this repo would catch it.

The round-down trigger does **not** fire. This slice is planned against eight sibling slices that had
not landed when it was written, so several tasks deliberately leave design judgment open to the
implementer: task 1.4 and 3.1 defer the section-fate inventory to "whatever shipped wins", task 2.2
requires deciding whether a missing rule is a stray bullet or a defect to report, and task 5.2
requires reading each leaf's actual numbering rather than a number this plan could name. The
implementer is making decisions, not transcribing them.

Effort stays `high` rather than `xhigh`: there is no concurrency, no security surface, no data
migration, and no runtime state — every edit is prose or a version string, and rollback is a
`git checkout` of eight files.
