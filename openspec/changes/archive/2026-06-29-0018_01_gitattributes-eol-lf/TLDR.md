# TLDR — 0018_01_gitattributes-eol-lf

> Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
> design.md / tasks.md / specs for the authoritative detail.

**In one sentence:** Add a repo-root `.gitattributes` that forces LF line endings for
`workflows/*.js` so Windows `core.autocrlf=true` can't inject CRLF and break Claude Code's
named-workflow script validator.

## What changes

- New `.gitattributes` at the repo root with `workflows/*.js text eol=lf` plus a `* text=auto eol=lf`
  default.
- Renormalize tracked files and verify the workflow scripts are LF in the index.
- Prevents the "script contains control characters" error on future Windows installs (already-broken
  caches are handled by the companion slice `0018_02_runtime-crlf-self-heal`).

## Surface area

- **Files:** `.gitattributes` — added — pins workflow scripts to LF on all platforms.
- **Classes / components:** None.
- **Methods / functions:** None.
- **Models / data:** None.
