# Brainstorm — 0057_12_bump-plugin-major-version

Autonomous brainstorm (no user questions asked; assumptions documented below and settled in
`proposal.md`).

## Problem

Bump the ptp plugin's major semver component from `0.2.38` to `1.0.0` everywhere the version is
declared in the repo, without changing anything else.

## What the repo actually says (inspected, not assumed)

- Two manifests carry the version: `.claude-plugin/plugin.json` (`.version`) and
  `.claude-plugin/marketplace.json` (`.plugins[0].version`, `source: "./"` — the marketplace is
  self-hosted from this same repo). No other manifest exists at the repo root.
- `grep -rn 0\.2\.38 .` (minus `.git`) = three hits: the two manifests and `README.md:339`, the
  changelog row for the version that shipped 0056_01.
- `commands/version.md`, `commands/update.md`, `skills/ptp-version/SKILL.md`, and
  `openspec/specs/version-command/spec.md` contain no version literal — they describe the resolution
  method only. There are no fixtures or tests pinning a version. There is no `CHANGELOG.md`.
- `openspec/specs/plugin-docs/spec.md` repeatedly encodes the house rule: *both manifests bumped in
  lockstep, README version history records the change.*
- Siblings `0057_07` and `0057_10` explicitly disclaim any bump of their own and name this slice as
  the owner of the epic's single bump — a one-way reference, not a dependency in either direction.

## Options considered

| # | Option | Verdict |
|---|--------|---------|
| A | Targeted per-file edits + one new README changelog row + a spec delta in `plugin-docs` | **Chosen** |
| B | `0.3.0` minor bump instead | Rejected — the user asked for a major bump |
| C | Fold into another 0057 slice | Rejected — contradicts siblings' byte-identical-manifest deltas |
| D | Single-source the version and generate the second manifest | Rejected — no build pipeline; out of scope |
| E | Repo-wide `sed s/0.2.38/1.0.0/` | Rejected — would rewrite append-only history |

## Assumptions recorded (no user available to confirm)

1. **A major bump is intended even though nothing breaks.** The instruction is explicit, and the
   repo's version carries no published compatibility contract. Handled by disclosing the intent in
   both `## Why` and the README row rather than by second-guessing the instruction.
2. **The README changelog table is the version history and is append-only.** Prior rows describe what
   shipped under each version; rewriting the `0.2.38` row would falsify the record.
3. **`version-command` needs no spec delta.** It hardcodes no version and its resolution and
   comparison behavior is unchanged; the delta lands in `plugin-docs`, which owns the
   manifest-lockstep and README-version-history obligations.
4. **No `design.md`.** Three mechanical edits with no contested decision left to settle.
