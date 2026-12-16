# TLDR — 0034_01_parallel-fanout-contract

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Write down the safety contract, config keys, and narrow spec amendment that
would let ptp's planning stages run several per-slice agents at once — without wiring a single
command to actually do it yet.

## What changes

- New `ptp-parallel-fanout` skill stating the four conditions that must hold before any ptp command
  fans out: disjoint write sets (with one closed carve-out for the telemetry store's
  concurrency-safe writes), no git in the members, order-independent aggregation, join-then-gate.
- New config keys `parallel.mode` (default `off`) and `parallel.maxConcurrency` (default `3`),
  settable via `/ptp:config`.
- The `run-at-model` spec's "one per item, in sequence" rule widens to allow concurrency under those
  conditions — with `/ptp:apply` and `/ptp:archive` explicitly excluded and still strictly sequential.
- The `parallel:on|off` per-invocation token is fully specified but parsed by no command yet.
- Confirms (does not change) that telemetry's append-only ledger already tolerates concurrent writers.
- Zero execution-behavior change: nothing reads the new config, so every ptp flow runs byte-identically.
  The only visible difference anywhere is two extra parameters in `/ptp:config`'s menu.

## Surface area

**Files**
- `skills/ptp-parallel-fanout/SKILL.md` — added — the whole fan-out safety contract.
- `skills/ptp-config/SKILL.md` — modified — two new registry parameters plus its eight enumeration surfaces.
- `commands/config.md` — modified — parameter list kept in sync with the registry.
- `skills/ptp-run-at-model/SKILL.md` — modified — the multi-item sequencing sentence and the apply/archive exclusion.
- `skills/ptp-archive-and-deploy/SKILL.md` — modified — its never-parallel rule re-grounded in condition 1 (no behavior change).
- `openspec/changes/0034_01_parallel-fanout-contract/specs/parallel-fanout/spec.md` — added — new capability.
- `openspec/changes/0034_01_parallel-fanout-contract/specs/run-at-model/spec.md` — added — one modified requirement.
- `openspec/changes/0034_01_parallel-fanout-contract/specs/config/spec.md` — added — one added, one modified requirement.
- `README.md` — modified — configuration subsection, skills-table row, version-history entry.
- `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` — modified — patch version bump.

**Classes / components**
- `ptp-parallel-fanout` — added — new shared skill, a pure prose contract with no side effects.

**Methods / functions**
- None.

**Models / data**
- `parallel.mode` — added — optional layered config key, enum `on`|`off`, default `off`.
- `parallel.maxConcurrency` — added — optional layered config key, integer 1–10, default `3`.
