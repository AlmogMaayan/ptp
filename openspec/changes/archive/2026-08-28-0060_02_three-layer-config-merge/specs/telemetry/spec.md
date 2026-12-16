## MODIFIED Requirements

### Requirement: Telemetry is gated by a layered telemetry.mode that defaults to off

ptp SHALL resolve a `telemetry.mode` value through the layered configuration contract owned by `ptp-workspace`,
restating neither its layer list nor its precedence and using that contract's forgiving reader
posture: a
missing file, missing key, parse error, or out-of-enum value SHALL leave the prior value and SHALL
never throw and never STOP a ptp command. The valid values SHALL be `off` and `on`, and the default
SHALL be `off`.

ptp SHALL also resolve a `telemetry.root` string, defaulting to `openspec/telemetry`. A value SHALL be
treated as invalid — falling back to the default — unless it is a non-empty repository-relative path
that resolves strictly **below** the repository root: an absolute path, any value containing a `..`
segment, and any value that resolves to the repository root itself (the empty string, `.`, `./`, `/`)
SHALL all be rejected. Rejecting the root-resolving cases is load-bearing, not pedantic: the store
writes its own `.gitignore` and `.gitattributes` into its root, so a `telemetry.root` of `.` would have
telemetry overwrite the repository's own git-policy files.

Rejection SHALL follow the same layered posture as `telemetry.mode`, not a jump straight to the
default: an invalid value in a layer SHALL be **ignored**, leaving whatever value the prior layer
validly resolved, and `openspec/telemetry` SHALL apply only when **no** layer supplied a valid value.
A valid global `telemetry.root` therefore survives an invalid later one, exactly as a valid global
`telemetry.mode` survives an invalid later mode.

Whichever layer supplied `telemetry.root`, the resolved value SHALL be interpreted **relative to the
repository root** and validated by the rules above. It SHALL NOT become relative to any other root, so
one repository holds its telemetry store beneath its own root regardless of which layer named the path.

When the resolved mode is not `on`, every telemetry write point SHALL return immediately after the
configuration read and before touching the telemetry store — creating no directory and no file, and
altering no prompt, argument, or command line — so that every ptp command behaves byte-identically to
its behavior before telemetry existed. (The layered configuration read is itself a filesystem read; it
is the only one the off path performs.)

#### Scenario: Telemetry is off by default

- **WHEN** no configuration layer contains a `telemetry` key and any ptp command runs
- **THEN** the mode resolves to `off`, no telemetry directory or file is created, and the command's
  behavior and output are unchanged

#### Scenario: An out-of-enum mode falls back rather than stopping

- **WHEN** a configuration file sets `telemetry.mode` to a value other than `off` or `on`, such as
  `"true"`, or the file itself does not parse as JSON
- **THEN** the reader leaves the value resolved by the prior layer — which is `off` only when no
  earlier layer validly set `on` — and the ptp command proceeds without a STOP, an error, or a warning
  that blocks it

#### Scenario: The project layer overrides the global layer key-by-key

- **WHEN** the global config sets `telemetry.mode` to `on` and the project config sets only
  `telemetry.root`
- **THEN** the mode remains `on` from the global layer while the root comes from the project layer

#### Scenario: An escaping root is ignored rather than clearing a valid layer

- **WHEN** `telemetry.root` is set to an absolute path, to a value containing `..`, or to a value that
  resolves to the repository root itself (`""`, `.`, `./`, `/`)
- **THEN** that layer's value is ignored — the root stays whatever an earlier layer validly resolved,
  and falls back to `openspec/telemetry` only when no layer supplied a valid value — no write occurs
  outside the repository, and the repository's own root `.gitignore` / `.gitattributes` are never
  written to
