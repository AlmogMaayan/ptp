## MODIFIED Requirements

### Requirement: Agent prompts are task-specific

`agents/ptp-apply.md` and `agents/ptp-review.md` SHALL each contain at most **1,500 words** and SHALL
carry only what the spawned agent needs for its own task: resolved change ids, resolved settings,
concise artifact paths, its own return contract, and — for
the review agent — the diff scope and the review contract by reference. They SHALL NOT restate the review-loop, fix-target, or model-dispatch contracts, nor carry
orchestration history from the spawning workflow. Each prompt SHALL use a closed section set —
`agents/ptp-apply.md`: `## Inputs`, `## Task`, `## Return`; `agents/ptp-review.md`: `## Inputs`,
`## Scope`, `## Task`, `## Return` — with no other top-level heading, so a restatement cannot enter as
a section of its own. The closed section set bounds the prompt's shape; what bounds its **content** is
the 1,500-word ceiling together with the owner-derived signature scan of the *Each policy has exactly
one owner* requirement, which covers `agents/` alongside `commands/` and `skills/` and reaches exactly
as far as that requirement states.

#### Scenario: the review agent references the contract instead of restating it

- **WHEN** `agents/ptp-review.md` is rendered for a spawned review agent
- **THEN** it is at most 1,500 words, names the diff scope and the resolved settings it was given, and
  references `ptp-review-loop` for the loop and fix-target contracts and `ptp-run-at-model` for the
  model-dispatch contract — each policy's own owner — instead of restating them

#### Scenario: the apply agent receives resolved inputs, not history

- **WHEN** `agents/ptp-apply.md` is rendered for a spawned apply agent
- **THEN** it is at most 1,500 words and carries the resolved change id, effort level, and artifact paths
  it was given, with no narration of how the orchestrator arrived at them
