# Design — 0032_01_agent-telemetry-tracking

Deeper drill-down behind `proposal.md > Design`. Everything here is a **prompt-contract** design: the
deliverables are skill/command/spec documents plus one small change to `workflows/ptp-full-apply.js`.

## 1. Component map

| Component | Path | Responsibility |
|---|---|---|
| Telemetry skill | `skills/ptp-telemetry/SKILL.md` | **Single source of truth.** Config resolution, store layout, ledger record shape, append protocol, CSV dual-write, gate + never-fail rule, `status` methodology. |
| Telemetry command | `commands/telemetry.md` | Thin wrapper. Parses the subcommand, invokes the skill, STOPs. Restates nothing. |
| Spawn-boundary write point | `skills/ptp-run-at-model/SKILL.md` | Opens the run before the spawn, closes it at the relay. **References** the record shape; never restates it. |
| Codex call-site write point | `skills/ptp-codex-mode/SKILL.md` | Brackets the read-only `codex exec` process window. References only. |
| Workflow fan-out timing | `workflows/ptp-full-apply.js` | Measures per-`agent()` wall time and returns it. Writes nothing. |
| Workflow launcher append | `skills/ptp-full-apply/SKILL.md` | Has `Bash`; appends one ledger run per measured agent from the workflow's return value. References only. |
| Config writer registration | `skills/ptp-config/SKILL.md`, `commands/config.md` | Registers `telemetry.mode` / `telemetry.root` as settable parameters. |

The single-source-of-truth split is the load-bearing decision: **exactly one file defines the record
shape.** Every other file points at it. This mirrors how `ptp-codex-mode` owns the flag-append rule and
`ptp-branch-guard` owns branch safety, and it is what keeps the record from drifting across five
documents as slices 2–4 add columns.

## 2. Why the ledger is two lines per run, not one

The obvious record is one line per run, written once at close. It was rejected for a specific reason:
a run that never closes (session killed, agent crashed, `/ptp:apply` interrupted) would then leave **no
trace at all**, and the very sessions most worth investigating are the ones that die. Writing the open
line up front means a crashed run is still visible — as `outcome=unclosed`.

The alternative repair — write one line at open, then rewrite it at close — requires read-modify-write,
which under concurrent agents is a lost-update race. Two append-only lines paired by `run_id` gives
crash visibility *and* keeps every write a single atomic append. The cost is that the reader must pair
lines, which is a few lines of grouping logic in a read-only path.

```
{"run_id":"…","epic":"0032","command":"/ptp:apply","t_start":"2026-07-26T09:14:02.113Z", "t_end":"", "outcome":""}
{"run_id":"…","epic":"0032","command":"/ptp:apply","t_start":"2026-07-26T09:14:02.113Z", "t_end":"2026-07-26T09:31:47.902Z","outcome":"completed"}
```

Both lines carry the full field set, so the CSV row for a closed run is the close line verbatim — no
join needed to produce the flat view, only to detect unclosed runs.

## 3. Data flow

```
ptp command (any)
  │
  ├─ ptp-run-at-model step 3–4   resolve target, resolve { main, reviewer }
  │     ↓  (epic, change_id, command, phase, agent_role, cli now all known)
  ├─ [OPEN]  append open line ────────────────► openspec/telemetry/<epic>/runs.ndjson
  │                                              (NDJSON only — an open line gets no CSV row)
  ├─ step 5  spawn foreground subagent  ──or──  codex exec -s workspace-write
  │            (blocking)                          (blocking)
  ├─ step 6  Relay: completed | refused | needs-human-action
  └─ [CLOSE] append close line, outcome = the relayed terminal state
        ├────────────────────────────────────► openspec/telemetry/<epic>/runs.ndjson
        └────────────────────────────────────► runs.csv (one row, dual-written per close)
```

The open point is chosen because it is the earliest moment where *every* ledger field is knowable:
step 4 resolves the main-agent identity that determines `cli` and `agent_role`. (The resolved model is
*not* part of this argument — step 3 resolves it only on the `main=claude` branch, `main=codex` sources
model and effort inside step 5, and `model` is not one of the twelve fields.) Opening any earlier would
force fields to be back-filled, which would reintroduce
read-modify-write. The close point is chosen because step 6 is the **single funnel** both branches
return through — bracketing at the two per-branch return sites instead would duplicate the contract and
risk one branch drifting.

## 4. The workflow constraint, and why it dictates the design

`workflows/ptp-full-apply.js` has no `import`/`require` anywhere and uses only the injected globals
`agent()`, `log()`, and `args`. There is no `fs`, no `child_process`, no `process`. This is not a
preference — the sandbox does not expose them. Consequences:

- The workflow **cannot** write the ledger — and, for the same reason, cannot *gate* itself: reading
  `telemetry.mode` needs a filesystem it does not have. So the gate moves outside: the launcher resolves
  the mode and passes a top-level boolean in `args`, exactly as it already passes `fast`, and the
  workflow's strict `=== true` check keeps the off path's prompts and result records byte-identical.
  Without this the "byte-identical when off" guarantee would be false, since a `run_id` injected into an
  agent prompt changes that prompt whether or not telemetry is on.
- So the workflow's only job is *measurement*: capture a timestamp either side of each
  `await agent(...)` and surface it. Because a story runs **two** `agent()` calls (apply, then review),
  the measurement is attached **per agent, not per story**: the per-story result record gains a
  `timings` array — `[{ run_id, t_start, t_end, agent_label }, …]`, one entry per `agent()` call in call
  order, with `agent_label` being the `label` the workflow already passes to `agent()` (`apply:<id>`,
  `review:<id>`). The property is named here because the workflow produces it and the launching skill
  consumes it from a different file; leaving the shape implicit invites the two to drift. A flat triple
  on the
  story record would silently collapse the two windows into one and make "one ledger run per measured
  agent" unachievable. The halted path keeps its entry too: when the apply agent does not reach
  `completed` the loop breaks, and that story's apply window is exactly the one worth inspecting. The
  launching session — `skills/ptp-full-apply/SKILL.md`, which has `Bash` — appends the rows once the
  workflow returns.
- The rows the launcher appends are therefore **post-hoc**: both the open and the close line are
  written after the fact, carrying the window the workflow measured. This is the one write point that
  cannot honor "open line before the observed work begins", and the ledger contract names it as the
  single exception rather than leaving the rule quietly violated.
- The launcher also owns the outcome mapping, since the workflow's agents speak their own enums:
  apply `completed` and review `BOTH_PHASES_DONE` → `completed`; apply `blocked` and review
  `PHASE1_CAP`/`PHASE2_CAP` → `needs-human-action` (each halts pending a human); apply `failed` →
  `refused`; a `null` or unparseable result → `needs-human-action`. No case is left unmapped, so no
  workflow-derived close line can carry an empty `outcome`.
- The trade-off this accepts: if the workflow is interrupted mid-run, its rows are lost entirely
  (nothing was written yet), where the `ptp-run-at-model` path would have left an open line. The
  belt-and-braces mitigation is that the spawned `ptp:ptp-apply` / `ptp:ptp-review` agents **do** have
  `Bash` and can write their own open line under the injected `run_id`. That write is deliberately
  scoped to **one open line only** — no close line, no CSV row — so it buys crash visibility without
  double-counting: the launcher stays the sole close/CSV writer, `runs.csv` keeps one row per closed
  run, and the reader's `run_id` reduction collapses the two open lines into one run. Being optional is
  therefore harmless; an agent that writes nothing costs only that visibility.
- Hard constraint carried forward: the workflow must keep importing nothing and calling only `agent()`
  and `log()`, and `meta.name` must stay unqualified (`ptp-full-apply`) per the `workflow-packaging`
  capability, while `agentType` values stay `ptp:`-qualified.

`ptp-full-apply`'s loop is strictly sequential today (`for` with `await`), so run windows never overlap
and `(session_id, window)` attribution is exact. If it is ever made concurrent, windows overlap and the
join becomes ambiguous — recorded in the brainstorm as `[RISK-A]`. It is a *future* risk, not a blocker
here, because this slice's ledger records the window explicitly rather than inferring it.

## 5. Attribution edge: `agent_role` and `cli`

`agent_role` is derived, not guessed:

| Where the row is written | `agent_role` | `cli` |
|---|---|---|
| Outer session around a whole ptp command † | `main` | `claude` |
| `ptp-run-at-model` around its one foreground spawn | `subagent` | `claude` if `main=claude` |
| `ptp-run-at-model` `main=codex` shell-out | `main` | `codex` |
| `codex exec -s read-only` reviewer call site | `codex` | `codex` |
| `ptp-full-apply` per-story `agent()` | `workflow-agent` | `claude` |

† **Reserved, not delivered here.** This slice has exactly three write points — `ptp-run-at-model`, the
read-only `codex exec` sites, and the `ptp-full-apply` fan-out — and none of them emits an
outer-session row. The row is listed so the `agent_role` enum reads completely and so a later slice that
wants whole-command windows has a defined shape to fill; no task in this change produces it.

Note the asymmetry: `main=codex` is still `agent_role=main` (it is the main implementer, per
`ptp-run-at-model`'s ownership of the write-capable `workspace-write` site) while the read-only reviewer
is `agent_role=codex`. Collapsing the two would make "how long does the reviewer take?" unanswerable,
which is one of the questions the epic exists to answer.

The remaining fields are derived just as explicitly — none is invented at the write point:

| Field | Derivation | When unavailable |
|---|---|---|
| `run_id` | Minted **once** at the run's earliest known boundary — normally by the side that writes the open line, but by the *workflow* in the fan-out case, where it measures the window yet writes no file — then **propagated** to every writer. Default scheme: the join `<agent_label>\|<t_start>\|<session_id>` | any minting scheme is valid, including a random nonce — propagation, not reproducibility, is what matters |
| `session_id` | The ambient Claude Code session id **of the writing session** — including for a Codex window, which is written by the bracketing Claude session | empty string only if the writer genuinely has none |
| `command` | The ptp command being observed, e.g. `/ptp:apply` | empty command, `phase` falls to `other` |
| `phase` | The command→phase table below | `other` |
| `agent_label` | `<work>:<id>`, e.g. `apply:0032_01` — the same `label` the workflow already passes to `agent()` | empty string |
| `epic` / `change_id` | The change id resolved per `skills/ptp-change-selector/SKILL.md` §1 | `_unattributed/`, `change_id` empty |

The command→phase mapping, enumerated here so it is not left implementation-defined:

| `phase` | Commands |
|---|---|
| `brainstorm` | `/ptp:brainstorm`, `/ptp:brainstorm-only`, `/ptp:brainstorm-full`, `/ptp:review-brainstorm`, `/ptp:review-brainstorm-full` |
| `plan` | `/ptp:plan`, `/ptp:plan-multiple`, `/ptp:full-plan`, `/ptp:prd`, `/ptp:prd-full`, `/ptp:review-prd*`, `/ptp:review-plan*`, `/ptp:effort`, `/ptp:analyze` |
| `apply` | `/ptp:apply`, `/ptp:full-apply` |
| `review` | `/ptp:review`, `/ptp:review-full`, `/ptp:review-loop`, `/ptp:codex-review*` |
| `archive` | `/ptp:archive`, `/ptp:archive-force` |
| `deploy` | `/ptp:deploy`, `/ptp:deploy-master`, `/ptp:deploy-pr-approved`, `/ptp:merge-to-master`, `/ptp:archive-and-deploy` |
| `other` | everything else — `/ptp:status`, `/ptp:config`, `/ptp:version`, `/ptp:master`, `/ptp:telemetry`, and any command not listed above |

A **multi-phase** command (`/ptp:full`, `/ptp:full-apply`, `/ptp:archive-and-deploy`) is not one row: each
of its ledger runs takes the phase of the work that run actually covers — a `ptp-full-apply` apply agent
records `apply`, its review agent records `review` — which is exactly why `phase` sits on the run rather
than on the command. Any command absent from the table is `other`; the fallback is never an error.

`run_id` is the load-bearing one. Section 4's belt-and-braces fallback has **two writers** — the
launching skill and the spawned agent — recording the same run, and the "doubly-written run collapses"
guarantee only holds if both write the *same* id. Independent derivation cannot deliver that: each
writer brackets the run at its own instant, so each would compute a different `t_start` and therefore a
different id. The id is therefore minted once, at the point the run opens, and **passed along** — in the
fan-out case the workflow mints it when it captures `t_start`, injects it into the spawned agent's
prompt, and returns it in the timing entry the launcher appends from. Note that this is an argument for
*propagation*, not against randomness: a once-minted random nonce propagates just as well. The
`<agent_label>|<t_start>|<session_id>` default is chosen only because it is legible when grepping the
ledger by hand; a minter that cannot rule out two runs sharing a label and a millisecond appends a short
random suffix.

## 6. CSV mechanics

`runs.csv` carries one header row written once at file creation, then one row per **close** line, in the
same field order as the NDJSON record. Hygiene rules, all load-bearing on Windows:

- RFC-4180 quoting; embedded quotes doubled. Embedded line breaks are handled by *prevention*, not by
  RFC-4180's quoted-newline form: no ledger field may contain a CR or LF (the writer strips them), so
  every record is exactly one physical line in both the NDJSON and the CSV. The fields are ids, enums,
  and timestamps — nothing free-form — so nothing is lost by the restriction, and the line-per-record
  invariant that the reader and every `wc`-style count depend on holds unconditionally.
- The header (and the BOM) is written once, by whichever writer initializes the file. A bare exclusive
  create on `runs.csv` is not enough: it prevents a second header but not a data row landing in the
  window between the create and the header write, which would leave the file's first physical line as
  data — exactly what Excel would take for the column names. So initialization goes through a temp file
  in the same directory holding the BOM + header, moved into place with a create-only (no-clobber)
  rename; the loser of that rename discards its temp file and appends its data row, and a writer that
  finds the file present skips initialization. Data rows stay pure appends. A reader still skips a
  stray duplicate header row rather than parsing it as data.
- UTF-8 **with BOM**, so Excel on Windows detects the encoding.
- CRLF line endings, which is why a `.gitattributes` carrying `*.csv -text` must sit **inside the store
  root** — a consumer repo's own `text=auto eol=lf` default would otherwise normalize the file in the
  index and the BOM alone would not save it. The file is created by the writer alongside the store's
  `.gitignore`, not added to ptp's own root `.gitattributes`: ptp gitignores `/openspec/` and ships only
  `commands/`, `skills/`, `workflows/`, `agents/`, and `.claude-plugin/`, so a root-level entry here
  would govern nothing in ptp and would not exist at all in the repos that hold a store. Being
  per-directory, it also follows a customized `telemetry.root` for free.

The two appends are independent and both fire-and-forget, so the CSV is **best-effort current, not
guaranteed identical**: one can succeed while the other is swallowed. That is acceptable precisely
because the NDJSON is authoritative — a divergence is rebuildable, not lost data — and nothing in ptp
reads the CSV or depends on the two being in step. Claiming the CSV is "always" current would be an
overclaim two unsynchronized writes cannot support.

The CSV is a **materialized view**: the NDJSON is authoritative. That framing matters for slice 2,
which introduces `export` to regenerate the flat view deterministically. Nothing in this slice
depends on the CSV being reconstructible, but nothing in this slice makes it non-reconstructible either.

## 7. Failure and gate ordering

The order is fixed and every write point states it identically:

1. Resolve `telemetry.mode` (forgiving). An unreadable, unparseable, or out-of-enum layer leaves the
   value the prior layer resolved; `off` is the result only when no layer validly set a value. An
   invalid project layer therefore does **not** cancel a valid global `on`.
2. If not `on` → return immediately. **No** directory creation, **no** file touch, no output.
3. Resolve `telemetry.root` (forgiving, and layered exactly like the mode: an absolute path, a `..`
   segment, or a root-resolving value makes *that layer's* value invalid, so it is ignored and the prior
   layer's valid value stands; the `openspec/telemetry` default applies only when no layer was valid).
4. Resolve the epic. Unresolvable → `_unattributed/`.
5. Create directories lazily, and create the store root's `.gitignore` / `.gitattributes` if either is
   absent — on **every** gated write, not only on the write that happens to create the directory, so a
   pre-existing or customized root is not left without a policy. Both are create-if-absent; an existing
   file is left alone. Append the line.
6. Any error in 3–5 → swallow, proceed with the ptp command unchanged.

Step 2 is what makes the default byte-identical to today: with the key absent, the sequence exits before
touching the filesystem at all. Step 6 is what makes telemetry non-load-bearing — an observability
feature that can fail a pipeline is worse than no observability feature.

One writer varies step 1–2 rather than performing them: a spawned `ptp-full-apply` agent takes
possession of an injected `run_id` as its **delegated** gate, because the workflow mints and injects one
only when the launcher had already resolved the mode to `on`; an agent handed no id writes nothing.
Steps 3–6 apply to it unchanged. This is the only delegated gate, and it exists because that agent is
one remove from the session that read the config.

## 8. Testing approach

This repo ships no test framework (no `package.json`, no test directory), and the deliverables are
contract documents. Verification is therefore assertion-by-inspection, in the style the existing specs
already use in their `#### Scenario:` blocks:

- `npx -y openspec validate 0032_01_agent-telemetry-tracking --strict` passes.
- `grep` assertions that the record shape appears in exactly one file and is referenced (not restated)
  by the other four.
- `git diff -- .gitignore .gitattributes` is empty (the store carries its own policy files; this repo's
  root git files are untouched), and `git check-attr eol -- workflows/ptp-full-apply.js` still reports
  `eol: lf`.
- `grep` assertion that `workflows/ptp-full-apply.js` still contains no `require`/`import`/`fs`.
- A manual walk-through of the `status` output shape for three states: mode off, store absent, store
  present with one unclosed run.

## 9. Rollback

Delete `<telemetry.root>/` (including its writer-created `.gitignore` / `.gitattributes`), remove the
`telemetry` block from config, and revert the edited documents — `skills/ptp-run-at-model/SKILL.md`,
`skills/ptp-codex-mode/SKILL.md`, `skills/ptp-full-apply/SKILL.md`, `workflows/ptp-full-apply.js`,
`agents/ptp-apply.md`, `agents/ptp-review.md`, `skills/ptp-config/SKILL.md`, `commands/config.md`,
`README.md`, and the two `.claude-plugin/` manifests
— then delete the two new files `skills/ptp-telemetry/SKILL.md` and `commands/telemetry.md`. No
repository-root git file was touched, so none needs reverting. Nothing in the pipeline reads telemetry data, so there is no dependent surface to unwind and
no data migration in either direction.
