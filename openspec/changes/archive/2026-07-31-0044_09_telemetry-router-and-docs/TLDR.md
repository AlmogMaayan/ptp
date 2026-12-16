# TLDR — 0044_09_telemetry-router-and-docs

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** The final slice of epic 0044 closes the `ptp-telemetry` monolith split — it
shrinks `/ptp:telemetry` to a thin router over the seven new leaf commands (keeping it, not deleting
it), normalizes and indexes the leaf slices' stubs in the substrate skill, updates the README, repairs
the handful of cross-file citations whose target moved, and proves with a dispositioned repo-wide
sweep that nothing broke.

## What changes

- `/ptp:telemetry` **survives** as a thin router: a pointer table naming the seven
  `/ptp:telemetry-<name>` leaf commands and their skills, plus dispatch — its ~70-line
  per-subcommand hard-rules block is deleted, after each rule is verified present in its leaf.
- The router now passes its argument remainder through **verbatim**; `report`'s `write`-keyword strip
  and `analyze`'s not-a-selector rule become leaf facts.
- `skills/ptp-telemetry/SKILL.md` becomes substrate plus stubs: **section numbers frozen** (never
  renumbered) and **every stub kept** — deleting them would strand ~254 `§N` citations in two
  never-edited executables and orphan the substrate subsections §12.1 / §13.2 / §17.0–§17.2 that live
  under the retained §12, §13, and §17 headings. The stubs are normalized to one shape per kind, one
  consolidated retired-section map is added after `§0`, and the frontmatter is rewritten.
- README learns the new shape in three places, and the quick-reference card finally lists `analyze`.
- The cross-file **anchor** citations whose target moved into a leaf are repointed by skill name, ids
  unchanged; everything else — including ~40 hardcoded `/ptp:telemetry` strings in
  `scripts/ptp-otel-sink.js`, both bundled executables in full, and every citation whose target
  stayed substrate — is left byte-identical.
- The epic's single version bump to `0.2.24` in both plugin manifests, plus one version-history row.
- The `telemetry` spec gains four requirements and **modifies one** — the existing `analyze`
  subcommand requirement, which pins two pre-split router properties (the verbatim `export`
  parenthetical in `argument-hint`, and `analyze` appearing in a Step-1 enumeration) that the thin
  router deliberately replaces with the pointer table. A **conditional second** modification is
  decided at apply time (tasks 7.1c): the live `status` requirement still says the router invokes
  `ptp-telemetry` rather than a leaf, and exactly one amendment must exist — carried by `0044_02`
  (an archive-ordering hand-off) or added here if no one carries it.

## Surface area

**Files**
- `commands/telemetry.md` — modified — rewritten as a thin router (114 lines → ~40–60).
- `skills/ptp-telemetry/SKILL.md` — modified — stubs normalized (none deleted), retired-section map
  added after `§0`, `## Purpose` / `## Hard rules` anchored per `0044_01`'s hand-off, frontmatter and
  hard rules pruned to substrate.
- `README.md` — modified — telemetry section, skills table (+7 rows), quick-reference card, one
  version-history row.
- `skills/ptp-config/SKILL.md` — modified — three anchor citations repointed (text only).
- `skills/ptp-run-at-model/SKILL.md` — modified — one anchor citation repointed (text only).
- `skills/ptp-change-selector/SKILL.md` — modified — one anchor citation repointed (text only).
- `scripts/ptp-otel-sink.js`, `scripts/ptp-telemetry-analyze.js` — **not modified** — a closed `§N`
  exemption whose citations resolve through the retained stubs.
- `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` — modified — `0.2.23` → `0.2.24`.
- `skills/ptp-telemetry-<name>/SKILL.md` ×7 — modified **only if** a router rule is found to have no
  home there.

**Classes / components**
None — this repository ships prose skills and commands, not classes.

**Methods / functions**
None — no executable behavior is added, removed, or altered; no script is edited at all.

**Models / data**
None — no record shape, column, store path, config key, or gate changes.
