## MODIFIED Requirements

### Requirement: Four safety conditions gate every fan-out

The `ptp-parallel-fanout` skill SHALL define exactly four conditions that a caller MUST establish
**before** fanning out, and SHALL require that a caller unable to establish all four runs its items
**serially** instead:

1. **Write sets are provably disjoint by construction** — each member's write set is a distinct
   filesystem subtree known before the fan-out begins, not merely unlikely to overlap. Per-slice
   OpenSpec change folders (`openspec/changes/<id>/`) with **pre-allocated** change ids SHALL be
   named as the canonical qualifying case; shared source code SHALL be named as not qualifying.

   The condition SHALL have **no exception**: a member that writes any shared path outside its own
   subtree fails the condition.
2. **No member performs a git state change** — no branch cut, stash, checkout, or commit. The
   `ptp-branch-guard` preamble SHALL run once, up front, in the outer session, and every member
   SHALL reach only the guard's no-op path.
3. **Aggregation is order-independent** — members MAY finish in any order; results SHALL be joined
   and then sorted by ascending change id (story order) before any report is emitted, so the report
   is byte-stable regardless of completion order.
4. **Gate semantics are join-then-gate** — a gate that was previously fail-fast ("stop before
   starting the next item") SHALL become "join every member, then gate the joined set". The skill
   SHALL state explicitly that this preserves the safety property (never proceed past a failed
   gate) and knowingly gives up the economy property (later members' work is spent before an
   earlier failure is known).

The conditions SHALL be stated as caller obligations in prose; the skill SHALL NOT claim any runtime
enforcement mechanism.

#### Scenario: Disjoint change folders qualify

- **WHEN** a caller fans out one main run per slice, each writing only into its own pre-allocated
  `openspec/changes/<id>/` folder, with the branch guard already run once in the outer session and
  no member performing any other git state change, with the caller sorting the joined results by
  ascending change id before reporting, and with its gate applied over the joined set rather than
  before each next start
- **THEN** all four conditions are established and the caller MAY fan out

#### Scenario: Shared source files do not qualify

- **WHEN** a caller would fan out members that write source files under a shared working tree
- **THEN** condition 1 is not established and the caller runs the members serially, regardless of
  the resolved `parallel.mode` or any `parallel:on` token

#### Scenario: A write to any shared path outside the member's subtree fails condition 1

- **WHEN** a member would write, besides its own change folder, into any shared store or file
  outside that folder
- **THEN** condition 1 is not established, no path is exempt from it, and the caller runs the
  members serially

#### Scenario: Report ordering does not depend on completion order

- **WHEN** members for `XXXX_03_*`, `XXXX_01_*`, and `XXXX_02_*` finish in that order
- **THEN** the joined report lists them as `XXXX_01_*`, `XXXX_02_*`, `XXXX_03_*` — sorted by
  ascending change id, byte-identical to the report a serial run would have produced

#### Scenario: A failed member gates the joined set rather than the next start

- **WHEN** one member of a fan-out fails its gate while later members are already running
- **THEN** every member is joined first and the gate is then applied over the whole joined set, so
  the caller does not proceed past the failed gate

## REMOVED Requirements

### Requirement: Concurrent telemetry ledger writes are verified, not modified

**Reason**: Epic 0085 removes ptp telemetry.  This requirement only justified condition 1's closed exception for the shared telemetry store, and that exception is removed.

**Migration**: None.  No fan-out member writes a telemetry store after this change.
