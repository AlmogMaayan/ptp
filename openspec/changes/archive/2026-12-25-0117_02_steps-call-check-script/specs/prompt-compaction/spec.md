## MODIFIED Requirements

### Requirement: The closed-book Codex payload carries only the review kind's required set

Every closed-book Codex review prompt SHALL be composed from a required-artifact set fixed per review
kind, plus the source excerpts the artifacts actually cite:

- `artifact`: `proposal.md`, `design.md` when present, `tasks.md`, `specs/**/spec.md`, and the
  authoritative validate and `ptp-check.js` output;
- `code`: the contract artifacts (`proposal.md`, `design.md` when present, `tasks.md`, and
  `specs/**/spec.md`), the merge-base diff, the validate result, and test results;
- `brainstorm`: `brainstorm.md`, with no validate result;
- `prompt`: the current passed text and its request context.

`TLDR.md` and `effort.md` SHALL NOT be inlined for any kind. `brainstorm.md` SHALL be inlined for kind
`artifact` only when an open finding disputes the source of a decision, and then only for the iteration
carrying that finding; for that iteration it forms part of the kind's **effective** required set, so
carrying it is required rather than prohibited.

An uncommitted-working-tree review is a `code` review over its own scope: it SHALL inline the
staged + unstaged + untracked working-tree contents rather than a merge-base diff, SHALL inline the
contract artifacts only when a change selector was supplied, SHALL carry no `openspec validate` result
(there may be no change folder to validate), and SHALL remain runnable with no change
folder at all.

#### Scenario: an artifact review omits TLDR and effort

- **WHEN** the closed-book prompt for a `kind=artifact` review is assembled
- **THEN** it inlines the proposal, the design when present, the tasks, the spec deltas, the
  authoritative check output, and the cited source excerpts, and inlines neither `TLDR.md` nor
  `effort.md`

#### Scenario: a brainstorm review carries the brainstorm and no validate result

- **WHEN** the closed-book prompt for a `kind=brainstorm` review is assembled
- **THEN** it inlines `brainstorm.md` and the cited source excerpts only, and carries no
  `openspec validate` result

#### Scenario: a disputed decision source pulls the brainstorm in for one iteration

- **WHEN** an open `kind=artifact` finding disputes where a decision came from
- **THEN** `brainstorm.md` is inlined for that iteration's prompt, and is absent again once that
  finding is resolved or rejected

#### Scenario: an uncommitted review keeps its working-tree scope

- **WHEN** the closed-book prompt for an uncommitted-working-tree review is assembled with no change
  selector
- **THEN** it inlines the staged, unstaged, and untracked working-tree contents and the cited source
  excerpts, and inlines no contract artifacts, no merge-base diff, no validate result, and neither
  `TLDR.md` nor `effort.md`

#### Scenario: a prompt review carries the text and its request context

- **WHEN** the closed-book prompt for a `kind=prompt` review is assembled
- **THEN** it inlines the current passed text, the request context and the cited source excerpts only

#### Scenario: the check output is inlined whole

- **WHEN** the check output for a `kind=artifact` review holds the validation result, the lint report and a word-count row for `tldr.md`
- **THEN** the prompt carries all three, since a row holds a file's word count and not its text

#### Scenario: a validation result fetched directly is inlined too

- **WHEN** the check output has no validation result and the caller validated directly
- **THEN** the prompt carries the direct result as authoritative text beside the check output
