# Design

## Decisions

### Terminal state: refused / needs-human-action

`ptp-run-at-model`'s *Result relay* (`skills/ptp-run-at-model/SKILL.md:638-651`) defines three
states. `refused` is "a gate or precondition the main run hit"; `needs-human-action` is "a state that
needs a human, carrying a machine-readable reason plus the exact follow-up command". This case is
both: a resolved-config precondition failed, and the remedy is an operator action the run cannot
perform itself (install or enable a plugin) plus an exact ptp follow-up (`/ptp:config` to set
`tdd-plugin=ptp`). The directly-named precedent — the missing-`codex`-CLI rule (`:606-611`) — routes
its structurally identical case ("cannot proceed, do not fall back silently, name the remediation")
through the **paired** `refused` / `needs-human-action` relay. We adopt the same paired family verbatim
rather than forcing a single label; `needs-human-action` is the primary reading (exact operator
remediation, no self-heal), matching the deploy → PR-approval example (`:650-651`).

### Detection: two registries, present vs disabled

The two files were inspected live. `installed_plugins.json` maps
`plugins["superpowers@claude-plugins-official"]` to an array of installs, each carrying `installPath`
(`…/superpowers/6.3.0`). `settings.json` maps `enabledPlugins["superpowers@claude-plugins-official"]`
to a boolean (`true`). These are Claude Code's own registries under `~/.claude/`, distinct from the
ptp layered config the `config` capability resolves — so this check neither touches nor is touched by
0073_01's forgiving `tdd-plugin` reader.

The two failure states are genuinely distinguishable and the operator's fix differs, so the message
must say which failed: **absent** (key/`installPath` missing) → "install Superpowers";
**present-but-disabled** (`installPath` resolves, `enabledPlugins` value not `true`) → "enable
Superpowers (installed but disabled)". A `false` value and an absent `enabledPlugins` key both read as
disabled — an installed plugin Claude Code is not loading is unusable either way. Both branches append
the always-available alternative "set `tdd-plugin=ptp`".

### Placement, ordering, and once-per-invocation

The scope binds the check to the `tdd-plugin` resolution point, which 0073_01 fixes at step 4 (the
`roles.main` slot). The branch guard is step 2, so by step 4 HEAD is already on the feature branch —
the check fires **post-guard**, exactly as the missing-`codex` hard stop does (also after the guard).
A hard stop after a branch cut leaves at most an empty feature branch, reused on re-run; this is
harmless and consistent with precedent, so elevating the check above the guard was rejected (it would
also require moving the resolution earlier than 0073_01 placed it). "No spawn / no write / no
fallback" is guaranteed by aborting before step 5, where all spawning, shelling-out, and artifact
writing happen. Because both `main=claude` and `main=codex` spawn in step 5, a single gate before step
5 covers both: the check runs **once, regardless of `roles.main`**. This is distinct from 0073_06's
Codex-delivery hard stop (Superpowers present but its skill text cannot reach the Codex run).

### Spec home: run-at-model, not superpowers-migration

The behavior is an outer-session precondition gate in `ptp-run-at-model`, so its behavioral owner is
the `run-at-model` capability — home of *Outer session runs preconditions and the branch guard before
spawning*, *…result is relayed, never swallowed*, and the missing-`codex` precedent. Placing it there
also avoids a same-capability overlap with 0073_07, which rewrites `superpowers-migration`'s
environment policy and already carries a policy-level hard-stop scenario. The split: this slice owns
the **mechanism** (detect + terminal state); 0073_07 owns the **policy** (which environment is
selected), restated to cite this mechanism rather than re-define it.

## Failure

Detection is **fail-closed**, the opposite of 0073_01's forgiving value reader. Once the value has
resolved to `superpowers` (an explicit operator choice), an unconfirmable Superpowers install must
**not** silently proceed to spawn `superpowers:*` calls that will fail, nor silently degrade to
`ptp-*`. So a missing/unparseable/non-object registry file hard stops naming the fix. The operator is
never stuck: "set `tdd-plugin=ptp`" is always offered — the forgiving escape hatch at the value layer.

## Risks

The one cross-slice risk is overlap with 0073_07's `superpowers-migration` rewrite, whose draft also
mentions a hard stop. Mitigated by the mechanism/policy split above and documented so 0073_07's
planner references this requirement instead of adding a competing one.

Verification: the edit is prose in a `SKILL.md` plus a spec delta — no executable behavior, so no unit
test exists to write against the Markdown. Verification is `openspec validate --strict`, the compact
linter, `node scripts/ptp-skill-behavior-tests.js` (no regression), and a grep assertion that every
required normative clause is present in `skills/ptp-run-at-model/SKILL.md` — matching the repo's
grep-gate convention (`superpowers-migration/spec.md:100-120`). No manual QA.
