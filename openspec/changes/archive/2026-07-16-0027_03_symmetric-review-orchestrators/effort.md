opus.high

Cross-cutting change across roughly a dozen orchestrator command/skill prompts plus the
ptp-full-run.js workflow, where the two-phase Superpowers-then-Codex assumption is replicated. Each
edit is small but the invariants are unforgiving: the default path must stay byte-identical
(preserved terminal/skip strings) and the machine terminalState enum must not change or the
convergence gate breaks. Broad blast radius and easy-to-get-subtly-wrong default-preservation
warrant Opus at high effort.
