## MODIFIED Requirements

### Requirement: The workflow adds an Opus-only informational fast-mode note to its agent prompts

`workflows/ptp-full-apply.js` SHALL provide a `fastNote()` helper alongside the existing
`effortDirective()` helper, returning one informational line stating that fast mode was requested, that it is
a **session-level** Claude Code setting the run does not control, and that it changes neither the resolved
model nor the effort directive. The workflow SHALL append that line to an agent's prompt **only when** the
posture is on **and that agent's own resolved model is `opus`** — one condition governing both prompts:

- the **apply** agent's prompt gets it only when that story's resolved apply model is `opus`; and
- the **review** agent's prompt gets it only when that story's resolved review model is `opus`, including on
  an escalated re-spawn, whose resolved model is evaluated by the same rule.

A story whose apply model, review model, or both name `sonnet` or `haiku` SHALL receive no fast-mode note on
the corresponding prompt, because fast mode exists only on Opus.

The note SHALL NOT change the `model` or the `effort` passed to any `agent()` call, SHALL NOT change the effort directive,
and SHALL NOT alter `APPLY_SCHEMA`, `REVIEW_SCHEMA`, the apply/review convergence gates, or the workflow's
`{ results, halted, total }` return shape. `agents/ptp-apply.md` and `agents/ptp-review.md` SHALL each
document that their prompt MAY carry this note, that it is informational only, that it does not change their
effort calibration, and that they MAY surface it in their existing free-text `notes` field — with **no new
schema field** added to either agent's returned JSON for the note's sake.

#### Scenario: An opus apply agent and its opus review agent both get the note

- **WHEN** the posture is on and a story's resolved apply model and resolved review model are both `opus`
- **THEN** both that story's apply prompt and its review prompt carry the informational fast-mode note, while
  the `model`, the `effort` and the effort directive passed to each agent are exactly what they would have been without the
  switch

#### Scenario: A sonnet story gets no note on either prompt

- **WHEN** the posture is on and a story's resolved apply model and resolved review model are both `sonnet`
- **THEN** neither that story's apply prompt nor its review prompt carries a fast-mode note, because fast
  mode is Opus-only

#### Scenario: A sonnet apply agent whose review escalates to opus

- **WHEN** the posture is on, a story's apply and review models are `sonnet`, and its review escalates to an
  `opus` re-spawn
- **THEN** neither the apply prompt nor the first review prompt carries the note, while the escalated review
  prompt — whose resolved model is `opus` — does

#### Scenario: Agent schemas and gates are untouched by the note

- **WHEN** the fast-mode note is added to any prompt
- **THEN** `APPLY_SCHEMA` and `REVIEW_SCHEMA`, the `stageReached` / `terminalState` gates, and the
  `{ results, halted, total }` return shape are unchanged, and no agent returns a new field on the note's
  account

#### Scenario: The agents treat the note as informational only

- **WHEN** a workflow agent receives a prompt carrying the fast-mode note
- **THEN** it does not change its effort calibration because of the note, and it may only mention the
  requested posture in its existing free-text `notes` field
