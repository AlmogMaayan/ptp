# Brainstorm — 0085_04 remove telemetry config and workspace exception

## Problem

After 0085_01–03, no pipeline step reads a `telemetry.*` key.  `/ptp:config` still offers four of them.

`ptp-workspace` still names `openspec/telemetry` as the one repo-root exception to workspace anchoring.

These are dead configuration surfaces that point users at a capability that is going away.

## Decision

Remove the configuration and workspace surface in place, in one slice.

- `skills/ptp-config/SKILL.md`: drop the four registry entries, menu items 8–11 (renumber to 32 items), the parent-shape row, the enum, string and integer paragraphs, the error-table rows, the hard rules and every example that cites a telemetry key.  The count sentence becomes "thirty-two".

- `.claude/ptp/config.json`: drop the `telemetry` block and keep `backlog`.

- `scripts/ptp-resolve-workspace.js`: re-key the self-test fixtures to surviving keys.  `telemetry.root` becomes `codex.model`, `telemetry.port` becomes `parallel.maxConcurrency`, `telemetry.mode` becomes `parallel.mode`, and `telemetry.retentionDays` becomes `review.maxIterations`.  The resolver itself is unchanged.

- `skills/ptp-workspace/SKILL.md`: the anchoring rule names **no** exception.  A future exception still needs an amendment of this skill and is never introduced by analogy.  The behavior-test pattern is re-pointed to that sentence rather than just deleted, so the closed-list guard survives.

- Drop `telemetry.*` from the key-owner list in `ptp-workspace` and from the layered-contract list in `ptp-github-projects-gh`.

- Spec deltas: config removes three telemetry requirements and modifies six that list telemetry keys or parents.  Workspace removes two requirements and modifies two.

## Alternatives weighed

- **Delete the behavior-test pattern outright.**  Rejected.  It would leave the "no exception by analogy" rule with no guard.

- **Keep the telemetry keys as inert, retired registry entries.**  Rejected.  The editor would offer keys nothing reads.  A user's existing `telemetry` block is still left alone, because the editor never removes keys.

- **Edit `openspec/specs/*` by hand during apply.**  Rejected.  Spec deltas carry the edit, and archive syncs them.

## Assumptions

- "Edit the local config and workspace specs" means spec deltas in this change, applied at archive.

- The config spec's stale "sixteen parameters" count is replaced with count-free wording.  Writing a new number would add a second stale count.

- Build state is RED until 0085_05: the `ptp-telemetry*` skills still cite the removed registry entries, root validation and workspace exception.  So every verification here is static, and the self-test run is deferred.

- No version bump; 0085_06 owns it.
