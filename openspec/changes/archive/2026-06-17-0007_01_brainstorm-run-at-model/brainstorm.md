# Brainstorm — 0007_01 brainstorm commands run at model

> Autonomous brainstorm (no clarifying questions asked). Assumptions are documented inline under
> **Assumptions**. This is the durable handoff to `/ptp:plan` — it is the source material the
> OpenSpec artifacts (proposal/design/tasks/spec deltas) transcribe.

## Problem / intent

`/ptp:brainstorm` and `/ptp:brainstorm-only` do high-judgment creative work (Superpowers brainstorming:
options, tradeoffs, design depth) but currently run it at whatever model/effort the session happens to
be set to. Epic `0005` introduced the shared `ptp-run-at-model` skill — a command names a target
`{model}.{effort}` and the skill runs the command's real work in ONE foreground Agent-tool subagent at
that model (effort injected as a prompt directive), then relays the subagent's terminal result. Slices
`0005_01`…`0005_05` adopted it across archive/master/plan/review/apply. The two brainstorm commands
were never wired in.

This slice wires both brainstorm commands to run their work via `ptp-run-at-model` at `opus.high`,
mirroring how `0005_03` wired `plan`/`plan-multiple` at `opus.high`.

### The one real wrinkle: the subagent is non-interactive

The Agent-tool subagent **cannot ask the user clarifying questions mid-run** — it can only return a
terminal state. But both brainstorm commands currently have an explicitly **interactive** step:

- `commands/brainstorm.md` step 4: *"Ask only the clarifying questions you truly need to evaluate
  options. Use AskUserQuestion when there are 2-4 discrete choices; otherwise ask in prose."*
- `commands/brainstorm-only.md` step 3: same wording (*"…to explore the space."*).

If we wrap the brainstorm work in a subagent verbatim, that step would either hang (the subagent
cannot prompt) or be silently skipped. So adoption **requires** rewriting that interactive step to
**autonomous-assumption mode**: the brainstorm documents reasonable assumptions inline instead of
pausing to ask — exactly the contract `/ptp:plan` and `/ptp:plan-multiple` already run under ("no
clarifying questions — document assumptions instead"). This is the substantive part of the slice; the
`ptp-run-at-model` wiring itself is the mechanical part.

## Assumptions (autonomous — not confirmed with the user)

1. **Target is `opus.high` for both.** Mirrors `0005_03`'s choice for the other creative/high-judgment
   planning commands. Brainstorming is the highest-judgment creative step, so `opus.high` is the
   natural target — consistent with `plan`.
2. **Spec representation = ADDED requirement, not MODIFIED.** `0005_03` added a *new* requirement
   ("Adopt run-at-model in the opus.high plan commands") rather than editing `0005_01`'s text. Adding a
   parallel requirement ("Adopt run-at-model in the opus.high brainstorm commands") keeps the slice
   independently archivable and matches the established delta style. (Considered MODIFYING the plan
   requirement to also name the brainstorm commands — rejected: it would couple this delta to
   `0005_03`'s already-archived text and muddy provenance.)
3. **Version bump is `0.1.14 → 0.1.15`.** Both manifests are currently `0.1.14`. Unlike the `0005_*`
   slices (which bumped "from current at apply time" because their merge order was undetermined), this
   is a single standalone slice with a known current version, so the SCOPE pins the exact target
   `0.1.15`. Apply will set both manifests to `0.1.15`.
4. **What stays in the outer session differs per command** (see Design): `brainstorm` keeps the branch
   guard AND its step-1 change-id allocation outer; `brainstorm-only` is epic-less and keeps ONLY the
   branch guard outer.
5. **`brainstorm`'s "no id supplied" allocation is a cheap outer precondition, not a guaranteed
   abort.** It never STOPs (it always picks a reasonable id and proceeds, per the command's own "Do NOT
   pause to confirm"). It stays outer only because it is cheap and feeds the branch name — same reason
   `plan`'s step-1 id allocation stays outer in `0005_03`. There is **no** guaranteed-abort precondition
   in either brainstorm command (unlike `plan-multiple`'s "implementation already started" STOP).
6. **No README Skills-table change.** The `ptp-run-at-model` row was added by `0005_01`; this slice only
   adopts the existing skill.

## Options considered

### Option A — Adopt `ptp-run-at-model` @ `opus.high` in both commands, rewrite the interactive step to autonomous mode (CHOSEN)

- **What it changes:** Each command keeps its "Branch safety (first step)" preamble (and, for
  `brainstorm`, its step-1 id allocation) in the outer session, then invokes `ptp-run-at-model` at
  `opus.high` for the brainstorm work (load context → Superpowers brainstorming → present options →
  recommend → persist `brainstorm.md` → STOP). The interactive clarifying-question step is rewritten to
  autonomous-assumption mode (document assumptions inline, like `plan`). `ptp-run-at-model` SKILL.md's
  "Which commands use this skill" table gains rows for `brainstorm`/`brainstorm-only` at `opus.high`
  under slice `0007_01`. Both manifests bump `0.1.14 → 0.1.15`. Spec delta adds one ADDED requirement.
- **Risk / blast radius:** Low. Four files plus a spec delta; pure plugin markdown. The one subtle
  point is the non-interactive rewrite — getting it wrong leaves a hang-prone AskUserQuestion in a
  subagent.
- **Effort:** Small (a handful of doc edits), but the autonomous rewrite needs care.
- **Reversibility:** Fully reversible — revert the command edits, the SKILL table rows, the spec delta,
  and the version bump.
- **Interaction with existing specs:** Extends `run-at-model` exactly as `0005_03` did for plan.
- **Why chosen:** It is the only option that satisfies the non-interactive constraint AND matches the
  established epic pattern. It is the direct analogue of `0005_03`.

### Option B — Wire only `/ptp:brainstorm`, leave `/ptp:brainstorm-only` in-session

- **What it changes:** Half the work. Avoids reasoning about `brainstorm-only`'s epic-less outer split.
- **Risk:** Inconsistent — leaves one creative command running at the incidental session model, against
  the epic's intent that the high-judgment creative steps run deterministically.
- **Reversibility:** Same.
- **Why rejected:** Both brainstorm entry points are equally high-judgment; there is no reason to wire
  one and not the other. `brainstorm-only`'s outer split is actually *simpler* (only the branch guard
  is outer), so there is no complexity saving.

### Option C — Wrap verbatim without rewriting the interactive step

- **What it changes:** Adopt `ptp-run-at-model` but leave the AskUserQuestion clarifying step as-is.
- **Risk:** Broken — the subagent is non-interactive; the step would hang or be silently dropped. This
  is the failure mode the whole slice exists to avoid.
- **Why rejected:** Violates the `ptp-run-at-model` contract ("any step that requires an in-conversation
  user confirmation SHALL run in the outer session… and SHALL NOT be attempted inside the subagent").
  The clarifying questions are *discovered during* the work (they depend on the brainstorm content), so
  they cannot be pre-asked in the outer session either — the only correct resolution is to make the work
  autonomous. Hence Option A's rewrite is mandatory, not optional.

## Recommendation

**Option A.** It is the faithful analogue of `0005_03` for the brainstorm pair, and the only option
that respects the non-interactive subagent constraint. The autonomous-mode rewrite is the substantive
design decision; everything else (the wiring, the SKILL table rows, the version bump, the spec delta)
is mechanical and pattern-matched to the prior slices.

## Design sketch (full detail in design.md)

**Outer session vs subagent split:**

| Command | Outer session keeps | Subagent (`opus.high`) runs |
|---------|---------------------|------------------------------|
| `brainstorm` | "Branch safety (first step)" + step-1 change-id allocation | load context, Superpowers brainstorming (autonomous), options/recommendation, persist `openspec/changes/<id>/brainstorm.md`, STOP+report |
| `brainstorm-only` | "Branch safety (first step)" only (epic-less — no id allocation) | load context, Superpowers brainstorming (autonomous), options/recommendation, persist `openspec/brainstorms/YYYY-MM-DD-<topic>-brainstorm.md`, STOP+report |

**Autonomous-mode rewrite (both):** replace the "Ask only the clarifying questions you truly need /
Use AskUserQuestion…" step with: *make reasonable assumptions instead of pausing to ask; document
those assumptions inline in the brainstorm so the reader can see what was assumed* — verbatim the
contract `/ptp:plan` runs under.

**Nesting:** trivially safe. Neither brainstorm command's work spawns an Agent or launches a Workflow —
it only invokes `superpowers:brainstorming` inline (a Skill call, not a sub-context) and writes a file.
The branch guard runs in the outer session, so the subagent's own guard is a documented no-op that must
NOT launch `ptp-branch-prep`. (Same as `/ptp:plan`, which "spawns nothing — it only invokes Skills
inline".)

**Spec delta:** one ADDED requirement to `run-at-model`: *brainstorm and brainstorm-only run at
`opus.high` via `ptp-run-at-model`*, with scenarios covering (a) `brainstorm` runs at `opus.high`
without prompting to switch the session model; (b) the autonomous-mode rewrite (no AskUserQuestion in
the subagent — assumptions documented instead); (c) `brainstorm`'s outer branch guard + id allocation
run before the spawn; (d) `brainstorm-only` is epic-less, only the branch guard is outer.

**Version:** both manifests `0.1.14 → 0.1.15`.

## Source provenance

Part of epic `0007`. Direct analogue of archived slice
`openspec/changes/archive/2026-06-14-0005_03_plan-commands-run-at-model/` (which wired `plan`/
`plan-multiple` at `opus.high`). Foundation skill: `skills/ptp-run-at-model/SKILL.md` (from `0005_01`).
