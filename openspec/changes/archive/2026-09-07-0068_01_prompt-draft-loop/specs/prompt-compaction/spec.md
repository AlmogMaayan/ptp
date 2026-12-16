# prompt-compaction Specification

## MODIFIED Requirements

### Requirement: Every frontmatter description is a short routing sentence

Every `commands/*.md`, `skills/*/SKILL.md`, and `agents/*.md` file SHALL carry a frontmatter
`description` of **10–25 words** that states what the surface does and when to route to it, and SHALL
NOT restate the surface's rules, steps, terminal states, or contract. The `skills/*/SKILL.md`
description inventory SHALL total **at most 830 words**; the `commands/*.md` description inventory
SHALL total **at most 900 words**. A surface whose disambiguating routing signal genuinely cannot fit
in 25 words SHALL be listed in the budget checker's exemption allowlist together with a one-line
reason, and SHALL NOT simply exceed the budget unlisted. Every allowlist entry SHALL name the file,
the single rule it exempts, and the reason, and SHALL suppress only that rule for that file. Only the
25-word ceiling SHALL be exemptible: the presence of a `description`, its routing-sentence form, and
its 10-word floor SHALL NOT be waived by any allowlist entry.

Word count is measured over whitespace-separated tokens of the `description` value, after joining a
multi-line or block-scalar value and stripping surrounding quotes. A file with frontmatter but no
`description` key is a violation.

The routing-sentence form is enforced by mechanical markers rather than by judgement: the value SHALL contain
at most one sentence-terminating `.`, `?` or `!`, and only as its final character; SHALL contain no
list marker (a line beginning `-`, `*`, or `<digit>.`), no fenced or indented code block, and no
`SHALL` or `MUST`; and SHALL contain no token matching `[A-Z]{3,}` outside the fixed allowlist
`PTP, PRD, TLDR, CLI, API, JSON, MCP, TDD, README` — which is what excludes terminal-state literals
such as `DONE` or `ITERATION CAP REACHED`. These markers are what the budget checker rejects; a description that clears
them but still reads poorly is a review concern, not a checker concern.

#### Scenario: a skill description is rewritten to a routing sentence

- **WHEN** `skills/ptp-backlog/SKILL.md` is loaded for routing
- **THEN** its `description` is between 10 and 25 words, names what the skill owns and when to reach
  for it, and contains none of the schema, transition-table, or validator detail that its body owns

#### Scenario: the description inventories are within budget

- **WHEN** the `description` values of all `skills/*/SKILL.md` and all `commands/*.md` are summed
- **THEN** the skill total is at most 830 words and the command total is at most 900 words

#### Scenario: an over-budget description must be allowlisted, not silently kept

- **WHEN** a surface's routing signal cannot be expressed in 25 words
- **THEN** that file appears in the budget checker's exemption allowlist with a one-line reason, and
  the checker still exits non-zero for any over-budget file that is not listed there
