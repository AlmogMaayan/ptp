# workflow-packaging delta — the vendored OpenSpec skill copies are generated

## ADDED Requirements

### Requirement: The vendored OpenSpec skill copies are generated from one source

The ptp plugin SHALL maintain exactly one editable copy of each OpenSpec skill, under
`skills/openspec-*/`. The vendored copies under `.claude/skills/openspec-*/` and
`.codex/skills/openspec-*/` SHALL be generated from that source and SHALL NOT be hand-edited. Those
two roots are gitignored working-tree artifacts rather than committed files, so a freshly cloned tree
legitimately has no copies at all until the generator has been run once.

The repository SHALL contain a dependency-free Node generator at `scripts/sync-openspec-skills.js`
that resolves the repository root from its own location (so it behaves identically from any working
directory) and that:

- treats every directory under `skills/` whose name begins with `openspec-` as a source skill and
  copies its contents recursively into both target roots;
- normalizes line endings to LF for both the written content and the comparison, so a working tree in
  which the source is CRLF and the copies are LF does not register as a difference;
- writes only into the two target roots and never modifies the source;
- prunes a file that exists in a target but not in its source, so a removed source file cannot linger
  as a stale distributed skill;
- prunes an entire `openspec-*` directory that exists in a target root with no counterpart under
  `skills/`, so a skill deleted or renamed at the source cannot survive in the targets — the per-skill
  pass alone would never visit such a directory;
- supports a `--check` mode that writes nothing, reports each difference as drift, missing, or extra,
  and exits non-zero when any difference is found;
- exits `0` on success or a clean check, `1` on drift found in `--check`, and `2` on a usage or I/O
  error;
- emits a per-file line and a one-line summary in both modes.

Because `scripts/*.js` is already pinned to `text eol=lf` by the repository's `.gitattributes`, the
generator itself SHALL be delivered with LF line endings on every platform under the existing bundled-
helper-script protection.

#### Scenario: A generated tree passes the drift check

- **WHEN** `node scripts/sync-openspec-skills.js --check` runs on a tree whose vendored copies have
  been generated and match their sources, on a checkout where the source files carry CRLF line endings
  and the copies carry LF
- **THEN** it reports every file as up to date, writes nothing, and exits 0

#### Scenario: A fresh clone reports the copies missing until they are generated

- **WHEN** `node scripts/sync-openspec-skills.js --check` runs on a freshly cloned tree, in which the
  gitignored `.claude/skills/` and `.codex/skills/` roots do not yet exist
- **THEN** it reports every expected copy as missing and exits non-zero rather than erroring, and a
  single write run creates both roots so that a re-run of `--check` exits 0

#### Scenario: A hand-edited copy is detected and repaired

- **WHEN** a line is added by hand to `.codex/skills/openspec-explore/SKILL.md` and
  `node scripts/sync-openspec-skills.js --check` runs
- **THEN** the check names that file as drifted and exits non-zero; **WHEN**
  `node scripts/sync-openspec-skills.js` is then run, that copy is rewritten from
  `skills/openspec-explore/SKILL.md`, the source file is unchanged, and a re-run of `--check` exits 0

#### Scenario: A removed source file is pruned from the copies

- **WHEN** a file that exists under a target skill directory has no counterpart under its source skill
  directory
- **THEN** `--check` reports it as extra and exits non-zero, and a write run deletes it from the
  target

#### Scenario: A target skill directory with no source is pruned whole

- **WHEN** a target root contains an `openspec-*` directory that has no counterpart under `skills/`
- **THEN** `--check` reports its contents as extra and exits non-zero, and a write run removes the
  directory itself rather than leaving an empty shell behind
