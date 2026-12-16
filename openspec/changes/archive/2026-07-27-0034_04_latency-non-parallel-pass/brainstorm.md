# Brainstorm — 0034_04_latency-non-parallel-pass

Autonomous brainstorm (run inline from `/ptp:plan` under `/ptp:plan-multiple` step 5; **no clarifying
questions asked** — judgement calls tagged **[ASSUMPTION]** and repeated in *Assumptions*). Scope is
slice 4 of epic 0034 only.

## Source and a contradiction this slice resolves

`openspec/brainstorms/0033_01_parallel-fast-delivery-brainstorm.md` § *Non-parallel speed techniques*
lists five levers, of which items 4 (never spawn ahead of a guaranteed abort) and 5 (`fast:on`) are
already ptp rules and need nothing. Items 1-3 are the work.

The epic brainstorm contradicts itself about where they land:

- § *Non-parallel speed techniques* closes with **"[ASSUMPTION] Items 1-3 ship inside the recommended
  option's first slice"**;
- § *Recommendation → Suggested slicing* makes them **item 4**, "*(optional, cheap)* Non-parallel
  latency pass".

**[ASSUMPTION] This slice is the resolution: items 1-3 ship here, as slice 4, not inside slice 1.**
The reasons are that slice `0034_01` is deliberately a *contract-only* slice (mirroring `0027_01`'s
`ptp-agent-roles`) whose whole review value is that it changes no behavior — folding in three
prompt-level behavior changes would destroy exactly that property; and these three levers are
independent of the fan-out work, so bundling them would make each harder to revert alone. The later
"Suggested slicing" statement is also the more considered one, appearing in the recommendation
section the reviewers converged on.

## What each lever actually is

### 1. Batch independent tool calls

ptp's command and skill prose never tells its spawned agents to issue independent reads/greps in one
message. `skills/ptp-run-at-model/SKILL.md` step 5 constructs every `main=claude` subagent prompt
from four mandated parts — (a) the effort directive, (b) the work instruction, (c) the branch-guard
no-op note, (d) the result-relay instruction. Adding a fifth part is a **single edit that reaches
every wrapped ptp command at once**, because they all spawn through this one site.

### 2. Pass context down instead of re-deriving it

`npx -y openspec list` and `npx -y openspec list --specs` are run in the outer session *and* again
inside the spawned subagent. Concretely: `commands/plan-multiple.md:44` runs both in its outer step 1,
and `commands/plan.md:62` and `commands/brainstorm.md:66-67` have the subagent's brainstorming run
them again. Each is an `npx` cold start.

The fix is to have the outer session capture the output once and inline it into the spawn prompt,
with the subagent instructed to use the inlined snapshot rather than re-deriving. This needs an
honest **staleness rule**, because the snapshot can genuinely go stale mid-run — most obviously in
`/ptp:plan-multiple`, whose beat 2 *deletes a change folder*.

### 3. Cheapest model that suffices for mechanical sub-steps

`ptp-branch-prep` runs at `haiku` because it is pure git plumbing, and
`skills/ptp-branch-guard/SKILL.md:107` states the rule as a hard constraint ("do not escalate it").
The epic brainstorm suggests generalizing that reasoning.

**The honest finding on inspection is that the named candidates mostly do not qualify:**

- *Cross-reference verification in `plan-multiple`* — after slice `0034_02` this runs in the **outer
  session** after the join, not in a spawned agent, so it has no model to choose.
- *`ptp-workflow-cache-heal`* — a Bash command, not an agent. No model either.
- *`ptp-branch-prep`* — already `haiku`.

So the lever's real content is not "downgrade these three sites". It is: **state the
cheapest-model-that-suffices principle once, in the place that owns target selection, together with
a hard no-downgrade-of-judgment rule — then audit and change only what the audit justifies, with
"nothing qualified" an acceptable outcome.**

**[ASSUMPTION]** Writing the rule and auditing honestly is the deliverable; manufacturing a
downgrade to have something to show would be a net harm, since a wrongly-downgraded judgment step is
a real quality regression for a marginal latency gain.

## Options considered

### Option 1 — Three narrow edits at the single sites that own each concern ⭐ recommended

Batching and context pass-down become prompt parts (e) and (f) in `ptp-run-at-model`'s step 5;
the cheapest-model principle becomes a short "choosing a target" note in the same skill (which
already owns targets); the audit is a task, not a mandated set of edits.

- **Blast radius:** one skill file plus whichever callers must capture and hand down their context,
  plus README. No command's decisions change.
- **Effort:** low.
- **Reversibility:** total — every change is a paragraph.
- **Why it wins:** it exploits the fact that ptp already funnels every spawn through one skill, so
  two of the three levers are literally one edit each with repo-wide reach.

### Option 2 — Add the instructions to each command file individually

- **Pro:** each command states its own posture, which is more discoverable in isolation.
- **Con:** ~25 command files to edit and keep in sync, and ptp's house style is explicitly the
  opposite — `openspec/specs/config/spec.md` even encodes a "every enumeration lists the same set"
  requirement precisely because duplicated enumerations drift. Batching advice duplicated 25 times
  would drift within one release.
- **Verdict:** rejected.

### Option 3 — Make context pass-down automatic and mandatory for every spawn

Have `ptp-run-at-model` itself always run `openspec list` and inline it.

- **Pro:** no caller has to remember.
- **Con:** it makes every spawn pay for an `npx` call even when the work never needs the listing
  (`/ptp:master`, `/ptp:version`, `/ptp:deploy`), which *adds* latency to those paths — the exact
  opposite of the goal. It also puts a repo query inside a skill that is deliberately a pure
  spawn-and-relay mechanism.
- **Verdict:** rejected. Pass-down is opt-in per caller: only a caller that already ran the listing
  hands it down.

## Design of the recommended option

### Lever 1 — prompt part (e)

Add to `skills/ptp-run-at-model/SKILL.md` step 5's mandated prompt contents:

> (e) an instruction to **issue independent tool calls in one message** — when several reads, greps,
> or other read-only calls do not depend on each other's results, batch them rather than serializing
> them.

**[ASSUMPTION]** Phrased as advice about *independent* calls only, never as a blanket "batch
everything". A dependent call batched with the call it depends on is a correctness bug, and prompt
text that could be read that way is worse than no text.

### Lever 2 — prompt part (f), opt-in

> (f) **when the caller has already derived context the work would otherwise re-derive** — notably
> `npx -y openspec list` and `npx -y openspec list --specs` — the captured output inlined verbatim,
> together with an instruction to use the inlined snapshot rather than re-running the command.

Plus an explicit staleness rule. The subagent **SHALL** re-run the listing when either holds:

1. it has itself created, moved, or deleted anything under `openspec/changes/` during this run (the
   snapshot is now provably stale — `/ptp:plan-multiple` beat 2 deletes the monolith, so this is a
   live case, not a hypothetical); or
2. it needs information the snapshot does not carry (e.g. a `--json` shape, or `--specs` when only
   the plain listing was inlined).

Otherwise the snapshot is authoritative for the run. **[ASSUMPTION]** No timestamp or TTL: ptp runs
are minutes long and single-user, and the only realistic invalidator is the run's own writes, which
rule 1 covers precisely.

Callers that already run the listing outer and hand it down: `/ptp:plan-multiple` (its step-1
gather-and-gate already runs both), `/ptp:plan`, and `/ptp:brainstorm`. Callers that never run it
hand nothing down and are unaffected — part (f) is opt-in.

### Lever 3 — the target-selection note plus an audit

A short subsection in `skills/ptp-run-at-model/SKILL.md` near the target resolution:

> **Choosing a target.** Name the cheapest model that suffices for the *work*, not for the command's
> importance — `ptp-branch-prep` runs at `haiku` because git plumbing is mechanical. A step qualifies
> as mechanical only when it is fully specified, leaves no design judgment, and has a verifiable
> single correct outcome. **Never downgrade a step that carries judgment** — planning, decomposition,
> review, and any step whose output another step trusts without re-checking.

Then a task that audits the existing spawn sites against that rule and changes only what qualifies,
explicitly recording "no site qualified" as an acceptable finding.

## Risks

- **Prompt bloat.** Two more mandated prompt parts on every spawn. Both are one to three sentences;
  part (f) is opt-in and absent when the caller has nothing to hand down.
- **Misread batching advice → a dependent call batched wrongly.** Mitigated by scoping the wording to
  *independent* calls explicitly.
- **A stale snapshot causing a wrong decision** — e.g. an id collision because the subagent trusted a
  listing taken before its own deletion. Mitigated by staleness rule 1, which is written specifically
  for the `plan-multiple` case that makes it real.
- **Audit pressure to downgrade something.** Mitigated by the no-downgrade-of-judgment rule and by
  explicitly sanctioning a nil result.
- **Unmeasurable benefit.** These are latency micro-optimizations with no instrumentation attached.
  **[ASSUMPTION]** That is acceptable: they carry no new invariants and no risk to correctness, and
  the `0032` telemetry pipeline can measure them later if anyone cares to.

## Sequencing

Functionally independent of `0034_01`-`0034_03` — it introduces no config key, consumes no contract,
and touches no gate. It is sequenced **last** purely to avoid edit conflicts: it edits
`skills/ptp-run-at-model/SKILL.md` (which `0034_01` amends) and reads the post-restructure shape of
`commands/plan-multiple.md` (which `0034_02` rewrites) and `commands/full-plan.md` (which `0034_03`
rewrites). Landing last means its edits apply on top of the final shapes rather than racing them.

## Assumptions

1. Items 1-3 ship here as slice 4, not folded into slice 1; this resolves the epic brainstorm's
   internal contradiction, preserving slice 1's zero-behavior-change property.
2. Batching advice is scoped to *independent* calls only, never a blanket instruction.
3. Context pass-down is **opt-in per caller** — `ptp-run-at-model` never runs `openspec list` itself.
4. Staleness is governed by two explicit rules (the run's own `openspec/changes/` writes; missing
   information), with no TTL or timestamp.
5. The cheapest-model lever's deliverable is a stated principle plus an honest audit; "no site
   qualified for a downgrade" is an acceptable outcome and manufacturing one would be a net harm.
6. No new config key, no new invariant, no change to any command's decisions.
7. No instrumentation is added to measure these; `0032`'s telemetry can do so later if wanted.
