sonnet.high

Documentation/skill authoring across ~6 files (new command, new skill, branch-guard doc,
README, spec delta, version bump) with no executable code, no concurrency, and no security or
data-integrity surface — which keeps the model dial at sonnet rather than opus. Effort is high,
not medium, for two reasons: (1) the new skill must precisely mirror an existing behavioral
contract (`ptp-deploy`) while inverting its branch precondition and pruning most phases, and it
must reference — not copy — `ptp-deploy` Phase `deploy` / step 7, correctly stating the single
divergence (a non-`workflow_dispatch` workflow becomes a STOP because there is no push/merge to
adopt a run from); getting that reuse boundary and the five distinct refusal paths exactly right
is easy to get subtly wrong. (2) The change must stay consistent in wording and behavior across
five human-facing surfaces (command file, skill, ptp-branch-guard doc, README, spec delta) in
the established house style. That cross-file precision warrants careful step-by-step reasoning
even though no single task is algorithmically hard and the shared `ptp-deploy` skill is left
untouched (lower regression risk than the analogous merge-to-master change).
