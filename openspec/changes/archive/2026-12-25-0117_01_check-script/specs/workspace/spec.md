## MODIFIED Requirements

### Requirement: The openspec CLI is invoked with cwd at the resolved workspace root

`skills/ptp-workspace/SKILL.md` SHALL state that every ptp step invoking the openspec CLI runs it with
the working directory set to the resolved workspace root, and that the directory change and the CLI
invocation occur in the **same shell invocation**.

The rule SHALL record the two facts that make it necessary: the CLI is strictly cwd-local, erroring
with `No OpenSpec changes directory found` rather than searching upward; and the agent harness resets
the shell working directory between calls, so a directory change made in one call does not persist to
the next.

The rule SHALL NOT extend the directory change to invocations of ptp's own scripts, which are spelled
as paths relative to the ptp checkout and SHALL instead receive the resolved root as an argument.

#### Scenario: The CLI call carries its own directory change

- **WHEN** a ptp step runs `openspec validate` or `openspec list` for a workspace
- **THEN** the directory change to the resolved workspace root and the CLI invocation are issued in one
  shell invocation, and neither relies on a directory change made by an earlier call

#### Scenario: A ptp script is not run through a directory change

- **WHEN** a ptp step runs a script spelled as a path relative to the ptp checkout
- **THEN** it is invoked without changing the working directory, and the resolved workspace root is
  supplied as an argument instead

#### Scenario: A ptp script starts the CLI itself

- **WHEN** a ptp script runs the openspec CLI as part of its own work
- **THEN** it sets the working directory of the CLI's child process to the root it received as an argument, which satisfies this rule with no directory change in the calling shell, and `skills/ptp-workspace/SKILL.md` says so
