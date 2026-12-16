## Decisions

### Resolve-and-run, not relabel

Two directions reconcile the "main-agent" description with `roles.main`: (a) rename the passes
"Claude pass" and keep dispatch hardcoded, or (b) make the passes actually run the resolved main
agent. We take (b). Direction (a) makes prose honest but leaves `main=codex` running a Claude
reviewer against Codex-authored work — the asymmetry `commands/review-full.md` already resolves. The
descriptions stay "main-agent" and the dispatch becomes role-aware.

### The read-only Codex review dispatch (never write-capable)

A review is read-only. Under `main=codex` the review pass is the **read-only reviewer** invocation
`ptp-codex-mode` owns — `codex exec -s read-only [ -m … ] [ -c model_reasoning_effort=… ] -`,
model/effort from `codex.model` / `codex.reasoningEffort` — **not** `ptp-run-at-model`'s write-capable
`-s workspace-write` main-implementer invocation (scope-fenced out in `ptp-codex-mode`). This is
exactly the `(kind, reviewer=codex)` review pass `ptp-review-loop` step (b) already defines; the
single-pass command reuses it, assembling the closed-book prompt itself and piping over stdin.
`opus.high` hosting via `ptp-run-at-model` is kept in both directions: the hosting Claude subagent
runs the in-session review at `main=claude`, or shells out to `codex exec -s read-only` at
`main=codex` (a Bash subprocess, no nesting spend), mirroring `review-full.md` Phase 1. The
`opus.high` target is advisory at `main=codex` — the review model is `codex.model`.

### The `-loop` reviewer derivation

Per `0067_02`, `ptp-review-loop`'s `reviewer` input names the **dispatch** running the pass, not a
phase. `review-loop.md` / `review-plan-loop.md` therefore resolve `{main,reviewer}` and pass the
dispatch of the agent playing `main`: `ptp` at `main=claude`, `codex` at `main=codex`. The inline fix
is already role-aware from `0067_03`, so these commands change only the `reviewer` value and add the
precondition below — no fix wiring.

### Spec delta is ADDED, not MODIFIED

`0067_02`'s dispatch-naming requirement and `0067_03`'s fix-dispatch modification are not yet in the
main `review-loop` spec (both slices are active, unarchived). A MODIFIED delta targeting a requirement
absent from current specs fails `openspec validate --strict`. So this slice ADDs one `review-loop`
requirement that references those concepts without restating them; at archive time the epic's slices
fold in order.

### Coverage mechanism

Command prose has no `behavior-tests.md` home — `scripts/ptp-skill-behavior-tests.js` discovers only
`skills/<name>/behavior-tests.md` and `tests/cli/*.json` (which run scripts, not assert prose). So
coverage is a standalone `scripts/ptp-single-pass-role-tests.js` that asserts, over the six owning
surfaces (four command files plus the two backing skills), the role resolution and the resolved-main
dispatch under both directions, exiting non-zero on any miss. It is run directly in a verify clause,
independent of the fixed four-step `ptp-test.js` order.

## Failure

A *main* phase has no `codex.mode` gate (that gates a Codex *reviewer*). So each command owns the
check: when the resolved dispatch is `codex` and `codex --version` is absent, STOP with an
install-or-set-`roles.main=claude` message — the same posture as `ptp-codex-mode`'s `required`+missing
STOP and the `/ptp:codex-*` overrides. For the `-loop` commands this satisfies `ptp-review-loop`'s
existing "`reviewer=codex` → caller must verify `codex` on PATH" precondition.

## Alternatives

- Route the `main=codex` review through `ptp-run-at-model`'s write-capable main mechanism — rejected:
  these commands are read-only, so the review must use the read-only reviewer dispatch.
- Rename descriptions to "Claude pass" and leave dispatch hardcoded — rejected under Decisions above.
