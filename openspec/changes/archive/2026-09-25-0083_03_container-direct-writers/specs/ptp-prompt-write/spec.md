## MODIFIED Requirements

### Requirement: No change-id argument allocates a fresh change

`/ptp:prompt-write` SHALL allocate a fresh epic per the `ptp-change-selector` skill's epic allocation
algorithm (§4), create its epic container `XXXX_00_<desc>`, and write `prompt.md` there, when it is
given no argument or an argument that resolves to no existing change. It SHALL create no story
folder. An argument naming an existing epic container SHALL write into that container instead. Its
report SHALL recommend `/ptp:plan <container-id>` as a next command.

#### Scenario: A fresh epic is allocated when none is given

- **WHEN** `/ptp:prompt-write` is invoked with no argument and the conversation holds an accumulated
  understanding
- **THEN** a new `openspec/changes/<XXXX_00_desc>/` folder is created and `prompt.md` is written into
  it, no `XXXX_01_*` folder is created, and the report names that container id
