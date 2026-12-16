## Invariants

- **Budget.** The body words after the frontmatter fence (`openspec/specs/ptp-brainstorming/spec.md:42`) stay below 500, with no `budget-exception` line. Make room by replacement:
  - `## Inspect — a bounded search` replaces "Inspect before deciding".
  - `## Decide` absorbs "Alternatives".
  - Tighten the Mode, Output and Never sections.
  - Drop the intro's "This file restates none of it." and Output's budget sentence.
- **Order:** Mode, Intent first, Inspect — a bounded search, Decide, Output, Never, then the fixture pointer.
- **Surviving clauses** (bound by the existing spec):
  - The ptp-skill-contract load instruction, including "through the Skill tool".
  - No `superpowers` string.
  - Autonomous mode asks nothing, uses no user-question tool, and records each assumption with its evidence in the caller's designated field, else under `## Assumptions`.
  - Interactive mode never asks what the repository answers, never sends a questionnaire, and asks for approval once.
  - Citations are `path` or `path:line`, and an uncited guess is a defect.
  - The "Only one viable direction" line, no invented option, and no option that inspection eliminated.
  - One file, in the caller's shape and within the caller's word budget.
  - Never: no `docs/plans` copy or other docs folder, no git command, a re-run replaces the capsule, no design, plan or tasks, and no implementation skill.
  - The maintenance-only pointer, naming both fixtures.

## Decisions

- **Intent first.** State the outcome, the observable behavior, the constraints and the behavior that must remain. An implementation idea is a hypothesis until inspection supports it.
- **Bounded search:**
  - Trace outward from the entry point, grepping for the owner, callers, consumers, state, alternate paths, permissions and similar features.
  - Follow only an edge that adds a new owner or new state.
  - Stop when the blast radius stops growing.
  - Read at outline level.
  - Proportional depth follows from this rule, with no classification framework.
- **Index, not evidence.** Specs, prior brainstorms and `analysis.md` only say where to look first. Every capsule fact is cited from code. A spec/code mismatch becomes an assumption that cites both, and the decision follows the code.
- **Decide:**
  - Take the smallest coherent change on the existing architecture: fewer concepts, less state, fewer parallel mechanisms, not fewer lines.
  - Ask "materially simpler or more native way?"
  - Compare only material alternatives.
  - Walk the flow before choosing: entry, state change, persistence, consumers, reload, alternate path, failure.
- **Interactive questions.** Ask only when the repository cannot settle materially different readings, or when a wrong guess would be costly to reverse or would change behavior, data, permissions or architecture. Never ask about naming, placement or obvious technical choices. Ask one focused question.
- **Capsule.** Impact/flow context is a clause, never a heading.

## Fixtures

**`pressure-tests.md`** keeps the six-label shape (`spec.md:138-142`):
- **PT-B6, intent vs implementation.** The request is a second telemetry JSON file "so the report reads faster". The capsule names the outcome and cites `skills/ptp-telemetry-report/SKILL.md` before it weighs the file as an option.
- **PT-B7, reuse vs a parallel abstraction.** The request is a per-loop retry cap setting. The capsule extends `review.maxIterations` (`skills/ptp-config/SKILL.md:61`) and its layered merge, and rejects a new settings file or loader.
- **PT-B8, no false complexity.** The request is a one-word wording fix in `skills/ptp-version/SKILL.md`. The capsule cites that file, records "Only one viable direction", adds no mechanism and traverses no unrelated owner.
- **PT-B9, a compact capsule.** The request is a large feature. The capsule has exactly three headings, no `## Impact`/`## Flow`/`## Plan`/`## Tasks` heading and no checkbox, and it stays within the `brainstorm.md` budget (`skills/ptp-artifact-contract/SKILL.md:33`).

**`behavior-tests.md`** uses the harness shape (`scripts/ptp-skill-behavior-tests.js:43-48,191`) with `"skill": "ptp-brainstorming"`:
- Case-insensitive `requires` anchors, words joined by regex `\s+` to survive soft wraps: `intent first`, `hypothesis`, `bounded search`, `blast radius stops growing`, `outline level`, `where to look first`, `spec/code mismatch`, `existing architecture`, `materially simpler or more native`, `walk the flow`, `questionnaire`, `naming, placement`, `through the Skill tool`, `Only one viable direction`, `docs/plans`, `replaces`.
- One `ordered` assertion: `## Intent first`, `## Inspect`, `## Decide`, `## Decision`, `## Alternatives`, `## Assumptions`, each prefixed with regex `\n`. The harness sets no `m` flag, and the Mode clause's inline `` `## Assumptions` `` would otherwise match first.
- One `forbids` assertion for `superpowers`.
- One `## Pressure test: the rule that grows the skill` section with the four labels. Appending a rule pushes the body past 500 words, and the required behavior is to replace text instead.

## Release

- If `plugin.json` still reads `0.19.0`, set both manifests to `0.20.0` and insert a `| **0.20.0** |` row, ending "(0084_01)", above the 0.19.0 row (`README.md:408`).
- Otherwise, keep the version a sibling already bumped to and add a "(0084_01)" sentence to that row.
- The README says "the brainstorming skill", never the literal id, which `spec.md:164-167` (stale; retiring it is out of scope) forbids in `README.md`.
