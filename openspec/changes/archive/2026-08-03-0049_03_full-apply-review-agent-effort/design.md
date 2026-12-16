# Design — `0049_03_full-apply-review-agent-effort`

Authoritative for this slice. Where `tasks.md` and this file disagree, this file wins; where this file
and the spec deltas under `specs/` disagree, the deltas win.

---

## §0. The substrate, stated once

`workflows/ptp-full-apply.js` runs inside a sandbox that injects exactly three things: `agent()`,
`log()`, and `args`. The script says so itself (lines 30-39): *"There is no file-system access, no
module loader, no way to launch an external command, and no host-runtime globals."* Three consequences
bind every decision below:

1. **The script cannot evaluate anything.** It cannot read `effort.md`, cannot invoke `/ptp:effort`,
   cannot shell out. Everything it knows arrives in `args`; everything it learns arrives as an
   `agent()` return value.
2. **`model` is set at spawn and is immutable thereafter.** `agent(prompt, { model })`. A running agent
   cannot change it, and `agents/ptp-review.md`'s frontmatter (`tools: Read, Edit, Bash, Glob, Grep,
   Skill`) grants no `Agent` tool, so it cannot delegate to a differently-modelled helper either.
3. **`effort` is not a parameter at all.** The script's own comment at lines 10-11: *"the Workflow
   `agent()` API has no effort parameter; this is how effort is honored"* — via the prompt string
   `effortDirective()` builds. A running agent may therefore re-calibrate its own effort at will.

So a `{model}.{effort}` fix target has its two halves consumed in two different places, by two
different actors, at two different times. Every alternative that ignores this (see `proposal.md`
*Alternatives*) either drops a dial or relocates the review loop.

---

## §1. The three moving parts

### 1a. Seed — the spawn target becomes an arg

`stories` entries grow two optional fields. The full shape becomes:

```
stories = [{ id, model, effort, reviewModel, reviewEffort }, …]
```

`fast` and `telemetry` stay **top-level**, exactly as `fast-mode` requires; neither becomes per-story.

**Producer (outer session).** Every place that builds `stories` — `commands/full-apply.md` step 2,
`commands/full.md` step 3, `skills/ptp-full/SKILL.md` Phase B, and the documented snippet in
`skills/ptp-full-apply/SKILL.md` — derives the two new fields from the `effort.md` pair it already
parsed, by this table:

| story `effort.md` line 1 | `model` | `effort` | `reviewModel` | `reviewEffort` |
| --- | --- | --- | --- | --- |
| `haiku.low` | `haiku` | `low` | `sonnet` | `high` |
| `sonnet.medium` | `sonnet` | `medium` | `sonnet` | `high` |
| `sonnet.xhigh` | `sonnet` | `xhigh` | `sonnet` | `xhigh` |
| `opus.medium` | `opus` | `medium` | `opus` | `high` |
| `opus.xhigh` | `opus` | `xhigh` | `opus` | `xhigh` |
| missing / unparseable | `opus` | `high` | `opus` | `high` |

The rule in one line: **`reviewModel` = the story's model floored at `sonnet`; `reviewEffort` = the
story's effort floored at `high`.** Rationale is in `brainstorm.md` §4; the two floors exist so that
(a) `haiku` never performs finding confirmation, and (b) review rigor never drops below today's `high`.

**Consumer (script).** Immediately below the existing `eff` / `mdl` lines:

```js
const REVIEW_MODELS  = ['haiku', 'sonnet', 'opus']
const REVIEW_EFFORTS = ['low', 'medium', 'high', 'xhigh']
const revMdl = REVIEW_MODELS.indexOf(s.reviewModel)  >= 0 ? s.reviewModel  : 'opus'
const revEff = REVIEW_EFFORTS.indexOf(s.reviewEffort) >= 0 ? s.reviewEffort : 'high'
```

Strict membership, not truthiness: an absent, `null`, misspelled, or non-string value falls back to
`opus` / `high` — **the pre-change constants** — so any launch that omits the fields (a resume, a
hand-built launch, a caller that predates this change) spawns at the **same model** and renders the
**same effort level** as today.

**What "as today" does and does not claim.** It is a claim about the two resolved dials, not a
byte-identity claim about the prompt. The review prompt string changes for **every** run of this slice,
omitted fields or not: the effort clause is re-rendered through `effortDirective()` (so `high` now
carries its directive text), and a `You are running at model \`<revMdl>\`.` line is added because §1c's
comparison is impossible without it. The agent's fix work is also newly sized by evaluation rather than
fixed at `high`. So the compatibility guarantee is precisely: **same spawn model, same effort level, no
escalation** — never "the same bytes" and never "the same fix behavior". The one place this distinction
is load-bearing is the `telemetry` capability's byte-identity clause, which is why §3 re-scopes it. The
per-story `log(...)` line records the review target alongside the apply target it already records; when
a fallback fired because a *supplied* value was unrecognized, the log says so.

**Prompt.** The literal line

```js
`Work at **high** effort. Fix only confirmed findings inline. Do NOT commit. Do NOT archive.`,
```

becomes

```js
`Work at **${revEff}** effort: ${effortDirective(revEff)} Fix only confirmed findings inline. Do NOT commit. Do NOT archive.`,
```

reusing the **existing** `effortDirective()` helper rather than adding a second effort vocabulary — the
apply prompt already renders its effort exactly this way (line 126), and the point of this slice is
that the two agents stop being asymmetric. No new helper is introduced.

> **Note on `fast-mode`'s byte-identity clause.** That capability requires an absent `fast` to produce
> "prompts byte-identical to those produced before this capability". That obligation is about the
> *fast-mode note's* presence, not a freeze on the prompt string for all time. This slice changes the
> review prompt's effort clause for every run and does not reintroduce a note; the clause is reworded
> in the `fast-mode` delta so the scoping is unambiguous rather than inferred.

**Spawn.**

```js
const review = await agent(reviewPrompt, { agentType: 'ptp:ptp-review', model: revMdl, phase: 'Review', label: reviewLabel, schema: REVIEW_SCHEMA })
```

### 1b. Evaluate — inside the review agent

`agents/ptp-review.md` changes in five places.

1. **Line 9.** *"Always work at **high** effort."* → *"Work at the effort named in your prompt for your
   review and confirmation work; your **fix** work runs at a separately evaluated effort — see
   *Fix-target evaluation*."*
2. **The fast-mode paragraph (line 16).** *"you still always work at **high** effort"* → *"it changes
   neither the effort named in your prompt nor the separately evaluated fix effort"*.
3. **New section — *Fix-target evaluation*** (placed after *Preconditions*, before *Phase 1*, because
   both phases obey it):

   > At each phase, once an iteration's **in-scope** finding set is frozen — after the two-part Filter,
   > after Confirm, and **before the first edit** — invoke `/ptp:effort` in the **fix mode** defined by
   > `0049_01_fix-effort-evaluation`. Its full invocation contract is
   > `/ptp:effort <change-selector> mode:fix` — **both** the selector and the mode token are required —
   > and you reach it through your `Skill` tool as `ptp:effort`, passing the id of the change you are
   > reviewing (which your prompt names) as the selector. That is how a plugin command is reachable
   > from an agent; `0049_01`'s "command-only, no skill file" means no `skills/ptp-effort/SKILL.md`, not
   > that the mode is un-invocable. Task 0 confirms this surface against `0049_01`'s shipped text before
   > any of this wording is finalized. Invoke it over that frozen finding set plus the change's
   > `proposal.md`,
   > `design.md`, `tasks.md`, and spec deltas. It returns `{model}.{effort}` in the same lowercase
   > dot-joined vocabulary `effort.md` uses. Adopt the **effort** half as your deliberation calibration
   > for that iteration's fix work. Re-evaluate on any later iteration whose in-scope finding set
   > differs from the one you last evaluated; an unchanged set may reuse the last result.
   >
   > Phase 2 evaluates independently of Phase 1 — the finding sets are independent (Phase 1's rejections
   > and its below-threshold bucket already do not carry over), so its fix target is its own.
   >
   > **No fix work to size.** `0049_01` defines an absent or empty frozen set as yielding **no
   > recommendation**, explicitly **not** an error. An iteration whose in-scope set is empty is the
   > loop's own exit condition, so there is no fix work to size: make no edit on that account, keep your
   > spawned model and effort, omit **both** `fixTarget` and `fixTargetHonored`, do not escalate, and
   > proceed to your normal terminal state. Do **not** route this through the degradation clause below
   > and do **not** record it as a failure or a fallback — it is the ordinary converged case.
   >
   > **Degradation.** If the fix mode is unavailable, errors, or returns a value that is neither a
   > parseable `{model}.{effort}` in the closed vocabularies nor that defined no-recommendation result,
   > keep the model and effort you were spawned with,
   > set `fixTargetHonored: false`, omit `fixTarget`, and record the reason in `notes`. Never crash,
   > never STOP, never let this block convergence — the same posture `MAX_ITERATIONS`, `MIN_SEVERITY`,
   > `codex.mode`, and `effort.md` resolution already take.
4. **New subsection — *Model dispatch*** (§1c below, stated in the agent's own words).
5. **Return value.** Two new fields and one new enum member (§2).

### 1c. Dispatch — the model half, across the one boundary that exists

Compare the fix target's model against the model the agent is running on, over the ladder
`haiku < sonnet < opus`:

| comparison | agent behavior |
| --- | --- |
| target model **≤** running model | Fix inline as today. Set **both** `fixTargetHonored: true` **and** `fixTarget` = the pair acted on (it is not escalation-only — it is how an honored run's target is auditable). On re-evaluation within a run, `fixTarget` holds the **most recent** target acted on and earlier ones go in `notes`. If strictly lower, note the over-provision in `notes` — running fix work on a more capable model than needed is a cost observation, never a correctness problem, and this slice does **not** de-escalate for it. |
| target model **>** running model | **Make no edit for that finding set.** Return `terminalState: "FIX_TARGET_ESCALATION"`, `fixTarget: "<model>.<effort>"`, `fixTargetHonored: false`, and a `notes` line naming the phase, the running model, and the target. |

The agent's own model is knowable to it only from its prompt, so the review prompt states it
explicitly: *"You are running at model `<revMdl>`."* This is the only way the comparison can be made
inside the agent, and it must not be inferred.

**Script side.** After the review `agent()` returns:

- `terminalState === 'FIX_TARGET_ESCALATION'` **and** the run was not already escalated **and**
  `fixTarget` parses to a model strictly above `revMdl` on the ladder → re-spawn **once**:
  `agent(escalatedPrompt, { agentType: 'ptp:ptp-review', model: <target model>, phase: 'Review', label: 'review:<id>#esc', schema: REVIEW_SCHEMA })`. The escalated prompt is the ordinary review
  prompt with the target's model/effort substituted, plus one line: *"This is the escalated fix run for
  this story. Run the whole protocol from a fresh review pass at this model. You MUST NOT return
  `FIX_TARGET_ESCALATION`; if your fix-target evaluation names a still-more-capable model, note it and
  fix at this model anyway."*
- The **escalated run's** `terminalState` is the value the convergence gate reads. The first run's
  result is retained in the story record for reporting (see §3).
- `terminalState === 'FIX_TARGET_ESCALATION'` from a run that **was** escalated, or with an absent /
  unparseable / non-escalating `fixTarget`, or from a run already at `opus` (the ceiling, where the
  state is unreachable by construction) → **contract violation**: do not re-spawn; halt the story with
  `reason: 'review requested a fix-target escalation that cannot be honored (…)'`.

**Why one re-spawn and not a loop.** The ladder has three rungs and the seed floor is `sonnet`, so at
most one strict ascent is possible before hitting `opus`. A second escalation is therefore not a case
to service but evidence that the contract was violated, and treating it as a halt keeps the script free
of any loop it owns.

**Why escalation is dormant for `opus.*` stories, and why that is correct.** Their `reviewModel` is
`opus`, the ceiling; no target can outrank it; the state is unreachable. The escalation path is a
**safety valve that makes the sub-`opus` seed safe to use**, not a feature every run exercises. Its
value is that it lets a `sonnet` story review at `sonnet` without risking that a genuinely hard fix is
attempted by an inadequate model.

---

## §2. Schema and gate

`REVIEW_SCHEMA` in `workflows/ptp-full-apply.js`:

- `terminalState` enum gains `"FIX_TARGET_ESCALATION"`. The three existing values keep their exact
  meanings; `BOTH_PHASES_DONE` remains the sole gate-success value.
- `fixTarget` — optional `string`. Reporting and dispatch input; not a gate key.
- `fixTargetHonored` — optional `boolean`. Reporting only.
- `superpowersFixes`, `codexFixes`, `openFindings`, `minSeverity`, `notes` are **unchanged**, as is
  `required: ['terminalState']` and the whole of `APPLY_SCHEMA`.

**Gate, restated:** a story converges iff the terminal review result (the escalated run's, when one
ran; otherwise the first's) is `BOTH_PHASES_DONE`. `FIX_TARGET_ESCALATION` is **never** gate-success —
it is consumed by the script before the gate, and any path that leaks it to the gate halts. The
`{ results, halted, total }` return shape is unchanged.

`agents/ptp-review.md`'s *Return value* section documents the same three additions, states that
`FIX_TARGET_ESCALATION` may be returned **only** before any edit has been made for the triggering
finding set, and states that an escalated run may not return it at all.

---

## §3. Telemetry

Per the `telemetry` capability, `timings` carries *"one per `agent()` call in call order"*. An
escalated story therefore carries **three** entries — `apply:<id>`, `review:<id>`, `review:<id>#esc` —
and a non-escalated story carries the two it carries today. This is the existing rule applied, not a
new one — but it does **not** follow that `openspec/specs/telemetry/spec.md` needs no delta, and this
slice ships one (`specs/telemetry/spec.md`). Two things in that capability are written for a
**two-call** story and would normatively contradict this slice if left alone:

- Its scenario *The workflow returns timings and writes nothing* asserts *"a `timings` array of two
  entries"* for a story whose apply and review agents complete. An escalated story completes those
  agents and carries three. Shipping both capabilities unchanged would leave `openspec/specs/`
  asserting two **and** three for the same story. The delta **narrows** that scenario to the two-call
  story it actually describes and adds a companion three-call scenario; it does not delete it.
- Its supporting prose — *"the apply agent and the review agent alike"*, *"a story that ran two agents
  surfaces two windows"* — is widened to *every* review agent and to the three-call case. The
  **governing** rule it supports (*"one per `agent()` call in call order"*) is quoted and left exactly
  as it stands, because the escalated spawn already obeys it.

A **second, independent** reason forces the same delta: that requirement's telemetry-off clause and its
*Telemetry off leaves the workflow byte-identical* scenario assert that the workflow's *"prompts"* /
*"both agent prompts"* are *"byte-identical to their pre-change form"*. This slice rewrites the review
prompt's effort clause and adds a running-model line **for every run, telemetry on or off**, so that
clause is re-scoped to what it actually means — telemetry contributes nothing when off — exactly as the
`fast-mode` delta re-scopes its own byte-identity clause (§1a) for exactly the same reason. Without this,
a correct implementation of this slice would read as a telemetry violation.

The escalated spawn adds no new helper, no ledger field, and no CSV column, so nothing else in that
capability moves.

The escalated spawn mints its own `run_id` via the existing `mintRunId(label, tStart)` and injects it
via the existing `telemetryNote(runId)` — no new telemetry helper, no new record field, and the whole
escalation path stays behind the existing `telemetry` boolean exactly as the other two spawns do.

The story record for an escalated story keeps `review` = the **escalated** run's result (what the gate
read) and adds `reviewEscalatedFrom` = the first run's result, so the terminal report can show both
without the gate ever reading two values.

---

## §4. Fast mode — why two of its requirements must move

`openspec/specs/fast-mode/spec.md` encodes the hardcode this slice removes as a normative premise in
two requirements, and fixes the `stories` shape in a third.

1. ***The fast-mode preflight runs once per requested invocation in the full family.*** Its
   **Target model** bullet argues the non-opus-target no-op never fires because *"the workflow's review
   agent is always spawned at `model: 'opus'`"*, and a scenario asserts an all-`sonnet` story set still
   reads settings. Both stop being true.

   **Resolution.** Re-base the pin from the hardcode onto the **union of the resolved spawn targets**
   for the invocation:
   - `/ptp:full` — the union always contains the plan phase's `opus.high`, so the no-op still never
     fires and its announced outcome is **unchanged**.
   - `/ptp:full-apply` — the union is the resolved apply targets plus the resolved review targets. If
     any is `opus`, unchanged; if none is (an all-`sonnet`/`haiku` story set), the non-opus no-op
     **does** fire. The existing scenario inverts, deliberately: an invocation that will spawn no Opus
     agent is exactly what that no-op exists to announce.
   - `/ptp:full-plan` — untouched; it launches no workflow and every stage it runs targets `opus.high`.
     Its `main=codex` no-op rule is unchanged.

2. ***The workflow adds an Opus-only informational fast-mode note to its agent prompts.*** Its review
   bullet says the note is appended *"whenever the posture is on, since that agent is always spawned at
   `model: 'opus'`"*.

   **Resolution.** Collapse to **one** condition covering both prompts: append the note iff the posture
   is on **and that agent's resolved model is `opus`**. The apply-side special case is not removed —
   it becomes the general rule — and the requirement gets shorter, not longer. `agents/ptp-review.md`
   accordingly documents that it may receive the note only when it is running on `opus`.

3. ***The ptp-full-apply workflow receives fast as a top-level arg with an absent-means-off default.***
   It states the `stories` entry shape SHALL be unchanged. That sentence is re-pointed at the new
   shape while **keeping its actual obligation intact**: `fast` is still never per-story, and the
   absent-`fast` byte-identity clause is scoped explicitly to the fast-mode note.

No other `fast-mode` requirement is touched, and no scenario is removed except the one that is
inverted, which is replaced by its corrected counterpart.

---

## §5. What each file gets — the complete edit inventory

| file | edit |
| --- | --- |
| `workflows/ptp-full-apply.js` | §1a seed read + validation, §1a prompt line, §1a spawn model, running-model line in the prompt, §1c escalation re-spawn + contract-violation halt, §2 schema, §3 third timing entry + `reviewEscalatedFrom` |
| `agents/ptp-review.md` | §1b five edits (line 9, fast paragraph, new *Fix-target evaluation* section, *Model dispatch*, *Return value*) |
| `commands/full-apply.md` | line 6 advertising, line 8 parenthetical, step 2 seed derivation, step 4 snippet, line 34 preflight-input pin (§4.1), hard-rules bullet on the escalation |
| `commands/full.md` | line 29 preflight-input pin (§4.1 — outcome unchanged, justification re-based), step 3 `stories` build + snippet, line 65 *Model/effort posture* |
| `commands/full-plan.md` | **one clarifying sentence only** in *Model/effort posture*: its `opus.high` claims are plan-phase targets and say nothing about code-review targets, which are `/ptp:full-apply`'s. No behavioral change — audited and deliberate. |
| `skills/ptp-full-apply/SKILL.md` | frontmatter description, §*Command → workflow handoff* (both snippets + the prose after them), §*Sequencing / gate*, line 141 resume note, terminal-report note for an escalated story, hard-rules bullet |
| `skills/ptp-full/SKILL.md` | line 27 posture paragraph ("reviews at `opus.high`"), line 62 Phase-B `stories` build, the launch snippet, **and the prose sentence immediately after it** — the one reading "then `agentType:'ptp:ptp-review'` at `opus`", which is this file's actual advertising of the removed hardcode and must be restated as the resolved review target |
| `README.md` | line 763 *"review always runs at `opus.high`"* |
| `specs/full-apply-review-target/spec.md` | new capability (ADDED) |
| `specs/fast-mode/spec.md` | three MODIFIED requirements (§4) |
| `specs/telemetry/spec.md` | one MODIFIED requirement (§3) — two-call scenario narrowed + three-call companion added; byte-identity clause re-scoped to telemetry's own footprint |

---

## §6. Accepted trade-off, stated plainly

Seeding the review model from `effort.md` means a `sonnet.*` story is now **reviewed** by `sonnet`
rather than `opus`. The escalation valve fires on *fix* difficulty, so a finding a `sonnet` reviewer
never forms is never escalated — this slice therefore does trade some review sensitivity on cheap
stories for consistency and cost.

It is accepted for three reasons: `effort.md` is the repo's own considered statement of how hard the
change is, and applying it to one agent but not the adjacent one was never a judgment, only an
omission; the `sonnet` floor keeps `haiku` out of confirmation entirely; and the Phase-2 Codex reviewer
(when `codex.mode` permits) is a second, independent reviewer whose model comes from `codex.model`, not
from this seed, so a cheap Phase 1 does not leave the story single-reviewed.

An operator who disagrees has a direct lever: raising the story's `effort.md` model raises the review
model with it.

---

## §7. Forbidden moves

- **Do not** relocate any part of the two-phase review loop into `workflows/ptp-full-apply.js`. The
  script owns exactly one new decision — whether to re-spawn once — and nothing else.
- **Do not** add a second effort vocabulary or a second `effortDirective`-like helper.
- **Do not** make the escalation a loop, add a retry budget, or de-escalate to a cheaper model
  mid-story.
- **Do not** make `FIX_TARGET_ESCALATION` gate-success, and do not add it to any list of green states.
- **Do not** add `fast` (or `telemetry`) to a story entry; both stay top-level.
- **Do not** change `APPLY_SCHEMA`, the apply prompt, `agents/ptp-apply.md`, or the `{ results, halted,
  total }` return shape.
- **Do not** touch the review protocol itself: the caps, the floor, the carry-over list, the
  manual-check drop, the severity partition, the below-threshold reporting obligation.
- **Do not** edit `openspec/specs/**` — `/ptp:archive` writes those from this change's deltas.
- **Do not** define, restate, or second-guess `0049_01`'s fix-mode rubric; consume it by reference.
- **Do not** commit.
