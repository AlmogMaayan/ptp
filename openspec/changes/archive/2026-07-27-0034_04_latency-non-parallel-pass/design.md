# Design — 0034_04_latency-non-parallel-pass

`proposal.md > Design` is the summary. This is the drill-down: the exact insertion points, the
staleness rule's derivation, and the audit method.

## 1. Why one skill file carries two of the three levers

`skills/ptp-run-at-model/SKILL.md` step 5 is the sole construction site for every `main=claude`
subagent prompt in ptp. Its mandated contents today:

```
(a) effort directive
(b) work instruction (invoke the underlying skill / run the documented steps)
(c) branch-guard note (no-op for guarded commands; not-applicable for guard-exempt ones)
(d) result-relay instruction
```

Every wrapped command — plan, brainstorm, apply, archive, deploy, review, prd, status, master,
version — spawns through here. So (e) and (f) reach the whole surface with two paragraph edits, and
nothing has to be kept in sync across command files. This is the same single-source-of-truth
argument `openspec/specs/config/spec.md` already encodes for the config registry.

The `main=codex` direction is deliberately **not** given equivalent parts: it is a `codex exec`
shell-out with its own prompt discipline and its own model/effort source, and its latency profile is
different. Extending these levers there is out of scope and unclaimed.

## 2. Lever 1 — the batching instruction

Inserted as (e). Wording constraints, in order of importance:

1. It must say **independent**. A dependent call batched with the call it depends on is a
   correctness bug. Text that could be read as "always batch" is worse than no text at all.
2. It must be advice about *tool-call shape*, not about *what work to do*. It must not imply
   skipping reads or truncating investigation to reduce round trips — that would trade correctness
   for latency, which the epic brainstorm's framing forbids ("the user waits less", never "it does
   less").
3. It must be short. It sits on every spawn prompt in the product.

## 3. Lever 2 — the context pass-down and its staleness rule

### The duplication being removed

| Site | Runs | Posture |
|---|---|---|
| `commands/plan-multiple.md:44` (outer, step 1) | `npx -y openspec list` **and** `npx -y openspec list --specs` | unconditional |
| `commands/brainstorm.md:66-67` (subagent, step 2) | the same two, again | unconditional ("Run these") |
| `commands/plan.md:62` (subagent, brainstorming) | the same two, again | **discretionary** — the text says the run "MAY still load context" |

The posture column matters and is not a nit. `/ptp:brainstorm` always pays; `/ptp:plan` pays only when
its autonomous brainstorming chooses to load context. So the duplication is an **upper bound**, not a
fixed cost: under `/ptp:plan-multiple` an N-slice epic pays **up to** `2 + 2N` `npx` cold starts for
information that changes at most once during the run. The wiring must respect that difference — a
snapshot substitutes for a listing the run would have executed; it never obliges `/ptp:plan` to
consult context it would have skipped.

Note the asymmetry the table makes visible: **only** the `plan-multiple` row is an *outer-session*
run. The `plan.md` and `brainstorm.md` rows are inside the spawned main run. That is why the wiring in
§ *Opt-in, per caller* is one-sided — `plan-multiple` passes down, `plan` and `brainstorm` consume —
and why a standalone `/ptp:plan` or `/ptp:brainstorm` saves nothing and is deliberately left
unchanged.

(The line numbers above are cited against the current `master` shape. This slice is sequenced after
`0034_02`/`0034_03`, which restructure `commands/plan-multiple.md`, so at apply time locate each site
by its quoted content, not by line number.)

### Why the rule is what it is

The snapshot can go stale in exactly one realistic way: **the run itself writes to
`openspec/changes/`**. That is not hypothetical — `/ptp:plan-multiple` beat 2 deletes the monolithic
change folder, so any snapshot taken in beat 1 is provably wrong afterward, and an id-collision check
against it would be checking against a folder that no longer exists.

Hence rule 1: *a subagent that has itself created, moved, or deleted anything under
`openspec/changes/` during this run MUST re-derive before relying on the listing again.*

**Rule 1 alone is not sufficient, and the `plan-multiple` case is exactly why.** Rule 1 is
self-scoped: it fires only for writes the consuming run itself performed. But the deletion happens in
beat 2 (the decompose run), while the run that would trust a stale listing is a beat-3 per-slice
planning run — a *different* run, which deleted nothing. Its trigger 1 never fires, so it would
happily check for id collisions against a listing that still shows the folder beat 2 removed. A
self-scoped consumer rule cannot close a hole opened by a sibling.

So the contract has a second, **supplier-side** half: *a caller must not hand down a capture its own
flow has already invalidated.* For `/ptp:plan-multiple` that is concrete — beat 1's capture may be
supplied to the beat-2 decompose run, but once beat 2 deletes the monolith the outer session
re-captures once (or supplies nothing) before starting the beat-3 members.

That re-capture is deliberately priced in rather than argued away. On the split path the flow pays one
capture (both listings) before beat 2 and one after it, so an N-slice epic goes from up to `2 + 2N`
cold starts to at most `4` — the saving is `2N - 2`, still the whole point at any N > 1, and honest at
N = 1 where it is nil. Buying correctness back with one extra `npx` pair is the right trade; a wrong
id-collision check is not worth two seconds.

The re-capture is **conditional on the split**, not unconditional. `0034_02`'s beat 2 deletes the
monolith *only* when step 3 decided to split; on the fall-back-to-a-single-`/ptp:plan` path it returns
the fallback sentinel having deleted nothing and started no per-slice runs. That path therefore needs
no second capture, and the rule must not demand one — an unconditional "always re-capture" would
reintroduce an `npx` pair on precisely the path with nothing to invalidate.

### Who can actually be handed a snapshot today

Worth stating plainly, because it bounds the claimed benefit. Under `0034_02`, `/ptp:plan-multiple`'s
beat-3 members are `/ptp:plan` runs; `/ptp:brainstorm` is never one of them (a `/ptp:plan` run invokes
`superpowers:brainstorming` as an inline Skill call, which is not a `/ptp:brainstorm` main run). So the
only runs that receive a snapshot today are the beat-2 decompose run and the beat-3 `/ptp:plan` runs.
`/ptp:brainstorm` is still wired on the consuming side so the contract is uniform and a future
supplier costs nothing, but that wiring is currently unexercised groundwork — recorded as such rather
than counted as a saving.

Rule 2 covers a different failure — the snapshot being *insufficient* rather than *stale*: the
subagent needs `--json`, or needs `--specs` when only the plain listing was inlined. Then it runs
what it needs.

Deliberately **not** used:

- **A TTL or timestamp.** ptp runs are minutes long and single-user; nothing external mutates
  `openspec/changes/` mid-run. A TTL would add a knob with no failure mode behind it.
- **A hash or fingerprint check.** Verifying the snapshot costs the same `npx` call the pass-down
  exists to avoid.

### Empty vs. absent

An inlined snapshot listing zero active changes is a **legitimate value** and must be honored, not
mistaken for "no snapshot supplied". The prompt therefore has to distinguish the two states
explicitly — part (f) present with empty content, versus part (f) absent — or the optimization
silently disappears on a clean repository, which is precisely when a fresh epic is most likely being
allocated.

### Opt-in, per caller

`ptp-run-at-model` never runs `openspec list` itself. Only a caller that already ran it hands it
down. Making it automatic would charge `/ptp:master`, `/ptp:version`, and `/ptp:deploy` an `npx`
call they have no use for — adding latency in the name of removing it — and would put a repository
query inside a skill that is otherwise a pure spawn-and-relay mechanism.

Which side each caller is wired on follows directly from where its listings run:

| Caller | Listings run | Wired as |
|---|---|---|
| `/ptp:plan-multiple` | outer session (step-1 gather-and-gate) | **passer-down** — supplies the beat-1 capture to the decompose run, then (split path only) re-captures once after that run's deletion before supplying the per-slice planning runs |
| `/ptp:plan` | inside its spawned main run, **discretionarily** | **consumer, with a supplier today** — snapshot-first when part (f) is present *and* it would have loaded the context; its freedom to skip the load is untouched |
| `/ptp:brainstorm` | inside its spawned main run, unconditionally | **consumer, no supplier today** — snapshot-first when part (f) is present, runs the listings when it is absent; wiring is groundwork, not a realized saving |
| every other caller | never | untouched |

The tempting symmetry — "make `/ptp:plan` and `/ptp:brainstorm` capture the listings outer so they can
pass down too" — is explicitly rejected: their outer sessions run only the branch guard and change-id
allocation, so adding a listing there would *introduce* the `npx` cold start this slice removes, and
would pay it on every standalone invocation. The consequence is accepted and stated plainly: a
standalone `/ptp:plan` or `/ptp:brainstorm` is unchanged, and the saving lands where the duplication
actually is — the `2 + 2N` `plan-multiple` path.

## 4. Lever 3 — the target-selection rule and the audit

### The rule

Placed next to the target resolution in `skills/ptp-run-at-model/SKILL.md`, since that section
already owns "what target does this run at":

> **Choosing a target.** Name the cheapest model that suffices for the *work*, not for the command's
> importance. `ptp-branch-prep` runs at `haiku` because git plumbing is mechanical
> (`skills/ptp-branch-guard/SKILL.md`). A step qualifies as mechanical only when it is fully
> specified, leaves no design judgment, and has a single verifiable correct outcome. **Never
> downgrade a step that carries judgment** — planning, decomposition, review, or any step whose
> output another step trusts without re-checking.

The last clause is the important one. The failure mode of this lever is not "we missed a saving"; it
is "we made a judgment step cheaper and its output quietly got worse", which no gate in ptp would
catch, because downstream steps trust planning and review output rather than re-deriving it.

### The audit, and its honest expected result

Candidates named by the epic brainstorm, assessed:

| Candidate | Assessment |
|---|---|
| `ptp-branch-prep` | Already `haiku`, and pinned by a hard rule. Nothing to do. |
| `ptp-workflow-cache-heal` | A Bash command run via the Bash tool, not an agent. No model to choose. |
| Cross-reference verification in `plan-multiple` | After slice `0034_02` this runs in the **outer session** after the join, not in a spawned agent. No model to choose. |

So the audit's likely finding is **nil**, and that is recorded as a result rather than treated as a
failure. The durable value of this lever is the written rule, which applies to every target named
from now on — including any that later slices introduce.

The audit still runs, because the spawn-site inventory may contain sites the brainstorm did not name.

## 5. What is deliberately not touched

- No config key, no per-invocation token, no new invariant.
- No gate, no safety condition, no command decision.
- No apply-stage sequencing.
- No `main=codex` prompt changes.
- No instrumentation. These levers are unmeasured by design; `0032`'s telemetry can measure them
  later if anyone wants the number.

## 6. Rollback

Each lever reverts independently: delete prompt part (e); delete part (f) and the caller wiring;
delete the target-selection subsection. Nothing depends on any of them, no state is created, and no
command's behavior is gated on them — a subagent that receives no snapshot simply runs
`openspec list` as it does today.
