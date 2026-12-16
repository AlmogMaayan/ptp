# telemetry — delta for `0049_03_full-apply-review-agent-effort`

One requirement is modified, for two reasons this slice creates and cannot avoid:

1. **A story may now make three `agent()` calls, not two.** The requirement's governing rule is already
   per-call (*"one per `agent()` call in call order"*), so the rule itself needs no change — but its
   supporting prose (*"the apply agent and the review agent alike"*, *"a story that ran two agents
   surfaces two windows"*) and its scenario *The workflow returns timings and writes nothing* (which
   asserts *"a `timings` array of two entries"*) are written for the two-call story and read as a cap.
   Left alone, they would normatively contradict this change's *An escalated re-spawn contributes one
   more timing entry* requirement, and the shipped `openspec/specs/` tree would assert both two and
   three for the same story.
2. **The review prompt's wording changes for every run.** The requirement's telemetry-off clause and its
   *Telemetry off leaves the workflow byte-identical* scenario say the workflow's *"prompts"* / *"both
   agent prompts"* are *"byte-identical to their pre-change form"*. That obligation is about **the
   telemetry capability's own footprint** — telemetry adds no note when off — not a freeze on the review
   prompt string for all time. This slice rewrites the review prompt's effort clause and adds a
   running-model line regardless of telemetry, so the clause is re-scoped to say what it means. This is
   the same correction the `fast-mode` delta in this change makes to its own byte-identity clause, for
   the same reason.

**Scope note.** The body below is reproduced **verbatim** except for the substitutions named above. No
obligation is weakened, the per-call rule is untouched, the minted-id propagation and the
sole-writer/reconciliation rules are untouched, and no scenario is deleted — the two-entry scenario is
**narrowed to the two-call story it describes** and a companion scenario is added for the three-call
story.

## MODIFIED Requirements

### Requirement: The workflow fan-out measures timing without writing files

Because the workflow sandbox cannot read configuration, the **launching skill** SHALL resolve
`telemetry.mode` before launching and, **only when it resolves to `on`**, SHALL add a top-level
`telemetry: true` property to the workflow's `args`; when it does not, the property SHALL be **omitted
entirely**, leaving `args` byte-identical to today's. The workflow SHALL read it by strict boolean
identity (`=== true`), exactly as the existing `fast` argument is read, so an omitted property is simply
false. When it is not `true`, the workflow SHALL capture no timestamp, mint no `run_id`, inject nothing
into any agent prompt, and return per-story records of exactly the shape it returns today — so with
telemetry off the workflow's arguments, prompts, result shape, and behavior carry **nothing this
capability contributed**. That byte-identity obligation is scoped to **this capability's own footprint**
— with telemetry off it adds no property, no timestamp, no id, and no prompt text — and is **not** a
freeze on the agent prompt strings for all time: a later capability MAY change a prompt's wording for
its own reasons without violating it, provided telemetry still contributes nothing when off.

When it is `true`, the workflow's per-story result SHALL carry the measurements in a property named
`timings`, an array of objects each carrying exactly `run_id`, `t_start`, `t_end`, and `agent_label`,
one per `agent()` call in call order, **however many such calls the story made**. Naming the shape here
rather than leaving it to the implementer is
deliberate: the workflow produces it and the launching skill consumes it, and they are edited as
separate files. The halted per-story record SHALL carry the same `timings` property, holding **one entry
per `agent()` call that actually ran** before the halt — the apply agent's entry for a story halted at
apply, and the apply plus review entries (plus the escalated review's, when one ran) for a story halted
after a review call. The per-call rule is not suspended by a halt; a halted story surfaces fewer entries
only because fewer calls were made, never because entries are withheld.

When the boolean is `true`, `workflows/ptp-full-apply.js` SHALL capture a start and end timestamp around
each `await agent(...)`
call — the apply agent and **every** review agent alike, including a re-spawned one — and SHALL surface
them **per measured agent**, not
per story: the per-story result record SHALL gain one timing entry per `agent()` call, each carrying
that call's own `t_start`, `t_end`, and `agent_label`, so a story that ran two agents surfaces two
windows and a story that ran three surfaces three. A story whose apply agent did not complete SHALL
still surface that agent's measured window,
because the halted run is exactly the one worth inspecting. The workflow SHALL NOT write any file.

This division SHALL be documented with its cause: the workflow sandbox exposes only `agent()`, `log()`,
and `args`, with no `fs`, `require`, `import`, `child_process`, or `process`, so a file write from
inside the workflow is not possible. The launching skill — which has `Bash` — SHALL append the ledger
rows from the workflow's return value after it returns.

Because the workflow's agents report their own enums rather than the relay's three terminal states, the
launching skill SHALL map every one of them onto a writable `outcome`, with no unmapped case: an apply
agent's `completed` and a review agent's `BOTH_PHASES_DONE` map to `completed`; an apply agent's
`blocked` and a review agent's `PHASE1_CAP` / `PHASE2_CAP` map to `needs-human-action`, since each halts
the run pending a human decision; an apply agent's `failed` maps to `refused`; and a missing or
unparseable agent result — the `null` the workflow already tolerates — maps to `needs-human-action`. A
review agent's `FIX_TARGET_ESCALATION` SHALL map to `needs-human-action` on the **rare** path where it
reaches the launching skill at all — the workflow consumes that state before its gate, so it normally
never surfaces — and SHALL NOT map to `completed`. No
workflow-derived row SHALL be written with an empty `outcome` on its close line.

The workflow SHALL continue to import nothing, to call only `agent()` and `log()`, to keep `meta.name`
unqualified as `ptp-full-apply`, and to keep its `agentType` values plugin-qualified, preserving the
`workflow-packaging` capability's guarantees.

Because both the launching skill and a spawned agent may write rows for the same run, the workflow SHALL
mint that run's `run_id` at the moment it captures `t_start`, SHALL inject it into the spawned agent's
prompt so the agent writes its own rows under that exact id, and SHALL return it in the agent's timing
entry so the launching skill appends under the same id. The spawned agents' own contracts
(`agents/ptp-apply.md`, `agents/ptp-review.md`) SHALL be updated to use a `run_id` supplied in their
prompt and never to mint one, and SHALL write no telemetry row when none is supplied — without that,
the reconciliation below would be unreachable in practice.

The spawned agent's write SHALL be scoped to exactly **one open line** under the supplied `run_id`: it
writes no close line and **no CSV row**. Its only purpose is crash visibility — leaving a trace when the
workflow dies before the launcher can append anything — and it is optional, so an agent that writes
nothing costs only that visibility. The launching skill SHALL be the **sole** writer of the close line
and of the CSV row for workflow runs, which is what keeps `runs.csv` at one row per closed run even when
a run has two ledger writers. Rows sharing a `run_id` SHALL then reconcile to
a single run rather than duplicating. Injecting a minted id is what makes this reconciliation possible;
having each writer derive its own id from its own timestamps would not.

#### Scenario: The minted run id is propagated, not re-derived

- **WHEN** the workflow captures `t_start` for an `agent()` call
- **THEN** it mints that run's `run_id` once, passes it into the spawned agent's prompt, and returns it
  in the timing entry, so the spawned agent and the launching skill both write under that identical id
  rather than each deriving one from its own clock reading

#### Scenario: Telemetry off leaves the workflow free of telemetry

- **WHEN** the launching skill resolves `telemetry.mode` to anything other than `on` and launches the
  workflow
- **THEN** the `telemetry` property is absent from `args` entirely, no timestamp is captured, no
  `run_id` is minted or injected into any agent prompt, no `timings` property appears, and neither agent
  prompt carries any telemetry-contributed text — the arguments and every per-story result record being
  exactly what they would be if this capability did not exist, which is an obligation on telemetry's own
  footprint and not on the prompt wording another capability owns

#### Scenario: A two-agent story returns two timings and writes nothing

- **WHEN** `workflows/ptp-full-apply.js` completes a story that ran exactly two agents — its apply agent
  and a single review agent that did not escalate
- **THEN** its per-story result carries a `timings` array of two entries — one for the apply agent and
  one for the review agent, each with its own `run_id`, `t_start`, `t_end`, and `agent_label` — and the
  file contains no `require`, `import`, `fs`, or `child_process` reference

#### Scenario: A story halted after its review still surfaces every call it made

- **WHEN** a story is halted because its review returned an unhonorable `FIX_TARGET_ESCALATION`, or
  because the escalated review did not converge
- **THEN** its halted per-story record's `timings` array holds one entry per `agent()` call that ran —
  apply and the first review, plus the escalated review's entry when one was spawned — rather than the
  apply entry alone

#### Scenario: A three-agent story returns three timings under the same per-call rule

- **WHEN** `workflows/ptp-full-apply.js` completes a story whose review agent was re-spawned once, so the
  story made three `agent()` calls
- **THEN** its per-story result carries a `timings` array of three entries in call order — apply, the
  first review, and the re-spawned review — each with its own `run_id`, `t_start`, `t_end`, and a
  distinct `agent_label`, because the per-call rule counts calls and not agent roles
