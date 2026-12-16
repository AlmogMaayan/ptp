# Proposal — 0018_02_runtime-crlf-self-heal

## Why

Machines that installed the ptp plugin before the `.gitattributes` fix still have CRLF workflow
scripts in their plugin cache, so Claude Code's named-workflow validator keeps rejecting
`ptp-branch-prep` and `ptp-full-run` with "script contains control characters" — and a declarative
checkout fix cannot repair an already-installed cache. A runtime self-heal repairs the cache in place,
with no re-install.

## What Changes

- Add a new shared skill `skills/ptp-workflow-cache-heal/SKILL.md` documenting one canonical Bash
  detect-and-strip step that removes `\r` from `~/.claude/plugins/cache/ptp/*/workflows/*.js` only when
  a carriage return (`\r`) is present (idempotent; safe when the cache is already LF or absent).
- Wire the heal as the **first action** of `skills/ptp-branch-guard/SKILL.md` (before the
  master-vs-feature-branch check, unconditional, whole-glob) so it runs ahead of the
  `Workflow({ name: 'ptp-branch-prep' })` call and, transitively, ahead of every write-capable command.
- Run the heal (the shared step, invoked by reference) before **both** `Workflow({ name: 'ptp-full-run' })`
  invocations in `skills/ptp-full-run/SKILL.md` — the normal launch and the `resumeFromRunId` resume
  launch — with one-line "run the heal step" instructions at the other launch restatements
  (`skills/ptp-full/SKILL.md`, `commands/full-run.md`, `commands/full.md`) — phrased as an executed
  action, not a passive citation, so it actually runs on the resume / direct-launch path (which is the
  path branch-guard may not have covered that session).

## Context

The companion slice `0018_01_gitattributes-eol-lf` prevents CRLF on **future** checkouts but cannot
touch a cache that is **already** CRLF (`~/.claude/plugins/cache/ptp/<ver>/workflows/*.js`). Those
machines keep failing because Claude Code reads the cached JS into a `script` field and a permission
validator rejects `\r` as a hidden control character.

The defining constraint is that the broken workflow JS cannot heal itself: the CRLF is exactly what
makes the validator reject the file *before any of its code runs*. The heal must therefore live in a
layer that loads regardless of line endings — the plugin's markdown **skills**, which Claude Code loads
as plain text (not as Workflow `script`) and which are not subject to the `\r` validator (per the
root-cause analysis). The heal runs as a Bash step in the agent context immediately before a
`Workflow({ name: ... })` invocation. The named-workflow sites are `skills/ptp-branch-guard/SKILL.md`
(invokes `ptp-branch-prep`) and the `ptp-full-run` launch contract in `skills/ptp-full-run/SKILL.md`
(restated in `skills/ptp-full/SKILL.md`, `commands/full-run.md`, `commands/full.md`).

## Goals

- Before any named ptp workflow is invoked, an already-broken cache is repaired transparently so the
  subsequent `Workflow({ name })` call sees LF-only `script` content and passes the validator.
- The heal is idempotent and a safe no-op when the cache is already LF or absent.
- The strip logic lives in exactly one place (the shared skill) and is referenced — not duplicated —
  at the invocation sites.

## Non-goals

- Does NOT add or change `.gitattributes` (that is `0018_01`).
- Does NOT modify Claude Code or its validator.
- Does NOT heal non-workflow plugin files (skills/agents/commands are markdown, not subject to the
  validator).
- Does NOT edit the workflow JS files themselves (the chicken-and-egg makes that ineffective).

## Alternatives considered

- **Shared self-heal skill referenced at the invocation sites (chosen).** One source of truth for the
  strip command, referenced from branch-guard and the full-run launch. Consistent with ptp's existing
  shared-skill pattern (`ptp-branch-guard`, `ptp-codex-mode`, `ptp-change-selector`,
  `ptp-run-at-model`); no manifest change (skills auto-discovered); tiny blast radius. Low risk,
  reversible (delete the skill + references).
- **Inline the strip command in each invoking skill.** No new file, but duplicates the Bash one-liner
  across 2–5 sites and risks drift. Rejected for maintainability (DRY).
- **Strip inside the workflow JS.** Non-viable: the file never loads because the CRLF is what the
  validator rejects pre-execution — the chicken-and-egg that forces the skill layer. Rejected.

## Design

New shared skill `skills/ptp-workflow-cache-heal/SKILL.md` documents the canonical heal step (run via
the Bash tool — Git Bash on Windows, `bash` elsewhere; the `$'\r'` gate is bash ANSI-C quoting, so the
step requires bash, which is what the Bash tool runs on every platform):

```sh
for f in ~/.claude/plugins/cache/ptp/*/workflows/*.js; do
  [ -f "$f" ] || continue
  if LC_ALL=C grep -q $'\r' "$f"; then
    if command -v perl >/dev/null 2>&1; then
      perl -i -pe 's/\r//g' "$f"
    else
      tmp=$(mktemp "$f.heal.XXXXXX") && tr -d '\r' < "$f" > "$tmp" && mv "$tmp" "$f" || rm -f "$tmp"
    fi
  fi
done
```

- `[ -f "$f" ] || continue` makes an unmatched glob (absent cache) a no-op.
- `grep -q $'\r'` gates the rewrite so files free of `\r` are never touched (idempotent, no mtime churn).
- The rewrite strips **all** `\r` in place. It auto-selects `perl -i -pe 's/\r//g'` when `perl` is
  present and falls back to `tr -d '\r'` (via a temp file) when it is not — so a perl-less environment
  still heals automatically rather than relying on a manual swap. `tr -d '\r'` matches perl's
  remove-all-CR semantics and is portable (unlike `sed -i`, whose `-i` argument and `\r` escape differ
  across GNU/BSD).

Wiring (markdown prose only):
- `ptp-branch-guard` runs the heal **unconditionally as its first action**, before the `master` check,
  over the whole glob (both workflow files in one pass). Because branch-guard is the first
  write-affecting step of every write-capable command — and `/ptp:full-run` and `/ptp:full` run it up
  front before launching their workflow — this single placement heals the cache ahead of essentially
  every named-workflow invocation. The heal is plain Bash in the outer agent context, not a
  `Workflow()` call, so it does not violate the "workflow agents never launch `ptp-branch-prep`" /
  "`Workflow()` cannot nest" rules; a workflow agent reaching the branch-guard no-op path still runs
  the idempotent Bash heal and launches nothing.
- The `ptp-full-run` launch contract references the heal immediately before its workflow launch as a
  defensive cover for the resume / direct-launch path (`resumeFromRunId` in a fresh session where
  branch-guard may not have run). The other launch restatements get a one-line reference so the
  guarantee is explicit at every literal launch site.

## Risks & edge cases

- **Cache absent / fresh machine:** glob unmatched → `[ -f ]` guard → no-op.
- **Already LF (macOS/Linux or post-`0018_01` installs):** `grep -q` finds no `\r` → no rewrite.
- **`perl` unavailable:** unlikely in Git Bash; the command auto-detects (`command -v perl`) and falls
  back to `tr -d '\r'` so it still heals. The grep gate means the rewrite (either branch) only runs when
  a `\r` is present.
- **Multiple cached versions** (`cache/ptp/*/`): glob covers every version dir; stale versions healed
  too. Harmless.
- **Concurrent runs:** the strip is idempotent and convergent (gate + deterministic transform), so the
  file always settles to correct LF-only content — there is **no persistent corruption** regardless of
  interleaving. The `tr` fallback's unique `mktemp` temp + atomic `mv` makes that path fully atomic. The
  `perl -i` path is in-place and has a brief non-atomic window: in the rare case two heals (or a heal and
  the validator) race on the same file mid-rewrite, the worst case is that the immediately-following
  workflow read sees a transient partial file and fails loudly with the original validator error — which
  the very next heal repairs. No state is left permanently corrupted.
- **Read-only cache:** if a rare permission issue blocks the edit, the subsequent workflow still fails
  loudly with the original validator error — no worse than today.

## Impact

- Affected spec capability: `workflow-packaging` (introduced by `0018_01`; this change adds a runtime
  self-heal requirement) — `openspec/changes/0018_02_runtime-crlf-self-heal/specs/workflow-packaging/spec.md`.
  At archive time the deltas merge in story order (`0018_01` creates the capability, `0018_02` adds to
  it).
- Modified files: `skills/ptp-branch-guard/SKILL.md`, `skills/ptp-full-run/SKILL.md`,
  `skills/ptp-full/SKILL.md`, `commands/full-run.md`, `commands/full.md`; added file:
  `skills/ptp-workflow-cache-heal/SKILL.md`.
- Backwards-compatibility: N/A — pre-production tooling. Purely additive guard; no behavior removed.
- Telemetry / docs / migration: none; the heal is the migration (runtime, automatic).

## Success criteria

- `skills/ptp-workflow-cache-heal/SKILL.md` exists and documents the idempotent detect-and-strip step
  (safe when cache LF or absent), including the auto-selected `tr -d '\r'` fallback for perl-less
  environments.
- `skills/ptp-branch-guard/SKILL.md` invokes the heal as its first action, before the branch check,
  over the whole cache glob, and references the shared skill.
- `skills/ptp-full-run/SKILL.md` (and the other launch restatements) run the shared heal step (by
  reference) before `Workflow({ name: 'ptp-full-run' })`.
- Running the heal command against a CRLF fixture removes all `\r`; against an LF fixture it makes no
  change (idempotent); against an absent path it exits cleanly (no error).

## Source

- Brainstorm: `openspec/changes/0018_02_runtime-crlf-self-heal/brainstorm.md`
- Root-cause analysis: `openspec/brainstorm/0017_01_workflow-script-crlf-windows-analysis.md`
- Companion slice: `0018_01_gitattributes-eol-lf` (declarative LF enforcement for future checkouts)
