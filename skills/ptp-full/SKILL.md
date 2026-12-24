---
name: ptp-full
description: Own the end-to-end plan-then-apply orchestration for an oversized change in one invocation
---

**Owned commands.** This skill is the owning skill of the following commands, whose directories
are not `skills/ptp-<name>/`, so ownership is declared here on the owner's side:

Owns command: /ptp:full-plan

# ptp-full — plan-then-apply end-to-end orchestration

## Purpose

This skill is the orchestration contract behind the single `/ptp:full` command. It is the union of `/ptp:full-plan` and `/ptp:full-apply`: it decomposes an oversized change into slices and plan-reviews each (the **plan phase**), then — without a user re-invocation in between — applies and code-reviews each slice (the **apply phase**). The point of having one command is the **automatic handoff**: the slice ids produced by planning are passed *explicitly* into the apply phase, so the apply phase skips the scope-confirmation stop that `/ptp:full-apply` performs on a no-arg invocation. "Run full-plan and continue without stopping to full-apply."

Under `/ptp:full` (never `/ptp:full-plan`) a **brainstorm phase** (Phase 0) runs first, so `/ptp:full` has three phases: brainstorm, plan, apply.

It does not restate the detail of the three underlying flows. The brainstorm phase **is** the `ptp-brainstorm-full` skill's flow; the plan phase **is** the `/ptp:full-plan` command's flow; the apply phase **is** the `ptp-full-apply` skill's flow. This skill owns only the **three gates and the glue between them**:

- the single up-front `codex.mode` resolution (per the `ptp-codex-mode` skill) that covers every phase,
- the **brainstorm-convergence gate** that refuses to enter the plan phase unless Phase 0 converged, ended in a size halt (`ARTIFACT BUDGET EXCEEDED` or `PHASE 2 ARTIFACT BUDGET EXCEEDED`), or was skipped,
- capturing the ordered slice ids out of the plan phase,
- the **plan-convergence gate** that refuses to enter the apply phase if any slice's plan-review did not converge,
- handing the captured ids to the apply phase as an explicit id list (which suppresses the apply phase's scope-confirmation stop).

## Inputs

| Input | Values | Source |
|-------|--------|--------|
| `big-change-id-or-request` | a bare epic container id `XXXX_00_<slug>` to plan into its epic, an existing `openspec/changes/<id>/` folder to re-cut, **or** a fresh request to plan as multiple slices | Passed through from `$ARGUMENTS`. Interpreted exactly as `ptp:plan-multiple` interprets it (container mode per `ptp-change-selector` §4c). |
| `fast` | `true` \| `false` — the resolved fast-mode posture for this invocation (default `false`) | Resolved once by `commands/full.md`'s outer session (token parsed and stripped, preflight run once); consumed here without re-parsing |
| `parallel` | `on` \| `off` — the resolved parallel posture for this invocation (absent token → the resolved `parallel.mode`) | Resolved once by `commands/full.md`'s outer session (token parsed and stripped there); consumed here without re-parsing. **Phase A only** — it is threaded into the delegated `ptp:plan-multiple` and governs Phase A's per-slice review fan-out; **Phase B receives no parallel input** and stays strictly sequential. |
| `scout` | `on` \| `off` — optional; the resolved scout posture for Phase 0 | Resolved once by `commands/full.md`'s outer session per `skills/ptp-run-at-model/references/scout-prestep.md` § *The scout gate* (token, else `brainstorm.scout`). When an inline caller supplies no `scout` (e.g. `ptp-backlog-run`), resolve the layered `brainstorm.scout` key here through the `ptp-workspace` forgiving reader (default `off`); a config typo never STOPs. `/ptp:full-plan` ignores it. |

Apart from `fast`, `parallel` and `scout` above — session/orchestration posture flags, not model or effort selectors — there is no effort/model input. In the plan phase, the decompose run is at `opus.high` and the per-slice planning members run at the plan target (`skills/ptp-run-at-model/references/family-default-target.md` § *Plan target*); the apply phase reads each slice's `effort.md` for **both** its apply model and its resolved review target (`reviewModel` = that model floored at `sonnet`, `reviewEffort` = that effort floored at `high`, unless a valid `models.apply-review` entry replaces it per `ptp-full-apply` step 2), and each review's fix work is sized by a freshly evaluated fix target. There is **no effort gate** — see *Model/effort posture*.

## Precondition (checked once, up front)

**Resolve `codex.mode` once, up front, per the `ptp-codex-mode` skill** (it is the single source of truth for resolution + the decision contract). One resolution covers the whole command; nothing in the run changes the mode, so it is not re-resolved before the apply phase.

- **`required`** — Codex is mandatory in both phases (plan phase's `review-plan-full` Codex artifact loop and apply phase's `review-full` Codex code loop). Run `codex --version`; if missing → **STOP** immediately with the install-or-change-mode message and do **no** work: do not invoke `ptp:plan-multiple`, do not launch the run workflow.
- **`auto` / `off`** — **proceed**; do not STOP up front. Each phase's `review-plan-full` / `review-full` applies the per-phase reviewer skip itself (main-agent-only when a Codex reviewer is skipped, non-silent), and a mode-skipped reviewer phase is treated as convergence by both gates (see the gates below). Under `auto`, a phase probes PATH and skips only if `codex` is absent; under `off`, it skips without probing. A Claude reviewer is never gated and always runs.

**Resolve `review.autoRecutOnBudgetExceeded` once, up front, over the same layered configuration
contract owned by `ptp-workspace`.** The resolved value is a JSON boolean, default `true`. A layer
whose file is missing, whose key is absent, whose JSON is unparseable, or whose value is not a JSON
boolean leaves the previously resolved value unchanged — the default `true` applies only when no
layer supplies a valid boolean. This resolution never fails or stops the command over a configuration
typo, the same forgiving-reader posture `ptp-codex-mode` uses for `codex.mode`. This one resolution
site covers **both** `/ptp:full` and `/ptp:full-plan` — `/ptp:full-plan` is a command this skill owns
(see the front-matter ownership declaration), so no separate resolution section is needed for it. The
resolved value governs only the plan-convergence gate's reaction to a slice's `ARTIFACT BUDGET
EXCEEDED` / `PHASE 2 ARTIFACT BUDGET EXCEEDED` — the budget trigger of *Auto re-cut* under Phase A
step 3; it changes nothing else. The key never governs that step's planner trigger (a slice's own
`/ptp:plan` returning `NEEDS SPLIT`), which is always on whatever the key's value.

**Resolve `plan.recutOpusSlices` the same way** (JSON boolean, default `false`, never STOPs), once, right after `review.autoRecutOnBudgetExceeded`. It gates only the opus pass (`references/opus-recut.md`), never the planner or budget trigger.

## Phase 0 — brainstorm (the `ptp-brainstorm-full` flow), `/ptp:full` only

Phase 0 runs under `/ptp:full` only — **never** under `/ptp:full-plan`, whose flow starts at Phase A exactly as before. It runs the `ptp-brainstorm-full` skill **inline, once for the whole change** (never once per slice). This skill's outer session plays the role `commands/brainstorm-full.md` plays for that skill; `/ptp:brainstorm-full` is never invoked as a nested command, because that would re-run the branch guard, the `codex.mode` check and id allocation already run here.

**Outer-session order.** (1) `commands/full.md` parses and strips `fast:`, `parallel:` and `scout:`; (2) resolve `codex.mode`, then `review.autoRecutOnBudgetExceeded`, then `plan.recutOpusSlices` (*Precondition*); (3) the Phase 0 skip check; (4) fresh-request id allocation; (5) when Phase 0 will run, resolve its `target` and `review-target`; (6) the branch guard; (7) Phase 0, then the brainstorm-convergence gate, then Phase A. Allocation precedes the guard so the guard's leaf is `epic-XXXX` (`ptp-branch-guard`), the same order `/ptp:brainstorm-full` uses.

**Skip check (presence only).** Skip Phase 0 when the resolved folder, or its epic container (`ptp-change-selector` §4c lookup), already holds `brainstorm.md` or `proposal.md`. The check reads file presence only — never `stages/brainstorm.json`. A skipped Phase 0 proceeds straight to Phase A with gate status `skipped`. A fresh request never skips.

**Inputs handed to `ptp-brainstorm-full`** (its *Inputs* table, cited not restated):

- `request` — the stripped free text; empty when the argument is an id (the brainstorm then reads `prompt.md` and `analysis.md` as context).
- `change-id` — the given id, or a fresh container id `XXXX_00_<desc>` allocated per `ptp-change-selector` *Container writers*, including its second-container STOP.
- `codex.mode` — this skill's one up-front resolution; never re-resolved.
- `target` and `review-target`, each with its source — resolved as that *Inputs* table says, once, and only when Phase 0 runs. `/ptp:full` parses no `model:` token, so the first source is the `models.brainstorm` entry.
- `scout` — the resolved `scout` input (see *Inputs*).

`fast` is not threaded into Phase 0 (matching Phase A), and `parallel` does not apply — Phase 0 is one change.

**Nesting.** Phase 0's spawns (the scout pre-step and the two `ptp-run-at-model` runs) sit at the same level as Phase A's members, so an inline caller's nesting rule (`ptp-backlog-run`) still holds. A Phase 0 STOP reports no slices; the runner's existing "reported no slices" halt covers it.

**Brainstorm-convergence gate.** The gate is a list of allowed outcomes. Enter Phase A only in these cases: Phase 0 ended in `BOTH PHASES DONE` or `PHASE 1 DONE — CODEX SKIPPED (mode=…)` (gate status `passed`); it ended in a size halt, `ARTIFACT BUDGET EXCEEDED` or `PHASE 2 ARTIFACT BUDGET EXCEEDED` (gate status `continued`, because Phase A itself splits the work); or the skip check skipped it (gate status `skipped`). Every other outcome **STOPs the run before Phase A**, and Phase B is never entered. That includes `ITERATION CAP REACHED`, `PHASE 2 ITERATION CAP REACHED`, the brainstorm-gate STOP, any refused or failed run, and any state not listed here. The gate reads no configuration key, `review.autoRecutOnBudgetExceeded` included. Report per *Terminal report*.

## Phase A — plan (the `/ptp:full-plan` flow)

Run the `/ptp:full-plan` flow exactly as that command specifies:

0. **`prompt.md` check (non-goal: scoped to `/ptp:full` only — `/ptp:plan`, `/ptp:brainstorm`,
   `/ptp:plan-multiple`, and `/ptp:analyze` are unchanged; widening this is a follow-up, not part of
   this command).** If `big-change-id-or-request` names an existing `openspec/changes/<id>/` folder
   that contains `prompt.md` but holds **neither** `brainstorm.md` nor `proposal.md`, materialize
   `prompt.md`'s content verbatim into `openspec/changes/<id>/brainstorm.md`, prefixed with the
   one-line provenance comment `<!-- materialized from prompt.md by /ptp:full -->`. Then invoke
   `plan-multiple` in step 1 with the **same id** as always — never the extracted text, which would
   make `plan-multiple` allocate a fresh epic per `ptp-change-selector` §4 and duplicate the folder.
   `plan-multiple`'s existing beat-1 gather step already reads `brainstorm.md` when present, so it
   needs no change of its own. This write is **idempotent**: a second run sees `brainstorm.md` already
   present and skips it (per the precedence rule below), so repeating `/ptp:full <id>` never
   re-materializes or duplicates content. A materialized `brainstorm.md` gets no `brainstorm-run` record
   (`skills/ptp-run-at-model/references/authoring-run-records.md`). **Epic container:** when the id is a bare container
   `XXXX_00_<slug>`, this check reads and writes inside the container (the `brainstorm.md` it
   materializes is the container's), and step 1 passes the **container id** on, so `plan-multiple`
   runs in container mode (`ptp-change-selector` §4c, "Decomposing with a container"). A legacy story id
   such as `XXXX_01_<desc>` holding `prompt.md` behaves exactly as before.

   **Precedence: an existing `brainstorm.md` or `proposal.md` always wins outright, and `prompt.md` is
   left unread** — it is a superset of what `prompt.md` captured, so reading `prompt.md` over it would
   regress to an earlier, less-refined request. This precedence is what makes the check safe to run
   unconditionally on every invocation: a folder with no `prompt.md` sees no change from today, and a
   folder that has already been planned or brainstormed is never touched by this step.
1. **Decompose.** Invoke the `ptp:plan-multiple` skill with `$ARGUMENTS` **plus the resolved `parallel` posture** as an explicit input (the token was already parsed and stripped by `commands/full.md`; never re-parse it here). **When Phase 0 ran**, hand `plan-multiple` Phase 0's **change id** in place of the free text — for a fresh request that is the container id, so `plan-multiple` runs in container mode; passing the text again would allocate a second epic and orphan the reviewed brainstorm. **When Phase 0 ended in a size halt**, also pass the brainstorm's open findings (the list in the relayed `ptp-brainstorm-full` outcome) unchanged through `plan-multiple`'s open review findings input. Never add them to the request text and never write them to a file. Omit the input when the list is empty, `None`, `unknown` or missing; that never stops the run. **When a `/ptp:full` invocation carried a `scout:` token** (stripped by `commands/full.md`; `/ptp:full-plan` strips none, so its `$ARGUMENTS` already holds it and nothing is re-appended), re-append that token verbatim to the text handed to `plan-multiple` (its own parse consumes it); with no token, append nothing. Take the slice set — every slice's full `XXXX_NN_<desc>` change id, its one-line scope, **and** its declared dependencies (step 3's parallel-path recheck walks those dependency edges) — from `plan-multiple`'s **step-6 report**, the deterministic ascending-change-id report it emits after joining its members, exactly as `commands/full-plan.md` step 1 specifies. Do **not** re-derive the set from `npx -y openspec list`, and do **not** parse the internal `PLAN-MULTIPLE-SLICES` / `PLAN-MULTIPLE-FALLBACK` beat sentinels — they are `plan-multiple`'s own beat-2 → beat-3 handoff, not its return to a caller. **Single-change fallback:** if the work is one coherent unit, `plan-multiple` falls back to one `/ptp:plan` and reports exactly one id — that is fine, the slice set is one id. The slice set is **story ids only**: an epic container is never in it, so it is never plan-reviewed, applied, or handed to Phase B. If `plan-multiple` reports a refusal, or reports any slice as failed, unsuccessful, or cross-reference-unverified, **STOP** before step 2 and do not enter the apply phase. A slice that returned `NEEDS SPLIT` is none of these: it goes to the planner trigger below.

   **`NEEDS SPLIT` is a decomposition instruction, never a failure and never a silent stop — and Phase A performs the re-cut itself (the planner trigger).** If `plan-multiple`'s report names any slice that returned `NEEDS SPLIT` (a slice that is still more than one unit of work), do **not** stop and do not ask the user to run the re-cut. Before step 2, walk the slice set in **ascending change id order** and re-cut each `NEEDS SPLIT` slice it meets, one at a time, via *Auto re-cut* under step 3 — its **planner trigger**, which is always on and reads no configuration key. A child id such as `0099_02_01` sorts after `0099_02` and before `0099_03`, so the walk reaches a fresh child before the next original slice: a child whose own `/ptp:plan` returned `NEEDS SPLIT` is re-cut in turn, depth-first per lineage, under that step's shared caps. Step 2 starts only when no slice in the set stands as `NEEDS SPLIT`. Then, when `plan.recutOpusSlices` resolved `true`, the opus trigger's one pass (*Auto re-cut*) runs; step 2 follows that pass, or follows at once when the key is `false`. Never re-run the slice unchanged, and never plan-review a slice that was never planned. **Do not delete or move the un-planned slice's folder here**: the re-cut owns the parent's replacement (`ptp-change-selector` §4b), and it needs the brainstorm still in place.

   **A stopped planner trigger lineage STOPs before step 2.** The first lineage stop — a cap, an id already re-cut this run, the folderless guard, or a single-change fallback whose plan returns `NEEDS SPLIT` again (all under *Auto re-cut*) — ends step 1, fail-fast: do not enter step 2 or the apply phase. Report every slice still standing as `NEEDS SPLIT` as the **success state it is**, separately from the failures above: name each such slice, reproduce its proposed **child ids** and their one-line scopes verbatim, state the reason auto re-cut stopped, and recommend `/ptp:plan-multiple <that-slice-id>` — `plan-multiple`'s **re-cut** mode, which replaces that slice with its children in place per `ptp-change-selector` §4b. A planner trigger re-cut that reports a refusal, a failed or cross-reference-unverified member, or its implementation-already-started STOP likewise **STOPs** before step 2, reported exactly as for the first decomposition above.
2. **Plan-review the slices.** Each slice's plan review is one `ptp:review-plan-full` run (two-phase main-agent→reviewer-agent artifact-review loop; default `roles.main=claude`: Claude→Codex) run to its terminal state. Which path is taken mirrors `commands/full-plan.md` step 2 exactly — assert the four `ptp-parallel-fanout` safety conditions (per-slice artifact **and** `openspec/changes/<id>/stages/` marker writes, so there is no shared review store; the branch guard already run once in the outer session; results sorted by ascending change id; gate applied after the join), then resolve the effective decision from the `parallel` input and downgrade it to serial if any condition is unestablished:
   - **Parallel** (effective `on` **and** all four conditions established): fan out **one `review-plan-full` member per slice** at the `plan-review` family default target (`skills/ptp-run-at-model/references/family-default-target.md`; `opus.high` built in), capped by `parallel.maxConcurrency` and batched per the `ptp-parallel-fanout` contract (cited, not restated). Each member is exactly **one `ptp-run-at-model` main run** and starts no further main run — the per-direction mechanism is `0034_01`'s `run-at-model` amendment, cited rather than reproduced. **Join every member**, recording a failed, refused, throttled, or `needs-human-action` member rather than dropping it, and collect each member's **fixes-applied signal** (an unavailable signal ⇒ treat that slice as dirty) alongside its terminal state.
   - **Serial** (effective `off`, or any condition unestablished): review the slices one at a time in ascending story order, with the fail-fast STOP in step 3 — unchanged from before this change.
3. **Plan-convergence gate (symmetric, and it also gates the apply phase).** A slice's `review-plan-full` has these terminal outcomes: `BOTH PHASES DONE` (green), `PHASE 1 DONE — CODEX SKIPPED (mode=…)` (green — Phase 1 converged and Codex was intentionally skipped by `codex.mode`; per `ptp-codex-mode` this is gate-success), `ITERATION CAP REACHED` (Phase 1 capped, Phase 2 never ran), `PHASE 2 ITERATION CAP REACHED` (Phase 1 converged, Phase 2 capped), `ARTIFACT BUDGET EXCEEDED` (Phase 1 halted on the artifact budget, Phase 2 never ran), or `PHASE 2 ARTIFACT BUDGET EXCEEDED` (Phase 1 converged, Phase 2 halted on it). Treat **both green states** (`BOTH PHASES DONE` and `PHASE 1 DONE — CODEX SKIPPED`) as converged; the other four are non-green. The gate passes only if **every** slice in the set is green; **any** non-green slice fails it, and the apply phase is **not entered at all**. Keying the gate on the green states — not on a particular failure literal — is deliberate: a Phase-1 cap and a budget halt are equally non-converged, and applying code from a plan that did not fully converge is exactly what this gate prevents; a mode-skip, by contrast, is a legitimate convergence and must NOT be misread as a halt. Report which slice did not converge and its terminal state (see *Terminal report*). **A budget halt is a size verdict, not a review shortfall**: its remedy is re-cutting that slice, never another review round — never re-run its review to try to clear the gate.

   **Only the join point is path-dependent — the decision rule above is not.**
   - **Serial path:** the gate is applied after each slice, so a slice terminating in any non-green state **STOPs after that slice**: do not plan-review any later slice, **and do not enter the apply phase at all**. Unchanged from before this change.
   - **Parallel path:** join every member, then run the **post-join cross-slice recheck** exactly as `commands/full-plan.md` step 2e specifies — seed a `dirty` set from the fixes-applied signals, walk the slice set once in ascending change id order, give one further `review-plan-full` pass to any slice declaring a dirty dependency, add a recheck that itself applied fixes (or whose signal is undeterminable) to `dirty` so the walk is transitive, each slice rechecked at most once — and **only then** apply the gate over the joined set as updated by that walk. The recheck runs strictly **between** the join and the gate; there is no path from the join to Phase B that bypasses it.

   **A rechecked slice's tally is the key-wise sum of its passes.** A slice given a post-join cross-slice recheck was reviewed more than once, so the tally the *Terminal report* renders for it is the **key-wise sum** of its passes' `reviewTally` objects — summed per reviewer key and per counter, exactly the key-wise merge the reviewer-keyed map shape exists for — and the report **names the number of passes** that slice ran, so the extra pass is as visible in the tally as it already is in the report's recheck note. If **any** of that slice's passes returned no tally, the slice renders `unknown` per the shared format's unknown rule rather than a sum over the remaining passes — a partial sum presented as complete would misstate the slice, and a missing pass is never counted as zero. A summed table has more than one producing pass, so its **caption** carries the terminal-state literal of the **recheck** pass — the slice's actual outcome, the one the gate read — reproduced verbatim per the shared format, never a synthesized or blended literal; the **pass count** is named beside that slice's report entry, not folded into the caption. **No gate reads a tally**: the plan-convergence gate's decision rule stays the terminal-state rule alone — a tally showing capped or open findings never fails a green slice, and a tally that is `unknown` never fails one either.

   Under fan-out the Phase-B block is **strengthened, never relaxed**: the gate now sees **every** slice's outcome — including any slice made non-green by its recheck — before deciding, instead of short-circuiting on the first failure, so it names every problem the user must fix rather than only the earliest one. A non-green slice **anywhere** in the joined set prevents Phase B entirely.

   **Auto re-cut (three triggers, one procedure).** Three triggers hand a slice to this one procedure,
   which re-cuts it instead of stopping the run — subject to the guards and recursion caps below:

   - **Planner trigger — always on.** A slice whose own `/ptp:plan` returned `NEEDS SPLIT`, named in a
     `plan-multiple` step-6 report: the first decomposition's (step 1) or any later re-cut's. It reads
     **no** configuration key. It fires in step 1, before any plan review, and again inside any later
     re-cut whose report names a `NEEDS SPLIT` child — so a budget-trigger re-cut re-cuts its
     `NEEDS SPLIT` children before those children are plan-reviewed.
   - **Budget trigger — keyed by `review.autoRecutOnBudgetExceeded`.** When the resolved config value
     is `true` (see *Precondition* above), a slice whose plan-review terminal state is **exactly**
     `ARTIFACT BUDGET EXCEEDED` or `PHASE 2 ARTIFACT BUDGET EXCEEDED` is **not** treated as a
     run-stopping failure. With the value `false`, a budget halt STOPs the run exactly as before this
     change — a re-cut child's budget halt included.
  - **Opus trigger — keyed by `plan.recutOpusSlices`, default off.** When the key resolved `true`, one pass between step 1 and step 2 offers each slice whose effort.md line 1 is an explicit opus to /ptp:plan-multiple <id> with the opus re-cut input. With `false` the pass does not run. An attempt that changes nothing never stops the run. Contract: skills/ptp-full/references/opus-recut.md.

   Invoke `/ptp:plan-multiple <that-slice-id>` in **re-cut mode**, with the resolved **`parallel`
   posture** as an explicit input exactly as step 1 passes it (never a re-parsed token), and take its
   step-6 report **verbatim** (children ids, their one-line scopes, their dependencies, every sibling
   dependency it repointed, and where each moved artifact — `brainstorm.md`, `analysis.md` — landed).
   A re-cut that reports a refusal, a failed or cross-reference-unverified member, or its
   implementation-already-started STOP **STOPs** the run, reported exactly as step 1 reports the first
   decomposition's. An opus-trigger attempt that changed nothing is a no-op instead (references/opus-recut.md).

   **Open review findings travel with the lineage.** Phase A keeps an open-findings list for each slice id. A first-decomposition slice starts with any findings passed to that decomposition, else empty (after a Phase 0 size halt these are the brainstorm's open findings, the full list for every slice, each tagged with Phase 0's change id), and a split's child starts with its own copy of the parent's list. Each finding is tagged with the change id whose review found it, a brainstorm review included. A budget halt adds the open findings of the outcome the gate read (the recheck's, if one ran). Every re-cut call, whatever its trigger, before or after plan review, passes a non-empty list through `/ptp:plan-multiple`'s open review findings input, and omits the input for an empty one. Nothing removes a finding from a list: a later planner can confirm that one is already settled. A missing list never blocks a re-cut: if the outcome carries no findings list, or shows it as `unknown`, the slice's list gets nothing new and the re-cut still runs. The lists live in the session only (no file or stage record holds them), and no gate, guard or cap reads one. An iteration-cap outcome adds nothing to a list, and its STOP entry gets none of the *Terminal report*'s findings lines.

   - **If it splits** (the normal outcome), splice the children into the slice set at the parent's own
     position in ascending story order (`ptp-change-selector` §4b — children inherit the parent's
     position; no sibling is renumbered). Each child starts with a copy of the parent's list of open review findings. **Adopt the reported dependencies**: each child carries the
     dependencies the re-cut reported for it, and every sibling dependency the re-cut repointed onto
     its last child is repointed in the slice set too, so step 3's post-join recheck walk reads the new
     edges. A child whose own `/ptp:plan` returns `NEEDS SPLIT` is **excluded** from plan-review and
     re-cut again by the planner trigger, one lineage depth deeper, under the caps below and before any
     review; only when its lineage stops does it stand, reported with its proposed grandchild
     ids/scopes exactly as Phase A step 1 reports a standing `NEEDS SPLIT`. Plan-review
     (`ptp:review-plan-full`) only the children that were themselves **successfully planned**. Under the
     budget trigger, once every plan-reviewable child has been reviewed, **re-apply this same gate**
     over the updated set.
   - **If it falls back** (`plan-multiple` decides the content is one coherent unit and returns its
     single-change fallback rather than splitting), the outcome depends on the trigger:
     - **Planner trigger:** a fallback whose one `/ptp:plan` succeeds **keeps its id** — the slice now
       counts as planned and stays in the set under that id, for plan review and for Phase B. A fallback
       whose plan returns `NEEDS SPLIT` again **stops that lineage** (the no-id-twice rule below forbids a
       second re-cut).
     - **Budget trigger:** a budget halt on plan **review** is not resolved by re-declaring the same
       planned content "one unit", since that reproduces the identical oversized artifact — this **is**
       a recursion-cap outcome for that lineage: fall back to today's STOP, reporting that re-cut
       analysis found no viable split.

   The budget trigger fires for **only** the two named budget states — `ITERATION CAP REACHED` and
   `PHASE 2 ITERATION CAP REACHED` are review-quality caps, not size verdicts, and always STOP the run
   regardless of `review.autoRecutOnBudgetExceeded`, exactly as before this change.

   **Scope of the key, stated precisely.** `review.autoRecutOnBudgetExceeded` governs the budget
   trigger — `review-plan-full`'s budget halt — and nothing else. The planner trigger is always on and
   behaves identically whatever the key's value.

   **Recursion safety — two guards and two caps, checked before every auto re-cut by either
   trigger.** A lineage that any of them stops **falls back to stopping**: in step 1 that is step 1's
   lineage STOP (a standing `NEEDS SPLIT`); in step 3 it is today's plan-convergence STOP. The opus trigger declines instead (references/opus-recut.md).
   - **No id is re-cut twice.** Phase A keeps the set of ids it has re-cut in this invocation. An id
     in that set is never handed to `/ptp:plan-multiple` again, whatever the trigger: its lineage
     stops instead. This also stops a budget-trigger re-cut of a slice whose planner-trigger re-cut fell
     back to one plan.
   - **Folderless guard.** Hand an id to `/ptp:plan-multiple` only when `openspec/changes/<id>/`
     exists, or when the id meets `plan-multiple`'s **folderless re-cut** reading — a full story id
     whose epic has an active `XXXX_00_*` container and that names no archived change. Otherwise
     `plan-multiple` would read the id as a fresh request and allocate a new epic
     (`commands/plan-multiple.md`, its four-way argument interpretation), so the id is not handed over
     and its lineage stops.
   - **Per-lineage depth cap = 2**, counting re-cuts by **either** trigger. A slice from the first
     decomposition is depth 0. Its auto-recut children are depth 1. A depth-1 child's own auto-recut
     children are depth 2. A depth-2 slice needing another re-cut — by its own `NEEDS SPLIT` or by a
     budget halt — would require depth 3 and instead **falls back to stopping** for that lineage. This
     cap is checked directly — the depth of the slice about to be re-cut is always already known — and
     never needs an estimate. An opus split adds no depth: its children keep the parent's.
   - **Total growth cap, one budget for both triggers, checked in two passes because the child count is
     unknown before `/ptp:plan-multiple` runs (and its re-cut mode replaces the parent before returning
     it).** `/ptp:plan-multiple`'s own hard rule guarantees **at least two** children on a split (never
     a one-child "split"), so one split's **minimum** net growth is `+1` slice (2 children − 1 parent);
     a fallback re-cut that plans one change adds nothing to the total. **Pre-check** (before invoking):
     if `currentTotal + 1` would already exceed `max(originalCount * 3, originalCount + 2)` — where
     `originalCount` is the slice count the first decomposition (step 1) produced for the epic,
     standing `NEEDS SPLIT` slices included, and `currentTotal` counts every slice in the set right
     now — **refuse the re-cut before invoking `/ptp:plan-multiple`**, and that lineage **falls back to
     stopping**; no parent is deleted and no work is lost. **Post-check** (after a split returns): if
     the *actual* child count makes the real total exceed the cap despite passing the pre-check, the
     children are still spliced in and reviewed — discarding validated planning artifacts that already
     exist on disk would be strictly worse — but the terminal report **names the cap as exceeded** for
     that lineage's growth (see *Terminal report*) and **no further slice in this run may be
     auto-re-cut** by either trigger, cap or no cap, for the remainder of this invocation: one over-cap
     surprise is tolerated and disclosed, never compounded. An opus split's net growth is left out of the total in both checks, so it never sets this lock.
   - Any guard or cap firing reports it and the lineage plainly (see *Terminal report*) and recommends
     the manual `/ptp:plan-multiple <that-slice-id>` command — identical to an un-recut halt's report,
     just naming the reason auto re-cut stopped rather than never having tried. An opus-trigger decline stops no lineage and recommends nothing, and no section but *Opus re-cut* names it.

   **Both gate paths, one content.** The auto-recut step runs **identically** on the serial and
   parallel paths: same triggers, same scope decision, same guards, same splice rule, same caps, same
   report content. The planner trigger runs before any plan review on both paths (step 1 and the
   split above); only the budget trigger's scheduling is path-dependent. On the **serial** path it splices the children into the walk at the parent's position and
   continues the walk through them before any later original slice. On the **parallel** path it runs
   **after** the post-join cross-slice recheck, over every non-green slice in the joined set, and the
   join → recheck → gate cycle repeats over the updated set until every remaining slice is green, a
   non-budget non-green slice blocks the gate, or a guard or cap stops a lineage. Neither path ever reaches Phase B
   through a different rule than the other.

   **The auto-recut *decision* is always evaluated one lineage at a time, by either trigger, even on
   the parallel path.** Fan-out governs how the *children's own plan reviews* run, never how many
   `/ptp:plan-multiple` re-cut invocations are decided at once: when more than one slice is eligible
   for auto re-cut — several `NEEDS SPLIT` slices in step 1, or several non-green slices in the joined
   set — evaluate them **serially, in ascending change id order**, updating `currentTotal` and the
   re-cut id set after each one's guard, pre-check and post-check outcome before evaluating the next. This is
   what keeps the growth cap meaningful under fan-out — two concurrent pre-checks against the same
   stale `currentTotal` could each pass individually and compound past the cap together, which serial
   evaluation of the decision itself (not of the reviews it triggers) prevents.

   **`ptp-full-apply`'s apply-convergence gate is untouched.** This setting is read only in Phase A;
   Phase B's gate (keyed on `stageReached === 'completed'` and `terminalState === 'BOTH_PHASES_DONE'`)
   consults no config key introduced by this setting and behaves identically whether it is `true` or
   `false`.

Phase A is read-only: it never applies code and never archives. It always writes each slice's OpenSpec artifacts including `effort.md` (the apply phase depends on `effort.md` existing).

**Fast mode is not threaded into Phase A.** The plan phase delegates **stripped** text to `ptp:plan-multiple` / `ptp:review-plan-full` and threads **no** `fast` input into them — the posture stays with this skill (which needs it for Phase B's workflow launch) — so there is no re-parse and no second preflight, and nothing here claims the informational note reaches those sub-steps' own spawned subagents.

**The `parallel` posture is threaded into Phase A's `ptp:plan-multiple`, and nowhere else.** `parallel:` governs **two** fan-outs — the decompose's per-slice planning, owned by `ptp:plan-multiple`, and Phase A step 2's per-slice reviewing — so threading the resolved posture into the delegated `plan-multiple` is what stops `/ptp:full <request> parallel:on` from fanning out one stage and silently leaving the other on the resolved config. The text handed down is still **stripped**; the posture rides as an explicit input, and `plan-multiple` honors it without re-parsing. `ptp:review-plan-full` gets **no** parallel input (it is a fan-out member here, not an orchestrator), and neither does Phase B or the workflow launch.

## Phase B — apply (the `ptp-full-apply` flow), only on full plan convergence

Enter Phase B **only if every** captured slice reached a green plan-convergence state in Phase A (`BOTH PHASES DONE` **or** `PHASE 1 DONE — CODEX SKIPPED (mode=…)` — both are gate-success per `ptp-codex-mode`). **"Captured slice ids" here means Phase A's *final* set** — if any auto re-cut split a slice, every split parent id is already replaced by its children ids in that set (the parent folder no longer exists; `ptp-change-selector` §4b's splice already happened), so Phase B never receives a deleted parent id and never omits a converged child; a planner-trigger re-cut whose single-change fallback planned successfully kept its id, which stays in the set. Then run the `ptp-full-apply` skill's flow with the captured slice ids treated as an **explicit, ordered id list** (the plan order *is* the apply/dependency order):

1. **Read each slice's effort.** For each captured id, `Read` `openspec/changes/<id>/effort.md` and parse line 1 as `{model}.{effort}`. Missing or unparseable → default to `opus.high` and **note the defaulting** (never crash, never stop on it). Then derive that slice's **review target** from the same pair: `reviewModel` = `model` floored at `sonnet` (`haiku` → `sonnet`), `reviewEffort` = `effort` floored at `high` (`low`/`medium` → `high`); the defaulted `opus.high` yields `opus` / `high` for the review too. Then apply the `models.apply-review` rule of `skills/ptp-full-apply/SKILL.md` step 2 (cited, not restated): a valid entry replaces every slice's review target, a `fable` entry is skipped with a note, and no valid entry leaves the derivation unchanged. This yields `{ id, model, effort, reviewModel, reviewEffort }` per slice.

   **Per-slice Codex dispatch targets (only under `roles.main=codex`).** Resolve `roles.main` **once** for the run through the forgiving layered configuration reader (`ptp-agent-roles` / `ptp-workspace` contract: missing/malformed/out-of-enum layer ignored, default `claude`, never STOP on a config typo). Under **`main=claude`** add **no** Codex fields — the `stories` array and every resulting prompt carry no Codex field (their review fields may differ only by a valid `models.apply-review` entry, step 1). Under **`main=codex`** resolve, per slice, two Codex targets and add them to that slice's entry as the optional fields `codexApplyModel`, `codexApplyEffort`, `codexReviewModel`, `codexReviewEffort`, **consumed by reference** (never restate the tier keys, the per-command-tier classification, or the Codex `effort.md`-line format):
   - the Codex **apply** target — resolved **exactly as** `ptp-run-at-model`'s `main==codex` branch resolves `/ptp:apply`: the slice's own Codex `effort.md` line (`0076_03_codex-effort-rubric`'s line-2 location and parse rule) preferred, else that branch's fallback (`0076_02_run-at-model-codex-tier-consume`: its tier default, else flat `codex.model`/`codex.reasoningEffort`);
   - the Codex **review** target — the `apply-review` family's **Codex lookup chain** owned by `ptp-codex-mode` (the `codex.apply-review` entry, then `codex.judgment.*`, then flat `codex.model`/`codex.reasoningEffort`, each field on its own, ending at `gpt-6-astra` / `high`), so `codexReviewModel` / `codexReviewEffort` are always set.

   A missing or unparseable `effort.md` still defaults the Claude line to `opus.high` and is noted; an unconfigured `codex` run bottoms the apply target out at flat `codex.*` (which the workflow reads as absent when empty, so the agent falls back), while the review target still follows the `apply-review` chain. This yields `{ id, model, effort, reviewModel, reviewEffort }` per slice under `main=claude`, plus the four `codex*` fields under `main=codex`.
2. **Run the `ptp-workflow-cache-heal` step** (see that skill for the canonical Bash command) via the
   Bash tool, then **launch the run workflow** with the slices in plan order:
   ```
   Workflow({ name: 'ptp:ptp-full-apply', args: { stories, workspaceRoot, fast, tddPlugin } })
   ```
   where `stories = [{ id, model, effort, reviewModel, reviewEffort }, …]` — each entry additionally carrying the optional `codexApplyModel`, `codexApplyEffort`, `codexReviewModel`, `codexReviewEffort` fields **only** when `roles.main` resolved to `codex` (step 1), and none under `main=claude` — and `fast` is the top-level resolved boolean from this skill's `fast` input (not per story) — an omitted `fast` is read as `false` by the script, and an omitted or unrecognized `reviewModel` / `reviewEffort` falls back to `opus` / `high`. `workspaceRoot` is the **resolved workspace root** this session resolved once at entry (`ptp-workspace`), carried top-level beside `stories`: the script prefixes it onto each agent prompt's change-folder path and names it on its own `Workspace root:` line, so no spawned agent re-derives a root; omitting it leaves the pre-change bare relative path. `tddPlugin` is the `tdd-plugin` config value this session resolves **once before the launch** through the forgiving layered configuration reader (`ptp-workspace` contract: missing/malformed/out-of-enum layer ignored, default `ptp`, never STOP) and passes top-level beside `stories` — the workflow sandbox has no config or file access; the script parses it by strict identity (`superpowers` iff exactly that string, else `ptp`) and emits the skill-set directive into every apply and review prompt, so an omitted `tddPlugin` renders the default `ptp` variant. The workflow loops the slices in order, spawning `agentType:'ptp:ptp-apply'` at each slice's `model` then `agentType:'ptp:ptp-review'` at that slice's `reviewModel` (each agent's effort passed as `effort`), one slice fully before the next, and returns `{ results, halted, total }`. If a review's freshly evaluated fix target names a **more capable** model than the one it is running on, the workflow re-spawns that slice's review **once** at that model and the gate reads the escalated run's terminal state; an escalation that cannot be honored halts that slice.
3. **Apply-convergence gate (the workflow's `halted`).** A slice whose apply does not reach `stageReached === 'completed'`, or whose review `terminalState !== 'BOTH_PHASES_DONE'`, halts the **whole run** — the workflow stops the loop. This is the apply phase's own gate, identical to `/ptp:full-apply`; it is independent of the plan-convergence gate.

**No scope-confirmation stop.** Because the captured slice ids are passed as an explicit id list, the apply phase skips the one-time no-arg scope confirmation that `ptp-full-apply` performs only on discovery. This is what makes the handoff seamless — there is no second user invocation between planning and running.

## Terminal report

Report at whichever terminal point is reached. Every report passes on each record notice that Phase 0 and
the plan phase returned (`skills/ptp-run-at-model/references/authoring-run-records.md`, *Notices*).

- **`required` + `codex` missing** → the install-or-change-mode message only (no work done). Under `auto`/`off` there is no up-front stop.
- **Phase 0 section** (`/ptp:full` only) — every report after the Phase 0 decision renders it **before** the plan-phase summary: the absolute `brainstorm.md` path, the gate status (`passed`, `continued`, `STOP` or `skipped`), and Phase 0's terminal state verbatim. Render Phase 0's review tally as one table in the shared format (`skills/ptp-review-loop/references/review-tally-table.md`, cited not restated), taken from the relayed `ptp-brainstorm-full` outcome. On the brainstorm-gate STOP, where the review never ran, print the line `Review tally: unknown` instead; a refused or failed run renders `unknown` per that format's unknown rule; a skipped Phase 0 renders no tally. On `continued`, also list Phase 0's open findings: with findings listed, `Open findings:`, then one line per finding; with an empty list or `None`, `Open findings: none`; with no list or `unknown`, `Open findings: unknown`. On `ARTIFACT BUDGET EXCEEDED` only, also print `Second reviewer never ran: Phase 1 halted on the artifact budget.` A `continued` report does not relay `ptp-brainstorm-full`'s next-step recommendation, because Phase A runs that split itself.
- **Brainstorm-convergence STOP** (Phase 0 ended in an iteration cap, the brainstorm-gate STOP, a refused or failed run, or any other state the gate does not allow) → the Phase 0 section, then state plainly that Phases A and B were **not** entered and no slices exist. Relay `ptp-brainstorm-full`'s next-step recommendation verbatim. When `brainstorm.md` exists, say to converge it first with `/ptp:review-brainstorm-full <id>` and only then re-run `/ptp:full <id>` — a plain re-run would skip Phase 0 on the existing file and plan from an unconverged brainstorm.
- **Plan-convergence STOP** (a slice reached a non-green state that was not — or could no longer be —
  auto re-cut; see *Auto re-cut* above: with `review.autoRecutOnBudgetExceeded =
  true`, a slice's `ARTIFACT BUDGET EXCEEDED` / `PHASE 2 ARTIFACT BUDGET EXCEEDED` reaches this STOP
  only after a guard or recursion cap stopped its lineage) → the slices covered by this run, **sorted by ascending change id** and byte-stable with respect to member completion order, each with its one-line scope and per-slice plan-review terminal state (`BOTH PHASES DONE` / `PHASE 1 DONE — CODEX SKIPPED (mode=…)` / `ITERATION CAP REACHED` / `PHASE 2 ITERATION CAP REACHED` / `ARTIFACT BUDGET EXCEEDED` / `PHASE 2 ARTIFACT BUDGET EXCEEDED`); **name every slice that did not converge** — on the parallel path that is every non-green slice in the joined set, not just the earliest — plus any slice that received a post-join cross-slice recheck, and make the report's coverage evident (parallel: every slice in the set; serial fail-fast: the slices reviewed up to and including the first non-green one, later slices not reviewed). State plainly that the apply phase was **not** entered. A slice that ended in `PHASE 1 DONE — CODEX SKIPPED` is **converged**, not a reason to stop. Recommend fixing the non-converged slice's artifacts (return to `/ptp:plan` for a Phase-1 cap, or `/ptp:review-fix` for Phase-2 Codex findings; for either budget-exceeded state recommend `/ptp:plan-multiple <that-slice-id>` instead — passing the **id**, so re-cut mode replaces that slice with its children rather than allocating a new epic — the slice is too large, and another review round is the thing that failed) and re-running `/ptp:full` (or `/ptp:review-plan-full <id>` for just that slice). The earlier slices that already reached `BOTH PHASES DONE` can be run on their own with `/ptp:full-apply <converged-ids…>` if the user prefers to proceed with them first. **Open findings.** Whatever the key's value, every budget-halted slice this STOP names gets the `Open findings` line and, when its outcome says so, the second-reviewer line, exactly as the *Auto re-cut slices* bullet gives them, without the `Also passed` line. An iteration-capped slice's entry gets neither.

  **Per-slice review tally.** Beside each slice entry this report covers, render one review-tally table in the shared format — `skills/ptp-review-loop/references/review-tally-table.md`, owned by `0059_02_review-tally-table-format` — cited, never restated here (no caption, column, row-set, totals, or edge rendering is reproduced). The tables follow the report's existing **ascending change id** order and are byte-stable with respect to member completion order, so the serial and parallel paths render byte-identical tables over identical joined results. Take each slice's tally from that slice's `review-plan-full` terminal outcome **as joined**; never re-derive it by reading `stages/plan.json` or any other file. A slice whose member was unsuccessful, refused, throttled, or reported no tally renders `unknown` per the shared format's unknown rule — never a fabricated or zeroed table. A slice this run never reviewed — on the serial fail-fast path, every slice after the first non-green one — renders **no** table at all; the coverage statement above stays the record of why.
- **Ran to completion / apply-phase halt** → first the plan-phase summary (slices in order, each one-line scope, each with its actual green plan-convergence state — `BOTH PHASES DONE` or `PHASE 1 DONE — CODEX SKIPPED (mode=…)`; never collapse a mode-skipped slice into a plain both-phases label, so the skip stays visible), then the `ptp-full-apply` **three-bucket terminal report** exactly as that skill specifies — `processed` / `applied (review pending)` / `never-started`, the per-slice outcome table, the resume command for the unprocessed tail, and a `/ptp:archive <id>` recommendation per fully-processed slice (never auto-run). Defer the bucket math to `ptp-full-apply`; do not restate it here.

  **Per-slice review tally, plan phase only.** The plan-phase summary carries one review-tally table per slice it lists, under exactly the same rule as the plan-convergence STOP bullet above — same shared format (`skills/ptp-review-loop/references/review-tally-table.md`, `0059_02_review-tally-table-format`'s, cited not restated), same ascending change id order, same "from the joined `review-plan-full` outcome, never re-read from a file" sourcing, same `unknown` rule, same no-table-for-an-unreviewed-slice rule. The **apply-phase** tally tables belong to `ptp-full-apply` and are rendered inside its report by that skill; do not restate them here and do not render a second copy.

- **Auto re-cut slices** — rendered on **every** STOP report (Phase A step 1's lineage and re-cut
  failure STOPs included) and on the ran-to-completion report whenever any auto re-cut ran during this
  invocation, an `opus` fallback or failed attempt included (never rendered when none did). For each auto-recut parent, name: the trigger that fired
  — `NEEDS SPLIT` for the planner trigger, the budget halt's terminal state verbatim
  (`ARTIFACT BUDGET EXCEEDED` / `PHASE 2 ARTIFACT BUDGET EXCEEDED`) for the budget trigger, or `opus`
  for the opus trigger (defined in `skills/ptp-full/references/opus-recut.md`) — the parent
  id, its children ids and one-line scopes (or, for a planner-trigger fallback, the one id it kept),
  and where each moved artifact (`brainstorm.md`, `analysis.md`) landed — relayed **verbatim** from
  that triggering `plan-multiple` re-cut's own step-6 report, never summarized or re-derived.
  For an `opus` split, also relay each child's own apply rating from that report, and mark **kept**
  each successfully planned child rated `opus` or whose `proposal.md` `## Build state` declares
  `RED`. Name each `opus` fallback (its id, kept at its rating) and each failed `opus` attempt — one
  that reached `/ptp:plan-multiple`, neither split nor fell back, and did not STOP the run — with its
  id and the reason the re-cut reported. When a
  lineage stopped on a guard or a recursion cap, name it (an id already re-cut, the folderless guard,
  per-lineage depth, or total growth) and the lineage it stopped, exactly as the *Plan-convergence
  STOP* bullet's recommendation names the fallback manual command.
  No `opus` decline, fallback or failed attempt is named as a stopped lineage or recommends
  `/ptp:plan-multiple <id>`, and a decline that never reached `/ptp:plan-multiple` is named in no section but *Opus re-cut*. Silence here would hide exactly the
  kind of automatic epic restructuring a user must be able to see and undo.
  A re-cut that failed and stopped the run still gets its entry here, with the findings lines below, because the parent folder may already be gone.

  **Findings lines.** An entry for a budget-trigger re-cut lists the parent's open findings from its halting outcome, each finding under the slice whose review found it:
  - findings in the outcome: `Open findings:`, then each finding as the outcome gave it;
  - the outcome says there are none: `Open findings: none`;
  - no list, or `unknown`: `Open findings: unknown`;
  - the outcome says so: `Second reviewer never ran: Phase 1 halted on the artifact budget.`

  Any entry, whatever its trigger, whose re-cut also passed inherited findings adds `Also passed: open findings of <ancestor ids>`, naming the ids from the findings' tags, not their text.
- **Opus re-cut** — rendered on **every** report once Phase A has started: each Phase A step-1
  STOP, each opus-pass STOP, each plan-convergence STOP, and the ran-to-completion / apply-phase halt report, beside
  *Auto re-cut slices*, whose rule above is unchanged. The Phase 0 STOP and the `required` +
  `codex` missing report render none. One line per slice, in ascending change id order: each slice
  the opus pass walked whose `effort.md` line 1 is `opus`, missing or unparseable, as
  `<id>: split into <child ids>` or `<id>: not split, because <reason>`, with the outcome the pass
  kept (`skills/ptp-full/references/opus-recut.md`, *Report outcomes*); each slice a step-1 STOP or
  a pass STOP left unwalked, as `<id>: did not run`; and each slice spliced in after the pass ended,
  as `<id>: not checked`. A walked slice keeps its line after a later re-cut replaces it. Then one
  summary line counting the lines above: `Opus re-cut: <s> split, <n> not split, <d> did not run, <c> not checked`.
  When `plan.recutOpusSlices` resolved `false`, the section is the line `Opus re-cut: disabled by config (plan.recutOpusSlices is false)` alone, in place of every line above. Otherwise, with no slice ids it is the line `Opus re-cut: did not run` alone. Every line comes from
  in-session state, never from a file, as the tally rule above does.

## Model/effort posture

There is **no effort gate** and no model/effort-switch suggestion. The plan phase decomposes at `opus.high` and plans each slice at the plan target (§ *Plan target* in `family-default-target.md`; scored per task built in); the apply phase's apply agents each carry their own model from `effort.md` and its review agents each carry that slice's resolved review target derived from the same file, or from a valid `models.apply-review` entry per `ptp-full-apply` step 2 — both inside workflow agents, so there is no single-dial session thrash to gate against. If the *session* model is below `opus.high` when the plan phase runs, **note a reminder** but do **not** stop. There is deliberately no `full-effort` variant.

## Hard rules

- **Branch safety, once up front.** Before either phase writes, run the `ptp-branch-guard` preamble: if HEAD is `master`, cut a feature branch whose leaf is `epic-XXXX` — shape per `ptp-workspace` — via the `ptp-branch-prep` workflow before the plan phase begins; if already on a feature branch, no-op. The delegated `plan`/`apply` commands and the run workflow's agents re-run the guard as a no-op once HEAD is on the branch. Defined once in the `ptp-branch-guard` skill.
- **Codex per `codex.mode`** (see the `ptp-codex-mode` skill) — resolve the mode once up front; only `required` hard-requires Codex (STOP with no work if `codex --version` fails). Under `auto`/`off` the command proceeds and each phase applies its own non-silent Codex skip — a mode-skipped phase is convergence, not a fallback failure.
- **The brainstorm-convergence gate blocks the plan phase.** Under `/ptp:full`, enter Phase A only after Phase 0 converged (`BOTH PHASES DONE` or `PHASE 1 DONE — CODEX SKIPPED`), ended in a size halt (`ARTIFACT BUDGET EXCEEDED` or `PHASE 2 ARTIFACT BUDGET EXCEEDED`), or was skipped; any other Phase 0 outcome STOPs before Phase A, and Phase B is never entered. `/ptp:full-plan` never runs Phase 0, and Phase A step 0 is unchanged.
- **`scout:` is parsed once, by `commands/full.md`.** This skill never re-parses it: it hands the resolved `scout` to Phase 0 and re-appends a given token verbatim to Phase A's `plan-multiple` text (never under `/ptp:full-plan`). An absent `scout` input resolves `brainstorm.scout` (default `off`) and never STOPs.
- **`NEEDS SPLIT` from Phase A is a re-cut instruction, performed by Phase A itself and never a silent failure.** Phase A re-cuts every `NEEDS SPLIT` slice by *Auto re-cut*'s planner trigger — always on, one at a time in ascending change id order, before any plan review, under the shared guards and caps. A slice still standing as `NEEDS SPLIT` after its lineage stopped was not planned, so Phase A stops and Phase B is not entered; report it as a success with its proposed child ids, the reason auto re-cut stopped, and the manual `/ptp:plan-multiple <that-slice-id>`. Never treat it as a refusal, never let it pass the gate, never re-cut an id twice in one invocation, and never renumber a sibling to accommodate it — the children take the parent's own position (`ptp-change-selector` §4b).
- **The plan-convergence gate blocks the apply phase.** Enter the apply phase only if **every** slice reached a green state (`BOTH PHASES DONE` or `PHASE 1 DONE — CODEX SKIPPED`). If any slice ends in `ITERATION CAP REACHED` (Phase-1 cap), `PHASE 2 ITERATION CAP REACHED` (Phase-2 cap), `ARTIFACT BUDGET EXCEEDED`, or `PHASE 2 ARTIFACT BUDGET EXCEEDED`, do not apply any code — STOP after the plan phase and report. A `PHASE 1 DONE — CODEX SKIPPED` slice is converged and does NOT block the apply phase. **This is evaluated over the whole set on both paths**: on the parallel path that means the joined set as updated by the post-join cross-slice recheck, so a non-green slice *anywhere* in it blocks Phase B — the block is strengthened by fan-out, never relaxed. **Exception:** with `review.autoRecutOnBudgetExceeded = true`, a slice ending in either budget-exceeded state is first offered to the auto re-cut step (above) — it blocks Phase B only after one of that step's guards or recursion caps stops its lineage; `ITERATION CAP REACHED` and `PHASE 2 ITERATION CAP REACHED` are never offered to auto re-cut and always block Phase B directly.
- **`review.autoRecutOnBudgetExceeded` is a plan-review-only, capped, path-symmetric setting.** It keys only *Auto re-cut*'s budget trigger, which fires for exactly `ARTIFACT BUDGET EXCEEDED` / `PHASE 2 ARTIFACT BUDGET EXCEEDED` and never for an iteration cap; the planner trigger (a slice's own `/ptp:plan` returning `NEEDS SPLIT`) reads no key and is always on. Both triggers share one per-lineage depth cap of 2 and one total growth cap of `max(originalCount*3, originalCount+2)`; the step behaves identically on the serial and parallel gate paths; and it never touches `ptp-full-apply`'s apply-convergence gate. See *Auto re-cut* under Phase A step 3 for the full contract.
- **An opus attempt that changes nothing never stops a run.** The pass runs only when `plan.recutOpusSlices` is `true`, once between step 1 and step 2. A guard, cap, fallback or unchanged failure is a no-op with no STOP and no manual command. Its split is an ordinary re-cut that the other triggers' cap checks ignore. See references/opus-recut.md.
- **Phase A's paths differ only in join point, never in verdict.** On the serial path the gate is applied after each slice and fails fast; on the parallel path every member is joined, the post-join cross-slice recheck runs, and only then does the gate apply. The decision rule — every slice green — is identical, and the parallel path never reaches Phase B without the recheck having run first.
- **Consume the `ptp-parallel-fanout` contract in Phase A; never redefine it.** Cite the skill for the four conditions, the config resolution, the cap and its batching, the aggregation rule, and the join-then-gate rule. With the shipped default `parallel.mode` = `off`, with `parallel:off`, or with any condition unestablished, Phase A's per-slice reviews run serially in ascending story order exactly as before this change — that path stays live and is never bypassed.
- **The parallel posture never reaches the apply phase.** It is a Phase-A input only: threaded into the delegated `ptp:plan-multiple` and used for Phase A step 2's fan-out decision. Phase B, the workflow launch, and its `stories`/`fast` args receive no parallel input and stay strictly sequential.
- **Never apply code in the plan phase.** Code is applied only in Phase B, and only after full plan convergence.
- **Never archive** any slice. Archiving is always an explicit `/ptp:archive <id>` user action.
- **Never auto-commit** any edits made during planning, plan review, apply, or code review.
- **Never re-confirm scope between phases.** The handoff is automatic; the captured slice ids are passed explicitly so the apply phase does not stop.
- **The apply-convergence gate halts the whole run** — a slice whose review is not `BOTH_PHASES_DONE` stops the loop; do not continue to the next slice.
- **A missing/unparseable `effort.md` defaults to `opus.high`** and is noted — never crash, never stop on it. A valid `models.apply-review` entry sets every slice's review target per `ptp-full-apply` step 2; resolving it never crashes or stops the run.
- **This skill never re-parses the `fast:` token, never re-runs the preflight, and never enables fast mode.** It holds the one resolved boolean across both phases and threads it only into the workflow launch — never into the delegated plan sub-steps, which get stripped text and no `fast` input.
- **This skill never re-parses the `parallel:` token either.** `commands/full.md` parses and strips it once in its outer session and hands this skill the resolved posture; Phase A consumes it and threads it into `ptp:plan-multiple` as an explicit input, and the request text handed down stays stripped.
