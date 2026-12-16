opus.high

Nine task groups spanning a new skill, a new command, two existing single-source-of-truth skills
(`ptp-run-at-model`, `ptp-codex-mode`), the `ptp-full-apply` workflow and its launcher, the
`ptp-config` registry's eight separate enumerations, packaging files, and README — three spec
capabilities in total. Opus is warranted by the blast radius and the data-integrity subtlety: the
append-only two-line ledger protocol exists specifically to survive concurrent writers and crashed
runs, so an implementer who "simplifies" it to one line written at close, or to a rewrite-at-close,
silently reintroduces both a lost-update race and the loss of every unclosed run. High effort is
warranted because the edits interlock rather than stack — the record shape must land in exactly one
file while four others reference it, the gate ordering must be stated identically at every write
point, the workflow must gain timing without gaining an import (its sandbox has no `fs`), and the
`ptp-config` change is only correct if all eight enumerations are updated together. Not xhigh: every
task is a documentation edit against an explicit, fully specified contract with no runtime state
machine and no security surface.
