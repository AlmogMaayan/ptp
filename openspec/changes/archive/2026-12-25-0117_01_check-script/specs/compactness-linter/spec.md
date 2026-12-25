## ADDED Requirements

### Requirement: A check script validates, lints and sizes a change in one call

PTP SHALL ship `scripts/ptp-check.js`, called with `--workspace <root> --change <id>`.  It SHALL run `npx -y openspec validate <id> --strict` in a child process whose working directory is `<root>`, then lint the change, then print the size rows.

It SHALL write nothing in the workspace.  Neither a failed validation nor a linter error SHALL stop the later output.

#### Scenario: A valid change

- **WHEN** the script runs on a compact change that passes validation
- **THEN** it prints `validate: pass`, a `lint: high=<n> medium=<n> low=<n>` line, one line per finding and note, and the size rows

#### Scenario: An invalid change

- **WHEN** validation fails
- **THEN** it prints `validate: fail` and OpenSpec's error lines, and still prints the lint line and the size rows

#### Scenario: The linter skips a legacy change

- **WHEN** the linter skips the change as legacy
- **THEN** it prints `lint: skipped (legacy)` and still prints the size rows

#### Scenario: The linter cannot read the change

- **WHEN** the linter stops with an error, such as an unsupported schema name
- **THEN** it prints `lint: could not run (<reason>)`, and the validation result and the size rows are still printed

### Requirement: The check script's exit code reports only validation

A full run SHALL exit `0` when validation passed, `1` when it failed, and `2` when it could not run.  Validation counts as failed only when OpenSpec itself reports that the change has issues.

Lint findings, a linter error and sizes over budget SHALL NOT change the exit code.

A usage error or a missing change folder SHALL exit `2`, with a message on stderr and nothing on stdout.

#### Scenario: Findings and overruns on a valid change

- **WHEN** validation passes, the linter reports a high finding and a file is over its budget
- **THEN** the script exits `0`

#### Scenario: npx cannot start

- **WHEN** `npx` is not on the path
- **THEN** the script prints `validate: could not run (<reason>)` with the output it got, prints the lint line and the size rows, and exits `2`

### Requirement: The check script prints one size row per file

The script SHALL print one row for each of `brainstorm.md`, `proposal.md`, `design.md`, `tasks.md`, the summed spec deltas and `tldr.md` that exists.  A row SHALL hold the file, `<words>/<budget>`, and `<n> left` or `<n> over`.

Words and budgets SHALL come from the linter's own functions, never from a second copy.

#### Scenario: Extra details in a row

- **WHEN** the change has a `tasks.md`, spec deltas for two capabilities, a `brainstorm.md` and a `tldr.md`
- **THEN** the `tasks.md` row ends with the checkbox count and the longest checkbox against its limit, the specs row ends with one count per capability, and the `brainstorm.md` and `tldr.md` rows end with `soft`

#### Scenario: A row and a finding agree

- **WHEN** the linter reports `BUDGET_EXCEEDED` for the word count of a file
- **THEN** the row of that file shows the same word count and budget

#### Scenario: One unreadable file

- **WHEN** one of the files cannot be read
- **THEN** its row says `unreadable`, and every other row is printed

### Requirement: The check script has a sizes-only mode

With `--sizes-only` the script SHALL print only size rows, and SHALL start no process and lint nothing.  It SHALL accept `--change <id>` for a story folder or an epic container, or `--path <file>` for a general brainstorm, which is measured as a `brainstorm.md`.

It SHALL exit `0` when it printed at least one word count, and `2` otherwise.

#### Scenario: An epic container

- **WHEN** the script runs with `--sizes-only` on a container that holds a `brainstorm.md`
- **THEN** it prints that one row, marked `soft`, and exits `0`

#### Scenario: A general brainstorm file

- **WHEN** the script runs with `--sizes-only --path openspec/brainstorms/x-brainstorm.md`
- **THEN** it prints one row named `x-brainstorm.md` against the `brainstorm.md` budget and exits `0`

### Requirement: The linter can be loaded as a module

`scripts/ptp-compact-lint.js` SHALL run its command line only when it is started directly.  Loading it SHALL print nothing and leave the process running, and SHALL give access to its counting, budget and lint functions.

A linter function SHALL report an error to its caller and SHALL NOT end the process.  The linter's own command line SHALL keep its output, findings and exit codes.

#### Scenario: Another script loads the linter

- **WHEN** a script loads the linter and lints a change with an unsupported schema name
- **THEN** the script receives the error and keeps running

#### Scenario: The linter is started directly on the same change

- **WHEN** `node scripts/ptp-compact-lint.js` runs on that change
- **THEN** it prints the same message to stderr as before and exits `2`
