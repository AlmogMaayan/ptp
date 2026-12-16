sonnet.high

Documentation/skill change across ~5 files (no executable code, no concurrency or
security surface). The work is well-specified by tasks.md, which keeps the model dial at
sonnet rather than opus. Effort is high, not medium, for two reasons: (1) the core edit
modifies the *shared* ptp-deploy skill, and the deploy-phase skip must be gated strictly on
the new merge-only mode so /ptp:deploy and /ptp:deploy-pr-approved are provably unchanged —
a regression-sensitive edit that needs careful read-through; (2) the change must stay
consistent in wording and behavior across five surfaces (command file, ptp-deploy skill,
ptp-branch-guard skill, deploy spec delta, README), matching existing house style. That
cross-file consistency plus the shared-skill regression risk warrant high deliberation even
though no single task is algorithmically hard.
