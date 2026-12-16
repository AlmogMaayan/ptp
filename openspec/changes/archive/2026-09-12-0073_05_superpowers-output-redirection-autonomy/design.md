# Design — superpowers output redirection + autonomy

## Decisions

**Extend the restored branch line in place, per command type.** `0073_04` restores each
`superpowers:<x>` arm carrying the literal `tdd-plugin=superpowers` marker. This slice appends an
override clause (marker `superpowers-output-override`) to that same arm at the writing sites — no new
step, no shared block. The pre-removal override was itself per-command-type
(`205cfe4^:commands/brainstorm.md:88` → change-folder `brainstorm.md`; `brainstorm-only.md:51` →
`openspec/brainstorms/…`; `plan.md:63` → change-folder, with `writing-plans` output consumed into
`tasks.md`, `:65`): three targets, so one shared block cannot state them.

**Two clause variants.** Path-override (brainstorm family + plan `writing-plans`): "override
Superpowers' default output path — write to `<workspace root>/<ptp target>` (root carried verbatim via
`ptp-run-at-model` part (g); never re-derive; never `docs/superpowers/specs/...` or `docs/plans/`); do
not `git commit`/`git add`; do not stop at a human approval gate — autonomous, ptp reviews afterward."
Autonomy-only (`systematic-debugging` under `/ptp:analyze`): same commit/gate suppression, but no path is
re-named because `ptp-analyze` already governs the change-folder analysis doc. Autonomy wording adapts
`skills/ptp-brainstorming/SKILL.md:16-25,62-63` and pre-removal `plan.md:58-65`.

**Attach to the persist action, once per writing command.** Some files restore multiple
`superpowers:brainstorming` tokens (plan.md ×4, brainstorm.md ×3) — mostly citations. Output path is a
property of the single persist action, so the clause is added once per writing command (twice in plan.md:
brainstorming + writing-plans), mirroring the pre-removal placement. Verification counts the marker per
file, not per restored token.

## Data flow

The override never invents a root. `ptp-run-at-model` part (g)
(`skills/ptp-run-at-model/SKILL.md:226-234`, and the `main=codex` bullet `:595-596`) carries the resolved
workspace root **verbatim** into the spawn prompt; the run "anchors every openspec path … and never
re-derives a root of its own." The clause says `<workspace root>` and cites part (g), composing with that
existing threading — the same root `0073_03`'s part (h) directive references.

## Interfaces

Per-command targets: brainstorm / brainstorm-full / plan-multiple / plan(brainstorming) /
ptp-brainstorm-full → `<root>/openspec/changes/<change-id>/brainstorm.md`; brainstorm-only →
`<root>/openspec/brainstorms/YYYY-MM-DD-<topic>-brainstorm.md`; plan(writing-plans) → consumed into
`<root>/openspec/changes/<change-id>/tasks.md`; analyze/ptp-analyze(systematic-debugging) →
`ptp-analyze`-governed change-folder doc (autonomy-only). Eight files, nine marker occurrences.

## Invariants

- **No new bare `superpowers:` token.** The clause references "Superpowers" (the product), never a
  `superpowers:<skill>` invocation token, so `0073_04`'s conditional-invocation gate (every token on a
  `tdd-plugin=superpowers` marked line) is unaffected and `scripts/ptp-skill-behavior-tests.js` stays
  green (none of the 8 edited files is one of the seven replacement skills).
- **`ptp` default arm untouched.** The override is inside the `superpowers` arm only.

## Alternatives

- One shared referenced block — rejected: cannot state a single target across three paths, and fights the
  co-located branch-line form.
- Clause on every restored arm including review-family — rejected: review arms produce no redirectable
  artifact and the `0073_03` directive already forbids commit/gate there; pure duplication.
- Name paths in the `0073_03` directive itself — rejected: the directive is emitted once without
  per-command path context, which is why it deferred to "the ptp target named in this prompt."

## Migration

Spec boundary with `0073_07`: the validator requires ≥1 delta, so this slice carries one minimal ADDED
**mechanism** requirement in `superpowers-migration` (distinct from `0073_04`'s MODIFIED "No active
runtime surface…" requirement, so no in-flight collision). The holistic two-environment policy — with
output-path/commit/gate overrides — is `0073_07`'s rewrite, which supersedes this. Mirrors how `0073_03`
added mechanism and left policy to `0073_07`.

## Risks

- **Auto-commit leak.** If a writing arm's clause omits the no-commit line, a Superpowers skill could
  `git commit` — a direct violation of ptp's never-auto-commit rule. Mitigated: task 5.1 asserts every
  marker line/clause carries both a no-commit phrase and a no-approval-gate phrase.
- **Review-family arms deliberately untouched** — their commit/gate suppression rides the `0073_03`
  directive carried into apply/review prompts; documented, not an omission.
