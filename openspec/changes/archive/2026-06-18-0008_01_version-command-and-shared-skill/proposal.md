# Proposal — 0008_01_version-command-and-shared-skill

## Why

There is no in-plugin way to ask "what ptp version am I on, and is there a newer one?"; users must
hand-run `/plugin marketplace update ptp` and eyeball it. This slice adds a read-only viewer and,
more importantly, a shared resolution skill that the upcoming `/ptp:update` (slice 02) will reuse.

## What Changes

- Add a shared skill `skills/ptp-version/SKILL.md` that owns ptp version resolution: installed
  version, latest version (with fallback), and an up-to-date / update-available comparison.
- Add a thin, read-only `/ptp:version` command (`commands/version.md`) that delegates to that skill.
- Document `/ptp:version` in `README.md`.
- Bump the plugin version `0.1.16 → 0.1.17` in BOTH `.claude-plugin/plugin.json` and
  `.claude-plugin/marketplace.json`.

## Context

This repository is the source of the `ptp` Claude Code plugin. The plugin version is stored in two
manifests that must stay in lockstep — `.claude-plugin/plugin.json` (`.version`) and
`.claude-plugin/marketplace.json` (`.plugins[0].version`), both currently `0.1.16`. The README's
"Updating" section (`README.md`) only instructs the user to run `/plugin marketplace update ptp`
and restart; nothing reports the installed-vs-latest delta.

The repo already has a clean "thin command → delegated skill" convention: `commands/config.md`
carries only frontmatter plus a short `## Steps`/`## Hard rules` body and invokes
`skills/ptp-config/SKILL.md`, which holds the full methodology. This slice mirrors that convention
exactly for `/ptp:version` → `skills/ptp-version/SKILL.md`.

This is slice 01 of 02. Slice 02 (`/ptp:update`) depends on the shared skill created here; this
slice depends on nothing and is the foundation.

## Goals

- A user can run `/ptp:version` and see the installed ptp version, the latest available version,
  and an up-to-date / update-available verdict.
- The `ptp-version` skill is the single source of truth for installed and latest resolution, so
  slice 02's `/ptp:update` can delegate to it without re-deriving the logic.
- Resolution degrades gracefully: a missing `claude` CLI, malformed JSON, or a network failure on
  the fallback each produce a clear partial report rather than a crash or a false verdict.
- Both manifests read `0.1.17` after the bump.

## Non-goals

- The `/ptp:update` command and any plugin **mutation** — that is slice 02. This slice is strictly
  read-only.
- Auto-updating, scheduling update checks, or prompting to update from `/ptp:version`.
- Resolving versions for any plugin other than `ptp@ptp`.

## Alternatives considered

- **`claude plugin list --json --available` for latest (REJECTED).** Lowest effort, but the caller
  verified it returns `[]` for already-installed plugins, so it cannot report "latest" for ptp. The
  skill explicitly fences this off as an anti-pattern.
- **Marketplace refresh + local `marketplace.json`, GitHub raw fallback (CHOSEN).** Run
  `claude plugin marketplace update ptp`, read
  `~/.claude/plugins/marketplaces/ptp/.claude-plugin/marketplace.json` → `.plugins[0].version`, and
  fall back to the GitHub raw URL if that local file is unavailable. Authoritative (the CLI's own
  refreshed cache) with a network fallback; low risk, fully reversible (read-only), zero blast
  radius. It is also exactly the contract slice 02 needs.
- **GitHub raw URL only (REJECTED as primary).** Simpler but makes the common case network-bound
  and discards the locally-cached authoritative source; kept only as the chosen option's fallback.

## Design

**`skills/ptp-version/SKILL.md` (new).** Owns three things. (1) *Installed* — run
`claude plugin list --json`, parse the JSON array, find the entry with `id: "ptp@ptp"`, read
`.version`. (2) *Latest* — run `claude plugin marketplace update ptp`, then read
`~/.claude/plugins/marketplaces/ptp/.claude-plugin/marketplace.json` → `.plugins[0].version`; on any
failure of that local read, fetch `https://raw.githubusercontent.com/AlmogMaayan/ptp/master/.claude-plugin/marketplace.json`
and read the same field. (3) *Compare & report* — equal → up-to-date; latest newer →
update-available with both versions; installed newer than latest → installed-ahead (cite both, no
update recommended); either side unknown → partial report naming what failed, no false verdict. The skill documents the explicit **do-NOT-use `--available`** anti-pattern. `~`
expands to the OS home directory exactly as `ptp-config` resolves the global config path.

**`commands/version.md` (new, thin).** Frontmatter `description` + `argument-hint: "(no arguments
— read-only)"`. Body: `## Steps` invokes the `ptp-version` skill via the Skill tool and then STOPs;
`## Hard rules` marks it read-only — no git, no `ptp-branch-guard`, no change selector, no
repository file writes and no installed-plugin mutation (the skill's `claude plugin marketplace
update ptp` cache refresh touches only the CLI's marketplace cache, never the repo or the plugin).
`/ptp:version` is exempt from the branch guard exactly as the read-only reviewers and `/ptp:status`
are.

**`README.md`.** A `/ptp:version` entry near the "Updating" / step-by-step area.

**Manifests.** `0.1.16 → 0.1.17` in both files, in lockstep.

## Risks & edge cases

- **`claude` CLI absent** → installed unknown; the skill reports the CLI was not found, no crash.
- **Malformed JSON** from `plugin list` or `marketplace.json` → that source is unknown; reported.
- **No `ptp@ptp` entry** in `plugin list` → installed unknown.
- **Local marketplace file missing** (never refreshed) → fall through to the GitHub raw fetch.
- **Network failure on fallback** (offline) → latest unknown; `/ptp:version` reports installed only
  and that latest could not be determined — never a false "up to date".
- **Unparseable version strings** → comparison degrades to string-equality + "differs → update",
  and the report says the comparison was string-based.
- **Manifest drift** → a tasks.md step asserts both manifests read `0.1.17` after the bump.

## Impact

- Affected spec capability: new `version-command` capability (spec delta in this slice's
  `specs/version-command/spec.md`).
- Backwards compatibility: N/A — pre-production; purely additive (new command + new skill).
- Telemetry / docs / migration: README gains a `/ptp:version` entry; no telemetry; no migration.

## Success criteria

- `/ptp:version` exists, is read-only, and delegates to the `ptp-version` skill.
- `skills/ptp-version/SKILL.md` resolves installed (`claude plugin list --json` → `ptp@ptp`
  `.version`), resolves latest (marketplace refresh + local read, GitHub raw fallback), and emits
  an up-to-date / update-available verdict — and never uses `--available`.
- Each failure mode (CLI missing, malformed JSON, network failure on fallback) yields a clear
  partial report, not a crash or a false verdict.
- README documents `/ptp:version`.
- Both `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` read `0.1.17`.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0008_01_version-command-and-shared-skill\brainstorm.md`
- Pattern reference: `commands/config.md` + `skills/ptp-config/SKILL.md`
