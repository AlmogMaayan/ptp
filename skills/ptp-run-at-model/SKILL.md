---
name: ptp-run-at-model
description: Own model dispatch, running a ptp step's real work at a deterministic model and effort
---

# ptp-run-at-model — run a command's work at a deterministic model+effort

## Purpose

ptp commands run their work at whatever model/effort the session happens to be set to. The previous
guard was a soft model/effort check that could merely **ask** the user to switch and re-run — it
could not change the session model in place, because no tool can. The only way to actually **run**
work at a chosen model is a **sub-context** with a `model` override.

This skill is the **single source of truth** for that run-and-relay: a command names a target
(`<model>.<effort>`), and this skill runs the command's real work as the resolved main agent — by
default (`main=claude`) in one foreground Claude subagent at that model with the effort passed as the Agent tool's `effort`
parameter, or (`main=codex`) via a write-capable `codex exec` shell-out — then relays the main
run's terminal result to the session. Commands **reference** this skill instead of each restating the spawn, the effort,
the branch-guard ordering, and the relay — the same single-source-of-truth pattern as
`ptp-branch-guard` (branch safety) and `ptp-codex-mode` (the Codex gate). ptp already does this
spawn-at-a-model-with-an-effort pattern for apply/review in `workflows/ptp-full-apply.js`; this
skill generalizes it for single linear commands.

## Which commands use this skill

Many ptp commands run their real work through this skill so it executes at a deterministic
model+effort rather than at the session's current setting. This table is **representative
documentation** — it is **not** the skill's target-resolution mechanism. At runtime the skill never
looks a command up in a table; the **caller always supplies the target** (see *The contract* and the
*Hard rules*), so the skill hardcodes no per-command target.

| Target | Commands (representative) |
|--------|---------------------------|
| `sonnet.medium` | `archive`, `archive-force`, `master`, and the deploy family (`deploy`, `deploy-pr-approved`, `merge-to-master`) via their own skills |
| `opus.high` | `plan-multiple` beat 2 |
| the plan target (`references/family-default-target.md` § *Plan target*; scored per task built in) | `plan` steps 2-6, each `plan-multiple` member |
| the family default target (`references/family-default-target.md`; `opus.high` built in for an unscored run, else its *Scored target*) | `analyze`, the prompt and brainstorm families, `review-brainstorm*`, `review`, `review-loop`, `review-full`, `review-plan*` |
| read line 1 of `effort.md` | `apply` |

**Fix-work carve-out (review family).** The review rows above govern each review-family command's
**review** work only. It does **not** govern the **fix** work, which runs at a separately evaluated fix
target — a `{model}.{effort}` evaluated per fix pass from the frozen CONFIRMED in-scope finding set,
falling back to `opus.high` with the defaulting noted. Concretely: `/ptp:review-fix`'s single
standalone confirm-and-fix run takes that evaluated target in place of the literal `opus.high`, while
every other review-family command still wraps its own run at its review target and re-targets its inline fix
pass **within** that run rather than by a second one. The five read-only reviewers (`/ptp:review`,
`/ptp:review-plan`, `/ptp:codex-review`, `/ptp:codex-review-plan`, `/ptp:codex-review-uncommitted`) are
unaffected — they never fix. The evaluation rule, the dispatch-mode contract, the fallback, and the
reporting obligation live in `skills/ptp-review-loop/SKILL.md` and are not restated here.

**Read-only commands skip the branch-guard step but still wrap** — they have no working-tree writes,
so step 2 of the contract is a no-op for them, but they still run their work in the target-model
main run (the Claude subagent, or the `codex exec` shell-out when `main=codex`) and relay the result.

The `full`/`full-plan`/`full-apply` family does **not** use this skill — it already runs its work in
workflow agents at chosen models (see `ptp-full-apply` and `workflows/ptp-full-apply.js`).

## The contract

### Model dispatch

The caller passes:

- a **target** — either a `<model>.<effort>` literal (e.g. `sonnet.medium`, `opus.high`), or the
  instruction "read line 1 of `effort.md`" for a change id; and
- a **work description** — which underlying skill the resolved main agent (the Claude subagent when
  `main=claude`, or the `codex exec` main run when `main=codex`) must invoke, or which documented
  steps it must run (i.e. exactly the work the command would have run in-session).

The skill then runs, **in this order**:

1. **Outer abort-preconditions first.** The calling command runs its cheap, abort-guaranteeing
   preconditions **before** this skill spawns anything — a missing change folder, an empty-selector
   disambiguation, and the like. This mirrors `ptp-branch-guard`'s "abort-guaranteeing
   preconditions run before the guard" rule: **a guaranteed abort must never spawn a subagent or
   start a Codex shell-out.** (Note: a command's *own* refusal gate that is part of the work the main
   run performs — e.g. `/ptp:master`'s clean-tree gate inside the `ptp-master` skill — does **not**
   move outer; it runs inside the main run (the subagent, or the `codex exec` shell-out) and surfaces
   via the `refused` relay state, see *Result relay*. The
   pre-spawn-outer rule is for the command's standalone preconditions and for `ptp-branch-guard`'s
   own dirty-tree handling, which stashes before cutting a branch.)

   **Interactive user confirmations stay outer, too.** The main run is **non-interactive in both
   directions** — neither the Agent-tool subagent (`main=claude`) nor the `codex exec` shell-out
   (`main=codex`) can pause to ask the user a question mid-run; each can only return a terminal state.
   Split by *when the need for the confirmation is known*:
   - **Known before the work starts**: the **outer session performs the
     confirmation before the main work starts** (before spawning the subagent, or before starting the
     `codex exec` shell-out), and the main run then executes only the already-confirmed,
     non-interactive operation. No archive-family command has such a confirmation.
   - **Discovered only during the main run's work** (e.g. a deploy hitting a needs-PR-approval state):
     the main run returns the `needs-human-action` terminal state (see *Result relay*) with
     a reason and a precise follow-up command, and the outer session surfaces it.

   The main run itself — subagent or `codex exec` shell-out — **never conducts an interactive
   prompt**; it runs only the non-interactive enforcement + CLI/git work.

2. **Branch guard in the outer session** (write-capable commands only). Run the `ptp-branch-guard`
   preamble **here, in the main session**, because cutting a branch uses the `ptp-branch-prep`
   **Workflow**, and neither a subagent nor a shelled-out Codex can launch it (one-level Agent nesting
   for the subagent; a `codex exec` shell-out runs outside the Agent tree). After this, HEAD
   is on the feature branch. **Defer the run/skip decision to `ptp-branch-guard`'s own "which steps
   run the guard" list** — do not re-decide it here. In particular `/ptp:master` is guard-exempt (it
   deliberately lands on master), so for it this step is intentionally skipped.

3. **Resolve the target.** If the caller passed `<model>.<effort>` literally, use it. If the caller
   passed "read from `effort.md`," read `openspec/changes/<id>/effort.md` **line 1** and parse
   `{model}.{effort}`. If the file is missing or line 1 is not a parseable `{model}.{effort}`, default
   to `opus.high` and **note the defaulting**. (The read-from-`effort.md` path is used by `/ptp:apply`.)

   **Choosing a target.** Name the **cheapest model that suffices for the work**, not for the
   command's importance. `ptp-branch-prep` runs at `haiku` because git plumbing is mechanical (see
   `skills/ptp-branch-guard/SKILL.md`). A step qualifies as **mechanical** — and so a candidate for a
   cheaper target — only when it is **fully specified**, **leaves no design judgment**, and has a
   **single verifiable correct outcome**. Conversely, **never downgrade a step that carries
   judgment** — planning, decomposition, review, or any step whose output another step trusts without
   re-checking — to a cheaper model in order to save latency or cost; a wrong judgment call is not a
   latency win. A target scored per task (*Scored target* in `references/family-default-target.md`) is not a downgrade.

   **Spawn-site audit (`0034_04`).** The enumeration below is taken from the **sites themselves** —
   every command and skill file that names a target for a spawned run, plus the spawn sites that do
   not route through this skill at all — not from *Which commands use this skill* above, which that
   section explicitly labels **representative documentation** rather than a complete list. Each site
   carries its own verdict against the mechanical test:

   | Candidate | Assessment | Verdict |
   |---|---|---|
   | Every `opus.high` site, named in full: `commands/` — `analyze`, `brainstorm-full` (its review run), `plan-multiple` (beat 2), `/ptp:prompt-full`, `/ptp:prompt-fix-full`, `/ptp:prompt-write`, `/ptp:learn`, `full`, `full-plan`, `review`, `review-loop`, `review-full`, `review-plan`, `review-plan-full`, `review-plan-loop`, `review-brainstorm`, `review-brainstorm-full`, `codex-review`, `codex-review-loop`, `codex-review-plan`, `codex-review-plan-loop`, `codex-review-uncommitted`; `skills/` — `ptp-analyze`, `ptp-brainstorm-full`, `ptp-prompt-full`, `ptp-prompt-write`, `ptp-learn`, `ptp-review-brainstorm-full`, `ptp-full`, `ptp-full-apply` | Every one of them produces design, decomposition, or review judgment that a later stage consumes without re-deriving it. The verdict is identical for each, so they share one row rather than being assessed differently. | Judgment-carrying; downgrade forbidden by the rule above. |
   | Every `sonnet.medium` site, named in full: `commands/` — `archive`, `archive-force`, `master`, `deploy`, `deploy-master`, `deploy-pr-approved`, `merge-to-master`; `skills/` — `ptp-archive-and-deploy`, `ptp-deploy-master`, `ptp-backlog-continue-and-deploy` | The git plumbing inside them is mechanical, but the *step* is not, and this holds for each one individually: `/ptp:archive` and `/ptp:archive-force` decide whether the gates pass and merge delta specs into the shared `openspec/specs/` tree; `/ptp:master` must distinguish a clean tree from a dirty one and refuse rather than force; `/ptp:deploy`, `/ptp:deploy-pr-approved`, `/ptp:merge-to-master`, `/ptp:deploy-master` and their two skills autonomously diagnose and repair merge conflicts, CI failures, and deploy failures within a retry budget, and decide when a human approval is required. None has a single verifiable correct outcome fixed in advance, so none meets the mechanical test. | Not mechanical; every one stays at `sonnet.medium`. |
   | `/ptp:apply` (`effort.md`-derived per-change target) | The target is the change's own recorded recommendation, and implementation is judgment-carrying by definition. | No fixed target to downgrade; judgment-carrying. |
   | `/ptp:review-fix` (evaluated per-fix-pass target — see the **Fix-work carve-out** above) | It names no fixed target: its single confirm-and-fix run takes the fix target evaluated over the frozen finding set, with `opus.high` as the documented fallback. This is the `/ptp:apply` shape — a target derived per work item rather than a blanket downgrade — so the rule is satisfied the same way it is there. The **review** judgment it acts on was produced at `opus.high` by a separate review command, and this command's own review target is unchanged because it runs no review. | No fixed target to downgrade; judgment-carrying. |
   | The runs scored per task. Five restatement runs: `/ptp:prompt`, `/ptp:prompt-fix` (`ptp-prompt-draft`), `/ptp:prompt-new` (`ptp-prompt-new`), and the restatement run of `/ptp:prompt-full` and `/ptp:prompt-fix-full` (`ptp-prompt-full`). The brainstorm-writing runs: `brainstorm`, `brainstorm-only`, each `brainstorm-decompose` member, and Phase A of `brainstorm-full` (`ptp-brainstorm-full`, under `/ptp:full` too). The planning runs: `plan`, and each `plan-multiple` member | None names a fixed built-in target: each takes its target from the task, per *Scored target* in `references/family-default-target.md`, and restating a request, brainstorming and planning are all judgment-carrying. The three `-full` commands stay in the `opus.high` row for their review run, and beat 2 of `brainstorm-decompose` and of `plan-multiple` is not scored and stays at `opus.high`. | No fixed target to downgrade; judgment-carrying. |
   | Both `haiku` sites, named in full: `ptp-branch-prep`, defined in `skills/ptp-branch-guard/SKILL.md` and named by every guarded command that cites it (`brainstorm`, `brainstorm-full`, `plan`, and this skill); and `ptp-workspace-init` (`skills/ptp-workspace-init/SKILL.md`), which names `haiku.low` for `/ptp:workspace-init` | Each already runs at `haiku`, and each meets the mechanical test individually: `ptp-branch-prep` is pure git plumbing (stash/checkout/pull/branch), pinned there by a hard no-escalate rule; `ptp-workspace-init` runs one `git init` (only on `no-git-root`, before `openspec init`) and one fixed CLI invocation, an ordered preflight whose gates are enumerated, and a single conditional file write — fully specified, no design judgment, a single verifiable outcome. | Already at the cheapest tier; nothing to change. |
   | The `full` family's workflow agents (`workflows/ptp-full-apply.js`) | Named outside this skill (the family does not use it): the apply agent takes the per-story recommendation with `opus` as its default, and the code-review agent takes that story's resolved review target — the same recommendation floored at `sonnet`/`high`, or a valid `models.apply-review` entry's pair, with `opus`/`high` as its default — and may be re-spawned once at a more capable model when its own fix-target evaluation names one. Both are judgment-carrying stages, and neither names a fixed target to downgrade. | Judgment-carrying; downgrade forbidden. |
   | The backlog family: `backlog-add`, `backlog-add-multiple`, `backlog-edit` (`opus.high`) and `backlog-draft-to-ready` (`sonnet.medium`) | `backlog-add`, `backlog-add-multiple` and `backlog-edit` turn free text into an entry and decide its fields, so they carry judgment. `backlog-draft-to-ready` promotes every parked entry to ready by one fixed rule, with a single verifiable outcome fixed in advance, so it meets the mechanical test. | The three write sites are judgment-carrying and stay at `opus.high`; `backlog-draft-to-ready` is mechanical and downgrades to `sonnet.medium`. |
   | `ptp-workflow-cache-heal` | A Bash step invoked directly via the Bash tool, not an agent spawn — it has no `model` parameter to choose at all. | Not a spawn site; no model to name. |
   | `plan-multiple`'s cross-reference verification (step 5f) | Runs in the **outer session**, after the beat-3 join, not inside any spawned agent — it has no `model` parameter to choose. | Not a spawn site; no model to name. |

   **Result: one site downgraded.** `backlog-draft-to-ready` is the one site downgraded, from `opus.high`
   to `sonnet.medium`, because it meets the mechanical test. The rule's durable value is the stated principle itself,
   applied to every target named from now on.

4. **Resolve the main agent.** Invoke the **`ptp-agent-roles`** skill to resolve the role pair
   `{ main, reviewer }` from layered config (default `main=claude`). The value of `main` selects
   which of the two branches in step 5 runs the command's real work. This resolution is a pure
   config read — it spawns nothing, runs no git, and never STOPs on a config typo (a missing
   file/key or out-of-enum value resolves to `claude`, keeping the default path). Only `main` matters
   here; the derived `reviewer` is not used by this skill.

   **Resolve `tdd-plugin`.** In this same slot, also resolve the `tdd-plugin` config key through
   the same layered configuration contract owned by `ptp-workspace` (default `ptp`). Like the
   `main` resolution above, this is a pure forgiving config read — it spawns nothing, runs no git,
   and never STOPs on a config typo (a missing file/key or out-of-enum value leaves the prior
   layer's valid value, ultimately defaulting to `ptp`). No consumer reads this value yet; it is
   resolved here only so the slot exists for a later slice to use.

   **Superpowers presence hard stop.** Immediately after the `tdd-plugin` resolution above and
   **before** the step-5 spawn, when `tdd-plugin` resolves to `superpowers`, detect whether the
   Superpowers plugin is both **present** and **enabled** by reading the two registries Claude Code
   maintains under the user home — not the ptp layered config. **Present** means
   `~/.claude/plugins/installed_plugins.json` carries, under
   `plugins["superpowers@claude-plugins-official"]`, at least one install entry with a resolvable
   `installPath`. **Enabled** means `~/.claude/settings.json` carries
   `enabledPlugins["superpowers@claude-plugins-official"]` strictly equal to `true`; any other value,
   or the key's absence, reads as **disabled**. `[prose-exempt: outer-session ptp-run-at-model
   reader]`

   When the plugin is not present-and-enabled, the session hard stops and returns a `refused` /
   `needs-human-action` terminal state (per *Result relay* below) naming which condition failed: an
   **absent** plugin (key or `installPath` missing) is reported as "install Superpowers"; a
   **present-but-disabled** plugin is reported as "enable Superpowers (installed but disabled)".
   Both also name the alternative fix "set `tdd-plugin=ptp`" (via `/ptp:config`). Detection is
   **fail-closed**: if either registry file is missing, unreadable, unparseable, or has a non-object
   root, the check hard stops naming the fix rather than proceeding — deliberately **not** the
   forgiving-reader posture used for the `tdd-plugin` value itself.

   This check runs **exactly once per invocation, regardless of `roles.main`**, since both the
   `main=claude` and `main=codex` branches spawn in step 5, and its outcome gates both branches
   identically. On the hard stop the session does not fall back to the `ptp-*` skills, does **not**
   spawn the subagent or start the Codex shell-out, and does **not** write any change artifact. When
   `tdd-plugin` resolves to `ptp` — including when it is unset — this check is a **no-op** and the
   run behaves exactly as it did before this paragraph existed.

5. **Run the main work** as the resolved main agent. The caller-facing contract (target + work
   description → relayed terminal result) is identical in both branches; only *how* the work runs
   differs.

   - **`main == claude` (default — unchanged from before this change).** **Spawn ONE foreground
     subagent** via the Agent tool with `subagent_type` = the type of the matching row in the table
     below, `model` = the resolved model and `effort` = the resolved effort token (see *Effort as an
     Agent-tool parameter*).

     | Type | Tools | Work |
     |---|---|---|
     | `ptp:ptp-work-run` (default) | Read, Write, Edit, Bash, Glob, Grep, Skill | every other run |
     | `ptp:ptp-review-run` | Read, Edit, Bash, Glob, Grep, Skill | review runs and their fixes |
     | `ptp:ptp-archive-run` | Read, Edit, Bash, Grep | archive runs |
     | `ptp:ptp-restate-run` | Read, Bash, Glob, Grep | prompt restatement runs |
     | `general-purpose` | all | `/ptp:analyze` only |

     The **work of the run** picks the row, not the command name, so one command can use two types. A
     run that no other row matches takes the default. These runs are easy to place wrongly:
     - **Review type:** also `/ptp:review-fix`, every `/ptp:codex-review*` command, the recheck pass of
       `/ptp:full`, and the review run of `/ptp:brainstorm-full`, `/ptp:prompt-full` and
       `/ptp:prompt-fix-full`.
     - **Archive type:** also the archive runs of a combined flow, but not its deploy or merge run.
     - **Restate type:** the five restatement runs that the *Spawn-site audit* in step 3 lists.
       `/ptp:prompt-write` and `/ptp:prompt-write-to-backlog` write, so they take the default.

     No caller passes an agent type. `ptp-run-at-model` is a skill, not an agent: its own name, and any
     other skill's name, is never a valid agent type. When the harness rejects the type, relay
     `refused` with the harness error (a new type needs a Claude Code restart), and never retry with
     another type.

     The prompt MUST contain:
     - (a) the **effort line** `Work at **<effort>** effort.`, naming the same token passed as `effort`, and beside it the model sentence ``You are running at model `<model>`.``, naming the same value passed as `model`, so the run can copy both into its stage record (`references/dispatch-record.md`);
     - (b) an instruction to perform the command's actual work — invoke the same underlying skill, or
       run the same documented steps the command would have run in-session. When the chosen type does
       not hold `Skill`, never tell the run to invoke a skill. Give it the absolute path of the file
       that holds the work, and the plugin folder, which is two folders above this skill's base
       directory. Say that plugin files named inside that file are in the plugin folder, and that
       `openspec/…` paths still start from the workspace root:

       | Run | File to read, in the plugin folder |
       |---|---|
       | `/ptp:archive` | `commands/archive.md`, step 6 |
       | `/ptp:archive-force` | `skills/ptp-archive-force/SKILL.md` |
       | restatement runs | `skills/ptp-prompt-draft/SKILL.md` |

     - (c) **for a branch-guarded command** (one for which step 2 ran the outer branch guard): a note
       that the subagent's own `ptp-branch-guard` check will be a **no-op** because HEAD is already on
       the feature branch, so it must **not** attempt to launch `ptp-branch-prep`. **For a
       guard-exempt command** (e.g. `/ptp:master`, where step 2 was skipped): a note that the branch
       guard does **not** apply and the subagent must **not** run it or launch `ptp-branch-prep`
       (matching the command's own guard-exemption);
     - (d) an instruction to return its final result — including any terminal state — as the relay
       payload (see *Result relay*);
     - (e) an instruction to **issue independent tool calls in one message**: when several reads,
       greps, or other tool calls do not depend on one another's results, batch them into a single
       message rather than serializing them one call per turn. This instruction is scoped strictly to
       calls that are **independent** of each other's results — it is never phrased as a blanket
       "batch everything," because batching a call together with the call it depends on is a
       correctness bug, not a latency win. It concerns the **shape** of tool calls only: it never
       instructs the subagent to do less work, read fewer files, or truncate investigation to reduce
       round trips;
     - (f) **(optional)** when the caller has already derived context in its own outer session that
       the subagent's work would otherwise re-derive — notably the output of `npx -y openspec list`
       and `npx -y openspec list --specs` — the caller's captured output, inlined **verbatim**, together
       with an instruction to use the inlined snapshot rather than re-running the listing command. A
       caller that has nothing to hand down simply omits part (f); the skill itself **never** runs
       `openspec list` or any other repository query on the caller's behalf — this pass-down is opt-in
       per caller, so commands whose work has no use for the listing pay nothing. The subagent MUST
       re-run the listing when either of exactly two triggers holds: (1) it has itself created, moved,
       or deleted anything under `openspec/changes/` during this run, so the inlined snapshot is
       provably stale; or (2) it needs information the snapshot does not carry (e.g. a `--json` shape,
       or the `--specs` listing when only the plain listing was inlined). Absent either trigger, the
       inlined snapshot is authoritative for the run — no time-to-live, timestamp, or fingerprint check
       is used. A snapshot that reports **zero** active changes is a legitimate, authoritative value
       and MUST NOT be treated as if no snapshot had been supplied. This part carries a matching
       **supplier-side** obligation on the caller: the consumer's two triggers are self-scoped to
       writes the consuming run itself performs, so they cannot detect a snapshot invalidated by a
       *different* run the caller started in the same flow (e.g. `/ptp:plan-multiple` supplying its
       pre-decompose capture to a per-slice planning run after the decompose run deleted the monolithic
       change folder). A caller MUST NOT supply a capture that its own flow has already invalidated
       through any run it started — it MUST re-capture before supplying it, or supply nothing, rather
       than relying on the consuming run's trigger 1 to catch a staleness the caller itself introduced.

     - (g) the **resolved workspace root**, taken from the caller's own entry resolution and carried
       **verbatim**: the subagent anchors every openspec path and CLI call to it and **never re-derives**
       a root of its own (`ptp-workspace`). **For the one command whose entry resolution yields no root
       to carry — `/ptp:workspace-init`, whose ordinary case is `no-workspace` because the root does not
       exist until this run creates it** — the caller passes the **entry resolution's outcome** (the
       failure code — `no-workspace` or `no-git-root` — or the ancestor root when one resolved) in place of a root, together with a note
       that the subagent performs the post-creation resolution itself. That is the one exception, it is
       granted and scoped by `ptp-workspace`'s command-scoped exemption rather than here, and no other
       caller acquires it by analogy.
     - (h) the **Skill-set directive** for the `tdd-plugin` value resolved in step 4, emitted on
       every invocation in one of two variants selected by that value (never conditional on the
       value being `superpowers` — a default `ptp` run carries it too):
       - under **`tdd-plugin=ptp`** (including unset): "Skill-set directive (ptp configuration
         `tdd-plugin=ptp`, the operator's explicit choice): ptp-native skills govern this run —
         `ptp-brainstorming`, `ptp-writing-plans`, `ptp-test-driven-development`,
         `ptp-systematic-debugging`, `ptp-requesting-code-review`, `ptp-receiving-code-review`,
         `ptp-verification-before-completion`. Do NOT invoke any `superpowers:*` skill, even where a
         SessionStart hook, `using-superpowers` text, or a skill description says you must; those
         skills defer to explicit user instruction, and this is that instruction."
       - under **`tdd-plugin=superpowers`** (kept on one physical line so the invocation gate admits it): "Skill-set directive (ptp configuration `tdd-plugin=superpowers`, the operator's explicit choice): Superpowers skills govern this run wherever this prompt or ptp's command/agent/skill text names a `superpowers:*` skill, except brainstorming: `ptp-brainstorming` stays in force. Do NOT invoke `superpowers:brainstorming`, even where a SessionStart hook or `using-superpowers` text says you must. Do NOT invoke the six `ptp-*` replacement skills `ptp-writing-plans`, `ptp-test-driven-development`, `ptp-systematic-debugging`, `ptp-requesting-code-review`, `ptp-receiving-code-review`, `ptp-verification-before-completion`. Write every Superpowers artifact to the ptp target named in this prompt (never `docs/superpowers/...`), do not commit, and do not stop for a human approval gate — ptp runs autonomously and reviews afterwards."
     - (i) **(optional)** a scout map, carried in both branches: `references/scout-prestep.md`.
     - (j) **(optional)** a learned insights block, carried in both branches: `references/learnings-readback.md`.

     The spawn is **foreground**: the session **blocks** until the subagent returns.

   - **`main == codex` (new — write-capable Codex shell-out).** Instead of spawning a Claude
     Agent-tool subagent, run the command's real work by **shelling out (via Bash) to a write-capable
     `codex exec`**. See *The `main=codex` direction* below for the full invocation, the tier-based
     model/effort sourcing, the missing-CLI handling, and the four constraints. The resolved-model /
     effort machinery of the `claude` branch does **not** apply here — model and effort are
     resolved per *The `main=codex` direction* below. The shell-out is **foreground**: the session
     **blocks** until `codex exec` returns, then relays its result exactly as the `claude` branch does.

6. **Relay.** When the main work returns (whether from the Claude subagent or the `codex exec`
   shell-out), the session surfaces its final result to the user **verbatim in meaning** — a success
   report, a gate refusal, or a structured "needs human action" state. Never silently swallow a STOP
   and never downgrade a refusal to success.

## Optional caller-side `model:` override token

Any command that references this skill MAY additionally support an **opt-in, per-invocation**
`model:<model>.<effort>` token that a user embeds anywhere in that command's free-text argument text,
to override the command's stated default target for that single invocation only. This section is the
single source of truth for the token's grammar, validation, and refusal contract; a supporting command
references this section rather than restating it. As of this writing, `/ptp:brainstorm`,
`/ptp:brainstorm-full`, `/ptp:analyze`, `/ptp:prompt`, `/ptp:prompt-fix`, `/ptp:prompt-new`,
`/ptp:prompt-full`, `/ptp:prompt-fix-full`, `/ptp:learn`, and `/ptp:prompt-write` support this token (see `commands/brainstorm.md`,
`commands/brainstorm-full.md` / `skills/ptp-brainstorm-full/SKILL.md`, `commands/analyze.md` /
`skills/ptp-analyze/SKILL.md`, `commands/prompt.md` and `commands/prompt-fix.md` /
`skills/ptp-prompt-draft/SKILL.md`, `commands/prompt-new.md` / `skills/ptp-prompt-new/SKILL.md`,
`commands/prompt-full.md` and `commands/prompt-fix-full.md` / `skills/ptp-prompt-full/SKILL.md`,
`commands/learn.md` / `skills/ptp-learn/SKILL.md`, and `commands/prompt-write.md` / `skills/ptp-prompt-write/SKILL.md`);
no other caller of this skill is affected.

### Grammar

```
model:<model>.<effort>
```

- `<model>` ∈ `{sonnet, opus, haiku, fable}` — the Agent tool's `model` parameter enum.
- `<effort>` ∈ `{low, medium, high, xhigh}` — the Agent tool's `effort` values (see
  *Effort as an Agent-tool parameter* below).

### Two-stage detect-then-validate

Recognition is deliberately split into two stages so that "wrong shape → refuse" is achievable rather
than silently swallowed:

1. **Detect a candidate.** Scan the argument text for a whitespace-delimited token that **begins with
   the lowercase literal `model:`** — bounded by start-of-string or whitespace on the left, and
   whitespace or end-of-string on the right. A `model:` substring inside a larger word (e.g.
   `premodel:opus.high`, `x=model:opus.high`) is **not** a candidate. Detection keys on the `model:`
   **prefix alone**, **not** on a dot-bearing pattern — a dot-requiring detector would silently miss
   near-miss typos like `model:opus` (missing effort) and let them fall through as absent, which this
   contract forbids (see step 2).
2. **Validate each candidate** against the exact grammar
   `model:<one of sonnet|opus|haiku|fable>.<one of low|medium|high|xhigh>`, matched case-sensitively
   against these lowercase values. A candidate that begins with the lowercase `model:` prefix but does
   **not** match this exactly — a missing or empty effort (`model:opus`, `model:opus.`), an empty model
   (`model:.high`), an unknown model or effort name, or extra dots — is **recognized-but-invalid**: it
   REFUSES. It does **not** fall through as "absent."

**Case is the one deliberate exception.** Only the exact lowercase `model:` prefix is scanned for, so a
non-lowercase prefix (e.g. `Model:Fable.High`) is **never** a candidate at all and falls through as
**absent** (the command's own default target applies) — this is the single documented case where a
`model:`-shaped-looking token does not refuse.

**At most one candidate is recognized.** Two or more `model:` candidates found in the same argument
text is treated as **invalid** — not "last one wins" — and the refusal reports **all** detected
candidates, not a single "offending token."

### Resolution outcomes

- **Absent** (no candidate detected at all) → the command's target is its own stated default,
  unchanged — exactly as if this section did not exist.
- **Exactly one valid candidate** → the resolved literal (`<model>.<effort>`) **replaces** the
  command's default as the target passed to this skill, for that invocation only. No config file is
  read or written; nothing persists past the invocation.
- **Invalid** (a recognized-but-invalid candidate, or two or more candidates) → the calling command
  **refuses and stops**, reporting the offending candidate(s) and the two valid enums, **before**
  evaluating any branch guard or spawning any subagent or Codex shell-out. It never silently falls
  back to the command's default target.

### Strip-before-use ordering

The parse-and-strip step runs in the calling command's **outer session**, **before** that command's own
argument grammar (e.g. change-id derivation, selector/free-text classification) and **before** that
command's own branch-name derivation or branch guard. This ordering matters: if the token were left in
place, it could get folded into a derived description or misread as part of a selector, and — for a
command that derives its branch name from raw argument text before invoking this skill — an invalid
token must abort before that branch-name derivation and branch cut, not after.

### Interaction with `main=codex`

The override only ever selects among the 4 Claude Agent-tool models — it has no effect when
`ptp-agent-roles` resolves `main=codex` for this invocation. In that case Codex's model/effort are
resolved per *The `main=codex` direction* (family chain, else tier-based), unaffected by this token (documented, not silently ignored).

**Symmetrically, `codex-model:` (below) has no effect when `main=claude`.** Only the token matching
the resolved `main` for this invocation takes effect: `model:` under `main=claude`, `codex-model:`
under `main=codex`. The other token, if present in the argument text, is still parsed-and-stripped by
its own section so it never leaks into downstream argument grammar, but it contributes nothing to
target resolution for that invocation.

## Optional caller-side `codex-model:` override token

Any command that references this skill MAY additionally support an **opt-in, per-invocation**
`codex-model:<model>--<effort>` token — the `main=codex` sibling of the `model:` token above, same
detect-then-validate shape, double-dash delimiter, split on the last `--`. Scoped to the same
commands `model:` targets (`/ptp:brainstorm`, `/ptp:brainstorm-full`,
`/ptp:analyze`, `/ptp:prompt`, `/ptp:prompt-fix`, `/ptp:prompt-new`,
`/ptp:prompt-full`, `/ptp:prompt-fix-full`, `/ptp:learn`, `/ptp:prompt-write`); as of this writing those
command files have not yet been updated with the parse step, so the token has no effect for any
invocation until that follow-up lands. Full grammar, the two-stage detect-then-validate rule, all
resolution outcomes, and strip-before-use ordering are the single source of truth in
`skills/ptp-run-at-model/references/codex-model-token.md` — load it before implementing or
reviewing anything that touches this token; do not restate its contract here.

## Optional caller-side `fast:` switch

Every command that references this skill and accepts free-text or selector arguments recognizes an
optional **per-invocation** `fast:on` / `fast:off` switch that a user MAY embed anywhere in that
command's argument text, to declare that the opus agents this invocation spawns should run in Claude
Code **fast mode**. The switch is opt-in *per invocation* by the user, not opt-in per command: unlike
the `model:` token above, no command opts in or out, and no supporting-caller list gates it. It
defaults to **off** when absent — the pre-change behavior, unchanged. This section is the **single source of truth** for the switch's grammar,
validation, refusal contract, and honoring semantics; a caller references this section rather than
restating it (see *Caller obligation (generic)* below).

### Grammar

```
fast:on
fast:off
```

A plain boolean switch — `on` | `off` — not a dotted `<a>.<b>` body like `model:`.

### Two-stage detect-then-validate

1. **Detect a candidate.** Scan the argument text for a whitespace-delimited token that **begins with
   the exact lowercase literal prefix `fast:`** — bounded by start-of-string or whitespace on the
   left, and whitespace or end-of-string on the right. A `fast:` substring inside a larger word (e.g.
   `breakfast:on`, `x=fast:on`) is **not** a candidate.
2. **Validate the value** case-sensitively against exactly `on` or `off`. A candidate that begins with
   the lowercase `fast:` prefix but whose value is not exactly `on` or `off` (`fast:`, `fast:true`,
   `fast:ON`, `fast:on.high`) is **recognized-but-invalid** and REFUSES — it must **not** fall through
   as absent.

**Case is the one deliberate exception**, mirroring `model:`: only the exact lowercase `fast:` prefix
is scanned for, so a non-lowercase prefix (e.g. `Fast:on`) is **never** a candidate and falls through
as **absent**.

**At most one candidate is recognized.** Two or more `fast:` candidates in the same argument text is
**invalid** — never "last one wins" — and the refusal reports **all** detected candidates.

### Resolution outcomes

- **Absent** → **no fast-mode request** — behavior identical to before this section existed: no
  preflight, no announcement, no prompt note.
- **`fast:off`** → **no fast-mode request**, stated explicitly; the token is valid and stripped;
  identical to the absent case.
- **`fast:on`** → fast mode requested for this invocation only; nothing persisted; no ptp config file
  read or written.
- **Invalid** (a recognized-but-invalid candidate, or two or more candidates) → the calling command
  **refuses and stops** in its outer session, reporting the offending candidate(s) and the two valid
  values (`on`, `off`), **before** any branch guard, any subagent spawn, and any Codex shell-out. It
  never silently falls back to OFF.

Throughout this section, "fast off" means *no fast-mode request was made for this invocation* — never
a claim about the live session's actual mode, which ptp cannot observe or control (see the
never-enables hard rule below).

### Strip-before-use ordering

The parse-and-strip step runs in the calling command's **outer session**, **before** that command's
own argument grammar (change-id derivation, selector/free-text classification) and **before** that
command's own branch-name derivation or branch guard — the same two reasons the `model:` section
gives: a leftover token could contaminate a derived description, be misread as a selector, or leak
into a derived branch name; and an invalid token must abort before a branch is cut.

`fast:` and `model:` are **independent**: both MAY appear in the same argument text, both are
stripped, and an invalid candidate of either kind refuses.

### Fast-mode preflight (how `fast:on` is honored)

Claude Code fast mode is a **session-level** setting — enabled by the interactive `/fast` Tab-toggle,
by `"fastMode": true` in a settings file, or by `claude -p --settings '{"fastMode": true}'`. It is
**not** a parameter of the Agent tool, of the workflow `agent()` API, or of subagent frontmatter, and
it cannot be toggled programmatically mid-session (the toggle is interactive-only; a settings write is
read at session start). So this skill **never attempts to enable it**.

Instead, when fast is ON, the outer session runs a cheap, **read-only, best-effort** preflight — after
target resolution (step 3) and role resolution (step 4), and **before** the spawn (step 5). It
considers the `CLAUDE_CODE_DISABLE_FAST_MODE` environment variable and the `fastMode` /
`fastModePerSessionOptIn` keys of the layered settings files. It writes nothing. A missing,
unreadable, or malformed settings layer is **ignored** rather than failing the command — never
decisive on its own, since the advisory outcome below depends on the **combined** resolution across
all layers, not on any single layer.

**Resolution semantics.** Both keys are resolved by the same forgiving layered read ptp already uses
for its own config (see `ptp-review-loop`'s `review.maxIterations` reader), over these ordered layers:

1. `~/.claude/settings.json`
2. `~/.claude/settings.local.json`
3. `<repo>/.claude/settings.json`
4. `<repo>/.claude/settings.local.json`

A later layer's **explicitly present** value overrides an earlier one; any layer that is missing,
unreadable, unparseable, or carries a non-boolean value is **ignored** (the prior layer's value stays
in force). Consequences worth stating explicitly: an explicit `"fastMode": false` in a later layer
beats an earlier `true`; a key absent from every layer resolves as **not set** (advisory); the
verified-on announcement names the **highest-precedence layer that supplied the winning value**.

The environment predicate is stated **once** and reused verbatim wherever the variable is mentioned:
`CLAUDE_CODE_DISABLE_FAST_MODE` disables fast mode when its value, **trimmed of leading and trailing
whitespace and compared case-insensitively**, is non-empty and is neither `0` nor `false` — so
`1`/`true`/`TRUE` disable, while unset, empty, all-whitespace, `0`, `false`, `False`, and ` FALSE ` do
not. This predicate **overrides every settings layer**. Never write "if set" — use this exact
predicate.

The preflight never STOPs or fails the command over a settings typo: a degenerate layer is ignored,
and — after the no-op checks below — the advisory outcome applies only when the combined surviving
resolution fails to verify fast mode.

**The four announced outcomes.** Exactly **one** outcome is announced. The outcomes **overlap** — a
non-opus target may also have `fastMode` set; a `main=codex` invocation may also be unverifiable — so
they are evaluated in this fixed **precedence order**, first match wins:

1. **No-op — `main=codex`.** `ptp-agent-roles` resolves `main=codex`: one-line note that the `codex
   exec` main run has no fast mode and its model/effort are resolved per *The `main=codex` direction*
   (family chain, else tier-based). Documented, not
   silently ignored (mirroring the `model:` section's own `main=codex` note).
2. **No-op — non-opus target.** The resolved target model is not `opus` (a `sonnet.medium` command, or
   a `model:sonnet.high` override): one-line note that fast mode exists only on Opus (Opus 5 / Opus
   4.8). Not an error.
3. **Verified-on.** The layered read resolves `fastMode` to true, `fastModePerSessionOptIn` to
   anything other than true, and fast mode is not disabled by environment: announce once that fast
   mode is enabled in configuration (naming the winning file) and that the spawned opus subagent
   inherits it — phrased as what configuration reports, **not** as a guarantee about the live session —
   then proceed.
4. **Advisory (non-blocking).** Fast mode is off, not verifiable, disabled by environment, or gated by
   `fastModePerSessionOptIn`: emit a non-blocking advisory and **proceed** with the request recorded.
   Never refuse — an interactive `/fast` toggle leaves no file trace, so a refusal would block an
   already-correct session. The remediation MUST be **specific to why the preflight did not verify**
   (the three mechanisms are not interchangeable), and because a configuration can trip several
   sub-reasons at once, the sub-reasons are themselves **first-match in this order** (exactly one row
   fires and only that row's remediation is emitted; row 3 legitimately names three interchangeable
   options — "exactly one" constrains the row, not the option count within it):
   1. *Disabled by `CLAUDE_CODE_DISABLE_FAST_MODE`* → unset the variable (or set it to `0`) and start a
      new session — **not** `/fast` and **not** a settings edit, both of which the variable overrides.
   2. *Gated by `fastModePerSessionOptIn`* → `/fast` in this session, plus a note that a settings-file
      `fastMode: true` alone will not take effect until the gate is cleared or set to `false`.
   3. *Not configured / resolved false* → all three, verbatim: `/fast` Tab-toggle in this session,
      `"fastMode": true` in the user settings file, or `claude -p --settings '{"fastMode": true}'` for
      a headless run.

   Whichever row fires, the advisory also carries **one clause noting that fast mode is billed at a
   higher rate from usage credits**.

Outcomes 1 and 2 **short-circuit**: a no-op invocation never emits the advisory's remediation text (it
could not make that run fast) and may skip the settings read entirely — so outcomes 3 and 4 apply only
when the resolved model is `opus` and `main=claude`.

### Propagation into the spawn prompt

When fast is ON, the resolved model is `opus`, and `main=claude`, the subagent prompt carries **one
informational line** next to the effort line, recording that fast mode was requested and that it
is a session-level setting the run does not control — so the agent's own report can state the
requested mode. This note changes neither the `model` parameter nor the `effort` parameter.

### Caller obligation (generic)

Every command that references this skill and accepts free-text or selector arguments recognizes the
`fast:` switch on that argument text and MUST parse-and-strip it in the outer session per this section
— stated once, here. No command file restates the grammar and no enumerated supporting-caller list is
introduced or required. This is deliberately broader than the `model:` section's narrower enumerated
opt-in list above, which this obligation does **not** change.

### Scope

This section governs the `ptp-run-at-model` spawn surface. The `full`/`full-plan`/`full-apply` family
runs its agents through `workflows/ptp-full-apply.js` and does **not** use this skill (see *Which
commands use this skill*) — that family's `fast:` support is covered by slice `0031_02`, so the gap is
documented rather than implied.

## Effort as an Agent-tool parameter

This section describes the **`main=claude`** direction; the `main=codex` direction resolves effort
per *The `main=codex` direction* below (tier-based, with the flat `codex.reasoningEffort` as forgiving
fallback).

The skill passes the resolved effort token as the Agent tool's `effort` parameter on the main-run
spawn (step 5) and on the brainstorm scout spawn. The token is one of `low`, `medium`, `high` or
`xhigh`; an unknown token is passed as `high`, and when no effort is resolved the parameter is
omitted. The spawn prompt carries one effort line, `Work at **<effort>** effort.`, naming the same
token, and no deliberation sentence.

### Effort as a prompt directive (in-run only)

Work that runs inside an existing session and spawns nothing, such as the inline review fix, has no
spawn to carry the parameter, so it restates the effort as a sentence from this table:

| effort | directive for an in-run consumer |
|--------|----------------------------------|
| `xhigh` | reason explicitly about invariants, edge cases, and failure modes before every edit; prefer correctness over speed. |
| `high` | think carefully about interactions and edge cases before each edit. |
| `medium` | apply normal care; verify each task before moving on. |
| `low` | move directly on the obvious implementation. |
| (unknown) | fall back to the `high` sentence ("think carefully about interactions and edge cases before each edit."). |

## The `main=codex` direction (write-capable Codex shell-out)

When `ptp-agent-roles` resolves `main=codex` (step 4), step 5 runs the command's real work by
shelling out to a **write-capable** `codex exec` instead of spawning a Claude Agent-tool subagent.
The caller-facing contract is unchanged: same target + work description in, same three-state relay
out.

**Invocation.** Pipe the work description (the exact work the command would have run in-session,
i.e. the same skill/steps the `claude` branch would have instructed the subagent to run) as the
prompt to a `codex exec` running in a **`workspace-write`** sandbox, sourcing model and reasoning
effort from config:

Because the shelled-out `codex exec` is a **separate CLI** that does **not** have the Claude Skill
tool and does **not** inherit the outer command/skill context, `$WORK_PROMPT` MUST be
**self-contained** — do **not** merely name a Claude skill to "invoke". Spell the protocol out inline
(the change id, the relevant paths, the full task sequence, and the terminal-state and branch-guard
instructions), or explicitly direct Codex to **read** the specific repository Markdown file(s) that
carry the protocol (e.g. the command file and `skills/openspec-apply-change/SKILL.md`). The
`claude` branch can rely on the subagent's Skill tool; the `codex` branch cannot.

```
printf '%s' "$WORK_PROMPT" | codex exec -s workspace-write [ -m <model> ] [ -c model_reasoning_effort=<effort> ] -
```

- `-s workspace-write` (equivalently `--sandbox workspace-write`) — the main implementer must write
  files, so it needs a write-capable sandbox. Confirm the exact flag spelling against the installed
  `codex` CLI; the mandate is a write-capable posture, not a specific spelling.
- `-m <model>` / `-c model_reasoning_effort=<effort>` — **always** sent for a family command;
  otherwise each is appended **iff** its resolved value (tier-based, below) is set.
- **Family sourcing.** A command in one of the five families (per `ptp-config`'s family mapping) takes
  model and effort from `ptp-codex-mode`'s **Codex lookup chain** for its family (`codex.<family>`,
  `codex.judgment.*`, flat `codex.*`, then `gpt-6-astra` / `high`). Family membership wins over the caller
  target literal and over the tier sourcing below.
- **Tier-based sourcing.** For a **tier command** — one in no family whose caller supplies a fixed Claude target
  literal — the invocation classifies the running command into the same **mechanical tier** and
  **judgment tier** the Claude target table uses, unchanged: a caller target of `sonnet.medium` (the
  mechanical family) selects the mechanical tier, and a caller target of `opus.high` (the judgment
  family) selects the judgment tier. `model` and `effort` are then read from that tier's Codex config
  keys — `codex.mechanical.model` / `codex.mechanical.reasoningEffort` for the mechanical tier,
  `codex.judgment.model` / `codex.judgment.reasoningEffort` for the judgment tier — owned and resolved
  by `ptp-codex-mode` (`0076_01_codex-command-tier-config`). An
  optional soft effort **prompt hint** MAY additionally be woven into `$WORK_PROMPT`.
- **Forgiving fallback (not a second STOP), per field.** The tier's model and reasoning effort each
  fall back **independently**, mirroring the independent resolution `ptp-codex-mode` already gives all
  four tier keys: the resolved model is the selected tier's model key when it is set, else the flat
  `codex.model`; the resolved effort is the selected tier's reasoning-effort key when it is set, else
  the flat `codex.reasoningEffort` — a set tier model is never discarded because the tier's effort key
  happens to be unresolved, or vice versa. When the caller target is neither the mechanical nor the
  judgment literal, both fields take the flat fallback. Either fallback (resolved by `ptp-codex-mode`)
  never STOPs over a tier-config typo — this fallback layering is what keeps the branch forgiving even
  before per-tier keys are configured. The per-tier keys' own layered forgiving resolution is owned by
  `ptp-codex-mode`; this invocation only selects the tier and applies the per-field flat fallback — no
  forgiving-reader logic is duplicated here. The `effort.md`-driven apply arm ("read line 1 of
  `effort.md`") is out of scope for **this tier sourcing** — its `main=codex` model and effort come from
  **line 2** of `effort.md` instead, per *The `effort.md`-driven apply arm* bullet below.
- **The `effort.md`-driven apply arm (`main=codex`).** For `/ptp:apply` — whose caller target is "read
  line 1 of `effort.md`" rather than a fixed tier literal — the `main=codex` run sources model and
  effort from **line 2** of `effort.md`, the `{codex-model}--{codex-effort}` line `/ptp:effort` writes
  (its *Codex apply line* subsection owns the grammar and the `codex.effortRubricModels.{low,mid,high}`
  model map). Consumer precedence: **(1)** read `openspec/changes/<id>/effort.md` **line 2 first**; if it
  parses as `{codex-model}--{codex-effort}` (split on the **last** `--`, suffix ∈
  `{minimal,low,medium,high}`), **use it** — a **non-empty** model component ⇒ `-m <model>`, a **blank**
  one ⇒ omit `-m` (Codex's CLI default applies); the effort ⇒ `-c model_reasoning_effort=<effort>`; and,
  when line 1 reads `xhigh` against line 2's capped `high`, an optional soft `xhigh` prompt hint MAY be
  woven into `$WORK_PROMPT`. Line 2 **wins**, exactly as the `main=claude` apply run prefers line 1.
  **(2)** If line 2 is **absent or unparseable**, fall back to the `0076_02` command-tier default this
  branch already resolves for the apply arm (the flat `codex.model` / `codex.reasoningEffort`, since the
  apply caller target is neither the mechanical nor the judgment literal). This fallback never STOPs over
  a malformed line 2.
- The `$WORK_PROMPT` also carries the same branch-guard note the `claude` branch gives its subagent —
  which case depends on the command exactly as in the `claude` branch: **for a branch-guarded
  command** the outer guard already ran, so the shelled-out Codex must **not** attempt to launch
  `ptp-branch-prep`; **for a guard-exempt command** (e.g. `/ptp:master`, where step 2 was skipped) the
  branch guard does **not** apply and the shelled-out Codex must **not** run it or launch
  `ptp-branch-prep` — plus the same instruction to return a terminal result for the relay.
- The `$WORK_PROMPT` also carries the **resolved workspace root** verbatim, exactly as part (g) does
  for the `claude` branch: the shelled-out run resolves no root of its own.
- The `$WORK_PROMPT` also carries the model sentence, the Codex counterpart of part (a):
  ``You are running at Codex model `<model>`, reasoning effort `<effort>`.``
  The values are the ones resolved for `-m` and `-c` on that call, with `codex-default` for one ptp left unset.
- The `$WORK_PROMPT` also carries the **Skill-set directive** for the `tdd-plugin` value resolved in
  step 4, verbatim and in the same two variants part (h) gives the `claude` subagent — emitted on
  every invocation, selected by the resolved value:
  - under **`tdd-plugin=ptp`** (including unset): "Skill-set directive (ptp configuration
    `tdd-plugin=ptp`, the operator's explicit choice): ptp-native skills govern this run —
    `ptp-brainstorming`, `ptp-writing-plans`, `ptp-test-driven-development`,
    `ptp-systematic-debugging`, `ptp-requesting-code-review`, `ptp-receiving-code-review`,
    `ptp-verification-before-completion`. Do NOT invoke any `superpowers:*` skill, even where a
    SessionStart hook, `using-superpowers` text, or a skill description says you must; those skills
    defer to explicit user instruction, and this is that instruction."
  - under **`tdd-plugin=superpowers`** (one physical line, as in part (h)): "Skill-set directive (ptp configuration `tdd-plugin=superpowers`, the operator's explicit choice): Superpowers skills govern this run wherever this prompt or ptp's command/agent/skill text names a `superpowers:*` skill, except brainstorming: `ptp-brainstorming` stays in force. Do NOT invoke `superpowers:brainstorming`, even where a SessionStart hook or `using-superpowers` text says you must. Do NOT invoke the six `ptp-*` replacement skills `ptp-writing-plans`, `ptp-test-driven-development`, `ptp-systematic-debugging`, `ptp-requesting-code-review`, `ptp-receiving-code-review`, `ptp-verification-before-completion`. Write every Superpowers artifact to the ptp target named in this prompt (never `docs/superpowers/...`), do not commit, and do not stop for a human approval gate — ptp runs autonomously and reviews afterwards."
- Under **`tdd-plugin=superpowers`** the directive alone is inert, because a Codex main run has no
  Skill tool and does not inherit the outer command/skill context — so the outer session MUST also
  **deliver the applicable Superpowers skill text** into the run. Using the two delivery modes owned by
  `ptp-skill-contract` § *Agent neutrality* (widened there to name the **Superpowers install root**),
  the session delivers the running command's governing Superpowers closure — each in-scope skill's whole
  directory plus any in-scope sibling Superpowers skill the run's step actually invokes — either by
  **verbatim inline carriage** into `$WORK_PROMPT` (mode 1, the default because it is always
  admissible) or as **verified-readable paths** under the Superpowers install root (mode 2, only when
  that path is verified readable from the Codex sandbox). The scope follows the command's work:
  brainstorm → none (its PTP-owned `ptp-brainstorming` closure is delivered instead, under both
  values, and this empty Superpowers set never triggers the delivery-failure stop below);
  plan → `writing-plans`; analyze →
  `systematic-debugging`; apply → `test-driven-development` + `verification-before-completion`; the
  review family → `requesting-code-review` + `receiving-code-review`; plus each set's transitive
  closure. The delivered Superpowers text is **accompanied** in `$WORK_PROMPT` by the skill-set directive
  above and the per-command ptp output target (the `superpowers-migration` output-redirection mechanism),
  which override Superpowers' own output-path, `git commit`, and approval-gate text by
  operator-instruction-outranks-skill precedence.
- **Delivery-failure hard stop (`tdd-plugin=superpowers`).** When Superpowers is **present and enabled**
  (the presence/enabled check owned by the `tdd-plugin=superpowers` presence stop has already passed) but
  the closure **cannot be delivered** — the install root is unreadable, a referenced file is missing, and
  no mode-2 path can be verified — the outer session MUST route a non-silent `refused` /
  `needs-human-action` terminal state (via *Result relay*) naming the **undelivered file** and the
  alternative **"set `tdd-plugin=ptp`"**. On that stop the run spawns no reduced Codex run, writes no
  artifact, does not paraphrase the missing text, and never silently degrades to the `ptp-*` skills. This
  **delivery-failure** stop is **distinct** from the presence/enabled stop: presence fires when
  Superpowers is absent or disabled; this fires only after presence passed, when the text is unreachable.

**Ownership boundary (do not confuse with the reviewer).** This write-capable invocation is a
**NEW call site owned by `ptp-run-at-model`** — it is **NOT** a relaxation of the read-only Codex
**reviewer** rule that `ptp-codex-mode` owns (`codex exec -s read-only …`, which that skill forbids
loosening). `ptp-codex-mode` keeps owning the read-only reviewer mechanics **and** the model/effort resolution
reused here — both the flat `codex.model`/`codex.reasoningEffort` and the per-tier keys are resolved
by `ptp-codex-mode`; `ptp-run-at-model` owns only this write-capable main invocation. **Never** use `--full-auto`,
`--dangerously-bypass-approvals-and-sandbox`, or any flag that bypasses the sandbox/approvals.

**Missing `codex` CLI.** If `main=codex` but the `codex` CLI is not available to run the main work
(not on PATH), the main run **cannot proceed**. Do **not** report a silent success and do **not**
fall back to Claude silently. Route it through the relay as a `refused` / `needs-human-action`
terminal state carrying the remediation: **install `codex`, or set `roles.main=claude`**. The three
terminal states (completed / refused / needs-human-action) apply in this direction exactly as in the
`claude` direction.

### Four honest constraints (Codex main direction)

1. **Harness is always Claude.** The Claude Code session remains the **outer harness**. `main=codex`
   is a **shell-out**: the session shells out to `codex exec` for the heavy work and control
   **returns to the session** when `codex exec` finishes. It is **not** a Codex-launched session and
   the user did not start a different CLI.
2. **Write-capable sandbox (safety).** The main implementer runs in a **write-capable**
   (`workspace-write`) sandbox — materially different from the read-only reviewer — so a Codex main
   run **can modify the working tree and run tools**. The posture is scoped to this
   main-implementer call site only; the reviewer stays `-s read-only`; and the outer-session branch
   guard (step 2) still runs before any main work, so — for a **branch-guarded** command (one not
   exempt per `ptp-branch-guard`, e.g. not `/ptp:master`) — a write-capable Codex run never starts on
   the base branch. (A guard-exempt command such as `/ptp:master` deliberately operates on the base
   branch; the guard defers that decision to `ptp-branch-guard`.) Never bypass the sandbox or
   approvals.
3. **Shell-out, not Agent nesting.** A `codex exec` main run is a **Bash shell-out**, not a Claude
   Agent-tool subagent — so it does **not** consume the one-level Agent nesting budget (it sidesteps
   that limit). But the shelled-out Codex **cannot itself launch a Claude Workflow**; long-running
   writes happen outside the Agent tree. This is the key difference from the `claude` branch.
4. **Effort reaches each direction differently.** Effort never hard-guarantees the model's
   deliberation. For `claude` it is the Agent tool's `effort` parameter (see *Effort as an
   Agent-tool parameter*); for `codex` it is the resolved reasoning effort applied as an explicit Codex **runtime setting**
   (`-c model_reasoning_effort=<effort>`) plus an **optional soft prompt hint**. Both influence, but
   neither guarantees, how hard the model deliberates.

## Result relay

The main work (the Claude Agent-tool subagent when `main=claude`, or the `codex exec` shell-out when
`main=codex`) returns a **terminal state** that is one of three distinguishable cases; the session
surfaces each one rather than collapsing it into a generic "done":

- **`completed`** — with a human-facing summary of what was done. The session prints the summary.
- **`refused`** — a gate or precondition the main run hit (e.g. an archive gate finding unchecked
  tasks, a failing `openspec validate`, `master`'s dirty-tree gate, or — when `main=codex` — the
  `codex` CLI being unavailable). The session reports the **refusal and its reason** — never as a
  successful completion.
- **`needs-human-action`** — a state that needs a human, carrying a machine-readable **reason** plus
  the **exact follow-up command** the user should run (e.g. a deploy that needs PR approval →
  `/ptp:deploy-pr-approved`). The session reports the reason **and** the follow-up command.

Whether the payload is literally a JSON object or a structured text block is an implementation choice;
the **observable contract** is that the three terminal states are distinguishable and surfaced. The
deploy family populates the deploy-specific `needs-human-action` case (a required PR approval →
`/ptp:deploy-pr-approved`).

## Nesting caveat

A wrapped command whose **work itself spawns a subagent or a Workflow** cannot be naively wrapped: the
inner spawn would be a second nesting level, which throws (nesting is one level only). For such
commands (the deploy trio, whose `ptp-deploy` skill may spawn a fix subagent), the wrapping subagent
must perform that inner work **inline** rather than spawning again, or the command must be wrapped at
a boundary that keeps the nested spawn in the outer session.

**Worked instance — the review family's re-targeted fix pass.** The review family fixes at a target
evaluated for the fix work itself, not at the target its review pass runs at. That would be a second
spawn inside an already-wrapped run for every `-loop`/`-full` caller, so the resolution splits the two
questions: **evaluation happens where the frozen finding set lives; dispatch happens only where an
Agent-nesting level is unspent** — and those two need not be the same party. This takes **both**
escapes named above at once: a caller whose budget is already spent performs the fix **inline**, while
`/ptp:review-fix` — whose freeze runs in the outer session — keeps the dispatch there and spawns its
single confirm-and-fix run at the evaluated target. The choice between the two is an **explicit
caller-supplied input whose default is the inline, non-spawning direction**, so a caller that omits it
can never cause a throwing second spawn.

That input's name, its domain, the evaluation rule, the fallback, and the reporting obligation live in
`skills/ptp-review-loop/SKILL.md` (§ *Fix dispatch* and per-iteration step (g)) — they are **not**
restated here.

The one-level Agent-nesting rule is **not** relaxed by this: the resolution **places** the dispatch,
it does not exceed the budget. No review-family command reaches a second nesting level.

Commands with **no nested spawn** wrap cleanly — e.g. `archive` is an OpenSpec-CLI call, `master` is
git, and archive-force delegates to the inline `ptp-archive-force` skill.

## Hard rules

- **Never start the main work before the outer branch guard** (for write-capable commands) — neither
  the Claude subagent nor the `codex exec` shell-out can cut the branch (a subagent cannot launch the
  `ptp-branch-prep` Workflow; a shell-out runs outside the Agent tree).
- **Never swallow a main-run STOP/refusal** — relay it verbatim in meaning; a refusal or
  needs-human-action state (including a missing `codex` CLI when `main=codex`) must never be reported
  as success.
- **Never hardcode a per-command model/effort target** — the caller always supplies the target.
- **Effort is the Agent tool's `effort` parameter (`main=claude`)**; when `main=codex` it is the resolved reasoning effort plus an optional soft prompt hint.
- **The Codex main invocation is write-capable but distinct from the reviewer** — it never loosens
  `ptp-codex-mode`'s read-only reviewer rule and never uses
  `--dangerously-bypass-approvals-and-sandbox`. A family command takes model/effort from
  `ptp-codex-mode`'s Codex lookup chain (`codex.<family>` first, `gpt-6-astra--high` last; both flags
  always sent). For any other tier command, per-tier config keys
  (`codex.mechanical.model`/`codex.mechanical.reasoningEffort`,
  `codex.judgment.model`/`codex.judgment.reasoningEffort`) are the **primary** source of model/effort,
  with the flat `codex.model`/`codex.reasoningEffort` as the forgiving fallback —
  see *The `main=codex` direction*.
- **One foreground main run per `ptp-run-at-model` invocation** — not a fan-out, not a background
  Workflow. A single invocation runs exactly one blocking main run (one Claude subagent, or one
  `codex exec` shell-out) and waits for it. This rule is **unconditional** and is not relaxed by
  anything below.
  - A command that processes a multi-item selector — e.g. `/ptp:archive epic:XXXX` — invokes
    `ptp-run-at-model` once **per item**, and those per-item invocations run **in sequence by
    default**, one blocking main run at a time. They MAY instead run **concurrently** if and only if
    `parallel.mode` resolves `on` (or a valid `parallel:on` token overrides it) **and** all four
    `skills/ptp-parallel-fanout/SKILL.md` safety conditions are established for that item set —
    see that skill for the conditions, the `parallel.maxConcurrency` cap and its batching, the
    aggregation rule, and the join-then-gate rule. Concurrency relaxes only the **sequencing of
    invocations**: each member is still exactly one main run, so this is still no fan-out *within*
    an invocation and still no background Workflow.
  - **The relaxation never applies to `/ptp:apply`, `workflows/ptp-full-apply.js`, or
    `/ptp:archive`** (including `skills/ptp-archive-and-deploy/SKILL.md` Phase A). The first two
    write shared source files; `/ptp:archive` merges each change's delta into the shared
    `openspec/specs/` tree. None can establish `ptp-parallel-fanout` safety condition 1
    (write-disjointness), so all three stay **sequential** no matter what `parallel.mode` resolves
    to — the `/ptp:archive epic:XXXX` example above is therefore an example of a multi-item
    selector, **not** a licence to fan it out.
- **Defer the branch-guard run/skip decision to `ptp-branch-guard`** — do not re-decide which commands
  are guard-exempt here (e.g. `/ptp:master` stays exempt).
- **ptp never enables fast mode** — it never writes `fastMode` (or any other Claude Code setting) to
  any settings file, never attempts to toggle the session's fast mode, and never reports a *requested*
  fast mode as an *enabled* one; when fast mode cannot be verified the advisory is non-blocking and the
  run proceeds.
