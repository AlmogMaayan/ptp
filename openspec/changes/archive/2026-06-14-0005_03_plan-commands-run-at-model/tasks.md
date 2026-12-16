# Tasks — 0005_03 plan commands run at model

## 1. Adopt run-at-model in `commands/plan.md`
- [x] 1.1 In `commands/plan.md`, keep BOTH the "Branch safety (first step)" section (`ptp-branch-guard` preamble) and step 1 (pick the change id) running in the **outer** session, with their current ordering unchanged: "Branch safety (first step)" stays literally first (on `master` it lazily reads the step-1 id to name the branch, per `commands/plan.md:19`), then step 1's id allocation. Do not reorder them and do not move either into the subagent.
- [x] 1.2 Change the execution of steps 2–6 so they run via `ptp-run-at-model` at `opus.high`: after the branch guard + id allocation, invoke `ptp-run-at-model` with target `opus.high` and a work description that instructs the subagent to perform steps 2–6 (Superpowers brainstorming + writing-plans, author the OpenSpec artifacts, `npx -y openspec validate <id> --strict`, write `effort.md` and `TLDR.md`, then STOP and report).
- [x] 1.3 In that work description, note that the subagent's own `ptp-branch-guard` check is a no-op (HEAD is already on the feature branch) and it must NOT attempt to launch `ptp-branch-prep`.
- [x] 1.4 Preserve every existing output and rule of `plan.md`: required `proposal.md` sections, autonomous-mode contract (no clarifying questions), the STOP-before-implementation rule, and the final report shape (change id, files created, validation result, recommended apply settings, next command). Only the executing model changes.

## 2. Adopt run-at-model in `commands/plan-multiple.md`
- [x] 2.1 In `commands/plan-multiple.md`, keep the "Branch safety (first step)" section (`ptp-branch-guard` preamble, run once up front), the epic allocation, and step 1's **"implementation already started" STOP** (the guaranteed abort) running in the **outer** session, before any spawn.
- [x] 2.2 Change the execution of the remaining work so it runs via `ptp-run-at-model` at `opus.high`: invoke `ptp-run-at-model` with target `opus.high` and a work description covering the decomposition (autonomous `superpowers:brainstorming`), the split-or-fall-back decision, the monolithic-plan deletion if applicable, the per-slice `ptp:plan` invocations + cross-reference confirmation, and the final STOP + report.
- [x] 2.3 In that work description, state EXPLICITLY that the per-slice `ptp:plan` delegation is an **inline Skill invocation in the subagent's own context — NOT an Agent/Workflow spawn** — so it is not a second nesting level and must stay inline. Also note the subagent's own branch guard is a no-op and must NOT launch `ptp-branch-prep`.
- [x] 2.4 Preserve every existing output and rule of `plan-multiple.md`: the no-umbrella-doc rule, the cross-reference-in-each-proposal rule, the "do not force a split / fall back to single plan" rule, the "never chain `/ptp:apply`" rule, dependency ordering, and the final report shape. Only the executing model changes.

## 3. Spec delta
- [x] 3.1 Create `openspec/changes/0005_03_plan-commands-run-at-model/specs/run-at-model/spec.md` with a `## ADDED Requirements` section and one `### Requirement:` that plan and plan-multiple run at `opus.high` via `ptp-run-at-model`, using the same delta format as `openspec/changes/0005_01_shared-run-at-model-skill/specs/run-at-model/spec.md`.
- [x] 3.2 Include four `#### Scenario:` blocks: (a) `/ptp:plan` runs in an `opus.high` subagent without prompting to switch the session model; (b) `/ptp:plan-multiple`'s outer branch guard runs before the spawn so the subagent's guard no-ops; (c) the per-slice `ptp:plan` delegation inside the subagent is an inline Skill invocation, not a forbidden nested Agent/Workflow spawn; (d) `/ptp:plan-multiple`'s "implementation already started" STOP aborts in the outer session without spawning the subagent.

## 4. Version bump (patch-from-current, not hardcoded)
- [x] 4.1 Bump the `version` field in `.claude-plugin/plugin.json` by one patch from whatever is current at apply time (do NOT hardcode a number; if current is `0.1.9`, this becomes `0.1.10`).
- [x] 4.2 Bump the `version` field in `.claude-plugin/marketplace.json` (the plugin entry) to the SAME value as `plugin.json`.

## 5. Verification (maps to Success criteria)
- [x] 5.1 `commands/plan.md` contains `ptp-run-at-model` and `opus.high`; "Branch safety (first step)" still precedes the `ptp-run-at-model` invocation; step 1 (id allocation) is still in the outer session.
- [x] 5.2 `commands/plan-multiple.md` contains `ptp-run-at-model` and `opus.high`; "Branch safety (first step)" + the "implementation already started" STOP are still outer; the doc states the per-slice `ptp:plan` delegation is an inline Skill call (not a nested spawn).
- [x] 5.3 `openspec/changes/0005_03_plan-commands-run-at-model/specs/run-at-model/spec.md` exists with the ADDED requirement and four scenarios.
- [x] 5.4 `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` carry the same, bumped patch version.
- [x] 5.5 `npx -y openspec validate 0005_03_plan-commands-run-at-model --strict` passes.
