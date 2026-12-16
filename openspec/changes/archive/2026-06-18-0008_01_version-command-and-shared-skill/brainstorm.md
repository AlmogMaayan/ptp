# Brainstorm — 0008_01_version-command-and-shared-skill

> Autonomous brainstorm (invoked from `/ptp:plan`). No clarifying questions were asked;
> ambiguities are resolved with documented assumptions below.

## Context

This repo IS the source of the `ptp` Claude Code plugin. The plugin version lives in **two**
manifests that must stay in lockstep: `.claude-plugin/plugin.json` (`.version`) and
`.claude-plugin/marketplace.json` (`.plugins[0].version`) — both currently `0.1.16`.

Today there is no in-plugin way to ask "what ptp version am I on, and is there a newer one?".
The README's "Updating" section only tells the user to run `/plugin marketplace update ptp` and
restart. This slice adds a read-only `/ptp:version` viewer and, critically, a **shared skill**
(`skills/ptp-version/SKILL.md`) that owns version resolution so slice 02 (`/ptp:update`) can reuse
the exact same installed-vs-latest logic instead of re-deriving it.

The established house pattern for "thin command → delegated skill" is `commands/config.md` →
`skills/ptp-config/SKILL.md`: the command's frontmatter carries `description` + `argument-hint`,
the body is a short `## Steps` block that invokes the skill via the Skill tool and then STOPs,
plus a `## Hard rules` block. The skill holds the full methodology. `/ptp:version` follows this
pattern exactly.

## Goals

- A `/ptp:version` command reports the **installed** ptp version, the **latest** available
  version, and a clear **up-to-date / update-available** verdict.
- A reusable `ptp-version` skill owns all resolution + comparison logic (the single source of
  truth slice 02's `/ptp:update` will delegate to).
- Resolution degrades gracefully: missing CLI, malformed JSON, and network failure on the
  fallback each produce a clear partial report, never a crash or a false verdict.
- Both manifests are bumped `0.1.16 → 0.1.17` in lockstep.

## Non-goals

- The `/ptp:update` command and any plugin **mutation** — that is slice 02. This slice is
  strictly read-only.
- Auto-updating, scheduling update checks, or prompting to update from `/ptp:version`.
- Resolving versions of any plugin other than `ptp@ptp`.

## Assumptions (autonomous-mode resolutions)

1. **Verified commands are taken as given** (the caller verified them): installed via
   `claude plugin list --json` → entry `id: "ptp@ptp"` → `.version`; latest via
   `claude plugin marketplace update ptp` then `~/.claude/plugins/marketplaces/ptp/.claude-plugin/marketplace.json`
   → `.plugins[0].version`; fallback raw GitHub URL. We do NOT invent alternative CLI flags, and
   we explicitly avoid `claude plugin list --json --available` (returns `[]` for installed plugins).
2. **Version comparison is exact-string-with-semver-awareness.** Equal strings → up-to-date.
   Different → parse `MAJOR.MINOR.PATCH` and compare numerically so `0.1.17` reads as newer than
   `0.1.9`; if either side is unparseable, fall back to "differs → recommend update" and say the
   comparison was string-based. Documented so a future maintainer knows why it is not naive `==`.
3. **`~` expands to the OS home dir** (Windows `C:\Users\<user>` / POSIX `$HOME`), mirroring how
   `ptp-config` resolves the global config path.
4. **The skill is self-contained read-only** — it shells out to `claude` and reads files / fetches
   a URL, but performs no git, no writes, no branch guard. `/ptp:version` is exempt from
   `ptp-branch-guard` the same way the read-only reviewers and `/ptp:status` are.

## Alternatives considered — latest-version resolution strategy

### Option A — `claude plugin list --json --available` (REJECTED)

Ask the CLI directly for the available/latest version. **Rejected and explicitly fenced off:** the
caller verified this returns `[]` for already-installed plugins, so it cannot report "latest" for
ptp. Lowest effort but simply does not work for the one plugin we care about.

### Option B — marketplace refresh + read local marketplace.json, GitHub raw as fallback (RECOMMENDED)

Run `claude plugin marketplace update ptp` (refreshes the locally-cached marketplace), then read
`~/.claude/plugins/marketplaces/ptp/.claude-plugin/marketplace.json` → `.plugins[0].version`. If
that local file is missing/unreadable/unparseable, fetch the same field from
`https://raw.githubusercontent.com/AlmogMaayan/ptp/master/.claude-plugin/marketplace.json`.

- **Risk:** low — both paths are caller-verified; the local path is the CLI's own cache.
- **Effort:** low — two reads and a comparison.
- **Reversibility:** total — read-only.
- **Blast radius:** none — touches no plugin state; `marketplace update` only refreshes the cache.
- **Why it wins:** authoritative (the CLI's own refreshed cache) with a network fallback that
  survives an absent/corrupt cache. It is also exactly the contract slice 02 needs, so building it
  here as the shared skill pays off twice.

### Option C — GitHub raw URL only (REJECTED as primary)

Skip the CLI/cache entirely and always fetch the raw `marketplace.json` from GitHub.

- **Risk:** medium — depends on network for the *normal* path; offline = no latest version at all.
- Simpler (no `marketplace update`) but throws away the locally-cached authoritative source and
  makes the common case network-bound. Kept only as Option B's **fallback**, not the primary.

**Chosen: Option B.** Refreshed local cache first, GitHub raw fallback second.

## Design

### `skills/ptp-version/SKILL.md` (new, the substance)

Sections: Purpose; Resolve installed version; Resolve latest version (primary + fallback);
Compare; Report; Error-handling table; Hard rules. It owns:

- **Installed:** run `claude plugin list --json`; parse the JSON array; find the entry whose `id`
  is `ptp@ptp`; read `.version`. If `claude` is missing, the output is not valid JSON, or no
  `ptp@ptp` entry exists → installed = *unknown*, report which step failed.
- **Latest:** run `claude plugin marketplace update ptp`; read
  `~/.claude/plugins/marketplaces/ptp/.claude-plugin/marketplace.json` → `.plugins[0].version`.
  On any failure of that local read, fetch the fallback GitHub raw URL and read the same field.
  If both fail → latest = *unknown*, report that the comparison can't be made.
- **Compare & report:** if both known and equal → "up to date (`X`)"; both known and latest newer
  → "update available: installed `X` → latest `Y`"; either unknown → partial report naming what
  could not be resolved and (for `/ptp:version`) no false verdict.

The skill documents the explicit anti-pattern: **do NOT use `--available`**.

### `commands/version.md` (new, thin)

Frontmatter: `description` (read-only version viewer) + `argument-hint: "(no arguments — read-only)"`.
Body: `## Steps` — (1) invoke the `ptp-version` skill via the Skill tool to resolve and report
installed vs latest with the verdict; (2) STOP. `## Hard rules` — read-only: no git, no
`ptp-branch-guard`, no change selector, no writes.

### README.md

Add a `/ptp:version` entry near the "Updating" section / step-by-step area documenting the
read-only viewer.

### Version bump

`0.1.16 → 0.1.17` in BOTH `.claude-plugin/plugin.json` (`.version`) and
`.claude-plugin/marketplace.json` (`.plugins[0].version`).

## Risks & edge cases

- **`claude` CLI absent** → installed unknown; skill reports the CLI was not found rather than
  crashing.
- **Malformed JSON** from `plugin list` or `marketplace.json` → that source is unknown; report it.
- **No `ptp@ptp` entry** in `plugin list` (plugin not installed / different id) → installed unknown.
- **Local marketplace file missing** (never refreshed) → fall through to GitHub raw fetch.
- **Network failure on fallback** (offline) → latest unknown; `/ptp:version` reports installed
  only and that latest could not be determined — no false "up to date".
- **Unparseable version strings** → comparison degrades to string-equality + "differs → update";
  the report notes the comparison was string-based.
- **Two manifests drift** → guarded by a tasks.md step asserting both read `0.1.17` post-bump.

## Impact

- New capability: `version-command` (spec delta in this slice).
- Backwards compatibility: N/A — pre-production; purely additive (new command + new skill).
- Docs: README gains a `/ptp:version` entry. No telemetry, no migration.

## Success criteria

- `/ptp:version` exists, is read-only, and delegates to `ptp-version`.
- `skills/ptp-version/SKILL.md` resolves installed (`claude plugin list --json` → `ptp@ptp`
  `.version`), resolves latest (marketplace refresh + local read, GitHub raw fallback), and emits
  an up-to-date / update-available verdict — never `--available`.
- Each failure mode (CLI missing, malformed JSON, network failure on fallback) yields a clear
  partial report, not a crash or a false verdict.
- README documents `/ptp:version`.
- Both manifests read `0.1.17`.

## Source

This brainstorm: `openspec/changes/0008_01_version-command-and-shared-skill/brainstorm.md`.
Pattern reference: `commands/config.md` + `skills/ptp-config/SKILL.md`.
