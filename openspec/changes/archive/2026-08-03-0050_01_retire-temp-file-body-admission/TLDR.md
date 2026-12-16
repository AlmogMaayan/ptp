# TLDR — 0050_01_retire-temp-file-body-admission

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** The `gh` transport contract stops admitting the temp-file body-construction form
(`--body "$(cat "$f")"` and its passthrough twin `-f body="$(cat "$f")"`), leaving the single-quoted
heredoc capture as the only sanctioned multi-line body form on both routes — which ends a live
contradiction with `ptp-backlog-write`, whose already-reasoned rejection of that same form becomes the
governing rule.

## What changes

- **The admission is deleted, not deprecated.** Rule 3 loses its *"or write the body to a temp file"*
  alternative; rule 1 loses the named exception it wrote into its own no-command-substitution
  prohibition, which becomes **absolute**; rule 3a loses the paragraph that extended that exception to
  the `gh api graphql` passthrough.
- **The retirement is stated by citation, never restated.** `skills/ptp-backlog-write/SKILL.md`
  §*The composed body's emission obligations* already rejects the form with its reasons (composed content
  on disk, cleanup owed on every fail-stop path, an artifact mistakable for the forbidden second store).
  That stays byte-identical and becomes the cited authority — a second statement would be a second home.
- **Rule 1's original problem stays solved.** The exception existed because rule 1 appeared to forbid rule
  3's own prescribed heredoc. The surviving argument — the heredoc capture is a *statement executed before
  the call*, so it sits outside a contract call and rule 1 never engages — is kept, including the sentence
  saying that stating it is not optional.
- **Rule 3a's flag-spelling warning is inverted, not dropped.** Today it warns that reading the
  *exception* as bound to `--body` would leave the passthrough with one form; now it warns that reading
  the *retirement* as bound to `--body` would re-admit on the passthrough exactly what the write path
  rejects.
- **The `@file` typed-field form stays deferred** — one sentence notes it now faces a second, independent
  bar (it too would put a composed body on disk), so verification alone would no longer admit it.
- **The lost advantage is recorded, not waved away.** The retired form removed delimiter collision
  entirely; obligation 5's nonce check (verify absence before dispatch, refuse rather than truncate) is
  the accepted replacement, unchanged by this slice.
- **Nothing is added.** No new obligation, no new verification step — the pre-dispatch non-empty/integrity
  guard is `0050_02_pre-dispatch-body-presence-guard`, which depends on this slice. No runtime behavior
  changes; nothing in the repository implements the retired form.

## Surface area

**Files**
- `skills/ptp-github-projects-gh/SKILL.md` — modified — five edits, all inside *The shell-invocation
  contract*: rule 1's reconciliation paragraphs (~1074–1086), rule 3's temp-file alternative (~1110) and
  its *Never* bullet (~1111–1112), rule 3's trailing-newline caveat made singular (~1117–1123), rule 3a's
  carry-over paragraph (~1152–1160), and one sentence in the `@file` deferral note (~1166).
- `skills/ptp-backlog-write/SKILL.md` — **not modified**, deliberately; byte-identical after the change.
- `openspec/changes/0050_01_.../specs/github-projects-gh/spec.md` — added — one **MODIFIED** requirement
  (*"Every transport call obeys one shell-invocation contract"*), restated in full: exception sentence
  removed, construction list narrowed to one entry with a cite-to-home clause and a
  binds-by-construction-not-by-flag-spelling clause, one scenario added (eight total). No requirement
  added, none removed.
- `openspec/specs/backlog/spec.md` — **no delta, by decision** — its *"No composed body SHALL be written
  to a file as an intermediate step"* is already absolute and is the rule this slice makes governing.

**Classes / components**
- None. Prose-contract-only slice: no workflow, no script, no `.js`, no command file.

**Methods / functions**
- None.

**Models / data**
- None. No config key, no record shape, no field, no status option, no new token.
- The five emission obligations are unchanged in wording, count and numbering — obligation 5's nonce
  check included.

**Recommended apply settings:** `opus.medium` (per `effort.md`).
