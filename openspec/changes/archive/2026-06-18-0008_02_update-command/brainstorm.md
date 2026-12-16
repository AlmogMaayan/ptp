# Brainstorm — 0008_02_update-command

> Superpowers brainstorm for the `/ptp:update` command. Autonomous mode — no clarifying
> questions were asked; ambiguities are resolved to the most reasonable interpretation and
> recorded under "Assumptions". This is the rationale/alternatives doc that feeds proposal.md
> and design.md; it is not itself an authoritative implementation input.

## The idea

Add a thin `/ptp:update` command (`commands/update.md`) that lets a user update the installed
`ptp` plugin from inside Claude Code. It:

1. Delegates to the shared `ptp-version` skill (created by slice 01) to report the resolved
   installed-vs-latest verdict *before* mutating anything.
2. Runs `claude plugin update ptp@ptp` to update the installed plugin to the latest version.
3. **Always** surfaces the verified CLI caveat: a Claude Code **restart is required** to apply
   the update — even when already up to date (then it is a no-op message).

This is slice 02 of the `/ptp:version` + `/ptp:update` request. Slice 01 already shipped the
read-only `/ptp:version` viewer *and* the shared `ptp-version` resolution skill. Slice 02 reuses
that resolution and adds **only the mutation** plus the restart caveat.

## Project context

- This repo IS the source of the `ptp` Claude Code plugin.
- There is a clean house convention: a **thin command** (`commands/*.md`, frontmatter + short
  `## Steps` / `## Hard rules`) delegates the substance to a **skill** (`skills/*/SKILL.md`).
  References: `commands/config.md` → `skills/ptp-config/SKILL.md`, and slice 01's
  `commands/version.md` → `skills/ptp-version/SKILL.md`.
- The plugin version lives in **two** manifests in lockstep: `.claude-plugin/plugin.json`
  (`.version`) and `.claude-plugin/marketplace.json` (`.plugins[0].version`). Slice 01 bumps
  `0.1.16 → 0.1.17`; slice 02 bumps `0.1.17 → 0.1.18` (one past slice 01).
- Plugin id is `ptp@ptp`; marketplace name is `ptp`.

## Verified facts the command must respect (do NOT invent others)

- **Resolution (reused from slice 01's `ptp-version` skill):**
  - Installed: `claude plugin list --json` → array → entry `id: "ptp@ptp"` → `.version`.
  - Latest: `claude plugin marketplace update ptp`, then read
    `~/.claude/plugins/marketplaces/ptp/.claude-plugin/marketplace.json` → `.plugins[0].version`;
    fallback `https://raw.githubusercontent.com/AlmogMaayan/ptp/master/.claude-plugin/marketplace.json`.
  - Anti-pattern: NOT `claude plugin list --json --available` (returns `[]` for installed plugins).
- **Mutation (new in slice 02):** `claude plugin update ptp@ptp`. The CLI states a **restart is
  required to apply** the update. `/ptp:update` MUST surface this.

## Approaches considered

### A. Thin command does the mutation; resolution stays in the `ptp-version` skill (RECOMMENDED)

`commands/update.md` is a thin front door. Its `## Steps`: (1) invoke `ptp-version` for the
pre-update verdict; (2) run `claude plugin update ptp@ptp`; (3) **always** print the restart
caveat; (4) STOP. No new skill, no change to slice 01's skill.

- **Pros:** Smallest possible surface. Honors "resolution in the skill, mutation in the command".
  Zero risk to slice 01's artifacts. Mirrors the house pattern exactly. Easiest to reason about
  and roll back (delete one command + revert README + revert two version bumps).
- **Cons:** The single mutation line lives in a command rather than a skill — but it is a one-shot
  shell call with no reusable methodology, so a skill would be ceremony with no payoff.

### B. Extend `skills/ptp-version/SKILL.md` with an `update` capability the command calls

Add a mutation section to slice 01's shared skill and have `/ptp:update` delegate fully.

- **Pros:** All ptp-version behavior in one file; command stays maximally thin.
- **Cons:** **Touches slice 01's file** — explicitly out of scope and forbidden by the slice
  brief ("Do NOT modify slice 01's files"). Couples a read-only resolution skill to a mutating
  operation, muddying its read-only contract. Rejected.

### C. New dedicated `skills/ptp-update/SKILL.md` that wraps resolution + mutation

A second skill that calls `ptp-version` then mutates.

- **Pros:** Symmetric with slice 01 (command + skill pair).
- **Cons:** Over-engineering (YAGNI). The mutation is a single deterministic CLI call with one
  hard caveat — there is no multi-step methodology worth extracting. A new skill adds a file, an
  invocation hop, and maintenance for no reuse (nothing else updates the plugin). Rejected in
  favor of A.

## Recommendation

**Approach A.** Keep version resolution in slice 01's `ptp-version` skill; put the one mutation
line and the always-print restart caveat directly in the thin `commands/update.md`. Do not create
or extend any skill. This is the minimal change that satisfies the scope and the "resolution in
the skill, mutation in the command" rule.

## Hard rules for the command (carried into proposal/design/spec)

- Mutates the **installed plugin cache via the CLI only** (`claude plugin update ptp@ptp`).
- Writes **no repository files**.
- **No git** operations of any kind.
- **No `ptp-branch-guard`** — branch-guard-exempt, like the read-only reviewers and `/ptp:status`
  (it never touches the repo or git, so branch state is irrelevant).
- **No change selector** — takes no change argument.
- **Always prints the restart caveat** — including when already up to date (then it is a clearly
  labelled no-op message: nothing to update, but the caveat text is still shown for consistency
  and because a pending earlier update may still need a restart).

## Restart-caveat wiring (the non-obvious bit)

The caveat must be printed on **every** terminal path of the command, not only the "an update was
applied" path:

- **Update applied** → report old → new (or "updated to latest"), then the restart caveat.
- **Already up to date** (verdict said up-to-date) → still run `claude plugin update ptp@ptp`
  (idempotent no-op per the CLI) OR short-circuit with a no-op message; either way print the
  caveat. Chosen: short-circuit on a confident up-to-date verdict to avoid a redundant CLI call,
  but ALWAYS print the caveat so behavior is uniform.
- **Resolution partial / unknown** (skill could not determine latest) → still attempt the update
  (it is safe and idempotent), report what was unknown, print the caveat.

This is documented so a maintainer does not "optimize away" the caveat on the up-to-date path.

## Error handling sketch

| Situation | Behavior |
|-----------|----------|
| `claude` CLI not found | Report the CLI was not found; cannot update; print caveat is moot — report no-op + reason. No crash. |
| `ptp-version` verdict = up-to-date | Short-circuit: report already on latest; print restart caveat anyway. |
| `ptp-version` verdict = update-available | Run `claude plugin update ptp@ptp`; report; print caveat. |
| `ptp-version` verdict = partial/unknown | Attempt the update (idempotent); report unknowns; print caveat. |
| `claude plugin update` fails (non-zero) | Report the failure verbatim; do not claim success; print caveat (a partial/earlier update may still need a restart). |

## Assumptions (autonomous-mode decisions)

1. **No new/extended skill.** Resolution stays in slice 01's `ptp-version` skill; the single
   mutation lives in `commands/update.md` (Approach A). tasks.md will only touch the shared skill
   if genuinely needed — it is not.
2. **Default update scope is `user`.** The plugin is installed at user scope (per README), and
   `claude plugin update ptp@ptp` updates that installed plugin; no `--scope`/project flag is
   added.
3. **Up-to-date short-circuits the mutation but still prints the caveat.** Rather than always
   re-running the CLI, a confident up-to-date verdict reports a no-op and still prints the restart
   caveat (uniform behavior; avoids a redundant CLI call).
4. **`/ptp:update` is autonomous, not interactive.** No `AskUserQuestion`, no confirmation prompt
   before updating — running the command IS the consent to update (mirrors the non-interactive ptp
   command posture; contrast with the deliberately interactive `/ptp:config`).
5. **`~` home-dir expansion** is handled inside the `ptp-version` skill exactly as slice 01
   defined; slice 02 does not re-derive it.
6. **Version bump target is `0.1.18`** (one past slice 01's `0.1.17`), in both manifests in
   lockstep.

## Files (preview — authoritative list in design.md/tasks.md)

- **Create:** `commands/update.md` — thin front door: resolve via `ptp-version`, mutate via
  `claude plugin update ptp@ptp`, always print the restart caveat.
- **Modify:** `README.md` — document `/ptp:update` near the Updating section + command list.
- **Modify:** `.claude-plugin/plugin.json` — `.version` `0.1.17 → 0.1.18`.
- **Modify:** `.claude-plugin/marketplace.json` — `.plugins[0].version` `0.1.17 → 0.1.18`.
- **No new skill; slice 01's `skills/ptp-version/SKILL.md` is NOT modified.**
