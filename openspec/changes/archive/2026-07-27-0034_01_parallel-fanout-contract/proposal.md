# 0034_01_parallel-fanout-contract

## Why

ptp's planning stages run every per-slice step one at a time even where the steps write provably
disjoint folders, so a 4-slice epic waits ~4× longer than it needs to — and no command may fan out
today because `openspec/specs/run-at-model/spec.md` forbids it outright. This slice introduces the
single safety contract, config surface, and narrow spec amendment that make concurrent planning
runs *permissible*, without changing any command's behavior yet.

## What Changes

- Add a new `ptp-parallel-fanout` skill (`skills/ptp-parallel-fanout/SKILL.md`) owning the
  parallel-fan-out safety contract: the four safety conditions, the concurrency cap and its
  batching semantics, the deterministic-aggregation rule, and the join-then-gate rule.
- Add a `parallel.*` config family — `parallel.mode` (enum `on`|`off`, default `off`) and
  `parallel.maxConcurrency` (integer 1–10, default `3`) — to the `ptp-config` parameter registry,
  `/ptp:config`, and the README `## Configuration` section, using the existing layered,
  forgiving-reader house style.
- Amend the `run-at-model` spec's single-foreground-subagent requirement narrowly: a command
  processing a multi-item unit of work MAY invoke `ptp-run-at-model` once per item **concurrently**
  (rather than strictly in sequence) when the four safety conditions hold and `parallel.mode` is
  `on`. "One foreground main run per `ptp-run-at-model` invocation" is unchanged, and the per-change
  sequencing of `/ptp:apply` and `/ptp:archive` is explicitly **not** relaxed.
- Define the per-invocation `parallel:on|off` token's grammar, validation, refusal, override, and
  strip-before-use rules by reference to `ptp-run-at-model`'s existing `fast:` switch contract —
  **defined but parsed by no command in this slice**.
- Record a verified note that `ptp-telemetry`'s append-only ledger protocol is already safe for
  concurrent writers (no telemetry change), and carve the telemetry store's writes out of safety
  condition 1 as a closed exception so telemetry-enabled fan-outs are not disqualified by their own
  telemetry writes.
- Correct `openspec/specs/config/spec.md`'s parameter-count enumeration (currently "seven",
  actually nine in the skill registry, eleven after this slice) so the spec's own
  every-enumeration-agrees requirement holds.

## Context

Every ptp stage is serial today, but for two different reasons. Apply-stage serialization is
**correctness** — `workflows/ptp-full-apply.js` and `/ptp:apply` run one change at a time because
slices share source files and depend on lower stories. Planning-stage serialization is
**convention** — `commands/plan-multiple.md` runs its per-slice `/ptp:plan` one at a time and
`commands/full-plan.md` runs per-slice `review-plan-full` with a fail-fast STOP, yet each of those
writes only into its own `openspec/changes/<id>/` folder. That gap is where the wall-clock win is,
and epic `0033`'s brainstorm establishes it in detail.

Nothing can exploit it today. `openspec/specs/run-at-model/spec.md` (*Requirement: Run work in a
single foreground subagent via the Agent tool*) states the skill "SHALL NOT fan out to multiple
subagents for a single command invocation", and `skills/ptp-run-at-model/SKILL.md`'s *One foreground
main run per `ptp-run-at-model` invocation* hard-rule bullet adds that a multi-item selector invokes
`ptp-run-at-model` "once **per item in sequence**, one blocking run at a time". Any parallelism
therefore requires a spec amendment — and an amendment with no stated safety contract would be a
licence to break the working tree.

This slice supplies the contract before anything consumes it, mirroring how `ptp-agent-roles` was
introduced standalone in `0027_01`: a resolver plus a documented contract, explicitly inert, with
the consumer wiring landing in later slices of the same epic.

## Source

Part of splitting the parallel/fast-delivery request into slices `0034_01_parallel-fanout-contract`,
`0034_02_plan-multiple-fanout`, `0034_03_full-plan-fanout`, and `0034_04_latency-non-parallel-pass`.
This slice has no dependencies.

- Slice brainstorm: `openspec/changes/0034_01_parallel-fanout-contract/brainstorm.md`
- Epic brainstorm (converged, dual-reviewed; Option A + "Suggested slicing"):
  `openspec/brainstorms/0033_01_parallel-fast-delivery-brainstorm.md`
- Contract-only precedent: `skills/ptp-agent-roles/SKILL.md`, `openspec/specs/agent-roles/spec.md`
  (change `0027_01`)

## Goals

- A reader of `skills/ptp-parallel-fanout/SKILL.md` can state the four conditions that must hold
  before any ptp caller fans out, and can tell whether a given caller qualifies.
- `parallel.mode` and `parallel.maxConcurrency` resolve from layered global→project config with the
  same forgiving reader as `roles.main` / `telemetry.mode`: a missing file, absent key, unparseable
  JSON, or out-of-enum value never stops a command and never overrides a valid earlier layer.
- `/ptp:config` can set both new keys through its existing safe merge-write without clobbering any
  pre-existing `codex` / `review` / `roles` / `telemetry` key.
- `openspec/specs/run-at-model/spec.md` permits concurrent per-item invocations under stated
  conditions, while still requiring exactly one foreground main run per invocation and still
  requiring `/ptp:apply` to run per-change sequentially.
- The `parallel:on|off` token's grammar, validation, refusal behavior, override semantics, and
  strip ordering are fully specified in one place.
- With `parallel.mode` at its default `off` — and with no command reading it — every existing ptp
  flow is byte-identical in its execution behavior to before this change; the one intended
  user-visible difference anywhere is the two extra parameters in `/ptp:config`'s menu.

## Non-goals

- **No consumer wiring.** `/ptp:plan-multiple`, `/ptp:full-plan`, and `skills/ptp-full/SKILL.md` are
  untouched; no command parses `parallel:on|off` or reads `parallel.mode` in this slice.
- **No parallel apply or archive.** `/ptp:apply`, `workflows/ptp-full-apply.js`, and `/ptp:archive`
  (via `ptp-archive-and-deploy`) stay strictly sequential; the amendment explicitly excludes them.
  The only edit to `skills/ptp-archive-and-deploy/SKILL.md` re-grounds its existing never-parallel
  rule in condition 1 — its behavior is unchanged.
- No git worktrees, integration branches, or anything that commits.
- No concurrent `-full` reviewer phases (the read-only-review / serial-writer idea remains a
  separate future brainstorm).
- No flip of the `parallel.mode` default to `on` — that is a later, evidence-backed change.
- No change to `ptp-branch-guard`, `ptp-review-loop`, `ptp-codex-mode`, or the `fast:`/`model:`
  token contracts themselves.
- No implementation of dependency-**wave** fan-out; the contract only reserves room for it.

## Alternatives considered

**Fold the contract into `ptp-run-at-model` instead of a new skill.** One fewer file, and the
sequencing rule would live beside its relaxation. Rejected on separation of concerns:
`skills/ptp-run-at-model/SKILL.md` is already 608 lines across four concerns (spawn, effort
directive, `model:`/`fast:` tokens, telemetry bracketing), and fan-out is a **caller-side
orchestration** concern — it governs how a caller invokes `ptp-run-at-model` N times, not what one
invocation does. Blurring that boundary would undercut the very framing that makes the amendment
narrow ("each fan-out member *is* one `ptp-run-at-model` main run"). ptp's house style is one skill
per concern (`ptp-branch-guard`, `ptp-codex-mode`, `ptp-agent-roles`, `ptp-change-selector`).
Risk: low either way; effort: comparable; reversibility: worse when folded in, because unwinding it
means editing a load-bearing shared skill.

**Ship the contract together with its first consumer (merge this slice with `0034_02`).** Avoids
landing inert code and validates the contract against a real use immediately. Rejected on blast
radius and reviewability: the combined diff would span a new skill, a config family, a spec
amendment, *and* a three-beat restructure of `/ptp:plan-multiple` — reviewable only as a whole and
revertable only as a whole. The `0027_01` precedent shows the contract-first shape reviews
substantially better, and deliberate inertness is the point: this slice can be judged on its safety
argument alone, with no behavior to regress.

**Do nothing to the spec and fan out anyway from the outer session** (arguing that the outer session
is not `ptp-run-at-model` and so is not bound). Rejected as spec laundering: the outer session would
still be invoking `ptp-run-at-model` N times concurrently, which is exactly what the current
requirement's sequencing gloss forbids. Shipping behavior that contradicts a written spec is the
failure mode ptp exists to prevent. Effort: zero; risk: unacceptable.

## Design

**New skill — `skills/ptp-parallel-fanout/SKILL.md`.** A pure prose contract: no git, no spawn, no
CLI probe, edits nothing. It states (a) the four safety conditions, (b) config resolution for
`parallel.mode` / `parallel.maxConcurrency`, (c) the effective-decision rule combining the resolved
config with the per-invocation token, (d) the cap's batching semantics, (e) the deterministic
aggregation rule, (f) the join-then-gate rule, (g) the reserved dependency-wave variant, and (h) an
explicit "this slice defines the contract only — no consumer wiring" statement mirroring
`skills/ptp-agent-roles/SKILL.md`.

*The four conditions*, each a precondition a caller must establish **before** fanning out:
1. **Write sets provably disjoint by construction** — distinct filesystem subtrees known before the
   fan-out begins. Per-slice `openspec/changes/<id>/` folders with pre-allocated ids qualify;
   shared source code does not. Scoped to the member's *work product*, with one closed exception:
   writes into the shared `ptp-telemetry` store through that store's already-concurrency-safe
   protocols — the append-only ledger and its atomic-rename-initialized CSV dual-writes, and
   nothing by analogy — do not defeat the condition, so a telemetry-enabled fan-out is not
   disqualified by its own telemetry writes.
2. **No git state change in any member** — no branch cut, stash, checkout, or commit. The branch
   guard runs once, up front, in the outer session; members reach only its no-op path (a
   restatement of `skills/ptp-branch-guard/SKILL.md`'s existing workflow-agent rule).
3. **Order-independent aggregation** — results are joined and then sorted by ascending change id
   (story order) before any report is emitted, so output is byte-stable regardless of finish order.
4. **Join-then-gate** — a formerly fail-fast gate becomes "join every member, then gate the joined
   set", preserving the safety property and knowingly giving up the economy property.

A caller unable to establish all four **runs serially**; the contract is a caller obligation stated
in prose, with no runtime enforcement (ptp skills are prose contracts).

*Config resolution* follows `skills/ptp-agent-roles/SKILL.md` exactly: global
`~/.claude/ptp/config.json` then project `<repo>/.claude/ptp/config.json` overriding key-by-key;
any layer that is missing, key-absent, unparseable, or out-of-enum leaves the prior value; ultimate
fallbacks `off` and `3`. Never throws, never STOPs.

*Effective decision:* `parallel:on|off` (when present and valid) overrides the resolved
`parallel.mode` for that invocation only and persists nothing; absent token → resolved config;
`off` either way → strictly serial. All four conditions must hold **in addition**; `on` never
overrides a failed condition.

*Cap semantics:* at most `parallel.maxConcurrency` members run simultaneously. More members than
the cap are run in successive **batches**, each batch joined before the next begins — chosen over a
rolling window because it is trivially deterministic and the cost is negligible at the common N≤4.

**`ptp-config` extension.** Two registry entries at JSON paths `["parallel","mode"]` (kind `enum`,
values `off`/`on`, default `off`) and `["parallel","maxConcurrency"]` (kind `integer`, 1–10,
default `3`), with the `parallel` parent created when absent and a STOP-without-overwrite when an
existing `parallel` value is not an object — the same handling `codex` / `review` / `roles` /
`telemetry` already receive (`skills/ptp-config/SKILL.md` steps 3, 4, 5 and the error-handling
table). `openspec/specs/config/spec.md`'s *Requirement: Interactive config editor command* names a
parameter count and enumerates the set in three places; adding two keys requires updating it, and
doing so also repairs the pre-existing seven-vs-nine drift left by the `0032` telemetry slices.

**`run-at-model` spec amendment.** *Requirement: Run work in a single foreground subagent via the
Agent tool* is modified to keep "exactly one foreground subagent via the Agent tool" **per
invocation** verbatim, and to add that a command processing a multi-item unit of work MAY invoke
`ptp-run-at-model` once per item concurrently rather than in sequence when `parallel.mode` resolves
`on` and all four `ptp-parallel-fanout` conditions hold — with the per-change sequencing of
`/ptp:apply` and `/ptp:archive` explicitly excluded (both write shared trees — source files and
`openspec/specs/` respectively — so neither can establish condition 1). The prose gloss in
`skills/ptp-run-at-model/SKILL.md`'s hard-rule bullet is updated to match and to point at
`ptp-parallel-fanout`; because that bullet's worked example is `/ptp:archive epic:XXXX`, the same
bullet states the archive exclusion so the example is not read as licensing archive fan-out. The
sentence in `skills/ptp-archive-and-deploy/SKILL.md` that today cites that bullet as an
unconditional hard rule is re-grounded in condition 1, keeping its never-parallel conclusion.

**`parallel:` token.** Specified by reference: same two-stage detect-then-validate, lowercase-prefix
-only candidate rule, at-most-one-candidate, recognized-but-invalid-refuses, and outer-session
strip-before-use ordering as `ptp-run-at-model`'s `fast:` switch (§ *Optional caller-side `fast:`
switch*), with only the deltas stated (it overrides `parallel.mode` rather than requesting fast
mode; it is independent of both `fast:` and `model:`). Referencing rather than copying avoids the
multi-enumeration drift the config spec already forbids.

**Telemetry.** `openspec/specs/telemetry/spec.md` already carries *Scenario: Concurrent writers do
not corrupt the ledger* and mandates that no writer reads the ledger before writing and every write
is a single append of one complete line. The work here is a verification task producing a
documented note in `design.md` — no telemetry file or spec changes.

## Risks & edge cases

- **An inert contract can be subtly wrong.** Nothing exercises it until `0034_02`. Mitigated by
  slice 2 following immediately and by the contract being prose that slice 2 may refine.
- **Over-specification before measurement** (caps, batching, wave fallback). Mitigated by
  `parallel.mode` defaulting `off` and by the epic's explicit measure-then-flip plan using the
  `0032` telemetry pipeline.
- **Registry drift.** The config spec requires eight enumerations in `skills/ptp-config/SKILL.md`
  plus `commands/config.md` to agree; README is not spec-named but is kept in sync as documentation.
  A dedicated task walks that list; the pre-existing seven-vs-nine drift is corrected in the same
  pass. Only current-state enumerations are in scope — README's version-history entries record past
  counts and are never rewritten.
- **A too-wide amendment could accidentally licence parallel apply or archive.** The amended bullet's
  own worked example is `/ptp:archive epic:XXXX`, and `skills/ptp-archive-and-deploy/SKILL.md` cites
  that bullet as its justification for never fanning out. Mitigated by naming both `/ptp:apply` and
  `/ptp:archive` in the exclusion clause, a dedicated spec scenario per exclusion, and a task that
  re-grounds the archive skill's citation in condition 1.
- **Malformed config edge cases:** `{"parallel": "on"}` (wrong parent shape) → `/ptp:config` STOPs
  without overwriting; `{"parallel":{"maxConcurrency":0}}` or `-1`, `2.5`, `"3"`, `11` → invalid,
  the prior/default value stands and no command stops.
- **Both `parallel:on` and `parallel:off` in one argument** → invalid, the caller refuses and
  reports both candidates (never "last one wins") — inherited from the `fast:` contract.
- **Unhappy path:** if the telemetry verification finds concurrent appends are *not* safe, the
  correct response is to STOP and raise it as a separate change rather than patch telemetry here.

## Impact

- **Spec capabilities:** new `parallel-fanout` capability
  (`openspec/changes/0034_01_parallel-fanout-contract/specs/parallel-fanout/spec.md`); modified
  `run-at-model` (`openspec/specs/run-at-model/spec.md`); modified `config`
  (`openspec/specs/config/spec.md`). `telemetry` is verified against, not modified.
- **Backwards compatibility:** fully preserved. `parallel.mode` defaults `off` and no consumer reads
  it, so execution behavior is byte-identical with or without the new keys; only `/ptp:config`'s
  menu grows, by design.
- **Skills touched:** `skills/ptp-parallel-fanout/SKILL.md` (new), `skills/ptp-config/SKILL.md`
  (registry + its eight enumerations), `skills/ptp-run-at-model/SKILL.md` (the hard-rule bullet),
  `skills/ptp-archive-and-deploy/SKILL.md` (one citation re-grounded, no behavior change).
- **Docs:** README `## Configuration` gains a `parallel.mode` / `parallel.maxConcurrency` subsection
  and the skills table gains a `ptp-parallel-fanout` row; the README version history gains an entry.
- **Telemetry:** no change — a verified note only.
- **Migration:** none. Existing config files remain valid untouched.

## Success criteria

- `skills/ptp-parallel-fanout/SKILL.md` exists and states all four safety conditions, the cap and
  batching rule, the aggregation rule, the join-then-gate rule, the reserved wave variant, and an
  explicit no-consumer-wiring statement.
- A repository-wide search finds **no** command or skill that resolves or consumes `parallel.mode` /
  `parallel.maxConcurrency` for fan-out or scheduling control, and none that parses the `parallel:`
  token, other than `ptp-parallel-fanout`'s own definition — the slice is provably inert.
  `/ptp:config`'s registry entry, its current-value read, and its merge-write are editor surfaces,
  not consumers, and are expressly exempt.
- `/ptp:config` lists both new parameters, and setting either into a config file that already
  contains `codex.mode` preserves that value.
- Every `ptp-config` enumeration named by `openspec/specs/config/spec.md` lists the same eleven
  parameters.
- `openspec/specs/run-at-model/spec.md` (post-archive) permits concurrent per-item invocation under
  the stated conditions and still requires `/ptp:apply` and `/ptp:archive` to be sequential.
- `npx -y openspec validate 0034_01_parallel-fanout-contract --strict` passes.
- `/ptp:plan-multiple`, `/ptp:full-plan`, `skills/ptp-full/SKILL.md`, `/ptp:apply`, and
  `workflows/ptp-full-apply.js` are unchanged by this slice.
