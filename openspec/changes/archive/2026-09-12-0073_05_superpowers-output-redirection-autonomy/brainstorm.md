# Brainstorm — superpowers output redirection + autonomy (0073_05)

## Decision

Layer a **workspace-root-aware output-path override + autonomy-suppression clause** onto the
`superpowers:<x>` arms that `0073_04` restores, editing the **same caller files further** rather than
introducing a separate instruction block. The clause is added **only at the output-producing (writing)
arms** — the arms that had the pre-removal override — and is scoped **per command type**, because each
writing command targets a different ptp workspace-relative path. The no-commit / no-approval-gate
suppression for the non-writing review-family arms is left to the generic directive `0073_03` already
carries into every main-run prompt; `0073_05` adds explicit per-site text only where a **path** must be
named, which is the one thing the generic directive cannot carry (it says "the ptp target named in this
prompt" — this slice is what names it).

### Why per-command-type, not one shared block

The pre-removal override was itself per-command-type, not shared: `205cfe4^:commands/brainstorm.md:88`
redirected the design doc to `openspec/changes/<change-id>/brainstorm.md`;
`205cfe4^:commands/brainstorm-only.md:51` to `openspec/brainstorms/YYYY-MM-DD-<topic>-brainstorm.md`;
`205cfe4^:commands/plan.md:63` overrode the brainstorming doc into the change folder and consumed
`writing-plans` output into `tasks.md` (never a `docs/plans/` file). Three writing surfaces, three
targets. A single shared block cannot state one target, so the clause stays co-located with each arm.

### Where the clause sits relative to 0073_04 and 0073_03

- **Relative to `0073_04`:** the clause **extends the same restored `superpowers:<x>` branch line**
  (the one already carrying the literal `tdd-plugin=superpowers` marker). It rides inside that arm — "when
  the directive names `tdd-plugin=superpowers`, invoke `superpowers:<x>` **and** write its output to
  `<ptp target>`, don't commit, don't gate." It is not a new top-level step.
- **Relative to `0073_03`:** the `0073_03` directive line (carried per spawn prompt) already states the
  generic posture — "Write every Superpowers artifact to the ptp target named in this prompt (never
  `docs/superpowers/...`), do not commit, and do not stop for a human approval gate." `0073_05`
  **discharges the "ptp target named in this prompt" promise** by naming the concrete path at each
  writing site. The two are complementary: `0073_03` is the session-level statement of intent, `0073_05`
  is the per-site concrete target + reinforcement.

## Exact wording of the redirect/suppress clause

Each writing arm carries the literal marker `superpowers-output-override` (greppable, self-documenting,
distinct from `0073_04`'s `tdd-plugin=superpowers` branch marker with which it is co-located). Two
variants:

**Path-override variant** (brainstorm family + plan writing-plans):

> `superpowers-output-override` (`tdd-plugin=superpowers`): override Superpowers' default output path —
> write the design doc to `<workspace root>/openspec/changes/<change-id>/brainstorm.md` (the workspace
> root is the one carried **verbatim** into this prompt via `ptp-run-at-model` part (g); anchor to it,
> never re-derive a root, and never write to `docs/superpowers/specs/...` or a repo-relative
> `docs/plans/`). Do **not** `git commit`/`git add` the file and do **not** stop at a human approval
> gate — this run is autonomous and ptp reviews afterward.

with the target swapped per command type:
- **brainstorm / brainstorm-full / plan-multiple / plan (brainstorming)** →
  `<workspace root>/openspec/changes/<change-id>/brainstorm.md`
- **brainstorm-only** → `<workspace root>/openspec/brainstorms/YYYY-MM-DD-<topic>-brainstorm.md`
- **plan (writing-plans)** → the step-by-step plan is **consumed into**
  `<workspace root>/openspec/changes/<change-id>/tasks.md` (and the other OpenSpec artifacts); never a
  `docs/superpowers/plans/...` file. (Matches the pre-removal shape: `writing-plans` output fed
  `tasks.md` inline, `205cfe4^:commands/plan.md:65`.)

**Autonomy-only variant** (systematic-debugging under `/ptp:analyze`): `ptp-analyze` already governs
the analysis-doc path inside the change folder, so no new path is named — only the autonomy line:

> `superpowers-output-override` (`tdd-plugin=superpowers`): the analysis stays in the ptp analysis doc
> under `<workspace root>/openspec/changes/<change-id>/` that `ptp-analyze` already governs — never
> `docs/superpowers/...`. Do **not** `git commit`/`git add` and do **not** stop at a human approval
> gate — this run is autonomous.

The autonomy wording is adapted from ptp's own autonomous-mode language: `commands/plan.md`'s CRITICAL
block (`205cfe4^:commands/plan.md:58-65` — "Do not pause to get user approval", "Do not use
AskUserQuestion") and `skills/ptp-brainstorming/SKILL.md:16-25,62-63` ("ask nothing, use no
user-question tool, wait for no approval"; "no `git commit`, `git add`, or any other git command").

## Sites carrying the clause (writing arms only)

| File | Clause | Target |
|---|---|---|
| commands/brainstorm.md | path-override ×1 (persist step) | change-folder brainstorm.md |
| commands/brainstorm-only.md | path-override ×1 (persist step) | brainstorms/…-brainstorm.md |
| commands/brainstorm-full.md | path-override ×1 | change-folder brainstorm.md |
| commands/plan-multiple.md | path-override ×1 | change-folder brainstorm.md |
| commands/plan.md | path-override ×2 (brainstorming persist + writing-plans) | brainstorm.md / tasks.md |
| commands/analyze.md | autonomy-only ×1 | (ptp-analyze-governed) |
| skills/ptp-brainstorm-full/SKILL.md | path-override ×1 | change-folder brainstorm.md |
| skills/ptp-analyze/SKILL.md | autonomy-only ×1 | (ptp-analyze-governed) |

The clause attaches to the **persist/output action** of each command, not once per restored token — the
pre-removal override appeared once per writing command (at its persist step), and the OUTPUT path is a
property of that action, not of every citation of the skill.

## Arms that get NO 0073_05 text (rely on the 0073_03 directive)

The review-family arms — `receiving-code-review`, `requesting-code-review`,
`verification-before-completion`, `test-driven-development` in `agents/ptp-apply.md`,
`agents/ptp-review.md`, `commands/review-*.md`, `commands/codex-review-*-loop.md`,
`skills/ptp-review-loop/SKILL.md` — write no design doc or plan. Their no-commit / no-approval-gate
posture is fully discharged by the generic `0073_03` directive line carried into their prompts (apply
prompt via `ptp-full-apply.js` and `ptp-run-at-model` part (h); review prompt likewise). Adding
duplicate autonomy text there would restate the generic directive verbatim at 20+ extra sites for no
gain, and risks drift. Documented, not silently skipped.

## Alternatives considered

- **One shared instruction block referenced by every writing site.** Rejected: cannot state a single
  target (three distinct ptp paths), and it would fight the co-located branch-line form `0073_04`
  established.
- **Add the clause to every restored arm including review-family.** Rejected: the review arms produce no
  redirectable artifact, and the generic `0073_03` directive already forbids commit/gate on them;
  per-site text would be pure duplication.
- **Put the override into the `0073_03` directive text itself (name paths there).** Rejected: the
  directive is emitted once per spawn without the per-command path context (it does not know whether the
  run is a brainstorm, a plan, or an analyze), which is exactly why `0073_03` deferred the concrete
  target to "the ptp target named in this prompt" and left naming it to `0073_04`/`0073_05`.

## Assumptions

- `0073_04` lands its restored `superpowers:<x>` branch lines at the sites in its per-file map before
  this slice is applied (declared dependency). `0073_05` edits the same lines further.
- No spec delta here: the two-environment policy that states the override behavior
  ("Superpowers' output-path and auto-commit/approval-gate defaults overridden to ptp's
  workspace-relative targets and autonomous mode") is drafted in the original request §7 and owned by
  `0073_07`, which depends on all slices. Adding a parallel requirement here would duplicate/contradict
  `0073_07` (the concurrent-planning hazard MEMORY warns about). `0073_04`'s minimal
  `superpowers-migration` delta already keeps the repo spec true for the restored tokens; `0073_05` adds
  no new token, only override prose on existing arms, so it needs no delta of its own.
- Build state GREEN: this completes the `superpowers` arm's behavior to be ptp-appropriate; the `ptp`
  default arm is untouched. Part of the contiguous `0073_03`+`0073_04` group, extended by this slice.
