# TLDR — 0040_01_review-min-severity-config

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Define a new layered ptp config parameter `review.minSeverity`
(`low`|`medium`|`high`|`critical`, default `low`) meaning "the lowest finding severity worth
handling", wire it into `/ptp:config` and the docs, and deliberately leave it consumed by nothing.

## What changes

- New config key `review.minSeverity` at `["review","minSeverity"]`, sharing the `review` parent with
  the existing `review.maxIterations`.
- It is a **threshold**, not an equality test: `low`=1 < `medium`=2 < `high`=3 < `critical`=4, and a
  finding is in scope when its rank is **at or above** the configured value. Default `low` = every
  severity = exactly today's behavior.
- `/ptp:config` gains a twelfth parameter, "Lowest severity to handle", with four enum values.
- `skills/ptp-review-loop/SKILL.md` gains a resolution block next to `review.maxIterations`: global
  then project, invalid layer ignored, never throws, never STOPs, defaults to `low`.
- README documents the key, its precedence, and — plainly — that nothing reads it yet.
- **Zero behavior change.** No review loop, review agent, verdict, or archive gate is touched. Those
  are slices 0040_02 / 0040_03 / 0040_04.

## Surface area

**Files**
- `skills/ptp-config/SKILL.md` — modified — eight touch points in all: the registry entry, six other
  enumeration sites, and a hard rule.
- `commands/config.md` — modified — frontmatter description, prose enumeration (eleven → twelve), one
  hard rule.
- `skills/ptp-review-loop/SKILL.md` — modified — one new `## Resolution` block; nothing else in the
  file moves.
- `README.md` — modified — new `review.*` Configuration subsection, `review` block in the JSON
  example, `/ptp:config` count and value-kind list.
- `openspec/changes/0040_01_review-min-severity-config/specs/config/spec.md` — added — one MODIFIED
  and two ADDED requirements.

**Classes / components**
None.

**Methods / functions**
None.

**Models / data**
- The ptp config JSON schema gains one optional key, `review.minSeverity`. No stored file is
  migrated, rewritten, or invalidated; existing config files remain valid unchanged.
