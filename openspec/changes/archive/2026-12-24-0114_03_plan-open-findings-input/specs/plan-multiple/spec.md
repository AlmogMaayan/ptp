## ADDED Requirements

### Requirement: plan-multiple accepts an open-findings input

An orchestrating command MAY supply `/ptp:plan-multiple` an explicit list of open review findings beside the request, carried like the pre-resolved parallel posture.  The command SHALL NOT parse the list from the request text, scan it for tokens, or save it as a file.  An absent or empty list SHALL leave every prompt, decision and report as it is without this input.

#### Scenario: No list

- **WHEN** a user types `/ptp:plan-multiple <request>`
- **THEN** no prompt mentions findings, and the report has no findings section

#### Scenario: A finding quotes a token

- **WHEN** a supplied finding contains the text `parallel:on`
- **THEN** the parallel decision does not change, and the text reaches the planners unchanged

### Requirement: The open findings reach every planning run

In every mode, the decompose prompt, every member prompt and the single `/ptp:plan` call on the fallback path SHALL carry the whole list unchanged, under either `roles.main` value.  Each member prompt SHALL require its planner to settle and report the findings as `/ptp:plan` does.

#### Scenario: A re-cut passes the list on

- **WHEN** a re-cut with two findings splits into three children
- **THEN** the decompose prompt and all three member prompts carry both findings

#### Scenario: The fallback passes the list on

- **WHEN** the decompose run returns `PLAN-MULTIPLE-FALLBACK`, without the opus re-cut input
- **THEN** the single `/ptp:plan` call gets the list as an explicit input, and the payload is still one line

### Requirement: The decompose run gives every finding a slice

The decompose run SHALL settle no finding and SHALL add nothing about findings to its return outside the scope text.  On a split, it SHALL place every finding in the scope of each slice it affects, or of the first slice when it affects none.  Each of those scopes SHALL carry the parent text needed to check it.  Findings SHALL NOT change the rules that decide whether to split.

#### Scenario: The parent folder is gone

- **WHEN** a finding is about a decision in the parent's `design.md`, and the split deletes the parent
- **THEN** the scope of each slice the finding affects carries that decision

### Requirement: The report shows every finding's result

With a supplied list, step 6 SHALL list every finding in list order with each slice's result.  A finding is open when no slice resolved or rejected it, or when a slice marks it open or reports no line for it.  While a finding is open, the report SHALL name it and SHALL offer no `/ptp:apply`.  An opus fallback that starts no planner SHALL report every finding open.

#### Scenario: All findings are settled

- **WHEN** every slice gets planned, one slice resolves finding 1, another rejects finding 2, and other results are out of scope
- **THEN** the report shows both results, and offers `/ptp:apply <first-slice-id>`

#### Scenario: Nobody settles a finding

- **WHEN** every member reports finding 2 as out of scope
- **THEN** the report names finding 2 as open, and offers no `/ptp:apply`

### Requirement: The findings list is a report input

As the one exception to the closed input list in "Fan-out results are joined, verified, and reported deterministically", the step-6 report SHALL also depend on a supplied findings list.  It SHALL still not depend on the order in which members finish.

#### Scenario: Member order does not change the findings section

- **WHEN** the same member results arrive in two different orders
- **THEN** both reports list the same findings with the same results, in list order
