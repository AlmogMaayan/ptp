# Brainstorm — Superpowers migration policy and the shared PTP skill contract

## Decision

Open epic B2 with **contract only**: add one PTP-owned reference skill, `ptp-skill-contract`, that the
seven future replacement skills are written to, and one normative migration/coexistence policy stating
that conflict-free PTP operation requires Superpowers **absent or disabled**. Add no replacement skill
and rewire no caller. Two new spec capabilities carry it — `skill-contract` (the shared contract) and
`superpowers-migration` (the policy) — plus one narrow `plugin-docs` requirement for the single
user-facing fact that is true **today**: an independently installed Superpowers plugin injects
`superpowers:using-superpowers` through its own `SessionStart` hook, and PTP cannot neutralize another
plugin's hook.

## Material alternatives

**A. One reference skill + separate policy capability. (Chosen.)** The contract and the migration policy
have different audiences and different lifetimes: the contract binds slices 0057_08–10 as they author
skills; the policy binds 0057_11 and the user-facing docs. Splitting them means 0057_11 can satisfy the
policy without reopening the authoring contract. Cost: two new capabilities instead of one.

**B. One combined capability.** Fewer moving parts, but it fuses an authoring rubric with a deployment
policy, so any later edit to either touches the same spec and every B2 slice re-reads material it does
not need. Rejected — it is the exact duplication this epic exists to remove.

**C. Put the shared shapes inline in each of the seven replacement skills.** No new file, and each skill
is self-contained for a Codex role. Rejected: seven copies of the finding format is precisely the
"policies are mirrored" defect the analysis names, and the 500-word per-skill budget cannot hold the
shared shapes plus the skill's own method.

## Assumptions (autonomous mode — no questions asked)

1. **Capability naming follows the existing convention**, which strips the `ptp-` prefix from the skill
   name (`ptp-agent-roles` → `agent-roles`, `ptp-codex-mode` → `codex-mode`). So the skill is
   `ptp-skill-contract` and the capability is `skill-contract`.
2. **The compact artifact contract is referenced, not restated.** 0057_02 owns the artifact shapes and
   0057_03 owns the writers. `ptp-skill-contract` cites that contract as the artifact authority and
   defines only what is genuinely new here: the finding-emission shape, agent neutrality, and the
   per-skill budget.
3. **The user-facing README migration text waits for 0057_11.** Today `README.md` lists Superpowers as a
   required prerequisite and PTP still invokes it. Publishing "conflict-free PTP requires Superpowers
   absent or disabled" now would contradict a live prerequisite, which the plan-review rubric treats as
   two artifacts disagreeing. Only the hook caveat — true regardless of which slice has landed — goes
   into `README.md` here.
4. **Coexistence is out of scope, not unsupported-forever.** The policy declares it a separately
   testable compatibility mode with a named test obligation, so a later epic can add it without
   contradicting this one.

## Open consequence worth recording

A Codex role cannot always reach the plugin's resolved skill path: the read-only reviewer is deliberately
closed-book (`commands/codex-review-plan.md` "Why this command is closed-book"), and a `workspace-write`
main run is rooted at the *user's* project, not at the plugin cache. So the contract admits **two**
delivery modes — verbatim inline carriage, and a path read when the path is verified readable — and bans
only the third thing: a paraphrased or reduced fallback. This mirrors the choice
`skills/ptp-run-at-model/SKILL.md` already offers the `main=codex` direction.
