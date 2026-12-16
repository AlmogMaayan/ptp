# Brainstorm — 0018_02_runtime-crlf-self-heal

> Autonomous brainstorm (no clarifying questions — assumptions documented inline). Source root-cause
> evidence: `openspec/brainstorm/0017_01_workflow-script-crlf-windows-analysis.md`.

## Context

Slice `0018_01_gitattributes-eol-lf` prevents CRLF from entering the workflow scripts on **future**
checkouts/installs. It does nothing for machines that **already** installed the plugin before the fix:
their plugin cache (`~/.claude/plugins/cache/ptp/<ver>/workflows/*.js`) is still CRLF, so Claude Code's
named-workflow `script` validator keeps rejecting `ptp-branch-prep` and `ptp-full-run` with "script
contains control characters". A re-checkout/re-install would fix it, but we want a self-heal that
repairs the cache in place with no user action.

**The defining constraint:** the broken workflow JS cannot heal itself. The CRLF is exactly what makes
Claude Code's permission validator reject the file *before any of its code runs* — so a strip routine
embedded in `workflows/*.js` would never execute. The heal must live in a layer that loads
**regardless of line endings**: the plugin's markdown **skills**, which Claude Code loads as plain
text (not as Workflow `script`) and therefore are not subject to the `\r` validator (confirmed in the
analysis under "What was not examined"). The heal step must run in the agent's tool context (Bash)
**immediately before** a `Workflow({ name: ... })` invocation.

The two named-workflow invocation sites are:
- `skills/ptp-branch-guard/SKILL.md` (line ~46): `Workflow({ name: 'ptp-branch-prep', ... })` — the
  primary, most-frequent failure, since branch-guard runs first in every write-capable ptp command.
- the `ptp-full-run` launch contract in `skills/ptp-full-run/SKILL.md` (line ~29):
  `Workflow({ name: 'ptp-full-run', args: { stories } })`, also restated at `skills/ptp-full/SKILL.md`,
  `commands/full-run.md`, and `commands/full.md`.

## Goal

Repair an already-broken plugin cache transparently: before any named ptp workflow is invoked, detect
CRLF in `~/.claude/plugins/cache/ptp/*/workflows/*.js` and strip the `\r`, so the subsequent
`Workflow({ name })` call sees an LF-only `script` and passes the validator. Idempotent and safe when
the cache is already LF or absent.

## Approaches considered

### Option A — Shared self-heal skill referenced at the invocation sites (recommended)

Create one shared skill `ptp-workflow-cache-heal` (mirroring the existing single-source shared skills
`ptp-branch-guard`, `ptp-codex-mode`, `ptp-change-selector`, `ptp-run-at-model`). It documents one
canonical Bash detect-and-strip step. Reference it from `ptp-branch-guard` (run unconditionally as the
first action, before the branch check, healing the whole cache glob) and from the `ptp-full-run` launch
contract (defensive, before the workflow launch). DRY: the strip command lives in exactly one file; the
sites reference it.

- Pros: single source of truth, consistent with the established shared-skill pattern, no manifest
  change (skills are auto-discovered), tiny blast radius.
- Cons: one new skill file. Acceptable — it is how ptp already factors shared concerns.

### Option B — Inline the strip command in each invoking skill

Duplicate the Bash one-liner in `ptp-branch-guard` and `ptp-full-run`. Simpler (no new file) but
violates DRY across 2–5 sites and risks drift if the command changes. Rejected for maintainability.

### Option C — Fix inside the workflow JS

Add a `\r`-strip at the top of `workflows/*.js`. **Impossible** — the file never loads (the CRLF is
what the validator rejects pre-execution). This is the chicken-and-egg that forces the skill layer.
Rejected as non-viable.

## Decision (assumptions documented)

Adopt **Option A**: a shared `ptp-workflow-cache-heal` skill plus references at the invocation sites.

Canonical heal command (Bash tool; Git Bash on Windows, /bin/sh elsewhere):

```sh
for f in ~/.claude/plugins/cache/ptp/*/workflows/*.js; do
  [ -f "$f" ] || continue
  if LC_ALL=C grep -q $'\r' "$f"; then perl -i -pe 's/\r//g' "$f"; fi
done
```

- **Assumption 1 (broad net via branch-guard):** The heal in `ptp-branch-guard` runs **unconditionally
  as the first action**, *before* the `master`-vs-feature-branch check, and strips the **whole glob**
  (both workflow files in one pass) — not just `ptp-branch-prep.js`. Because branch-guard is the first
  write-affecting step of every write-capable command (and `/ptp:full-run` and `/ptp:full` run it up
  front before launching their workflow), this single placement heals the cache ahead of essentially
  every named-workflow invocation. The CRLF defect is independent of branch state, so the heal must not
  be gated on being on `master`.
- **Assumption 2 (defensive cover at the full-run site):** Re-running the heal in the `ptp-full-run`
  launch contract is harmless (idempotent) and covers the **resume / direct workflow launch** path
  (`Workflow({ name: 'ptp-full-run', resumeFromRunId })` in a fresh session) where branch-guard may not
  have run that session. The other restatements of the launch (`commands/full-run.md`,
  `commands/full.md`, `skills/ptp-full/SKILL.md`) each get a one-line reference to the shared step so
  the guarantee is explicit at every literal launch site rather than relying on transitive timing.
- **Assumption 3 (command choice):** Use `perl -i -pe 's/\r//g'` for the in-place strip — perl ships
  with Git Bash and is on macOS/Linux. `grep -q $'\r'` gates the edit so files with no CR are never
  rewritten (idempotent, no spurious mtime churn). `[ -f "$f" ] || continue` makes a missing cache (no
  glob match) a safe no-op.
- **Assumption 4 (no nesting violation):** The heal is plain Bash in the **outer skill/agent context**,
  not a `Workflow()` call, so it does not violate the "workflow agents must never launch
  `ptp-branch-prep`" / "`Workflow()` cannot nest" rules. A workflow agent that reaches branch-guard's
  no-op path still runs the (harmless, idempotent) Bash heal but launches no workflow.

## Non-goals

- No `.gitattributes` change (that is `0018_01`).
- No change to Claude Code or its validator.
- No healing of non-workflow plugin files (skills/agents/commands are markdown, not subject to the
  validator).

## Risks & edge cases

- **Cache absent / fresh machine:** glob doesn't expand → `[ -f ]` guard → no-op. Safe.
- **Already LF (macOS/Linux, or post-0018_01 installs):** `grep -q $'\r'` finds nothing → no rewrite.
  Idempotent.
- **`perl` unavailable:** extremely unlikely in Git Bash; document a `sed -i 's/\r$//'` fallback in the
  skill. The gate (`grep -q`) ensures the fallback only runs when needed.
- **Multiple cached versions** (`cache/ptp/*/`): the glob covers every version directory, so stale
  cached versions are healed too. Harmless.
- **Concurrent runs:** a redundant strip is idempotent; worst case two processes both rewrite identical
  LF content. No corruption risk because the gate + deterministic transform are convergent.
- **Permissions:** the cache lives under the user's home; the agent has write access. If a rare
  read-only cache prevents the edit, the subsequent workflow still fails loudly with the original
  validator error — no worse than today.

## Success criteria

- A new shared skill `skills/ptp-workflow-cache-heal/SKILL.md` documents the canonical detect-and-strip
  step (idempotent; safe when cache is LF or absent).
- `ptp-branch-guard` runs the heal unconditionally as its first action (before the branch check),
  healing the whole cache glob, and references the shared skill.
- The `ptp-full-run` launch contract (and the other launch restatements) reference the shared heal step
  before invoking `Workflow({ name: 'ptp-full-run' })`.
- After the heal runs against a CRLF cache, `~/.claude/plugins/cache/ptp/*/workflows/*.js` contain no
  `\r`, and the named workflows pass Claude Code's `script` validator.
