# Tasks — 0057_01_telemetry-attribution-and-baseline

Paths are relative to the repo root (`E:\git\AlmogMaayan\ptp`). Do **not** commit — ptp defers commits
to `/ptp:deploy`. The record schema is `design.md` §3.5, the counting rule §3.2, the frozen change set
§3.3, the invariants §3.6, and the bracket's placement and field values §2.

This repository has no test harness (no `package.json`, no test directory), so the automated check for
every script behaviour is the script's own `--selftest` mode plus assertions over its JSON output. Build
`--selftest` first and extend it in every later task, so each task ends with a runnable failing-then-
passing check.

## 1. Baseline tool skeleton, counting rule, and self-test

- [x] 1.1 Create `scripts/ptp-token-baseline.js` (plain Node, zero dependencies, matching the style of
      `scripts/ptp-otel-sink.js`) with argument parsing for `corpus`, `tokens`, `capture`, `verify`, and
      `--selftest`, where every subcommand currently exits 1 with `not implemented`. Verify:
      `node scripts/ptp-token-baseline.js` exits non-zero and prints usage naming all five entry points;
      `node -e "require('./scripts/ptp-token-baseline.js')"` does not throw.
- [x] 1.2 Add the `--selftest` harness: it creates a fixture tree under `os.tmpdir()`, runs assertions,
      removes the tree, prints one line per assertion, and exits 1 on the first failure. Seed it with one
      assertion that intentionally fails. Verify: `node scripts/ptp-token-baseline.js --selftest` exits 1.
- [x] 1.3 Implement counting rule v1 exactly as `design.md` §3.2 (UTF-8 decode, BOM strip, CRLF/CR→LF,
      maximal non-whitespace runs, frontmatter `description` counted separately from body, per-file
      `path`/`sha256`/counts). Replace the seed assertion with assertions covering: a BOM-prefixed file,
      a CRLF file (same count as its LF twin), a file with frontmatter (description and body counted
      separately), a file without frontmatter (`descriptionWords: 0`), a file whose frontmatter has no
      `description` key (`descriptionWords: 0`), the five `description` value forms `design.md` §3.2
      pins — bare scalar, single-quoted, double-quoted, a `>`-folded multi-line block, and a `|` literal
      multi-line block — where all five spellings of the same words yield the same `descriptionWords`, and a file of only whitespace
      (`0`). Verify: `node scripts/ptp-token-baseline.js --selftest` exits 0 and prints every assertion
      as passing.
- [x] 1.4 Add a `--selftest` assertion that a `wc -w`-equivalent count is produced for a fixture whose
      expected count is written literally in the assertion, and one asserting `sha256` is stable across
      two calls on the same bytes. Verify: `node scripts/ptp-token-baseline.js --selftest` exits 0.

## 2. `corpus`

- [x] 2.1 Implement `corpus [--json]`: enumerate every `commands/*.md` and `skills/*/SKILL.md`, count
      description and body separately, and enumerate the six frozen representative changes of
      `design.md` §3.3 with their six recurring artifacts each, recording a missing artifact as
      `status: "missing"` and never as `0`. Emit the `corpus` block of `design.md` §3.5, including
      `totals`. Verify: `node scripts/ptp-token-baseline.js corpus --json > corpus.out.json` exits 0 and
      `node -e "const fs=require('fs');const c=JSON.parse(fs.readFileSync('corpus.out.json','utf8'));const got=c.prompts.map(p=>p.path).sort();const want=[].concat(fs.readdirSync('commands').filter(f=>f.endsWith('.md')).map(f=>'commands/'+f),fs.readdirSync('skills',{withFileTypes:true}).filter(d=>d.isDirectory()&&fs.existsSync('skills/'+d.name+'/SKILL.md')).map(d=>'skills/'+d.name+'/SKILL.md')).sort();if(new Set(got).size!==got.length||JSON.stringify(got)!==JSON.stringify(want))process.exit(1)"`
      exits 0; then delete `corpus.out.json`. (A **path-set** comparison, not a count: an equal-length
      output that omits one file and duplicates another would otherwise pass. Recorded paths are
      repo-relative and forward-slash-separated on every platform, which is what makes this comparison
      and `verify`'s recomputation portable. Derived from the
      filesystem, over directories that actually hold a `SKILL.md`, so the check is not defeated by an
      unset environment variable or by a stray file under `skills/`.)
- [x] 2.2 Add `--selftest` assertions over a fixture repo root: a prompt file yields both counts; a
      representative change missing `design.md` yields exactly one `missing` artifact and a total that
      omits it; every category name in the output is one of the six. Verify:
      `node scripts/ptp-token-baseline.js --selftest` exits 0.
- [x] 2.3 Assert the real repository's corpus is non-degenerate: run `corpus --json` and check every
      category is present, `totals.descriptionWords > 0`, `totals.commandBodyWords > 0`,
      `totals.skillBodyWords > 0`, and — the frozen set as it stands locally carries exactly two
      `missing` artifacts, `brainstorm.md` and `TLDR.md` of the migration change `0046_04` — that
      `proposal.md`, `design.md`, `tasks.md`, and `effort.md` are `counted` for all six changes and no
      change has fewer than four `counted` artifacts. Verify: that check exits 0.

## 3. `tokens`

- [x] 3.1 Implement `tokens --from <iso> --to <iso> [--root <dir>] [--json]`: resolve `telemetry.root`
      as the telemetry capability defines (overridable by `--root`), read exactly `<root>/<dir>/spans.csv`
      for each immediate child directory `<dir>`, `_unattributed/` included — the canonical materialized
      view, never a `spans*.csv` glob, which would sweep a stale copy or backup into a frozen record
      (`design.md` §3.4) — with RFC-4180 parsing that tolerates a BOM, CRLF, and a
      stray duplicate header row, filter to LLM rows — `span_kind` in the closed set
      {`llm_request`, `api_request`}, the pair the telemetry substrate populates token columns for — with
      a parseable `start_ts` in `[from, to)`, and
      emit the `telemetry.outputTokens` groupings (`byCommand`, `byPhase`, `byChangeId`), the
      `inputTokens` block with `excluded: true` and its reason, and the `coverage` block including
      `undatedRows`. Classify each row into exactly one coverage bucket with a single predicate
      (unattributed iff the row is from an `_unattributed/` file **or** its `command` is empty), and emit
      `coverage.ratio` as `null` — never `0` — when the denominator is zero. Emit
      `coverage.attributedRows`, the count (not the token sum) of in-window dated LLM rows that resolved
      to a run.
      Verify: `node scripts/ptp-token-baseline.js tokens --from 1970-01-01T00:00:00.000Z --to 2999-01-01T00:00:00.000Z --json`
      exits 0 and prints an object carrying all four keys.
- [x] 3.2 Add `--selftest` assertions over a fixture store: the three groupings each sum to the same
      attributed total; a row outside the window is excluded; a row with an empty `start_ts` lands in
      `undatedRows` and in no group; a row under `_unattributed/` and a row with an empty `command` both
      count into `coverage.unattributedTokens` and neither into `byCommand`; a row that is **both** under
      `_unattributed/` and carrying an empty `command` raises `coverage.unattributedTokens` by its output
      tokens exactly once, so `attributedTokens + unattributedTokens` still equals the in-window dated
      total; a tool row contributes zero to both token totals; `inputTokens.excluded` is `true`. Verify:
      `node scripts/ptp-token-baseline.js --selftest` exits 0.
- [x] 3.3 Add `--selftest` assertions that an absent telemetry root yields zero totals with
      `coverage.attributedTokens === 0`, `coverage.ratio === null` (not `0`), and no exception; and that a
      store with in-window rows yields a numeric `coverage.ratio`. Verify: `--selftest` exits 0.

## 4. `capture` and `verify`

- [x] 4.1 Implement `capture --name <name> --from <iso> --to <iso> [--export-ran]`: compose the
      `design.md` §3.5 record from `corpus` and `tokens`, add `schema`, `frozen: true`, `capturedAt`,
      `gitRef` (from `git rev-parse HEAD`, `null` on failure), `countingRule: 1`, the window, the source
      file list with SHA-256, `exportRanBefore` (`true` **only** when `--export-ran` was passed, `null`
      otherwise — the tool never asserts an ordering it cannot observe, per `design.md` §3.4), and
      `proxyMetric`. Write it to `baselines/<name>.json`, creating `baselines/` if absent. Verify: two
      captures into throwaway names, one with `--export-ran` and one without, each produce a file whose
      JSON carries every key listed in `design.md` §3.5, with `telemetry.exportRanBefore` `true` in the
      first and `null` in the second; then delete both throwaway files.
- [x] 4.2 Implement the three refusals and the degradation: exit non-zero writing nothing when
      `baselines/<name>.json` exists, enforced by an **exclusive create**
      (`fs.writeFileSync(target, body, { flag: 'wx' })`) whose `EEXIST` *is* the refusal path, never by a
      check-then-write that two racing captures could both pass (`design.md` §3.6 invariant 1); exit non-zero writing nothing when two or more of the six
      representative changes are missing; exit non-zero writing nothing when `<name>` does not match
      `^[A-Za-z0-9][A-Za-z0-9._-]*$` or the resolved target's parent directory is not the resolved
      `baselines/` (`design.md` §3.5a); and when the window holds no attributed LLM rows, set
      `telemetry.status = "pending"` with its reason, keep the corpus complete, and exit 0. Add
      `--selftest` assertions for all four, including that `--name ../escape`, `--name a/b`, and
      `--name ..` each exit non-zero and create no file anywhere under the fixture root, plus the status
      equivalence in both directions, keyed on rows rather than tokens: a fixture window with zero
      attributed LLM rows yields `telemetry.status === "pending"` with a non-empty `reason`, and a fixture
      window whose single attributed LLM row carries `output_tokens` of `0` still yields
      `telemetry.status === "captured"`, no `reason`, and `coverage.attributedRows === 1`. Verify:
      `node scripts/ptp-token-baseline.js --selftest` exits 0.
- [x] 4.3 Implement `verify <record-path>` per `design.md` §3.5a: compare each entry against the state
      that was **recorded** for it — an entry recorded `counted` matches when present with the same
      SHA-256 and count, is `changed` when present with different **normalized** bytes (per the counting
      rule, so a pure CRLF or BOM change is not drift) or a different count, and is `missing` when gone;
      an entry recorded `missing` matches when still absent and is `changed` when it has appeared — exit 0
      only when every entry matches, and never rewrite the record. Add `--selftest` assertions for the
      all-match case (including a record carrying a `missing` entry that is still absent, which must exit
      0), the counted-then-changed case, the counted-then-disappeared case, the missing-then-appeared
      case, a case where a counted file is rewritten with CRLF line endings and a BOM but the same words
      — which must still report **matching** — plus one asserting the record file's bytes are unchanged
      after a failing `verify`. Verify:
      `node scripts/ptp-token-baseline.js --selftest` exits 0.
- [x] 4.4 Assert the tool's read-only posture over **both** trees it reads, with a manifest rather than
      `git status` alone — the telemetry store lives under the gitignored `openspec/`, where `git status`
      is blind, and an already-untracked file's porcelain line does not change when its bytes do. Write a
      throwaway record first so `verify` has a target: run
      `capture --name readonly-probe --from <iso> --to <iso>`, then build a path-plus-SHA-256 manifest of
      every file under the repo root excluding `.git/` and excluding `baselines/readonly-probe.json`, and
      a second manifest of every file under the resolved `telemetry.root`; run `corpus`, `tokens`, and
      `verify baselines/readonly-probe.json` in sequence; rebuild both manifests and `diff` each against
      its predecessor; finally delete `baselines/readonly-probe.json`. Verify: both diffs are empty and
      the comparison exits 0.

## 5. Define the command bracket in `skills/ptp-telemetry/SKILL.md`

- [x] 5.1 Add a new subsection §6.5, headed in §6.1's style — `skills/ptp-run-at-model/SKILL.md` — the
      outer-session command bracket — immediately after §6.4, inside §6: the section whose own intro says
      each write point states its §5 gate and the fire-and-forget rule at its own site, which is what
      makes §6 the bracket's home rather than a new trailing section. Carry the anchor comment
      `<!-- ptp-telemetry:anchor id=command-bracket class=substrate -->` on the line immediately above
      its heading. Renumber nothing and reuse nothing — §0.3 freezes the existing numbers and `6.5` is a
      new number. Verify: `grep -n "^### 6\.[0-9]" skills/ptp-telemetry/SKILL.md` lists exactly
      §6.1–§6.5 in that order, and `git diff -U0 skills/ptp-telemetry/SKILL.md` shows no change to any
      pre-existing `## ` or `### ` heading line.
- [x] 5.2 Write §6.5 to state, per `design.md` §2 and the spec delta: the bracket's purpose; its two
      fixed values (`agent_role=main`, `cli=claude`) and its `agent_label` form
      `command-<name>:<change_id>` with the report-grouping reason for the `command-` prefix; its
      placement (after the auto-start preamble, before the spawned run's ledger open, sharing the
      preamble's single `telemetry.mode` resolution) and its close at the result relay, appended **after**
      §6.1's own close line so the bracket's window strictly encloses the spawned run's; that containment
      alone gives inner runs their finer attribution — each keeping its **own** role/CLI pair from §3.3,
      `subagent`/`claude` or `main`/`codex` depending on the branch — so no span is double-counted; the nesting rule; **all four**
      explicit scope limits the spec delta requires the skill to state — the non-funnel commands that get
      no bracket, the rows preceding the bracket's own open (the routing turn and the description
      inventory), the rows following its close (the final reporting turn), and the trace groups that
      straddle either line — none of which is backdated, forward-dated, or split to fit the window; and that it is an ordinary
      fire-and-forget data write. Reference
      the existing record-shape and append-protocol sections by anchor rather than restating the field
      list. Verify: `sed -n '/^### 6\.5 /,/^### \|^## /p' skills/ptp-telemetry/SKILL.md` contains
      `command-<name>:<change_id>`, and no line of that range contains the ledger field list (a line
      naming `run_id`, `epic`, and `change_id` together).
- [x] 5.3 Reconcile §3.3's write-point → `agent_role`/`cli` table with the shipped spec: replace its
      `*(reserved)*` row with a row naming the outer-session command bracket (§6.5) for the
      `main`/`claude` pairing, and replace the two-sentence note beginning "The reserved row is
      **emitted by no write point in this change**" with one stating that the pairing is emitted by that
      write point and by no other. Without this the skill contradicts the MODIFIED ledger requirement
      this change ships. Verify:
      `sed -n '/^### 3\.3 /,/^### 3\.4 /p' skills/ptp-telemetry/SKILL.md | grep -c "reserved"` reports
      `0`, and the same range contains one line matching `command bracket`.
- [x] 5.4 Register the new anchor in the §0.5 anchor registry table with `id=command-bracket`,
      section `6.5`, class `substrate`. Verify: `grep -n "command-bracket" skills/ptp-telemetry/SKILL.md`
      matches at least twice — once in the registry row, once on the anchor comment.

## 6. Wire the bracket into `skills/ptp-run-at-model/SKILL.md`

- [x] 6.1 In the step-4 slot that already holds the telemetry auto-start preamble and the ledger open,
      insert a short **Command bracket (telemetry)** paragraph between them: it opens the bracket per
      `` `ptp-telemetry` [command-bracket] ``, reuses the preamble's single `telemetry.mode` resolution,
      and restates no field. Verify: `grep -n "\[command-bracket\]" skills/ptp-run-at-model/SKILL.md`
      matches, and the match's line number lies between the auto-start-preamble mention and the
      "Ledger open (telemetry)" heading.
- [x] 6.2 In step 6 (**Relay**), immediately **after** the existing **Ledger close (telemetry)**
      paragraph, state that the bracket's close line is appended with the relayed terminal state as
      `outcome`, **after** that spawned run's own close line and before the outer session reports —
      the ordering that keeps the bracket's window strictly enclosing the spawned run's, which is the
      sole basis of the no-double-counting property (`design.md` §2.4). Verify:
      `grep -n "command-bracket" skills/ptp-run-at-model/SKILL.md` matches at least twice, and the
      second match's line number is greater than that of
      `grep -n "Ledger close (telemetry)" skills/ptp-run-at-model/SKILL.md`.
- [x] 6.3 Assert the bracket contract has exactly one owner: run
      `grep -rln "command-<name>:" skills/ commands/ workflows/ agents/`. Verify: its only output line is
      `skills/ptp-telemetry/SKILL.md`.

## 7. Capture the baseline record

- [x] 7.1 Run `/ptp:telemetry export` (or `node scripts/ptp-otel-sink.js export` per that skill's
      invocation) so the span CSVs are re-derived from the authoritative raw store, then run
      `node scripts/ptp-token-baseline.js capture --name ptp-token-reduction-2026-08 --from <store-start>
      --to <window-end> --export-ran`. Derive `<store-start>` as the smallest parseable `start_ts` across
      the store's canonical `<dir>/spans.csv` files, and `<window-end>` as the wall-clock instant of the capture, which
      is strictly later than every stored row — **not** the largest stored `start_ts`, which the
      half-open `[from, to)` rule would exclude. Pass `--export-ran` **only if** the `export` above
      exited 0 — the flag attests a *successful* re-derivation, not merely an attempted one, and `export`
      refuses while an identity-matching receiver is live. If it did not exit 0, stop the receiver
      (`/ptp:telemetry stop`), re-run `export`, and confirm exit 0 before capturing; if it still fails,
      capture **without** the flag rather than freezing an unverifiable `true`. Verify: the capture exits
      0, `baselines/ptp-token-reduction-2026-08.json` exists, its `window.to` is strictly greater than
      the largest `start_ts` in the store, and its `telemetry.exportRanBefore` is `true` exactly when the
      preceding `export` exited 0.
- [x] 7.2 Assert the record is well-formed and honest: `frozen === true`, `countingRule === 1`,
      `schema === 1`, `window.from < window.to`, `telemetry.inputTokens.excluded === true`,
      `telemetry.status` is `pending` exactly when `telemetry.coverage.attributedRows === 0` and
      `captured` otherwise — the **row count**, not the token sum, since an attributed row may carry zero
      output tokens (with a non-empty `reason` when `pending`), all six
      categories present in `corpus.changes`, `proxyMetric === "corpus.totals"`,
      `telemetry.exportRanBefore` is `true` if task 7.1's `export` exited 0 and `null` otherwise (never
      the other way round), and
      `telemetry.coverage.ratio` either `null` — when
      `coverage.attributedTokens + coverage.unattributedTokens === 0` — or a number in `[0, 1]`, and
      never `0` under a zero denominator. Verify: a `node -e` check asserting each of those exits 0.
- [x] 7.3 Assert immutability: re-run the identical `capture` command. Verify: it exits non-zero and
      `sha256sum baselines/ptp-token-reduction-2026-08.json` is unchanged from before the re-run.

## 8. Verification

- [x] 8.1 Run `npx -y openspec validate 0057_01_telemetry-attribution-and-baseline --strict`. Verify: it
      exits 0 with no errors.
- [x] 8.2 Run `node scripts/ptp-token-baseline.js --selftest`. Verify: it exits 0.
- [x] 8.3 Run `node scripts/ptp-token-baseline.js verify baselines/ptp-token-reduction-2026-08.json`.
      Verify: it exits 0 with every entry reported as matching — including the entries recorded
      `missing` (the frozen set carries at least `brainstorm.md` and `TLDR.md` of `0046_04`), which match
      by staying absent per `design.md` §3.5a rather than failing the run.
- [x] 8.4 Assert the no-collateral-damage scope: `git status --porcelain --untracked-files=all` lists
      changes only under `scripts/ptp-token-baseline.js`, `baselines/`, `skills/ptp-telemetry/SKILL.md`,
      `skills/ptp-run-at-model/SKILL.md`, and (untracked, gitignored) the change folder — and no path
      under `commands/`, `agents/`, or `workflows/`. Verify: piping that output through
      `awk '{p=substr($0,4); sub(/^.* -> /,"",p); gsub(/^"|"$/,"",p); if (p !~ /^(scripts\/ptp-token-baseline\.js|baselines\/|skills\/ptp-telemetry\/SKILL\.md|skills\/ptp-run-at-model\/SKILL\.md|openspec\/)/) {print "unexpected: " p; exit 1}}'`
      exits 0 and prints nothing. (An **allowlist**, not a blacklist: a blacklist over `commands/`,
      `agents/`, and `workflows/` would silently pass an edit to, say,
      `skills/ptp-review-loop/SKILL.md`, which `proposal.md > Success criteria` equally forbids. Note the
      column arithmetic: porcelain v1 prefixes each path with two status characters **and** a space, so
      the path starts at column 4 — an anchor of `^..` would test the space and never match. The `-> `
      strip handles rename records, whose destination path is the one that matters, and the quote strip
      handles paths git renders quoted.)
- [x] 8.5 Assert the telemetry command surface is unchanged — the router still fronts seven leaf
      subcommands and this change added none. Verify: `git diff --exit-code -- commands/telemetry.md`
      exits 0, and `git diff --name-only -- commands/` prints nothing.
- [x] 8.6 Close the loop on `proposal.md > Success criteria` by re-running, in one pass, the concrete
      check behind every bullet not already covered by 8.1–8.5, printing one PASS/FAIL line per bullet:
      `corpus --json` covers every `commands/*.md` and `skills/*/SKILL.md` with description and body
      counted separately and all six representative changes present (task 2.1's path-set check plus task
      2.3's non-degeneracy check); the captured record carries the window, `gitRef`, `countingRule: 1`,
      `frozen: true`, the three token groupings, the coverage figure, and the input-token block marked
      `excluded: true` (task 7.2's assertions); a second `capture` under the same name exits non-zero
      leaving the record's SHA-256 unchanged (task 7.3); and the bracket has one owner —
      `grep -rln "command-<name>:" skills/ commands/ workflows/ agents/` prints only
      `skills/ptp-telemetry/SKILL.md` (task 6.3) while `skills/ptp-run-at-model/SKILL.md` references it
      without restating the field list (task 6.1). Verify: the pass prints no FAIL line and exits 0.
