# Tasks — 0040_01_review-min-severity-config

Sequential. Each task is independently verifiable by grep or diff (the repository has no test
framework — see `design.md` §7). Task 9 is the verification task mapping to `proposal.md >
Success criteria`.

## 1. Add the `review.minSeverity` registry entry

- [x] In `skills/ptp-config/SKILL.md`, insert a new entry into the `parameters = [...]` array
      **immediately after** the `review.maxIterations` entry, exactly as specified in `design.md`
      §3.1: `key: "review.minSeverity"`, `label: "Lowest severity to handle"`,
      `jsonPath: ["review", "minSeverity"]`, `kind: "enum"`, four `values`
      (`low` / `medium` / `high` / `critical`) each with its one-line description, `default: "low"`.
- [x] Verify: the array now holds twelve entries and the new entry sits between
      `review.maxIterations` and `roles.main`.

## 2. Update the count sentence and the Step-2 menu

- [x] In `skills/ptp-config/SKILL.md`, change "The registry currently holds **eleven** entries" to
      **twelve**.
- [x] Add `**Lowest severity to handle** (review.minSeverity)` to the Step-2 numbered menu directly
      after *Max review-loop iterations*, renumbering every entry below it so the list runs 1–12 with
      no gap or duplicate.
- [x] Verify: the menu order matches the registry array order exactly.

## 3. Extend the shared-`review`-parent rules

- [x] In `skills/ptp-config/SKILL.md` Step 3 (shape validation), change the `review` bullet to name
      both keys — "For `review.maxIterations` or `review.minSeverity` (they share the same `review`
      parent): if `review` exists but is not an object … STOP" — mirroring the existing wording used
      for the shared `codex`, `telemetry`, and `parallel` parents.
- [x] In Step 5 (safe merge-write, parent creation), extend the `review` creation clause to cover
      both `review.*` keys.
- [x] Verify: **no second** parent-shape rule and **no second** parent-creation clause were
      introduced — the existing ones were extended in place.

## 4. Add the Step-4 enum value-selection subsection

- [x] In `skills/ptp-config/SKILL.md` Step 4, add a `#### kind = enum (e.g. review.minSeverity)`
      subsection in the same shape as the five existing enum subsections: the four values with their
      one-line descriptions, "These are the only options. **Never write a value that is not in the
      entry's `values` list.**", and the reject-and-re-prompt sentence for free-form input.
- [x] State the threshold semantics at the point of selection — the rank table from `design.md` §2 or
      an equivalent one-line-per-value gloss making clear the value is a **floor**
      (`rank(finding) >= rank(minSeverity)`), never an equality test.
- [x] Add the **not-yet-consumed** note here (see task 8): no ptp command reads this key until
      `0040_02`; setting it today changes nothing.

## 5. Update the error-handling table and hard rules

- [x] In `skills/ptp-config/SKILL.md`, add an error-table row: `review.minSeverity` selection outside
      `low|medium|high|critical` → *Not offered — the enum menu only presents the four valid values.*
- [x] Extend the existing `review` present-but-not-an-object and `review` absent rows to state that
      they apply to `review.maxIterations` and `review.minSeverity` alike.
- [x] Add the hard rule: "**Never write an out-of-enum value for `review.minSeverity`.** Only `low`,
      `medium`, `high`, or `critical` may be written. The value comes from the step 4 enum menu —
      never from free-form user input."
- [x] Verify: every one of the eight touch points listed in `design.md` §3.2 (registry, count, menu,
      parent-shape, enum subsection, parent-creation, error table, hard rules) is present.

## 6. Update `commands/config.md`

- [x] Add `review.minSeverity` to the frontmatter `description:` parameter list.
- [x] Add it to the body's parenthetical enumeration and change "eleven in all" to **twelve in all**.
- [x] Add a hard rule mirroring task 5's ("Enum-only writes for `review.minSeverity`. Only `low`,
      `medium`, `high`, or `critical` may be written. No free-form values."), noting that no command
      reads the key yet.
- [x] Verify: `commands/config.md` and `skills/ptp-config/SKILL.md` enumerate the identical set of
      twelve parameters.

## 7. Add the resolver to `skills/ptp-review-loop/SKILL.md`

- [x] In `## Resolution`, **after** the `maxIterations` pseudocode block and its forgiving-reader
      paragraph, add a `review.minSeverity` block using the pseudocode in `design.md` §4.2 verbatim
      in shape: default `"low"`, global then project, per-layer independent evaluation, invalid layer
      ignored, "never throw, never STOP".
- [x] Include the rank table (`low`=1 < `medium`=2 < `high`=3 < `critical`=4) and state the predicate
      as `rank(finding.severity) >= rank(minSeverity)` — a floor, not an equality test.
- [x] State the case rule: the value is **trimmed** then compared **case-sensitively** against the
      four lowercase strings; `"High"` / `"HIGH"` are invalid layers and are ignored, which degrades
      toward `low` (handling more findings) — the safe direction.
- [x] State the strict-editor / forgiving-reader complementarity in the same terms the
      `maxIterations` block and `ptp-config` already use.
- [x] Add the **not-yet-consumed** note naming `0040_02` as the first consumer.
- [x] Verify by diff that **nothing else in the file changed** — in particular the convergence rule,
      the `## In-conversation state` table (no new row), the terminal states, and `## Hard rules`.

## 8. Update `README.md`

- [x] Add a `### review.maxIterations and review.minSeverity` subsection under `## Configuration`
      (placed after `### roles.main` and before the telemetry subsection, or adjacent — pick one and
      keep the section ordering coherent). Include a key/type/default/meaning table row for
      `review.minSeverity` (enum `low|medium|high|critical`, default `low`), the rank table, the
      two-layer precedence list (project → global → default `low`), and the forgiving-reader
      sentence. Describe `review.maxIterations` in the same table so the subsection is not
      half-documented.
- [x] Add a `"review": { "maxIterations": 5, "minSeverity": "low" }` block to the top-level JSON
      example in the Configuration section.
- [x] In `### /ptp:config — guided config editor`: change **eleven** → **twelve**, add
      `review.minSeverity` ("Lowest severity to handle") to the parameter list, and add it to the
      enum-kind group in the step-3 value description.
- [x] State plainly in the new subsection that **no ptp command reads this key yet** — the first
      consumer is `0040_02` — using the "deliberately inert" framing `0034_01` used.
- [x] Verify: no version-history row was added and `plugin.json` / `marketplace.json` are untouched.

## 9. Verification

Every check below is a **pre-archive** check, run against the working tree with this change applied
and not yet archived. (`/ptp:archive` later syncs the delta into `openspec/specs/config/spec.md`,
after which `minSeverity` legitimately appears there too — that does not retroactively fail these
checks, and archiving is not part of this change.)

- [x] `minSeverity` appears in exactly these files: `skills/ptp-config/SKILL.md`,
      `commands/config.md`, `skills/ptp-review-loop/SKILL.md`, `README.md`, and
      `openspec/changes/0040_01_review-min-severity-config/**` — and **nowhere else**. (Verified: this
      change touched only those four files — `git status --porcelain` outside the change folder shows
      only `README.md`, `commands/config.md`, `skills/ptp-config/SKILL.md`,
      `skills/ptp-review-loop/SKILL.md`. Sibling epic folders `0040_02`/`0040_03`/`0040_04` already
      reference `minSeverity` in their own pre-existing artifacts, untouched by this change.)
- [x] **Negative check (load-bearing):** `minSeverity` appears in no convergence, verdict, or
      archive-gate prose — zero hits in `commands/review*.md`, `commands/codex-review*.md`,
      `agents/ptp-review.md`, and the archive skills (`skills/ptp-archive-*`).
- [x] **Diff check:** the "zero open findings at all severities" sentence is byte-identical to `HEAD`
      in `commands/review-loop.md`, `commands/codex-review-loop.md`, `commands/review-plan-loop.md`,
      and `commands/codex-review-prd-loop.md`.
- [x] **Enumeration parity:** every count sentence in `skills/ptp-config/SKILL.md`,
      `commands/config.md`, and `README.md` reads **twelve**, and every parameter list in those three
      files contains `review.minSeverity`. No occurrence of "eleven" remains in those three files
      outside `README.md`'s version-history table. **`openspec/specs/config/spec.md` and
      `openspec/changes/archive/**` are excluded from this check** — the main spec tree still reads
      "eleven" until `/ptp:archive` syncs this change's delta, and archived change folders are
      historical records; neither may be hand-edited by this change.
- [x] Every value list everywhere spells exactly `low`, `medium`, `high`, `critical` — no synonyms,
      no capitalisation, no fifth value.
- [x] The not-yet-consumed note is present in all three required places (`design.md` §6).
- [x] `npx -y openspec validate 0040_01_review-min-severity-config --strict` passes.
- [x] *(Informational, post-archive — NOT a completion gate for this change.)* Once `/ptp:archive`
      runs, `npx -y openspec list --specs` will show the `config` capability at **11** requirements
      (9 today + 2 ADDED); the MODIFIED requirement does not change the count.
