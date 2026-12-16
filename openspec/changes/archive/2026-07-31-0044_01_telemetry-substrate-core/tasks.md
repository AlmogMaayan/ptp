# Tasks — 0044_01_telemetry-substrate-core

> Behavior-preserving re-anchoring of `skills/ptp-telemetry/SKILL.md`. **No normative sentence may be
> reworded.** Every edit is either an inserted comment line, the new `## 0` section, a new
> `## Hard rules` bullet, or a citation-token replacement listed in Task 8.

**Global constraints**

- Skill frontmatter `name: ptp-telemetry` and the path `skills/ptp-telemetry/SKILL.md` are
  **unchanged**. The frontmatter `description` is **unchanged**.
- `scripts/ptp-otel-sink.js` and `scripts/ptp-telemetry-analyze.js` are **not edited by this slice**
  (zero lines). The narrower standing guarantee this slice makes on behalf of the eight following
  slices — no `§N` token, no logic, no executable line, but a permitted file-identity comment repoint
  — is stated in `proposal.md` Goal 3 and `design.md` §5, and written into `§0.3` by Task 1.2.
- The 400 internal `§N` citations inside `SKILL.md` are **not converted**.
- `README.md` and `commands/telemetry.md`'s subcommand table are **not restructured**.
- Sentinel form, exactly:
  `<!-- ptp-telemetry:anchor id=<kebab-id> class=substrate|leaf [owner=<subcommand>] -->`
  on its own line immediately above its heading, **no blank line between** sentinel and heading.
- `owner=` appears on every `class=leaf` sentinel and on **no** `class=substrate` sentinel.

---

## Task 1 — Add the `## 0` substrate map section

**Files:** Modify `skills/ptp-telemetry/SKILL.md`

- [x] **1.1** Locate the `---` horizontal rule that currently sits between the `## Purpose` section
  and `## 1. Config resolution` (immediately after the "Two layers, one skill" paragraph). Insert the
  new section **after that rule and before `## 1.`**.

- [x] **1.2** Insert this section verbatim (the registry table body is filled in Task 6; the rest is
  final text):

```markdown
<!-- ptp-telemetry:anchor id=substrate-map class=substrate -->
## 0. The substrate map and the leaf reference contract

This skill is a **shared substrate** plus the private methodology of the individual
`/ptp:telemetry` subcommands. This section states, once, where that boundary runs, how to cite across
it, and what a leaf may and may not restate. It changes no rule below it — it classifies and names
them.

### 0.1 Anchors and classes are two different things

An **anchor** is a stable, number-independent citation handle. Any citable section carries one,
whatever its class. A **class** — `substrate` or `leaf` — says who owns the region and which change
may move it. Keeping the two apart is what lets a substrate section cite a leaf section through a
registered handle without either promoting the leaf or leaving a dangling reference.

### 0.2 The sentinel and the region rule

Every anchored heading carries, on the line immediately above it:

    <!-- ptp-telemetry:anchor id=<kebab-id> class=substrate|leaf [owner=<subcommand>] -->

`id` is kebab-case, drawn from the section's subject rather than its number, and unique file-wide.
`owner` is present **iff** `class=leaf` and names the subcommand that owns the methodology.

**A sentinel opens a region that extends to the next sentinel at the same or shallower heading
depth.** There is no closing sentinel — heading depth already totally orders the file, and pairing
is a source of bugs. So a `leaf` `##` may contain a `substrate` `###` and a `substrate` `##` may
contain subsections that serve a leaf but stay substrate; both occur below.

**Regions nest, and the innermost one governs.** A `###` sentinel opens a region *inside* its parent
`##` region without ending it, so a heading's class is the class of the **nearest preceding sentinel
at the same or shallower depth than that heading** — §12.1 sits inside `export`'s region but is
governed by its own `substrate` sentinel, and stays here when `export` leaves.

The partition runs from `## 0` to the end of `## 23`, and every `##` and `###` heading in that range
has **exactly one** governing region. The two unnumbered sections that bracket it are outside the
partition: `## Purpose` precedes every sentinel, and **the last region ends at `## Hard rules`** —
that heading and everything under it are unclassified, not part of the preceding leaf. Both are
re-partitioned when the last leaf is extracted, not by any single leaf extraction.

Anchor ids are **stable for the life of the plugin**. Renaming one is a breaking change to every
citer.

### 0.3 Section numbering is frozen

**Section numbers never change, and a vacated number is never reused.** The file is never
renumbered. When a leaf's methodology is extracted into its own skill, its heading — at whatever
depth it sits, `##` or `###` — and its number **stay here as a redirect stub**, body replaced by one
line naming the skill it moved to; and the
extracted skill **preserves the subsection numbering**, so `§23.4` there means what `§23.4` meant
here.

Both halves are needed. Freezing alone guarantees only that a number never comes to mean something
else; the stub is what keeps a citation of an *extracted* section resolving. `scripts/ptp-otel-sink.js`
and `scripts/ptp-telemetry-analyze.js` cite leaf sections heavily (§12.x, §13.1/§13.3/§13.4, §14.1,
§14.5, §17.5, §18.2, §19.4, §20.4, §21.x, §23.x), and this pair of rules is exactly what lets every
one of those citations stay correct and unedited through every extraction.

**What this guarantees, and what it does not.** The guarantee is *citation resolvability*: no
extraction rewrites a `§N` token in either script, changes the numbering convention those tokens rely
on, or touches any logic or executable line. It is not byte-immutability, because frozen numbering
cannot preserve a **file-identity** fact: each script header's `Normative contract:` line names the
file that *owns* the methodology it implements, and when an extraction moves that methodology the line
would otherwise assert something false about what is now a stub. Repointing that one comment line is
therefore permitted to the extracting change, and nothing else in the script is.

This is not a style preference. The `§N` citation form is used by roughly 400 references inside this
file and by roughly 250 more inside `scripts/ptp-otel-sink.js` and
`scripts/ptp-telemetry-analyze.js`, whose header comments are normative. Renumbering would invalidate
all of them at once. Freezing keeps every one of them correct, so leaf extraction touches only the
citations extraction itself makes cross-file.

### 0.4 The leaf reference contract

- **LR-1 — No restatement.** A leaf never restates a substrate normative statement; it cites the
  anchor. This is the rule the Purpose section already applies to this skill's external consumers,
  extended inward.
- **LR-2 — Duplication only where the substrate pins it.** A leaf may hold a second copy of a
  substrate *value* only where the substrate itself declares that duplication by design — today, only
  §10.7's single-executable-copy rule. A leaf licenses no new duplication of its own.
- **LR-3 — Anchor citation form.** A citation **from another file** of a section that carries a
  registered anchor names that anchor: `` `ptp-telemetry` [config-resolution] ``. The `§N` form is
  retained in exactly three cases, and this list is closed:
  1. **Inside this file**, where §0.3's frozen numbering keeps it valid.
  2. **Inside `scripts/ptp-otel-sink.js` and `scripts/ptp-telemetry-analyze.js`.** Their normative
     header comments carry roughly 250 `§N` citations and **keep** them: frozen numbering is precisely
     what makes those citations permanently valid, and rewriting a shipped executable's citation form
     would add behavior risk for no gain. This exemption covers **these two files only**.
  3. **A citation whose target carries no anchor at all** — which, because §0.5's registry anchors
     *every* substrate section and subsection cited from a leaf region, can only be a **leaf-owned**
     subsection of a *different* leaf. Such a citation keeps `§N` and resolves through frozen
     numbering plus that leaf's redirect stub, so the citing leaf never has to name a sibling skill.
     This case never covers a substrate target: a leaf citing an unanchored substrate section means
     the **anchor is missing**, and §0.5 is amended rather than the citation left on a number.
- **LR-4 — Declared dependencies.** An extracted leaf opens with a *Substrate dependencies* list
  naming the anchors it relies on, so a substrate change can find its dependents by grep.
- **LR-5 — Direction and normativity.** A substrate→leaf citation is permitted **only** through a
  registered anchor and **only** as a non-normative pointer. A substrate rule may never depend on a
  leaf statement; where it would, the leaf statement is promoted to substrate instead. Two such
  promotions exist today and are marked in the registry: **§12.1** (the raw store's mutability
  contract, which §9.6's single-writer assertion depends on) and **§13.2** (the eight `env` keys,
  which §10.4's column-population gate and §15.2's four-key preamble gate both depend on, and which
  `skills/ptp-run-at-model/SKILL.md` already cites as the one place they are enumerated). **Both stay
  in this file when the `export` and `setup` leaves are extracted.** Because a promoted subsection
  may not be left without a parent heading, **every leaf `##` that contains a `substrate` `###` —
  §12, §13, and §17 — keeps its heading and its number as a substrate stub**: heading text unchanged,
  sentinel flipped to `class=substrate`, the substrate subsections verbatim beneath it, plus one line
  pointing at the extracted skill. (For §17 that is §17.0–§17.2; §17.3–§17.7 leave with `report`.)
  A leaf section containing no substrate subsection keeps the plain redirect stub of §0.3 instead —
  heading and number retained, body replaced by the one pointer line.

  This is about *direction*, not notation: a substrate→leaf pointer written inside this file keeps
  the `§N` form per LR-3, and "through a registered anchor" means the **target** carries a registered
  anchor, so the pointer survives that target's extraction.

### 0.5 The anchor registry

<!-- registry table inserted by Task 6 -->
```

- [x] **1.3** Verify no other content moved:
  `git diff --stat skills/ptp-telemetry/SKILL.md` shows insertions only, `0` deletions.

---

## Task 2 — Place the substrate section sentinels for §§1–7

**Files:** Modify `skills/ptp-telemetry/SKILL.md`

- [x] **2.1** Insert, each immediately above its heading:

| Above heading | Sentinel |
|---|---|
| `## 1. Config resolution` | `<!-- ptp-telemetry:anchor id=config-resolution class=substrate -->` |
| `### 1.1 \`telemetry.root\` validation` | `<!-- ptp-telemetry:anchor id=telemetry-root-validation class=substrate -->` |
| `## 2. Store layout` | `<!-- ptp-telemetry:anchor id=store-layout class=substrate -->` |
| `### 2.1 The store carries its own git policy` | `<!-- ptp-telemetry:anchor id=store-git-policy class=substrate -->` |
| `## 3. The ledger record` | `<!-- ptp-telemetry:anchor id=ledger-record class=substrate -->` |
| `### 3.2 Command → phase mapping` | `<!-- ptp-telemetry:anchor id=command-phase-mapping class=substrate -->` |
| `### 3.3 Write-point → \`agent_role\` / \`cli\` table` | `<!-- ptp-telemetry:anchor id=write-point-role-table class=substrate -->` |
| `## 4. Append protocol` | `<!-- ptp-telemetry:anchor id=append-protocol class=substrate -->` |
| `## 5. Gate and failure ordering` | `<!-- ptp-telemetry:anchor id=gate-ordering class=substrate -->` |
| `## 6. Write points` | `<!-- ptp-telemetry:anchor id=write-points class=substrate -->` |
| `### 6.1 \`skills/ptp-run-at-model/SKILL.md\` — the spawn boundary` | `<!-- ptp-telemetry:anchor id=write-point-spawn-boundary class=substrate -->` |
| `### 6.2 The read-only \`codex exec\` reviewer call sites …` | `<!-- ptp-telemetry:anchor id=write-point-codex-exec class=substrate -->` |
| `### 6.3 \`workflows/ptp-full-apply.js\` and its launcher …` | `<!-- ptp-telemetry:anchor id=write-point-full-apply class=substrate -->` |
| `### 6.4 The spawned \`ptp:ptp-apply\` / \`ptp:ptp-review\` agents (optional fallback)` | `<!-- ptp-telemetry:anchor id=write-point-spawned-agents class=substrate -->` |
| `## 7. CSV dual-write` | `<!-- ptp-telemetry:anchor id=csv-dual-write class=substrate -->` |

- [x] **2.2** Verify count:
  `grep -c '^<!-- ptp-telemetry:anchor id=' skills/ptp-telemetry/SKILL.md` → `16`
  (15 here + `substrate-map`).

  > **All sentinel counts and greps in these tasks anchor the pattern at start-of-line
  > (`^<!-- ptp-telemetry:anchor id=`) on purpose.** §0.2's syntax example is an indented literal
  > `<!-- ptp-telemetry:anchor id=<kebab-id> class=substrate|leaf [owner=<subcommand>] -->` line; an
  > unanchored `grep "ptp-telemetry:anchor"` would count it as a 72nd sentinel and an unanchored
  > `grep -o 'id=[a-z0-9-]*'` would emit an empty id from it, breaking Task 6.3's bijection and
  > Task 10.3's `owner` check.

---

## Task 3 — Place the §8–§13 sentinels, including the two class-change promotions

**Files:** Modify `skills/ptp-telemetry/SKILL.md`

- [x] **3.1** Insert, each immediately above its heading:

| Above heading | Sentinel |
|---|---|
| `## 8. \`status\` methodology (read-only)` | `<!-- ptp-telemetry:anchor id=status-methodology class=leaf owner=status -->` |
| `## 9. The OTLP receiver` | `<!-- ptp-telemetry:anchor id=otlp-receiver class=substrate -->` |
| `### 9.1 What ships, where it lives, and what the store gains` | `<!-- ptp-telemetry:anchor id=receiver-artifacts-and-store class=substrate -->` |
| `### 9.2 The identity/health wire contract` | `<!-- ptp-telemetry:anchor id=receiver-identity-wire-contract class=substrate -->` |
| `### 9.3 The write path, gate by gate` | `<!-- ptp-telemetry:anchor id=receiver-write-path class=substrate -->` |
| `### 9.6 The raw entry envelope` | `<!-- ptp-telemetry:anchor id=raw-entry-envelope class=substrate -->` |
| `### 9.7 The two appends` | `<!-- ptp-telemetry:anchor id=receiver-two-appends class=substrate -->` |
| `## 10. The span record, the CSV schema, and the two mapping tables` | `<!-- ptp-telemetry:anchor id=span-record class=substrate -->` |
| `### 10.1 The 26 columns` | `<!-- ptp-telemetry:anchor id=span-csv-columns class=substrate -->` |
| `### 10.2 Value encodings` | `<!-- ptp-telemetry:anchor id=span-value-encodings class=substrate -->` |
| `### 10.3 \`span_kind\` — a closed set` | `<!-- ptp-telemetry:anchor id=span-kind-set class=substrate -->` |
| `### 10.4 OTel source → column mapping` | `<!-- ptp-telemetry:anchor id=otel-attribute-mapping class=substrate -->` |
| `### 10.5 The raw record is a superset — by exactly three fields` | `<!-- ptp-telemetry:anchor id=raw-record-superset class=substrate -->` |
| `### 10.6 \`tool_class\` — the mapping table` | `<!-- ptp-telemetry:anchor id=tool-class-mapping class=substrate -->` |
| `### 10.7 Single-source rule for both tables` | `<!-- ptp-telemetry:anchor id=single-source-mapping-rule class=substrate -->` |
| `## 11. The ledger join` | `<!-- ptp-telemetry:anchor id=ledger-join class=substrate -->` |
| `### 11.2 The window rules` | `<!-- ptp-telemetry:anchor id=ledger-join-window-rules class=substrate -->` |
| `### 11.4 Never dropped, never guessed` | `<!-- ptp-telemetry:anchor id=join-never-drops class=substrate -->` |
| `## 12. \`export\`` | `<!-- ptp-telemetry:anchor id=export-methodology class=leaf owner=export -->` |
| `### 12.1 The raw store's mutability contract …` | `<!-- ptp-telemetry:anchor id=raw-store-immutability class=substrate -->` |
| `### 12.2 One command, no flag, no selector` | `<!-- ptp-telemetry:anchor id=export-scope class=leaf owner=export -->` |
| `### 12.5 It refuses while the receiver is live` | `<!-- ptp-telemetry:anchor id=export-requires-receiver-stopped class=leaf owner=export -->` |
| `## 13. \`/ptp:telemetry setup\` — the one confirm-first setting writer` | `<!-- ptp-telemetry:anchor id=setup-methodology class=leaf owner=setup -->` |
| `### 13.2 The block — exactly eight keys` | `<!-- ptp-telemetry:anchor id=telemetry-env-keys class=substrate -->` |
| `### 13.3 Merge semantics` | `<!-- ptp-telemetry:anchor id=setup-merge-semantics class=leaf owner=setup -->` |
| `### 13.4 Confirm-first covers the credential and both \`.gitignore\` files` | `<!-- ptp-telemetry:anchor id=setup-consent-scope class=leaf owner=setup -->` |

- [x] **3.2** Confirm the two promotions read correctly in context: `### 12.1` and `### 13.2` carry
  `class=substrate` while their parent `##` sections carry `class=leaf`, and `### 12.2` / `### 13.3`
  return the region to `leaf`.

- [x] **3.2a** Confirm the **pure-handle** sentinels placed so far — §2.1, §3.2 (Task 2.1) and §9.1,
  §9.6, §10.1, §10.2, §10.3, §10.5, §11.2, §11.4 (here); `design.md` §3.2, minted so the `export`,
  `report`, `start`, and `analyze` leaves can cite them by anchor once extraction makes those
  citations cross-file — are `class=substrate` inside `class=substrate` parents, carry no `owner=`, and
  change **no** heading's class. Spot-check the only region they visibly reshape here: §11.3 now falls
  inside `ledger-join-window-rules`' region rather than `ledger-join`'s, and §11.4 opens its own —
  all substrate either way.

- [x] **3.3** Verify count: `grep -c '^<!-- ptp-telemetry:anchor id=' skills/ptp-telemetry/SKILL.md`
  → `42`.

---

## Task 4 — Place the §14–§15 sentinels, including the `start` / `stop` leaf carve-outs

**Files:** Modify `skills/ptp-telemetry/SKILL.md`

§14 as a whole is **substrate** — its lockfile/identity/state contract is shared by `start`, `stop`,
and `status`. Only the two per-subcommand *procedure* subsections §14.1 and §14.5 are **leaves**;
they are the cut lines `0044_04` and `0044_05` need. `### 14.2` carries a substrate sentinel to close
§14.1's region, and the `### 14.6` sentinel closes §14.5's. §14.3, §14.7, and §14.8 need no sentinel
— they inherit substrate from §14.2 and §14.6 respectively.

- [x] **4.1** Insert, each immediately above its heading:

| Above heading | Sentinel |
|---|---|
| `## 14. The sink lifecycle` | `<!-- ptp-telemetry:anchor id=sink-lifecycle class=substrate -->` |
| `### 14.1 \`start\`` | `<!-- ptp-telemetry:anchor id=start-methodology class=leaf owner=start -->` |
| `### 14.2 Idempotence is by *identity*, not occupancy` | `<!-- ptp-telemetry:anchor id=lifecycle-identity-idempotence class=substrate -->` |
| `### 14.4 The receiver repairs its own lockfile` | `<!-- ptp-telemetry:anchor id=lockfile-self-heal class=substrate -->` |
| `### 14.5 \`stop\`` | `<!-- ptp-telemetry:anchor id=stop-methodology class=leaf owner=stop -->` |
| `### 14.6 \`status\` — read-only` | `<!-- ptp-telemetry:anchor id=lifecycle-status-read class=substrate -->` |
| `## 15. The telemetry auto-start preamble` | `<!-- ptp-telemetry:anchor id=auto-start-preamble class=substrate -->` |
| `### 15.2 The gate is four keys, and why each` | `<!-- ptp-telemetry:anchor id=preamble-env-gate class=substrate -->` |
| `### 15.4 The bound, in real numbers` | `<!-- ptp-telemetry:anchor id=preamble-readiness-bound class=substrate -->` |
| `### 15.5 Caching (a MAY, and a qualified one)` | `<!-- ptp-telemetry:anchor id=preamble-cache class=substrate -->` |

- [x] **4.1a** Confirm the `### 15.5` sentinel is a pure handle (`design.md` §3.2 — minted so the
  `start` leaf can cite §15.5's cache-validation rule by anchor from its new file). It is
  `class=substrate` inside `class=substrate` §15 and carries no `owner=`. It does reshape one region:
  §15.6–§15.8 now fall inside `preamble-cache`'s region rather than `preamble-readiness-bound`'s —
  substrate either way, so no heading's class changes.

- [x] **4.2** Verify count (same start-of-line-anchored grep as 2.2) → `52`.

---

## Task 5 — Place the §16–§23 sentinels, including the §17 and §19 carve-outs

**Files:** Modify `skills/ptp-telemetry/SKILL.md`

- [x] **5.1** Insert, each immediately above its heading:

| Above heading | Sentinel |
|---|---|
| `## 16. \`/ptp:telemetry report\` — the analysis methodology` | `<!-- ptp-telemetry:anchor id=report-methodology class=leaf owner=report -->` |
| `### 16.1 The selector — delegated wholesale, extended not at all` | `<!-- ptp-telemetry:anchor id=report-selector-delegation class=leaf owner=report -->` |
| `## 17. The two headline numbers, and the subtraction that is banned` | `<!-- ptp-telemetry:anchor id=report-headline-numbers class=leaf owner=report -->` |
| `### 17.0 BANNED INVARIANT — no field is ever \`wall − llm − tool\`` | `<!-- ptp-telemetry:anchor id=banned-subtraction class=substrate -->` |
| `### 17.1 Aggregate work time` | `<!-- ptp-telemetry:anchor id=aggregate-work-time class=substrate -->` |
| `### 17.2 Elapsed wall time — a union, never a sum, and never a critical path` | `<!-- ptp-telemetry:anchor id=elapsed-wall-time class=substrate -->` |
| `### 17.3 \`concurrency_factor\`` | `<!-- ptp-telemetry:anchor id=report-concurrency-factor class=leaf owner=report -->` |
| `### 17.5 The nested-chain diagnostic (secondary, but required)` | `<!-- ptp-telemetry:anchor id=report-nested-chain-diagnostic class=leaf owner=report -->` |
| `## 18. Breakdowns, top-N time sinks, and the per-iteration review view` | `<!-- ptp-telemetry:anchor id=report-breakdowns class=leaf owner=report -->` |
| `## 19. The data-quality footer — mandatory, never suppressed` | `<!-- ptp-telemetry:anchor id=data-quality-footer-obligation class=substrate -->` |
| `### 19.1 Store-wide unattributed span count` | `<!-- ptp-telemetry:anchor id=report-footer-items class=leaf owner=report -->` |
| `## 20. Write posture, and the two empty cases` | `<!-- ptp-telemetry:anchor id=report-write-posture class=leaf owner=report -->` |
| `## 21. Retention — the one deletion in this skill` | `<!-- ptp-telemetry:anchor id=retention class=leaf owner=report -->` |
| `## 22. Codex telemetry — the repository-scoped mechanism` | `<!-- ptp-telemetry:anchor id=codex-telemetry class=substrate -->` |
| `### 22.2 The canonical rendering — pinned once` | `<!-- ptp-telemetry:anchor id=codex-canonical-rendering class=substrate -->` |
| `### 22.3 \`setup\`'s second, separately-consented Codex step` | `<!-- ptp-telemetry:anchor id=codex-consent-record class=substrate -->` |
| `### 22.6 The \`status\` Codex preflight — four read-only checks` | `<!-- ptp-telemetry:anchor id=codex-status-preflight class=substrate -->` |
| `### 22.7 The degradation ladder, and why still no gate` | `<!-- ptp-telemetry:anchor id=codex-degradation-ladder class=substrate -->` |
| `## 23. \`analyze\` — the predefined analysis engine` | `<!-- ptp-telemetry:anchor id=analyze-methodology class=leaf owner=analyze -->` |

- [x] **5.2** Do **not** anchor `## Hard rules` — it is the file's normative tail and is
  re-partitioned by `0044_09`, not by any leaf slice.

- [x] **5.3** Verify count: `grep -c '^<!-- ptp-telemetry:anchor id=' skills/ptp-telemetry/SKILL.md`
  → `71`.

---

## Task 6 — Fill the `§0.5` anchor registry

**Files:** Modify `skills/ptp-telemetry/SKILL.md`

- [x] **6.1** Replace the `<!-- registry table inserted by Task 6 -->` placeholder from Task 1.2 with
  a table whose columns are `Anchor id | Section | Class | Owner`, holding **one row per sentinel**,
  in the file order the sentinels appear (`substrate-map` first, `analyze-methodology` last). Copy
  the id/class/owner values from Tasks 2–5 exactly; the `Section` column is the heading's number
  (`0`, `1`, `1.1`, `2`, …). Render an empty `Owner` cell as `—`.

- [x] **6.2** Add, immediately under the table, this sentence verbatim:

```markdown
Two entries are **promotions** recorded by §0.4's LR-5 — `raw-store-immutability` (§12.1) and
`telemetry-env-keys` (§13.2) are `substrate` inside `leaf` parents, and stay in this file when the
`export` and `setup` leaves are extracted.

**This registry is complete in the leaf→substrate direction.** Every `substrate` section and
subsection cited from any `leaf` region of this file carries an anchor here, so an extracted leaf can
always convert such a citation to LR-3's anchor form. A `leaf` subsection cited only from another
`leaf` gets no anchor on that ground — it is private to the subcommand that owns it, and LR-3 case 3
keeps that citation on `§N`, resolved by the redirect stub. If a leaf is ever found citing a
`substrate` section that has no row here, the row is **added**; the citation is not left on a number.
```

- [x] **6.3** Verify the bijection in both directions (run these in the **Bash** tool — Git Bash is
  available in this environment; substitute the session scratchpad directory for `/tmp` if `/tmp` is
  not writable):

```bash
grep -o '^<!-- ptp-telemetry:anchor id=[a-z0-9-]\+' skills/ptp-telemetry/SKILL.md \
  | sed 's/.*id=//' | sort > /tmp/ptp-sentinels.txt
# extract the first column of the §0.5 table into /tmp/ptp-registry.txt, then:
diff /tmp/ptp-sentinels.txt /tmp/ptp-registry.txt   # must be empty
sort /tmp/ptp-sentinels.txt | uniq -d               # must be empty (no duplicate ids)
```

---

## Task 7 — Add the four `## Hard rules` bullets

**Files:** Modify `skills/ptp-telemetry/SKILL.md`

- [x] **7.1** Append these four bullets to the **end** of the existing `## Hard rules` list, in this
  order, verbatim:

```markdown
- **Section numbering is frozen** (§0.3). A section's number never changes and is never reused;
  extracting a leaf leaves its number here as a **redirect stub**, and the extracted skill preserves
  its subsection numbering — the file is never renumbered, because roughly
  400 citations here and roughly 250 more in `scripts/ptp-otel-sink.js` and
  `scripts/ptp-telemetry-analyze.js` are keyed to these numbers.
- **Every citable section carries an anchor, and a cross-file citation of an anchored section names
  the anchor, never the number** (§0.2, LR-3). Anchor ids are stable for the life of the plugin;
  renaming one is a breaking change to every citer. `§N` remains the citation form **inside this
  file**; inside the two bundled executables `scripts/ptp-otel-sink.js` /
  `scripts/ptp-telemetry-analyze.js` — the one closed two-file exemption, which frozen numbering keeps
  correct; and in a citation of a section that has no anchor, which §0.5's completeness rule confines
  to one leaf citing another leaf's private subsection.
- **A leaf never restates a substrate normative statement** (LR-1) and licenses no duplication of its
  own (LR-2) — §10.7's single-executable-copy rule is the only duplication this skill pins. An
  extracted leaf opens with a *Substrate dependencies* list naming the anchors it relies on (LR-4).
- **A substrate→leaf citation is non-normative and passes through a registered anchor** (LR-5). A
  substrate rule never depends on a leaf statement; where it would, the leaf statement is promoted —
  which is why **§12.1** and **§13.2** are `substrate` inside `leaf` parents and stay in this file.
```

- [x] **7.2** Verify no existing Hard-rules bullet was altered:
  `git diff skills/ptp-telemetry/SKILL.md` shows no `-` line inside the `## Hard rules` block.

---

## Task 8 — Repoint the external citations

**Files:** Modify `skills/ptp-run-at-model/SKILL.md`, `skills/ptp-codex-mode/SKILL.md`,
`skills/ptp-config/SKILL.md`, `skills/ptp-change-selector/SKILL.md`,
`skills/ptp-full-apply/SKILL.md`, `commands/telemetry.md`

Replace **only the citation token**; leave the surrounding sentence and the `` `ptp-telemetry` ``
skill-name reference untouched, so name-based resolution is unaffected.

- [x] **8.1** `skills/ptp-run-at-model/SKILL.md` — five sites:
  - line ~135 `§15` → `[auto-start-preamble]`
  - line ~670 `§13.2` → `[telemetry-env-keys]`
  - line ~672 `§13` → `[setup-methodology]`
  - line ~674 `§15` → `[auto-start-preamble]` (*"The §15 telemetry **auto-start preamble is not a
    second exception**"* — the same target as line ~135; do not leave this one on the number)
  - line ~679 `§15.4` → `[preamble-readiness-bound]`

- [x] **8.2** `skills/ptp-codex-mode/SKILL.md` — six sites:
  - line ~130 `§1` → `[config-resolution]`
  - line ~131 `§22.3` → `[codex-consent-record]`
  - line ~135 `§22.2` → `[codex-canonical-rendering]`
  - line ~139 `§22.3` → `[codex-consent-record]`
  - line ~184 `§22.7` → `[codex-degradation-ladder]`
  - line ~349 `§22.2` → `[codex-canonical-rendering]`

- [x] **8.3** `skills/ptp-config/SKILL.md` — three replacements plus one addition:
  - line ~469 `§21` → `[retention]`
  - line ~628 `§13.3` → `[setup-merge-semantics]`
  - line ~635 `§21` → `[retention]`
  - line ~379 (prose-only today): append the anchor citation so the sentence reads
    *"These are exactly the validity rules the `ptp-telemetry` **reader** applies
    (`ptp-telemetry` [telemetry-root-validation])."*

- [x] **8.4** `commands/telemetry.md` line ~31 `§16` → `[report-methodology]`.

- [x] **8.5** `skills/ptp-full-apply/SKILL.md` — four prose-only sites gain anchor citations:
  line ~62 `[ledger-record]`, line ~64 `[config-resolution]`, line ~78 `[append-protocol]`,
  line ~103 `[ledger-join]`.

- [x] **8.6** `skills/ptp-change-selector/SKILL.md` line ~136 — the `/ptp:telemetry report`
  paragraph gains `(`ptp-telemetry` [report-selector-delegation])`.

- [x] **8.7** Verify every anchor id used in a repoint exists as a sentinel. A bare
  `grep '\[[a-z0-9-]*\]'` is **not** sufficient — it also matches ordinary markdown link text — so
  match the citation in context, i.e. only bracketed tokens that appear on a line naming
  `ptp-telemetry`:

```bash
grep -rhn 'ptp-telemetry' skills/ptp-run-at-model/SKILL.md skills/ptp-codex-mode/SKILL.md \
  skills/ptp-config/SKILL.md skills/ptp-change-selector/SKILL.md \
  skills/ptp-full-apply/SKILL.md commands/telemetry.md \
  | grep -o '\[[a-z0-9-]\+\]' | tr -d '[]' | sort -u > /tmp/ptp-cited.txt
comm -23 /tmp/ptp-cited.txt /tmp/ptp-sentinels.txt   # must be empty: no citation without a sentinel
wc -l < /tmp/ptp-cited.txt                           # → 16 distinct ids across the 21 sites
```

  Then check the site count itself, since distinct ids under-count the five repeated ones
  (`auto-start-preamble` ×2, `config-resolution` ×2, `codex-consent-record` ×2,
  `codex-canonical-rendering` ×2, `retention` ×2): the six files together contain exactly **21**
  anchor citations — 5 in
  `ptp-run-at-model`, 6 in `ptp-codex-mode`, 4 in `ptp-config`, 4 in `ptp-full-apply`, 1 in
  `ptp-change-selector`, 1 in `commands/telemetry.md`.

- [x] **8.8** Verify **no external `§N` citation of `ptp-telemetry` is left behind**:

```bash
grep -rn '§[0-9]' skills/ptp-run-at-model/SKILL.md skills/ptp-codex-mode/SKILL.md \
  skills/ptp-config/SKILL.md skills/ptp-change-selector/SKILL.md \
  skills/ptp-full-apply/SKILL.md commands/telemetry.md
```

  The only surviving hits may be `ptp-change-selector`'s references to **its own** `§3` / `§4`
  (lines ~130, ~138, ~140). Any hit naming `ptp-telemetry` means a repoint was missed.

---

## Task 9 — Author the spec delta

**Files:** Create `openspec/changes/0044_01_telemetry-substrate-core/specs/telemetry/spec.md`

- [x] **9.1** Write the five ADDED requirements (see the delta file already drafted in this change
  folder): the substrate/leaf partition, the anchor contract, frozen numbering, the leaf reference
  contract, and the non-normative substrate→leaf direction rule. Use `## ADDED Requirements`,
  `### Requirement: …` with SHALL/MUST, and at least one `#### Scenario:` per requirement.

- [x] **9.2** Confirm no `## MODIFIED Requirements` block is needed — no existing telemetry
  requirement's behavior changes.

---

## Task 10 — Verification

**Files:** none (assertions only)

- [x] **10.1 Bijection.** Re-run Task 6.3; both commands produce empty output, and the id count is
  **71**.

- [x] **10.1a Criterion-(c) completeness — walk EVERY leaf region, not one leaf.** This is the check
  that failed once (`proposal.md` Amendment 2): auditing only §23's outbound citations missed five
  substrate targets cited from `export`, `report`, and `start`. Perform it over the **whole
  partition**:

  1. Compute each `##`/`###` heading's **governing** class under §0.2's region rule (nearest preceding
     sentinel at the same or shallower depth), so every line of the numbered body is attributed to
     exactly one region.
  2. Collect every line whose governing region is `class=leaf` — there are **19** such regions, one
     per leaf sentinel, spanning all seven leaf-owning subcommands: `status` (§8), `export` (§12,
     §12.2, §12.5), `setup` (§13, §13.3, §13.4), `start` (§14.1), `stop` (§14.5), `report` (§16,
     §16.1, §17, §17.3, §17.5, §18, §19.1, §20, §21), `analyze` (§23).
  3. Extract every `§N` token from those lines, resolve each to its heading, and take the governing
     class of that heading.
  4. **Assert the set of `substrate` targets whose own heading carries no sentinel is empty.**

  A per-leaf spot check does **not** discharge this task — the citing side is what obliges the anchor,
  so a target cited only from `export` is invisible to a walk of `analyze`. Expected residue: the only
  unanchored targets reached from any leaf are `leaf`-governed (§12.4, §17.4, §18.2, §19.4,
  §20.1–§20.3, §21.2), which is LR-3 case 3, not a gap. If any `substrate` target appears, the
  registry is incomplete and a row is **added** — the citation is never downgraded to `§N`.

- [x] **10.2 Total coverage.** Walk every `##`/`###` heading in `SKILL.md` **from `## 0` to the end
  of `## 23`** in order and confirm each has a most-recent sentinel at the same or shallower depth,
  so it lies in exactly one region. Confirm specifically that §17.4 falls in
  `report-concurrency-factor`'s leaf region, that §17.6–§17.7 fall in
  `report-nested-chain-diagnostic`'s leaf region (the `### 17.5` sentinel closes §17.3's), that all
  four are `leaf owner=report`, and that §19.2–§19.5 fall in `report-footer-items`' leaf region; that §14.3 falls in `lifecycle-identity-idempotence`'s substrate region and §14.7–§14.8 in
  `lifecycle-status-read`'s; and that §14.1 and §14.5 are the only leaf regions inside §14.

- [x] **10.2a Bracketing sections are outside the partition.** `## Purpose` carries no sentinel and
  precedes the first one. `## Hard rules` carries no sentinel and is **not** treated as part of
  `analyze-methodology`'s leaf region: §0.2's region rule names it as the terminator of the last
  numbered region, so a later `analyze` extraction cannot carry the file's normative tail away.

- [x] **10.3 `owner` well-formedness.**

```bash
grep -o '^<!-- ptp-telemetry:anchor id=[a-z0-9-]\+ class=leaf[^>]*' skills/ptp-telemetry/SKILL.md \
  | grep -cv 'owner='                                                              # → 0
grep -o '^<!-- ptp-telemetry:anchor id=[a-z0-9-]\+ class=substrate[^>]*' skills/ptp-telemetry/SKILL.md \
  | grep -c 'owner='                                                               # → 0
```

  (Start-of-line anchoring is required: §0.2's indented syntax example contains the literal
  `class=substrate|leaf [owner=<subcommand>]`, which an unanchored `class=substrate[^>]*` would match
  and report as a substrate sentinel carrying `owner=`.)

- [x] **10.4 Additivity.** `git diff skills/ptp-telemetry/SKILL.md` contains **no** removed line at
  all. In the other six files, the only removed lines are the Task-8 citation lines, each paired with
  an added line differing **solely** in the citation token — verify pairwise. (Some of those lines do
  carry `never` — e.g. `ptp-run-at-model:670`'s *"and never restated here"* — so the
  no-`SHALL`/`MUST`/`never`/`always` rule applies to `SKILL.md`, where nothing is removed, and to
  *unpaired* removals elsewhere, of which there must be none.)

- [x] **10.5 Scripts untouched.** `git diff --name-only` lists neither `scripts/ptp-otel-sink.js` nor
  `scripts/ptp-telemetry-analyze.js`.

- [x] **10.6 Identity preserved.** `skills/ptp-telemetry/SKILL.md` still exists at that path, its
  frontmatter still reads `name: ptp-telemetry`, and its `description` is byte-unchanged.

- [x] **10.7 Pre-existing citations all survive.** The pre-change file carries exactly **400**
  `§N` citations. The post-change count is **higher**, because `## 0` and the four new Hard-rules
  bullets cite `§0.2`, `§0.3`, `§0.5`, `§10.7`, `§12.1`, `§13.2` and others themselves — so do **not** assert
  "still 400". Assert instead that none of the 400 was lost or altered:

```bash
git show HEAD:skills/ptp-telemetry/SKILL.md \
  | grep -o "§[0-9]\+\(\.[0-9]\+\)\?" | sort | uniq -c > /tmp/ptp-cites-before.txt   # 400 total
git diff -U0 skills/ptp-telemetry/SKILL.md | grep '^-' | grep '§'                     # → empty
```

  The empty second result (no removed line carries a `§`) is the operative assertion; 10.4's
  no-deletions check subsumes it and this is the citation-specific restatement.

- [x] **10.8 No methodology removed.** All 23 numbered `##` sections plus `## Purpose` and
  `## Hard rules` are still present, and `## 0` is the only new one.

- [x] **10.9 Validate.** `npx -y openspec validate 0044_01_telemetry-substrate-core --strict` passes.

- [x] **10.10 Success-criteria map.** Confirm each of `proposal.md > Success criteria` items 1–9 is
  discharged: 1–2 by Tasks 1–5, 3 by 10.1, 4 by 10.2 + 10.2a, 5 by Task 8 + 8.7 + 8.8, 6 by 10.6,
  7 by 10.5, 8 by 10.4 + 10.8, 9 by 10.9.
