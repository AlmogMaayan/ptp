# workflow-packaging Specification

## ADDED Requirements

### Requirement: Workflow scripts are delivered with LF line endings on all platforms

The ptp plugin SHALL ensure its executable workflow scripts under `workflows/*.js` are checked out
with LF (`\n`) line endings on every platform, independent of a consumer's `git config core.autocrlf`
or `core.eol` setting. The repository SHALL contain a tracked `.gitattributes` at its root with a rule
that pins `workflows/*.js` to `text eol=lf`, so that Windows consumers using the default
`core.autocrlf=true` do not receive CRLF-converted workflow scripts. This prevents Claude Code's
named-workflow permission validator from rejecting the workflow `script` for containing `\r` control
characters.

#### Scenario: Windows checkout with core.autocrlf=true yields LF workflow scripts

- **WHEN** a consumer with `git config core.autocrlf=true` clones or checks out the ptp repository
  (including a Claude Code plugin install)
- **THEN** the working-tree files `workflows/ptp-branch-prep.js` and `workflows/ptp-full-run.js` are
  written with LF line endings (no CRLF), because `.gitattributes` pins `workflows/*.js` to
  `text eol=lf`

#### Scenario: Workflow .gitattributes rule resolves to eol=lf

- **WHEN** `git check-attr eol -- workflows/ptp-branch-prep.js` is run in a clone of the repository
- **THEN** it reports `eol: lf`

#### Scenario: Tracked workflow scripts are LF in the index

- **WHEN** `git ls-files --eol workflows/ptp-branch-prep.js workflows/ptp-full-run.js` is run
- **THEN** each file reports an index end-of-line of `i/lf`
