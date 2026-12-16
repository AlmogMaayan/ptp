# 0041_01_backlog-system-config

## Why

ptp's epic backlog is hard-wired to one place — the local `openspec/backlog.json` file — and the user
wants it to be able to live in a **GitHub Projects** board reached through an MCP server instead. That
is a six-slice change touching a store abstraction, an MCP dispatch layer, a read path, a write path,
and the runner. Every one of those slices needs to know *which* system is configured, *which* MCP
server to talk to, and *which* board. This slice adds exactly that vocabulary — the `backlog.*` config
keys and their resolver — and nothing else, so the five consumer slices are written against a frozen,
already-reviewed key set instead of inventing one each.

## What Changes

- Add **four** layered config keys under a new `backlog` parent:
  - **`backlog.system`** — enum `local-files` | `global-github-projects` | `custom-github-projects`,
    default **`local-files`** (today's behavior).
  - **`backlog.mcpServer`** — string, default unset. The MCP server to reach GitHub Projects through;
    **meaningful only** under `custom-github-projects`.
  - **`backlog.projectOwner`** — string, default unset. The GitHub org or user **login** owning the
    board.
  - **`backlog.projectNumber`** — integer `>= 1`, default unset. The board's project number.
- Add all four to the `/ptp:config` parameter registry and to **every** enumeration the `config` spec's
  every-enumeration-agrees requirement binds — registry array, count sentence (**twelve → sixteen**),
  Step-2 selection menu, the single `backlog` parent shape-validation rule, the single `backlog`
  parent-creation clause, the per-kind value-selection subsections, the error-handling table, the hard
  rules — plus `commands/config.md` (frontmatter description, prose list and count, hard rules).
- Define the **cross-key validity rule**: `local-files` requires nothing further;
  `global-github-projects` requires `projectOwner` + `projectNumber` and ignores `mcpServer`;
  `custom-github-projects` requires all three. Evaluated once on the resolved combination, never per
  layer.
- Add the **layered forgiving resolver** to `skills/ptp-backlog/SKILL.md` as a purely additive section:
  global then project overriding key-by-key, each key evaluated independently, an invalid layer
  ignored, never throwing and never STOPping, the default applying only when no layer supplied a valid
  value.
- Specify that an incomplete GitHub configuration is **never silently rewritten to `local-files`** — a
  binding obligation on the consumer slices.
- Document all four keys in `README.md`'s Configuration section.
- **No behavior change.** Nothing reads any `backlog.*` key in this slice. The epic backlog remains
  `openspec/backlog.json` under every configured value, and every `/ptp:backlog*` command behaves
  exactly as before. The sole user-visible difference is four extra parameters in `/ptp:config`'s menu
  and the docs describing them — exactly how `0034_01` and `0040_01` framed their own inert keys. Not
  breaking.

## Context

ptp reads an optional JSON config from two layers, project overriding global key-by-key
(`~/.claude/ptp/config.json`, then `<repo>/.claude/ptp/config.json`). Two surfaces exist per parameter:
the **writer**, the interactive editor specified in `skills/ptp-config/SKILL.md` and
`commands/config.md`, which is STRICT (invalid input is rejected and re-prompted, never written); and
the **reader**, a resolver owned by the consuming skill, which is FORGIVING (an invalid layer is
ignored, resolution never throws and never STOPs). `review.maxIterations` / `review.minSeverity` resolve
inside `skills/ptp-review-loop/SKILL.md`; `parallel.*` inside `skills/ptp-parallel-fanout/SKILL.md`. The
`config` capability spec additionally makes it a **spec violation** for any of the eight enumeration
sites in `ptp-config` to list a different parameter set from the others.

The epic backlog's own contract lives in `skills/ptp-backlog/SKILL.md` — the declared single source of
truth for its **Location** (`openspec/backlog.json`), its v1 schema, its version gate, its
tolerant-read / canonical-write serialization, its IO protocol, `BK-NNNN` allocation, its nine-code
validator, its ready set, its status transitions, and its recovery machinery. That skill is the natural
home for a `backlog.*` resolver, the same way `ptp-review-loop` hosts the `review.*` resolvers. Today it
has no configuration section at all, because there was never anything to configure: the file's location
is a constant.

This slice closes only the *definition* half of the gap, following the precedent `0034_01` set and
`0040_01` repeated — a **deliberately inert** contract (registry, resolver, docs, no consumer) so that
the consumer slices land against frozen key names and semantics that have had a review pass of their
own.

Part of splitting the GitHub-Projects-backlog request into slices 0041_01_backlog-system-config,
0041_02_backlog-store-abstraction, 0041_03_github-projects-mcp-dispatch,
0041_04_github-projects-read-path, 0041_05_github-projects-write-path,
0041_06_github-projects-runner-wiring. This slice has no dependencies.

## Goals

- A user can run `/ptp:config`, select any of the four new parameters, and write a valid value into the
  `backlog` object in either the global or the project config, with every other key in that file
  preserved.
- The editor never writes an out-of-enum `backlog.system`, an empty `backlog.mcpServer`, a
  `backlog.projectOwner` that is a URL rather than a login, or a non-positive/non-integer
  `backlog.projectNumber`.
- Exactly **one** `backlog` parent shape-validation rule and **one** parent-creation clause serve all
  four keys, matching how `codex`, `review`, `telemetry`, and `parallel` are handled.
- The resolution contract is specified such that: project overrides global key-by-key; each key is
  evaluated independently, so one invalid key does not discard a layer's other valid keys; an invalid
  or missing layer is ignored rather than resetting a value; and `local-files` applies only when no
  layer supplies a valid `system`.
- The cross-key completeness rule is specified as a **verdict** on the resolved combination — with the
  no-throw and no-silent-downgrade prohibitions normative — so no consumer slice can implement a quiet
  fallback to the local file.
- `README.md` documents all four keys, their defaults, the completeness rule, the layered precedence,
  and — plainly — that no command reads them yet.
- Every enumeration of the parameter registry lists the same sixteen parameters.

## Non-goals

- **Reading, writing, or storing any backlog entry anywhere but `openspec/backlog.json`.** No store
  abstraction (`0041_02`), no MCP dispatch (`0041_03`), no read path (`0041_04`), no write path
  (`0041_05`), no runner wiring (`0041_06`).
- Changing `skills/ptp-backlog/SKILL.md`'s Location, schema, version gate, serialization, IO protocol,
  id allocation, validator, ready set, status transitions, or recovery machinery. The edit there is one
  added section and nothing else.
- Changing any `/ptp:backlog*` command or its skill.
- Renaming or re-scoping the keys or their values. Five downstream slices depend on
  `backlog.system` / `backlog.mcpServer` / `backlog.projectOwner` / `backlog.projectNumber` and the
  three enum values being frozen.
- Any per-invocation switch (a `backlog:` token analogous to `fast:` / `parallel:`). Config only.
- Any environment-variable fallback.
- Any credential, token, or authentication key. Authentication is the MCP server's concern; ptp stores
  no secret.
- Enforcing the completeness rule. This slice specifies the verdict and the consumer obligation; the
  refusal itself belongs to the consumer slices.
- A migration path from a local backlog to a board, or vice versa.

## Alternatives considered

1. **One board-identity key, `backlog.projectUrl` (string).** *Tradeoff:* a single key, and the user
   pastes what they see in the address bar; a URL is also self-disambiguating about org-vs-user
   (`/orgs/` vs `/users/`). *Rejected:* it converts the config from a data problem into a **parsing**
   problem, and the parse has to be written **twice** — once in the strict editor and again in the
   forgiving reader — where every other parameter's rule is one sentence. The grammar is not trivial
   either (scheme, host allow-list, `/orgs|users/<login>/projects/<n>`, and the trailing `/views/N`
   GitHub actually appends when you copy the URL). Worse, every consumer slice would re-derive owner and
   number from the string, spreading the parse into `0041_04` and `0041_05`. The org-vs-user
   disambiguation it buys is not needed: `gh project` and the GitHub MCP servers resolve a bare
   `--owner` login for both account types.
2. **Two keys instead of three enum values: `backlog.system: local-files|github-projects` plus
   "`mcpServer` unset means use the global server".** *Tradeoff:* one fewer enum value and one fewer
   concept. *Rejected:* it makes the *presence* of one key silently change the meaning of another —
   precisely the implicit coupling that makes a cross-key rule hard to state and impossible to report
   on. With three explicit values, the completeness rule names a required key per value, and a user who
   typed a server name into a `local-files` config can be told the key is ignored instead of being
   silently promoted onto a remote board.
3. **Skip the foundation slice; let `0041_02` define and consume the keys together.** *Tradeoff:* one
   fewer slice. *Rejected:* four other slices consume these keys, so defining them inside the first
   consumer would make five slices depend on a slice whose scope is mostly unrelated to them, and would
   deny the key names, the value set, and the completeness rule a review pass of their own before five
   slices are written against them. It would also break the one-config-churn-slice property that keeps
   the eight `ptp-config` enumeration sites from being edited five times.
4. **Fall back to `local-files` when the GitHub configuration is incomplete.** *Tradeoff:* nothing ever
   refuses; the backlog always works. *Rejected:* it silently writes epic backlog data to a local file
   while the user believes it is on a shared board — their board stays empty, their teammates see
   nothing, and the failure surfaces late. Forgivingness is a property of *layers*, not of *intent*.
5. **Nest the board identity: `backlog.system` plus a `backlog.github: { owner, number }` block.**
   *Tradeoff:* groups the Projects-only keys visibly. *Rejected:* no existing parameter nests three
   levels; the registry's `jsonPath` model, the one-shape-rule-per-parent convention, and the
   parent-creation clause are all two-level, so this would add a new shape for the editor to support
   for no functional gain.

## Design

Full drill-down in `design.md`. Summary:

**Value model** — one new two-level `backlog` parent holding four keys:

| Key | Kind | Default | Meaning |
|---|---|---|---|
| `backlog.system` | enum `local-files` \| `global-github-projects` \| `custom-github-projects` | `local-files` | Which system holds the epic backlog. |
| `backlog.mcpServer` | string | unset | MCP server name to reach GitHub Projects through. Meaningful only under `custom-github-projects`. |
| `backlog.projectOwner` | string | unset | GitHub org or user **login** owning the board. |
| `backlog.projectNumber` | integer `>= 1` | unset | The board's project number. |

**Cross-key validity** — evaluated once on the resolved combination:

| Resolved `system` | Required | Ignored |
|---|---|---|
| `local-files` *(default)* | none | `mcpServer`, `projectOwner`, `projectNumber` |
| `global-github-projects` | `projectOwner`, `projectNumber` | `mcpServer` |
| `custom-github-projects` | `mcpServer`, `projectOwner`, `projectNumber` | none |

Its output is a **verdict** — the four resolved values plus `complete: true|false` plus, when false,
the names of the missing required keys. `local-files` is always complete. A set-but-ignored key is
reported as ignored, never as an error, and never changes the resolved `system`. The rule is
per-combination rather than per-layer because key-by-key precedence legitimately allows a global config
to name the team's board while a project config opts that repository in.

**Writer surface** (`skills/ptp-config/SKILL.md`, `commands/config.md`) — four registry entries after
`parallel.maxConcurrency`; count twelve → sixteen; **one** `backlog` shape-validation rule and **one**
parent-creation clause for all four keys, as `telemetry`'s four keys already share theirs. Strict rules
per key: enum-menu-only for `system`; non-empty-after-trim for `mcpServer` (the `codex.model` rule);
non-empty-after-trim **and** no `/`, no internal whitespace, no `://` for `projectOwner` — which catches
the one realistic mistake, pasting the board URL into the owner field, without inventing a
GitHub-login charset gate that might reject a valid login; positive integer `>= 1` with **no** upper
bound for `projectNumber` (project numbers are unbounded per owner, so a `telemetry.port`-style range
would be invented rather than derived).

**Reader surface** (`skills/ptp-backlog/SKILL.md`) — one new `## Backlog system configuration` section
inserted after `## The file`, holding the key table, the per-key layered pseudocode, the completeness
rule, and the two prohibitions. Strings are trimmed; enum comparison is **case-sensitive** against the
lowercase set, so `"Local-Files"` is an invalid layer and is ignored — degrading toward `local-files`,
the direction that keeps data where it already is rather than silently redirecting it to a remote board.

**Strict/forgiving complementarity** — the editor's writable set is a subset of what the resolver
accepts (the resolver additionally tolerates hand-edited surrounding whitespace), and the two postures
must not be aligned: softening the editor would write useless values; hardening the resolver would break
its never-STOP contract.

**Spec placement** — the delta goes to `config`; `openspec/specs/backlog` is deliberately left clean for
`0041_02` to MODIFY, exactly as `0040_01` left `review-loop` clean for `0040_02`.

## Risks & edge cases

- **A doc reader assumes it works today** — the standard inert-slice risk, and the largest here because
  "put my backlog on a GitHub board" is a headline-sounding capability. *Handled:* the not-yet-consumed
  note appears in three places (the `/ptp:config` value-selection subsection, the resolver section, the
  README subsection), each stating that the epic backlog remains `openspec/backlog.json` under every
  value.
- **Someone edits `ptp-backlog`'s *Location* sentence or schema while adding the resolver.** The new
  section sits in the same file, a few lines from a sentence that now looks incomplete. *Handled:* an
  explicit `git diff` obligation that the change to that file is one contiguous insertion and nothing
  else.
- **A consumer slice implements the downgrade-to-local fallback anyway.** *Handled:* the
  no-silent-downgrade prohibition is normative in the spec delta with its own scenario, not merely
  prose in a skill.
- **Enumeration drift across the eight sites** — a spec violation, not a cosmetic miss, and four keys at
  once is four times the usual exposure. *Handled:* a dedicated verification task plus a scenario
  asserting every enumeration lists the same sixteen.
- **Four separate `backlog` parent rules get written instead of one.** *Handled:* a one-rule/one-clause
  check in the verification task, and the spec delta requires reuse of a single rule and clause.
- **Cross-layer half-configuration** — a project layer setting only `system: global-github-projects`
  inherits the global layer's `projectOwner`/`projectNumber` and may resolve complete while pointing at
  the **wrong** board. *Accepted and documented, deliberately not enforced:* whole-block precedence for
  one key group would diverge from how every other ptp parameter resolves, and the divergence would be
  invisible at the point of use.
- **A pre-existing non-object `backlog` value** (e.g. `{"backlog": "local-files"}`). *Handled:* the new
  shape-validation rule STOPs without overwriting, exactly as the `parallel` rule does.
- **A hand-edited invalid value** (`"github"`, `"Local-Files"`, `projectNumber: "7"`, `projectNumber: 0`,
  `mcpServer: ""`, `projectOwner: "https://github.com/orgs/acme/projects/7"`). *Handled:* the key's
  layer is ignored; the prior valid layer's value or the default stands; nothing throws.
- **`global-github-projects` names a fixed server, not a discovered one.** *Resolved, not enforced by
  discovery:* the value means the one, statically-known official GitHub-plugin MCP server — no
  environment scan, no counting of connected servers, no ambiguity handling at this layer. Whether that
  fixed server is actually present and usable in a given environment is `0041_03`'s preflight concern,
  not a resolution-time state here. A deployment with more than one GitHub-flavored MCP server, or none
  at all, is exactly what `custom-github-projects` + `backlog.mcpServer` exists to let the user name
  explicitly instead. The no-silent-downgrade prohibition binds `0041_03`'s preflight regardless of
  which of the two GitHub systems is configured.
- **`projectOwner`'s extra bans reject a legitimate value.** *Low risk:* only `/`, internal whitespace,
  and `://` are banned, none of which can appear in a GitHub login.
- **A user sets the keys, sees nothing change, and reports a bug.** Accepted; mitigated by docs only.
  This is the deliberate cost of a contract-first slice, and the same cost `0034_01` and `0040_01`
  accepted.
- **Empty / whitespace-only config file, missing file, missing directory.** *Handled:* unchanged
  existing behavior — treated as `{}`, created on write.

## Impact

- **Spec capability affected:** `openspec/specs/config` — one MODIFIED requirement (*Interactive config
  editor command*, whose text hard-codes "twelve parameters" and enumerates them) and three ADDED
  requirements (editor value selection for the four keys; layered forgiving resolution; the cross-key
  completeness rule and its resolve-only inertness). Requirement count **11 → 14**.
- **`openspec/specs/backlog` is deliberately NOT touched.** In this slice the change is a
  config-schema-and-resolution contract with zero consumers; the `backlog` capability is left clean for
  `0041_02` to MODIFY when it wires the store abstraction, so two slices of one epic never contend over
  the same requirement. Same call, same reason, as `0040_01`.
- **Files modified:** `skills/ptp-config/SKILL.md`, `commands/config.md`,
  `skills/ptp-backlog/SKILL.md`, `README.md`.
- **One deliberate non-`backlog` edit,** in `commands/config.md`: its hard-rules list covers ten of the
  twelve parameters today — `codex.model` and `codex.reasoningEffort` have no rule there, though
  `skills/ptp-config/SKILL.md` has both — which is a **pre-existing** violation of the very
  every-enumeration-agrees requirement this change re-states at sixteen. Two bullets close it, so the
  parity assertion this change makes is actually true rather than nominally restated. Flagged here
  because it is the only edit in the change that is not about a `backlog.*` key.
- **Backwards compatibility:** fully compatible. All four keys are optional, the `system` default
  reproduces current behavior exactly, and no command reads any of them. Existing config files and
  existing `openspec/backlog.json` files are unaffected and unmigrated.
- **Telemetry:** none — no new run, span, or ledger field.
- **Migration:** none.
- **Docs:** README Configuration section only. No version-history row is added by this slice (the
  epic's row lands with its final slice), and `plugin.json` / `marketplace.json` are untouched.
- **Security:** no credential is defined, read, or stored. `backlog.mcpServer` names a server; it
  carries no secret.

## Success criteria

- `skills/ptp-config/SKILL.md` contains four `backlog.*` registry entries with the labels, paths, kinds,
  values, and defaults given in `design.md` §3.1, and **every** enumeration in that file plus
  `commands/config.md` says sixteen and lists all four.
- Exactly one `backlog` parent shape-validation rule and exactly one `backlog` parent-creation clause
  exist in `skills/ptp-config/SKILL.md`.
- `commands/config.md`'s hard-rules list and `skills/ptp-config/SKILL.md`'s hard-rules list each cover
  **all sixteen** parameters — the four new `backlog.*` keys plus the two (`codex.model`,
  `codex.reasoningEffort`) `commands/config.md` was already missing.
- `skills/ptp-backlog/SKILL.md` contains a `## Backlog system configuration` section with the key
  table, the per-key layered pseudocode (global then project, keys independent, invalid layer ignored,
  never throws, never STOPs), the completeness table, the never-silently-downgrade prohibition, the
  cross-layer half-configuration note, and an explicit not-yet-consumed note naming
  `0041_02`…`0041_06`.
- This change's contribution to `skills/ptp-backlog/SKILL.md` is a single contiguous insertion — the
  Location sentence, schema, version gate, IO protocol, id allocation, validator, ready set,
  transitions, and recovery machinery are byte-identical to their pre-implementation baseline (which is
  `HEAD` whenever the tree started clean, making this `git diff skills/ptp-backlog/SKILL.md` showing one
  hunk).
- `README.md` documents all four keys' types, defaults, values, the completeness rule, the two-layer
  precedence, the forgiving reader, and their inertness, and its `/ptp:config` subsection says sixteen.
- Grepping the repository finds **no** consumer: outside the four edited files and this change folder,
  `backlog.system`, `backlog.mcpServer`, `backlog.projectOwner`, and `backlog.projectNumber` appear
  nowhere — in particular nowhere in `commands/backlog*.md`, `skills/ptp-backlog-run/`,
  `skills/ptp-backlog-continue/`, `agents/`, or `workflows/`.
- `npx -y openspec validate 0041_01_backlog-system-config --strict` passes.

## Source

- `E:\git\AlmogMaayan\ptp\openspec\changes\0041_01_backlog-system-config\brainstorm.md`
- Pattern precedents:
  `E:\git\AlmogMaayan\ptp\openspec\changes\archive\2026-07-29-0040_01_review-min-severity-config\proposal.md`,
  `E:\git\AlmogMaayan\ptp\skills\ptp-config\SKILL.md`,
  `E:\git\AlmogMaayan\ptp\skills\ptp-backlog\SKILL.md`,
  `E:\git\AlmogMaayan\ptp\openspec\specs\config\spec.md`
