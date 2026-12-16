# Tasks — 0032_01_agent-telemetry-tracking

**Goal:** Ship the telemetry attribution spine — a per-epic append-only run ledger plus a flat CSV
view, gated by a `telemetry.mode` that defaults to `off` — with no OpenTelemetry anywhere in it.

**Architecture:** One new skill owns the entire contract (config resolution, store layout, record
shape, append protocol, CSV rules, gate ordering, `status` methodology). One new thin command wraps it.
Three existing documents gain a *reference* to that contract at their write points; none restates it.

**Tech stack:** Markdown prompt contracts (`skills/*/SKILL.md`, `commands/*.md`), OpenSpec spec deltas,
one JS workflow file. No repository-root `.gitignore` / `.gitattributes` edit — the store carries its
own policy files, written into the store root at creation time.

## Global constraints

- `telemetry.mode` valid values: `off`, `on`. Default `off`.
- `telemetry.root` default: `openspec/telemetry`. Valid only if non-empty, repository-relative, and
  resolving strictly below the repo root — absolute paths, any `..` segment, and root-resolving values
  (`""`, `.`, `./`, `/`) are all invalid.
- No ledger field may contain a CR or LF; the writer strips them, so a record is always one line.
- Ledger record fields, in this exact order: `run_id`, `epic`, `change_id`, `command`, `phase`,
  `agent_role`, `agent_label`, `cli`, `session_id`, `t_start`, `t_end`, `outcome`.
- `phase` ∈ `brainstorm|plan|apply|review|archive|deploy|other`.
- `agent_role` ∈ `main|subagent|workflow-agent|codex`. `cli` ∈ `claude|codex`.
- Written `outcome` ∈ `completed|refused|needs-human-action` on a close line, empty on an open line.
  `unclosed` is **reader-derived** and is never written by any write point.
- `run_id` is minted **once** per run and then **propagated** to any second writer of the same run,
  never re-derived by that writer. The minting *scheme* is free — a line-safe random nonce is as valid
  as the default legible join `<agent_label>|<t_start>|<session_id>` — because propagation, not
  reproducibility, is what makes reconciliation work.
- Timestamps: ISO-8601 UTC with milliseconds.
- The record shape is enumerated in **exactly one file**: `skills/ptp-telemetry/SKILL.md`.
- Every ledger/CSV write is a **single append of one line**. No read-modify-write of either file, ever.
  (Two one-time initializations sit outside this rule and are never appended to or rewritten: the
  store's create-if-absent `.gitignore` / `.gitattributes`, and `runs.csv`'s BOM + header, written via
  the temp-file-then-create-only-rename protocol in §1.7.)
- `telemetry.mode != on` ⇒ return right after the config read, before touching the telemetry store and
  before altering any prompt, argument, or command line. Any error ⇒ swallow and proceed.
- This repo has no test framework; verification is grep / `git check-attr` / `openspec validate`.

---

## 1. Author the `ptp-telemetry` skill (the single source of truth)

- [x] 1.1 Create `skills/ptp-telemetry/SKILL.md` with frontmatter matching the shape used by
  `skills/ptp-codex-mode/SKILL.md` (name + a description that states it owns the telemetry contract
  and is referenced, never restated, by its consumers).
- [x] 1.2 Write the **config resolution** section: `telemetry.mode` and `telemetry.root`, resolved
  global (`~/.claude/ptp/config.json`) then project (`<repo>/.claude/ptp/config.json`) overriding
  key-by-key, in the pseudocode-block style of `skills/ptp-codex-mode/SKILL.md:41-49`. Carry the
  forgiving-reader comment verbatim in spirit: missing file / missing key / parse error / out-of-enum
  value → leave the prior value, never throw, never STOP. State that a later layer's invalid value
  never clears an earlier layer's valid value.
- [x] 1.3 Add the `telemetry.root` validation rule: accept only a non-empty repository-relative path
  resolving strictly below the repo root; reject absolute paths, any `..` segment, and any value
  resolving to the repo root itself (`""`, `.`, `./`, `/`). State that rejection follows §1.2's layered
  posture rather than jumping to the default: an invalid layer value is **ignored**, leaving the prior
  layer's valid value, and `openspec/telemetry` applies only when no layer supplied a valid one. State
  both reasons: a typo must not write outside the repo, and a root-resolving value would have the
  store's own `.gitignore`/`.gitattributes` overwrite the repository's.
- [x] 1.4 Write the **store layout** section: `<telemetry.root>/<epic>/runs.ndjson` + `runs.csv`, plus
  `<telemetry.root>/_unattributed/`. State the epic-not-change directory key. State the
  archive-stability rationale explicitly — `/ptp:archive` moves `openspec/changes/<id>/` to
  `openspec/changes/archive/YYYY-MM-DD-<id>/`, so an in-change-folder store would fragment. Directories
  are created lazily on first write.
- [x] 1.5 Write the **ledger record** section: the twelve fields in the Global-constraints order, their
  enums, and the ISO-8601 UTC millisecond timestamp format. Mark this section as the one and only
  definition of the shape.
- [x] 1.5a Write the **field derivation** subsection covering every non-timestamp field: the
  `run_id`, minted **once** at the run's earliest known boundary and then propagated to every writer of
  that run, never independently re-derived (two writers capture different `t_start` values, so
  re-derivation yields two ids — the §6.5 reconciliation depends on this). State that the minter is
  normally the side that writes the open line, and that the `ptp-full-apply` fan-out is the one
  exception: the workflow measures the window but writes no file, so it mints the id (§6.1a) and hands
  it to both actual writers. State that the minting *scheme* is free — a once-minted
  random nonce propagates just as well — but the default is the legible join
  `<agent_label>|<t_start>|<session_id>`, that the id must be a line-safe token with no CR, LF, comma, or
  double quote, and that a minter appends a short random suffix when it cannot rule out two runs sharing
  a label and a millisecond; `session_id` from the ambient Claude Code session **of the writing
  session** — including Codex windows, which the bracketing Claude session writes and therefore
  attributes to itself;
  empty where the writer has none; `command` from the observed ptp command; `phase` from a documented
  command→phase mapping with `other` as the fallback; `agent_label` in `<work>:<id>` form matching the
  `label` the workflow passes to `agent()`; `epic`/`change_id` from `skills/ptp-change-selector/SKILL.md`
  §1; `agent_role`/`cli` from a write-point-keyed table in this skill (`ptp-run-at-model` foreground
  spawn → `subagent`/`claude`; its `main=codex` shell-out → `main`/`codex`; a read-only `codex exec`
  reviewer site → `codex`/`codex`; a `ptp-full-apply` measured `agent()` → `workflow-agent`/`claude`;
  `main`/`claude` reserved for a future outer-session row that no write point in this slice emits), so
  no write point invents its own pair; `outcome` from the observed unit's terminal state via a mapping
  table in this skill (`ptp-run-at-model`'s three relayed states pass straight through; the full-apply
  launcher's agent enums map per §6.4a), empty on an open line and never empty on a close line.
  State that an unobtainable field is written empty — never guessed, never a reason to skip a write.
- [x] 1.6 Write the **append protocol** section: two lines per run sharing one `run_id` (open line with
  empty `t_end`/`outcome`, close line with both populated); every write a single append; no writer ever
  reads before writing; readers pair by `run_id`, report an unmatched open line as `outcome=unclosed`
  (a reader-derived value that no writer ever writes), and skip unparseable lines rather than aborting.
  State the duplicate-reduction precedence, so two writers of one run cannot produce two runs: all lines
  sharing a `run_id` reduce to one run; define the precedence over field *values*, never encounter
  order — the **smallest valid `t_start`** wins, and among close lines the one with the **smallest valid
  `t_end`** contributes both `t_end` and `outcome`, ties broken by the lexicographically smallest
  serialized line — a run with any close line is closed, and it counts once in every `status` count.
  State the honest concurrency claim: no lock is taken, so the guarantee is that no existing line is
  lost or rewritten — not that a torn trailing line is impossible; the reader tolerates one.
  State the two fan-out-only departures from "open before the observed work begins": the **post-hoc**
  case (§6.4), where the full-apply launcher appends both lines after the fact, and the best-effort
  **late open** (§6.5a), where a spawned agent's crash-visibility line is necessarily written after its
  own work has started. Neither is available to any other write point. State why two lines rather than one: a run that never
  closes must still leave a trace, and the rewrite-at-close alternative needs read-modify-write, which
  races under concurrent agents.
- [x] 1.7 Write the **CSV dual-write** section: one row appended per close line, same field order,
  RFC-4180 quoting with doubled quotes, UTF-8 with BOM, CRLF endings. State the initialization protocol
  and why a bare exclusive-create on `runs.csv` is insufficient: it would leave a window in which the
  losing writer appends a data row to a created-but-still-empty file, making the first physical line
  data that Excel would read as the column names. The creating writer therefore writes the BOM + header
  into a uniquely named temp file in the **same directory** and moves it into place with a
  **create-only (no-clobber) rename**, so `runs.csv` is never observable without its header; a writer
  losing that rename discards its temp file and appends its data row; a writer finding the file already
  present skips initialization. Data rows stay pure single-line appends — this one-time initialization
  is the CSV's only non-append write. State that a reader still skips a stray duplicate header.
  State that embedded line breaks are prevented rather than quoted (no field may contain CR/LF), so one
  record is always one physical line. State that the NDJSON is authoritative, the CSV a materialized
  view, and that the two appends are independent — the CSV is **best-effort current, not guaranteed
  identical**, and no ptp behavior depends on the two being in step.
- [x] 1.8 Write the **gate and failure ordering** section as a numbered list: resolve mode → return if
  not `on` → resolve root → resolve epic (unresolvable → `_unattributed/`) → create dirs lazily →
  append. Any error at any step is swallowed and the observed ptp command proceeds unchanged. State the
  hard rule: telemetry never blocks, never alters a terminal state, and is never a precondition.
- [x] 1.9 Write the **`status` methodology** section: resolve mode and root; report mode, root, per-epic
  total / closed / unclosed run counts, counting each `run_id` once per §1.6's reduction, with
  `_unattributed/` reported as its own bucket alongside the epics so its count is visible as the health
  signal §1.8 routes rows to it for; report store
  absence rather than creating one, and report the **independently resolved** mode alongside it — an
  absent store never implies `mode=off`, since a store can be absent with the mode on. Read-only — no
  git, no `ptp-branch-guard`, no `openspec validate`, no file or directory creation.
- [x] 1.10 Add a `## Hard rules` section covering: default off, byte-identical when off, never-fail,
  single-append-only, shape-defined-here-only, read-only `status`, and no OpenTelemetry in this slice.
- [x] 1.11 **Verify:** the file enumerates the twelve fields exactly once, and
  `grep -rn "run_id" skills/ commands/ workflows/` shows the full field list only in this file.

## 2. Add the `/ptp:telemetry` command

- [x] 2.1 Create `commands/telemetry.md` following the `commands/config.md` / `commands/version.md`
  shape: frontmatter with `description` and `argument-hint` (`"status"`), no `disable-model-invocation`
  (the command is read-only), a framing paragraph, `## Steps`, `## Hard rules`.
- [x] 2.2 Write `## Steps`: step 1 invokes the `ptp-telemetry` skill via the Skill tool, naming the
  subcommand; the final step STOPs at the skill's terminal state. Include the standard
  *"Do not restate the skill's steps here."* sentence.
- [x] 2.3 Write `## Hard rules` reusing `commands/version.md`'s read-only phrasing: no git operation,
  no `ptp-branch-guard`, no change selector, no repository file write.
- [x] 2.4 **Verify:** the command file contains no field list, no store path layout, no CSV rule, and
  no gate ordering — all of which live in the skill.

## 3. Specify the store's self-carried ignore and line-ending policy

The policy files are **written by the telemetry writer into the store root**, not authored into this
repository. ptp's own `.gitignore` ignores `/openspec/` outright and the plugin ships only `commands/`,
`skills/`, `workflows/`, `agents/`, and `.claude-plugin/`, so a file committed under this repo's
`openspec/` would be untracked here and absent from every consumer repo — the only repos where a store
exists. This group therefore edits **no** repository-root file.

- [x] 3.1 In `skills/ptp-telemetry/SKILL.md`'s store-layout section, specify that **every** gated write
  into `<telemetry.root>/` also creates `<telemetry.root>/.gitignore` — ignoring `*.ndjson`, keeping
  `*.csv` — if it is absent, and leaves an existing file untouched. State that this is deliberately not
  scoped to the write that happens to create the root, so a pre-existing root, a customized
  `telemetry.root`, or a root whose policy files were deleted still acquires them. State the rationale for the
  asymmetry: the NDJSON is per-machine raw capture that would conflict on every merge, while the CSV is
  the shareable flat view.
- [x] 3.2 In the same section, specify that the same every-gated-write create-if-absent path also creates
  `<telemetry.root>/.gitattributes` containing `*.csv -text`, if absent, so a consumer repo's own
  `text=auto eol=lf` default cannot normalize the CRLF line endings Excel needs on Windows (the BOM
  alone is not sufficient). State why the entry is per-directory rather than root-level: it follows a
  customized `telemetry.root` for free, and a root-level entry in *this* repo would govern nothing.
- [x] 3.3 State that both creations run inside the same gated, fire-and-forget path as any other
  telemetry write — nothing is created when `telemetry.mode` is not `on`, and a failure to create
  either file is swallowed and never fails the observed ptp command.
- [x] 3.4 **Verify:** the repository's root `.gitignore` and `.gitattributes` are byte-unchanged by this
  change (`git diff -- .gitignore .gitattributes` is empty), and `git check-attr eol --
  workflows/ptp-full-apply.js` still reports `eol: lf`.

## 4. Wire the `ptp-run-at-model` spawn-boundary write point

- [x] 4.1 In `skills/ptp-run-at-model/SKILL.md`, insert the ledger **open** between step 4 (role
  resolution) and step 5 (run the main work) — the same slot the existing `fast:` preflight occupies —
  stating that this is the earliest point where `agent_role` and `cli` are both known, so no field
  needs back-filling. Do **not** claim the resolved model is known here: step 3 resolves it only for
  the `main=claude` branch, while `main=codex` sources model and effort inside step 5 — and `model` is
  not a ledger field, so it is irrelevant to the seam.
- [x] 4.2 In step 6 (Relay), insert the ledger **close**, mapping the skill's three terminal states
  (`completed`, `refused`, `needs-human-action`) directly onto `outcome`. State that bracketing at the
  single relay funnel — rather than at the two per-branch return sites — is deliberate, so the two
  branches cannot drift.
- [x] 4.3 Name which branch is which and point at `ptp-telemetry`'s write-point table (§1.5a) for the
  pair rather than re-deriving it: `main=claude` → `agent_role=subagent`, `cli=claude`; `main=codex` →
  `agent_role=main`, `cli=codex` (it is the main implementer, not a reviewer).
- [x] 4.4 At the write point, state the `telemetry.mode` gate and the fire-and-forget never-fail rule,
  and **reference** `ptp-telemetry` for the record shape rather than listing fields.
- [x] 4.5 Add a bullet to the skill's `## Hard rules` that telemetry never delays, blocks, or alters the
  relayed terminal state.
- [x] 4.6 **Verify:** the branch guard, abort-preconditions, target resolution, effort-directive table,
  and relay contract are textually unchanged; the file lists no ledger fields.

## 5. Wire the Codex shell-out write points

- [x] 5.1 In `skills/ptp-codex-mode/SKILL.md`, add a short section stating that the shelling-out session
  brackets each read-only `codex exec` call with a ledger run carrying `cli=codex` and
  `agent_role=codex`, referencing `ptp-telemetry` for the shape.
- [x] 5.2 State explicitly that the canonical flag-append rule is unchanged — no telemetry flag,
  environment variable, or argument is added, so the constructed command line is byte-identical with
  telemetry on or off.
- [x] 5.3 State that a mode-skipped Codex phase opens no ledger run, and that the existing
  non-silent-skip reporting is unchanged.
- [x] 5.4 **Verify:** the flag-append rule block and the three resolver pseudocode blocks are textually
  unchanged.

## 6. Add fan-out timing to the workflow and its launcher

- [x] 6.0 Gate the workflow from outside, since its sandbox cannot read config: have the launching skill
  resolve `telemetry.mode` and add a top-level `telemetry: true` to the workflow's `args` **only when it
  resolves to `on`**, omitting the property entirely otherwise so `args` stays byte-identical to today's;
  read it in `workflows/ptp-full-apply.js` with the same strict `=== true` identity check the existing
  `fast` argument uses, so an absent property is simply false. Every step below runs **only** when it is
  `true`; when it is not, the workflow captures no timestamp, mints and injects no `run_id`, emits no
  `timings`, and returns prompts and per-story records byte-identical to today's.
- [x] 6.1 When gated on, capture a start and end timestamp around each `await agent(...)` call (both the
  apply agent and the review agent).
- [x] 6.1a Mint each measured run's `run_id` in the workflow at the moment `t_start` is captured, inject
  it into that `agent()` call's prompt so the spawned agent writes its own rows under the identical id,
  and carry it in the returned timing entry so the launcher appends under it too. Do this with the
  injected globals only — no `require`, no `crypto`, no `process`. The injection happens only on the
  gated-on path, so the off-path prompt strings are unchanged.
- [x] 6.2 Extend the per-story result record with a `timings` array —
  `[{ run_id, t_start, t_end, agent_label }, …]`, one entry per `agent()` call in call order, with
  `agent_label` being the `label` already passed to `agent()` (`apply:<id>`, `review:<id>`) — so a story
  that ran two agents surfaces two windows rather than one ambiguous pair, and so `6.4`'s "one ledger
  run per measured agent" is achievable. Use exactly this property name and these four keys: the
  workflow produces them and `skills/ptp-full-apply/SKILL.md` consumes them from a separate file.
  Include the apply entry on the halted path, where the loop breaks after a non-`completed` apply.
- [x] 6.3 Add a comment stating why the workflow does not write the ledger itself: the sandbox exposes
  only `agent()`, `log()`, and `args`, with no filesystem, module-loading, subprocess, or process-global
  access. Word the comment **without** the literal tokens `fs`, `require`, `import`, `child_process`,
  or `process`, so that §6.6's grep assertion (which cannot distinguish a comment from code) still
  returns nothing.
- [x] 6.4 In the launching skill (`skills/ptp-full-apply/SKILL.md`), document resolving `telemetry.mode`
  before the launch and passing it as the `telemetry` arg (per §6.0), then appending one ledger run per
  measured agent from the returned values, with `agent_role=workflow-agent`, after the workflow returns
  — gated and fire-and-forget like every other write point. State that these rows are the ledger's one
  **post-hoc** case: both the open and the close line are appended after the fact from the measured
  window, because the launcher never sees the run while it is running.
- [x] 6.4a Document the launcher's `outcome` mapping, leaving no case unmapped: apply `completed` and
  review `BOTH_PHASES_DONE` → `completed`; apply `blocked` and review `PHASE1_CAP` / `PHASE2_CAP` →
  `needs-human-action`; apply `failed` → `refused`; a `null` or unparseable agent result → 
  `needs-human-action`. No workflow-derived close line may carry an empty `outcome`.
- [x] 6.5 Document the belt-and-braces fallback: the spawned `ptp:ptp-apply` / `ptp:ptp-review` agents do
  have `Bash` and may write their own open line; rows sharing a `run_id` reconcile to one run rather
  than duplicating. State that this only works because the workflow **mints** the `run_id` per §6.1a and
  **injects** it into the spawned agent's prompt — an id each writer derived independently from its own
  clock reading would make the reconciliation impossible, whereas a single minted id (derived or random)
  handed to both writers works.
- [x] 6.5a Make the fallback real rather than aspirational: add to `agents/ptp-apply.md` and
  `agents/ptp-review.md` an instruction that, when a `run_id` is supplied in their prompt, they may
  append **exactly one open line** under it — never a close line, never a CSV row — referencing
  `ptp-telemetry` for the shape and never minting an id of their own. State that an agent given no
  `run_id` writes nothing — the supplied id **is** the delegated `telemetry.mode` gate for this writer,
  since the workflow mints and injects one only on the gated-on path — and that the append is
  fire-and-forget: any error is swallowed and never alters the agent's own terminal state. Scoping the agent write to the open line is what keeps the launcher the sole
  close/CSV writer, so `runs.csv` holds one row per closed run even when a run has two ledger writers,
  and it is why the fallback can remain optional: skipping it costs only crash visibility.
- [x] 6.6 **Verify:** `grep -nE "require|import|child_process|\bfs\b|\bprocess\b" workflows/ptp-full-apply.js`
  returns nothing — `\bprocess\b` covers the fifth forbidden global without matching `child_process`,
  whose underscore is a word character; `meta.name` is still the unqualified `ptp-full-apply`; `agentType` values are still
  `ptp:`-qualified; the sequential `for`/`await` loop and the two gate conditions are unchanged; and
  with the `telemetry` arg absent, both prompt strings and the per-story result shape are byte-identical
  to the pre-change file.

## 7. Register the config parameters

- [x] 7.1 Add `telemetry.mode` (enum `off`/`on`, default `off`, label "Record ptp run telemetry",
  jsonPath `["telemetry","mode"]`) and `telemetry.root` (string, default `openspec/telemetry`, label
  "Telemetry store root", jsonPath `["telemetry","root"]`) to the registry array in
  `skills/ptp-config/SKILL.md`.
- [x] 7.2 Update the parameter-count sentence. It currently says "five entries"; it must say seven and
  the count must match the array.
- [x] 7.3 Add both to the Step-2 parameter-selection menu.
- [x] 7.4 Add the Step-3 shape-validation rule for a non-object `telemetry` parent, matching the
  existing `codex` / `review` / `roles` rules.
- [x] 7.5 Add the Step-4 value-selection subsections: enum for `telemetry.mode`; string for
  `telemetry.root`, including the reject-and-re-prompt rule for absolute paths, `..` segments, and
  root-resolving values (`""`, `.`, `./`, `/`) — matching §1.3 exactly.
- [x] 7.6 Add `telemetry` to the Step-5 safe-merge-write parent-creation clause.
- [x] 7.7 Add the error-handling table rows and the per-key `## Hard rules` bullets.
- [x] 7.8 Update `commands/config.md`: the frontmatter `description`, the body prose naming the
  parameters, and a `## Hard rules` bullet for enum-only `telemetry.mode` writes and validated
  `telemetry.root` writes.
- [x] 7.9 **Verify:** every enumeration in `skills/ptp-config/SKILL.md` — registry array, count
  sentence, Step-2 menu, Step-3 validation, Step-4 subsections, Step-5 parent creation, error table,
  hard rules — lists the same seven parameters, including `roles.main`, which the `config` capability
  spec had drifted away from.

## 8. Documentation and version bump

- [x] 8.1 Add `/ptp:telemetry` to `README.md`'s command catalog with a one-line description naming the
  `status` subcommand.
- [x] 8.2 Add `telemetry.mode` and `telemetry.root` to the README `## Configuration` example JSON block.
- [x] 8.3 Add a `### telemetry.mode and telemetry.root` subsection after the existing `### roles.main`
  subsection, stating the defaults, the byte-identical off behavior, the never-fail rule, and the
  archive-stability rationale for the store location.
- [x] 8.4 Update the README `/ptp:config` quick-reference so its parameter set matches the registry.
- [x] 8.5 Bump the version in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` in
  lockstep, and add the README version-history entry.
- [x] 8.6 **Verify:** both plugin files declare the same version, and the README parameter set matches
  `skills/ptp-config/SKILL.md`'s registry exactly.

## 9. Verification (maps to `proposal.md > Success criteria`)

- [x] 9.1 Run `npx -y openspec validate 0032_01_agent-telemetry-tracking --strict` and confirm it passes.
- [x] 9.2 Confirm `skills/ptp-telemetry/SKILL.md` and `commands/telemetry.md` both exist and that the
  command delegates without restating the skill's methodology.
- [x] 9.3 Confirm the ledger field list appears in exactly one file, and that
  `skills/ptp-run-at-model/SKILL.md`, `skills/ptp-codex-mode/SKILL.md`, and the full-apply launcher each
  reference `ptp-telemetry` instead.
- [x] 9.4 Confirm the store's `.gitignore` / `.gitattributes` are specified as writer-created inside
  `<telemetry.root>/`, that this repository's root `.gitignore` and `.gitattributes` are unchanged, and
  that `workflows/*.js` is still `eol: lf`.
- [x] 9.4a Confirm the `run_id` mint-once-then-propagate rule is *defined* in exactly one place across
  `skills/`, `commands/`, `workflows/`, and `agents/` (namely `skills/ptp-telemetry/SKILL.md`, with the
  rest referencing it) — the planning artifacts and the spec delta restate it by necessity and are out
  of scope for this check — that no shipped document describes a second writer re-deriving the id
  rather than receiving it, and that every field in §1.5a
  has a stated derivation and a stated unavailable-value behavior.
- [x] 9.5 Confirm every write point states both the `telemetry.mode` gate and the fire-and-forget rule,
  and that no write point anywhere describes reading the ledger before writing to it.
- [x] 9.6 Walk through the `status` output for three states — mode off; mode on with no store; mode on
  with one unclosed run — and confirm each is described unambiguously in the skill.
- [x] 9.7 Confirm the off-path claim by inspection: with `telemetry.mode` unset, every write point's
  documented first action returns before any filesystem access.
