# Design — 0034_01_parallel-fanout-contract

`proposal.md > Design` is the summary. This is the drill-down: the exact contract text shape, the
resolution order, why the amendment is worded the way it is, and the enumeration surfaces that must
be kept in sync.

## 1. Component boundaries

| Component | Owns | Does NOT own |
|---|---|---|
| `ptp-parallel-fanout` (new) | The four safety conditions; `parallel.*` resolution; the effective-decision rule; cap + batching; deterministic aggregation; join-then-gate; the reserved wave variant; the `parallel:` token's *deltas* | Spawning; effort directives; per-member telemetry; any command's flow |
| `ptp-run-at-model` (amended prose only) | One foreground main run per invocation; effort injection; `model:`/`fast:` token mechanics; the telemetry bracket | Whether N invocations overlap — that is now `ptp-parallel-fanout`'s call |
| `ptp-config` (extended) | The parameter registry, prompting, validation, safe merge-write | The meaning of `parallel.*` at runtime |
| `ptp-branch-guard` (unchanged) | Branch safety; the workflow-agent no-op path | Fan-out — condition 2 *cites* it, adds nothing to it |

The load-bearing framing: **each fan-out member is one `ptp-run-at-model` main run.** The outer
session starts the member in whichever direction `ptp-agent-roles` resolves — for `main=claude`, one
foreground Agent-tool subagent at the target model with the effort directive injected; for
`main=codex`, one write-capable `codex exec` run, which by the preserved requirement must **not** be
an Agent-tool subagent. Either way the member runs the wrapped command's work inline and never
starts a further main run, so a `claude` member consumes exactly one Agent level and the one-level
nesting rule holds. The invariant is therefore *one main run per invocation*, not "one foreground
subagent" — stating it the latter way would silently exclude the `main=codex` direction. What
changes is only that N such invocations overlap in time instead of queueing, which is precisely why
the amendment relaxes *sequencing* and not *one-run-per-unit-of-work*.

## 2. Resolution and decision order

```
1. Caller parses & strips `parallel:on|off` from its argument text (outer session,
   before change-id derivation, before branch-name derivation, before the branch guard).
   invalid candidate | ≥2 candidates  -> caller REFUSES and stops (nothing spawned)

2. Resolve parallel.mode:
     mode = "off"
     for path in [ ~/.claude/ptp/config.json, <repo>/.claude/ptp/config.json ]:
         if file exists and parses and obj.parallel?.mode in {on, off}: mode = obj.parallel.mode
     # missing file / absent key / parse error / out-of-enum -> keep prior value; never throw

3. Resolve parallel.maxConcurrency the same way; accept only an integer in [1, 10];
   anything else (0, -1, 2.5, "3", 11, null) leaves the prior value; ultimate fallback 3.

4. effectiveParallel = token if a valid token was present, else mode

5. Caller asserts all four safety conditions for THIS fan-out set.
   any condition unestablished -> run serially, regardless of effectiveParallel

6. effectiveParallel == on AND all four hold  -> fan out, capped at maxConcurrency
   otherwise                                  -> serial (today's behavior)
```

Step 5 before step 6 is deliberate: `parallel:on` is a *permission*, never an override of safety.
There is no token or config value that can make an unsafe fan-out run.

## 3. Why these four conditions and not fewer

Conditions 1 and 2 are **necessary for correctness** on a shared working tree: overlapping writes
corrupt files, and a concurrent git state change (a stash or checkout mid-flight) can pull the tree
out from under a sibling member. Conditions 3 and 4 are **necessary for determinism and for the
gate's meaning**: without 3 the report's content depends on scheduling, making runs
non-reproducible and diffs noisy; without 4 a fan-out silently loses the gate that fail-fast used
to provide.

Condition 4 is the only one that trades something away. Under fail-fast, a failing item stops later
items from *starting*. Under fan-out they have already started, so the gate must move to "join all,
then gate". This keeps the **safety** property — never proceed past a failed gate — and gives up
only the **economy** property. That trade is stated explicitly in the contract so a future reader
does not mistake it for an oversight.

## 4. Cap semantics: batching, not a rolling window

With `maxConcurrency = 3` and 7 members: `[1,2,3]` join, `[4,5,6]` join, `[7]` join. A rolling
window (start member 4 the instant any of 1-3 returns) would finish marginally sooner but makes the
observable interleaving depend on completion times, which complicates condition 3's reasoning and
any future telemetry attribution. At the common N ≤ 4 with cap 3 the difference is at most one
straggler wait. Batching is specified; a rolling window is explicitly **not** forbidden as a future
optimization, but it is not the contract today.

Aggregation is unaffected by batching: every batch's results accumulate into one set, sorted by
ascending change id once at the end.

## 5. Wording of the `run-at-model` amendment

The current requirement's operative sentence is:

> … SHALL spawn exactly **one foreground subagent via the Agent tool** … In that direction it SHALL
> NOT use a background Workflow and SHALL NOT fan out to multiple subagents for a single command
> invocation.

Three properties of the amendment matter:

1. **The single-run clause survives verbatim.** "One foreground subagent per *invocation*" and "no
   background Workflow" are untouched. A fan-out is N invocations, not one invocation with N
   subagents — so no member ever violates the original clause.
2. **Only the sequencing gloss widens.** The added sentence attaches conditions (`parallel.mode` on
   **and** all four `ptp-parallel-fanout` conditions) to concurrency; absent either, sequencing is
   still mandatory.
3. **`/ptp:apply` and `/ptp:archive` are excluded by name.** The `/ptp:apply` requirement already
   says "**sequentially** — one change fully applied before the next". The amendment restates that
   this is *not* relaxed, because condition 1 cannot be established over shared source files. The
   same holds for `/ptp:archive`, whose members merge deltas into the shared `openspec/specs/` tree
   — and which is doubly worth naming because it is the *worked example* inside the very bullet
   being amended (`/ptp:archive epic:XXXX`) and because `skills/ptp-archive-and-deploy/SKILL.md`
   cites that bullet as the hard rule behind its "never a parallel fan-out" sentence. A dedicated
   scenario asserts each exclusion, so a future reader cannot infer permission by omission, and the
   archive skill's citation is re-grounded in condition 1 rather than left quoting an amended rule.

## 6. Token specification by reference

`skills/ptp-run-at-model/SKILL.md` § *Optional caller-side `fast:` switch* already defines: the
boolean grammar, two-stage detect-then-validate, the lowercase-prefix-only candidate rule (so
`Parallel:on` falls through as absent, while `parallel:ON` refuses), the at-most-one-candidate rule
with all-candidates reporting, and the outer-session strip-before-use ordering with its two stated
reasons. `ptp-parallel-fanout` cites that section and states only:

- `parallel:on|off` overrides the resolved `parallel.mode` for one invocation; nothing persists.
- It is independent of `fast:` and `model:` — all three may appear together, all are stripped, and
  an invalid candidate of any kind refuses.
- Absent → resolved config applies (unlike `fast:`, where absent and `off` are identical, here
  absent means "use config" and `off` means "serial regardless of config" — the one behavioral
  delta worth stating).

Copying the ~60 lines instead would create precisely the multi-enumeration drift that
`openspec/specs/config/spec.md` already forbids for the parameter registry.

## 7. Enumeration surfaces to keep in sync

`openspec/specs/config/spec.md` requires the registry array, the parameter-count sentence, the
selection menu, the parent-shape validation rules, the per-kind value-selection subsections, the
safe-merge-write parent-creation clause, the error-handling table, and the hard rules — all in
`skills/ptp-config/SKILL.md` — plus `commands/config.md`, to list the same set. README is not named
by the spec but is kept in sync as documentation. Adding `parallel.mode` and
`parallel.maxConcurrency` therefore touches eight sites in one file plus two more files.

Only **current-state** enumerations are in scope. README's `## Version history` table records the
registry count as it stood at each past release ("registry now seven/eight/nine parameters"); those
entries are history and are never rewritten by a later count change.

The spec's own count sentence currently reads "seven parameters" and enumerates seven, while the
skill registry already holds nine (`telemetry.port` and `telemetry.retentionDays` were added by
`0032_02` / `0032_04` as separate requirements without updating the count sentence). This slice
sets the spec's enumeration to the full **eleven**, repairing that drift as a direct consequence of
the requirement it is already obliged to satisfy.

## 8. Telemetry under concurrency — verification result

`openspec/specs/telemetry/spec.md` states, in *Requirement: The run ledger is append-only and
records one run window per main run*: "Every write SHALL be a single append of one complete line. No
writer SHALL ever read the ledger before writing to it, and no writer SHALL modify or rewrite an
existing line — so concurrent writers cannot produce a lost update or a partially overwritten
record", and carries *Scenario: Concurrent writers do not corrupt the ledger*. The `runs.csv`
dual-write additionally specifies a uniquely-named-temp-plus-atomic-rename initialization precisely
to survive two writers racing to create the header.

**Conclusion: no telemetry change is required by fan-out.** The existing protocol was already
written for concurrent writers. The verification task records this finding; if a future reading
finds a gap, the contract's instruction is to STOP and raise a separate change rather than patch
telemetry from this slice.

**Every shared path a fan-out member writes when `telemetry.mode` is `on`** — the full enumeration
that condition 1's exception must cover, each already specified concurrency-safe, and every one of
them **inside `<telemetry.root>/`**, so the exception needs no entry outside the telemetry store:

| Shared path | Write shape | Why concurrent-safe as specified |
|---|---|---|
| `<telemetry.root>/<epic>/runs.ndjson` | single append of one complete line, twice per run (open + close) | *The run ledger is append-only and records one run window per main run*: no writer reads before writing, no writer rewrites an existing line |
| `<telemetry.root>/<epic>/runs.csv` | one-time header init, then single-line data appends | *A flat CSV view is dual-written alongside the ledger*: header written to a uniquely named temp file in the same directory, moved in by a create-only (no-clobber) rename, so the file never exists headerless; the rename's loser discards its temp file and appends |
| `<telemetry.root>/.gitignore`, `<telemetry.root>/.gitattributes` | create-if-absent on every gated write | *The store root carries its own git policy*: creation is specified **idempotent** — an existing file is left untouched — so racing creators converge |
| `<telemetry.root>/`, `<telemetry.root>/<epic>/` (and `_unattributed/`) | lazy directory creation | *Telemetry writes are fire-and-forget*: directories are created lazily and every error is swallowed, so a racing creator is a no-op, never a failure |

A member writes no *other* shared path on telemetry's behalf: the `raw/*.ndjson` and `spans.csv`
stores are written **only by the receiver**, never by a `ptp-run-at-model` bracket, and the
receiver is a single long-lived process outside the fan-out.

**Why this forces a scoping clause in condition 1.** With `telemetry.mode` on, every member's
`ptp-run-at-model` bracket writes into the *shared* per-epic telemetry store — appending ledger lines
and their CSV dual-write rows — so a literal reading of "each member's write set is a distinct
filesystem subtree" would fail for every telemetry-enabled fan-out, making the whole contract inert
exactly when it is being measured. Condition 1 is therefore scoped to the member's **work product**,
with a closed exception for the `ptp-telemetry` store's own protocols — every path in the table
above: the append-only ledger, the CSV dual-write whose uniquely-named-temp-plus-atomic-rename
initialization exists precisely for racing writers, the idempotent create-if-absent policy files,
and the lazy directory creation. Naming only the ledger would have left the CSV path outside the
exception and reintroduced the same contradiction. The exception is deliberately narrow: it covers the telemetry
store and admits nothing by analogy — a future shared store cannot qualify by resembling it, and
must be added by an explicit amendment to this contract.

## 9. Data / contract changes

| Surface | Change |
|---|---|
| `~/.claude/ptp/config.json`, `<repo>/.claude/ptp/config.json` | New optional `parallel` object with `mode` (`"on"`/`"off"`) and `maxConcurrency` (integer 1-10). Absent everywhere by default. |
| `ptp-config` registry | +2 entries (9 → 11) |
| Command argument grammar | `parallel:on` / `parallel:off` token defined; **no command parses it in this slice** |
| Spec capabilities | +1 new (`parallel-fanout`), 2 modified (`run-at-model`, `config`) |

No migration: files without a `parallel` key resolve to the documented defaults.

## 10. Rollback

Delete `skills/ptp-parallel-fanout/SKILL.md`, revert the two `ptp-config` registry entries and their
eight enumeration sites, revert the `run-at-model` spec/skill prose, and revert the README additions.
Because no consumer reads any of it, rollback cannot break a live flow. A user who already wrote
`parallel.*` into a config file is unaffected — unknown keys are ignored by every ptp reader.
