## Decision

Close epic 0073 by reconciling the `superpowers-migration` policy into a **conditional
two-environment** shape keyed by `tdd-plugin`, writing it in both the canonical spec
(`openspec/specs/superpowers-migration/spec.md`) and the durable published copy at
`skills/ptp-skill-contract/SKILL.md:100-117` ("Supported environment and coexistence"), and shipping
the `0.13.0` version bump. Each rewritten requirement **references** the mechanism requirements the six
prior slices already own — it never restates them:

- config *The top-level tdd-plugin configuration key* (0073_01)
- run-at-model *Selecting tdd-plugin=superpowers without Superpowers present and enabled is a hard stop* (0073_02)
- run-at-model *Main-run prompts carry a skill-set directive stating the resolved tdd-plugin value* + full-apply-review-target *The ptp-full-apply apply and review prompts carry the skill-set directive* (0073_03)
- superpowers-migration *No active runtime surface invokes a Superpowers skill* — MODIFIED again here to the final consolidated form, superseding 0073_04's minimal narrowing (0073_04)
- superpowers-migration *Restored Superpowers writing arms redirect output to ptp targets and run autonomously* (0073_05) — referenced, not re-added
- run-at-model *A main=codex run receives the governing Superpowers skill text…* + skill-contract *PTP-owned skills are agent-neutral with two admissible delivery modes* (0073_06)

Six requirement rewrites (§7 of the brainstorm): R1 rename+rewrite to the two-environment policy; R2
(*PTP does not claim to neutralize another plugin's SessionStart hook*) carried forward **verbatim**,
absent from the delta; R3 rename+rewrite to directive-governed best-effort coexistence with precedence
tests still deferred; R4 the final consolidated conditional invocation gate; R6 the widened dependency
surface; R7 scoped to `tdd-plugin=ptp`. Deltas use OpenSpec `## RENAMED` (for R1/R3, since apply order
is RENAMED→MODIFIED and MODIFIED must reference the new header) plus `## MODIFIED`.

**Marker-gate script.** Replace the spec's zero-token grep one-liner with an executable
`scripts/ptp-superpowers-invocation-gate.js` (zero-dependency Node): emit each `superpowers:` token as
`file:line:token` across `commands agents skills workflows scripts README.md .claude-plugin`, admit a
token iff it is the `superpowers:using-superpowers` citation **or** its line also contains the literal
`tdd-plugin=superpowers` marker (0073_04's established convention, verified in its design.md — not a
new marker), assert the citation appears exactly once, exit 0 on pass. Token-level, never line-level
`grep -v` (which the current spec ~:109-112 forbids). A sibling test drives it over synthetic fixtures.

**README.** Widen the migration note (`README.md:21`) to the two-environment framing; add a
prerequisites row "Superpowers (optional — required only when `tdd-plugin=superpowers`)"; the
`tdd-plugin` config row is 0073_01's task (referenced, not duplicated); add a `0.13.0` changelog row.

**Version.** `.claude-plugin/plugin.json` and `marketplace.json` `0.12.0`→`0.13.0`.

## Alternatives

- Keep old requirement headers, rewrite bodies only (avoid RENAMED) — rejected: the header would then
  contradict the body (e.g. "The supported migration is Superpowers absent or disabled" over a
  two-environment policy). OpenSpec 1.3.1 supports `## RENAMED` cleanly (verified in the installed
  `@fission-ai/openspec` `specs-apply.js`: apply order RENAMED→REMOVED→MODIFIED→ADDED, MODIFIED must
  reference the new header), so rename+modify is safe.
- Re-add 0073_05's output-redirection requirement here — rejected: it is already ADDED by 0073_05 and
  lives in the target spec by archive time; re-adding would collide (ADDED-vs-existing). Reference it.
- A line-level `grep -v` gate — rejected: forbidden by the requirement itself; would hide a forbidden
  token sharing a line with an admitted one.

## Assumptions

- Prior slices are planned (artifacts written), not yet applied; their README/config/version edits are
  their own apply-time tasks. This slice's delta reaches the live spec after 0073_04 archives, so its
  MODIFIED of *No active runtime surface…* matches 0073_04's version and supersedes it — evidence:
  0073_04/design.md "Spec boundary with 0073_07".
- The `superpowers:using-superpowers` citation stays required by `plugin-docs` + `superpowers-migration`
  (base spec:94-97), so the gate keeps admitting exactly that one citation.
- Stale `tdd` row at `README.md:77` ("not yet consumed by any command") — left alone; it does not
  contradict this slice's edits (bystander, out of scope per brainstorm §8 note).
- effort `opus.medium`: broad blast radius on the durable published contract fires an opus trigger, no
  executional-risk category applies, and a fully-specified tasks.md fires the round-down.
