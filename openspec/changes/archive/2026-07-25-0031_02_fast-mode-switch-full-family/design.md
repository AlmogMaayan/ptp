# Design — 0031_02_fast-mode-switch-full-family

## 1. Why this slice exists at all

`skills/ptp-run-at-model/SKILL.md` states plainly: *"The `full`/`full-plan`/`full-apply` family does **not**
use this skill."* That is not an oversight — the family's opus agents are spawned by a **workflow script**
(`workflows/ptp-full-apply.js`) whose `agent()` calls the outer session never touches at spawn time. So the
`fast:` contract that slice `0031_01` threads through `ptp-run-at-model` reaches every command that references
that skill — 34 of the repo's 43 command files today — and stops exactly short of `/ptp:full`, the command the
original request named first.

Two structural facts shape everything below:

- **A workflow script cannot do file I/O.** Every value it needs must arrive in `args`. That is already why
  `commands/full-apply.md` reads each story's `effort.md` in the outer session and passes
  `stories = [{ id, model, effort }, …]`. A fast-mode preflight reads settings files, so it lives in the
  outer session too — no exception needed.
- **The two agents differ in how their model is chosen.** `ptp-apply` is spawned at `model: mdl` where
  `mdl = s.model || 'opus'` (from that story's `effort.md`, so possibly `sonnet`); `ptp-review` is spawned at
  a hardcoded `model: 'opus'`. Since fast mode exists only on Opus, the note's condition is necessarily
  per-agent, not per-run.

## 2. Data flow

```
/ptp:full fast:on "<request>"          /ptp:full-apply fast:on epic:0031      /ptp:full-plan fast:on "<req>"
        │                                        │                                       │
        ▼ OUTER SESSION (all three commands)     ▼                                       ▼
  1. codex.mode precondition  (guaranteed abort — STAYS FIRST)
  2. parse-and-strip  fast:on|fast:off     ── invalid ──►  STOP (nothing resolved, launched, or cut)
  3. fast-mode preflight  ── ONE announcement per invocation (0031_01's outcomes, narrowed by §4)
  4. command's own resolution: selector / id list / request-text handoff
  5. branch-name derivation + ptp-branch-guard
        │                                        │                                       │
        ▼ fast (resolved boolean)                ▼ fast                                  ▼ fast
   skills/ptp-full                        skills/ptp-full-apply                  (no workflow, no skill input)
     ├─ plan phase  ── delegates STRIPPED text to plan-multiple /          delegates STRIPPED text to
     │                 review-plan-full; posture stays in the outer        plan-multiple / review-plan-full;
     │                 session (no fast input on those files)              posture stays in the outer session
     └─ apply phase ─── fast ──►  Workflow({ …, args: { stories, fast } })  ⇒ no re-parse, no second preflight
                                            │
                                            ▼ workflows/ptp-full-apply.js
                                   fast = (parsedArgs && parsedArgs.fast) === true
                                   per story:
                                     log(… + fast posture)
                                     applyPrompt  += fastNote()  iff fast && mdl === 'opus'
                                     reviewPrompt += fastNote()  iff fast        (always opus)
```

Nothing in the existing sequence moves. The parse and preflight are inserted as steps 2–3 of the
precondition block; every later step is unchanged.

## 3. Why the parse must precede the handoff (not just the guard)

For `/ptp:full` and `/ptp:full-plan`, `$ARGUMENTS` is a **free-text request** passed to
`ptp:plan-multiple`, which derives an epic description and a branch name from it. An unstripped `fast:on`
would therefore surface as:

- a derived change id like `0032_01_add-thing-fast-on`,
- a branch named `ptp/epic-0032` cut on the strength of contaminated text, or
- a slice description that reads as if "fast on" were part of the feature.

For `/ptp:full-apply`, `$ARGUMENTS` is a **selector or id list**; an unstripped token would be classified as
a bogus explicit id and fail resolution with a confusing message.

And the *invalid* case must abort before step 5, because the branch guard can **cut a branch** — a side
effect that must not happen for an invocation that is about to refuse. This is the same reasoning
`0030_01` / `0030_02` applied when slotting the `model:` parse into `brainstorm-full` / `prd-full`; keeping
the position identical means one mental model covers all four commands.

The `codex.mode` precondition stays **first** for the mirror-image reason: it is a *guaranteed abort* under
`required` with no `codex` on PATH, and `ptp-run-at-model`'s rule is that a guaranteed abort must never
spawn, launch, or cut anything. A cheap read-only token parse after it changes nothing about that.

## 4. One preflight per requested invocation

The preflight is a settings read plus an announcement, and it is **conditional on the resolved posture being
on**: the parse runs on every invocation, but an absent candidate or `fast:off` runs no preflight and emits no
announcement, so the off path stays byte-identical to today. When the posture *is* on, putting the preflight in
the outer session, outside every loop, gives exactly one announcement per invocation. The alternative — running it inside the per-slice or
per-story loop — would print N advisories for an N-slice epic and give a reader the false impression that
fast mode is re-evaluated (it cannot change mid-run: it is session state, and ptp never writes it).

**Which outcome can fire here.** `0031_01`'s four outcomes are evaluated first-match against a single resolved
*target model* and against `roles.main` — and the full family has neither as a single value: apply agents
carry per-story `effort.md` models, the review agent is hardcoded `model: 'opus'`, and the plan phase targets
`opus.high`. Left unpinned, an implementer could compute "the target" from the first story, announce the
non-opus no-op for an all-`sonnet` story set, and — since that outcome explicitly *may skip the settings read
entirely* — never check the configuration for a run whose review agent is nonetheless an opus agent that does
get the note. So the family pins both inputs:

| `0031_01` outcome | `/ptp:full`, `/ptp:full-apply` | `/ptp:full-plan` | Why |
|---|---|---|---|
| 1. no-op `main=codex` | **never** | **can fire** | the workflow always spawns the Claude `ptp:ptp-apply` / `ptp:ptp-review` agents whatever `roles.main` says, so the two workflow-launching commands are never a Codex main run; `full-plan` launches no workflow and delegates every stage to `ptp-run-at-model` callers, so under `roles.main=codex` it genuinely *is* one |
| 2. no-op non-opus target | **never** | **never** | all eligible work includes an opus stage (review is always `model: 'opus'`; the plan phase is `opus.high`), so the settings read is always performed. A target *policy*, not a per-run spawn claim — a no-arg `/ptp:full-apply` stops for scope confirmation before any agent exists |
| 3. verified-on | can fire | can fire | |
| 4. advisory | can fire | can fire | |

For the two workflow-launching commands, a `roles.main=codex` setting still governs the plan-phase sub-steps'
*own* main run per `ptp-run-at-model` — that is their business, and it does not turn the invocation-level
announcement into a Codex no-op while opus workflow agents are still being spawned.

`skills/ptp-full/SKILL.md` therefore receives `fast` as a **resolved boolean** — it has real consumers for it
(the workflow launch, and the posture statement it makes when delegating). The delegated `/ptp:plan-multiple`
and `/ptp:review-plan-full` sub-steps are a different case: they are `ptp-run-at-model` callers and so *could*
parse a token themselves, and the mechanism that stops them is **stripping**, not a value handed over. The
outer session keeps the posture; the sub-steps see text with the token already removed, and the preflight has
already run outside them. Nothing needs to reach them for the one-parse / one-announcement property to hold,
which is why neither file gains a `fast` input and neither is edited.

That is also why this slice edits **neither** `commands/plan-multiple.md` **nor** `commands/review-plan-full.md`:
stripping is the mechanism, not a new input contract on those files. Requiring them to declare a `fast` input
would duplicate `0031_01`'s generic caller obligation and expand the blast radius for no behavioral gain, so
the requirement is scoped to the two skills this slice actually modifies.

That scoping has a price worth naming: an *unchanged* `plan-multiple` / `review-plan-full` sees stripped text
and therefore learns nothing about the posture beyond what the delegating step's prose states, so this slice
does **not** promise the informational note appears in those sub-steps' own subagent prompts. The three
alternatives were: re-append the token when delegating (reintroduces the contamination §3 exists to prevent
and triggers a second preflight/advisory), give both files a new `fast` input (out of scope, and duplicates
`0031_01`'s generic obligation), or bound the claim (chosen). The cost is one informational line missing from
the plan-phase subagents — it changes no model, no effort, and no behavior, because fast mode is session state
either way — while the property that actually matters, one parse and one announcement per invocation, is fully
delivered by stripping plus the outer-session preflight.

One consequence for the command files themselves: all three currently head their branch-safety block
"## Branch safety (first step)" and say the guard runs "once up front", while this slice puts two
abort-guaranteeing preconditions (`codex.mode`, then the `fast:` parse) ahead of it — and the ordering is
load-bearing precisely because the guard can cut a branch. Left alone, each file would assert both things. So
each section is reframed to "first **write-affecting** step, run once after the abort-guaranteeing
preconditions", matching `commands/prd-full.md`'s "Preconditions (outer session, abort-guaranteeing — checked
first, in order)" idiom. The guard's behavior does not change.

This mirrors `commands/prd-full.md` → `skills/ptp-prd-full/SKILL.md`, where the command owns the parse and
the skill documents a `target` input it consumes without re-parsing. Reusing that shape keeps the repo's
handoff idiom consistent.

## 5. Top-level `args.fast`, not per-story

`args.stories` is a list of per-story facts: id, model, effort — things that genuinely differ per story
because each is read from that story's own `effort.md`. Fast mode is not such a fact. It is one session-level
posture for the whole invocation, and nothing in the flow could ever set it per story.

Putting `fast` beside `stories` rather than inside each entry:

- keeps the `stories` shape byte-compatible (a resumed or hand-built launch still works),
- keeps the edit to each of the **four** places the launch snippet is written out (`commands/full-apply.md`
  step 4, `commands/full.md` step 3, `skills/ptp-full/SKILL.md`'s apply phase, and
  `skills/ptp-full-apply/SKILL.md`'s documented handoff) a one-token addition,
- states the granularity truthfully in the arg shape itself, and
- avoids inviting a future contributor to "support" per-story fast mode, which the platform cannot do.

**Backwards compatibility** comes from the strict read `const fast = (parsedArgs && parsedArgs.fast) === true`.
Absent, `undefined`, `null`, `"on"`, and `1` all resolve to `false`, i.e. today's exact prompts. The strict
comparison is deliberate: the commands always pass a real boolean, and a loose truthiness check would let a
stringly-typed launch silently opt in.

## 6. `fastNote()` and the per-agent condition

`fastNote()` sits next to `effortDirective()` and returns a single informational line stating that fast mode
was requested, that it is a **session-level Claude Code setting this run does not control**, and that it
changes neither the model nor the effort directive. That framing matters: the workflow must not imply the
agent can act on it, and must not imply anyone enabled it.

| Prompt | Condition | Why |
|--------|-----------|-----|
| apply | `fast && mdl === 'opus'` | `mdl` comes from the story's `effort.md`; a `sonnet`/`haiku` apply agent cannot be in fast mode, so a note there would be misinformation |
| review | `fast` | the review agent is always spawned at `model: 'opus'` |

The asymmetry is intentional and is documented in both the skill and the README so a transcript reader does
not read a note-less sonnet apply agent as a bug.

The existing per-story `log(...)` line gains the posture (e.g. `… — apply at sonnet.high (fast requested)`),
so the run journal records it without a second user-facing announcement.

## 7. Agent definitions, not agent schemas

`APPLY_SCHEMA` and `REVIEW_SCHEMA` are the workflow's structured-data contract, and the gates key on
`stageReached` / `terminalState`; the three-bucket terminal report keys on the rest. Adding a field would
put a purely informational signal into a load-bearing contract for no benefit.

So `agents/ptp-apply.md` and `agents/ptp-review.md` get documentation only: next to each file's effort
statement — after `ptp-apply.md`'s `## Effort` section, and after `ptp-review.md`'s introductory
"Always work at **high** effort" line, that file having no `## Effort` heading — a short subsection saying the prompt MAY carry a fast-mode note, that it is informational, that it
must **not** change the effort calibration (each file currently says the effort line is "the only effort
signal you get" — the new subsection must not contradict that), and that they MAY mention it in the existing
free-text `notes` field.

## 8. Spec capability home — and why a new one

Candidate homes considered:

1. **`run-at-model`** — where `0031_01` put the token contract. Rejected: the full family explicitly does
   **not** use that skill, so requirements about `workflows/ptp-full-apply.js` would sit under a capability
   whose whole subject is the other spawn surface.
2. **`workflow-packaging`** — its existing requirements are about *delivery* (LF endings, CRLF self-heal,
   plugin-qualified names), not about agent prompts or command arguments. Rejected as an off-subject dumping
   ground.
3. **A new `fast-mode` capability** (chosen) — holds the propagation requirements for the full family, with
   each requirement cross-referencing `run-at-model` for the grammar/validation/preflight contract itself.
   The feature's contract stays single-sourced in `run-at-model`; only the family-specific propagation lives
   here.

The cost is one feature spanning two capabilities. That is accepted because it mirrors the code: the switch
*is* defined once and *is* propagated through two structurally different surfaces, and the cross-references
make the relationship explicit rather than implied.

## 9. Verification strategy

No test suite in this repo (Markdown + JSON + one small JS script), so:

1. `node --check workflows/ptp-full-apply.js` — the only executable change.
2. `npx -y openspec validate 0031_02_fast-mode-switch-full-family --strict`.
3. Consistency read-through against the proposal's Success criteria, plus two targeted greps:
   `grep -rn "args: { stories" commands/ skills/` shows `args: { stories, fast }` on all four occurrences and
   no surviving `args: { stories }`, and `skills/ptp-run-at-model/SKILL.md` appears in no diff for this slice.
4. LF endings preserved for the edited `.js` (per the `workflow-packaging` capability and `.gitattributes`).

## 10. Rollback

Revert the `fastNote()` helper, the `fast` read, the two prompt conditions, and the `log(...)` change in the
workflow script; drop the `fast` arg from **all four** written launch snippets (the two executable paths,
`commands/full-apply.md` step 4 and `skills/ptp-full/SKILL.md`'s apply phase, plus the two documentation
copies in `commands/full.md` step 3 and `skills/ptp-full-apply/SKILL.md`); drop the precondition blocks and skill inputs;
restore the README caveat; revert both version manifests. No persisted state is created, so rollback is a
pure revert. Reverting *only* this slice leaves `0031_01`'s contract intact for the commands that
**do** reference `ptp-run-at-model`, while the full family returns to not recognizing the switch at all:
`commands/full.md` / `full-apply.md` / `full-plan.md` reference that skill nowhere today, so `0031_01`'s
generic caller obligation never reached them — which is this slice's entire reason for existing (§1). So the
post-revert state is "`fast:on` works everywhere except the full family, where it is silently swallowed", not
"parsed but unthreaded". That is precisely today's state, which is why the revert is safe. The ordering is
one-directional, not symmetric: `0031_01` ships and stands alone, and this slice is only meaningful on top of
it.
