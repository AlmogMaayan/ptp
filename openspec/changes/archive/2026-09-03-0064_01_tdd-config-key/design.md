# Design — 0064_01_tdd-config-key

## Decisions

**`tdd` is a top-level single-segment key, and that reshapes the editor plumbing rather than adding
to it.** Every existing registry key has a two- or three-level `jsonPath` under a parent object
(`codex`, `review`, `roles`, `telemetry`, `parallel`, `artifact`, `backlog`). `tdd`'s `jsonPath` is
the single segment `["tdd"]`. The consequences, each stated so a later editor does not "add the
missing parent row" by analogy:

- **Step 3 (parent-shape STOP).** The parent-shape rule STOPs when a key's *parent object* exists but
  is not a JSON object. `tdd` has no parent object — its parent is the root — and the root-not-an-
  object case is already a STOP one step earlier. So `tdd` adds **no** parent-shape row; the note
  added to step 3 says exactly that, rather than inventing a `tdd`-parent rule that could never fire.
- **Step 5 (parent creation).** The parent-creation clause creates an absent parent object as `{}`
  before setting the child. `tdd` has no parent to create; the value is set directly on the root
  object. The note added to step 5 says so.
- **Step 4 (value selection).** Unchanged in shape from the other string enums (`codex.mode`,
  `telemetry.mode`, `parallel.mode`, `review.minSeverity`): `AskUserQuestion` offers exactly
  `advisory` and `mandatory`, and the selected string is written verbatim (lowercase). This is the
  one place `tdd` behaves like an ordinary enum.

**Enum of strings, not a boolean.** `0062_01` made `review.autoRecutOnBudgetExceeded` a JSON
`boolean` because it was a pure on/off switch. `tdd` is an **enum of the strings** `advisory`/
`mandatory` because the two values are named modes that read naturally in prose and in the menu, and
because a discipline dial is more likely to grow a third mode than a feature toggle is. The resolver's
forgiving check is therefore string-enum membership (trim, lowercase-exact match against the two
values), degrading an out-of-set or wrong-type value to `advisory`.

**Default `advisory` is the behavior-neutral floor.** With no consumer in this slice, any default is
observationally identical; `advisory` is chosen because it is the value the later enforcement slices
treat as "today's behavior" (advise, do not block), so an unset key keeps ptp behaving exactly as it
does now once those slices land. The forgiving reader degrading toward `advisory` therefore fails
*open* (less enforcement), which is the safe direction for an unreadable layer.

**Owner in the `ptp-workspace` merge = `ptp-test-driven-development`.** The *This contract owns no
key's validity rule* paragraph pairs each key with the skill owning its kind, domain, default, and
validity. `tdd` is paired with `ptp-test-driven-development`, the existing skill that will host the
enforcement semantics the later slices consume. The paragraph only records *which skill owns the
rule*; the rule's substance (enum, default, forgiving read) is stated in this slice's config spec and
its `ptp-config` registry entry, so the pointer is correct even though this slice edits no TDD skill.
