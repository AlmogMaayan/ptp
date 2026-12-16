# Design — 0054_05_clarify-in-review-semantics

Prose-only slice. There is no runtime component, no data flow, and no state machine change. What this
document carries is (a) the exact inventory of surfaces, verified against the working tree, (b) the
single-authoring rule that keeps the fix from becoming five new drift sites, and (c) the derivation
order the edits must follow.

## 1. The semantics being fixed

| Status | What is missing | Who supplies it |
|---|---|---|
| `blocked` | the **human verification** — `/ptp:full` did not converge, usually because an apply agent correctly refused a manual-only task | a human performs the check, then bare `/ptp:backlog-continue` supplies the convergence the run never had |
| `in-review` | the **archive** — `/ptp:full` *did* converge; nothing is archived and nothing is committed, because `/ptp:backlog-run` performs neither | bare `/ptp:backlog-continue` supplies the archive the runner is forbidden to perform |

Both rows are already implied by `skills/ptp-backlog/SKILL.md`'s guard 3 (lines 1529–1556), which says
in prose: *from `blocked` the proof supplies the convergence the run never had; from `in-review` it
supplies the archive the runner is forbidden to perform.* What is missing is the same statement at the
**definition** of `in-review`, where a reader meets the status for the first time.

Consequence for the automated review, which is the part every misleading surface gets wrong: for an
`in-review` epic the code review **has already converged** — that is what "every slice in
`ptp-full-apply`'s `processed` bucket" means. `/ptp:backlog-continue` therefore **re-proves** that
convergence from the change's `reviews/code.json` marker (`openspec/specs/backlog-continue/spec.md`
lines 50–69) and re-runs `/ptp:review-full` only when the marker is ineligible. Describing the review as
outstanding work for an `in-review` target is not merely imprecise — it contradicts a shipped
requirement in the same spec file.

## 2. Verified inventory

Built by grepping `in-review`, `In Review`, `review-full then`, `no performer`, `awaiting`, and
`automated review` across `README.md`, `commands/`, `skills/`, and `openspec/specs/`. Line numbers are
from the working tree at planning time and are advisory — every task matches on **text**, not on a line
number.

### 2.1 Live normative contradictions (must fix)

| # | Surface | Offending text | Why it is wrong |
|---|---|---|---|
| N1 | `openspec/specs/backlog/spec.md:760` | "**`in-review` SHALL be part of the enum and SHALL have no performer in this version.**" | `0046_03` gave it one writing row and two leaving rows; line 338–339 of the same file already declares this clause superseded, and the requirement at line 1888 supplies the performers |
| N2 | `openspec/specs/backlog-continue/spec.md:377–380` | "The bare flow's steps SHALL be unchanged for an `in-review` target: … drive `/ptp:review-full <change-id>` to its convergence gate" | contradicts lines 50–69 of the same file, which make `/ptp:review-full` conditional on marker ineligibility |

### 2.2 Live user-facing text that reads as "review outstanding" (must fix)

| # | Surface | Offending text |
|---|---|---|
| U1 | `README.md:245` | "drives `/ptp:review-full` then `/ptp:archive`, and only then writes `done`" |
| U2 | `commands/backlog-continue.md:2` (`description` frontmatter) | "re-verify, run /ptp:review-full to convergence, archive, and land the entry on done" |
| U3 | `skills/ptp-backlog-continue/SKILL.md:3` (`description` frontmatter) | "re-verification before the sign-off is trusted, the review-full convergence gate, archive" |

U2 is the sharper defect: the **body** of the same file, lines 120–123, already carries the marker-skip
caveat ("unless an eligible `reviews/code.json` review-convergence marker proves that review
redundant"), so the file disagrees with itself between its frontmatter and its prose.

### 2.3 Ambiguous, un-glossed (should fix)

| # | Surface | Problem |
|---|---|---|
| G1 | `README.md:234` | board setup step 3 lists `Backlog`, `Ready`, `In Progress`, `In Review`, `Done` with no gloss; a first-time reader infers the meaning from the name and infers it wrong |
| G2 | `openspec/specs/plugin-docs/spec.md:398–437` | the requirement mandating that list mandates only the **names and their order**, so an un-glossed README is compliant; without moving the obligation, the G1 fix is one rewrite away from being lost |

### 2.4 Verified correct — deliberately not touched

- `skills/ptp-backlog/SKILL.md:135–139` — "**`in-review`** means *converged but not yet archived*" —
  already the intended definition. Line 139's "with no performer on any row" narrates what `0046_01` did
  and is immediately followed by "`0046_03` supplied its two transitions"; it is history, scoped by
  tense, and rewriting it would destroy provenance the file deliberately records.
- `skills/ptp-backlog/SKILL.md:1341–1355, 1529–1556` — transition table rows 2 and 3, the resting-state
  note, and guard 3. Correct, and row 3 already says "the gate satisfied by its own `/ptp:review-full`
  or by a marker it re-proved in this invocation".
- `commands/backlog.md:56, 65–71` — "`in-review` is a healthy resting state, not a defect".
- `commands/backlog-run.md:91, 115–116`; `skills/ptp-backlog-run/SKILL.md:967` — "a converged epic
  landing on `in-review`, never `done`"; "awaiting `/ptp:backlog-continue`". The word *awaiting* here
  names the **command**, not a review.
- `commands/backlog-edit.md:201–251` — refusal text; no semantic claim.
- `skills/ptp-config/SKILL.md:164, 241` and `README.md:105` — status→option-name mapping rows.
- `openspec/specs/backlog/spec.md:334–339, 1888–2035` — the `0046_03` requirements; already correct, and
  the reason N1 is a leftover rather than the live definition.

## 3. Single-authoring rule

**Single-*authoring*, not single-*mention*.** The distinction sentence is repeated by the `backlog` spec
delta and by `README.md`, and it has to be: a surface that only pointed at `ptp-backlog` without saying
what the distinction is would leave the misleading reading exactly where it was. What the rule forbids is
a **second author** — a surface that states the distinction in its own terms, qualifies it, or adds a
bound the owner does not state. Every repetition is in the owner's terms with `ptp-backlog` named.

The distinction sentence is authored in **exactly one** place — `skills/ptp-backlog/SKILL.md`'s
`in-review` definition paragraph — because:

1. `ptp-backlog` is the declared owner of the status enum, the transition table, and the guards. Every
   other backlog surface in this repo cites it rather than restating it, and
   `openspec/specs/plugin-docs/spec.md:428–429` makes that explicit for the README: it "SHALL name the
   owning skill as authoritative and SHALL NOT introduce any obligation, bound, or exception the owner
   does not state."
2. Five copies of a definition is five places for the next change to drift.

Everything else is a **consequence** phrased at its own altitude:

- `README.md:234` — one parenthetical gloss for a board builder.
- `README.md:245` — one catalog row naming the gate.
- The two `description` strings — one clause each.
- The three spec deltas — normative obligations that *require* those surfaces to be correct, without
  re-authoring the definition.

## 4. Derivation order, and who performs each edit

The three capability corrections are **spec deltas**, authored in this change folder during planning and
applied to `openspec/specs/**` by `/ptp:archive`. This repository forbids hand-editing a main spec — every
recent change's `tasks.md` says so explicitly — so no implementing agent touches those three files. N1 and
N2 are contradictions **inside existing requirements**, which means they can only be retired by a
`## MODIFIED Requirements` restatement of the requirement that contains them; an `ADDED` requirement
asserting that the old clause "shall not survive" would leave the clause in place and reproduce, one
requirement later, exactly the self-contradiction this change exists to remove. The `plugin-docs` change
adds obligations without altering an existing requirement, so it stays purely `ADDED`.

```
specs/backlog/spec.md            MODIFIED entry-model requirement  (retires N1) ┐
specs/backlog-continue/spec.md   MODIFIED resume-write requirement (retires N2) ├─ applied by /ptp:archive
specs/plugin-docs/spec.md        ADDED gloss + catalog obligations              ┘

skills/ptp-backlog/SKILL.md            (author the sentence)     ─┐
        │                                                         ├─ edited during /ptp:apply
        └──► README.md (G1, U1)  ·  commands/backlog-continue.md (U2)  ·  skills/ptp-backlog-continue/SKILL.md (U3)
```

The file-edit order is load-bearing for one reason only: a README gloss written before the owning skill
states the rule would itself violate `plugin-docs:428–429`. Everything downstream of that is independent,
and the deltas are already written, so they gate nothing at apply time.

## 5. Altitude rule for the review-gate wording

Corrected surfaces use one shape:

> the review gate — satisfied by an eligible `reviews/code.json` convergence marker, or by
> `/ptp:review-full` driven to convergence when it is not

and stop there. They do **not** restate:

- the six-condition eligibility predicate (owned by `review-loop`, cited by
  `openspec/specs/backlog-continue/spec.md:50–69`);
- the fingerprint's content or scope (sibling slice `0054_03`);
- the marker's stage naming (sibling slice `0054_02`).

This is what keeps a documentation slice from acquiring a hidden dependency on the mechanics its siblings
are concurrently changing: if `0054_03` narrows the fingerprint, none of this slice's sentences become
false, because none of them mentions a fingerprint.

Both branches are always kept. "The review is never re-run" would be a new falsehood replacing the old
one — an ineligible marker means `/ptp:review-full` runs exactly as it always did.

## 6. Verification approach

Two automated checks, both runnable by the implementing agent unaided:

1. **Positive assertions** — each of the four edited files contains its new text (a `grep -q` per file, or
   a single script asserting all of them).
2. **Delta assertions** — the `MODIFIED` section of the `backlog` delta contains no
   `SHALL have no performer` string, and the `MODIFIED` section of the `backlog-continue` delta contains
   no `drive /ptp:review-full <change-id> to its convergence gate` string. These are the checks that stand
   in for asserting over the main specs, which this change deliberately does not touch: the strings are
   still present in `openspec/specs/**` when the tasks complete, and `/ptp:archive` is what removes them.
3. **Negative assertion** — the three main spec files are unmodified.
4. **`npx -y openspec validate 0054_05_clarify-in-review-semantics --strict`.**

Note that `/openspec/` is **gitignored** in this repository (`.gitignore` line 24), so no `git`-based
check can see the deltas, the change folder, or the main specs. `git diff --stat` is therefore an
assertion over the four edited files only, and is used to prove that nothing under `workflows/`,
`scripts/`, or `agents/` moved — not to enumerate the change's full footprint.

A blanket "no file anywhere says X" regex is deliberately *not* the primary check: `README.md`'s version
history and `skills/ptp-backlog/SKILL.md:139` legitimately contain historical statements, and a check
that flags them would either fail permanently or need an exclusion list that itself drifts. The
end-state assertions above are exact and stable.

## 7. Testing

There is no test suite for prose. The repo's checks that apply here are `npx -y openspec validate
--strict` and the grep assertions in §6. The tasks encode both. No build or unit-test change is
expected; `tasks.md`'s final task runs whatever build/test commands the repo defines to confirm this
slice broke nothing, which for a docs-only diff should be a no-op pass.

## 8. Rollback

Before archive: `git checkout -- README.md commands/backlog-continue.md skills/ptp-backlog/SKILL.md
skills/ptp-backlog-continue/SKILL.md` and delete the change folder. The three main specs need no rollback
at all, never having been touched — which is a second reason the delta route is the right one here.
(`/openspec/` being gitignored, the change folder is deleted rather than checked out.) After archive,
rollback means reverting the archive's sync of the two `MODIFIED` restatements. Nothing is persisted
outside the repo, no board write occurs, and no consumer reads these strings at runtime in a way that
would need a migration.
