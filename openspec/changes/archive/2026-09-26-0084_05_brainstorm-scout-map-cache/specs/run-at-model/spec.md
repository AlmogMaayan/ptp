## ADDED Requirements

### Requirement: The scout pre-step consults the map cache without trusting it

When the *Brainstorm scout pre-step* runs for a change id with a four-digit epic, the outer session
SHALL run the cache `lookup` for that epic before spawning the scout. On `hit` it SHALL pass the cached
map to the scout's spawn prompt as a prior index to re-verify; on `miss` or `invalidated` it SHALL
spawn the scout without one. The scout SHALL always run. Only the fresh map that passed
`scripts/ptp-scout-map-check.js` SHALL be stored and handed down as part (i); the cached map SHALL
never be placed in part (i) or any main-run prompt. A cache script failure SHALL be reported in one
line and SHALL NOT STOP, retry, or block the scout. With no such change id, or with the scout gate
off, no cache call SHALL be made and every prompt SHALL be byte-identical to the prompt without this
requirement. The procedure SHALL be owned by `skills/ptp-run-at-model/references/scout-map-cache.md`,
reached by one pointer line in the pre-step, and `skills/ptp-run-at-model/SKILL.md` SHALL gain no words.

#### Scenario: A hit still re-runs the scout

- **WHEN** `lookup` returns `hit`
- **THEN** the scout is spawned with the prior map, its fresh map is checked, stored, and handed down, and the cached map itself reaches no main run

#### Scenario: A run without an epic skips the cache

- **WHEN** the pre-step runs for `/ptp:brainstorm-only`, which has no change id
- **THEN** no cache call is made and the scout runs cold

#### Scenario: Gate off consults nothing

- **WHEN** the scout gate resolves off
- **THEN** no cache call is made and the spawned prompts are byte-identical to today's
