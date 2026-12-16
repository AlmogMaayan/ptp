# Superpowers presence/enabled hard stop

## Why

Epic 0073 lets `tdd-plugin=superpowers` route ptp's discipline through the external Superpowers
plugin's skills. If that value is set but Superpowers is not installed, or is installed but disabled,
the restored `superpowers:*` invocations (0073_04+) would fail mid-run — or, worse, silently degrade
to the `ptp-*` skills, hiding a misconfiguration from the operator. The operator must be told. This
slice adds the outer-session detection that turns that misconfiguration into an explicit hard stop,
before anything is spawned or written.

## What Changes

- Add a **Superpowers presence-and-enabled hard stop** to `skills/ptp-run-at-model/SKILL.md` step 4,
  immediately after 0073_01's `tdd-plugin` resolution (`:141-146`) and before the step-5 spawn. When
  `tdd-plugin=superpowers` and Superpowers is not both present and enabled, the run returns a
  `refused` / `needs-human-action` terminal state (via the skill's existing *Result relay*, `:638-651`)
  naming the fix — **with no `ptp-*` fallback, no spawn, and no file write**. When `tdd-plugin=ptp` or
  unset, the check is a no-op. Modelled on the missing-`codex`-CLI rule (`:606-611`) and
  `ptp-skill-contract`'s "does not proceed on a reduced instruction set" (`:81-84`).
- Detection reads `~/.claude/plugins/installed_plugins.json`
  (`superpowers@claude-plugins-official` → `installPath` ⇒ present) and `~/.claude/settings.json`
  (`enabledPlugins["superpowers@claude-plugins-official"] === true` ⇒ enabled). Absent vs
  present-but-disabled are distinguished in the fix text; both also offer "set `tdd-plugin=ptp`".
  Fail-closed when a registry file is unreadable. Runs once regardless of `roles.main`.
- Add an ADDED requirement to `openspec/specs/run-at-model/spec.md` stating the detection mechanism,
  the fail-closed posture, and the hard-stop terminal state. The `superpowers-migration` environment
  **policy** rewrite is 0073_07's; this slice owns the mechanism only.

## Context

Part of splitting the TDD-plugin-superpowers-switch request into epic 0073's slices
`0073_01_tdd-plugin-config-key`, `0073_02_superpowers-presence-hard-stop`,
`0073_03_skill-set-directive-emission`, `0073_04_restore-superpowers-call-sites`,
`0073_05_superpowers-output-redirection-autonomy`, `0073_06_codex-main-superpowers-support`,
`0073_07_spec-policy-rewrite-and-version`. This slice depends on `0073_01_tdd-plugin-config-key`.

## Build state

GREEN

## Success criteria

- Under `tdd-plugin=superpowers` with Superpowers absent or disabled, the run hard stops
  (`refused` / `needs-human-action`) naming the correct fix, spawns nothing, writes nothing, and never
  runs the `ptp-*` skills.
- Under `tdd-plugin=superpowers` with Superpowers present and enabled, the run proceeds unchanged.
- Under `tdd-plugin=ptp` or unset, no check runs and behavior is identical to before this slice.
- An unreadable registry file fails closed to the hard stop, not to a silent proceed.
