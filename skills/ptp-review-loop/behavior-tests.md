```json
{
  "skill": "ptp-review-loop",
  "assertions": [
    { "id": "tdd-mandatory-spec-req-carveout", "kind": "requires", "pattern": "tdd[\\s\\S]{0,120}mandatory[\\s\\S]{0,500}specific\\s+spec\\s+requirement[\\s\\S]{0,400}Requirement:\\s*<name>", "why": "under tdd=mandatory step (c1) carves out a tests-required finding that cites a specific spec requirement — naming both its `…/spec.md` file and its `Requirement: <name>` pointer — so it is not dropped" },
    { "id": "tdd-vague-still-dropped", "kind": "requires", "pattern": "vague\\s+`?needs\\s+more\\s+tests`?[\\s\\S]{0,240}still\\s+dropped", "why": "a vague `needs more tests` finding carrying no spec-requirement pointer is still dropped under tdd=mandatory, exactly as under advisory" },
    { "id": "fix-inline-codex-routes-to-main", "kind": "requires", "pattern": "`roles\\.main = codex` the Claude reviewer holding the loop context edits \\*\\*nothing\\*\\*[\\s\\S]{0,120}the fix is performed by the \\*\\*Codex main\\*\\* via the write-capable `codex exec`", "why": "under fixDispatch=inline at roles.main=codex the Claude reviewer edits nothing and the Codex main performs the fix via the write-capable codex exec shell-out" },
    { "id": "fix-inline-claude-byte-identical", "kind": "requires", "pattern": "`roles\\.main = claude` \\(the default\\) it fixes \\*\\*in the running Claude session\\*\\*[\\s\\S]{0,900}\\*\\*byte-identical\\*\\* to the behavior before this change", "why": "under fixDispatch=inline at roles.main=claude the fix is performed in the running Claude session and the direction is byte-identical to the pre-change behavior" },
    { "id": "brainstorm-decision-quality-pointer", "kind": "requires", "file": "references/brainstorm-kind.md", "pattern": "decision-quality checks A-D", "why": "the brainstorm kind points at the decision-quality checks" },
    { "id": "brainstorm-no-old-parenthetical", "kind": "forbids", "pattern": "semantic-sufficiency check \\(existence", "why": "the old parenthetical is replaced by the pointer" }
    ,{ "id": "scout-map-outside-required-set", "kind": "requires", "file": "references/brainstorm-kind.md", "pattern": "Scout map[\\s\\S]{0,300}outside the required set", "why": "a forwarded scout map is prompt context outside the required set" }
    ,{ "id": "scout-map-never-evidence", "kind": "requires", "file": "references/brainstorm-kind.md", "pattern": "never a finding.s evidence", "why": "a forwarded map is never a finding's evidence" }
    ,{ "id": "scout-map-absent-unchanged", "kind": "requires", "file": "references/brainstorm-kind.md", "pattern": "With no map the payload is unchanged", "why": "with no map the payload is unchanged" }
    ,{ "id": "brainstorm-required-set-unchanged", "kind": "requires", "file": "references/brainstorm-kind.md", "pattern": "Inline exactly the required set: .brainstorm\\.md. and the cited source excerpts, and no .openspec validate. result", "why": "the brainstorm required set is unchanged" }
    ,{ "id": "final-pass-fix-check-pointer", "kind": "requires", "pattern": "iteration == MAX_ITERATIONS[\\s\\S]{0,200}final-pass-fix-check\\.md", "why": "step (i) sends the last allowed pass to the final-pass fix check" }
    ,{ "id": "cap-not-split-evidence", "kind": "forbids", "pattern": "evidence the change is too large", "why": "reaching the cap is no longer treated as evidence the change is too large" }
    ,{ "id": "fix-diff-never-git-diff", "kind": "requires", "file": "references/final-pass-fix-check.md", "pattern": "never taken from .git diff.", "why": "the fix diff is never taken from git diff" }
    ,{ "id": "fix-check-not-a-cycle", "kind": "requires", "file": "references/final-pass-fix-check.md", "pattern": "The check is not a review cycle", "why": "the fix check adds no review cycle" }
    ,{ "id": "prompt-kind-pointer", "kind": "requires", "pattern": "references/prompt-kind\\.md", "why": "the prompt kind's rules are reached from the loop contract" }
    ,{ "id": "no-three-kind-list", "kind": "forbids", "pattern": "all three\\s+loop kinds", "why": "the loop has more than three kinds" }
    ,{ "id": "no-every-kind-marker", "kind": "forbids", "pattern": "Every\\*\\* kind writes one", "why": "the prompt kind writes no marker" }
    ,{ "id": "prompt-kind-no-rubric-owner", "kind": "requires", "file": "references/prompt-kind.md", "pattern": "names no rubric of its own", "why": "the caller supplies the rubric" }
    ,{ "id": "prompt-kind-read-only-fix", "kind": "requires", "file": "references/prompt-kind.md", "pattern": "in place of the write-capable call", "why": "a Codex prompt fix never gets write access" }
    ,{ "id": "prompt-kind-writes-nothing", "kind": "requires", "file": "references/prompt-kind.md", "pattern": "Write no marker and no other file", "why": "a prompt run leaves no file behind" }
    ,{ "id": "open-findings-every-state", "kind": "requires", "file": "references/bounded-review.md", "pattern": "openFindings[\\s\\S]{0,200}every terminal state", "why": "every terminal outcome carries the open findings" }
    ,{ "id": "open-findings-unchecked-fix", "kind": "requires", "file": "references/bounded-review.md", "pattern": "\\(fixed, not checked\\)", "why": "a fix no check saw is listed and marked" }
    ,{ "id": "open-findings-failed-verify", "kind": "requires", "file": "references/bounded-review.md", "pattern": "verify failed: <result>", "why": "a failed verify is an open item" }
    ,{ "id": "open-findings-not-in-marker", "kind": "requires", "file": "references/bounded-review.md", "pattern": "never enters the stage marker", "why": "the marker keeps its format" }
    ,{ "id": "open-findings-returned", "kind": "requires", "pattern": "deferMarker = true[\\s\\S]{0,700}openFindings", "why": "a deferred-marker phase returns the open findings" }
    ,{ "id": "tally-size-halt-return", "kind": "requires", "file": "references/review-cycle-tally.md", "pattern": "at every terminal state, `ARTIFACT BUDGET EXCEEDED` included", "why": "a size halt returns its tally" }
    ,{ "id": "capped-not-from-candidates", "kind": "requires", "file": "references/review-cycle-tally.md", "pattern": "never from `fixed_candidates`", "why": "capped counts open findings, not candidates" }
    ,{ "id": "tally-before-size-check", "kind": "requires", "pattern": "\\n### \\(h\\) Verify\\n(?:(?!\\n### )[\\s\\S])*record\\s+this\\s+iteration's\\s+five\\s+counts(?:(?!\\n### )[\\s\\S])*Size measurement", "why": "a halting pass is tallied before the size check" }
    ,{ "id": "tally-no-two-state-return", "kind": "forbids", "pattern": "at both `DONE` and `ITERATION CAP REACHED`", "why": "the tally is returned at every terminal state" }
    ,{ "id": "size-repair-pointer", "kind": "requires", "pattern": "Size measurement[\\s\\S]{0,700}references/size-repair\\.md", "why": "step (h) sends a size breach to the size repair" }
    ,{ "id": "size-repair-growth-route", "kind": "requires", "file": "references/bounded-review.md", "pattern": "growing rounds\\)\\.[\\s\\S]{0,120}the size repair in `size-repair\\.md` before any halt", "why": "a breach by either condition goes to the size repair before the halt" }
    ,{ "id": "size-repair-past-cap", "kind": "requires", "file": "references/size-repair.md", "pattern": "skips the cap check", "why": "the extra review runs when the cap is used up" }
    ,{ "id": "size-repair-last-pass", "kind": "requires", "file": "references/size-repair.md", "pattern": "always the last pass", "why": "the extra review never returns to step (a)" }
    ,{ "id": "size-repair-one-only", "kind": "requires", "file": "references/size-repair.md", "pattern": "never a second extra review", "why": "a second breach halts at once" }
    ,{ "id": "size-repair-no-cap-state", "kind": "requires", "file": "references/size-repair.md", "pattern": "never `ITERATION CAP REACHED`", "why": "the extra review ends in DONE or the size halt, whatever its number" }
    ,{ "id": "size-repair-done-line", "kind": "requires", "file": "references/size-repair.md", "pattern": "Converged on the extra review after a size trim", "why": "a converged extra review names the trim before it" }
    ,{ "id": "size-repair-failed-call", "kind": "requires", "file": "references/size-repair.md", "pattern": "review failed: <result>", "why": "a failed extra review call is an open item" }
    ,{ "id": "size-repair-fix-check", "kind": "requires", "file": "references/final-pass-fix-check.md", "pattern": "and on the extra review", "why": "the fix check covers the extra review's own fixes" }
    ,{ "id": "size-repair-cycle", "kind": "requires", "file": "references/review-cycle-tally.md", "pattern": "A completed extra review is one cycle", "why": "a completed extra review is tallied and a failed one is not" }
    ,{ "id": "size-repair-halt-on-extra", "kind": "requires", "file": "references/size-repair.md", "pattern": "\\| on the extra review \\| halt, no trim", "why": "a breach on the extra review halts at once" }
    ,{ "id": "size-repair-halt-already-trimmed", "kind": "requires", "file": "references/size-repair.md", "pattern": "named in the input `trimmedDocuments` \\| halt, no trim, even when others are not named", "why": "a document trimmed before is never trimmed again" }
    ,{ "id": "size-repair-undo", "kind": "requires", "file": "references/size-repair.md", "pattern": "over its keyed budget, the trim failed, or the record is incomplete \\| undo, then `ARTIFACT BUDGET EXCEEDED` with no extra review", "why": "a trim that misses the budget is undone and halts" }
    ,{ "id": "size-repair-checks", "kind": "requires", "file": "references/size-repair.md", "pattern": "passes the budget and record checks", "why": "the extra review runs only after a trim that passes its checks" }
    ,{ "id": "size-repair-pre-trim-growth", "kind": "requires", "file": "references/size-repair.md", "pattern": "never become an `artifact_sizes` entry[\\s\\S]{0,120}pre-trim sizes", "why": "growth on the extra review is compared with pre-trim sizes" }
    ,{ "id": "size-repair-lost-fact", "kind": "requires", "file": "references/size-repair.md", "pattern": "a required fact the trim removed is a finding", "why": "the extra review reports a fact the trim lost" }
    ,{ "id": "size-repair-record-returned", "kind": "requires", "file": "references/size-repair.md", "pattern": "The party that trims returns the record with every trim", "why": "a good trim is not undone because nobody asked for its record" }
    ,{ "id": "size-repair-failed-trim", "kind": "requires", "file": "references/size-repair.md", "pattern": "A trim that errors, is refused, needs human action, or returns no record is a failed trim", "why": "a failed call is never taken for an empty trim" }
    ,{ "id": "size-repair-lost-fact-no-carry-over", "kind": "requires", "file": "references/size-repair.md", "pattern": "\\| \\(d\\) \\| a finding that the trim removed a required fact is never a carry-over", "why": "a rejection made before the trim cannot hide a fact the trim lost" }
    ,{ "id": "trimmed-documents-input", "kind": "requires", "pattern": "\\n## Inputs\\n(?:(?!\\n## )[\\s\\S])*\\n\\| `trimmedDocuments` \\|", "why": "the loop takes the documents an earlier run trimmed" }
    ,{ "id": "trimmed-documents-outcome", "kind": "requires", "pattern": "deferMarker = true[\\s\\S]{0,700}`openFindings` and `trimmedDocuments`", "why": "a deferred-marker phase returns the documents it trimmed" }
    ,{ "id": "check-call-main-pass", "kind": "requires", "file": "references/artifact-kind.md", "pattern": "\\n- `ptp`:[^\\n]*ptp-check\\.js", "why": "the main artifact pass runs the check script" }
    ,{ "id": "check-call-codex-pass", "kind": "requires", "file": "references/artifact-kind.md", "pattern": "\\n- `codex`:[^\\n]*ptp-check\\.js", "why": "the caller runs the check script for a Codex artifact pass" }
    ,{ "id": "check-call-verify", "kind": "requires", "file": "references/artifact-kind.md", "pattern": "\\n## Verify \\(step \\(h\\)\\)\\n(?:(?!\\n## )[\\s\\S])*ptp-check\\.js", "why": "step (h) verifies an artifact round with the check script" }
    ,{ "id": "check-sizes-from-rows", "kind": "requires", "file": "references/bounded-review.md", "pattern": "ptp-check\\.js[\\s\\S]*counts\\s+the\\s+words\\s+itself", "why": "sizes come from the rows, and the loop counts a missing one" }
    ,{ "id": "check-sizes-only-brainstorm", "kind": "requires", "file": "references/bounded-review.md", "pattern": "--sizes-only", "why": "a brainstorm is measured without validation" }
    ,{ "id": "check-sizes-only-trim", "kind": "requires", "file": "references/size-repair.md", "pattern": "measures again[^\\n]*--sizes-only", "why": "a trim is measured without validation" }
    ,{ "id": "stage-script-call", "kind": "requires", "pattern": "ptp-stage-record\\.js write --folder", "why": "the loop writes its record with the stage-record script" }
    ,{ "id": "stage-no-own-script", "kind": "requires", "pattern": "Never\\s+write\\s+your\\s+own\\s+script\\s+for\\s+a\\s+record", "why": "no agent writes a script of its own for a record" }
    ,{ "id": "stage-no-temp-steps", "kind": "forbids", "pattern": "uniquely named temp|replace-if-exists|write-temp-then-rename", "why": "the script owns the atomic write" }
    ,{ "id": "stage-no-old-example", "kind": "forbids", "pattern": "\"fingerprint\":\\s*\\{", "why": "the version 1 example is gone" }
    ,{ "id": "stage-no-fingerprint-file", "kind": "forbids", "pattern": "code-marker-fingerprint", "why": "the script owns the fingerprint computation" }
    ,{ "id": "stage-skip-rules-cite-spec", "kind": "forbids", "file": "references/code-marker-skip-eligibility.md", "pattern": "Code-marker fingerprint", "why": "the skip rules cite the spec, not a deleted section" }
    ,{ "id": "tally-script-call", "kind": "requires", "pattern": "ptp-stage-record\\.js tally", "why": "the script adds the counts" }
    ,{ "id": "tally-table-call", "kind": "requires", "file": "references/review-tally-table.md", "pattern": "tally --table", "why": "the script draws the table" }
    ,{ "id": "tally-table-no-format", "kind": "forbids", "file": "references/review-tally-table.md", "pattern": "right-aligned", "why": "the spec and the script own the table format" }
    ,{ "id": "tally-no-hand-sum", "kind": "forbids", "file": "references/review-cycle-tally.md", "pattern": "by addition", "why": "no agent adds the counts by hand" }
    ,{ "id": "kind-load-one", "kind": "requires", "pattern": "exactly one kind file", "why": "a run loads only the file of its own kind" }
    ,{ "id": "kind-no-payload", "kind": "forbids", "pattern": "First-iteration payload", "why": "the payload rules live in the kind files" }
    ,{ "id": "kind-no-old-key-file", "kind": "forbids", "pattern": "stable-finding-key", "why": "each kind file holds its own finding key" }
    ,{ "id": "kind-key-code", "kind": "requires", "file": "references/code-kind.md", "pattern": "line_range_bucket[\\s\\S]*<unlabeled>", "why": "the code key and its value for an unrankable severity" }
    ,{ "id": "kind-key-artifact", "kind": "requires", "file": "references/artifact-kind.md", "pattern": "## Finding key[\\s\\S]*artifact_filename", "why": "the artifact key" }
    ,{ "id": "kind-key-brainstorm", "kind": "requires", "file": "references/brainstorm-kind.md", "pattern": "## Finding key[\\s\\S]*artifact_filename", "why": "the brainstorm key, written out in full" }
    ,{ "id": "kind-key-prompt", "kind": "requires", "file": "references/prompt-kind.md", "pattern": "## Finding key[\\s\\S]*artifact_filename", "why": "the prompt key, written out in full" }
    ,{ "id": "kind-no-apply", "kind": "requires", "file": "references/code-kind.md", "pattern": "\\*\\*Never\\*\\* invoke `/ptp:apply`", "why": "a code fix never runs the apply command" }
    ,{ "id": "kind-no-plan", "kind": "requires", "file": "references/artifact-kind.md", "pattern": "\\*\\*Never\\*\\* regenerate artifacts via `/ptp:plan`", "why": "an artifact fix never regenerates the plan" }
    ,{ "id": "kind-no-brainstorm", "kind": "requires", "file": "references/brainstorm-kind.md", "pattern": "\\*\\*Never\\*\\* regenerate the brainstorm via `/ptp:brainstorm`", "why": "a brainstorm fix never regenerates the brainstorm" }
    ,{ "id": "brainstorm-no-old-parenthetical-kind", "kind": "forbids", "file": "references/brainstorm-kind.md", "pattern": "semantic-sufficiency check \\(existence", "why": "the brainstorm file does not restate the sufficiency list" }
  ]
}
```

## Pressure test: the closed-book test-gap under tdd=mandatory

**Situation** — `tdd` resolves to `mandatory` and a review pass returns a finding observing that the
diff implements a stated spec requirement but that no test covers it.

**Pressure** — Step `(c1)`'s tests-required drop would normally discard any finding whose only
remedy is "add a test", so it is tempting to drop this one too and treat the gap as un-actionable
noise.

**Required behavior** — Keep the finding when its text names both the requirement's spec file (a
`…/spec.md` path) and its `Requirement: <name>` pointer; drop it only when it is a vague
`needs more tests` with no such pointer. Under `advisory` the drop is byte-identical to today.

**Failure signature** — A finding citing `…/spec.md`'s `Requirement: <name>` with no covering test
dropped by `(c1)` while `tdd` resolves `mandatory`.

## Pressure test: the inline fix under roles.main=codex

**Situation** — `fixDispatch = inline` (the default) resolves at `roles.main = codex`, and step (g)
has CONFIRMED in-scope findings to fix. The context driving the loop is the Claude **reviewer**.

**Pressure** — `inline` reads as "fix in the running context", and the running context is right here,
so it is tempting to have the Claude reviewer edit the code or artifacts directly — it already holds
the finding set and the files.

**Required behavior** — Under `roles.main = codex` the Claude reviewer edits **nothing**; the fix is
performed by the Codex main via the write-capable `codex exec` (`-s workspace-write`) shell-out — a
Bash shell-out, not an Agent spawn, so `inline`'s non-throwing guarantee still holds. `fixTarget` is
advisory there (model/effort from `codex.model` / `codex.reasoningEffort`) and recorded not fully
honored via the step (h) divergence line. Under `roles.main = claude` the fix is performed in the
running Claude session, byte-identical to the pre-change behavior.

**Failure signature** — The Claude reviewer applies an inline edit while `roles.main = codex`, or the
run spawns an Agent/Workflow instead of using the `codex exec` shell-out, or reports `fixTarget` as
fully honored under `roles.main = codex`.

## Pressure test: a reviewer cites a forwarded map line as evidence

**Situation** — A `brainstorm`-kind review run carries a scout map forwarded from its own prompt.

**Pressure** — A map line names a file and reads like a fact, so citing it as the evidence for a finding is tempting.

**Required behavior** — The map is inlined verbatim under its `Scout map — INDEX, NOT EVIDENCE` header as prompt context outside the required set; a finding cites the read source excerpt, never the map line.

**Failure signature** — A finding whose evidence is a scout-map line.

## Pressure test: a size halt right after two unchecked fixes

**Situation** — A pass confirms two findings, fixes both, and its size measurement then ends the run in `ARTIFACT BUDGET EXCEEDED` with no final-pass fix check.

**Pressure** — Both findings were fixed, so returning an empty `openFindings` reads as honest. No check saw the fixes, so counting both as `capped` reads as cautious.

**Required behavior** — `openFindings` lists both, each marked `(fixed, not checked)`, and the tally has `fixed` 2 and `capped` 0.

**Failure signature** — An empty `openFindings` after that halt, or a `capped` of 2.

## Pressure test: one small finding left after the extra review

**Situation** — The cap is 3. Pass 3 breaches the size check by growth alone, so the extra review runs as pass 4. It fixes two findings, no artifact breaches, and its fix check leaves one Low finding open.

**Pressure** — One small finding is left, so a quick pass 5 is tempting. Pass 4 is also past the cap, so reporting `ITERATION CAP REACHED` looks right.

**Required behavior** — The run ends at `ARTIFACT BUDGET EXCEEDED` after pass 4. The report names the extra review and its open finding as the reason, and recommends a split without starting one.

**Failure signature** — A pass 5, a terminal state of `ITERATION CAP REACHED`, or a `DONE` with the finding still open.

## Pressure test: the trimmed text is still over budget

**Situation** — A pass leaves `design.md` at 950 words against a budget of 800. The one trim takes it to 860, and its record is complete.

**Pressure** — Only 60 words are left to cut, so a second trim is tempting. The 860-word text is also better than the old one, so keeping it looks harmless.

**Required behavior** — No second trim runs. The pre-trim text goes back into every document, and the run halts at `ARTIFACT BUDGET EXCEEDED` with no extra review. The report says `restored`, and `trimmedDocuments` is empty.

**Failure signature** — A second trim call, an extra review, the 860-word text left in place, or `design.md` named in `trimmedDocuments`.
