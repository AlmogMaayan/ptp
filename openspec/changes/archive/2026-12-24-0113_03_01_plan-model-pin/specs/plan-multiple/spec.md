## MODIFIED Requirements

### Requirement: plan-multiple runs as three outer-session beats

`/ptp:plan-multiple` SHALL be structured as three beats:

1. **Beat 1 — outer session**, in this order: parse and strip the per-invocation `parallel:on|off`
   token **unless an orchestrating command supplied a pre-resolved parallel posture, in which case
   this parse SHALL be skipped** (the orchestrator already stripped the token, so there is none to
   find); allocate the epic via `ptp-change-selector`; read `models.plan`;
   run the `ptp-branch-guard` preamble once; run step 1's gather-and-gate including the guaranteed-abort "implementation already started" STOP.
   Epic allocation SHALL precede the guard because the guard derives a fresh-request branch name
   from the allocated epic — the leaf `epic-XXXX`, under the branch-name shape `ptp-workspace` owns.
   No main run of any kind SHALL be started before this beat completes.
2. **Beat 2 — one `ptp-run-at-model` main run at the `opus.high` target**, in whichever direction
   `ptp-agent-roles` resolves: when the main agent is `claude`, one foreground `opus.high` Agent-tool
   subagent; when it is `codex`, one write-capable `codex exec` run at the resolved
   `codex.model`/`codex.reasoningEffort`. Run step 2 (autonomous decompose brainstorm)
   and step 3 (split-or-fall-back decision). Step 4 (preserve the monolith's `brainstorm.md`, then
   delete the monolithic change folder) SHALL run **only** when step 3 decided to split; when step 3
   falls back to a single `/ptp:plan`, beat 2 SHALL return the fallback sentinel **without**
   preserving or deleting anything, exactly as the pre-change command's fallback does. Beat 2 then
   **returns the ordered slice list as structured output**, and SHALL NOT perform per-slice planning.
3. **Beat 3 — outer session.** Run one `/ptp:plan` main run per slice, join them, verify each slice's
   cross-reference line, and emit the step-6 report.

Each beat-3 member SHALL be exactly **one `ptp-run-at-model` main run**, started by the outer session
in whichever direction `ptp-agent-roles` resolves: when the main agent is `claude`, one foreground
Agent-tool subagent at the target model with the effort directive injected; when the main agent is
`codex`, one write-capable `codex exec` main run. In either direction the member SHALL run
`/ptp:plan`'s steps 2-6 **inline in its own context**, and SHALL NOT invoke `ptp-run-at-model` and
SHALL NOT start any further main run — no Agent, no Workflow, no nested `codex exec` — so a `claude`
member consumes exactly one Agent nesting level. Each SHALL run at its *plan target* (or its
`codex.model`/`codex.reasoningEffort` equivalent under `codex`): a slice's `effort.md` does not exist
at planning time.

The member prompt SHALL carry the slice id, its scope paragraph, its dependency notes, the
cross-reference line to record, the run-inline / start-no-further-main-run directives above, a
statement that the member's `ptp-branch-guard` check is a no-op and it must not launch
`ptp-branch-prep`, and the prohibition on running `/ptp:apply`.

#### Scenario: Per-slice planning runs in the outer session

- **WHEN** `/ptp:plan-multiple` reaches per-slice planning
- **THEN** the runs are spawned by the outer session, one per slice, rather than by the beat-2
  subagent — so no member is a second nesting level

#### Scenario: A member never spawns again

- **WHEN** a beat-3 member runs `/ptp:plan`'s steps 2-6
- **THEN** it runs them inline in its own context, invoking `ptp-run-at-model` for none of them and
  starting no further main run — no Agent, no Workflow, no nested `codex exec`

#### Scenario: The guaranteed abort still precedes every spawn

- **WHEN** step 1 finds that implementation has already started on the monolithic change
- **THEN** the command STOPs in beat 1 without spawning the beat-2 subagent and without spawning any
  beat-3 member

#### Scenario: Beat 1 skips the token parse when a posture was supplied

- **WHEN** an orchestrating command invokes `/ptp:plan-multiple` with stripped request text and a
  pre-resolved parallel posture
- **THEN** beat 1 performs no `parallel:` parse or strip, and the rest of its ordering — epic
  allocation, branch guard, step 1's gather-and-gate — is unchanged

#### Scenario: A pinned split runs every member at the entry

- **WHEN** `models.plan` is `sonnet.high` and beat 2 returns two slices
- **THEN** both members run at `sonnet.high`, each member's target line starts with its slice id, and beat 2 ran at `opus.high`
