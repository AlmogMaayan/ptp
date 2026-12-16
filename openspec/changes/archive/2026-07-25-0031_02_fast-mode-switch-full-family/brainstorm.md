# Brainstorm — 0031_02_fast-mode-switch-full-family

Autonomous brainstorm (run from `/ptp:plan-multiple` → `/ptp:plan`; no clarifying questions were asked —
assumptions documented below).

## Request

Slice 2 of 2 in epic `0031`. Slice `0031_01` defines the `fast:on` / `fast:off` switch and wires it through
`skills/ptp-run-at-model/SKILL.md`, the spawn surface used by nearly every opus-spawning ptp command. But
the `full` family deliberately does **not** use that skill: `/ptp:full` and `/ptp:full-apply` run their opus
agents through the workflow script `workflows/ptp-full-apply.js`, whose `agent()` calls spawn
`ptp:ptp-apply` (at the story's `effort.md` model) and `ptp:ptp-review` (hardcoded `model: 'opus'`). Without
this slice, the user's stated headline case — `/ptp:full fast:on` — would parse nowhere and be silently
swallowed.

## Context loaded

- `workflows/ptp-full-apply.js` — 111 lines. `parsedArgs` is `args` object-or-JSON-string;
  `stories = parsedArgs.stories`; per story it computes `eff = s.effort || 'high'` and
  `mdl = s.model || 'opus'`, logs one line, spawns the apply agent with `model: mdl` and an
  `effortDirective(eff)` line in the prompt, then spawns the review agent with `model: 'opus'`. Two
  schemas (`APPLY_SCHEMA`, `REVIEW_SCHEMA`) are the agents' return contracts; the workflow gates on
  `apply.stageReached === 'completed'` and `review.terminalState === 'BOTH_PHASES_DONE'`.
- `commands/full-apply.md` — thin wrapper: resolve selector → read each `effort.md` → build `stories` →
  cache-heal → `Workflow({ name: 'ptp:ptp-full-apply', args: { stories } })` → three-bucket report.
- `commands/full.md` + `skills/ptp-full/SKILL.md` — plan phase (`plan-multiple` → per-slice
  `review-plan-full`) → plan-convergence gate → apply phase (the same workflow launch with captured ids).
- `commands/full-plan.md` — read-only planning half; delegates to `/ptp:plan-multiple` and
  `/ptp:review-plan-full`, both of which route through `ptp-run-at-model`.
- `agents/ptp-apply.md`, `agents/ptp-review.md` — the two workflow agent definitions; each has an
  `## Effort` section explaining that the prompt names the effort level and that it is "the only effort
  signal you get".
- `commands/prd-full.md` + `skills/ptp-prd-full/SKILL.md` — the in-repo precedent for a
  command-parses / skill-consumes-resolved-value handoff (`target`), which this slice mirrors for `fast`.
- Slice `0031_01`'s artifacts in `openspec/changes/0031_01_fast-mode-switch-contract/` — the contract this
  slice consumes.

## Key constraints

1. **The grammar is already single-sourced** in `ptp-run-at-model`. This slice must *reference* it, never
   restate it — the same rule the `model:` token rollout followed across `0028_01` / `0030_01` / `0030_02`.
2. **File I/O is impossible inside a workflow script.** So the preflight (which reads settings files) must
   run in the command's outer session, exactly like `effort.md` reading already does.
3. **The workflow spawns per story**, but fast mode is a property of the *session*, so a per-story fast flag
   would be meaningless — and a per-story announcement would spam a 6-slice epic with six advisories.
4. **The apply agent's model varies per story** (`effort.md` line 1 may say `sonnet.high`), while the review
   agent is always `opus`. Fast mode is Opus-only, so the note's condition differs per agent.
5. **The agent JSON schemas are load-bearing for the workflow's gates.** Adding a field would risk the
   gate logic and the three-bucket report — so the schemas must not change.

## Options considered

### Option A — Per-story `fast` inside each `stories[]` entry

Add `fast` to every `{ id, model, effort }` entry.

- Pro: no new top-level arg shape.
- Con: **models the wrong thing.** Fast mode is one session-level posture per invocation, not a per-story
  attribute; nothing in the flow can ever set it differently per story. It would also invite a future reader
  to believe per-story variation is supported.
- Verdict: **rejected.**

### Option B — Top-level `args.fast` boolean + per-agent note condition (**recommended**)

Commands parse-and-strip the token, run the preflight **once**, then launch
`Workflow({ name: 'ptp:ptp-full-apply', args: { stories, fast } })`. The script reads
`const fast = (parsedArgs && parsedArgs.fast) === true` (absent → `false`, so an old-shaped launch behaves
byte-identically), adds a `fastNote()` helper beside `effortDirective()`, and appends the note to the apply
prompt only when `fast && mdl === 'opus'` and to the review prompt whenever `fast` (that agent is always
opus). Agent definitions document the note as informational; schemas unchanged.

- Pro: models the posture at the right granularity; one announcement per invocation; backwards compatible;
  mirrors the existing `effortDirective` shape so the script stays readable; honest (a sonnet apply agent
  correctly gets no fast note).
- Con: one more top-level arg to keep in sync between the two launch sites (`commands/full-apply.md` and the
  `ptp-full` apply phase) — mitigated by documenting it in `skills/ptp-full-apply/SKILL.md`, the one place
  both launch paths already defer to.
- Verdict: **recommended.**

### Option C — Skip the workflow entirely; only make the commands parse and advise

Parse and strip the token in the three commands, print the preflight announcement, and stop there — never
thread anything into the workflow.

- Pro: smallest diff; no JS change; still tells the user how to make the session fast.
- Con: the spawned agents carry no record of the requested posture, so a transcript reader cannot tell why a
  run was expected to be fast, and the run log says nothing. Given the whole feature is a declaration +
  paper trail, dropping the paper trail on the family the user explicitly named (`/ptp:full fast:on`) hollows
  it out.
- Verdict: **rejected**, but it is the natural fallback if the JS change ever proves risky.

## Recommendation

**Option B.** It is the only option that models fast mode at its true granularity (per invocation), keeps
the workflow's existing arg shape and both agent schemas untouched, degrades to today's exact behavior when
`fast` is absent, and preserves the paper trail into the two agents the user cares about.

## Assumptions (documented, autonomous mode)

- **A1.** `/ptp:full-plan` needs the parse (so the token never leaks into the request text handed to
  `plan-multiple`, which would fold it into a derived change description or branch name) but needs no
  workflow threading — its sub-steps are `ptp-run-at-model` callers already covered by slice `0031_01`.
  It passes the **resolved boolean** down so nothing re-parses and no second advisory is printed.
- **A2.** The preflight runs **once per invocation**, in the outer session, and its announcement is emitted
  once — never per slice or per story.
- **A3.** The `fast:` parse slots in **after** the existing `codex.mode` guaranteed-abort precondition
  (which stays first, per `ptp-run-at-model`'s "a guaranteed abort must never spawn anything") and **before**
  selector/id resolution, the request-text handoff, branch-name derivation, and the branch guard — the same
  position `0030_01` / `0030_02` chose for the `model:` token.
- **A4.** Spec home: a **new `fast-mode` capability** for the full-family propagation requirements, since
  no capability spec covers the full family and slice `0031_01` put the token contract under `run-at-model`
  (a capability the full family explicitly does not use). Each requirement cross-references `run-at-model`
  for the grammar/preflight contract itself.
- **A5.** Agent JSON schemas (`APPLY_SCHEMA`, `REVIEW_SCHEMA`) stay unchanged; the agents may mention the
  requested posture in their existing free-text `notes` field.
- **A6.** Version bump `0.2.3` → `0.2.4` in both manifests, kept equal; if `0031_01` has not landed at apply
  time, bump the then-current value by one patch instead (the same hedge `0030_02`'s tasks used).
