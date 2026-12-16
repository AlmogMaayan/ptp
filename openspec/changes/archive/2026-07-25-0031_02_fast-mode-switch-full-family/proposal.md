# 0031_02_fast-mode-switch-full-family

> **Slice 2 of 2 in epic `0031`.** It **depends on slice `0031_01`**, which defines the `fast:on` /
> `fast:off` grammar, the two-stage detect-then-validate rule, the refusal contract, the strip-before-use
> ordering, the read-only fast-mode preflight and its four announced outcomes, the prompt paper-trail note,
> the generic caller obligation, and the never-enables hard rule — all single-sourced in
> `skills/ptp-run-at-model/SKILL.md`. This slice **references** that contract and **never restates the
> grammar**. `skills/ptp-run-at-model/SKILL.md` is **not** modified here.

## Why

`/ptp:full` and `/ptp:full-apply` run their opus agents through `workflows/ptp-full-apply.js`, which
deliberately does **not** use `ptp-run-at-model` — so after slice `0031_01` the switch would be recognized
almost everywhere *except* the exact command the request named (`/ptp:full fast:on`), and would be silently
swallowed there.

## What Changes

- `commands/full.md`, `commands/full-apply.md`, `commands/full-plan.md` each parse-and-strip a `fast:`
  candidate in the outer session as a precondition — after the `codex.mode` guaranteed-abort, before
  selector/id resolution, the request-text handoff, branch-name derivation, and the branch guard — and run
  the fast-mode preflight **exactly once per invocation** — but only when the candidate resolves to `fast:on`.
- `skills/ptp-full/SKILL.md` and `skills/ptp-full-apply/SKILL.md` gain a `fast` input (a resolved boolean,
  default `false`) that they **consume without re-parsing** and without re-running the preflight.
- The workflow launch gains a **top-level** `fast` arg: `Workflow({ name: 'ptp:ptp-full-apply', args: {
  stories, fast } })`, updated at **all four** places the snippet appears — `commands/full-apply.md` (step 4),
  `commands/full.md` (step 3), `skills/ptp-full/SKILL.md` (apply phase), and
  `skills/ptp-full-apply/SKILL.md`'s documented handoff. The `stories = [{ id, model, effort }, …]` shape is
  unchanged.
- `workflows/ptp-full-apply.js` reads `const fast = (parsedArgs && parsedArgs.fast) === true` (absent →
  `false`), gains a `fastNote()` helper beside `effortDirective()`, appends that one informational line to
  the **apply** prompt only when `fast && mdl === 'opus'` and to the **review** prompt whenever `fast`, and
  records the fast posture in its existing per-story `log(...)` line.
- `agents/ptp-apply.md` and `agents/ptp-review.md` document the optional fast-mode note as informational
  only (it never changes their effort calibration) and may surface it in their existing `notes` field.
  **Their JSON return schemas are unchanged** — `APPLY_SCHEMA` / `REVIEW_SCHEMA` gain no fields.
- `README.md`: the per-invocation-switches section written by `0031_01` loses its "not yet honored by
  `/ptp:full` / `/ptp:full-apply`" caveat; one new version-history row for `0.2.4` tagged `(0031_02)`.
- `.claude-plugin/plugin.json` + `.claude-plugin/marketplace.json` bump `0.2.3` → `0.2.4` (kept equal) —
  `0.2.3` being the value `0031_01` leaves behind. Because that dependency **reserves** `0.2.3`, this slice
  takes `0.2.4` unconditionally: if the manifests do not read `0.2.3` at apply time, apply `0031_01` first
  rather than re-deriving a version here.
- Not breaking: an invocation with no `fast:` candidate, and a workflow launched without the `fast` arg,
  behave byte-identically to today.

## Context

The `full` family is the one part of ptp that does not spawn its opus agents through
`skills/ptp-run-at-model/SKILL.md`. That skill says so explicitly ("The `full`/`full-plan`/`full-apply`
family does **not** use this skill"), and `workflows/ptp-full-apply.js` is why: the workflow script owns the
per-story loop, spawning `agentType: 'ptp:ptp-apply'` at the story's `effort.md` model with
`effortDirective(eff)` injected into the prompt, then `agentType: 'ptp:ptp-review'` at a hardcoded
`model: 'opus'`, gating on `apply.stageReached` and `review.terminalState`.

Everything the workflow knows arrives through `args`, because **file I/O is impossible inside a workflow
script** — which is precisely why `commands/full-apply.md` already reads each story's `effort.md` in the
outer session and passes `stories = [{ id, model, effort }, …]` at launch. The same constraint applies to a
fast-mode preflight: it reads settings files, so it must run in the outer session, once, before launch.

`commands/full-plan.md` is a different shape again — read-only planning that delegates to
`/ptp:plan-multiple` and `/ptp:review-plan-full`, both of which *are* `ptp-run-at-model` callers already
covered by slice `0031_01`. What it still needs is the **parse**: its `$ARGUMENTS` is a free-text request
handed to `plan-multiple`, so an unstripped `fast:on` would be folded into a derived change description or a
derived branch name — exactly the contamination `0031_01`'s strip-before-use ordering exists to prevent.

## Goals

- `/ptp:full fast:on`, `/ptp:full-apply fast:on <selector>`, and `/ptp:full-plan fast:on "<request>"` are
  each recognized, stripped before any downstream interpretation, and honored per the `0031_01` contract.
- An invalid or duplicated `fast:` candidate makes the command STOP in the outer session — before resolving
  a selector, cutting a branch, launching the workflow, or spawning an agent — reporting the offending
  candidate(s) and the two valid values.
- The fast-mode preflight runs **once per invocation that resolves `fast:on`** and its announcement is emitted
  **once**, no matter how many slices or stories the run processes. An absent candidate or `fast:off` runs no
  preflight and emits no announcement at all — the *parse* is unconditional, the *preflight* is not.
- The workflow's apply/review prompts carry the fast-mode note when fast is on, subject to the Opus-only
  condition: a story whose `effort.md` model is `sonnet`/`haiku` gets **no** note on its apply agent; the
  review agent (always `opus`) gets one.
- A workflow launched without a `fast` arg produces byte-identical prompts to today, and both agent JSON
  schemas are unchanged.
- The plan phase / plan-only flow **retains** the resolved posture in the outer session and hands its delegated
  sub-steps only **stripped** argument text, so nothing re-parses the token and no second advisory is printed.
  Nothing is threaded *into* `plan-multiple` / `review-plan-full`: those files are untouched, gain no `fast`
  input, and are not promised the informational note (see Non-goals). The boolean is threaded only where a real
  consumer exists — the two skills and the workflow.

## Non-goals

- **Does not** modify `skills/ptp-run-at-model/SKILL.md` or re-define the token's grammar, validation,
  refusal contract, or preflight anywhere — slice `0031_01` owns all of it.
- **Does not** add per-story fast control (no `fast` inside `stories[]` entries).
- **Does not** change `APPLY_SCHEMA` / `REVIEW_SCHEMA`, the workflow's convergence gates, the three-bucket
  terminal report, or the resume contract.
- **Does not** attempt to enable fast mode: no settings file is written and the session's fast mode is never
  toggled, per `0031_01`'s hard rule.
- **Does not** change how `effort.md` is read, how models are chosen, or the effort directives.
- **Does not** add a `fast` input contract to `commands/plan-multiple.md` or `commands/review-plan-full.md`.
  Those delegated sub-steps need no edit: the token is already stripped from the text they see (so they cannot
  re-parse it) and the preflight already lives in the outer session (so they cannot re-announce it). The
  handoff is a statement in the delegating step, not a new consumer contract.
- **Does not** promise the informational fast-mode note reaches those delegated sub-steps' own spawned
  subagents. Injecting it there is `0031_01`'s `run-at-model` surface; the note changes no model, no effort,
  and no behavior, so its absence on the plan-phase subagents is a bounded, documented limitation of this
  slice.
- **Does not** change what `ptp-branch-guard` does; only how each command file *describes* the guard's
  position, so "first step" no longer contradicts the two preconditions that precede it.
- **Does not** add a ptp config key or any persisted state.

## Alternatives considered

1. **Per-story `fast` inside each `stories[]` entry.** Effort: identical. Blast radius: small.
   Reversibility: easy. Rejected because it **models the wrong thing** — fast mode is one session-level
   posture per invocation and nothing in the flow could ever vary it per story, so the shape would
   advertise a capability that does not exist and invite future misuse.
2. **Commands parse and advise only; nothing threaded into the workflow.** Effort: smallest (no JS change).
   Risk: lowest. Rejected because the agents and the run log would carry no record of the requested posture,
   hollowing out a feature whose entire value is a validated declaration plus an honest paper trail — on the
   very command the request named. Retained as the fallback if the JS change ever proves risky.
3. **Chosen — top-level `args.fast` boolean with a per-agent Opus-only note condition.** Models the posture
   at its true granularity, one announcement per invocation, backwards compatible (absent → `false`), mirrors
   the existing `effortDirective` shape, and leaves both agent schemas untouched.

## Design

**Outer-session parse, one preflight.** Each of the three commands gains a precondition step, positioned
**after** the existing `codex.mode` guaranteed-abort (which must stay first — a guaranteed abort must never
spawn or launch anything) and **before** selector/id resolution, the request-text handoff to
`plan-multiple`, branch-name derivation, and the branch guard. It references `ptp-run-at-model`'s `fast:`
section for grammar and validation. Invalid → STOP in the outer session with the offending candidate(s) and
the two valid values. Valid → the token stripped (for **both** values) and a resolved boolean; and, **only when
that boolean is `true`**, the read-only preflight plus its single announcement emitted **once**. A valid
`fast:off` strips and resolves to `false` with no preflight and no announcement.

**Preflight inputs for a heterogeneous family.** `0031_01`'s outcome precedence keys on a single resolved
target model and on `roles.main`; neither is single-valued here. The family pins both: every invocation's
eligible work has at least one opus stage (the review agent is always `model: 'opus'`; the plan phase targets
`opus.high`), so the **non-opus no-op never fires** for any of the three commands and the settings read is
never skipped — even for an all-`sonnet` story set. This is a target *policy*, not a claim that every
invocation actually spawns an agent (a no-arg `/ptp:full-apply` stops for scope confirmation first); the point
is that the posture is never classified from the apply stories' models alone. And for `/ptp:full` and `/ptp:full-apply` the workflow
spawns the Claude `ptp:ptp-apply` / `ptp:ptp-review` agents regardless of `roles.main`, so the **`main=codex`
no-op never fires** there (a `roles.main=codex` setting still governs the plan-phase sub-steps' own main run,
per `ptp-run-at-model`). `/ptp:full-plan` is the one exception: it launches no workflow and delegates every
stage to `ptp-run-at-model` callers, so under `roles.main=codex` that command **does** announce the
`main=codex` no-op. Otherwise the announced outcome is **verified-on** or the **non-blocking advisory**.

**Resolved-boolean handoff** — mirroring `commands/prd-full.md` → `skills/ptp-prd-full/SKILL.md`, which
already passes a resolved `target` that the skill consumes without re-parsing:

- `commands/full.md` → `skills/ptp-full/SKILL.md`: new `fast` input (default `false`), passed to **both**
  phases.
- `commands/full-apply.md` → `skills/ptp-full-apply/SKILL.md`: new `fast` input (default `false`), carried
  into the workflow launch.
- `commands/full-plan.md`: has **no** workflow and **no** skill input to thread, so it keeps the resolved
  posture in its own outer session and hands `/ptp:plan-multiple` and `/ptp:review-plan-full` only stripped
  text. That is the whole mechanism: with the token gone and the preflight already run, they cannot re-parse
  and cannot re-announce — no duplicate advisories, and no new input contract on either file.

**Workflow contract.** The launch snippet is written out in **four** files and every one becomes
`Workflow({ name: 'ptp:ptp-full-apply', args: { stories, fast } })`: the two real launch paths
(`commands/full-apply.md` step 4 and `ptp-full`'s apply phase in `skills/ptp-full/SKILL.md`), the copy
`commands/full.md` restates as its step 3, and the documented handoff snippet in
`skills/ptp-full-apply/SKILL.md`. In `workflows/ptp-full-apply.js`:

- `const fast = (parsedArgs && parsedArgs.fast) === true` — anything else, including absent, is `false`.
- A `fastNote()` helper beside `effortDirective()` returning one informational line: fast mode was
  requested; it is a session-level Claude Code setting this run does not control; it changes neither the
  model nor the effort directive.
- Apply prompt: append the note **only when `fast && mdl === 'opus'`** (fast mode is Opus-only, and
  `mdl` comes from the story's `effort.md`).
- Review prompt: append the note whenever `fast` is true (that agent is always spawned at `model: 'opus'`).
- The existing per-story `log(...)` line records the fast posture so the run log shows it once per story
  without a second user-facing announcement.

**Agents.** `agents/ptp-apply.md` and `agents/ptp-review.md` each gain a short subsection next to their effort
statement — after `ptp-apply.md`'s `## Effort` section, and after `ptp-review.md`'s introductory
"Always work at **high** effort" line, since that file has no `## Effort` heading: the prompt MAY carry a fast-mode note; it is informational only; it does not change
the effort calibration; it MAY be surfaced in the existing free-text `notes` field. Schemas unchanged.

**Spec home.** No existing capability spec covers the full family, and `0031_01` placed the token contract
under `run-at-model` — a capability the full family explicitly does not use. This slice therefore adds a
**new `fast-mode` capability** holding the propagation requirements, each cross-referencing `run-at-model`
for the grammar/validation/preflight contract itself.

## Risks & edge cases

- **Launch snippets drifting.** The launch snippet appears **four** times — `commands/full-apply.md`,
  `commands/full.md`, `skills/ptp-full/SKILL.md`, and the documented handoff in
  `skills/ptp-full-apply/SKILL.md` — and two of them (`commands/full-apply.md`, `ptp-full`'s apply phase) are
  real launch paths; any one left unupdated would silently drop the note on that path or mis-document the
  shape. Mitigated by enumerating all four in the spec delta and by a verification task that greps for a
  remaining `args: { stories }`.
- **Old-shaped launch / resume.** A resume (`resumeFromRunId`) or a hand-built launch may omit `fast`; the
  `=== true` read makes that `false`, i.e. today's exact prompts. A resumed run therefore loses the note
  rather than crashing — acceptable for an informational line, and documented.
- **Truthy-but-not-`true` values** (`"on"`, `1`) resolve to `false` by the strict `=== true` comparison.
  Deliberate: the commands always pass a real boolean, and a strict read avoids a stringly-typed surprise.
- **Sonnet apply agent + `fast:on`.** No note on that story's apply agent (fast mode is Opus-only) while its
  review agent still gets one — intentional and stated, so a transcript reader does not read the asymmetry
  as a bug.
- **Multi-slice / multi-story runs.** The preflight is once per requested invocation; a per-slice preflight would
  print N advisories. Enforced by keeping the preflight in the outer session and the announcement outside
  any loop.
- **`fast:` token inside a free-text request** handed to `plan-multiple` — prevented by the
  strip-before-handoff ordering; a leftover token would otherwise land in a derived change description or
  branch name.
- **Invalid token late-abort risk.** If the parse ran after selector resolution or the branch guard, an
  invalid token could abort *after* a branch was cut. The precondition ordering prevents it.
- **JS syntax risk.** The only executable change is `workflows/ptp-full-apply.js`; `node --check` plus the
  repo's LF/CRLF rules (`workflow-packaging` capability, `.gitattributes`) cover it. No workflow gate,
  schema, or return shape is touched.

## Impact

- **Spec capabilities:** new capability delta
  `openspec/changes/0031_02_fast-mode-switch-full-family/specs/fast-mode/spec.md`. Cross-references the
  `run-at-model` capability (extended by `0031_01`) for the token contract. No existing spec is modified.
- **Backwards compatibility:** fully compatible. No `fast:` candidate → today's behavior; workflow launched
  without `fast` → today's prompts; agent schemas and gates unchanged.
- **Docs:** README per-invocation-switches section updated (caveat removed) + one `0.2.4` version-history
  row; both plugin manifests bumped.
- **Migration / telemetry:** none beyond the workflow run-log line.

## Success criteria

1. `commands/full.md`, `commands/full-apply.md`, and `commands/full-plan.md` each document a `fast:` parse
   precondition positioned after the `codex.mode` abort and before selector/id resolution, the request-text
   handoff, branch-name derivation, and the branch guard — each **referencing** `ptp-run-at-model`'s `fast:`
   section and restating no grammar.
2. Each of the three commands states that the preflight runs **once per invocation that resolves `fast:on`**
   (absent / `fast:off` → no preflight, no announcement) and that its announcement is
   emitted once, never per slice or per story — and each pins the preflight's ambiguous inputs: the non-opus
   no-op never fires (so the settings read is never skipped), and the `main=codex` no-op never fires for
   `/ptp:full` / `/ptp:full-apply` while `/ptp:full-plan`, which launches no workflow, still announces it under
   `roles.main=codex`.
3. `skills/ptp-full/SKILL.md` and `skills/ptp-full-apply/SKILL.md` each document a `fast` input (resolved
   boolean, default `false`) consumed without re-parsing and without re-running the preflight; `ptp-full`
   holds the one resolved value across both phases (nothing is threaded into the delegated plan sub-steps).
4. All four occurrences of the launch snippet read `args: { stories, fast }` (`commands/full-apply.md`,
   `commands/full.md`, `skills/ptp-full/SKILL.md`, and `skills/ptp-full-apply/SKILL.md`'s documented handoff),
   so no occurrence still reads `args: { stories }`.
5. `workflows/ptp-full-apply.js` contains a `fastNote()` helper, reads `fast` via a strict `=== true`,
   appends the note to the apply prompt only under `fast && mdl === 'opus'`, appends it to the review prompt
   whenever `fast`, records the posture in the `log(...)` line, and leaves `APPLY_SCHEMA`, `REVIEW_SCHEMA`,
   both gates, and the return shape unchanged. `node --check workflows/ptp-full-apply.js` passes.
6. `agents/ptp-apply.md` and `agents/ptp-review.md` each document the optional informational fast-mode note
   without adding any schema field.
7. README's per-invocation-switches section no longer carries the "not yet honored by the full family"
   caveat and states the Opus-only per-agent condition; a new version-history row for `0.2.4` tagged
   `(0031_02)` exists; and both manifests read `0.2.4` — the unconditional value, since `0031_01` reserves
   `0.2.3` and must land first (see task 8.3).
8. `npx -y openspec validate 0031_02_fast-mode-switch-full-family --strict` passes.
9. `skills/ptp-run-at-model/SKILL.md` is **not** modified by this slice, and neither is
   `commands/plan-multiple.md` or `commands/review-plan-full.md`.
10. All three command files' branch-safety sections describe the guard as the first **write-affecting** step,
    run once after the abort-guaranteeing preconditions — none still asserts it is the command's first step —
    while the guard's behavior is unchanged.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0031_02_fast-mode-switch-full-family\brainstorm.md`
- Design drill-down: `E:\git\AlmogMaayan\ptp\openspec\changes\0031_02_fast-mode-switch-full-family\design.md`
- Depends on: `E:\git\AlmogMaayan\ptp\openspec\changes\0031_01_fast-mode-switch-contract\proposal.md` (the
  `fast:` switch contract and its `run-at-model` spec delta)
- Precedent for the resolved-value handoff: `commands/prd-full.md` + `skills/ptp-prd-full/SKILL.md`
  (archived change `0030_02`)
- Platform reference: `https://code.claude.com/docs/en/fast-mode`
