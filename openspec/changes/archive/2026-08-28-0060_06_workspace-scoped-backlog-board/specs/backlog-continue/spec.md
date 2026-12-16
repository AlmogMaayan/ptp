## ADDED Requirements

### Requirement: The change-folder lookup is anchored at the resolved workspace root and a wholly-absent prefix set is disclosed

`/ptp:backlog-continue` SHALL resolve the workspace root **once**, before target selection, hold it
fixed for the invocation, and perform the bare flow's `openspec/changes/<prefix>_*` lookup under **that
one bound root** rather than under a root re-resolved at lookup time. That an `openspec/…` literal is
workspace-relative at all is the `workspace` capability's own anchoring rule — owned by
`skills/ptp-workspace/SKILL.md` and established by an earlier slice of this epic — cited here and not
restated; this requirement adds only **which** root the lookup uses.

The binding SHALL happen **inside** the existing precondition that resolves the backlog configuration
and evaluates the capability preflight verdict — which cannot be resolved without it — and which already
precedes target selection. It SHALL add **no** precondition step and **no** new aborting precondition:
the ordered precondition list keeps its steps in the same order, and **no artifact's stated count of
aborting preconditions changes**. As with the runner, this slice SHALL NOT reconcile the divergence that
already exists between the count `openspec/specs/backlog-continue/spec.md` requires and the sub-step
enumeration `skills/ptp-backlog-continue/SKILL.md` states; that divergence predates this slice, is left
exactly as found, and SHALL NOT be treated as licensed or settled by it. Its existing behavior for a prefix naming no
folder — skip it, note it in the report as
already-archived or absent, and continue — SHALL be unchanged, that shape being the expected one for a
retry after a partial run.

Where **every** prefix in the candidate entry's `changeEpics` names no folder under the resolved
workspace root, the report SHALL name that root prominently beside the absent prefixes and SHALL state
that the settle archived nothing. That statement SHALL be a **disclosure**: it SHALL NOT refuse the
settle, SHALL NOT change the entry's status on its own, and SHALL NOT assert that a workspace mismatch
occurred, the store carrying nothing with which to establish one. Refusing on this ground SHALL NOT be
introduced, a refusal stranding a legitimate retry with no writer able to move the entry.

#### Scenario: The precondition list is unchanged

- **WHEN** the command's preconditions are inspected after this change
- **THEN** the workspace binding sits inside the configuration-and-preflight precondition, no step and
  no aborting precondition was added, the ordered list still runs classify → configuration-and-preflight
  → target selection → branch guard, and no artifact's stated count changed

#### Scenario: The lookup follows the resolved workspace

- **WHEN** the invocation's resolved workspace root is not the repository root and a prefix's change
  folder exists under that workspace
- **THEN** the folder is located, its tasks are checked off, and no lookup is attempted at the
  repository root

#### Scenario: An all-absent prefix set is disclosed rather than refused

- **WHEN** every prefix in the candidate's `changeEpics` names no folder under the resolved workspace
  root
- **THEN** the report names the resolved workspace root and the absent prefixes and states that the
  settle archived nothing, without refusing and without asserting that a mismatch occurred
