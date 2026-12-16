# 0060_01_workspace-root-resolver — brainstorm

## Decision

Make `skills/ptp-workspace/SKILL.md` the sole normative owner of what a ptp workspace root is and how
it is found, and ship `scripts/ptp-resolve-workspace.js` as its derived executable surface. Resolution
walks up from cwd to the nearest directory holding `openspec/`, bounded by the git root; `--workspace
<path>` overrides the walk and is validated; a workspace slug is derived for later slices. The skill,
not a file under `openspec/`, owns the rules because `.gitignore` excludes `/openspec/` — the same
reason `skills/ptp-artifact-contract/SKILL.md` owns the compact contract.
The resolver's cases execute through a new generic pass in `scripts/ptp-skill-behavior-tests.js`, which
`openspec/specs/code-review-skills/spec.md:290` fixes as the repository's one harness, extended only by
adding passes. Nothing else changes: no config merge, no path re-anchoring, no branch or backlog edit.

## Alternatives

- **Find the git root with `git rev-parse --show-toplevel`** — rejected: a subprocess dependency that
  forces fixtures to build real repositories. A `.git` marker walk (directory *or* file) is
  deterministic, dependency-free, and still lands on a worktree root, where `.git` is a file.
- **Have the harness `require()` the resolver as a library** — rejected: it leaves the CLI contract
  (argv, exit code, stderr) unverified, and the CLI is what later slices call; the new pass spawns the
  script the fixture names, keeping the harness content-agnostic
  (`scripts/ptp-skill-behavior-tests.js:945`).
- **Fold resolution into `ptp-change-selector`** — rejected: that skill owns change ids and selector
  grammar, not filesystem layout. A separate skill reproduces its own pattern — every command
  references the skill, none restates its rules (`skills/ptp-change-selector/SKILL.md`).
- **Slug from the workspace directory's basename** — rejected: it collides across nested products and
  gives the git-root workspace a non-empty segment, which would break the unchanged-branch-name
  back-compat that slice `0060_05` depends on.

## Assumptions

- The git root is discovered from cwd, never from the override, so a `--workspace` aimed at another
  repository is rejected rather than silently accepted.
- Outside any git repository the resolver errors rather than walking to the filesystem root; ptp
  already assumes a repo (`ptp-branch-guard`, `ptp-deploy`).
- The slug is empty exactly when the workspace root is the git root; that emptiness is how back-compat
  reaches later slices as "omit the segment".
- The workspace root **path** is identity; the slug is a derived label, so slug collision belongs to
  whichever later slice keys on it.
- Output is one JSON object on stdout with forward-slash absolute paths, matching `normPath`
  (`scripts/ptp-skill-behavior-tests.js:299`).
- `telemetry.root` stays repo-relative — one telemetry store per repo (`scripts/ptp-otel-sink.js:46`).
