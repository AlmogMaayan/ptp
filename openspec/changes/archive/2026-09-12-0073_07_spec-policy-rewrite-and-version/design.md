# Design — spec/policy rewrite and version (epic 0073 close)

## Delta composition across the epic

OpenSpec applies deltas per archived change in dependency order. By this slice's archive time the live
`superpowers-migration` spec = base + 0073_04's MODIFIED *No active runtime surface…* + 0073_05's ADDED
*Restored Superpowers writing arms…*. Verified in the installed `@fission-ai/openspec`
`dist/core/specs-apply.js`: apply order is RENAMED → REMOVED → MODIFIED → ADDED, and **MODIFIED must
reference the new header when a RENAMED exists**. So:

- **R1 / R3 (name + body change):** one `## RENAMED` entry (`FROM`/`TO`) + a `## MODIFIED` block under
  the **new** header. Rename runs first (carrying the old body), then MODIFIED replaces it.
- **R4 (body only):** `## MODIFIED` keeping the header *No active runtime surface invokes a Superpowers
  skill*; matches 0073_04's live version and supersedes it — this is the epic's final, consolidated form.
- **R6 / R7 (body only):** `## MODIFIED` keeping their headers.
- **R2:** absent from the delta → carried forward verbatim (unchanged requirements are not deltas).
- **0073_05's added requirement:** absent from the delta → re-adding would collide with the live ADDED.
  Referenced in prose only.

`openspec validate <id> --strict` checks the delta standalone (well-formed sections, each requirement
has ≥1 scenario); base-spec matching is an archive-time concern the composition above satisfies.

## Requirement-by-requirement rewrite

Wording is adopted from the brainstorm's §7 drafts, adapted to what 0073_01-06 actually built:

- **R1** names the two environments and pins resolution to the config key (references config *The
  top-level tdd-plugin configuration key* and, for the absent/disabled hard stop, run-at-model
  *Selecting tdd-plugin=superpowers without Superpowers present and enabled is a hard stop*). It does
  **not** restate detection, output redirection, or the directive.
- **R3** states the directive-governed best-effort coexistence, referencing run-at-model *Main-run
  prompts carry a skill-set directive…*, full-apply-review-target *The ptp-full-apply apply and review
  prompts carry the skill-set directive*, and (codex) run-at-model *A main=codex run receives the
  governing Superpowers skill text…*. It keeps the R2 promise (no hook-neutralization claim) and keeps
  platform-specific precedence tests as the still-open discharge obligation.
- **R4** finalizes the conditional gate: every `superpowers:` token in an active file is admitted iff it
  is the `superpowers:using-superpowers` citation **or** its line also carries `tdd-plugin=superpowers`
  (0073_04's marker convention, verified in 0073_04/design.md — reused, not reinvented). It preserves
  the four normative gate properties, restated against the marked-line form, and names the executable
  script + the paired citation-count assertion. References 0073_05 for the writing-arm override mechanism.
- **R6** widens the current-state documentation count: the migration note, the `tdd-plugin` config row
  (0073_01's task), the "Superpowers (optional — required only when `tdd-plugin=superpowers`)"
  prerequisites row, and command/agent prose naming Superpowers under that value are all admitted named
  mentions rather than violations. Changelog rows stay history, unrewritten.
- **R7** scopes the demonstrated-independence claim to the `tdd-plugin=ptp` environment.

## Marker-gate script

`scripts/ptp-superpowers-invocation-gate.js` — zero-dependency Node, mirroring the existing script
style (`ptp-skill-behavior-tests.js`). Walk `commands agents skills workflows scripts README.md
.claude-plugin` (skip `openspec/changes/archive/`, and — per the requirement's no-scan-the-changelog
property — skip `README.md`'s `## Changelog` section, whose history rows are neither scanned nor
counted). For every line, find each `superpowers:[a-z-]+`
occurrence; a token is admitted iff the whole matched token is `superpowers:using-superpowers` **or**
the line also contains the literal `tdd-plugin=superpowers`. Collect unadmitted tokens as
`file:line:token`; also count `superpowers:using-superpowers` occurrences and require exactly one.
Exit 0 when no unadmitted token and the citation count is 1; else print offenders and exit 1. This is
token-level classification, never a line-level `grep -v` (forbidden by the requirement). A sibling test
(`scripts/ptp-superpowers-invocation-gate.test.js` or a case wired into `scripts/ptp-test.js`) drives it
over synthetic fixtures: a clean tree (pass), a bare unmarked `superpowers:brainstorming` (fail), a
marked branch line (pass), a duplicated/missing citation (fail).

## Durable published copy

The `ptp-skill-contract` "Supported environment and coexistence" section is rewritten to the same
policy prose (the shipping text). It stays a policy statement citing the `superpowers-migration`
capability as normative owner; it does not restate the gate script or mechanism requirements. The
Agent-neutrality section (mode-2 Superpowers install root) is 0073_06's edit — untouched here.

## Version + README

Two JSON version fields `0.12.0`→`0.13.0` (additive, default-preserving minor). README migration note
rewritten to the conditional framing; new prerequisites row; new `0.13.0` changelog row. README is not a
spec — tracked as tasks, not a spec delta.

## Alternatives

Covered in `brainstorm.md` (avoid-RENAMED, re-add-0073_05, line-level grep) — all rejected there.
