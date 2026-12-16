## Decision

Add an outer-session **Superpowers presence-and-enabled hard stop** to `ptp-run-at-model` step 4,
firing immediately after 0073_01's `tdd-plugin` resolution (which 0073_01 places at
`skills/ptp-run-at-model/SKILL.md:141-146`, the `roles.main` slot). When the resolved `tdd-plugin`
is `superpowers` but Superpowers is not both **present and enabled**, the run returns a non-silent
`refused` / `needs-human-action` terminal state (per that skill's *Result relay*, `:638-651`) naming
the fix, and **spawns nothing, writes no file, and never falls back to the `ptp-*` skills** — modelled
on the missing-`codex`-CLI rule (`:606-611`) and `ptp-skill-contract`'s "does not proceed on a reduced
instruction set" (`skills/ptp-skill-contract/SKILL.md:81-84`). When `tdd-plugin=ptp` (or unset) the
check is a no-op and every run behaves exactly as today.

**Detection** reads two files Claude Code maintains (not the ptp config layers):
- `~/.claude/plugins/installed_plugins.json` → `plugins["superpowers@claude-plugins-official"]`: an
  array with at least one install carrying a resolvable `installPath` means **present** (verified live:
  the entry exists with `installPath` `…/superpowers/6.3.0`).
- `~/.claude/settings.json` → `enabledPlugins["superpowers@claude-plugins-official"]`: strictly `=== true`
  means **enabled** (verified live: `true`).

**Present vs disabled are distinguished** and the fix message says which: **absent** (key/installPath
missing) → "install Superpowers"; **present-but-disabled** (installPath resolves but `enabledPlugins`
value is not `true`) → "enable Superpowers (installed but disabled)". Both fixes append "…or set
`tdd-plugin=ptp`" (via `/ptp:config`, the exact follow-up command).

**Placement / ordering.** The check sits in step 4, after the branch guard (step 2) and **before** the
step-5 spawn/shell-out — the same slot the missing-`codex` hard stop occupies, which also fires after
the branch guard. It runs **once, regardless of `roles.main`** (both branches spawn in step 5, so one
gate before step 5 covers both). "No spawn / no write / no fallback" is guaranteed by aborting before
step 5.

**Spec home:** a new ADDED requirement in the **`run-at-model`** capability (`openspec/specs/run-at-model/`),
the behavioral owner of ptp-run-at-model's outer-session precondition gates (cf. its *Outer session
runs preconditions and the branch guard before spawning* `:135` and *…result is relayed, never
swallowed* `:173`) and the home of the missing-`codex` precedent this is modelled on.

## Alternatives

- **Terminal state = plain `refused` only** — rejected: the `codex`-CLI precedent this is modelled on
  routes through the paired `refused` / `needs-human-action` relay (`:606-611`), and this case carries
  an exact operator remediation the run cannot self-perform (install/enable a plugin, like the deploy
  → PR-approval `needs-human-action` case `:650-651`). Kept the paired family, `needs-human-action` as
  the primary reading.
- **Spec home = `superpowers-migration`** — rejected: 0073_07 rewrites that capability's environment
  policy and its draft already carries a policy-level hard-stop *scenario* (prompt §7). Owning the
  *mechanism* in `run-at-model` and leaving the *policy* statement to 0073_07 (which cites this
  mechanism) avoids a same-capability cross-slice overlap.
- **Elevate the check above the branch guard (outer abort-precondition, step 1)** — rejected: my scope
  binds it to the `tdd-plugin` resolution point, which 0073_01 fixes at step 4 (after the guard); the
  missing-`codex` precedent also fires post-guard. A wasted empty branch cut is harmless and is reused
  on re-run.
- **Forgiving-default an unreadable `installed_plugins.json` to "proceed"** — rejected: fail-closed.
  Under an explicit `tdd-plugin=superpowers`, an unconfirmable presence hard-stops (naming the fix)
  rather than spawning `superpowers:*` calls that would fail; the operator can always set
  `tdd-plugin=ptp`.

## Assumptions

- **`enabled` = `enabledPlugins[key] === true`.** A `false` value, or the key absent from
  `enabledPlugins` while installed, both read as **disabled** → hard stop with the "enable" fix.
- **Fail-closed on unreadable/malformed registry files.** Missing/unparseable `installed_plugins.json`
  or `settings.json`, or a non-object root, means presence/enabled cannot be confirmed → hard stop
  naming the fix (both branches point at "…or set `tdd-plugin=ptp`"). This is deliberately **not** the
  forgiving-resolver posture 0073_01 uses for reading the `tdd-plugin` value itself.
- **Plugin id is the literal `superpowers@claude-plugins-official`** (verified live in both files).
- **Mechanism, not policy.** This slice owns detection + the hard-stop terminal state in
  `run-at-model`; the two-environment *policy* and its policy-level hard-stop scenario are 0073_07's
  (`superpowers-migration` rewrite), which references this mechanism rather than re-defining it.
- **Codex-delivery hard stop is out of scope** — 0073_06 owns the different stop for when Superpowers
  IS present but its skill text can't reach a Codex main; this check is presence/enabled only.
- **Verification is automated** via `openspec validate --strict`, the compact linter, and a Node
  script assertion that the required normative clauses (two registry paths, present-vs-disabled fixes,
  no-fallback/no-spawn/no-write, refused/needs-human-action, once-regardless-of-`roles.main`, post-
  0073_01-resolution placement) are present in `skills/ptp-run-at-model/SKILL.md` — matching this
  repo's grep-gate convention (`superpowers-migration/spec.md:100-120`), no manual QA.
