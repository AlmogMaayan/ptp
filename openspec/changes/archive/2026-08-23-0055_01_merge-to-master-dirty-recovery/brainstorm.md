# Brainstorm — `/ptp:merge-to-master` dirty-base-branch recovery

**Change id:** `0055_01_merge-to-master-dirty-recovery`
**Mode:** autonomous (no clarifying questions asked; every unknown is settled below under *Assumptions*).
**Repo:** `E:\git\AlmogMaayan\ptp` — the ptp Claude Code plugin. Its product *is* its markdown
commands/skills plus its `openspec/specs/` contracts, so "implementation" here means prose edits to
`commands/`, `skills/`, `README.md`, and a spec delta.

---

## 1. The problem

`/ptp:merge-to-master` refuses **unconditionally** when HEAD is `master`/`main`. The stated reason is
"there is nothing to merge from the base branch". That reason is a claim about the **tree**, not about
the **branch** — and the command tests the branch. When the base branch is dirty, the claim is simply
false: there *is* something to land, and the user gets a hard STOP plus a manual chore (stash → cut a
branch → pop → re-run) that ptp already automates in `ptp-branch-prep` for every other write-capable
command.

The refusal is right exactly once: when the tree is clean. Then nothing can be committed, and merging
is genuinely a no-op.

### Where the refusal is written today (all verified by reading)

| Surface | Location | Text that has to change |
|---|---|---|
| Command | `commands/merge-to-master.md` L34–40 (step 1) | "Check: HEAD is not `master`/`main` … else **STOP**"; "this outer step is the abort-precondition only — no `ptp-branch-prep` workflow runs in the outer session." |
| Command | `commands/merge-to-master.md` L22–30 | "Branch safety — special case": "**refuses to run on `master`/`main`**". |
| Command | `commands/merge-to-master.md` L66 | Hard rule: "**refuses to run on `master`/`main`**". |
| Skill | `skills/ptp-branch-guard/SKILL.md` L26–38 | One paragraph binds `/ptp:deploy`, `/ptp:deploy-pr-approved` **and** `/ptp:merge-to-master` to a single rationale ("running the guard would be pointless or harmful"). |
| Skill | `skills/ptp-branch-guard/SKILL.md` L79–87 | "Branch naming (decide from context)" has three cases; a no-argument command deriving a name from a dirty tree matches none of them. |
| Skill | `skills/ptp-deploy/SKILL.md` L76–85 | "Branch safety — special case (the inverse of ptp-master)". |
| Skill | `skills/ptp-deploy/SKILL.md` L95–99 | Precondition 3, whose `merge-only` STOP text is the one to scope. |
| Skill | `skills/ptp-deploy/SKILL.md` L251–252 | Hard rule "**Never run on the base branch (`master`/`main`).**" |
| README | `README.md` L208 | `/ptp:merge-to-master` row. |
| Spec | `openspec/specs/deploy/spec.md` L30–48 | "Refuses to run on the base branch". |
| Spec | `openspec/specs/deploy/spec.md` L182–236 | "Merge-to-master ship variant without the deploy action". |
| Spec | `openspec/specs/deploy/spec.md` L238–262 | "Deploy trio runs at a deterministic model via run-at-model". |

---

## 2. Findings from reading the real files

These were checked, not assumed. Two of them change the plan.

### 2.1 `ptp-branch-prep` already does everything needed — confirmed

`workflows/ptp-branch-prep.js` (read in full, 62 lines). Its prompt, verbatim in substance:

- **Step 1** — `git status --porcelain`; if any lines, `git stash push -u -m "ptp-branch-prep autostash"`
  (`-u` ⇒ untracked included), `stashed=true`.
- **Step 2/3** — `git checkout <base>`; `git pull --ff-only` (failure is non-fatal, recorded in `notes`).
- **Step 4** — `git rev-parse --verify --quiet <branch>` → `checkout` (existing, `created=false`) or
  `checkout -b` (`created=true`).
- **Step 5** — **`git stash pop`** back onto the new branch. Clean ⇒ `stashRestored=true`; conflict ⇒
  `stashRestored=false`, stash **left in place**, reason in `notes`.
- **Step 6** — `git rev-parse --abbrev-ref HEAD` → `onBranch`.

Hard limits in the prompt: no `commit`, no `push`, no `stash drop`/`clear`, no non-git file edits.

**Return shape** — the `PREP_SCHEMA` declares exactly:

```
{ branch: string,        // required
  onBranch: boolean,     // required
  created: boolean,
  stashed: boolean,
  stashRestored: boolean,
  baseUpdated: boolean,
  notes: string }
```

Two additional failure shapes the JS itself can return, outside the schema:

- `{ branch: '', error: 'no branch name provided to ptp-branch-prep' }` — when `branch` is empty.
- `{ branch, onBranch: false, error: 'ptp-branch-prep agent returned null' }` — when the agent returns
  nothing.

So the "restore the stash" step **exists today**. The premise holds: **no change to
`workflows/ptp-branch-prep.js`, no new flag, no new capability.** The four gate conditions named in the
task map cleanly onto real, observable keys: `onBranch: false`, an `error` key, a `null` return, and
`stashRestored: false`.

One nuance worth writing down: `stashRestored` is only meaningful when `stashed === true`. A prep that
found a clean tree returns `stashed=false` and may legitimately omit `stashRestored` (it is not in
`required`). The gate must therefore be **"`stashed === true` and `stashRestored !== true`"**, not a bare
`stashRestored: false` — otherwise an absent key on a clean prep would STOP a perfectly good run. In our
flow the tree is dirty by construction, so `stashed` should always be true; the guard against the
omitted-key reading is cheap insurance, not a hypothetical.

### 2.2 `run-at-model` needs no delta — confirmed

`openspec/specs/run-at-model/spec.md` L135–148, requirement *"Outer session runs preconditions and the
branch guard before spawning"*:

> The run/skip decision for the branch guard SHALL defer to `ptp-branch-guard` (e.g. `/ptp:master`
> remains guard-exempt).

`/ptp:master` is introduced with "e.g." — an illustration, not an enumeration. A command whose guard
decision becomes conditional still "defers to `ptp-branch-guard`"; the deferral target simply now
returns a tree-dependent answer. Its scenario at L150–156 is scoped to "a non-exempt write-capable
wrapped command", which is a description merge-to-master-on-a-dirty-base now satisfies rather than
contradicts. **The prior pass's claim is correct: no `run-at-model` spec delta.**

`skills/ptp-run-at-model/SKILL.md` L177–182 (the (c) sub-clause of the spawn prompt) is likewise phrased
conditionally — "**for a branch-guarded command** (one for which step 2 ran the outer branch guard)" vs.
"**for a guard-exempt command** (e.g. `/ptp:master`, where step 2 was skipped)". Both arms are selected by
*what actually happened in step 2*, not by a command name. Under dirty recovery, step 2 ran a prep, so
arm (c) applies verbatim. **No `ptp-run-at-model` skill edit either.**

### 2.3 `/openspec/` is gitignored in *this* repo — this one changes the naming rule's practical value

```
$ git check-ignore -v openspec/changes/
.gitignore:24:/openspec/   openspec/changes/
$ git ls-files openspec | wc -l
0
```

Consequences, both important:

1. **The `openspec/changes/<id>/` branch-naming case will never fire in the ptp repo itself.**
   `git status --porcelain --untracked-files=all` does **not** list ignored paths (that needs
   `--ignored`), so a change folder is invisible to the classifier here. The rule is still correct and
   still worth writing — the overwhelming majority of OpenSpec repos track `openspec/` — but in ptp it
   is dormant and the ≤5-kebab-word path-summary fallback is what actually runs. The spec/skill text
   must not imply the openspec case is the common one.
2. **It also validates the choice of classifier.** `--untracked-files=all` **without** `--ignored` is
   exactly the set `git add -A` would stage. So "dirty" as measured means "the pipeline's step-2
   `git add -A` will produce a non-empty commit", and "clean" means it will not. A tree whose only dirt
   is ignored files correctly classifies as **clean** → the hard STOP fires → correct, because there was
   in fact nothing to land. Any other classifier (`--ignored`, or `git diff --quiet` alone, which misses
   untracked files entirely) would desynchronize the gate from the commit.

### 2.4 The README row inherits the refusal by reference

`README.md` L208 reads: `| `/ptp:merge-to-master` | Same as `/ptp:deploy` without the deploy workflow
step. |`, and L206 (`/ptp:deploy`) ends "Refuses on `master`/`main`; never self-approves." So the row
does not state the refusal *literally* but **imports it** via "Same as `/ptp:deploy`". Leaving the row
untouched would leave the README asserting the old contract transitively. The row must be rewritten to
break that inheritance explicitly.

### 2.5 Other mentions swept, none needing change

`skills/ptp/SKILL.md` L101 describes the merge-only pipeline without mentioning the refusal.
`skills/ptp-telemetry/SKILL.md` L562 only maps the command to a telemetry group.
`openspec/specs/plugin-docs/spec.md` L20 mentions `/ptp:merge-to-master` only as a *locator* for where the
`/ptp:archive-and-deploy` README entry belongs — it constrains that sibling entry, not ours.
`skills/ptp-archive-and-deploy/SKILL.md` L45 STOPs on the base branch, and drives `ptp-deploy` in
**`deploy`** mode — untouched by a `merge-only`-scoped precondition, which is exactly why the scoping
must be by **mode**, not by command name.

---

## 3. Assumptions (autonomous mode — these replace the clarifying questions)

1. **"Dirty" = staged ∪ unstaged ∪ untracked, ignored excluded.** Measured with
   `git status --porcelain --untracked-files=all`. Justified in §2.3.
2. **The clean-tree STOP text is preserved verbatim** ("nothing to merge from the base branch"). Users and
   the existing spec scenario both key on it; changing it would be gratuitous churn.
3. **`gh auth` is checked *before* the prep, not after.** Both outer preconditions are cheap and
   abort-guaranteeing; `ptp-branch-guard` L42/L103 already mandates that such checks precede the guard so
   a guaranteed abort never leaves a throwaway branch. Ordering therefore becomes: `gh` auth → branch
   classification → (clean ⇒ STOP | dirty ⇒ heal + prep + gate) → spawn.
4. **Recovery is automatic and unconfirmed.** No AskUserQuestion, no "shall I?" prompt. `/ptp:deploy`
   already commits the entire tree with `git add -A` without asking; a user typing `/ptp:merge-to-master`
   has expressed the intent to land the pending work. Disclosure happens in the report, not as a gate.
   (See §5 for the rejected alternative.)
5. **Recovery is `merge-only`-scoped.** `/ptp:deploy`, `/ptp:deploy-pr-approved`, and
   `/ptp:archive-and-deploy` keep refusing unconditionally. Rationale: those three end in a **deploy of
   production**; auto-recovering an accidental dirty master into a production deploy is a much larger
   blast radius than auto-recovering it into a PR-gated squash merge. `mode == deploy` must stay
   byte-unchanged.
6. **A derived branch that already exists is fine.** `ptp-branch-prep` step 4 switches to it rather than
   failing; the popped stash lands on top. The pipeline then commits whatever the tree holds. No
   uniqueness suffix is invented — inventing one would fork work across near-identical branches.
7. **No new config key.** No `deploy.recoverDirtyBase` toggle. YAGNI; the behavior is either right or it
   is not, and a knob would double the paths to spec and test.
8. **Detached HEAD is unaffected.** It is not `master`/`main`, so the existing feature-branch path runs, as
   it does today.
9. **A non-`master`/`main` default branch is out of scope for this change**, exactly as it is today —
   `ptp-branch-guard` already documents the `master`/`main` set as the minimum and the detection escape
   hatch; nothing here narrows or widens it.

---

## 4. Design

### 4.1 Outer-session flow (the only thing that changes)

```
/ptp:merge-to-master
  │
  ├─ P1. gh CLI authenticated?                       ── no ─→ STOP (install / gh auth login)
  │
  ├─ P2. base = git rev-parse --abbrev-ref HEAD
  │      HEAD ∈ {master, main}?
  │        │
  │        ├─ no  ─────────────────────────────────────────→ (today's path, unchanged) spawn
  │        │
  │        └─ yes ─→ P3. git status --porcelain --untracked-files=all
  │                        │
  │                        ├─ empty (clean) ────────────────→ STOP, verbatim today's message:
  │                        │                                  "nothing to merge from the base branch"
  │                        │
  │                        └─ non-empty (dirty)
  │                              │
  │                              ├─ P4. derive `branch` from the status paths
  │                              ├─ P5. run ptp-workflow-cache-heal (Bash, idempotent)
  │                              ├─ P6. Workflow({ name: 'ptp:ptp-branch-prep',
  │                              │                 args: { branch, base, description } })  ← OUTER SESSION
  │                              │      and WAIT for its return
  │                              └─ P7. THE GATE ──── fail ─→ STOP, write nothing, surface prep result
  │                                       │
  │                                       pass
  │                                       ↓
  └─ Spawn ptp-run-at-model @ sonnet.medium → ptp-deploy, start=commit, mode=merge-only
        (pipeline unchanged: commit → push → PR → bounded fix loop → approval gate → squash
         merge → delete branch → ptp-master land)
```

Everything from the spawn onward is **untouched**. This change adds a pre-step and re-scopes a refusal;
it does not restructure the pipeline.

### 4.2 The gate (P7) — the highest-risk element, stated as a closed rule

Let `r` be the prep's return value. **Continue if and only if all four hold:**

1. `r` is not `null`/`undefined`;
2. `r.error` is absent;
3. `r.onBranch === true`;
4. **not** (`r.stashed === true` **and** `r.stashRestored !== true`).

Any other outcome ⇒ **hard STOP**, write nothing, run nothing further, spawn nothing. Surface
`r.branch`, `r.onBranch`, `r.stashed`, `r.stashRestored`, `r.notes`/`r.error` and the recovery
instruction (resolve the conflict, or `git stash list` / `git stash pop` by hand, then re-run).

**Why this is the risk centre.** The very next thing the pipeline does after the spawn is
`ptp-deploy` step 2: **`git add -A` then `git commit`**. If the gate leaks a failed prep through:

- `onBranch: false` ⇒ HEAD may still be `master` ⇒ the pipeline commits directly to the base branch and
  then tries to open a PR from `master` to `master`. It would defeat the very invariant
  `ptp-branch-guard` exists to protect.
- `stashRestored: false` ⇒ the tree contains **`<<<<<<<` / `=======` / `>>>>>>>` conflict markers**, and
  `git add -A` would stage and commit them, then push them, then open a PR of them. Git does not refuse
  to commit conflict markers from a failed `stash pop` — the index is left in an unmerged/dirty state and
  a blanket `add -A` is exactly the operation that papers over it.

Both failure modes are silent-and-shipped rather than loud-and-stopped, which is why condition 4 is not
optional and why the STOP must be unconditional rather than "warn and continue". Note this is a
**strengthening** relative to `ptp-branch-guard` L75, which today only says a stash-pop conflict must be
"surfaced… before proceeding" — for a command that immediately commits everything, surfacing is not
enough, and the merge-to-master contract states the stronger rule for itself.

### 4.3 Branch-name derivation (P4) — the missing fourth case

Added to `ptp-branch-guard`'s "Branch naming (decide from context)" as case 4, for **a no-argument
command deriving from the dirty tree**:

1. Collect the paths from `git status --porcelain --untracked-files=all` (run from the repo top level;
   git prints status paths relative to the cwd, and a rename entry has the form
   `R  <old> -> <new>` — take the destination; unquote `"…"`-wrapped paths).
2. **Exactly one `openspec/changes/<change-id>/` prefix present** ⇒ `ptp/<change-id>`.
3. **Several change folders that share one epic** (`XXXX` prefix) ⇒ `ptp/epic-XXXX`.
4. **Otherwise** ⇒ `ptp/<≤5-kebab-word summary of the changed paths>` — e.g. dirt confined to
   `commands/` + `skills/` becomes something like `ptp/commands-skills-update`.

Constraint inherited from the existing section: lowercase-kebab, no spaces, exactly one `ptp/` prefix
segment. Per §2.3, cases 2–3 are dormant in the ptp repo itself and case 4 is the live one there — the
text should present 2–3 as the precise-when-available path, not as the expected path.

### 4.4 Splitting the branch-guard exception paragraph

Today one paragraph (L26–38) covers three commands with one rationale. It becomes two:

- **Unconditional ship-from-a-feature-branch exemption — `/ptp:deploy`, `/ptp:deploy-pr-approved`.**
  Keeps today's rationale intact: running the guard would be *pointless* (feature branch ⇒ no-op) or
  *harmful* (base branch ⇒ it would cut a throwaway branch instead of the STOP these commands intend).
  Keeps the `ptp/deploy-fix-*` sentence.
- **Conditional exemption — `/ptp:merge-to-master`.** Exempt on a **clean** base branch (the STOP still
  intended, the guard still harmful there). **Not** exempt on a **dirty** base branch: there the guard's
  prep is precisely the right action, so the command invokes `ptp-branch-prep` from the outer session and
  gates on its result. The sentence "running the guard would be pointless or harmful" is explicitly no
  longer true for this command in the dirty case, and the new text must say so rather than leave the old
  claim standing next to a contradicting flow. Cross-reference the fourth naming case and the four-part
  gate.

The command stays out of the "Run the guard — write-capable" list at L16: it does not run the guard as
a preamble, it invokes the prep conditionally from its own step 1. Listing it there would wrongly imply
the ordinary unconditional preamble.

### 4.5 `ptp-deploy` precondition 3, scoped by **mode**

- `mode == deploy` ⇒ **byte-for-byte unchanged.** Same check, same STOP, same text.
- `mode == merge-only` ⇒ the STOP remains, but its meaning is restated: reaching precondition 3 on the
  base branch inside the wrapped run means the **outer session's** recovery did not happen or did not
  succeed. The skill **cannot** repair it — a subagent cannot launch `ptp-branch-prep` (one-level Agent
  nesting), which is the whole reason the recovery lives in the outer session. So it STOPs with a
  message naming that cause, rather than the old "run from the feature branch".

This is defense in depth that stays honest: it never claims a capability the subagent lacks.

### 4.6 What is deliberately *not* changed

`workflows/ptp-branch-prep.js`; `skills/ptp-run-at-model/SKILL.md`; `openspec/specs/run-at-model/spec.md`;
`skills/ptp-archive-and-deploy/SKILL.md`; the entire post-spawn pipeline; every `mode == deploy` path;
the `deploy` config schema.

---

## 5. Alternatives considered

**A. Confirm with the user before recovering** (outer session, AskUserQuestion). Rejected. The outer
session *could* prompt — `ptp-run-at-model` even documents that interactive confirmations must live
there — but it buys little: `/ptp:deploy` already `git add -A`s an entire tree unasked, so a confirm here
would be inconsistent with the family, and every recovery is reversible (nothing is force-pushed; the PR
is a review point; the branch is deleted only after a successful merge). It would also make the command
non-autonomous inside `/ptp:backlog-run`-style chains. Tradeoff accepted: an *unrelated* dirty master gets
committed and merged. Mitigated by disclosing the moved file list in the terminal report and by the PR
itself being a human-visible checkpoint before the squash merge.

**B. Teach `ptp-branch-prep` a "recover" flag / new capability.** Rejected, and disproved: §2.1 shows the
workflow already stashes with `-u` and pops back. Adding a flag would create a second code path through
mechanical git plumbing that is pinned at `haiku` precisely because it has one verifiable outcome.
Tradeoff: zero — there is no capability we would gain.

**C. Recover inline in the outer session with plain Bash** (`git stash push -u` → `checkout -b` → `pop`),
skipping the workflow. Rejected. It duplicates `ptp-branch-prep` in a second place, drifts from it the
first time either changes, forfeits the `haiku` cost tier, and re-implements the failure semantics
(pop-conflict handling, non-fatal pull failure) that the workflow already encodes and returns as
structured keys. Tradeoff: it would avoid one workflow round-trip and one `Workflow()` nesting
constraint — not worth a duplicated invariant.

**D. Extend recovery to the whole deploy trio.** Rejected per assumption 5: auto-recovering into a
**production deploy** is a materially larger blast radius than recovering into a PR-gated merge. Tradeoff:
an inconsistency inside the trio, which is why the branch-guard paragraph is *split* rather than
generalized — the asymmetry is documented, not hidden.

**E. Do nothing; tell the user to run `/ptp:full` or stash manually.** Rejected: it is the status quo whose
error message is factually wrong on a dirty tree, and the manual sequence is exactly the one ptp already
automates everywhere else.

---

## 6. Risks

| # | Risk | Severity | Handling |
|---|---|---|---|
| R1 | Gate leaks a failed prep ⇒ `git add -A` commits conflict markers, or commits onto `master`. | **Critical** | The four-condition closed gate (§4.2), hard STOP, no fallthrough. Highest-priority verification target. |
| R2 | Unrelated dirty work on `master` gets committed + merged. | High | Documented in the command and the skill; the moved paths are listed in the terminal report; the PR is the human checkpoint. Alternative A weighed and rejected. |
| R3 | `stashRestored` absent on a clean prep read as `false` ⇒ spurious STOP. | Medium | Gate condition 4 is predicated on `stashed === true` (§2.1). |
| R4 | Scope leak into `mode == deploy` / `/ptp:archive-and-deploy`. | High | Scoping is by **mode**, not command name; a verification step greps that the `deploy`-mode precondition text is unchanged. |
| R5 | Naming rule produces an invalid ref (spaces, `..`, quoted paths, rename arrows). | Medium | Derivation rule specifies top-level-relative paths, rename-destination selection, unquoting, and the lowercase-kebab/single-segment constraint. |
| R6 | Derived branch already exists with unrelated history. | Low | Accepted (assumption 6): prep switches to it, stash pops on top — matches documented behavior everywhere else in ptp. |
| R7 | Docs drift: README keeps importing the refusal via "Same as `/ptp:deploy`". | Medium | §2.4 — the row is rewritten explicitly, not left to inherit. |
| R8 | Spec and command disagree after edit (e.g. spec scoped to clean, command still says "refuses"). | Medium | Final verification greps every surface for the stale unconditional phrasing. |

---

## 7. How this gets verified (no human in the loop)

The product is prose, so verification is **grep/read assertions over the edited files** plus the OpenSpec
validator — every one of them runnable by the implementing agent:

1. `npx -y openspec validate 0055_01_merge-to-master-dirty-recovery --strict` exits 0.
2. `commands/merge-to-master.md` contains the clean-tree STOP verbatim, the dirty-tree branch, the
   `Workflow({ name: 'ptp:ptp-branch-prep' … })` call **and** the heal step before it, and all four gate
   conditions; it contains **no** remaining unconditional "refuses to run on `master`/`main`" claim.
3. `skills/ptp-branch-guard/SKILL.md` has two separate exception paragraphs (unconditional vs.
   conditional) and a fourth naming case; `/ptp:deploy` + `/ptp:deploy-pr-approved` remain in the
   unconditional one.
4. `skills/ptp-deploy/SKILL.md`: the `merge-only` arm of precondition 3 names the outer-session cause;
   the `deploy` arm's sentence is textually unchanged (assert by grepping the exact old string still
   present).
5. `README.md` L~208 no longer imports the refusal by "Same as `/ptp:deploy`" alone.
6. `openspec/changes/0055_01_.../specs/deploy/spec.md` modifies exactly the three named requirements, each
   with the required `#### Scenario:` blocks including dirty-recovery, prep-failure, and stash-pop-conflict.
7. Zero-hit greps: no `run-at-model` spec file touched; `workflows/ptp-branch-prep.js` unchanged
   (`git diff --quiet -- workflows/ptp-branch-prep.js`).

## 8. Rollback

Every edit is prose in tracked markdown, plus one new (gitignored-in-this-repo) change folder. Rollback is
`git checkout -- commands/merge-to-master.md skills/ptp-branch-guard/SKILL.md skills/ptp-deploy/SKILL.md
README.md` and deleting the change folder — no migration, no state, no data. Partial rollback is safe in
one direction only: reverting the **command** while leaving the **skill/spec** edited would leave a
documented-but-unimplemented behavior, so rollback is all-or-nothing across the four files.
