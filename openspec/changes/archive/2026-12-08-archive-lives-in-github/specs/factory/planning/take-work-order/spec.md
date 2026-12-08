## MODIFIED Requirements

### Requirement: A named plan is taken only when it is free and approved

`@by:agent`

Taking a named plan SHALL take it when it is approved, nobody is building it and it is not archived, and SHALL otherwise say why not and take nothing.

#### Scenario Outline: taking `<change>`, which is `<state>`, gives `<outcome>`

- **GIVEN** the plan `<change>` is `<state>` <!-- planIs -->
- **WHEN** an implementer takes `<change>` <!-- takeNamed -->
- **THEN** it gives `<outcome>` <!-- takingGives -->

##### Examples:

  | change     | state        | outcome              |
  | ---------- | ------------ | -------------------- |
  | add-orders | approved     | taken                |
  | add-orders | not approved | it is not approved   |
  | add-orders | being built  | it is being built    |
  | add-orders | archived     | it is archived       |
