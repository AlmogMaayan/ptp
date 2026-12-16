# Design

## Decisions

**Ownership split.** `ptp-workspace` owns the branch *shape* — `ptp/<workspace-slug>/<leaf>` and its
root-workspace `ptp/<leaf>` form, the workspace segment's derivation and single-segment constraint,
the ref-conflict rule, the workspace binding, and the migration posture — because the slug is its
concept. `ptp-branch-guard` keeps owning *when* the guard runs and *which leaf* the four naming cases
produce, and `ptp-deploy` keeps owning only its own `deploy-fix-<id>` leaf; both reference the shape
instead of restating it. No file states the segment count twice.

**Omit the segment at the root workspace.** The epic requires that a repo whose `openspec/` sits at
the git root behave identically, and branch names are behaviour: today ptp itself cuts
`ptp/0060_01_…`, and prefixing it would make that `ptp/ptp/0060_01_…`. So the segment is inserted only
where `0060_01` returns a non-empty slug — that is, only in a nested workspace, which is the only
place there was ever anything to disambiguate. Back-compat is then free and total: an existing
single-product repo cuts byte-identical names, and there is nothing to migrate.

**Rejected: an unconditional three-segment shape.** Falling the empty slug back to the slugged git
root basename would give one shape, one writer, and no bimodal writers anywhere. It was rejected
because it renames every existing single-product repo's branches, which the epic forbids; and its
strongest argument is weaker than it looks, because `0060_01`'s consumer guidance explicitly invites
omission (`0060_01` § *The workspace slug is derived from the path, which remains the identity*) and
the ref conflict below is reopened either way. Uniformity is worth less than back-compat.

**The guard consumes the invocation's resolved workspace; it does not resolve its own.** `0060_04`
resolves the workspace root once per command invocation and reuses it
(`0060_04` § *Selector resolution and epic allocation scan the resolved workspace*), and the guard now
needs that root twice — to decide whether a segment is inserted, and to pass
`workspace` to prep. So the guard preamble is ordered **after** resolution in every command that runs
both; nothing in this slice re-derives a root of its own.

**The empty slug needs no fallback.** `0060_01` guarantees the slug is empty **exactly** at the git
root and substitutes `ws-<8 hex>` for any non-root path that would otherwise collapse to nothing, so
"empty" is a reliable root test rather than a degenerate case to paper over. The guard therefore
branches on emptiness, and treats *non-root plus empty* — or any slug carrying a `/` — as a resolver
contract violation worth a STOP, not a shape to guess at.

**Slug collisions are this slice's to own.** `0060_01` declines detection and assigns it to "a later
capability that keys on the slug". Only this slice does: `0060_06` keys the board on the workspace
*root path* and on owner-login plus project-number
(`0060_06` design § *Board identity is keyed on the path, so the slug collision is not this slice's*),
and names no slug anywhere in its folder. So the concern lands here, and
leaving it as a stated residual would leave the epic's own motivating failure — one product's work
silently landing on another's branch — undefended. The mechanism is a binding, not a scan: prep
records `branch.<branch>.ptpWorkspace` when it creates a branch and compares it before it switches to
an existing one. That is O(1), needs no enumeration of the repo's workspaces, keys on the *path*
(`0060_01`'s identity) rather than on the derived label, and catches every cause of a shared name, not
only equal slugs. An absent value means unknown and proceeds, which is what keeps every pre-existing
branch working; the prep deliberately does **not** backfill one on such a switch, because a branch it
did not cut carries no evidence of whose it is, and a guessed binding would refuse the rightful owner
later.

**Readers take the final segment.** `ptp-deploy` derives the change id from the branch's last path
segment. `ptp/<slug>/0275_01_x`, `ptp/0275_01_x`, `ptp/<slug>/epic-0275` and `ptp/epic-0275` all parse
with one rule, and a leaf that is a kebab summary or a `deploy-fix-<id>` rather than an id falls
through to the existing changed-paths fallback — which `0060_04` has already made workspace-relative.
The two-segment form is *not* merely legacy here: it is what the root workspace cuts today and will
keep cutting, so no reader may treat it as a shape to be migrated away from.

## Invariants

- A ptp-cut branch has three segments in a nested workspace and two at the root, never more. The
  workspace segment contributes exactly one when the resolver's slug is non-empty and nothing when it
  is empty; if the workspace is non-root and the slug is empty, or any slug contains a `/`, the guard
  STOPs and writes nothing rather than cutting a malformed branch.
- Switching to an already-existing derived branch (`skills/ptp-branch-guard/SKILL.md:116`) is kept.
  Two guarantees restore its safety: workspaces whose slugs differ can no longer derive the same
  name, and where they could — equal slugs — the recorded workspace binding refuses the switch.
- 4a/4b never see another workspace's changes. Paths are still read from
  `git status --porcelain --untracked-files=all` at `git rev-parse --show-toplevel`, still take a
  rename's destination, and are still unquoted — that normalisation is unchanged and must run
  first. Only then is each repo-relative path re-expressed relative to the resolved workspace root,
  and paths outside it are discarded before the `openspec/changes/<id>/` prefix match. A dirty tree
  spanning two workspaces therefore cannot pull a foreign change id into the branch name. At the root
  workspace the re-expression is the identity, so nothing about that repo's naming changes.

## Failure and migration

**The git ref directory/file conflict, both ways.** Git stores every branch as a file under
`refs/heads/`, so a ref and a ref directory cannot occupy one path. Keeping the two-segment root form
makes both directions reachable from ptp's own output, which is strictly worse than the unconditional
shape would have been:

- an existing `ptp/<leaf>` — cut by the root workspace, or before this change — blocks a nested
  workspace whose slug equals that leaf from creating `ptp/<leaf>/<anything>`; and
- an existing `ptp/<slug>/<leaf>` blocks the **root** workspace from creating `ptp/<slug>` whenever a
  root leaf coincides with a nested workspace's slug — a change id, an `epic-XXXX`, or a kebab
  summary that happens to read like a directory name.

`ptp-branch-prep` therefore tests both directions before the stash and before the base checkout:
`git show-ref --verify --quiet refs/heads/<prefix>` for every proper prefix of the target ref, and
`git for-each-ref --count=1 refs/heads/<branch>/` for anything beneath it. Ordering is the point: the
pre-existing script stashes at step 1 and creates the branch at step 4, so discovering the conflict at
step 4 would leave the caller on the base branch with its work in a stash. On a hit the workflow
returns `{ branch, onBranch: false, created: false, stashed: false, error }` naming the conflicting ref
and the remedy — rename the conflicting branch (`git branch -m`) or delete it once merged — and the
guard's existing "proceed only if `onBranch === true`" rule turns that into a STOP that writes nothing.
The workspace-binding read shares that same read-only preflight, so a refusal from either check leaves
the tree and HEAD exactly as they were.

**No automatic migration.** Existing `ptp/*` branches are never renamed, deleted, or re-cut: prep is
a `haiku` plumbing agent forbidden to destroy state, and such a branch may already carry a pushed PR.
Work already in progress is unaffected because the guard no-ops on any feature branch
(`skills/ptp-branch-guard/SKILL.md:84`), whatever its shape, and one rule reads both shapes. In a
single-product repo there is nothing to migrate at all — the names it cuts do not change.
