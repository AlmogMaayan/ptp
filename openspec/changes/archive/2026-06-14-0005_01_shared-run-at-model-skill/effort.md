opus.high

This slice authors `ptp-run-at-model`, the load-bearing contract that the four other epic-0005
slices depend on: the spawn ordering (branch-guard-before-spawn), the effort-as-prompt-directive
mapping, the result-relay terminal states, and the nesting caveat must all be precise, because any
ambiguity propagates into deploy/plan/review/apply adoption. The work is markdown-only with no
concurrency or data-integrity surface, so effort is `high` rather than `xhigh`; but the cross-cutting
blast radius and the need for exact, non-drifting contract prose (matching the established
`ptp-branch-guard`/`ptp-codex-mode` style) warrant `opus` over `sonnet`. The three command edits are
mechanical, but must preserve each command's existing gates/branch-guard ordering while relocating
the work into the subagent — judgment, not rote.
