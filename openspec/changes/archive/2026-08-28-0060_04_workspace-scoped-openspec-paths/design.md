## Decisions

**Two anchoring mechanisms, chosen by tool shape.** The openspec CLI exposes **no** root flag and is
strictly cwd-local: from a directory with no `openspec/` it prints `✖ Error: No OpenSpec changes
directory found. Run 'openspec init' first.` rather than walking upward (CLI 1.3.1). The only way to
point it at a workspace is cwd, so every ptp step that runs it does `cd <resolved root> && npx -y
openspec …` **inside one shell invocation**.

`scripts/ptp-compact-lint.js` is the opposite shape: it already takes a root (`repo` defaults to
`process.cwd()` at :122, joined as `<repo>/openspec/changes/<change>` at :616), so its callers pass the
root as an argument and **must not** `cd`. The reason is concrete: all three callers spell the script
as `node scripts/ptp-compact-lint.js`, a path relative to the ptp checkout root. A `cd` into a
workspace subdirectory would make that path unresolvable. Passing the root keeps the invocation
location-independent — the property `scripts/ptp-skill-behavior-tests.js` already gets from
`path.resolve(__dirname, "..")`. So: **`cd` only for the openspec CLI; an explicit root argument for
anything that accepts one.**

**Alias, not rename, on the linter.** `--repo` already names two different things across ptp scripts
once workspaces exist: `scripts/ptp-otel-sink.js` resolves `DEFAULT_ROOT = 'openspec/telemetry'` (:46)
against the **repo** root, while the linter's root is now a **workspace** root. Renaming the linter's
flag would break every existing invocation; leaving it alone would leave one flag name with two
meanings. The resolution is additive — `--workspace` writes the same internal field, `--repo` keeps
working — and the rejected option was the rename.

**Per-workspace epic counters are intended.** §4 allocation scans the resolved workspace's active and
archive folders, so two workspaces keep independent counters and may both allocate `0061`. That is the
point of a workspace; the branch-name collision it makes possible is `ptp-branch-guard`'s to answer and
is not addressed here.

## Interfaces

**Where the root comes from.** A step's first act is one resolution: run
`scripts/ptp-resolve-workspace.js` (`0060_01`), passing `--workspace <path>` when the argument string
carried one, and read `workspaceRoot` off its stdout JSON. That value is the step's root for the rest
of the invocation. The resolver **fails** rather than returning a "none" result — exit 1 with a coded
JSON failure on stderr — so there is no absent-root branch to design: the step STOPs with the code. The
alternative, defaulting to `process.cwd()` on failure, was rejected for the reason the STOP messages
exist at all — a silently wrong workspace is indistinguishable from a missing change.

`--workspace <path>` and `--workspace=<path>` are removed from a command's argument string **before**
`ptp-change-selector` §2 classification runs, so the token can never be mistaken for a bare id. This is
the mechanism `/ptp:telemetry report` already uses for its literal `write` keyword: strip, then hand
the remainder to a grammar that gains nothing. `--workspace` joins `epic:` and `story:` as a reserved
prefix. Stripping happens **before** the closed typo-normalization list, which is not extended —
`--workspac` is not corrected; it falls through and STOPs.

On the linter the same two spellings write `args.repo`, and when both `--repo` and `--workspace` appear
the **last occurrence wins** — the parser's existing behavior for a repeated flag, made explicit rather
than accidental. `--path <change-dir>` continues to bypass the root entirely.

## Invariants

**A child never resolves its own workspace root.** Verified: the harness resets the Bash shell cwd to
the session's start directory between calls — a `cd` in one call did not persist to the next. An
implicit "cwd carries the workspace" assumption is therefore unsafe across tool calls, and doubly so
across a spawn boundary, where a child would re-run the walk-up from a directory the parent never
chose. So the parent's resolved root travels explicitly: `ptp-run-at-model` carries it as a prompt part
alongside the effort directive, `ptp-parallel-fanout` hands every member the caller's single root,
`agents/ptp-apply.md` and `agents/ptp-review.md` take it under their existing "take each verbatim;
never re-derive one" rule, and `workflows/ptp-full-apply.js` prefixes its `Change folder:` lines
(:103, :248) with it **and** names it on its own prompt line — those two agents run the openspec CLI
themselves, and recovering the root by stripping `openspec/changes/<id>/` off the artifact path is the
re-derivation the invariant bans.

**The chain is only as good as its inbound edge.** The workflow builds no `args` of its own: it reads
`parsedArgs`, whose object is spelled out by its two launchers, `skills/ptp-full-apply/SKILL.md` and
`skills/ptp-full/SKILL.md` (`Workflow({ name: 'ptp:ptp-full-apply', args: { stories, fast … } })`).
So both launchers carry `workspaceRoot` beside `stories`. Omitting them is the silent-defect shape
this invariant exists to prevent: the workflow would satisfy its own task while interpolating a value
nobody ever passed, and every spawned agent would silently fall back to the wrong root.

## Migration

A single-workspace repo resolves its root to the repo root, so every path this slice resolves, and
every result the CLI and the linter produce, is what it is today — this slice adds no migration step
and rewrites no existing change folder. The **invocations** do change shape:
the CLI gains a same-shell `cd <resolved root>` and the three linter callers gain
`--workspace <root>`. What is unchanged is where they land and what they report, never the command
line's text. A caller that forgets to pass the root gets the pre-change `process.cwd()`
behavior rather than a crash, which is why the `no change <id>` and `no active changes` STOPs must name
the resolved root: a silently wrong workspace is otherwise indistinguishable from a missing change.
