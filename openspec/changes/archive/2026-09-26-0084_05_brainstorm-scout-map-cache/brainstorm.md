## Decision
Add a zero-dependency `scripts/ptp-scout-map-cache.js` with two subcommands:
- `lookup` reports `hit`, `miss` or `invalidated`. Invalidated means the sha256 of at least one cited file no longer matches the recorded hash.
- `store` writes the entry and reports how the fresh map differs from the prior cached one.

The cache lives in `<workspace>/openspec/scout-cache/`, with one entry per epic and its own writer-maintained `.gitignore`. This follows the telemetry-store precedent: the store is a top-level sibling of `openspec/changes/`, so archiving never moves it (`skills/ptp-telemetry/references/2-store-layout.md:21-27,33-45`). Every `openspec/…` literal is workspace-relative, so the path needs no new exception (`skills/ptp-workspace/SKILL.md:164-171`).

Only 0084_03's *Brainstorm scout pre-step* consults the cache. The procedure is owned by a new `skills/ptp-run-at-model/references/scout-map-cache.md`, and one pointer line goes before the scout spawn in `references/scout-prestep.md`, as 0084_03's design reserves. `SKILL.md` gains no words: it sits at about 9979 of its 10000-word cap once 0084_03 lands (`scripts/check-prompt-budgets.js:31`).

On a hit, the cached map goes only to the **scout**, as a prior index to re-verify. The scout always re-runs. Only the fresh map that passed `ptp-scout-map-check.js` is stored and handed down as part (i). The main run never sees the cached map.

## Alternatives
- Skip the scout on a hit and hand the cached map down: rejected. The scope requires the re-run. The map would also reach a main run unverified, which breaks 0084_03's "never supply a map that failed the check" rule.
- Cache under `<workspace>/.claude/ptp/`: rejected. That directory holds config a project may commit (`skills/ptp-workspace/SKILL.md:351-352`).
- Cache inside the change folder: rejected. Archiving moves the folder (`2-store-layout.md:21-27`), and the cache must sit outside the artifact contract.
- Key on a hash of the request text: rejected. A rephrased request in the same area would never hit.
- Delete the entry on `invalidated`: rejected. It adds a side effect no harness case can observe. `store` replaces the entry after a checked cold run anyway, and a stale entry keeps reporting `invalidated`, which is harmless.

## Assumptions
- **Same area.** "Same area" means the same epic: all of an epic's slices share the entry `<NNNN>`. A run with no change id (`/ptp:brainstorm-only`) or with a legacy id that has no four-digit epic skips the cache. An over-broad key is safe, because the cached map is only an index.
- **Change-folder citations.** `store` drops map lines citing a path under `openspec/changes/` before persisting. Those files are flow-owned and rewritten by every brainstorm, so they would invalidate every entry. This mirrors 0084_04_02's Phase-B drop of change-folder citations. `added`/`removed` are computed over the persisted lines.
- **Citation pattern.** Citations use 0084_03's pattern `[\w./\\:-]+:\d+`, and the path is the match minus its trailing `:<digits>`. A relative path resolves against `--workspace`. Keys use forward slashes. Hashes are computed after CRLF→LF normalization, and a missing file hashes as `null`. An entry with no citations, such as the sentinel map, is a `hit`.
- **Failure handling.** Any cache-script failure produces one report line, and the scout runs cold or the store is skipped. The cache never blocks, STOPs or retries. Writes go to a temp file and are renamed into place, and the last writer wins. The multi-run sites run the pre-step once (0084_04_02), so concurrent writers are rare.
- **No new surface.** No config key, no telemetry row, and no command edit. The 0084_04_01 gate governs the whole pre-step, so with the gate off no cache call happens and every prompt stays byte-identical.
- **Scout input.** `agents/ptp-brainstorm-scout.md` `## Inputs` gains one optional "prior map" bullet: it is an index only, every line is re-verified, and a stale line is dropped or corrected.
- **Test harness.** `tests/cli` cases are single-run. So the hit, invalidation and diff cases seed a prior entry whose hashes are computed at authoring time. Script output names paths workspace-relative, which keeps the cases platform-neutral.
