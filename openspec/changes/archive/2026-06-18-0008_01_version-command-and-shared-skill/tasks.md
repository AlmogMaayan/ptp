# Tasks — 0008_01_version-command-and-shared-skill

> For Claude: implement sequentially. These are markdown/JSON artifacts (no executable test
> suite); "verification" means contract review of the markdown plus a manifest-consistency grep.

## 1. Shared skill — `skills/ptp-version/SKILL.md`

- [x] 1.1 Create `skills/ptp-version/SKILL.md` with frontmatter (`name: ptp-version`, a
      `description` matching the house style of `skills/ptp-config/SKILL.md`).
- [x] 1.2 Add a **Purpose** section: this skill owns ptp plugin version resolution + comparison and
      is the single source of truth reused by `/ptp:version` (and, later, `/ptp:update`).
- [x] 1.3 Document **installed resolution**: run `claude plugin list --json`, parse the JSON array,
      select the entry with `id: "ptp@ptp"`, read `.version`.
- [x] 1.4 Document the **`--available` anti-pattern explicitly**: do NOT use
      `claude plugin list --json --available` — it returns `[]` for already-installed plugins.
- [x] 1.5 Document **latest resolution (primary)**: run `claude plugin marketplace update ptp`, then
      read `~/.claude/plugins/marketplaces/ptp/.claude-plugin/marketplace.json` → `.plugins[0].version`
      (note `~` expands to the OS home dir, as in `ptp-config`).
- [x] 1.6 Document **latest resolution (fallback)**: if the local file is missing/unreadable/
      unparseable, fetch `https://raw.githubusercontent.com/AlmogMaayan/ptp/master/.claude-plugin/marketplace.json`
      and read the same `.plugins[0].version` field.
- [x] 1.7 Document **comparison**: equal → up-to-date; latest newer → update-available (cite both);
      installed newer than latest → installed-ahead (cite both, no update recommended); semver-aware
      numeric compare with a documented string-compare fallback for unparseable versions.
- [x] 1.8 Document **report** shapes: up-to-date, update-available, installed-ahead, and
      partial/unknown.
- [x] 1.9 Add an **error-handling table** covering: CLI missing, non-JSON `plugin list`, no
      `ptp@ptp` entry, `marketplace update` refresh failure → local cache treated as stale, skip it
      → fallback, local marketplace missing → fallback, fallback fetch failure → latest unknown
      (no false verdict), unparseable semver → string compare.
- [x] 1.10 Add a **Hard rules** section: read-only with respect to the repo and the installed
      plugin; no git, no repository file writes, no installed-plugin mutation, no branch guard
      (the `claude plugin marketplace update ptp` cache refresh is permitted — it touches only the
      CLI's marketplace cache, not the repo or the installed plugin); never use `--available`;
      never emit a false verdict.

## 2. Command — `commands/version.md`

- [x] 2.1 Create `commands/version.md` with frontmatter: `description` (read-only version viewer)
      and `argument-hint: "(no arguments — read-only)"`.
- [x] 2.2 Add a `## Steps` section that invokes the `ptp-version` skill via the Skill tool to
      resolve and report installed vs latest with the verdict, then **STOP** — matching the thin
      delegation shape of `commands/config.md`.
- [x] 2.3 Add a `## Hard rules` section marking the command read-only: no git, no
      `ptp-branch-guard`, no change selector, no repository file writes, and no installed-plugin
      mutation (the delegated skill may refresh the CLI marketplace cache).

## 3. README

- [x] 3.1 Add a `/ptp:version` entry to `README.md` (near the "Updating" section / step-by-step
      area) describing the read-only viewer that reports installed vs latest and an up-to-date /
      update-available verdict.

## 4. Version bump (BOTH manifests, in lockstep)

- [x] 4.1 Bump `.claude-plugin/plugin.json` `.version` `0.1.16 → 0.1.17`.
- [x] 4.2 Bump `.claude-plugin/marketplace.json` `.plugins[0].version` `0.1.16 → 0.1.17`.

## 5. Verification (maps to proposal Success criteria)

- [x] 5.1 Confirm `commands/version.md` matches the house thin-command shape (frontmatter
      `description` + `argument-hint`; `## Steps` delegating then STOP; `## Hard rules` read-only).
- [x] 5.2 Confirm `skills/ptp-version/SKILL.md` cites the exact verified commands, the fallback URL,
      and the `--available` anti-pattern, and documents every error path.
- [x] 5.3 Confirm `README.md` documents `/ptp:version`.
- [x] 5.4 Confirm both manifests read `0.1.17` (grep `0.1.17` in both `.claude-plugin/plugin.json`
      and `.claude-plugin/marketplace.json`; confirm no `0.1.16` remains in either).
- [x] 5.5 Run `npx -y openspec validate 0008_01_version-command-and-shared-skill --strict` and
      confirm it passes.
