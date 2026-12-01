## ADDED Requirements

### Requirement: A legacy product is declared by its folder alone and no check runs over it

`@by:person`

An entry of `products` in `factory.config.ts` marked `legacy: true` SHALL declare a legacy product with its folder (`root`) and no schema. The command SHALL run no check, no generation and no test over a legacy product, and its folder SHALL stay outside every other product's zones. `factory line check` SHALL name each legacy product as unchecked and SHALL fail only on the products it checks.

#### Scenario Outline: with the products `<products>`, `factory line check` checks `<checked>` and names `<unchecked>` as legacy

- **GIVEN** the project declares the products `<products>` <!-- projectDeclaresProducts -->
- **WHEN** `factory line check` runs <!-- checkRuns -->
- **THEN** the products checked are `<checked>` <!-- checkedProducts -->
- **AND** the products named as legacy and unchecked are `<unchecked>` <!-- legacyProductsNamed -->

##### Examples:

  | products                                                       | checked     | unchecked  |
  | -------------------------------------------------------------- | ----------- | ---------- |
  | api at apps/api, api-legacy at apps/api-legacy marked legacy   | api         | api-legacy |
  | api at apps/api, worker at apps/worker                         | api, worker | none       |

#### Scenario Outline: a product declared `<declaration>` is `<outcome>`

- **GIVEN** the project declares a product `<declaration>` <!-- projectDeclaresOneProduct -->
- **WHEN** the configuration is resolved <!-- configurationResolved -->
- **THEN** the declaration is `<outcome>` <!-- declarationOutcome -->

##### Examples:

  | declaration                                          | outcome                                   |
  | ---------------------------------------------------- | ----------------------------------------- |
  | api-legacy at apps/api-legacy marked legacy          | accepted                                  |
  | api-legacy at apps/api-legacy with no schema         | refused, naming the root and the schema   |
