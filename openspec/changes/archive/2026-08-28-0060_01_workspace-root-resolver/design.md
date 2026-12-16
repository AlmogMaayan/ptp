# Design — 0060_01_workspace-root-resolver

## 1. Path comparison and containment

Both sides of every containment test are resolved with `fs.realpathSync` and then compared with
`path.relative`, the shape `isWithinRoot` already uses at `scripts/ptp-skill-behavior-tests.js:92`, so
a symlinked checkout and a case-differing Windows path decide the same way in both files. Existence is
checked before containment, so containment never runs on a path that cannot be realpath'd. Every path
the resolver emits is forward-slash normalized, matching `normPath`
(`scripts/ptp-skill-behavior-tests.js:299`), so a fixture expectation is byte-comparable on either
platform.

## 2. The git-root marker

A `.git` entry counts whether it is a directory or a file. A linked worktree stores a `.git` *file*
holding a `gitdir:` pointer, and treating it as a marker resolves such a checkout to the worktree root
instead of walking past it. No git subprocess runs, so resolution is deterministic, dependency-free,
and exercisable from a temporary tree.

## 3. Fixed order of checks

The order is fixed so that one input yields one failure code:

1. Git root, walked up from the working directory. Absent → `no-git-root`.
2. With `--workspace`: exists → `workspace-missing`; is a directory → `workspace-not-a-directory`;
   contains `openspec/` → `workspace-no-openspec`; at or below the git root → `workspace-outside-git-root`.
3. Without: walk from the working directory up to and including the git root, first directory holding
   `openspec/` wins. None → `no-workspace`.

The git root is always the one discovered from the working directory, never from the override — that
is what makes step 2's last check meaningful rather than vacuous, and it is what rejects a
`--workspace` aimed at a different repository. Failures print one JSON line on **stderr** and exit 1,
leaving stdout empty, so a consumer may parse stdout unconditionally.

## 4. Slug derivation and identity

The slug is the workspace root's path relative to the git root, lowercased, with every run of
characters outside `[a-z0-9]` collapsed to `-` and leading and trailing `-` trimmed: `products/foo`
becomes `products-foo`, and the git root itself becomes the empty string. A relative path carrying no
`[a-z0-9]` character at all would collapse to the empty string too and so impersonate the root, so a
non-root workspace whose derivation empties out takes `ws-<first 8 hex of sha256(relative)>` instead —
deterministic, single-segment, never empty. `isRoot` is decided by comparing the two paths rather than
by testing the slug, so the two can never disagree.

**The path is the identity; the slug is a derived label.** Two distinct workspaces can therefore
slugify alike (`my.product`, `my-product`). Detecting that needs an enumeration of sibling workspaces
that this single-path resolver deliberately does not perform; it belongs to whichever later slice keys
on the slug.

## 5. The command-case pass

Each case materializes its declared tree under a fresh `fs.mkdtempSync` directory, refusing any entry
that is absolute or contains a `..` segment, spawns `node <script>` with `cwd` set inside that tree,
and removes the tree afterwards whether the case passed or failed. Expected values write `<root>` where
the materialized root belongs, substituted before comparison, so a fixture is machine-independent. The
script path comes from the fixture, so the harness acquires no knowledge of workspaces.
