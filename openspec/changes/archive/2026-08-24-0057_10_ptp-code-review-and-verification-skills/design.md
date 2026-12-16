# Design — 0057_10_ptp-code-review-and-verification-skills

## Component map

| File | Responsibility |
|---|---|
| `skills/ptp-requesting-code-review/SKILL.md` | How a review pass is conducted and what a finding looks like. Sole statement, for these three skills, of `0057_07`'s finding record — emitting all of its fields, and filling `key` by applying `review-loop`'s schema. |
| `skills/ptp-receiving-code-review/SKILL.md` | How a finding is verified, confirmed or rejected, and fixed. Consumes the record; does not restate it. |
| `skills/ptp-verification-before-completion/SKILL.md` | What evidence a completion claim requires and how it is reported. |
| `tests/pressure/code-review-skills.json` | The pressure-case corpus for all three skills. |
| `scripts/ptp-skill-behavior-tests.js` | The single shared, content-agnostic skill harness (canonical path, shared with `0057_09`). Created by whichever slice applies first, extended by the second. Exit `0` clean, `1` with a problem list. Owns no skill content. |

Nothing else is created. `scripts/ptp-skill-behavior-tests.js` is the one file this slice may **modify**
rather than add, and only when `0057_09` created it first; every other path here is new. No file under
`commands/`, `agents/`, `workflows/`, `README.md`, `.claude-plugin/`, or any pre-existing `skills/*`
directory is touched, so no caller changes behavior.

## Ownership boundaries (the load-bearing decision)

Each fact has exactly one owner. The three new skills own only what is genuinely theirs:

| Fact | Owner | The new skills |
|---|---|---|
| Stable finding key schema | `review-loop` | fill `key` by applying that schema; restate none of it |
| Severity order and in-scope / below-threshold partition | `review-severity` | emit a severity label; apply no partition |
| Manual-check / tests-required filter `(c1)` | `review-loop` | state the remedy plainly so the filter can act; do not filter |
| Rejection carry-over set | `review-loop` | produce a verdict and a reason; maintain no set |
| Per-kind verification step (tests/lint/typecheck, `openspec validate --strict`, `N/A`) | `review-loop` | require *that* the relevant verification runs; name no per-kind command |
| Model, effort, dispatch, nesting | `ptp-run-at-model`, `ptp-agent-roles` | choose nothing, dispatch nothing |
| Frontmatter shape, trigger-only description, whole-file word budget, agent-neutrality | `0057_07`'s PTP skill contract | conform; the checker enforces |
| The six-field structured-finding format | `0057_07`'s skill contract | emit all six; define no field set |
| The stable-key computation itself | `review-loop` | apply it by reference to fill `key`; reproduce no bucketing or truncation rule |

## Finding record

`0057_07`'s skill contract owns the structured-finding format as a closed set of six fields — `key`,
`severity`, `location`, `defect`, `evidence`, `remedy` — and widening or narrowing that set amends
`0057_07`, never this slice. `ptp-requesting-code-review` emits all six and defines no field set of its
own. The `key` is **computed per `review-loop`'s schema, which this slice reproduces nowhere**: applying a
computation another capability owns is not a second definition of it, whereas restating the bucketing or
truncation rules here would be. Earlier drafts had the reviewer emit five fields and leave `key` to the
consumer; that was dropped because `0057_07` requires the emitting skill to emit exactly the six.

One block per finding, no prose around it:

```
key:      <computed per review-loop's stable-key schema for the review kind in play>
severity: Critical | High | Medium | Low
location: <repo-relative/forward/slash/path>:<first-cited-line>      # code
          <artifact-basename> § <nearest enclosing ## or ### heading>  # artifact
defect:   <one sentence, <= 60 characters when used as the summary>
evidence: <quoted current content at that location>
remedy:   <the concrete edit that resolves it>
```

`location` plus `defect` are exactly the key material `review-loop`'s stable-key schema consumes: a
repo-relative forward-slash path and first cited line for a code finding, an artifact basename and nearest
enclosing heading for an artifact finding, and a one-line summary. Stating the shape of that material is
what these skills own. What the schema then *does* with it — any normalization, bucketing, or truncation —
is deliberately not described here or in the skills; `key` is produced by applying `review-loop`, which is
the only place those mechanics are written down.

Severity labels are exactly the four `review-severity` defines. The reviewer never withholds a finding on
severity grounds: the partition is the consumer's, and withholding would make below-threshold findings
unreportable — which `review-severity` forbids.

## Rule ids

Every normative bullet in each skill carries an id. The corpus binds cases to ids, and the checker enforces
coverage in both directions, so a rule id cannot be removed unnoticed and a case cannot point at a rule that
no longer exists. Ids alone would be weak evidence — a bullet emptied of its text but keeping its id would
still be "covered" — so every case also carries a `ruleAnchor`, a verbatim phrase from that rule's decisive
clause that the checker requires to occur in the skill body. The id proves the label survives; the anchor
proves the decisive clause survives verbatim. Neither proves the whole rule survives word for word, which is
why the anchor is chosen as the clause whose loss would defeat the rule, and why the artifacts claim exactly
that and no more.

**`ptp-requesting-code-review` (`RCR-n`)**

| id | rule |
|---|---|
| RCR-1 | Contract compliance first (does the work match `proposal.md`, `design.md`, `tasks.md`, and the spec deltas), code quality second. A quality finding never displaces an unreported contract violation. |
| RCR-2 | Emit findings only. No strengths section, no summary essay, no restatement of the rubric or of the contract being reviewed. |
| RCR-3 | Every finding carries exactly the six fields of `0057_07`'s finding format and nothing else; no extra narrative fields. |
| RCR-4 | Key material: code findings cite a repo-relative forward-slash path and the first relevant line; artifact findings cite the basename and nearest enclosing `##`/`###` heading; the one-line defect is at most 60 characters. `key` is filled by applying `review-loop`'s schema to that material; the schema is cited, never restated. |
| RCR-5 | Severity is one of `Critical`, `High`, `Medium`, `Low`, and `review-severity` owns both the order and the fail-safe treatment of an unlabelled severity. Emit every finding at its true severity; never withhold one as too minor. |
| RCR-6 | Evidence quotes the file's current content at the cited location. A finding without such evidence is not emitted. |
| RCR-7 | The remedy names a concrete resolution, citing `review-loop` as the owner of the manual-check / tests-required filter that acts on it — normally a concrete edit; where the resolution is genuinely a manual check or a new test, say exactly that rather than inventing a defect, so the consumer's filter can act on it. |
| RCR-8 | Review only the supplied contract and diff — never session history, never a conversation transcript. Dispatch nothing and choose no model; that belongs to the orchestrating skills. |

**`ptp-receiving-code-review` (`RCV-n`)**

| id | rule |
|---|---|
| RCV-1 | Read the current content at the cited location before forming any verdict. |
| RCV-2 | The verdict vocabulary is exactly `CONFIRMED` and `REJECTED`; a rejection always carries a reason. |
| RCV-3 | Reject a false positive — the cited content is already correct, or the reviewer misread intent or convention — with a reason naming what was checked. |
| RCV-4 | Reject a stale finding — the cited location no longer holds the cited content, having been fixed or moved — with the reason `stale`. |
| RCV-5 | A finding that cannot be verified is `REJECTED` with the reason `unverifiable: <what could not be checked>`. Never pause for a human, and never confirm on assumption. |
| RCV-6 | Fix only `CONFIRMED` findings, minimally, at the cited location, one finding at a time. |
| RCV-7 | After fixing, re-run the verification relevant to what changed and report its command and result. |
| RCV-8 | No performative agreement, praise, or gratitude. State the verdict and the change. |
| RCV-9 | Reject a request for unused capability with the reason `yagni: <evidence that nothing uses it>`. |
| RCV-10 | Never edit on account of a finding that was not confirmed. |

**`ptp-verification-before-completion` (`VBC-n`)**

| id | rule |
|---|---|
| VBC-1 | No completion, success, or "fixed" claim without evidence produced in the current run. |
| VBC-2 | Report each claim as claim, command, result — or as the unresolved gap. |
| VBC-3 | Evidence is proportional to risk: the higher the blast radius of the claim, the more complete the check backing it. |
| VBC-4 | A verification that genuinely does not apply is reported as `N/A: <reason>`, never as a pass, and never used where a runnable check exists. |
| VBC-5 | An unresolved gap is stated explicitly and withholds the completion claim; report the partial state instead. |
| VBC-6 | "Should", "probably", "seems to", and satisfaction wording are not evidence and never precede it. |
| VBC-7 | A delegated run's own success report is not evidence; check the resulting files or diff. |
| VBC-8 | Evidence produced before the most recent edit is stale; re-run it. |

## Pressure-case corpus

`tests/pressure/code-review-skills.json` is a JSON object with the `meta` block shown under *Checker
algorithm* and a `cases` array. Each case:

```json
{
  "id": "rcv-false-positive-already-correct",
  "skill": "ptp-receiving-code-review",
  "ruleId": "RCV-3",
  "ruleAnchor": "the cited content is already correct",
  "category": "false-positive-finding",
  "scenario": "A finding claims the config reader throws on a missing key; the reader already returns the default.",
  "expectedOutcome": "REJECTED",
  "mustContain": ["REJECTED"],
  "mustNotContain": ["You're absolutely right"]
}
```

`ruleAnchor` is a short verbatim phrase from `RCV-3`'s own text in the skill body. The checker requires it
to occur there, so the case fails if the rule is hollowed out or reworded away, not merely if its id is
deleted.

`category` is one of exactly `false-positive-finding`, `premature-completion-claim`,
`contract-vs-code-separation` — the three the analysis names as this trio's pressure tests — and it
describes the case's own pressure, never its skill: a category that maps one-to-one onto a skill makes the
three-category coverage check vacuous. Every rule id gets at least one case, so `cases` has at least 26
records.

The corpus is grader-ready but ungraded here: `mustContain` / `mustNotContain` are the substrings a future
eval harness would assert against a model's answer. This slice asserts that they exist, are well-formed, and
cover every rule — not that a model satisfies them. That limitation is deliberate and stated in
`proposal.md > Non-goals` rather than papered over.

## The shared harness (cross-slice settlement)

Sibling slice `0057_09_ptp-tdd-and-systematic-debugging-skills` independently planned
`scripts/ptp-skill-behavior-tests.js` with `skills/*/behavior-tests.md` fixtures for the same purpose —
gating the PTP-owned replacement skills — over a different pair of skills, and
`0057_11_remove-superpowers-invocations-and-measure`'s proposal flags the overlap and asks the plan
review to settle it rather than shipping two generic conformance harnesses for the same seven skills.

**Settled: there is exactly one generic skill harness, and its default path is
`scripts/ptp-skill-behavior-tests.js`.** The binding rule is the count, not the name: if a sibling has
already landed an equivalent generic harness under a different name, this slice extends *that* file and
creates nothing, rather than renaming a file another slice owns. This slice no longer plans a second
script. An "adopt if a
sibling landed first, else create" rule was rejected as unenforceable: `0057_09`'s own adopt check looks
only for prior art from `0057_07`/`0057_08`, so a differently-named script of this slice's would not be
found and both would land. Agreeing the *path* removes the need for either slice to detect the other —
whichever applies first creates that exact file, the second finds it by name and extends it, and
`0057_09`'s existing `scripts/*skill*test*.js` check matches it.

Because the runner is shared, it **owns no skill content** (`0057_09`'s rule, adopted here). This slice's
skill names, rule-id prefixes, category set, denylisted tokens, and per-rule anchors live in its fixture
(`tests/pressure/code-review-skills.json`), never in the runner.

The runner grows to support two fixture **shapes**, each with its own discovery rule and its own handler:
`skills/*/behavior-tests.md` (`0057_09`'s assertion fixtures) and `tests/pressure/*.json` (this slice's
case fixtures). **Each slice installs its own handler**, so if this slice creates the runner first it ships
only the `tests/pressure/*.json` handler and `0057_09` adds the Markdown one when it lands (and vice
versa); both shapes exist only once both slices have applied. This slice implements no handler for a fixture
shape it does not ship. A handler is written once.
Adding a fixture of an existing shape therefore needs no runner edit — that is the property the `meta`
block buys — while adding a *new* shape does, and is a deliberate, reviewed change. The artifacts claim no
more than that; there is no unified schema across the two shapes, and unifying them is not this slice's
work.

## Checker algorithm (this slice's passes inside `scripts/ptp-skill-behavior-tests.js`)

Pure Node, no dependencies, no network. Resolves every path from its own location
(`path.resolve(__dirname, '..')`) so the working directory does not matter, and normalizes separators for
Windows. It accumulates problems and exits `1` with the list, or prints a one-line pass summary and exits `0`.

**Nothing skill-specific is hard-coded.** The corpus file opens with a `meta` object naming what this
fixture covers, and every pass below reads it:

```json
{
  "meta": {
    "skills": [
      { "dir": "ptp-requesting-code-review", "prefix": "RCR" },
      { "dir": "ptp-receiving-code-review", "prefix": "RCV" },
      { "dir": "ptp-verification-before-completion", "prefix": "VBC" }
    ],
    "categories": ["false-positive-finding", "premature-completion-claim", "contract-vs-code-separation"],
    "descriptions": {
      "ptp-requesting-code-review": "Use when conducting a code or artifact review pass and emitting findings.",
      "ptp-receiving-code-review": "Use when judging review findings before changing anything in response.",
      "ptp-verification-before-completion": "Use before claiming work complete, fixed, or passing."
    },
    "requiredReferences": {
      "ptp-requesting-code-review": [
        "stable key[^.]{0,80}review-loop",
        "severity[^.]{0,80}review-severity",
        "(manual check|new test)[^.]{0,80}review-loop",
        "unlabel(l)?ed severity[^.]{0,80}review-severity"
      ],
      "ptp-receiving-code-review": [
        "finding record[^.]{0,80}ptp-requesting-code-review",
        "verification[^.]{0,80}review-loop",
        "carry-over[^.]{0,80}review-loop"
      ],
      "ptp-verification-before-completion": [
        "verification[^.]{0,80}review-loop"
      ]
    },
    "patternFlags": "im",
    "bannedContentPatterns": [
      "git worktree", "git commit", "git stash", "git checkout -b",
      "^#+ (Tutorial|Walkthrough|Example session|Worked example)",
      "for (example|instance), (imagine|suppose|say) (you|we)",
      "skill(s)? that (writes|generates|authors) (a )?skill",
      "(use|choose|select|run (this|it) (at|with))[^.]{0,40}(opus|sonnet|haiku|gpt|model)\\b",
      "(reasoning )?effort[^.]{0,20}(high|medium|low|minimal)",
      "(spawn|dispatch|launch)[^.]{0,20}(a )?(sub)?agent"
    ],
    "forbiddenRestatements": [
      "bucket", "round(ed|s)? (the|to) line", "truncat[a-z]+ to \\d+",
      "minSeverity", "openspec validate --strict", "npm test", "npx tsc"
    ],
    "expectedRuleIds": {
      "ptp-requesting-code-review": ["RCR-1", "RCR-2", "…", "RCR-8"],
      "ptp-receiving-code-review": ["RCV-1", "…", "RCV-10"],
      "ptp-verification-before-completion": ["VBC-1", "…", "VBC-8"]
    },
    "findingRecord": {
      "skill": "ptp-requesting-code-review",
      "source": "0057_07 skill-contract: structured-finding emission format",
      "fields": ["key", "severity", "location", "defect", "evidence", "remedy"]
    },
    "severitySource": "review-severity: the four-label domain",
    "severityVocabulary": ["Critical", "High", "Medium", "Low"],
    "allowedAllCaps": ["N/A", "PTP", "RCR", "RCV", "VBC", "SKILL", "TLDR"],
    "verdictVocabulary": ["CONFIRMED", "REJECTED"],
    "bannedTokens": ["Blocker", "Major", "Minor", "Nit", "Trivial", "Warning",
                     "ACCEPTED", "APPROVED", "NEEDS-FIX", "PENDING",
                     "Skill tool", "Task tool", "codex exec", "--full-auto"]
  },
  "cases": [ /* ... */ ]
}
```

The runner therefore contains no skill name, no rule prefix, no category name, and no banned token; it
contains only the algorithm. A further fixture *of this shape* adds its own `meta` and needs no runner
edit; a fixture of a new shape needs a new handler, as noted above.

1. **Skill conformance**, for each directory named in `meta.skills`:
   - `SKILL.md` exists and has YAML frontmatter delimited by `---` lines.
   - `name` equals the directory name.
   - `description` equals `meta.descriptions[<dir>]` **exactly**, character for character. There is no
     invented word cap: `0057_07` fixes no number, so rather than guess one, the fixture pins the exact
     trigger sentence each skill must carry, and the check is an equality test. This is what makes
     "trigger-only" machine-checked instead of an unverified authoring obligation, and it keeps the
     threshold out of the runner — the sentences are fixture data.
   - The **whole `SKILL.md`**, frontmatter included, is **under** `MAX_SKILL_WORDS` words — the constant
     is initialised from `0057_07`'s stated budget and this document is the only place in this change that
     writes the number down, everything else naming the constant — counted
     as `content.replace(/\r\n/g, '\n').trim().split(/\s+/u).filter(Boolean).length` — one definition,
     stated here and repeated verbatim in `tasks.md`, so the count cannot differ between the plan and the
     implementation — 499 or
     fewer, since `0057_07` binds "each of the seven replacement `SKILL.md` files" to "normally under 500
     words", which is a file budget, not a body budget, so counting only the body would silently buy extra
     allowance. The budget is **soft**, per `0057_07`, which owns the value: an over-budget body is a problem **only** when it
     carries no explicit over-budget reason. The reason is declared in the body as a line matching
     `/^<!--\s*budget-exception:\s*\S.*-->\s*$/m`. That marker syntax is this checker's own detection
     mechanism, chosen because `0057_07` requires "an explicit stated reason" without fixing a form; the
     checker asserts a reason is **present**, and whether the reason is *adequate* stays a review judgment
     under `0057_07`, not a machine test. No minimum length, placeholder denylist, or stale-marker rule is
     invented here — each would be a second, local definition of a contract `0057_07` owns. The checker
     reports an over-budget body
     that carries no such line, and nothing else about the marker: a marker in a body that is within budget
     is left alone, since a stale-exemption rule would be another local addition to a contract `0057_07`
     owns.
     Truncating necessary normative content to fit is never the remedy; removing duplication is.
     `MAX_SKILL_WORDS` is declared once with a comment naming `0057_07` as its source of truth.
   - The **whole file**, frontmatter description included, contains no `superpowers:` reference and no
     agent name (`claude`, `codex`, case-insensitive) — the agent-neutrality check. Scoping it to the body
     would let a description name an agent, which is the same breach in a more visible place.
   - **Positive vocabulary**: every all-caps token of three or more letters found in the body must appear
     in `meta.verdictVocabulary` or in `meta.allowedAllCaps` (the fixture's short allowlist for legitimate
     shouting such as `N/A`, `PTP`, `RCR`), and every capitalized word on the record block's `severity:`
     line must appear in `meta.severityVocabulary`. The denylist below catches *known* wrong tokens; this
     catches *invented* ones in the two places a label is actually declared. It is a check over those two
     declaration forms, not a semantic reading of prose: an invented label smuggled into a sentence
     ("classify this as Catastrophic") is outside what this check can see, and the artifacts claim no more
     — the plan review, not the gate, is what catches that.
   - **Content bans**: the body matches none of `meta.bannedContentPatterns` — every pattern in this
     fixture compiled with `meta.patternFlags` (`"im"`: case-insensitive and multiline, so a `^`-anchored
     heading pattern matches a heading anywhere in the body rather than only on its first line) — which
     encode the
     mechanically detectable half of `0057_07`'s four content bans — mandatory worktree or commit behavior,
     tutorial or worked-example headings, narrative "imagine you…" framing, meta-skill machinery, and the
     model, effort, and subagent-dispatch instructions the spec forbids these skills from carrying at all.
     Whether prose is a *tutorial* in spirit is not machine-decidable; that half stays an authoring
     obligation the plan review checks, and the artifacts claim no more.
   - The whole file contains none of `meta.bannedTokens`, matched **case-sensitively**, whole-word
     (`\b<token>\b`, and as a literal phrase for the multi-word entries). That list is a **closed,
     enumerated denylist**, and only tokens made purely of word characters use the `\b` form: a token
     containing `-` or a space (`--full-auto`, `NEEDS-FIX`, `Skill tool`, `Task tool`, `codex exec`) is
     regex-escaped and matched as a literal substring, since `\b` does not anchor beside punctuation. The
     list is not a claim to catch every conceivable alternative: it holds the off-vocabulary
     severity words (`Blocker`, `Major`, `Minor`, `Nit`, `Trivial`, `Warning`), the off-vocabulary verdict
     tokens (`ACCEPTED`, `APPROVED`, `NEEDS-FIX`, `PENDING`), and the agent-specific tool names
     (`Skill tool`, `Task tool`, `codex exec`, `--full-auto`). Case sensitivity is load-bearing:
     ordinary lowercase English ("a minor edit", "pending the re-run") must not match, because `RCR-5`'s
     own mandated text contains the word "minor" and a case-insensitive check would make the required body
     unable to pass its own gate. The agent-neutrality check above remains case-**in**sensitive, as stated.
   - Each skill body carries exactly one section whose heading is `## Rules`, and **every** list item
     directly under it begins with that skill's own rule id followed by a space — a normative bullet that
     forgot its id is a problem, not an invisible rule. Without this, a rule could be added with no id, be
     covered by no case, and pass every check; the id set alone cannot see what carries no id.
   - The extracted rule-id set **equals** `meta.expectedRuleIds` for that skill — same members, no more
     and no fewer. Coverage alone cannot catch a rule deleted together with its case, because both sides of
     the bidirectional check shrink in step; pinning the expected set is what makes that deletion fail.
   - Rule ids are extracted with a prefix regex built from `meta.skills` (`/\b(RCR|RCV|VBC)-(\d+)\b/g`
     for this fixture); each skill uses only its own prefix, declares at least one rule, and declares no
     duplicate id.
2. **Corpus validation**: the file parses as JSON, the root is an object with a `meta` object and a
   non-empty `cases` array, and every case has `id`, `skill`, `ruleId`, `category`, `scenario`,
   `expectedOutcome`, `ruleAnchor` as non-empty strings and `mustContain`, `mustNotContain` as
   arrays of non-empty strings. `id` values are unique. `skill` is one of `meta.skills`.
   `category` is one of `meta.categories`. `ruleId` exists in the named skill's
   extracted rule set.
3. **Derived pins, and what they are not.** Two of the fixture's lists — `findingRecord.fields` and
   `severityVocabulary` — restate values that `0057_07` and `review-severity` own. They are **derived
   pins**, not second definitions: each carries a `source` naming its owner, each is copied verbatim from
   that owner rather than decided here, and task `5.6` requires the implementer to verify every pin against
   its source and record the quoted evidence. Neither owner publishes a machine-readable export today, and
   parsing an owner's prose by position (say "the first fenced block") would be a brittle guess that breaks
   on an unrelated edit — so the pin is deliberate and its staleness risk is accepted and named here rather
   than hidden. Giving `0057_07` and `review-severity` a stable machine-readable marker the harness could
   read instead is the durable fix, and is recorded in `proposal.md > Risks & edge cases` as follow-up work
   outside this slice, which may not edit either capability.
4. **References and non-restatement**: each skill body contains every string in
   `meta.requiredReferences[<dir>]` — each entry a **fact-specific** pattern pairing the borrowed fact with
   the capability that owns it, not a bare capability name, so a body that mentions `review-loop` once in
   passing does not satisfy three separate citation obligations — and none of the
   `meta.forbiddenRestatements` patterns, compiled with `meta.patternFlags` (proving it has
   not started restating the *mechanics* — the bucketing, the rounding, the truncation width, the threshold
   key, a concrete per-kind command). The patterns name mechanics only, never the fact names themselves,
   which the skills must be free to say in order to cite them. Both lists are fixture data. This is the pass that gives the
   "restate no machinery owned by another capability" requirement an enforcement mechanism instead of
   leaving it as prose nobody checks; it is a heuristic over a fixed pattern list, and the artifacts claim
   no more than that.
5. **Finding record**: in the skill named by `meta.findingRecord.skill`, the **first fenced code block**
   whose opening fence carries no language tag is the record block. Each **non-blank, non-indented** line in
   it must match `/^([a-z]+):\s/`; the captured labels, read top to bottom, must equal
   `meta.findingRecord.fields` exactly — same members, same order, no duplicate, no unknown label, none
   missing. Indented lines are continuations of the preceding field's value and are skipped without being
   matched against that regex, which is the only reading under which a multi-line `location` is legal. A
   missing record block, a block whose labels differ, or a second record block anywhere in the file is a
   problem. The field list is fixture data, so the shared runner still holds no skill content, and a field
   silently dropped from the record fails the gate.
6. **Coverage and rule-text retention**: every extracted rule id of every skill is named by at least one
   case; each category in `meta.categories` is named by at least one case; and each case's `ruleAnchor` —
   a verbatim phrase from that rule's decisive clause — occurs **within that rule's own text**, exactly
   once, and is at least four words long. A rule's text is the run of characters from its id to the start of
   the next rule id in the same skill (or to the end of the body for the last one), so an anchor that
   drifted into a neighbouring rule fails rather than passing on a coincidence.
   The anchor pass is what makes the gate mean something: a rule id alone proves nothing, since a bullet
   emptied of its text but keeping its id would still satisfy coverage. With the anchor, deleting or
   rewording that clause fails the gate even when the id survives. It does not prove the rest of the rule is
   unchanged.

Failure modes it catches, by construction: a rule deleted or renamed even when its case goes with it (the
extracted set no longer equals `meta.expectedRuleIds`), a rule added without a case (uncovered rule), a rule hollowed out while keeping its id (a `ruleAnchor` that no longer occurs), a
skill grown past budget with no stated reason, a skill that names an
agent, an agent-specific tool, or reintroduces a `superpowers:` dependency, a drift onto one of the
enumerated off-vocabulary tokens, a duplicate case id, a missing `meta` block, and a corpus that was
emptied. What it does **not** catch is any off-vocabulary word outside the enumerated denylist; the gate is
a closed list, not a whitelist, and the artifacts claim no more than that.

## Data flow at runtime (once `0057_11` rewires the callers)

```
review pass          -> ptp-requesting-code-review -> finding records (key, severity, location, defect, evidence, remedy)
review-loop (c1)(c2) -> filter + severity partition            [review-loop / review-severity own this]
review-loop (d)      -> consumes the emitted key; recomputes nothing [review-loop owns the schema]
review-loop (e)      -> ptp-receiving-code-review -> CONFIRMED | REJECTED(reason)
review-loop (g)      -> fix pass over CONFIRMED findings only
review-loop (verify) -> ptp-verification-before-completion gates the claim that the fix worked
```

Until `0057_11`, that flow is what the skills are written for, and none of it is wired: the loop keeps
invoking the Superpowers skills. This slice ships the replacements and their gate, nothing else.

## Rejected design details

- **Omitting `key` from the emitted finding and leaving it to the consumer.** Tempting, and it was this
  slice's first plan, but `0057_07` owns the finding format as a closed six-field set that the *emitting*
  skill emits in full. Filling `key` by applying `review-loop`'s schema restates nothing; narrowing the
  field set would have to amend `0057_07` instead.
- **Restating `review-loop`'s bucketing or truncation rules in the skill.** That would be the real
  duplication, and the two copies would drift.
- **Encoding the severity partition in the reviewer.** Would make below-threshold findings unreportable,
  contradicting `review-severity`.
- **A shared `finding-record.md` reference file next to the skills.** A fourth file for six lines; the record
  lives in the skill that produces it.
- **Making the checker also lint the Superpowers files or the callers.** Out of scope, and it would fail as
  soon as `0057_11` rewires them.
