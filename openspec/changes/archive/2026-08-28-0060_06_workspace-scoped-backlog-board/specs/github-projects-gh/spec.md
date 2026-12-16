## ADDED Requirements

### Requirement: The `backlog.*` board identity resolves through the workspace-scoped layered merge

The layered resolution of the `backlog.*` keys SHALL follow the layered configuration contract owned by
`ptp-workspace`, **citing** that owner and restating neither its layer list nor its precedence, so that
the added **workspace-root** layer reaches board identity through that one contract rather than through
a second enumeration in this capability. Only the granularity this capability owns SHALL be stated
here: the unit of override is the individual key for `backlog.projectOwner` and `backlog.projectNumber`,
and the individual **status key** for `backlog.statusOptions`.

The four load-bearing properties SHALL survive the added layer unchanged: per-key independence across
every layer the contract supplies; a key's default applying only when **no** layer supplied a valid
value; trimming applying to the **resolved** value and not only to the validity test; and resolution
that **never throws and never STOPs**. The per-status consequences SHALL likewise survive: per-status
independence, the per-row default applied by `ptp-backlog`'s merge rather than substituted by this
resolver, trimming of the resolved names, and an empty row being invalid rather than a wildcard. A
layer that is missing, unreadable, unparseable, non-object-rooted, or whose `backlog` value is not an
object SHALL be skipped **whichever layer it is**.

Where the resolved workspace root **is** the repository root, `backlog.*` SHALL resolve to exactly what
it resolves to today, so such a repository resolves unchanged and no user action is required. How the contract reaches that outcome for a duplicated candidate SHALL be left to
`ptp-workspace` and SHALL NOT be restated here.

Adding the layer SHALL NOT resurrect the retired `backlog.mcpServer`: it SHALL be read at **no** layer.
No configuration key SHALL be added by this scoping — board identity SHALL remain owner-login plus
project-number, and no key SHALL name the transport's acting **account**, endpoint, server, or host,
that identity being resolved by `gh` rather than configured.

Nothing in this resolution SHALL key on the workspace **slug**. What is rooted at the workspace **root
path** — the workspace's identity per `ptp-workspace` — is the *resolution*, meaning which configuration
a workspace reads; the identity it resolves to SHALL remain owner-login plus project-number. Two
distinct workspace roots whose derived slugs happen to collide SHALL therefore still resolve
independently, each from the configuration at its own root path, and whether their two resolutions land
on the same board SHALL depend only on the owner and number they resolve — never on the slug. This capability therefore SHALL NOT own slug-collision detection, and
SHALL NOT be named as its owner by any artifact. Its declining SHALL NOT leave the concern unassigned:
under the `workspace` capability's own handoff of it to a later capability that **keys on the slug**, it
falls to the capability that derives ptp **branch names** from the slug — the only surface that keys on
the slug rather than on the workspace root path — and SHALL NOT be left with no owner.

#### Scenario: A workspace layer overrides only the project number

- **WHEN** an earlier layer the contract supplies gives a valid `backlog.projectOwner` and
  `backlog.projectNumber`, and the workspace-root layer gives only a valid `backlog.projectNumber`
- **THEN** the resolved identity carries that earlier layer's owner and the workspace-root number, the
  override having applied per key rather than per block

#### Scenario: A repository with no workspace layer resolves exactly as before

- **WHEN** the resolved workspace root is the repository root
- **THEN** the resolution is identical to the one that same repository gets today, and no key, default,
  or trimmed value differs

#### Scenario: An invalid workspace-layer value is ignored without throwing

- **WHEN** the workspace-root layer's `backlog.projectOwner` is whitespace-only, contains a `/`, or is
  not a string, while its `backlog.projectNumber` is a valid integer
- **THEN** the earlier layer's `projectOwner` stays in force, the workspace layer's `projectNumber` is
  applied, and resolution neither throws nor STOPs

#### Scenario: Two workspaces whose slugs collide still resolve independently

- **WHEN** two distinct workspace roots in one repository derive the same workspace slug
- **THEN** each resolves from the configuration at its own workspace root path, the owner-and-number
  pair each resolves is unaffected by the collision, and this capability detects, reports, and refuses
  nothing about it

#### Scenario: The retired key is not read at the new layer

- **WHEN** any layer the contract supplies carries a `backlog.mcpServer` value
- **THEN** it is not read, not reported as an error, not warned about, and not removed

### Requirement: The completeness verdict is evaluated once on the workspace-merged resolution

The board-configuration completeness verdict SHALL be evaluated **once, on the resolved combination of
every layer the contract supplied** — never per layer, and never on a fixed layer count, the contract
supplying no workspace layer where no workspace root resolves — and SHALL remain the single invariant
that the configuration is
**complete** when `projectOwner` and `projectNumber` both resolved. Its `missing` list SHALL carry
fully-qualified configuration key names, and `statusOptionOverrides` SHALL remain an object under every
outcome, `{}` when no layer supplied a valid value.

The cross-layer half-configuration consequence SHALL be restated under the added layer — a workspace
layer supplying only one of the two keys inherits the other from an outer layer and can resolve complete
against the wrong board — and SHALL remain documented and deliberately unenforced, whole-block
precedence for one key group being a divergence from how every other ptp parameter resolves.

The capability preflight's memoization key SHALL remain the **resolved board identity** and SHALL NOT
gain a workspace component, two workspaces resolving the same owner and number addressing the same
board.

Every exemplar of a resolved owner, board, or account in this contract SHALL remain a placeholder and
SHALL NOT be populated with a live account, owner, or board.

#### Scenario: Completeness spans the layers rather than requiring one of them

- **WHEN** an earlier layer the contract supplies gives `backlog.projectOwner` and the workspace-root
  layer gives `backlog.projectNumber`
- **THEN** the verdict is complete, its `missing` list is empty, and no layer is required to have
  carried both keys

#### Scenario: Two workspaces on one board share the memoized preflight

- **WHEN** two workspace roots resolve the same `projectOwner` and `projectNumber`
- **THEN** the preflight key is that resolved pair, with no workspace component, and one ptp invocation
  runs the ladder at most once
