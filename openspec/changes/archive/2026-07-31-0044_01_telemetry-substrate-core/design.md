# Design — 0044_01_telemetry-substrate-core

## 1. The two orthogonal concepts

The design rests on separating two things the epic brief conflates:

| Concept | What it is | Who it constrains |
|---|---|---|
| **Anchor** | A stable, number-independent citation handle attached to a heading | Every citer, inside and outside the file |
| **Class** | `substrate` or `leaf` — who owns the region and which slice may move it | The eight extraction slices that follow |

Any citable section gets an anchor regardless of class. That is what lets a **substrate** section
cite a **leaf** section (six such edges exist today) without either promoting the leaf or leaving a
dangling reference: the citation goes through a registered anchor, is marked non-normative, and the
leaf slice that later extracts that section is obliged to carry the anchor id into the new file
unchanged.

## 2. Sentinel syntax and the region rule

```
<!-- ptp-telemetry:anchor id=<kebab-id> class=substrate|leaf [owner=<subcommand>] -->
## 1. Config resolution
```

- One sentinel per anchored heading, on its own line, **immediately above** the heading, no blank
  line between.
- `id` is kebab-case, drawn from the section's subject rather than its number, and unique file-wide.
- `class` is exactly `substrate` or `leaf`.
- `owner` is present **iff** `class=leaf`, and names the subcommand that owns the methodology
  (`status`, `start`, `stop`, `export`, `setup`, `report`, `analyze` — all seven).

**Region rule (begin-only, innermost wins).** A sentinel opens a region that extends to the next
sentinel at the **same or shallower heading depth**, or — for the last sentinel in the numbered body
— to the `## Hard rules` heading. Regions nest: a `###` sentinel opens a region *inside* its parent
`##` region without ending it. A heading's class is therefore the class of the **innermost** region
containing it — equivalently, of the **nearest preceding sentinel at the same or shallower depth than
that heading**. "Exactly one region" throughout these artifacts always means exactly one *innermost*
(governing) region; §12.1 lies inside both `export-methodology` and `raw-store-immutability` and is
governed by the latter. There is no `:end` sentinel — pairing is a source of bugs and buys nothing,
because heading depth already totally orders the file.

**The partition's extent.** The partition covers `## 0` through the end of `## 23`. The two
unnumbered sections that bracket it — `## Purpose` (before the first sentinel) and `## Hard rules`
(after the last) — are deliberately **outside** it: `## Purpose` precedes any sentinel and therefore
falls in no region, and the explicit `## Hard rules` terminator above is what stops the begin-only
rule from sweeping the file's normative tail into `analyze-methodology`'s **leaf** region and thus
into `0044_07`'s extraction scope. Both are re-partitioned by `0044_09`.

Consequences, all of which are needed:

- A `class=leaf` `##` region may contain a `class=substrate` `###` region (§12 ⊃ §12.1, §13 ⊃ §13.2,
  §17 ⊃ §17.0–§17.2).
- A `class=substrate` `##` region may contain leaf-facing subsections that stay substrate (§22 ⊃
  §22.3/§22.6, §14 ⊃ §14.6) **and** subsections that are genuine leaves (§14 ⊃ §14.1 `start`,
  §14.5 `stop`).
- Closing a nested region requires a sentinel on the **next** subsection at the same depth — this is
  why `### 12.2`, `### 13.3`, `### 14.2`, `### 17.3`, and `### 19.1` carry anchors they would not
  otherwise need. (`### 14.6` already carries one, so it closes §14.5's leaf region.)

**Why an HTML comment.** Three candidates were weighed. `{#id}` heading attributes are kramdown /
pandoc syntax; `SKILL.md` is consumed as prompt text, so they would render as literal noise in the
model's context. A visible heading suffix (`## 1. Config resolution — [S:config]`) churns heading
text and adds reading friction to every section. An HTML comment is invisible to a markdown renderer,
inert as prompt text, trivially greppable, and has direct precedent in this repo:
`skills/ptp-backlog/SKILL.md:282–289` already pins literal `<!-- ptp-backlog:begin -->` /
`<!-- ptp-backlog:end -->` sentinels as a matched, normative contract.

## 3. Which headings get anchors

Every `##` section gets one — 24 of them (`§0` through `§23`).

**"Citable" means "cited in a way an anchor must survive."** A subsection cited only from elsewhere
*inside* `SKILL.md` by `§N` — §0.2 and §0.3, cited by the new Hard-rules bullets, are the clearest
examples — needs no anchor: frozen numbering already keeps that citation valid, and the citer and the
target move together or not at all. The a/b/c rule below is the operative definition; "every citable
section carries an anchor" is shorthand for it, never a wider claim.

A `###` subsection gets one only if at least one of these holds:

- **(a) class change** — its class differs from its parent's, or it must *close* a nested region;
- **(b) external citation** — it is cited from a file other than `SKILL.md` **that cites by anchor**;
  the two `§N`-exempt bundled executables (`scripts/ptp-otel-sink.js`,
  `scripts/ptp-telemetry-analyze.js`) do not trigger this criterion, since they keep citing by number
  and would otherwise force an anchor onto ~60 further subsections for no citer;
- **(c) boundary citation** — it is cited across a substrate/leaf boundary inside `SKILL.md`, in the
  **leaf→substrate** direction (see §3.2 for why the direction matters, and for the exhaustive audit
  that makes this criterion complete rather than illustrative).

A bundled-script `§N` citation neither requires nor forbids an anchor. Where a script-cited
subsection is anchored anyway — §9.3 and §9.7, whose registry rows name the scripts — the anchor is
justified independently: both are receiver contracts the extracted `status` / `export` leaves will
cite from their new files, so they are (c) cases that the script citation merely corroborates.

That rule yields 47 subsection anchors — 71 in all. Every one is justified below.

**§14 is substrate, but `start` and `stop` are not.** §14 holds the lockfile/identity/state contract
that `start`, `stop`, and `status` all depend on, so the section is substrate; but §14.1 (`start`)
and §14.5 (`stop`) are per-subcommand procedure and are the cut lines `0044_04` and `0044_05` need.
They are therefore `class=leaf` subsections inside a substrate parent — the mirror image of the §12.1
/ §13.2 promotions — with `### 14.2` carrying a substrate sentinel to close §14.1's region and the
pre-existing `### 14.6` sentinel closing §14.5's.

### 3.1 The full anchor registry

| # | Heading | Anchor id | Class | Owner | Why anchored |
|---|---|---|---|---|---|
| 1 | `## 0` | `substrate-map` | substrate | — | section |
| 2 | `## 1` | `config-resolution` | substrate | — | section; cited by `ptp-codex-mode:130`, `ptp-config:379`, `ptp-full-apply:64`, `ptp-run-at-model:232` |
| 3 | `### 1.1` | `telemetry-root-validation` | substrate | — | (b) `ptp-config:379` restates its validity rules |
| 4 | `## 2` | `store-layout` | substrate | — | section |
| 5 | `### 2.1` | `store-git-policy` | substrate | — | (c) cited by leaf §12.3 (`export`) |
| 6 | `## 3` | `ledger-record` | substrate | — | section; cited by `agents/ptp-apply.md`, `agents/ptp-review.md`, `ptp-full-apply:62` |
| 7 | `### 3.2` | `command-phase-mapping` | substrate | — | (c) cited by leaf §18.4 (`report`) |
| 8 | `### 3.3` | `write-point-role-table` | substrate | — | (b) `ptp-codex-mode:160`, `ptp-run-at-model:241` cite "the write-point-keyed table" |
| 9 | `## 4` | `append-protocol` | substrate | — | section; cited by `ptp-full-apply:78` |
| 10 | `## 5` | `gate-ordering` | substrate | — | section; cited by `agents/ptp-apply.md:39`, `agents/ptp-review.md:33` |
| 11 | `## 6` | `write-points` | substrate | — | section |
| 12 | `### 6.1` | `write-point-spawn-boundary` | substrate | — | (b) `ptp-run-at-model` is this write point |
| 13 | `### 6.2` | `write-point-codex-exec` | substrate | — | (b) `ptp-codex-mode` is this write point |
| 14 | `### 6.3` | `write-point-full-apply` | substrate | — | (b) `ptp-full-apply` + `workflows/ptp-full-apply.js` are this write point |
| 15 | `### 6.4` | `write-point-spawned-agents` | substrate | — | (b) `agents/ptp-apply.md`, `agents/ptp-review.md` are this write point |
| 16 | `## 7` | `csv-dual-write` | substrate | — | section |
| 17 | `## 8` | `status-methodology` | **leaf** | `status` | section; extracted by `0044_02` |
| 18 | `## 9` | `otlp-receiver` | substrate | — | section |
| 19 | `### 9.1` | `receiver-artifacts-and-store` | substrate | — | (c) cited by leaf §23 |
| 20 | `### 9.2` | `receiver-identity-wire-contract` | substrate | — | (b) named explicitly by the epic brief; probing side is prompt, answering side is `scripts/ptp-otel-sink.js` |
| 21 | `### 9.3` | `receiver-write-path` | substrate | — | (b) `scripts/ptp-otel-sink.js:1487` |
| 22 | `### 9.6` | `raw-entry-envelope` | substrate | — | (c) cited by leaf §23 |
| 23 | `### 9.7` | `receiver-two-appends` | substrate | — | (b) `scripts/ptp-telemetry-analyze.js:417,432`; (c) cited by leaf §23 |
| 24 | `## 10` | `span-record` | substrate | — | section |
| 25 | `### 10.1` | `span-csv-columns` | substrate | — | (c) cited by leaf §16.1 and §18.3 (`report`) |
| 26 | `### 10.2` | `span-value-encodings` | substrate | — | (c) cited by leaf §23 |
| 27 | `### 10.3` | `span-kind-set` | substrate | — | (c) cited by leaf §23 |
| 28 | `### 10.4` | `otel-attribute-mapping` | substrate | — | (b)+(c) cited by `scripts/ptp-telemetry-analyze.js` and by leaf §23 |
| 29 | `### 10.5` | `raw-record-superset` | substrate | — | (c) cited by leaf §23 |
| 30 | `### 10.6` | `tool-class-mapping` | substrate | — | (b)+(c) 18 internal cites, heaviest cross-boundary target in the file |
| 31 | `### 10.7` | `single-source-mapping-rule` | substrate | — | (b)+(c) governs the two-copies-by-design rule leaves must honor |
| 32 | `## 11` | `ledger-join` | substrate | — | section; cited by `ptp-full-apply:103` |
| 33 | `### 11.2` | `ledger-join-window-rules` | substrate | — | (c) cited by leaf §23 |
| 34 | `### 11.4` | `join-never-drops` | substrate | — | (c) cited by leaf §19.1 and §21.2 (`report`) |
| 35 | `## 12` | `export-methodology` | **leaf** | `export` | section; extracted by `0044_06` |
| 36 | `### 12.1` | `raw-store-immutability` | **substrate** | — | (a) class change — substrate §9.6 depends on it normatively |
| 37 | `### 12.2` | `export-scope` | **leaf** | `export` | (a) closes §12.1's nested region |
| 38 | `### 12.5` | `export-requires-receiver-stopped` | **leaf** | `export` | (c) cited by substrate §14.7 |
| 39 | `## 13` | `setup-methodology` | **leaf** | `setup` | section; extracted by `0044_03`; cited by `ptp-run-at-model:672` |
| 40 | `### 13.2` | `telemetry-env-keys` | **substrate** | — | (a) class change — substrate §10.4 and §15.2 gate on these keys; `ptp-run-at-model:670` cites it |
| 41 | `### 13.3` | `setup-merge-semantics` | **leaf** | `setup` | (a) closes §13.2's region; (b) `ptp-config:628` |
| 42 | `### 13.4` | `setup-consent-scope` | **leaf** | `setup` | (c) cited by substrate §2.1 and §9.4 |
| 43 | `## 14` | `sink-lifecycle` | substrate | — | section |
| 44 | `### 14.1` | `start-methodology` | **leaf** | `start` | (a) class change — per-subcommand procedure inside substrate §14; extracted by `0044_04` |
| 45 | `### 14.2` | `lifecycle-identity-idempotence` | substrate | — | (a) closes §14.1's leaf region; the by-identity rule is shared by all three lifecycle subcommands |
| 46 | `### 14.4` | `lockfile-self-heal` | substrate | — | (c) cited by substrate §9.2 and by leaf §8/§14.6 |
| 47 | `### 14.5` | `stop-methodology` | **leaf** | `stop` | (a) class change — per-subcommand procedure inside substrate §14; extracted by `0044_05` |
| 48 | `### 14.6` | `lifecycle-status-read` | substrate | — | (c) the `status` leaf will cite it from its new file; also closes §14.5's leaf region |
| 49 | `## 15` | `auto-start-preamble` | substrate | — | section; cited by `ptp-run-at-model:135` |
| 50 | `### 15.2` | `preamble-env-gate` | substrate | — | (c) depends on leaf-hosted §13.2, now substrate |
| 51 | `### 15.4` | `preamble-readiness-bound` | substrate | — | (b) `ptp-run-at-model:679` |
| 52 | `### 15.5` | `preamble-cache` | substrate | — | (c) cited by leaf §14.1 (`start`) |
| 53 | `## 16` | `report-methodology` | **leaf** | `report` | section; cited by `commands/telemetry.md:31` |
| 54 | `### 16.1` | `report-selector-delegation` | **leaf** | `report` | (b) `ptp-change-selector:136` |
| 55 | `## 17` | `report-headline-numbers` | **leaf** | `report` | section |
| 56 | `### 17.0` | `banned-subtraction` | **substrate** | — | (a) cross-subcommand invariant `analyze` already inherits |
| 57 | `### 17.1` | `aggregate-work-time` | **substrate** | — | (a) cross-subcommand never-conflated figure |
| 58 | `### 17.2` | `elapsed-wall-time` | **substrate** | — | (a) cross-subcommand never-conflated figure |
| 59 | `### 17.3` | `report-concurrency-factor` | **leaf** | `report` | (a) closes §17.0–17.2's nested region |
| 60 | `### 17.5` | `report-nested-chain-diagnostic` | **leaf** | `report` | (c) cited by substrate §10.x |
| 61 | `## 18` | `report-breakdowns` | **leaf** | `report` | section |
| 62 | `## 19` | `data-quality-footer-obligation` | **substrate** | — | (a) the obligation is cross-subcommand |
| 63 | `### 19.1` | `report-footer-items` | **leaf** | `report` | (a) closes §19's substrate region |
| 64 | `## 20` | `report-write-posture` | **leaf** | `report` | section |
| 65 | `## 21` | `retention` | **leaf** | `report` | section; cited by `ptp-config:469,635` |
| 66 | `## 22` | `codex-telemetry` | substrate | — | section |
| 67 | `### 22.2` | `codex-canonical-rendering` | substrate | — | (b) `ptp-codex-mode:135,349` |
| 68 | `### 22.3` | `codex-consent-record` | substrate | — | (b) `ptp-codex-mode:131,139`; `setup`-facing but stays substrate |
| 69 | `### 22.6` | `codex-status-preflight` | substrate | — | (c) the `status` leaf will cite it |
| 70 | `### 22.7` | `codex-degradation-ladder` | substrate | — | (b) `ptp-codex-mode:184` |
| 71 | `## 23` | `analyze-methodology` | **leaf** | `analyze` | section; extracted by `0044_07` |

`## Hard rules` is deliberately **unanchored and unclassified**: it is the file's normative tail and
is re-partitioned by `0044_09`, not by any single leaf slice. Because the region rule is begin-only,
"unanchored" alone would put it inside the preceding `analyze-methodology` leaf region — which is why
§2's region rule names `## Hard rules` as the explicit terminator of the last numbered region.
`## Purpose` needs no such treatment: it precedes every sentinel and so is outside the partition by
position.

### 3.2 Criterion (c), audited exhaustively across **every leaf region**

Criterion (c) is the criterion a later leaf slice *depends* on: when extraction makes a leaf's
citation of a substrate section cross-file, LR-3 obliges the leaf to convert that citation to the
anchor form — which is impossible if the substrate target has no anchor. So (c) is not applied
illustratively; it is discharged by walking **every** leaf region's outbound citations and anchoring
every **substrate** target found.

**The audit's scope is the whole partition, not one leaf.** The unit of the walk is the *leaf region*,
not the leaf `##` section, so the audit covers all **nineteen** regions whose governing sentinel is
`class=leaf` — `status` (§8), `export` (§12, §12.2, §12.5), `setup` (§13, §13.3, §13.4), `start`
(§14.1), `stop` (§14.5), `report` (§16, §16.1, §17, §17.3, §17.5, §18, §19.1, §20, §21) and `analyze`
(§23) — i.e. all seven subcommands that own leaf methodology, and therefore all seven leaf-extraction
slices `0044_02`–`0044_08`. For each line governed by one of those
regions, every `§N` token is resolved to its heading, that heading's *governing* class is computed
under §2's region rule, and every `substrate` target found without a sentinel on its own heading is a
gap that must be closed. **Auditing a single leaf is not sufficient and never was**: the citation that
obliges an anchor is made by the *citing* leaf, so a substrate target cited only from `export` or
`start` is invisible to a walk of `analyze`'s citations. Restricting the walk to §23 is precisely the
error that produced the first amendment's incomplete 66-row registry.

**Round one — the `analyze` leaf (§23).** Its body carries **90 citation occurrences across 29
distinct sections**, of which these six substrate subsections had no anchor and now do — registry rows
#19, #22, #26, #27, #29, #33:

| Cited substrate `###` | Parent | Anchor id minted | Cited from |
|---|---|---|---|
| §9.1 What ships, where it lives, and what the store gains | §9 substrate | `receiver-artifacts-and-store` | §23 (`analyze`) |
| §9.6 The raw entry envelope | §9 substrate | `raw-entry-envelope` | §23 (`analyze`) |
| §10.2 Value encodings | §10 substrate | `span-value-encodings` | §23 (`analyze`) |
| §10.3 `span_kind` — a closed set | §10 substrate | `span-kind-set` | §23 (`analyze`) |
| §10.5 The raw record is a superset — by exactly three fields | §10 substrate | `raw-record-superset` | §23 (`analyze`) |
| §11.2 The window rules | §11 substrate | `ledger-join-window-rules` | §23 (`analyze`) |

**Round two — the other seven leaves.** Walking the remaining eighteen leaf regions surfaced **five
further** substrate targets cited from a leaf with no anchor. All five are now anchored — registry
rows #5, #7, #25, #34, #52:

| Cited substrate `###` | Parent | Anchor id minted | Cited from |
|---|---|---|---|
| §2.1 The store carries its own git policy | §2 substrate | `store-git-policy` | §12.3 (`export`), 3 citations |
| §3.2 Command → phase mapping | §3 substrate | `command-phase-mapping` | §18.4 (`report`), 1 citation |
| §10.1 The 26 columns | §10 substrate | `span-csv-columns` | §16.1, §18.3 (`report`), 2 citations |
| §11.4 Never dropped, never guessed | §11 substrate | `join-never-drops` | §19.1, §21.2 (`report`), 2 citations |
| §15.5 Caching (a MAY, and a qualified one) | §15 substrate | `preamble-cache` | §14.1 (`start`), 1 citation |

Re-running the same whole-partition walk after minting all eleven returns **zero** unanchored
substrate targets across all nineteen leaf regions. That empty result — not a per-leaf spot check — is
what discharges criterion (c), and Task 10.1a is written to reproduce it.

All eleven are `class=substrate` inside a `class=substrate` parent, so each sentinel is a pure citation
handle: it changes no heading's class, it closes no region that needed closing, and every heading it
newly governs keeps exactly the class it already had. The two regions the additions visibly reshape
are both substrate-to-substrate: §11.3 and §11.4 move from `ledger-join`'s region into
`ledger-join-window-rules`' (and §11.4 then opens its own), and §15.6–§15.8 move from
`preamble-readiness-bound`'s region into `preamble-cache`'s. The addition is therefore inert with
respect to the partition and to §9's Task-10.2 coverage walk.

**The other twenty-three distinct sections §23 cites deliberately get no anchor from this criterion**
(fifteen already carry one; eight are leaf-owned), and the asymmetry is the point:

- **Already anchored (fifteen of the twenty-nine):** §1, §8, §9.7, §10.4, §10.6, §10.7, §16, §17,
  §17.0, §17.1, §17.2, §17.5, §19, §19.1, §21.
- **Leaf-owned, and left unanchored (eight):** §12.4 (`export`), §17.4, §18.2, §19.4, §20.1, §20.2,
  §20.3, §21.2 (all `report`). These are **not** substrate-adjacent — each is a private subsection of
  a *sibling leaf*, owned by `0044_06` / `0044_08`, with `analyze` as its only cross-region citer.
  Minting a global anchor for one would (i) publish a handle for methodology whose whole point is that
  it is private to one subcommand, (ii) bind the extracting sibling to carry an id nothing but a
  single sentence in another leaf needs, and (iii) buy nothing, because the citation is already
  resolved — frozen numbering plus the extracted leaf's redirect stub (§5) makes a bare `§20.1` resolve
  in one hop through the substrate, without the citing file naming the sibling skill at all.

That last point is what LR-3 case (iii) below encodes: a leaf's citation of an unanchored leaf-owned
section stays on the `§N` form. The rule is closed rather than open-ended precisely because (c) is
exhaustive on the substrate side — no substrate target can fall into case (iii).

## 4. The audited substrate→leaf edge set

Ten citations leave a substrate region and land in a leaf section. Each is dispositioned:

| `SKILL.md` line | From | To | Disposition |
|---|---|---|---|
| 683 | §9.6 raw entry envelope | §12.1 | **Promote target to substrate.** §9.6 asserts the raw store is "append-only, immutable, and single-writer" — the property §9.3's port-drift gate exists to protect. A substrate rule may not depend on a leaf. |
| 806 | §10.4 OTel→column mapping | §13.2 | **Promote target to substrate.** The Bash-command field is populated "only when `OTEL_LOG_TOOL_DETAILS` is set" — a column population rule gated by a key defined in the `setup` section. |
| 1534 | §15.2 the four-key gate | §13.2 | **Same promotion.** §15.2 *is* the gate over those keys. |
| 735 | §10.5 | §17.2 | Already substrate under the brief. No action. |
| 78 | §1 | §21 | **Non-normative pointer** — states which layer reads `retentionDays`. |
| 695 | §9.7 | §21 | **Non-normative pointer** — names the pruner as the other reader of the same date basis. |
| 733 | §10.5 | §17.5 | **Non-normative pointer** — names the downstream consumer of parent links. |
| 190 | §2.1 | §13.4 | **Non-normative pointer** — the root `.gitignore` managed line's origin. |
| 637 | §9.4 | §13.4 | **Non-normative pointer** — the credential's gitignore ordering. |
| 1452 | §14.7 | §12.5 | **Non-normative pointer** — restates where `export`'s refusal is defined. |

The six pointers are registered (their targets carry anchors #38 §12.5, #42 §13.4, #60 §17.5,
#65 §21) and marked
non-normative by rule LR-5 below. No prose is rewritten to create or remove any of these ten edges —
they are classified, not changed.

## 5. Frozen numbering — the compatibility guarantee

**Substrate section numbers never change, and a leaf's number is never reassigned.** Extraction moves
a leaf's *body* out and leaves its number behind as a redirect stub (below); no section is ever
renumbered, and a vacated number is never reused for different content.

**Frozen numbering alone is not enough — the redirect stub completes it.** The two scripts cite far
more than substrate: their distinct targets include §12.x, §13.1/§13.3/§13.4, §14.1/§14.5, §17.5,
§18.2, §19.4, §20.4, §21.x and §23.x — all leaf-classified. Deleting those sections outright would
leave those citations pointing at nothing, so "zero script edits" would be bought by breaking the
citations it claims to protect. The rule is therefore two-part:

1. **Numbers never move.** No number ever comes to mean a different section — this is what freezing
   buys, and it is unconditional.
2. **Every extracted leaf leaves a numbered redirect stub at its own heading depth.** The leaf's
   heading — `##` for §8/§16/§18/§20/§21/§23, `###` for §14.1 and §14.5 — and its number stay in
   `SKILL.md` with the body replaced by a single line naming the skill the methodology moved to; and
   **the extracted skill preserves the subsection numbering** (`§23.4` in `ptp-telemetry-analyze`
   means what `§23.4` meant here). So a `§23.4` citation in an unedited script still resolves: to the
   §23 stub, which names its new home, where the same number still identifies the same content.

That is why both scripts' `§N` citations can stay unedited across all eight following slices, and why
the guarantee is "every `§N` citation still resolves", not "every cited section is still in this
file".

**What the guarantee covers, stated exactly — and what it cannot.** The guarantee is about
**citation resolvability**, and it is total: no following slice edits a single `§N` token in either
script, and every one of the 254 still resolves. It is **not** a promise that no byte of either
script ever changes, because frozen numbering cannot preserve a **file-identity** fact. Each script's
header opens with a `Normative contract: skills/ptp-telemetry/SKILL.md §N` line naming *the file that
owns the methodology it implements*; when a leaf slice genuinely moves that methodology into its own
skill, the file named there changes and the line becomes false — a stub is not the owner. So the
guarantee that binds the eight following slices is:

> **No edit to either script beyond the citations extraction actually makes cross-file** — at most a
> handful of comment-line repoints of such a file-identity pointer. No `§N` citation token is
> rewritten, no `§`-convention is changed out from under an existing comment, and no logic, behavior,
> or executable line changes. Everything below `'use strict';` stays byte-identical.

Concretely this permits `0044_07` to repoint `scripts/ptp-telemetry-analyze.js`'s
`Normative contract:` header at `skills/ptp-telemetry-analyze/SKILL.md` when it moves §23 there, and
permits nothing else in that file. **This slice edits zero lines of either script** (§8), which is a
strictly stronger property than the guarantee and is asserted separately as success criterion 7.

**The retained-stub rule, for a leaf `##` that holds a substrate `###`.** Three leaf sections contain
substrate subsections: §12 ⊃ §12.1, §13 ⊃ §13.2, and §17 ⊃ §17.0–§17.2. Deleting such a parent
heading would orphan the substrate subsections — no parent heading, and a dangling `§12.1` /
`§17.1` for every citer. So for **every** leaf `##` containing a substrate `###` — these three today,
and any created later — extraction **retains the `##` heading and its number as a substrate stub**:
the heading text unchanged, its sentinel flipped to `class=substrate`, the substrate subsections kept
verbatim beneath it, and a single added line pointing at the extracted leaf skill. Nothing else of
the section stays; in §17's case the `report`-specific §17.3–§17.7 leave with the leaf while
§17.0–§17.2 stay. Leaf sections with no substrate subsection inside them (§8, §16, §18, §20, §21,
§23, §14.1, §14.5) keep the plain redirect stub described above. Both forms preserve every `§N`
citation that this slice's frozen-numbering rule protects.

This single rule discharges the change's largest risk. The working tree carries:

- **400** internal `§N` citations in `SKILL.md`;
- **254** in `scripts/ptp-otel-sink.js` (159) and `scripts/ptp-telemetry-analyze.js` (95), whose
  header comments are normative (`Normative contract: skills/ptp-telemetry/SKILL.md §23`, `§10.6's
  tokenisation, unchanged`, `§17.1's kind sets, UNCHANGED`);
- **15** in other skills and commands.

Renumbering would invalidate all of them at once. Freezing means this slice edits **zero** script
lines and **zero** internal citations, and the eight following slices edit only the citations that
extraction actually makes cross-file — plus, in a script, only the file-identity pointer bounded
above.

## 6. The leaf reference contract

Five rules, written into `## 0` and summarized as a `## Hard rules` bullet:

- **LR-1 — No restatement.** A leaf never restates a substrate normative statement. It cites the
  anchor. This is the rule the file already applies to its external consumers ("Every consumer …
  **references** this skill. None of them restates the record shape, the `run_id` rule, the CSV
  rules, or the gate ordering") — LR-1 extends it inward to leaves.
- **LR-2 — Duplication only where the substrate pins it.** A leaf may hold a second copy of a
  substrate *value* only where the substrate itself declares the duplication by design. The existing
  precedent is §10.7's single-executable-copy rule, which already licenses exactly one second copy of
  the two mapping tables in `scripts/ptp-otel-sink.js`. A leaf invents no new licensed duplication.
- **LR-3 — Anchor citation form.** A cross-file citation of a section that **carries a registered
  anchor** uses `` `ptp-telemetry` [anchor-id] ``. The `§N` form is retained in exactly three cases,
  and the list is closed:

  1. **Inside `SKILL.md`**, where frozen numbering keeps it valid.
  2. **Inside the two bundled executables** `scripts/ptp-otel-sink.js` and
     `scripts/ptp-telemetry-analyze.js` — a standing, named, two-file exemption: their ~250 normative
     header citations stay on `§N` because frozen numbering keeps them correct and rewriting a shipped
     executable's citation form carries behavior risk for no gain.
  3. **A citation whose target carries no registered anchor** — which, because §3.2 discharges
     criterion (c) exhaustively, can only ever be a **leaf-owned** subsection of a *sibling* leaf
     (§12.4, §17.4, §18.2, §19.4, §20.1–§20.3, §21.2 are today's complete list). Such a citation keeps
     `§N` and resolves through frozen numbering plus the sibling's redirect stub (§5), so the citing
     leaf neither names nor depends on the sibling skill. This case is **not** an escape hatch for a
     substrate citation: if a leaf finds itself citing a substrate section with no anchor, the anchor
     is missing and the registry is amended — the citation is not downgraded to `§N`.
- **LR-4 — Declared dependencies.** Every leaf opens with a *Substrate dependencies* list naming the
  anchors it relies on, so a substrate change can find its dependents by grep.
- **LR-5 — Direction, normativity, and the retained stub.** A substrate→leaf citation is permitted
  only through a registered anchor and only as a **non-normative** pointer. A substrate rule may
  never depend on a leaf statement; when it would, the leaf statement is promoted to substrate
  instead (as §12.1 and §13.2 are here). A leaf `##` holding a substrate `###` — §12, §13, §17 — is
  never deleted when its leaf is extracted: its heading and number are retained as a substrate stub
  around those subsections, plus one pointer line to the new skill (§5).
  **Citation form for these edges.** LR-5 constrains *direction and normativity*, not notation: a
  substrate→leaf pointer that lives inside `SKILL.md` keeps the `§N` form per LR-3, and "through a
  registered anchor" means its **target carries a registered anchor** so the pointer survives the
  target's extraction. No existing internal pointer is rewritten by this slice; the leaf slice that
  extracts a target converts the pointer to the anchor form when — and only when — extraction makes
  it cross-file.

Anchor ids are stable for the life of the plugin. Renaming one is a breaking change to every citer
and is treated as such.

## 7. Citation repoints

Fifteen existing `§N` citations become anchor citations, and three prose-only referrers gain anchor
citations for contracts they already rely on (six added citations) — 21 citation sites in all:

| File | Line | Current | Becomes |
|---|---|---|---|
| `skills/ptp-run-at-model/SKILL.md` | 135 | `§15` | `[auto-start-preamble]` |
| " | 670 | `§13.2` | `[telemetry-env-keys]` |
| " | 672 | `§13` | `[setup-methodology]` |
| " | 674 | `§15` | `[auto-start-preamble]` |
| " | 679 | `§15.4` | `[preamble-readiness-bound]` |
| `skills/ptp-codex-mode/SKILL.md` | 130 | `§1` | `[config-resolution]` |
| " | 131 | `§22.3` | `[codex-consent-record]` |
| " | 135 | `§22.2` | `[codex-canonical-rendering]` |
| " | 139 | `§22.3` | `[codex-consent-record]` |
| " | 184 | `§22.7` | `[codex-degradation-ladder]` |
| " | 349 | `§22.2` | `[codex-canonical-rendering]` |
| `skills/ptp-config/SKILL.md` | 469 | `§21` | `[retention]` |
| " | 628 | `§13.3` | `[setup-merge-semantics]` |
| " | 635 | `§21` | `[retention]` |
| `commands/telemetry.md` | 31 | `§16` | `[report-methodology]` |
| `skills/ptp-config/SKILL.md` | 379 | prose only | add `[telemetry-root-validation]` |
| `skills/ptp-full-apply/SKILL.md` | 62, 64, 78, 103 | prose only | add `[ledger-record]`, `[config-resolution]`, `[append-protocol]`, `[ledger-join]` |
| `skills/ptp-change-selector/SKILL.md` | 136 | prose only | add `[report-selector-delegation]` |

Each repoint replaces only the citation token; the surrounding sentence is unchanged. The
`` `ptp-telemetry` `` skill-name reference stays in every one of them, so name-based resolution is
untouched.

## 8. What is deliberately not done

- `scripts/ptp-otel-sink.js` and `scripts/ptp-telemetry-analyze.js` are **not edited by this slice**.
  Frozen numbering keeps their `§N` citations correct, and they are shipped executables where an edit
  carries behavior risk this change has no appetite for. (For what a *later* slice may change in
  them — the file-identity pointer only — see §5.)
- The 400 internal `§N` citations are **not converted**. Each leaf slice converts its own when
  extraction makes them cross-file.
- The frontmatter `description` is **not touched**. It is the skill-routing surface; trimming it is
  `0044_09`'s job, once the file's actual contents are known.
- `README.md`'s registry row and `commands/telemetry.md`'s subcommand table are **not restructured**.

## 9. Verification strategy

There is no test runner for prose, so verification is a set of grep assertions run against the
working tree, each of which fails loudly:

1. **Bijection.** The multiset of `id=` values in sentinels equals the multiset of ids in the
   registry table — checked in both directions, with no duplicates on either side. 71 ids.
1a. **Criterion-(c) completeness — over the whole partition, not one leaf.** Walk **every** line
   governed by a `class=leaf` region — all nineteen of them, across all eight leaf-owning
   subcommands — resolve every `§N` token to its heading, compute that heading's governing class
   under §2's region rule, and assert the set of `substrate` targets whose own heading carries no
   sentinel is **empty**. A walk of §23 alone is explicitly not sufficient (§3.2): five of the eleven
   minted anchors are cited from `export`, `report`, and `start`, and are invisible to it. The
   remaining unanchored targets §23 cites (§12.4, §17.4, §18.2, §19.4, §20.1–§20.3, §21.2) are all
   leaf-governed and correctly unanchored — LR-3 case 3, not a gap.
2. **Total coverage.** Walking the `##`/`###` headings from `## 0` to the end of `## 23` in order,
   every heading has a most-recent sentinel at the same or shallower depth, so it lies in exactly one
   region — and the two bracketing sections (`## Purpose`, `## Hard rules`) lie outside the
   partition, the latter by the explicit terminator in §2.
3. **`owner` well-formedness.** `owner=` appears on every `class=leaf` sentinel and on no
   `class=substrate` sentinel.
4. **Additivity.** `git diff` on `SKILL.md` shows no removed line other than lines being replaced by
   an identical line plus a sentinel, and no removed line containing SHALL / MUST / never / always.
5. **Scripts untouched.** `git diff --name-only` lists neither script.
6. **Name and path preserved.** `name: ptp-telemetry` still present; the file is still at
   `skills/ptp-telemetry/SKILL.md`.
7. **Citation count sanity.** Every one of the 400 pre-existing internal `§N` citations survives
   byte-identically — checked as: the `§N` multiset of the post-change file, minus the citations
   inside the newly added `## 0` and the four new `## Hard rules` bullets, equals the pre-change
   multiset of 400. The raw post-change count is **higher** than 400, because `## 0` and the new
   bullets cite `§0.2`, `§0.3`, `§0.5`, `§10.7`, `§12.1`, `§13.2` and others themselves; a bare
   "still 400" assertion would fail by construction.
8. `npx -y openspec validate 0044_01_telemetry-substrate-core --strict` passes.
