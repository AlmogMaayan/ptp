sonnet.high

Documentation/protocol change only (Markdown skills/commands/specs + two JSON version manifests; no
executable code), but cross-cutting: one shared PRD path constant is referenced by five skills, six
commands, three active delta specs, and the README, and a missed reference leaves a reader pointed at the
old path and falsely reporting "no PRD" (a real correctness bug). The work is well-scoped and mechanical
per task, so Sonnet suffices — but high effort, because the edits must stay consistent across ~16 files,
the `ptp-review-loop` `kind = prd` special-case removal (marker Location, per-kind naming, stable-key,
both terminal-state writes) has several interacting touch points, and the final grep-gate must catch any
straggler. Not Opus: no design judgment remains after this plan — every edit is a specified path rename.
Not xhigh: no concurrency, security, or data-integrity surface.
