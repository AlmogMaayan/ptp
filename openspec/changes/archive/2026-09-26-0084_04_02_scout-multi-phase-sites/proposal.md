# 0084_04_02_scout-multi-phase-sites

## Why

The scout gate and the single-run sites only pay off where a brainstorm runs once. `/ptp:brainstorm-full` reads the same area three times: in Phase A, in the Phase 1 main loop, and in the Phase 2 reviewer. `/ptp:plan-multiple` and `/ptp:brainstorm-decompose` run their decompose brainstorm inside beat 2. This slice wires the scout into those multi-run flows, so each flow reads the area once and shares one map.

## Context

Part of splitting `0084_00_brainstorm-decision-quality` into slices; child 2 (last) of the re-cut of `0084_04_brainstorm-scout-gate-and-sites`. This slice depends on `0084_04_01_scout-gate-and-single-run-sites` and `0084_03_brainstorm-scout-core-handdown`.

- By reference, not yet applied:
  - 0084_04_01 owns the `scout:on|off` token and the `brainstorm.scout` key in `skills/ptp-run-at-model/references/scout-prestep.md` § *The scout gate*.
  - 0084_03 owns the *Brainstorm scout pre-step*, part (i), and the map check.
- If 0084_02 has already created `skills/ptp-brainstorm-full/behavior-tests.md`, this slice merges into that file.

## What Changes

- `commands/brainstorm-full.md`: parse and strip `scout:` before anything else, then pass the decision to the skill.
- `skills/ptp-brainstorm-full/SKILL.md`: a `scout` input and a gated `## Scout pre-step` section. The scout runs once, and the same map goes to Phase A and to Phase B. A map that cites the change's own folder is dropped for Phase B.
- `skills/ptp-review-loop/SKILL.md`: one sentence under the `brainstorm` payload. When the running prompt carries a scout map, the Codex reviewer payload inlines it verbatim, outside the required set. No loop mechanic changes.
- `commands/plan-multiple.md` and `commands/brainstorm-decompose.md`:
  - parse `scout:` in beat 1, fixing its stated order in place;
  - run the pre-step in the outer session on beat 2's call, and hand the map down as part (i);
  - give beat-3 members no map;
  - on fallback, append the stripped token to the invocation again.
- Behavior-test fixtures pin the pre-step, the byte-identical gate-off clauses, and the unchanged brainstorm-full orchestration, including the superpowers dispatch.
- Version, README switch row and changelog.

## Capabilities

- `review-brainstorm`: brainstorm-full holds one scout map across its phases.
- `review-loop`: the brainstorm reviewer payload forwards the running map.
- `plan-multiple` and `brainstorm-decompose`: beat 2 receives the map, and members do not.

## Impact

- With the gate off (the default), every prompt stays byte-identical, and no extra run starts.
- Unchanged:
  - Phase A, the brainstorm-gate, Phase B, role reversal, `review.maxIterations`, terminal states, tallies, the Codex fallback and artifact budgets;
  - `ptp-review-brainstorm-full`;
  - the dispatch line at `skills/ptp-brainstorm-full/SKILL.md:65`.

## Build state

GREEN
