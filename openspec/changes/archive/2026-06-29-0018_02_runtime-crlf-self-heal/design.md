# Design — 0018_02_runtime-crlf-self-heal

## Summary

A runtime self-heal that strips CRLF from the cached ptp workflow scripts before any named workflow is
invoked, repairing caches that were already broken on installs predating the `.gitattributes` fix. The
heal lives in the markdown skill layer (which loads regardless of line endings) because the broken
workflow JS cannot heal itself.

## The chicken-and-egg (why the skill layer)

Claude Code resolves a *named* workflow by reading the cached `workflows/*.js` into a `script` field
and running a permission-system validator. CRLF (`\r`) in that content is rejected as a hidden control
character **before any of the workflow's own code executes**. So a `\r`-strip placed inside the
workflow JS would never run. Skills, by contrast, are loaded as plain markdown text and are not passed
through the `script` validator (confirmed in the root-cause analysis), so a skill-documented Bash step
*does* run — in the agent's tool context, immediately before the `Workflow({ name })` call. That is the
only layer where the heal can live.

## Components

### New: `skills/ptp-workflow-cache-heal/SKILL.md`

Single source of truth for the heal. Documents the canonical command and contract:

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

It requires bash (the `$'\r'` gate is bash ANSI-C quoting), which is what the Claude Code Bash tool runs
on every platform (Git Bash on Windows, bash on macOS/Linux).

Contract documented in the skill:
- **Idempotent** — the `grep -q $'\r'` gate means files free of `\r` are never rewritten (no mtime churn).
- **Safe when absent** — `[ -f "$f" ] || continue` turns an unmatched glob into a no-op.
- **Whole-glob** — heals every cached version (`cache/ptp/*/`) and both workflow files in one pass.
- **Auto-selected fallback** — the rewrite uses `perl -i -pe 's/\r//g'` when `perl` is present and
  automatically falls back to `tr -d '\r'` (via a **unique** same-dir `mktemp` temp, then an atomic `mv`,
  with `rm -f` cleanup on failure) when it is not, so a perl-less environment still heals without a manual
  swap and concurrent fallbacks cannot collide on a shared temp. `tr -d '\r'` matches perl's
  remove-all-CR semantics and is portable; `sed -i 's/\r$//'` is deliberately avoided because `-i` and
  the `\r` escape differ across GNU/BSD `sed`.
- **Not a Workflow call** — it is plain Bash in the outer agent context, so it never nests a
  `Workflow()` and never launches `ptp-branch-prep`.

### Modified: `skills/ptp-branch-guard/SKILL.md`

Add the heal as the **first action** of the guard — before the `git rev-parse --abbrev-ref HEAD`
master check, unconditional. Rationale: the CRLF defect is independent of branch state, and
branch-guard is the first write-affecting step of every write-capable command, so healing here is the
broad net. A workflow agent that reaches the no-op branch path still runs the (harmless, idempotent)
Bash heal and launches no workflow — consistent with the guard's existing "agents only ever no-op"
rule. Reference the shared `ptp-workflow-cache-heal` skill rather than inlining the command.

### Modified: `ptp-full-run` launch sites

Run the heal (by reference to the shared skill) immediately before **both** `Workflow({ name:
'ptp-full-run' })` invocations in `skills/ptp-full-run/SKILL.md` — the normal launch (the command→workflow
handoff, ~L29) **and** the `resumeFromRunId` resume launch in the *Resume* section (~L68) — and one-line
references at the literal restatements in `skills/ptp-full/SKILL.md`, `commands/full-run.md`, and
`commands/full.md`. The resume launch is the *primary* reason this launch-site heal exists: it is the
defensive cover for the resume / direct-launch path (`resumeFromRunId` in a fresh session) where
branch-guard may not have run that session, so the heal must precede it as well as the normal launch.
Idempotent, so double-healing (guard + launch) is harmless.

## Data flow (fixed)

1. User runs a write-capable ptp command (or `/ptp:full-run`).
2. Branch-guard's first action runs the Bash heal → CRLF stripped from all cached workflow scripts.
3. Branch-guard's `Workflow({ name: 'ptp-branch-prep' })` (or `/ptp:full-run`'s
   `Workflow({ name: 'ptp-full-run' })`) reads the now-LF cache → `script` has no `\r` → validator
   passes → workflow runs.

## Coverage argument

`/ptp:full-run` and `/ptp:full` both run the branch-guard preamble up front before launching their
workflow (per the `ptp-full-run` hard rules), so the broad-net heal in branch-guard already repairs
`ptp-full-run.js` before those launches. The explicit reference at the full-run launch sites makes the
guarantee robust for the resume / direct-`Workflow` path and self-documenting, at the cost of one
idempotent re-run.

## Testing approach

Markdown/skill-prose change — no executable unit ships. Verification:
- **Text present:** assert the heal command and contract exist in
  `skills/ptp-workflow-cache-heal/SKILL.md`, and that branch-guard + the full-run sites reference it.
- **Command behavior** (run against fixtures, not the real cache):
  - CRLF fixture → after the command, `! LC_ALL=C grep -q $'\r' "$f"` succeeds (all CR stripped). Use
    the `grep -q` exit status, not `grep -c` (which prints `0` but exits `1` on no match).
  - LF fixture → byte-identical before/after (idempotent; compare a portable checksum such as
    `cksum` — `sha1sum` is absent on macOS — or rely on the grep gate, which never reaches the rewrite).
  - Absent path → command exits `0` with no output and no error.

## Rollback

Delete `skills/ptp-workflow-cache-heal/SKILL.md` and remove the references from branch-guard and the
full-run launch sites. No data migration, no runtime state; fully reversible.
