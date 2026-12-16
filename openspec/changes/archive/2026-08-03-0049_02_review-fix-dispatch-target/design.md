# Design — `0049_02_review-fix-dispatch-target`

Authoritative decisions for this slice. Where `tasks.md` and this file disagree, this file wins; where this
file and the spec deltas under `specs/` disagree, the deltas win.

---

## §0 — The obstacle, stated precisely

Three facts, each already in force in the repo, combine into the problem:

1. **The review family is wrapped whole.** `openspec/specs/run-at-model/spec.md` § *The dual-reviewer
   orchestrators wrap whole in one opus.high subagent* requires `/ptp:review-full` and
   `/ptp:review-plan-full` to run "their entire two-phase orchestration … inside a **single** `opus.high`
   subagent", and § *The review family runs at opus.high via run-at-model* extends the wrap to all twelve.
2. **The fix pass lives inside that wrap.** `skills/ptp-review-loop/SKILL.md` step (g) edits inline, in the
   reviewing agent's own context. There is no boundary between "review" and "fix" today.
3. **Nesting is one level.** `skills/ptp-run-at-model/SKILL.md` § *Nesting caveat*: "the inner spawn would be
   a second nesting level, which throws (nesting is one level only)."

Therefore: **the loop, as it runs today, has no Agent-nesting budget left to spend on a re-targeted fix
run.** Any design that says "step (g) invokes `ptp-run-at-model`" without qualification is wrong for nine of
the fifteen call sites in scope — every loop-driving one but `/ptp:review-fix` — and wrong in the worst way:
it throws rather than degrading.

The caveat itself names the two legal escapes: "the wrapping subagent must perform that inner work
**inline** rather than spawning again, **or** the command must be wrapped at a boundary that keeps the
nested spawn in the outer session." This slice takes **both**, and makes the choice between them explicit
rather than incidental.

## §1 — The decision: evaluate where the findings are, dispatch where the budget is

Two questions, answered separately. Conflating them is what makes the problem look unsolvable.

**Who evaluates?** The party holding the frozen finding set the evaluation scores. For a `-loop`/`-full`
caller that is the party that ran step (e) — confirmation — because it is the only context holding the frozen
**CONFIRMED** in-scope set. Evaluation is a read plus a judgment; it consumes no nesting budget and never
needs to move.

**`/ptp:review-fix` is the one stated exception, and it has to be.** Its step 1 freezes findings in the outer
session, but its **confirmation** (step 3) happens *inside* the dispatched run — which is the very run whose
target we are trying to choose. So its outer session necessarily evaluates over the frozen
**pre-confirmation** set; there is no CONFIRMED set in existence at that moment, and waiting for one would
require dispatching before knowing where to dispatch. Confirmation stays where it is: nothing here moves it
outward, and nothing here licenses treating an unconfirmed finding as confirmed. The cost is that the
evaluation scores a set that may shrink when some findings are REJECTED — an over-estimate of the work, in
the safe direction, and bounded by the same `opus.high` fallback everything else uses.

**Who dispatches?** Only a party with an **unspent** Agent-nesting level. That is the outer session, and only
the outer session.

These two answers do not have to name the same party, and the design does not force them to. The evaluated
`fixTarget` is a five-to-twelve-character string; it travels freely.

## §2 — `fixDispatch`: two modes, one caller-supplied input, fail-safe default

| `fixDispatch` | Who may pass it | Step (g2) behavior | Fidelity |
|---|---|---|---|
| `dispatched` | Only a caller that runs the loop, or the equivalent freeze-and-fix pass, **in the outer session** with its Agent-nesting level unspent | Invoke `ptp-run-at-model` once per fix pass at `fixTarget`, over the frozen CONFIRMED in-scope set; relay its terminal result into the iteration record | **Full** at `roles.main=claude` — model and effort both honored. **Advisory** at `roles.main=codex` (below) |
| `inline` (**default**) | Any caller | Fix inline in the running context. Re-state `fixTarget`'s effort directive verbatim (from `ptp-run-at-model`'s effort-directive table) at the head of the fix pass. **Do not spawn.** | **Partial** — effort honored, model cannot be |

**The `dispatched` fidelity claim is scoped to `roles.main=claude`.** `ptp-run-at-model` honors a
caller-supplied `{model}.{effort}` target only in its **`claude`** direction, where it spawns a subagent at
the named model with the effort injected as a prompt directive. In its **`codex`** direction it shells out to
`codex exec`, and its own hard rule is that "model/effort come from `codex.model`/`codex.reasoningEffort`" —
so a `{model}.{effort}` target has no runtime effect there. `0049_01` carries the same rule forward for the
fix evaluation: under `roles.main=codex` a fix target MAY inform an optional natural-language prompt hint
only, and the runtime values stay sourced solely from those two config keys.

**Consequence, stated rather than glossed:** under `roles.main=codex`, a `dispatched` fix run is
**advisory** — `fixTarget` is evaluated and reported as usual, and MAY be passed as a prompt hint, but
neither half of it is authoritative, so the run is recorded as **not fully honored** exactly as an `inline`
model divergence is. This does **not** re-open the rejected `codex exec` escape hatch below: that
alternative was about giving the `codex` direction *extra* fidelity, whereas this is the honest admission
that it has *less*. One contract, two directions, no silent difference.

**The default is `inline`, deliberately.** A caller that forgets to declare its budget gets the mode that
cannot throw. The opposite default would make a forgotten declaration a runtime failure at exactly the
moment the loop has confirmed findings to fix — the worst possible time. Fail-safe beats full-fidelity for a
default.

**Only `/ptp:review-fix` passes `dispatched` in this slice**, and all nine loop-driving callers pass
`inline`. `/ptp:review-fix` is not the only surface that *could* dispatch — a
future caller that inverts a loop to run outer would qualify — but it is the only one that does today, and
it qualifies because it already dispatches a standalone confirm-and-fix run over a frozen finding set. For
it, this slice changes exactly one thing: the target argument.

## §3 — What `inline` honors, and what it must admit

A running agent cannot change its model. So under `inline`, a `fixTarget` of `sonnet.low` cannot make the
`opus` agent become `sonnet`.

**Honored:** the **effort** half, by re-stating the target's effort directive in-context at the head of the
fix pass. This is not a workaround — it is the *same mechanism* `ptp-run-at-model` uses in the `claude`
direction, where effort is "injected as a prompt directive, not a parameter" and is documented as a soft
hint either way. Applying that directive in-context is a faithful application of the existing contract, not
a new one.

**Not honored:** the **model** half.

**The rule that makes this acceptable: it is never silent.** When `fixTarget`'s model differs from the model
the fix pass is actually running on, the loop emits a mandatory line naming both, in the per-iteration
summary and in both terminal reports. The running model is not guessed: the caller passes it in as
`runningTarget`, a second loop input alongside `fixDispatch`, and when it is absent or unparseable the
running half of the line reads `unknown` — an undeterminable comparison is reported as undeterminable, never
quietly resolved to "fully honored". This mirrors the posture the loop already takes toward below-threshold
findings, where "Reporting it is mandatory: omitting it is a violation of this rule, not an optimization."
A partially-honored target that says so is honest engineering; a partially-honored target that stays quiet
is a lie in the artifact record.

**Rejected alternative — invert the loop so every fix pass dispatches from the outer session.** Full fidelity
everywhere, and architecturally the "right" answer. Rejected for this slice on cost and blast radius: it
turns a five-iteration loop into ten alternating outer-session runs, contradicts the standing requirement
that `-full` orchestrations run whole inside one subagent, and rewrites the terminal-state and marker
machinery of six commands. It is a coherent future slice, and the `fixDispatch` input is exactly the seam it
would flip — every caller that gains an outer-session loop simply starts passing `dispatched`. Nothing else
in the contract changes.

**Rejected alternative — a `codex exec` shell-out as the escape hatch.** `ptp-run-at-model` § *Shell-out, not
Agent nesting* is explicit that a `codex exec` run "does **not** consume the one-level Agent nesting budget
(it sidesteps that limit)", so under `roles.main=codex` an inside-a-main-run fix pass *could* dispatch at a
re-targeted model. Rejected because it is asymmetric: it would give the `codex` direction a fidelity the
`claude` default cannot have, splitting the contract by role — and because the Codex model comes from
`codex.model`, not from a `{model}.{effort}` target, so "re-targeting the model" does not even mean the same
thing on that side. One rule for both directions is worth more than extra fidelity on one of them.

## §4 — Per fix pass, not per run

`fixTarget` is evaluated **once per fix pass** — i.e. inside step (g), on each iteration that reaches it —
not once at loop start beside `MAX_ITERATIONS` and `MIN_SEVERITY`.

Those two are resolved-once-and-held because they are **run-scoped policy**: config values whose mid-run
mutation would make the run incoherent. `fixTarget` is the opposite: it is a **function of this pass's
finding set**, and that set is different on every iteration by construction — iteration 1 typically carries
the structural findings, iteration 4 the residue. A run-scoped `fixTarget` would be re-targeting in name
only, pinning every later pass to the shape of the first review.

The cost is one evaluation per iteration that has confirmed findings. An iteration with **zero** CONFIRMED
in-scope findings never reaches step (g) at all — step (f) exits to `DONE` first — so a converging run pays
nothing for the mechanism.

## §5 — Failure posture: reuse `opus.high`-and-note

Evaluation can fail: `0049_01`'s mode can error, be unavailable, or return something that is not a parseable
`{model}.{effort}`.

**Decision:** fall back to the literal `opus.high` and **note the defaulting** — never throw, never STOP,
never skip the fix.

This is deliberately the *same* fallback, in the same words, that `ptp-run-at-model` already applies to a
missing or unparseable `effort.md` ("default to `opus.high` and **note the defaulting**"), and that
`/ptp:apply` and `ptp-full-apply` inherit. Two consequences make it the right choice here:

- `opus.high` **is** today's inherited target, so a failed evaluation degrades to precisely the status quo —
  the mechanism can never make a fix pass worse than it is today.
- ptp already has one house style for "a target could not be resolved". Inventing a second failure posture
  for the same shape of failure would be a gratuitous divergence.

This is a *resolution* fallback and does not touch the forgiving-reader posture the loop uses for
`review.maxIterations` / `review.minSeverity`, which is a different mechanism over a different input.

## §6 — All four kinds, one contract

Step (g) already branches four ways (`code` / `artifact` / `brainstorm` / `prd`). The fix-target contract sits
**above** that branch and applies uniformly. What varies per kind is only the artifact surface the evaluation
reads alongside the frozen finding set:

| kind | evaluation reads | fix surface | never |
|---|---|---|---|
| `code` | change artifacts + the cited source locations | source files | `/ptp:apply` |
| `artifact` | `proposal.md` / `design.md` / `tasks.md` / `specs/**` | those artifacts | regenerate via `/ptp:plan` |
| `brainstorm` | `brainstorm.md` | `brainstorm.md` | regenerate via `/ptp:brainstorm` |
| `prd` | `openspec/changes/<id>/prd.md` | that PRD file | regenerate via `/ptp:prd` |

**Every "never" survives dispatch.** A dispatched fix run is bound by the same prohibitions as an inline one
— re-targeting changes *who performs the edit*, never *what an edit is permitted to be*. The dispatched run's
prompt carries them explicitly, because a fresh main run does not inherit the loop's hard rules by osmosis.

**Verification stays with the loop.** Step (h) runs in the loop's own context after step (g) returns,
whichever mode was used. The dispatched run performs edits and reports; it does not decide convergence. This
keeps the loop the single owner of the exit check and of the terminal states, and keeps the marker-writing
path untouched.

## §7 — The fifteen call sites, partitioned

The set is *every* command that drives `ptp-review-loop` or runs an equivalent freeze-then-fix pass, plus
every review command whose contract is that review never fixes. It is **not** limited to the `review-*`
filename prefix: the `codex-*` reviewers are the same machinery under a different reviewer, and
`openspec/specs/run-at-model/spec.md` already classes `/ptp:codex-review-loop` and
`/ptp:codex-review-plan-loop` as **write-capable** *(apply inline fixes)* alongside their Superpowers twins.

| Call site | Fixes? | This slice's edit |
|---|---|---|
| `/ptp:review-fix` | yes (single pass, already outer-dispatched) | **`dispatched`.** Step 2's target becomes the evaluated `fixTarget`; everything else unchanged |
| `/ptp:review-loop` | yes (loop, wrapped) | **`inline`.** One referencing sentence |
| `/ptp:review-full` | yes (loop ×2, wrapped) | **`inline`.** One referencing sentence; both phases |
| `/ptp:review-plan-loop` | yes (loop, wrapped) | **`inline`.** One referencing sentence |
| `/ptp:review-plan-full` | yes (loop ×2, wrapped) | **`inline`.** One referencing sentence; both phases |
| `/ptp:review-brainstorm-full` | yes (loop ×2, wrapped) | **`inline`.** One referencing sentence; both phases |
| `/ptp:review-prd-full` | yes (loop ×2, wrapped) | **`inline`.** One referencing sentence; both phases |
| `/ptp:codex-review-loop` | yes (loop, wrapped) | **`inline`.** One referencing sentence |
| `/ptp:codex-review-plan-loop` | yes (loop, wrapped) | **`inline`.** One referencing sentence |
| `/ptp:codex-review-prd-loop` | yes (loop per epic, wrapped) | **`inline`.** One referencing sentence |
| `/ptp:review` | **no** — read-only | **Documented no-op.** No fix dispatch; `opus.high` review target unchanged |
| `/ptp:review-plan` | **no** — read-only | **Documented no-op.** No fix dispatch; `opus.high` review target unchanged |
| `/ptp:codex-review` | **no** — read-only | **Documented no-op.** No fix dispatch; `opus.high` review target unchanged |
| `/ptp:codex-review-plan` | **no** — read-only | **Documented no-op.** No fix dispatch; `opus.high` review target unchanged |
| `/ptp:codex-review-uncommitted` | **no** — read-only | **Documented no-op.** No fix dispatch; `opus.high` review target unchanged |

**Why the three `codex-*-loop` callers are `inline` and not something else.** Each has exactly the shape the
`inline` mode exists for: the outer session runs its preconditions, invokes `ptp-run-at-model` at
`opus.high`, and the spawned subagent then drives `ptp-review-loop` — so the one Agent-nesting level is
already spent by the time step (g) runs. Their reviewer being Codex changes only the **review** pass (a
`codex exec` shell-out, which per `ptp-run-at-model` § *Shell-out, not Agent nesting* costs no nesting
level); the **fix** pass is ordinary inline editing by the wrapping agent, identical to the Superpowers
loops. They would resolve to `inline` by the default even if left silent — the declaration is written down
so that the safety is a decision rather than an accident.

**Reference, never restate.** Each fixing command gets **one sentence** pointing at `ptp-review-loop`'s
fix-target section — the identical delegation posture these files already take toward `review.minSeverity`
("The threshold, its resolution, and the partition rule live in `ptp-review-loop` — this command does not
restate them"). Ten copies of a contract is ten places for it to drift.

**Why the five no-ops are written down.** The five read-only reviewers carry a hard rule that review never
fixes. An unrecorded omission reads as an oversight and invites a later reader to "finish the job" by
wiring a fix dispatch into a command whose entire contract forbids fixing. One recorded sentence prevents it.

## §8 — What must not change

- The review pass's own target. `opus.high` for the review family, or the caller's resolved `model:`
  override where one is supported. Only the fix work is re-evaluated.
- The step lettering `(a)`–`(i)`. The `review.minSeverity` requirement already in force states that "the
  existing lettering of the per-iteration steps SHALL be preserved so that in-skill cross-references to a
  step by letter continue to name the same step." Sub-numbering `(g)` into `(g1)`/`(g2)` follows the existing
  `(c1)`/`(c2)` precedent and preserves the letter.
- Convergence semantics: the iteration cap, the `MIN_SEVERITY` partition, rejection carry-over, stable keys,
  the manual-check/tests-required filter.
- The review-convergence marker: schema, fields, per-kind file naming, location, atomic
  write-temp-then-rename protocol, and the `deferMarker` contract. `fixTarget` is **not** a marker field —
  the marker records review convergence, not how the fixes were executed.
- The machine `terminalState` enum (`BOTH_PHASES_DONE`, `PHASE1_CAP`, `PHASE2_CAP`) that
  `workflows/ptp-full-apply.js` consumes.
- `workflows/ptp-full-apply.js` itself, and every other `.js` file. This slice is prose-only.

## §9 — Forbidden moves

1. **Never add an unconditional `ptp-run-at-model` invocation inside step (g).** Nine of the fifteen call
   sites run the loop inside a main run; an unconditional inner spawn throws for all nine. The dispatch is
   gated on `fixDispatch`, always.
2. **Never let `fixDispatch` default to `dispatched`.** The default is the mode that cannot throw.
3. **Never suppress the divergence note** under `inline` when the evaluated model differs from the running
   one. Silence here would misrepresent the run.
4. **Never re-target the review pass.** Not "while we're here", not as an optimization.
5. **Never restate `0049_01`'s evaluation rubric, inputs, or mode name** in this slice's files. Reference it.
6. **Never add a config key.** `fixTarget` is evaluated, not configured; `fixDispatch` is a caller-supplied
   loop input, not a setting.
7. **Never renumber the per-iteration steps.**
8. **Never make a failed evaluation fatal.** It falls back to `opus.high`, noted.
