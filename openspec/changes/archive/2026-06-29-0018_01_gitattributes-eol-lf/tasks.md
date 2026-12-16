# Tasks — 0018_01_gitattributes-eol-lf

## 1. Add the `.gitattributes` file

- [x] 1.1 Create `/.gitattributes` at the repo root with these lines (LF-terminated):
  ```
  # Force LF for executable workflow scripts so Windows core.autocrlf=true cannot
  # inject CRLF, which breaks Claude Code's named-workflow script validator.
  workflows/*.js text eol=lf

  # Default: normalize text in the repo to LF in the index.
  * text=auto eol=lf
  ```

## 2. Apply the attributes to tracked files

- [x] 2.1 Run `git add --renormalize .` from the repo root.
- [x] 2.2 Run `git status` and confirm the staged diff is limited to `.gitattributes` plus only
  confirmed-correct EOL fixes (the `workflows/*.js` files are already LF in the object store, so they
  should NOT appear). If any unexpected file is renormalized, inspect it before proceeding.

## 3. Verify the rule resolves and the index is LF

- [x] 3.1 Run `git check-attr eol -- workflows/ptp-branch-prep.js workflows/ptp-full-run.js` and
  confirm each reports `eol: lf`.
- [x] 3.2 Run `git ls-files --eol workflows/ptp-branch-prep.js workflows/ptp-full-run.js` and confirm
  each reports `i/lf` (index LF). On a fresh checkout the working-tree column should also be `w/lf`.

## 4. Verification (maps to proposal Success criteria)

- [x] 4.1 Confirm `.gitattributes` exists at repo root and contains `workflows/*.js text eol=lf`.
- [x] 4.2 Confirm `git check-attr eol` reports `lf` and `git ls-files --eol` reports `i/lf` for both
  workflow scripts (per tasks 3.1–3.2).
- [x] 4.3 Confirm `git status` shows no unintended file churn beyond `.gitattributes` and
  confirmed-correct EOL normalization.
