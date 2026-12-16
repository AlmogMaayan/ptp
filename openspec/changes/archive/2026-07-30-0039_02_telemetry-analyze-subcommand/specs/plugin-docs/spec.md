# plugin-docs — spec delta for 0039_02_telemetry-analyze-subcommand

## ADDED Requirements

### Requirement: README documents the /ptp:telemetry analyze subcommand

`README.md` SHALL document the seventh `/ptp:telemetry` subcommand, `analyze`. Its telemetry
subcommand catalog line SHALL list `analyze` alongside `status`, `report`, `setup`, `start`, `stop`,
and `export`, and the subcommand bullet list SHALL gain an `analyze` entry naming what it renders —
the leaf-work split, the inside-subagent versus main-agent split, token burn by model, tool work by
tool name, bash work by command, and the mandatory data-quality footer.

The README SHALL describe `analyze`'s posture as **"creates no file, modifies no existing file, and
deletes nothing"** and SHALL state that the third clause is deliberately the opposite of `report`'s
"deletes only aged raw files". It SHALL state that `analyze` may be called read-only; the existing
prohibition on ever calling `report` read-only, in any form, is unchanged.

The README SHALL state that `analyze` takes **no selector**, resolves none, and adds nothing to the
change-selector grammar — narrowing, where the engine offers it, being by explicit day or session
flags rather than by the change grammar — and SHALL state the consequence, that `report` remains the
only `/ptp:telemetry` subcommand that resolves a selector.

The README SHALL explain, in a dedicated subsection, why `analyze` is a subcommand rather than a mode
of `report`, naming the three structural reasons: it reads the raw store (which `report` may never
do, because the raw-only command text has no CSV column and because pruning and the CSV hold
different histories between exports); it deletes nothing while a default `report` prunes irreversibly;
and it is store-wide including the unattributed store, while `report` is per-epic and excludes those
rows from every body figure.

The README SHALL state that there is no `write` keyword and no `analyze.md`, and that the absence is a
deferral with a reason — `report`'s file path is keyed on a resolved epic and `analyze` resolves none
— rather than an omission. It SHALL state that `analyze` inherits the report layer's invariants by
reference (work time and elapsed time never conflated, the wall-minus-components subtraction banned,
the data-quality footer never suppressed) rather than restating them.

The README SHALL state that `/ptp:telemetry analyze` is not `/ptp:analyze`, naming the latter as the
unrelated read-only investigation command that writes an analysis doc into a change folder.

The plugin version in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` SHALL be in
lockstep and the README version history SHALL record the addition of the `analyze` subcommand. A
single lockstep bump covering both `0039` slices satisfies this, since they ship together.

#### Scenario: The subcommand catalog lists analyze

- **WHEN** the README's telemetry section is read
- **THEN** the `/ptp:telemetry <…>` catalog line lists `analyze` and the subcommand bullet list
  contains an `analyze` entry naming what it renders

#### Scenario: The docs do not attribute pruning to a command that deletes nothing

- **WHEN** the README's `analyze` material is read
- **THEN** its posture reads "creates no file, modifies no existing file, and deletes nothing", the
  contrast with `report`'s third clause is stated, and no text attributes pruning or a retention pass
  to `analyze`

#### Scenario: A reader learns why analyze is not a report mode

- **WHEN** the README's `/ptp:telemetry analyze` subsection is read
- **THEN** it names the raw-store input, the deletes-nothing blast radius, and the store-wide
  unattributed-inclusive scope as the three reasons it is a subcommand rather than a `report` mode

#### Scenario: The selector posture and its consequence are documented

- **WHEN** the README's `analyze` material is read
- **THEN** it states that `analyze` takes no selector and adds no grammar, and that `report` remains
  the only `/ptp:telemetry` subcommand that resolves one

#### Scenario: The two analyze commands are distinguished in the docs

- **WHEN** a reader encounters `/ptp:telemetry analyze` in the README
- **THEN** the text states that it is not `/ptp:analyze`, the unrelated read-only investigation command

#### Scenario: Versions stay in lockstep

- **WHEN** `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` are compared after this
  change
- **THEN** both declare the same version and the README version history records the `analyze`
  subcommand
