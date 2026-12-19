## Decision

ptp ships its first plugin hook: a synchronous `SessionStart` hook with matcher `startup`, in a new `hooks/hooks.json`, that runs a new zero-dependency Node script, `scripts/ptp-openspec-version-check.js`, in exec form.

The script returns at once, silent, when `findWorkspaceRoot` (`scripts/ptp-resolve-workspace.js:87`, exported at `:583`) finds no workspace.  Otherwise it reads `openspec --version` and the npm registry's `latest` tag for `@fission-ai/openspec`.  It prints one `systemMessage` line with the update command only when the installed version is behind.

Every failure prints nothing and exits 0.  A `--self-test` with injected versions joins `scripts/ptp-test.js` (`:100-105` is the pattern).

## Alternatives

- `async: true` hook — rejected: the hooks docs say an async hook's `systemMessage` "is not shown to you", so the user would never see the line.
- Plain stdout or `additionalContext` — rejected: SessionStart stdout goes into Claude's context, not to the user, and costs tokens every session.
- `npm view @fission-ai/openspec version` for "latest" — rejected: it starts npm, which is slower than one HTTPS GET, and a synchronous hook delays the first prompt.
- A `hooks` key in `.claude-plugin/plugin.json` — rejected: the manifest reference says `hooks/hooks.json` loads by default and a declared `hooks` value merges with it.
- A bash wrapper like Superpowers' `run-hook.cmd` — rejected: exec form with `node` needs no shell on any platform, per the hooks docs.

## Assumptions

- Measured on this machine: `openspec --version` prints `1.13.0` in about 0.9 s, and `https://registry.npmjs.org/@fission-ai%2fopenspec/latest` returns `2.4.1` in about 0.45 s on Node v24.19.0.
- "Never blocks" means the session always starts: exit 0, no `continue: false`, and a hard internal deadline of a few seconds.  A synchronous hook still delays the first prompt by that bounded time.
- The hook's working directory is the project.  The script starts its walk at `CLAUDE_PROJECT_DIR`, else the process directory, and stops at the git root from `findGitRoot` (`scripts/ptp-resolve-workspace.js:77`).  No git root also means silence.
- `openspec` on Windows is an npm `.cmd` shim, so the version read runs it through a shell with a fixed command string.
- Not verified from the docs: that a synchronous `SessionStart` hook's `systemMessage` renders in the interactive terminal.  The universal field table says "Warning message shown to the user", but the SessionStart section does not restate it.
- The matcher is `startup` only, so `resume`, `clear` and `compact` do not repeat the line inside one working session.
