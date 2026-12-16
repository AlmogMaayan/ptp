# Brainstorm — `0049_03_full-apply-review-agent-effort`

Autonomous brainstorm (run inline from `/ptp:plan`; no clarifying questions were asked — every
ambiguity is resolved below and recorded under *Assumptions*).

## 1. The observation

`workflows/ptp-full-apply.js` spawns two agents per story. The **apply** agent is fully
parameterized on the story's plan-time `effort.md`:

```js
const eff = s.effort || 'high'
const mdl = s.model  || 'opus'
…
`Work at **${eff}** effort: ${effortDirective(eff)}`,
…
const apply = await agent(applyPrompt, { agentType: 'ptp:ptp-apply', model: mdl, … })
```

The **review** agent, four lines further down, is hardcoded on both dials:

```js
`Work at **high** effort. Fix only confirmed findings inline. Do NOT commit. Do NOT archive.`,
…
const review = await agent(reviewPrompt, { agentType: 'ptp:ptp-review', model: 'opus', … })
```

The agent-side half of the same hardcoding lives in `agents/ptp-review.md` line 9 — *"Always work at
**high** effort."* — and is restated in its fast-mode paragraph (*"you still always work at **high**
effort"*). The advertising half lives in `commands/full-apply.md` line 6 (*"review always runs at
`opus.high`"*), line 8 (*"the review agent at `opus`"*), line 34 (the preflight-input pin, which
justifies itself with *"since the review agent is hardcoded `model: 'opus'`"*), `commands/full.md`
lines 29 and 65, and the two skills `skills/ptp-full-apply/SKILL.md` (description, §*Command →
workflow handoff*, line 141) and `skills/ptp-full/SKILL.md` (lines 27, 62).

The review agent's job is **two** jobs welded together: *reviewing* (reading code, forming and
confirming findings) and *fixing* (editing source to resolve confirmed findings). The request behind
epic `0049` observes that the second job's difficulty is not the first job's difficulty, and neither
is the plan-time apply difficulty: fixing three confirmed Low nits in a `sonnet.medium` story is not
`opus.high` work, and fixing one confirmed Critical in a `sonnet.low` story may well be `opus`
work that `sonnet` should not attempt.

## 2. The hard constraint that shapes everything

The `agent()` API takes `model` at **spawn** time. Nothing inside a spawned agent can change the
model it is running on, and `agents/ptp-review.md` has tools `Read, Edit, Bash, Glob, Grep, Skill` —
**no `Agent` tool**, so it cannot spawn a differently-modelled helper either. Meanwhile **effort** in
this substrate is not a model parameter at all: it is a prompt directive (`effortDirective()`), which
the agent can re-calibrate at any moment, including mid-run.

So the two halves of a `{model}.{effort}` fix target are consumed in two structurally different
places:

| dial | where it can be honored | when |
| --- | --- | --- |
| `effort` | inside the review agent, as a self-directive | at any moment, including after findings are frozen |
| `model` | only at an `agent()` spawn boundary, by the script | before any finding exists — or on a *second* spawn |

The workflow script itself is sandboxed to `agent()`, `log()`, and `args` (documented at length in
the script's own telemetry comment): no filesystem, no module loader, no subprocess. It therefore
cannot read `effort.md`, cannot invoke `/ptp:effort`, and cannot evaluate anything. Everything it
knows must arrive in `args`, and everything it learns must come back through an `agent()` return
value.

## 3. Options considered

**Option A — effort-only.** Drop the `model` half entirely: the review agent stays at `opus`, and
only its fix-pass effort is freshly evaluated. *Cheap and safe, but it answers half the request.* The
user asked for "the correct newly evaluated model **effort**" for every review-fixing agent; a
contract that structurally cannot honor the model half is a contract that will drift.

**Option B — full stage split.** Move the review loop's iteration control out of the agent and into
the script: a read-only `review` agent returns a frozen finding set plus a fix target; the script
spawns a `fix` agent at that target; the script loops. *Genuinely correct on both dials, and by far
the largest change* — it relocates `agents/ptp-review.md`'s entire two-phase, two-cap,
carry-over-tracking loop into a sandboxed script that cannot read a file, and it would have to
marshal every finding through JSON on every iteration. Rejected as disproportionate, and it collides
head-on with `full-plan`'s *"The apply phase is unchanged by the plan-phase fan-out"* posture of
keeping this loop simple and sequential.

**Option C (chosen) — seed the spawn, evaluate inside, escalate once.** Three moving parts:

1. **Seed.** The review spawn's model and effort become per-story `args` (`reviewModel`,
   `reviewEffort`) computed by the outer session, which *can* read files. The seed is derived from
   evidence that already exists at launch time — the story's `effort.md` — under a conservative
   policy (§4). The two literals `'opus'` and `**high**` become that seed's **defaults**, so an
   omitted seed reproduces today exactly.
2. **Evaluate.** The review agent, once a phase's in-scope finding set is frozen, invokes
   `/ptp:effort` in the **fix mode** `0049_01` defines, over that finding set plus the change
   artifacts, and receives `{model}.{effort}`. It adopts the **effort** half immediately as its
   deliberation calibration for that phase's fix work — replacing *"Always work at high effort"*.
3. **Escalate once.** If the returned **model** is *more capable* than the model the agent is running
   on, the agent must not fix at an inadequate model. It stops before fixing and returns a delegation
   state plus the target; the script re-spawns that story's review **once** at the requested model,
   flagged as the escalated run, and the escalated run's terminal state is the one the gate reads. If
   the returned model is *equal or less* capable, the agent proceeds inline — running fix work on a
   more capable model than strictly needed is never a correctness problem, only a cost one, and it is
   noted rather than acted on.

Option C is the recommendation: it honors both dials, keeps the loop where it is, keeps every gate
enum meaning what it means, and — because escalation is bounded to one re-spawn and can only fire
when the seed is *below* the `opus` ceiling — costs nothing at all for the stories that behave like
today's.

## 4. The seed policy

`reviewModel` / `reviewEffort` need a rule that is defensible, deterministic, and derivable from what
the outer session already reads. Chosen rule, applied per story:

> **`reviewModel` = the story's `effort.md` model, floored at `sonnet`. `reviewEffort` = the story's
> `effort.md` effort, floored at `high`. A missing or unparseable `effort.md` yields `opus` / `high`,
> exactly as today.**

Rationale for each clause:

- **Track the apply model.** Reviewing code is at least as demanding as writing it, and the plan-time
  `effort.md` is the repo's own considered statement of how demanding this change is. Reviewing an
  `opus.xhigh` story at `opus` and a `sonnet.medium` story at `sonnet` is the same judgment applied
  consistently, rather than one dial pinned and the other free.
- **Floor the model at `sonnet`.** Confirming a finding means judging whether cited code is really
  defective. That is judgment work; `haiku` should never do it. So a `haiku.low` story still reviews
  at `sonnet`.
- **Floor the effort at `high`.** Today's literal is `high`, and nothing in the request argues for
  reviewing *less* carefully. The floor preserves today's rigor for every story while letting an
  `xhigh` story review at `xhigh`.
- **Keep the missing-file default at `opus.high`.** Every consumer in the repo already defaults an
  unreadable `effort.md` to `opus.high` and notes the defaulting; nothing here changes that.

The important consequence: **for an `opus.*` story the review target is `opus.high` or better — i.e.
today's behavior — and escalation is unreachable because `opus` is the ceiling.** The new machinery
is dormant for exactly the stories that behave like today's, and live for the cheaper ones, which is
where the request's value is.

## 5. The knock-on: fast mode

`openspec/specs/fast-mode/spec.md` pins two of its rules on the review agent being hardcoded `opus`:

- the **preflight-input pin** — *"the non-opus-target no-op SHALL NOT fire … the workflow's review
  agent is always spawned at `model: 'opus'`"* — with a scenario asserting that an all-`sonnet` story
  set still reads settings; and
- the **Opus-only note rule** — the apply prompt gets the fast note only when its model is `opus`,
  *"and to the review agent prompt whenever the posture is on, since that agent is always spawned at
  `model: 'opus'`"*.

Both premises stop being true. The resolutions fall out cleanly and actually *simplify* the rules:

- The note rule collapses to **one** condition for both prompts: append the note iff the posture is
  on **and that agent's resolved model is `opus`**. The apply-side special case disappears into a
  general rule.
- The pin is re-based from a hardcode onto the **union of the resolved spawn targets**. For
  `/ptp:full` the union always contains the plan phase's `opus.high`, so its announced outcome is
  unchanged. For `/ptp:full-apply` the union is the resolved apply and review targets; an all-`sonnet`
  story set now legitimately fires the non-opus no-op, and that existing scenario inverts. This is
  not a regression — it is the pin telling the truth about a run that will spawn no Opus agent, which
  is precisely what the no-op exists to detect.

`commands/full-plan.md` needs **no** behavioral edit: every `opus.high` it names is a *plan-phase*
target (`plan-multiple`, `review-plan-full`), and this slice touches no plan-phase stage. It gets one
clarifying sentence so a reader does not mistake its claims for a statement about code review.

## 6. Assumptions (autonomous mode — recorded, not asked)

1. **`0049_01` exists and exposes a fix-scoped `/ptp:effort` mode** that, given a frozen finding set
   plus the change artifacts, returns a `{model}.{effort}` pair in the same lowercase dot-joined
   vocabulary (`haiku|sonnet|opus` × `low|medium|high|xhigh`) `effort.md` already uses. This slice
   consumes that contract by reference and defines none of it. Its exact invocation surface is
   unknown here, so `tasks.md` requires the implementer to read `0049_01`'s shipped artifacts and
   adapt, and to STOP rather than invent a second evaluation rubric if the mode is absent.
2. **`0049_02` defines how a review loop's fix pass consumes that value for skill-driven review call
   sites** (`ptp-review-loop` and the `-full` orchestrators, which reach their fix work through
   `ptp-run-at-model`). This slice is deliberately the *other* substrate: `workflows/ptp-full-apply.js`
   spawns through the Workflow `agent()` API with no `ptp-run-at-model` and no skill indirection. The
   two are designed to agree on the *contract* (a freshly evaluated `{model}.{effort}` governs fix
   work) and to differ on the *mechanism*, which is why they are separate slices.
3. **The `agent()` API has no effort parameter and cannot change a running agent's model.** Verified
   against the script's own comment at `workflows/ptp-full-apply.js:10-11`.
4. **A degradation is preferable to a halt.** If the fix-mode evaluation is unavailable or returns
   something unparseable, the review agent falls back to its spawned model and effort and notes it —
   never crashes, never halts a converged story. This matches how every other resolution in this repo
   degrades (`review.maxIterations`, `review.minSeverity`, `codex.mode`, `effort.md`).
5. **Escalation is capped at one re-spawn per story.** An escalated run that escalates again is a
   contract violation, not a loop to service.

## 7. Success shape

- No literal `'opus'` and no literal `**high**` remains as the review agent's model or effort in
  `workflows/ptp-full-apply.js`.
- `agents/ptp-review.md` no longer says "Always work at **high** effort" anywhere, including in its
  fast-mode paragraph.
- The four command/skill surfaces no longer advertise an unconditional `opus.high` review, and the
  fast-mode pin no longer cites a hardcode that is gone.
- A `sonnet.*` story reviews at `sonnet.high` and, when its confirmed findings warrant `opus`,
  escalates once and converges.
- An `opus.*` story is byte-for-byte the run it is today, save for the fix pass's freshly evaluated
  effort directive.
