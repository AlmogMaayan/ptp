## REMOVED Requirements

### Requirement: `/ptp:prd` is a limited/hybrid producer for the free-text case

**Reason**: The `/ptp:prd` command is deleted.  No command is left for this producer role to describe.

**Migration**: None.  A user who wants a fresh epic from free text runs `/ptp:plan`, `/ptp:brainstorm` or `/ptp:prompt-write`.  Each of these already allocates per §4.

### Requirement: The base grammar's bare-id resolution is unchanged for consumers

**Reason**: This requirement confined a free-text reinterpretation to the `ptp-prd` projection layer.  That layer is deleted.  Consumer bare-id resolution, including the STOP on a folder that does not exist, stays owned by the base §2 and §3 resolution requirements.

**Migration**: None.  No consumer's resolution changes.
