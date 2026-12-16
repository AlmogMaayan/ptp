# workspace — spec delta

## ADDED Requirements

### Requirement: Branch names carry a workspace segment outside the root workspace

Every branch ptp cuts SHALL be named `ptp/<workspace-slug>/<leaf>` when the resolved workspace is not
the git-root workspace and `ptp/<leaf>` when it is, where `<leaf>` is the single segment the cutting
step derives: one of `ptp-branch-guard`'s naming cases (`<change-id>`, `epic-XXXX`, or a ≤5-kebab-word
summary), or `deploy-fix-<id>` for the deploy-failure fix branch `ptp-deploy` cuts. The
`ptp-workspace` skill SHALL own this shape; `ptp-branch-guard` and `ptp-deploy` SHALL own only their
own leaf and SHALL reference the shape rather than restate it. The leaf SHALL be a single lowercase
path segment containing no `/`, so a branch name carries three segments in a nested workspace and two
at the root, and never more.

The workspace segment SHALL be the slug the `workspace` capability derives for the resolved
workspace, inserted whenever that slug is non-empty and **omitted** whenever it is empty. That
capability makes the slug empty **exactly** at the git-root workspace and guarantees a non-empty
single `[a-z0-9-]` segment everywhere else, so omission is exactly the root case and needs no
fallback: a repository whose only `openspec/` sits at the git root keeps cutting the same two-segment
names it cuts today, byte for byte, with nothing to migrate. If the resolved workspace is **not** the
root workspace and its slug is empty, or a resolved slug contains a `/`, the guard SHALL STOP and
write nothing rather than cut a differently-shaped branch — that combination violates the resolver's
own contract and is not a shape to guess at. Every other requirement naming this shape SHALL NOT
restate its derivation.

The workspace SHALL already be resolved when the guard runs: the invocation resolves its workspace
root **once** and the guard SHALL consume that resolution rather than deriving its own, so the guard
preamble SHALL be ordered after it in every command that runs both.

Because the segment distinguishes workspaces whose slugs differ, the prep workflow SHALL keep
switching to an already-existing derived branch rather than failing; the residual case of two
workspaces whose slugs are equal is owned by the workspace-binding requirement below.

#### Scenario: Branch name for a known change id

- **WHEN** the guard fires for change `0275_01_checkout-retry` in the workspace slugged `storefront`
- **THEN** it derives `ptp/storefront/0275_01_checkout-retry` and passes it to `ptp-branch-prep`

#### Scenario: Two workspaces allocating the same change id do not collide

- **WHEN** workspaces slugged `storefront` and `warehouse` in one repo each allocate `0275_01_x`
- **THEN** they derive `ptp/storefront/0275_01_x` and `ptp/warehouse/0275_01_x`, and the
  switch-to-an-existing-branch behaviour can never land one workspace's work on the other's branch

#### Scenario: A repo whose openspec sits at the git root keeps today's branch names

- **WHEN** the guard fires for change `0275_01_checkout-retry` in a repository whose only `openspec/`
  sits at the git root
- **THEN** the derived slug is empty, no workspace segment is inserted, and the branch is
  `ptp/0275_01_checkout-retry` — identical to the name that repository cut before this change

#### Scenario: A missing or malformed segment outside the root stops rather than cutting a branch

- **WHEN** the resolved workspace is not the git-root workspace and its slug is empty, or a resolved
  slug contains a `/`
- **THEN** the guard STOPs, writes no file, and launches no prep workflow

### Requirement: Dirty-tree branch naming matches change folders relative to the workspace root

`ptp-branch-guard`'s naming case 4 SHALL evaluate the `openspec/changes/<change-id>/` prefix match
of sub-rules 4a and 4b against paths expressed **relative to the resolved workspace root**, when it
derives a leaf from the dirty tree. The existing normalisation SHALL run first
and SHALL be unchanged: paths are read from `git status --porcelain --untracked-files=all` run at the
repo top level (`git rev-parse --show-toplevel`), a rename entry contributes its destination, and
paths git wrapped in `"…"` are unquoted. Each resulting repo-relative path SHALL then be re-expressed
relative to the resolved workspace root, and any path outside that workspace SHALL be discarded
before the prefix match, so changes in another workspace never contribute a change id or an epic
number to the leaf. At the git-root workspace that re-expression is the identity and no path is ever
outside it, so the match is exactly today's.

#### Scenario: 4a matches inside a nested workspace

- **WHEN** the only changed paths are under `apps/storefront/openspec/changes/0275_01_x/` and the
  resolved workspace root is `apps/storefront`
- **THEN** 4a fires on the workspace-relative prefix `openspec/changes/0275_01_x/` and the branch is
  `ptp/storefront/0275_01_x`

#### Scenario: Another workspace's changes are excluded

- **WHEN** the dirty tree touches `apps/storefront/openspec/changes/0275_01_x/` and
  `apps/warehouse/openspec/changes/0311_01_y/`, and the resolved workspace is `apps/storefront`
- **THEN** only the `apps/storefront` path is considered, 4a fires on it, and `0311_01_y` never
  reaches the branch name

### Requirement: Branch prep refuses a git ref directory/file conflict before touching the tree

`ptp-branch-prep` SHALL refuse a git ref directory/file conflict in **either** direction before it
stashes or checks out anything. Git stores every branch as a file under `refs/heads/`, so a ref and a
ref *directory* cannot share a path: an existing branch `ptp/<slug>` blocks creation of
`ptp/<slug>/<leaf>`, and an existing branch `ptp/<slug>/<leaf>` blocks creation of `ptp/<slug>`. Both
directions are reachable, because the root workspace still cuts two-segment names: a root-workspace
leaf that happens to equal a nested workspace's slug — a change id, an `epic-XXXX`, or a kebab summary
— collides with that workspace's branch directory, and a root-cut or pre-change `ptp/<leaf>` collides
with a workspace whose slug equals that leaf.

Before its stash step and before the base checkout — ahead of any action that touches the working tree
or HEAD — `ptp-branch-prep` SHALL test both directions: every proper prefix of the target ref with
`git show-ref --verify --quiet refs/heads/<prefix>`, and the existence of any ref beneath the target
with `git for-each-ref --count=1 refs/heads/<branch>/`. On a hit in either direction it SHALL return
`{ branch, onBranch: false, created: false, stashed: false, error }` whose `error` names the
conflicting ref and the remedy (rename the conflicting branch with `git branch -m`, or delete it once
merged), and it SHALL have stashed nothing, switched nothing, and created nothing. The guard's
existing "proceed only if `onBranch === true`" rule SHALL turn that return into a STOP that writes no
file.

#### Scenario: Legacy branch occupies the slug ref

- **WHEN** the target branch is `ptp/storefront/0275_01_x` and a branch named `ptp/storefront`
  already exists
- **THEN** the prep returns `onBranch: false` with an `error` naming `refs/heads/ptp/storefront` and
  the rename-or-delete remedy, having left the working tree and HEAD untouched, and the caller STOPs

#### Scenario: A root-workspace leaf collides with a workspace's branch directory

- **WHEN** the root workspace's target branch is `ptp/storefront`, its leaf equal to a nested
  workspace's slug, and `ptp/storefront/0275_01_x` already exists
- **THEN** the prep returns `onBranch: false` with an `error` naming the refs beneath
  `refs/heads/ptp/storefront` and the rename-or-delete remedy, having left the working tree and HEAD
  untouched, and the caller STOPs

#### Scenario: No conflict proceeds normally

- **WHEN** no proper prefix of the target ref exists as a branch and no ref exists beneath it
- **THEN** the prep runs its unchanged stash → checkout base → pull → cut/switch → pop sequence

### Requirement: The recorded workspace keeps two equal slugs from sharing one branch

`ptp-branch-prep` SHALL record the workspace a branch was cut for and SHALL refuse to switch an
invocation onto an existing branch cut for a different workspace. The `workspace` capability makes the
workspace **path** the identity, does not guarantee that distinct paths yield distinct slugs, and
assigns collision detection to whichever capability keys on the slug; this capability keys on it for
branch names and therefore **owns** that concern. Two roots that slug alike (`apps/foo` and `apps_foo`
both slugging `apps-foo`) derive one branch name, and the kept switch-to-an-existing-branch behaviour
would otherwise land the second workspace's work on the first's branch — the very failure this
capability exists to prevent.

The guard SHALL pass the resolved workspace root to `ptp-branch-prep`, expressed relative to the git
root with `/` separators and as the literal `.` for the git-root workspace, so the passed value is
never empty. On **creating** a branch — and only then — the prep SHALL record that value as
`branch.<branch>.ptpWorkspace` in the repository's git config; the leaves this shape permits contain
no `.`, so the branch name is unambiguously the git-config subsection. Before **switching** to an
already-existing branch it SHALL read that key, in the same read-only preflight as the ref-conflict
test above and likewise before the stash: an **absent** value SHALL be treated as unknown and the
switch SHALL proceed unchanged, and the prep SHALL NOT backfill one, because a branch it did not cut
carries no evidence of which workspace owns it; a value **equal** to this invocation's SHALL proceed;
a value that **differs** SHALL make the prep return
`{ branch, onBranch: false, created: false, stashed: false, error }` naming both workspace roots and
the remedy, having stashed nothing, switched nothing, and created nothing.

#### Scenario: Two workspaces whose slugs collide do not share a branch

- **WHEN** workspaces `apps/foo` and `apps_foo` both slug to `apps-foo`, `apps/foo` has already cut
  `ptp/apps-foo/0275_01_x`, and a step in `apps_foo` derives that same name
- **THEN** the prep reads the recorded workspace `apps/foo`, returns `onBranch: false` with an `error`
  naming both roots, having stashed and switched nothing, and the guard STOPs

#### Scenario: The same workspace switches back onto its own branch

- **WHEN** a step in `apps/foo` derives `ptp/apps-foo/0275_01_x`, which that same workspace cut earlier
- **THEN** the recorded workspace equals this invocation's and the prep switches to the branch exactly
  as it does today

#### Scenario: A branch with no recorded workspace still switches

- **WHEN** the derived branch already exists but carries no `branch.<branch>.ptpWorkspace` value,
  having been cut before this change or created by hand
- **THEN** the prep treats the binding as unknown, switches to it unchanged, and refuses nothing

### Requirement: One parsing rule reads both branch shapes, and neither is migrated

Every ptp consumer that *parses* a branch name SHALL read the change id from the branch's **final**
path segment, so `ptp/<leaf>` and `ptp/<workspace-slug>/<leaf>` resolve identically for every leaf —
`<change-id>`, `epic-XXXX`, a ≤5-kebab-word summary, and `deploy-fix-<id>` alike. A two-segment name
is both the root workspace's **current** shape and the shape every branch cut before this change
carries, and no consumer SHALL distinguish the two or require a rename.

Branches cut before this change SHALL NOT be renamed, deleted, or re-cut automatically, and a session
already on such a branch SHALL be respected by the guard's already-on-a-feature-branch no-op, whatever
the branch's shape.

#### Scenario: One rule reads every shape

- **WHEN** a consumer parses `ptp/0275_01_x`, `ptp/storefront/0275_01_x`, `ptp/epic-0275`,
  `ptp/storefront/epic-0275`, `ptp/checkout-retry-fixes`, `ptp/storefront/checkout-retry-fixes`,
  `ptp/deploy-fix-0275_01_x`, or `ptp/storefront/deploy-fix-0275_01_x`
- **THEN** it takes the final segment in every case, yielding the same leaf for the two- and the
  three-segment member of each pair

#### Scenario: Guard no-ops on a branch cut before this change

- **WHEN** a write-capable ptp step runs while HEAD is `ptp/0275_01_x`
- **THEN** the guard is a no-op, nothing is renamed or re-cut, and the step proceeds on that branch
