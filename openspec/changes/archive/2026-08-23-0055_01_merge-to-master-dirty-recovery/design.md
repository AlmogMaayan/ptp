# Design — 0055_01 `/ptp:merge-to-master` dirty-base-branch recovery

## 1. What kind of change this is

The ptp plugin's product is its markdown commands and skills plus its `openspec/specs/` contracts. So
"architecture" here means **which document owns which rule**, and the primary failure mode is not a
crash but **two documents that disagree**. Every decision below is therefore accompanied by the single
place the rule lives and the places that must only *reference* it.

Ownership after this change:

| Rule | Owner | Referencers |
|---|---|---|
| When a command runs the branch guard vs. is exempt | `skills/ptp-branch-guard/SKILL.md` | `commands/merge-to-master.md`, `skills/ptp-deploy/SKILL.md`, `skills/ptp-run-at-model/SKILL.md` |
| How a feature-branch name is derived | `skills/ptp-branch-guard/SKILL.md` ("Branch naming") | `commands/merge-to-master.md` |
| The prep return shape and the proceed-only-if rule | `skills/ptp-branch-guard/SKILL.md` (general) + `commands/merge-to-master.md` (its stricter, commit-adjacent form) | — |
| The merge-only pipeline itself | `skills/ptp-deploy/SKILL.md` | `commands/merge-to-master.md` |
| Outer-session-before-spawn ordering | `openspec/specs/run-at-model/spec.md` (already generic) | `commands/merge-to-master.md` |

## 2. Control flow (outer session)

Everything below the dashed line is unchanged by this change.

```
/ptp:merge-to-master                                    [OUTER SESSION]
  │
  ├─ P1  gh --version && gh auth status
  │        └─ fail ─────────────────────────→ STOP (install / `gh auth login`)
  │
  ├─ P2  base := git rev-parse --abbrev-ref HEAD
  │        └─ base ∉ {master, main} ─────────→ ✅ proceed to SPAWN   (today's path)
  │
  ├─ P3  git status --porcelain --untracked-files=all      (run at the repo top level)
  │        ├─ empty  ───────────────────────→ STOP: "nothing to merge from the base branch;
  │        │                                          run from the feature branch"   (VERBATIM)
  │        └─ non-empty ↓
  │
  ├─ P4  branch := derive(status paths)                    §4
  ├─ P5  ptp-workflow-cache-heal                           (Bash, idempotent, no Workflow())
  ├─ P6  r := Workflow({ name: 'ptp:ptp-branch-prep',
  │                      args: { branch, base, description } })   ← MUST be the outer session
  │        ...and WAIT for it
  │
  └─ P7  GATE(r)                                           §3
           ├─ fail ─────────────────────────→ STOP, write nothing, spawn nothing
           └─ pass ↓
  ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─
  SPAWN  ptp-run-at-model @ sonnet.medium
           → ptp-deploy, start phase `commit`, mode `merge-only`
           → commit → push → PR → bounded PR-stage fix loop → approval gate
             → squash merge → delete branch → ptp-master land
```

### 2.1 Why the prep must run in the outer session

`ptp-branch-prep` is a **named Workflow**. Claude Code allows one level of Agent nesting, so a
`Workflow()` call from inside the `ptp-run-at-model` subagent throws. `openspec/specs/run-at-model/spec.md`
already states this as the reason the branch guard runs before the spawn. Consequently the recovery is
structurally an **outer-session-only** capability, and the wrapped skill can only ever *detect* that it
did not happen — never repair it (§6).

### 2.2 Why `gh` auth precedes the classification

`ptp-branch-guard` requires that "abort-guaranteeing preconditions run before the guard… so a guaranteed
abort never leaves a throwaway branch". An unauthenticated `gh` dooms the run regardless of the tree, so
checking it first prevents cutting a branch and popping a stash onto it only to STOP one step later. The
branch check itself is no longer abort-guaranteeing, which is precisely why it moves *after* `gh`.

### 2.3 Why `--untracked-files=all` without `--ignored`

The classifier must answer one question: *will the pipeline's `git add -A` produce a non-empty commit?*
`git add -A` stages tracked modifications, deletions, and untracked files, but **not** ignored files.
`git status --porcelain --untracked-files=all` reports exactly that set. Two alternatives were rejected:

- `git diff --quiet` / `git diff --cached --quiet` — blind to untracked files, so a tree consisting only
  of new files would be misclassified as clean and hard-STOPped despite having real work to land.
- adding `--ignored` — would classify ignored-only dirt as dirty, cutting a branch and running the whole
  pipeline to produce an empty commit.

This matters concretely in this repository, where `/openspec/` is gitignored (`.gitignore` line 24;
`git ls-files openspec` returns nothing): a tree whose only dirt is `openspec/` artifacts is genuinely
un-landable, and the chosen classifier correctly STOPs.

## 3. The gate (P7)

### 3.1 Verified return shape

Read from `workflows/ptp-branch-prep.js`. `PREP_SCHEMA` declares:

| Key | Type | Required | Meaning |
|---|---|---|---|
| `branch` | string | ✅ | the branch HEAD is on after prep |
| `onBranch` | boolean | ✅ | true once HEAD is on `branch` |
| `created` | boolean | | true if newly created, false if it existed and we switched |
| `stashed` | boolean | | true if dirty changes were stashed (`git stash push -u`) |
| `stashRestored` | boolean | | true if the stash popped cleanly onto the new branch |
| `baseUpdated` | boolean | | true if `git pull --ff-only` on the base succeeded |
| `notes` | string | | anything that needed attention (pull failure, pop conflict, …) |

Two off-schema shapes the JS returns directly:

- `{ branch: '', error: 'no branch name provided to ptp-branch-prep' }` — empty `branch` argument.
- `{ branch, onBranch: false, error: 'ptp-branch-prep agent returned null' }` — agent returned nothing.

### 3.2 The rule

**Continue if and only if all four hold:**

1. `r` is not `null`/`undefined`;
2. `r.error` is absent;
3. `r.onBranch === true`;
4. **not** (`r.stashed === true` **and** `r.stashRestored !== true`).

Anything else ⇒ **hard STOP**: write nothing, spawn nothing, and report `branch`, `onBranch`, `stashed`,
`stashRestored`, `notes`/`error`, plus the recovery instruction (resolve the conflict or inspect
`git stash list`, then re-run).

### 3.3 Why condition 4 is phrased that way

`stashRestored` is **not** in `required`. A prep that found a clean tree sets `stashed=false` and may
omit `stashRestored` entirely, leaving it `undefined`. Both one-clause forms are wrong, in opposite
directions: an unconditional `r.stashRestored !== true` is **true** for that `undefined`, so it would
hard-STOP a perfectly successful prep; an unconditional `r.stashRestored === false` is **false** for
`undefined`, so it would fall through on a prep that popped badly and reported the outcome by omission.
Predicating the strict `!== true` form on `stashed === true` keeps the strict test — `undefined` still
denies — while arming it only when a stash actually exists, which is exactly "a stash exists and was not
proven restored". In this flow the tree is dirty by construction so `stashed` should always be true; the
predication is defensive, not hypothetical.

### 3.4 Why the STOP is unconditional rather than "surface and continue"

`ptp-branch-guard` currently says a stash-pop conflict should be "surfaced to the user before
proceeding" — adequate for a command whose next action is to *write files a human will read*. It is not
adequate here, because the next action after the spawn is `ptp-deploy` step 2: **`git add -A` then
`git commit`, then `git push`, then `gh pr create`**.

- Leaked `onBranch: false` ⇒ HEAD may still be `master` ⇒ the pipeline commits straight onto the base
  branch and then opens a PR from `master` to `master`. This defeats the exact invariant
  `ptp-branch-guard` exists to protect.
- Leaked `stashRestored: false` ⇒ the tree contains `<<<<<<<` / `=======` / `>>>>>>>` markers from the
  failed pop. A blanket `git add -A` stages them without complaint and the commit succeeds; the markers
  are then pushed and proposed for squash-merge into `master`.

Both are silent-and-shipped rather than loud-and-stopped. The command's contract therefore states the
**stronger** rule for itself, and says so explicitly so the difference from the guard's general text
reads as deliberate rather than as drift.

## 4. Branch-name derivation (P4) — `ptp-branch-guard` naming case 4

Existing cases 1–3 all assume an argument (a change id, an epic selector, a free-text request).
`/ptp:merge-to-master` takes **no arguments**, so a fourth case is required: *a no-argument command
deriving from the dirty tree.*

**Input.** The paths from `git status --porcelain --untracked-files=all`, normalized:

- run it at the repo top level (`git rev-parse --show-toplevel`), because git prints status paths
  relative to the **current directory**;
- for a rename entry (`R  <old> -> <new>`), take the **destination**;
- unquote paths git wrapped in `"…"` (special characters / non-ASCII).

**Rules, most specific first.**

| # | Condition | Name |
|---|---|---|
| 4a | exactly one `openspec/changes/<change-id>/` prefix among the paths | `ptp/<change-id>` |
| 4b | several change folders that share one epic number `XXXX` | `ptp/epic-XXXX` |
| 4c | otherwise | `ptp/<≤5-kebab-word summary of the changed paths>` |

Inherited constraints from the existing section: lowercase-kebab, no spaces, no slashes beyond the single
`ptp/` prefix segment. If the derived branch already exists, the prep switches to it rather than failing.

**Note on 4a/4b's reach.** They fire only where `openspec/` is tracked and therefore visible to
`git status`. In repos that gitignore it — including ptp itself — 4c is the live rule and produces
something like `ptp/commands-skills-update` from dirt under `commands/` and `skills/`. The skill text
should present 4a/4b as the precise-when-available path, not as the expected one, so a reader in a
gitignored repo is not confused when 4c fires.

## 5. Splitting the branch-guard exception paragraph

Today one paragraph covers `/ptp:deploy`, `/ptp:deploy-pr-approved`, and `/ptp:merge-to-master` with one
rationale: "Running the guard would be pointless (HEAD is already a feature branch → no-op) or harmful
(on the base branch it would cut a throwaway branch rather than STOP as these commands intend)."

That sentence stays true for the first two and becomes **false for the third in the dirty case** — where
cutting a branch is not harmful, it is the entire point. Leaving one paragraph would leave a stated
rationale contradicting the flow it governs, which is the failure mode §1 names as primary. So:

- **Unconditional exemption — `/ptp:deploy`, `/ptp:deploy-pr-approved`.** Today's rationale verbatim in
  substance, keeping the `ptp/deploy-fix-*` sentence (their internal fix sub-flow cuts and merges those
  branches, so a fix is never committed to the base branch directly).
- **Conditional exemption — `/ptp:merge-to-master`.** Exempt on a **clean** base branch: the STOP is
  still intended and the guard would still be harmful there. **Not** exempt on a **dirty** base branch:
  the guard's prep is the correct action, so the command launches `ptp-branch-prep` from the outer
  session and gates on its result. The paragraph states plainly that "pointless or harmful" no longer
  holds for this command in the dirty case, cross-references naming case 4, and cross-references the
  four-condition gate. It also keeps the existing note that this command has no deploy phase and so cuts
  no `ptp/deploy-fix-*` branches.

**The command does not join the "Run the guard — write-capable" list.** That list means "runs the guard
as an unconditional preamble". `/ptp:merge-to-master` invokes the prep conditionally from inside its own
step 1, after a tree classification the guard itself does not perform. Listing it there would misstate
both the trigger and the ordering.

## 6. `ptp-deploy` — scoped by mode, never by command name

`skills/ptp-deploy/SKILL.md` is shared by `/ptp:deploy`, `/ptp:deploy-pr-approved`,
`/ptp:merge-to-master`, and (via `skills/ptp-archive-and-deploy/SKILL.md`) `/ptp:archive-and-deploy`. The
skill already has a **mode dial** (`deploy` | `merge-only`) and `/ptp:archive-and-deploy` drives it in
`deploy` mode. Scoping the new text to `mode == merge-only` therefore exempts `/ptp:archive-and-deploy`
**structurally**, with no command-name list to keep in sync.

Three sites, each gaining a mode-scoped arm while the `deploy` arm stays byte-for-byte unchanged:

1. **Precondition 3.** `mode == deploy`: unchanged — noting that the protected sentence is **wrapped
   across two physical lines** and the second of them also carries the opening of the `merge-only` arm,
   so the rewrite lands on the same line as the text it may not touch. `mode == merge-only`: still STOPs on the base branch,
   but for a restated reason — reaching this point inside the wrapped run means the **outer session's**
   dirty-tree recovery did not run or did not pass its gate. The skill **cannot** repair it: a subagent
   cannot launch `ptp-branch-prep` (§2.1). So the STOP names that cause and points at the outer session,
   instead of the old "run `/ptp:merge-to-master` from the feature branch that holds the change", which
   would now be misleading advice.
2. **"Branch safety — special case (the inverse of ptp-master)".** Gains a sentence that in `merge-only`
   mode the base-branch refusal is the **clean-tree** case, the dirty-tree case being recovered upstream
   in the outer session, with the rationale owned by `ptp-branch-guard`.
3. **Hard rule "Never run on the base branch."** Gains the same mode qualification.

This is defense in depth that stays honest: the skill never claims a capability it lacks, and the
duplicated rule is a *detector*, not a second implementation of the recovery.

## 7. Spec deltas — three MODIFIED requirements in `deploy`

1. **"Refuses to run on the base branch"** — the `/ptp:merge-to-master` clause is scoped to a **clean**
   tree; `/ptp:deploy` and `/ptp:deploy-pr-approved` keep the unconditional refusal. The existing
   "merge-to-master invoked on master" scenario is scoped to a clean tree (and renamed accordingly) and
   keeps its outcome. **Four** scenarios are added: dirty-tree recovery (classify → derive → heal → prep
   → gate → continue), prep failure (`onBranch: false` / `error` / `null` ⇒ STOP, nothing spawned,
   nothing committed), stash-pop conflict (`stashRestored: false` with `stashed: true` ⇒ STOP before any
   `git add -A`), and an unauthenticated `gh` on a dirty base branch (STOP before the classification and
   before the prep, leaving no branch behind).
2. **"Merge-to-master ship variant without the deploy action"** — records that in `merge-only` mode the
   base-branch entry point is conditional, and that the recovery is an outer-session step *before* the
   pipeline rather than a change to it.
3. **"Deploy trio runs at a deterministic model via run-at-model"** — its clause "the outer step is the
   abort-precondition only, not a `ptp-branch-prep` workflow" and its "Guaranteed abort does not spawn a
   subagent" scenario are both false for merge-to-master on a dirty base branch. The requirement is
   re-scoped: unconditional for `/ptp:deploy` and `/ptp:deploy-pr-approved`; for `/ptp:merge-to-master`
   the outer step may additionally run the prep workflow, and the guaranteed-abort scenario is scoped to
   the cases that remain guaranteed (unauthenticated `gh`; a clean base branch).

**No `run-at-model` delta.** Its requirement says the branch-guard run/skip decision "SHALL defer to
`ptp-branch-guard` (e.g. `/ptp:master` remains guard-exempt)" — an illustration, not an enumeration — and
its scenario is scoped to "a non-exempt write-capable wrapped command", a description the dirty-base case
satisfies rather than contradicts. `skills/ptp-run-at-model/SKILL.md`'s spawn-prompt clause (c) likewise
selects its arm by *whether step 2 ran the guard*, not by command name. Both were read and confirmed
generic.

## 8. README

`README.md`'s ship-table row reads "Same as `/ptp:deploy` without the deploy workflow step", and the
`/ptp:deploy` row it points at ends "Refuses on `master`/`main`; never self-approves." The row therefore
**imports** the refusal transitively. Leaving it untouched would leave the README asserting the old
contract. The row is rewritten to state the conditional behavior in its own words while keeping the
"minus the deploy workflow" relationship.

## 9. Test plan

The product is prose, so the tests are **assertions over the edited files**, all runnable by the
implementing agent with no human and no network:

| # | Assertion | Mechanism |
|---|---|---|
| T1 | The change validates | `npx -y openspec validate 0055_01_merge-to-master-dirty-recovery --strict` |
| T2 | Clean-tree STOP preserved verbatim | grep `commands/merge-to-master.md` for the "nothing to merge from the base branch" phrase |
| T3 | Dirty branch present and correctly ordered | grep for `git status --porcelain --untracked-files=all`, then `ptp-workflow-cache-heal`, then `ptp:ptp-branch-prep` — asserting the heal precedes the Workflow call |
| T4 | All four gate conditions documented | grep for `onBranch`, `error`, `stashRestored`, and the null case in `commands/merge-to-master.md` |
| T5 | No stale unconditional refusal | grep `commands/merge-to-master.md` shows no remaining "refuses to run on `master`/`main`" without a clean-tree qualifier |
| T6 | Guard paragraph split | grep `skills/ptp-branch-guard/SKILL.md` for two distinct headings/paragraphs; `/ptp:deploy` + `/ptp:deploy-pr-approved` in the unconditional one, `/ptp:merge-to-master` in the conditional one |
| T7 | Naming case 4 present with all three sub-rules | grep for `ptp/<change-id>`, `ptp/epic-`, and the ≤5-kebab-word fallback in the naming section |
| T8 | `deploy` mode byte-unchanged | grep `skills/ptp-deploy/SKILL.md` for the exact pre-existing `deploy`-mode STOP sentence, still present |
| T9 | `merge-only` arm names the outer session | grep `skills/ptp-deploy/SKILL.md` for the merge-only precondition text |
| T10 | README row no longer inherits the refusal | grep `README.md` row for the conditional wording |
| T11 | Out-of-scope files untouched | `git diff --quiet -- workflows/ptp-branch-prep.js skills/ptp-run-at-model/SKILL.md skills/ptp-archive-and-deploy/SKILL.md` for the three tracked files, **plus** a before/after content hash of `openspec/specs/run-at-model/spec.md` — `/openspec/` is gitignored here, so `git diff --quiet` over that path exits 0 whether or not it changed |

Three intents have **no** automated equivalent and are recorded in `proposal.md > Success criteria` as
non-checkbox notes rather than as un-tickable tasks: a live end-to-end rehearsal against a real remote
and a real PR; observing the stash-pop-conflict STOP against a genuine conflict; and a human read of
whether the split guard paragraphs land the right rationale on the right command.

## 10. Rollback plan

No state, no data, no config, no migration. Rollback is:

```
git checkout -- commands/merge-to-master.md skills/ptp-branch-guard/SKILL.md \
                skills/ptp-deploy/SKILL.md README.md
rm -rf openspec/changes/0055_01_merge-to-master-dirty-recovery
```

**Rollback is all-or-nothing across the four files.** Reverting `commands/merge-to-master.md` while
leaving `skills/ptp-branch-guard/SKILL.md` or the spec edited would leave a documented-but-unimplemented
behavior — the exact "two documents disagree" failure §1 names. If the change is archived first, the
spec revert is `openspec/specs/deploy/spec.md` as well.

Behavior on a feature branch and on a clean base branch is byte-identical to today, so a partially
rolled-out state is never worse than today for the paths users hit most; the only behavior that appears
or disappears is dirty-base recovery.
