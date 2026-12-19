# 0107_03_openspec-version-check

## Why

ptp leans on the OpenSpec CLI, but nothing tells the user when their copy falls behind.  Today the installed CLI is `1.13.0` while `@fission-ai/openspec` is at `2.4.1` on npm.  The README also names the wrong npm package, `openspec`, so following it never installs the real CLI.

## What Changes

- New `hooks/hooks.json`, ptp's first plugin hook: one synchronous `SessionStart` hook, matcher `startup`, that runs `node ${CLAUDE_PLUGIN_ROOT}/scripts/ptp-openspec-version-check.js` in exec form.

- New `scripts/ptp-openspec-version-check.js`.  It exits silently when no ptp workspace encloses the project.  Otherwise it compares `openspec --version` with the npm registry's `latest` tag for `@fission-ai/openspec`, under a hard deadline.

- Only when the installed version is behind, it prints one `systemMessage` line for the user, with the command `npm install -g @fission-ai/openspec@latest`.  It never installs anything.  On any failure it prints nothing and exits 0.

- The script has a `--self-test` with injected versions, run as a new `openspec-version-check-self-test` step of `scripts/ptp-test.js`.

- `README.md` names `@fission-ai/openspec` in the prerequisites and describes the check.

- Release: the next minor version above the value on disk in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`, plus a README changelog row.

## Capabilities

### New Capabilities

- `openspec-version-check`: the startup hook, its workspace gate, its report-only-when-behind rule, its silent failure, and its self-test.

## Impact

- `.claude-plugin/plugin.json` gains no `hooks` key, because `hooks/hooks.json` loads by default.

- Every new Claude Code session (matcher `startup`) with ptp enabled runs the hook.  Outside a ptp workspace it costs two short upward directory walks.  Inside one it adds about 1.5 seconds before the first prompt, and never more than the hard deadline.

- No skill, command, agent or workflow changes.

## Context

Part of splitting `0107_00_orchestration-token-time-efficiency` into slices `0107_01_review-loop-fix-check`, `0107_02_review-max-iterations-default-1`, `0107_03_openspec-version-check`. This slice depends on nothing.

Out of scope: upgrading the installed OpenSpec (done by hand), any review-loop change, and OpenSpec wiring such as the compact linter, the validate wrapper and the small-change tier.

## Success criteria

- In an interactive Claude Code session started inside this repo while the installed OpenSpec is behind, the user sees the one update line at startup.  No agent can watch the terminal, so this stays a manual observation (`design.md` § Risks).

## Build state

GREEN
