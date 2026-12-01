## MODIFIED Requirements

### Requirement: A change names one declared product of its schema

`@by:agent`

In a project with products, validation SHALL report a change not ready when it names no product, names a product the project does not declare, or names a product whose schema is not the change's schema. A change that names a legacy product SHALL be made with a schema that builds no product code, and validation SHALL report it not ready otherwise.

#### Scenario Outline: a `<schema>` change naming `<named>` is `<readiness>`

- **GIVEN** the project declares the products `<products>` <!-- projectDeclaresProducts -->
- **AND** a change made with the schema `<schema>` that names the product `<named>` <!-- changeNamesProduct -->
- **WHEN** the change is validated <!-- validateChange -->
- **THEN** the change is reported `<readiness>` <!-- changeReportedAs -->

##### Examples:

  | products                                                 | schema        | named      | readiness |
  | -------------------------------------------------------- | ------------- | ---------- | --------- |
  | api with clean-cli, contracts with spec-plan             | clean-cli     | api        | ready     |
  | api with clean-cli, contracts with spec-plan             | spec-plan     | contracts  | ready     |
  | api with clean-cli, contracts with spec-plan             | spec-plan     | api        | not ready |
  | api with clean-cli, contracts with spec-plan             | clean-cli     | web        | not ready |
  | api with clean-cli, contracts with spec-plan             | clean-cli     | none       | not ready |
  | api with clean-cli, api-legacy marked legacy             | spec-plan     | api-legacy | ready     |
  | api with clean-cli, api-legacy marked legacy             | clean-cli     | api-legacy | not ready |
