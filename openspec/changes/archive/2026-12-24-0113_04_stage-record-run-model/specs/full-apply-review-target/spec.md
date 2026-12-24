## ADDED Requirements

### Requirement: The ptp-full-apply apply prompt names its model

`workflows/ptp-full-apply.js` SHALL put ``You are running at model `<model>`.`` in each story's apply prompt, naming the same value it passes as `model` to that `agent()` call.  The first review prompt and the escalated review prompt SHALL keep naming their own model the same way.

#### Scenario: The apply agent is told its model

- **WHEN** a story's resolved apply target is `sonnet.medium`
- **THEN** its apply prompt names model `sonnet` and effort `medium`

#### Scenario: An escalated review names the escalated model

- **WHEN** a story's review runs at `sonnet.high` and escalates to `opus.xhigh`
- **THEN** the re-spawn prompt names `opus` and `xhigh`, and `stages/code.json` records those values for the Claude pass
