# Brainstorm — 0044_01_telemetry-substrate-core

**Autonomous mode.** Produced by `superpowers:brainstorming` invoked from `/ptp:plan` as a
`/ptp:plan-multiple` per-slice member. No clarifying questions were asked; every ambiguity is
resolved below and recorded under *Assumptions*.

---

## Context — what is actually there

`skills/ptp-telemetry/SKILL.md` is **3,459 lines** and holds four stacked layers plus a `## Hard
rules` tail:

| Banner | Sections | What it is |
|---|---|---|
| *(no banner)* | §§1–8 | The run ledger — config, store layout, record, append protocol, gate ordering, write points, CSV dual-write, `status` |
| `# The span layer (0032_02)` | §§9–15 | Receiver, span record + 26-column CSV, ledger join, `export`, `setup`, lifecycle, auto-start preamble |
| `# The report layer (0032_04)` | §§16–21 | `report` methodology, headline numbers, breakdowns, footer, write posture, retention |
| `# The Codex layer (0032_06)` | §22 | Codex telemetry mechanism, consent, join, mapping, preflight, degradation |
| `# The analyze layer (0039_01)` | §23 | `analyze` engine |

Four measurements dominate every decision below. All four were taken from the working tree, not
assumed:

1. **400 internal `§N` citations** inside `SKILL.md` itself.
2. **~120 `§N` citations inside the two bundled scripts** — `scripts/ptp-otel-sink.js` and
   `scripts/ptp-telemetry-analyze.js` — which carry the contract as normative header prose
   (`Normative contract: skills/ptp-telemetry/SKILL.md §23`, `§10.6's tokenisation, unchanged`, …).
3. **13 external `§N` citations** across `ptp-run-at-model` (§15, §15.4, §13, §13.2),
   `ptp-codex-mode` (§1, §22.2 ×2, §22.3 ×2, §22.7), `ptp-config` (§21 ×2, §13.3),
   `commands/telemetry.md` (§16).
4. **21 files reference the skill by name** — including `ptp-full-apply`, `ptp-parallel-fanout`,
   `ptp-backlog-continue`, `ptp-workflow-cache-heal`, `ptp-change-selector`, `agents/ptp-apply.md`,
   `agents/ptp-review.md`, `workflows/ptp-full-apply.js`, `README.md`, and `openspec/specs/`.

The gap: the epic wants eight leaf skills carved out of this file, but there is today **no stated
boundary** between "shared contract every leaf needs" and "one subcommand's methodology", and **no
citation handle that survives a section being removed**. Every one of the 533 citations is keyed to
a section *number*, and section numbers are exactly what leaf extraction destroys.

## The structural problem, stated precisely

**The substrate is not contiguous.** The brief's substrate set is §§1–7, 9, 10, 11, 14, 15, 22 —
which is interleaved with leaves §8 (`status`), §12 (`export`), §13 (`setup`), §§16–21 (`report`),
§23 (`analyze`). Worse, the boundary is not even at section granularity in three places:

- **§17 is a leaf section containing substrate.** §17.0 (the banned `wall − Σllm − Σtool`
  subtraction), §17.1 and §17.2 (the never-conflated work-vs-elapsed figures) are cross-subcommand
  invariants that `analyze` already inherits *by reference* (`## Hard rules`, last bullet) — while
  §17.3–§17.7 are `report`'s own methodology.
- **§19 is a leaf section whose preamble is substrate.** The *obligation* ("every report ends with
  this footer, and it is never omitted, shortened, or suppressed") is cross-subcommand; §19.1–§19.5
  are `report`'s specific footer items.
- **§22 is a substrate section containing leaf-facing methodology.** §22.3 is `setup`'s second
  consented step; §22.6 is `status`'s Codex preflight. Same for §14.6 (`status`'s lifecycle read)
  inside substrate §14.

So any scheme that classifies only at `##` granularity is already wrong on arrival.

### Two substrate→leaf dependencies the brief's list does not cover

Auditing every citation that leaves a substrate region and lands in a leaf section produced exactly
**ten edges**. Eight are benign pointers. Two are *normative dependencies of substrate on leaf* —
i.e. the substrate as the brief scopes it would **not be self-contained**:

| Line | From (substrate) | To (leaf) | Why it matters |
|---|---|---|---|
| 683 | §9.6 raw entry envelope | **§12.1** raw-store mutability | §9.6 asserts the raw store "is append-only, immutable, and single-writer (§12.1)". The single-writer rule is what §9.3's port-drift gate exists to protect. Substrate depends on it normatively. |
| 806 | §10.4 OTel→column mapping | **§13.2** the eight `env` keys | The Bash-command column is populated "**only when `OTEL_LOG_TOOL_DETAILS` is set** (§13.2)". A column's population rule is substrate; its gate is defined in the `setup` section. |
| 1534 | §15.2 the four-key gate | **§13.2** | §15.2 *is* "the gate is four keys, and why each" — those four keys are §13.2's. |
| — | `ptp-run-at-model` line 670 | **§13.2** | An external substrate consumer already cites §13.2 as the place the key set is "enumerated once … and never restated here". |

The other six (§1→§21, §9.7→§21, §10.x→§17.5, §2.1→§13.4, §9.4→§13.4, §14.7→§12.5) are
*informational back-references* — "the other consumer of this basis is over there" — and carry no
normative load on the substrate side.

**Conclusion:** the substrate set must be *widened* by two subsections — **§12.1** and **§13.2** —
or the extracted `export` and `setup` leaves will carry away statements the core depends on. This
is an additive extension to the brief's list, in the brief's own idiom (it already does exactly this
for §17.0/§17.1/§17.2 and §19's obligation), and it is recorded as **D3** below so slices `0044_03`
(setup) and `0044_06` (export) know to leave those two subsections behind.

---

## Approaches considered

### Option A — Physically reorder the file: substrate first, leaves after

Move every substrate section to the front, renumber, then leaves.

- **For:** the delimitation becomes self-evident; a leaf slice cuts a contiguous tail.
- **Against:** renumbering invalidates **all 533** `§N` citations at once — 400 internal, ~120 in two
  shipped executables whose headers are normative, 13 external. The diff would be a whole-file
  rewrite in which no reviewer could tell a moved sentence from an edited one, which is fatal for a
  change whose entire claim is *behavior-preserving*. Blast radius is the whole telemetry surface.
- **Verdict: rejected.** The cost is paid up front and buys nothing the cheaper options do not.

### Option B — Registry table only: one index at the top, no per-section markers

A single table mapping anchor name → section number, and nothing else in the body.

- **For:** smallest possible diff; one place to read.
- **Against:** the table is the *only* copy of the boundary, so it drifts silently the moment a
  section moves, and there is nothing at the section itself telling an editor it is substrate. It
  also cannot express the sub-section boundaries (§17.0–§17.2, §19's preamble) without duplicating
  line-range bookkeeping that rots immediately.
- **Verdict: rejected as the sole mechanism**, kept as a *discoverability* layer on top of Option C.

### Option C — In-place anchor sentinels + a registry, numbers frozen  ← **recommended**

Three mechanisms, each doing one job:

1. **An anchor sentinel** — an HTML comment immediately above a heading — is the stable,
   number-independent citation handle. Precedent exists in this repo: `ptp-backlog` already uses
   `<!-- ptp-backlog:begin -->` / `<!-- ptp-backlog:end -->` literal sentinels as a matched contract.
2. **A classification** carried *on* the sentinel (`class=substrate` / `class=leaf owner=…`) is the
   explicit delimitation. Regions run from a sentinel to the next sentinel at the same or shallower
   heading depth — so a leaf `##` may contain a substrate `###` and vice versa, which is exactly what
   §17 / §19 / §22 / §14 need.
3. **Frozen numbering** — substrate section numbers never change, and leaf extraction leaves *gaps*
   rather than renumbering — is what keeps all 400 internal and ~120 script citations valid across
   slices `0044_02`…`0044_09` **with zero edits to either script**.

- **For:** additive-only diff (comment lines + one new `## 0` section + Hard-rules bullets + 13
  external repoints); machine-checkable (every anchor id appears once as a sentinel and once in the
  registry; every heading falls in exactly one region); invisible to a reader who does not care;
  gives each later slice an exact cut line.
- **Against:** two representations of the same list (sentinel + registry) can disagree — mitigated by
  a dedicated consistency task. Comment sentinels are invisible in rendered markdown, which is a
  feature here (the skill is consumed as prompt text) but means the registry table carries the
  human-visible half.
- **Verdict: chosen.**

### The decoupling that makes Option C work

The insight that resolves the §12.1/§13.2/§13.4 tangle: **anchors and classification are orthogonal.**

- An **anchor** is a stable citation handle. *Any* citable section gets one — substrate or leaf.
- A **class** says who owns the region and which slice may move it.

With that separation, a substrate section may cite a leaf section **through a registered anchor**,
marked non-normative, and the leaf slice that later extracts it is obliged to carry the anchor id
unchanged into the new file. The six benign back-references need no promotion at all; only the two
genuinely-normative ones (§12.1, §13.2) get reclassified.

---

## Decisions

**D1 — Anchor syntax.** `<!-- ptp-telemetry:anchor id=<kebab-id> class=substrate|leaf [owner=<subcommand>] -->`
on its own line immediately above the heading it anchors. Begin-only; a region extends to the next
anchor at the same or shallower heading depth. Rejected `{#id}` heading attributes (kramdown syntax
would appear as literal noise in prompt text) and visible heading suffixes (churns heading text for
no gain).

**D2 — Numbering is frozen.** Substrate section numbers are permanent. Leaf extraction removes a
section and **leaves the number unused** — never renumbers. Stated as a Hard rule. This is the single
decision that keeps `scripts/ptp-otel-sink.js` and `scripts/ptp-telemetry-analyze.js` untouched by
this slice *and* by all eight that follow.

**D3 — The substrate set is the brief's set plus §12.1 and §13.2.** Justified by the audited edge
table above. Recorded loudly so `0044_03` and `0044_06` leave them behind.

**D4 — Sub-section substrate carve-outs.** §17.0, §17.1, §17.2 and §19's preamble get their own
substrate anchors inside leaf-classified parent sections. §22.3, §22.6 and §14.6 get their own
**leaf-facing anchors** inside substrate-classified parents — anchored so the `setup` and `status`
leaves can cite them, classified substrate so they do not move.

**D5 — Citation policy is split by locality.** *Within* `SKILL.md`, `§N` citations stay as they are
(D2 keeps them valid) — 400 edits for no behavioral gain is not a trade worth making. *Across* files,
citations use the anchor. Only the 13 external sites are repointed by this slice; each leaf slice
converts its own now-cross-file citations when it extracts.

**D6 — The map lives in a new `## 0` section.** `## 0. The substrate map and the leaf reference
contract`, placed after `## Purpose` and before `## 1`. Numbering it `0` preserves §1–§23 exactly.

**D7 — Frontmatter is untouched.** `name: ptp-telemetry` is a hard requirement (21 referrers resolve
by name). `description` is also left byte-identical this slice — it is the routing surface, and
trimming it belongs to `0044_09`, which knows what actually left.

**D8 — Leaf reference contract.** Five rules: (1) a leaf never restates a substrate normative
statement, it cites the anchor; (2) a leaf may duplicate a substrate *value* only where the substrate
itself pins the duplication as by-design (§10.7's single-executable-copy rule is the existing
precedent); (3) citations use the anchor form `` `ptp-telemetry` [anchor-id] ``; (4) every leaf opens
with a *Substrate dependencies* list naming the anchors it relies on; (5) substrate→leaf citations
are permitted only through a registered anchor and only as non-normative pointers.

---

## Assumptions

1. **"Behavior-preserving" means no normative sentence changes.** Additions that only classify, name,
   or index existing text are in scope; rewording an existing rule is not — even to improve it.
2. **The two bundled scripts are not edited.** D2 makes their `§N` headers stay correct. Any script
   edit would be a behavior risk with no matching benefit.
3. **`commands/telemetry.md` is not restructured.** Its `§16` citation is repointed to an anchor
   (it is one of the 13), but the seven-subcommand table and dispatch stay byte-identical —
   restructuring the router is `0044_09`.
4. **`README.md`'s skill-registry row is left alone.** It describes the skill's scope; the scope does
   not change this slice.
5. Anchor ids are drawn from the section's subject, not its number, and are stable for the life of
   the plugin — renaming one is a breaking change to every citer.

## Risks

| Risk | Handling |
|---|---|
| Registry table and sentinels drift apart | A verification task asserts a bijection: every `id=` in a sentinel appears exactly once in the registry and vice versa |
| A heading falls in no region, or two | The partition rule is total by construction (region = sentinel → next sentinel at same-or-shallower depth); a verification task walks every `##`/`###` and asserts exactly-one coverage |
| A reviewer cannot tell this is additive | The diff is asserted to contain **no deletions** other than the 13 repointed citation fragments, and no modification to any sentence carrying SHALL/MUST/never/always |
| Later slice renumbers anyway | D2 is written as a `## Hard rules` bullet, the strongest normative surface in the file, and as a spec requirement |
| §12.1 / §13.2 promotion surprises slices 03 and 06 | Recorded in `proposal.md > Source` cross-reference and in the substrate map itself, where those slices will read it |

## Success criteria

1. Every substrate section named by the brief (plus §12.1, §13.2) carries a `class=substrate` anchor.
2. Every leaf section carries a `class=leaf owner=<subcommand>` anchor.
3. `## 0` contains the classification rule, the anchor syntax, the full registry, the leaf reference
   contract, and the frozen-numbering rule.
4. The 13 external citations resolve through anchors; `ptp-full-apply` and `ptp-change-selector`,
   which cite the skill only in prose, gain anchor citations for the contracts they actually rely on.
5. Skill `name` and path unchanged; all 21 referrers resolve without edit.
6. `/ptp:telemetry`'s seven subcommands behave identically — no methodology removed, none added.
7. `npx -y openspec validate 0044_01_telemetry-substrate-core --strict` passes.
