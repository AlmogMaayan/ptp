# Tasks — 0044_03_telemetry-setup-leaf

Every edit is prose in markdown command/skill files. There is no executable code in this slice and no
test suite covers prose, so "verification" means structural checks: comparing the moved text against a
capture of the pre-change file taken from the **live working tree** (task 1.3), grepping for stale or
duplicated copies, and re-reading the amended text for internal consistency. The working-tree capture
is the authoritative baseline throughout — this branch is shared with eight sibling slices, so `HEAD`
may lag the text actually being moved and is used for diagnosis only, never as the comparison target
and never as something to "restore" to.

`design.md` carries the reasoning behind every seam below; when this file says "per `design.md` §N",
follow that section rather than improvising a different boundary.

**Do not commit.** This slice ends at verification; committing is a separate, explicitly-requested
step.

**Depends on `0044_01_telemetry-substrate-core`, whose plan review has converged.** Its decisions are
**settled input**, not open questions, and this slice re-decides none of them. The three that govern
every task below:

- **§13.2 is `class=substrate`** (anchor `telemetry-env-keys`). It **stays** in
  `skills/ptp-telemetry/SKILL.md`. Only §13.1, §13.3, §13.4, §13.5 move.
- **§13 is one of exactly three leaf `##` sections holding a substrate `###`**, so LR-5's
  **retained-stub** form applies: heading and number kept, sentinel flipped to `class=substrate`,
  §13.2 kept beneath it — verbatim but for the one cross-file citation conversion LR-3 forces on its
  line-1256 `§13.4` pointer — plus one added line naming the leaf.
- **§22 is `class=substrate` in full, §22.3 included.** This slice does **not** edit §22 at all and
  creates **no** `§13.6`.

Task 1.4 additionally **gates** on that sibling having physically landed: its anchor sentinels must
already exist in the working tree, because this slice's citations are specified in anchor form and
cannot be written correctly before the anchors do. If it has not landed, the correct action is to stop
and wait, not to apply a `§N`-form approximation.

---

## 1. Establish the baseline

- [x] 1.1 Read `skills/ptp-telemetry/SKILL.md` §13 in full (currently lines 1188–1310: heading
      `## 13. /ptp:telemetry setup — the one confirm-first setting writer`, subsections §13.1
      *What it writes, and where*, §13.2 *The block — exactly eight keys*, §13.3 *Merge semantics*,
      §13.4 *Confirm-first covers the credential and both `.gitignore` files*, §13.5 *Running it*,
      ending at the `---` rule before `## 14. The sink lifecycle`). If the five subsection titles
      differ from this list, STOP and report — the file has moved since planning.
- [x] 1.2 Read `commands/telemetry.md` in full and confirm the four edit sites of `design.md` §4
      exist: Step 1's seven-name enumeration, Step 4's `setup` outcome clause, the two `setup` hard
      rules (`**setup** writes only on explicit confirmation.` and `**setup**'s Codex step is
      consented separately.`), and the branch-guard bullet's clause "`setup` reads git only to refuse
      when `.claude/settings.local.json` is already tracked".
- [x] 1.3 Capture the pre-change text for later comparison — from the **live working tree**, not from
      `HEAD`: `cp skills/ptp-telemetry/SKILL.md <scratch>/telemetry-skill-PRE.md`. The working tree is
      the text actually being moved, and on this shared branch it may already carry a sibling's
      uncommitted edits; restoring a `HEAD` version over those would destroy their work. Also capture
      `git show HEAD:skills/ptp-telemetry/SKILL.md > <scratch>/telemetry-skill-HEAD.md` and diff the
      two: if §13's region differs, **report it** and use the working-tree capture as the baseline
      anyway — never "restore" §13 to its `HEAD` text. Task 5.1 compares against the working-tree
      capture, never against memory. Also record the **working-tree** hash of
      `scripts/ptp-otel-sink.js` as it stands right now
      (`git hash-object scripts/ptp-otel-sink.js`) — not its `HEAD` blob, because a sibling slice on
      this shared branch may already have modified it. Task 5.6 compares against **that** baseline.
- [x] 1.4 **Gate on `0044_01` having physically landed. This is a hard prerequisite, not a branch.**
      Grep `skills/ptp-telemetry/SKILL.md` for `ptp-telemetry:anchor` and
      `skills/ptp-run-at-model/SKILL.md` for `[telemetry-env-keys]`. **STOP if *either* is absent** —
      the condition is disjunctive, not conjunctive: a partially-landed `0044_01` (sentinels written
      but the external citations not yet repointed, or the reverse) is just as blocking as one that
      has not started, because this slice depends on both. Check the two independently, and require
      all three settled external anchor citations — `ptp-config` `[setup-merge-semantics]`,
      `ptp-run-at-model` `[telemetry-env-keys]` and `[setup-methodology]` — to be present. If either
      check fails, `0044_01` has converged its plan but not (fully) applied — **STOP and
      report that this slice is blocked on it.** Do not proceed, and in particular do not author
      `0044_01`'s sentinels or perform its 21 citation repoints; that is its work, not this slice's.
      A `§N`-form implementation is **not** an acceptable interim: this change's spec delta requires
      the leaf's cross-file citations to name anchors unconditionally, and LR-3 says the same, so a
      state where the anchors do not yet exist is a state where this slice cannot be applied
      correctly. Waiting is the correct outcome; half-applying is not.
      With the sentinels present, record the anchor ids this slice will touch — `setup-methodology`,
      `telemetry-env-keys`, `setup-merge-semantics`, `setup-consent-scope`, `codex-consent-record`,
      `codex-canonical-rendering` — and confirm each carries the class `0044_01` registered for it. If
      the working tree contradicts any settled classification — a sentinel marking §13.2 `class=leaf`,
      or §22 as anything but substrate — STOP and report a cross-slice divergence rather than
      proceeding on either reading.
      Also confirm, and record, that `skills/ptp-telemetry/SKILL.md` §22 currently contains the
      seven-key consent table, so task 3's "this stays where it is" check has a stated baseline.
      Finally — **here, before any edit, because this is the only task that runs before one** —
      measure and record the literal `grep -c "§13"` count across the four pre-existing files
      (`scripts/ptp-otel-sink.js`, `skills/ptp-telemetry/SKILL.md`, `skills/ptp-config/SKILL.md`,
      `skills/ptp-run-at-model/SKILL.md`). With `0044_01` fully landed the expected total is **20**
      (12 in the sink script + 8 in the monolith; the other two files contribute 0, their citations
      being anchors by then). If it is not 20, the tree is not in the state this plan assumes:
      **STOP and report the discrepancy** rather than editing. Task 5.8 consumes this recorded number
      as its pre-change baseline and does not re-derive it.
- [x] 1.5 Run `git status --porcelain` and **record** the paths already dirty before this slice
      starts. This branch is shared with the epic's eight sibling slices, so unrelated dirty paths are
      expected and are **not** a problem — the point is to establish a baseline so task 5.7 can tell
      *this slice's* writes apart from pre-existing ones. Do not revert anything here.

## 2. Create the skill leaf

- [x] 2.1 Create `skills/ptp-telemetry-setup/SKILL.md` with YAML frontmatter in the same shape as
      `skills/ptp-telemetry/SKILL.md`'s: `name: ptp-telemetry-setup` and a `description` that names
      the confirm-first write of the telemetry `env` block into
      `<repo>/.claude/settings.local.json`, the credential mint, both `.gitignore` managed-line
      additions, the refusal paths, and that it is reached by `/ptp:telemetry-setup` and by
      `/ptp:telemetry setup`. The description **references** the separately-consented Codex step as a
      substrate contract this skill drives rather than owns, and does **not** enumerate the eight keys
      — that table is substrate. Verify: the frontmatter is the only frontmatter and the `name`
      matches the directory name exactly.
- [x] 2.2 Write the skill's `# ptp-telemetry-setup — …` title and `## Purpose` section, stating three
      things: that this skill is the single source of truth for `setup`'s **leaf-owned** methodology;
      that it **retains the subsection numbering it inherited from
      `` `ptp-telemetry` [setup-methodology] ``, so every existing `§13.x` cross-reference resolves
      unchanged** (per `design.md` §2), which is why its sections start at `13.1`; and that **`13.2`
      is deliberately absent from its own sequence** because `0044_01` classifies that material
      substrate, so a reader looking for the key table follows
      `` `ptp-telemetry` [telemetry-env-keys] `` in the dependency list below rather than concluding
      it was lost.
      Write this note **without a bare cross-file `§N` citation**: name the anchors, never
      `ptp-telemetry` §13 or `ptp-telemetry` §13.2. LR-3 governs the `## Purpose` note exactly as it
      governs the moved text, and the spec delta's "a citation from the leaf … SHALL name the anchor
      rather than the bare section number" admits no exception for it.
- [x] 2.2b Immediately after `## Purpose`, add the **`## Substrate dependencies`** list that LR-4
      requires of every extracted leaf ("Every leaf opens with a *Substrate dependencies* list naming
      the anchors it relies on, so a substrate change can find its dependents by grep"). List every
      anchor this leaf cites, each naming `ptp-telemetry`: `telemetry-env-keys` (the eight-key `env`
      block — what `setup` writes), `store-layout` and `receiver-write-path` (store policy and the
      managed `.gitignore` lines), `otel-attribute-mapping` and `tool-class-mapping` (what
      `OTEL_LOG_TOOL_DETAILS` feeds), `sink-lifecycle` and `lifecycle-status-read` (the `status`
      credential verdict), `auto-start-preamble` (the never-automatic rule's other half), and
      `codex-telemetry`, `codex-canonical-rendering`, `codex-consent-record` (the whole second step).
      Mark which are **depended on** by the procedure — `telemetry-env-keys` and
      `codex-consent-record` — and which are context a reader may follow.
- [x] 2.3 Move **§13.1, §13.3, §13.4 and §13.5** into the skill **verbatim**, under the same `## 13.`
      heading and the same `### 13.1`, `### 13.3`, `### 13.4`, `### 13.5` subheadings and titles.
      Copy the text; do not paraphrase, compress, re-order, or "improve" any sentence, and do not
      renumber to close the §13.2 gap. **Do not move §13.2** — it stays in the monolith per task 5.2.
      Exactly three kinds of edit are permitted, and no others: the citation conversions of task 2.4,
      the three structural anchor sentinels of task 2.3b, and the single authorized paragraph of
      task 3.1. Verify against the capture from task 1.3, and verify that no eight-row
      `env` key table appears anywhere in the new file.
- [x] 2.3b **Carry the anchor sentinels into the leaf**, per `0044_01`'s rule that an extracting leaf
      carries the anchor id into the new file unchanged. Above the leaf's `## 13.` heading write
      `<!-- ptp-telemetry:anchor id=setup-methodology class=leaf owner=setup -->`; above `### 13.3`
      write `<!-- ptp-telemetry:anchor id=setup-merge-semantics class=leaf owner=setup -->`; above
      `### 13.4` write `<!-- ptp-telemetry:anchor id=setup-consent-scope class=leaf owner=setup -->`.
      These three sentinels are **structural insertions**, expressly exempted from task 2.3's
      verbatim rule.
      These are the three registered ids whose targets this slice moves, and they are what make
      `ptp-config`'s and `ptp-run-at-model`'s repointed citations (tasks 5.5, 5.5b) and the monolith's
      four converted pointers (task 5.3) resolve to something that exists.
      §13.1 and §13.5 carry **no** sentinel: `0044_01`'s registry assigns them none, and its
      anchoring rule adds one only for a class change, an external citation, or a boundary citation —
      none of which applies. Do not invent ids for them.
      Note the deliberate asymmetry with task 5.2: `setup-methodology` ends up on the leaf's `## 13`
      as `class=leaf` **and** on the monolith's retained stub as `class=substrate`. That is
      `design.md` §2's stated reading of the two rules meeting — the leaf carries the id, the stub
      keeps the heading — and it is what lets `[setup-methodology]` survive a skill-name repoint.
      Verify: the leaf contains exactly three sentinels, each with an id from `0044_01`'s registry,
      and no id this slice invented.
- [x] 2.4 Inside the moved text, convert **every** citation to the anchor form naming `ptp-telemetry`,
      so a reader of the leaf knows which file to open. The moving subsections carry **exactly four
      citations, to three sections**, and after the move **all four are cross-file** — the leaf
      retains no bare `§N` citation at all:

      | Pre-change line | In | Cites | Becomes |
      |---|---|---|---|
      | 1285 | §13.4 | `§9.3` (the write path's managed lines) | `` `ptp-telemetry` [receiver-write-path] `` |
      | 1294 | §13.4 | `§15` (the preamble that detects the same condition) | `` `ptp-telemetry` [auto-start-preamble] `` |
      | 1304 | §13.5 | `§13.2` (the redacted credential row) | `` `ptp-telemetry` [telemetry-env-keys] `` |
      | 1308 | §13.5 | `§15` (never invoked from the preamble) | `` `ptp-telemetry` [auto-start-preamble] `` |

      The line-1304 citation is the one the earlier plan missed: it sits in text that moves and points
      at text that stays, so the split turns it around to face the substrate.
      **§13.1 and §13.3 carry no outbound citation at all** — §13.1 is about `settings.local.json` and
      the already-tracked refusal, §13.3 about merge semantics — so nothing in either is converted and
      nothing is added to either.
      For the avoidance of doubt, §13.2's own four citations (`§10.4`, `§10.6`, `§13.4`, `§14.6` at
      pre-change lines 1235, 1239, 1256, 1261) are **not this task's**: that subsection stays in the
      monolith. Three of them remain same-file and unedited; the fourth, `§13.4` at line 1256, is
      handled by task 5.3 because it is the retained stub pointing outward.
      Verify by **enumerating every `§` and every `[anchor]` in the whole new file** — not just the
      moved subsections, and including the `## Purpose` note, the *Substrate dependencies* list, the
      task 3.1 paragraph and the `## Hard rules` block — and report any citation this table did not
      predict. The expected end state across the **entire** leaf is **zero bare cross-file `§N`
      citations**: every reference to `ptp-telemetry` names an anchor. The only bare `§N` / `13.x`
      tokens permitted anywhere in the leaf are the leaf's **own** subsection numbers (`13.1`,
      `13.3`, `13.4`, `13.5`) and the `## Purpose` note's reference to the gap at `13.2` **in that
      same own-numbering sense**. A token that points at `ptp-telemetry`'s §13 or §13.2 as content
      living in another file is a cross-file citation and takes the anchor form like any other — the
      `## Purpose` note has **no** exemption from LR-3 (see task 2.2).
- [x] 2.5 Add `## Hard rules` to the skill, per `design.md` §6, asserting for **both** entry points:
      writes only on explicit confirmation — not the settings file, not the credential, not either
      `.gitignore`, not the Codex consent record; **never reached automatically, explicitly including
      the `` `ptp-telemetry` [auto-start-preamble] `` auto-start preamble** — written in the anchor
      form, because LR-3 governs every cross-file citation in the leaf, not only the ones that
      arrived by being moved; runs no `ptp-run-at-model` and no auto-start
      preamble; runs no branch guard, no `openspec validate`, and no `ptp-change-selector`; reads git
      only for the `.claude/settings.local.json`-is-tracked refusal; and takes no argument. Satisfy the
      spec's each-site-names-the-others rule, which binds **only** the two newly-duplicated invariants
      across three sites: state that the writes-only-on-confirmation and never-reached-automatically
      pair is also asserted in `commands/telemetry.md`'s delegation bullet and in
      `commands/telemetry-setup.md`. Separately — as a one-directional courtesy note, **not** a
      reciprocal obligation, since task 5.4 keeps the monolith's bullet verbatim and this slice does
      not rewrite `ptp-run-at-model`'s — note that the "only ptp step that writes a Claude Code
      setting" invariant is also asserted in `ptp-telemetry`'s Hard rules and in
      `skills/ptp-run-at-model/SKILL.md`.
- [x] 2.6 Re-read §13.4 in the new file as a unit and confirm all five elements survive together: the
      "nothing at all is written before explicit confirmation" sentence, the four ordered steps
      (repository-level `.gitignore` → `<telemetry.root>/.gitignore` → credential →
      `settings.local.json`), the "so neither secret is ever briefly tracked" guarantee, the
      "both reconciliations are shown in the diff / managed-line additions only" pair, and the
      takes-effect-at-process-start / restart-Claude-Code statement.

## 3. The Codex step — reference it, and leave §22 alone

This section deliberately contains **no edit to `skills/ptp-telemetry/SKILL.md` §22**. Per
`design.md` §3, `0044_01` classifies §22 substrate in full and names §22.3 as a leaf-facing
subsection that *stays* substrate, so moving, stubbing, or annotating it is out of this slice's
authority. The tasks here are the leaf-side citation plus the checks that prove the non-edit held.

- [x] 3.1 In the leaf, cite the Codex step rather than reproducing it. The moved §13 text contains
      **no** reference to the Codex step — pre-change, that step was described only in §22.3 — so this
      is the one place where the leaf gains a sentence that was not moved, and task 2.3's
      verbatim rule is **explicitly relaxed here and nowhere else**.
      **The authorized insertion, exactly one, at exactly one place:** immediately after the leaf's
      `### 13.5` body, add a short unnumbered paragraph (no new `###` heading) stating that `setup`
      has a second, separately-consented Codex step whose procedure and record contract both live in
      the substrate, and directing the reader to `` `ptp-telemetry` [codex-consent-record] `` for
      that step **in full** and to `` `ptp-telemetry` [codex-canonical-rendering] `` for the
      `-c otel.*` form. Both anchors are already in the *Substrate dependencies* list from task 2.2b.
      **Write it as a bare pointer, not as a table of contents of what the anchor covers.** Do not
      enumerate the step's constituent rules — not the separate-consent rule, the diff-first rule,
      refuse-rather-than-overwrite, create-on-confirmation-only, the gating condition, the consent
      text's contents or omissions, the invocations, or the `blocked` / `refused` relays. Naming
      those rules, even as coverage labels, is the second prose statement of the substrate contract
      that LR-1 and this change's spec delta both forbid; the delta lists them explicitly as content
      the leaf SHALL NOT contain. Two sentences is the ceiling: if the paragraph grows past that, or
      starts saying anything about *how* the step behaves, cut it back.
      **Create no `### 13.6`.** Verify: the leaf contains no `13.6` heading, no seven-key table, no
      `-c otel.*` rendering, and no restatement of any §22.3 rule — a citation names the rule, it does
      not paraphrase it — and this insertion is the only text in the leaf that did not come from the
      task 1.3 capture.
- [x] 3.2 Verify `skills/ptp-telemetry/SKILL.md` §22 is **byte-unchanged**. Diff the file against task
      1.3's working-tree capture and confirm no hunk falls between the `## 22.` heading and the
      `## 23.` heading. This includes the bare `§13` at pre-change line 2455 inside §22.3, which stays
      exactly as it is: `§13` still names a live numbered section of the same file (the retained stub
      of task 5.2), so LR-3's in-file `§N` form still resolves and no conversion is owed. A hunk
      anywhere in that range is a defect, **not** an improvement.
- [x] 3.3 Verify the single-source invariant, which this slice upholds by **not acting**: search for
      `ptp_consent_kind` and `credential_fingerprint` across the **live** tree only — excluding
      `openspec/**` entirely, since this change's own `tasks.md` and spec delta quote those literals
      and would otherwise make a correct implementation fail its own check. Confirm the seven-key
      **table** appears in exactly one prose file, `skills/ptp-telemetry/SKILL.md` — the same file
      task 1.4 recorded as its baseline. Expect exactly two live files to match: that one and
      `scripts/ptp-otel-sink.js`, whose key constants are the implementation and are **not** counted
      as a second prose source (the same carve-out task 5.9 applies to the eight `env` keys).
      Count **rendered seven-key tables**, not raw token hits: a passing mention of one key name is
      not a second source. A third matching live file — in particular the new leaf — is a defect.
- [x] 3.4 Record the deferred question as a handoff rather than resolving it: a reader performing
      `setup` end to end must open the substrate for the Codex step, which is a real cost of honoring
      `0044_01`'s partition. If the epic wants that hop removed, it is an amendment to the
      **substrate's** classification and belongs to `0044_01` or a follow-up, never to a unilateral
      move here. One line in this change's report; no artifact edit and no code change.

## 4. Create the command and rewire the router

- [x] 4.1 Create `commands/telemetry-setup.md` with frontmatter `description` (naming the confirm-first
      opt-in, the two-step structure, and that it writes nothing without explicit confirmation) and
      `argument-hint` stating that it takes **no argument**. Body: a short framing paragraph, `## Steps`
      (invoke the `ptp-telemetry-setup` skill via the Skill tool; report an argument as unsupported
      **without writing anything**; STOP when the skill reports its outcome, including the "nothing was
      written" case when the user declines), and `## Hard rules` carrying only the invariants a reader
      of the command must not miss — writes only on explicit confirmation; the Codex step is consented
      separately; never reached automatically; no branch guard, no `openspec validate`, no selector;
      and `/ptp:telemetry setup` remains an equivalent entry point. The two duplicated invariants
      (**writes only on explicit confirmation**, **never reached automatically**) now live at **three**
      sites — this command, `commands/telemetry.md`'s delegation bullet, and the leaf's Hard rules — so
      per the spec's each-site-names-the-others rule, state here that both are also asserted in the
      other two, naming them. Verify: the file restates no
      methodology — no key table, no ordering, no merge semantics, no CLI invocation.
- [x] 4.2 In `commands/telemetry.md` Step 1, keep the seven-name enumeration exactly as it is and add
      the dispatch clause: `setup` is invoked on the **`ptp-telemetry-setup`** skill, every other
      subcommand on `ptp-telemetry`. Verify: the framing prose still reads "seven", no occurrence of
      "six" describing the subcommand set appears, and all seven names remain in the frontmatter
      `description`, the `argument-hint`, the subcommand table, and Step 1.
- [x] 4.3 In `commands/telemetry.md`, replace the two `setup` hard-rule bullets with **one** bullet
      naming the delegation to `/ptp:telemetry-setup` and keeping exactly two invariants — writes only
      on explicit confirmation, and is never reached automatically — and stating that both are also
      asserted in `ptp-telemetry-setup`'s Hard rules **and in `commands/telemetry-setup.md`**
      (per `design.md` §4). Verify: the router no longer
      states the consent-record path, the eight keys, or the Codex step's mechanics.
- [x] 4.4 In `commands/telemetry.md`'s branch-guard bullet, delete the clause "`setup` reads git only
      to refuse when `.claude/settings.local.json` is already tracked" (it now lives in the leaf's
      §13.1 and Hard rules) and leave the exemption statement and the selector-posture sentence
      unchanged. Verify: the sentence still reads correctly with the clause removed and still names
      `report` as the one selector-resolving subcommand.
- [x] 4.5 Leave Step 4's `setup` outcome clause byte-unchanged. Verify by re-reading it.

## 5. Replace §13 with the pointer stub, fix references, verify

- [x] 5.1 Compare the leaf's §13.1/§13.3/§13.4/§13.5 against `<scratch>/telemetry-skill-PRE.md`'s §13
      region (lines 1188–1310 in the unmodified file; locate the `## 13.` and `## 14.` headings rather
      than trusting the numbers if 1.3 reported a difference). Every table row, every bolded rule, and
      every parenthetical of those four subsections must be present. Exactly three kinds of
      difference from the capture are permitted — the same three task 2.3 authorizes and no others:
      task 2.4's four citation conversions, task 2.3b's three structural anchor sentinels, and
      task 3.1's single Codex pointer paragraph. Any **other** difference is a defect.
      §13.2's text must be **absent** — its presence in the leaf is the defect
      this task exists to catch. Record any intentional difference; an unexplained one is a defect.
- [x] 5.2 In `skills/ptp-telemetry/SKILL.md`, rebuild §13 as the **LR-5 retained substrate stub**, not
      as a pointer-only stub. Concretely: keep the `## 13.` heading and its text unchanged so
      §12 → §13 → §14 stays contiguous and §14–§23 are not renumbered; flip its anchor
      sentinel from `class=leaf owner=setup` to `class=substrate` and drop the `owner` attribute
      (which LR-4's syntax admits only for leaves); delete §13.1, §13.3, §13.4 and §13.5; **keep
      `### 13.2` and its entire body verbatim except for the single citation conversion task 5.3
      item 3 requires** — the eight-row table byte-identical, and the why-seven, why-eight,
      privacy-scope and redaction paragraphs unchanged in substance, with the lone permitted
      difference being the `§13.4` citation at pre-change line 1256 becoming its anchor form; and add
      **one** line under
      the `## 13.` heading naming `skills/ptp-telemetry-setup/SKILL.md` as the home of the rest and
      noting that it retains this section's numbering.
      Verify: the eight-row table is present; `### 13.1`, `### 13.3`, `### 13.4`, `### 13.5` are
      absent; the added line is one line, restating no ordering, no merge semantics, and no refusal
      path; §13.2 differs from the task 1.3 capture in exactly one citation and nowhere else; and
      §12's and §14's headings are untouched.
- [x] 5.3 Convert the **four** in-monolith citations that this extraction turns cross-file, each
      targeting §13.4, to name the leaf (per `design.md` §2, and per LR-5's rule that the extracting
      slice converts a pointer when — and only when — extraction makes it cross-file). Each becomes
      `` `ptp-telemetry-setup` [setup-consent-scope] ``:
      1. the §2.1 root-`.gitignore` sentence near line 190;
      2. the §9.4 credential-ordering bullet near line 637;
      3. the citation near line 1256 — **inside §13.2, which stays** — which now points out of the
         retained stub into the leaf. This one is easy to miss precisely because it sits in text that
         is not moving;
      4. the `## Hard rules` root-`.gitignore` bullet near line 3447.
      **Three in-monolith citations are deliberately NOT converted**, and converting one is a defect,
      not a tidy-up: line 806 (in §10.4) and line 1534 (in §15.2) both target **§13.2, which stays in
      this file**, so LR-3's in-file `§N` form still applies; and line 2455 (in §22.3) targets `§13`,
      which the retained stub keeps live in this file — and §22 must not be touched at all (task 3.2).
      Verify: exactly four conversions were made; lines 806, 1534 and 2455 are byte-unchanged; and no
      citation anywhere in the file names `ptp-telemetry-setup` alongside a section the leaf does not
      contain.
- [x] 5.4 Leave the monolith's Hard-rules bullet "`/ptp:telemetry setup` is the only ptp step that
      writes a Claude Code setting …" verbatim — it names the command, which stays valid. Verify by
      re-reading it.
- [x] 5.5 Repoint the **skill name only** of `skills/ptp-config/SKILL.md`'s single citation (near line
      628), whose target §13.3 moves into the leaf. `0044_01` has already made this line
      `` `ptp-telemetry` [setup-merge-semantics] ``, so the whole edit is `ptp-telemetry` →
      `ptp-telemetry-setup`, with **the anchor id left exactly as it is**. Do not rewrite the
      surrounding sentence.
- [x] 5.5b In `skills/ptp-run-at-model/SKILL.md`'s never-write-a-Claude-Code-setting bullet, repoint
      **exactly one** of its two §13 citations — the one near line 672 identifying where `setup` is
      defined (`[setup-methodology]`), whose skill name becomes `ptp-telemetry-setup` with the
      anchor id unchanged.
      **Leave the citation near line 670 naming `ptp-telemetry`.** It cites the eight-key set
      (`[telemetry-env-keys]` / `§13.2`), and §13.2 **stays in the monolith** — repointing it at the
      leaf would create exactly the broken reference this task exists to prevent, and would contradict
      `0044_01`'s substrate classification. The sentence's claim that the key set is "enumerated once,
      in `skills/ptp-telemetry/SKILL.md`" remains **true after this change** and is therefore not
      edited either.
      Change nothing else in that bullet: leave both `auto-start-preamble` / `§15` citations naming
      `ptp-telemetry`, and leave every `/ptp:telemetry setup` command string alone (a command name is
      unaffected by the move).
      Verify: exactly one citation in this file changed; the `[telemetry-env-keys]` / `§13.2` citation
      still names `ptp-telemetry`; and no file outside the leaf now pairs `ptp-telemetry-setup` with
      §13.2.
- [x] 5.6 **Verified, not modified** — `scripts/ptp-otel-sink.js`. Walk every occurrence of
      `/ptp:telemetry setup` in that file and confirm each remains accurate because the router arm
      still accepts `setup`. Change none. Leave its **twelve** bare `§13.x` comment references alone —
      they resolve through the stub, and a uniform epic-wide sweep is `0044_09`'s (per `design.md` §5).
      Verify: `git hash-object scripts/ptp-otel-sink.js` equals the baseline hash captured in task
      1.3 — i.e. *this slice* changed nothing. Do **not** verify with `git diff --stat`: on this
      shared branch a sibling slice's pre-existing edit to the script would make that check fail even
      though this slice is correct. If the file was already dirty at 1.3, that state is preserved
      untouched and reported, never reverted. The check tests **preservation of the 1.3 baseline**,
      not branch cleanliness. A mismatch is **inconclusive on its own** — a hash proves only that the
      file changed after 1.3, never *who* changed it. So on a mismatch: do not assert a cause, do not
      revert, and do not treat it as this slice's failure by default. Record it as an unresolved
      concurrent-modification observation naming the file and both hashes, then establish the source
      before concluding (e.g. `git diff` the file and check whether the hunks are `setup`-related, or
      ask). Only a diff that this slice's own tasks could have produced is this slice's defect — and
      since no task in this file writes to `scripts/ptp-otel-sink.js`, that outcome would itself be a
      process violation worth reporting.
- [x] 5.7 Run `git status --porcelain` and diff it against task 1.5's baseline. The paths **this slice
      newly touched** must be exactly: `skills/ptp-telemetry-setup/SKILL.md` (new),
      `commands/telemetry-setup.md` (new), `skills/ptp-telemetry/SKILL.md`, `commands/telemetry.md`,
      `skills/ptp-config/SKILL.md`, `skills/ptp-run-at-model/SKILL.md`, and this change folder — and
      **nothing else**. The change folder is on that list for exactly one reason: this file's
      checkboxes are ticked as the work proceeds. No task here authorizes any *other* edit under
      `openspec/changes/0044_03_telemetry-setup-leaf/`, so a content change to `proposal.md`,
      `design.md`, `TLDR.md`, or the spec delta is **not** expected and is reported like any other
      unexpected path. There is no §22-dependent extra member: §22 lives in
      `skills/ptp-telemetry/SKILL.md`, which is already in the list, and task 3.2 requires that file's
      §22 region to carry no hunk at all.
      **Revert nothing on path membership or timing alone.** A path that became dirty after 1.5 does
      not prove this slice wrote it — a sibling may have touched `README.md`, the sink script, or any
      other file concurrently. So: report every unexpected post-baseline path, and revert one **only**
      when this slice's authorship is independently established (the diff is `setup`-related and
      traceable to a task in this file). Otherwise leave it **exactly as found**. Paths already dirty
      at 1.5, and any sibling slice's change folder, are never touched; report rather than "fix" any
      overlap on the shared files (`skills/ptp-telemetry/SKILL.md` above all).
- [x] 5.8 Census the **live** `§13` citations and classify every hit against `design.md` §2's table.
      The census counts **every literal `§13` occurrence** in the live files — including the two that
      sit inside §13 itself, which the earlier plan wrongly excluded and which this split turns
      cross-file in opposite directions. Search exactly five files: `scripts/ptp-otel-sink.js`,
      `skills/ptp-telemetry/SKILL.md`, `skills/ptp-config/SKILL.md`,
      `skills/ptp-run-at-model/SKILL.md`, and the new `skills/ptp-telemetry-setup/SKILL.md`.
      Planning artifacts are **not** live references and are excluded by construction: everything
      under `openspec/changes/**` (including this change's own `proposal.md`, `design.md`, `tasks.md`,
      and spec delta, which discuss `§13` extensively) and `openspec/tasks/tasks.md`'s `setup → §13`
      line.
      **The census tracks citation *identities*, not literal `§13` string counts.** Seven of the 23
      are deliberately converted to the anchor form, which removes the literal `§13` token from those
      lines — so a naive post-change `grep -c "§13"` **will not** return 23, and expecting it to would
      make this check fail on correct work. Build the census as a table of the 23 pre-change citation
      sites (file + pre-change line + target), and for each record its post-change form and location.

      **Two baselines, and they are different numbers — do not conflate them.**
      **23** is the count of citation *identities*, measured before `0044_01` landed: 12 in the sink
      script, 8 in the monolith, 1 in `ptp-config`, 2 in `ptp-run-at-model`. That is the set this
      table tracks end to end.
      **20** is the literal `grep -c "§13"` count in the state this slice actually starts from —
      *after* `0044_01` has landed (task 1.4 gates on it), which repoints the three external
      citations in `ptp-config` and `ptp-run-at-model` to anchors and so removes their literal `§13`
      tokens. 12 (sink) + 8 (monolith) = 20. That number is **measured and recorded by task 1.4**,
      which is the last task that runs before any edit and which STOPs on a mismatch; this task
      consumes the recorded value as its pre-change baseline and does **not** re-derive it, because
      by the time this task runs the edits have already been made.
      **Expected post-change disposition of the same 23 identities:**

      | # | Sites | Post-change form | Still matches a literal `§13` grep? |
      |---|---|---|---|
      | 12 | sink script, all | unedited `§13.x` | yes |
      | 2 | monolith 806, 1534 → §13.2 | unedited `§13.2`, target stayed | yes |
      | 1 | monolith 2455 → `§13`, inside untouched §22.3 | unedited, satisfied by the retained stub | yes |
      | 4 | monolith 190, 637, 1256, 3447 → §13.4 | `` `ptp-telemetry-setup` [setup-consent-scope] `` | **no** |
      | 1 | monolith 1304 → §13.2, travels into the leaf | `` `ptp-telemetry` [telemetry-env-keys] `` | **no** |
      | 1 | `ptp-config` 628 | `` `ptp-telemetry-setup` [setup-merge-semantics] `` | **no** |
      | 1 | `ptp-run-at-model` 672 | `` `ptp-telemetry-setup` [setup-methodology] `` | **no** |
      | 1 | `ptp-run-at-model` 670 | unedited `[telemetry-env-keys]` naming `ptp-telemetry` | n/a (already an anchor) |

      12 + 2 + 1 + 4 + 1 + 1 + 1 + 1 = **23**: seven citations edited, sixteen deliberately untouched,
      none added and none lost.
      **The literal-grep expectation is 15, and it is scoped to the four pre-existing files** — the
      sink script (12) plus the monolith's three unconverted hits (806, 1534, 2455). `ptp-config` and
      `ptp-run-at-model` contribute 0, their citations being anchors by now.
      **The new leaf is deliberately excluded from that 15.** It contains its own literal `§13`
      occurrences that are *not* citations of the 23 and must not be counted as such: its subsection
      headings `13.1` / `13.3` / `13.4` / `13.5`, the `## Purpose` note explaining the retained
      numbering, and that note's explanation of why `13.2` is absent. Record the leaf's occurrence
      count separately and confirm each is either one of its own headings or explanatory prose — never
      a bare cross-file citation, which task 2.4 forbids outright.
      So the check is: 15 across the four pre-existing files, plus the table above, plus a leaf
      inventory in which zero entries are cross-file citations — never a single `grep -c` over all
      five files, and never against 23.
      If any site's post-change form differs from the table, or if a `§13` occurrence appears that is
      not one of these 23, report the discrepancy rather than silently absorbing it. No site may be
      left pointing at content that no longer exists anywhere, and **no site may point at the leaf for
      §13.2**.
- [x] 5.9 Search for `CLAUDE_CODE_ENABLE_TELEMETRY` across the **live** tree only — excluding
      `openspec/**` for the same reason as task 3.3 — and confirm the eight-row `env` **table**
      appears in exactly one skill file, **`skills/ptp-telemetry/SKILL.md` §13.2, where it already
      was**, and **not** in `skills/ptp-telemetry-setup/SKILL.md`. This slice satisfies the
      single-source property for these keys by not moving them, exactly as task 3.3 does for the seven
      consent keys. `scripts/ptp-otel-sink.js`'s own key constants are unchanged and are not counted
      as a second prose source. A rendered key table in the leaf is a defect; the leaf's
      *Substrate dependencies* entry naming `telemetry-env-keys` is not.

## 6. Validate and check success criteria

- [x] 6.1 Run `npx -y openspec validate 0044_03_telemetry-setup-leaf --strict` and fix any reported
      error without changing the agreed direction.
- [x] 6.2 Walk `proposal.md`'s `## Success criteria` list and confirm each of the nine items:
      (1) the leaf exists carrying **§13.1, §13.3, §13.4, §13.5 and no §13.2 and no §13.6**, defines
      every leaf-owned step of `setup`'s procedure itself, opens with the LR-4 *Substrate
      dependencies* anchor list, and names `ptp-telemetry` on every cross-file citation;
      (2) `commands/telemetry-setup.md` exists, invokes only that skill, takes no argument,
      restates no methodology; (3) the monolith's §13 is the LR-5 **substrate stub** — heading kept,
      sentinel `class=substrate`, §13.2 verbatim beneath it, one added pointer line — and §12/§14
      numbering is unchanged; (4) the router dispatches `setup` to the leaf and the other six to
      `ptp-telemetry`, still enumerating seven; (5) both entry points are documented as identical in
      behavior; (6) the eight keys, the credential mint, both `.gitignore` reconciliations, the §13.4
      ordering, the redaction, and every refusal path are unchanged in content — the key table
      byte-unchanged in the monolith, the rest verbatim in the leaf apart from task 2.4's four
      citation conversions; (7) the seven consent keys
      appear in exactly one prose file, `skills/ptp-telemetry/SKILL.md`, and §22 carries no diff hunk
      (the sink script's constants not counted); (8) no `/ptp:telemetry setup` string became
      inaccurate and `scripts/ptp-otel-sink.js` hashes identically to task 1.3's baseline;
      (9) strict validation passes.
