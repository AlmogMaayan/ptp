# config — delta for 0042_03_github-projects-read-path

The `backlog.*` keys were shipped **resolve-only**: resolution and the completeness verdict were
specified, and the same requirement then stated that no consumer reads a resolved value and that the epic
backlog remains the local `openspec/backlog.json` file. This change is the first consumer and deletes
that file as the store, so the resolve-only half is retired while the resolution rules, the completeness
rule and its prohibitions are carried forward unchanged.

The three keys themselves — their paths, kinds, defaults, validity rules, layered precedence, trimming,
and the forgiving per-key reader — are **not** touched by this change and are not restated here.

## REMOVED Requirements

### Requirement: backlog.* completeness is a verdict, and the keys are resolve-only

**Reason**: Two of its clauses are forward-looking claims this change falsifies outright. It states that
no command, skill, agent, or workflow consumes or acts on any resolved `backlog.*` value, and that "the
epic backlog SHALL remain the local `openspec/backlog.json` file" with every `/ptp:backlog*` command
behaving identically to its pre-parameter behavior. This change consumes the resolved board coordinates
on every `/ptp:backlog` and removes the local file as the store. The requirement's **title** also names
the resolve-only property, so it cannot be repaired by editing its body.

**Migration**: Replaced by *backlog.\* completeness is a verdict its consumers must act on* below, which
carries the completeness rule, its two prohibitions, the concrete local-file prohibition, and the
key-by-key-precedence consequence forward unchanged, and drops only the resolve-only inertness and the
three "not yet consumed" statements it required.

## ADDED Requirements

### Requirement: backlog.* completeness is a verdict its consumers must act on

Resolution SHALL apply a **completeness rule** to the **resolved combination** of the three `backlog.*`
values, once, after per-key layered resolution — never per layer, because key-by-key precedence
legitimately allows the board identity to come from one layer while the server name comes from another.
The rule SHALL be: the configuration is **complete** when `backlog.projectOwner` and
`backlog.projectNumber` have both resolved to valid values. `backlog.mcpServer` SHALL be **neither
required nor ignored** — unset is a valid, meaningful value naming the fixed official GitHub-plugin MCP
server, and there is no configuration under which the key does not apply.

The rule's output SHALL be a **verdict, not an action**: the three resolved values, whether the
configuration is complete, and — when it is not — the names of the missing required keys.

**Two prohibitions SHALL bind the rule.** First, evaluating it SHALL NOT throw and SHALL NOT stop any
command: a backlog configuration SHALL never fail an unrelated command that happens to resolve config.
Second, an incomplete or otherwise unactionable configuration SHALL NOT be silently proceeded past. A
consuming command that finds the configuration incomplete SHALL refuse non-silently and report the
missing keys; it SHALL NOT warn and continue, SHALL NOT perform a partial operation, SHALL NOT substitute
a different server, and SHALL NOT read, create, or write a local backlog file in place of the configured
board. Because a resolver that never stops cannot itself refuse, this obligation SHALL bind the consuming
commands rather than the resolver.

**The local-file prohibition SHALL be stated concretely and SHALL NOT be treated as vacuous.** A file at
`openspec/backlog.json` may still exist in a host repository after the store moves to a board, so a
fallback to it remains available precisely where an implementer would reach for one. A silent fallback
would record a backlog locally while the user believes their board is the record, so the prohibition
SHALL take no exception and no override flag.

Because key-by-key precedence permits one layer to supply only part of the board identity and inherit the
rest, a configuration MAY be complete while naming a board the user did not intend. This consequence
SHALL be documented and SHALL NOT be enforced by whole-block precedence, which would diverge from how
every other ptp parameter resolves.

#### Scenario: Board identity present makes the configuration complete

- **WHEN** `backlog.projectOwner` and `backlog.projectNumber` both resolve to valid values and
  `backlog.mcpServer` is unset
- **THEN** the verdict is complete, and the unset `backlog.mcpServer` is neither reported as missing nor
  reported as ignored

#### Scenario: Missing board identity is incomplete and names the missing keys

- **WHEN** `backlog.projectOwner` or `backlog.projectNumber` fails to resolve to a valid value in any
  layer
- **THEN** the verdict is incomplete and it names the missing required keys

#### Scenario: Evaluating completeness never throws or stops a command

- **WHEN** the configuration is incomplete while any ptp command runs
- **THEN** evaluating the completeness rule neither throws nor STOPs the command, mirroring the
  forgiving-reader posture used for `codex.mode`, `review.*`, and `parallel.*`

#### Scenario: An incomplete configuration is never silently proceeded past

- **WHEN** a consuming command runs against an incomplete `backlog.*` configuration
- **THEN** it refuses non-silently and names the missing keys, and it does NOT warn and continue, does
  NOT perform a partial operation, does NOT substitute a different server, and does NOT read, create, or
  write a local backlog file in place of the configured board
