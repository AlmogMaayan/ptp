# Brainstorm — 0027_01_agent-role-config-foundation

## Context / problem

ptp today hardcodes a single asymmetric assumption: **Claude Code is the main agent** (it
plans and implements, in-session, and spawns Claude subagents via `ptp-run-at-model`), and
**Codex is only ever the gated reviewer** (invoked read-only via `codex exec`, gated by
`codex.mode` in the `ptp-codex-mode` skill). The user wants ptp to also support the reverse —
Codex as the main planning/implementation agent, with Claude used for reviews — and wants it
chosen automatically.

This slice is slice 1 of a 5-slice decomposition (0027_01..0027_05) of the original request
"detect which model (Claude vs Codex) is running the initial ptp command, and swap the
main-agent/reviewer roles accordingly." It builds **only the foundation**: a configurable
role concept and a single resolution contract. It changes no orchestrator behavior.

## The honest architectural constraint (surfaced, not hand-waved)

Every `/ptp:*` command is a **Claude Code slash command**. When a user runs `/ptp:plan`, the
CLI driving that session is *always* Claude Code — Codex has no way to invoke a Claude Code
slash command. So there is **no reliable runtime signal of "Codex is driving this session,"**
because within the plugin architecture Codex never drives it.

The correct reframing, which this whole epic adopts: the **Claude Code session is always the
outer harness**. "Main agent = Codex" does **not** mean "the user launched Codex"; it means
"the heavy planning/implementation work is delegated out to `codex exec` (write-capable),
while the Claude session runs the review phase in-session" — the exact mirror of today (Claude
works in-session, Codex reviews via `codex exec`). Because the harness is fixed, the honest
primary dial is a **configuration key** naming which agent is main; "auto-detection" (slice
05) can only ever choose a *default* for that key via a best-effort heuristic.

This slice therefore delivers the config key + resolution contract; it does not pretend to
detect anything.

## Assumptions (autonomous-mode, documented)

- **Config key name & shape:** `roles.main`, a string, one of `claude` | `codex`, default
  `claude`. Chosen to mirror the existing nested `codex.mode` / `codex.model` shape and to
  leave room for a future `roles.reviewer` without a rename. (`reviewer` is *derived* — see
  below — not stored, so it is not added now.)
- **Resolution owner:** a **new** skill `ptp-agent-roles`, not an extension of
  `ptp-codex-mode`. `ptp-codex-mode` stays the *reviewer-gate* source of truth; role naming is
  a distinct concern that both the reviewer gate (slice 02) and the implementer path (slice 04)
  consume, so it earns its own single-source skill. Keeping them separate avoids overloading
  `ptp-codex-mode` and mirrors ptp's existing "one skill owns one contract" pattern
  (`ptp-branch-guard`, `ptp-change-selector`).
- **Reviewer is derived, never stored:** with two agents, `reviewer = the one that is not
  main`. Storing only `roles.main` keeps a single source of truth and makes an inconsistent
  `main==reviewer` state unrepresentable.
- **Default preservation is the hard invariant:** `roles.main=claude` (default, and the value
  for every existing user who never sets the key) MUST leave every current flow byte-identical.

## Options considered

### A. New `ptp-agent-roles` skill + `roles.main` config key (CHOSEN)
A dedicated resolution skill mirroring `ptp-codex-mode`'s forgiving layered-config reader,
plus README schema and `ptp-config` editor support. Reviewer derived. Pro: clean single
source of truth, symmetric, extensible, zero behavior change at default. Con: one more skill
file. Reversibility: high (additive; delete the key/skill to revert).

### B. Extend `ptp-codex-mode` to also own role naming
Fold `roles.main` resolution into `ptp-codex-mode`. Pro: no new skill. Con: overloads the
reviewer-gate skill with an orthogonal concern; slice 04 (implementer path) would then depend
on the *reviewer-gate* skill for role naming, which is a confusing coupling. Rejected.

### C. Reuse `codex.mode` semantics (no new key)
Try to express "Codex is main" through existing `codex.mode`. Rejected: `codex.mode`
(auto/required/off) answers "does the *reviewer* Codex phase run?" — an orthogonal axis. A
`codex.mode=off` user could still want Codex as *main*. Conflating them is incorrect.

## Chosen design (summary)

1. **Config key** `roles.main` ∈ {`claude`, `codex`}, default `claude`, resolved global →
   project (project overrides), forgiving reader (missing/malformed/out-of-enum → `claude`,
   never STOP) — byte-for-byte the same posture `ptp-codex-mode` uses for `codex.mode`.
2. **New skill `ptp-agent-roles`**: the single source of truth that resolves `roles.main` and
   exposes the derived pair `{ main, reviewer }`. Documents the harness-is-always-Claude
   framing and the default-preservation invariant. Provides the vocabulary
   (main agent / reviewer agent) downstream slices reference.
3. **README `## Configuration`**: document `roles.main` alongside the `codex.*` keys (schema,
   default, enum, example).
4. **`ptp-config` editor**: add `roles.main` as a selectable parameter with its enum values,
   using the existing safe merge-write.
5. **No orchestrator/reviewer/implementer edits** — those are slices 02/03/04.

## Risks

- **Accidental behavior change at default.** Mitigation: the spec makes "default `claude` ⇒
  identical to today" a named, testable requirement; no orchestrator file is touched in this
  slice.
- **Scope creep into slice 02/04.** Mitigation: this slice explicitly forbids consuming the
  new contract anywhere; it only *defines* it.
- **Naming lock-in.** `roles.main` is chosen for extensibility; documented so later slices
  don't rename it.

## Success criteria

- `roles.main` resolves via the layered rule with default `claude` and a forgiving posture.
- `ptp-agent-roles` skill exists and is the single documented source for the main/reviewer
  naming, with reviewer derived.
- README documents the key; `ptp-config` can write it safely.
- With the key unset or `claude`, no existing flow changes.
