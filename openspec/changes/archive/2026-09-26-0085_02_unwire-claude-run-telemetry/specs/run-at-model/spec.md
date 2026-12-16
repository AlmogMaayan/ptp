## REMOVED Requirements

### Requirement: The never-write-a-setting rule gains exactly one named exception

**Reason**: `/ptp:telemetry setup` is being removed, so the rule that ptp never writes a Claude Code setting has no exception.  The rule itself stays in force under the fast-mode hard-rule requirement.

**Migration**: None.  No ptp command writes a Claude Code setting.

### Requirement: The spawn boundary runs the telemetry auto-start preamble

**Reason**: The telemetry receiver and its auto-start preamble are being removed, so `ptp-run-at-model` runs no preamble between step 4 and step 5.

**Migration**: None.  With `telemetry.mode` off, the default, the preamble already did nothing.

## MODIFIED Requirements

### Requirement: Selecting tdd-plugin=superpowers without Superpowers present and enabled is a hard stop

The outer session SHALL hard stop when the `tdd-plugin` value resolved in `ptp-run-at-model` step 4
(owned by the `config` capability, resolved at the `roles.main` slot) is `superpowers` but the
Superpowers plugin is not both **present** and **enabled**. The check SHALL run **immediately after
that resolution and before any subagent spawn or Codex shell-out (step 5)**, and when the plugin is
not present-and-enabled the session SHALL return a non-silent terminal state in the `refused` /
`needs-human-action` family (per this capability's *result is relayed, never swallowed* contract) that
names the fix. This check SHALL run **exactly once per invocation, regardless of `roles.main`**, since
both the `main=claude` and `main=codex` branches spawn in step 5. When `tdd-plugin` resolves to `ptp`
— including when it is unset — the check SHALL be a no-op and the run SHALL behave exactly as it did
before this requirement existed.

Detection SHALL read the two registries Claude Code maintains under the user home — not the ptp
layered config:
- **present** SHALL mean `~/.claude/plugins/installed_plugins.json` carries, under
  `plugins["superpowers@claude-plugins-official"]`, at least one install entry with a resolvable
  `installPath`;
- **enabled** SHALL mean `~/.claude/settings.json` carries
  `enabledPlugins["superpowers@claude-plugins-official"]` strictly equal to `true`; any other value,
  and the key's absence, SHALL read as **disabled**.

The hard stop SHALL **name which condition failed** in its fix text: an **absent** plugin (key or
`installPath` missing) SHALL be reported as "install Superpowers"; a **present-but-disabled** plugin
(a resolvable `installPath` but an `enabledPlugins` value that is not `true`) SHALL be reported as
"enable Superpowers (installed but disabled)". Both SHALL additionally name the alternative fix "set
`tdd-plugin=ptp`" (via `/ptp:config`).

Detection SHALL be **fail-closed**: if either registry file is missing, unreadable, unparseable, or
has a non-object root — so presence or enablement cannot be confirmed — the check SHALL hard stop
naming the fix rather than proceeding. This is deliberately **not** the forgiving-reader posture the
`config` capability uses for reading the `tdd-plugin` value itself.

On the hard stop the outer session SHALL **not** fall back to the `ptp-*` skills, SHALL **not** spawn
the subagent or start the Codex shell-out, and SHALL **not** write any change artifact. The check
SHALL alter no other resolution performed in step 4 (`roles.main` or the `tdd-plugin` value itself).

This requirement owns the presence/enabled **detection mechanism and its terminal state** only; the
selected-environment **policy** (which environment `tdd-plugin` selects, and its policy-level
statement that selecting `superpowers` without the plugin is a hard stop) is owned by the
`superpowers-migration` capability, which references this mechanism rather than redefining it.

#### Scenario: Superpowers absent under tdd-plugin=superpowers is a hard stop

- **WHEN** `tdd-plugin` resolves to `superpowers` and `installed_plugins.json` has no
  `superpowers@claude-plugins-official` install with a resolvable `installPath`
- **THEN** the run returns a `refused` / `needs-human-action` state whose fix names "install
  Superpowers, or set `tdd-plugin=ptp`", spawns nothing, writes nothing, and does not fall back to the
  `ptp-*` skills

#### Scenario: Superpowers present but disabled is a hard stop naming the enable fix

- **WHEN** `tdd-plugin` resolves to `superpowers`, `installed_plugins.json` carries a resolvable
  `installPath`, but `enabledPlugins["superpowers@claude-plugins-official"]` is not `true`
- **THEN** the run returns a `refused` / `needs-human-action` state whose fix names "enable Superpowers
  (installed but disabled), or set `tdd-plugin=ptp`", and spawns nothing

#### Scenario: Superpowers present and enabled proceeds normally

- **WHEN** `tdd-plugin` resolves to `superpowers`, `installPath` resolves, and
  `enabledPlugins["superpowers@claude-plugins-official"]` is `true`
- **THEN** the check passes and step 5 proceeds exactly as it would without this requirement

#### Scenario: tdd-plugin=ptp makes the check a no-op

- **WHEN** `tdd-plugin` resolves to `ptp` or is unset, whatever the Superpowers install/enable state
- **THEN** no presence check runs, no hard stop can fire, and the run behaves exactly as before this
  requirement existed

#### Scenario: An unreadable registry fails closed

- **WHEN** `tdd-plugin` resolves to `superpowers` and `installed_plugins.json` or `settings.json` is
  missing, unparseable, or has a non-object root
- **THEN** the run hard stops in the `refused` / `needs-human-action` family naming the fix (including
  "set `tdd-plugin=ptp`"), rather than proceeding to spawn

#### Scenario: The check runs once regardless of roles.main

- **WHEN** the outer session reaches step 4 under `tdd-plugin=superpowers`, whether `roles.main`
  resolves to `claude` or `codex`
- **THEN** the presence/enabled check runs exactly once, before the step-5 spawn or shell-out, and its
  outcome gates both branches identically
