# manual-task-rubric Spec Delta

## MODIFIED Requirements

### Requirement: Superpowers artifact rubric detects banned manual tasks in `tasks.md`

The Superpowers artifact rubric authored inline in `commands/review-plan.md` step 3 SHALL, as a named
**banned-manual-task check** within the blocking condition *"a task is not agent-executable, or is not
verifiable by an automated check"*, flag every `tasks.md` checkbox whose completion depends on a
person acting outside the reach of the agent that runs `/ptp:apply`. This check is the detection half
of that blocking condition and SHALL NOT be a separate rubric item, so the rubric's exhaustive
block-list stays exhaustive.

The check SHALL be stated as an **executor** test — who must act — and SHALL NOT be stated as a list
of forbidden words. The rubric SHALL name illustrative banned shapes explicitly as illustrations of
the executor test rather than as the test itself. That vocabulary is owned by the `tasks-authoring`
capability (`0053_01_no-manual-tasks-authoring`) and SHALL be carried over from it rather than
independently invented: **manual QA**; **manual or exploratory testing**; **"manually verify"**;
**"verify by hand"**; **"check in the browser"**; **"have a human confirm"**; **"ask the user to
try"**. The rubric MAY name further illustrations in the same spirit (for example "visually inspect",
human sign-off or approval steps, "test on a physical device"), marked as additional illustrations of
the same executor test; it SHALL NOT drop or reword any shape `tasks-authoring` names, so the
authoring rule and its detection cannot drift.

The rubric SHALL state one explicit exception: a task that **authors an automated test**, or that runs
a command and asserts on its output, is acceptable even when its prose describes user-facing behavior,
because its executor is the implementing agent.

The exception SHALL be **narrow**: it applies only where the checkbox is otherwise completable by the
implementing agent unaided, as the `tasks-authoring` capability requires. The executor test SHALL be
applied to the checkbox **as a whole**, not to the clause that names a test or a command, so a mixed
checkbox that authors an automated test *and* additionally requires a human to perform, observe, or
confirm anything is still flagged.

The rubric SHALL name `0053_01_no-manual-tasks-authoring` as the normative source of the authoring
ban, so this check reads as detection of an existing rule and not as a second, competing rule.

#### Scenario: A human-executed checkbox is flagged

- **WHEN** `/ptp:review-plan` audits a change whose `tasks.md` contains a checkbox reading
  "manually verify the banner renders correctly in Chrome"
- **THEN** the review reports a banned-manual-task finding naming that checkbox

#### Scenario: A checkbox with no banned phrase but a human executor is flagged

- **WHEN** `/ptp:review-plan` audits a change whose `tasks.md` contains a checkbox reading
  "confirm with the design team before shipping"
- **THEN** the review reports a banned-manual-task finding, the executor being a person even though no
  illustrative banned phrase appears

#### Scenario: A task authoring an automated test is not flagged

- **WHEN** `/ptp:review-plan` audits a change whose `tasks.md` contains a checkbox reading "write a
  Playwright test asserting the banner renders" and whose remaining tasks are all agent-executable
- **THEN** no banned-manual-task finding is reported for that change

#### Scenario: A mixed checkbox is not saved by the exception

- **WHEN** `/ptp:review-plan` audits a change whose `tasks.md` contains a checkbox reading "write a
  Playwright test asserting the banner renders, then manually confirm it looks right in Chrome"
- **THEN** the review reports a banned-manual-task finding, the exception not applying because the
  checkbox **as a whole** still requires a human to act

#### Scenario: A change with no manual tasks is unaffected

- **WHEN** `/ptp:review-plan` audits a change whose `tasks.md` tasks are all executable end-to-end by
  the implementing agent, or whose `tasks.md` contains no tasks at all
- **THEN** the review reports no banned-manual-task finding and the verdict is unchanged from the
  behavior before this check existed

#### Scenario: The check survives the rubric rewrite

- **WHEN** the artifact rubric is read after being rewritten around semantic sufficiency
- **THEN** the banned-manual-task check is still present, still named, still an executor test, still
  classified High, and is anchored to the "task is not agent-executable or verifiable" blocking
  condition rather than to a numbered rubric item
