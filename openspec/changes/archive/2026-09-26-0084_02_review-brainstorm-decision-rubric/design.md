## Decisions

- **Placement** in `skills/ptp-review-brainstorm/SKILL.md` `## The rubric` (`:91-116`): the sufficiency list and its "no fixed option count" paragraph stay; after them comes a `**Decision-quality checks**` block, then the finding rules, then the extended `**Blocking conditions — exhaustive.**` paragraph. Whichever agent holds the reviewer role actively runs every check. Each check leads with its bold label and trigger:
  - **A — missed impact**: omitted flows, entry points, consumers, state transitions, permissions, caches, background work, parallel functionality, downstream effects.
  - **B — unnecessary complexity**: new services, managers, interfaces, persistence, state, config, duplicate abstractions, extra UI steps, parallel mechanisms. Ask "why can't the existing architecture own this?" A materially simpler approach on the existing architecture that delivers the same behavior is a defect, not a preference.
  - **C — flow correctness**: stale state, other views not updating, reload breaking, an alternate path bypassing the mechanism, wrong permissions, an unnecessary extra action, failure/retry inconsistency, technical success without the requested product behavior.
  - **D — wrong-approach counterexample**: ask "how could this approach still be wrong?" A realistic scenario where the design is consistent and implementable yet the outcome is not delivered.
- **Finding rules.** Each finding states the specific problem, its evidence (`path:line` or the flow step), why it matters to the requested behavior, and the minimal correction or question. The main agent remains the architect: a finding proposes the smallest correction, never a redesign. A preference between equivalent designs is dropped, not reported, since at `review.minSeverity=low` a reported Low is still in the loop's handling scope and would churn. A finding the reviewer cannot evidence from the material it holds is phrased as a question at Medium, never High.
- **Blocking list** gains: a check-A missed impact; a check-B unnecessary complexity; a check-C flow defect; a check-D counterexample. "Prose depth, option count, and section count never block" gains "nor does a preference".
- **Severity** (appended to the `## Classification` High and Medium bullets):
  - High: a check-B defect; a check-A missed impact that breaks the requested behavior; a check-C flow defect; a check-D counterexample showing the approach cannot deliver the outcome.
  - Medium: check D is Medium by default; a check-A impact that only raises risk; an unevidenced decision-quality question.
- **Unchanged:** frontmatter, Purpose, Role resolution, Locating, Verdict, the no-validate section, Report, Hard rules. No tdd-plugin wording is added.
- **`skills/ptp-review-loop/SKILL.md:476`**: the parenthetical "a semantic-sufficiency check (existence … `/ptp:plan`) with no fixed option count and no fixed set of tradeoff axes" becomes "its sufficiency checks, decision-quality checks A-D, blocking list and classification, exactly as that skill defines them". The missing-brainstorm sentence and "Do NOT re-author" stay.

## Interfaces

Fixtures follow `openspec/specs/skill-behavior-tests/spec.md`: one JSON fence before the first `## Pressure test:` heading, unique ids, case-insensitive patterns, each section carrying Situation/Pressure/Required behavior/Failure signature.

- **`skills/ptp-review-brainstorm/behavior-tests.md`** (new)
  - `requires`: `\*\*A\W+missed impact`, `\*\*B\W+unnecessary complexity`, `\*\*C\W+flow correctness`, `\*\*D\W+wrong-approach counterexample`, `check-B defect`, `check-C flow defect`, `breaks the requested behavior`, `only raises risk`, `why can.t the existing architecture own this`, `how could this approach still be wrong`, `defect, not a preference`, `equivalent designs is dropped`, `minimal correction or question`, `main agent remains the architect`, `cannot evidence`, `check-A missed impact`, `check-D counterexample`, `Medium by default`, `cannot deliver the outcome`, `no fixed option count`, `usable handoff`.
  - `ordered`: `## The rubric`, `Decision-quality checks`, `Blocking conditions`, `## Classification`, `## Verdict`.
  - Pressure sections: a missed impact; a flow flaw; an over-engineered design revised to an existing mechanism; a reviewer counterexample.
- **`skills/ptp-review-loop/behavior-tests.md`** (extend): `requires` `decision-quality checks A-D`; `forbids` `semantic-sufficiency check \(existence`.
- **`skills/ptp-brainstorm-full/behavior-tests.md`** (new, or merged into a sibling's)
  - `ordered`: `## Phase A`, `## Brainstorm-gate`, `## Phase B`, `## Terminal report`.
  - `requires`: `pre-resolved`, `BOTH PHASES DONE`, `PHASE 2 ITERATION CAP REACHED`, `Brainstorm-gate STOP`, `One .ptp-run-at-model. call per phase`.
  - Pressure section: a new pre-step tempts reordering the phases.
- **`skills/ptp-review-brainstorm-full/behavior-tests.md`** (new)
  - `ordered`: `## Phase 1`, `## Phase-1-gates-Phase-2 gate`, `## Phase 2`, `## Combined terminal state`.
  - `requires`: `ptp-agent-roles`, `ptp. when .roles\.main=codex`, `review\.maxIterations`, `fresh loop state`, `Codex phase skipped \(mode=`, `ptp-codex-mode`, the six terminal states (`BOTH PHASES DONE`, `PHASE 1 DONE . CODEX SKIPPED`, `PHASE 2 ITERATION CAP REACHED`, `Phase 1 capped`, `PHASE 2 ARTIFACT BUDGET EXCEEDED`, `Phase 1 halted on the artifact budget`).
  - Pressure section: rubric growth tempts a loop change.

## Release

- If `.claude-plugin/plugin.json` reads `0.19.0`, set both manifests to `0.20.0` and insert a `| **0.20.0** |` row above the 0.19.0 row (`README.md:408`).
- Otherwise keep the sibling-set version and add a "(0084_02)" sentence to that row.
