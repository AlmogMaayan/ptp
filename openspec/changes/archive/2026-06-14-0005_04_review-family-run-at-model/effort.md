opus.high

Model: opus. Although every edit is plugin text (no executable code), this is the largest slice of
epic 0005 — 12 command files plus a spec delta, two manifests, and a README note — and it is the
most interaction-heavy. Getting the per-command outer-precondition / branch-guard split exactly
right (7 write-capable commands keep the outer `ptp-branch-guard`; 5 read-only commands must NOT gain
one) and correctly wrapping the two dual-reviewer orchestrators *whole* (not per-phase) requires
holding the `ptp-run-at-model`, `ptp-branch-guard`, `ptp-codex-mode`, and `ptp-review-loop` contracts
in mind simultaneously across all 12 files — cross-cutting judgment that warrants opus.

Effort: high. Each command edit is individually mechanical, but they are not independent: the same
wrap step must be inserted at the right point relative to each command's distinct precondition set
(codex --version, codex.mode resolution, single-change + non-empty-tree gates, empty-arg review-all
default), and the must-preserve list (loop cap 5, rejection carry-over, manual/test-only filter,
mode-skip success state, read-only-never-fixes) must survive every edit. The risk is subtle
behavioral drift across many similar-looking files, not deep algorithmic difficulty — high
deliberation per edit, but not the invariant/concurrency stakes that would push to xhigh.
