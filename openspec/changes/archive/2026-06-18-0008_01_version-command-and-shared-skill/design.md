# Design — 0008_01_version-command-and-shared-skill

## Component map

```
/ptp:version  (commands/version.md, thin)
      │  invokes via Skill tool
      ▼
ptp-version  (skills/ptp-version/SKILL.md, the substance)
      ├── resolve installed  → claude plugin list --json → id "ptp@ptp" → .version
      ├── resolve latest     → claude plugin marketplace update ptp
      │                         → ~/.claude/plugins/marketplaces/ptp/.claude-plugin/marketplace.json
      │                           → .plugins[0].version
      │                         → fallback: GitHub raw marketplace.json (same field)
      └── compare + report   → up-to-date | update-available | partial(unknown)
```

This mirrors `commands/config.md` → `skills/ptp-config/SKILL.md`: the command is a front door, the
skill is the single source of truth. Slice 02's `/ptp:update` will also invoke `ptp-version` for
resolution, then perform the mutation itself — keeping resolution in one place.

## Data flow

1. **Installed resolution.** Run `claude plugin list --json`. The output is a JSON array of plugin
   entries. Select the entry whose `id` field equals `ptp@ptp`; read its `.version`. That string is
   the installed version.
2. **Latest resolution (primary).** Run `claude plugin marketplace update ptp` to refresh the local
   marketplace cache. Only if that refresh succeeds, read the local file
   `~/.claude/plugins/marketplaces/ptp/.claude-plugin/marketplace.json` and take
   `.plugins[0].version`. (`~` expands to the OS home directory — Windows `C:\Users\<user>`, POSIX
   `$HOME` — the same resolution `ptp-config` uses for the global config path.) If the refresh
   command itself fails (nonzero / offline), the local cache may be stale and is NOT read for the
   verdict — fall through to the fallback.
3. **Latest resolution (fallback).** If the refresh failed, or the local file is missing,
   unreadable, or unparseable, fetch
   `https://raw.githubusercontent.com/AlmogMaayan/ptp/master/.claude-plugin/marketplace.json`
   and read the same `.plugins[0].version` field.
4. **Compare.** If both versions are known and equal → up-to-date. If both known and latest is
   newer → update-available (report both). If both known and the installed version is *newer* than
   latest (e.g. running a local dev build ahead of the published marketplace) → report
   installed-ahead (cite both; do NOT report update-available). If either is unknown → partial
   report that names which side could not be resolved and why; emit no false verdict.

## Version comparison (non-obvious wiring)

Comparison is **not** naive `installed == latest`. Equal strings short-circuit to up-to-date.
Otherwise parse `MAJOR.MINOR.PATCH` and compare numerically: latest strictly greater →
update-available; installed strictly greater → installed-ahead (do NOT recommend an update). So
`0.1.17` correctly reads as newer than `0.1.9` (a string compare would get this wrong). If either
string is unparseable as semver, the numeric direction is unavailable, so degrade to string
inequality → "differs → recommend update" and note in the report that the comparison was
string-based. This is documented in the skill so a maintainer does not "simplify" it back to `==`.

## Error handling

| Situation | Behavior |
|-----------|----------|
| `claude` CLI not found | Installed = unknown; report "claude CLI not found". No crash. |
| `plugin list --json` output not valid JSON | Installed = unknown; report parse failure. |
| No `ptp@ptp` entry in the array | Installed = unknown; report ptp not found among installed plugins. |
| `marketplace update ptp` refresh fails (nonzero / offline) | Treat the local cache as non-authoritative (it may be stale); do NOT read it for the verdict — fall through to the GitHub raw fallback. |
| Local `marketplace.json` missing / unreadable / unparseable | Fall through to the GitHub raw fallback. |
| GitHub raw fetch fails (offline / non-200 / bad JSON) | Latest = unknown; report latest could not be determined. |
| Both versions unknown | Report both unresolved; no verdict. |
| Versions unparseable as semver | String-compare; note comparison was string-based. |
| `--available` flag | NEVER used — explicit anti-pattern documented in the skill (returns `[]` for installed plugins). |

## Read-only contract

`/ptp:version` performs **no** git operations, runs **no** `ptp-branch-guard`, and takes **no**
change selector. It only shells out to `claude` (read subcommands + a cache-refreshing
`marketplace update`, which mutates only the CLI's marketplace cache, not the repo or the installed
plugin), reads files, and optionally fetches a URL. This is the same read-only posture as
`/ptp:status` and the read-only reviewers, which are likewise exempt from the branch guard.

## Files

- **Create:** `skills/ptp-version/SKILL.md` — resolution + comparison methodology (the substance).
- **Create:** `commands/version.md` — thin front door delegating to the skill.
- **Modify:** `README.md` — document `/ptp:version`.
- **Modify:** `.claude-plugin/plugin.json` — `.version` `0.1.16 → 0.1.17`.
- **Modify:** `.claude-plugin/marketplace.json` — `.plugins[0].version` `0.1.16 → 0.1.17`.

## Test plan

These are documentation (markdown) and manifest (JSON) artifacts — there is no executable test
suite. Verification is by manual contract review plus a manifest-consistency check:

- Confirm `commands/version.md` matches the house thin-command shape (frontmatter `description` +
  `argument-hint`; `## Steps` delegating then STOP; `## Hard rules` read-only).
- Confirm `skills/ptp-version/SKILL.md` cites the exact verified commands, the fallback URL, and the
  `--available` anti-pattern, and documents every error path in the table above.
- Confirm `README.md` has a `/ptp:version` entry.
- Grep both manifests and confirm each reads `0.1.17` (no drift).
- `npx -y openspec validate 0008_01_version-command-and-shared-skill --strict` passes.

## Rollback

Read-only, purely additive. Rollback = delete `commands/version.md` and `skills/ptp-version/`,
revert the README entry, and revert both manifests to `0.1.16`. No data or state migration.
