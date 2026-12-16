# TLDR — 0044_04_telemetry-start-leaf

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Move the telemetry receiver's `start` action out of the 3,459-line `ptp-telemetry`
monolith into its own skill + command, leaving every shared lifecycle contract behind in the substrate.

## What changes

- New `skills/ptp-telemetry-start/SKILL.md` — the start action only: mode refusal, port-migration
  refusal, identity-based no-op when already listening, stale-lockfile replacement, `.gitignore`
  ordering, lockfile write, launch, bind-failure report, four terminal outcomes.
- New `commands/telemetry-start.md` — a thin front door that restates none of the skill's contract.
- The `start` arm of `/ptp:telemetry` now delegates to the new skill; user-visible behavior is
  unchanged and both entry points work.
- The monolith loses its start-**action** prose (from its §14 lifecycle region) but keeps the two
  start-naming sentences the auto-start preamble also needs — where the receiver script lives, and the
  CRLF cache heal before the first launch — plus the wire contract, the lockfile path and fields, the
  self-heal, the (one-phrase-repaired)
  preamble, and the hard lifecycle rules — and its two lockfile states become **three named** states
  (`stale`, `live-non-matching`, `migration-conflict`) so `stop`, `status`, the preamble, and the new
  leaf can all cite one shared definition instead of each other.
- Nothing is renumbered and no anchor is added or removed: `§14.1` stays as a **substrate stub**
  holding the lockfile path and fields plus a pointer, so every existing `§14.1` citation (both
  bundled scripts included) still resolves, and the new leaf cites the monolith by
  `0044_01`'s anchor ids rather than by section number.
- One ADDED requirement on the `telemetry` capability covering the topology obligation.
- No executable change: `scripts/ptp-otel-sink.js` is untouched.

## Surface area

**Files**
- `skills/ptp-telemetry-start/SKILL.md` — added — holds the start action.
- `commands/telemetry-start.md` — added — the `/ptp:telemetry-start` front door.
- `skills/ptp-telemetry/SKILL.md` — modified — start-action prose removed; third lockfile state named.
- `commands/telemetry.md` — modified — the `start` router arm retargeted.
- `openspec/specs/telemetry/spec.md` — modified via delta — one ADDED requirement.

**Classes / components**
- None. `ptp` is a prompt-only plugin; the artifacts are Markdown contracts.

**Methods / functions**
- None. `scripts/ptp-otel-sink.js` and its `start` / `stop` / `status` / `preamble` actions are
  unchanged.

**Models / data**
- None. No config key, lockfile field, store layout, CSV column, or record shape changes.
