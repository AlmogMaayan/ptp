# TLDR — 0044_02_telemetry-status-leaf

> Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
> design.md / tasks.md / specs for the authoritative detail.

**In one sentence:** Pull the `/ptp:telemetry status` **methodology** (§8, the one region `0044_01`
marks as the `status` leaf) out of the 3459-line `ptp-telemetry` monolith into its own skill and its own
`/ptp:telemetry-status` command, leaving a numbered redirect stub behind and rewiring only the `status`
dispatch arm — the low-risk pattern-setter for the leaf extractions that follow.

## What changes

- New skill `skills/ptp-telemetry-status/SKILL.md` — the one and only home of §8's `status` methodology:
  the read-only report, its posture, and its three states. It opens with a *Substrate dependencies* list
  and **cites** everything else by anchor (config, store layout, append protocol, gate ordering, wire
  contract, lockfile, env gate, Codex wiring), copying none of it.
- New command `commands/telemetry-status.md` → `/ptp:telemetry-status`, a thin wrapper that takes no
  argument and resolves no selector.
- `skills/ptp-telemetry/SKILL.md` §8 keeps its heading, number, and anchor sentinel; its body becomes a
  **redirect stub**. Nothing is renumbered — `§8` is cited from three other sections, and the two
  bundled scripts cite this file by section number throughout.
- **§14.6 and §22.6 do not move.** `0044_01` classifies both `class=substrate` — substrate cites them,
  and §14.6's sentinel closes `stop`'s leaf region — so the leaf cites them instead. An earlier draft of
  this slice planned to relocate both; that was written before `0044_01` converged and has been
  reworked out.
- `commands/telemetry.md` step 1 becomes a two-branch dispatch: `status` (and the omitted-argument
  default) → the new skill; the other six subcommands → `ptp-telemetry`, unchanged.
- **No new frozen-numbering spec rule** — `0044_01` already added it to this capability. This slice is
  the first to apply and verify it.

**Nothing about what `status` reports changes.** `/ptp:telemetry status` keeps working identically, and
is not deprecated here.

## Surface area

**Files**

- `skills/ptp-telemetry-status/SKILL.md` — added — the leaf skill holding the whole status methodology.
- `commands/telemetry-status.md` — added — the `/ptp:telemetry-status` front door.
- `skills/ptp-telemetry/SKILL.md` — modified — §8's body only, becoming a redirect stub. The frontmatter
  description (deferred to `0044_09`), `## Hard rules`, §14.6, and §22.6 are all left untouched.
- `commands/telemetry.md` — modified — only the `status` dispatch arm plus three sentences naming the
  delegate.
- `openspec/changes/0044_02_telemetry-status-leaf/specs/telemetry/spec.md` — added — one MODIFIED and
  three ADDED requirements on the `telemetry` capability.

**Classes / components:** None.

**Methods / functions:** None.

**Models / data:** None — no ledger field, no span column, no CSV change, no store-layout change.
