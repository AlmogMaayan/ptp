## ADDED Requirements

### Requirement: /ptp:plan settles supplied open findings

An orchestrating caller MAY supply `/ptp:plan` an explicit list of open review findings beside the request.  The command SHALL NOT parse it from request text or save it.  The prompt of steps 2-6 SHALL carry the whole list.  A successful plan without `NEEDS SPLIT` SHALL settle every finding that touches its change or that its scope names: resolve it in the story's artifacts, or reject it with the check it ran.  An absent or empty list SHALL change nothing.

#### Scenario: A real finding is resolved

- **WHEN** a supplied finding says a requirement has no task, and the check confirms it
- **THEN** the written `tasks.md` covers that requirement

#### Scenario: A wrong finding is rejected

- **WHEN** a supplied finding names a missing file and the planner sees that the file exists
- **THEN** no artifact changes for it, and the report gives the check

#### Scenario: A finding about the container

- **WHEN** a confirmed finding is about the epic container's `brainstorm.md`
- **THEN** it is resolved in the story's own artifacts, and the container is not edited

#### Scenario: No list

- **WHEN** `/ptp:plan` runs without the list
- **THEN** its prompt, artifacts and report are the same as without this input

### Requirement: /ptp:plan reports each supplied finding

With a supplied list, a successful `/ptp:plan` report SHALL carry one line per finding, in list order: resolved with the artifact, rejected with the check and its result, out of scope, or open.  A `NEEDS SPLIT` report SHALL mark each finding in its scope open.  The planning artifacts SHALL NOT mention the list or its findings.

#### Scenario: Every finding has a line

- **WHEN** three findings are supplied, and the plan resolves one, rejects one and finds one outside its scope
- **THEN** the report has three finding lines in list order

#### Scenario: A split leaves findings open

- **WHEN** the run returns `NEEDS SPLIT`
- **THEN** its report marks each finding in its scope open
