## MODIFIED Requirements

### Requirement: Every backlog command takes the configuration gate as its own first action

The backlog store contract's configuration-completeness refusal SHALL be discharged by **each consuming
command's own numbered step or precondition**, and SHALL NOT rely on the store skill's read protocol
alone to make it reachable.

Every `/ptp:backlog*` command SHALL take that gate **before** it consults the backlog store skill,
**before** any capability preflight, **before** any transport call that reaches the board, and — for
every command that runs a branch guard — **before** that guard evaluates or cuts a branch.

**"First action" SHALL be qualified rather than left to a reader, because taken literally it is
unsatisfiable.** The gate SHALL be the **first action that reaches the backlog store, the transport, or
the worktree** — equivalently, the last thing before any of them. A command's own **local** checks that
touch none of those three SHALL be permitted to precede it and SHALL NOT be reordered behind it: its
argument parsing and argument-validity checks in every case, and additionally any mode or posture
resolution it already performs there, such as a `codex.mode` resolution, a count-token parse, or an
invocation classification. Preserving that order is deliberate — a malformed argument SHALL still be
reported as a malformed argument rather than masked by a configuration refusal. Requiring the gate
ahead of argument parsing, or ahead of every skill a command consults, SHALL NOT be read into this
requirement; what SHALL be read into it is that the gate precedes consultation of the **backlog store
skill** specifically.

**This constrains what may precede the gate, not what may follow it.** Nothing that reaches the board,
resolves the transport, evaluates a preflight, cuts or moves a branch, or starts a spawned run SHALL be
placed before the gate. Checks that legitimately come **after** it — the capability preflight, and any
remaining posture or mode resolution a command already performs before its branch guard — SHALL be
unaffected, and this requirement SHALL NOT be read as collapsing them into the gate or as forbidding
them their existing position.

Placing the gate
only "before the preflight" SHALL NOT satisfy this requirement, because the preflight is itself a step
of the store skill's read protocol, so a gate scoped that way is reachable only from inside the very
protocol it is meant to precede.

The gate's **grounds SHALL be exactly the store contract's existing two** — an incomplete `backlog.*`
configuration naming the missing required keys, and a colliding resolved status-option table — and a
command SHALL **name** each ground while citing the owning contract for its content. No command SHALL
restate a ground's rule, and this requirement SHALL add no ground.

**The ground count SHALL be two rather than three because the third ground's subject was retired, not
because a live ground was dropped.** The former invalid-transport-server ground was decidable only from a
configuration key that no longer exists; retiring the key retires the ground, and no configuration state
that previously reached it is now reachable by any other path. Its removal SHALL NOT be read as licence
to weaken either surviving ground. Because board identity is the only required configuration, a reported
set of missing keys SHALL contain only `backlog.projectOwner` and/or `backlog.projectNumber`, and SHALL
name no transport-server configuration key.

The store skill SHALL record that its step-0 gate is discharged by the consuming command's own numbered
step or precondition — taken, per the ordering rule above, before that command reaches the store, the
transport, or the worktree, and before it consults this store skill — so that the obligation is stated
where the gate is defined as well as where it is taken. That record SHALL NOT renumber the read
protocol's steps, every command citing step 0 by number.

#### Scenario: An empty configuration cannot reach the board

- **WHEN** `/ptp:backlog` is invoked in a repository where no configuration layer sets any `backlog.*`
  key
- **THEN** the command's first action refuses non-silently, naming `backlog.projectOwner` and
  `backlog.projectNumber` as the missing keys and naming no other configuration key, and no capability
  preflight runs and no transport call that reaches the board is made

#### Scenario: A writer refuses before it cuts a branch

- **WHEN** `/ptp:backlog-add` or `/ptp:backlog-edit` is invoked with a valid argument while
  `backlog.projectNumber` is unset in every configuration layer
- **THEN** the command aborts in the outer session on the configuration ground, before the branch guard
  evaluates, so no stash, no checkout, no pull, and no branch creation occurs, and no main run is started

#### Scenario: The gate is stated in the command's own procedural surface

- **WHEN** a `/ptp:backlog*` command file is read
- **THEN** its numbered steps or preconditions carry the configuration gate explicitly, ahead of
  consulting the backlog store skill and ahead of any branch guard, naming the two grounds and citing
  the owning contract for each rather than restating it

#### Scenario: No command names a retired transport-server ground

- **WHEN** any `/ptp:backlog*` command file is read after the transport-server configuration key is
  retired
- **THEN** its gate enumerates exactly two grounds, names no transport-server configuration key among
  them, and neither surviving ground is weakened, restated, or moved behind another check
