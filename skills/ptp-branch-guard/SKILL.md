---
name: ptp-branch-guard
description: Own branch safety, the check every write-capable ptp step runs before it touches a file
---

# ptp-branch-guard — never write ptp work onto `master`

## Purpose

Every ptp step that **creates or updates files** — planning artifacts, source code, inline review fixes, `effort.md`, archive moves — must first guarantee the work lands on a **feature branch, not `master`**. This skill defines that guard in exactly one place (the same way `ptp-change-selector` owns the id grammar) so the write-capable commands **reference** it instead of each restating the git dance.

## Which steps run the guard

**Run the guard — write-capable** (they create or update working-tree files):

`analyze`, `brainstorm`, `brainstorm-only`, `brainstorm-full`, `plan`, `plan-multiple`, `apply`, `effort`, `review-fix`, `review-loop`, `review-plan-loop`, `codex-review-loop`, `codex-review-plan-loop`, `review-full`, `review-plan-full`, `review-brainstorm-full`, `full`, `full-plan`, `full-apply`, `archive`, `archive-force`, `backlog-run`, `backlog-continue`, `backlog-add-multiple`, `backlog-draft-to-ready`. (`backlog-run` and `backlog-continue` earn their place here not by writing the board directly — like `backlog-add`/`backlog-edit` below, that write is outside the repo tree — but because each drives further ptp steps that do write working-tree files: `backlog-run` runs `/ptp:full` per entry, and `backlog-continue` runs a review-then-archive sequence. `backlog-add-multiple` and `backlog-draft-to-ready` earn their place for a distinct reason again: each of their N written entries, like `backlog-add`'s, writes only the board and no repository file, but each command drives N sequential write operations — one per segmented description, or one per enumerated `backlog` entry — off a single main run rather than `backlog-add`'s or `backlog-edit`'s one operation, and runs the guard once in the outer session, defensively, before that multi-operation main run starts.)

**Do NOT run the guard — read-only** (they never write working-tree ptp/OpenSpec artifacts, so there is nothing to keep off the base branch):

`review`, `review-plan`, `review-brainstorm`, `codex-review`, `codex-review-plan`, `codex-review-uncommitted`, `status`, `version`, `backlog`, `prompt-full`.

**Do NOT run the guard — utility writes outside the repo tree** (they change state, but never a ptp/OpenSpec working-tree artifact, so the base-branch guard does not apply): `update` (updates the *installed plugin*, no repo files), `config` (writes only `.claude/ptp/config.json` tool config, not a ptp artifact), `prompt-fix` / `prompt-fix-full` (each writes only `.claude/ptp/learnings.md` tool state — its lesson append when `learning-mode` is not `off` — and that append's input file outside the repo tree, not a ptp artifact), `learn` (writes only the learnings files and, outside the repository tree, the append's input file, never a ptp or OpenSpec artifact), and `backlog-add` / `backlog-edit` / `prompt-write-to-backlog` (they write a GitHub Projects v2 board over `gh` — creating or editing exactly one board item — and create or modify no repo file). Listed here separately so each category's rationale stays accurate.

**Deliberate no-workspace-yet exemption — `/ptp:workspace-init`:** this command does **not** run the guard either, for a reason of its own. Nothing it writes is a tracked ptp artifact — it creates an `openspec/` skeleton, the `.git` repository its step 0 creates only on `no-git-root`, and, when absent, an empty `.claude/ptp/config.json` tool config, neither of which is a ptp/OpenSpec artifact the base-branch guard exists to keep off `master`. More decisively, the guard's branch-cutting path takes the invocation's **already-resolved workspace root** as a **required** `workspace` argument (see step 3 below): on the `no-workspace` or `no-git-root` resolution that root does not exist, and where the resolution instead names an **ancestor** workspace the guard would bind the branch to that ancestor rather than to the workspace being created. Guard exemption is **not** a reason to skip `ptp-run-at-model`: that wrap is what pins the command to `haiku.low` and produces its three-state relay, and it stays. Listed here separately rather than in the read-only list above, since the command does write, to keep each category's rationale accurate.

**Deliberate land-on-master exception — `/ptp:master`, `/ptp:deploy-master`:** these commands do **not** run the guard, but for a distinct reason: they author no ptp/OpenSpec artifact (a `git switch` / fast-forward pull, or a deploy CI/CD dispatch, may touch tracked files or trigger a workflow, but neither command creates anything of its own) and their entire purpose is to land on / operate on `master` — running the guard would cut a `ptp/<...>` branch and directly defeat them. `/ptp:deploy-master` additionally commits nothing and cuts no branch of its own; it only triggers the deploy CI/CD action against the current `master`/`main`. Neither is a read-only command (`/ptp:master` changes git state and a pull may update the working tree; `/ptp:deploy-master` dispatches a workflow run), so both are listed here separately rather than in the read-only list above, to keep each category's stated rationale accurate.

**Deliberate ship-from-a-feature-branch exemption, unconditional — `/ptp:deploy`,
`/ptp:deploy-pr-approved`:** these commands do **not** run the guard either, but for the
*opposite* reason to `/ptp:master`. They are **not** read-only (they commit, push, and merge —
the one documented exception to ptp's never-auto-commit rule), and they do not cut a branch for
their own work. Instead they operate on the **already-cut feature branch** and *require* one:
they refuse to run on `master`/`main` (there is nothing to ship from the base branch), whatever
the working tree looks like. Running the guard would be pointless (HEAD is already a feature
branch → no-op) or harmful (on the base branch it would cut a throwaway branch rather than STOP
as these commands intend) — and auto-recovering an accidental dirty base branch straight into a
**production deploy** is a blast radius neither command wants. Their internal deploy-fix
sub-flow *does* cut branches whose leaf is `deploy-fix-<id>` — shaped per `ptp-workspace` — and
merges them through the PR mini-flow, so a fix is never committed to the base branch directly. Like `/ptp:master`, these are listed here
separately rather than in the read-only list, to keep each category's rationale accurate.

**Deliberate ship-from-a-feature-branch exemption, conditional — `/ptp:merge-to-master`:** this
command is exempt **only while the base branch is clean**. There the STOP is the intended outcome
and the guard would still be harmful, exactly as above. On a **dirty** base branch the exemption
does **not** hold: "running the guard would be pointless or harmful" is simply **not true** for
this command in that case — there *is* work to land, so cutting a branch is the correct action
rather than a throwaway. Its own step 1 therefore classifies the tree
(`git status --porcelain --untracked-files=all`), derives a name via **Branch naming case 4**
below, runs the `ptp-workflow-cache-heal` step, and launches `ptp-branch-prep` **from the outer
session** — a spawned subagent cannot, since `Workflow()` nesting is one level deep — then gates
on the return with a rule stricter than the general one in *The guard* below: continue **if and
only if** the return is non-null, carries no `error`, has `onBranch === true`, and is **not**
(`stashed === true` **and** `stashRestored !== true`); anything else is a hard STOP that writes
nothing and spawns nothing, because its very next action is `git add -A` + `git commit`. This
command is deliberately **not** added to the "Run the guard — write-capable" list above:
membership in that list means running the guard as an **unconditional preamble**, whereas this
command invokes the prep **conditionally from its own step 1**, after a tree classification the
guard itself does not perform. It also has no deploy phase and therefore cuts no
`deploy-fix-<id>` branch.

**Continue-then-ship from a feature branch — `/ptp:backlog-continue-and-deploy`:** this command
refuses **up front** on `master`/`main`, in its outer preconditions, before it reads the backlog or
writes anything. Its continue phase runs `/ptp:backlog-continue`'s flow unchanged, guard preamble
included — but since HEAD is already a feature branch by then, that guard is **always a no-op** and
never cuts a branch. Its deploy phase then uses the same ship-from-a-feature-branch exemption as
`/ptp:deploy` above. It is deliberately **not** added to the write-capable list: the guard it runs is
`backlog-continue`'s own, and it can never cut a branch here.

**Write-then-full — `/ptp:prompt-write-and-full`:** the guard this command runs is
`/ptp:prompt-write`'s own, inside its unchanged flow, so on `master`/`main` it **may cut a branch**,
with the prompt-write change id as its leaf. The `ptp-full` guard that follows is then a **no-op**.
It is deliberately **not** added to the write-capable list: it runs no preamble of its own.

## The guard (first write-affecting action, before writing any file)

### Branch safety

The guard is the **first action that affects the working tree** — but it is *not* literally the first thing a command does. Any **cheap, read-only precondition or required user confirmation that would abort the whole command** runs **before** the guard: a missing `codex` CLI, a missing `openspec/changes/<id>/` folder, "no review present in the conversation", the no-arg scope-confirmation STOP, and the like. Evaluate those first; run the guard only once they pass. Cutting a branch (and spinning up the prep workflow) ahead of a guaranteed abort just leaves a throwaway branch behind.

### What counts as the base branch

The guard protects the repo's **base branch** — the long-lived integration branch ptp work must never
be written onto directly. A repo's base branch is **`master` or `main`** (the two conventional
default-branch names); the deploy family (`/ptp:deploy`, `/ptp:merge-to-master`) already treats both as
the base. The guard therefore triggers when `git rev-parse --abbrev-ref HEAD` is **either `master` or
`main`**, and treats every other branch name (feature branch, detached HEAD) as safe-to-proceed. When
the guard fires it passes the detected base name to the prep workflow as `base`, so a `main`-default
repo cuts its feature branch off `main`, not a nonexistent `master`. (If a repo uses some other default
branch name, detect it via `git symbolic-ref --quiet --short refs/remotes/origin/HEAD` and use that; the
`master`/`main` set is the minimum every ptp step must honor.)

0. **CRLF self-heal (unconditional, first action — before the branch check).** Run the
   `ptp-workflow-cache-heal` step (see that skill for the canonical Bash command) via the Bash tool over
   both cached executable globs (`~/.claude/plugins/cache/ptp/*/*/workflows/*.js` and `~/.claude/plugins/cache/ptp/*/*/scripts/*.js`). This runs **unconditionally**,
   regardless of whether HEAD is `master` or a feature branch — the CRLF defect is independent of branch
   state, and healing here ensures every cached workflow script is LF-only before any `Workflow({ name })`
   call. The step is idempotent and a silent no-op when the cache is already LF or absent.
1. **Check the current branch:** `git rev-parse --abbrev-ref HEAD` (via Bash).
2. **If it is anything other than the repo's base branch** — already on a feature branch, or a detached HEAD mid-operation — **proceed as-is.** Do **not** stash, switch, or cut a new branch. The guard is a **no-op**. (This is the confirmed posture: respect the branch the user is already on; never re-cut or re-base it.)
3. **If it is the repo's base branch** (see *What counts as the base branch* below): do not write onto it. Derive a branch name from context (see below), then launch the minimal git-prep workflow and **wait for it to return** before any file write:
   ```
   Workflow({ name: 'ptp:ptp-branch-prep', args: { branch, base, workspace, description } })
   ```
   - `branch` — the derived feature-branch name (required).
   - `workspace` — the invocation's already-resolved workspace root, expressed relative to the git root with `/` separators and as the literal `.` at the git-root workspace, so it is never empty (required). The prep records it on a branch it creates and compares it before switching to one that already exists; see `ptp-workspace`.
   - `base` — the detected base branch (`master` or `main`) HEAD is currently on (optional; defaults to `master` for back-compat). Pass the value from step 1 so a `main`-default repo bases off `main`.
   - `description` — a short human description of the change (optional; used only for the agent's context).

   The workflow runs a single **haiku** agent (cheapest model, mechanical effort) that: stashes any dirty changes, checks out `base`, pulls latest, creates-and-checks-out `branch` (or switches to it if it already exists), and pops the stash back onto the new branch. It returns `{ branch, onBranch, created, stashed, stashRestored, baseUpdated, notes, error }`.
   - **Proceed only if `onBranch === true`.** If the workflow returns `onBranch: false` (or an `error`, or null) the prep did **not** put you on the feature branch — HEAD may still be on `master`. **STOP, surface the error, and write nothing.** Never fall through to the ptp step's file writes on a failed prep; doing so would defeat the guard.
   - Once `onBranch` is true you are on the fresh feature branch — continue the ptp step normally.
   - If it reports a stash-pop conflict (`stashRestored: false`), surface that to the user before proceeding.

> **Autostash moves _all_ dirty changes.** The prep stashes the entire working tree (including untracked files, via `-u`) and pops it onto the new branch. If you were on `master` with **unrelated** uncommitted work, that work is relocated onto the `ptp/...` branch — by design (nothing ptp-related should stay on master), but it can be surprising. The original commit you branched from is unchanged; only the uncommitted delta moves.

## Branch naming (decide from context)

The guard derives only the **leaf** — the branch name's single final segment. The full name is then
assembled from that leaf per the branch-name shape `ptp-workspace` owns (its *Branch-name shape*
section), which alone decides whether a workspace segment precedes the leaf and which STOPs a
malformed one; nothing here restates it. The guard consumes the workspace root the invocation already
resolved and derives none of its own.

Derive the leaf from the most specific context available, in this order:

1. **A known ptp change id** (`XXXX_NN_<desc>`, e.g. from `/ptp:apply 0001_01_foo`) → the leaf is that
   change id (e.g. `0001_01_landing-page-export`).
2. **An epic selector** (`epic:XXXX`) or a freshly-allocated epic → the leaf is `epic-XXXX`.
3. **A fresh request with no id yet** (e.g. `/ptp:plan-multiple "<request>"`, `/ptp:full "<request>"`) →
   the leaf is a ≤5-kebab-word summary of the request.
4. **A no-argument command deriving from the dirty tree** — e.g. `/ptp:merge-to-master` recovering a dirty base branch. Cases 1–3 all assume an argument; this command has none, so the leaf comes from the *pending work itself*. Apply these sub-rules, most specific first:
   - 4a. Exactly one `openspec/changes/<change-id>/` prefix among the workspace-relative changed paths → the leaf is that `<change-id>`.
   - 4b. Several change folders sharing one epic number `XXXX` → the leaf is `epic-XXXX`.
   - 4c. Otherwise → the leaf is a ≤5-kebab-word summary of the changed paths (e.g. `commands-skills-update`).

   **Normalize the paths first, then make them workspace-relative.** Read them from `git status --porcelain --untracked-files=all` run at the repo **top level** (`git rev-parse --show-toplevel`), because git prints status paths relative to the *current directory*; for a rename entry (`R  <old> -> <new>`) take the **destination**; and unquote paths git wrapped in `"…"` (special characters / non-ASCII). That normalisation runs **first** and is unchanged. Only then re-express each repo-relative path **relative to the resolved workspace root** and discard any path falling outside it, before matching 4a/4b's `openspec/changes/<change-id>/` prefix against the result — so a dirty tree spanning two workspaces can never pull another workspace's change id or epic number into the leaf. At the git-root workspace that re-expression is the identity and nothing is ever outside it, so the match is exactly today's. The lowercase-kebab constraint below applies unchanged.

   **Reach of 4a/4b.** They fire only where `openspec/` is **tracked** and therefore visible to `git status`. In a repo that gitignores it — ptp itself does — 4c is the live rule, so do not be surprised when the precise sub-rules never trigger.

Keep the leaf lowercase-kebab: no spaces and no `/`, so it stays the single segment the shape requires. If the derived branch already exists, the prep workflow switches to it rather than failing.

## Why a workflow (not inline git)

The git dance is offloaded to a one-agent **haiku** workflow so the plumbing stays uniform and at the minimal model/effort, the same way `/ptp:full-apply` offloads apply/review to workflow agents — the main flow keeps its (often `opus`) budget on the change itself rather than on branch bookkeeping. The tradeoff is a background round-trip per cut: launch the prep workflow and wait for its result before any file write.

## Orchestrators run it once; agents only ever no-op

`full`, `full-plan`, and `full-apply` run the guard **once up front**, before delegating. The per-step commands and workflow agents they fan out to (`plan`, `apply`, the `ptp-apply` / `ptp-review` workflow agents, …) re-run the guard as a **no-op**, because by then HEAD is already on the feature branch. The guard is idempotent, so this redundancy is harmless and correct.

**Workflow agents must reach only the no-op path — they must never launch `ptp-branch-prep` themselves.** A ptp step running *inside* a workflow (e.g. the `ptp-apply` / `ptp-review` agents under `ptp-full-apply`) cannot launch another workflow: nesting is one level only and `Workflow()` inside a workflow throws. The up-front orchestrator guard is what guarantees HEAD is already on the feature branch by the time those agents run, so their guard check sees a non-`master` branch and proceeds without ever calling the prep workflow. If you ever add a write-capable agent inside a workflow, ensure the orchestrator cuts the branch first — never rely on the inner agent to cut it. A workflow agent reaching the no-op branch path **still runs the idempotent Bash heal** (step 0 above) but launches no workflow — the heal is plain Bash in the outer agent context, not a `Workflow()` call, so it does not violate the no-nesting rule.

## Hard rules

- **Never write a ptp file onto `master`.** The guard runs **before** the first create/update in every write-capable step.
- **A failed prep blocks all writes.** Proceed only when the prep returns `onBranch: true`. If it returns `onBranch: false`, an `error`, or null, STOP and surface it — never fall through and write while HEAD may still be on `master`.
- **Abort-guaranteeing preconditions run before the guard.** Evaluate cheap read-only checks and required user confirmations (missing `codex`, missing change folder, no review in context, no-arg scope confirmation) first; only run the guard once they pass, so a guaranteed abort never leaves a throwaway branch.
- **Already on a feature branch → no-op.** Never re-cut, re-base, or switch away from a branch the user is already on — even if its name looks unrelated to the change.
- **The git-prep workflow never commits and never pushes** — consistent with ptp's never-auto-commit rule. Stashing (and popping) is allowed; committing is not.
- **The guard is idempotent.** Running it again after it has already put you on a branch must change nothing.
- **Minimal model.** The prep workflow agent runs at `haiku`; do not escalate it — it is pure git plumbing.
- **A pull failure does not block the branch cut.** If `master` cannot be updated (offline / no upstream), the prep still cuts the branch from local `master` and notes the stale base.
