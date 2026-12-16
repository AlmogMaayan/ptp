## MODIFIED Requirements

### Requirement: brainstorm-decompose fans out, joins, and reports deterministically

`/ptp:brainstorm-decompose` SHALL run beat-3's members under the `ptp-parallel-fanout` contract,
citing it for the four safety conditions, the effective-parallel resolution, the cap and batching,
the aggregation rule, and the join-then-gate rule rather than restating them. Condition 1 SHALL be
established by each member writing only within its own pre-allocated
`openspec/changes/<slice-id>/brainstorm.md`, with no other shared path written. Members SHALL run
serially in ascending story order by default and fan out only when the effective decision is `on`
and all four conditions hold; failure handling SHALL be join-then-gate on both paths.

The command SHALL append no per-slice cross-reference and SHALL create no umbrella decomposition
document; the split's rationale and dependency edges appear in the terminal report and each slice's
own scoped brainstorm.

The command MAY supply its beat-1 `openspec list` / `openspec list --specs` capture as
`ptp-run-at-model`'s optional part (f) to members started before any member has written, and SHALL
supply none under `roles.main=codex`.

After every member returns, the report SHALL be sorted by **ascending change id** and SHALL list every
slice's scope and dependencies, every unsuccessful member, and — **only when every member completed
successfully** — the next command `/ptp:plan <first-slice-id>`. The command SHALL NOT invoke or chain
`/ptp:plan` or `/ptp:apply` under any circumstance.

#### Scenario: Report order does not follow completion order

- **WHEN** the members for `XXXX_03_*`, `XXXX_01_*`, and `XXXX_02_*` return in that order
- **THEN** the report lists them as `XXXX_01_*`, `XXXX_02_*`, `XXXX_03_*`

#### Scenario: An unsuccessful member withholds the next command

- **WHEN** one member fails while the others succeed
- **THEN** the report names the failed slice, offers no `/ptp:plan` next command, and does not report
  the overall run as successful
