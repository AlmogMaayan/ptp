# Proposal — 0018_01_gitattributes-eol-lf

## Why

On Windows the default `git config core.autocrlf=true` rewrites the LF-only ptp workflow scripts to
CRLF on checkout, and Claude Code's named-workflow permission validator then rejects the `\r`
characters as hidden control characters — breaking `ptp-branch-prep` and `ptp-full-run` on every
default Windows install. The repo has no `.gitattributes` to prevent this.

## What Changes

- Add a repo-root `.gitattributes` with `workflows/*.js text eol=lf` so workflow scripts are checked
  out LF on all platforms regardless of `core.autocrlf`.
- Add a conservative `* text=auto eol=lf` default so future shipped text assets are LF-safe too.
- Renormalize tracked files (`git add --renormalize .`) and verify `git ls-files --eol workflows/*.js`
  reports `i/lf`.

## Context

The ptp plugin ships executable workflow scripts at `workflows/ptp-branch-prep.js` and
`workflows/ptp-full-run.js`. They are stored in the git object store as LF-only, but there is no
`.gitattributes` in the repo (confirmed absent in the root-cause analysis), so a consumer's
`core.autocrlf` governs their working-tree EOL. On Windows that default is `true`, converting LF→CRLF
on checkout; the installed plugin cache (`~/.claude/plugins/cache/ptp/<ver>/workflows/*.js`) is then
entirely CRLF. When Claude Code resolves a *named* workflow it reads that cached file into a `script`
field and a permission-system validator rejects `\r` (0x0D), so both named ptp workflows fail
deterministically on default Windows installs.

This slice is the **prevention** half — stop CRLF from entering the workflow files at the source. The
**remediation** half (healing caches already broken on installed machines) is the companion slice
`0018_02_runtime-crlf-self-heal`. Full byte-level evidence is in
`openspec/brainstorm/0017_01_workflow-script-crlf-windows-analysis.md`.

## Goals

- A fresh clone/checkout/plugin-install on Windows (with `core.autocrlf=true`) yields LF-only
  `workflows/*.js`.
- The fix is declarative (a tracked `.gitattributes`) and requires no runtime behavior change.
- The tracked workflow files are provably LF in the index (`git ls-files --eol` → `i/lf`).

## Non-goals

- Does NOT mutate or heal already-installed broken plugin caches — that is `0018_02`.
- Does NOT add or change any runtime code, skill behavior, or workflow logic.
- Does NOT change Claude Code or its validator.
- Does NOT broadly rewrite repository file contents beyond confirmed-correct EOL normalization.

## Alternatives considered

- **Targeted `workflows/*.js text eol=lf` only (chosen, core rule).** Smallest blast radius; pins EOL
  for exactly the files that feed the Workflow `script` validator. Low risk, low effort, fully
  reversible (delete one line). Won because it directly and minimally fixes the documented cause.
- **Broad `* text=auto eol=lf` as the sole mechanism.** Pins every text file to LF. Heavier blast
  radius and possible one-time churn for contributors. Rejected as the *sole* mechanism but adopted as
  a forward-looking *default* line beneath the explicit workflow rule, so future workflow scripts are
  covered without a new rule. The explicit `workflows/*.js` line is retained for self-documenting
  intent and robustness.
- **Build/publish normalization (dos2unix step).** The analysis confirms ptp has no build/copy
  pipeline producing the cache — the cache is a direct git checkout — so there is nothing to hook into.
  Not viable.

## Design

Create `/.gitattributes` at the repo root:

```
# Force LF for executable workflow scripts so Windows core.autocrlf=true cannot
# inject CRLF, which breaks Claude Code's named-workflow script validator.
workflows/*.js text eol=lf

# Default: normalize text in the repo to LF in the index.
* text=auto eol=lf
```

The `text` attribute hands EOL management to git; `eol=lf` forces an LF working-tree checkout on every
platform, overriding `core.autocrlf`. After adding the file, run `git add --renormalize .` so the
index reflects the attributes. Because the object store is *already* LF for the workflow files, this
is expected to be a no-op for them — its purpose is verification, confirmed via
`git ls-files --eol workflows/ptp-branch-prep.js workflows/ptp-full-run.js` reporting `i/lf`.

## Risks & edge cases

- **Broad default line renormalizes unrelated files.** Mitigation: run `git add --renormalize .` and
  inspect `git status`; the workflow files are already LF so no byte change is expected there, and any
  other file flagged should legitimately be LF. For a single-maintainer plugin repo authored on this
  machine, no churn is expected.
- **Already-cloned consumers still have CRLF caches.** Not a regression of this slice — explicitly
  handled by `0018_02`.
- **CRLF sneaking back in future.** The explicit `workflows/*.js` rule plus the `text=auto` default
  keep new workflow scripts LF-safe automatically.

## Impact

- Affected spec capability: new `workflow-packaging` capability (added by this change) —
  `openspec/changes/0018_01_gitattributes-eol-lf/specs/workflow-packaging/spec.md`.
- Backwards-compatibility: N/A — pre-production tooling; no consumer contract broken. Existing broken
  caches are remediated by `0018_02`.
- Telemetry / docs / migration: none. New installs are correct automatically; no migration step for
  this slice.

## Success criteria

- `.gitattributes` exists at repo root containing `workflows/*.js text eol=lf`.
- `git ls-files --eol workflows/ptp-branch-prep.js workflows/ptp-full-run.js` reports `i/lf` for both.
- `git check-attr eol -- workflows/ptp-branch-prep.js` reports `eol: lf`.
- No unintended file churn beyond confirmed-correct EOL normalization (verified via `git status`).

## Source

- Brainstorm: `openspec/changes/0018_01_gitattributes-eol-lf/brainstorm.md`
- Root-cause analysis: `openspec/brainstorm/0017_01_workflow-script-crlf-windows-analysis.md`
- Companion slice: `0018_02_runtime-crlf-self-heal` (runtime self-heal for already-broken caches)
