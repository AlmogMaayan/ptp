## Decisions

### Testability-shape extension

In `skills/ptp-writing-plans/SKILL.md`, in the "Every checkbox additionally declares its
testability..." section, add: when a checkbox is render-affecting (per the trigger
`ptp-test-driven-development` defines), the executable-behavior shape's `verify:` clause must name a
**browser-engine** test file and case — a jsdom/happy-dom test file does not satisfy this shape for a
render-affecting checkbox — and the checkbox's outcome text must reflect its RED→GREEN pair (the
failing-then-passing browser assertion), consistent with the existing "names the specific test file
and test case" rule. This is additive to the existing two-shape rule, not a third shape: a
render-affecting checkbox still uses the executable-behavior shape, narrowed to a browser-engine
test.

### Spec delta

Add a requirement to `tasks-authoring` (`openspec/changes/0069_02_plans-name-browser-render-test/specs/tasks-authoring/spec.md`)
stating that a render-affecting checkbox's `verify:` clause names a browser-engine test file/case
(not jsdom/happy-dom), consistent with the existing testability-shape requirement, and that the
"no manual tasks" ban is unaffected — an automated browser test is an allowed executor.
