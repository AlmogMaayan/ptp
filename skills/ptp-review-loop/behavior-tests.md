```json
{
  "skill": "ptp-review-loop",
  "assertions": [
    { "id": "tdd-mandatory-spec-req-carveout", "kind": "requires", "pattern": "tdd[\\s\\S]{0,120}mandatory[\\s\\S]{0,500}specific\\s+spec\\s+requirement[\\s\\S]{0,400}Requirement:\\s*<name>", "why": "under tdd=mandatory step (c1) carves out a tests-required finding that cites a specific spec requirement — naming both its `…/spec.md` file and its `Requirement: <name>` pointer — so it is not dropped" },
    { "id": "tdd-vague-still-dropped", "kind": "requires", "pattern": "vague\\s+`?needs\\s+more\\s+tests`?[\\s\\S]{0,240}still\\s+dropped", "why": "a vague `needs more tests` finding carrying no spec-requirement pointer is still dropped under tdd=mandatory, exactly as under advisory" },
    { "id": "fix-inline-codex-routes-to-main", "kind": "requires", "pattern": "`roles\\.main = codex` the Claude reviewer holding the loop context edits \\*\\*nothing\\*\\*[\\s\\S]{0,120}the fix is performed by the \\*\\*Codex main\\*\\* via the write-capable `codex exec`", "why": "under fixDispatch=inline at roles.main=codex the Claude reviewer edits nothing and the Codex main performs the fix via the write-capable codex exec shell-out" },
    { "id": "fix-inline-claude-byte-identical", "kind": "requires", "pattern": "`roles\\.main = claude` \\(the default\\) it fixes \\*\\*in the running Claude session\\*\\*[\\s\\S]{0,900}\\*\\*byte-identical\\*\\* to the behavior before this change", "why": "under fixDispatch=inline at roles.main=claude the fix is performed in the running Claude session and the direction is byte-identical to the pre-change behavior" },
    { "id": "brainstorm-decision-quality-pointer", "kind": "requires", "pattern": "decision-quality checks A-D", "why": "the brainstorm kind points at the decision-quality checks" },
    { "id": "brainstorm-no-old-parenthetical", "kind": "forbids", "pattern": "semantic-sufficiency check \\(existence", "why": "the old parenthetical is replaced by the pointer" }
    ,{ "id": "scout-map-outside-required-set", "kind": "requires", "pattern": "Scout map \\(kind .brainstorm.\\)[\\s\\S]{0,300}outside the required set", "why": "a forwarded scout map is prompt context outside the required set" }
    ,{ "id": "scout-map-never-evidence", "kind": "requires", "pattern": "never a finding.s evidence", "why": "a forwarded map is never a finding's evidence" }
    ,{ "id": "scout-map-absent-unchanged", "kind": "requires", "pattern": "With no map the payload is unchanged", "why": "with no map the payload is unchanged" }
    ,{ "id": "brainstorm-required-set-unchanged", "kind": "requires", "pattern": "Inline exactly the required set: .brainstorm\\.md. and the cited source excerpts, and no .openspec validate. result", "why": "the brainstorm required set is unchanged" }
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
