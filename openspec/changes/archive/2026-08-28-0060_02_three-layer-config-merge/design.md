# Design — the three-layer config merge

## Decisions

**Layer order, labels, dedupe.** Order is global → project (repo root) → workspace root, each later
layer overriding **key by key**. The middle layer keeps the label `project` rather than being renamed
`repo`: that label is user-visible in every softened-threshold report
(`openspec/specs/review-severity/spec.md:368-372`), and renaming it churns output for no behavioural
gain. `workspace` is the new fourth label beside `default`, `global`, `project`.

Candidate paths are reduced to absolute, normalized form (`path.resolve`, no `realpath` — it throws on
a missing file and the reader never throws), then **a candidate whose reduced path equals an earlier
candidate's is dropped, keeping the earliest occurrence**. Comparison is exact on POSIX and
case-insensitive on `win32`.

Keeping the **earliest** occurrence is what makes the ordinary case byte-identical to today: when the
workspace root equals the git root, layers 2 and 3 are the same file, it is read **once**, at position
2, and its provenance renders as `project` exactly as it does now. Keeping the latest would report
`workspace` for a repo that has no workspace concept. The pathological case — a workspace root equal to
the home directory, making layers 1 and 3 the same file — resolves deterministically to `global` and
lowest precedence; it is a consequence of one rule, not a second rule.

## Interfaces

`scripts/ptp-resolve-workspace.js` owns **layer discovery, parsing, and ordered per-key resolution**.
It owns **no key's validity rule**: each key's rule stays with the skill that owns it (`codex.*` with
`ptp-codex-mode`, `backlog.*` with `ptp-github-projects-gh`, and so on), so this change adds no second
authority over any parameter.

The resolver takes a caller-supplied **normalizer**, not a boolean predicate: it returns the value to
resolve, or a rejection. That shape is what makes property (c), *trim-then-resolve*, expressible —
`" acme "` is validated after trimming and resolves **as** `acme`
(`skills/ptp-github-projects-gh/SKILL.md:118-120`). A normalizer that throws is caught and treated as a
rejection: the never-throw prohibition is absolute and outranks a caller's bug.

A rejection is expressed by **one module-level sentinel the resolver exports beside the two
functions**: the normalizer returns that sentinel to reject a layer for a key, and any other value —
`undefined`, `null` and `0` included — to resolve. A sentinel rather than a falsy or `undefined`
convention is what keeps a legitimately falsy resolved value (`deploy.workflow`'s `null`, `inputs`'s
`{}`) distinguishable from a rejection, and it is what makes task 1.2's rejecting-normalizer and
throwing-normalizer self-test cases assert on different things. The shape is internal to
`scripts/ptp-resolve-workspace.js` and its callers; `ptp-workspace` states the semantics and stays
silent on the wire form.

`PTP_HOME_DIR` keeps its meaning as the global layer's home-directory override
(`scripts/ptp-otel-sink.js:109`), and the shared builder honours it byte-for-byte so the existing
verification harness keeps resolving configuration without touching the real user config.

## Invariants

The four load-bearing properties (`skills/ptp-github-projects-gh/SKILL.md:113-122`) hold unchanged, now
across three layers rather than two: per-key independence; a default applies **last**, only when no
layer supplied a valid value; trimming applies to the resolved value; resolution **never throws and
never STOPs**. The corollary that carries them: **a later layer's invalid value never clears an earlier
layer's valid value**, and a layer that is missing, unreadable, unparseable, non-object-rooted, or
missing the parent block is skipped **for that key only**.

Absences are not errors. If no workspace root resolves, the list is the two entries it is today. If the
command is not inside a git repository, layer 2 falls back to `<cwd>` exactly as
`skills/ptp-config/SKILL.md:195-197` already documents. The merge applies **no containment test** of its
own between the workspace root and the repo root; whatever `ptp-workspace` resolved is used.

## Migration

**`telemetry.root` stays repo-relative.** Any of the three layers may set it, but the resolved value is
interpreted **relative to the repository root** and validated exactly as
`skills/ptp-telemetry/references/1-config-resolution.md` §1.1 does today — non-empty, no `..` segment,
strictly below the repo root, never root-resolving (`""`, `.`, `./`, `/`). It never becomes
workspace-relative. Both recorded reasons survive: a typo must never write outside the repository, and a
root-resolving value would collide with the repository's own git-policy files. A workspace layer
therefore relocates the store **within** the repo; it cannot move it under a workspace or outside the
tree.

**Sites that mention the path but restate no layer list** are left untouched, deliberately:
`skills/ptp-branch-guard/SKILL.md:22` (a note that config is not a ptp artifact),
`skills/ptp-version/SKILL.md:53` (a home-directory cross-reference), the three `argument-hint` lines in
`commands/deploy.md`, `commands/deploy-master.md`, `commands/merge-to-master.md`, and
`skills/ptp-config/SKILL.md:187-197` plus `openspec/specs/config/spec.md:6-60` — the editor's **write
targets**, owned by `0060_03_config-command-workspace-target`.

**Two sentences in `skills/ptp-config/SKILL.md` go false once a third layer exists, and exactly one is
this slice's.** `:202-203`'s "These are the same two files `skills/ptp-deploy/SKILL.md` reads for config"
**is**: it is a reader cross-reference, it states a layer **count**, and task 2.3 deletes the very
enumeration in `ptp-deploy` that it points at — this slice breaks it, so this slice repairs it, with a
layer-count-agnostic citation of `ptp-workspace`.

`:565-566`'s "Do not read the other config layer." — the sentence begins on `:565` and ends on `:566`,
which is why 02 and 03 cited different single lines for it — is **not** this slice's, and this slice
leaves it byte-identical. It names no layer path and no precedence, so R1 does not reach it; it is a rule
of the **editor's** single-layer collision check, which `0060_03_config-command-workspace-target`
normatively owns (*Every editor rule applies to the workspace target unchanged*) and whose paragraph that
slice's task 1.7 rewrites regardless. One owner, one edit: 03 pluralizes it. This slice's STRICT/FORGIVING
split and the editor's collision check are otherwise untouched.

**`skills/ptp-github-projects-gh/SKILL.md`'s two layer walks (`:83-98`, `:130-140`) are this slice's**,
not `0060_06_workspace-scoped-backlog-board`'s, even though 06's task 1.1 also instructs their removal.
They are part of the 12-skill sweep this slice's proposal scopes, and 06's own proposal already concedes
it — "which slice 02's own task 2.2 substitutes for their layer walk". 06 keeps the additive half it
owns: per-key and per-status granularity, the workspace-rooted board, and `backlog.mcpServer` at no
layer. One owner, one edit; 06's recheck must reduce its task 1.1 to that additive half.

Until slice 03 lands, a workspace-layer file is created by hand; it is read from the moment this slice
lands, so no ordering gap exists on the reader side.
