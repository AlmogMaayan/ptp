## Decision

Anchor openspec resolution to the one workspace root **once**, in `skills/ptp-workspace/SKILL.md`,
rather than rewriting the ~58 ptp files that spell bare `openspec/…` literals: state there that every
such literal is workspace-relative, then plumb the anchor only through the surfaces that actually
compute a path. Two mechanisms, because two tool shapes exist. The openspec CLI takes no root flag and
is strictly cwd-local — from a directory with no `openspec/` it printed `✖ Error: No OpenSpec changes
directory found` rather than searching upward (CLI 1.3.1) — so ptp steps run it with cwd set to the
resolved workspace root inside the **same** shell invocation. `scripts/ptp-compact-lint.js` already
takes a root (`repo` defaults to `process.cwd()` at :122, joined at :616), so its three callers
(`commands/plan.md:121`, `review-plan.md:65`, `codex-review-plan.md:67`) pass the root explicitly and
never `cd` — their `node scripts/…` path is repo-relative and a `cd` would break it. The resolved root
also travels explicitly into spawned agents (`agents/ptp-apply.md`, `agents/ptp-review.md`), into
`ptp-run-at-model`'s prompt parts, and into `workflows/ptp-full-apply.js:103,248`.

## Alternatives

- Rewrite all ~58 `openspec/…` literals to `<workspace>/openspec/…` — rejected: large churn buying no
  behavior, and every future file would need the same unenforced discipline.
- Let cwd alone carry the anchor for everything — rejected: the harness resets the Bash shell cwd to
  the session start directory between calls (verified), so a subagent or a later call silently resolves
  a different root; and a `cd` breaks the repo-relative `node scripts/…` path.
- Rename the linter's `--repo` to `--workspace` — rejected: breaks existing invocations. Accept
  `--workspace` as an alias instead, which also removes the clash with `scripts/ptp-otel-sink.js`'s
  `--repo`, which means the **repo** root (`DEFAULT_ROOT = 'openspec/telemetry'`, :46) and is untouched.
- Add `--workspace` to every command's `argument-hint` — rejected: the token is stripped before any
  command-specific parsing, so one statement covers all; only producers advertise it, because only they
  create a folder at a wrong root irreversibly.

## Assumptions

- `0060_01_workspace-root-resolver` ships the `ptp-workspace` skill, the `workspace` capability,
  `scripts/ptp-resolve-workspace.js`, the validated `--workspace <path>` override, and slug derivation;
  this slice consumes them and applies after it.
- Both `--workspace <path>` and `--workspace=<path>` are accepted, matching the linter's existing
  parser style; when both `--repo` and `--workspace` reach the linter, last occurrence wins, matching
  its existing repeated-flag behavior.
- Per-workspace epic counters are intended, so two workspaces may allocate the same epic number;
  the branch-name consequence belongs to `ptp-branch-guard`, not here.
