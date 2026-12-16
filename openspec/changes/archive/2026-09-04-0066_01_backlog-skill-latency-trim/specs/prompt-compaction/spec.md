## ADDED Requirements

### Requirement: Operation-scoped contract prose is trigger-scoped independent of the word ceiling

A `skills/*/SKILL.md` SHALL be sectioned to bound read-time entry-point load **even when its body is
under the 10,000-word ceiling** the *No SKILL.md is a ten-thousand-word entry point* requirement sets:
an operation-scoped or historical section — write-path prose a read-only operation never consults,
recovery prose, or a historical or provenance scope note that no live operation reads — SHALL be
movable into a `skills/<name>/references/<section>.md` trigger-scoped file so that an unrelated
operation does not carry it in its always-loaded entry point. Bounding read-time load is a sufficient
reason to section; the ceiling is not the only trigger.

The move SHALL follow the **same byte-identical manner** that requirement fixes: the moved section
body SHALL be byte-identical to its pre-split counterpart apart from a leading loader line, every
**retained** section body SHALL be byte-identical apart from any citation re-point below, every
top-level heading SHALL appear in exactly one of `SKILL.md` or its reference files, and the only other
new text SHALL be the `## Section index` entry naming the new reference and its trigger. No normative
sentence SHALL be reworded, and this permission SHALL NOT be used to trim, de-duplicate, or otherwise
alter contract prose — it authorizes relocation alone.

A citation into moved text from an **active** surface — a `path:line` citation **or** an in-file
anchor link — SHALL be re-pointed at the reference that now carries the text; that re-point SHALL be
the only permitted edit to an otherwise byte-identical retained body. A **by-name** citation of a
section whose name is unchanged SHALL be left as-is, the named section still resolving.

#### Scenario: A write-only section is trigger-scoped below the ceiling

- **WHEN** a `SKILL.md` under 10,000 words carries a section only one operation's trigger consults
- **THEN** that section may be moved to a `skills/<name>/references/<section>.md` file, its body
  byte-identical apart from the leading loader line, the `SKILL.md` `## Section index` naming the
  reference and its trigger, and an operation that does not hit that trigger no longer loads it

#### Scenario: An anchor citation into moved text is re-pointed

- **WHEN** an active surface links, by in-file anchor, into a section that the move relocated to a
  reference file
- **THEN** that link is re-pointed to name the reference file that now carries the section, and no
  other prose in the retained body changes

#### Scenario: A moved fact still resolves by its trigger

- **WHEN** an operation whose trigger the moved section names runs against the sectioned skill
- **THEN** the `## Section index` names the single reference carrying that section, so every fact in
  it resolves identically to before the move, with no consumer-visible behavior changed
