# Analysis — Workflow permission handler validation error: "script contains control characters"

> Date: 2026-06-29 — read-only diagnostic, not a change.

## Subject

User reports seeing this error frequently when ptp triggers `ptp:ptp-branch-prep`:

```
Workflow(dynamic workflow: ptp:ptp-branch-prep)
Error: The permission handler returned updatedInput for Workflow that failed schema validation: [
  {
    "code": "custom",
    "path": ["script"],
    "message": "script contains control characters that would be hidden in the approval dialog"
  }
]
This is a configuration issue in your canUseTool callback, PermissionRequest hook, or
permission-prompt tool — updatedInput must satisfy the tool's input schema. The tool input
from the model was valid.
```

Question: is this something that should be fixed in ptp?

## Summary / TL;DR

**Yes, this is a ptp bug.** The two workflow JS files (`workflows/ptp-branch-prep.js` and `workflows/ptp-full-run.js`) are stored in git with LF line endings but checked out on Windows with CRLF because the user's git `core.autocrlf=true`. Claude Code's permission system reads the checked-out (CRLF) file when expanding a named workflow into its script content; the `\r` carriage-return characters fail a "hidden control characters" validator. The fix is a `.gitattributes` rule forcing `workflows/*.js eol=lf` so the plugin cache always has LF-only copies regardless of platform.

## What was observed

Calling `Workflow({ name: "ptp:ptp-branch-prep", args: {...} })` fails with a schema validation error. The error occurs because the permission handler returned `updatedInput` with a `script` field that contains control characters (`\r`, 0x0D). **This was reproduced live** during this analysis run — every attempt to invoke `ptp:ptp-branch-prep` fails with the identical error.

Both named workflows in the ptp plugin are affected: `ptp-branch-prep` (56 CRLF pairs) and `ptp-full-run` (103 CRLF pairs).

## Investigation

**Classification:** Bug / failure.

**Hypothesis 1:** The workflow JS files in the plugin cache contain `\r\n` (CRLF) line endings, and Claude Code's permission validator rejects scripts with `\r` control characters.

**Evidence — plugin cache file byte counts:**
```
C:\Users\maaya\.claude\plugins\cache\ptp\ptp\0.1.27\workflows\ptp-branch-prep.js
  CRLF pairs: 56   LF-only: 0   tabs: 0   other ctrl chars: 0
C:\Users\maaya\.claude\plugins\cache\ptp\ptp\0.1.27\workflows\ptp-full-run.js
  CRLF pairs: 103  LF-only: 0
```
Both cached files are entirely CRLF — confirmed.

**Hypothesis 2:** CRLF was introduced at install time by `git core.autocrlf=true`, not committed to the source repo.

**Evidence — git object store vs working tree:**
```
git show HEAD:workflows/ptp-branch-prep.js  →  CRLF=0, LF-only=56
git show HEAD:workflows/ptp-full-run.js     →  CRLF=0, LF-only=103
```
The git object store has LF-only. The working tree has CRLF-only.

**Evidence — git config:**
```
git config core.autocrlf  →  true
git config core.eol       →  (not set)
```
`core.autocrlf=true` is the Windows default and converts LF→CRLF on checkout.

**Hypothesis 3:** No `.gitattributes` override exists to force LF for workflow files.
```
Glob .gitattributes in ptp repo root  →  No files found
```
Confirmed — there is no `.gitattributes` file in the repo.

**Data flow:**
1. ptp plugin is installed/auto-updated via git clone/checkout on Windows.
2. `core.autocrlf=true` converts the LF-only workflow files to CRLF on checkout.
3. `C:\Users\maaya\.claude\plugins\cache\ptp\ptp\0.1.27\workflows\*.js` are now CRLF.
4. When `Workflow({ name: "ptp:ptp-branch-prep" })` is called, Claude Code's permission system resolves the named workflow by reading the cached JS file.
5. The file content (with `\r` characters throughout) becomes the `script` field in `updatedInput`.
6. Claude Code's schema validator checks `script` for hidden control characters.
7. `\r` (0x0D) is a control character. It would be invisible in most text approval dialogs and could mask malicious content — hence the security-motivated check.
8. Validation fails → error is thrown → the workflow never runs.

**Why this matters for ptp specifically:**
- `ptp-branch-prep` is invoked by `ptp-branch-guard`, which is required by every write-capable ptp command (`brainstorm`, `plan`, `apply`, `review-fix`, `full`, `full-run`, etc.) when running from `master`.
- `ptp-full-run` is invoked by `/ptp:full-run` directly.
- On any Windows machine with `core.autocrlf=true` (the default), these two workflows always fail.

**What was not examined:**
- Whether Claude Code's named-workflow loader could strip `\r` before validation (a downstream fix in Claude Code itself — out of scope for ptp).
- Whether other plugin files (skills, agents) are similarly affected (skills are loaded as markdown text, not as Workflow scripts, so they are not subject to this validator).

## Findings / Root cause

**Root cause (high confidence):** The ptp plugin has no `.gitattributes` file. On Windows, `git core.autocrlf=true` converts the LF-only workflow JS files to CRLF on checkout. Claude Code reads these CRLF files when resolving named workflows; its permission-system script validator rejects `\r` (carriage return) as a hidden control character. The error is deterministic and 100% reproducible on this machine.

## Confidence & open questions

**Confidence: High.**

The byte-level evidence is unambiguous: git stores LF, the cache has CRLF, `autocrlf=true` is the active config, and `.gitattributes` is absent.

Open questions:
1. Does Claude Code plan to strip `\r` at its own workflow-loading layer? If it does, ptp would not need to change. But ptp cannot rely on that.
2. Are there other ptp-distributed files (future workflow scripts) that would need the same protection?

## Implications / options

The bug blocks all write-capable ptp commands on Windows when invoked from `master`, because `ptp-branch-prep` is the mechanism that cuts the feature branch. Users on macOS/Linux (where `autocrlf` is typically `false` or `input`) are not affected.

**Option A — Add `.gitattributes` (recommended):**
Create `ptp/.gitattributes` with:
```
workflows/*.js  text  eol=lf
```
This forces git to checkout workflow files with LF on all platforms, overriding `core.autocrlf`. It is the canonical cross-platform fix for this class of problem and requires no changes to Claude Code. Users will need to re-checkout (or re-clone) their plugin cache after the fix is released — or can manually strip `\r` from the cached files.

**Option B — Strip `\r` in the workflow JS source files before committing:**
The source already has LF (it is git that introduces CRLF). Option A is the correct layer for this; Option B is not meaningful here.

**Option C — Normalize line endings in a build/publish step:**
If the ptp plugin has a build pipeline that copies files to the cache, a `dos2unix` / `sed -i 's/\r//'` pass could normalize the cached files. Inspection of the repo shows no such pipeline is present.

**Scope note:** The error message itself ("configuration issue in your canUseTool callback…") is misleading for this cause — it implies a user hook misconfiguration rather than a file encoding issue. This is accurate from Claude Code's perspective (the `updatedInput` failed) but unhelpful as a diagnosis hint. ptp cannot change Claude Code's error messages, but a known-issue note in the ptp README or troubleshooting skill would help Windows users.

## Recommended next step

`/ptp:plan 0017_01_workflow-script-crlf-windows` — plan a change that adds `.gitattributes` to enforce `eol=lf` for all `workflows/*.js` files. The change is small (one file, one line) but should also consider whether any other ptp-distributed file types (future workflow scripts) need the same protection.
