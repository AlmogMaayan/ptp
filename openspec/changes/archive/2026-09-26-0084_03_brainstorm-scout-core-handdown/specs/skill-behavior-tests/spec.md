## ADDED Requirements

### Requirement: A behavior-test assertion may target a reference file of its own skill

A `behavior-tests.md` assertion SHALL accept an optional `file` naming `references/<name>.md` inside
the fixture's own skill directory; the harness SHALL evaluate that assertion against that file's text.
For such an assertion this SHALL take precedence over the `SKILL.md`-body rule of *Skills governed by
this fixture contract ship a colocated behavior-test fixture*. A `file` value outside that shape,
resolving outside the skill directory, or naming a missing file SHALL fail that assertion.

#### Scenario: A reference rule is pinned

- **WHEN** an assertion carries `"file": "references/scout-prestep.md"` and its pattern occurs only in that file
- **THEN** the assertion passes

#### Scenario: An escaping path fails

- **WHEN** an assertion carries `"file": "../other/SKILL.md"`
- **THEN** the harness reports a failure for that assertion id and exits non-zero
