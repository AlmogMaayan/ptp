# Design — 0034_02_plan-multiple-fanout

`proposal.md > Design` is the summary. This is the drill-down: the exact control flow, the handoff
contract, the member prompt, and the equivalence argument for the serial path.

## 1. Control flow, before and after

**Before**

```
outer:  branch guard (once) | epic allocation | step 1 gather-and-gate  [guaranteed-abort STOP]
  \
   +-- subagent(opus.high) ── step 2 decompose
                             step 3 split-or-fallback
                             step 4 preserve + delete monolith
                             step 5 for each slice: inline Skill ptp:plan   <-- SERIAL, un-fan-out-able
                             step 6 report
```

**After**

```
outer:  parse+strip parallel: (and fast:) | epic allocation | branch guard (once)
        | step 1 gather-and-gate  [guaranteed-abort STOP]
        (allocation precedes the guard: the guard names a fresh-request branch ptp/epic-XXXX)
  \
   +-- BEAT 2: one main run @ opus.high ── step 2 decompose
       (claude: Agent subagent | codex: codex exec)
                                      step 3 split-or-fallback
                                      step 4 preserve + delete monolith  (SPLIT PATH ONLY)
                                      RETURN structured slice list  <-- new terminal
                                             (or PLAN-MULTIPLE-FALLBACK, monolith untouched)
  /
outer:  BEAT 3 ── assert 4 conditions
                  resolve effective parallel decision
                  spawn 1 member per slice (concurrent, capped | or serial)
                  join all
                  verify cross-reference lines (serial)
                  step 6 report, sorted ascending by change id
```

The only structural move is step 5 crossing the subagent boundary outward. Steps 2-4 and 6 keep
their content; step 6 additionally gains an explicit sort and a per-member outcome list.

## 2. Why the move is required (not merely preferred)

`skills/ptp-run-at-model/SKILL.md` documents one-level Agent nesting; `skills/ptp-branch-guard/SKILL.md`
states workflow agents must reach only the no-op path; and `commands/plan-multiple.md:57-62` already
spells out the consequence — the per-slice `ptp:plan` must be an *inline Skill invocation*, and
converting it to a nested spawn is explicitly forbidden. The subagent occupies level 1. Therefore the
only site that can spawn N members is the outer session, and getting the members there requires the
beat split. No amount of `parallel.mode` makes the old shape work.

Each member then satisfies the amended `run-at-model` requirement individually: the outer session
starts it as exactly one main run in whichever direction `ptp-agent-roles` resolves, and it runs
`/ptp:plan`'s steps 2-6 inline without starting a further main run. The invariant is **one main run
per member**, not "one foreground subagent" universally — at the default `roles.main=claude` that
main run is a foreground Agent-tool subagent at the target model with the effort directive injected,
so one member = one Agent level; at `roles.main=codex` it is a write-capable `codex exec` run and no
Agent level is consumed at all. Concurrency changes only whether those invocations overlap.

## 3. Beat-2 → beat-3 handoff contract

Beat 2's return value is prose relayed from a subagent, so the format must be unambiguous to parse
and hard to produce by accident.

```
PLAN-MULTIPLE-SLICES
<change-id> | depends: <- | id[, id]*> | scope: <single-line scope>
...
```

```
PLAN-MULTIPLE-FALLBACK
<id-or-request>          <-- exactly one non-empty line
```

On the fallback path the outer session invokes `/ptp:plan` **once**, with that payload, as an
ordinary top-level command invocation — it is `/ptp:plan` that then runs its own `ptp-run-at-model`
main run at its own target, so the deterministic-model guarantee the pre-change inline fallback had
is preserved, and beat 3's member contract does not apply.

Rules:

- The first non-empty line MUST be exactly one of the two sentinels.
- Under `PLAN-MULTIPLE-SLICES`, each subsequent non-empty line is one slice, in ascending story
  order, with three pipe-delimited fields in fixed order. There MUST be **at least two** — step 3's
  split rule is "≥ 2 independently-shippable slices", so a one-slice list is not a split; that
  decision must come back as `PLAN-MULTIPLE-FALLBACK` instead, and a one-line slice list is a
  refusal.
- `depends:` is either the single character `-` (none) or one or more lower-story ids separated by
  `, ` (comma-space) with no trailing separator; any other dependency syntax is a malformed line. A
  forward or self reference is invalid.
- Slice ids MUST be unique and strictly ascending in story order. A repeated id would put two members
  on the same change folder and defeat safety condition 1 outright, so it is a refusal, not a
  de-duplication.
- Under `PLAN-MULTIPLE-FALLBACK` there MUST be exactly one non-empty payload line. An empty or
  multi-line payload is a refusal — otherwise a sentinel-bearing but contentless return would slip
  past every other check and hand `/ptp:plan` an undefined argument.
- The scope field is collapsed to a single line (the subagent's paragraph, newlines removed) because
  the line-per-slice format cannot survive embedded newlines.
- Scope is the **last** field, and the parse splits on the first two `|` characters only, so the
  remainder of the line — including any further `|` — is the scope verbatim. The id and `depends:`
  fields, which are parsed strictly, may never contain `|`.
- **Any deviation — a missing sentinel, fewer than two slice lines under `PLAN-MULTIPLE-SLICES`, a
  malformed line, a duplicate or out-of-order id, a forward dependency, or an empty/multi-line
  `PLAN-MULTIPLE-FALLBACK` payload — is a refusal.** The outer session reports it and stops. It never
  proceeds with a partial list, and never reports "no slices" as success.

Rationale for a sentinel rather than free prose: beat 3's entire input is this return, and a
mis-parse would silently plan the wrong set of slices — the one failure mode that would be invisible
in the final report.

## 4. Member run contract

Each member is started by the outer session as one main run, in the direction `ptp-agent-roles`
resolves (`claude` ⇒ a foreground Agent-tool subagent; `codex` ⇒ a write-capable `codex exec` run),
with:

- **model**: `opus.high` — the target `/ptp:plan` already states for its own steps 2-6. A slice's
  `effort.md` cannot be the target here because it does not exist yet; producing it is part of what
  the member does. In the `codex` direction the equivalent target is the resolved
  `codex.model`/`codex.reasoningEffort`, per `ptp-run-at-model`.
- **effort**: in the `claude` direction, injected as a prompt directive (the Agent tool has no effort
  parameter), per `ptp-run-at-model`.
- **prompt**, which MUST carry, verbatim in intent:
  - the slice id, its scope paragraph, and its dependency notes (so the member's own autonomous
    brainstorming stays scoped to that slice);
  - the cross-reference line the member should place in its `proposal.md`;
  - *you are already the `ptp-run-at-model` main run for this slice — run `/ptp:plan`'s steps 2-6
    **inline** in your own context;*
  - *do NOT invoke `ptp-run-at-model`; do NOT start any further main run — no Agent, no Workflow, no
    `codex exec`;*
  - *your `ptp-branch-guard` check is a no-op — HEAD is already on the feature branch; do NOT launch
    `ptp-branch-prep`;*
  - *do NOT run `/ptp:apply`.*

Omitting the "do not invoke `ptp-run-at-model`" line would re-introduce the second nesting level the
whole restructure exists to avoid — it is the single most load-bearing sentence in the member prompt.

## 5. The four conditions, established concretely

| Condition | How beat 3 establishes it |
|---|---|
| 1. Write sets provably disjoint | Every member's **work product** is only `openspec/changes/<its own id>/`; ids are pre-allocated in beat 2, so there is no allocation race and no two members can target the same folder. When `telemetry.mode` is `on`, members additionally append to the shared `ptp-telemetry` store — the contract's closed, enumerated exception (append-only NDJSON plus the atomic-rename CSV dual-write), which by `0034_01` does not defeat this condition. No other shared path is written. |
| 2. No git state change in members | The branch guard ran once in beat 1. Members are told their guard is a no-op and must not launch `ptp-branch-prep`. Nothing in `/ptp:plan`'s steps 2-6 stashes, checks out, commits, or branches. |
| 3. Order-independent aggregation | Results are collected into one set and sorted by ascending change id before verification or reporting. Nothing reads a sibling's output. |
| 4. Join-then-gate | Cross-reference verification and the step-6 report run only after every member has returned. There is no early stop; a failing member is recorded and the join still completes. |

If any of these cannot be asserted for a given run, beat 3 runs serially — the contract's stated
caller obligation.

## 6. Serial-path equivalence

With `parallel.mode` off (default) or `parallel:off`:

- members run in ascending story order, one at a time, each fully finishing — including its
  `openspec validate <id> --strict` — before the next starts;
- cross-reference verification and the report are unchanged;
- the report's sort is a no-op because completion order already equals story order.

One deliberate divergence: failure handling is join-then-gate on the serial path too — a failing
member does not stop the members after it. The pre-change command never specified serial failure
handling, and giving the two paths different failure semantics would create exactly the second code
path this restructure exists to avoid.

So on the all-members-succeed path the serial run produces the same artifacts and the same report
content as the pre-change command.
The one genuine behavioral difference is *where* the members run (outer session rather than inside
the beat-2 subagent) — invisible in the output, and required by the nesting rule regardless.

The deliberate consequence: the report's content is a **pure function of the joined member results
plus beat-2's terminal metadata** (the slice list and the monolith-deletion outcome, both fixed
before any member starts) — sort by change id, then render — so permuting completion order cannot
change a byte of it. That
determinism, not byte-identity between two independent LLM-authored runs, is the observable form of
safety condition 3 and what an audit of the command text can actually check.

## 7. Concurrency, cap, and batching

Delegated wholesale to `ptp-parallel-fanout`. The contract *permits* fan-out; this command *takes*
that permission — with the effective decision `on` and all four conditions established, members run
concurrently rather than optionally so. Within that: at most `parallel.maxConcurrency` (default 3)
members run simultaneously; more members run as successive batches, each joined before the next begins; the
sort happens once at the end across all batches. This command restates none of it — it cites the
skill, consistent with how `commands/plan-multiple.md` already cites `ptp-branch-guard` and
`ptp-change-selector` rather than restating their rules.

## 8. Token handling in beat 1

`parallel:on|off` is parsed and stripped in the outer session before the change-id/request
classification and before branch-name derivation, per the strip-before-use ordering the contract
inherits from `ptp-run-at-model`'s `fast:` switch. The two reasons are the ones that section already
gives: a leftover token could contaminate a derived description or be misread as a selector, and an
invalid token must abort before a branch is cut.

`fast:` continues to be parsed independently and unchanged. Both may appear; both are stripped; an
invalid candidate of either kind refuses. `model:` is **not** added to this command.

## 9. Failure modes and their handling

| Failure | Handling |
|---|---|
| Invalid/duplicated `parallel:` token | Refuse in beat 1, before the branch guard and before any spawn; report all candidates. |
| Step-1 "implementation already started" | Unchanged guaranteed-abort STOP in beat 1; nothing is spawned. |
| Beat-2 return unparseable / sentinel missing / fewer than two slices / duplicate or out-of-order id / empty fallback payload | Refusal. Never "planned nothing" (or a one-slice pseudo-split) reported as success, and never a `/ptp:plan` invoked with an undefined argument. |
| Beat-2 returns `PLAN-MULTIPLE-FALLBACK` | Step 4 never ran, so the monolithic folder is intact; beat 3 is skipped; the outer session invokes `/ptp:plan` once as an ordinary top-level command (which runs its own `ptp-run-at-model` main run) and reports that no split was needed. |
| One member fails or refuses (serial or parallel) | Join still completes — later members are not stopped on either path; the report lists that member as failed. If it left no `proposal.md`, that slice is recorded as cross-reference-unverified — no proposal is created for it. The overall result is not reported as success and no `/ptp:apply` next command is offered. |
| A member's `openspec validate --strict` fails | Surfaces as that member's failure through the same path. |
| Rate limit / throttling under fan-out | Bounded by the cap; a throttled member surfaces as a member failure, and `parallel:off` is the documented escape hatch. |

## 10. Rollback

Revert `commands/plan-multiple.md` and the `plan-multiple` spec delta. Because slice `0034_01`'s
contract has no other consumer, reverting this slice returns ptp to fully serial planning with the
`parallel.*` keys once again inert. No data or config migration is involved; a user who set
`parallel.mode=on` simply has no consumer again.
