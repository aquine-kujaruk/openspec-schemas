# factory/planning/take-work-order Specification

## Purpose
Giving an implementer that starts with nothing the next approved plan of the project, from GitHub.

## Requirements

### Requirement: An implementer takes the oldest approved plan nobody is building

`@by:person` [`@origin:2026-12-08-artifacts-live-in-github`](https://github.com/aquine-kujaruk/openspec-schemas/issues/343)

Taking work with no name SHALL choose the oldest open plan that is approved and that nobody is building, SHALL mark it as being built, and SHALL bring its files. When there is none it SHALL take nothing and say so.

#### Scenario Outline: with the plans `<plans>`, the plan taken is `<taken>`

- **GIVEN** the open plans, oldest first, `<plans>` <!-- openPlans -->
- **WHEN** an implementer takes work <!-- takeWork -->
- **THEN** the plan taken is `<taken>` <!-- planTaken -->

##### Examples:

  | plans                                                   | taken       |
  | ------------------------------------------------------- | ----------- |
  | add-orders approved, add-refunds approved               | add-orders  |
  | add-orders being built, add-refunds approved            | add-refunds |
  | add-orders not approved, add-refunds approved           | add-refunds |
  | add-orders not approved                                 | none        |
  | none                                                    | none        |

### Requirement: A named plan is taken only when it is free and approved

`@by:agent` [`@origin:2026-12-08-artifacts-live-in-github`](https://github.com/aquine-kujaruk/openspec-schemas/issues/343)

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
