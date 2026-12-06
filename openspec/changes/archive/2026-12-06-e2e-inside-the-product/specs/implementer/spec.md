## REMOVED Requirements

### Requirement: End-to-end tests count only in the products that run them

## MODIFIED Requirements

### Requirement: A project declares its products by folder

`@by:person`

Each entry of `products` in `factory.config.ts` SHALL declare one product with its folder (`root`), its schema and its own settings. A product's configuration SHALL resolve from its schema's defaults, then the project's top level, then its own entry, with its roots relative to its folder, the end-to-end root among them. Without `products`, the project SHALL have one product at the repository root.

#### Scenario Outline: the product `<product>` resolves `<setting>` to `<resolved>`

- **GIVEN** the project declares the product `<product>` at `<root>` with the schema `<schema>` <!-- projectDeclaresProduct -->
- **AND** the product `<product>` sets `<setting>` to `<override>` <!-- productSets -->
- **WHEN** the configuration is resolved <!-- configurationResolved -->
- **THEN** `<setting>` of the product `<product>` is `<resolved>` <!-- productSettingResolved -->

##### Examples:

  | product | root        | schema        | setting    | override        | resolved                     |
  | ------- | ----------- | ------------- | ---------- | --------------- | ---------------------------- |
  | api     | apps/api    | clean-backend | modules    | src/*           | apps/api/src/*               |
  | worker  | apps/worker | clean-backend | modules    | lib/*           | apps/worker/lib/*            |
  | api     | apps/api    | clean-backend | acceptance | test/acceptance | apps/api/test/acceptance     |
  | web     | apps/web    | clean-react   | e2e        | test/e2e        | apps/web/test/e2e            |
  | shop    | apps/shop   | clean-react   | e2e        | journeys        | apps/shop/journeys           |

#### Scenario Outline: without products the project has the one product `<root>`

- **GIVEN** the project configuration declares no products <!-- noProductsDeclared -->
- **WHEN** the configuration is resolved <!-- configurationResolved -->
- **THEN** the project has one product at `<root>` whose `<setting>` is `<resolved>` <!-- singleProductAt -->

##### Examples:

  | root | setting | resolved |
  | ---- | ------- | -------- |
  | .    | modules | src/*    |

### Requirement: The end-to-end tests of a web product run through the command

`@by:person`

For a `web` product, `factory gauge run e2e [--report <file>]` SHALL run the pinned test tool with telemetry off. It SHALL run the tool in the product's folder, where its `e2e.config.ts` sits, over the product's end-to-end root, `test/e2e` inside that folder by default. It SHALL exit 0 on success, 1 on test failure, or 2 with the cause when the run cannot start. For other platforms it SHALL report that they have no end-to-end tests and exit 2.

#### Scenario Outline: on a `<platform>` product, the tool exiting `<tool>` makes `factory gauge run e2e` exit `<status>`

- **GIVEN** a product of platform `<platform>` with end-to-end tests <!-- productOfPlatformWithE2e -->
- **AND** the end-to-end tool exits with `<tool>` <!-- e2eToolExits -->
- **WHEN** `factory gauge run e2e` runs <!-- e2eCommandRuns -->
- **THEN** it exits with status `<status>` <!-- e2eCommandExit -->

##### Examples:

  | platform | tool | status |
  | -------- | ---- | ------ |
  | web      | 0    | 0      |
  | web      | 1    | 1      |
  | web      | 2    | 2      |
  | web      | 3    | 2      |
  | node     | 0    | 2      |

#### Scenario Outline: the web product at `<root>` with its end-to-end root at `<setting>` runs the tool over `<folder>`

- **GIVEN** a web product at `<root>` whose `e2e` is `<setting>` <!-- webProductWithE2eRoot -->
- **WHEN** `factory gauge run e2e` runs <!-- e2eCommandRuns -->
- **THEN** the tool runs in `<root>` over `<folder>` <!-- toolRunsIn -->

##### Examples:

  | root     | setting  | folder   |
  | -------- | -------- | -------- |
  | .        | test/e2e | test/e2e |
  | apps/web | test/e2e | test/e2e |
  | apps/web | journeys | journeys |

## ADDED Requirements

### Requirement: The end-to-end tests of a web product count only in its own checks

`@by:person`

The end-to-end tests of a web product, their helpers and their `e2e.config.ts` SHALL live in that product's folder and SHALL count only in its whole-product checks. `no-unused-files` and `no-unused-exports` of a web product SHALL count its end-to-end tests and its `e2e.config.ts` as reached, and SHALL report an end-to-end test left at the repository root of a project with products. The whole-product checks of any other product, `duplication-below-threshold` among them, SHALL leave the web product's end-to-end tests out.

#### Scenario Outline: clones in an end-to-end test of the web product make `duplication-below-threshold` of the `<platform>` product `<result>`

- **GIVEN** a project with a node product `api` and a web product `web` <!-- projectWithNodeAndWebProducts -->
- **AND** an end-to-end test of `web` that repeats the same steps in several clone groups <!-- webEndToEndTestWithClones -->
- **WHEN** the whole-product checks of the `<platform>` product run <!-- wholeProductChecksOfPlatformRun -->
- **THEN** `duplication-below-threshold` is `<result>` <!-- duplicationCheckResult -->

##### Examples:

  | platform | result |
  | -------- | ------ |
  | node     | kept   |
  | web      | broken |

#### Scenario Outline: `no-unused-files` of the web product at `apps/web` reports `<path>` as `<reported>`

- **GIVEN** a project with a node product `api` and a web product `web` <!-- projectWithNodeAndWebProducts -->
- **AND** the end-to-end file `<path>` <!-- endToEndFile -->
- **WHEN** the whole-product checks of the web product run <!-- wholeProductChecksOfWebRun -->
- **THEN** `no-unused-files` reports `<path>` as `<reported>` <!-- unusedFilesReports -->

##### Examples:

  | path                                  | reported |
  | ------------------------------------- | -------- |
  | apps/web/test/e2e/desk/morning.e2e.ts | no       |
  | apps/web/e2e.config.ts                | no       |
  | apps/web/test/e2e/forgotten.ts        | yes      |
  | test/e2e/desk/morning.e2e.ts          | yes      |
