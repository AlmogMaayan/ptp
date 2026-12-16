# 0034_04_latency-non-parallel-pass

## Why

Parallelism is not the only latency lever: ptp never tells its spawned agents to batch independent
tool calls, re-runs `npx openspec list` inside subagents whose caller already holds the answer and has
no way to hand it over, and has no stated rule for picking the cheapest model a mechanical step needs. All three are prompt- and
documentation-level fixes that reach every ptp command through a single skill.

## What Changes

- Add a mandated prompt part to `skills/ptp-run-at-model/SKILL.md` step 5 instructing every spawned
  main-run subagent to **issue independent tool calls in one message** — scoped explicitly to calls
  that do not depend on each other's results.
- Add an **opt-in** prompt part carrying context the caller has already derived — notably
  `npx -y openspec list` and `npx -y openspec list --specs` output — inlined verbatim, with an
  instruction to use the snapshot rather than re-running the command, and an explicit two-rule
  staleness contract governing when the subagent must re-run it anyway.
- Wire the two sides separately, because only one caller actually holds the answer in its outer
  session. All of this wiring — like part (f) itself — applies to the **`main=claude`** direction
  only; the `main=codex` shell-out has its own prompt discipline and is untouched.
  `/ptp:plan-multiple` is the sole **passer-down**: its step-1 gather-and-gate runs both
  listings outer, so it hands that capture into the spawns it makes. `/ptp:plan` and
  `/ptp:brainstorm` run the listings **inside** their spawned subagent, not outer, so they are wired
  as **consumers**: use an inlined snapshot when one was supplied (today that is a per-slice
  `/ptp:plan` run started by `/ptp:plan-multiple`; `/ptp:brainstorm`'s consumer wiring has no supplier
  yet and is groundwork), and run the listings themselves when one was not — preserving each
  command's existing posture, so `/ptp:plan`'s discretionary "MAY load context" does not become an
  obligation. Every other caller is unaffected.
- Give the staleness contract a **supplier-side half**: a caller must not hand down a capture its own
  flow already invalidated. On the split path `/ptp:plan-multiple` re-captures once after its
  decompose run deletes the monolithic change folder, before supplying the per-slice planning runs;
  on the fall-back-to-a-single-plan path nothing is deleted and no re-capture is needed.
- Add a short **"choosing a target"** rule to `skills/ptp-run-at-model/SKILL.md`: name the cheapest
  model that suffices for the work, with a hard prohibition on downgrading any step that carries
  judgment — generalizing the `ptp-branch-prep`-at-`haiku` precedent.
- Audit the existing spawn sites against that rule and change only what qualifies; record the audit
  result, with "no site qualified" an acceptable outcome.
- Record that this slice resolves the epic brainstorm's internal contradiction about whether these
  levers belong in slice 1 or slice 4.

## Context

`skills/ptp-run-at-model/SKILL.md` step 5 constructs every `main=claude` subagent prompt from exactly
four mandated parts: the effort directive, the work instruction, the branch-guard no-op note, and the
result-relay instruction. Because every wrapped ptp command spawns through that one site, a fifth and
sixth part reach the entire command surface with two edits — which is why the first two levers are
cheap out of all proportion to their reach.

The re-derivation is concrete and visible in the files. `commands/plan-multiple.md:44` runs both
`npx -y openspec list` and `npx -y openspec list --specs` in its outer step-1 gather-and-gate; then
`commands/brainstorm.md:66-67` has the spawned subagent's step 2 run the same commands again
unconditionally, and `commands/plan.md:62` says the spawned subagent's brainstorming **MAY** run them
again — a discretionary load, not a guaranteed one, which makes the duplication an upper bound rather
than a fixed cost. Each such run is an `npx` cold start whose answer the *`plan-multiple` outer
session* already holds when those commands run as its members. (Line numbers are cited against the current
`master` shape. This slice lands after `0034_02`/`0034_03` restructure `commands/plan-multiple.md`, so
locate each site by its quoted content rather than by line number at apply time.)

The third lever is thinner than it first appears, and this proposal says so rather than padding it.
`skills/ptp-branch-guard/SKILL.md:107` already pins `ptp-branch-prep` to `haiku` and forbids
escalating it, but the other candidates the epic brainstorm names do not qualify: after slice
`0034_02` the cross-reference verification runs in the **outer session**, not a spawned agent, and
`ptp-workflow-cache-heal` is a Bash command, not an agent — neither has a model to choose. So the
lever's real deliverable is a stated principle plus an honest audit.

## Source

Part of splitting the parallel/fast-delivery request into slices `0034_01_parallel-fanout-contract`,
`0034_02_plan-multiple-fanout`, `0034_03_full-plan-fanout`, and `0034_04_latency-non-parallel-pass`.
This slice has no functional dependencies but is sequenced last so its edits land on top of the
earlier slices' restructures.

Concretely, the ordering is an edit-conflict precaution, not a logical dependency: this slice edits
`skills/ptp-run-at-model/SKILL.md` (which `0034_01` amends), and it reads the post-restructure shapes
of `commands/plan-multiple.md` (rewritten by `0034_02`) and `commands/full-plan.md` (rewritten by
`0034_03`). Landing last means its edits apply on top of the final shapes rather than racing them. It
introduces no config key, consumes no contract, and touches no gate, so it could ship on its own.

- Slice brainstorm: `openspec/changes/0034_04_latency-non-parallel-pass/brainstorm.md`
- Epic brainstorm, § *Non-parallel speed techniques* items 1-3:
  `openspec/brainstorms/0033_01_parallel-fast-delivery-brainstorm.md`

## Goals

- Every `main=claude` subagent spawned by any ptp command receives an instruction to batch
  independent tool calls into one message.
- With `main=claude`, a caller that has already run `npx -y openspec list` / `--specs` in its outer
  session passes the captured output into the spawn prompt, and the subagent uses it instead of
  re-running the command. With `main=codex`, nothing changes.
- The subagent re-runs the listing exactly when it must: after it has itself created, moved, or
  deleted anything under `openspec/changes/`, or when it needs information the snapshot does not
  carry.
- No run is ever handed a capture that the supplying flow already invalidated: because the consumer's
  self-scoped trigger cannot see a sibling run's writes, `/ptp:plan-multiple` re-captures once after
  its decompose run's deletion before supplying the per-slice planning runs.
- `/ptp:plan-multiple` — the only command that runs the listings in its outer session — is the
  passer-down; `/ptp:plan` and `/ptp:brainstorm` are consumers that use an inlined snapshot when one
  is supplied and run the listings themselves when one is not, so a standalone invocation of either
  behaves as it does today apart from the universal batching sentence. Only `/ptp:plan` has a supplier
  today; `/ptp:brainstorm`'s consumer wiring is recorded as currently unexercised.
- A caller that never derives such context passes none, and its spawn prompt and latency are
  unchanged **with respect to this lever** — part (f) is absent and no listing runs. Part (e) is
  universal by design, so every `main=claude` prompt does gain the batching sentence; "unchanged"
  here never means byte-identical to today's prompt.
- `skills/ptp-run-at-model/SKILL.md` states, in one place, how to choose a stage target — cheapest
  model that suffices for the work — together with a hard rule against downgrading any step that
  carries judgment.
- The existing spawn sites are audited against that rule and the result is recorded, whether or not
  any site is changed.
- No command's decisions, gates, or invariants change, and no config key is added.

## Non-goals

- Any parallelism or fan-out — slices `0034_01` through `0034_03`.
- Any new config key or per-invocation token.
- Any change to the four `ptp-parallel-fanout` safety conditions, to gate semantics, or to what any
  command decides.
- Any change to apply-stage sequencing.
- Downgrading the model of any step that carries judgment, in order to have a visible result.
- Adding instrumentation to measure the improvement; the `0032` telemetry pipeline can do that later.
- Making context pass-down automatic inside `ptp-run-at-model` (see *Alternatives considered*).

## Alternatives considered

**Add the batching and context instructions to each command file individually.** Each command would
state its own posture, which is more discoverable when reading one file in isolation. Rejected on
maintenance: it means editing and then keeping in sync roughly twenty-five command files, and ptp's
house style is explicitly the opposite — `openspec/specs/config/spec.md` encodes an
"every enumeration lists the same set" requirement precisely because duplicated enumerations drift.
Advice duplicated twenty-five times would drift within a release. Risk: moderate (silent divergence);
effort: high; reversibility: poor (twenty-five reverts); blast radius: wide. Routing through
`ptp-run-at-model` gets the same reach with two edits.

**Make context pass-down automatic and mandatory — have `ptp-run-at-model` itself run
`npx openspec list` and inline it on every spawn.** No caller would have to remember. Rejected
because it makes every spawn pay for an `npx` call even when the work never needs the listing —
`/ptp:master`, `/ptp:version`, `/ptp:deploy` — which *adds* latency to those paths, the exact
opposite of this slice's purpose. It also puts a repository query inside a skill that is
deliberately a pure spawn-and-relay mechanism. Risk: low; effort: comparable; reversibility: good;
blast radius: every command, including those that gain nothing. Opt-in pass-down keeps the cost
exactly where the benefit is.

**Fold these levers into slice `0034_01`,** as the epic brainstorm's § *Non-parallel speed techniques*
suggests in passing. Rejected: slice `0034_01` is deliberately a contract-only change whose whole
review value is that it alters no behavior, mirroring how `ptp-agent-roles` landed in `0027_01`.
Folding in three prompt-level behavior changes would destroy that property and make each lever
impossible to revert alone. The epic brainstorm's own "Suggested slicing" section — the more
considered statement, in the recommendation the reviewers converged on — places them here.

## Design

**Lever 1 — prompt part (e).** `skills/ptp-run-at-model/SKILL.md` step 5's `main == claude` branch
lists the prompt's mandated contents (a) through (d). Add (e): an instruction to issue independent
tool calls in one message — when several reads, greps, or other calls do not depend on each
other's results, batch them rather than serializing them. The operative constraint is *independence*,
not read-only-ness: the brainstorm's draft wording said "read-only calls", but that is a proxy for the
real test and would have drifted from the spec delta and tasks, which say "other calls". The wording is scoped to *independent*
calls only and never phrased as a blanket instruction, because a dependent call batched with the call
it depends on is a correctness bug, and prompt text that could be read that way is worse than none.

**Lever 2 — prompt part (f), opt-in.** Add (f): when the caller has already derived context the work
would otherwise re-derive — notably `npx -y openspec list` and `npx -y openspec list --specs` — the
captured output is inlined verbatim into the prompt, with an instruction to use the snapshot rather
than re-running the command. The staleness contract is explicit: the subagent **must** re-run the
listing when (1) it has itself created, moved, or deleted anything under `openspec/changes/` during
this run, or (2) it needs information the snapshot does not carry (a `--json` shape, or `--specs`
when only the plain listing was inlined). Otherwise the snapshot is authoritative for the run. Rule 1
is written for a live case rather than a hypothetical: `/ptp:plan-multiple` beat 2 deletes the
monolithic change folder, so a snapshot taken before it is provably stale afterward. No TTL or
timestamp is used — ptp runs are minutes long and single-user, and the only realistic invalidator is
the run's own writes.

Only `/ptp:plan-multiple` runs the listings in its **outer** session (step 1's gather-and-gate), so it
is the only caller wired to hand context **down** — into the beat-2 decompose run and, after a
re-capture, into the per-slice planning runs. The re-capture is not optional bookkeeping: the
consumer-side staleness triggers are self-scoped, and beat 2's deletion of the monolithic change
folder is a *sibling* run's write that a beat-3 member would never detect. Two listing runs per flow
instead of two per planning run is still the whole saving at any N > 1.

`/ptp:plan` and `/ptp:brainstorm` run the listings **inside** their spawned subagent, so they gain no
outer capture to pass; they are wired on the **consuming** side — snapshot-first when part (f) is
present, run-the-listings fallback when it is absent. Only `/ptp:plan` actually receives a snapshot
today — `/ptp:plan-multiple`'s per-slice members are `/ptp:plan` runs, not `/ptp:brainstorm` runs — so
`/ptp:brainstorm`'s consumer wiring is uniform-contract groundwork with no supplier yet, and this
slice says so rather than implying a saving it does not deliver. The wiring preserves each command's
current posture:
`/ptp:brainstorm` step 2 loads unconditionally, while `/ptp:plan` only **MAY** load, so the snapshot
replaces a listing it would have run and never obliges it to consult context it would have skipped.
Every other caller hands nothing down, consumes nothing, and is unaffected.

**Lever 3 — the target-selection rule plus an audit.** A short subsection near
`skills/ptp-run-at-model/SKILL.md`'s target resolution states: name the cheapest model that suffices
for the *work*, not for the command's importance — `ptp-branch-prep` runs at `haiku` because git
plumbing is mechanical. A step qualifies as mechanical only when it is fully specified, leaves no
design judgment, and has a single verifiable correct outcome. Never downgrade a step that carries
judgment: planning, decomposition, review, or any step whose output another step trusts without
re-checking. An audit task then walks the existing spawn sites against that rule and changes only
what qualifies, recording the result either way.

## Risks & edge cases

- **Prompt bloat.** Two more mandated parts on every spawn. Each is one to three sentences, and part
  (f) is absent whenever the caller has nothing to hand down.
- **Batching advice misread into batching a dependent call.** Mitigated by scoping the wording to
  independent calls explicitly, and by never phrasing it as "batch everything".
- **A stale snapshot causing a wrong decision** — for example an id collision because a run trusted a
  listing taken before a deletion. Two distinct cases, needing two distinct mitigations: the run made
  the write itself (covered by consumer staleness rule 1), or a *sibling* run in the same flow made it
  (invisible to rule 1, and covered instead by the supplier-side obligation to re-capture — the live
  `/ptp:plan-multiple` beat-2-deletes / beat-3-plans case).
- **Snapshot supplied but empty** (no active changes): a legitimate value, distinct from "no snapshot
  supplied"; the subagent must not treat an empty listing as a missing one and re-derive.
- **Audit pressure to manufacture a downgrade.** Mitigated by the no-downgrade-of-judgment rule and
  by explicitly sanctioning a nil audit result.
- **Unmeasurable benefit.** These are micro-optimizations with no instrumentation attached; accepted
  because they carry no new invariants and no correctness risk.
- **Edit conflicts with slices 01-03.** Mitigated by sequencing this slice last; it is otherwise
  functionally independent.

## Impact

- **Spec capabilities:** `run-at-model`
  (`openspec/changes/0034_04_latency-non-parallel-pass/specs/run-at-model/spec.md`) gains four
  requirements — prompt-level tool batching, opt-in context pass-down with its staleness rule, the
  per-caller wiring of that pass-down (which command passes down and which consume), and the
  target-selection rule. The caller-side obligation lives in the `run-at-model` capability rather than
  in `plan-multiple`, mirroring the existing `Every ptp-run-at-model caller recognizes the fast:
  switch generically` requirement; no other capability is touched.
- **Backwards compatibility:** fully preserved. No command's decisions, gates, or outputs change;
  only how spawned agents are instructed to do the same work.
- **Docs:** README version-history entry. No configuration section changes — this slice adds no key.
- **Plugin manifests:** `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` take a
  matching patch version bump, per the house rule that a release-visible change bumps both together.
- **Telemetry:** no change.
- **Migration:** none.

## Success criteria

- Every `main=claude` spawn prompt constructed per `skills/ptp-run-at-model/SKILL.md` includes the
  batch-independent-tool-calls instruction, scoped to independent calls.
- **When the resolved main agent is `claude`**, `/ptp:plan-multiple` inlines its already-captured
  `openspec list` / `--specs` output into the runs it starts, and `/ptp:plan` and `/ptp:brainstorm`
  use an inlined snapshot rather than re-running the commands whenever one is supplied. With none
  supplied, each falls back to exactly its current posture — `/ptp:brainstorm` runs them, `/ptp:plan`
  remains free to load that context or not. Under `main=codex` nothing is inlined and no caller
  obligation arises.
- The staleness rule is stated with both of its triggers, and a subagent that deletes a change folder
  is required to re-derive.
- A caller that derives no such context passes none, and its prompt is otherwise unchanged.
- `skills/ptp-run-at-model/SKILL.md` contains a single "choosing a target" rule including the
  never-downgrade-a-judgment-step prohibition.
- The spawn-site audit is recorded, and any site changed by it is one that demonstrably meets the
  mechanical test.
- `/ptp:plan-multiple` never supplies a pre-deletion capture to a per-slice planning run.
- No pass-down obligation is stated for the `main=codex` direction, and no artifact implies one.
- No config key was added, no gate changed, and no command's decisions differ.
- `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` carry the same new patch version,
  and the README version-history entry cites `(0034_04)`.
- `npx -y openspec validate 0034_04_latency-non-parallel-pass --strict` passes.
