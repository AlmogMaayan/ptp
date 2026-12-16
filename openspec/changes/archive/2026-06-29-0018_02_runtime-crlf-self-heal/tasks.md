# Tasks — 0018_02_runtime-crlf-self-heal

## 1. Create the shared self-heal skill

- [x] 1.1 Create `skills/ptp-workflow-cache-heal/SKILL.md` with YAML frontmatter (`name:
  ptp-workflow-cache-heal`, a `description:` explaining it is the single-source CRLF self-heal for
  cached ptp workflow scripts, run before any named-workflow invocation).
- [x] 1.2 Document the canonical Bash step verbatim (requires bash — the `$'\r'` gate is bash ANSI-C
  quoting, which the Bash tool runs on every platform):
  ```sh
  for f in ~/.claude/plugins/cache/ptp/*/workflows/*.js; do
    [ -f "$f" ] || continue
    if LC_ALL=C grep -q $'\r' "$f"; then
      if command -v perl >/dev/null 2>&1; then
        perl -i -pe 's/\r//g' "$f"
      else
        tmp=$(mktemp "$f.heal.XXXXXX") && tr -d '\r' < "$f" > "$tmp" && mv "$tmp" "$f" || rm -f "$tmp"
      fi
    fi
  done
  ```
- [x] 1.3 Document the contract: idempotent (grep gate, no rewrite of files free of `\r`), safe when the
  cache is absent (`[ -f ]` guard), whole-glob (every cached version + both workflow files), an
  **auto-selected** fallback — `perl -i -pe 's/\r//g'` when `perl` is present, else `tr -d '\r'` via a
  temp file (portable, remove-all-CR semantics; `sed -i` is avoided because `-i`/`\r` differ across
  GNU/BSD) so a perl-less environment heals without a manual swap — and that it is plain Bash in the
  outer agent context (never a `Workflow()` call, never launches `ptp-branch-prep`).
- [x] 1.4 Explain *why* the heal lives in the skill layer (the broken JS cannot heal itself — the CRLF
  is rejected before its code runs; skills load as markdown, not as Workflow `script`).

## 2. Wire the heal into the branch guard (broad net)

- [x] 2.1 In `skills/ptp-branch-guard/SKILL.md`, add the heal as the **first action** of the guard —
  before the `git rev-parse --abbrev-ref HEAD` master check — stated as **unconditional** (runs
  regardless of branch state) and **whole-glob**, referencing the `ptp-workflow-cache-heal` skill (do
  not inline the command body; point to the shared skill).
- [x] 2.2 Add a sentence to branch-guard's hard rules / "agents only ever no-op" note clarifying that a
  workflow agent reaching the no-op path still runs the idempotent Bash heal but launches no workflow
  (the heal is not a `Workflow()` call, so it does not violate the no-nesting rule).

## 3. Wire the heal at the ptp-full-run launch sites (defensive cover)

- [x] 3.1 In `skills/ptp-full-run/SKILL.md`, instruct that the `ptp-workflow-cache-heal` step be **run**
  (referencing the shared skill for the command body, not inlining it) immediately before **both**
  `Workflow({ name: 'ptp-full-run' })` invocations: the normal launch (`args: { stories }`, step 4 of
  the command→workflow handoff, ~L29) **and** the resume launch (`resumeFromRunId`, in the *Resume*
  section, ~L68). Phrase each as an executed action — not a passive citation — so the heal actually runs
  on the resume / direct-launch path (`resumeFromRunId` in a fresh session where branch-guard has not
  run), matching the spec's "referenced **and run**" scenario. The resume invocation is the primary
  reason the launch-site heal exists, so it must not be skipped.
- [x] 3.2 Add a one-line instruction to **run** the heal step (referencing the shared skill) before the
  `Workflow({ name: 'ptp-full-run' })` launch in `skills/ptp-full/SKILL.md`.
- [x] 3.3 Add a one-line instruction to **run** the heal step (referencing the shared skill) before the
  `Workflow({ name: 'ptp-full-run' })` launch in `commands/full-run.md`.
- [x] 3.4 Add a one-line instruction to **run** the heal step (referencing the shared skill) before the
  `Workflow({ name: 'ptp-full-run' })` launch in `commands/full.md`.

## 4. Verify the heal command behaves (fixtures, not the real cache)

- [x] 4.1 Create a temporary CRLF fixture, run the heal command (path adjusted to the fixture), and
  confirm the fixture then contains no `\r` via `! LC_ALL=C grep -q $'\r' <fixture>` (use the exit-status
  `grep -q` test, not `grep -c`, since `grep -c` prints `0` but exits `1` on no match).
- [x] 4.2 Create a temporary LF-only fixture, capture a portable checksum (`cksum <fixture>` — `sha1sum`
  is absent on macOS), run the heal command, and confirm the checksum is unchanged (idempotent — no
  rewrite).
- [x] 4.3 Run the heal command against a glob that matches no file and confirm it exits `0` with no
  error (safe when cache absent).
- [x] 4.4 Exercise the perl-less fallback branch: against a CRLF fixture, run the rewrite via
  `tmp=$(mktemp "$f.heal.XXXXXX") && tr -d '\r' < "$f" > "$tmp" && mv "$tmp" "$f"` and confirm
  `! LC_ALL=C grep -q $'\r' <fixture>` afterward (the `command -v perl` branch selects this when `perl`
  is absent).

## 5. Verification (maps to proposal Success criteria)

- [x] 5.1 Confirm `skills/ptp-workflow-cache-heal/SKILL.md` exists and documents the idempotent
  detect-and-strip step plus the auto-selected `tr -d '\r'` fallback for perl-less environments.
- [x] 5.2 Confirm `skills/ptp-branch-guard/SKILL.md` invokes the heal as its first action (before the
  branch check), whole-glob, and references the shared skill.
- [x] 5.3 Confirm the heal is run before **every** `Workflow({ name: 'ptp-full-run' })` invocation:
  **both** invocations in `skills/ptp-full-run/SKILL.md` (the normal `args: { stories }` launch ~L29 and
  the `resumeFromRunId` resume launch ~L68), plus the single launch in each of `skills/ptp-full/SKILL.md`,
  `commands/full-run.md`, and `commands/full.md` — five invocation points across four files.
- [x] 5.4 Confirm the fixture checks in task 4 pass (CRLF→stripped, LF→unchanged, absent→clean exit).
