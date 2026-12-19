## Decisions

### Verified against the Claude Code docs

These facts were read from `code.claude.com/docs/en/hooks` and `code.claude.com/docs/en/plugins-reference` on 2026-12-19.

- A plugin's `hooks/hooks.json` is its default hooks location.  A manifest `hooks` value merges with it, so ptp adds no `hooks` key.  The file wraps the event map in a top-level `"hooks"` key, as `~/.claude/plugins/cache/claude-plugins-official/superpowers/7.0.2/hooks/hooks.json` does.

- `SessionStart` matchers include `startup`, `resume`, `clear`, `compact` and `fork`.

- A `SessionStart` hook's plain stdout goes into Claude's context.  It is not a user-facing channel.

- `systemMessage` is a universal JSON output field: "Warning message shown to the user".  The Agent SDK page adds that it "shows a message to the user, not the model".

- An `async: true` hook's `systemMessage` is delivered to Claude later and "neither field is shown to you".  So the hook stays synchronous.

- Exec form (`"command": "node"` plus `args`) spawns with no shell on every platform, and `${CLAUDE_PLUGIN_ROOT}` is substituted into each `args` element.  `node` is a real executable on Windows, so no `.cmd` wrapper is needed.

- A command hook's default timeout is 600 seconds.  The `timeout` field sets it in seconds.

## Interfaces

### Hook entry

`hooks/hooks.json` holds one `SessionStart` group, matcher `startup`, with one hook: `type: "command"`, `command: "node"`, `args: ["${CLAUDE_PLUGIN_ROOT}/scripts/ptp-openspec-version-check.js"]`, `timeout: 10`.  It sets no `async`, `shell` or `onFailure`.

### Script interface

`scripts/ptp-openspec-version-check.js` is plain Node with zero dependencies.  It exports:

- `PACKAGE` — `@fission-ai/openspec`.
- `UPDATE_COMMAND` — `npm install -g @fission-ai/openspec@latest`.
- `parseVersion(text)` — the first `X.Y.Z` triple in a string, as three numbers, or `null`.  A leading `v` and trailing text are tolerated.
- `isBehind(installed, latest)` — `true` only when both parse and the installed triple is numerically lower.  `1.9.0` is behind `1.10.0`.
- `updateLine(installed, latest)` — `ptp: OpenSpec <installed> is installed, but <latest> is available. To update, run: npm install -g @fission-ai/openspec@latest`.  One line, no newline inside.
- `check(deps)` — async.  It resolves to the line or `null` and never rejects.  `deps` holds `startDir`, `findGitRoot`, `findWorkspaceRoot`, `readInstalled()` and `fetchLatest()`.

### Self-test

`--self-test` makes no network call and spawns nothing.  It drives `parseVersion`, `isBehind` and `check` with injected fakes.  The fakes count their calls, so the test proves that no workspace means `readInstalled` and `fetchLatest` never run.  It prints `PASS <n>` and exits 0, or prints each failing case and exits 1.

## Data flow

1. The start directory is `CLAUDE_PROJECT_DIR`, else `process.cwd()`.

2. `findGitRoot` and then `findWorkspaceRoot` come from `require('./ptp-resolve-workspace.js')`.  That file runs its CLI only under `require.main === module`, so requiring it has no side effects.  No git root, or no workspace root, ends the check with `null`.  Nothing is spawned and nothing goes over the network.

3. `readInstalled` runs `openspec --version` through `child_process.exec` with a 3-second timeout and `windowsHide`.  A shell is needed because `openspec` is an npm `.cmd` shim on Windows.  The command string is a constant.  A non-zero exit or an unparseable output ends the check.

4. `fetchLatest` makes one `https.get` to `https://registry.npmjs.org/@fission-ai%2fopenspec/latest` with a 3-second timeout.  Any status other than 200, a JSON parse error, or a missing `version` ends the check.  The registry is called only after step 3 succeeds.

5. When `isBehind` is true, `main` writes `JSON.stringify({ systemMessage: line })` plus a newline to stdout.

## Failure

- `main` arms a 5-second hard-deadline timer that calls `process.exit(0)` with nothing printed.  The timer is `unref`'d, so a finished check exits at once.

- `main` also installs `uncaughtException` and `unhandledRejection` handlers that exit 0 silently; `--self-test` installs neither, so a crash fails it.  The script never writes to stderr.

- It never emits `continue`, `decision` or exit code 2, so the session always starts.  The worst-case delay is the hard deadline, well under the hook's 10-second `timeout`.

- It never runs `npm install` or writes any file.

## Risks

- The SessionStart section does not restate that a synchronous hook's `systemMessage` renders in the interactive terminal.  This plan relies on the universal field table.  `proposal.md > Success criteria` holds the manual observation.
