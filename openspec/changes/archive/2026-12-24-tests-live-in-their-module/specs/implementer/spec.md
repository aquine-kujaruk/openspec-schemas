## MODIFIED Requirements

### Requirement: The end-to-end tests of a web product run through the command

`@by:person`

For a `web` product, `factory gauge run e2e [--module <module>] [--report <file>]` SHALL run the pinned test tool with telemetry off. It SHALL run the tool in the product's folder, where its `e2e.config.ts` sits, over the product's end-to-end tests: the end-to-end root, `test/e2e` inside that folder by default, in a product whose modules are folders, and the end-to-end tests of every module, `<modules>/<module>/test/e2e` by default, in a product with module packages. With `--module` it SHALL run only that module's end-to-end root. It SHALL exit 0 on success, 1 on test failure, or 2 with the cause when the run cannot start. For other platforms it SHALL report that they have no end-to-end tests and exit 2.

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

#### Scenario Outline: the web product at `<root>` with module packages `<packages>` runs `<command>` over `<selection>`

- **GIVEN** a web product at `<root>` with module packages `<packages>` <!-- webProductWithModulePackages -->
- **WHEN** `factory <command>` runs <!-- gaugeCommandRuns -->
- **THEN** the tool runs in `<root>` over `<selection>` <!-- toolRunsIn -->

##### Examples:

  | root     | packages | command                       | selection                  |
  | -------- | -------- | ----------------------------- | -------------------------- |
  | apps/web | on       | gauge run e2e                 | src/*/test/e2e/**/*.e2e.ts |
  | apps/web | on       | gauge run e2e --module orders | src/orders/test/e2e        |
  | .        | on       | gauge run e2e --module orders | src/orders/test/e2e        |
  | apps/web | off      | gauge run e2e --module orders | test/e2e/orders            |

## ADDED Requirements

### Requirement: With module packages the end-to-end root sits inside each module

`@by:person`

In a product with module packages, the end-to-end root SHALL resolve inside each module like the acceptance, integration and unit roots: `<modules>/{module}/<e2e>`, which is `<modules>/{module}/test/e2e` by default. A root the project writes with `{module}` SHALL be kept as written, under the product's folder.

#### Scenario Outline: the web product at `<root>` with module packages and its `e2e` at `<setting>` resolves it to `<resolved>`

- **GIVEN** a web product at `<root>` with module packages whose `e2e` is `<setting>` <!-- packagedWebProductWithE2eRoot -->
- **WHEN** the configuration is resolved <!-- configurationResolved -->
- **THEN** its `e2e` is `<resolved>` <!-- e2eResolved -->

##### Examples:

  | root      | setting        | resolved                         |
  | --------- | -------------- | -------------------------------- |
  | apps/web  | test/e2e       | apps/web/src/{module}/test/e2e   |
  | apps/shop | journeys       | apps/shop/src/{module}/journeys  |
  | apps/desk | flows/{module} | apps/desk/flows/{module}         |

### Requirement: With module packages the product's own test folder is no place

`@by:person`

In a product with module packages, the patterns that may stay outside every zone SHALL leave out the folder its test roots shared while its modules were folders (`test/e2e/**`, `test/*.ts` and `test/**/*.md` at the defaults). For a web product they SHALL include the end-to-end root of each module; for any other platform they SHALL NOT, since only a web product has end-to-end tests. A product whose modules are folders SHALL keep the patterns it had.

#### Scenario Outline: the `<schema>` product at `<root>` with module packages `<packages>` lets `<pattern>` stay outside every zone: `<allowed>`

- **GIVEN** a `<schema>` product at `<root>` with module packages `<packages>` <!-- productWithModulePackagesSetting -->
- **WHEN** the configuration is resolved <!-- configurationResolved -->
- **THEN** `<pattern>` may stay outside every zone: `<allowed>` <!-- patternAllowedUnmatched -->

##### Examples:

  | schema        | root     | packages | pattern                    | allowed |
  | ------------- | -------- | -------- | -------------------------- | ------- |
  | clean-react   | apps/web | on       | apps/web/test/e2e/**       | no      |
  | clean-react   | apps/web | on       | apps/web/test/*.ts         | no      |
  | clean-react   | apps/web | on       | apps/web/test/**/*.md      | no      |
  | clean-react   | apps/web | on       | apps/web/src/*/test/e2e/** | yes     |
  | clean-backend | apps/api | on       | apps/api/src/*/test/e2e/** | no      |
  | clean-backend | apps/api | on       | apps/api/test/*.ts         | no      |
  | clean-backend | apps/api | off      | apps/api/test/*.ts         | yes     |
  | clean-react   | apps/web | off      | apps/web/test/e2e/**       | yes     |

### Requirement: With module packages the end-to-end tests of a module are reached from its folder

`@by:person`

In a web product with module packages, `no-unused-files` SHALL count as reached every end-to-end test under a module's end-to-end root and every fixture those tests import, the fixtures of `shared`'s end-to-end root among them. It SHALL report a fixture no test imports, and an end-to-end test left in the product's own `test/e2e` folder.

#### Scenario Outline: `no-unused-files` of the web product with module packages at `apps/web` reports `<path>` as `<reported>`

- **GIVEN** a project with a web product `web` with module packages whose journey `apps/web/src/desk/test/e2e/morning.e2e.ts` imports `apps/web/src/shared/test/e2e/journey.fixture.ts` <!-- packagedWebProductWithJourney -->
- **AND** the end-to-end file `<path>` <!-- endToEndFile -->
- **WHEN** the whole-product checks of the web product run <!-- wholeProductChecksOfWebRun -->
- **THEN** `no-unused-files` reports `<path>` as `<reported>` <!-- unusedFilesReports -->

##### Examples:

  | path                                              | reported |
  | ------------------------------------------------- | -------- |
  | apps/web/src/desk/test/e2e/morning.e2e.ts         | no       |
  | apps/web/src/shared/test/e2e/journey.fixture.ts   | no       |
  | apps/web/src/desk/test/e2e/forgotten.fixture.ts   | yes      |
  | apps/web/test/e2e/desk/evening.e2e.ts             | yes      |
