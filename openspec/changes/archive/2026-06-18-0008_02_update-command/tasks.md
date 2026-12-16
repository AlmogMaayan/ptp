# Tasks — 0008_02_update-command

> Depends on `0008_01_version-command-and-shared-skill`, which creates
> `skills/ptp-version/SKILL.md`. This slice reuses that skill for resolution and adds only the
> mutation; it does NOT create or modify any skill.

## 1. Create the thin `/ptp:update` command

- [x] 1.1 Create `commands/update.md` with YAML frontmatter: a `description` summarizing
      "update the installed ptp plugin to the latest version; reports installed-vs-latest via the
      shared `ptp-version` skill and always surfaces that a Claude Code restart is required" and an
      `argument-hint` of `"(no arguments)"`.
- [x] 1.2 In the body, add a `## Steps` section: (a) invoke the `ptp-version` skill via the Skill
      tool to resolve and report the installed-vs-latest verdict; (b) on an up-to-date verdict,
      short-circuit with a no-op message; otherwise run `claude plugin update ptp@ptp` to update to
      the latest; (c) **always** print the Claude-Code-restart caveat on every terminal path; (d)
      STOP. Do not restate the `ptp-version` skill's resolution methodology.
- [x] 1.3 Add a `## Hard rules` section stating: mutates only the installed plugin cache via the
      CLI (`claude plugin update ptp@ptp`); writes no repository files; performs no git operations;
      runs no `ptp-branch-guard` (branch-guard-exempt, like `/ptp:status` and the read-only
      reviewers); takes no change selector; and the restart caveat is printed on every terminal
      path where the `claude` CLI was reachable (update applied, already up to date, partial/unknown
      resolution, and update failure) — the sole exception is the CLI-not-found path, which reports
      a no-op + reason and omits the moot caveat.
- [x] 1.4 Confirm `commands/update.md` cites only the verified commands — `claude plugin update
      ptp@ptp` for the mutation and the `ptp-version` skill for resolution — and invents no other
      commands (in particular, never the `--available` anti-pattern).
- [x] 1.5 Confirm `commands/update.md` matches the house thin-command shape (compare against
      `commands/config.md` and slice 01's `commands/version.md`).

## 2. Document `/ptp:update` in the README

- [x] 2.1 In `README.md`, add a `/ptp:update` entry near the Updating section and the command list,
      describing: it reports installed-vs-latest, runs `claude plugin update ptp@ptp`, and always
      notes that a Claude Code restart is required to apply the update. Reference its sibling
      `/ptp:version` (slice 01) where the Updating section is.

## 3. Bump the plugin version `0.1.17 → 0.1.18` in BOTH manifests (lockstep)

- [x] 3.1 In `.claude-plugin/plugin.json`, set `.version` to `0.1.18`.
- [x] 3.2 In `.claude-plugin/marketplace.json`, set `.plugins[0].version` to `0.1.18`.
- [x] 3.3 Confirm both manifests read `0.1.18` (no drift) — grep both files for the version string.

> Note on shared-skill extension: per the chosen design (Approach A) the shared
> `skills/ptp-version/SKILL.md` is intentionally NOT extended — resolution stays in the skill and
> the single mutation lives in `commands/update.md`. No task touches that skill. (Were an extension
> ever genuinely needed, it would depend on slice 01 having created the skill first.)

## 4. Final verification (maps to Success criteria)

- [x] 4.1 Confirm `commands/update.md` exists, is a thin front door, delegates resolution to the
      `ptp-version` skill, and runs `claude plugin update ptp@ptp`.
- [x] 4.2 Confirm the Claude-Code-restart caveat is printed on every terminal path
      (update-applied, already-up-to-date, partial/unknown, update-failed).
- [x] 4.3 Confirm `/ptp:update` is read-only with respect to git: no git operations, no
      `ptp-branch-guard`, no change selector, and it writes no repository file at runtime.
- [x] 4.4 Confirm `README.md` documents `/ptp:update`.
- [x] 4.5 Confirm both `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` read
      `0.1.18`.
- [x] 4.6 Confirm slice 01's `skills/ptp-version/SKILL.md` and `commands/version.md` are unchanged
      by this slice.
- [x] 4.7 Run `npx -y openspec validate 0008_02_update-command --strict` and confirm it passes.
