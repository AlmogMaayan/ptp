# TLDR — 0044_05_telemetry-stop-leaf

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Move the `/ptp:telemetry stop` contract out of the 3,459-line telemetry monolith
into its own skill and command, so the one lifecycle action that kills a process has a focused,
reviewable home.

## What changes

- New `skills/ptp-telemetry-stop/SKILL.md` — the complete `stop` contract: verify before you signal,
  an absent lockfile means *unknown* rather than *stopped*, the outcome vocabulary, and the guarantee
  that nothing but the receiver process and its lockfile is touched.
- New `commands/telemetry-stop.md` — a `/ptp:telemetry-stop` front door holding no methodology.
- `skills/ptp-telemetry/SKILL.md` loses its `stop` prose, keeping redirect stubs at unchanged section
  numbers — the rule the substrate slice landed so that hundreds of existing `§N` citations keep
  resolving.
- `commands/telemetry.md`'s `stop` arm now routes to the new skill; `/ptp:telemetry stop` is unchanged.
- The three unhappy outcomes — two of them under-documented in the monolith today — get written down,
  as shipped.
- No behavior changes, and the receiver script is not edited at all.

## Surface area

**Files**
- `skills/ptp-telemetry-stop/SKILL.md` — added — the `stop` contract in one place.
- `commands/telemetry-stop.md` — added — dedicated front door onto that contract.
- `skills/ptp-telemetry/SKILL.md` — modified — `stop` prose excised, redirect stubs left behind.
- `commands/telemetry.md` — modified — `stop` dispatch arm rewired to the leaf skill.
- `scripts/ptp-otel-sink.js` — **not modified** — read as the source of truth for the outcome
  vocabulary; its `§14.x` comment citations are an exempt form and keep resolving via the stubs.
- `openspec/changes/0044_05_telemetry-stop-leaf/specs/telemetry/spec.md` — added — three `ADDED`
  requirements covering ownership, routing, and the no-behavior-change assertion.

**Classes / components**
- None.

**Methods / functions**
- None. `stopReceiver()` in `scripts/ptp-otel-sink.js` is read for reference and left unmodified.

**Models / data**
- None. No config key, file format, or stored record changes.
