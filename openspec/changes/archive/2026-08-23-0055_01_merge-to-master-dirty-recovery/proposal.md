# 0055_01 — `/ptp:merge-to-master` recovers a dirty base branch

## Why

`/ptp:merge-to-master` aborts whenever HEAD is `master`/`main`, and justifies it with a claim about the
**working tree** — "there is nothing to merge from the base branch" — while actually testing the
**branch**. On a dirty base branch that claim is false: there *is* something to land. The user gets a
hard STOP plus a manual chore (stash → cut a branch → pop → re-run) that ptp already automates in
`ptp-branch-prep` for every other write-capable command.

The refusal is correct exactly once: when the tree is clean. Then `git add -A` would stage nothing, no
commit could be produced, and a merge really is a no-op. This change makes the refusal say what it
means by testing what it claims.

## What Changes

- **`commands/merge-to-master.md`** — step 1's outer preconditions become: `gh` auth → branch check →
  on the base branch, classify the tree with `git status --porcelain --untracked-files=all`. Clean ⇒
  today's hard STOP, verbatim. Dirty ⇒ derive a feature-branch name from the pending work, run the
  `ptp-workflow-cache-heal` step, launch `Workflow({ name: 'ptp:ptp-branch-prep', args: { branch, base,
  description } })` **in the outer session**, wait, gate on the result, then continue into the unchanged
  merge-only pipeline. The "Branch safety — special case" section and the "refuses to run on
  `master`/`main`" hard rule are re-scoped to the clean case.
- **`skills/ptp-branch-guard/SKILL.md`** — the single "Deliberate ship-from-a-feature-branch exception"
  paragraph splits into an **unconditional** exemption (`/ptp:deploy`, `/ptp:deploy-pr-approved`) and
  `/ptp:merge-to-master`'s **conditional** one. A fourth case is added to "Branch naming (decide from
  context)" for a no-argument command deriving a name from the dirty tree.
- **`skills/ptp-deploy/SKILL.md`** — precondition 3, the "Branch safety — special case" section, and the
  "Never run on the base branch" hard rule gain a `mode == merge-only` arm. `mode == deploy` is
  **byte-for-byte unchanged**.
- **`README.md`** — the `/ptp:merge-to-master` ship-table row stops importing the refusal via "Same as
  `/ptp:deploy`" and states the conditional behavior itself.
- **`openspec/specs/deploy/spec.md`** — three requirements MODIFIED: "Refuses to run on the base branch",
  "Merge-to-master ship variant without the deploy action", and "Deploy trio runs at a deterministic
  model via run-at-model".
- **Nothing else.** No change to `workflows/ptp-branch-prep.js`, `skills/ptp-run-at-model/SKILL.md`,
  `openspec/specs/run-at-model/spec.md`, or `skills/ptp-archive-and-deploy/SKILL.md`.

## Context

Three premises were verified against the real files before planning; all three held, one with a
consequence worth carrying forward.

**`ptp-branch-prep` already restores the stash.** `workflows/ptp-branch-prep.js` step 1 stashes with
`git stash push -u` (untracked included) and step 5 runs `git stash pop` onto the newly cut branch,
setting `stashRestored` and leaving a conflicting stash in place rather than dropping it. Its declared
return shape is `{ branch, onBranch, created, stashed, stashRestored, baseUpdated, notes }` with
`branch` and `onBranch` required; the JS additionally returns `{ branch: '', error: … }` for a missing
branch name and `{ branch, onBranch: false, error: … }` when the agent returns null. **No branch-prep
change, flag, or new capability is needed.**

**`run-at-model` needs no delta.** `openspec/specs/run-at-model/spec.md` says "The run/skip decision for
the branch guard SHALL defer to `ptp-branch-guard` (e.g. `/ptp:master` remains guard-exempt)" — `/ptp:master`
is an illustration, not an enumeration, and a conditional guard decision is still a deferral. Its
scenario is scoped to "a non-exempt write-capable wrapped command", which the dirty-base case now
satisfies rather than contradicts. `skills/ptp-run-at-model/SKILL.md`'s spawn-prompt clause (c) selects
its arm by *whether step 2 ran the guard*, not by command name, so it also needs no edit.

**`/openspec/` is gitignored in this repo** (`.gitignore` line 24; `git ls-files openspec` returns
nothing). Two consequences: the `openspec/changes/<id>/` branch-naming case is dormant here (though
correct for the many repos that track `openspec/`), and — more usefully — it confirms
`--untracked-files=all` **without** `--ignored` is the right classifier, because that is exactly the set
`git add -A` would stage. "Dirty" therefore means "the pipeline's commit will be non-empty", keeping the
gate and the commit in lockstep.

## Goals

1. `/ptp:merge-to-master` on a **dirty** base branch lands the work automatically, with no manual git.
2. `/ptp:merge-to-master` on a **clean** base branch keeps today's hard STOP, verbatim.
3. A failed or partial branch prep **never** reaches the pipeline's `git add -A`.
4. Recovery reuses `ptp-branch-prep` unchanged.
5. `/ptp:deploy`, `/ptp:deploy-pr-approved`, and `/ptp:archive-and-deploy` are behaviorally untouched.

## Non-goals

- Extending dirty-tree recovery to `/ptp:deploy`, `/ptp:deploy-pr-approved`, or
  `/ptp:archive-and-deploy` — they keep refusing on the base branch unconditionally.
- Any change to `workflows/ptp-branch-prep.js` or to the branch-prep contract.
- Any change to the merge-only pipeline after the spawn (commit → push → PR → fix loop → approval gate →
  merge → delete → land).
- A config knob to enable/disable recovery.
- Base-branch detection beyond the existing `master`/`main` set.
- Interactive confirmation of the recovery.

## Alternatives considered

**A. Ask the user to confirm before recovering** (outer-session `AskUserQuestion`). *Tradeoff:* it makes
the blast radius of committing an unrelated dirty `master` explicit, at the cost of turning an
autonomous command into an interactive one — inconsistent with `/ptp:deploy`, which already `git add
-A`s an entire tree unasked, and disruptive inside `/ptp:backlog-run`-style chains. **Rejected**; the PR
itself is the human checkpoint, and the moved paths are disclosed in the report instead.

**B. Add a "recover" flag or a new capability to `ptp-branch-prep`.** *Tradeoff:* it would make the
recovery explicit at the call site, at the cost of a second code path through git plumbing pinned at
`haiku` precisely because it has one verifiable outcome. **Rejected and disproved** — reading the
workflow shows the stash-and-restore already exists, so the flag would gain nothing.

**C. Recover inline with plain Bash in the outer session** (`git stash push -u` → `checkout -b` →
`pop`). *Tradeoff:* saves one workflow round-trip and sidesteps the `Workflow()` nesting constraint, at
the cost of duplicating `ptp-branch-prep`'s logic and its failure semantics (pop conflicts, non-fatal
pull failure) in a second place that will drift. **Rejected.**

**D. Extend recovery to the whole deploy trio.** *Tradeoff:* internal consistency, at the cost of
auto-recovering an accidental dirty `master` straight into a **production deploy** — a materially larger
blast radius than a PR-gated squash merge. **Rejected**; the asymmetry is documented by *splitting* the
branch-guard exception paragraph rather than generalizing it.

**E. Status quo — tell the user to stash manually or run `/ptp:full`.** *Tradeoff:* zero implementation
cost, at the cost of leaving an error message that is factually wrong on a dirty tree and a manual
sequence ptp automates everywhere else. **Rejected.**

## Design

Only the **outer session, before the spawn** changes. Ordering: (1) `gh` authenticated — else STOP, so a
guaranteed abort never leaves a throwaway branch; (2) `git rev-parse --abbrev-ref HEAD` — not
`master`/`main` ⇒ today's path unchanged; (3) on the base branch, `git status --porcelain
--untracked-files=all` — empty ⇒ today's STOP verbatim; (4) non-empty ⇒ derive the branch name, run the
`ptp-workflow-cache-heal` Bash step, launch `ptp-branch-prep` in the outer session (a subagent cannot:
one-level Agent nesting), wait; (5) apply the gate; (6) on pass only, spawn `ptp-run-at-model` at
`sonnet.medium` for the unchanged merge-only pipeline.

**The gate** — continue if and only if the return is non-null, has no `error`, has `onBranch === true`,
and is not (`stashed === true` **and** `stashRestored !== true`). Anything else is a hard STOP that
writes nothing and spawns nothing. `stashRestored` is checked only when `stashed` is true because the key
is optional and absent on a clean prep. This gate is the change's highest-risk element: the pipeline's
very next action is `git add -A && git commit`, so a leaked `onBranch: false` commits onto the base
branch and a leaked stash-pop conflict commits, pushes, and PRs the conflict markers themselves.

**Branch naming** gains a fourth case for a no-argument command deriving from the dirty tree: one
`openspec/changes/<id>/` prefix ⇒ `ptp/<change-id>`; several sharing an epic ⇒ `ptp/epic-XXXX`;
otherwise a ≤5-kebab-word summary of the changed paths.

See `design.md` for the full architecture, the exact gate semantics, and the derivation rules.

## Risks & edge cases

- **Gate leak (critical).** A failed prep followed by `git add -A` commits conflict markers or commits to
  `master`. Handled by the four-condition closed gate and an unconditional STOP — never "warn and
  continue". This deliberately states a rule stronger than `ptp-branch-guard`'s existing "surface a
  stash-pop conflict before proceeding", because this caller commits everything immediately.
- **Unrelated dirty `master` is committed and merged (high).** Accepted, documented, disclosed in the
  terminal report; the PR is the checkpoint. Alternative A weighed and rejected.
- **Scope leak into `mode == deploy` (high).** Scoping is by **mode**, never by command name;
  `/ptp:archive-and-deploy` drives `ptp-deploy` in `deploy` mode and is therefore untouched. Verified by
  asserting the unchanged `deploy`-arm strings still exist byte-for-byte.
- **Absent `stashRestored` on a clean prep (medium).** Would cause a spurious STOP if read as `false`;
  the gate predicates it on `stashed === true`.
- **Malformed derived branch name (medium).** `git status` prints paths relative to the cwd, renames
  appear as `R  <old> -> <new>`, and paths with special characters are quoted. The rule specifies
  top-level-relative paths, taking the rename destination, unquoting, and the existing lowercase-kebab /
  single-`ptp/`-segment constraint.
- **Derived branch already exists (low).** Accepted: `ptp-branch-prep` switches to it and pops the stash
  on top, matching its documented behavior everywhere else in ptp.
- **`gh` unauthenticated on a dirty base branch.** STOPs before the prep, so no throwaway branch is left
  behind.
- **Ignored-only dirt.** Classifies as clean ⇒ hard STOP ⇒ correct, since `git add -A` would stage
  nothing.
- **Detached HEAD.** Not `master`/`main`; the existing feature-branch path runs, unchanged.
- **Doc drift (medium).** The README row imports the refusal transitively via "Same as `/ptp:deploy`";
  it is rewritten rather than left to inherit.

## Impact

- **Affected specs:** `deploy` (3 requirements MODIFIED). No other capability changes; `run-at-model` was
  checked and confirmed already generic.
- **Affected code:** `commands/merge-to-master.md`, `skills/ptp-branch-guard/SKILL.md`,
  `skills/ptp-deploy/SKILL.md`, `README.md`.
- **Explicitly unaffected:** `workflows/ptp-branch-prep.js`, `skills/ptp-run-at-model/SKILL.md`,
  `openspec/specs/run-at-model/spec.md`, `skills/ptp-archive-and-deploy/SKILL.md`, every `mode == deploy`
  path, the `deploy` config schema.
- **Migration:** none. No state, no data, no config. Behavior on a feature branch and on a clean base
  branch is identical to today, so no user action is required and nothing in flight breaks.
- **Rollback:** `git checkout --` the four edited files and delete the change folder. Rollback must be
  all-or-nothing across them: reverting the command while leaving the skill/spec edited would leave a
  documented-but-unimplemented behavior.

## Success criteria

Automatable (each is verified by a `tasks.md` checkbox):

1. `npx -y openspec validate 0055_01_merge-to-master-dirty-recovery --strict` exits 0.
2. `commands/merge-to-master.md` contains the clean-tree STOP verbatim, the dirty-tree classification
   command, the `ptp-workflow-cache-heal` step **before** the `Workflow({ name: 'ptp:ptp-branch-prep' …
   })` call, and all four gate conditions; it retains no unconditional "refuses to run on
   `master`/`main`" claim.
3. `skills/ptp-branch-guard/SKILL.md` has two distinct exception paragraphs — an unconditional one naming
   `/ptp:deploy` and `/ptp:deploy-pr-approved`, and a conditional one naming `/ptp:merge-to-master` — and
   a fourth branch-naming case covering all three derivation rules.
4. `skills/ptp-deploy/SKILL.md`'s `deploy`-mode precondition-3 sentence is present byte-for-byte
   unchanged, and a `merge-only` arm names the outer session as the only place recovery can happen.
5. `README.md`'s `/ptp:merge-to-master` row states the conditional behavior without relying on "Same as
   `/ptp:deploy`" to carry the refusal.
6. The four explicitly-unaffected files are unchanged. For the three **tracked** ones,
   `git diff --quiet -- workflows/ptp-branch-prep.js skills/ptp-run-at-model/SKILL.md
   skills/ptp-archive-and-deploy/SKILL.md` exits 0. `openspec/specs/run-at-model/spec.md` is
   **gitignored** here (`.gitignore` line 24), so git is blind to it and a `git diff --quiet` over that
   path exits 0 whether or not it was edited; it is checked instead by comparing a content hash taken
   before the first edit against one taken after the last.

Non-checkbox notes (real intent with no automated equivalent — recorded here rather than as an
un-tickable task):

7. **Live end-to-end rehearsal of the recovery** — standing on a dirty `master` in a scratch clone,
   running `/ptp:merge-to-master`, and observing the branch cut, the stash pop, the PR, and the squash
   merge — cannot be performed by the implementing agent: it requires a real remote, a real `gh` session,
   and a real PR merge. It is left to whoever next exercises the command.
8. **The conflicting-stash-pop STOP observed against a genuine conflict** likewise needs a contrived
   real-repo conflict against a moving base; the implementing agent verifies only that the documented
   gate condition and its STOP text are present.
9. **Readability of the split branch-guard paragraphs** — that a reader lands on the right rationale for
   the right command — is a judgment call for review, not a grep.

## Source

Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0055_01_merge-to-master-dirty-recovery\brainstorm.md`
