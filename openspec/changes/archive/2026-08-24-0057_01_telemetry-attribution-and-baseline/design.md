# Design — 0057_01_telemetry-attribution-and-baseline

`proposal.md > Design` is the summary. This file carries the parts an implementer cannot re-derive: the
exact placement of the new write point, the record schema, the counting rule, and the invariants that
keep the measurement honest.

## 1. What already exists, and the one hole

| Concern | Status today | Source |
|---|---|---|
| Ledger carries `command`, `phase`, `change_id`, `epic` | Exists | `openspec/specs/telemetry/spec.md` — *The run ledger is append-only…* |
| Spans inherit that attribution from the containing run | Exists | *Spans are attributed to ledger runs…* |
| `spans.csv` carries the attribution columns | Exists | *The span CSV has a fixed 26-column schema* |
| Implementation | Exists | `scripts/ptp-otel-sink.js` (`ATTRIBUTION_FIELDS`) |
| A run row for the outer session of a command | **Missing — reserved** | ledger requirement: "`main`/`claude` … reserved for a future whole-command outer-session row and is emitted by no write point in this change" |
| Tokens totalled per command / phase / change | **Missing** | `report` breaks down *time*; `analyze` renders a work breakdown |
| A recorded baseline, or any word corpus | **Missing** | nothing in the repository |

Consequence of the hole: outer-session model rows fall inside no run window and are written to
`<telemetry.root>/_unattributed/`. The local store contains only that directory. The bracket closes the
part of this hole that a write point can reach — everything from `ptp-run-at-model` step 4 onward — and
§2.5 records the part that no write point can reach.

## 2. The outer-session command bracket

### 2.1 Placement

`skills/ptp-run-at-model/SKILL.md` step 4 already holds three ordered actions: resolve roles → telemetry
auto-start preamble → ledger open for the spawned main run. The bracket's **open** line is appended
between the preamble and that existing ledger open. Rationale for that exact position:

- It is after the preamble, so the receiver is already listening.
- It is before the subagent ledger open, so the bracket's `t_start` is strictly earlier than every inner
  run's `t_start` — which is what makes the innermost-window rule select the inner run for inner spans.
- It reuses the preamble's single resolution of `telemetry.mode`; the skill's guarantee that the off
  path performs exactly one layered config read is preserved because the bracket resolves nothing of its
  own.

The **close** line is appended at the point the skill relays the main run's terminal result, **after**
that same step's existing ledger close for the spawned run and before the outer session reports. That
ordering is not cosmetic: it is what makes the bracket's window strictly enclose the inner run's, which
is the sole premise of §2.4 below. `outcome` is the relayed state, mapped straight through (`completed` / `refused`
/ `needs-human-action`), exactly as the existing subagent close does.

### 2.2 Field values

| Field | Value |
|---|---|
| `agent_role` | `main` |
| `cli` | `claude` |
| `agent_label` | `command-<name>:<change_id>` — e.g. `command-plan:0057_01`; `<change_id>` empty for an epic-level or unresolved invocation, giving `command-backlog-run:` |
| `command`, `phase`, `epic`, `change_id`, `session_id`, `run_id` | derived by the ledger requirement's existing rules, unchanged |

`run_id` is minted once by the opening site and propagated to the close, per the existing minting rule.
It is a **different** `run_id` from the subagent run's.

### 2.3 Why `command-<name>` and not `<name>`

The report derives review-loop iteration numbering by grouping runs that share `change_id`, `command`,
`phase`, and `agent_label`. `agent_role` is **not** in that key. A bracket labelled `plan:0057_01` would
therefore be grouped with the subagent row of the same command and counted as an extra iteration, and a
review loop at the configured cap would trip the "more runs than the cap allows" footer flag on every
run. Prefixing the `<work>` half removes the collision without touching the report's grouping rule, and
keeps the ledger's `<work>:<id>` shape.

### 2.4 No double counting

The receiver attributes each trace group to the candidate run whose window contains **every** span in
the group, choosing the candidate with the latest `t_start` (tie-broken by smallest `run_id`). The
bracket opens before and closes after every inner run of the same session, so:

- a span inside an inner run's window has two candidates and the inner one normally wins — it keeps its
  own role/CLI pair (`subagent`/`claude` for the `main=claude` spawn, `main`/`codex` for the `main=codex`
  shell-out) and its finer label;
- a span in the outer session only has the bracket as its sole candidate;
- every span still resolves to exactly one run.

**The millisecond tie, and why it is harmless here.** "Opens before" is ordering, not strict inequality:
ledger timestamps carry milliseconds, so a bracket open and the inner open appended microseconds apart
can share a `t_start`. The rule then falls to the smallest `run_id`, and under the ledger's default
minting scheme (`<agent_label>|<t_start>|<session_id>`) `command-plan:…` sorts before `plan:…`, so on a
tie the **bracket** wins and the inner span is attributed one level coarser than intended. That costs
the report's role/label breakdown some resolution; it costs this baseline nothing, because the bracket
and the run it encloses carry the **same** `command`, `phase`, `epic`, and `change_id`, which are the
only three groupings the baseline reads. The partition is unaffected either way — the span still
resolves to exactly one run. Two **nested brackets** cannot tie this way at all: an outer command must route, run its preamble, and
reach `ptp-run-at-model` step 4 before an inner one can start, so their opens are separated by whole
turns, not microseconds. Tightening the attribution rule to prefer the narrower window would be a change
to an existing shared rule and is explicitly out of scope (see `proposal.md > Non-goals`).

Summing `output_tokens` grouped by run is therefore a partition of the in-window rows, and the baseline's
per-command totals cannot double-count. This is an existing property being relied on, not new logic —
the implementation adds no attribution code.

### 2.5 Nesting and non-funnel commands

- **Nesting.** When a ptp command invokes another inline in the same session, two brackets may be open
  simultaneously. Both are written. The inner one has the later `t_start` and wins containment for the
  spans it encloses. No writer reads the ledger to decide whether to open a bracket — doing so would
  break the "no writer ever reads the ledger before writing" invariant that makes concurrent appends
  safe.
- **Non-funnel commands.** A command that does not route main work through `ptp-run-at-model` (for
  example `/ptp:backlog-run`, whose unwrapped outer-session execution contract is deliberate) gets no
  bracket. Its outer-session spans stay in `_unattributed/`. This is stated in `ptp-telemetry` and made
  visible by the record's coverage figure, rather than being silently absorbed.
- **Rows that precede the bracket's own open.** The bracket cannot enclose what happens before it is
  written, and its earliest possible write point is inside `ptp-run-at-model` step 4. The routing turn
  that selected the command, and the command/skill **description** inventory Claude Code loads before
  any skill body runs, therefore stay outside every run window and stay in `_unattributed/`. This is a
  structural limit, not an implementation gap — no ptp-authored line executes before the model has
  already read the descriptions — and it is deliberately **not** papered over: §2 does not claim the
  description surface, the coverage figure quantifies what is left out, and the word corpus (§3.2, which
  counts `descriptionWords` separately for exactly this reason) is the program's measurement of that
  surface. What the bracket does capture is the outer-session work strictly **between** its two lines —
  which begin after the preamble, not inside it: the spawn, the relay's own processing, and any
  outer-session model turn in between.
- **Rows that follow the bracket's own close.** The limit is symmetric at the other end. The close is
  appended at the relay, before the outer session reports, so the final reporting turn — the model call
  that renders the command's summary to the user — falls **after** `t_end` and stays unattributed. It
  cannot be otherwise: no ptp-authored line runs after the session's last output, so there is no later
  point at which a close could be written. The bracket is therefore honestly a window over the command's
  *machinery*, not over the literal first-to-last byte of its session; §2.4's partition and the
  per-command totals are unaffected, since an unenclosed row is simply not counted rather than
  miscounted.
- **Trace groups that straddle either line.** Attribution is per *trace group*, not per row: the rule
  picks a run only when its window contains **every** span of the group. A group spanning the bracket's
  open or close therefore resolves to no run and stays in `_unattributed/` even though some of its rows
  sit inside the window. Widening the bracket or splitting the group to capture them would change the
  shared attribution rule — an explicit non-goal — so this is counted as coverage loss and left visible
  in the coverage figure, like the other three limits.

### 2.6 Where the definition lives in `ptp-telemetry`, and the one table it forces open

The bracket is a **write point at `skills/ptp-run-at-model/SKILL.md`**, so its definition belongs in
that skill's §6 *Write points* — as a new §6.5 beside §6.1's spawn boundary — and not in a new trailing
section after the extracted-leaf redirect stubs. §6's own intro states that each write point carries its
§5 gate and its fire-and-forget rule at its own site; a bracket defined outside §6 would leave that
enumeration incomplete for the one file that already appears in it. `6.5` is a **new** number, so §0.3's
freeze (numbers never change, a vacated number is never reused) is untouched.

That placement forces exactly one other edit in the same file, and it is not optional: §3.3's
write-point → `agent_role`/`cli` table currently carries a `*(reserved)*` row for `main`/`claude` plus
the sentence "The reserved row is **emitted by no write point in this change**." The spec delta this
change ships replaces that reservation with "SHALL be emitted by exactly one write point — the
outer-session command bracket — and by no other", so leaving §3.3 as it stands would ship a skill that
contradicts its own capability spec. §3.3's row is repointed at §6.5 and its note rewritten; nothing
else in §3.3 moves.

## 3. `scripts/ptp-token-baseline.js`

Plain Node, no dependencies, no network, read-only except for the one record `capture` writes — matching
`scripts/ptp-otel-sink.js` and `scripts/ptp-telemetry-analyze.js`.

### 3.1 Subcommands

| Invocation | Effect |
|---|---|
| `corpus [--json]` | Word counts for prompts and representative artifacts. Reads only. |
| `tokens --from <iso> --to <iso> [--root <dir>] [--json]` | Attributed model-token aggregation over `[from, to)`. Reads only. |
| `capture --name <name> --from <iso> --to <iso> [--export-ran]` | Writes `baselines/<name>.json`. Fails if it exists. `<name>` matches `^[A-Za-z0-9][A-Za-z0-9._-]*$`. |
| `verify <record-path>` | Recomputes recorded word counts; exit 1 on any drift. |
| `--selftest` | Runs assertions over fixtures in a temp directory; exit non-zero on failure. |

### 3.2 Counting rule v1

1. Read the file as bytes; decode UTF-8; strip a leading BOM.
2. Normalize CRLF and lone CR to LF.
3. Words = the number of maximal runs of non-whitespace characters (equivalent to `wc -w`).
4. For `commands/*.md` and `skills/*/SKILL.md`, split on the closing `---` of YAML frontmatter — the
   frontmatter is the block between a `---` on line 1 and the next line that is exactly `---`. The
   extracted `description` value defined in step 5 — and nothing else in the frontmatter — supplies
   `descriptionWords`; everything **after** the closing `---` supplies `bodyWords`. Every other
   frontmatter key is counted in neither figure. A file with no frontmatter, or whose frontmatter carries
   no top-level `description` key, has `descriptionWords: 0`.
5. The `description` value is extracted by a **pinned rule, not by a YAML library**, so the count is
   reconstructable without naming a parser version: take the first line inside the frontmatter matching
   `^description:[ 	]*`; its remainder is the value, extended by every following line that is more
   indented than the key (folded and literal block scalars `|`/`>` included, with the block indicator and
   any chomping character dropped) and terminated by the next line at column 0 or by the closing `---`.
   If the resulting value begins and ends with a matching `'` or `"`, those two characters are stripped
   and nothing else is unescaped. Newlines inside the value are whitespace like any other, so the
   folded/literal distinction cannot change the count. Any other `description:` occurrence — nested under
   another key, or inside the body — is ignored.
6. Record `path` — repo-relative and forward-slash-separated on every platform, so a record captured on
   Windows verifies elsewhere — `sha256` of the **normalized** bytes (steps 1–2), and the counts. The
   hash is deliberately over the normalized form: a pure line-ending or BOM change is not content drift
   and must not be reported as such, so "changed" throughout means *different normalized bytes or a
   different count*, never a raw-byte difference.

The rule is versioned (`countingRule: 1`). A later slice comparing against this baseline MUST use the
same version; changing the rule requires a new baseline, never a re-count of the old one.

### 3.3 Representative change set (frozen)

| Category | Change |
|---|---|
| trivial | `openspec/changes/archive/2026-08-23-0056_01_ptp-analyze-opus-high` |
| standard | `openspec/changes/archive/2026-08-05-0052_01_review-convergence-marker` |
| cross-cutting | `openspec/changes/archive/2026-08-09-0054_02_rename-review-markers-to-stages` |
| migration | `openspec/changes/archive/2026-08-02-0046_04_board-setup-docs-and-migration` |
| security | `openspec/changes/archive/2026-08-03-0050_01_retire-temp-file-body-admission` |
| concurrency | `openspec/changes/archive/2026-07-31-0044_01_telemetry-substrate-core` |

Counted artifacts per change: `proposal.md`, `design.md`, `tasks.md`, `brainstorm.md`, `TLDR.md`,
`effort.md` — the six recurring artifacts the analysis measures. Spec deltas are excluded, matching the
analysis's "excluding normative spec deltas". A missing file is recorded as `missing`, never as `0`.

### 3.4 Token aggregation

- Source: exactly `<telemetry.root>/<dir>/spans.csv` for each immediate child directory `<dir>`,
  `_unattributed/` included — the one canonical materialized view the store layout defines, never a
  `spans*.csv` glob. A glob would sweep in a stale copy or a hand-made backup (`spans.csv.bak`,
  `spans-old.csv`) and double-count its rows into a record that is then frozen. `telemetry.root` resolves
  layered exactly as the telemetry skill defines, overridable with `--root`.
- Filter: rows whose `span_kind` is in the substrate's closed LLM pair — `llm_request` or
  `api_request`, the two kinds the span record populates `input_tokens`/`output_tokens` for — and
  whose `start_ts` parses and lies in `[from, to)`. Both kinds matter: the substrate records that
  this build of Claude Code emits its token-bearing events as `claude_code.api_request`, so
  filtering on `llm_request` alone would silently yield a zero baseline.
  A row with an unparseable or empty `start_ts` is counted into an `undated` bucket and reported, never
  dropped silently and never assigned to the window.
- Metric: sum of `output_tokens`, grouped three ways — by `command`, by `phase`, by `change_id`.
- Coverage: `attributedTokens / (attributedTokens + unattributedTokens)`, alongside `attributedRows` —
  the **count** of in-window dated LLM rows that resolved to a run. The row count is what decides
  `telemetry.status` (`pending` iff it is zero), because an attributed row may legitimately carry zero
  output tokens; the token sums are figures, never the presence test. The two buckets partition the
  in-window rows by **one** predicate evaluated per row, so no row is added twice: a row is
  **unattributed** when it comes from an `_unattributed/` file **or** carries an empty `command` — the
  two conditions overlap on almost every real row, and reading them as two additive contributions would
  double the denominator — and **attributed** otherwise. `ratio` is `null`, never `0.0`, when the
  denominator is zero: `0/0` is unknown, and §3.6's never-fabricate invariant forbids presenting it as a
  number.
- Input tokens: summed and emitted as
  `{ "inputTokens": <n>, "excluded": true, "reason": "cache-affected; see analysis §Evidence" }`. They
  never enter any headline figure.

Ordering constraint: `/ptp:telemetry export` re-derives the CSVs from the authoritative raw store, so
`capture` is run after an `export` and records the source file list with SHA-256. The tool does not
re-derive rows itself — that would fork the source-to-column mapping table the telemetry spec requires
the receiver and `export` to share.

`exportRanBefore` records that ordering **honestly rather than by assumption**. The tool cannot observe
whether `export` ran, so it never asserts that it did: the field is `true` only when the caller passes
`--export-ran`, and `null` otherwise. The flag attests a **successful** export — one that exited 0, not
one that was merely attempted and refused (`export` declines while an identity-matching receiver is
live) — so a caller who cannot show that exit code omits it. Hard-coding `true` would freeze an unverifiable historical claim
into an immutable record — the same defect §3.6's never-fabricate invariant rules out for missing files
and undated rows. The recorded source paths and their SHA-256 remain the auditable evidence either way.

### 3.5 Record schema (`baselines/<name>.json`)

(Illustrative shape. `telemetry.exportRanBefore` is `true` only when `--export-ran` was passed and
`null` otherwise; `telemetry.coverage.ratio` is `null` whenever its denominator is zero.)

```json
{
  "schema": 1,
  "name": "ptp-token-reduction-2026-08",
  "frozen": true,
  "capturedAt": "2026-08-24T00:00:00.000Z",
  "gitRef": "<40-hex sha>",
  "countingRule": 1,
  "window": { "from": "<iso>", "to": "<iso>" },
  "telemetry": {
    "status": "captured | pending",
    "reason": "<present only when pending>",
    "exportRanBefore": true,
    "sources": [{ "path": "<p>", "sha256": "<h>" }],
    "outputTokens": { "total": 0, "byCommand": {}, "byPhase": {}, "byChangeId": {} },
    "inputTokens": { "total": 0, "excluded": true, "reason": "cache-affected" },
    "coverage": { "attributedTokens": 0, "unattributedTokens": 0, "attributedRows": 0,
                  "ratio": null, "undatedRows": 0 }
  },
  "corpus": {
    "prompts": [{ "path": "<p>", "sha256": "<h>", "descriptionWords": 0, "bodyWords": 0 }],
    "changes": [{
      "category": "trivial", "changePath": "<p>",
      "artifacts": [{ "path": "<p>", "sha256": "<h>", "words": 0, "status": "counted | missing" }],
      "totalWords": 0
    }],
    "totals": { "commandBodyWords": 0, "skillBodyWords": 0, "descriptionWords": 0, "artifactWords": 0 }
  },
  "proxyMetric": "corpus.totals"
}
```

### 3.5a Two rules the record's own shape depends on

**`<name>` is a bare basename.** The tool's one write is guaranteed to land under `baselines/`, and that
guarantee is only as strong as the name it is given: `--name ../outside` would otherwise escape the
directory the invariant names. `<name>` therefore SHALL match `^[A-Za-z0-9][A-Za-z0-9._-]*$` — no path
separator, no `.` or `..` — and `capture` additionally resolves the target and refuses unless its parent
directory is the resolved `baselines/`. A rejected name exits non-zero and writes nothing.

**`verify` compares recorded *state*, not recorded presence.** A record legitimately carries artifacts
whose status is `missing` — the frozen change set as it stands locally has exactly two, `brainstorm.md`
and `TLDR.md` of the migration change. Verification is therefore per entry against what was recorded:
an entry recorded `counted` verifies as **matching** when the file is present with the same SHA-256 and
count, **changed** when it is present with different **normalized** bytes or a different count (§3.2
step 6 — a pure CRLF or BOM change is not drift), and **missing** when it has disappeared; an
entry recorded `missing` verifies as **matching** when it is still absent and **changed** when it has
since appeared. `verify` exits 0 only when every entry verifies as matching — so a freshly captured
record always verifies clean, and a later disappearance or reappearance is still caught.

### 3.6 Invariants

1. **Frozen.** `capture` never overwrites. A second capture requires a different `--name`; the tool
   exits non-zero and writes nothing when the target exists. The refusal is enforced by an **exclusive
   create** (`fs.writeFileSync(..., { flag: 'wx' })`), not by a check-then-write: two captures racing on
   one name would otherwise both observe an absent target and the second would clobber the first. An
   `EEXIST` from that create *is* the refusal path.
2. **Pending is honest, not fatal.** Zero attributed in-window LLM rows ⇒ `telemetry.status = "pending"`
   with the reason, `corpus` fully populated, exit 0. The word corpus is then the operative proxy —
   exactly the fallback the analysis's acceptance criteria name.
3. **Never fabricate.** A missing file is `missing`; an unparseable timestamp is `undated`; an absent
   telemetry store yields `pending`. No zero ever stands in for an unknown.
4. **Read-only outside `baselines/`.** The tool writes nothing else, deletes nothing, and runs no git
   mutation. It reads `git rev-parse HEAD` only to record `gitRef`; a failure records `gitRef: null`.
5. **Comparability.** A later comparison is valid only against the same `countingRule` and the same
   frozen path list. The record carries both so a comparator can assert it.

## 4. Risk the design deliberately accepts

The current local store has no attributed rows, so the first capture will almost certainly land
`telemetry.status = "pending"`. That is the designed outcome, not a failure: the slice's deliverable is
the measurement plumbing plus a recorded baseline, and the analysis explicitly sanctions the word-count
proxy when input-token attribution is unreliable. Once the bracket ships, a later run of `capture` under
a new name can record an attributed window without invalidating this one.
