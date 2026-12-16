# Design — 0061_01_workspace-init-command

## Decisions

**This change adds no `tests/cli/*.json` case.** `0060_01` pinned its contract with command-case fixtures because its subject was a script the harness
could spawn. This change's subject is a command an agent executes by reading prose, so there is
nothing for `node <script>` to run and no fixture shape that could grade it. Its rules are pinned two
other ways: `skills/ptp-workspace-init/behavior-tests.md` asserts over the skill body under the
harness's existing fixture shape, and `scripts/check-prompt-budgets.js` proves the
command/skill/router registration is internally consistent.

The one executable fact the whole contract rests on — that `npx -y openspec init --tools none .`
creates exactly `openspec/changes/archive/` and `openspec/specs/`, and that
`scripts/ptp-resolve-workspace.js` then returns that directory as the workspace root — is verified
directly in a temporary tree by its own task, rather than asserted from the skill's own text. That
keeps the assumption falsifiable by something other than the document that states it.

## Invariants

`skills/ptp-run-at-model/SKILL.md`'s audit row is a **closed enumeration** — "The only `haiku` site" —
not a description of a tendency. Adding a second `haiku` site makes that sentence false, so the row is
rewritten to name both sites rather than left to age into a wrong claim that a later reader would take
as evidence. The invariant this records for later changes: a change naming a new target at a tier the
audit already enumerates updates that row in the same change, because the audit's only value is its
completeness.
