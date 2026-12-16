# Tasks — 0005_01 shared run-at-model skill

## 1. Create the shared skill
- [x] 1.1 Create `skills/ptp-run-at-model/SKILL.md` with frontmatter (`name: ptp-run-at-model`, one-line single-source-of-truth `description`) mirroring `ptp-branch-guard`/`ptp-codex-mode`.
- [x] 1.2 Write `## Purpose` — deterministic model+effort needs a sub-context; this skill owns the spawn-and-relay.
- [x] 1.3 Write `## Which commands use this skill` — the epic adoption list by target; note read-only commands skip the branch-guard step but still wrap; this slice wires `archive`, `archive-force`, `master` at `sonnet.medium`.
- [x] 1.4 Write `## The contract` — the ordered mechanism: (1) outer abort-preconditions first, (2) `ptp-branch-guard` in the outer session for write-capable commands (subagent cannot launch `ptp-branch-prep`), deferring the run/skip decision to `ptp-branch-guard`, (3) resolve target (`<model>.<effort>` literal or read line 1 of `effort.md`, default `opus.high` noted), (4) spawn ONE foreground Agent-tool subagent at the resolved `model` with a prompt carrying the effort directive + the work instruction + the no-op-branch-guard note + the relay instruction, (5) wait and relay verbatim in meaning.
- [x] 1.5 Write `## Effort as a prompt directive` — the mapping table mirroring `workflows/ptp-full-run.js` `effortDirective` (`xhigh`/`high`/`medium`/`low` + unknown→high); state it is a soft hint.
- [x] 1.6 Write `## Result relay` — three distinguishable terminal states (`completed`, `refused`, `needs-human-action` with reason + follow-up command); session surfaces summary/reason and, for needs-human-action, the follow-up command. Keep general (0005_02 fills the deploy case).
- [x] 1.7 Write `## Nesting caveat` — commands whose work itself spawns a subagent/Workflow need inline handling; forward-reference the deploy trio in 0005_02; note this slice's three commands have no nested spawn.
- [x] 1.8 Write `## Hard rules` — never spawn before the outer branch guard; never swallow a STOP/refusal; never hardcode per-command target; effort is a prompt directive not a parameter; one foreground subagent (not a fan-out, not a background Workflow).

## 2. Adopt in the three sonnet.medium commands
- [x] 2.1 Edit `commands/archive.md`: replace the step-1 `ptp-model-effort-check` invocation with running the archive work via `ptp-run-at-model` at `sonnet.medium`. Keep in the **outer session, in this order**: (a) change-id resolution / empty-selector disambiguation (the branch guard needs the resolved id); (b) the `ptp-branch-guard` preamble; (c) the non-interactive gate **inspection** that builds the confirmation payload — tasks-complete check, `openspec validate --strict`, and whether spec deltas exist / `--skip-specs` applies; (d) the two interactive confirmations (step-3 review-clean confirm, step-4 "confirm the action", now backed by that payload). Then spawn the subagent to run only the **already-confirmed** archive operation (CLI archive or manual fallback) + report; re-enforce tasks-complete/validation as hard refusals inside the subagent and ensure refusals relay.
- [x] 2.2 Edit `commands/archive-force.md`: replace the step-1 `ptp-model-effort-check` invocation with running the non-interactive `ptp-archive-force` delegation via `ptp-run-at-model` at `sonnet.medium`. Keep in the outer session: selector resolution, the `ptp-branch-guard` preamble, **and the empty/all scope-confirmation STOP** (interactive, must precede the spawn). Because the scope-confirm lives inside the `ptp-archive-force` skill, ensure the subagent does **not** re-trigger it: have the subagent invoke `ptp-archive-force` with the already-resolved list and `from_all = false` (skill skips its scope stop and does not re-resolve), or perform the force-archive loop inline. Keep the bypassed-gate reporting.
- [x] 2.3 Edit `commands/master.md`: replace the step-2 `ptp-model-effort-check` invocation with running the `ptp-master` work via `ptp-run-at-model` at `sonnet.medium`; preserve the "branch safety not applicable" exemption note and the STOP-after rule.
- [x] 2.4 Verify `commands/deploy.md` and `commands/merge-to-master.md` are unchanged and still reference `ptp-model-effort-check`; verify `skills/ptp-model-effort-check/SKILL.md` still exists.

## 3. Spec, docs, version
- [x] 3.1 Create the spec delta `openspec/changes/0005_01_shared-run-at-model-skill/specs/run-at-model/spec.md` with `## ADDED Requirements` and the requirements/scenarios from the design.
- [x] 3.2 Add a README Skills-table row for `ptp-run-at-model` (match the existing table format).
- [x] 3.3 Bump version 0.1.8 → 0.1.9 in `.claude-plugin/plugin.json`.
- [x] 3.4 Bump version 0.1.8 → 0.1.9 in `.claude-plugin/marketplace.json`.

## 4. Verification (maps to Success criteria)
- [x] 4.1 `skills/ptp-run-at-model/SKILL.md` contains all required headings (Purpose, Which commands use this skill, The contract, Effort as a prompt directive, Result relay, Nesting caveat, Hard rules).
- [x] 4.2 `archive.md`, `archive-force.md`, `master.md` each contain `ptp-run-at-model` and `sonnet.medium` and no longer contain `ptp-model-effort-check`.
- [x] 4.3 `skills/ptp-model-effort-check/SKILL.md` still exists; `deploy.md` and `merge-to-master.md` still reference it.
- [x] 4.4 Both manifests read `0.1.9`; README has the `ptp-run-at-model` row.
- [x] 4.5 `npx -y openspec validate 0005_01_shared-run-at-model-skill --strict` passes.
