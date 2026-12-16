# Design — footprint-scoped code-marker fingerprint (v2)

This is the substance behind `proposal.md > Design`. It is the authoritative statement of the
algorithm for this change; the implementing agent transcribes it into
`skills/ptp-review-loop/SKILL.md` and `openspec/specs/review-loop/spec.md`.

Throughout, the marker file is `openspec/changes/<change-id>/stages/code.json` and the
**marker directory** is `stages/` — the names `0054_02_rename-review-markers-to-stages` leaves
behind. See §9.

---

## 1. What the fingerprint claims

The claim a `kind = code` marker makes is, and has always been:

> *The content this review evaluated has not moved since the review converged.*

It has never been "the working tree is unchanged." v1 implemented the second, stronger, statement
because it had no way to say which content the review evaluated. v2 records that path set explicitly,
so the digest can implement the claim the marker actually makes.

Nothing about the claim's *safety* depends on repo-wide scope: content outside the footprint is, by
construction, content this review did not evaluate, and it is covered by whatever change owns it,
under that change's own review gate. A marker only ever authorizes skipping a review **for its own
change**.

**The residual that argument does not cover, named rather than left implicit.** "Covered by whatever
change owns it" answers a file owned by a *different* change. It is circular for a **brand-new file
added to _this_ change after its own marker was written**: that file is outside the frozen footprint,
its owner is this change, and this change's gate is the very marker being consulted — so no digest
denies on its account. The residual is real, and it is accepted for two reasons. First, it is
bounded: the footprint is captured at the last possible moment (§2), so it can only be opened by work
performed *after* a converged review, which is out-of-band work by construction. Second, it is
covered in practice by `contractDigest`, which is enumerated **by rule** and includes `tasks.md`:
any implementation work on this change flips a `- [ ]` to `- [x]` or adds a spec delta, and either
moves `contractDigest` and denies. What escapes is only a source edit made with no accompanying
change-folder edit at all. Widening the footprint to close it would reinstate exactly the repo-wide
scope this change removes, so the trade is taken deliberately, not by oversight.

## 2. The footprint

The **footprint** is the path set the reviewed change occupied, captured **at write time** and frozen
into the marker. It is three bytewise-sorted, duplicate-free lists of repository-root-relative,
forward-slash-separated paths:

| List | Source at capture |
|---|---|
| `codeTracked` | `git diff --no-renames --name-only -z <mergeBase>` — the **one-revision form** (neither `..` nor `...`), which names every path differing between the merge base and the **working tree**, staged and unstaged |
| `codeUntracked` | `git ls-files --others --exclude-standard -z --full-name` |
| `contract` | the change folder's **review contract set** — `tasks.md`, `proposal.md`, `design.md`, and every `specs/**/spec.md`, relative to `openspec/changes/<change-id>/` — enumerated by the existing rule |

Capture happens at the **existing ordering point**: after the run's final fix edit and final
verification, immediately before the marker write. That placement is load-bearing — it guarantees
every file the review touched, and every file the review's own fixes touched, is inside the footprint.

**Why `--no-renames` is mandatory on the _capture_ too, not only on the scoped diff.** Rename
detection is on by default (`diff.renames`), and under it `git diff --name-only` reports a rename as
its **destination path alone** — the source path never appears. That source path is a *deletion the
review evaluated*, and if it never enters `codeTracked` no digest covers it: restoring or re-creating
that file after the marker was written changes reviewed content while every recorded digest stays put,
and the skip is authorized. That is fail-open, reached by an ordinary `git mv`. With `--no-renames` the
same rename renders as an unpaired deletion **and** an unpaired addition, so **both** paths enter
`codeTracked` and both are covered. The flag is therefore mandatory at capture for a *different*
reason than it is mandatory on the scoped diff (§4, where it prevents out-of-pathspec coupling); the
two rules are independent and neither implies the other.

**Why every command runs from the repository root, and `--full-name`.** `git ls-files` is
**implicitly scoped to the current directory** and emits paths **relative to it**; run from a
subdirectory it would silently omit every untracked path outside that subtree and record the rest
under the wrong strings. `--full-name` fixes the rendering, but only executing from the repository
root fixes the scope. Every capture, every digest, and every read-time recomputation SHALL therefore
run with the repository root as its working directory, so "repository-root-relative" is a property the
commands actually produce rather than one the prose merely asserts.

**Why the diff invocation is pinned against ambient rendering config.** The scoped diff's *bytes* are
hashed, so anything that changes how git renders a patch changes the digest. `--no-ext-diff` and
`--no-textconv` are required: an external diff driver or a `textconv` filter can render two different
byte sequences identically, which is fail-open, and can be added via `.gitattributes` between write
and read. Color must be off (`--no-color`) so the digest never depends on a terminal. Writer and
reader use the byte-identical invocation.

**Why both capture commands are NUL-delimited (`-z`), and it is mandatory.** In their default output
both commands **C-quote** any path carrying a non-ASCII byte or a shell-special character —
`café.md` is emitted as `"caf\303\251.md"`, quotes and backslash escapes included (`core.quotePath`).
Recorded verbatim, that quoted string is not the path; fed back as `:(literal)"caf\303\251.md"` it
matches **nothing**, so the file silently contributes no hunk to the scoped diff and no line to
`untrackedDigest`. Writer and reader agree — both drop it — so the mismatch is invisible: the path is
effectively **deleted from the footprint**, and every later edit to it is authorized. That is silent
under-scoping, the one direction `proposal.md > Risks` declares this change must not move, and it is
reached by an ordinary filename rather than an attack. `-z` emits raw, unquoted, NUL-terminated
paths, so the recorded list is the real path set. (`-c core.quotePath=false` suppresses the quoting
but not an embedded NUL/LF hazard, so `-z` is the required form, not merely the preferred one.)

**Paths are hashed and recorded as UTF-8, and anything else makes the fingerprint uncomputable.** A
captured path is hashed as its **raw bytes**, and recorded in the marker as a JSON string, which
requires those bytes to be valid UTF-8. Two path shapes break that and are both treated exactly as a
failed capture — the writer omits the `fingerprint` field entirely and notes the omission, per §7:

- a path containing an **LF byte**, which the LF-joined serializations of `footprintDigest` and
  `untrackedDigest` (§4) cannot represent unambiguously; and
- a path that is **not valid UTF-8**, which has no faithful JSON-string representation, so writer and
  reader would round-trip different bytes and disagree about what was hashed.

Git permits both, and `-z` reads them back faithfully; the limit is the marker's JSON and the LF-joined
serialization, not the capture. Rather than invent an escaping or base64 scheme for cases this
repository never produces, the rule is fail-closed: a marker with no fingerprint, never a silently
ambiguous digest. Bytewise sorting is over those same raw path bytes, so it is locale-independent.

**Exclusions are applied at capture.** The existing "a marker is never reviewed content" rule
(every path under `openspec/changes/*/stages/`, not merely this change's) is applied while the lists
are built, so an excluded path never enters the frozen set and therefore cannot re-enter at read time.
The reader applies no exclusion of its own: it hashes the recorded list, which is already clean. This
is strictly simpler than v1, where writer and reader each had to subtract the same paths from a
re-derived set.

`codeTracked` and `codeUntracked` are disjoint by construction (a path is either differing-from-merge-base
or untracked-and-unignored, never both). `contract` overlaps neither in this repository, where
`openspec/` is gitignored, and may overlap `codeTracked` where `openspec/` is tracked — harmless, the
same bytes simply being hashed twice, exactly as in v1.

**An empty footprint is legitimate.** A change touching no tracked and no untracked file yields two
empty lists, and both digests below are well defined over an empty input. It is *not* the same as an
uncomputable footprint — see §7.

## 3. The recorded shape

```json
"fingerprint": {
  "version": 2,
  "algorithm": "sha256",
  "value": "<hex>",
  "footprint": {
    "codeTracked":   ["skills/ptp-review-loop/SKILL.md", "skills/ptp-full-apply/SKILL.md"],
    "codeUntracked": ["scripts/new-helper.js"],
    "contract":      ["proposal.md", "design.md", "tasks.md", "specs/review-loop/spec.md"]
  },
  "inputs": {
    "baseBranch": "master",
    "mergeBase": "2ec92c1…",
    "footprintDigest": "9b41…",
    "trackedDigest": "1a7b…",
    "untrackedDigest": "c033…",
    "contractDigest": "77de…"
  }
}
```

`footprint` is a sibling of `inputs`, not a member of it: `inputs` holds scalars (a branch name, a
commit id, four hex digests) and is the object condition 3 checks entry-by-entry and a mismatch report
attributes against. Keeping the arrays out of it leaves both shapes homogeneous.

## 4. The four digests and the composite value

```
footprintDigest = sha256( LF-join over, in this fixed order:
                            "T\0<path>"  for each path in codeTracked   (bytewise sorted)
                            "U\0<path>"  for each path in codeUntracked (bytewise sorted)
                            "C\0<relpath>" for each relpath in contract (bytewise sorted) )

trackedDigest   = sha256( bytes of: git diff --no-renames --no-ext-diff --no-textconv --no-color
                                    <mergeBase> -- :(literal)<p1> :(literal)<p2> … )
                  over exactly codeTracked, in bytewise-sorted order; the empty list yields
                  sha256 of the empty byte string, the command not being run at all

untrackedDigest = sha256( LF-join of "<path>\0<sha256 of bytes>" — or "<path>\0<absent>" when the
                  path does not exist at hash time — for each path in codeUntracked, bytewise sorted )

contractDigest  = unchanged from v1: sha256( LF-join of "<relpath>\0<sha256 of bytes>", or
                  "<relpath>\0<absent>", for the review contract set enumerated BY RULE, bytewise
                  sorted, hashed directly rather than through git )

value = sha256( "ptp-code-fingerprint/2" LF
                baseBranch              LF
                mergeBase               LF
                footprintDigest         LF
                trackedDigest           LF
                untrackedDigest         LF
                contractDigest )
```

`baseBranch` (the base branch `ptp-branch-guard` recognizes: `master`, else `main`) and `mergeBase`
(`git merge-base HEAD <baseBranch>`) are unchanged from v1.

**Why `footprintDigest` is an input and not merely recorded.** Two reasons, and both matter:

1. **Attribution.** Condition 4 reports *which component moved*. Without a footprint component, a
   marker whose recorded footprint had been altered would surface as a `trackedDigest` mismatch,
   pointing at the code when the path set was what changed.
2. **Binding.** The composite value commits to the exact path set the digests were taken over. Editing
   `footprint` in a marker file — narrowing it to hide a file, say — moves `footprintDigest` and
   therefore `value`, so the marker fails condition 4 rather than authorizing a skip over a smaller
   set than the writer hashed. The footprint is thereby self-protecting, and the reader's obligation
   to "recompute over exactly the writer's paths" is enforced rather than merely stated.

**Why `--no-renames`.** With a pathspec, git's rename detection may pair a footprint path against a
counterpart **outside** the pathspec, so the diff text for a path inside the footprint would depend on
files the footprint deliberately excludes. That makes the digest a function of out-of-scope content —
precisely what scoping exists to prevent — and can differ between writer and reader as those
out-of-scope files change. `--no-renames` makes each footprint path's rendering path-local, so the
digest is a function of the footprint alone. It is mandatory, not stylistic. (v1 had no pathspec and
therefore no such hazard, which is why it did not need the flag.)

**Why `:(literal)` pathspec magic.** Paths come out of git verbatim and may contain `*`, `?`, `[`, or
a leading `:`. Passed bare they would be interpreted as globs or as pathspec magic, silently widening
or narrowing the set. `:(literal)` disables that interpretation, so the pathspec means exactly the
recorded paths and nothing else.

**Why the same one-revision `git diff` rule survives.** ptp never commits during apply or review, so
the reviewed work is uncommitted. `git diff <mergeBase>..HEAD` and `git diff <mergeBase>...HEAD` are
commit-to-commit forms that omit the working tree entirely and carry none of the state the fingerprint
must describe. That prohibition is unchanged and applies to both the `--name-only` capture and the
scoped diff.

**Why the contract set is still enumerated by rule at read time.** `fingerprint.footprint.contract` is
recorded for attribution only. If `contractDigest` iterated the frozen list instead, a `spec.md` delta
**added** after the write would be invisible to the reader — a file the review never saw and never
approved would escape the digest entirely. Re-enumerating by rule keeps the v1 property that creating
or deleting a contract member moves the digest. (The frozen `contract` list still contributes to
`footprintDigest`, so an added spec delta also moves the *recorded-vs-current* comparison; but
`contractDigest` is what actually catches it, and it does so by rule.)

## 5. Read-time recomputation

Given a marker with `fingerprint.version == 2`:

1. Read `fingerprint.footprint`'s three arrays **as recorded**. Do not re-run `git diff --name-only`,
   do not re-run `git ls-files`, do not re-derive or re-sort into a different order, do not subtract
   exclusions.
2. Resolve `baseBranch` and `mergeBase` fresh (per `ptp-branch-guard` and `git merge-base HEAD <base>`).
   A moved merge base changes what "the diff" means and must deny — it does so as a plain scalar
   mismatch.
3. Recompute `footprintDigest` from the recorded arrays, `trackedDigest` and `untrackedDigest` over
   exactly those arrays, and `contractDigest` by re-enumerating the contract set by rule.
4. Recompute `value` and compare to the recorded `value`.

A reader that cannot complete any step — no git, no merge base, a command error — treats the marker as
**ineligible** (the fail-closed rule), never as matching.

## 6. Disappearance, rename, and deletion inside the footprint

This is the case the design must answer explicitly, and the frozen-set semantics answer it uniformly:
**a footprint path that stops being what it was always denies the skip.**

| Event between write and read | Effect on the recomputation | Verdict |
|---|---|---|
| Tracked footprint file edited | its hunks change in the scoped diff | deny |
| Tracked footprint file deleted | appears as a deletion hunk in the scoped diff | deny |
| Tracked footprint file renamed away | the **old** path appears as a deletion (`--no-renames` guarantees this rendering); the new path is outside the footprint and is never hashed, but the deny has already fired | deny |
| Untracked footprint file deleted or renamed away | the recorded path hashes as `<absent>` | deny |
| Untracked footprint file `git add`ed, bytes unchanged | **nothing moves**: the scoped diff's pathspec is exactly `codeTracked`, which does not contain this path, so the new-file hunk is never rendered; and the path is still on disk with the same bytes, so its `untrackedDigest` line is identical | **allow** — and correctly so, the bytes the review evaluated being unchanged. **This diverges from v1**, where the unscoped diff did render the hunk and denied; scoping removes that over-invalidation rather than preserving it |
| A **new** file created outside the footprint | hashed by nothing; the recorded arrays are frozen | **allow** — this is the whole point of the change |
| A file outside the footprint edited | hashed by nothing | **allow** |
| Contract member edited, added, or deleted | `contractDigest` re-enumerates by rule | deny |
| Merge base moves (rebase, base-branch advance) | `mergeBase` scalar differs | deny |
| Content-preserving commit | no input references `HEAD` | allow (unchanged from v1) |

The "allow" rows are exactly the behavior this change exists to introduce, and each is a case where
the reviewed content is byte-identical to what the reviewer signed off.

## 7. Empty vs. uncomputable

These must never be conflated, because an "empty" footprint that was really a silent failure would be
a marker that covers nothing while claiming to cover everything.

- **Empty** — every capture command succeeded and returned no paths. Both lists are `[]`, the digests
  are well defined (`trackedDigest` = `sha256` of the empty byte string, the scoped diff not being run
  at all; `untrackedDigest` = `sha256` of the empty string), and the marker is normal. The change's
  contract set still binds it.
- **Uncomputable** — any capture or digest command fails (non-zero exit, no git, detached with no
  merge base, unreadable file), **or** a captured path carries an LF byte or is not valid UTF-8 (§2).
  The **existing** rule applies unchanged: the writer still writes the
  marker, with the `fingerprint` field **omitted entirely** and the omission noted. There is no partial
  fingerprint and no fabricated one, and every reader treats an absent or malformed fingerprint as not
  skip-eligible.

A capture that succeeds but is *suspected* incomplete has no third disposition: exit status is the
test, and anything short of success is uncomputable.

**The non-exit-status triggers, stated so they are not read as exceptions to that rule.** A captured
path containing an **LF byte**, or one that is **not valid UTF-8**, is also uncomputable, even though
every command exited 0. Neither is a suspicion or a judgement call — each is a deterministic property
of the captured bytes, checkable in one pass, and each exists because the §4 serialization and the
marker's JSON respectively cannot represent such a path unambiguously (see §2). Read the rule as:
*uncomputable iff any command failed **or** a captured path carries an LF byte **or** a captured path
is not valid UTF-8.* Nothing else may be added to that disjunction without the same standard of proof —
a mechanical, writer-and-reader-identical test, never an inference about completeness.

## 8. Version handling

`fingerprint.version` becomes the integer `2`, and the domain tag becomes `ptp-code-fingerprint/2` —
the tag carrying the same number as the version, exactly as in v1, so a v2 value can never collide
with a v1 value even over identical inputs.

A v2-aware reader recognizes version `2` **only**. A `version: 1` marker is an *unrecognized version*,
which condition 3 already rejects and which the fail-closed rule already handles: the marker is
ineligible and the review runs exactly as it would without the feature. That is a silent, safe,
one-time cost per in-flight marker, not an error, a refusal, or a halt.

No migration, no rewrite, no dual-version reader — see `proposal.md > Alternatives considered`.

## 9. Dependency on 0054_02, and the concurrent-edit hazard

`0054_02_rename-review-markers-to-stages` renames the marker directory `reviews/` → `stages/`. This
change's text uses the post-rename names (`openspec/changes/<id>/stages/code.json`, "every path under
`openspec/changes/*/stages/`"). That is an **apply-time** ordering constraint only — the two slices
were planned concurrently and neither read the other's artifacts.

Both slices additionally modify the **same** `review-loop` requirement (*The code review-convergence
marker carries a content fingerprint*). A `MODIFIED` delta replaces a requirement's whole text, so
transcribing this design over a stale copy would silently revert `0054_02`'s rename inside that
requirement. `tasks.md` therefore opens with a re-read-and-rebase step: read the requirement **as it
stands on disk at apply time** and layer this design onto it, keeping whatever directory name the tree
carries.

## 10. What is deliberately unchanged

- The six-condition skip predicate's **shape**: still six conjunctive conditions in the same order.
  Only condition 3's well-formedness list grows (six named `inputs` entries, plus a present `footprint`
  object carrying its three arrays), and condition 4 recomputes per the v2 algorithm.
- `cap-reached` never authorizes a skip; `gateState` stays reported-never-deciding; `reviewers` stays
  the load-bearing field for reviewer sufficiency; the severity-floor ranking is untouched.
- The fail-closed rule and its "the worst outcome of any bug in this check is the status quo" property.
- The atomic write-temp-then-rename protocol, `deferMarker`, the writer set, and `/ptp:review-fix`
  writing no code marker.
- `contractDigest`'s definition, its direct-hashing rationale, and the `TLDR.md` / `brainstorm.md` /
  `effort.md` exclusions.
- `HEAD` remains a non-input; `mergeBase` remains an input.

## 11. Consumer-side text

`/ptp:backlog-continue` is the only reader. Two prose sites change, and neither changes behavior:

- The **evidence** phrasing — today "verified against the working tree and this change's review
  contract as they stand at this moment" — becomes verified against **this change's recorded diff
  footprint and its review contract** as they stand at this moment, so the claim the evidence makes
  matches the claim the digest supports.
- The **ineligibility-reason** list gains `footprintDigest` as an attributable mismatch component and
  keeps naming the component that changed.

`skills/ptp-full-apply/SKILL.md:133`'s "expect that proof to survive for the last story only"
paragraph is retired: with footprint scoping, story N's marker survives story N+1's apply unless
story N+1 edits a file story N had already touched — in which case denying is correct.
