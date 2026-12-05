## MODIFIED Requirements

### Requirement: Every delta spec is proved by one phase

`@by:person`

Each phase of a plan MAY name, on a `**Proves**` line, the delta specs of the change it makes pass, each as its path under the change's `specs/` folder without `/spec.md`. In a change of a product, a name MAY leave out the product, because the change has one: `<module>/<use-case>` names the same delta spec as `<product>/<module>/<use-case>`. Every delta spec of a change that has phases SHALL be proved by exactly one phase, and a phase SHALL name only delta specs the change holds. Validation SHALL report the change as not ready otherwise, naming the spec. It SHALL report the names of one phase that match no delta spec in one finding, which says how a delta spec is named.

#### Scenario Outline: a delta spec proved by `<phases>` phase(s) makes the change `<readiness>`

- **GIVEN** a change whose delta spec `<spec>` is proved by `<phases>` phase(s) <!-- phaseProves -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | spec         | phases | readiness |
  | ------------ | ------ | --------- |
  | orders/list  | 1      | ready     |
  | orders/list  | 0      | not ready |
  | orders/list  | 2      | not ready |

#### Scenario Outline: a change of `<named>` whose phase proves `<proves>` is `<readiness>` with `<findings>` finding(s)

- **GIVEN** the project declares the products `<products>` <!-- projectDeclaresProducts -->
- **AND** a change made with the schema `<schema>` that names the product `<named>` <!-- changeNamesProduct -->
- **AND** its delta spec `<spec>` and a phase whose `**Proves**` line reads `<proves>` <!-- deltaSpecAndProvesLine -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->
- **AND** `<findings>` finding(s) of the rule `specs-proved` are listed <!-- specsProvedFindings -->

##### Examples:

  | products               | schema    | named | spec                            | proves                                    | readiness | findings |
  | ---------------------- | --------- | ----- | ------------------------------- | ----------------------------------------- | --------- | -------- |
  | api with spec-plan     | spec-plan | api   | api/calibration/receive-session | api/calibration/receive-session           | ready     | 0        |
  | api with spec-plan     | spec-plan | api   | api/calibration/receive-session | calibration/receive-session               | ready     | 0        |
  | api with spec-plan     | spec-plan | api   | api/calibration/receive-session | calibration/ship-session                  | not ready | 2        |
  | api with spec-plan     | spec-plan | api   | api/calibration/receive-session | nothing: this phase changes no behaviour  | not ready | 2        |
