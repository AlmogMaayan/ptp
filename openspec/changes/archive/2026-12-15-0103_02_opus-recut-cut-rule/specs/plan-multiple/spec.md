## ADDED Requirements

### Requirement: An opus re-cut splits only when its cut rule holds

Beat 2 of `/ptp:plan-multiple` SHALL apply every rule below only when the opus re-cut input is present.  Without that input, neither its decompose step nor its decide step SHALL change.

The decompose step SHALL assign every checkbox in the parent's `tasks.md` and every requirement in the parent's spec deltas to exactly one child.  That child's scope SHALL carry their content and every parent-plan constraint on them: scope limits, `design.md` decisions and dependencies.

The decompose step SHALL predict each child's rating by applying the unchanged `commands/effort.md` apply rubric to what that child's scope carries.  A prediction SHALL NOT set any child's model.  Each child's apply model SHALL come only from the `effort.md` its own planner writes.

The decide step SHALL return the slice list only when all four conditions hold:

1. the work is two or more independently-shippable units;
2. no child would declare a `RED` build state;
3. the children predicted `haiku` or `sonnet` hold at least half of the parent's checkboxes;
4. at most one child is predicted `opus`, and that prediction comes from one of the rubric's subject rows (concurrency, security, migration, novel architecture, cross-app coordination), never from size alone.

In every other case the decide step SHALL return `PLAN-MULTIPLE-FALLBACK` and SHALL NOT run the step that deletes or moves anything.  A parent with no checkbox SHALL fall back.

#### Scenario: Every condition holds, so the change splits

- **WHEN** the input is present and a 40-checkbox parent cuts into three children, two predicted `sonnet` with 30 checkboxes and one predicted `opus` for a migration
- **THEN** beat 2 returns `PLAN-MULTIPLE-SLICES` with the three children

#### Scenario: A size-only opus child falls back

- **WHEN** the input is present and one child is predicted `opus` only because it has more than 30 tasks
- **THEN** beat 2 returns `PLAN-MULTIPLE-FALLBACK` and nothing is deleted or moved

#### Scenario: Too few checkboxes move below opus

- **WHEN** the input is present and the children predicted below `opus` hold 12 of the parent's 30 checkboxes
- **THEN** beat 2 returns `PLAN-MULTIPLE-FALLBACK`

#### Scenario: A RED child falls back

- **WHEN** the input is present and one child would declare `RED — … until <sibling>`
- **THEN** beat 2 returns `PLAN-MULTIPLE-FALLBACK`

#### Scenario: A parent constraint travels with its checkbox

- **WHEN** the input is present and a parent `design.md` decision governs two checkboxes
- **THEN** each child that receives one of those checkboxes carries the decision in its scope line

#### Scenario: The prediction does not pick the model

- **WHEN** a child was predicted `sonnet` but its own planner writes `opus.medium` to its `effort.md`
- **THEN** that child applies at `opus.medium`

#### Scenario: No input keeps today's decision

- **WHEN** `/ptp:plan-multiple` runs without the opus re-cut input and the work factors into two slices, one declaring `RED`
- **THEN** beat 2 splits exactly as it does today and predicts no rating
