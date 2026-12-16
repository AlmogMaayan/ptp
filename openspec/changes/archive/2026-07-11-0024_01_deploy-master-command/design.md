# Design — `0024_01_deploy-master-command`

This is a documentation/skill change (no executable code). It adds one command file and one skill
that mirror the existing `/ptp:deploy` ↔ `ptp-deploy` and `/ptp:master` ↔ `ptp-master` pairs, plus
three small doc/registration edits and a spec delta. The substance is the precise behavioral
contract of the new command and its exact reuse boundary against the shared `ptp-deploy` skill.

## Component map

| Component | File | Action |
|-----------|------|--------|
| Command | `commands/deploy-master.md` | **add** |
| Skill | `skills/ptp-deploy-master/SKILL.md` | **add** |
| Branch-guard doc | `skills/ptp-branch-guard/SKILL.md` | **modify** (list new command under land-on-master exception) |
| README | `README.md` | **modify** (Shipping section + cheat sheet) |
| Plugin manifest | `.claude-plugin/plugin.json` | **modify** (version `0.1.34` → `0.1.35`) |
| Marketplace manifest | `.claude-plugin/marketplace.json` | **modify** (version `0.1.34` → `0.1.35`, kept in sync with `plugin.json`) |
| Spec delta | `openspec/changes/0024_01_deploy-master-command/specs/deploy/spec.md` | **add** |

Commands are auto-discovered from `commands/*.md` and skills from `skills/*/SKILL.md` — neither
`plugin.json` nor `.claude-plugin/marketplace.json` enumerates commands/skills, so no registry edit
is needed **beyond bumping the `version` field that both manifests carry** (the repo's release
convention keeps the two versions in lockstep — see the prior version-bump commit touching both).

## The reuse boundary (single source of truth)

`ptp-deploy` **Phase `deploy` / step 7** is the canonical CI/CD-trigger action. `ptp-deploy-master`
does **not** copy those steps — it names and references them, so a future change to step 7 (e.g. a
new detection heuristic) flows to both without a second edit. Concretely, the new skill documents:

> Resolve the deploy workflow and dispatch it exactly as `ptp-deploy` Phase `deploy` (step 7): use
> `deploy.workflow` if set, else auto-detect `.github/workflows/*.yml` matching
> `deploy`/`release`/`publish` (prefer `deploy.yml`); if it declares `workflow_dispatch`,
> `gh workflow run <wf> [-f k=v …]` with `deploy.inputs`, then `gh run watch <run-id>`.

The **one divergence** it must state explicitly: `ptp-deploy` step 7 has a non-dispatch fallback
("identify the run the merge push triggered on the base branch"). That fallback does **not** apply
here — `/ptp:deploy-master` performs no push/merge, so there is no triggered run to adopt. A
non-`workflow_dispatch` workflow therefore becomes a STOP, not a fallback.

## Control flow (skill)

```
config read (deploy.workflow, deploy.inputs only)      # typos → defaults, never crash
  ↓
preconditions (read-only; abort before ANY action):
  1. gh present + authenticated ................... else STOP (install / gh auth login)
  2. inside a git repo ........................... else STOP
  3. HEAD == master/main ......................... else STOP → run /ptp:master first
  4. clean tree (porcelain --untracked-files=all)  else STOP → commit/stash or /ptp:deploy
  ↓
resolve deploy workflow (deploy.workflow | auto-detect)
  ├─ none found ......................... report "no deploy action detected"; STOP (graceful)
  ├─ found, not workflow_dispatch ....... STOP "cannot trigger a non-dispatchable workflow on master"
  └─ found, workflow_dispatch:
        gh workflow run <wf> [-f k=v …]  (deploy.inputs)
        gh run watch <run-id>  → capture conclusion
          ├─ success → report success
          └─ failure → report failing run + logs (NO deploy-fix loop)
  ↓
terminal report (workflow, run id + conclusion / skip / refuse reason; nothing committed/pushed)
```

No `land` phase: HEAD is already a clean `master`, so there is nothing to switch to or pull.

## Model + effort wiring

`/ptp:deploy-master` runs its skill via `ptp-run-at-model` at **`sonnet.medium`**, matching the rest
of the deploy family (`/ptp:deploy`, `/ptp:merge-to-master`, `/ptp:master` all use `sonnet.medium`).
The command's outer session runs only the two cheap guaranteed-abort preconditions (on-master, `gh`)
before spawning, exactly as `commands/deploy.md` does.

## Branch-guard classification

`/ptp:deploy-master` joins the **`/ptp:master` land-on-master exception** category in
`skills/ptp-branch-guard/SKILL.md`, not the ship-from-a-feature-branch category. Rationale: it
operates on `master`, authors no ptp/OpenSpec artifact, cuts no branch, and commits nothing —
running the guard would cut a throwaway `ptp/<…>` branch and defeat the command. The edit adds one
sentence to that section naming the new command alongside `/ptp:master`.

## Consistency surfaces (house-style parity)

The new files must match existing wording/structure so the family reads as one system:
- command file front-matter (`description`, `argument-hint`, `disable-model-invocation: true`) and
  the three-step "outer preconditions → run-at-model → relay" body, per `commands/deploy.md`;
- skill front-matter (`name`, `description`) and section layout (Purpose, Configuration,
  Branch safety, Preconditions, The action, Terminal report, Hard rules), per `skills/ptp-deploy`;
- README entry tone parallel to the `/ptp:merge-to-master` paragraph;
- spec-delta format matching `openspec/specs/deploy/spec.md` and the archived merge-to-master delta.

## Testing / verification

No executable code, so verification is by inspection + the OpenSpec validator:
- `npx -y openspec validate 0024_01_deploy-master-command --strict` passes.
- Manual read-through confirms the five refusal paths and the happy path are each documented with a
  distinct message, and that the reuse reference (not a copy) of step 7 is present.
- `git diff` confirms `ptp-deploy` skill and the three existing deploy command files are untouched.

## Rollback

Pure additive markdown plus one localized doc edit and a version bump. Rollback = delete
`commands/deploy-master.md` and `skills/ptp-deploy-master/`, revert the `ptp-branch-guard`/README
edits, and restore the version. No data or state migration.
