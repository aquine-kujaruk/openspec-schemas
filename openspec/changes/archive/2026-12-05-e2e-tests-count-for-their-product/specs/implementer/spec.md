## ADDED Requirements

### Requirement: End-to-end tests count only in the products that run them

`@by:agent`

Only a web product runs end-to-end tests, so the files of the end-to-end folder (`test/e2e/` at the repository root unless the project configures another) SHALL count only in the whole-product checks of a web product. The whole-product checks of any other product, `duplication-below-threshold` among them, SHALL leave those files out, also when the folder is shared by several products at the repository root.

#### Scenario Outline: clones in a root end-to-end test make `duplication-below-threshold` of the `<platform>` product `<result>`

- **GIVEN** a project with a node product `api` and a web product `web` <!-- projectWithNodeAndWebProducts -->
- **AND** a root end-to-end test that repeats the same steps in several clone groups <!-- rootEndToEndTestWithClones -->
- **WHEN** the whole-product checks of the `<platform>` product run <!-- wholeProductChecksOfPlatformRun -->
- **THEN** `duplication-below-threshold` is `<result>` <!-- duplicationCheckResult -->

##### Examples:

  | platform | result |
  | -------- | ------ |
  | node     | kept   |
  | web      | broken |
