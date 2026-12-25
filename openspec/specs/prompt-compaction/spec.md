# prompt-compaction Specification

## Purpose
TBD - created by archiving change 0057_06_prompt-and-codex-payload-compaction. Update Purpose after archive.

## Requirements

### Requirement: Every frontmatter description is a short routing sentence

Every `commands/*.md`, `skills/*/SKILL.md`, and `agents/*.md` file SHALL carry a frontmatter
`description` of **10–25 words** that states what the surface does and when to route to it, and SHALL
NOT restate the surface's rules, steps, terminal states, or contract. The `skills/*/SKILL.md`
description inventory SHALL total **at most 830 words**; the `commands/*.md` description inventory
SHALL total **at most 900 words**. A surface whose disambiguating routing signal genuinely cannot fit
in 25 words SHALL be listed in the budget checker's exemption allowlist together with a one-line
reason, and SHALL NOT simply exceed the budget unlisted. Every allowlist entry SHALL name the file,
the single rule it exempts, and the reason, and SHALL suppress only that rule for that file. Only the
25-word ceiling SHALL be exemptible: the presence of a `description`, its routing-sentence form, and
its 10-word floor SHALL NOT be waived by any allowlist entry.

Word count is measured over whitespace-separated tokens of the `description` value, after joining a
multi-line or block-scalar value and stripping surrounding quotes. A file with frontmatter but no
`description` key is a violation.

The routing-sentence form is enforced by mechanical markers rather than by judgement: the value SHALL contain
at most one sentence-terminating `.`, `?` or `!`, and only as its final character; SHALL contain no
list marker (a line beginning `-`, `*`, or `<digit>.`), no fenced or indented code block, and no
`SHALL` or `MUST`; and SHALL contain no token matching `[A-Z]{3,}` outside the fixed allowlist
`PTP, TLDR, CLI, API, JSON, MCP, TDD, README` — which is what excludes terminal-state literals
such as `DONE` or `ITERATION CAP REACHED`. These markers are what the budget checker rejects; a description that clears
them but still reads poorly is a review concern, not a checker concern.

#### Scenario: a skill description is rewritten to a routing sentence

- **WHEN** `skills/ptp-backlog/SKILL.md` is loaded for routing
- **THEN** its `description` is between 10 and 25 words, names what the skill owns and when to reach
  for it, and contains none of the schema, transition-table, or validator detail that its body owns

#### Scenario: the description inventories are within budget

- **WHEN** the `description` values of all `skills/*/SKILL.md` and all `commands/*.md` are summed
- **THEN** the skill total is at most 830 words and the command total is at most 900 words

#### Scenario: an over-budget description must be allowlisted, not silently kept

- **WHEN** a surface's routing signal cannot be expressed in 25 words
- **THEN** that file appears in the budget checker's exemption allowlist with a one-line reason, and
  the checker still exits non-zero for any over-budget file that is not listed there

### Requirement: An ordinary command file is a thin front door

A command is **ordinary** when an owning skill exists for it. An ordinary `commands/*.md` file SHALL
contain at most **300 words** of body (the text after the closing frontmatter delimiter) and SHALL
consist only of: the command-specific arguments it parses, the invocation of exactly **one** owning
skill, and a terminal report of the change id, the resulting state, any failures, and the next command.
That content SHALL be carried in exactly three top-level sections, in order — `## Arguments`,
`## Owner`, `## Report` — with no other top-level heading, so the "only" is enforceable by shape.
It SHALL NOT enumerate deterministically-derivable created files, restate a rubric, or restate a
hard-rule list owned by another file.

A command's owner is resolved either by the conventional `skills/ptp-<name>/` directory or by an
explicit mapping; an explicit mapping SHALL be valid only when the owning `SKILL.md` carries the
canonical declaration `Owns command: /ptp:<name>`, so ownership is confirmed from the owner's side
rather than asserted by the map alone. Exactly one skill SHALL declare any given command, and a command
that some skill declares SHALL NOT be treated as an owner command.

A command with no owning skill is an **owner command**: it maps to itself, is exempt from the 300-word
body budget,
SHALL be listed in the budget checker's exemption allowlist with a reason, and remains bound by the
single-owner requirement below. An `ordinary-command-body` exemption SHALL be accepted only for a
command whose resolved owner is itself; the checker SHALL reject such an entry for any command that has
an owning skill.

#### Scenario: an ordinary command delegates instead of restating

- **WHEN** `commands/status.md` is rendered
- **THEN** its body is at most 300 words, it names exactly one owning skill, and it reports change id,
  state, failures, and next command rather than narrating the work or listing every created file

#### Scenario: an owner command is exempt but still single-owner

- **WHEN** a command such as `commands/effort.md` has no owning skill
- **THEN** it appears in the exemption allowlist with a reason, is not failed for exceeding 300 words,
  and still contains no rubric or hard-rule list that another file owns

### Requirement: Each policy has exactly one owner and is indexed

Each of the seven policies this capability governs SHALL have exactly one owning file — the file that
carries it as a section — and its
name SHALL be spelled identically in the index and in the owner's section heading. The single-owner
guarantee this requirement imposes is **mechanical**, and it has two mechanisms of different lifetimes:
**heading uniqueness** is the durable one, re-checked by the budget checker on every run, and it is
what keeps a policy single-owner going forward; the **owner-derived signature scan** is a one-time
sweep performed when this change applies, to delete the restatements that exist today. The requirement
reaches exactly as far as those two do, and claims no elimination of restatements neither can see. Those seven are a
closed list — the model/effort rubric, review severity behavior, branch safety, model dispatch,
terminal states, Codex mode resolution, and selector grammar — so the index is complete when and only
when all seven appear in it. For each of those seven, no other file SHALL carry the policy's section
heading — a durable condition the checker re-evaluates on every run — and, at the point this change
applies, no other file SHALL carry any of the owner-derived signature phrases derived for it by the
recorded selection rule; each such copy SHALL be replaced
by a reference to the owner by path. Because the signature set is derived from the owner rather than
stored, it is reproducible on demand from the owner file and needs no durable registry; what the
checker enforces thereafter is heading uniqueness. A paraphrase that carries neither the heading nor a derived
signature phrase is outside this requirement's mechanical reach and is left to a follow-up. The `ptp`
skill SHALL carry a **policy → owning file** index listing each such policy once, and the indexed owner
SHALL be the only file that carries that policy as a section — no other file under `commands/`,
`skills/` or `agents/` SHALL carry that section heading.

#### Scenario: a duplicated rubric is deleted rather than summarized

- **WHEN** a rubric that `commands/effort.md` owns is found copied into another command file
- **THEN** the copy is deleted and replaced by a reference to the owner, and the owner's text is left
  unchanged

#### Scenario: the policy index resolves each policy to one owner

- **WHEN** the policy index in `skills/ptp/SKILL.md` is checked entry by entry
- **THEN** each indexed policy names exactly one owning file, that file carries the policy as a
  section, and no other file under `commands/`, `skills/` or `agents/` carries the same section heading

### Requirement: The ptp umbrella skill is a router

`skills/ptp/SKILL.md` SHALL be a router of at most **600 words** of body, carrying a command → owning
file table and the policy → owning file index, and SHALL NOT restate the behavior, steps, variants, or
terminal states of any command or review variant.

#### Scenario: the umbrella skill routes rather than restates

- **WHEN** `skills/ptp/SKILL.md` is loaded
- **THEN** its body is at most 600 words, it contains the two index tables, and it describes no
  command's steps, variants, or terminal states

### Requirement: No SKILL.md is a ten-thousand-word entry point

No `skills/*/SKILL.md` body SHALL exceed **10,000 words**. A skill whose contract is larger SHALL be
sectioned: operation-scoped sections are moved into `skills/<name>/references/<section>.md`
files, and `SKILL.md` retains the contract summary plus a section index naming each reference file and
the trigger that loads it. Outside a split by kind, the move SHALL NOT reword any normative sentence: every top-level
heading of the pre-split file SHALL appear in exactly one of `SKILL.md` or its reference files, every
moved section body SHALL be byte-identical to its pre-split counterpart apart from the leading loader
line, and every **retained** section body SHALL stay byte-identical, new text being only the index and loader lines. Any
`path:line` citation in an **active** surface — `commands/`, `skills/`, `agents/`, `scripts/`,
`workflows/`, or `README.md` — that pointed into moved text SHALL be re-pointed at its new location;
archived changes and historical analyses SHALL be left as they are.

#### Scenario: an oversized skill is sectioned without behavior change

- **WHEN** a skill whose `SKILL.md` exceeded 10,000 words is sectioned other than by kind
- **THEN** its `SKILL.md` body is at most 10,000 words, each moved section exists byte-for-byte under
  `skills/<name>/references/`, each retained section is byte-for-byte unchanged in `SKILL.md`, every
  top-level heading of the pre-split file appears in exactly one of those files, and no normative
  sentence has been reworded

#### Scenario: a narrow action loads only the section it needs

- **WHEN** an agent routes to a sectioned skill for one narrow operation
- **THEN** `SKILL.md` names the single reference file that carries that operation and its trigger, so
  the other sections are not part of the entry-point load

#### Scenario: citations into moved text are re-pointed

- **WHEN** a `skills/<name>/SKILL.md:<line>` citation in an active surface pointed at text that
  the split moved
- **THEN** that citation now names the reference file that carries the text

### Requirement: Agent prompts are task-specific

`agents/ptp-apply.md` and `agents/ptp-review.md` SHALL each contain at most **1,500 words** and SHALL
carry only what the spawned agent needs for its own task: resolved change ids, resolved settings,
concise artifact paths, its own return contract, and — for
the review agent — the diff scope and the review contract by reference. They SHALL NOT restate the review-loop, fix-target, or model-dispatch contracts, nor carry
orchestration history from the spawning workflow. Each prompt SHALL use a closed section set —
`agents/ptp-apply.md`: `## Inputs`, `## Task`, `## Return`; `agents/ptp-review.md`: `## Inputs`,
`## Scope`, `## Task`, `## Return` — with no other top-level heading, so a restatement cannot enter as
a section of its own. The closed section set bounds the prompt's shape; what bounds its **content** is
the 1,500-word ceiling together with the owner-derived signature scan of the *Each policy has exactly
one owner* requirement, which covers `agents/` alongside `commands/` and `skills/` and reaches exactly
as far as that requirement states.

#### Scenario: the review agent references the contract instead of restating it

- **WHEN** `agents/ptp-review.md` is rendered for a spawned review agent
- **THEN** it is at most 1,500 words, names the diff scope and the resolved settings it was given, and
  references `ptp-review-loop` for the loop and fix-target contracts and `ptp-run-at-model` for the
  model-dispatch contract — each policy's own owner — instead of restating them

#### Scenario: the apply agent receives resolved inputs, not history

- **WHEN** `agents/ptp-apply.md` is rendered for a spawned apply agent
- **THEN** it is at most 1,500 words and carries the resolved change id, effort level, and artifact paths
  it was given, with no narration of how the orchestrator arrived at them

### Requirement: A checked-in budget checker enforces the prompt-surface budgets

The repository SHALL provide `scripts/check-prompt-budgets.js`, runnable as `node
scripts/check-prompt-budgets.js` from the repository root with no dependency installation, which
evaluates every budget in this capability — per-description 10–25 words, the two description-inventory
totals, the ordinary-command body budget and section schema, the owner-side validation of every
explicit command → owner mapping, the `skills/ptp/SKILL.md` router budget, the 10,000-word `SKILL.md`
ceiling, the agent-prompt ceiling and section schema, and the policy-index single-owner check — and SHALL exit
**0** when every budget holds and **non-zero** when any is violated, printing one line per violation
naming the file, the budget, and the measured value. The script SHALL carry its exemption allowlist
inline, each entry with a reason, and SHALL be stored with LF line endings.

The script SHALL additionally provide three modes: `--self-test`, which runs its built-in in-memory
fixtures covering each violation class and each malformed-input case, prints the fixture pass count,
and exits 0 only when every fixture asserts as expected; `--list-exempt`, which prints every
allowlisted file with its reason and exits 0; and `--list-ordinary`, which prints every command it
classified as ordinary together with the owner it resolved, and exits 0 — the classification being
otherwise unobservable, since a compliant ordinary command emits no violation line.

#### Scenario: the self-test, exemption-listing, and classification-listing modes are available

- **WHEN** `node scripts/check-prompt-budgets.js --self-test`, `node
  scripts/check-prompt-budgets.js --list-exempt`, and `node scripts/check-prompt-budgets.js
  --list-ordinary` are run
- **THEN** the first exits 0 and prints the fixture pass count, the second prints every exempt file
  with a non-empty reason, and the third prints every ordinary command with its resolved owner

#### Scenario: the checker passes on a compliant tree

- **WHEN** `node scripts/check-prompt-budgets.js` runs on a tree where every budget holds
- **THEN** it exits 0

#### Scenario: the checker reports each violation class

- **WHEN** any one of a 30-word description, a 400-word ordinary command body, an 11,000-word
  `SKILL.md`, or a 2,000-word agent file is present
- **THEN** the checker exits non-zero and prints a line naming that file, the budget it broke, and the
  measured value

#### Scenario: the checker tolerates malformed input rather than crashing

- **WHEN** the checker encounters a file with no frontmatter, a description written as a quoted block
  scalar, a skill directory with no `references/` folder, or a `ptp` router that carries no command
  table or no policy index yet
- **THEN** it completes its run, treating a missing `description` and a missing policy index as
  violations, classifying commands by the `skills/ptp-<name>/` directory test alone when the router
  command table is absent, treating the other cases as well-formed input, and does not throw

### Requirement: The closed-book Codex payload carries only the review kind's required set

Every closed-book Codex review prompt SHALL be composed from a required-artifact set fixed per review
kind, plus the source excerpts the artifacts actually cite:

- `artifact`: `proposal.md`, `design.md` when present, `tasks.md`, `specs/**/spec.md`, and the
  authoritative validate and `ptp-check.js` output;
- `code`: the contract artifacts (`proposal.md`, `design.md` when present, `tasks.md`, and
  `specs/**/spec.md`), the merge-base diff, the validate result, and test results;
- `brainstorm`: `brainstorm.md`, with no validate result;
- `prompt`: the current passed text and its request context.

`TLDR.md` and `effort.md` SHALL NOT be inlined for any kind. `brainstorm.md` SHALL be inlined for kind
`artifact` only when an open finding disputes the source of a decision, and then only for the iteration
carrying that finding; for that iteration it forms part of the kind's **effective** required set, so
carrying it is required rather than prohibited.

An uncommitted-working-tree review is a `code` review over its own scope: it SHALL inline the
staged + unstaged + untracked working-tree contents rather than a merge-base diff, SHALL inline the
contract artifacts only when a change selector was supplied, SHALL carry no `openspec validate` result
(there may be no change folder to validate), and SHALL remain runnable with no change
folder at all.

#### Scenario: an artifact review omits TLDR and effort

- **WHEN** the closed-book prompt for a `kind=artifact` review is assembled
- **THEN** it inlines the proposal, the design when present, the tasks, the spec deltas, the
  authoritative check output, and the cited source excerpts, and inlines neither `TLDR.md` nor
  `effort.md`

#### Scenario: a brainstorm review carries the brainstorm and no validate result

- **WHEN** the closed-book prompt for a `kind=brainstorm` review is assembled
- **THEN** it inlines `brainstorm.md` and the cited source excerpts only, and carries no
  `openspec validate` result

#### Scenario: a disputed decision source pulls the brainstorm in for one iteration

- **WHEN** an open `kind=artifact` finding disputes where a decision came from
- **THEN** `brainstorm.md` is inlined for that iteration's prompt, and is absent again once that
  finding is resolved or rejected

#### Scenario: an uncommitted review keeps its working-tree scope

- **WHEN** the closed-book prompt for an uncommitted-working-tree review is assembled with no change
  selector
- **THEN** it inlines the staged, unstaged, and untracked working-tree contents and the cited source
  excerpts, and inlines no contract artifacts, no merge-base diff, no validate result, and neither
  `TLDR.md` nor `effort.md`

#### Scenario: a prompt review carries the text and its request context

- **WHEN** the closed-book prompt for a `kind=prompt` review is assembled
- **THEN** it inlines the current passed text, the request context and the cited source excerpts only

#### Scenario: the check output is inlined whole

- **WHEN** the check output for a `kind=artifact` review holds the validation result, the lint report and a word-count row for `tldr.md`
- **THEN** the prompt carries all three, since a row holds a file's word count and not its text

#### Scenario: a validation result fetched directly is inlined too

- **WHEN** the check output has no validation result and the caller validated directly
- **THEN** the prompt carries the direct result as authoritative text beside the check output

### Requirement: A later fresh-process iteration carries only the current phase contract

On any review iteration after the first that runs in a **fresh** Codex process, the prompt SHALL carry
the current text of that kind's **effective** required set — the fixed required set plus, when that
iteration carries a disputed-source finding, `brainstorm.md` — and the compact open and rejected finding state.  It SHALL NOT carry an earlier version of any artifact,
an unchanged file outside that set, or iteration history, except the trim record on the extra review after a size trim.

#### Scenario: iteration two re-inlines current text only

- **WHEN** a second closed-book iteration runs in a fresh Codex process after a fix pass
- **THEN** the prompt carries the current text of the required set and the compact finding state, and
  carries no pre-fix version of any artifact and no narration of what the previous iteration did

#### Scenario: the extra review carries the trim record

- **WHEN** the extra review after a size trim runs in a fresh Codex process
- **THEN** the prompt also carries each trim edit's before and after text, and no full pre-trim document

### Requirement: Closed-book remains the supported default

Closed-book review SHALL remain the supported default: Codex SHALL continue to run under
`-s read-only` with the prompt piped over stdin and SHALL execute no commands. Payload compaction SHALL
NOT introduce path-based sandbox reads or resumed-session delta prompting, and SHALL NOT alter the
resolved `review.minSeverity` literal inlined into the prompt, the banned-manual-task audit
instruction, the no-commands instruction block, or the shape of the emitted `VERDICT:` line.

#### Scenario: compaction preserves the closed-book invariants

- **WHEN** a compacted closed-book prompt is assembled and run
- **THEN** the invocation is still `codex exec -s read-only` over stdin, Codex is asked to run no
  commands, the resolved severity literal and the banned-manual-task instruction are still present, and
  the `VERDICT:` line shape is unchanged

#### Scenario: no sandbox read or resumed-session path is adopted

- **WHEN** the compacted payload protocol is inspected
- **THEN** it asks Codex to open no file by path and resumes no prior Codex session, deferring both to
  the separate Windows reliability experiment

### Requirement: The B1 result is measured against the baseline and recorded

The repository SHALL contain `openspec/analysis/ptp-token-reduction-b1-result.md` recording, for each
measured surface, the baseline count captured by change `0057_01_telemetry-attribution-and-baseline`,
the post-B1 count, the percentage reduction, and the verdict against the ≥60% acceptance criterion.
It SHALL additionally carry **one aggregate verdict** over the whole representative corpus — the
acceptance criterion being stated over the corpus, not per surface — computed from the summed baseline
and summed post-B1 counts of every measured surface, so a record whose surfaces disagree still answers
the criterion once rather than leaving it unanswered. The per-surface rows are supporting detail for
that aggregate. The
record SHALL name the tree it measured — the `HEAD` sha together with a dirty-state digest, since the
measured tree normally carries uncommitted slice edits — and the measurement method used. When the
baseline tooling is unavailable, the fallback SHALL measure the words actually rendered for each action
of the same representative corpus, so that text moved into `references/*.md` counts only for an action
that loads it; a sweep that merely totals every file in the globs SHALL NOT be used, and where that
corpus cannot be reproduced the record SHALL report the proxy as unavailable and issue no ≥60% verdict. When attributed input-token
telemetry is unavailable, the record SHALL report the rendered prompt/artifact word-count proxy against
the same ≥60% threshold and SHALL mark the telemetry criterion explicitly pending. A shortfall SHALL be
recorded as a shortfall.

#### Scenario: the record states per-surface before, after, and verdict

- **WHEN** `openspec/analysis/ptp-token-reduction-b1-result.md` is read after this change applies and
  the baseline corpus was reproducible
- **THEN** it lists each measured surface with its 0057_01 baseline count, its post-B1 count, the
  percentage reduction, and the ≥60% verdict, carries one aggregate ≥60% verdict computed from the
  summed counts, and names the measured tree identity and the method used

#### Scenario: unavailable token attribution leaves the telemetry criterion pending

- **WHEN** reliable attributed input-token telemetry is not available at measurement time
- **THEN** the record reports the word-count proxy against the ≥60% threshold and states that the
  telemetry criterion remains pending, rather than claiming the telemetry criterion is met

#### Scenario: an unreproducible corpus yields no verdict

- **WHEN** neither 0057_01's tooling nor its representative corpus can be reproduced at measurement time
- **THEN** the record states that the proxy is unavailable and carries no ≥60% verdict at all, rather
  than issuing one computed by a different method

#### Scenario: a shortfall is recorded honestly

- **WHEN** the measured reduction is below 60%
- **THEN** the record states the measured value and a failing verdict rather than being adjusted to
  pass

### Requirement: Operation-scoped contract prose is trigger-scoped independent of the word ceiling

A `skills/*/SKILL.md` SHALL be sectioned to bound read-time entry-point load **even when its body is
under the 10,000-word ceiling** the *No SKILL.md is a ten-thousand-word entry point* requirement sets:
an operation-scoped or historical section — write-path prose a read-only operation never consults,
recovery prose, or a historical or provenance scope note that no live operation reads — SHALL be
movable into a `skills/<name>/references/<section>.md` trigger-scoped file so that an unrelated
operation does not carry it in its always-loaded entry point. Bounding read-time load is a sufficient
reason to section; the ceiling is not the only trigger.

This paragraph and the next do not bind a split by kind. The move SHALL follow that requirement's **byte-identical manner**: the moved section
body SHALL be byte-identical to its pre-split counterpart apart from a leading loader line, every
**retained** section body SHALL be byte-identical apart from any citation re-point below, every
top-level heading SHALL appear in exactly one of `SKILL.md` or its reference files, and the only other
new text SHALL be the `## Section index` entry naming the new reference and its trigger. No normative
sentence SHALL be reworded, and this permission SHALL NOT be used to trim, de-duplicate or alter
contract prose.

A citation into moved text from an **active** surface — a `path:line` citation **or** an in-file
anchor link — SHALL be re-pointed at the reference that now carries the text; that re-point SHALL be
the only permitted edit to an otherwise byte-identical retained body. A **by-name** citation of a
section whose name is unchanged SHALL be left as-is.

#### Scenario: A write-only section is trigger-scoped below the ceiling

- **WHEN** a `SKILL.md` under 10,000 words carries a section only one operation's trigger consults
- **THEN** that section may be moved to a `skills/<name>/references/<section>.md` file, its body
  byte-identical apart from the leading loader line, the `SKILL.md` `## Section index` naming the
  reference and its trigger, and an operation that does not hit that trigger no longer loads it

#### Scenario: An anchor citation into moved text is re-pointed

- **WHEN** an active surface links, by in-file anchor, into a section that a move other than a split by kind relocated to a
  reference file
- **THEN** that link is re-pointed to name the reference file that now carries the section, and no
  other prose in the retained body changes

#### Scenario: A moved fact still resolves by its trigger

- **WHEN** an operation whose trigger the moved section names runs against the sectioned skill
- **THEN** the `## Section index` names the single reference carrying that section, so every fact in
  it resolves identically to before the move, with no consumer-visible behavior changed

### Requirement: A skill may be split by kind

A skill whose run handles one of several kinds MAY keep its shared steps in `SKILL.md` and put the rules of each kind in `references/<kind>-kind.md`.  This split MAY reword text and remove repeats.  It SHALL change no behavior: every rule in the text it moves or trims SHALL still stand in `SKILL.md` or in the file of each kind it binds.  A path citation or anchor link from an active surface into moved text SHALL name the file that now holds it.

#### Scenario: A repeated rule is stated once

- **WHEN** a rule for one kind stands in both `SKILL.md` and that kind's file before the split
- **THEN** the split may keep only the copy in the kind file

#### Scenario: A lost rule is a defect

- **WHEN** a ban, filter, exit or report item of the moved or trimmed text is in neither `SKILL.md` nor the file of a kind it binds
- **THEN** the split does not meet this requirement

#### Scenario: A citation by skill name stays

- **WHEN** an active surface cites moved text by the skill's name, without a path
- **THEN** it stays as it is

### Requirement: A review-loop run loads the shared steps and one kind file

`ptp-review-loop` SHALL hold the rules of each kind in `references/code-kind.md`, `references/artifact-kind.md`, `references/brainstorm-kind.md` and `references/prompt-kind.md`.  Each file SHALL hold its kind's precondition or inputs, review pass, fix rules, verification, end-of-run rules and finding key.  The section index SHALL tell a run to load exactly the file of its `kind`.  Every other reference SHALL keep its own trigger.

#### Scenario: A code review loads only the code file

- **WHEN** a loop run starts with `kind = code`
- **THEN** it loads `SKILL.md` and `references/code-kind.md`, and no other kind file

#### Scenario: The review agent reads the same two files

- **WHEN** the `ptp-review` agent runs its two code review phases
- **THEN** its prompt cites `SKILL.md` for the shared steps and `references/code-kind.md` for the code rules

#### Scenario: Every kind computes its key from its own file

- **WHEN** step (d) computes a finding key for a kind
- **THEN** the key shape comes from that kind's file, and `references/stable-finding-key.md` does not exist
