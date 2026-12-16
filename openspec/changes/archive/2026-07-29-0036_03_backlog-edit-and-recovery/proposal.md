# 0036_03_backlog-edit-and-recovery

## Why

Slices `0036_01` and `0036_02` give the backlog a schema, a view, and an add command — but every
entry they create is write-once. Nothing can change a title, retract a wrong dependency edge, reset a
`blocked` epic, cancel an abandoned one, or — the case that actually matters — recover an entry left
stranded `in-progress` by a killed `/ptp:backlog-run` session.

That last case is not a convenience gap. The epic brainstorm's §4.1 establishes that a crashed run
can leave real change folders on disk that no backlog entry points at, and that the *only* thing
making them recoverable is the durable `runBaseline` snapshot the runner wrote before `/ptp:full`
started. Something has to consume that baseline, attribute the recovered folders, and settle the
entry — and it has to do so through a gate, because the obvious action (reset to `pending`) would
silently re-run an epic whose change folders already exist. `/ptp:backlog-edit` is that consumer.
Without it the backlog accumulates entries that can never be corrected and stale `in-progress`
entries that can never be cleared.

## What Changes

- Add `commands/backlog-edit.md` — a thin command taking exactly one backlog id plus a free-text
  edit instruction, running its work as one `ptp-run-at-model` main run after the `ptp-branch-guard`
  preamble, and landing every mutation of one invocation in a **single** whole-file write.
- Extend `skills/ptp-backlog/SKILL.md` (created by `0036_01`) **additively** with the two bodies of
  methodology this slice owns: the **status transition table with its guards**, and the
  **recovery/reconciliation machinery**. The command stays thin; the skill stays the single source of
  truth for the schema's status semantics, so `0036_04`'s runner reads the same table rather than
  restating it.
- Enforce the full §5 transition table on every edit: the four user-performed transitions are
  permitted (subject to their guards), every runner-only transition (`pending → in-progress`,
  `in-progress → done`, `in-progress → blocked` outside recovery) and every transition absent from
  the table are **refused**, and a status write that changes nothing is refused as a no-op rather
  than reported as success.
- Implement the two user-act guards: `blocked → pending` retains the prior attempt's `changeEpics`
  and requires a report-time acknowledgement that the prior attempt's unconverged slices were
  resolved; `any → cancelled` carries the identical acknowledgement when the source is `blocked` or a
  stale `in-progress`, and is unconditional from `pending`.
- Implement the `cancelled → pending` inversion refusal: revival is refused while any entry listing
  this id in `dependsOn` is `in-progress` or `done`, with exactly two bypasses — drop the stale edge
  on the dependent, or accept the inversion in one edit that records the already-run dependents in
  the revived entry's `notes`. No flag, no force switch, no third path.
- Implement the §4.1 recovery machinery: reconcile a stale `in-progress` entry by diffing the current
  `openspec/changes/` prefix set against the stored `runBaseline`; record new prefixes as
  `folder-diff-unconfirmed`; **skip** any prefix already sitting in `attributionWarnings`; never
  downgrade an existing `terminal-report` id; then gate on "holds any `changeEpics` id (whatever the
  attribution) **or** any undispositioned `attributionWarnings` entry" and require an explicit
  disposition drawn from the §4.1 availability table.
- Implement the three id dispositions (`claim` → `blocked`, `disown` → `pending`, `rerun anyway` →
  `pending`) with their exact per-attribution id outcomes, the two warning dispositions (`promote`
  → `user-confirmed-reconciliation`, `dismiss`), the availability table that withholds `disown` the
  moment a confirmed id exists, and the rule that `runBaseline` is cleared in the same write by every
  edit that settles a stale entry.
- Enforce the never-yields-`done` rule: no recovery path, disposition, or combination of dispositions
  may set `done`, because no durable artifact can prove code-review convergence after a crash.
- Re-run `0036_02`'s detection contract after the user's own edge edits are applied, but only when
  the edit touched a field detection reads **and** the loaded file carried none of the five
  writer-eligible structural defects, and honour that contract's already-present-edge precedence —
  an edge already in the write-target's `dependsOn` is settled first as a no-op, ahead of every
  refusal check including the target-status check, and is never reported as a `target-status`
  refusal. `/ptp:backlog-edit` is the only place `0036_02` says that case is reachable, so this
  slice is where it has to be honoured.
- Honour §4.2's rejection interplay — removing an edge lands it in `dependencyRejected` and deletes
  its `dependencyEvidence` entry in the same write; re-adding a rejected edge clears the rejection in
  the same write and writes no evidence for it; an id is never in both fields.
- Add a `backlog` spec delta covering edit, transitions, guards, and recovery, and add the
  `/ptp:backlog-edit` README catalog entry and Quick-reference line the `plugin-docs` spec already
  obliges for any new command.

## Context

Outside the runner, `/ptp:backlog-edit` is the only writer that ever gives five of the entry schema's
fields a *meaningful* value: `dependencyRejected`, `attributionWarnings` (settlement), `changeEpics`
(attribution promotion and provisional drop), `runBaseline` (the out-of-band clear), and `status` for
every non-runner transition. `/ptp:backlog-add` touches four of them only in the sense that it
composes a new entry carrying their empty values (`[]`, `[]`, `[]`, `null`) and `status: "pending"` at
creation; it never transitions a status, never records an attribution, and never sets a baseline. That concentration is deliberate — §4.1's central invariant is *"a lingering
`runBaseline` means an un-reconciled crashed run, and nothing else"*, and an invariant with two
writers is an invariant with two ways to break it.

The gate exists because reconciliation alone is not enough. Recording the recovered ids and then
resetting to `pending` would put an epic back into the ready set whose change folders already exist —
a silent duplicate run. The gate is keyed on *"ids exist"* rather than *"unconfirmed ids exist"*
because §7's runner writes `changeEpics` **before** the status write, so a session killed in that
window leaves an entry carrying only authoritative `terminal-report` ids and no provisional id at
all; an unconfirmed-only gate would wave exactly that entry straight through.

## Source

Part of splitting `0035_01_epic-backlog-management` into slices `0036_01_backlog-schema-skill-view`, `0036_02_backlog-add-and-detection`, `0036_03_backlog-edit-and-recovery`, `0036_04_backlog-run-and-rounds`. This slice depends on: 0036_01_backlog-schema-skill-view, 0036_02_backlog-add-and-detection.

- Slice brainstorm (copy of the epic brainstorm):
  `openspec/changes/0036_03_backlog-edit-and-recovery/brainstorm.md`
- Governing sections: §4.1 (attribution, `attributionWarnings`, `runBaseline` lifecycle, the
  reconciliation gate, the availability table, the dispositions, the never-`done` rule), §4.2
  (rejection/re-accept interplay, additive-only detection, status-restricted automatic writes), §5
  Option A (the entry schema's transition table and the two user-act guards, the `cancelled →
  pending` inversion refusal and its two bypasses), §9 assumptions 17, 20, 23, 24, 25, 26, 27, 28,
  and §10 Q4 / Q8 (confirmed and carried, not re-litigated).
- Consumed, never redefined: the schema, file location, whole-file IO protocol and validator from
  `0036_01`; the dependency-detection contract from `0036_02`.

## Goals

- One command can correct every user-editable field of one backlog entry — `title`, `description`,
  `notes`, and its edges directly; `status`, `changeEpics`, `attributionWarnings`, and `runBaseline`
  through their prescribed transitions and dispositions; `id` and the timestamps not at all — and
  every mutation of one invocation lands
  in exactly one whole-file write — so no invocation can leave the file half-edited.
- Every status change the command performs is a row of the §5 transition table; anything else is a
  refusal naming the table.
- A stale `in-progress` entry can always be settled, and can never be settled *blindly*: the entry is
  reconciled first, the user picks a disposition the availability table actually offers for that
  entry, and `runBaseline` is cleared in the same write.
- After any edit that settles a stale entry, `runBaseline` is null — preserving the §4.1 invariant
  that a lingering baseline means an un-reconciled crashed run and nothing else.
- No edit path, in any combination of dispositions, can produce `status: done`.
- Provenance only ever strengthens: `terminal-report` is never rewritten, reconciliation is additive,
  and a warned prefix reaches `changeEpics` only through an explicit human promote and only as
  `user-confirmed-reconciliation`.
- A dependency edge the user removed stays removed — detection re-run in the same invocation sees the
  rejection and cannot resurrect it.
- Reviving a `cancelled` epic can never silently invert the dependency order; when it does invert it,
  the file says so durably.

## Non-goals

- `/ptp:backlog-run`, the `rounds:` token, the ready set, the topological order, and the
  backlog-level report buckets — slice `0036_04`.
- The backlog file, its schema, the `version` field, id allocation, the whole-file IO protocol, the
  validator, and `/ptp:backlog` — slice `0036_01`. This slice consumes them.
- The dependency-detection contract itself (candidate scope, bidirectional analysis, the atomic
  whole-graph cycle check, the evidence map) — slice `0036_02`. This slice invokes it and pins only
  *when* it re-runs relative to the user's own edits.
- A bulk/`epic:all`-style selector for `/ptp:backlog-edit` (§10 Q5 — confirmed out of scope).
- A `backlog.rounds` config key (§10 Q3 — v2), per-epic branching or shipping (§4.4 (ii)), and any
  multi-writer locking.
- Persisting the guard acknowledgement, an attempt id, an attempt boundary, or any per-attempt
  grouping of `changeEpics` — explicitly deferred by §5; the acknowledgement is report-time only.
- A durable code-review-convergence marker, and the evidence-based `accept` disposition it would
  enable — the named v2 seam behind the never-`done` rule.
- Any change to `ptp-change-selector`, `ptp-run-at-model`, `ptp-branch-guard`, `ptp-codex-mode`, or
  `ptp-parallel-fanout`.

## Alternatives considered

**Put the transition table and the recovery machinery in `commands/backlog-edit.md` rather than in
`skills/ptp-backlog/SKILL.md`.** Cheapest option: one new file, no additive edit to a skill two
sibling slices also touch. Rejected because `0036_04`'s runner performs three rows of the same
transition table (`pending → in-progress`, `in-progress → done`, `in-progress → blocked`) and writes
the same `runBaseline` the recovery machinery consumes. Putting the table in a command file forces
the runner to restate it, which the `config` spec's "every enumeration agrees" discipline and the
repo's thin-command/fat-skill convention both exist to prevent. Risk of the chosen path (a merge seam
inside one skill file across three slices) is real but mechanical and caught by ordering the apply.

**A dedicated `ptp-backlog-edit` skill.** Clean isolation, no shared-file seam. Rejected because §5
Option A commits to exactly two skills (`ptp-backlog`, `ptp-backlog-run`) and because the transition
table is a property of the *schema*, which `ptp-backlog` already owns — splitting it out would put
the status vocabulary in one skill and its legal transitions in another.

**A structured disposition token (e.g. `disposition:claim`) instead of recognizing the disposition in
the free-text instruction.** Superficially more deterministic. Rejected because it would be a fourth
per-invocation token grammar in a plugin whose three existing ones (`model:`, `fast:`, `parallel:`)
are each owned by the skill that owns the concept, and the disposition is not an invocation modifier
— it is the edit itself. The safety property that matters is preserved without it: a gated entry
whose instruction does not *unambiguously* name an offered disposition is **refused**, with the
availability table printed, never guessed at.

**Let an ordinary reset through when the entry holds only `attributionWarnings`.** Simpler gate, one
fewer row. Rejected: §4.1's warnings-only row is not a dead case — a `/ptp:full` report can be
present yet name no change ids while the folder diff still finds a prefix, and a crash in that window
leaves exactly that shape. An undispositioned warning is an unexamined "did this epic mint that
folder?", and waving it through re-runs the epic with the question unanswered.

## Design

See `design.md` for the full treatment. In brief, one invocation runs this fixed sequence:

1. **Outer session** — parse and strip the `model:` override per `ptp-run-at-model`, STOP before the
   guard and before any spawn when the remaining text carries no backlog id or no edit instruction
   (mirroring `/ptp:backlog-add`'s empty-request STOP), run the `ptp-branch-guard` preamble, then
   start one main run at the resolved target. The "nothing was written" guarantee is scoped to
   `openspec/backlog.json`, since the guard may already have cut a feature branch.
2. **Read and validate the whole file** through `0036_01`'s validator, stopping exactly where that
   validator obliges a writer to — fatal problems, `duplicate-id`, and a `malformed-entry` on an
   entry's `id` — and proceeding over the five **writer-eligible structural defects** `0036_02`
   names (`unknown-id`, `self-edge`, `cycle`, `depends-and-rejected`, and a `malformed-entry` on a
   non-`id` field), which `0036_01` deliberately does **not** let a writer refuse over, so a
   defective backlog stays repairable. This command is the repair tool, so stopping there would make
   the defect permanent. Per `0036_02`'s contract the presence of any of those five **suppresses
   re-detection** for that invocation while the user's own edit still proceeds. Outstanding problems
   are named in the report.
3. **Resolve exactly one target entry.** Zero ids, an unknown id, or more than one → refuse.
4. **Classify the instruction** into a mutation set. An instruction resolving to no recognizable
   mutation is a refusal, never a silent no-op.
5. **Status legality, then the recovery gate.** Legality first: a no-op status write, a row absent
   from the transition table, and every runner-only row are refused there, naming the row and its
   performer — so a request to mark a stale entry `done` is refused as an illegal transition rather
   than answered with an availability table no disposition could satisfy. Then the gate, whenever the
   target's status is `in-progress` *and the instruction would change its status* — a pure field or edge edit of such an entry (guard 3's bypass 1 among them) is
   not gated, and the
   trigger is `in-progress` rather than *stale* so the hand-edited null-baseline entry cannot slip
   past (only the reconciliation step is conditioned on a non-null baseline): reconcile against
   `runBaseline`, evaluate the availability table on the post-reconciliation state, require an
   explicit disposition, and refuse when the instruction does not name one the table offers.
6. **Apply the user's own edits** — fields, edges, status — under the transition table and its
   guards. Edge removals and re-adds settle `dependencyRejected` and `dependencyEvidence` in this
   same mutation set.
7. **Re-run detection** per `0036_02`, *after* step 6 so a just-rejected edge cannot be resurrected in
   the same invocation, and only when step 6 changed a field detection reads (`title`,
   `description`, `dependsOn`, `dependencyRejected`) *and* step 2 found none of the five
   writer-eligible structural defects — whose presence suppresses detection outright under
   `0036_02`'s contract.
8. **One whole-file write** carrying every mutation, including every `runBaseline` clear.
9. **Report** the entry edited, every field changed, every other entry detection modified, every
   candidate edge refused and why, the disposition applied, the ids retained, and any acknowledgement
   recorded.

## Risks & edge cases

- **Three slices edit `skills/ptp-backlog/SKILL.md`.** Mitigated by making this slice's contribution
  purely additive (two new top-level sections, no rewriting of `0036_01`'s or `0036_02`'s text) and by
  a precondition task that STOPs if the skill file does not yet exist.
- **The `runBaseline` prefix-set definition must match the runner's snapshot.** A diff between two
  differently-defined sets is meaningless. This slice therefore does not define it locally: it
  requires reconciliation to use the *identical* definition the snapshot used, names
  `ptp-backlog` as its owner, and records the recommended definition (4-digit prefixes under
  `openspec/changes/` **and** `openspec/changes/archive/`, mirroring `ptp-change-selector` §4) so
  `0036_01`/`0036_04` land on the same one.
- **Combined id + warning dispositions.** §4.1 states the two disposition families separately and
  does not state their combination. This slice pins it: `claim` + any warning disposition → `blocked`;
  `rerun anyway` + any → `pending`; `disown` + `dismiss` → `pending`; **`disown` + `promote` is
  refused as self-contradictory** (disown asserts nothing here was this epic's work, promote asserts a
  warned prefix was); warnings-only, any `promote` present → `blocked`.
- **Cancelling a stale `in-progress` entry** has to reconcile like a recovery *and* terminate at
  `cancelled`, which is neither of the disposition table's own status outcomes. Pinned: the
  disposition governs the id/attribution outcome, the cancellation governs the status, and
  `rerun anyway` is **not offered** in a cancellation edit because it asserts an intent to redo work
  the cancellation abandons. And when reconciliation leaves the entry on the availability table's
  ungated first row, **no disposition is required or offered** — otherwise an empty stale entry would
  be uncancellable for want of a disposition the table never offers it.
- **A live run looks exactly like a crashed one.** `0036_01` establishes that the runner writes
  `in-progress` and `runBaseline` in a single write *before* its work begins, so no file read can
  distinguish the two, and its view words the flag conditionally. This slice's writes are destructive
  where the view's are not, and v1 adds no locking (a non-goal). Pinned: invoking
  `/ptp:backlog-edit` on a stale entry is the user's attestation that no run is live for it, and the
  report and every gate refusal keep `0036_01`'s conditional wording rather than asserting a crash.
- **`in-progress` with a null `runBaseline`** can only arise from a hand-edit. Pinned: no
  reconciliation is possible (there is no baseline to diff), but the gate still applies on the
  entry's existing `changeEpics` / `attributionWarnings` holdings, and the refusal says which of the
  two situations it is.
- **A stale entry with genuinely nothing to reconcile** (no ids, no warnings, an empty diff) takes the
  ungated row — and still clears `runBaseline` in that write. Missing this is the single easiest way
  to break the §4.1 invariant, since a later `/ptp:backlog-run` would overwrite the stale baseline and
  destroy the evidence rather than merely leaving noise.
- **User edits versus detection writes on `done` / `in-progress` targets.** §4.2's status restriction
  binds *detection's automatic writes*. An explicit user edit — including bypass 1 of the inversion
  refusal, which necessarily edits a `done` or `in-progress` dependent — is a status-aware human act
  and is permitted. Stated explicitly because inferring it wrongly would make bypass 1 unreachable.
- **Acknowledgement recognition is LLM judgment.** Mitigated by refusing on ambiguity rather than
  proceeding: the failure mode is an extra round trip, not a silent unblocking of dependents.
- **No test harness.** This slice ships markdown contracts, as every ptp slice does; verification is
  the per-task **Verify** clauses plus `openspec validate --strict`.

## Impact

- **Spec capabilities:** `backlog` — extended additively by
  `openspec/changes/0036_03_backlog-edit-and-recovery/specs/backlog/spec.md` with the edit command,
  the transition table and its guards, and the recovery/reconciliation machinery. No other capability
  changes. `plugin-docs` is **satisfied**, not amended: its existing obligation already covers a new
  command's README entries.
- **Files:** `commands/backlog-edit.md` (added), `skills/ptp-backlog/SKILL.md` (modified additively),
  `README.md` (catalog entry, Quick-reference line, version-history entry),
  `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` (patch version bump).
- **Backwards compatibility:** additive. No existing command, skill, or spec changes behaviour.
- **Sequencing:** apply after `0036_01` (the skill file and validator must exist) and after
  `0036_02` (the detection contract this slice invokes). Applying it before either is a STOP, not a
  degraded run.
- **Migration:** none. Entries written by `0036_01`/`0036_02` are edited in place.

## Success criteria

- `commands/backlog-edit.md` exists, takes exactly one backlog id, runs the branch guard before any
  write, and delegates the transition and recovery methodology to `skills/ptp-backlog/SKILL.md`
  rather than restating it.
- `skills/ptp-backlog/SKILL.md` contains the complete §5 transition table, both user-act guards, the
  `cancelled → pending` inversion refusal with exactly two bypasses, the reconciliation algorithm,
  the availability table, the three id dispositions with their per-attribution outcomes, the two
  warning dispositions, the combination rules, and the never-`done` rule.
- An edit requesting `pending → in-progress`, `in-progress → done`, or any transition absent from the
  table is refused, naming the table.
- An ordinary reset of a stale `in-progress` entry holding any `changeEpics` id — including one whose
  ids are all `terminal-report` — is refused and prints that entry's offered dispositions.
- An ordinary reset of a stale entry holding only `attributionWarnings` is likewise refused.
- `disown` is not offered for an entry holding any `terminal-report` or
  `user-confirmed-reconciliation` id, and `disown` + `promote` in one edit is refused.
- Every edit that settles a stale `in-progress` entry — ungated reset, any disposition, or a
  cancellation — leaves `runBaseline` null in the same write.
- No sequence of edits produces `status: done`.
- Reconciliation skips prefixes already in `attributionWarnings`, adds nothing already in
  `changeEpics`, and leaves every `terminal-report` attribution unchanged.
- Removing an edge places it in `dependencyRejected` and deletes its `dependencyEvidence` entry;
  re-adding it clears the rejection and writes no evidence for it; no entry ever holds an id in both
  fields.
- Re-detection is suppressed when the loaded file carried a writer-eligible structural defect, and an
  already-present edge is settled as a no-op ahead of the target-status check rather than reported as
  a refusal.
- Reviving a `cancelled` entry with an `in-progress` or `done` dependent is refused unless the same
  edit records the inverted dependents in `notes`.
- README carries the `/ptp:backlog-edit` catalog entry and Quick-reference line in the established
  format.
- `npx -y openspec validate 0036_03_backlog-edit-and-recovery --strict` passes.
