# Brainstorm — 0044_03_telemetry-setup-leaf

Extract the confirm-first `/ptp:telemetry setup` writer out of the `ptp-telemetry` monolith into a
dedicated command + skill leaf.

Run autonomously from `/ptp:plan` (no clarifying questions asked; every ambiguity is resolved below
and recorded under *Assumptions*).

---

## Context

`skills/ptp-telemetry/SKILL.md` is **3459 lines** and holds the entire telemetry contract: config
resolution, store layout, the ledger record, the OTLP receiver, the span schema and its two mapping
tables, the ledger join, `export`, `setup`, the sink lifecycle, the auto-start preamble, `report`,
retention, Codex telemetry, and `analyze`. `commands/telemetry.md` (114 lines) is a thin router that
dispatches seven subcommands into that one skill.

Epic **0044** splits the monolith into one skill + one command per subcommand, over nine slices:
`0044_01_telemetry-substrate-core` keeps the shared substrate every leaf consumes; `0044_02` …
`0044_08` each carve out one subcommand; `0044_09` rewires the router and the docs. This slice takes
**`setup`**.

`setup` was picked as an early leaf because it is the **one confirm-first writer with a self-contained
write set** and **no other subcommand calls it**. Its material is a contiguous block — §13 (lines
1188–1310), five subsections — plus the procedural half of §22.3 (the separately-consented Codex
step). Nothing in §§9–12, §14–§21, or §23 invokes it; the §15 auto-start preamble is explicitly
forbidden from invoking it. So the extraction has an unusually clean cut line for a monolith this
size.

Two properties make the cut *not* trivial anyway:

1. **`§13.x` is a cross-file address.** Eight comment references in `scripts/ptp-otel-sink.js`, six
   in-monolith references (§2.1 line 190, §9.3 line 637, §10.4 line 806, §15 line 1534, §22.3 line
   2455, Hard rules line 3447), and one in `skills/ptp-config/SKILL.md` line 628 all resolve by
   section number. A naive renumber breaks fifteen references at once, silently — prose references
   have no compiler.
2. **`setup` writes a secret and a Claude Code setting.** It is the single exception to ptp's
   never-write-a-Claude-Code-setting rule, and the §13.4 write ordering (both `.gitignore`
   reconciliations *before* the credential, credential *before* `settings.local.json`) is a
   never-briefly-tracked guarantee. A relocation that drops or reorders one clause turns a real
   guarantee into a false one, and nothing in CI would catch it.

Everything about *what* `setup` writes stays fixed. This slice moves prose and rewires one dispatch
arm.

---

## Assumptions (recorded rather than asked)

- **A1.** The command name is `/ptp:telemetry-setup`, from `commands/telemetry-setup.md`, matching
  the epic brief's stated file name and the repo's existing hyphenated-command convention
  (`review-plan-full.md` → `/ptp:review-plan-full`). The skill is `ptp-telemetry-setup` at
  `skills/ptp-telemetry-setup/SKILL.md`.
- **A2.** `/ptp:telemetry setup` (the router arm) remains valid and behaviorally identical. Both entry
  points resolve to the same skill. This is what keeps every `/ptp:telemetry setup` remediation string
  in `scripts/ptp-otel-sink.js`, `README.md`, `commands/config.md`, `skills/ptp-config/SKILL.md`, and
  `skills/ptp-run-at-model/SKILL.md` accurate without edits.
- **A3.** `0044_01_telemetry-substrate-core` keeps §22 in the substrate (the epic brief says so
  explicitly for the consent-record *shape*). It is running concurrently and its landing is not
  readable from here, so this slice is written to be robust to either §22 outcome — see D4 and the
  apply-time reconciliation task.
- **A4.** `README.md`'s skill table (line 1133) and command list (line 1205) are **0044_09**'s
  (`router-and-docs`) work. This slice does not touch `README.md`.
- **A5.** No spec requirement forbids a second entry point. The existing spec requires
  `commands/telemetry.md` to name **seven** subcommands and enumerate them in Step 1; that stays
  true, because this slice changes only *which skill* the `setup` arm invokes.

---

## Goal

Move `setup`'s methodology and command surface out of the monolith **without changing a single byte
of what `setup` writes, what it asks, or when it refuses** — and without breaking any of the fifteen
`§13.x` references.

### Non-goals

- Changing the eight `env` keys, their values, the merge semantics, the diff redaction, the write
  ordering, the credential mint, either `.gitignore` reconciliation, or any refusal path.
- Changing the confirmation prompt semantics, or introducing a non-interactive / `--yes` mode.
- Changing the never-write-a-user-global-Codex-config rule, the `-c otel.*` canonical rendering, or
  the consent record's seven managed keys.
- Touching `scripts/ptp-otel-sink.js` behavior. (Its `setup-plan` / `setup-apply` /
  `codex-setup-plan` / `codex-setup-apply` verbs, arguments, and JSON results are unchanged.)
- `README.md`, the other six subcommands, the substrate itself, and the epic's router-wide rewiring.

---

## Options considered

### Option A — Renumber the leaf as a fresh §1–§6

Move §13 into the new skill and renumber its sections to start at 1.

- **Pro:** reads naturally as a standalone document.
- **Con:** breaks fifteen `§13.x` references at once, eight of them inside a 3049-line executable
  whose comments the epic brief deliberately scopes out of this slice. Fixing them all means touching
  `scripts/ptp-otel-sink.js` comments (diff noise in a CRLF-pinned file), `skills/ptp-config`, and six
  in-monolith call sites — a large blast radius for a cosmetic gain.
- **Con:** the monolith would need §13 deleted outright, and *not* renumbering §14–§23 leaves a hole
  while renumbering them breaks dozens more references.

### Option B — Preserve `§13` numbering in the leaf; leave a pointer stub at the monolith's §13 slot ✅ **chosen**

The leaf keeps `## 13.` / `### 13.1` … `### 13.5` verbatim and adds `### 13.6` for the Codex step.
The monolith keeps a `## 13.` heading whose entire body is a one-paragraph redirect.

- **Pro:** every existing `§13.x` reference stays resolvable — either directly (the leaf uses the same
  numbers) or in one hop (the stub names the leaf). **Zero** reference edits are *required* anywhere.
- **Pro:** the monolith's numbering stays contiguous, so §14–§23 do not shift and nothing downstream
  of §13 needs touching.
- **Pro:** the same convention generalizes to every sibling leaf in the epic, so `0044_09` can sweep
  for a uniform style later without any leaf having created a broken reference in the meantime.
- **Con:** a standalone skill whose first numbered section is `13` looks odd. Mitigated by an explicit
  `## Purpose` note explaining the retained numbering — self-documenting rather than mysterious.
- **Con:** the epic has no cross-slice agreement on this convention yet (sibling slices run
  concurrently). Recorded as a risk, not a blocker: number preservation is the *reference-safe*
  default, so a divergent sibling costs style consistency and never correctness.

### Option C — Leave the prose in the monolith; make the new files pure pointers

Create `commands/telemetry-setup.md` and `skills/ptp-telemetry-setup/SKILL.md` that only redirect to
`ptp-telemetry` §13.

- **Pro:** near-zero risk of dropping a clause.
- **Con:** does not shrink the monolith at all, which is the epic's entire purpose. It adds two files
  and buys nothing. Rejected.

**Why B wins:** it is the only option that both shrinks the monolith and leaves every existing
cross-reference resolvable, and its one cost is cosmetic and self-documented.

---

## Design decisions

### D1 — Two files, thin command over fat skill

`commands/telemetry-setup.md` mirrors `commands/telemetry.md`'s posture: frontmatter `description` +
`argument-hint`, a short framing paragraph, `## Steps` (invoke the skill, STOP on its outcome), and
`## Hard rules` carrying only the invariants a reader of the *command* must not miss. All methodology
— the eight-key table, the merge semantics, the diff redaction, the write ordering, the CLI
invocations — lives in `skills/ptp-telemetry-setup/SKILL.md`. The command never restates the skill,
exactly as `commands/telemetry.md` never restates `ptp-telemetry`.

### D2 — `/ptp:telemetry-setup` takes no argument

`setup` resolves no selector and has no flags. Any argument is reported as unsupported **without
writing anything**, mirroring the router's posture for an unsupported subcommand and for `export`.
This is a new statement (the router never needed it, because `setup` was reached only as a bare
subcommand word) and is therefore spec'd.

### D3 — The pointer stub, worded as a redirect and nothing else

The monolith's §13 becomes:

> `setup`'s methodology now lives in `skills/ptp-telemetry-setup/SKILL.md`, which retains this
> section's numbering (§13.1–§13.6) so every `§13.x` reference elsewhere resolves there unchanged.

No summary, no partial restatement. A stub that summarizes is a second source of truth that drifts.

### D4 — The Codex step: procedure moves, record contract stays

§22.3 splits along one line: **the leaf owns *when and how* the write is consented and performed; the
substrate owns *what the record is*.**

Moves to the leaf as `### 13.6`:

- that `setup` gains a **second** step, consented **separately**, and that declining it leaves the
  Claude-side setup fully completed;
- diff-first against what is actually there; refuse-rather-than-overwrite an unparseable record;
  create-on-confirmation only;
- **gated on the credential file, not on the Claude-side answer** — including the re-run case where
  the Claude-side write is declined;
- what the consent text says and what it deliberately does **not** say (no cross-repository repointing
  disclosure — that failure mode does not exist under shape R), including the residual
  process-listing / Codex-session-record exposure disclosure;
- what `setup` may claim (`written but unverified end to end`; header support stated only for the
  pinned `codex-cli 0.145.0`);
- the two CLI invocations (`codex-setup-plan` / `codex-setup-apply`, `--with-traces`), the
  render-verbatim-then-confirm rule, and the `blocked` / `refused` relay.

Stays in the substrate's §22 (referenced by the leaf, **never** copied):

- §22.1 the mechanism and the relaxed invariant; §22.2 the canonical `-c otel.*` rendering; §22.3's
  record location, its **seven managed keys** table, managed-key-replacement, and the
  fingerprint-not-credential rationale; §22.4 the join; §22.5 the mapping gaps; §22.6 `status`'s
  four-check preflight; §22.7 the degradation ladder and the no-gate rule.

The load-bearing invariant: **the seven-key table appears in exactly one file after this change.** If
`0044_01` lands a different §22 boundary, that invariant still decides the outcome — the leaf
references whatever file holds the table and never reproduces it.

### D5 — Router rewiring, minimal and arm-scoped

In `commands/telemetry.md`:

- Step 1 still enumerates all **seven** subcommands (an existing spec requirement) and still routes
  six of them into `ptp-telemetry`. A new clause routes **`setup`** into **`ptp-telemetry-setup`**
  instead.
- Step 4's terminal-state clause keeps `setup`'s outcome — including the "nothing was written" case
  when the user declines — verbatim.
- The two `setup` hard-rule bullets are replaced by **one** bullet that names the delegation and keeps
  the two invariants a router-only reader must still see: writes only on explicit confirmation, and is
  never reached automatically. The full text moves to the leaf. Keeping one safety line here is a
  deliberate, named duplication of an *invariant* (never of a procedure).
- The branch-guard bullet's `setup`-specific clause (reads git only to refuse when
  `.claude/settings.local.json` is already tracked) moves to the leaf; the router keeps the
  exemption statement that covers all seven subcommands.
- Frontmatter `description` and `argument-hint` are unchanged — `setup` is still an accepted
  subcommand of the router.

### D6 — Cross-reference edits: six precise, fifteen not required

Because of D3 nothing *must* change. Two sets are nevertheless updated, for precision:

- the **six in-monolith** `§13.x` references (lines 190, 637, 806, 1534, 2455, and the Hard-rules
  bullet at 3447) are qualified to name `ptp-telemetry-setup` — a reader inside the monolith should
  not have to hop through its own stub;
- `skills/ptp-config/SKILL.md` line 628 names the skill explicitly (`ptp-telemetry §13.3`) and so
  becomes imprecise; it is corrected to `ptp-telemetry-setup §13.3`. Only this slice knows where §13
  landed.

The **eight `§13.x` comments in `scripts/ptp-otel-sink.js`** are deliberately left alone: they cite a
bare section number with no skill name, which the stub keeps resolvable, and rewriting comments in a
3049-line LF-pinned executable buys no correctness. `0044_09` can sweep them uniformly once every leaf
has landed.

### D7 — `scripts/ptp-otel-sink.js` remediation strings: verified, not modified

All ~19 user-facing strings say **`run /ptp:telemetry setup`**. Under A2 that command stays valid, so
**none needs the new name** and none is changed. The outcome is *verified, not modified* — a task with
an explicit checklist, not an omission. (The repo has precedent for recording this outcome as such;
see `README.md`'s 0.2.9 entry.)

### D8 — The never-automatic rule travels with the new entry point

A second invocable command is a second thing automation could call. The leaf therefore states in its
own Hard rules: never reached automatically, explicitly including the §15 auto-start preamble; runs no
`ptp-run-at-model` and no auto-start preamble; runs no branch guard, no `openspec validate`, and no
`ptp-change-selector`; reads git only for the tracked-file refusal.

---

## Data flow after the change

```
/ptp:telemetry setup ─┐
                      ├─▶ skills/ptp-telemetry-setup/SKILL.md ─▶ scripts/ptp-otel-sink.js
/ptp:telemetry-setup ─┘        (§13.1–13.6)                        setup-plan / setup-apply
                                    │                              codex-setup-plan / -apply
                                    └─ references ─▶ skills/ptp-telemetry/SKILL.md
                                                     §2.1/§9.3 store policy, §14 lifecycle,
                                                     §22.1–22.7 Codex contract
```

The substrate never calls the leaf. The leaf reads the substrate. `setup` remains a sink with no ptp
callers.

---

## Risks

| Risk | Handling |
|---|---|
| A clause of §13 is dropped in the move | Move-then-diff task: the leaf's §13.1–§13.5 must be byte-comparable to the monolith's, modulo the `§13.x` qualifications of D6. Reviewed against the pre-change file, not from memory. |
| The §13.4 write ordering is reordered or softened | Called out as its own verification item; the four ordered steps and the "neither secret is ever briefly tracked" guarantee are checked as a unit. |
| `0044_01` moves §22 somewhere else concurrently | D4's invariant is *where the seven-key table lives*, not *which file*. An apply-time reconciliation task locates §22's actual home and points the leaf's §13.6 at it. |
| Sibling leaves renumber and this one does not | Style-only divergence; recorded for `0044_09`. Correctness is unaffected because number preservation never breaks a reference. |
| The router loses a `setup` safety statement | D5 keeps one compressed bullet carrying both invariants; a checklist item verifies the confirm-first and never-automatic statements survive somewhere reachable from the router. |
| The new command becomes an automation target | D8 states the never-automatic rule in the leaf's own Hard rules and it is spec'd, not just documented. |
| A future edit changes only one of the two duplicated invariant statements (router bullet vs leaf) | The duplication is *named as such* in both places, so an editor sees the second site. |

---

## Success criteria

1. `skills/ptp-telemetry-setup/SKILL.md` exists and holds §13.1–§13.6 in full; `commands/telemetry-setup.md`
   exists and restates no methodology.
2. `skills/ptp-telemetry/SKILL.md` §13 is a pointer stub only, and §§12/14 numbering is unchanged.
3. `/ptp:telemetry setup` and `/ptp:telemetry-setup` both reach the leaf and behave identically.
4. The eight `env` keys, the credential mint, both `.gitignore` reconciliations, the §13.4 ordering,
   the diff redaction, and every refusal path are unchanged in content.
5. The consent record's seven managed keys appear in exactly one file.
6. No `/ptp:telemetry setup` string anywhere in the repo has become inaccurate.
7. `npx -y openspec validate 0044_03_telemetry-setup-leaf --strict` passes.
