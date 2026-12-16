# Design — 0008_02_update-command

## Component map

```
/ptp:update  (commands/update.md, thin — front door + the mutation)
      │
      ├── invokes via Skill tool ──► ptp-version  (skills/ptp-version/SKILL.md, slice 01)
      │                                  └── resolve installed + latest → verdict
      │                                      (up-to-date | update-available | partial)
      │
      └── runs the mutation ───────► claude plugin update ptp@ptp
                                         └── updates the installed plugin cache
                                             (CLI: "restart required to apply")
      ▼
   ALWAYS print the Claude-Code-restart caveat, then STOP.
```

This mirrors `commands/config.md` → `skills/ptp-config/SKILL.md` and slice 01's
`commands/version.md` → `skills/ptp-version/SKILL.md`: the command is a front door. The one
difference from slice 01 is that the substance added here — a single CLI mutation plus a mandatory
caveat — is small enough to live directly in the thin command, so **no new skill is created and
slice 01's skill is not modified**. Resolution stays in the `ptp-version` skill; the mutation lives
in the command.

## Data flow

1. **Resolve (delegated).** Invoke the `ptp-version` skill via the Skill tool. It resolves the
   installed version (`claude plugin list --json` → entry `id: "ptp@ptp"` → `.version`) and the
   latest version (`claude plugin marketplace update ptp`, then
   `~/.claude/plugins/marketplaces/ptp/.claude-plugin/marketplace.json` → `.plugins[0].version`,
   with the GitHub-raw fallback) and emits a verdict. `/ptp:update` reports that verdict to the
   user before mutating. It does **not** re-derive resolution and does **not** use the
   `--available` anti-pattern (the skill already fences that off).
2. **Decide on the verdict.**
   - **up-to-date** → short-circuit: report a no-op ("already on the latest version"); do not run
     the mutation.
   - **update-available** → run the mutation.
   - **partial / unknown** (latest could not be resolved) → still run the mutation (it is
     idempotent and safe); report what was unknown.
3. **Mutate (when not short-circuited).** Run `claude plugin update ptp@ptp`. Report the result
   (updated to latest, or the failure verbatim on a non-zero exit — never a false success).
4. **Always print the restart caveat.** On *every* terminal path, print that a Claude Code restart
   is required to apply the update. Then STOP.

## Restart-caveat wiring (the always-print invariant)

The caveat is the headline behavior of this slice, so it is wired to print on **every** terminal
path on which the `claude` CLI was reachable, not only the update-applied path (the lone exception
is the `claude`-CLI-not-found path, where no update can occur and the caveat is moot — see the last
row):

| Terminal path | Caveat printed? |
|---------------|-----------------|
| Update applied (verdict update-available) | Yes — after reporting old → new / "updated". |
| Already up to date (short-circuit) | Yes — after the no-op message. |
| Partial / unknown resolution, mutation attempted | Yes — after reporting the unknowns + result. |
| `claude plugin update` exits non-zero | Yes — after reporting the failure (an earlier/partial update may still need a restart). |
| `claude` CLI not found | Reported as "no update applied, CLI not found"; the caveat is moot but the no-op + reason is reported. |

This invariant is documented in the command's `## Hard rules` so a maintainer does not "optimize
away" the caveat on the up-to-date path.

## Error handling

| Situation | Behavior |
|-----------|----------|
| `claude` CLI not available | Report the CLI was not found and that no update was applied. No crash. |
| `ptp-version` verdict = up-to-date | Short-circuit the mutation; report no-op; print the restart caveat. |
| `ptp-version` verdict = update-available | Run `claude plugin update ptp@ptp`; report result; print caveat. |
| `ptp-version` verdict = partial / unknown | Attempt the idempotent update; report unknowns + result; print caveat. |
| `claude plugin update ptp@ptp` exits non-zero | Report the failure verbatim; do NOT claim success; print caveat. |

## Read-only-wrt-git / branch-guard-exempt contract

`/ptp:update` performs **no** git operations, runs **no** `ptp-branch-guard`, and takes **no**
change selector. Its only mutation is `claude plugin update ptp@ptp`, which changes the CLI's
installed-plugin cache — not the repository working tree, index, or refs. It writes no repository
file. This is the same branch-guard-exempt posture as `/ptp:status` and the read-only reviewers:
because the command never touches the repo or git, branch state is irrelevant to it.

(Note: this slice's *implementation* edits repo files — `commands/update.md`, `README.md`, and the
two manifests — but that is the planning/apply work landing on the feature branch, governed by the
apply step's own branch guard. The runtime `/ptp:update` command itself touches no repo files.)

## Files

- **Create:** `commands/update.md` — thin front door: delegate resolution to `ptp-version`, run
  `claude plugin update ptp@ptp`, always print the restart caveat, STOP.
- **Modify:** `README.md` — document `/ptp:update` near the Updating section and the command list.
- **Modify:** `.claude-plugin/plugin.json` — `.version` `0.1.17 → 0.1.18`.
- **Modify:** `.claude-plugin/marketplace.json` — `.plugins[0].version` `0.1.17 → 0.1.18`.
- **NOT modified:** `skills/ptp-version/SKILL.md` and `commands/version.md` (slice 01's artifacts).
- **No new skill is created.**

## Test plan

These are documentation (markdown) and manifest (JSON) artifacts — there is no executable test
suite. Verification is by manual contract review plus a manifest-consistency check:

- Confirm `commands/update.md` matches the house thin-command shape (frontmatter `description` +
  `argument-hint`; `## Steps` delegating to `ptp-version` then running the mutation then STOP;
  `## Hard rules` covering: CLI-only mutation, no repo writes, no git, no branch guard, no change
  selector, and the always-print-restart-caveat invariant).
- Confirm `commands/update.md` cites only the verified commands — `claude plugin update ptp@ptp`
  for the mutation and the `ptp-version` skill for resolution — and invents no other commands.
- Confirm the restart caveat appears on every terminal path described in `## Steps` / `## Hard
  rules`.
- Confirm `README.md` has a `/ptp:update` entry.
- Grep both manifests and confirm each reads `0.1.18` (no drift).
- Confirm slice 01's `skills/ptp-version/SKILL.md` and `commands/version.md` are unchanged.
- `npx -y openspec validate 0008_02_update-command --strict` passes.

## Rollback

Purely additive (one command, a doc entry, a version bump). Rollback = delete `commands/update.md`,
revert the README `/ptp:update` entry, and revert both manifests to `0.1.17`. No skill was created
or modified, so there is nothing else to undo. No data or state migration.

## Assumptions

1. **No new/extended skill.** Resolution stays in slice 01's `ptp-version` skill; the single
   mutation lives in `commands/update.md`. The shared skill is not touched.
2. **Default update scope is `user`.** The plugin is installed at user scope (per README);
   `claude plugin update ptp@ptp` updates that installed plugin with no `--scope`/project flag.
3. **Up-to-date short-circuits the mutation but still prints the caveat.** A confident up-to-date
   verdict reports a no-op and avoids a redundant CLI call, but the restart caveat is still printed
   for uniform behavior.
4. **`/ptp:update` is autonomous, not interactive.** No `AskUserQuestion` / confirmation prompt —
   running the command is the consent to update (the non-interactive ptp posture; contrast with the
   deliberately interactive `/ptp:config`).
5. **Version bump target is `0.1.18`** (one past slice 01's `0.1.17`), in both manifests in
   lockstep.
