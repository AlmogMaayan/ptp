## Decisions

**The linter throws, and only its `main()` exits.**  `usageError` becomes a throw of an exported `LintError`.  `main()` catches that type alone, writes the same message to stderr and exits 2.  Any other error passes through, so the command line behaves as today.

**The check script reads OpenSpec's text, not only the exit code.**  On Windows a missing `npx` and a failed validation both exit 1.  `npx` also exits 1 when it cannot fetch the package.

| What the child did | Result |
|---|---|
| exit 0 | passed |
| other exit, output holds `Change '<id>' has issues` | failed |
| anything else, a start error or a signal included | could not run |

If OpenSpec ever changes that sentence, the result is "could not run" with the full output, never a wrong "failed".

**One command string through the system shell.**  On Windows `npx` is a `.cmd` file, which Node starts only through a shell.  Node also warns when a shell call gets an argument list.  The change id must therefore match `^[A-Za-z0-9][A-Za-z0-9._-]*$`, or the call is a usage error.

**The rows and the findings share one sum.**  The summing of spec deltas moves out of `lintChange` into one exported function that also gives the count per capability.

**The `brainstorm.md` budget is a separate exported constant in the linter file.**  Adding it to `SOFT_BUDGETS` would create new findings.

## Interfaces

```
node scripts/ptp-check.js --workspace <root> --change <id>
node scripts/ptp-check.js --workspace <root> --change <id> --sizes-only
node scripts/ptp-check.js --sizes-only --path <file> [--workspace <root>]
node scripts/ptp-check.js --self-test
```

Each value flag also takes the `--flag=value` form.  `--change` needs `--workspace`.  `--path` needs `--sizes-only`, excludes `--change`, and is relative to the root when one is given, else to the working directory.

**Output**, on stdout and in this order:

| Line | Forms |
|---|---|
| validation | `validate: pass`, `validate: fail`, `validate: could not run (<reason>)` |
| lint | `lint: high=<n> medium=<n> low=<n>`, `lint: skipped (legacy)`, `lint: skipped (container)`, `lint: could not run (<reason>)` |
| size rows | one per file |

After `validate: fail` come OpenSpec's lines, but not the blank lines, the `has issues` line, or `Next steps:` and what follows it.  After `could not run` comes the child's whole output.  Finding and note lines follow the lint line in the linter's own text form.

**Size rows** come in this order, and a file that does not exist has none:

```
brainstorm.md  350/400   50 left   soft
proposal.md    312/400   88 left
design.md      800/800   0 left
tasks.md       655/600   55 over   9 checkboxes, longest 48/60
specs (sum)    540/1200  660 left  a 300, b 240
tldr.md        90/150    60 left   soft
```

- Columns are padded to the widest cell, with two spaces between them and none at the end of a line.
- `tasks.md` always shows its checkbox count and its longest checkbox against the checkbox word limit.
- Specs show one count per capability, in name order.
- A legacy `TLDR.md` shows its real name.
- A `--path` file is one row with its base name, counted as a `brainstorm.md`.
- A file that cannot be read is `<file>  unreadable (<reason>)`.  One unreadable spec delta makes the whole `specs (sum)` row unreadable, never a partial sum.

**Exit codes**

| Code | Full run | Sizes-only |
|---|---|---|
| 0 | validation passed | at least one word count was printed |
| 1 | validation failed | never |
| 2 | validation could not run, or a usage error | no word count was printed, or a usage error |

A usage error, a missing change folder or a missing `--path` file prints one message to stderr and nothing to stdout.

## Failure

- Each step catches its own errors.  A linter error, whatever its type, becomes the `could not run` lint line.
- The script sets `process.exitCode` and does not call `process.exit`, so a piped output is never cut short.

## Tests

`--self-test` runs the script as a child process against a temporary tree.  It puts a folder with a stand-in `npx` (`npx.cmd` on Windows) alone on `PATH`.  An empty folder there gives the real "missing `npx`" case on every system.  It removes each spelling of `PATH` from the copied environment first, because Windows uses `Path`.

`PTP_HOME_DIR` points into the tree, so a user's own budgets cannot change the result.
