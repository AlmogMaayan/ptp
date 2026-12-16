# Brainstorm — 0018_01_gitattributes-eol-lf

> Autonomous brainstorm (no clarifying questions — assumptions documented inline). Source root-cause
> evidence: `openspec/brainstorm/0017_01_workflow-script-crlf-windows-analysis.md`.

## Context

The ptp plugin ships executable workflow scripts at `workflows/ptp-branch-prep.js` and
`workflows/ptp-full-run.js`. They are stored in the git object store with LF-only line endings
(`git show HEAD:workflows/ptp-branch-prep.js` → 56 LF, 0 CRLF; `ptp-full-run.js` → 103 LF, 0 CRLF).
On Windows the default `git config core.autocrlf=true` converts LF→CRLF on checkout, so the installed
plugin cache (`~/.claude/plugins/cache/ptp/<ver>/workflows/*.js`) ends up entirely CRLF. When Claude
Code resolves a *named* workflow (`Workflow({ name: 'ptp:ptp-branch-prep' })`), it reads the cached
file into a `script` field and a permission-system validator rejects `\r` (0x0D) as a "control
character that would be hidden in the approval dialog". Result: both named ptp workflows fail
deterministically on any Windows machine with the default `autocrlf`. There is currently **no
`.gitattributes`** file in the repo (`Glob .gitattributes` → none), so nothing overrides
`core.autocrlf`.

This slice is the **prevention** half of the fix: stop CRLF from ever entering the workflow files on
checkout/install. The **remediation** half (healing caches already broken on installed machines) is a
separate, independently-shippable slice, `0018_02_runtime-crlf-self-heal`.

## Goal

Add a repo-root `.gitattributes` that forces LF on the workflow scripts regardless of a consumer's
`core.autocrlf`, and renormalize the already-tracked files so the index is provably LF. After this
ships, every fresh clone/checkout/plugin-install on Windows gets LF workflow scripts and the
"control characters" error never arises for new installs.

## Approaches considered

### Option A — Targeted `eol=lf` rule for workflow scripts (recommended)

`.gitattributes` with `workflows/*.js text eol=lf`. The `text` attribute marks the files as text (so
git manages their EOL), and `eol=lf` pins the working-tree EOL to LF on checkout for **all**
platforms, overriding `core.autocrlf`. This is the canonical, documented git mechanism for exactly
this class of bug. Smallest possible blast radius — affects only the files that actually feed the
workflow `script` validator.

- Tradeoff: does not normalize the rest of the repo. That is acceptable — only `workflows/*.js` are
  loaded as Workflow `script` content and subject to the validator; skills/agents are markdown loaded
  as text and are not affected (per analysis "What was not examined").

### Option B — Broad repo normalization (`* text=auto eol=lf`)

Pin every text file in the repo to LF. Heavier blast radius: would renormalize many files in one
commit, creating noise and potential churn for contributors on Windows editors expecting CRLF. The
bug only concerns workflow scripts, so this over-reaches. Rejected as the primary mechanism, but a
**defensive default** line is worth including (see decision).

### Option C — Build/publish normalization step (dos2unix in a pipeline)

The analysis confirms ptp has no build/copy pipeline that produces the cache; the cache is a direct
git checkout. There is nothing to hook a normalization step into, so this is not viable.

## Decision (assumptions documented)

Adopt **Option A** as the load-bearing rule, plus a conservative default line:

```
# Force LF for executable workflow scripts so Windows core.autocrlf=true cannot
# inject CRLF, which breaks Claude Code's named-workflow script validator.
workflows/*.js text eol=lf

# Default: let git normalize text in the repo to LF in the index.
* text=auto eol=lf
```

- **Assumption 1:** Including `* text=auto eol=lf` is desirable as a forward-looking default so any
  future workflow script (or other shipped text asset) is also LF-safe without a new rule. The
  specific `workflows/*.js` line is kept explicit so the intent is self-documenting and robust even
  if the wildcard line is ever edited. If the broad line proves too noisy it can be narrowed later;
  for a single-maintainer plugin repo the renormalization cost is negligible.
- **Assumption 2:** "Renormalize existing tracked files" means running `git add --renormalize .` so
  the index reflects the new attributes. Since the object store is *already* LF, this is expected to
  be a no-op for the workflow files (nothing to re-stage) — the value is **verifying** that, not
  changing bytes. The task therefore checks `git ls-files --eol workflows/*.js` shows `i/lf` and that
  no CRLF re-enters.
- **Assumption 3:** Out of scope — touching the already-broken installed plugin caches. Those are
  fixed by `0018_02`. This slice changes only the source repo so future checkouts are correct.

## Non-goals

- No runtime code, no cache mutation, no Claude Code changes.
- Not fixing already-installed broken caches (that is `0018_02`).

## Risks

- A broad `* text=auto eol=lf` could, in principle, renormalize unrelated files. Mitigation: the
  object store is already LF for the files that matter; verify `git status` after `--renormalize` and
  keep the diff to `.gitattributes` (plus any genuinely-CRLF file that *should* be LF). For a plugin
  repo authored on this machine, no churn is expected.
- Consumers who already cloned before this fix still have CRLF caches — explicitly handled by
  `0018_02`, not a regression of this slice.

## Success criteria

- `.gitattributes` exists at repo root with the `workflows/*.js text eol=lf` rule.
- `git ls-files --eol workflows/ptp-branch-prep.js workflows/ptp-full-run.js` reports `i/lf`
  (and `w/lf` on a fresh checkout) — i.e. a Windows checkout with `core.autocrlf=true` now yields LF.
- No unintended file churn introduced by renormalization beyond confirmed-correct EOL fixes.
