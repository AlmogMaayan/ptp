# Design — 0018_01_gitattributes-eol-lf

## Summary

A single tracked `.gitattributes` at the repo root pins `workflows/*.js` to LF on checkout across all
platforms, defeating the Windows `core.autocrlf=true` LF→CRLF conversion that breaks Claude Code's
named-workflow `script` validator. Mechanical, declarative, no runtime surface.

## Why git attributes (not core.eol / per-user config)

`core.autocrlf` and `core.eol` are *consumer-side* git settings — ptp cannot control them on a user's
machine. `.gitattributes` is committed to the repo and travels with every clone/checkout, so it is the
only mechanism that lets the plugin author guarantee EOL behavior on the consumer's checkout. The
`text` attribute marks the path as text (git manages EOL); `eol=lf` additionally forces the working
tree to LF, taking precedence over `core.autocrlf` and `core.eol`.

## File

`/.gitattributes` (repo root):

```
# Force LF for executable workflow scripts so Windows core.autocrlf=true cannot
# inject CRLF, which breaks Claude Code's named-workflow script validator.
workflows/*.js text eol=lf

# Default: normalize text in the repo to LF in the index.
* text=auto eol=lf
```

Ordering note: when multiple patterns match a path, git applies the **last** matching line per
attribute (precedence is by line order, not pattern specificity). Here `* text=auto eol=lf` is last,
so `workflows/*.js` resolve to `text=auto eol=lf` — the wildcard's `text=auto` overrides the explicit
line's `text`. This is harmless because **both** lines set `eol=lf`, so the working tree is LF
regardless of order. Keeping the explicit `workflows/*.js eol=lf` rule makes the LF intent for the
workflow scripts self-documenting and robust to future edits of the wildcard line.

## Data flow (fixed)

1. Consumer clones / Claude Code installs the ptp plugin (git checkout).
2. Git reads `.gitattributes`; `workflows/*.js` resolve to `text=auto eol=lf` (see Ordering note — the
   wildcard's `text=auto` wins for `text`, and `eol=lf` is set by both lines).
3. Working-tree (and plugin cache) `workflows/*.js` are written with LF regardless of `core.autocrlf`.
4. Claude Code resolves a named workflow → reads LF-only file → `script` field has no `\r` → validator
   passes → workflow runs.

## Renormalization

`git add --renormalize .` re-applies the (new) attributes to all tracked files. The workflow files are
already LF in the object store, so this is expected to stage no change for them; the step exists to
*verify* the index is consistent and to catch any stray CRLF-tracked file. Verification commands:

- `git check-attr eol -- workflows/ptp-branch-prep.js` → `eol: lf`
- `git ls-files --eol workflows/ptp-branch-prep.js workflows/ptp-full-run.js` → `i/lf` (index LF)

## Rollback

Delete `.gitattributes` (or the offending line) and `git add --renormalize .` again. Fully reversible;
no data migration, no runtime state.

## Testing approach

This is a git-configuration change with no executable unit under test. Verification is via git
plumbing commands (`check-attr`, `ls-files --eol`) asserting LF for the workflow files, plus a
`git status` inspection confirming no unintended churn. A reviewer on Windows can additionally
re-checkout and confirm the working-tree files are LF.
