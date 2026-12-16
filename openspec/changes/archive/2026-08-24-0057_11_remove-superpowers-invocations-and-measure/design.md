# Design — 0057_11 remove Superpowers invocations and measure B2

## 1. The rewiring map

Seven capabilities, one PTP skill each. Every call site is a `Skill` invocation or a prose reference to
one; the replacement keeps the same position in the same sentence.

| Superpowers capability | PTP skill | Sites |
|---|---|---:|
| `superpowers:brainstorming` | `ptp-brainstorming` | 15 |
| `superpowers:writing-plans` | `ptp-writing-plans` | 3 |
| `superpowers:receiving-code-review` | `ptp-receiving-code-review` | 11 |
| `superpowers:requesting-code-review` | `ptp-requesting-code-review` | 2 |
| `superpowers:systematic-debugging` | `ptp-systematic-debugging` | 3 |
| `superpowers:test-driven-development` | `ptp-test-driven-development` | 1 |
| `superpowers:verification-before-completion` | `ptp-verification-before-completion` | 1 |

Files carrying at least one invocation (18): `agents/ptp-apply.md`, `agents/ptp-review.md`,
`commands/analyze.md`, `commands/brainstorm.md`, `commands/brainstorm-full.md`,
`commands/brainstorm-only.md`, `commands/codex-review-loop.md`, `commands/codex-review-plan-loop.md`,
`commands/codex-review-prd-loop.md`, `commands/plan.md`, `commands/plan-multiple.md`,
`commands/review-fix.md`, `commands/review-full.md`, `commands/review-loop.md`,
`commands/review-plan-full.md`, `skills/ptp-analyze/SKILL.md`, `skills/ptp-brainstorm-full/SKILL.md`,
`skills/ptp-review-loop/SKILL.md`.

The counts and the file list are re-derived at apply time by the enumeration task rather than trusted
from this table, so a file added by a concurrently applied sibling cannot be missed.

**Override prose deleted with the invocation.** Only sentences that exist to undo Superpowers behavior
go: the `docs/plans/` default-path override in `commands/brainstorm.md`, `commands/brainstorm-only.md`,
and `commands/plan.md`, and the "the `superpowers:…` skill defaults to …" framing. The output path is
then stated positively ("write the file to …"). General autonomy rules ("no clarifying questions", "no
approval gates") stay: they are the command's own contract and `0057_03` owns their compaction.

## 2. Terminology rewrite (no invocation, but a name)

Twenty-one further files name Superpowers in prose — 39 name it in all, 18 of which carry an invocation
token and are handled by §1. Three substitutions cover the rest:

| Current | Replacement | Why |
|---|---|---|
| "the Superpowers phase / loop / reviewer" | "the main phase / the main-agent loop / the main reviewer" | Agent-neutral: at `roles.main=codex` the main agent is Codex and the old wording was already wrong. |
| "runs Superpowers-only" | "runs main-only" | Same reason; the label also appears in `codex.mode` skip messages. |
| "composing Superpowers, OpenSpec, and Codex" | "composing OpenSpec and Codex" | The composed-with claim must stay true. |

Where a sentence names the *agent* rather than the phase (`roles.main=claude` means main = Claude), it
becomes "Claude", not "PTP": the agent is Claude, and the skills it loads are PTP's.

Untouched by rule: `openspec/changes/archive/**` and the README changelog table. (The repository keeps
no `CHANGELOG.md`; the README table is the changelog.)

## 3. Identity rename and legacy tolerance

These values name **phases**, not agents. `roles.main` decides which agent runs the main phase, so an
agent-named value would differ between the two directions while the phase does not — and the agent is
already carried explicitly by §4's `mainAgent`/`reviewerAgent`. This is the same distinction §2 draws when
it says a sentence naming the *agent* says "Claude": the agent is Claude, the phase is PTP's.

**Written value.** `superpowers` becomes `ptp` in: `reviewers` array members of every `stages/*.json`
record; the `reviewer` argument passed to `ptp-review-loop`; the terminal and skip labels that name the
main phase.

**Read value.** Every reader treats `"superpowers"` as an alias of `"ptp"`. Three readers matter:

1. `/ptp:status` — renders the note; an alias must not be treated as the "semantically odd" value the
   tolerant-read clause degrades.
2. The code-marker skip predicate's condition 6 — compares the marker's `reviewers` against the set a
   review invoked now would produce. Without the alias a pre-migration converged marker silently loses
   its authority and forces a redundant `/ptp:review-full`.
3. The `-full` orchestrators — assemble the union of phases that ran.

The alias is defined once, in `superpowers-migration`. The two `review-loop` requirements and the
`status` requirement additionally carry it inline, because a reader implementing those requirements must
not have to discover the alias elsewhere to be correct. That is a deliberate, bounded duplication of one
sentence, made because the failure mode is silent.

**Direction is one-way.** Writers emit `ptp` only. Nothing converts stored records; a legacy record is
read, not rewritten.

## 4. Workflow result fields

`workflows/ptp-full-apply.js` declares the review agent's structured result. Today's fields are
agent-named (`superpowersFixes`, `codexFixes`); the analysis directs role-based names.

```
mainFixes:      integer   // confirmed in-scope fixes from the main phase
reviewerFixes:  integer   // confirmed in-scope fixes from the reviewer phase
mainAgent:      string    // "claude" | "codex" — which agent filled the main role
reviewerAgent:  string    // "codex" | "claude"
```

Renaming only `superpowersFixes` would leave one role-named and one agent-named field, so both are
renamed and the agent identity moves into its own two fields, where it is now explicit rather than
implied by a field name. Neither new field is `required`, matching how `minSeverity` was added.

**Legacy read.** When a result carries `superpowersFixes`/`codexFixes` and not the new pair, the reader
maps `superpowersFixes → mainFixes` and `codexFixes → reviewerFixes` and sets `mainAgent: "claude"`,
`reviewerAgent: "codex"` — the default pairing, `roles.main` defaulting to `claude`. This is an
**inference, not a record**: the agent-named fields did not predate `roles.main` (both arrived in epic
`0027`), so a legacy result written under `roles.main = codex` would have the opposite pairing and nothing
in the payload distinguishes the two. The counts are exact either way — only the agent labels are
inferred — so the two agent fields SHALL be reported as inferred rather than as recorded values, and a
reader SHALL NOT present them as evidence of which agent actually ran. When neither pair is present the count is reported as unknown; a zero is never
substituted.

## 5. Spec-delta strategy

Eight capabilities name Superpowers. Five (`manual-task-rubric`, `review-brainstorm`, `review-severity`,
`run-at-model`, `status`) already have *some* requirement modified by a concurrently planned B1 slice.
That is a hazard, not a collision: the unit that collides is the **requirement**, not the capability — two
`MODIFIED` blocks on the same requirement would make the archive order decide its content, whereas two
slices modifying different requirements of one capability compose cleanly. The selection rule below is
what keeps the hazard from becoming a collision, and the check at the end of this section confirms it
did.

So the rename has **one owner** — `superpowers-migration`, created by `0057_07` and touched by no other
slice — plus **four targeted modifications**, chosen by one test: *does the requirement write or compare
a literal that this slice changes?*

| Delta | Requirement | Why it must change |
|---|---|---|
| `review-loop` MODIFIED | Review-loop writes a per-kind review-convergence marker at its terminal states | Specifies the `reviewers` values a writer writes. |
| `review-loop` MODIFIED | A code marker authorizes skipping a review only under six conjunctive conditions | Condition 6 compares the literal set; a stale set silently revokes skips. |
| `review-severity` MODIFIED | Workflow review agent reports its effective threshold and below-threshold findings | Names `superpowersFixes` as a schema field. |
| `status` MODIFIED | Review steps render as inferred and tolerate marker absence | Names the expected `reviewers` domain. |
| `superpowers-migration` ADDED | five requirements | The invocation gate, the identity alias, the result-field rename, the dependency surface, and the independence proof. |
| `token-baseline` ADDED | one requirement | The scoped `compare` subcommand. |

Requirements that merely narrate ("the Superpowers phase always runs") are covered by the vocabulary
requirement and corrected in the files they describe; their spec text is corrected by whichever slice
next modifies them. This is recorded as a known, bounded inconsistency rather than hidden.

Sibling non-collision was checked against every `0057_0N/specs/**` delta: `0057_04` modifies
`manual-task-rubric`'s rubric requirement, `review-brainstorm`'s methodology requirement,
`review-severity`'s below-threshold requirement, and only *adds* to `review-loop`; `0057_05` modifies
`status`'s derivation requirement. None of the four requirements above appears in any sibling delta.

## 6. Independence proof

Two automatable checks plus one relocated human note.

**Static gate (one command, owned by the spec):**

```
! grep -rno "superpowers:[a-z-]*" commands agents skills workflows scripts README.md .claude-plugin | grep -v ":superpowers:using-superpowers$"
```

No match is the pass condition, and the leading `!` is what makes that condition an exit status of `0`:
a `grep -v` that selects nothing exits `1`, so the unnegated pipeline would fail precisely when the work is
done. `-o` makes each output line one `file:line:token`, so the filter is
anchored on the token rather than on the line: a line-level `grep -v "superpowers:using-superpowers"`
would suppress a whole line and hide a real invocation that happened to share it with the citation. It
searches the invocation token `superpowers:`, not the word
`Superpowers`, because the migration note legitimately names the plugin — and it filters
`superpowers:using-superpowers`, which `0057_07` requires the migration note to cite as the skill another
plugin's `SessionStart` hook can inject. Archived changes are outside the searched roots by
construction, and the README changelog rows survive the `superpowers:`-token filter because they name
the plugin by word only.

**End-to-end run.** The implementing agent runs one full PTP planning path and one review path on a
throwaway change id using only the seven `ptp-*` skills, confirms artifacts validate, and deletes the
throwaway folder. This is performed and verified by the agent, unaided.

**Deliberately not a script.** A third `scripts/ptp-skill-*.js` would land beside the two the sibling
slices already add (see `proposal.md > Context`). The gate is a single grep held in the spec, which any
surviving harness can absorb later without a migration.

## 7. Measurement design

`scripts/ptp-token-baseline.js` gains `compare`, so `countingRule` keeps exactly one owner and no second
word-counting implementation exists.

```
node scripts/ptp-token-baseline.js compare --before <record.json> --after <record.json> \
     --scope <scope.json> --out baselines/<name>.json
```

`scope.json` covers the **measured source surfaces** only — the runtime files under `commands/`,
`agents/`, `skills/`, `workflows/`, `scripts/`, `README.md` and `.claude-plugin/`, plus the external skill
bodies. The measurement's own outputs are deliberately outside it: `baselines/*.json` does not exist when
`b2-pre` is captured, and this change's own artifacts under `openspec/changes/` are written across the
measurement rather than before it — naming either would produce a path in neither record, which is a scope
defect by rule. It lists, per file path, one classification:

- `b2` — changed only by B2 (the seven `skills/ptp-*/SKILL.md` replacements, `ptp-skill-contract`,
  `.claude-plugin/plugin.json`).
- `shared` — changed by B2 *and* by a B1 slice (`commands/*.md`, `skills/ptp-review-loop/SKILL.md`,
  `README.md`, …). Reported per file, excluded from the headline, never split by estimate.
- `external` — the Superpowers skill bodies PTP no longer loads, counted from the installed plugin cache
  under the same `countingRule`, or recorded `unavailable` with its reason. These paths are in neither
  captured record, so their counts come from reading the cache at comparison time, not from a
  before/after difference. Direction is supplied explicitly: PTP loaded the body before and does not
  after, so the entry is `before` = the count, `after` = `0`, `delta` = the negated count. The `external`
  section carries its own total and sits beside the in-repository headline, never inside it — otherwise a
  saving outside the repository would inflate a figure the scope list defines over repository files.

Three captures and two comparison runs are involved. The captures are the frozen `0057_01` program
baseline, a `b2-pre` capture taken immediately before the first rewiring edit of this slice, and a
`b2-post` capture taken after it. The first comparison (`b2-pre` → `b2-post`, written to
`baselines/b2-result.json`) is this slice's own rewiring delta. The second (the `0057_01` record, pinned by path in the scope file's `programBaseline` key rather than
discovered by globbing `baselines/`, →
`b2-post`, written to `baselines/b2-attribution.json`) is the whole-epic figure: files that did not exist
at baseline — the seven replacement skills and the skill contract, which that record either omits or
carries as `missing` entries — appear as `added` in either case and enter the headline as B2's cost. That
equivalence is what the `compare` requirement states normatively; without it a `missing` before-entry
would propagate as `missing` and B2's own cost would never reach its attribution headline. Both runs use the same scope list, so a B1-shared file is
excluded from both headlines.

Provenance travels with the record under fixed names, so that a figure can be traced to the two captures
it came from: `sources.before` and `sources.after`, each an object carrying `name` and `digest`, plus a
top-level `countingRule` — the rule both captures were produced under, and the one `compare` refuses to
cross. These are the field names the verification tasks assert.

The output record is frozen and refuses overwrite, exactly like `capture`. Its headline is the sum over
`b2` files only. Nothing in it is derived from input tokens, and no absent value becomes a zero.

## 8. Order of work

Preflight (all seven skills + `scripts/ptp-token-baseline.js` present) → `b2-pre` capture → rewiring →
terminology → identity/result rename with legacy readers → dependency-surface removal → static gate and
end-to-end run → `b2-post` capture → `compare` → `openspec validate --strict`. Capturing before any edit
is what makes the slice-local delta meaningful; every later step is verified by a command in `tasks.md`.
