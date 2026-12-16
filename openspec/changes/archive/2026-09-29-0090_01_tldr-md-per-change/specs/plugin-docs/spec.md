## REMOVED Requirements

### Requirement: Documentation describes the compact `/ptp:plan` output set

**Reason**: The documented output set now includes `tldr.md`.

**Migration**: See the added requirement with the same name plus "with tldr.md".

## ADDED Requirements

### Requirement: Documentation describes the compact `/ptp:plan` output set with tldr.md

`README.md` SHALL describe `/ptp:plan`'s outputs as `proposal.md`, a plain-language `tldr.md`,
`tasks.md`, a one-line `{model}.{effort}` `effort.md`, the spec deltas, and a conditional `design.md`,
followed by `npx -y openspec validate <id> --strict`. `skills/ptp/SKILL.md` SHALL NOT restate that
set. Neither SHALL call a folder holding a legacy `TLDR.md` or a multi-line `effort.md` invalid.

#### Scenario: README plan table names tldr and marks design conditional

- **WHEN** a reader consults the README's `/ptp:plan` row
- **THEN** it names `tldr.md` and the other outputs, marks `design.md` conditional, and names the strict validate

### Requirement: The 0.25.0 bump is declared in lockstep and recorded as one README changelog entry

`.claude-plugin/plugin.json` `.version` and `.claude-plugin/marketplace.json` `.plugins[0].version`
SHALL both move from `0.24.0` to `0.25.0`, changing nothing else. `README.md`'s changelog SHALL gain
one `0.25.0` row directly above `0.24.0`, naming `tldr.md` and tagged `0090_01`.

#### Scenario: Versions and changelog agree

- **WHEN** both manifests and the README changelog are read
- **THEN** both manifests parse and declare `0.25.0`, and one `0.25.0` row heads the changelog
