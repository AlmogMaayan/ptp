## Interfaces

`scripts/ptp-learn.js` exports `LEARNING_MODES` (the four values, in menu order), `normalizeLearningMode(value)` and `resolveLearning({ cwd, workspace })`.  Later slices import these, so the names are fixed here.

The CLI is `node scripts/ptp-learn.js [--workspace <root>] [<operation>]` or `node scripts/ptp-learn.js --self-test`.  `<operation>` is one flag from a reserved operation-selector namespace: `--append` (0101_02), `--size` (0101_03) and `--list-insights` (0101_04).  This slice implements none of them, so each is still an unknown argument.  Each later slice adds its operation, with its own arguments, output and usage errors, by a MODIFIED delta of the `ptp-learn` requirement *The learnings resolver script*.  With no operation, the script resolves and prints one JSON line and exits 0:

```json
{"mode":"off","modeLayer":"default","project":{"path":"E:/repo/products/foo/.claude/ptp/learnings.md","fallback":null},"user":{"path":"C:/Users/u/.claude/ptp/learnings.md"},"sameFile":false}
```

`modeLayer` is the provenance label from `resolveConfigKey`.  `fallback` is `null`, `"repo"` or `"cwd"`.  Paths are absolute and `/`-separated, like the resolver's own output.

A usage error exits 2 with empty stdout and a usage line on stderr.  The usage errors are: an unknown argument (a reserved operation flag included), `--self-test` with any other argument, `--workspace` with no value, `--workspace` given twice, and a `--workspace` path that is not an existing directory.  A relative `--workspace` resolves against the working directory.

## Invariants

### One root drives the mode and the project file

The script picks one project root and uses it twice.  It is the root the project file sits in, and its config file is one of the layers `configLayers` returns.

- With `--workspace <root>`: the project root is `<root>`, with no fallback.  Layers are `configLayers({ cwd: root, workspaceRoot: root })`, the shape `ptp-allocate-epic.js:331` uses.
- Without it: the script takes the real path of the working directory and calls `findGitRoot` from `ptp-resolve-workspace.js`.  Only when a git root is found does it call `findWorkspaceRoot`, bounded by that root; a `null` bound would walk to the drive root.  A found workspace is the root, with no fallback.  Otherwise the git root is the root, with fallback `repo`.  With no git root, the working directory is the root, with fallback `cwd`.  Layers get `workspaceRoot` set to the found workspace or `null`.

A workspace that equals the git root is a workspace, not a fallback.

The user file is `<homeDir()>/.claude/ptp/learnings.md`.  `homeDir()` is the resolver's own `PTP_HOME_DIR` override, exported, so the script adds no second home rule.

## Decisions

### Same-file detection

The duplicate-path rule of `ptp-workspace` compares paths without resolving symbolic links.  That is too weak here, because a linked `.claude` folder would make one file look like two, and a lesson would be written twice.  A plain `realpath` throws on a file that does not exist yet.

So each path is canonicalized like this.  Find its deepest existing ancestor.  Take that ancestor's real path.  Join the remaining segments back on.  On Windows, lower-case the result.  `sameFile` is true when the two canonical forms are equal.

## Failure

Resolution never throws on config.  A missing, unparseable or out-of-range layer is skipped for this key by `resolveConfigKey`.  A raw value that is not one of the four exact strings is rejected, including `"Learn-Only"`, `" off"`, `true` and `1`.  The default `off` applies last.

## Self-test cases

Each case uses a temp tree with `PTP_HOME_DIR` pointed into it.  CLI cases spawn the script with `cwd` set.

- Mode: `no-config-off-default`, `global-learn-only`, `workspace-overrides-project`, `typo-keeps-earlier`, `typo-alone-defaults`, `non-string-rejected`, `unparseable-layer-skipped`, `workspace-layer-matches-path` (the `--workspace` root's config is read while `cwd` is elsewhere).
- Paths: `workspace-path`, `root-workspace-not-fallback`, `repo-fallback`, `cwd-fallback`, `home-override`.  `cwd-fallback` is skipped, and says so, when the temp folder itself sits inside a git repository.
- Same file: `same-file-home-workspace`, `distinct-files`, `same-file-case` (Windows only), `same-file-symlink` (skipped when a symlink cannot be created).
- CLI: `cli-json-shape`, `usage-unknown-arg`, `usage-reserved-operation` (each of the three reserved flags), `usage-missing-value`, `usage-twice`, `usage-not-a-directory`.

The output is one `self-test checks passed: <n>/<m>` line, like the sibling self-tests.  The exit code is 0 only with no failure.
