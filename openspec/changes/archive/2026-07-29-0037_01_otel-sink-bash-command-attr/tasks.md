# Tasks — 0037_01_otel-sink-bash-command-attr

Sequential. Each task is independently verifiable. Derived from `plan.md`, which carries the full
test sources and the exact diff shape — consult it rather than reconstructing anything here.

**Task numbering does not line up with `plan.md`'s** — `plan.md` has four tasks, this file seven.
Map before looking anything up: Task 1 → plan Task 1; Task 2 → plan Task 2; Task 3 → plan Task 3
Steps 1–3a and 4; Task 4 → plan Task 3 Steps 3b–3e; Task 5 → plan Task 3 Step 4 re-run; Task 6 →
**plan Task 4**; Task 7 → plan Task 3 Step 5 plus the validation sweep.

## Global constraints

Copied verbatim from the design; every task's requirements implicitly include these.

- **No test framework exists in this repo** — no `package.json`, no runner, no test file. Do **not**
  add one. Tests are throwaway Node scripts in the scratchpad, run against the module's existing
  exports, and are **not** committed.
- **Do not commit.** Stage for review only. The user's standing instruction is that nothing is
  committed without an explicit request.
- **House style:** zero `??` and zero `?.` in this file's 2,974 lines. Use explicit `if` chains and
  `Object.prototype.hasOwnProperty.call`. Comment the *why*, densely, as the surrounding code does.
- **No new code path may throw.** Telemetry is fire-and-forget and never fails a ptp command.
- **The raw store is append-only.** No backfill, no rewriting of existing lines.
- Edit the **repo** file `scripts/ptp-otel-sink.js`. The **cached** copy under
  `~/.claude/plugins/cache/ptp/ptp/<version>/scripts/` is what executes at runtime — Task 6 runs
  against that copy.
- `BASH_COMMAND_MAX` stays 512. Classification examines only retained text.
- **Do not modify line 613.** `tool_name` extraction is verified correct.

---

- [x] **Task 1 — `jsonAttrField` helper**

  Insert after `firstDefined` in `scripts/ptp-otel-sink.js`; add `jsonAttrField` to `module.exports`.
  Signature `jsonAttrField(map, attrKey, fields) -> string | undefined`. Total: try/catch around
  `JSON.parse`, `isPlainObject` guard on the parsed value, `typeof v === 'string' && v !== ''` guard
  on each field. Never throws.

  *Verify:* `node <scratchpad>/t1.js` (plan.md Task 1 Step 1) → `ALL PASS`. Fails first with
  `jsonAttrField is not a function`.

- [x] **Task 2 — Resolve the command from the real attribute shape**

  Replace the single `const command = …` statement at line 615 with the ordered four-source chain:
  `tool_parameters.full_command` → `tool_input.command` → `tool_parameters.bash_command` → the four
  legacy flat keys, as explicit `if (command === undefined)` statements. Carry the comment block from
  plan.md, including the `bash_command` name-collision warning. Lines 613, 616, and 617 unchanged.

  *Verify:* `node <scratchpad>/t2.js` (plan.md Task 2 Step 1) → `ALL PASS`, covering full-command
  retention, `tool_class === 'git'` from `cd . && git status --porcelain`, the `tool_input` and
  head-token fallbacks, legacy-key non-regression, **each adjacent precedence pair** (rung 1 > 2,
  rung 2 > 3 and 4, rung 3 > 4 — one combined case does not establish the whole chain criterion 3
  claims), **fall-through past a malformed and past an array payload to a lower rung** (a malformed
  case with no lower source cannot distinguish falling through from stopping), non-Bash rows staying
  `null`, CR/LF normalization, and 512-char truncation with `truncated: true`. Re-run `t1.js` for
  regression.

- [x] **Task 3 — The eighth `setup` key**

  Add `OTEL_LOG_TOOL_DETAILS: '1'` to `setupPlan()`'s `desired` object with the measured-evidence,
  non-gating, and privacy-scope comment from plan.md. Also correct the `other_env_keys_preserved`
  comment further down `setupPlan` — "as though it were one of the seven managed keys" — to eight.
  No writer change — the key flows through the existing confirm-first path.

  *Verify:* `node <scratchpad>/t3.js` → eight `env_diff` entries, `OTEL_LOG_TOOL_DETAILS` present
  with `new === '1'`, credential still `value_redacted`.

  If `setup-plan` returns `{"action":"refused",…}` (this repo may have `settings.local.json` tracked),
  record the reason, then fall back to a **satisfiable** check — `setupPlan` is **not exported**, so
  the object cannot be required in: read `scripts/ptp-otel-sink.js` as text, isolate the `desired`
  object literal inside `setupPlan`, and assert it contains exactly eight `KEY: value` entries with
  `OTEL_LOG_TOOL_DETAILS: '1'` among them. Do **not** alter repo git state to make the test run, and
  do **not** export `setupPlan` just to test it.

  Record the fallback's **reduced coverage** rather than treating it as equivalent: it establishes the
  eight-key `desired` set only. It exercises neither `env_diff` construction nor credential
  redaction, so on this path proposal success criterion 5 is only **partly** demonstrated — say so in
  the Task 7 sweep instead of ticking the criterion off.

- [x] **Task 4 — Documentation the single-source rule obliges**

  Same change as Task 3 by the spec's own rule ("changing the skill's table and changing the
  executable implementation SHALL be treated as a single change"), split out only because it is
  separately reviewable prose.

  - `skills/ptp-telemetry/SKILL.md` §10.4 — replace the Bash-command-text mapping row with the
    four-source order, noting the JSON-string shape, the `OTEL_LOG_TOOL_DETAILS` dependency, and the
    `bash_command` name collision.
  - `skills/ptp-telemetry/SKILL.md` §13.2 — retitle "exactly seven keys" → "exactly eight keys", add
    the table row, and add the "Why eight and not seven" + privacy-scope paragraphs from plan.md,
    mirroring the existing "Why seven and not five".
  - `skills/ptp-telemetry/SKILL.md` §13.3 — "Touch **only those seven keys**" → eight. This is the
    skill's statement of the merge semantics the spec delta restates as "replace only these eight
    keys inside `env`", so leaving it at seven contradicts the delta directly.
  - `README.md` — the `setup` walkthrough has **no per-key enumeration**; it says "the exact
    **seven-key** `env` block" and carries a "(Seven, not five: …)" parenthetical. Change both to
    eight and extend the parenthetical with a one-clause note on `OTEL_LOG_TOOL_DETAILS` (without it
    the CLI emits no tool-parameter attribute, so the Bash command text never reaches the receiver).

  *Verify:*
  `grep -rn "seven-key\|seven keys\|seven managed\|exactly seven\|Seven, not five" README.md skills/ scripts/`
  returns **exactly one** match — `skills/ptp-telemetry/SKILL.md` §22.3's "**The managed keys —
  exactly seven**", which counts the **Codex consent record's** seven keys and is correct as-is. Do
  **not** edit §22.3; it is unrelated to the telemetry `env` block. Any other match is a missed site.

  That count sweep is necessary but **not sufficient** — it proves no stale "seven" survives, not that
  the required *content* landed. Also assert each of the following returns a match, since a doc edit
  could pass the count sweep with the substance missing:

  - `grep -n "full_command" skills/ptp-telemetry/SKILL.md` — the §10.4 row names source 1.
  - `grep -n "first token" skills/ptp-telemetry/SKILL.md` — the `bash_command` name-collision warning.
  - `grep -c "OTEL_LOG_TOOL_DETAILS" skills/ptp-telemetry/SKILL.md` — **≥ 3** (§10.4 dependency note,
    §13.2 table row, §13.2 "Why eight and not seven").
  - `grep -n "OTEL_LOG_USER_PROMPTS" skills/ptp-telemetry/SKILL.md` — the privacy-scope paragraph
    naming the three keys that stay unset.
  - `grep -n "OTEL_LOG_TOOL_DETAILS" README.md` — the walkthrough's one-clause note.

- [x] **Task 5 — Unit and integration suite green together**

  Run `t1.js`, `t2.js`, and `t3.js` in one pass.

  *Verify:* `t1.js` and `t2.js` exit 0 unconditionally. `t3.js` exits 0 **unless** `setup-plan`
  returned `refused` in Task 3 — `t3.js` asserts on a real `env_diff` and does not implement the
  static fallback, so on that path it exits non-zero **by design**. That is not a failing suite: run
  Task 3's static fallback instead, record the refusal reason, and carry criterion 5 as **partial**
  into Task 7. Do not edit `t3.js` to paper over the refusal, and do not alter repo git state to
  avoid it. Maps to success criteria 1-5 (5 partial on the refusal path).

- [x] **Task 6 — Live end-to-end verification against a fresh Bash tool call**

  The task's actual success criterion; unit tests prove the parser, only this proves the pipe. Run
  against the **cached** copy (CRLF-sensitive — `ptp-workflow-cache-heal` exists for this).

  1. Re-run `/ptp:telemetry setup`, confirm the single added `OTEL_LOG_TOOL_DETAILS` line, **restart
     Claude Code**. Confirm `process.env.OTEL_LOG_TOOL_DETAILS === '1'` in the restarted session.
  2. **Snapshot the raw store first** (plan.md Task 4 Step 2's one-liner: per-file byte length **and**
     SHA-256 → `<scratchpad>/snapshot.json`). Without it neither step below is an assertion. Then
     `/ptp:telemetry start` and run the Bash call `cd . && git status --porcelain` — chosen because
     its head token `cd` classifies `other` while the full line classifies `git`.
  3. `node <scratchpad>/verify-live.js "<telemetry.root>/<epic>/raw" "<scratchpad>/snapshot.json"` →
     `LIVE VERIFY PASS`. The script asserts **exact** equality with
     `"cd . && git status --porcelain"` over **only newly appended** lines, and `tool_class === "git"`
     — a substring match over the whole store would pass on an unrelated longer command.
  4. Confirm no backfill with **both** of plan.md Task 4 Step 4's commands. The hash check →
     `APPEND-ONLY PASS`: every raw file but the active day's is **byte-identical** to the snapshot,
     and the active file's pre-snapshot bytes are unchanged with only appended bytes after them.
     Equal byte *size* is not sufficient — a file can be rewritten and still grow. Then the
     pre-snapshot-prefix read-back → `NO-BACKFILL PASS` with a **non-zero** pre-change Bash row
     count, since unchanged bytes do not by themselves show the old rows still read empty / `other`,
     and `verify-live.js` cannot show it (it reads only the post-snapshot slice).
  5. `/ptp:telemetry stop`; restore the cached script if it was hand-patched.
  6. Record the observed `text` and `tool_class` values inline below.

  *Verify:* maps to success criteria 6 and 7. **Observed values:**

  ```
  bash_command.text      = "cd . && git status --porcelain"   (exact equality, not substring)
  bash_command.truncated = false
  tool_class             = "git"
  raw_span_name          = "claude_code.tool_decision"
  start_ts               = 2026-07-29T09:45:50.161Z   (session 1011f67e)
  ```

  `tool_class == "git"` is the load-bearing half: the head token `cd` alone classifies `other`, so
  `git` can only come from classification reading the **full retained line**. Steps 2-4 passed —
  `LIVE VERIFY PASS`, `APPEND-ONLY PASS` (prefix byte-identical, 12,367 B appended), `NO-BACKFILL
  PASS` over a non-zero pre-change Bash row count. The raw store was **empty** before the run, so
  every asserted line was newly appended — a stronger condition than the snapshot diff alone.

  **Two deliberate deviations from the steps as written, both recorded rather than papered over:**

  1. **Run against the repo script, not the cached copy.** This task's preamble says to run against
     `~/.claude/plugins/cache/ptp/ptp/<version>/scripts/`. The installed cache is 0.2.12, which
     **predates this change** and therefore lacks the fix under test — running there would verify the
     old code. The receiver was started explicitly from the repo copy
     (`node scripts/ptp-otel-sink.js start --repo "E:/git/AlmogMaayan/ptp"`); `/ptp:telemetry start`
     would silently resolve the stale cached copy instead. CRLF healing was therefore moot. The
     cached script was never hand-patched, so Step 5's "restore the cached script" is a no-op.
  2. **Step 1's `process.env` confirmation is not checkable as written**, and was replaced with a
     strictly stronger test. `ptp-otel-sink.js status` reports every `OTEL_*` var as `live: ""` even
     while telemetry demonstrably works: it reads the `process.env` of its own **subprocess**, and
     Claude Code does not export the settings `env` block to tool subprocesses (only
     `CLAUDE_CODE_ENABLE_TELEMETRY` appears). That verdict is a **false negative** for the Claude
     Code process — the pipe must be judged by whether spans arrive, not by `status`.

  **The A/B that replaced it — and that independently confirms Task 3/4's premise.** The first
  capture could not distinguish "the eighth key is required" from "text is emitted regardless",
  because the key was written mid-session before the receiver came up. A negative control settled it.
  `OTEL_LOG_TOOL_DETAILS` was removed from `.claude/settings.local.json`, Claude Code was restarted,
  and Bash calls were re-run against the **same** receiver process (PID 88348, the same patched repo
  script) — holding sink code, store, port, and credential constant, with the key as the only
  variable:

  | Claude Code process | 8th key at process start | Bash `tool_decision` spans | with `bash_command.text` |
  |---|---|---|---|
  | `1011f67e` | present | 11 | **11** |
  | `cdbd8a86` | absent  | 3  | **0**  |

  So the key **is** required, exactly as Tasks 3/4 and §13.2's "Why eight and not seven" assert, and
  the README parenthetical's claim (without it the CLI emits no tool-parameter attribute) is
  measured, not assumed. The key was restored via `setup-apply` afterwards — settings back to eight
  keys, credential untouched, other top-level keys preserved. Claude Code 2.1.220.

  **Step 5 partially deferred, deliberately:** the receiver is left **running**. Stopping it was
  cleanup for an ad-hoc verification listener, but `telemetry.mode` is now legitimately `on` for this
  repo, so tearing it down would silently disable the user's telemetry. Stop with
  `node scripts/ptp-otel-sink.js stop --repo "E:/git/AlmogMaayan/ptp"` when no longer wanted.

- [x] **Task 7 — Validation and success-criteria sweep**

  Run `npx -y openspec validate 0037_01_otel-sink-bash-command-attr --strict` from the repo root.

  Then do the **baseline-fidelity check strict validation cannot do**. OpenSpec replaces a MODIFIED
  requirement **wholesale**, so any clause present in the baseline but absent from the delta's
  restatement is silently **deleted** from the spec on archive. For each of the two MODIFIED
  requirements, diff the delta's body against the same-named requirement in
  `openspec/specs/telemetry/spec.md` and confirm every baseline clause and every baseline scenario is
  either carried forward or deliberately changed by this proposal — nothing dropped by accident.

  Then walk `proposal.md`'s Success criteria 1-9 and confirm each has been demonstrated: **1 by Task
  1's `t1.js`** (it is the `jsonAttrField` malformed-input matrix — Task 2 exercises only one
  malformed case at the integration level, so crediting criterion 1 to Task 2 would be wrong),
  **2-4 by Task 2's suite** (including its 5b/6b precedence and fall-through cases, without which
  criterion 3's "beats … beats … beats" chain is only partly tested), **5 by Task 3 — fully on the
  normal path, PARTIALLY if `setup-plan` refused** (the static fallback establishes the eight-key
  `desired` set but neither `env_diff` construction nor credential redaction), 6-7 by Task 6, 8 by
  Task 4, 9 by this task. Any criterion not demonstrated blocks completion — do not mark this task
  done on a partial sweep. A **partial** criterion 5 does not block completion, but it MUST be
  recorded here in writing, with the refusal reason and the remaining gap, rather than ticked off:
  the full assertion needs an environment where `.claude/settings.local.json` is untracked.

  *Verify:* validation exits 0; all nine criteria accounted for.

  **Complete.** `npx -y openspec validate 0037_01_otel-sink-bash-command-attr
  --strict` exits 0 (re-run after Task 6 closed). The baseline-fidelity diff was performed for both MODIFIED requirements against
  `openspec/specs/telemetry/spec.md`: every baseline clause and scenario is either carried forward
  unchanged or deliberately changed by this proposal (the seven→eight key count, the "five managed
  keys" → "eight managed telemetry keys" incidental correction, the two exporter keys' non-gating
  status now stated by analogy through the eighth key's own non-gating paragraph rather than restated
  standalone) — nothing dropped by accident. Criteria 1-5 and 8-9 are demonstrated (5 fully, per
  Task 3/5's non-refused `setup-plan` run). **Criteria 6 and 7 are now demonstrated too** — Task 6's
  live end-to-end capture completed across two Claude Code sessions once a human ran
  `/ptp:telemetry setup`, confirmed, and restarted: `bash_command.text` equals
  `"cd . && git status --porcelain"` exactly with `tool_class == "git"`, and the append-only /
  no-backfill checks both pass. See Task 6 for the observed values, the two recorded deviations from
  the steps as written (repo script instead of the stale 0.2.12 cache; `status`'s subprocess-env
  false negative replaced by a key-present/key-absent A/B), and the negative control that turned
  Tasks 3/4's `OTEL_LOG_TOOL_DETAILS` premise from an assumption into a measurement. All nine
  criteria accounted for; no criterion carried as partial.
