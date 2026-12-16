## ADDED Requirements

### Requirement: Every backlog command takes the configuration gate as its own first action

The backlog store contract's configuration-completeness refusal SHALL be discharged by **each consuming
command's own numbered step or precondition**, and SHALL NOT rely on the store skill's read protocol
alone to make it reachable.

Every `/ptp:backlog*` command SHALL take that gate **before** it consults the backlog store skill,
**before** any capability preflight, **before** any tool call that reaches the board, and — for every
command that runs a branch guard — **before** that guard evaluates or cuts a branch.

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

The gate's **grounds SHALL be exactly the store contract's existing three** — an incomplete `backlog.*`
configuration naming the missing required keys, an invalid `backlog.mcpServer`, and a colliding resolved
status-option table — and a command SHALL **name** each ground while citing the owning contract for its
content. No command SHALL restate a ground's rule, and this requirement SHALL add no ground and remove
none.

Because `backlog.mcpServer` is never required — unset being a valid and meaningful value denoting the
fixed constant server — a reported set of missing keys SHALL contain only `backlog.projectOwner` and/or
`backlog.projectNumber`, and SHALL NOT name `backlog.mcpServer`.

The store skill SHALL record that its step-0 gate is discharged by the consuming command's own numbered
step or precondition — taken, per the ordering rule above, before that command reaches the store, the
transport, or the worktree, and before it consults this store skill — so that the obligation is stated
where the gate is defined as well as where it is taken. That record SHALL NOT renumber the read
protocol's steps, every command citing step 0 by number.

#### Scenario: An empty configuration cannot reach a board tool

- **WHEN** `/ptp:backlog` is invoked in a repository where no configuration layer sets any `backlog.*`
  key
- **THEN** the command's first action refuses non-silently, naming `backlog.projectOwner` and
  `backlog.projectNumber` as the missing keys and not naming `backlog.mcpServer`, and no capability
  preflight runs and no tool that reaches the board is called

#### Scenario: A writer refuses before it cuts a branch

- **WHEN** `/ptp:backlog-add` or `/ptp:backlog-edit` is invoked with a valid argument while
  `backlog.projectNumber` is unset in every configuration layer
- **THEN** the command aborts in the outer session on the configuration ground, before the branch guard
  evaluates, so no stash, no checkout, no pull, and no branch creation occurs, and no main run is started

#### Scenario: The gate is stated in the command's own procedural surface

- **WHEN** a `/ptp:backlog*` command file is read
- **THEN** its numbered steps or preconditions carry the configuration gate explicitly, ahead of
  consulting the backlog store skill and ahead of any branch guard, naming the three grounds and citing
  the owning contract for each rather than restating it
