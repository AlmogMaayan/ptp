# Design — /ptp:brainstorm-decompose

## Decisions

- **Self-owning command.** `skills/ptp/SKILL.md` maps `commands/brainstorm-decompose.md` to itself,
  as it does `commands/plan-multiple.md`. A thin command + owning skill is impossible:
  `check-prompt-budgets.js` enforces a `skill-body` budget that is **not** in `EXEMPTIBLE_RULES` (only
  `description-max` and `ordinary-command-body` are), so the beat/sentinel/member contract cannot live
  in a skill. The command carries an `ordinary-command-body` allowlist entry, like every sibling.
- **Fresh decomposition only — no re-cut.** A fresh epic is always allocated (`ptp-change-selector`
  §4), slices `XXXX_01`, `XXXX_02`, … in dependency order; §4b is never used.
- **Read-only input.** An existing change id/folder is decompose input only, never modified or deleted,
  so there is no step-4 preserve/delete and no guaranteed-abort STOP — nothing can be orphaned.
- **Distinct sentinel tokens.** Reuse `plan-multiple`'s Beat-2 return grammar exactly, but with
  `BRAINSTORM-DECOMPOSE-*` tokens, so a brainstorm command never emits a `PLAN-MULTIPLE-*` line.
- **No `model:` override token** (matching `plan-multiple.md`); members run at the fixed `opus.high`
  target. No per-slice cross-reference and no umbrella doc.

## Interfaces

**Beat-2 return.** Beat 2 (one `ptp-run-at-model` main run at `opus.high`) returns one of two forms
whose slice-line grammar, ascending-and-unique story-order rule, `depends:` syntax, first-two-`|`
scope parsing, ≥ 2-slice split rule, and full refusal list are **identical to `plan-multiple`'s
Beat-2 return contract** — cite that capability; restate none of it. Only the sentinels differ: split
`BRAINSTORM-DECOMPOSE-SLICES` then ≥ 2 slice lines; fallback `BRAINSTORM-DECOMPOSE-FALLBACK` then one
payload line. The fallback path invokes `/ptp:brainstorm` **once** with the payload (not `/ptp:plan`)
and reports no split was needed. These sentinels are the internal beat-2 → beat-3 handoff only.

**Beat-3 member.** One member per slice = one `ptp-run-at-model` main run started by the outer session
at `opus.high` (codex direction: `codex.model`/`codex.reasoningEffort`), running `/ptp:brainstorm`'s
steps inline. The prompt carries the fully-formed slice id (so `/ptp:brainstorm` preserves it), its
scope paragraph, its dependency notes, and the directives: run inline, do **not** invoke
`ptp-run-at-model`, start no further main run, treat the branch guard as a no-op and do not launch
`ptp-branch-prep`, and do not run `/ptp:plan` or `/ptp:apply`. `/ptp:brainstorm` never returns
`NEEDS SPLIT`, so no member handles it.

## Invariants

- **Agent nesting.** Beat 2 occupies the single permitted Agent nesting level, so beat-3 members are
  **started by the outer session**, never by beat 2. Beat 2 does no per-slice work and deletes nothing.
- **Fan-out safety.** Members run under the `ptp-parallel-fanout` contract (cite; never restate its
  four conditions, cap, batching, aggregation, or join-then-gate). Condition 1 holds because each
  member writes only its own `openspec/changes/<slice-id>/brainstorm.md` (the shared `ptp-telemetry`
  store being the contract's closed exception); conditions 2–4 hold as in `plan-multiple`. Serial in
  ascending story order is the shipped default; failure handling is join-then-gate on both paths.
- **Part (f) reuse.** This is the first realized consumer of `commands/brainstorm.md` step 2's
  part-(f) snapshot groundwork: the outer session MAY supply its **beat-1** `openspec list` /
  `openspec list --specs` capture to members started before any member has written (first fan-out
  batch, or first serial member); later members omit it. No beat-3 re-capture is needed — unlike
  `plan-multiple`, nothing between capture and spawn is deleted. Under `roles.main=codex`, no part (f).
- **Deterministic report.** After every member returns, the report is sorted by ascending change id
  and lists every slice's scope and dependencies, every unsuccessful member, and — only when every
  member completed — the next command `/ptp:plan <first-slice-id>`. The command never invokes
  `/ptp:plan` or `/ptp:apply`.
