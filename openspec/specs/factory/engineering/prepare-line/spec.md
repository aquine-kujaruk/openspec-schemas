# factory/engineering/prepare-line Specification

## Purpose
Preparing a line: the folders its configuration names exist, and in a product whose modules are packages, each module is a package of the project's workspace that factory writes and keeps current.

## Requirements

### Requirement: Each module of a product with module packages gets its generated package

`@by:person` [`@origin:2026-12-27-tests-by-context`](https://github.com/aquine-kujaruk/openspec-schemas/issues/497)

`factory line prepare` SHALL write, for every module of a product whose configuration turns module packages on, a `package.json` named `@<scope>/<module>` and a `vite.config.ts` whose `check` task runs, for that product and from the project's root, the architecture rules of the module and then its unit, integration and acceptance tests, each as a step of its own, and SHALL list the product's modules folder in the root `pnpm-workspace.yaml`, creating that file when the project has none. The scope SHALL be the product's name, or the name of the project's root package when the project declares no products. A module SHALL be every folder under the product's modules root and every module that a consolidated spec or a delta spec of an open change of that product names. A product whose configuration leaves module packages off SHALL get neither file and no workspace entry.

#### Scenario Outline: preparing a product with module packages `<packages>` leaves module `<module>` with `<files>`

- **GIVEN** a product whose module packages setting is `<packages>` <!-- productModulePackages -->
- **AND** the product has the module folder `<module>` <!-- productHasModule -->
- **WHEN** the line is prepared <!-- linePrepared -->
- **THEN** the module `<module>` has `<files>` <!-- moduleHasFiles -->
- **AND** the workspace lists `<member>` <!-- workspaceLists -->

##### Examples:

  | packages | module  | files                           | member           |
  | on       | billing | package.json and vite.config.ts | apps/api/src/*   |
  | off      | billing | no package file                 | nothing          |

#### Scenario Outline: a module `<module>` that only `<source>` names gets its package

- **GIVEN** a product with module packages <!-- productWithModulePackages -->
- **AND** the module `<module>` is named only by `<source>` <!-- moduleNamedOnlyBy -->
- **WHEN** the line is prepared <!-- linePrepared -->
- **THEN** the module `<module>` has `<files>` <!-- moduleHasFiles -->

##### Examples:

  | module  | source                          | files                           |
  | billing | a delta spec of an open change  | package.json and vite.config.ts |
  | billing | a consolidated spec             | package.json and vite.config.ts |

### Requirement: A module's package declares the modules it imports

`@by:person` [`@origin:2026-12-01-modules-are-packages`](https://github.com/aquine-kujaruk/openspec-schemas/issues/295)

The `package.json` that factory writes for a module SHALL declare as a `workspace:*` dependency every other module of the same product whose files the module's source imports, and no other module.

#### Scenario Outline: module `<module>` importing from `<imports>` declares `<dependencies>`

- **GIVEN** a product with module packages <!-- productWithModulePackages -->
- **AND** the module `<module>` imports from `<imports>` <!-- moduleImportsFrom -->
- **WHEN** the line is prepared <!-- linePrepared -->
- **THEN** the package of `<module>` declares `<dependencies>` <!-- packageDeclares -->

##### Examples:

  | module  | imports | dependencies  |
  | billing | shared  | @api/shared   |
  | billing | nothing | no dependency |
  | shared  | nothing | no dependency |

### Requirement: A stale module package fails the line check

`@by:agent` [`@origin:2026-12-01-modules-are-packages`](https://github.com/aquine-kujaruk/openspec-schemas/issues/295)

`factory line prepare --check` SHALL change nothing and SHALL exit with a non-zero status naming each module package file that is missing or differs from what preparing would write. `factory line check` over the whole product SHALL run that check and fail with it.

#### Scenario Outline: a module package file that is `<state>` makes the check `<outcome>`

- **GIVEN** a product with module packages <!-- productWithModulePackages -->
- **AND** the package file of module `billing` is `<state>` <!-- modulePackageState -->
- **WHEN** the module packages are checked <!-- modulePackagesChecked -->
- **THEN** the check `<outcome>` <!-- modulePackagesOutcome -->

##### Examples:

  | state          | outcome                                              |
  | as generated   | passes                                               |
  | edited by hand | fails naming apps/api/src/billing/package.json       |
  | missing        | fails naming apps/api/src/billing/package.json       |

### Requirement: A module's tests are repeated only when a file they use changes

`@by:person` [`@origin:2026-12-27-kept-checks-start-clean`](https://github.com/aquine-kujaruk/openspec-schemas/issues/523)

When the check of a module has passed, asking for it again SHALL repeat its tests only if a file those tests used has changed, and its architecture rules only if a file of the product has changed. What the test runner, the installer and the command write for themselves SHALL NOT count as a change, and neither SHALL an open change that is not built yet nor the folder the project is in: a result kept in one checkout SHALL answer in another one that holds the same files, also in one where no check has run yet.

#### Scenario Outline: after `<change>`, the rules of billing are `<rules>` and its tests are `<tests>`

- **GIVEN** a product with module packages whose modules are billing and orders, neither using the other <!-- productWithTwoModules -->
- **AND** the check of billing has passed <!-- moduleCheckPassed -->
- **WHEN** the check of billing is asked for again after `<change>` <!-- moduleCheckedAfter -->
- **THEN** the rules of billing are `<rules>` <!-- moduleRulesAre -->
- **AND** the tests of billing are `<tests>` <!-- moduleTestsAre -->

##### Examples:

  | change                          | rules    | tests    |
  | nothing                         | kept     | kept     |
  | a run of the check of orders    | kept     | kept     |
  | an edit of a source of orders   | repeated | kept     |
  | an edit of a source of billing  | repeated | repeated |
  | a start in another folder       | kept     | kept     |
  | the opening of a change         | kept     | kept     |
